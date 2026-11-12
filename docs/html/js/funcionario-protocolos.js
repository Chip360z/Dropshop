/**
 * MIX-PROMOÇÃO — ACOMPANHAMENTO DE PROTOCOLOS SAC (funcionario-protocolos.js)
 * Painel Executivo para Rastreamento, Filtro e Atualização de Chamados
 */

document.addEventListener("DOMContentLoaded", async () => {
  // Verificação de autenticação (Funcionário ou Administrador)
  const tipoUsuario = localStorage.getItem("tipoUsuario");
  if (tipoUsuario && tipoUsuario !== "Administrador" && tipoUsuario !== "Funcionario") {
    const isFuncionario = window.location.pathname.includes("funcionario");
    window.location.href = isFuncionario ? "login-funcionario.html" : "admin-login.html";
    return;
  }

  // Identificação do Atendente
  const adminNome = (localStorage.getItem('nome') || localStorage.getItem('usuario') || '').trim();
  const adminSobrenome = (localStorage.getItem('sobrenome') || '').trim();
  const attendantName = [adminNome, adminSobrenome].filter(Boolean).join(' ').trim() || 'Atendente Oficial';

  // Configuração do botão Sair
  const btnExitHeader = document.getElementById("btnExitHeader");
  if (btnExitHeader) {
    btnExitHeader.addEventListener("click", () => {
      const keys = ['tipoUsuario','token','nome','sobrenome','isAdmin','foto','fotoMime','clienteCPF','email','clienteTelefone','clienteId','activeClienteSession'];
      keys.forEach(k => { try { localStorage.removeItem(k); } catch(err){} });
      try { sessionStorage.clear(); } catch(err){}
      window.location.href = "index.html";
    });
  }

  // Base da API
  const apiBase = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? `${window.location.protocol}//${window.location.hostname}:3000`
    : (window.AUTH_SERVER || window.location.origin);

  // Elementos do DOM
  const listaEl = document.getElementById("listaProtocolos");
  const msgVazio = document.getElementById("msgVazio");
  const buscaInput = document.getElementById("buscaProtocolo");
  const btnAtualizar = document.getElementById("btnAtualizarProtocolos");
  const filtroBtns = document.querySelectorAll(".filtro-prot-btn");

  // Modal de Detalhes
  const modalOverlay = document.getElementById("modalDetalhesProtocolo");
  const btnFecharModal = document.getElementById("fecharModalProt");
  const btnSalvarProt = document.getElementById("btnSalvarDetalhesProt");
  const formDetalhes = document.getElementById("formDetalhesProtocolo");

  // Estado Local
  let cacheProtocolos = [];
  let filtroAtual = "todos";
  let termoBusca = "";
  let protocoloSelecionado = null;

  // Relógio e Data em tempo real
  function iniciarRelogio() {
    const horaEl = document.getElementById("relogioSACHora");
    const dataEl = document.getElementById("dataSACTexto");
    if (!horaEl && !dataEl) return;

    function atualizar() {
      const now = new Date();
      if (horaEl) horaEl.textContent = now.toLocaleTimeString("pt-BR", { hour12: false });
      if (dataEl) dataEl.textContent = now.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
    }
    atualizar();
    setInterval(atualizar, 1000);
  }
  iniciarRelogio();

  // Bloqueio do menu de contexto em computadores externos
  document.addEventListener('contextmenu', (e) => {
    const isDev = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (!isDev) {
      e.preventDefault();
    }
  });

  // Filtros por Status
  filtroBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelector(".filtro-prot-btn.ativo")?.classList.remove("ativo");
      btn.classList.add("ativo");
      filtroAtual = btn.dataset.filtro || "todos";
      renderizarProtocolos();
    });
  });

  // Busca em tempo real
  if (buscaInput) {
    buscaInput.addEventListener("input", (e) => {
      termoBusca = e.target.value.toLowerCase().trim();
      renderizarProtocolos();
    });
  }

  // Botão Atualizar
  if (btnAtualizar) {
    btnAtualizar.addEventListener("click", async () => {
      const ic = btnAtualizar.querySelector("i");
      if (ic) ic.classList.add("fa-spin");
      await carregarProtocolos();
      setTimeout(() => {
        if (ic) ic.classList.remove("fa-spin");
      }, 500);
    });
  }

  // Carregar Protocolos do Servidor
  async function carregarProtocolos() {
    try {
      const resp = await fetch(`${apiBase}/api/protocolos`);
      if (resp.ok) {
        const dados = await resp.json();
        cacheProtocolos = Array.isArray(dados) ? dados : (dados.protocolos || []);
        localStorage.setItem("mix_protocolos_cache", JSON.stringify(cacheProtocolos));
      } else {
        throw new Error(`Status ${resp.status}`);
      }
    } catch (err) {
      console.warn("Erro ao buscar protocolos da API, usando cache local:", err);
      const cache = localStorage.getItem("mix_protocolos_cache");
      if (cache) {
        try { cacheProtocolos = JSON.parse(cache); } catch (e) {}
      }
    }

    // Se ainda vazio, tenta carregar dados de reclamações como fallback de protocolos
    if (!cacheProtocolos || cacheProtocolos.length === 0) {
      const recl = localStorage.getItem("mixReclamacoes");
      if (recl) {
        try {
          const recArr = JSON.parse(recl);
          cacheProtocolos = recArr.map(r => ({
            id: r.id,
            numero: r.protocolo || `PROT-2026-${String(r.id).padStart(4, '0')}`,
            clienteNome: r.nome || "Cliente",
            clienteEmail: r.email || "",
            clienteTelefone: r.telefone || "",
            clienteCpf: r.cpf || "",
            clienteEndereco: r.endereco || "",
            categoria: r.assunto || "Reclamação Geral",
            prioridade: "Normal",
            numeroPedido: r.numeroPedido || "",
            descricao: r.reclamacao || "",
            acaoImediata: "",
            status: r.status === "respondida" ? "Resolvido" : "Aberto",
            atendenteNome: "SAC Mix-Promoção",
            createdAt: r.data || new Date().toISOString()
          }));
        } catch (e) {}
      }
    }

    renderizarProtocolos();
  }

  function atualizarKpis() {
    const total = cacheProtocolos.length;
    const abertos = cacheProtocolos.filter(p => p.status === "Aberto" || p.status === "pendente").length;
    const andamento = cacheProtocolos.filter(p => p.status === "Em Andamento" || p.status === "Aguardando Cliente").length;
    const resolvidos = cacheProtocolos.filter(p => p.status === "Resolvido" || p.status === "respondida" || p.status === "Finalizado").length;

    const elTotal = document.getElementById("kpiTotalProt");
    const elAbertos = document.getElementById("kpiAbertoProt");
    const elAndamento = document.getElementById("kpiAndamentoProt");
    const elResolvidos = document.getElementById("kpiResolvidoProt");

    if (elTotal) elTotal.textContent = total;
    if (elAbertos) elAbertos.textContent = abertos;
    if (elAndamento) elAndamento.textContent = andamento;
    if (elResolvidos) elResolvidos.textContent = resolvidos;

    // Badges dos Filtros
    const bTodos = document.getElementById("badgeProtTodos");
    const bAberto = document.getElementById("badgeProtAberto");
    const bAndamento = document.getElementById("badgeProtAndamento");
    const bAguardando = document.getElementById("badgeProtAguardando");
    const bResolvido = document.getElementById("badgeProtResolvido");

    if (bTodos) bTodos.textContent = total;
    if (bAberto) bAberto.textContent = abertos;
    if (bAndamento) bAndamento.textContent = cacheProtocolos.filter(p => p.status === "Em Andamento").length;
    if (bAguardando) bAguardando.textContent = cacheProtocolos.filter(p => p.status === "Aguardando Cliente").length;
    if (bResolvido) bResolvido.textContent = resolvidos;
  }

  function normalizarStatusClasse(status) {
    const s = String(status || '').toLowerCase();
    if (s.includes('aberto') || s.includes('pendente')) return 'aberto';
    if (s.includes('andamento')) return 'em-andamento';
    if (s.includes('aguardando')) return 'aguardando-cliente';
    if (s.includes('resolvido') || s.includes('finalizado')) return 'resolvido';
    return 'aberto';
  }

  function normalizarPrioridadeClasse(prioridade) {
    const p = String(prioridade || '').toLowerCase();
    if (p.includes('urgente')) return 'urgente';
    if (p.includes('alta')) return 'alta';
    if (p.includes('baixa')) return 'baixa';
    return 'normal';
  }

  function escaparHtml(str) {
    const div = document.createElement("div");
    div.textContent = str || "";
    return div.innerHTML;
  }

  function formatarDataHora(val) {
    if (!val) return "Data não informada";
    try {
      const d = new Date(val);
      if (!isNaN(d.getTime())) {
        return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
      }
    } catch (e) {}
    return String(val);
  }

  function renderizarProtocolos() {
    let filtrados = [...cacheProtocolos];

    // Filtro por Status
    if (filtroAtual !== "todos") {
      filtrados = filtrados.filter(p => {
        const s = String(p.status || '').toLowerCase();
        const f = filtroAtual.toLowerCase();
        if (f === 'aberto') return s.includes('aberto') || s.includes('pendente');
        if (f === 'em andamento') return s.includes('andamento');
        if (f === 'aguardando cliente') return s.includes('aguardando');
        if (f === 'resolvido') return s.includes('resolvido') || s.includes('finalizado') || s.includes('respondida');
        return s === f;
      });
    }

    // Busca textual
    if (termoBusca) {
      filtrados = filtrados.filter(p => {
        const num = String(p.numero || '').toLowerCase();
        const nome = String(p.clienteNome || '').toLowerCase();
        const cpf = String(p.clienteCpf || '').toLowerCase();
        const email = String(p.clienteEmail || '').toLowerCase();
        const tel = String(p.clienteTelefone || '').toLowerCase();
        const cat = String(p.categoria || '').toLowerCase();
        const ped = String(p.numeroPedido || '').toLowerCase();
        const desc = String(p.descricao || '').toLowerCase();
        return num.includes(termoBusca) ||
               nome.includes(termoBusca) ||
               cpf.includes(termoBusca) ||
               email.includes(termoBusca) ||
               tel.includes(termoBusca) ||
               cat.includes(termoBusca) ||
               ped.includes(termoBusca) ||
               desc.includes(termoBusca);
      });
    }

    // Ordenação: mais recentes primeiro
    filtrados.sort((a, b) => {
      const dataA = new Date(a.createdAt || a.data || 0).getTime();
      const dataB = new Date(b.createdAt || b.data || 0).getTime();
      return dataB - dataA;
    });

    atualizarKpis();

    if (!listaEl) return;

    if (filtrados.length === 0) {
      listaEl.innerHTML = `
        <div class="protocolos-vazio">
          <i class="fa-solid fa-file-shield"></i>
          <h3>Nenhum Protocolo Encontrado</h3>
          <p>${termoBusca ? 'Nenhum resultado corresponde à sua busca por "' + escaparHtml(termoBusca) + '". Tente com outros dados.' : 'Não há protocolos registrados neste filtro no momento. Novos protocolos abertos no chat aparecerão aqui.'}</p>
        </div>`;
      return;
    }

    listaEl.innerHTML = filtrados.map(p => {
      const stClass = normalizarStatusClasse(p.status);
      const prClass = normalizarPrioridadeClasse(p.prioridade);
      const dataFormatada = formatarDataHora(p.createdAt || p.data);
      const hasPedido = p.numeroPedido && String(p.numeroPedido).trim().length > 0;
      const temChat = p.conversationId;

      return `
        <article class="prot-card status-${stClass}" data-id="${p.id || p.numero}">
          <div class="prot-card-header">
            <div class="prot-card-numero-wrap">
              <span class="prot-card-numero">${escaparHtml(p.numero)}</span>
              <button type="button" class="btn-copy-prot" data-copy="${escaparHtml(p.numero)}" title="Copiar Número do Protocolo">
                <i class="fa-regular fa-copy"></i>
              </button>
            </div>
            <div class="prot-card-badges">
              <span class="badge-prioridade ${prClass}">Prioridade: ${escaparHtml(p.prioridade || 'Normal')}</span>
              <span class="badge-status-prot ${stClass}">
                <i class="fa-solid fa-circle" style="font-size:0.5rem;"></i>
                ${escaparHtml(p.status || 'Aberto')}
              </span>
            </div>
          </div>

          <!-- Informações do Cliente Cadastrado -->
          <div class="prot-cliente-strip">
            <div class="prot-info-item">
              <span class="lbl">Cliente Titular</span>
              <span class="val">${escaparHtml(p.clienteNome || 'Cliente Não Identificado')}</span>
            </div>
            ${p.clienteCpf ? `
            <div class="prot-info-item">
              <span class="lbl">CPF</span>
              <span class="val">${escaparHtml(p.clienteCpf)}</span>
            </div>` : ''}
            ${p.clienteTelefone ? `
            <div class="prot-info-item">
              <span class="lbl">Telefone / WhatsApp</span>
              <span class="val">${escaparHtml(p.clienteTelefone)}</span>
            </div>` : ''}
            ${p.clienteEmail ? `
            <div class="prot-info-item">
              <span class="lbl">E-mail</span>
              <span class="val">${escaparHtml(p.clienteEmail)}</span>
            </div>` : ''}
            ${p.clienteEndereco ? `
            <div class="prot-info-item" style="grid-column: 1 / -1;">
              <span class="lbl">Endereço de Entrega Cadastrado</span>
              <span class="val" style="font-size:0.83rem; font-weight:normal;">${escaparHtml(p.clienteEndereco)}</span>
            </div>` : ''}
          </div>

          <!-- Detalhes da Manifestação -->
          <div class="prot-detalhes-bloco">
            <div class="prot-categoria-row">
              <span class="prot-cat-tag">
                <i class="fa-solid fa-tag"></i> ${escaparHtml(p.categoria || 'Geral')}
              </span>
              ${hasPedido ? `
              <span class="prot-pedido-tag">
                <i class="fa-solid fa-receipt"></i> Pedido: ${escaparHtml(p.numeroPedido)}
              </span>` : ''}
            </div>

            <div class="prot-desc-box">
              <strong>Relato do Cliente:</strong><br />
              ${escaparHtml(p.descricao)}
            </div>

            ${p.acaoImediata ? `
            <div class="prot-acao-box">
              <strong><i class="fa-solid fa-bolt"></i> Tratativa Inicial Registrada:</strong>
              ${escaparHtml(p.acaoImediata)}
            </div>` : ''}

            ${(p.respostas && p.respostas.length > 0) ? `
            <div class="prot-acao-box" style="background:rgba(56,189,248,0.08); border-color:rgba(56,189,248,0.25);">
              <strong style="color:#38bdf8;"><i class="fa-solid fa-clock-rotate-left"></i> Histórico de Respostas / Despacho (${p.respostas.length}):</strong>
              ${p.respostas.map(r => `<div style="margin-top:4px; font-size:0.82rem;">• <em>${escaparHtml(r.atendente || 'SAC')} (${escaparHtml(r.data || '')}):</em> ${escaparHtml(r.texto)}</div>`).join('')}
            </div>` : ''}
          </div>

          <div class="prot-card-footer">
            <div class="prot-meta-footer">
              <span><i class="fa-regular fa-calendar"></i> Aberto em: ${dataFormatada}</span>
              ${p.atendenteNome ? `<span><i class="fa-solid fa-user-check"></i> Atendente: ${escaparHtml(p.atendenteNome)}</span>` : ''}
            </div>
            <div class="prot-card-actions">
              ${temChat ? `
              <a href="admin-chat-center.html?conv=${encodeURIComponent(p.conversationId)}" class="btn-prot-chat" title="Abrir histórico da conversa no chat">
                <i class="fa-solid fa-comments"></i> Chat
              </a>` : ''}
              <button type="button" class="btn-prot-detalhes" data-id="${p.id || p.numero}">
                <i class="fa-solid fa-pen-to-square"></i> Atualizar Status
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    // Eventos de clique nos botões Copiar
    listaEl.querySelectorAll(".btn-copy-prot").forEach(btn => {
      btn.addEventListener("click", () => {
        const text = btn.dataset.copy;
        if (text) {
          navigator.clipboard.writeText(text).then(() => {
            showToast(`📋 Protocolo ${text} copiado para a área de transferência!`);
          });
        }
      });
    });

    // Eventos de clique no botão Atualizar Status
    listaEl.querySelectorAll(".btn-prot-detalhes").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        abrirModalDetalhes(id);
      });
    });
  }

  // Abrir Modal de Detalhes
  function abrirModalDetalhes(id) {
    const proto = cacheProtocolos.find(p => String(p.id) === String(id) || String(p.numero) === String(id));
    if (!proto) return;

    protocoloSelecionado = proto;

    const elNum = document.getElementById("modProtNumero");
    const elCli = document.getElementById("modProtCliente");
    const elCat = document.getElementById("modProtCategoria");
    const elStatus = document.getElementById("modProtStatus");
    const elPrioridade = document.getElementById("modProtPrioridade");
    const elNota = document.getElementById("modProtNovaNota");

    if (elNum) elNum.textContent = proto.numero;
    if (elCli) elCli.textContent = `${proto.clienteNome} ${proto.clienteCpf ? `(${proto.clienteCpf})` : ''}`;
    if (elCat) elCat.textContent = proto.categoria;
    if (elStatus) elStatus.value = proto.status || "Aberto";
    if (elPrioridade) elPrioridade.value = proto.prioridade || "Normal";
    if (elNota) elNota.value = "";

    if (modalOverlay) {
      modalOverlay.style.display = "flex";
      modalOverlay.setAttribute("aria-hidden", "false");
    }
  }

  function fecharModalDetalhes() {
    if (modalOverlay) {
      modalOverlay.style.display = "none";
      modalOverlay.setAttribute("aria-hidden", "true");
    }
  }

  if (btnFecharModal) {
    btnFecharModal.addEventListener("click", fecharModalDetalhes);
  }

  if (modalOverlay) {
    modalOverlay.addEventListener("click", (e) => {
      if (e.target === modalOverlay) fecharModalDetalhes();
    });
  }

  // Salvar Alterações do Protocolo
  if (formDetalhes) {
    formDetalhes.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!protocoloSelecionado) return;

      const novoStatus = document.getElementById("modProtStatus")?.value || protocoloSelecionado.status;
      const novaPrioridade = document.getElementById("modProtPrioridade")?.value || protocoloSelecionado.prioridade;
      const novaNota = document.getElementById("modProtNovaNota")?.value.trim() || "";

      if (btnSalvarProt) {
        btnSalvarProt.disabled = true;
        btnSalvarProt.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';
      }

      try {
        const payload = {
          status: novoStatus,
          prioridade: novaPrioridade,
          respostaTexto: novaNota,
          atendenteNome: attendantName
        };

        const targetId = protocoloSelecionado.id || protocoloSelecionado.numero;
        const resp = await fetch(`${apiBase}/api/protocolos/${encodeURIComponent(targetId)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (resp.ok) {
          protocoloSelecionado.status = novoStatus;
          protocoloSelecionado.prioridade = novaPrioridade;
          if (novaNota) {
            protocoloSelecionado.respostas = protocoloSelecionado.respostas || [];
            protocoloSelecionado.respostas.push({
              texto: novaNota,
              atendente: attendantName,
              data: new Date().toLocaleString("pt-BR")
            });
          }
          localStorage.setItem("mix_protocolos_cache", JSON.stringify(cacheProtocolos));

          showToast(`✅ Protocolo ${protocoloSelecionado.numero} atualizado com sucesso!`);
          fecharModalDetalhes();
          renderizarProtocolos();
        } else {
          throw new Error(`Status ${resp.status}`);
        }
      } catch (err) {
        console.error("Erro ao atualizar protocolo:", err);
        // Fallback local caso offline
        protocoloSelecionado.status = novoStatus;
        protocoloSelecionado.prioridade = novaPrioridade;
        if (novaNota) {
          protocoloSelecionado.respostas = protocoloSelecionado.respostas || [];
          protocoloSelecionado.respostas.push({
            texto: novaNota,
            atendente: attendantName,
            data: new Date().toLocaleString("pt-BR")
          });
        }
        localStorage.setItem("mix_protocolos_cache", JSON.stringify(cacheProtocolos));
        showToast(`✅ Protocolo atualizado localmente!`);
        fecharModalDetalhes();
        renderizarProtocolos();
      } finally {
        if (btnSalvarProt) {
          btnSalvarProt.disabled = false;
          btnSalvarProt.innerHTML = '<i class="fa-solid fa-check"></i> Salvar Atualização';
        }
      }
    });
  }

  // Toast Notificação
  function showToast(mensagem) {
    let container = document.getElementById("protToastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "protToastContainer";
      container.className = "prot-toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "prot-toast";
    toast.innerHTML = `<i class="fa-solid fa-circle-check" style="color:#00ff88;"></i> <span>${escaparHtml(mensagem)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.transition = "opacity 0.3s ease, transform 0.3s ease";
      toast.style.opacity = "0";
      toast.style.transform = "translateX(100%)";
      setTimeout(() => toast.remove(), 350);
    }, 4000);
  }

  // Carga inicial e Polling a cada 5 segundos
  await carregarProtocolos();
  setInterval(carregarProtocolos, 5000);
});
