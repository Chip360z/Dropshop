document.addEventListener("DOMContentLoaded", () => {
  // Previne chamadas ou inicialização do modelo local experimental do Chrome (Gemini Nano)
  try {
    if (typeof window !== "undefined" && window.ai && typeof window.ai === "object") {
      Object.freeze(window.ai);
    }
  } catch (_) {}

  // 1. Verificação de Acesso: Apenas Administrador ou Funcionário
  const tipoUsuario = (localStorage.getItem("tipoUsuario") || "").toLowerCase();
  if (tipoUsuario !== "administrador" && tipoUsuario !== "admin" && tipoUsuario !== "funcionario") {
    alert("Acesso restrito ao Painel Administrativo.");
    const isHtmlDir = window.location.pathname.includes("/html/");
    window.location.href = isHtmlDir ? "index.html" : "./index.html";
    return;
  }

  // Configuração do botão de Logout no Cabeçalho
  const btnExitHeader = document.getElementById("btnExitHeader");
  if (btnExitHeader) {
    btnExitHeader.addEventListener("click", () => {
      const keys = [
        'tipoUsuario', 'token', 'nome', 'sobrenome', 'isAdmin',
        'foto', 'fotoMime', 'fotoPerfil', 'userPhotoDataUrl', 'mix_user_photo',
        'clienteId', 'clienteCPF', 'email', 'clienteEmail', 'clienteTelefone',
        'activeClienteSession'
      ];
      keys.forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
      try { sessionStorage.clear(); } catch (e) {}
      window.location.href = window.location.pathname.includes("/html/") ? "index.html" : "./index.html";
    });
  }

  // Relógio e Data em tempo real no Cabeçalho
  function atualizarRelogioTopo() {
    const clockEl = document.getElementById("wppLiveClock");
    const phoneClockEl = document.getElementById("phoneClock");
    const mockupMsgTime = document.getElementById("mockupMsgTime");

    const agora = new Date();
    const formatoData = new Intl.DateTimeFormat("pt-BR", {
      weekday: "short",
      day: "numeric",
      month: "short"
    }).format(agora);
    const hora = agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const horaCurta = agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

    if (clockEl) clockEl.textContent = `${formatoData} • ${hora}`;
    if (phoneClockEl) phoneClockEl.textContent = horaCurta;
    if (mockupMsgTime) mockupMsgTime.textContent = horaCurta;
  }
  atualizarRelogioTopo();
  setInterval(atualizarRelogioTopo, 1000);

  // Toast Flutuante
  function mostrarToast(tipo, texto) {
    const toast = document.getElementById("wppToastNotification");
    if (!toast) return;
    toast.className = `wpp-toast ${tipo}`;
    toast.innerHTML = `<i class="fa-solid ${tipo === 'success' ? 'fa-circle-check' : 'fa-triangle-exclamation'}"></i> <span>${texto}</span>`;
    toast.style.display = "flex";
    setTimeout(() => {
      toast.style.display = "none";
    }, 4000);
  }

  // ===== GERENCIAMENTO DE ABAS =====
  const tabButtons = document.querySelectorAll(".wpp-tab-btn");
  const tabContents = document.querySelectorAll(".wpp-tab-content");

  tabButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const targetTab = btn.getAttribute("data-tab");
      tabButtons.forEach(b => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      tabContents.forEach(c => c.classList.remove("active"));

      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      const targetContent = document.getElementById(targetTab);
      if (targetContent) targetContent.classList.add("active");

      // Se for a aba do mockup, sincroniza a mensagem
      if (targetTab === "tab-mockup") {
        sincronizarMockupAoVivo();
      }
    });
  });

  const btnIrParaMockup = document.getElementById("btnIrParaMockup");
  if (btnIrParaMockup) {
    btnIrParaMockup.addEventListener("click", () => {
      const tabMockupBtn = document.querySelector('.wpp-tab-btn[data-tab="tab-mockup"]');
      if (tabMockupBtn) tabMockupBtn.click();
    });
  }

  // ===== BASE DA API =====
  // Se a página estiver rodando diretamente no backend (porta 3000) usa rotas relativas; caso contrário (Live Server 5500, 5501, 5502 ou file://) usa http://localhost:3000
  const isDirectBackend = window.location.port === "3000" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
  const apiBase = isDirectBackend ? "" : "http://localhost:3000";

  // ===== ESTADO GERAL DA APLICAÇÃO =====
  let produtosCatalogo = [];
  let produtosPromocionais = [];
  let produtoFocoIndex = 0;
  let isEnviandoSequencial = false;
  let clientesBanco = [];
  let statusGrupoVipClientes = JSON.parse(localStorage.getItem("mixWppStatusGrupoClientes") || "{}");
  let historicoEnvios = JSON.parse(localStorage.getItem("mixWppHistoricoEnvios") || "[]");

  // Configuração da Copywriting IA
  let tomIaAtual = localStorage.getItem("mixWppTomIa") || "urgente";
  let estrategiaIaAtual = localStorage.getItem("mixWppEstrategiaIa") || "desconto";

  // Sincronização do Modo de Envio (Destino)
  const modoEnvioSalvo = localStorage.getItem("mixWppDestinoDisparo") || "grupo_vip";
  document.querySelectorAll('input[name="destinoDisparo"]').forEach(r => {
    if (r.value === modoEnvioSalvo) {
      r.checked = true;
      const card = r.closest(".target-radio-card");
      if (card) {
        document.querySelectorAll(".target-radio-card").forEach(c => c.classList.remove("active"));
        card.classList.add("active");
      }
    }
    r.addEventListener("change", () => {
      localStorage.setItem("mixWppDestinoDisparo", r.value);
      document.querySelectorAll(".target-radio-card").forEach(c => c.classList.remove("active"));
      const card = r.closest(".target-radio-card");
      if (card) card.classList.add("active");
      mostrarToast("success", `Modo de envio salvo: ${r.value === "grupo_vip" ? "Grupo VIP" : (r.value === "todos_clientes" ? "Todos os Clientes do Banco" : "WhatsApp Web")}`);
    });
  });

  // Controle do Modo de Automação de Disparos IA
  const toggleModoIaAutomatico = document.getElementById("toggleModoIaAutomatico");
  const labelModoIaStatus = document.getElementById("labelModoIaStatus");
  const sublabelModoIaStatus = document.getElementById("sublabelModoIaStatus");
  const selectFrequenciaIa = document.getElementById("selectFrequenciaIa");

  if (toggleModoIaAutomatico) {
    toggleModoIaAutomatico.checked = localStorage.getItem("mixWppModoAutomatico") !== "false";
    atualizarStatusModoIa();
    toggleModoIaAutomatico.addEventListener("change", () => {
      localStorage.setItem("mixWppModoAutomatico", toggleModoIaAutomatico.checked ? "true" : "false");
      atualizarStatusModoIa();
      mostrarToast("success", toggleModoIaAutomatico.checked ? "⚡ Modo de Disparo Automático ATIVADO!" : "⏸️ Modo Automático PAUSADO.");
    });
  }

  if (selectFrequenciaIa) {
    selectFrequenciaIa.value = localStorage.getItem("mixWppFrequenciaIa") || "diario_duplo";
    selectFrequenciaIa.addEventListener("change", () => {
      localStorage.setItem("mixWppFrequenciaIa", selectFrequenciaIa.value);
      mostrarToast("success", "Frequência dos disparos automáticos atualizada!");
    });
  }

  function atualizarStatusModoIa() {
    if (!labelModoIaStatus || !toggleModoIaAutomatico) return;
    if (toggleModoIaAutomatico.checked) {
      labelModoIaStatus.textContent = "Modo Automático: ATIVADO";
      if (sublabelModoIaStatus) sublabelModoIaStatus.textContent = "Disparos programados ativos para o Grupo de Ofertas";
    } else {
      labelModoIaStatus.textContent = "Modo Automático: PAUSADO";
      if (sublabelModoIaStatus) sublabelModoIaStatus.textContent = "Disparos manuais e sob demanda";
    }
  }

  // Configurações do Grupo VIP
  const DEFAULT_GRUPO_VIP_URL = "https://chat.whatsapp.com/MixPromocaoVipOfertas";
  const DEFAULT_GRUPO_VIP_NOME = "🔥 MIX-PROMOÇÃO | Ofertas Secretas VIP";

  const inputNomeGrupoVip = document.getElementById("inputNomeGrupoVip");
  const inputLinkGrupoVip = document.getElementById("inputLinkGrupoVip");
  const inputWppApiWebhookUrl = document.getElementById("inputWppApiWebhookUrl");
  const inputWppGrupoId = document.getElementById("inputWppGrupoId");
  const inputWppApiToken = document.getElementById("inputWppApiToken");
  const toggleAutoAddClientes = document.getElementById("toggleAutoAddClientesBanco");
  const txtStatusAutoAdd = document.getElementById("txtStatusAutoAdd");

  if (inputNomeGrupoVip) {
    inputNomeGrupoVip.value = localStorage.getItem("mixWppGrupoVipNome") || DEFAULT_GRUPO_VIP_NOME;
  }
  if (inputLinkGrupoVip) {
    inputLinkGrupoVip.value = localStorage.getItem("mixWppGrupoVipUrl") || DEFAULT_GRUPO_VIP_URL;
  }
  if (inputWppApiWebhookUrl) {
    inputWppApiWebhookUrl.value = localStorage.getItem("mixWppApiWebhookUrl") || "";
  }
  if (inputWppGrupoId) {
    inputWppGrupoId.value = localStorage.getItem("mixWppGrupoId") || "";
  }
  if (inputWppApiToken) {
    inputWppApiToken.value = localStorage.getItem("mixWppApiToken") || "";
  }
  if (toggleAutoAddClientes) {
    toggleAutoAddClientes.checked = localStorage.getItem("mixWppAutoAddClientes") !== "false";
    atualizarLabelAutoAdd();
    toggleAutoAddClientes.addEventListener("change", () => {
      localStorage.setItem("mixWppAutoAddClientes", toggleAutoAddClientes.checked ? "true" : "false");
      atualizarLabelAutoAdd();
      mostrarToast("success", toggleAutoAddClientes.checked ? "Automação no cadastro ATIVADA!" : "Automação no cadastro PAUSADA.");
      autoSincronizarNovosClientes();
    });
  }

  function atualizarLabelAutoAdd() {
    if (!txtStatusAutoAdd || !toggleAutoAddClientes) return;
    txtStatusAutoAdd.textContent = toggleAutoAddClientes.checked ? "AUTOMAÇÃO ATIVA NO CADASTRO" : "AUTOMAÇÃO PAUSADA";
    txtStatusAutoAdd.style.color = toggleAutoAddClientes.checked ? "var(--wpp-green)" : "#94a3b8";
  }

  const btnTestarWppApi = document.getElementById("btnTestarWppApi");
  if (btnTestarWppApi) {
    btnTestarWppApi.addEventListener("click", async () => {
      const apiUrlVal = inputWppApiWebhookUrl ? inputWppApiWebhookUrl.value.trim() : "";
      const grupoVal = inputWppGrupoId ? inputWppGrupoId.value.trim() : "";
      const tokenVal = inputWppApiToken ? inputWppApiToken.value.trim() : "";
      if (!apiUrlVal) {
        mostrarToast("error", "Informe a URL da API/Gateway (Evolution API ou Z-API) primeiro.");
        return;
      }
      localStorage.setItem("mixWppApiWebhookUrl", apiUrlVal);
      localStorage.setItem("mixWppGrupoId", grupoVal);
      localStorage.setItem("mixWppApiToken", tokenVal);
      try {
        await fetch(`${apiBase}/api/whatsapp/config`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apiUrl: apiUrlVal, grupoId: grupoVal, apiToken: tokenVal })
        });
        mostrarToast("success", "✅ API do WhatsApp salva no servidor! Clique em 'Testar no Grupo' para disparar foto + texto.");
      } catch (_) {
        mostrarToast("error", "Não foi possível salvar no servidor Node.js.");
      }
    });
  }

  // ===== BOT WHATSAPP GRATUITO INTEGRADO (QR CODE) =====
  let wppBotConectado = false;
  let wppBotPolling = null;
  let wppLiveFeedPolling = null;
  const wppBotStatusTexto = document.getElementById("wppBotStatusTexto");
  const btnConectarWppBotGratis = document.getElementById("btnConectarWppBotGratis");
  const btnCarregarGruposWppGratis = document.getElementById("btnCarregarGruposWppGratis");
  const wppBotQrContainer = document.getElementById("wppBotQrContainer");
  const wppBotQrImg = document.getElementById("wppBotQrImg");
  const wppBotGruposWrap = document.getElementById("wppBotGruposWrap");
  const selectWppBotGrupo = document.getElementById("selectWppBotGrupo");

  function atualizarCabecalhoMockupGrupo(nomeGrupo, statusSubtitulo) {
    const nomeFinal = (nomeGrupo && String(nomeGrupo).trim()) ||
      localStorage.getItem("mixWppGrupoSelecionadoNome") ||
      (inputNomeGrupoVip && inputNomeGrupoVip.value.trim()) ||
      "MIX-PROMOÇÃO";
    const elNome = document.querySelector(".whatsapp-app-header .contact-name");
    const elStatus = document.getElementById("mockupStatusOnline");
    const elEncrypt = document.getElementById("mockupEncryptionText");
    if (elNome) elNome.textContent = nomeFinal;
    if (elStatus) elStatus.textContent = statusSubtitulo || (wppBotConectado ? "Grupo conectado • Em tempo real" : "online");
    if (elEncrypt) elEncrypt.textContent = `As mensagens são protegidas com a criptografia de ponta a ponta oficial de ${nomeFinal}.`;
  }

  function escaparHtmlSimples(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  async function carregarMensagensGrupoAoVivo() {
    const feedEl = document.getElementById("mockupLiveGroupFeed");
    if (!wppBotConectado) {
      if (feedEl) feedEl.style.display = "none";
      return;
    }
    const grupoId = (selectWppBotGrupo && selectWppBotGrupo.value) ||
      (inputWppGrupoId && inputWppGrupoId.value.trim()) ||
      localStorage.getItem("mixWppGrupoId") || "";
    if (!grupoId) {
      if (feedEl) feedEl.style.display = "none";
      return;
    }
    try {
      const r = await fetch(`${apiBase}/api/whatsapp/bot/mensagens?grupoId=${encodeURIComponent(grupoId)}`);
      if (!r.ok) return;
      const d = await r.json();
      if (!d.sucesso) return;
      if (d.grupo && d.grupo.nome) {
        const sub = d.grupo.participantes > 0
          ? `Ao vivo • ${d.grupo.participantes} participantes`
          : "Grupo conectado • Em tempo real";
        atualizarCabecalhoMockupGrupo(d.grupo.nome, sub);
      }
      if (!feedEl) return;
      const msgs = Array.isArray(d.mensagens) ? d.mensagens : [];
      if (msgs.length === 0) {
        feedEl.style.display = "flex";
        feedEl.innerHTML = `<div style="text-align:center;font-size:11px;color:#94a3b8;padding:6px 10px;background:rgba(15,23,42,0.55);border-radius:8px;">Nenhuma mensagem recente neste grupo. Envie uma oferta para ver aqui ao vivo!</div>`;
        return;
      }
      feedEl.style.display = "flex";
      feedEl.innerHTML = msgs.map(m => {
        const bg = m.fromMe ? "#005c4b" : "#202c33";
        const align = m.fromMe ? "flex-end" : "flex-start";
        const mediaTag = m.hasMedia ? `<div style="font-size:11px;color:#6ee7b7;margin-bottom:3px;"><i class="fa-solid fa-image"></i> Mídia enviada no grupo</div>` : "";
        const textoHtml = m.body ? formatarTextoWhatsAppHtml(m.body) : "";
        return `
          <div style="align-self:${align};max-width:88%;background:${bg};color:#e9edef;padding:7px 10px;border-radius:10px;font-size:12px;line-height:1.35;box-shadow:0 1px 2px rgba(0,0,0,0.3);">
            ${!m.fromMe ? `<div style="font-size:10.5px;font-weight:700;color:#34d399;margin-bottom:2px;">${escaparHtmlSimples(m.autor)}</div>` : ""}
            ${mediaTag}
            <div style="word-break:break-word;">${textoHtml}</div>
            <div style="text-align:right;font-size:10px;color:#94a3b8;margin-top:3px;">${escaparHtmlSimples(m.hora)}${m.fromMe ? ' <i class="fa-solid fa-check-double" style="color:#53bdeb;"></i>' : ""}</div>
          </div>`;
      }).join("");
    } catch (_) {}
  }

  atualizarCabecalhoMockupGrupo();

  async function atualizarStatusWppBot() {
    try {
      const r = await fetch(`${apiBase}/api/whatsapp/bot/status`);
      if (!r.ok) return;
      const d = await r.json();
      wppBotConectado = Boolean(d.conectado);
      if (wppBotStatusTexto) wppBotStatusTexto.textContent = `Status: ${d.statusTexto || "Desconectado"}`;
      if (d.qrDataUrl && !d.conectado) {
        if (wppBotQrImg) wppBotQrImg.src = d.qrDataUrl;
        if (wppBotQrContainer) wppBotQrContainer.style.display = "block";
      } else if (wppBotQrContainer) {
        wppBotQrContainer.style.display = "none";
      }
      if (btnCarregarGruposWppGratis) {
        btnCarregarGruposWppGratis.style.display = d.conectado ? "inline-flex" : "none";
      }
      if (d.conectado) {
        if (wppBotPolling) {
          clearInterval(wppBotPolling);
          wppBotPolling = null;
        }
        if (selectWppBotGrupo && selectWppBotGrupo.options.length <= 1) {
          await carregarGruposWppBot();
        }
        carregarMensagensGrupoAoVivo();
        if (!wppLiveFeedPolling) {
          wppLiveFeedPolling = setInterval(carregarMensagensGrupoAoVivo, 5000);
        }
      } else if (wppLiveFeedPolling) {
        clearInterval(wppLiveFeedPolling);
        wppLiveFeedPolling = null;
      }
    } catch (_) {}
  }

  async function carregarGruposWppBot() {
    try {
      const r = await fetch(`${apiBase}/api/whatsapp/bot/grupos`);
      const d = await r.json();
      if (r.ok && d.sucesso && Array.isArray(d.grupos) && selectWppBotGrupo) {
        let salvo = localStorage.getItem("mixWppGrupoId") || "";
        if (!salvo && d.grupos.length > 0) {
          const preferido = d.grupos.find(g => /mix|promo|oferta/i.test(g.nome)) || d.grupos[0];
          salvo = preferido.id;
          localStorage.setItem("mixWppGrupoId", salvo);
          if (inputWppGrupoId) inputWppGrupoId.value = salvo;
        }
        selectWppBotGrupo.innerHTML = `<option value="">-- Escolha um grupo --</option>` +
          d.grupos.map(g => `<option value="${g.id}" ${g.id === salvo ? "selected" : ""}>${g.nome}</option>`).join("");
        if (wppBotGruposWrap) wppBotGruposWrap.style.display = "block";
        const grupoAtual = d.grupos.find(g => g.id === salvo);
        if (grupoAtual) {
          localStorage.setItem("mixWppGrupoSelecionadoNome", grupoAtual.nome);
          atualizarCabecalhoMockupGrupo(grupoAtual.nome, "Grupo conectado • Em tempo real");
          carregarMensagensGrupoAoVivo();
        }
      }
    } catch (_) {}
  }

  if (selectWppBotGrupo) {
    selectWppBotGrupo.addEventListener("change", () => {
      const val = selectWppBotGrupo.value;
      const opt = selectWppBotGrupo.options[selectWppBotGrupo.selectedIndex];
      const nomeGrupo = opt && val ? opt.textContent.trim() : "";
      if (inputWppGrupoId) inputWppGrupoId.value = val;
      localStorage.setItem("mixWppGrupoId", val);
      if (nomeGrupo) {
        localStorage.setItem("mixWppGrupoSelecionadoNome", nomeGrupo);
        atualizarCabecalhoMockupGrupo(nomeGrupo, "Grupo selecionado • Em tempo real");
      }
      carregarMensagensGrupoAoVivo();
      mostrarToast("success", "Grupo selecionado e exibido em tempo real no mockup!");
    });
  }

  if (btnCarregarGruposWppGratis) {
    btnCarregarGruposWppGratis.addEventListener("click", carregarGruposWppBot);
  }

  if (btnConectarWppBotGratis) {
    btnConectarWppBotGratis.addEventListener("click", async () => {
      try {
        const r = await fetch(`${apiBase}/api/whatsapp/bot/conectar`, { method: "POST" });
        const d = await r.json();
        if (!r.ok) {
          if (wppBotStatusTexto) wppBotStatusTexto.textContent = d.mensagem || "Erro ao iniciar";
          mostrarToast("error", d.mensagem || "Instale whatsapp-web.js qrcode no terminal.");
          return;
        }
        atualizarStatusWppBot();
        if (!wppBotPolling) {
          wppBotPolling = setInterval(atualizarStatusWppBot, 2500);
        }
      } catch (_) {
        mostrarToast("error", "Servidor Node.js offline.");
      }
    });
  }

  atualizarStatusWppBot();

  // Botão Testar Link do Grupo VIP
  const btnTestarLinkGrupoVip = document.getElementById("btnTestarLinkGrupoVip");
  if (btnTestarLinkGrupoVip) {
    btnTestarLinkGrupoVip.addEventListener("click", () => {
      const url = inputLinkGrupoVip ? inputLinkGrupoVip.value.trim() : DEFAULT_GRUPO_VIP_URL;
      window.open(url, "_blank");
    });
  }

  // Configuração da URL Oficial da Loja para Links do WhatsApp
  const DEFAULT_URL_LOJA = "https://rodrigocezar-silva.github.io/Dropshop/loja.html";

  function obterUrlPublicaLoja() {
    const salva = localStorage.getItem("mixWppUrlLoja");
    if (salva && salva.trim().startsWith("http")) return salva.trim();
    const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (isLocal) {
      return DEFAULT_URL_LOJA;
    }
    return window.location.origin + "/loja.html";
  }

  const inputUrlLojaPublica = document.getElementById("inputUrlLojaPublica");
  if (inputUrlLojaPublica) {
    inputUrlLojaPublica.value = localStorage.getItem("mixWppUrlLoja") || DEFAULT_URL_LOJA;
    inputUrlLojaPublica.addEventListener("change", () => {
      const url = inputUrlLojaPublica.value.trim();
      if (url.startsWith("http")) {
        localStorage.setItem("mixWppUrlLoja", url);
        if (produtosPromocionais[produtoFocoIndex]) {
          gerarCopyIaIndividual(produtosPromocionais[produtoFocoIndex]);
        }
        mostrarToast("success", "URL oficial da loja atualizada com sucesso!");
      }
    });
  }

  const btnTestarUrlLojaPublica = document.getElementById("btnTestarUrlLojaPublica");
  if (btnTestarUrlLojaPublica) {
    btnTestarUrlLojaPublica.addEventListener("click", () => {
      const url = inputUrlLojaPublica ? inputUrlLojaPublica.value.trim() : obterUrlPublicaLoja();
      window.open(url, "_blank");
    });
  }

  // Salvar Configurações do Grupo VIP, URL da Loja e Modo de Envio
  const btnSalvarConfigGrupo = document.getElementById("btnSalvarConfigGrupo");
  if (btnSalvarConfigGrupo) {
    btnSalvarConfigGrupo.addEventListener("click", () => {
      const nome = inputNomeGrupoVip ? inputNomeGrupoVip.value.trim() : DEFAULT_GRUPO_VIP_NOME;
      const url = inputLinkGrupoVip ? inputLinkGrupoVip.value.trim() : DEFAULT_GRUPO_VIP_URL;
      if (!url.startsWith("http")) {
        mostrarToast("error", "Informe um link válido do WhatsApp (https://chat.whatsapp.com/...)");
        return;
      }
      localStorage.setItem("mixWppGrupoVipNome", nome);
      localStorage.setItem("mixWppGrupoVipUrl", url);
      if (inputWppApiWebhookUrl) localStorage.setItem("mixWppApiWebhookUrl", inputWppApiWebhookUrl.value.trim());
      if (inputWppGrupoId) localStorage.setItem("mixWppGrupoId", inputWppGrupoId.value.trim());
      if (inputWppApiToken) localStorage.setItem("mixWppApiToken", inputWppApiToken.value.trim());
      fetch(`${apiBase}/api/whatsapp/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiUrl: inputWppApiWebhookUrl ? inputWppApiWebhookUrl.value.trim() : "",
          grupoId: inputWppGrupoId ? inputWppGrupoId.value.trim() : "",
          apiToken: inputWppApiToken ? inputWppApiToken.value.trim() : ""
        })
      }).catch(() => {});

      if (inputUrlLojaPublica && inputUrlLojaPublica.value.trim()) {
        const urlLoja = inputUrlLojaPublica.value.trim();
        if (urlLoja.startsWith("http")) {
          localStorage.setItem("mixWppUrlLoja", urlLoja);
        }
      }

      const destinoRadio = document.querySelector('input[name="destinoDisparo"]:checked');
      if (destinoRadio) {
        localStorage.setItem("mixWppDestinoDisparo", destinoRadio.value);
      }
      mostrarToast("success", "Configurações e URL da loja salvas com sucesso!");
      if (produtosPromocionais[produtoFocoIndex]) {
        gerarCopyIaIndividual(produtosPromocionais[produtoFocoIndex]);
      }
    });
  }

  // =========================================================================
  // CARREGAR PRODUTOS DA LOJA (API MySQL ou LocalStorage)
  // =========================================================================
  async function carregarProdutosLoja() {
    try {
      const res = await fetch(`${apiBase}/api/produtos`);
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.produtos) && data.produtos.length > 0) {
          produtosCatalogo = data.produtos;
          iniciarModuloProdutos();
          return;
        }
      }
    } catch (e) {
      console.warn("API de produtos não respondeu, tentando localStorage:", e);
    }

    // Fallback: ler do localStorage
    try {
      const locais = JSON.parse(localStorage.getItem("loja") || localStorage.getItem("produtosLoja") || "[]");
      if (Array.isArray(locais) && locais.length > 0) {
        produtosCatalogo = locais;
        iniciarModuloProdutos();
        return;
      }
    } catch (e) {}

    // Fallback de demonstração caso catálogo esteja vazio
    produtosCatalogo = [
      { id: 1, nome: "Controle De Xbox 360", preco_antigo: "79.99", preco_atual: "39.99", desconto: "-50% Desconto", imagem: "./img/potes-vidro.jpg", descricao: "Frete grátis liberado" },
      { id: 3, nome: "Video game Stick 4K", preco_antigo: "150.00", preco_atual: "99.88", desconto: "-33% Desconto", imagem: "./img/organizador-pia.jpg", descricao: "Super desconto" },
      { id: 6, nome: "Animal leopardo", preco_antigo: "148.59", preco_atual: "54.56", desconto: "-63% OFF", imagem: "./img/luminaria-g.jpg", descricao: "Frete grátis" },
      { id: 7, nome: "Pulseira apple watch", preco_antigo: "34.99", preco_atual: "18.50", desconto: "-47% OFF", imagem: "./img/mini-processador.jpg", descricao: "Desconto especial" },
      { id: 4, nome: "Mascara de solda", preco_antigo: "157.85", preco_atual: "89.98", desconto: "-43% Desconto", imagem: "./img/potes-vidro.jpg", descricao: "Frete grátis" }
    ];
    iniciarModuloProdutos();
  }

  function parsePreco(valorStr) {
    if (typeof valorStr === "number") return isNaN(valorStr) ? 0 : valorStr;
    if (!valorStr) return 0;
    const s = String(valorStr).trim();
    if (s.includes(",")) {
      return parseFloat(s.replace(/\./g, "").replace(/[^\d,]/g, "").replace(",", ".")) || 0;
    }
    return parseFloat(s.replace(/[^\d.]/g, "")) || 0;
  }

  function formatarMoeda(val) {
    return val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  // Seleciona até 5 produtos da loja, priorizando os com desconto, oferta relâmpago ou frete grátis e completando até 5 com o catálogo
  function filtrarProdutosPromocionais(lista) {
    if (!Array.isArray(lista) || lista.length === 0) return [];

    const comPromocao = [];
    const demais = [];

    lista.forEach(p => {
      const precoAntigoNum = parsePreco(p.precoAntigo || p.preco_antigo);
      const precoAtualNum = parsePreco(p.precoAtual || p.preco_atual || p.preco);
      const temDescontoValor = precoAntigoNum > precoAtualNum && precoAtualNum > 0;
      const temDescontoTexto = Boolean(p.desconto && String(p.desconto).trim() && String(p.desconto).includes('%'));
      const isFlash = Boolean(p.ofertaRelampago === true || p.ofertaRelampago === 'true' || p.ofertaRelampago === 1 || p.superOferta);

      const descr = String(p.descricao || '').toLowerCase();
      const pagto = String(JSON.stringify(p.pagamento || p.pagamento_json || '')).toLowerCase();
      const freteStr = String(p.frete || p.frete_gratis || '').toLowerCase();
      const temFreteGratis = Boolean(
        p.freteGratis === true || p.freteGratis === 'true' || p.freteGratis === 1 || p.freteGratis === '1' ||
        freteStr.includes('gratis') || freteStr.includes('grátis') ||
        descr.includes('frete grátis') || descr.includes('frete gratis') ||
        pagto.includes('frete')
      );

      if (temDescontoValor || temDescontoTexto || temFreteGratis || isFlash) {
        comPromocao.push(p);
      } else {
        demais.push(p);
      }
    });

    return [...comPromocao, ...demais].slice(0, 5);
  }

  function iniciarModuloProdutos() {
    produtosPromocionais = filtrarProdutosPromocionais(produtosCatalogo);
    if (produtosPromocionais.length === 0) return;
    if (produtoFocoIndex >= produtosPromocionais.length) produtoFocoIndex = 0;

    renderizarGradeCincoProdutos();
    focarProduto(produtoFocoIndex);
  }

  // Renderiza a grade dinâmica com até 5 produtos com desconto ou frete grátis
  function renderizarGradeCincoProdutos() {
    const grid = document.getElementById("gridCincoProdutos");
    if (!grid) return;

    if (produtosPromocionais.length === 0) {
      grid.innerHTML = `
        <div class="loading-state-row" style="grid-column: 1 / -1; padding: 30px;">
          <i class="fa-solid fa-tags" style="font-size: 2rem; color: #64748b; margin-bottom: 8px;"></i>
          <span>Nenhum produto com desconto ou frete grátis encontrado no catálogo.</span>
        </div>`;
      return;
    }

    grid.innerHTML = produtosPromocionais.map((p, idx) => {
      const isAtivo = idx === produtoFocoIndex;
      const precoAntigo = p.precoAntigo || p.preco_antigo || "";
      const precoAtual = p.precoAtual || p.preco_atual || "";
      const desconto = p.desconto || (parsePreco(precoAntigo) > parsePreco(precoAtual) ? `-${Math.round((1 - parsePreco(precoAtual) / parsePreco(precoAntigo)) * 100)}% OFF` : "");

      const descr = String(p.descricao || '').toLowerCase();
      const pagto = String(JSON.stringify(p.pagamento || p.pagamento_json || '')).toLowerCase();
      const temFreteGratis = Boolean(
        p.freteGratis === true || p.freteGratis === 'true' || p.freteGratis === 1 || p.freteGratis === '1' ||
        descr.includes('frete grátis') || descr.includes('frete gratis') || pagto.includes('frete')
      );

      const imagemSrc = p.imagem && !p.imagem.includes("placeholder")
        ? p.imagem
        : "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect fill='%230f172a' width='400' height='300'/%3E%3Ctext x='200' y='155' text-anchor='middle' fill='%2338bdf8' font-size='16' font-weight='bold'%3E" + encodeURIComponent(p.nome.substring(0, 20)) + "%3C/text%3E%3C/svg%3E";

      const precoAtualExib = typeof precoAtual === 'number' ? `R$ ${precoAtual.toFixed(2)}` : (String(precoAtual).startsWith('R$') ? precoAtual : `R$ ${precoAtual}`);
      const precoAntigoExib = typeof precoAntigo === 'number' ? `R$ ${precoAntigo.toFixed(2)}` : (String(precoAntigo).startsWith('R$') ? precoAntigo : `R$ ${precoAntigo}`);

      return `
        <article class="product-offer-card ${isAtivo ? 'active-focus' : ''}" data-idx="${idx}">
          <div class="offer-card-tag">${idx + 1}º PRODUTO</div>
          <div class="product-card-img-box">
            <img src="${imagemSrc}" alt="${p.nome}" class="product-img" />
            ${desconto ? `<span class="product-badge-discount">${desconto}</span>` : ''}
            ${temFreteGratis ? `<span class="product-badge-shipping"><i class="fa-solid fa-truck-fast"></i> Frete Grátis</span>` : ''}
          </div>
          <div class="product-card-body">
            <h4 class="product-title" title="${p.nome}">${p.nome}</h4>
            <div class="product-prices">
              ${precoAntigo ? `<span class="price-old">${precoAntigoExib}</span>` : ''}
              <strong class="price-current">${precoAtualExib}</strong>
            </div>
            <div class="product-card-actions">
              <button type="button" class="btn-focus-product" data-idx="${idx}" title="Pré-visualizar no Celular">
                <i class="fa-solid fa-mobile-screen"></i> ${isAtivo ? 'Visualizando no Celular' : 'Ver no Celular'}
              </button>
              <button type="button" class="btn-dispatch-single" data-idx="${idx}" title="Disparar este produto individualmente no WhatsApp">
                <i class="fab fa-whatsapp"></i> Disparar Este
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    // Configurar cliques nos botões dos cards
    grid.querySelectorAll(".btn-focus-product").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-idx"));
        focarProduto(idx);
        mostrarToast("success", `Produto ${idx + 1} focado no Mockup do Celular!`);
      });
    });

    grid.querySelectorAll(".btn-dispatch-single").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-idx"));
        focarProduto(idx);
        realizarDisparoIndividual(produtosPromocionais[idx]);
      });
    });
  }

  // Foca um produto específico para visualização e envio individual
  function focarProduto(index) {
    if (!produtosPromocionais || produtosPromocionais.length === 0) return;
    if (index < 0) index = produtosPromocionais.length - 1;
    if (index >= produtosPromocionais.length) index = 0;
    produtoFocoIndex = index;

    const p = produtosPromocionais[index];
    if (!p) return;

    // Atualiza classes ativas na grade
    document.querySelectorAll(".five-products-grid .product-offer-card").forEach((card, idx) => {
      const b = card.querySelector(".active-focus-badge");
      if (b) b.remove();
      if (idx === index) {
        card.classList.add("active-focus");
        const btnFocus = card.querySelector(".btn-focus-product");
        if (btnFocus) btnFocus.innerHTML = '<i class="fa-solid fa-mobile-screen"></i> Visualizando no Celular';
      } else {
        card.classList.remove("active-focus");
        const btnFocus = card.querySelector(".btn-focus-product");
        if (btnFocus) btnFocus.innerHTML = '<i class="fa-solid fa-mobile-screen"></i> Ver no Celular';
      }
    });

    // Atualiza título do produto ativo no painel de copy
    const labelNome = document.getElementById("labelNomeProdutoAtivo");
    if (labelNome) labelNome.textContent = `${index + 1}º: ${p.nome}`;

    // Atualiza navegador no topo do Mockup do Celular
    const mockupTitle = document.getElementById("mockupActiveProdTitle");
    if (mockupTitle) mockupTitle.textContent = `${index + 1} de ${produtosPromocionais.length}: ${p.nome}`;

    // Atualiza card rico estilo App/Loja do WhatsApp (idêntico à referência media_1790483110233)
    const mockupImg = document.getElementById("mockupImgProduto");
    const mockupRichTitle = document.getElementById("mockupRichTitle");
    const mockupRichSubtitle = document.getElementById("mockupRichSubtitle");
    const mockupBadgeDescMini = document.getElementById("mockupBadgeDescMini");
    const mockupPosicaoRanking = document.getElementById("mockupPosicaoRanking");
    const mockupBtnAbrirCard = document.getElementById("mockupBtnAbrirCard");
    const mockupBtnComprar = document.getElementById("mockupBtnComprar");

    const precoAntigo = p.precoAntigo || p.preco_antigo || "";
    const precoAtual = p.precoAtual || p.preco_atual || "";
    const desconto = p.desconto || (parsePreco(precoAntigo) > parsePreco(precoAtual) ? `-${Math.round((1 - parsePreco(precoAtual) / parsePreco(precoAntigo)) * 100)}%` : "-50%");

    const imagemSrc = p.imagem && !p.imagem.includes("placeholder")
      ? p.imagem
      : "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Crect fill='%230b141a' width='120' height='120'/%3E%3Ctext x='60' y='65' text-anchor='middle' fill='%2325d366' font-size='14' font-weight='bold'%3EMIX%3C/text%3E%3C/svg%3E";

    if (mockupImg) mockupImg.src = imagemSrc;
    if (mockupRichTitle) mockupRichTitle.textContent = p.nome;
    if (mockupRichSubtitle) mockupRichSubtitle.textContent = "As melhores promoções só aqui!";
    if (mockupBadgeDescMini) mockupBadgeDescMini.textContent = desconto.replace(" OFF", "");
    if (mockupPosicaoRanking) mockupPosicaoRanking.textContent = `Nº ${index + 1}`;

    const baseLoja = obterUrlPublicaLoja();
    const linkBusca = `${baseLoja}?busca=${encodeURIComponent(p.nome)}`;
    if (mockupBtnAbrirCard) mockupBtnAbrirCard.href = linkBusca;
    if (mockupBtnComprar) {
      mockupBtnComprar.href = linkBusca;
      mockupBtnComprar.innerHTML = `<i class="fa-solid fa-bag-shopping"></i> Comprar ${p.nome.substring(0, 18)}...`;
    }

    // Gera mensagem individual focada neste produto
    gerarCopyIaIndividual(p);

    // Pré-gera a imagem com selo de desconto no background para que o clique de disparo seja instantâneo (0ms)
    setTimeout(() => {
      gerarImagemComSeloDesconto(p).catch(() => {});
    }, 80);
  }

  // Navegador de produtos no topo do Mockup
  const btnMockupPrevProd = document.getElementById("btnMockupPrevProd");
  if (btnMockupPrevProd) {
    btnMockupPrevProd.addEventListener("click", () => {
      focarProduto(produtoFocoIndex - 1);
    });
  }

  const btnMockupNextProd = document.getElementById("btnMockupNextProd");
  if (btnMockupNextProd) {
    btnMockupNextProd.addEventListener("click", () => {
      focarProduto(produtoFocoIndex + 1);
    });
  }

  // Recarregar / sortear 5 produtos
  const btnSortearCincoProdutos = document.getElementById("btnSortearCincoProdutos");
  if (btnSortearCincoProdutos) {
    btnSortearCincoProdutos.addEventListener("click", () => {
      if (produtosCatalogo.length > 5) {
        // Embaralha e seleciona 5
        const shuffled = [...produtosCatalogo].sort(() => 0.5 - Math.random());
        produtosPromocionais = filtrarProdutosPromocionais(shuffled);
      } else {
        produtosPromocionais = filtrarProdutosPromocionais(produtosCatalogo);
      }
      renderizarGradeCincoProdutos();
      focarProduto(0);
      mostrarToast("success", "Lista de ofertas promocionais recarregada!");
    });
  }

  // =========================================================================
  // MODO DE ESCOLHA DOS PRODUTOS: IA AUTOMÁTICA VS ESCOLHA MANUAL NO CATÁLOGO
  // =========================================================================
  const modalEscolhaManualCatalogo = document.getElementById("modalEscolhaManualCatalogo");
  const btnFecharModalCatalogo = document.getElementById("btnFecharModalCatalogo");
  const btnConfirmarFecharCatalogo = document.getElementById("btnConfirmarFecharCatalogo");
  const btnRestaurarModoIa = document.getElementById("btnRestaurarModoIa");
  const inputBuscaModalCatalogo = document.getElementById("inputBuscaModalCatalogo");
  const gridModalCatalogoProdutos = document.getElementById("gridModalCatalogoProdutos");
  const contadorProdutosCatalogo = document.getElementById("contadorProdutosCatalogo");

  function abrirModalEscolhaManual() {
    if (!modalEscolhaManualCatalogo) return;
    renderizarProdutosModalCatalogo("");
    modalEscolhaManualCatalogo.style.display = "flex";
  }

  function fecharModalEscolhaManual() {
    if (!modalEscolhaManualCatalogo) return;
    modalEscolhaManualCatalogo.style.display = "none";
  }

  function renderizarProdutosModalCatalogo(filtroTexto = "") {
    if (!gridModalCatalogoProdutos) return;
    const termo = (filtroTexto || "").toLowerCase().trim();

    const lista = produtosCatalogo.filter(p => {
      if (!termo) return true;
      const nome = String(p.nome || "").toLowerCase();
      const descr = String(p.descricao || "").toLowerCase();
      const cat = String(p.categoria || "").toLowerCase();
      return nome.includes(termo) || descr.includes(termo) || cat.includes(termo);
    });

    if (contadorProdutosCatalogo) {
      contadorProdutosCatalogo.textContent = `${lista.length} produto${lista.length === 1 ? '' : 's'}`;
    }

    if (lista.length === 0) {
      gridModalCatalogoProdutos.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px; color: #64748b;">
          <i class="fa-solid fa-box-open" style="font-size: 2.5rem; margin-bottom: 12px; display: block;"></i>
          <p style="font-size: 1rem; color: #94a3b8;">Nenhum produto encontrado com "<strong>${filtroTexto}</strong>".</p>
        </div>
      `;
      return;
    }

    gridModalCatalogoProdutos.innerHTML = lista.map((p) => {
      const precoAntigo = p.precoAntigo || p.preco_antigo || "";
      const precoAtual = p.precoAtual || p.preco_atual || "";
      const precoAtualFormatado = typeof precoAtual === 'number' ? formatarMoeda(precoAtual) : (String(precoAtual).startsWith('R$') ? precoAtual : `R$ ${precoAtual}`);
      const precoAntigoFormatado = typeof precoAntigo === 'number' ? formatarMoeda(precoAntigo) : (String(precoAntigo).startsWith('R$') ? precoAntigo : `R$ ${precoAntigo}`);
      const desc = p.desconto || (parsePreco(precoAntigo) > parsePreco(precoAtual) ? `-${Math.round((1 - parsePreco(precoAtual) / parsePreco(precoAntigo)) * 100)}% OFF` : "");

      const naListaWpp = produtosPromocionais.some(x => String(x.id) === String(p.id));
      const imagemSrc = p.imagem && !p.imagem.includes("placeholder")
        ? p.imagem
        : "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Crect fill='%230b141a' width='120' height='120'/%3E%3Ctext x='60' y='65' text-anchor='middle' fill='%2325d366' font-size='14' font-weight='bold'%3EMIX%3C/text%3E%3C/svg%3E";

      return `
        <div class="catalogo-modal-card ${naListaWpp ? 'selected' : ''}" data-id="${p.id}">
          <div class="catalogo-card-img-wrap">
            <img src="${imagemSrc}" alt="${p.nome}" loading="lazy" />
            ${desc ? `<span class="catalogo-card-badge">${desc}</span>` : ''}
          </div>
          <div class="catalogo-card-body">
            <h4 class="catalogo-card-title" title="${p.nome}">${p.nome}</h4>
            <div class="catalogo-card-price-row">
              ${precoAntigo ? `<span class="catalogo-card-price-old">${precoAntigoFormatado}</span>` : ''}
              <strong class="catalogo-card-price-current">${precoAtualFormatado}</strong>
            </div>
            <button type="button" class="btn-select-catalogo-item" data-id="${p.id}" style="font-size:0.78rem; padding:9px 10px; gap:6px; line-height:1.25; white-space:normal; text-align:center; width:100%; box-sizing:border-box;">
              <i class="fa-solid ${naListaWpp ? 'fa-check' : 'fa-plus'}"></i> <span>${naListaWpp ? 'Adicionado (Remover)' : 'Adicionar ao WhatsApp'}</span>
            </button>
          </div>
        </div>
      `;
    }).join("");

    gridModalCatalogoProdutos.querySelectorAll(".btn-select-catalogo-item").forEach(btn => {
      btn.addEventListener("click", () => {
        const prodId = btn.getAttribute("data-id");
        const prodSelecionado = produtosCatalogo.find(x => String(x.id) === String(prodId));
        if (!prodSelecionado) return;

        const jaEsta = produtosPromocionais.some(x => String(x.id) === String(prodId));
        if (jaEsta) {
          produtosPromocionais = produtosPromocionais.filter(x => String(x.id) !== String(prodId));
          mostrarToast("success", `Produto "${prodSelecionado.nome}" removido da lista de disparo.`);
        } else {
          if (produtosPromocionais.length >= 5) {
            produtosPromocionais = [prodSelecionado, ...produtosPromocionais.slice(0, 4)];
          } else {
            produtosPromocionais = [prodSelecionado, ...produtosPromocionais];
          }
          mostrarToast("success", `✅ "${prodSelecionado.nome}" adicionado para enviar no WhatsApp!`);
        }

        produtoFocoIndex = 0;
        renderizarGradeCincoProdutos();
        if (produtosPromocionais.length > 0) focarProduto(0);
        renderizarProdutosModalCatalogo(inputBuscaModalCatalogo ? inputBuscaModalCatalogo.value : "");
      });
    });
  }

  const btnAdicionarProdutosWpp = document.getElementById("btnAdicionarProdutosWpp");
  if (btnAdicionarProdutosWpp) {
    btnAdicionarProdutosWpp.addEventListener("click", abrirModalEscolhaManual);
  }

  // Eventos do seletor de Modo de Escolha
  document.querySelectorAll('input[name="modoEscolhaProdutos"]').forEach(radio => {
    radio.addEventListener("change", (e) => {
      const modo = e.target.value;
      const labelPills = document.querySelectorAll('.radio-pill-group label.radio-pill');
      labelPills.forEach(lbl => {
        if (lbl.querySelector(`input[value="${modo}"]`)) {
          lbl.classList.add("active");
        } else {
          lbl.classList.remove("active");
        }
      });

      if (modo === "manual") {
        abrirModalEscolhaManual();
      } else {
        produtosPromocionais = filtrarProdutosPromocionais(produtosCatalogo);
        renderizarGradeCincoProdutos();
        focarProduto(0);
        mostrarToast("success", "🤖 Modo IA ativado: produtos com maiores descontos selecionados!");
      }
    });
  });

  document.querySelectorAll('.radio-pill-group label.radio-pill').forEach(lbl => {
    lbl.addEventListener("click", () => {
      const radio = lbl.querySelector('input[type="radio"]');
      if (radio && !radio.checked) {
        radio.checked = true;
        radio.dispatchEvent(new Event("change"));
      } else if (radio && radio.value === "manual") {
        abrirModalEscolhaManual();
      }
    });
  });

  if (btnFecharModalCatalogo) {
    btnFecharModalCatalogo.addEventListener("click", fecharModalEscolhaManual);
  }
  if (btnConfirmarFecharCatalogo) {
    btnConfirmarFecharCatalogo.addEventListener("click", fecharModalEscolhaManual);
  }
  if (modalEscolhaManualCatalogo) {
    modalEscolhaManualCatalogo.addEventListener("click", (e) => {
      if (e.target === modalEscolhaManualCatalogo) fecharModalEscolhaManual();
    });
  }
  if (inputBuscaModalCatalogo) {
    inputBuscaModalCatalogo.addEventListener("input", (e) => {
      renderizarProdutosModalCatalogo(e.target.value);
    });
  }
  if (btnRestaurarModoIa) {
    btnRestaurarModoIa.addEventListener("click", () => {
      const radioIa = document.querySelector('input[name="modoEscolhaProdutos"][value="ia_auto"]');
      if (radioIa) {
        radioIa.checked = true;
        radioIa.dispatchEvent(new Event("change"));
      }
      fecharModalEscolhaManual();
    });
  }

  // Botões de Tom da IA
  document.querySelectorAll("#groupTomIa .btn-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#groupTomIa .btn-chip").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      tomIaAtual = btn.getAttribute("data-tom") || "urgente";
      localStorage.setItem("mixWppTomIa", tomIaAtual);
      if (produtosPromocionais[produtoFocoIndex]) {
        gerarCopyIaIndividual(produtosPromocionais[produtoFocoIndex]);
      }
    });
  });

  // Botões de Estratégia da IA
  document.querySelectorAll("#groupEstrategiaIa .btn-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#groupEstrategiaIa .btn-chip").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      estrategiaIaAtual = btn.getAttribute("data-estrategia") || "desconto";
      localStorage.setItem("mixWppEstrategiaIa", estrategiaIaAtual);
      if (produtosPromocionais[produtoFocoIndex]) {
        gerarCopyIaIndividual(produtosPromocionais[produtoFocoIndex]);
      }
    });
  });

  // =========================================================================
  // MOTOR DE COPYWRITING DA IA PARA ENVIO INDIVIDUAL DE CADA PRODUTO
  // =========================================================================
  function gerarCopyIaIndividual(p) {
    if (!p) return "";
    const grupoUrl = inputLinkGrupoVip ? inputLinkGrupoVip.value.trim() : DEFAULT_GRUPO_VIP_URL;
    const linkBaseLoja = obterUrlPublicaLoja();

    const precoAntigo = p.precoAntigo || p.preco_antigo || "";
    const precoAtual = p.precoAtual || p.preco_atual || "";
    const precoAtualFormatado = typeof precoAtual === 'number' ? formatarMoeda(precoAtual) : (String(precoAtual).startsWith('R$') ? precoAtual : `R$ ${precoAtual}`);
    const precoAntigoFormatado = typeof precoAntigo === 'number' ? formatarMoeda(precoAntigo) : (String(precoAntigo).startsWith('R$') ? precoAntigo : `R$ ${precoAntigo}`);
    const pAntNum = parsePreco(precoAntigo);
    const pAtuNum = parsePreco(precoAtual);
    const temDescontoReal = pAntNum > pAtuNum && pAtuNum > 0;
    const desconto = p.desconto || (temDescontoReal ? `-${Math.round((1 - pAtuNum / pAntNum) * 100)}% OFF` : "");

    const descr = String(p.descricao || '').toLowerCase();
    const pagto = String(JSON.stringify(p.pagamento || p.pagamento_json || '')).toLowerCase();
    const temFreteGratis = Boolean(
      p.freteGratis === true || p.freteGratis === 'true' || p.freteGratis === 1 ||
      descr.includes('frete grátis') || descr.includes('frete gratis') || pagto.includes('frete')
    );

    let hookIntro = "";
    if (tomIaAtual === "elegante") {
      hookIntro = "Seleção VIP oficial liberada na nossa loja, agora com condição especial no grupo de ofertas:";
    } else if (tomIaAtual === "divertido") {
      hookIntro = "Olha quem acabou de entrar em promoção na loja, agora disponível com precinho no grupo:";
    } else if (tomIaAtual === "flash") {
      hookIntro = "Queima relâmpago liberada na loja oficial, agora com super desconto no grupo de ofertas:";
    } else {
      hookIntro = "Nova oferta oficial liberada na loja MIX-PROMOÇÃO, agora disponível com super desconto no grupo de ofertas:";
    }

    const linhaPreco = temDescontoReal
      ? `💥 ~De ${precoAntigoFormatado}~ ➡️ *Por apenas ${precoAtualFormatado}!*${desconto ? ` (${desconto})` : ''}`
      : `💥 *Por apenas ${precoAtualFormatado}!*${desconto ? ` (${desconto})` : ''}`;

    const benefFrete = temFreteGratis
      ? `✅ Frete GRÁTIS`
      : `✅ Envio rápido p/ todo o Brasil`;

    const benefEstrategia = (estrategiaIaAtual === "cupom")
      ? `✅ Cupom extra *MIX10* no carrinho`
      : ((estrategiaIaAtual === "leve2")
        ? `✅ Desconto progressivo no pedido`
        : (desconto
          ? `✅ Super desconto de *${desconto}*`
          : `✅ Oferta especial do grupo`));

    const mensagemFinal = `${hookIntro}

📦 *${p.nome}*
${linhaPreco}

${benefEstrategia}
${benefFrete}
✅ Pix ou Cartão em até 12x s/ juros

🛒 *Comprar agora:*
${linkBaseLoja}?busca=${encodeURIComponent(p.nome)}

🔥 *Grupo VIP:*
${grupoUrl}`;

    const textareaIa = document.getElementById("textoOfertaIa");
    const editorMockup = document.getElementById("editorTextoMockup");
    const charCountIa = document.getElementById("charCountIa");

    if (textareaIa) {
      textareaIa.value = mensagemFinal;
      if (charCountIa) charCountIa.textContent = `${mensagemFinal.length} caracteres`;
    }
    if (editorMockup) {
      editorMockup.value = mensagemFinal;
    }

    sincronizarMockupAoVivo();
    return mensagemFinal;
  }

  const btnGerarNovaOfertaIa = document.getElementById("btnGerarNovaOfertaIa");
  if (btnGerarNovaOfertaIa) {
    btnGerarNovaOfertaIa.addEventListener("click", () => {
      const p = produtosPromocionais[produtoFocoIndex];
      if (p) {
        gerarCopyIaIndividual(p);
        mostrarToast("success", `Nova mensagem com IA gerada para "${p.nome}"!`);
      } else {
        mostrarToast("error", "Selecione um produto promocional primeiro.");
      }
    });
  }

  // =========================================================================
  // PARSER DE MARKDOWN DO WHATSAPP & SINCRONIZAÇÃO DO MOCKUP CELULAR
  // =========================================================================
  function formatarTextoWhatsAppHtml(texto) {
    if (!texto) return "";
    let html = texto
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // Negrito *texto*
    html = html.replace(/\*([^\*]+)\*/g, "<strong>$1</strong>");
    // Itálico _texto_
    html = html.replace(/_([^_]+)_/g, "<em>$1</em>");
    // Riscado ~texto~
    html = html.replace(/~([^~]+)~/g, "<s>$1</s>");
    // Links clicáveis
    html = html.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    // Quebras de linha
    html = html.replace(/\n/g, "<br>");

    return html;
  }

  function sincronizarMockupAoVivo() {
    const editorMockup = document.getElementById("editorTextoMockup");
    const textareaIa = document.getElementById("textoOfertaIa");
    const mockupBubbleText = document.getElementById("mockupBubbleText");

    const texto = editorMockup ? editorMockup.value : (textareaIa ? textareaIa.value : "");
    if (mockupBubbleText) {
      mockupBubbleText.innerHTML = formatarTextoWhatsAppHtml(texto);
    }
  }

  const editorTextoMockup = document.getElementById("editorTextoMockup");
  if (editorTextoMockup) {
    editorTextoMockup.addEventListener("input", () => {
      sincronizarMockupAoVivo();
      const textareaIa = document.getElementById("textoOfertaIa");
      if (textareaIa) textareaIa.value = editorTextoMockup.value;
    });
  }

  // Inserção de tags rápidas no editor do mockup
  document.querySelectorAll(".tag-insert-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const tag = btn.getAttribute("data-tag");
      if (!editorTextoMockup || !tag) return;
      const start = editorTextoMockup.selectionStart;
      const end = editorTextoMockup.selectionEnd;
      const original = editorTextoMockup.value;
      editorTextoMockup.value = original.substring(0, start) + tag + original.substring(end);
      editorTextoMockup.focus();
      editorTextoMockup.setSelectionRange(start + tag.length, start + tag.length);
      sincronizarMockupAoVivo();
    });
  });

  // Copiar mensagem formatada
  const btnCopiarTextoMockup = document.getElementById("btnCopiarTextoMockup");
  if (btnCopiarTextoMockup) {
    btnCopiarTextoMockup.addEventListener("click", () => {
      const txt = editorTextoMockup ? editorTextoMockup.value : "";
      if (!txt) return;
      navigator.clipboard.writeText(txt).then(() => {
        mostrarToast("success", "Mensagem copiada para a área de transferência!");
      }).catch(() => {
        mostrarToast("error", "Não foi possível copiar o texto.");
      });
    });
  }

  // =========================================================================
  // FOTOS E IMAGENS DOS PRODUTOS PARA O WHATSAPP REAL
  // =========================================================================
  function obterUrlProxyImagem(urlOriginal) {
    if (!urlOriginal) return "";
    if (urlOriginal.startsWith("data:") || urlOriginal.startsWith("blob:")) return urlOriginal;
    const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    const base = isLocal ? "http://localhost:3000" : window.location.origin;
    return `${base}/api/proxy-imagem?url=${encodeURIComponent(urlOriginal)}`;
  }

    // =========================================================================
  // GERAÇÃO DE IMAGEM COM SELO DE DESCONTO IDÊNTICA À PRÉVIA (CANVAS HD)
  // =========================================================================
  let blobImagemComSeloAtual = null;
  let dataUrlImagemComSeloAtual = null;

  function extrairCodigoGrupo(url) {
    if (!url) return '';
    const str = String(url).trim();
    const match = str.match(/chat\.whatsapp\.com\/([a-zA-Z0-9_-]+)/i);
    if (match) return match[1];
    if (/^[a-zA-Z0-9_-]{15,35}$/.test(str)) return str;
    return '';
  }

  let cacheUltimoProdutoId = null;
  let cacheUltimoResultadoImg = null;

  function abrirProtocoloWhatsAppDesktop(urlDesktop) {
    if (!urlDesktop) return;
    try {
      const a = document.createElement('a');
      a.href = urlDesktop;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try { document.body.removeChild(a); } catch (e) {}
      }, 500);
    } catch (err) {
      console.warn('Falha no a.click whatsapp://', err);
      try { window.location.assign(urlDesktop); } catch (_) {}
    }
  }

  // Abertura inteligente:
  // 1. No computador: pede para abrir o WhatsApp do Computador (App PC).
  // 2. Se o app não estiver instalado (janela não perdeu foco), abre no WhatsApp Web como fallback.
  // 3. Se for celular, abre direto no aplicativo do WhatsApp mobile.
  function abrirWhatsAppComFallbackDesktopWeb(urlDesktop, urlWeb, urlMobile, isMobile) {
    if (isMobile) {
      try {
        window.location.href = urlMobile;
      } catch (eM) {
        window.open(urlMobile, '_blank');
      }
      return;
    }

    // No Computador: pede para abrir o WhatsApp do Computador (App PC)
    abrirProtocoloWhatsAppDesktop(urlDesktop);

    // Se o computador não tiver o WhatsApp instalado (ou se o app não responder),
    // detectamos que a janela não perdeu foco e abrimos no WhatsApp Web como fallback inteligente
    let appAbriu = false;
    const onWindowBlur = () => {
      appAbriu = true;
      window.removeEventListener('blur', onWindowBlur);
    };
    window.addEventListener('blur', onWindowBlur);

    setTimeout(() => {
      window.removeEventListener('blur', onWindowBlur);
      if (!appAbriu && !document.hidden) {
        console.log('WhatsApp do Computador não detectado ou não abriu. Acionando WhatsApp Web...');
        mostrarToast('info', '🌐 WhatsApp do Computador não detectado. Abrindo pelo WhatsApp Web...');
        try {
          window.open(urlWeb, '_blank');
        } catch (eWeb) {
          console.warn('Falha ao abrir fallback web:', eWeb);
        }
      }
    }, 2200);
  }

  // Gera a imagem do produto estampada com o selo vermelho de desconto no topo direito
  // (Idêntico ao modelo da prévia do celular: media_1790510506302.png)
  async function gerarImagemComSeloDesconto(produto) {
    const p = produto || produtosPromocionais[produtoFocoIndex];
    if (!p || !p.imagem) return null;

    // Retorno instantâneo do cache se já gerado para este produto (0ms delay)
    if (cacheUltimoProdutoId === p.id && cacheUltimoResultadoImg) {
      return cacheUltimoResultadoImg;
    }

    const precoAntigo = p.precoAntigo || p.preco_antigo || '';
    const precoAtual = p.precoAtual || p.preco_atual || '';
    let descontoTexto = p.desconto || '';
    if (!descontoTexto || !descontoTexto.includes('%')) {
      const pAnt = parsePreco(precoAntigo);
      const pAtu = parsePreco(precoAtual);
      if (pAnt > pAtu && pAtu > 0) {
        descontoTexto = '-' + Math.round((1 - pAtu / pAnt) * 100) + '% OFF';
      } else {
        descontoTexto = '-50% OFF';
      }
    } else {
      descontoTexto = descontoTexto.replace(/Desconto/i, 'OFF').trim();
      if (!descontoTexto.toUpperCase().includes('OFF')) {
        descontoTexto += ' OFF';
      }
    }

    const urls = [obterUrlProxyImagem(p.imagem), p.imagem];
    let imgElement = null;

    for (const url of urls) {
      try {
        const resp = await fetch(url);
        if (resp.ok) {
          const blob = await resp.blob();
          const bmp = await createImageBitmap(blob);
          imgElement = bmp;
          break;
        }
      } catch (err) {
        // Tenta próxima URL
      }
    }

    if (!imgElement) {
      imgElement = await new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = p.imagem;
      });
    }

    if (!imgElement) return null;

    const canvas = document.createElement('canvas');
    const width = imgElement.naturalWidth || imgElement.width || 800;
    const height = imgElement.naturalHeight || imgElement.height || 800;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    // Desenha a foto original
    ctx.drawImage(imgElement, 0, 0, width, height);

    // Desenha o Selo Vermelho com cantos arredondados e sombra no topo direito (media_1790510506302.png)
    const baseDim = Math.min(width, height);
    const escala = Math.max(baseDim / 500, 0.75);
    const fontSize = Math.round(22 * escala);
    const padX = Math.round(16 * escala);
    const padY = Math.round(8 * escala);
    const borderRadius = Math.round(8 * escala);
    const margin = Math.round(18 * escala);

    ctx.font = 'bold ' + fontSize + 'px "Segoe UI", -apple-system, Roboto, Helvetica, Arial, sans-serif';
    const textMetrics = ctx.measureText(descontoTexto);
    const badgeW = textMetrics.width + (padX * 2);
    const badgeH = fontSize + (padY * 2);

    const badgeX = width - badgeW - margin;
    const badgeY = margin;

    // Sombra do selo
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = Math.round(8 * escala);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.round(3 * escala);

    // Fundo vermelho arredondado
    ctx.fillStyle = '#ef4444';
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, borderRadius);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(badgeX + borderRadius, badgeY);
      ctx.lineTo(badgeX + badgeW - borderRadius, badgeY);
      ctx.quadraticCurveTo(badgeX + badgeW, badgeY, badgeX + badgeW, badgeY + borderRadius);
      ctx.lineTo(badgeX + badgeW, badgeY + badgeH - borderRadius);
      ctx.quadraticCurveTo(badgeX + badgeW, badgeY + badgeH, badgeX + badgeW - borderRadius, badgeY + badgeH);
      ctx.lineTo(badgeX + borderRadius, badgeY + badgeH);
      ctx.quadraticCurveTo(badgeX, badgeY + badgeH, badgeX, badgeY + badgeH - borderRadius);
      ctx.lineTo(badgeX, badgeY + borderRadius);
      ctx.quadraticCurveTo(badgeX, badgeY, badgeX + borderRadius, badgeY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Texto branco em negrito centralizado no selo
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold ' + fontSize + 'px "Segoe UI", -apple-system, Roboto, Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(descontoTexto, badgeX + (badgeW / 2), badgeY + (badgeH / 2) + Math.round(1 * escala));
    ctx.restore();

    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const dataUrl = canvas.toDataURL('image/png');

    blobImagemComSeloAtual = blob;
    dataUrlImagemComSeloAtual = dataUrl;

    cacheUltimoProdutoId = p.id;
    cacheUltimoResultadoImg = { blob, dataUrl, canvas, descontoTexto };

    return cacheUltimoResultadoImg;
  }

  // Converte a imagem do produto para PNG em Canvas para compatibilidade total com ClipboardItem
  async function obterBlobPngImagem(urlImagem) {
    if (!urlImagem) return null;
    const urlsParaTentar = [obterUrlProxyImagem(urlImagem), urlImagem];
    
    for (const url of urlsParaTentar) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          const blobOriginal = await res.blob();
          const bitmap = await createImageBitmap(blobOriginal);
          const canvas = document.createElement('canvas');
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(bitmap, 0, 0);
          return await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        }
      } catch (err) {}
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || img.width;
          canvas.height = img.naturalHeight || img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          canvas.toBlob(resolve, 'image/png');
        } catch (err) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = urlImagem;
    });
  }

  // Baixar foto do produto no computador ou celular em alta resolução (com selo de desconto oficial)
  async function baixarFotoProduto(produto) {
    const p = produto || produtosPromocionais[produtoFocoIndex];
    if (!p || !p.imagem) {
      mostrarToast('error', 'Nenhuma imagem disponível para este produto.');
      return;
    }
    mostrarToast('success', 'Preparando download da foto oficial de "' + p.nome + '"...');
    try {
      let blobParaDownload = blobImagemComSeloAtual;
      if (!blobParaDownload) {
        const gerado = await gerarImagemComSeloDesconto(p);
        if (gerado && gerado.blob) blobParaDownload = gerado.blob;
      }
      if (blobParaDownload) {
        const url = URL.createObjectURL(blobParaDownload);
        const a = document.createElement('a');
        a.href = url;
        const nomeLimpo = (p.nome || 'produto').replace(/[^a-zA-Z0-9]/g, '_');
        a.download = 'MIX_PROMOÇÃO_' + nomeLimpo + '_COM_SELO.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        mostrarToast('success', '📸 Foto de "' + p.nome + '" baixada com selo oficial de desconto!');
        return;
      }
    } catch (e) {
      console.warn('Download direto via blob com selo falhou:', e);
    }
    window.open(p.imagem, '_blank');
  }

  // Copiar foto do produto diretamente para a área de transferência com selo de desconto
  async function copiarFotoProdutoClipboard(produto) {
    const p = produto || produtosPromocionais[produtoFocoIndex];
    if (!p || !p.imagem) {
      mostrarToast('error', 'Nenhuma imagem disponível para copiar.');
      return false;
    }
    try {
      let blobParaCopiar = blobImagemComSeloAtual;
      if (!blobParaCopiar) {
        const gerado = await gerarImagemComSeloDesconto(p);
        if (gerado && gerado.blob) blobParaCopiar = gerado.blob;
      }
      if (blobParaCopiar && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blobParaCopiar })
        ]);
        mostrarToast('success', '📸 Foto com selo de "' + p.nome + '" copiada! Pressione Ctrl+V no chat do WhatsApp.');
        return true;
      }
    } catch (err) {
      console.warn('Clipboard write image erro:', err);
    }
    mostrarToast('error', 'Não foi possível copiar a foto automaticamente. Clique em Baixar Foto.');
    return false;
  }

  // =========================================================================
  // SELETOR DE MODO DE ENVIO & ASSISTENTE DE DISPARO (1 ÚNICO BALÃO)
  // =========================================================================
  let modoEnvioWppAtual = localStorage.getItem('mixWppModoEnvio') || 'card_preview';

  function atualizarBotoesModoEnvio() {
    document.querySelectorAll('#groupModoEnvioWpp .btn-modo-pill').forEach(btn => {
      if (btn.getAttribute('data-modo') === modoEnvioWppAtual) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  document.querySelectorAll('#groupModoEnvioWpp .btn-modo-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      modoEnvioWppAtual = btn.getAttribute('data-modo') || 'card_preview';
      localStorage.setItem('mixWppModoEnvio', modoEnvioWppAtual);
      atualizarBotoesModoEnvio();
      mostrarToast('success', 'Formato de envio: ' + btn.textContent.trim());
    });
  });
  atualizarBotoesModoEnvio();

  // Modal Assistente de Disparo
  const modalDisparoWhatsapp = document.getElementById('modalDisparoWhatsapp');
  const btnFecharModalDisparo = document.getElementById('btnFecharModalDisparo');
  const btnModalCopiarTexto = document.getElementById('btnModalCopiarTexto');
  const btnModalCopiarFoto = document.getElementById('btnModalCopiarFoto');
  const btnModalBaixarFoto = document.getElementById('btnModalBaixarFoto');
  const btnModalAbrirWhatsApp = document.getElementById('btnModalAbrirWhatsApp');
  const btnModalAbrirDesktop = document.getElementById('btnModalAbrirDesktop');
  const btnModalAbrirWeb = document.getElementById('btnModalAbrirWeb');
  const btnModalAbrirMobile = document.getElementById('btnModalAbrirMobile');
  const modalDisplayUrlProduto = document.getElementById('modalDisplayUrlProduto');
  const modalCardPreviewInfo = document.getElementById('modalCardPreviewInfo');
  const modalPreviewImgComSelo = document.getElementById('modalPreviewImgComSelo');
  const modalPreviewBadgeDesconto = document.getElementById('modalPreviewBadgeDesconto');
  const modalPreviewTextSnippet = document.getElementById('modalPreviewTextSnippet');

  let textoUltimoDisparo = '';
  let produtoUltimoDisparo = null;
  let urlDesktopUltimoDisparo = '';
  let urlWebUltimoDisparo = '';
  let urlMobileUltimoDisparo = '';
  let urlWppUltimoDisparo = '';

  if (btnFecharModalDisparo && modalDisparoWhatsapp) {
    btnFecharModalDisparo.addEventListener('click', () => {
      modalDisparoWhatsapp.style.display = 'none';
    });
    modalDisparoWhatsapp.addEventListener('click', (e) => {
      if (e.target === modalDisparoWhatsapp) {
        modalDisparoWhatsapp.style.display = 'none';
      }
    });
  }

  if (btnModalCopiarTexto) {
    btnModalCopiarTexto.addEventListener('click', async () => {
      if (textoUltimoDisparo) {
        await navigator.clipboard.writeText(textoUltimoDisparo);
        mostrarToast('success', '📋 Legenda copiada para a área de transferência!');
      }
    });
  }

  if (btnModalCopiarFoto) {
    btnModalCopiarFoto.addEventListener('click', async () => {
      if (blobImagemComSeloAtual && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blobImagemComSeloAtual })
          ]);
          mostrarToast('success', '📸 Foto com selo copiada! Pressione Ctrl+V no chat do WhatsApp.');
          return;
        } catch (e) {
          console.warn('Erro ao copiar foto:', e);
        }
      }
      if (produtoUltimoDisparo) {
        await copiarFotoProdutoClipboard(produtoUltimoDisparo);
      }
    });
  }

  if (btnModalBaixarFoto) {
    btnModalBaixarFoto.addEventListener('click', async () => {
      if (produtoUltimoDisparo) {
        await baixarFotoProduto(produtoUltimoDisparo);
      }
    });
  }

  if (btnModalAbrirDesktop) {
    btnModalAbrirDesktop.addEventListener('click', () => {
      if (urlDesktopUltimoDisparo) {
        abrirProtocoloWhatsAppDesktop(urlDesktopUltimoDisparo);
        mostrarToast('success', '💻 Solicitando abertura do WhatsApp do Computador...');
      }
    });
  }

  if (btnModalAbrirWeb) {
    btnModalAbrirWeb.addEventListener('click', () => {
      const url = urlWebUltimoDisparo || 'https://web.whatsapp.com/';
      window.open(url, '_blank');
      mostrarToast('success', '🌐 Abrindo WhatsApp Web em nova aba...');
    });
  }

  if (btnModalAbrirMobile) {
    btnModalAbrirMobile.addEventListener('click', () => {
      const url = urlMobileUltimoDisparo || ('whatsapp://send?text=' + encodeURIComponent(textoUltimoDisparo));
      window.location.href = url;
    });
  }

  if (btnModalAbrirWhatsApp) {
    btnModalAbrirWhatsApp.addEventListener('click', () => {
      const isMobile = /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);
      abrirWhatsAppComFallbackDesktopWeb(
        urlDesktopUltimoDisparo,
        urlWebUltimoDisparo || 'https://web.whatsapp.com/',
        urlMobileUltimoDisparo,
        isMobile
      );
      mostrarToast('success', '🚀 Solicitando abertura do WhatsApp...');
    });
  }

  function abrirModalDisparo(produto, texto, urlLoja, urlDesktop, urlWeb, urlMobile, resultadoImg) {
    textoUltimoDisparo = texto;
    produtoUltimoDisparo = produto;
    urlDesktopUltimoDisparo = urlDesktop || '';
    urlWebUltimoDisparo = urlWeb || '';
    urlMobileUltimoDisparo = urlMobile || '';
    urlWppUltimoDisparo = urlDesktop || urlWeb || '';

    const p = produto || produtosPromocionais[produtoFocoIndex] || {};

    // 1. Atualizar imagem da prévia com selo de desconto
    if (modalPreviewImgComSelo) {
      if (resultadoImg && resultadoImg.dataUrl) {
        modalPreviewImgComSelo.src = resultadoImg.dataUrl;
      } else if (p.imagem) {
        modalPreviewImgComSelo.src = p.imagem;
      }
    }

    if (modalPreviewBadgeDesconto) {
      const precoAntigo = p.precoAntigo || p.preco_antigo || '';
      const precoAtual = p.precoAtual || p.preco_atual || '';
      const desc = p.desconto || (parsePreco(precoAntigo) > parsePreco(precoAtual) ? ('-' + Math.round((1 - parsePreco(precoAtual) / parsePreco(precoAntigo)) * 100) + '% OFF') : '-50% OFF');
      modalPreviewBadgeDesconto.textContent = desc;
    }

    if (modalPreviewTextSnippet) {
      modalPreviewTextSnippet.textContent = texto.length > 240 ? texto.substring(0, 240) + '...' : texto;
    }

    // 2. Atualizar URL exibida
    if (modalDisplayUrlProduto) {
      modalDisplayUrlProduto.textContent = urlLoja;
    }

    // 3. Atualizar instruções no card
    if (modalCardPreviewInfo) {
      modalCardPreviewInfo.innerHTML = '<div class="envio-card-badge"><i class="fa-solid fa-circle-check"></i> 1 ÚNICO BALÃO: FOTO COM SELO + LEGENDA NO WHATSAPP</div>' +
        '<div class="envio-card-title"><i class="fa-solid fa-desktop"></i> Envio Idêntico à Prévia do Celular:</div>' +
        '<div class="envio-card-steps">' +
          '<div class="step-item"><span class="step-num">1</span> <span>Pedimos para abrir o <strong>WhatsApp do Computador</strong> (se instalado, confirme <em>"Abrir WhatsApp"</em> no aviso do navegador).</span></div>' +
          '<div class="step-item"><span class="step-num">2</span> <span>A foto com <strong>selo de desconto já está copiada</strong>! No chat, pressione <strong>Ctrl + V</strong> para colar a foto.</span></div>' +
          '<div class="step-item"><span class="step-num">3</span> <span>No campo de legenda da foto, cole o texto da oferta e aperte <strong>Enter</strong>!</span></div>' +
          '<div class="step-item"><span class="step-num">4</span> <span>A mensagem é enviada em <strong>1 ÚNICO BALÃO com foto grande e texto</strong>, idêntico à prévia do celular!</span></div>' +
        '</div>';
    }

    if (modalDisparoWhatsapp) {
      modalDisparoWhatsapp.style.display = 'flex';
    }
  }

  // =========================================================================
  // DISPARO DE TESTE PARA O GRUPO VIP OFICIAL (FOTO COM SELO + TEXTO)
  // =========================================================================
  async function dispararTesteGrupo(produtoAlvo) {
    const p = produtoAlvo || produtosPromocionais[produtoFocoIndex];
    if (!p) {
      mostrarToast('error', 'Nenhum produto promocional selecionado!');
      return;
    }

    let texto = '';
    if (p === produtosPromocionais[produtoFocoIndex] && editorTextoMockup && editorTextoMockup.value.trim()) {
      texto = editorTextoMockup.value.trim();
    } else {
      texto = gerarCopyIaIndividual(p);
    }

    if (!texto) {
      mostrarToast('error', 'A mensagem está vazia!');
      return;
    }

    // 1. URLs de destino calculadas de forma síncrona
    const grupoUrl = (inputLinkGrupoVip && inputLinkGrupoVip.value.trim()) ? inputLinkGrupoVip.value.trim() : DEFAULT_GRUPO_VIP_URL;
    const codigoGrupo = extrairCodigoGrupo(grupoUrl);
    const urlLojaPublica = obterUrlPublicaLoja() + '?busca=' + encodeURIComponent(p.nome);
    const isMobile = /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);

    // Abre o seletor de conversa/grupo do WhatsApp já com o texto da oferta pronto para enviar ao grupo
    const urlDesktop = 'whatsapp://send?text=' + encodeURIComponent(texto);
    const urlWeb = 'https://web.whatsapp.com/send?text=' + encodeURIComponent(texto);
    const urlMobile = 'whatsapp://send?text=' + encodeURIComponent(texto);

    // 1.5 Se houver API/Gateway do WhatsApp configurada, envia FOTO + LEGENDA 100% automático (sem precisar de Ctrl+V!)
    const apiWppUrl = (inputWppApiWebhookUrl && inputWppApiWebhookUrl.value.trim()) || localStorage.getItem("mixWppApiWebhookUrl") || "";
    const apiWppGrupo = (inputWppGrupoId && inputWppGrupoId.value.trim()) || localStorage.getItem("mixWppGrupoId") || "";
    const apiWppToken = (inputWppApiToken && inputWppApiToken.value.trim()) || localStorage.getItem("mixWppApiToken") || "";

    if (apiWppUrl || (wppBotConectado && apiWppGrupo)) {
      mostrarToast("info", "⏳ Enviando foto + texto automaticamente via API do WhatsApp...");
      let imgAuto = cacheUltimoResultadoImg;
      if (!imgAuto || cacheUltimoProdutoId !== p.id) {
        try { imgAuto = await gerarImagemComSeloDesconto(p); } catch (_) {}
      }
      try {
        const respApi = await fetch(`${apiBase}/api/whatsapp/enviar-oferta`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            apiUrl: apiWppUrl,
            apiToken: apiWppToken,
            grupoId: apiWppGrupo,
            imagemBase64: imgAuto && imgAuto.dataUrl ? imgAuto.dataUrl : "",
            imagemUrl: p.imagem || "",
            legenda: texto
          })
        });
        const dataApi = await respApi.json().catch(() => ({}));
        if (respApi.ok && dataApi.sucesso) {
          mostrarToast("success", "✅ Foto com selo + texto enviados AUTOMATICAMENTE para o grupo!");
          setTimeout(carregarMensagensGrupoAoVivo, 800);
          return;
        }
        mostrarToast("error", dataApi.mensagem || "Falha na API do WhatsApp. Abrindo WhatsApp Desktop...");
      } catch (apiErr) {
        mostrarToast("error", "Erro ao conectar à API do WhatsApp. Abrindo WhatsApp Desktop...");
      }
    }

    // 2. Copia a foto do cache de forma não-bloqueante ANTES de abrir o WhatsApp Desktop (mantém o gesto síncrono para o Chrome não bloquear whatsapp://)
    let resultadoImg = (cacheUltimoProdutoId === p.id && cacheUltimoResultadoImg) ? cacheUltimoResultadoImg : null;
    let copiouFoto = false;
    if (resultadoImg && resultadoImg.blob && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
      try {
        navigator.clipboard.write([new ClipboardItem({ 'image/png': resultadoImg.blob })]).catch(() => {});
        copiouFoto = true;
      } catch (_) {}
    }

    // 3. DISPARO SÍNCRONO NO GESTO DO USUÁRIO para o WhatsApp do PC (whatsapp://send?text=...) abrir sem bloqueio do navegador
    abrirWhatsAppComFallbackDesktopWeb(urlDesktop, urlWeb, urlMobile, isMobile);

    // 4. Se a imagem ainda não estava em cache, gera em segundo plano e atualiza o modal
    if (!resultadoImg) {
      try {
        resultadoImg = await gerarImagemComSeloDesconto(p);
      } catch (e) {
        console.warn('Falha ao gerar selo de desconto:', e);
      }
    }

    if (isMobile && resultadoImg && resultadoImg.blob && navigator.canShare) {
      try {
        const file = new File([resultadoImg.blob], 'oferta_' + (p.nome || 'produto').replace(/[^a-zA-Z0-9]/g, '_') + '.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'MIX-PROMOÇÃO | ' + p.nome,
            text: texto,
            files: [file]
          });
          return;
        }
      } catch (err) {}
    }

    // 5. Abre o Modal Assistente com a prévia comparativa
    abrirModalDisparo(p, texto, urlLojaPublica, urlDesktop, urlWeb, urlMobile, resultadoImg);
    mostrarToast('success', copiouFoto
      ? '📸 Foto com selo copiada! No WhatsApp do PC, aperte Ctrl+V para juntar foto + texto em 1 balão.'
      : '🚀 WhatsApp aberto! Clique em "Copiar Foto" no modal e aperte Ctrl+V no WhatsApp.');

    // 6. Registrar no histórico de envios
    const agora = new Date();
    const dataHoraStr = agora.toLocaleDateString('pt-BR') + ' às ' + agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const nomeGrupo = (inputNomeGrupoVip && inputNomeGrupoVip.value.trim()) ? inputNomeGrupoVip.value.trim() : DEFAULT_GRUPO_VIP_NOME;
    historicoEnvios.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      data: dataHoraStr,
      destino: '🧪 Teste Grupo: ' + nomeGrupo,
      texto: '[' + p.nome + '] ' + texto.substring(0, 130) + '...'
    });
    localStorage.setItem('mixWppHistoricoEnvios', JSON.stringify(historicoEnvios));
    renderizarHistorico();
  }

  // =========================================================================
  // DISPARO DE MENSAGENS INDIVIDUAIS E SEQUENCIAIS (1 ÚNICO BALÃO)
  // =========================================================================
  async function realizarDisparoIndividual(produtoAlvo, ehSequencial = false) {
    const p = produtoAlvo || produtosPromocionais[produtoFocoIndex];
    if (!p) {
      mostrarToast('error', 'Nenhum produto promocional selecionado!');
      return;
    }

    let texto = '';
    if (p === produtosPromocionais[produtoFocoIndex] && editorTextoMockup && editorTextoMockup.value.trim()) {
      texto = editorTextoMockup.value.trim();
    } else {
      texto = gerarCopyIaIndividual(p);
    }

    if (!texto) {
      mostrarToast('error', 'A mensagem está vazia!');
      return;
    }

    const destinoRadio = document.querySelector('input[name="destinoDisparo"]:checked');
    const destino = destinoRadio ? destinoRadio.value : (localStorage.getItem('mixWppDestinoDisparo') || 'grupo_vip');

    const agora = new Date();
    const dataHoraStr = agora.toLocaleDateString('pt-BR') + ' às ' + agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const nomeGrupo = (inputNomeGrupoVip && inputNomeGrupoVip.value.trim()) ? inputNomeGrupoVip.value.trim() : DEFAULT_GRUPO_VIP_NOME;
    const urlLojaPublica = obterUrlPublicaLoja() + '?busca=' + encodeURIComponent(p.nome);
    const grupoUrl = (inputLinkGrupoVip && inputLinkGrupoVip.value.trim()) ? inputLinkGrupoVip.value.trim() : DEFAULT_GRUPO_VIP_URL;
    const codigoGrupo = extrairCodigoGrupo(grupoUrl);

    const isMobile = /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);

    // Monta as URLs para Desktop, Web e Celular imediatamente
    let urlDesktop = '';
    let urlWeb = '';
    let urlMobile = '';

    if (destino === 'grupo_vip') {
      urlDesktop = 'whatsapp://send?text=' + encodeURIComponent(texto);
      urlWeb = 'https://web.whatsapp.com/send?text=' + encodeURIComponent(texto);
      urlMobile = 'whatsapp://send?text=' + encodeURIComponent(texto);
    } else if (destino === 'todos_clientes') {
      const clientesComTel = clientesBanco.filter(c => c.telefone && c.telefone.trim().length >= 8);
      const primeiroTel = clientesComTel.length > 0 ? formatarNumeroWhatsApp(clientesComTel[0].telefone) : '';
      if (primeiroTel) {
        urlDesktop = 'whatsapp://send?phone=' + primeiroTel + '&text=' + encodeURIComponent(texto);
        urlWeb = 'https://web.whatsapp.com/send?phone=' + primeiroTel + '&text=' + encodeURIComponent(texto);
        urlMobile = 'https://api.whatsapp.com/send?phone=' + primeiroTel + '&text=' + encodeURIComponent(texto);
      } else {
        urlDesktop = 'whatsapp://send?text=' + encodeURIComponent(texto);
        urlWeb = 'https://web.whatsapp.com/send?text=' + encodeURIComponent(texto);
        urlMobile = 'whatsapp://send?text=' + encodeURIComponent(texto);
      }
    } else {
      urlDesktop = 'whatsapp://send?text=' + encodeURIComponent(texto);
      urlWeb = 'https://web.whatsapp.com/';
      urlMobile = 'whatsapp://send?text=' + encodeURIComponent(texto);
    }

    // 0.5 Se houver API/Gateway do WhatsApp configurada, envia FOTO + LEGENDA 100% automático (sem Ctrl+V!)
    const apiWppUrlInd = (inputWppApiWebhookUrl && inputWppApiWebhookUrl.value.trim()) || localStorage.getItem("mixWppApiWebhookUrl") || "";
    const apiWppGrupoInd = (inputWppGrupoId && inputWppGrupoId.value.trim()) || localStorage.getItem("mixWppGrupoId") || "";
    const apiWppTokenInd = (inputWppApiToken && inputWppApiToken.value.trim()) || localStorage.getItem("mixWppApiToken") || "";

    if ((apiWppUrlInd || (wppBotConectado && apiWppGrupoInd)) && destino === 'grupo_vip') {
      let imgAutoInd = cacheUltimoResultadoImg;
      if (!imgAutoInd || cacheUltimoProdutoId !== p.id) {
        try { imgAutoInd = await gerarImagemComSeloDesconto(p); } catch (_) {}
      }
      try {
        const respApi = await fetch(`${apiBase}/api/whatsapp/enviar-oferta`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            apiUrl: apiWppUrlInd,
            apiToken: apiWppTokenInd,
            grupoId: apiWppGrupoInd,
            imagemBase64: imgAutoInd && imgAutoInd.dataUrl ? imgAutoInd.dataUrl : "",
            imagemUrl: p.imagem || "",
            legenda: texto
          })
        });
        const dataApi = await respApi.json().catch(() => ({}));
        if (respApi.ok && dataApi.sucesso) {
          if (!ehSequencial) mostrarToast("success", "✅ Foto com selo + texto enviados AUTOMATICAMENTE para o grupo!");
          setTimeout(carregarMensagensGrupoAoVivo, 800);
          return;
        }
      } catch (_) {}
    }

    // 1. Copia a foto do cache de forma não-bloqueante ANTES de abrir o WhatsApp do PC (mantém o gesto síncrono para o Chrome não bloquear whatsapp://)
    let resultadoImg = (cacheUltimoProdutoId === p.id && cacheUltimoResultadoImg) ? cacheUltimoResultadoImg : null;
    let copiouFoto = false;
    if (resultadoImg && resultadoImg.blob && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
      try {
        navigator.clipboard.write([new ClipboardItem({ 'image/png': resultadoImg.blob })]).catch(() => {});
        copiouFoto = true;
      } catch (_) {}
    }

    // 2. DISPARO SÍNCRONO NO GESTO DO USUÁRIO para o WhatsApp do PC (whatsapp://send?text=...) abrir sem bloqueio
    if (!ehSequencial || (ehSequencial && produtoAlvo === produtosPromocionais[0])) {
      abrirWhatsAppComFallbackDesktopWeb(urlDesktop, urlWeb, urlMobile, isMobile);
    }

    // 3. Se a imagem ainda não estava em cache, gera em segundo plano
    if (!resultadoImg) {
      try {
        resultadoImg = await gerarImagemComSeloDesconto(p);
      } catch (e) {
        console.warn('Falha ao gerar selo de desconto:', e);
      }
    }

    // Mobile Nativo (Web Share API)
    if (isMobile && resultadoImg && resultadoImg.blob && navigator.canShare && !ehSequencial && modoEnvioWppAtual !== 'texto_direto') {
      try {
        const file = new File([resultadoImg.blob], 'oferta_' + (p.nome || 'produto').replace(/[^a-zA-Z0-9]/g, '_') + '.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'MIX-PROMOÇÃO | ' + p.nome,
            text: texto,
            files: [file]
          });
          return;
        }
      } catch (err) {}
    }

    if (!ehSequencial) {
      abrirModalDisparo(p, texto, urlLojaPublica, urlDesktop, urlWeb, urlMobile, resultadoImg);
      mostrarToast('success', copiouFoto
        ? '📸 Foto com selo copiada! No WhatsApp do PC, aperte Ctrl+V para enviar foto + texto em 1 único balão.'
        : '🚀 WhatsApp aberto! Clique em "Copiar Foto" no modal e aperte Ctrl+V no WhatsApp.');
    }

    // Registrar no histórico de envios
    const novoEnvio = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      data: dataHoraStr,
      destino: destino === 'grupo_vip' ? ('Grupo VIP: ' + nomeGrupo) : (destino === 'todos_clientes' ? 'Todos os Clientes do Banco' : 'WhatsApp Web'),
      texto: '[' + p.nome + '] ' + texto.substring(0, 130) + '...'
    };
    historicoEnvios.unshift(novoEnvio);
    localStorage.setItem('mixWppHistoricoEnvios', JSON.stringify(historicoEnvios));
    renderizarHistorico();
  }

  // Disparar até 5 produtos sequencialmente (um de cada vez com intervalo)
  async function dispararTodosCincoSequencial() {
    if (isEnviandoSequencial) {
      mostrarToast('error', 'Já existe um disparo sequencial em andamento. Aguarde...');
      return;
    }

    if (!produtosPromocionais || produtosPromocionais.length === 0) {
      mostrarToast('error', 'Nenhum produto promocional disponível para envio.');
      return;
    }

    const total = produtosPromocionais.length;
    isEnviandoSequencial = true;

    // Exibe card de progresso
    const cardProgresso = document.getElementById('cardProgressoSequencial');
    const txtProgresso = document.getElementById('txtProgressoSequencial');
    const txtPorcentagem = document.getElementById('txtProgressoPorcentagem');
    const barFill = document.getElementById('barProgressoFill');

    if (cardProgresso) cardProgresso.style.display = 'block';

    mostrarToast('success', 'Iniciando disparo sequencial de ' + total + ' produtos com fotos (1 de cada vez)...');

    for (let i = 0; i < total; i++) {
      const prod = produtosPromocionais[i];
      focarProduto(i);

      const percent = Math.round(((i + 1) / total) * 100);
      if (barFill) barFill.style.width = percent + '%';
      if (txtPorcentagem) txtPorcentagem.textContent = percent + '%';
      if (txtProgresso) {
        txtProgresso.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Disparando produto ' + (i + 1) + ' de ' + total + ': <strong>' + prod.nome + '</strong>...';
      }

      await realizarDisparoIndividual(prod, true);

      // Intervalo entre produtos para simular envio humano e permitir visualização do mockup
      if (i < total - 1) {
        await new Promise(resolve => setTimeout(resolve, 2500));
      }
    }

    if (txtProgresso) {
      txtProgresso.innerHTML = '<i class="fa-solid fa-circle-check" style="color:var(--wpp-green);"></i> Todos os ' + total + ' produtos foram disparados com sucesso (um de cada vez)!';
    }

    setTimeout(() => {
      if (cardProgresso) cardProgresso.style.display = 'none';
      if (barFill) barFill.style.width = '0%';
      if (txtPorcentagem) txtPorcentagem.textContent = '0%';
      isEnviandoSequencial = false;
    }, 3500);

    mostrarToast('success', '✅ Concluído! Todos os ' + total + ' produtos promocionais foram disparados com foto!');
  }

  // Event Listeners de Disparo e Ações de Foto
  const btnDispararCincoSequencial = document.getElementById('btnDispararCincoSequencial');
  if (btnDispararCincoSequencial) {
    btnDispararCincoSequencial.addEventListener('click', dispararTodosCincoSequencial);
  }

  const btnDispararMockupSequencial = document.getElementById('btnDispararMockupSequencial');
  if (btnDispararMockupSequencial) {
    btnDispararMockupSequencial.addEventListener('click', dispararTodosCincoSequencial);
  }

  const btnDispararDoMockup = document.getElementById('btnDispararDoMockup');
  if (btnDispararDoMockup) {
    btnDispararDoMockup.addEventListener('click', () => {
      realizarDisparoIndividual(produtosPromocionais[produtoFocoIndex]);
    });
  }

  const btnDispararIaDireto = document.getElementById('btnDispararIaDireto');
  if (btnDispararIaDireto) {
    btnDispararIaDireto.addEventListener('click', () => {
      realizarDisparoIndividual(produtosPromocionais[produtoFocoIndex]);
    });
  }

  const btnDispararTesteGrupo = document.getElementById('btnDispararTesteGrupo');
  if (btnDispararTesteGrupo) {
    btnDispararTesteGrupo.addEventListener('click', () => {
      dispararTesteGrupo(produtosPromocionais[produtoFocoIndex]);
    });
  }

  const btnDispararIaTeste = document.getElementById('btnDispararIaTeste');
  if (btnDispararIaTeste) {
    btnDispararIaTeste.addEventListener('click', () => {
      dispararTesteGrupo(produtosPromocionais[produtoFocoIndex]);
    });
  }

  const btnBaixarFotoMockup = document.getElementById('btnBaixarFotoMockup');
  if (btnBaixarFotoMockup) {
    btnBaixarFotoMockup.addEventListener('click', () => {
      baixarFotoProduto(produtosPromocionais[produtoFocoIndex]);
    });
  }

  const btnCopiarFotoMockup = document.getElementById('btnCopiarFotoMockup');
  if (btnCopiarFotoMockup) {
    btnCopiarFotoMockup.addEventListener('click', () => {
      copiarFotoProdutoClipboard(produtosPromocionais[produtoFocoIndex]);
    });
  }


  // =========================================================================
  // CARREGAR E GERENCIAR CLIENTES CADASTRADOS NO BANCO DE DADOS (MySQL)
  // =========================================================================
  async function carregarClientesBanco() {
    const tbody = document.getElementById("tbodyClientesBanco");
    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="loading-state-row">
            <div class="loading-spinner"></div>
            <span>Carregando clientes cadastrados no banco de dados MySQL...</span>
          </td>
        </tr>`;
    }

    try {
      let res = await fetch(`${apiBase}/api/clientes`).catch(() => null);
      if ((!res || !res.ok) && apiBase) {
        res = await fetch("/api/clientes").catch(() => null);
      }
      if (res && res.ok) {
        const data = await res.json().catch(() => null);
        if (data && Array.isArray(data.clientes) && data.clientes.length > 0) {
          clientesBanco = data.clientes;
          localStorage.setItem("mixWppClientesBancoCache", JSON.stringify(clientesBanco));
          autoSincronizarNovosClientes();
          renderizarTabelaClientes();
          atualizarKpisGerais();
          return;
        }
      }
    } catch (err) {
      console.warn("API de clientes não disponível:", err);
    }

    // Fallback de cache local se houver clientes salvos anteriormente
    try {
      const cache = JSON.parse(localStorage.getItem("mixWppClientesBancoCache") || "[]");
      if (Array.isArray(cache) && cache.length > 0) {
        clientesBanco = cache;
        renderizarTabelaClientes();
        atualizarKpisGerais();
        return;
      }
    } catch (_) {}

    // Caso a API não responda e não haja cache, exibir estado limpo
    clientesBanco = [];
    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="loading-state-row">
            <i class="fa-solid fa-users" style="font-size:2rem; color:#64748b; margin-bottom:8px; display:block;"></i>
            <span style="color:#94a3b8; font-weight:600;">Nenhum cliente cadastrado no momento.</span>
          </td>
        </tr>`;
    }
    atualizarKpisGerais();
  }

  // AUTO-ADICIONAR CLIENTES AO GRUPO VIP NO CADASTRO
  function autoSincronizarNovosClientes() {
    const autoAtivo = toggleAutoAddClientes ? toggleAutoAddClientes.checked : true;
    if (!autoAtivo) return;

    let novosAdicionados = 0;
    clientesBanco.forEach(c => {
      const temTelefone = c.telefone && c.telefone.trim().length >= 8;
      // Se não possui status salvo e tem telefone, adiciona automaticamente!
      if (temTelefone && !statusGrupoVipClientes[c.id]) {
        statusGrupoVipClientes[c.id] = "no_grupo";
        novosAdicionados++;
      }
    });

    if (novosAdicionados > 0) {
      localStorage.setItem("mixWppStatusGrupoClientes", JSON.stringify(statusGrupoVipClientes));
      mostrarToast("success", `⚡ ${novosAdicionados} novo(s) cliente(s) cadastrado(s) adicionado(s) automaticamente ao Grupo VIP!`);
    }
  }

  function getStatusCliente(clienteId, telefone) {
    if (!telefone || telefone.trim().length < 8) return "sem_tel";
    return statusGrupoVipClientes[clienteId] || "pendente";
  }

  function formatarNumeroWhatsApp(tel) {
    if (!tel) return "";
    let clean = tel.replace(/\D/g, "");
    if (clean.length === 10 || clean.length === 11) {
      clean = "55" + clean;
    }
    return clean;
  }

  function renderizarTabelaClientes(filtro = "", filtroPill = "todos") {
    const tbody = document.getElementById("tbodyClientesBanco");
    if (!tbody) return;

    const termo = filtro.toLowerCase().trim();

    let filtrados = clientesBanco.filter(c => {
      const matchBusca = !termo ||
        (c.nome && c.nome.toLowerCase().includes(termo)) ||
        (c.sobrenome && c.sobrenome.toLowerCase().includes(termo)) ||
        (c.telefone && c.telefone.includes(termo)) ||
        (c.cidade && c.cidade.toLowerCase().includes(termo)) ||
        (c.email && c.email.toLowerCase().includes(termo));

      const status = getStatusCliente(c.id, c.telefone);

      let matchPill = true;
      if (filtroPill === "no_grupo") matchPill = status === "no_grupo";
      else if (filtroPill === "pendentes") matchPill = status === "pendente";
      else if (filtroPill === "sem_tel") matchPill = status === "sem_tel";

      return matchBusca && matchPill;
    });

    // Atualizar Contadores dos Pills
    const countTodos = clientesBanco.length;
    const countNoGrupo = clientesBanco.filter(c => getStatusCliente(c.id, c.telefone) === "no_grupo").length;
    const countPendentes = clientesBanco.filter(c => getStatusCliente(c.id, c.telefone) === "pendente").length;
    const countSemTel = clientesBanco.filter(c => getStatusCliente(c.id, c.telefone) === "sem_tel").length;

    const pillTodos = document.getElementById("countPillTodos");
    const pillNoGrupo = document.getElementById("countPillNoGrupo");
    const pillPendentes = document.getElementById("countPillPendentes");
    const pillSemTel = document.getElementById("countPillSemTel");

    if (pillTodos) pillTodos.textContent = countTodos;
    if (pillNoGrupo) pillNoGrupo.textContent = countNoGrupo;
    if (pillPendentes) pillPendentes.textContent = countPendentes;
    if (pillSemTel) pillSemTel.textContent = countSemTel;

    if (filtrados.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="loading-state-row">
            <i class="fa-solid fa-user-slash" style="font-size:2rem; color:#64748b; margin-bottom:8px; display:block;"></i>
            <span>Nenhum cliente cadastrado corresponde aos filtros selecionados.</span>
          </td>
        </tr>`;
      return;
    }

    const grupoUrl = inputLinkGrupoVip ? inputLinkGrupoVip.value.trim() : DEFAULT_GRUPO_VIP_URL;

    tbody.innerHTML = filtrados.map(c => {
      const nomeCompleto = `${c.nome} ${c.sobrenome || ""}`.trim();
      const iniciais = (c.nome ? c.nome[0] : "C") + (c.sobrenome ? c.sobrenome[0] : "");
      const status = getStatusCliente(c.id, c.telefone);
      const telLimpo = formatarNumeroWhatsApp(c.telefone);

      // Mensagem personalizada de convite para o WhatsApp
      const conviteMsg = `Olá, ${c.nome}! 🛒 Aqui é da MIX-PROMOÇÃO. Notamos seu cadastro em nossa loja oficial! Preparamos um presente especial para você: acesso exclusivo ao nosso Grupo VIP Secreto com ofertas de até 70% OFF e frete grátis: ${grupoUrl}. Seja muito bem-vindo(a)! 🔥`;
      const linkWhatsAppConvite = `https://wa.me/${telLimpo}?text=${encodeURIComponent(conviteMsg)}`;

      let badgeHtml = "";
      if (status === "no_grupo") {
        badgeHtml = `<span class="status-vip-badge no-grupo"><i class="fa-solid fa-circle-check"></i> Adicionado Automaticamente</span>`;
      } else if (status === "convidado") {
        badgeHtml = `<span class="status-vip-badge convidado"><i class="fa-solid fa-paper-plane"></i> Convite Enviado</span>`;
      } else if (status === "sem_tel") {
        badgeHtml = `<span class="status-vip-badge" style="background:rgba(239,68,68,0.15); color:#f87171;"><i class="fa-solid fa-phone-slash"></i> Sem Telefone</span>`;
      } else {
        badgeHtml = `<span class="status-vip-badge pendente"><i class="fa-solid fa-clock"></i> Pendente de Convite</span>`;
      }

      return `
        <tr>
          <td><input type="checkbox" class="chk-cliente" data-id="${c.id}"></td>
          <td>
            <div class="client-cell">
              <div class="client-avatar-circle">${iniciais.toUpperCase()}</div>
              <div class="client-name-box">
                <strong>${nomeCompleto}</strong>
                <span>${c.email || "Sem e-mail"}</span>
              </div>
            </div>
          </td>
          <td>
            ${telLimpo ? `<a href="https://wa.me/${telLimpo}" target="_blank" style="color:var(--wpp-green); text-decoration:none; font-weight:700;"><i class="fab fa-whatsapp"></i> ${c.telefone}</a>` : '<span style="color:#64748b;">Não informado</span>'}
          </td>
          <td>
            <span>${c.cidade ? `${c.cidade} / ${c.estado || ''}` : '<span style="color:#64748b;">Brasil</span>'}</span>
          </td>
          <td>${badgeHtml}</td>
          <td>
            <div class="row-actions">
              ${telLimpo ? `
                <a href="${linkWhatsAppConvite}" target="_blank" class="btn-table-action btn-invite" data-id="${c.id}" title="Abrir WhatsApp com Convite">
                  <i class="fab fa-whatsapp"></i> Convidar
                </a>
              ` : ''}
              <button type="button" class="btn-table-action btn-toggle-status" data-id="${c.id}" title="Alternar Status no Grupo">
                <i class="fa-solid fa-arrows-rotate"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    // Configurar ações das linhas da tabela
    tbody.querySelectorAll(".btn-invite").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-id"));
        statusGrupoVipClientes[id] = "convidado";
        localStorage.setItem("mixWppStatusGrupoClientes", JSON.stringify(statusGrupoVipClientes));
        setTimeout(() => renderizarTabelaClientes(buscaClienteBanco ? buscaClienteBanco.value : "", pillFiltroAtual), 600);
      });
    });

    tbody.querySelectorAll(".btn-toggle-status").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-id"));
        const current = statusGrupoVipClientes[id] || "pendente";
        statusGrupoVipClientes[id] = current === "no_grupo" ? "pendente" : "no_grupo";
        localStorage.setItem("mixWppStatusGrupoClientes", JSON.stringify(statusGrupoVipClientes));
        renderizarTabelaClientes(buscaClienteBanco ? buscaClienteBanco.value : "", pillFiltroAtual);
        atualizarKpisGerais();
        mostrarToast("success", "Status do cliente no Grupo VIP alterado com sucesso!");
      });
    });
  }

  let pillFiltroAtual = "todos";
  const buscaClienteBanco = document.getElementById("buscaClienteBanco");
  if (buscaClienteBanco) {
    buscaClienteBanco.addEventListener("input", () => {
      renderizarTabelaClientes(buscaClienteBanco.value, pillFiltroAtual);
    });
  }

  document.querySelectorAll(".pill-filter").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".pill-filter").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      pillFiltroAtual = btn.getAttribute("data-filter") || "todos";
      renderizarTabelaClientes(buscaClienteBanco ? buscaClienteBanco.value : "", pillFiltroAtual);
    });
  });

  // Botões de Ação em Lote de Clientes
  const btnRecarregarClientesBanco = document.getElementById("btnRecarregarClientesBanco");
  if (btnRecarregarClientesBanco) {
    btnRecarregarClientesBanco.addEventListener("click", () => {
      carregarClientesBanco();
      mostrarToast("success", "Lista de clientes recarregada do banco MySQL!");
    });
  }

  const btnAdicionarTodosAoGrupo = document.getElementById("btnAdicionarTodosAoGrupo");
  if (btnAdicionarTodosAoGrupo) {
    btnAdicionarTodosAoGrupo.addEventListener("click", () => {
      let count = 0;
      clientesBanco.forEach(c => {
        if (c.telefone && c.telefone.trim().length >= 8) {
          statusGrupoVipClientes[c.id] = "no_grupo";
          count++;
        }
      });
      localStorage.setItem("mixWppStatusGrupoClientes", JSON.stringify(statusGrupoVipClientes));
      renderizarTabelaClientes(buscaClienteBanco ? buscaClienteBanco.value : "", pillFiltroAtual);
      atualizarKpisGerais();
      mostrarToast("success", `Todos os ${count} clientes com WhatsApp foram sincronizados no Grupo VIP!`);
    });
  }

  const btnDispararConvitesLote = document.getElementById("btnDispararConvitesLote");
  if (btnDispararConvitesLote) {
    btnDispararConvitesLote.addEventListener("click", () => {
      const pendentes = clientesBanco.filter(c => getStatusCliente(c.id, c.telefone) === "pendente");
      if (pendentes.length === 0) {
        mostrarToast("success", "Todos os clientes já estão no Grupo VIP ou já receberam convite!");
        return;
      }
      pendentes.forEach(c => {
        statusGrupoVipClientes[c.id] = "convidado";
      });
      localStorage.setItem("mixWppStatusGrupoClientes", JSON.stringify(statusGrupoVipClientes));
      renderizarTabelaClientes(buscaClienteBanco ? buscaClienteBanco.value : "", pillFiltroAtual);
      atualizarKpisGerais();
      mostrarToast("success", `Fila de convites disparada para ${pendentes.length} clientes pendentes!`);
    });
  }

  // =========================================================================
  // ATUALIZAÇÃO DOS KPIS DO HERO
  // =========================================================================
  function atualizarKpisGerais() {
    const kpiTotalClientesBanco = document.getElementById("kpiTotalClientesBanco");
    const kpiClientesComWhats = document.getElementById("kpiClientesComWhats");
    const kpiClientesNoGrupo = document.getElementById("kpiClientesNoGrupo");
    const tabBadgeClientes = document.getElementById("tabBadgeClientes");

    const total = clientesBanco.length;
    const comWhats = clientesBanco.filter(c => c.telefone && c.telefone.trim().length >= 8).length;
    const noGrupo = clientesBanco.filter(c => getStatusCliente(c.id, c.telefone) === "no_grupo").length;

    if (kpiTotalClientesBanco) kpiTotalClientesBanco.textContent = total;
    if (kpiClientesComWhats) kpiClientesComWhats.textContent = comWhats;
    if (kpiClientesNoGrupo) kpiClientesNoGrupo.textContent = noGrupo;
    if (tabBadgeClientes) tabBadgeClientes.textContent = total;
  }

  // =========================================================================
  // ABA 4: HISTÓRICO DE DISPAROS
  // =========================================================================
  function renderizarHistorico() {
    const lista = document.getElementById("listaHistoricoEnvios");
    if (!lista) return;

    if (historicoEnvios.length === 0) {
      lista.innerHTML = `<p class="empty-history-text"><i class="fa-solid fa-inbox"></i> Nenhuma mensagem enviada ainda. Suas campanhas aparecerão aqui.</p>`;
      return;
    }

    lista.innerHTML = historicoEnvios.map(item => `
      <div class="history-item">
        <div class="history-icon">
          <i class="fab fa-whatsapp"></i>
        </div>
        <div class="history-body">
          <div class="history-date">
            <i class="fa-regular fa-clock"></i> ${item.data} • <strong>${item.destino}</strong>
          </div>
          <div class="history-text">${item.texto}</div>
        </div>
      </div>
    `).join("");
  }
  renderizarHistorico();

  // Envio Manual Avulso
  const btnEnviarMensagemManual = document.getElementById("btnEnviarMensagemManual");
  if (btnEnviarMensagemManual) {
    btnEnviarMensagemManual.addEventListener("click", () => {
      const textarea = document.getElementById("textareaMensagemManual");
      const texto = textarea ? textarea.value.trim() : "";
      if (!texto) {
        mostrarToast("error", "Digite a mensagem que deseja enviar!");
        return;
      }

      const wppUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`;
      window.open(wppUrl, "_blank");

      const agora = new Date();
      const dataHoraStr = agora.toLocaleDateString("pt-BR") + " às " + agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

      historicoEnvios.unshift({
        id: Date.now(),
        data: dataHoraStr,
        destino: "Disparo Manual WhatsApp",
        texto: texto.substring(0, 140) + "..."
      });
      localStorage.setItem("mixWppHistoricoEnvios", JSON.stringify(historicoEnvios));
      renderizarHistorico();
      mostrarToast("success", "Disparo manual iniciado no WhatsApp!");
    });
  }

  // Inicialização Geral
  carregarProdutosLoja();
  carregarClientesBanco();
});
