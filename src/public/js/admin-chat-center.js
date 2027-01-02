/**
 * CENTRAL DE ATENDIMENTO AO CLIENTE - MIX-PROMOÇÃO (admin-chat-center.js)
 * Painel Administrativo / Atendente com Fila ao Vivo, Alerta Sonoro de Chamados
 * e Comunicação Bidirecional em Tempo Real.
 */

(function () {
  if (window.__adminChatCenterLoaded) return;
  window.__adminChatCenterLoaded = true;

  document.addEventListener('DOMContentLoaded', function () {
    // Elementos do DOM
  const convListEl = document.getElementById('conversations');
  const messagesEl = document.getElementById('messages');
  const msgInput = document.getElementById('msgInput');
  const sendBtn = document.getElementById('sendMsgBtn');
  const attachBtn = document.getElementById('btnAttach');
  const fileInput = document.getElementById('fileAttachInput');
  const searchInput = document.getElementById('chatSearch');
  const filterTabs = document.querySelectorAll('.chat-tab-btn');
  const btnAtualizarFila = document.getElementById('btnAtualizarFila');
  const btnTestSound = document.getElementById('btnTestSound');
  const btnToggleSound = document.getElementById('btnToggleSound');
  const soundIcon = document.getElementById('soundIcon');
  const soundStatusText = document.getElementById('soundStatusText');
  const btnEncerrarAtendimento = document.getElementById('btnEncerrarAtendimento');
  const btnIniciarAtendimento = document.getElementById('btnIniciarAtendimento');
  const btnExportChat = document.getElementById('btnExportChat');
  const contadorEncerramento = document.getElementById('contadorEncerramento') || document.getElementById('inactivityNotice');
  const contadorRotulo = document.getElementById('contadorRotulo');
  const contadorTexto = document.getElementById('contadorTexto') || document.getElementById('inactivityNoticeText');
  const toastContainer = document.getElementById('toastContainer');
  const quickRepliesWrap = document.getElementById('quickRepliesWrap');

  // Cabeçalho do Atendimento
  const chatHeaderName = document.getElementById('chatHeaderName');
  const chatHeaderBadge = document.getElementById('chatHeaderBadge');
  const chatHeaderStatus = document.getElementById('chatHeaderStatus');
  const chatStatusDot = document.getElementById('chatStatusDot');
  const chatStatusText = document.getElementById('chatStatusText');
  const clientAvatarBox = document.getElementById('clientAvatarBox');
  const userGreetingName = document.getElementById('userGreetingName');
  const unreadTotalBadge = document.getElementById('unreadTotalBadge');
  const queueTimeUpdated = document.getElementById('queueTimeUpdated');
  const btnLogoutAdmin = document.getElementById('btnLogoutAdmin');

  // Identificação do Atendente / Admin logado
  const adminNome = (localStorage.getItem('nome') || localStorage.getItem('usuario') || '').trim();
  const adminSobrenome = (localStorage.getItem('sobrenome') || '').trim();
  const attendantName = [adminNome, adminSobrenome].filter(Boolean).join(' ').trim() || 'Atendente Oficial';

  if (userGreetingName) {
    userGreetingName.textContent = attendantName;
  }

  // Se o usuário for Funcionário, remove/oculta o Histórico de conversas
  const tipoUsuario = localStorage.getItem("tipoUsuario");
  if (tipoUsuario === "Funcionario") {
    const btnNavHistorico = document.getElementById("btnNavHistorico") || document.querySelector('a[href*="historico"]');
    if (btnNavHistorico) {
      btnNavHistorico.style.display = "none";
    }
    if (btnExportChat) {
      btnExportChat.style.display = "none";
    }
    const btnNavArea = document.getElementById("btnNavArea") || document.querySelector('a[href*="-area.html"]');
    if (btnNavArea) {
      const isHtmlDir = window.location.pathname.includes("/html/");
      btnNavArea.href = isHtmlDir ? "funcionario-area.html" : "./funcionario-area.html";
      btnNavArea.innerHTML = '<i class="fa-solid fa-gauge-high"></i> Painel Funcionário';
    }
  }

  // Base da API (compatível com localhost:3000 e Live Server :5501)
  const apiBase = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? `${window.location.protocol}//${window.location.hostname}:3000`
    : (window.AUTH_SERVER || window.location.origin);

  // Estado Geral
  let conversations = [];
  let selectedConversation = null;
  let currentLoadedMessages = [];
  let activeFilter = 'all';
  let searchTerm = '';
  let pollingQueueInterval = null;
  let pollingMessagesInterval = null;
  let inactivityTimerInterval = null;
  const INACTIVITY_TIMEOUT_MS = 3 * 60 * 1000; // 3 minutos (180 segundos)
  let isFirstLoad = true;

  // Rastreamento para disparo de som de novo chamado
  const knownConversationsMap = new Map();

  // Rastreamento da contagem regressiva de 3 minutos por atendimento
  const attendanceTimerMap = new Map();
  const lastKnownMsgCountMap = new Map();

  function obterInicioTimerChamado(convId) {
    const cid = String(convId);
    const key = `mix_attendance_timer_${cid}`;
    if (attendanceTimerMap.has(cid)) {
      return attendanceTimerMap.get(cid);
    }
    const guardado = sessionStorage.getItem(key);
    if (guardado) {
      const ts = Number(guardado);
      if (!isNaN(ts) && ts > 0) {
        attendanceTimerMap.set(cid, ts);
        return ts;
      }
    }
    const novoInicio = Date.now();
    attendanceTimerMap.set(cid, novoInicio);
    sessionStorage.setItem(key, String(novoInicio));
    return novoInicio;
  }

  function reiniciarTimerChamado(convId) {
    const cid = String(convId);
    const key = `mix_attendance_timer_${cid}`;
    const novoInicio = Date.now();
    attendanceTimerMap.set(cid, novoInicio);
    sessionStorage.setItem(key, String(novoInicio));
    verificarInatividadeCliente();
  }

  function limparTimerChamado(convId) {
    const cid = String(convId);
    const key = `mix_attendance_timer_${cid}`;
    attendanceTimerMap.delete(cid);
    sessionStorage.removeItem(key);
  }

  // =========================================================================
  // SISTEMA DE SOM DE NOTIFICAÇÃO (Web Audio API Synthesizer)
  // =========================================================================
  let audioCtx = null;
  let soundEnabled = localStorage.getItem('mix_chat_sound_enabled') !== 'false';

  function updateSoundButtonVisual() {
    if (!btnToggleSound || !soundIcon || !soundStatusText) return;
    if (soundEnabled) {
      btnToggleSound.classList.remove('muted');
      soundIcon.className = 'fa-solid fa-volume-high';
      soundStatusText.textContent = 'Som: Ativo';
      btnToggleSound.title = 'Som de notificação ativado. Clique para mutar.';
    } else {
      btnToggleSound.classList.add('muted');
      soundIcon.className = 'fa-solid fa-volume-xmark';
      soundStatusText.textContent = 'Som: Mudo';
      btnToggleSound.title = 'Som de notificação pausado. Clique para ativar.';
    }
  }

  updateSoundButtonVisual();

  function unlockAudio() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    } catch (e) {}
  }

  // Desbloqueia contexto de áudio em qualquer interação do usuário com a página
  window.addEventListener('click', unlockAudio, { once: false });
  window.addEventListener('keydown', unlockAudio, { once: false });

  // Toca o som de alerta (2 tons harmônicos estilo "Ding-Dong" cristalino)
  function playNotificationChime() {
    if (!soundEnabled) return;
    try {
      unlockAudio();
      if (!audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) audioCtx = new AudioCtx();
      }
      if (!audioCtx) return;

      const now = audioCtx.currentTime;

      // 1º Tom: D5 (587.33 Hz)
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now);
      gain1.gain.setValueAtTime(0.28, now);
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.start(now);
      osc1.stop(now + 0.38);

      // 2º Tom: A5 (880.00 Hz) - 130ms depois
      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880.00, now + 0.13);
      gain2.gain.setValueAtTime(0.32, now + 0.13);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);
      osc2.start(now + 0.13);
      osc2.stop(now + 0.65);
    } catch (err) {
      console.warn('Erro ao reproduzir som de notificação:', err);
    }
  }

  // Alternar som
  if (btnToggleSound) {
    btnToggleSound.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      localStorage.setItem('mix_chat_sound_enabled', String(soundEnabled));
      updateSoundButtonVisual();
      if (soundEnabled) {
        playNotificationChime();
        showToast('🔔 Som Ativado', 'Você ouvirá alertas sonoros quando clientes abrirem chamados.');
      }
    });
  }

  // Verifica se o ambiente atual é o computador local do desenvolvedor (localhost / 127.0.0.1 / file://)
  function ehAmbienteLocalDev() {
    try {
      const host = window.location.hostname.toLowerCase();
      const protocol = window.location.protocol.toLowerCase();

      if (window.location.search.includes('dev=1') || window.location.search.includes('teste=1')) {
        return true;
      }

      return host === 'localhost' || host === '127.0.0.1' || host === '::1' || protocol === 'file:';
    } catch (e) {
      return false;
    }
  }

  // Testar som
  if (btnTestSound) {
    if (!ehAmbienteLocalDev()) {
      btnTestSound.style.display = 'none';
    } else {
      btnTestSound.addEventListener('click', () => {
        soundEnabled = true;
        localStorage.setItem('mix_chat_sound_enabled', 'true');
        updateSoundButtonVisual();
        playNotificationChime();
        showToast('🔔 Teste de Som', 'Alerta sonoro de novo chamado funcionando perfeitamente!');
      });
    }
  }

  // Exibe Toast visual na tela
  function showToast(titulo, mensagem, convId = null) {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'chat-notification-toast';
    toast.style.pointerEvents = 'auto';
    toast.innerHTML = `
      <div class="toast-icon"><i class="fa-solid fa-bell"></i></div>
      <div class="toast-text">
        <strong>${escapeHtml(titulo)}</strong>
        <p>${escapeHtml(mensagem)}</p>
      </div>
    `;

    if (convId) {
      toast.addEventListener('click', () => {
        abrirConversaPorId(convId);
        toast.remove();
      });
    }

    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(120%)';
      toast.style.transition = 'all 0.4s ease';
      setTimeout(() => toast.remove(), 400);
    }, 6000);
  }

  // =========================================================================
  // CARREGAMENTO E FILA DE CHAMADOS EM TEMPO REAL
  // =========================================================================
  async function carregarFilaChamados() {
    try {
      const res = await fetch(`${apiBase}/api/conversations`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      conversations = Array.isArray(data) ? data : [];

      if (queueTimeUpdated) {
        const now = new Date();
        queueTimeUpdated.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      }

      // Detecção de novos chamados para disparar o SOM
      let novoChamadoDetectado = false;
      let clienteChamando = null;

      conversations.forEach(c => {
        const cid = String(c.id);
        const unread = Number(c.unread) || 0;
        const prev = knownConversationsMap.get(cid);

        if (!prev) {
          // Nova conversa que acabou de entrar na lista
          knownConversationsMap.set(cid, { unread, status: c.status, lastPreview: c.lastMessagePreview });
          if (!isFirstLoad && c.status !== 'finalizado' && c.status !== 'closed') {
            novoChamadoDetectado = true;
            clienteChamando = c;
          }
        } else {
          // Conversa existente: cliente enviou nova mensagem ou solicitou atendente
          if ((unread > prev.unread) || (c.status === 'aguardando_atendente' && prev.status !== 'aguardando_atendente')) {
            novoChamadoDetectado = true;
            clienteChamando = c;
          }
          knownConversationsMap.set(cid, { unread, status: c.status, lastPreview: c.lastMessagePreview });
        }
      });

      isFirstLoad = false;

      // Dispara Som e Toast se novo chamado ou mensagem aguardando
      if (novoChamadoDetectado && clienteChamando) {
        playNotificationChime();
        showToast(
          `🔔 Novo Chamado Conectado!`,
          `${clienteChamando.name} (${clienteChamando.protocol || `#CLI-${clienteChamando.id}`})`,
          clienteChamando.id
        );
      }

      // Atualiza badge de total na fila ao vivo (todos os chamados ativos)
      const totalFilaAoVivo = conversations.filter(c => c.status !== 'finalizado' && c.status !== 'closed').length;
      if (unreadTotalBadge) {
        if (totalFilaAoVivo > 0) {
          unreadTotalBadge.style.display = 'inline-flex';
          unreadTotalBadge.textContent = String(totalFilaAoVivo);
        } else {
          unreadTotalBadge.style.display = 'none';
        }
      }

      renderizarListaConversas();

      // Se a conversa atualmente aberta tiver atualizações, sincroniza
      if (selectedConversation) {
        const atualizada = conversations.find(c => String(c.id) === String(selectedConversation.id));
        if (atualizada) {
          selectedConversation = atualizada;
          atualizarCabecalhoChat();
        }
      }
    } catch (err) {
      console.warn('Erro ao buscar conversas:', err);
    }
  }

  // =========================================================================
  // FORMATAÇÃO E HIGIENIZAÇÃO DE NOMES E AVATARES
  // =========================================================================
  function formatarNomeCliente(nomeBruto) {
    if (!nomeBruto) return 'Cliente';
    let nome = String(nomeBruto).trim();
    // Remove prefixo "Atendimento -"
    nome = nome.replace(/^Atendimento\s*-\s*/i, '');
    // Remove palavras 'null' ou 'undefined' residuais
    nome = nome.replace(/\bnull\b/gi, '').replace(/\bundefined\b/gi, '');
    nome = nome.trim().replace(/\s+/g, ' ');
    return nome || 'Cliente';
  }

  function extrairIniciaisCliente(nomeBruto) {
    const limpo = formatarNomeCliente(nomeBruto);
    const partes = limpo.split(' ').filter(Boolean);
    if (partes.length >= 2) {
      return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
    }
    return (limpo.slice(0, 2) || 'CL').toUpperCase();
  }

  function renderizarListaConversas() {
    if (!convListEl) return;

    // Atualiza contador de chamados concluídos para o botão de atalho
    const totalConcluidos = conversations.filter(c => c.status === 'finalizado' || c.status === 'closed').length;
    const totalConcluidosBadge = document.getElementById('totalConcluidosCountBadge');
    if (totalConcluidosBadge) {
      totalConcluidosBadge.textContent = String(totalConcluidos);
    }

    // FILA AO VIVO DO ATENDENTE: Exibe todos os chamados de clientes ativos
    const chamadosAoVivo = conversations.filter(c => 
      c.status !== 'finalizado' && 
      c.status !== 'closed'
    );

    let filtradas = chamadosAoVivo.filter(c => {
      if (activeFilter === 'aguardando') {
        return c.status === 'aguardando_atendente' || c.status === 'open' || (c.unread && c.unread > 0);
      }
      if (activeFilter === 'em_atendimento') {
        return c.status === 'em_atendimento' || c.status === 'ia_atendimento';
      }
      return true; // 'all' (Todos da fila ao vivo de clientes)
    });

    if (searchTerm) {
      const termo = searchTerm.toLowerCase();
      filtradas = filtradas.filter(c => {
        const nomeLimpo = formatarNomeCliente(c.name).toLowerCase();
        return nomeLimpo.includes(termo) ||
          (c.protocol || '').toLowerCase().includes(termo) ||
          (c.lastMessagePreview || '').toLowerCase().includes(termo);
      });
    }

    if (filtradas.length === 0) {
      convListEl.innerHTML = `
        <div class="chat-empty-queue">
          <i class="fa-solid fa-inbox"></i>
          Nenhum chamado ativo ${activeFilter !== 'all' ? 'neste filtro' : 'na fila'}.
        </div>
      `;
      return;
    }

    convListEl.innerHTML = filtradas.map(c => {
      const isSelected = selectedConversation && String(selectedConversation.id) === String(c.id);
      const isAguardando = c.status === 'aguardando_atendente' || c.status === 'open' || (c.unread && c.unread > 0);
      const isEmAtendimento = c.status === 'em_atendimento';
      const isIA = c.status === 'ia_atendimento';

      let statusBadge = '';
      if (isAguardando) {
        statusBadge = `<span class="badge-chamado-aguardando"><i class="fa-solid fa-bell"></i> Aguardando</span>`;
      } else if (isEmAtendimento) {
        statusBadge = `<span class="badge-chamado-ativo"><i class="fa-solid fa-comments"></i> Em curso</span>`;
      } else if (isIA) {
        statusBadge = `<span class="badge-chamado-ia" style="background:rgba(56,189,248,0.15);color:#38bdf8;border:1px solid rgba(56,189,248,0.3);padding:2px 8px;border-radius:12px;font-size:0.75rem;font-weight:700;"><i class="fa-solid fa-user-clock"></i> Conectado</span>`;
      } else {
        statusBadge = `<span class="badge-chamado-ativo"><i class="fa-solid fa-comments"></i> Ativo</span>`;
      }

      const nomeLimpo = formatarNomeCliente(c.name);
      const initials = extrairIniciaisCliente(c.name);
      let lastMsg = (c.lastMessagePreview || '').trim();
      if (/MixIA|Autoatendimento|Assistente Virtual|Inteligência Artificial|Perfeito.*Identifiquei sua solicitação/i.test(lastMsg) || !lastMsg) {
        lastMsg = 'Solicitação de atendimento';
      }
      const unreadCount = Number(c.unread) || 0;
      const fotoUrl = (c.foto_url && !c.foto_url.includes('foto-por-email'))
        ? (c.foto_url.startsWith('http') ? c.foto_url : `${apiBase}${c.foto_url.startsWith('/') ? '' : '/'}${c.foto_url}`)
        : (c.cliente_id ? `${apiBase}/api/cliente/${c.cliente_id}/foto` : null);

      let avatarInner = initials;
      if (fotoUrl) {
        avatarInner = `
          <img src="${escapeHtml(fotoUrl)}" alt="Foto de ${escapeHtml(nomeLimpo)}" class="avatar-img" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='flex';" />
          <span class="avatar-fallback" style="display:none; width:100%; height:100%; align-items:center; justify-content:center;">${initials}</span>
        `;
      }

      const isFromApp = /\[Via App\]|Via App|App Mobile|Atendimento App|📱/i.test(String(c.name || '') + ' ' + String(c.lastMessagePreview || '')) || c.origem === 'app';
      const originBadge = isFromApp
        ? `<span title="Conversa vinda do Aplicativo / Celular" style="background:rgba(16,185,129,0.16);color:#34d399;border:1px solid rgba(16,185,129,0.35);padding:1px 6px;border-radius:8px;font-size:0.68rem;font-weight:700;margin-left:4px;display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-mobile-screen-button"></i> Celular</span>`
        : `<span title="Conversa vinda do Site / Computador" style="background:rgba(56,189,248,0.14);color:#38bdf8;border:1px solid rgba(56,189,248,0.32);padding:1px 6px;border-radius:8px;font-size:0.68rem;font-weight:700;margin-left:4px;display:inline-flex;align-items:center;gap:4px;"><i class="fa-solid fa-desktop"></i> Site</span>`;

      return `
        <div class="conv-item ${isSelected ? 'active' : ''}" data-id="${c.id}">
          <div class="conv-avatar" style="${isAguardando ? 'background:linear-gradient(135deg,#f59e0b,#d97706);' : ''}">
            ${avatarInner}
          </div>
          <div class="conv-info">
            <div class="name">
              <span class="client-name-text" title="${escapeHtml(nomeLimpo)}">${escapeHtml(nomeLimpo)}</span>
              ${originBadge}
              ${statusBadge}
            </div>
            <div class="meta" title="${escapeHtml(lastMsg)}">
              <span style="color:#38bdf8; font-weight:700; margin-right:4px;">${escapeHtml(c.protocol || `#CLI-${c.id}`)}</span>
              ${escapeHtml(lastMsg)}
            </div>
            ${isAguardando ? `<button class="btn-iniciar-card" data-id="${c.id}" type="button" title="Clique para iniciar o atendimento e tirar o cliente da Fila de Espera" style="background:linear-gradient(135deg,#10b981,#059669); color:#ffffff; border:none; border-radius:6px; padding:3px 8px; font-size:0.73rem; font-weight:800; margin-top:5px; cursor:pointer; width:fit-content; display:inline-flex; align-items:center; gap:4px;"><i class="fa-solid fa-play"></i> Iniciar Atendimento</button>` : ''}
          </div>
          ${unreadCount > 0 ? `<div class="conv-right"><span class="conv-unread" style="background:#ef4444;">${unreadCount}</span></div>` : ''}
        </div>
      `;
    }).join("");

    // Eventos de clique nos itens da fila
    convListEl.querySelectorAll('.conv-item').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.id;
        abrirConversaPorId(id);
      });
    });

    // Eventos de clique no botão Iniciar Atendimento direto no card da fila
    convListEl.querySelectorAll('.btn-iniciar-card').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        iniciarAtendimentoChamado(id);
      });
    });
  }

  // =========================================================================
  // SELEÇÃO E VISUALIZAÇÃO DE UMA CONVERSA
  // =========================================================================
  async function abrirConversaPorId(id) {
    const conv = conversations.find(c => String(c.id) === String(id));
    if (!conv) return;

    selectedConversation = conv;
    renderizarListaConversas();
    atualizarCabecalhoChat();

    // Habilita compositor
    const nomeLimpo = formatarNomeCliente(conv.name);
    if (msgInput) {
      msgInput.disabled = false;
      msgInput.placeholder = `Responder a ${nomeLimpo}...`;
      msgInput.focus();
    }
    if (sendBtn) sendBtn.disabled = false;
    if (quickRepliesWrap) quickRepliesWrap.style.display = 'flex';
    if (btnEncerrarAtendimento) btnEncerrarAtendimento.style.display = 'none';

    // Marca como lida no servidor
    try {
      await fetch(`${apiBase}/api/conversations/${conv.id}/read`, { method: 'POST' });
      conv.unread = 0;
      knownConversationsMap.set(String(conv.id), { ...knownConversationsMap.get(String(conv.id)), unread: 0 });
      renderizarListaConversas();
    } catch (e) {}

    // Inicia cronômetro de contagem regressiva ativa (1 segundo por segundo)
    obterInicioTimerChamado(String(conv.id));
    verificarInatividadeCliente();
    clearInterval(inactivityTimerInterval);
    inactivityTimerInterval = setInterval(verificarInatividadeCliente, 1000);

    // Carrega mensagens imediatamente
    await carregarMensagensConversaAtual();

    // Inicia polling das mensagens da conversa atual
    clearInterval(pollingMessagesInterval);
    pollingMessagesInterval = setInterval(carregarMensagensConversaAtual, 2000);
  }

  async function iniciarAtendimentoChamado(convId) {
    const cid = convId ? String(convId) : (selectedConversation ? String(selectedConversation.id) : null);
    if (!cid) return;

    try {
      const conv = conversations.find(c => String(c.id) === cid) || (selectedConversation && String(selectedConversation.id) === cid ? selectedConversation : null);
      const proto = (conv && conv.protocol) || `#CLI-${cid}`;
      const nomeCliente = conv ? formatarNomeCliente(conv.name) : 'Cliente';

      const res = await fetch(`${apiBase}/api/conversations/${cid}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'em_atendimento', attendantName })
      });

      if (res.ok) {
        if (conv) conv.status = 'em_atendimento';
        if (selectedConversation && String(selectedConversation.id) === cid) {
          selectedConversation.status = 'em_atendimento';
        }

        // Mensagem de apresentação do atendente
        const textoBoasVindasAtendente = `🟢 **Atendimento Iniciado!**\n\nOlá, **${nomeCliente}**! Me chamo **${attendantName}**, atendente oficial da MIX-PROMOÇÃO.\n\nRetirei você da Fila de Espera e já estou acompanhando sua solicitação. Como posso te ajudar hoje?`;

        await fetch(`${apiBase}/api/conversations/${cid}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: 'attendant',
            fromName: attendantName,
            text: textoBoasVindasAtendente
          })
        });

        // Notifica o cliente instantaneamente via BroadcastChannel
        try {
          const bus = new BroadcastChannel('mix_support_bus');
          bus.postMessage({
            type: 'ATTENDANT_STARTED',
            conversationId: cid,
            protocol: proto,
            attendantName: attendantName,
            clientName: nomeCliente
          });
        } catch (e) {}

        showToast('🟢 Atendimento Iniciado', `${nomeCliente} (${proto}) foi retirado da Fila de Espera!`);

        reiniciarTimerChamado(cid);

        if (selectedConversation && String(selectedConversation.id) === cid) {
          atualizarCabecalhoChat();
          await carregarMensagensConversaAtual();
        }

        await carregarFilaChamados();
      }
    } catch (err) {
      console.error('Erro ao iniciar atendimento:', err);
      alert('Não foi possível iniciar o atendimento.');
    }
  }

  if (btnIniciarAtendimento) {
    btnIniciarAtendimento.addEventListener('click', () => {
      if (selectedConversation) {
        iniciarAtendimentoChamado(selectedConversation.id);
      }
    });
  }

  function atualizarCabecalhoChat() {
    if (!selectedConversation) return;
    const c = selectedConversation;
    const nomeLimpo = formatarNomeCliente(c.name);

    if (chatHeaderName) chatHeaderName.textContent = nomeLimpo;
    if (chatHeaderBadge) chatHeaderBadge.style.display = 'inline-flex';
    if (chatStatusDot) chatStatusDot.style.display = 'inline-block';

    const proto = c.protocol || `#CLI-${c.id}`;
    let statusTexto = 'Atendimento em andamento';

    const isAguardando = c.status === 'aguardando_atendente' || c.status === 'open' || (c.unread && c.unread > 0 && c.status !== 'em_atendimento');

    if (isAguardando) {
      statusTexto = '⏳ Cliente na Fila de Espera (Aguardando Atendimento)';
      if (btnIniciarAtendimento) btnIniciarAtendimento.style.display = 'inline-flex';
    } else {
      if (btnIniciarAtendimento) btnIniciarAtendimento.style.display = 'none';
    }

    if (c.status === 'em_atendimento') statusTexto = '🟢 Atendimento Humano em curso';
    if (c.status === 'ia_atendimento') statusTexto = '🤖 Cliente no Autoatendimento IA';
    if (c.status === 'finalizado') statusTexto = '✅ Atendimento encerrado';

    if (chatStatusText) {
      chatStatusText.innerHTML = `Protocolo <strong>${escapeHtml(proto)}</strong> • ${statusTexto}`;
    }

    if (clientAvatarBox) {
      const initials = extrairIniciaisCliente(c.name);
      const fotoUrl = (c.foto_url && !c.foto_url.includes('foto-por-email'))
        ? (c.foto_url.startsWith('http') ? c.foto_url : `${apiBase}${c.foto_url.startsWith('/') ? '' : '/'}${c.foto_url}`)
        : (c.cliente_id ? `${apiBase}/api/cliente/${c.cliente_id}/foto` : null);
      if (fotoUrl) {
        clientAvatarBox.innerHTML = `
          <img src="${escapeHtml(fotoUrl)}" alt="Foto de ${escapeHtml(nomeLimpo)}" class="avatar-img" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='flex';" />
          <span class="avatar-fallback" style="display:none; width:100%; height:100%; align-items:center; justify-content:center; font-weight:800; font-size:1.15rem; color:#fff;">${initials}</span>
        `;
      } else {
        clientAvatarBox.innerHTML = `<strong>${initials}</strong>`;
      }
    }
  }

  async function carregarMensagensConversaAtual() {
    if (!selectedConversation || !messagesEl) return;

    try {
      const res = await fetch(`${apiBase}/api/conversations/${selectedConversation.id}/messages`);
      if (!res.ok) return;
      const msgs = await res.json();
      currentLoadedMessages = Array.isArray(msgs) ? msgs : [];
      renderizarMensagens(currentLoadedMessages);

      const cid = String(selectedConversation.id);
      const prevMsgCount = lastKnownMsgCountMap.get(cid);
      if (typeof prevMsgCount === 'number' && currentLoadedMessages.length > prevMsgCount) {
        reiniciarTimerChamado(cid);
      }
      lastKnownMsgCountMap.set(cid, currentLoadedMessages.length);

      verificarInatividadeCliente();
    } catch (err) {
      console.warn('Erro ao carregar mensagens:', err);
    }
  }

  function renderizarMensagens(msgs) {
    if (!messagesEl) return;

    // Filtra para que as mensagens da IA (MixIA / bot) NÃO apareçam no chat do funcionário
    const msgsHumanas = (Array.isArray(msgs) ? msgs : []).filter(m => {
      const isBot = m.from === 'bot' || m.from === 'ia' || (m.fromName && /MixIA/i.test(m.fromName));
      return !isBot;
    });

    if (msgsHumanas.length === 0) {
      messagesEl.innerHTML = `
        <div class="chat-empty-queue" style="margin-top:40px;">
          <i class="fa-solid fa-user-check" style="font-size:2.5rem; color:#38bdf8; margin-bottom:8px;"></i>
          <h4 style="color:#f1f5f9; margin:0 0 6px;">Cliente Conectado</h4>
          <p style="color:#94a3b8; margin:0;">Este cliente está ativo na central. Digite sua mensagem abaixo para iniciar o atendimento humano.</p>
        </div>
      `;
      return;
    }

    const html = msgsHumanas.map(m => {
      const isSystem = m.from === 'system';
      if (isSystem) {
        return `<div class="msg-system">${escapeHtml(m.text)}</div>`;
      }

      // Se enviada por atendente ou admin, aparece à direita (me)
      const isAtendente = m.from === 'attendant' || m.from === 'admin';
      const className = isAtendente ? 'msg me attendant' : 'msg other client';
      let autor = `<i class="fa-solid fa-user"></i> ${escapeHtml(m.fromName || selectedConversation.name || 'Cliente')}`;
      if (isAtendente) {
        autor = `<i class="fa-solid fa-headset"></i> ${escapeHtml(m.fromName || attendantName)} (Atendente)`;
      }

      const hora = formatTime(m.time);

      return `
        <div class="${className}">
          <div class="author">${autor}</div>
          <div class="msg-content">${formatarMensagemTexto(m.text)}</div>
          <span class="time">${hora} ${isAtendente ? '<i class="fa-solid fa-check-double" style="margin-left:3px; opacity:0.85;"></i>' : ''}</span>
        </div>
      `;
    }).join("");

    const shouldScroll = messagesEl.scrollHeight - messagesEl.scrollTop <= messagesEl.clientHeight + 150;
    messagesEl.innerHTML = html;

    if (shouldScroll) {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
  }

  // =========================================================================
  // CONTROLE DE CONTAGEM REGRESSIVA E ENCERRAMENTO AUTOMÁTICO (3 MINUTOS)
  // =========================================================================
  const autoClosingSet = new Set();

  async function autoEncerrarChamadoPorInatividade(convId) {
    const cid = String(convId);
    if (autoClosingSet.has(cid)) return;
    autoClosingSet.add(cid);

    try {
      const conv = conversations.find(c => String(c.id) === cid) || (selectedConversation && String(selectedConversation.id) === cid ? selectedConversation : null);
      const proto = (conv && conv.protocol) || `#CLI-${cid}`;
      const nomeLimpo = conv ? formatarNomeCliente(conv.name) : 'Cliente';

      const res = await fetch(`${apiBase}/api/conversations/${cid}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'finalizado' })
      });

      if (res.ok) {
        limparTimerChamado(cid);
        if (conv) conv.status = 'finalizado';

        showToast(
          '⏰ Chamado Encerrado (3 min)',
          `Chamado ${proto} (${nomeLimpo}) foi encerrado por inatividade e transferido para o Histórico.`
        );

        if (selectedConversation && String(selectedConversation.id) === cid) {
          selectedConversation = null;
          currentLoadedMessages = [];
          clearInterval(pollingMessagesInterval);

          if (chatHeaderName) chatHeaderName.textContent = 'Selecione um cliente';
          if (chatHeaderBadge) chatHeaderBadge.style.display = 'none';
          if (chatStatusDot) chatStatusDot.style.display = 'none';
          if (chatStatusText) chatStatusText.textContent = 'Aguardando seleção de chamado na fila';
          if (clientAvatarBox) clientAvatarBox.innerHTML = '<i class="fa-solid fa-user"></i>';

          if (msgInput) {
            msgInput.value = '';
            msgInput.disabled = true;
            msgInput.placeholder = 'Selecione um chamado da fila ao vivo para responder...';
          }
          if (sendBtn) sendBtn.disabled = true;
          if (quickRepliesWrap) quickRepliesWrap.style.display = 'none';
          if (btnEncerrarAtendimento) btnEncerrarAtendimento.style.display = 'none';
          if (contadorEncerramento) contadorEncerramento.style.display = 'none';

          if (messagesEl) {
            messagesEl.innerHTML = `
              <div class="chat-empty-queue" style="margin-top:60px;">
                <i class="fa-solid fa-clock-rotate-left" style="font-size:3.2rem; color:#00c6ff; margin-bottom:12px;"></i>
                <h3 style="color:#fff; margin-bottom:8px; font-size:1.15rem;">Atendimento Encerrado por Inatividade</h3>
                <p style="max-width:440px; margin:0 auto; line-height:1.4;">O chamado <strong>${escapeHtml(proto)}</strong> completou 3 minutos sem interação e foi automaticamente transferido para o Histórico.<br>Selecione o próximo cliente na fila ao vivo.</p>
              </div>
            `;
          }
        }

        await carregarFilaChamados();
      }
    } catch (err) {
      console.error('Erro no encerramento automático por inatividade:', err);
    } finally {
      setTimeout(() => autoClosingSet.delete(cid), 10000);
    }
  }

  function verificarInatividadeCliente() {
    // 1. Atualiza cronômetro e visibilidade do botão do atendimento selecionado
    if (selectedConversation && selectedConversation.status !== 'finalizado' && selectedConversation.status !== 'closed' && selectedConversation.status !== 'encerrado') {
      const cid = String(selectedConversation.id);
      const startTime = obterInicioTimerChamado(cid);
      const agora = Date.now();
      const decorridoMs = Math.max(0, agora - startTime);
      const restanteMs = Math.max(0, INACTIVITY_TIMEOUT_MS - decorridoMs);

      if (restanteMs <= 0) {
        if (contadorEncerramento) contadorEncerramento.style.display = 'none';
        if (btnEncerrarAtendimento) btnEncerrarAtendimento.style.display = 'inline-flex';
        autoEncerrarChamadoPorInatividade(cid);
      } else {
        if (btnEncerrarAtendimento) btnEncerrarAtendimento.style.display = 'none';
        if (contadorEncerramento) {
          contadorEncerramento.style.display = 'inline-flex';
          const totalSegundos = Math.ceil(restanteMs / 1000);
          const minutos = Math.floor(totalSegundos / 60);
          const segundos = totalSegundos % 60;
          const cronometro = `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
          if (contadorRotulo) contadorRotulo.textContent = 'Aguardando:';
          if (contadorTexto) contadorTexto.textContent = cronometro;
          contadorEncerramento.title = `Tempo decorrido de inatividade (${cronometro} para encerramento automático).`;
        }
      }
    } else {
      if (btnEncerrarAtendimento) btnEncerrarAtendimento.style.display = 'none';
      if (contadorEncerramento) contadorEncerramento.style.display = 'none';
    }

    // 2. Monitora e encerra chamados inativos da fila ao vivo que completaram 3 minutos
    const agoraGlobal = Date.now();
    conversations.forEach(c => {
      if (c.status !== 'finalizado' && c.status !== 'closed' && c.status !== 'encerrado') {
        const cid = String(c.id);
        const startTime = obterInicioTimerChamado(cid);
        if (agoraGlobal - startTime >= INACTIVITY_TIMEOUT_MS) {
          autoEncerrarChamadoPorInatividade(cid);
        }
      }
    });
  }

  function formatarMensagemTexto(txt) {
    return escapeHtml(txt || '')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }

  function formatTime(isoOrTs) {
    try {
      const d = new Date(isoOrTs || Date.now());
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  }

  function escapeHtml(text) {
    if (!text) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // =========================================================================
  // ENVIO DE MENSAGENS PELO ATENDENTE
  // =========================================================================
  async function enviarMensagemAtendente(textoCustom = null) {
    if (!selectedConversation) {
      alert('Selecione um chamado na fila primeiro.');
      return;
    }

    const texto = String(textoCustom !== null ? textoCustom : (msgInput ? msgInput.value : '')).trim();
    if (!texto) return;

    if (msgInput) msgInput.value = '';

    // Envia ao backend como atendente
    try {
      const res = await fetch(`${apiBase}/api/conversations/${selectedConversation.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'attendant',
          fromName: attendantName,
          text: texto
        })
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await carregarMensagensConversaAtual();
      reiniciarTimerChamado(selectedConversation.id);
      await carregarFilaChamados();

      // Notifica abas do cliente instantaneamente via BroadcastChannel
      try {
        const bus = new BroadcastChannel('mix_support_bus');
        bus.postMessage({
          type: 'EMPLOYEE_REPLY_TO_CLIENT',
          conversationId: selectedConversation.id,
          protocol: selectedConversation.protocol,
          protocolo: selectedConversation.protocol,
          author: attendantName,
          fromName: attendantName,
          text: texto,
          time: new Date().toISOString()
        });
      } catch (e) {}

      if (messagesEl) {
        setTimeout(() => {
          messagesEl.scrollTop = messagesEl.scrollHeight;
        }, 60);
      }
    } catch (err) {
      console.error('Falha ao enviar mensagem:', err);
      alert('Não foi possível enviar a mensagem. Verifique a conexão com o servidor.');
    }
  }

  if (sendBtn) {
    sendBtn.addEventListener('click', () => enviarMensagemAtendente());
  }

  if (msgInput) {
    msgInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        enviarMensagemAtendente();
      }
    });
  }

  // Cliques nas respostas rápidas
  document.querySelectorAll('.quick-reply-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const text = btn.dataset.text;
      if (text) {
        enviarMensagemAtendente(text);
      }
    });
  });

  // Botão de Enviar Anexo
  if (attachBtn && fileInput) {
    attachBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      enviarMensagemAtendente(`[Arquivo enviado pelo atendente: ${file.name}]`);
      fileInput.value = '';
    });
  }

  // =========================================================================
  // ENCERRAR ATENDIMENTO & EXPORTAR HISTÓRICO
  // =========================================================================
  if (btnEncerrarAtendimento) {
    btnEncerrarAtendimento.addEventListener('click', async () => {
      if (!selectedConversation) return;

      const proto = selectedConversation.protocol || '#' + selectedConversation.id;
      const nomeLimpo = formatarNomeCliente(selectedConversation.name);
      const confirmar = confirm(`Deseja realmente encerrar o atendimento do protocolo ${proto} (${nomeLimpo})? O chamado será concluído e arquivado na página de Histórico.`);
      if (!confirmar) return;

      try {
        const res = await fetch(`${apiBase}/api/conversations/${selectedConversation.id}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'finalizado' })
        });

        if (res.ok) {
          limparTimerChamado(selectedConversation.id);
          selectedConversation.status = 'finalizado';
          showToast('✅ Atendimento Concluído', `Chamado ${proto} finalizado com sucesso e arquivado no Histórico.`);

          // Reseta a área de chat ativa (o chamado concluído sai da fila ao vivo)
          selectedConversation = null;
          currentLoadedMessages = [];
          clearInterval(pollingMessagesInterval);
          clearInterval(inactivityTimerInterval);

          if (chatHeaderName) chatHeaderName.textContent = 'Selecione um cliente';
          if (chatHeaderBadge) chatHeaderBadge.style.display = 'none';
          if (chatStatusDot) chatStatusDot.style.display = 'none';
          if (chatStatusText) chatStatusText.textContent = 'Aguardando seleção de chamado na fila';
          if (clientAvatarBox) clientAvatarBox.innerHTML = '<i class="fa-solid fa-user"></i>';

          if (msgInput) {
            msgInput.value = '';
            msgInput.disabled = true;
            msgInput.placeholder = 'Selecione um chamado da fila ao vivo para responder...';
          }
          if (sendBtn) sendBtn.disabled = true;
          if (quickRepliesWrap) quickRepliesWrap.style.display = 'none';
          if (btnEncerrarAtendimento) btnEncerrarAtendimento.style.display = 'none';
          if (contadorEncerramento) contadorEncerramento.style.display = 'none';

          if (messagesEl) {
            messagesEl.innerHTML = `
              <div class="chat-empty-queue" style="margin-top:60px;">
                <i class="fa-solid fa-circle-check" style="font-size:3.2rem; color:#10b981; margin-bottom:12px;"></i>
                <h3 style="color:#fff; margin-bottom:8px; font-size:1.15rem;">Atendimento Finalizado com Sucesso!</h3>
                <p style="max-width:440px; margin:0 auto; line-height:1.4;">O protocolo <strong>${escapeHtml(proto)}</strong> foi concluído e transferido para o Histórico de Chamados.<br>Selecione o próximo cliente na fila ao vivo.</p>
              </div>
            `;
          }

          await carregarFilaChamados();
        }
      } catch (err) {
        console.error('Erro ao encerrar atendimento:', err);
        alert('Não foi possível encerrar o atendimento. Verifique a conexão com o servidor.');
      }
    });
  }

  if (btnExportChat) {
    btnExportChat.addEventListener('click', async () => {
      if (!selectedConversation) {
        alert('Selecione uma conversa para baixar o histórico.');
        return;
      }

      try {
        const res = await fetch(`${apiBase}/api/conversations/${selectedConversation.id}/messages`);
        const msgs = await res.json();

        let conteudo = `=====================================================\n`;
        conteudo += `MIX-PROMOÇÃO - HISTÓRICO OFICIAL DE ATENDIMENTO AO CLIENTE\n`;
        conteudo += `=====================================================\n`;
        conteudo += `Protocolo: ${selectedConversation.protocol || '#' + selectedConversation.id}\n`;
        conteudo += `Cliente: ${selectedConversation.name}\n`;
        conteudo += `Atendente Responsável: ${attendantName}\n`;
        conteudo += `Data de Exportação: ${new Date().toLocaleString()}\n`;
        conteudo += `=====================================================\n\n`;

        msgs.forEach(m => {
          const hora = new Date(m.time || Date.now()).toLocaleString();
          conteudo += `[${hora}] ${m.fromName || m.from}: ${m.text}\n`;
        });

        const blob = new Blob([conteudo], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Atendimento_${selectedConversation.protocol || selectedConversation.id}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (e) {
        alert('Erro ao exportar histórico.');
      }
    });
  }

  // =========================================================================
  // FILTROS & BUSCA
  // =========================================================================
  filterTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      filterTabs.forEach(b => {
        b.classList.remove('active');
        b.style.background = 'rgba(255,255,255,0.05)';
        b.style.borderColor = 'rgba(255,255,255,0.1)';
        b.style.color = '#94a3b8';
      });
      btn.classList.add('active');
      btn.style.background = 'rgba(0,198,255,0.15)';
      btn.style.borderColor = 'rgba(0,198,255,0.4)';
      btn.style.color = '#38bdf8';

      activeFilter = btn.dataset.filter || 'all';
      renderizarListaConversas();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchTerm = e.target.value.trim();
      renderizarListaConversas();
    });
  }

  if (btnAtualizarFila) {
    btnAtualizarFila.addEventListener('click', () => {
      const icon = btnAtualizarFila.querySelector('i');
      if (icon) icon.classList.add('fa-spin');
      carregarFilaChamados().finally(() => {
        setTimeout(() => {
          if (icon) icon.classList.remove('fa-spin');
        }, 500);
      });
    });
  }

  if (btnLogoutAdmin) {
    btnLogoutAdmin.addEventListener('click', () => {
      const keys = ['tipoUsuario','token','nome','sobrenome','isAdmin','foto','fotoMime','clienteCPF','email','clienteTelefone','clienteId'];
      keys.forEach(k => localStorage.removeItem(k));
      window.location.href = 'index.html';
    });
  }

  // =========================================================================
  // CANAL DE COMUNICAÇÃO BIDIRECIONAL INSTANTÂNEO (BroadcastChannel)
  // =========================================================================
  try {
    const bus = new BroadcastChannel('mix_support_bus');
    bus.onmessage = function (event) {
      const data = event.data;
      if (data && (data.type === 'CLIENT_NEW_MESSAGE' || data.type === 'CLIENT_NEW_TICKET')) {
        carregarFilaChamados();
        if (selectedConversation && (String(selectedConversation.id) === String(data.conversationId) || selectedConversation.protocol === data.protocol)) {
          carregarMensagensConversaAtual();
        }
        if (data.pediuAtendente) {
          playNotificationChime();
          showToast(
            '🔔 Novo Chamado Aberto!',
            `${data.clientName || 'Cliente'} quer falar com um atendente (${data.protocol || ''}).`,
            data.conversationId
          );
        }
      }
    };
  } catch (e) {}

  // =========================================================================
  // MODAL DE CADASTRO E GERENCIAMENTO DE PROTOCOLOS DE RECLAMAÇÃO DO CLIENTE
  // =========================================================================
  function inicializarModalProtocolo() {
    const btnAbrirProtocolo = document.getElementById('btnAbrirProtocolo');
    const modalProtocoloOverlay = document.getElementById('modalProtocoloOverlay');
    const btnFecharModalProt = document.getElementById('btnFecharModalProt') || document.getElementById('btnFecharModalProtocolo');
    const btnCancelarProt = document.getElementById('btnCancelarProt') || document.getElementById('btnCancelarProtocolo');
    const btnDescartarRascunho = document.getElementById('btnDescartarRascunho');
    const btnLimparCamposProt = document.getElementById('btnLimparCamposProt');
    const protDraftAlert = document.getElementById('protDraftAlert') || document.getElementById('protDraftBanner');
    const formProtocoloAtendimento = document.getElementById('formProtocoloAtendimento') || modalProtocoloOverlay?.querySelector('form');

    // Elementos do Protocolo e Busca CPF
    const protBadgeNumero = document.getElementById('protBadgeNumero') || document.getElementById('protNumero');
    const protCpfInput = document.getElementById('protCpfInput') || document.getElementById('protCpfBusca');
    const btnBuscarCpfProt = document.getElementById('btnBuscarCpfProt');
    const protCpfFeedback = document.getElementById('protCpfFeedback');
    const protClienteInfoCard = document.getElementById('protClienteInfoCard');

    // Card de Exibição dos Dados do Banco
    const protClienteNomeExib = document.getElementById('protClienteNomeExib') || document.getElementById('protCliNome');
    const protClienteEmailExib = document.getElementById('protClienteEmailExib') || document.getElementById('protCliEmail');
    const protClienteTelExib = document.getElementById('protClienteTelExib') || document.getElementById('protCliTelefone');
    const protClienteCpfExib = document.getElementById('protClienteCpfExib') || document.getElementById('protCliCpf');
    const protClienteEnderecoExib = document.getElementById('protClienteEnderecoExib') || document.getElementById('protCliEndereco');
    const protClienteCidadeCepExib = document.getElementById('protClienteCidadeCepExib');
    const protClienteTotalPedidosExib = document.getElementById('protClienteTotalPedidosExib') || document.getElementById('protCliTotalPedidosBadge');

    // Campos de Formulário
    const protNomeCliente = document.getElementById('protNomeCliente') || document.getElementById('protCliNomeVal');
    const protEmailCliente = document.getElementById('protEmailCliente') || document.getElementById('protCliEmailVal');
    const protTelefoneCliente = document.getElementById('protTelefoneCliente') || document.getElementById('protCliTelVal');
    const protCpfCliente = document.getElementById('protCpfCliente') || document.getElementById('protCliCpfVal');
    const protCategoria = document.getElementById('protCategoria');
    const protPrioridade = document.getElementById('protPrioridade');
    const protPedido = document.getElementById('protPedido') || document.getElementById('protNumPedido');
    const protStatus = document.getElementById('protStatus');
    const protAssunto = document.getElementById('protAssunto');
    const protDescricao = document.getElementById('protDescricao');
    const protProvidencia = document.getElementById('protProvidencia') || document.getElementById('protAcaoImediata');
    const protAtendente = document.getElementById('protAtendente');
    const protNotificarChat = document.getElementById('protNotificarChat');
    const btnSalvarProtocolo = document.getElementById('btnSalvarProtocolo');

    if (!modalProtocoloOverlay) return;

    if (protAtendente) {
      protAtendente.value = attendantName;
    }

    function obterDraftKey() {
      if (selectedConversation && selectedConversation.id) {
        return `mix_draft_prot_${selectedConversation.id}`;
      }
      return 'mix_draft_prot_last';
    }

    function gerarNovoNumeroProtocolo() {
      const now = new Date();
      const ano = now.getFullYear();
      const mes = String(now.getMonth() + 1).padStart(2, '0');
      const dia = String(now.getDate()).padStart(2, '0');
      const rand = Math.floor(1000 + Math.random() * 9000);
      return `PROT-${ano}${mes}${dia}-${rand}`;
    }

    function formatarCpfInput(valor) {
      const apenasDigitos = String(valor || '').replace(/\D/g, '').slice(0, 11);
      return apenasDigitos
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    }

    function salvarRascunhoAtual() {
      const numProt = (protBadgeNumero ? (protBadgeNumero.value || protBadgeNumero.textContent) : '') || '';
      const draft = {
        numero: numProt,
        cpfInput: protCpfInput ? protCpfInput.value : '',
        nomeCliente: protNomeCliente ? protNomeCliente.value : '',
        emailCliente: protEmailCliente ? protEmailCliente.value : '',
        telefoneCliente: protTelefoneCliente ? protTelefoneCliente.value : '',
        cpfCliente: protCpfCliente ? protCpfCliente.value : '',
        categoria: protCategoria ? protCategoria.value : '',
        prioridade: protPrioridade ? protPrioridade.value : 'media',
        pedido: protPedido ? protPedido.value : '',
        status: protStatus ? protStatus.value : 'aberto',
        assunto: protAssunto ? protAssunto.value : '',
        descricao: protDescricao ? protDescricao.value : '',
        providencia: protProvidencia ? protProvidencia.value : '',
        cardVisivel: protClienteInfoCard ? protClienteInfoCard.style.display !== 'none' : false,
        cardData: {
          nome: protClienteNomeExib ? protClienteNomeExib.textContent : '',
          email: protClienteEmailExib ? protClienteEmailExib.textContent : '',
          tel: protClienteTelExib ? protClienteTelExib.textContent : '',
          cpf: protClienteCpfExib ? protClienteCpfExib.textContent : '',
          endereco: protClienteEnderecoExib ? protClienteEnderecoExib.textContent : '',
          cidadeCep: protClienteCidadeCepExib ? protClienteCidadeCepExib.textContent : '',
          pedidos: protClienteTotalPedidosExib ? protClienteTotalPedidosExib.textContent : ''
        },
        conversationId: selectedConversation ? selectedConversation.id : null,
        timestamp: Date.now()
      };

      const key = obterDraftKey();
      try {
        localStorage.setItem(key, JSON.stringify(draft));
        localStorage.setItem('mix_draft_prot_last', JSON.stringify(draft));
      } catch (e) {}
    }

    function restaurarRascunhoSeHouver() {
      const key = obterDraftKey();
      let rawDraft = localStorage.getItem(key);
      if (!rawDraft) {
        rawDraft = localStorage.getItem('mix_draft_prot_last');
      }

      if (!rawDraft) return false;

      try {
        const draft = JSON.parse(rawDraft);
        if (!draft || typeof draft !== 'object') return false;

        const numProt = draft.numero || gerarNovoNumeroProtocolo();
        if (protBadgeNumero) {
          if ('value' in protBadgeNumero) protBadgeNumero.value = numProt;
          protBadgeNumero.textContent = numProt;
        }

        if (protCpfInput && draft.cpfInput) protCpfInput.value = draft.cpfInput;
        if (protNomeCliente && draft.nomeCliente) protNomeCliente.value = draft.nomeCliente;
        if (protEmailCliente && draft.emailCliente) protEmailCliente.value = draft.emailCliente;
        if (protTelefoneCliente && draft.telefoneCliente) protTelefoneCliente.value = draft.telefoneCliente;
        if (protCpfCliente && draft.cpfCliente) protCpfCliente.value = draft.cpfCliente;

        if (protCategoria && draft.categoria) protCategoria.value = draft.categoria;
        if (protPrioridade && draft.prioridade) protPrioridade.value = draft.prioridade;
        if (protPedido && draft.pedido) protPedido.value = draft.pedido;
        if (protStatus && draft.status) protStatus.value = draft.status;
        if (protAssunto && draft.assunto) protAssunto.value = draft.assunto;
        if (protDescricao && draft.descricao) protDescricao.value = draft.descricao;
        if (protProvidencia && draft.providencia) protProvidencia.value = draft.providencia;

        if (draft.cardVisivel && draft.cardData && (draft.cardData.nome || draft.cardData.cpf)) {
          if (protClienteNomeExib) protClienteNomeExib.textContent = draft.cardData.nome || '-';
          if (protClienteEmailExib) protClienteEmailExib.textContent = draft.cardData.email || '-';
          if (protClienteTelExib) protClienteTelExib.textContent = draft.cardData.tel || '-';
          if (protClienteCpfExib) protClienteCpfExib.textContent = draft.cardData.cpf || '-';
          if (protClienteEnderecoExib) protClienteEnderecoExib.textContent = draft.cardData.endereco || '-';
          if (protClienteCidadeCepExib) protClienteCidadeCepExib.textContent = draft.cardData.cidadeCep || '-';
          if (protClienteTotalPedidosExib) protClienteTotalPedidosExib.textContent = draft.cardData.pedidos || '0 pedidos realizados';

          if (protClienteInfoCard) protClienteInfoCard.style.display = 'block';
        }

        if (protDraftAlert) {
          protDraftAlert.style.display = 'flex';
        }
        return true;
      } catch (err) {
        console.warn('Erro ao restaurar rascunho de protocolo:', err);
        return false;
      }
    }

    function descartarRascunho() {
      const key = obterDraftKey();
      localStorage.removeItem(key);
      localStorage.removeItem('mix_draft_prot_last');

      limparTodosOsCampos(true);
      if (protDraftAlert) protDraftAlert.style.display = 'none';
      showToast('ℹ️ Rascunho Descartado', 'Formulário limpo para um novo atendimento.');
    }

    function limparTodosOsCampos(gerarNovoNumero = false) {
      if (protCpfInput) protCpfInput.value = '';
      if (protCpfFeedback) {
        protCpfFeedback.style.display = 'none';
        protCpfFeedback.textContent = '';
      }
      if (protClienteInfoCard) protClienteInfoCard.style.display = 'none';

      if (protNomeCliente) protNomeCliente.value = '';
      if (protEmailCliente) protEmailCliente.value = '';
      if (protTelefoneCliente) protTelefoneCliente.value = '';
      if (protCpfCliente) protCpfCliente.value = '';

      if (protCategoria) protCategoria.selectedIndex = 0;
      if (protPrioridade) protPrioridade.value = 'media';
      if (protPedido) protPedido.value = '';
      if (protStatus) protStatus.value = 'aberto';
      if (protAssunto) protAssunto.value = '';
      if (protDescricao) protDescricao.value = '';
      if (protProvidencia) protProvidencia.value = '';
      if (protAtendente) protAtendente.value = attendantName;

      if (gerarNovoNumero) {
        const numProt = gerarNovoNumeroProtocolo();
        if (protBadgeNumero) {
          if ('value' in protBadgeNumero) protBadgeNumero.value = numProt;
          protBadgeNumero.textContent = numProt;
        }
        preencherComDadosConversaAtual();
      }
    }

    function preencherComDadosConversaAtual() {
      if (!selectedConversation) return;

      const nomeCliente = formatarNomeCliente(selectedConversation.name || '');
      if (protNomeCliente && !protNomeCliente.value) protNomeCliente.value = nomeCliente;

      if (selectedConversation.email && protEmailCliente && !protEmailCliente.value) {
        protEmailCliente.value = selectedConversation.email;
      }

      if (selectedConversation.phone && protTelefoneCliente && !protTelefoneCliente.value) {
        protTelefoneCliente.value = selectedConversation.phone;
      }

      if (selectedConversation.cpf) {
        const cpfFmt = formatarCpfInput(selectedConversation.cpf);
        if (protCpfInput && !protCpfInput.value) protCpfInput.value = cpfFmt;
        if (protCpfCliente && !protCpfCliente.value) protCpfCliente.value = cpfFmt;
        buscarCpfNoServidor(selectedConversation.cpf, false);
      }
    }

    async function buscarCpfNoServidor(cpfBruto, exibirFeedback = true) {
      const digitos = String(cpfBruto || '').replace(/\D/g, '');
      if (digitos.length !== 11) {
        if (exibirFeedback) {
          if (protCpfFeedback) {
            protCpfFeedback.className = 'prot-feedback-msg error';
            protCpfFeedback.textContent = 'Por favor, informe um CPF válido com 11 dígitos.';
            protCpfFeedback.style.display = 'block';
          }
        }
        return;
      }

      const btnIcon = btnBuscarCpfProt ? btnBuscarCpfProt.querySelector('i') : null;
      if (btnIcon) btnIcon.className = 'fa-solid fa-spinner fa-spin';

      try {
        const resp = await fetch(`${apiBase}/api/cliente?cpf=${encodeURIComponent(digitos)}`);
        if (resp.ok) {
          const cli = await resp.json();

          const nomeCompleto = cli.nomeCompleto || [cli.nome, cli.sobrenome].filter(Boolean).join(' ') || 'Cliente';
          const cpfFormatado = formatarCpfInput(cli.cpf || digitos);
          const email = cli.email || 'Não informado';
          const telefone = cli.telefone || cli.celular || 'Não informado';

          // Endereço
          let enderecoLinha1 = 'Endereço não cadastrado';
          let enderecoLinha2 = '-';
          if (cli.endereco || cli.rua) {
            const rua = cli.endereco || cli.rua || '';
            const num = cli.numero ? `, nº ${cli.numero}` : ', S/N';
            const compl = cli.complemento ? ` (${cli.complemento})` : '';
            const bairro = cli.bairro ? ` - ${cli.bairro}` : '';
            enderecoLinha1 = `${rua}${num}${compl}${bairro}`;
            enderecoLinha2 = `${cli.cidade || ''}/${cli.estado || ''} - CEP ${cli.cep || ''}`;
          }

          const totalPedidos = cli.totalPedidos || 0;

          // Atualiza o card visual
          if (protClienteNomeExib) protClienteNomeExib.textContent = nomeCompleto;
          if (protClienteEmailExib) protClienteEmailExib.textContent = email;
          if (protClienteTelExib) protClienteTelExib.textContent = telefone;
          if (protClienteCpfExib) protClienteCpfExib.textContent = cpfFormatado;
          if (protClienteEnderecoExib) protClienteEnderecoExib.textContent = enderecoLinha1;
          if (protClienteCidadeCepExib) protClienteCidadeCepExib.textContent = enderecoLinha2;
          if (protClienteTotalPedidosExib) {
            protClienteTotalPedidosExib.textContent = `${totalPedidos} pedido(s) realizados`;
          }

          // Pré-preenche os inputs de formulário
          if (protNomeCliente && (!protNomeCliente.value || protNomeCliente.value === 'Cliente')) {
            protNomeCliente.value = nomeCompleto;
          }
          if (protEmailCliente && !protEmailCliente.value) protEmailCliente.value = email !== 'Não informado' ? email : '';
          if (protTelefoneCliente && !protTelefoneCliente.value) protTelefoneCliente.value = telefone !== 'Não informado' ? telefone : '';
          if (protCpfCliente) protCpfCliente.value = cpfFormatado;

          if (protClienteInfoCard) {
            protClienteInfoCard.style.display = 'block';
          }

          if (protCpfFeedback) {
            protCpfFeedback.className = 'prot-feedback-msg success';
            protCpfFeedback.innerHTML = `<i class="fa-solid fa-circle-check"></i> Cliente verificado no banco de dados (${nomeCompleto}).`;
            protCpfFeedback.style.display = 'block';
          }

          salvarRascunhoAtual();

          if (exibirFeedback) {
            showToast('✅ Cliente Localizado', `Dados de ${nomeCompleto} carregados do banco de dados!`);
          }
        } else {
          if (protCpfFeedback) {
            protCpfFeedback.className = 'prot-feedback-msg warning';
            protCpfFeedback.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> CPF não encontrado no cadastro. Você pode preencher os dados manualmente.`;
            protCpfFeedback.style.display = 'block';
          }
          if (protCpfCliente && !protCpfCliente.value) {
            protCpfCliente.value = formatarCpfInput(digitos);
          }
        }
      } catch (err) {
        console.error('Erro ao consultar CPF:', err);
        if (protCpfFeedback) {
          protCpfFeedback.className = 'prot-feedback-msg error';
          protCpfFeedback.textContent = 'Erro ao consultar banco de dados. Tente novamente.';
          protCpfFeedback.style.display = 'block';
        }
      } finally {
        if (btnIcon) btnIcon.className = 'fa-solid fa-database';
      }
    }

    function abrirModal() {
      modalProtocoloOverlay.style.display = 'flex';
      modalProtocoloOverlay.setAttribute('aria-hidden', 'false');

      const restaurou = restaurarRascunhoSeHouver();
      if (!restaurou) {
        const numProt = gerarNovoNumeroProtocolo();
        if (protBadgeNumero) {
          if ('value' in protBadgeNumero) protBadgeNumero.value = numProt;
          protBadgeNumero.textContent = numProt;
        }
        preencherComDadosConversaAtual();
      }

      if (protAtendente) protAtendente.value = attendantName;

      if (protCpfInput && !protCpfInput.value) {
        protCpfInput.focus();
      } else if (protDescricao) {
        protDescricao.focus();
      }
    }

    function fecharModal() {
      salvarRascunhoAtual();
      modalProtocoloOverlay.style.display = 'none';
      modalProtocoloOverlay.setAttribute('aria-hidden', 'true');
    }

    if (btnAbrirProtocolo) {
      btnAbrirProtocolo.addEventListener('click', abrirModal);
    }

    if (btnFecharModalProt) {
      btnFecharModalProt.addEventListener('click', fecharModal);
    }

    if (btnCancelarProt) {
      btnCancelarProt.addEventListener('click', fecharModal);
    }

    if (btnDescartarRascunho) {
      btnDescartarRascunho.addEventListener('click', descartarRascunho);
    }

    if (btnLimparCamposProt) {
      btnLimparCamposProt.addEventListener('click', () => limparTodosOsCampos(false));
    }

    modalProtocoloOverlay.addEventListener('click', (e) => {
      if (e.target === modalProtocoloOverlay) {
        fecharModal();
      }
    });

    if (protCpfInput) {
      protCpfInput.addEventListener('input', (e) => {
        e.target.value = formatarCpfInput(e.target.value);
        salvarRascunhoAtual();
        if (e.target.value.replace(/\D/g, '').length === 11) {
          buscarCpfNoServidor(e.target.value, false);
        }
      });

      protCpfInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          buscarCpfNoServidor(protCpfInput.value, true);
        }
      });
    }

    if (btnBuscarCpfProt) {
      btnBuscarCpfProt.addEventListener('click', () => {
        buscarCpfNoServidor(protCpfInput ? protCpfInput.value : '', true);
      });
    }

    const camposOuvintes = [
      protNomeCliente, protEmailCliente, protTelefoneCliente, protCpfCliente,
      protCategoria, protPrioridade, protPedido, protStatus,
      protAssunto, protDescricao, protProvidencia
    ];
    camposOuvintes.forEach(cmp => {
      if (cmp) {
        cmp.addEventListener('input', salvarRascunhoAtual);
        cmp.addEventListener('change', salvarRascunhoAtual);
      }
    });

    // Submissão do Protocolo
    async function submeterProtocolo(e) {
      if (e && e.preventDefault) e.preventDefault();

      const numProt = (protBadgeNumero ? (protBadgeNumero.value || protBadgeNumero.textContent) : '') || gerarNovoNumeroProtocolo();
      const nomeCli = (protNomeCliente && protNomeCliente.value.trim()) ||
        (selectedConversation ? formatarNomeCliente(selectedConversation.name) : 'Cliente');
      const emailCli = (protEmailCliente && protEmailCliente.value.trim()) ||
        (selectedConversation && selectedConversation.email) || '';
      const telCli = (protTelefoneCliente && protTelefoneCliente.value.trim()) ||
        (selectedConversation && selectedConversation.phone) || '';
      const cpfCli = (protCpfCliente && protCpfCliente.value.trim()) ||
        (protCpfInput && protCpfInput.value.trim()) || '';
      const categoria = (protCategoria && protCategoria.value) || 'Outro Motivo';
      const prioridade = (protPrioridade && protPrioridade.value) || 'media';
      const pedidoNum = (protPedido && protPedido.value.trim()) || '';
      const status = (protStatus && protStatus.value) || 'aberto';
      const assunto = (protAssunto && protAssunto.value.trim()) || `Reclamação de ${nomeCli} (${categoria})`;
      const descricao = (protDescricao && protDescricao.value.trim()) || '';
      const providencia = (protProvidencia && protProvidencia.value.trim()) || '';
      const enderecoCli = (protClienteEnderecoExib && protClienteEnderecoExib.textContent !== '-') ? protClienteEnderecoExib.textContent : '';

      if (!descricao) {
        alert('Por favor, informe a descrição detalhada do problema relatado pelo cliente.');
        if (protDescricao) protDescricao.focus();
        return;
      }

      if (btnSalvarProtocolo) {
        btnSalvarProtocolo.disabled = true;
        btnSalvarProtocolo.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Registrando Chamado...';
      }

      try {
        const payload = {
          numero: numProt,
          clienteNome: nomeCli,
          clienteEmail: emailCli,
          clienteTelefone: telCli,
          clienteCpf: cpfCli,
          clienteEndereco: enderecoCli,
          categoria,
          prioridade,
          numeroPedido: pedidoNum,
          assunto,
          descricao,
          acaoImediata: providencia,
          status,
          atendenteNome: attendantName,
          conversationId: selectedConversation ? selectedConversation.id : null
        };

        const resp = await fetch(`${apiBase}/api/protocolos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!resp.ok) {
          throw new Error(`Servidor respondeu com código ${resp.status}`);
        }

        const dataRes = await resp.json();
        const finalNumero = dataRes.protocolo?.numero || numProt;

        // Se marcado para notificar no chat
        const querNotificar = protNotificarChat ? protNotificarChat.checked : true;
        if (querNotificar && selectedConversation && selectedConversation.id) {
          const cid = String(selectedConversation.id);
          const msgConfirmacao = `📋 **PROTOCOLO DE RECLAMAÇÃO REGISTRADO COM SUCESSO**\n\n` +
            `• **Número do Protocolo:** \`${finalNumero}\`\n` +
            `• **Titular:** ${nomeCli}\n` +
            (cpfCli ? `• **CPF:** ${cpfCli}\n` : '') +
            `• **Categoria:** ${categoria}\n` +
            (pedidoNum ? `• **Pedido Relacionado:** ${pedidoNum}\n` : '') +
            `• **Prioridade:** ${prioridade.toUpperCase()}\n` +
            `• **Status:** ${status.toUpperCase()}\n` +
            (providencia ? `• **Tratativa Inicial:** ${providencia}\n` : '') +
            `• **Atendente:** ${attendantName}\n\n` +
            `*Seu protocolo está ativo e registrado no sistema da MIX-PROMOÇÃO. Nossa equipe de SAC já está acompanhando o caso.*`;

          try {
            await fetch(`${apiBase}/api/conversations/${cid}/messages`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                from: 'attendant',
                fromName: attendantName,
                text: msgConfirmacao
              })
            });
            carregarMensagensConversaAtual();
          } catch (eChat) {
            console.warn('Erro ao postar mensagem do protocolo no chat:', eChat);
          }
        }

        // Limpa rascunhos salvos
        const key = obterDraftKey();
        localStorage.removeItem(key);
        localStorage.removeItem('mix_draft_prot_last');

        showToast(
          '✅ Protocolo Criado com Sucesso!',
          `Protocolo #${finalNumero} registrado para ${nomeCli}.`
        );

        limparTodosOsCampos(false);
        if (protDraftAlert) protDraftAlert.style.display = 'none';
        modalProtocoloOverlay.style.display = 'none';
        modalProtocoloOverlay.setAttribute('aria-hidden', 'true');

      } catch (err) {
        console.error('Erro ao salvar protocolo:', err);
        alert('Não foi possível registrar o protocolo no servidor. Verifique a conexão e tente novamente.');
      } finally {
        if (btnSalvarProtocolo) {
          btnSalvarProtocolo.disabled = false;
          btnSalvarProtocolo.innerHTML = '<i class="fa-solid fa-check"></i> Salvar e Registrar Protocolo';
        }
      }
    }

    if (btnSalvarProtocolo) {
      btnSalvarProtocolo.addEventListener('click', submeterProtocolo);
    }
    if (formProtocoloAtendimento) {
      formProtocoloAtendimento.addEventListener('submit', submeterProtocolo);
    }
  }

  // =========================================================================
  // INICIALIZAÇÃO E POLLING CONTÍNUO
  // =========================================================================
  inicializarModalProtocolo();
  carregarFilaChamados();
  pollingQueueInterval = setInterval(carregarFilaChamados, 2500);
  setInterval(verificarInatividadeCliente, 1000);
});
})();