(function () {
  "use strict";

  const APP_VERSION = "V1.0.100";
  const CACHE_KEY = "mix_app_produtos_cache";
  const CART_KEY = "mix_app_carrinho";
  const API_OVERRIDE_KEY = "mix_app_api_url";
  const USER_KEY = "mix_app_cliente";

  const API_CANDIDATES = [
    localStorage.getItem(API_OVERRIDE_KEY),
    window.MIX_CLOUD_SERVER_URL,
    window.MIX_LOCAL_LAN_URL,
    "http://10.0.2.2:3000",
    "http://localhost:3000",
    "http://127.0.0.1:3000"
  ].filter(Boolean);

  let activeApiBase = localStorage.getItem(API_OVERRIDE_KEY) || "";
  let allProducts = [];
  let activeCategory = "todos";
  let onlyOffers = false;
  let searchQuery = "";
  let cart = [];
  let currentUser = null;
  let pendingCheckoutAfterLogin = false;

  const splashEl = document.getElementById("appSplash");
  const splashVersionEl = document.getElementById("splashVersion");
  const appVersionBadge = document.getElementById("appVersionBadge");
  const drawerVersion = document.getElementById("drawerVersion");
  const productsGrid = document.getElementById("productsGrid");
  const emptyState = document.getElementById("emptyState");
  const categoryPills = document.getElementById("categoryPills");
  const searchInput = document.getElementById("searchInput");
  const syncStatusText = document.getElementById("syncStatusText");
  const btnSync = document.getElementById("btnSync");
  const btnNotifications = document.getElementById("btnNotifications");
  const notifBadge = document.getElementById("notifBadge");
  const notificationsModal = document.getElementById("notificationsModal");
  const closeNotificationsModal = document.getElementById("closeNotificationsModal");
  const notificationsList = document.getElementById("notificationsList");
  const notifUnreadSummary = document.getElementById("notifUnreadSummary");
  const btnClearNotifications = document.getElementById("btnClearNotifications");
  const NOTIFS_KEY = "mix_app_notificacoes_hist";
  let notificationsHistory = [];
  const btnRetrySync = document.getElementById("btnRetrySync");
  const btnOpenCart = document.getElementById("btnOpenCart");
  const cartBadge = document.getElementById("cartBadge");
  const productModal = document.getElementById("productModal");
  const productModalBody = document.getElementById("productModalBody");
  const closeProductModal = document.getElementById("closeProductModal");
  const cartModal = document.getElementById("cartModal");
  const cartItemsList = document.getElementById("cartItemsList");
  const cartSubtotalEl = document.getElementById("cartSubtotal");
  const cartDiscountRow = document.getElementById("cartDiscountRow");
  const cartDiscountLabel = document.getElementById("cartDiscountLabel");
  const cartDiscountValue = document.getElementById("cartDiscountValue");
  const cartTotalEl = document.getElementById("cartTotal");
  const cartCouponInput = document.getElementById("cartCouponInput");
  const btnApplyCoupon = document.getElementById("btnApplyCoupon");
  const cartCouponMsg = document.getElementById("cartCouponMsg");
  const cartCountrySelect = document.getElementById("cartCountrySelect");
  const cartCepRow = document.getElementById("cartCepRow");
  const cartCepInput = document.getElementById("cartCepInput");
  const btnCalcFrete = document.getElementById("btnCalcFrete");
  const cartShippingMsg = document.getElementById("cartShippingMsg");
  const cartFreteNacRow = document.getElementById("cartFreteNacRow");
  const cartFreteNacVal = document.getElementById("cartFreteNacVal");
  const cartFreteIntRow = document.getElementById("cartFreteIntRow");
  const cartFreteIntVal = document.getElementById("cartFreteIntVal");
  const cartIcmsRow = document.getElementById("cartIcmsRow");
  const cartIcmsVal = document.getElementById("cartIcmsVal");
  const closeCartModal = document.getElementById("closeCartModal");
  const btnCheckout = document.getElementById("btnCheckout");
  const SHIPPING_COUNTRY_KEY = "mix_app_pais_frete";
  const SHIPPING_CEP_KEY = "mix_app_cep_frete";
  let shippingCountry = localStorage.getItem(SHIPPING_COUNTRY_KEY) || "BR";
  let shippingCep = localStorage.getItem(SHIPPING_CEP_KEY) || "";

  const CUPONS_VALIDOS = {
    PROMO10: { percentual: 10, descricao: "10% OFF", minValor: 0 },
    DROPSHOP10: { percentual: 10, descricao: "10% OFF", minValor: 0 },
    BEMVINDO: { percentual: 10, descricao: "10% OFF", minValor: 0 },
    DESCONTO5: { percentual: 5, descricao: "5% OFF", minValor: 0 },
    PRIMEIRACOMPRA: { percentual: 15, descricao: "15% OFF", minValor: 0 },
    MIX120: { percentual: 15, descricao: "15% OFF", minValor: 200 },
    MIX315: { percentual: 20, descricao: "20% OFF", minValor: 2500 },
    MIX445: { percentual: 25, descricao: "25% OFF", minValor: 3900 }
  };
  const COUPON_KEY = "mix_app_cupom";
  let appliedCoupon = localStorage.getItem(COUPON_KEY) || "";

  // Menu Drawer
  const btnMenuToggle = document.getElementById("btnMenuToggle");
  const drawerOverlay = document.getElementById("drawerOverlay");
  const btnCloseDrawer = document.getElementById("btnCloseDrawer");
  const drawerUserName = document.getElementById("drawerUserName");
  const drawerUserEmail = document.getElementById("drawerUserEmail");
  const drawerGuestCard = document.getElementById("drawerGuestCard");
  const drawerUserCard = document.getElementById("drawerUserCard");
  const btnDrawerLogin = document.getElementById("btnDrawerLogin");
  const btnDrawerRegister = document.getElementById("btnDrawerRegister");
  const btnDrawerLogout = document.getElementById("btnDrawerLogout");
  const infoModal = document.getElementById("infoModal");
  const infoModalTitle = document.getElementById("infoModalTitle");
  const infoModalBody = document.getElementById("infoModalBody");
  const closeInfoModal = document.getElementById("closeInfoModal");

  // Chat de Suporte
  const btnChatFab = document.getElementById("btnChatFab");
  const chatModal = document.getElementById("chatModal");
  const chatModalTitle = document.getElementById("chatModalTitle");
  const closeChatModal = document.getElementById("closeChatModal");
  const chatMessagesEl = document.getElementById("chatMessages");
  const chatSuggestions = document.getElementById("chatSuggestions");
  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");
  const btnCloseUpdateToast = document.getElementById("btnCloseUpdateToast");
  const updateToast = document.getElementById("updateToast");
  const updateToastMsg = document.getElementById("updateToastMsg");
  const btnUpdateAction = document.getElementById("btnUpdateAction");
  const updateProgressWrap = document.getElementById("updateProgressWrap");
  const updateProgressBar = document.getElementById("updateProgressBar");
  const updateProgressPct = document.getElementById("updateProgressPct");
  const CHAT_CONV_KEY = "mix_app_chat_conv_id";
  const CHAT_HUMAN_KEY = "mix_app_chat_human_mode";
  const serverModal = document.getElementById("serverModal");
  const closeServerModal = document.getElementById("closeServerModal");
  const serverStatusBox = document.getElementById("serverStatusBox");
  const serverUrlInput = document.getElementById("serverUrlInput");
  const serverConfigMsg = document.getElementById("serverConfigMsg");
  const btnSaveServer = document.getElementById("btnSaveServer");
  const pagbankModal = document.getElementById("pagbankModal");
  const closePagbankModal = document.getElementById("closePagbankModal");
  const pagbankTotalBanner = document.getElementById("pagbankTotalBanner");
  const appPagbankForm = document.getElementById("appPagbankForm");
  const pbMetodo = document.getElementById("pbMetodo");
  const pbCardFields = document.getElementById("pbCardFields");
  const pbErrorMsg = document.getElementById("pbErrorMsg");
  const btnSubmitPagbank = document.getElementById("btnSubmitPagbank");
  const appPagbankResult = document.getElementById("appPagbankResult");
  let pagBankPublicKey = null;
  let chatConversationId = localStorage.getItem(CHAT_CONV_KEY) || null;
  let chatHumanMode = localStorage.getItem(CHAT_HUMAN_KEY) === "1";
  let chatPollingTimer = null;
  let aiHistory = [];
  let updateToastTimer = null;

  // Auth / Conta
  const authModal = document.getElementById("authModal");
  const closeAuthModal = document.getElementById("closeAuthModal");
  const profileView = document.getElementById("profileView");
  const authFormsView = document.getElementById("authFormsView");
  const profileName = document.getElementById("profileName");
  const profileEmail = document.getElementById("profileEmail");
  const btnLogout = document.getElementById("btnLogout");
  const navAccountLabel = document.getElementById("navAccountLabel");
  const tabBtnLogin = document.getElementById("tabBtnLogin");
  const tabBtnRegister = document.getElementById("tabBtnRegister");
  const appLoginForm = document.getElementById("appLoginForm");
  const appRegisterForm = document.getElementById("appRegisterForm");
  const authNotice = document.getElementById("authNotice");
  const loginError = document.getElementById("loginError");
  const registerError = document.getElementById("registerError");
  const btnAppGoogle = document.getElementById("btnAppGoogle");
  const btnAppFacebook = document.getElementById("btnAppFacebook");
  const btnAppInstagram = document.getElementById("btnAppInstagram");
  const toggleLoginPass = document.getElementById("toggleLoginPass");

  function parsePrice(val) {
    if (typeof val === "number") return isNaN(val) ? 0 : val;
    if (!val) return 0;
    const s = String(val).trim();
    if (s.includes(",")) {
      return parseFloat(s.replace(/\./g, "").replace(/[^\d,]/g, "").replace(",", ".")) || 0;
    }
    return parseFloat(s.replace(/[^\d.]/g, "")) || 0;
  }

  function formatMoney(val) {
    const n = parsePrice(val);
    return `R$ ${n.toFixed(2).replace(".", ",")}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hasFreeShipping(p) {
    return Boolean(
      p && (
        p.freteGratis === true || p.freteGratis === "true" || p.freteGratis === 1 || p.freteGratis === "1" ||
        p.frete_gratis === true || p.frete_gratis === "true" || p.frete_gratis === 1 || p.frete_gratis === "1"
      )
    );
  }

  function getDiscountPct(p) {
    const curr = parsePrice(p.precoAtual || p.preco_atual || p.preco);
    const old = parsePrice(p.precoAntigo || p.preco_antigo);
    if (old > curr && old > 0) {
      return Math.round(((old - curr) / old) * 100);
    }
    const raw = String(p.desconto || "").replace(/[^\d]/g, "");
    return parseInt(raw, 10) || 0;
  }

  function isInternationalProduct(p) {
    if (!p) return false;
    if (p.origem === "internacional" || p.internacional === true || p.internacional === "true" || p.internacional === 1 || p.internacional === "1") {
      return true;
    }
    if (p.origem === "nacional" || p.internacional === false || p.internacional === "false" || p.internacional === 0 || p.internacional === "0") {
      return false;
    }
    const sku = String(p.sku || "");
    const nome = String(p.nome || "").toLowerCase();
    return Boolean(
      sku.includes("0005") || sku.includes("0006") || sku.includes("0001") ||
      nome.includes("smartwatch") || nome.includes("xiaomi")
    );
  }

  function isFlashOffer(p) {
    if (!p) return false;
    return Boolean(
      p.ofertaRelampago === true || p.ofertaRelampago === "true" || p.ofertaRelampago === 1 || p.ofertaRelampago === "1" ||
      p.oferta_relampago === true || p.oferta_relampago === "true" || p.oferta_relampago === 1 || p.oferta_relampago === "1" ||
      p.superOferta === true || p.superOferta === "true" || p.superOferta === 1 || p.superOferta === "1" ||
      p.super_oferta === true || p.super_oferta === "true" || p.super_oferta === 1 || p.super_oferta === "1"
    );
  }

  function getDiscountBadgeText(p) {
    if (!p) return "";
    const rawDesc = p.desconto ? String(p.desconto).trim() : "";
    if (rawDesc) return rawDesc.replace(/^⚡\s*/, "");
    const pct = getDiscountPct(p);
    return pct > 0 ? `-${pct}% OFF` : "";
  }

  function isProductOnOffer(p) {
    if (!p) return false;
    return (
      isFlashOffer(p) ||
      getDiscountPct(p) > 0 ||
      Boolean(p.desconto && String(p.desconto).trim() !== "") ||
      p.promocao === true || p.promocao === "true" ||
      p.emOferta === true || p.emOferta === "true"
    );
  }

  function getOriginBadgeHtml(p) {
    return isInternationalProduct(p)
      ? `<span class="badge-origem badge-internacional"><i class="fa-solid fa-plane-departure"></i> INTERNACIONAL</span>`
      : `<span class="badge-origem badge-nacional"><span class="origem-flag">BR</span> BR NACIONAL</span>`;
  }

  function getProductTopBadgesHtml(p) {
    const badges = [];
    if (isFlashOffer(p)) {
      badges.push(`<span class="badge-flash"><i class="fa-solid fa-bolt"></i> Oferta Relâmpago</span>`);
    }
    const discountText = getDiscountBadgeText(p);
    if (discountText) {
      badges.push(`<span class="badge-discount"><i class="fa-solid fa-bolt"></i> ${escapeHtml(discountText)}</span>`);
    }
    if (hasFreeShipping(p)) {
      badges.push(`<span class="badge-frete">🚚 Frete Grátis</span>`);
    }
    return badges.join("");
  }

  // ===== Autenticação do Cliente (mesma conta do site) =====
  function loadUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      currentUser = raw ? JSON.parse(raw) : null;
    } catch (_) {
      currentUser = null;
    }
    updateUserUI();
  }

  function saveUser(user) {
    currentUser = user;
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
    updateUserUI();
  }

  function updateUserUI() {
    const logged = Boolean(currentUser && currentUser.email);
    const fullName = logged
      ? [currentUser.nome, currentUser.sobrenome].filter(Boolean).join(" ") || "Cliente"
      : "Visitante";

    if (drawerUserName) drawerUserName.textContent = fullName;
    if (drawerUserEmail) drawerUserEmail.textContent = logged ? currentUser.email : "Entre na sua conta";
    if (drawerGuestCard) drawerGuestCard.style.display = logged ? "none" : "flex";
    if (drawerUserCard) drawerUserCard.style.display = logged ? "flex" : "none";
    if (navAccountLabel) navAccountLabel.textContent = logged ? (currentUser.nome || "Perfil") : "Entrar";

    if (profileView && authFormsView) {
      profileView.style.display = logged ? "block" : "none";
      authFormsView.style.display = logged ? "none" : "block";
    }
    if (profileName) profileName.textContent = fullName;
    if (profileEmail) profileEmail.textContent = logged ? currentUser.email : "";

    const profileDetailsCard = document.getElementById("profileDetailsCard");
    if (profileDetailsCard) {
      if (logged && currentUser) {
        const endStr = [currentUser.rua, currentUser.numero, currentUser.bairro, currentUser.cidade, currentUser.estado]
          .filter(Boolean).join(", ");
        profileDetailsCard.innerHTML = `
          <div><strong><i class="fa-solid fa-phone" style="color:#2563eb;width:16px;"></i> Telefone:</strong> ${escapeHtml(currentUser.telefone || "Não informado")}</div>
          <div><strong><i class="fa-solid fa-id-card" style="color:#2563eb;width:16px;"></i> CPF:</strong> ${escapeHtml(currentUser.cpf || "Não informado")}</div>
          <div><strong><i class="fa-solid fa-location-dot" style="color:#2563eb;width:16px;"></i> Endereço:</strong> ${escapeHtml(endStr || "Não informado")}</div>
          ${currentUser.cep ? `<div><strong><i class="fa-solid fa-map-pin" style="color:#2563eb;width:16px;"></i> CEP:</strong> ${escapeHtml(currentUser.cep)}</div>` : ""}
        `;
      } else {
        profileDetailsCard.innerHTML = "";
      }
    }
  }

  function openInfoModal(type) {
    if (!infoModal || !infoModalTitle || !infoModalBody) return;
    if (type === "sobre") {
      infoModalTitle.innerHTML = '<i class="fa-solid fa-circle-info"></i> Sobre a MIX-PROMOÇÃO';
      infoModalBody.innerHTML = `
        <p><strong>MIX-PROMOÇÃO</strong> — Os melhores produtos, tecnologia e tendências com preços imbatíveis e entrega garantida para todo o Brasil.</p>
        <div class="info-badge-row">
          <div class="info-mini-card"><strong>Frete Grátis</strong><span>Acima de R$100</span></div>
          <div class="info-mini-card"><strong>Compra Segura</strong><span>Tecnologia SSL</span></div>
          <div class="info-mini-card"><strong>Suporte 24h</strong><span>Pronto para ajudar</span></div>
          <div class="info-mini-card"><strong>Troca Fácil</strong><span>Em até 7 dias</span></div>
        </div>
        <p style="font-size:0.8rem;color:#64748b;">Versão do aplicativo: ${APP_VERSION}</p>
      `;
    } else if (type === "termos") {
      infoModalTitle.innerHTML = '<i class="fa-solid fa-file-contract"></i> Termos de Serviço';
      infoModalBody.innerHTML = `
        <p>Todos os pedidos realizados na <strong>MIX-PROMOÇÃO</strong> seguem o Código de Defesa do Consumidor e a Lei Geral de Proteção de Dados (LGPD).</p>
        <p>• Direito de arrependimento e troca em até 7 dias após o recebimento.<br/>• Pagamentos via PIX (com 10% OFF), cartão em até 12x sem juros ou boleto.</p>
      `;
    } else if (type === "ajuda") {
      infoModalTitle.innerHTML = '<i class="fa-solid fa-circle-question"></i> Ajuda & Suporte';
      infoModalBody.innerHTML = `
        <p>Precisa de ajuda com um pedido ou dúvida sobre produtos?</p>
        <p>• Atendimento 24h pelo chat do aplicativo ou site oficial <strong>MIX-PROMOÇÃO</strong>.<br/>• Para sincronizar os produtos agora, toque em <strong>Atualizar</strong> no topo da tela.</p>
        <button id="btnOpenChatFromHelp" class="btn-primary btn-full" type="button">
          <i class="fa-solid fa-headset"></i> Abrir Chat com Suporte
        </button>
      `;
      const btnHelpChat = infoModalBody.querySelector("#btnOpenChatFromHelp");
      if (btnHelpChat) {
        btnHelpChat.addEventListener("click", () => {
          infoModal.classList.remove("open");
          openSupportChat();
        });
      }
    }
    infoModal.classList.add("open");
  }

  // ===== Chat com IA MixIA + Transferência Automática para Atendimento Humano =====
  function wantsHumanSupport(text) {
    const t = String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return /(atendente|atendimento|humano|pessoa|falar com alguem|falar com um|suporte|gerente|operador)/.test(t);
  }

  function gerarRespostaIA(texto) {
    const t = String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    if (/(oi|ola|bom dia|boa tarde|boa noite|tudo bem)/.test(t)) {
      return "Olá! Eu sou a MixIA, assistente virtual da MIX-PROMOÇÃO. Posso ajudar com produtos, preços, frete, PIX ou chamar um atendente humano quando quiser!";
    }
    if (/(rastrear|rastreio|pedido|encomenda)/.test(t)) {
      return "Para rastrear seu pedido, acesse sua conta no app ou informe o número do pedido aqui que verificamos para você! Caso prefira, digite 'atendente' para falar com nossa equipe.";
    }
    if (/(como comprar|comprar no app|comprar no site)/.test(t)) {
      return "É muito fácil: escolha o produto, toque em 'Comprar' para adicionar ao carrinho, aplique seu cupom (ex: BEMVINDO ou PROMO10) e finalize via PIX (10% OFF), cartão ou boleto pelo PagBank!";
    }
    if (/(frete|entrega|envio|prazo|correio)/.test(t)) {
      return "Oferecemos Frete Grátis para compras acima de R$ 100,00 para todo o Brasil! Pedidos abaixo desse valor têm frete calculado pelo CEP.";
    }
    if (/(pagamento|pix|cartao|parcela|boleto)/.test(t)) {
      return "Aceitamos PIX com 10% de desconto, cartão de crédito em até 12x sem juros e boleto bancário.";
    }
    if (/(troca|devolucao|garantia|reembolso)/.test(t)) {
      return "Você tem até 7 dias após o recebimento para solicitar troca ou devolução fácil, sem complicação!";
    }
    if (/(promocao|promocoes|oferta|desconto|barato)/.test(t)) {
      const ofertas = allProducts.filter((p) => getDiscountPct(p) > 0).slice(0, 3);
      if (ofertas.length > 0) {
        const lista = ofertas.map((p) => `• ${p.nome} (${formatMoney(p.precoAtual || p.preco)})`).join("\n");
        return `Temos ${ofertas.length} ofertas em destaque agora:\n${lista}`;
      }
      return "Confira a aba Ofertas na barra inferior para ver todos os produtos com desconto!";
    }

    const matchProd = allProducts.find((p) => {
      const nome = String(p.nome || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return t.split(/\s+/).some((w) => w.length >= 4 && nome.includes(w));
    });
    if (matchProd) {
      const preco = formatMoney(matchProd.precoAtual || matchProd.preco);
      return `Encontrei na loja: ${matchProd.nome} por ${preco} (ou 10% OFF no PIX). Toque no produto na vitrine para ver todos os detalhes!`;
    }

    return "Entendi! Posso tirar dúvidas sobre produtos, frete, pagamento ou trocas. Como mais posso ajudar?";
  }

  function appendAiMessage(from, fromName, text) {
    aiHistory.push({ from, fromName, text });
    renderChatMessages(aiHistory);
  }

  function updateChatHeaderMode() {
    if (!chatModalTitle) return;
    if (chatHumanMode) {
      chatModalTitle.innerHTML = '<i class="fa-solid fa-headset"></i> Atendimento ao Cliente';
    } else {
      chatModalTitle.innerHTML = '<i class="fa-solid fa-robot"></i> MixIA — Atendimento';
    }
  }

  async function escalateToHumanSupport(initialMessage) {
    chatHumanMode = true;
    localStorage.setItem(CHAT_HUMAN_KEY, "1");
    updateChatHeaderMode();
    if (chatSuggestions) chatSuggestions.style.display = "none";

    appendAiMessage("support", "MixIA", "Certo! Vou encaminhar você agora para o nosso atendimento. Aguarde um instante...");

    try {
      let info = await ensureChatConversation();
      if (!info) throw new Error("Sem servidor");
      const fromName = currentUser
        ? [currentUser.nome, currentUser.sobrenome].filter(Boolean).join(" ") || currentUser.email
        : "Cliente App";
      const payload = {
        from: "user",
        fromName: `${fromName} (Via App)`,
        text: `[Origem: App Mobile ${APP_VERSION}] ${initialMessage || "Olá, gostaria de falar com um atendente."}`
      };
      let msgRes = await fetch(`${info.base.replace(/\/$/, "")}/api/conversations/${encodeURIComponent(info.id)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (msgRes.status === 404) {
        chatConversationId = null;
        localStorage.removeItem(CHAT_CONV_KEY);
        info = await ensureChatConversation();
        if (info) {
          msgRes = await fetch(`${info.base.replace(/\/$/, "")}/api/conversations/${encodeURIComponent(info.id)}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
        }
      }
      if (!msgRes.ok) throw new Error("Erro ao enviar para central");
      await fetchChatMessages();
      if (chatPollingTimer) clearInterval(chatPollingTimer);
      chatPollingTimer = setInterval(fetchChatMessages, 2500);
    } catch (_) {
      appendAiMessage("system", "Sistema", "Não foi possível conectar ao atendimento humano agora. Verifique o servidor no menu ☰.");
    }
  }

  function renderChatMessages(msgs) {
    if (!chatMessagesEl) return;
    if (!Array.isArray(msgs) || msgs.length === 0) {
      chatMessagesEl.innerHTML = '<div class="chat-bubble system">Olá! Sou a MixIA. Como posso ajudar hoje? (Digite "atendente" a qualquer momento para falar com um humano.)</div>';
      return;
    }
    chatMessagesEl.innerHTML = "";
    msgs.forEach((m) => {
      const from = (m.from || m.sender || "visitor").toLowerCase();
      const cls = from === "user" || from === "visitor" ? "user" : (from === "system" ? "system" : "support");
      const senderLabel = cls === "user" ? "Você" : (m.fromName || m.sender_name || (chatHumanMode ? "Atendente" : "MixIA"));
      const div = document.createElement("div");
      div.className = `chat-bubble ${cls}`;
      div.innerHTML = `<small>${escapeHtml(senderLabel)}</small>${escapeHtml(m.text || "").replace(/\n/g, "<br/>")}`;
      chatMessagesEl.appendChild(div);
    });
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  async function ensureChatConversation() {
    const base = await resolveApiBase();
    if (chatConversationId) return { base, id: chatConversationId };

    const clienteNome = currentUser
      ? [currentUser.nome, currentUser.sobrenome].filter(Boolean).join(" ")
      : "Cliente App";
    const clienteEmail = currentUser && currentUser.email ? currentUser.email : null;

    if (clienteEmail) {
      try {
        const resList = await fetch(`${base.replace(/\/$/, "")}/api/conversations?cliente_email=${encodeURIComponent(clienteEmail)}`);
        if (resList.ok) {
          const convs = await resList.json();
          if (Array.isArray(convs) && convs.length > 0) {
            chatConversationId = String(convs[0].id);
            localStorage.setItem(CHAT_CONV_KEY, chatConversationId);
            return { base, id: chatConversationId };
          }
        }
      } catch (_) {}
    }

    const resCreate = await fetch(`${base.replace(/\/$/, "")}/api/conversations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `📱 [Via App] ${clienteNome || "Cliente"}`,
        cliente_email: clienteEmail
      })
    });
    if (resCreate.ok) {
      const conv = await resCreate.json();
      chatConversationId = String(conv.id);
      localStorage.setItem(CHAT_CONV_KEY, chatConversationId);
      return { base, id: chatConversationId };
    }
    return null;
  }

  async function fetchChatMessages() {
    if (!chatConversationId) {
      renderChatMessages([]);
      return;
    }
    try {
      const base = await resolveApiBase();
      const res = await fetch(`${base.replace(/\/$/, "")}/api/conversations/${encodeURIComponent(chatConversationId)}/messages`, { cache: "no-store" });
      if (res.ok) {
        const msgs = await res.json();
        renderChatMessages(msgs);
      }
    } catch (_) {}
  }

  async function openSupportChat() {
    if (!chatModal) return;
    chatModal.classList.add("open");
    updateChatHeaderMode();

    if (chatHumanMode) {
      if (chatSuggestions) chatSuggestions.style.display = "none";
      renderChatMessages([]);
      try {
        await ensureChatConversation();
        await fetchChatMessages();
      } catch (_) {
        if (chatMessagesEl) {
          chatMessagesEl.innerHTML = '<div class="chat-bubble system">Não foi possível conectar ao chat. Verifique o endereço do servidor no menu ☰.</div>';
        }
      }
      if (chatPollingTimer) clearInterval(chatPollingTimer);
      chatPollingTimer = setInterval(fetchChatMessages, 2500);
    } else {
      if (chatSuggestions) chatSuggestions.style.display = "flex";
      if (aiHistory.length === 0) {
        aiHistory.push({
          from: "support",
          fromName: "MixIA",
          text: "Olá! Sou a MixIA, assistente virtual da MIX-PROMOÇÃO. Como posso ajudar você hoje?"
        });
      }
      renderChatMessages(aiHistory);
    }
  }

  function closeSupportChat() {
    if (chatModal) chatModal.classList.remove("open");
    if (chatPollingTimer) {
      clearInterval(chatPollingTimer);
      chatPollingTimer = null;
    }
  }

  function openAuthModal(noticeText, startTab) {
    if (!authModal) return;
    updateUserUI();
    if (startTab === "register" && tabBtnRegister && appRegisterForm && appLoginForm) {
      tabBtnRegister.classList.add("active");
      tabBtnLogin.classList.remove("active");
      appRegisterForm.style.display = "flex";
      appLoginForm.style.display = "none";
    } else if (tabBtnLogin && appLoginForm && appRegisterForm) {
      tabBtnLogin.classList.add("active");
      tabBtnRegister.classList.remove("active");
      appLoginForm.style.display = "flex";
      appRegisterForm.style.display = "none";
    }
    if (authNotice) {
      if (noticeText) {
        authNotice.textContent = noticeText;
        authNotice.style.display = "block";
      } else {
        authNotice.style.display = "none";
      }
    }
    if (loginError) loginError.textContent = "";
    if (registerError) registerError.textContent = "";
    authModal.classList.add("open");
  }

  async function resolveApiBase() {
    if (activeApiBase) return activeApiBase;
    for (const base of API_CANDIDATES) {
      const prods = await fetchProductsFromApi(base);
      if (prods !== null) {
        activeApiBase = base;
        return base;
      }
    }
    return API_CANDIDATES[0] || "http://localhost:3000";
  }

  // ===== Carrinho =====
  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      cart = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(cart)) cart = [];
    } catch (_) {
      cart = [];
    }
    updateCartBadge();
  }

  function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadge();
  }

  function updateCartBadge() {
    const totalQty = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
    if (cartBadge) cartBadge.textContent = String(totalQty);
  }

  function addToCart(product) {
    const id = String(product.id);
    const existing = cart.find((i) => String(i.id) === id);
    if (existing) {
      existing.qty += 1;
      existing.internacional = isInternationalProduct(product);
      existing.freteGratis = hasFreeShipping(product);
    } else {
      cart.push({
        id: product.id,
        nome: product.nome || "Produto",
        imagem: product.imagem || "",
        preco: parsePrice(product.precoAtual || product.preco_atual || product.preco),
        internacional: isInternationalProduct(product),
        freteGratis: hasFreeShipping(product),
        qty: 1
      });
    }
    saveCart();
    if (syncStatusText) syncStatusText.textContent = `Adicionado ao carrinho: ${product.nome}`;
  }

  // ===== Produtos =====
  function renderCategories() {
    if (!categoryPills) return;
    const cats = new Set(["todos"]);
    allProducts.forEach((p) => {
      if (p.categoria) cats.add(String(p.categoria).trim().toLowerCase());
    });

    categoryPills.innerHTML = "";
    cats.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-pill" + (activeCategory === cat ? " active" : "");
      btn.dataset.category = cat;
      btn.textContent = cat === "todos" ? "Todos" : cat.charAt(0).toUpperCase() + cat.slice(1);
      btn.addEventListener("click", () => {
        activeCategory = cat;
        renderCategories();
        renderProducts();
      });
      categoryPills.appendChild(btn);
    });
  }

  function getFilteredProducts() {
    return allProducts.filter((p) => {
      if (activeCategory !== "todos") {
        const cat = String(p.categoria || "outros").trim().toLowerCase();
        if (cat !== activeCategory) return false;
      }
      if (onlyOffers && !isProductOnOffer(p)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nome = String(p.nome || "").toLowerCase();
        const sku = String(p.sku || "").toLowerCase();
        const desc = String(p.descricao || "").toLowerCase();
        if (!nome.includes(q) && !sku.includes(q) && !desc.includes(q)) return false;
      }
      return true;
    });
  }

  function renderProducts() {
    if (!productsGrid || !emptyState) return;
    const list = getFilteredProducts();
    productsGrid.innerHTML = "";

    if (list.length === 0) {
      emptyState.style.display = "flex";
      return;
    }
    emptyState.style.display = "none";

    const placeholder = "https://placehold.co/300x220?text=MIX-PROMOCAO";

    list.forEach((p) => {
      const curr = parsePrice(p.precoAtual || p.preco_atual || p.preco);
      const old = parsePrice(p.precoAntigo || p.preco_antigo);
      const topBadgesHtml = getProductTopBadgesHtml(p);
      const originBadgeHtml = getOriginBadgeHtml(p);
      const sku = p.sku || `SKU-${String(p.id || "0001").padStart(4, "0")}`;
      const pix = curr * 0.9;

      const card = document.createElement("article");
      card.className = "product-card";
      card.innerHTML = `
        <div class="product-img-wrap">
          ${topBadgesHtml ? `<div class="product-badges-top">${topBadgesHtml}</div>` : ""}
          <img src="${escapeHtml(p.imagem || placeholder)}" alt="${escapeHtml(p.nome)}" loading="lazy" onerror="this.onerror=null;this.src='${placeholder}';" />
        </div>
        <div class="product-body">
          <div class="product-meta-row">
            ${originBadgeHtml}
            <span class="product-sku">${escapeHtml(sku)}</span>
          </div>
          <h3 class="product-title">${escapeHtml(p.nome || "Produto")}</h3>
          ${old > curr ? `<span class="product-old-price">${formatMoney(old)}</span>` : ""}
          <div class="product-price">${formatMoney(curr)}</div>
          <div class="product-pix">${formatMoney(pix)} no PIX (10% OFF)</div>
          <div class="product-actions">
            <button class="btn-secondary btn-detail" type="button">Detalhes</button>
            <button class="btn-primary btn-add" type="button">
              <i class="fa-solid fa-cart-plus"></i> Comprar
            </button>
          </div>
        </div>
      `;

      card.querySelector(".btn-detail").addEventListener("click", () => openProductDetail(p));
      card.querySelector(".product-img-wrap").addEventListener("click", () => openProductDetail(p));
      card.querySelector(".btn-add").addEventListener("click", () => addToCart(p));
      productsGrid.appendChild(card);
    });
  }

  function openProductDetail(p) {
    if (!productModal || !productModalBody) return;
    const curr = parsePrice(p.precoAtual || p.preco_atual || p.preco);
    const old = parsePrice(p.precoAntigo || p.preco_antigo);
    const pix = curr * 0.9;
    const placeholder = "https://placehold.co/400x300?text=MIX-PROMOCAO";
    const estoqueInfo = p.quantidade !== undefined ? `Estoque disponível: ${p.quantidade} un.` : "";
    const gallery = Array.from(
      new Set([p.imagem, ...(Array.isArray(p.imagensExtras) ? p.imagensExtras : [])].filter(Boolean))
    );
    if (gallery.length === 0) gallery.push(placeholder);

    const thumbsHtml = gallery.length > 1
      ? `<div class="app-gallery-thumbs" id="appGalleryThumbs">
          ${gallery.map((src, i) => `<button type="button" class="app-gallery-thumb ${i === 0 ? "active" : ""}" data-idx="${i}"><img src="${escapeHtml(src)}" alt="Miniatura ${i + 1}" onerror="this.onerror=null;this.src='${placeholder}';" /></button>`).join("")}
        </div>`
      : "";

    const dotsHtml = gallery.length > 1
      ? `<div class="app-gallery-dots" id="appGalleryDots">
          ${gallery.map((_, i) => `<button type="button" class="app-gallery-dot ${i === 0 ? "active" : ""}" data-idx="${i}" aria-label="Foto ${i + 1}"></button>`).join("")}
        </div>`
      : "";

    productModalBody.innerHTML = `
      <div class="app-gallery-wrap">
        ${thumbsHtml}
        <div class="app-gallery-main-box" id="appGalleryMainBox">
          <span class="app-gallery-counter" id="appGalleryCounter">1 / ${gallery.length}</span>
          ${gallery.length > 1 ? '<button type="button" class="app-gallery-arrow prev" id="appGalleryPrev" aria-label="Foto anterior"><i class="fa-solid fa-chevron-left"></i></button>' : ""}
          <img id="appGalleryMainImg" class="detail-img" src="${escapeHtml(gallery[0])}" alt="${escapeHtml(p.nome)}" onerror="this.onerror=null;this.src='${placeholder}';" />
          ${gallery.length > 1 ? '<button type="button" class="app-gallery-arrow next" id="appGalleryNext" aria-label="Próxima foto"><i class="fa-solid fa-chevron-right"></i></button>' : ""}
          ${dotsHtml}
        </div>
      </div>
      <div class="detail-badges-row">
        ${getOriginBadgeHtml(p)}
        ${getProductTopBadgesHtml(p)}
      </div>
      <span class="product-sku">${escapeHtml(p.sku || "")} ${p.categoria ? "• " + escapeHtml(p.categoria) : ""}</span>
      <h2 style="font-size:1.15rem;margin:4px 0 8px;">${escapeHtml(p.nomeDetalhes || p.nome)}</h2>
      ${old > curr ? `<div class="product-old-price">${formatMoney(old)}</div>` : ""}
      <div class="product-price" style="font-size:1.4rem;">${formatMoney(curr)}</div>
      <div class="product-pix" style="margin-bottom:6px;">12x de ${formatMoney(curr / 12)} s/ juros • ${formatMoney(pix)} no PIX</div>
      ${estoqueInfo ? `<div style="font-size:0.78rem;color:#475569;margin-bottom:6px;">${escapeHtml(estoqueInfo)}</div>` : ""}
      <p class="detail-desc">${escapeHtml(p.descricao || "Produto cadastrado na loja MIX-PROMOÇÃO.")}</p>
      <button id="modalAddBtn" class="btn-primary btn-full" type="button">
        <i class="fa-solid fa-cart-shopping"></i> Adicionar ao Carrinho
      </button>

      <div class="app-reviews-section">
        <div class="app-reviews-header">
          <h3>Avaliações do Produto</h3>
        </div>
        <div id="appReviewStatus" class="review-summary-status">Nenhum comentário ainda.</div>
        <div class="review-avg-row">
          <span id="appReviewsAvg">-</span>
          <span id="appReviewsAvgStars" class="review-avg-stars">☆☆☆☆☆</span>
        </div>

        <div id="appReviewFilters" class="review-filter-pills">
          <button type="button" class="review-filter-btn active" data-star="0">Tudo</button>
          <button type="button" class="review-filter-btn" data-star="5">5 Estrelas (0)</button>
          <button type="button" class="review-filter-btn" data-star="4">4 Estrelas (0)</button>
          <button type="button" class="review-filter-btn" data-star="3">3 Estrelas (0)</button>
          <button type="button" class="review-filter-btn" data-star="2">2 Estrelas (0)</button>
          <button type="button" class="review-filter-btn" data-star="1">1 Estrela (0)</button>
        </div>

        <div id="appReviewBars" class="review-bars">
          <div class="review-bar-row"><span class="review-bar-label">5 estrelas:</span><div class="review-bar-track"><div class="review-bar-fill" data-bar="5"></div></div><span class="review-bar-pct" data-pct="5">0%</span></div>
          <div class="review-bar-row"><span class="review-bar-label">4 estrelas:</span><div class="review-bar-track"><div class="review-bar-fill" data-bar="4"></div></div><span class="review-bar-pct" data-pct="4">0%</span></div>
          <div class="review-bar-row"><span class="review-bar-label">3 estrelas:</span><div class="review-bar-track"><div class="review-bar-fill" data-bar="3"></div></div><span class="review-bar-pct" data-pct="3">0%</span></div>
          <div class="review-bar-row"><span class="review-bar-label">2 estrelas:</span><div class="review-bar-track"><div class="review-bar-fill" data-bar="2"></div></div><span class="review-bar-pct" data-pct="2">0%</span></div>
          <div class="review-bar-row"><span class="review-bar-label">1 estrela:</span><div class="review-bar-track"><div class="review-bar-fill" data-bar="1"></div></div><span class="review-bar-pct" data-pct="1">0%</span></div>
        </div>

        <h3 style="font-size:0.96rem;color:#0f172a;margin:4px 0 10px;">Comentários dos Clientes</h3>
        <button id="btnToggleAppReviewForm" class="btn-avaliar-app" type="button">Avalie o produto</button>

        <form id="appReviewForm" class="app-review-form" style="display:none;">
          <div class="star-picker" id="appStarPicker" aria-label="Nota de 1 a 5 estrelas">
            <button type="button" data-star="1" class="active">★</button>
            <button type="button" data-star="2" class="active">★</button>
            <button type="button" data-star="3" class="active">★</button>
            <button type="button" data-star="4" class="active">★</button>
            <button type="button" data-star="5" class="active">★</button>
          </div>
          <textarea id="appReviewText" placeholder="Escreva seu comentário sobre este produto..." required></textarea>
          <p id="appReviewMsg" class="form-msg"></p>
          <button class="btn-primary" type="submit" style="width:100%;">
            <i class="fa-solid fa-paper-plane"></i> Enviar Avaliação
          </button>
        </form>

        <div id="appReviewsList" class="app-reviews-list">
          <p style="font-size:0.82rem;color:#64748b;text-align:center;">Carregando avaliações...</p>
        </div>
      </div>
    `;

    productModalBody.querySelector("#modalAddBtn").addEventListener("click", () => {
      addToCart(p);
      productModal.classList.remove("open");
    });

    if (gallery.length > 1) {
      let currentIdx = 0;
      const mainImg = productModalBody.querySelector("#appGalleryMainImg");
      const counterEl = productModalBody.querySelector("#appGalleryCounter");
      const thumbEls = productModalBody.querySelectorAll("#appGalleryThumbs .app-gallery-thumb");
      const dotEls = productModalBody.querySelectorAll("#appGalleryDots .app-gallery-dot");
      const prevBtn = productModalBody.querySelector("#appGalleryPrev");
      const nextBtn = productModalBody.querySelector("#appGalleryNext");
      const mainBox = productModalBody.querySelector("#appGalleryMainBox");

      const setGalleryIndex = (newIdx) => {
        currentIdx = (newIdx + gallery.length) % gallery.length;
        if (mainImg) mainImg.src = gallery[currentIdx];
        if (counterEl) counterEl.textContent = `${currentIdx + 1} / ${gallery.length}`;
        thumbEls.forEach((btn, idx) => btn.classList.toggle("active", idx === currentIdx));
        dotEls.forEach((btn, idx) => btn.classList.toggle("active", idx === currentIdx));
        const activeThumb = thumbEls[currentIdx];
        if (activeThumb) {
          activeThumb.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
        }
      };

      thumbEls.forEach((btn) => {
        btn.addEventListener("click", () => setGalleryIndex(Number(btn.dataset.idx || 0)));
      });
      dotEls.forEach((btn) => {
        btn.addEventListener("click", () => setGalleryIndex(Number(btn.dataset.idx || 0)));
      });
      if (prevBtn) prevBtn.addEventListener("click", () => setGalleryIndex(currentIdx - 1));
      if (nextBtn) nextBtn.addEventListener("click", () => setGalleryIndex(currentIdx + 1));

      if (mainBox) {
        let touchStartX = 0;
        let touchStartY = 0;
        mainBox.addEventListener("touchstart", (e) => {
          if (!e.touches || !e.touches.length) return;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }, { passive: true });
        mainBox.addEventListener("touchend", (e) => {
          if (!e.changedTouches || !e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            setGalleryIndex(dx < 0 ? currentIdx + 1 : currentIdx - 1);
          }
        }, { passive: true });
      }
    }

    const btnToggleForm = productModalBody.querySelector("#btnToggleAppReviewForm");
    const reviewFormEl = productModalBody.querySelector("#appReviewForm");
    if (btnToggleForm && reviewFormEl) {
      btnToggleForm.addEventListener("click", () => {
        if (!currentUser || !currentUser.email) {
          productModal.classList.remove("open");
          openAuthModal("Entre na sua conta ou cadastre-se para avaliar este produto.");
          return;
        }
        reviewFormEl.style.display = reviewFormEl.style.display === "none" ? "flex" : "none";
      });
    }

    let selectedStars = 5;
    const starBtns = productModalBody.querySelectorAll("#appStarPicker button");
    starBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedStars = Number(btn.dataset.star || 5);
        starBtns.forEach((b) => b.classList.toggle("active", Number(b.dataset.star) <= selectedStars));
      });
    });

    let allLoadedComments = [];
    let activeStarFilter = 0;

    function renderCommentsList() {
      const listEl = productModalBody.querySelector("#appReviewsList");
      if (!listEl) return;
      const filtrados = activeStarFilter === 0
        ? allLoadedComments
        : allLoadedComments.filter((c) => Number(c.nota || c.notaProduto || 5) === activeStarFilter);

      if (filtrados.length === 0) {
        listEl.innerHTML = '<p style="font-size:0.82rem;color:#64748b;text-align:center;">Nenhum comentário encontrado.</p>';
        return;
      }

      listEl.innerHTML = "";
      filtrados.forEach((c) => {
        const nota = Math.max(1, Math.min(5, Number(c.nota || c.notaProduto || 5)));
        const stars = "★".repeat(nota) + "☆".repeat(5 - nota);
        const item = document.createElement("div");
        item.className = "app-review-item";
        item.innerHTML = `
          <div class="app-review-top">
            <span class="app-review-author">${escapeHtml(c.autor || "Cliente")}</span>
            <span class="app-review-stars">${stars}</span>
          </div>
          <div class="app-review-text">${escapeHtml(c.texto || "")}</div>
        `;
        listEl.appendChild(item);
      });
    }

    productModalBody.querySelectorAll("#appReviewFilters .review-filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        productModalBody.querySelectorAll("#appReviewFilters .review-filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeStarFilter = Number(btn.dataset.star || 0);
        renderCommentsList();
      });
    });

    async function loadAppProductComments() {
      const listEl = productModalBody.querySelector("#appReviewsList");
      const statusEl = productModalBody.querySelector("#appReviewStatus");
      const avgEl = productModalBody.querySelector("#appReviewsAvg");
      const avgStarsEl = productModalBody.querySelector("#appReviewsAvgStars");
      if (!listEl) return;

      try {
        const base = await resolveApiBase();
        const res = await fetch(`${base.replace(/\/$/, "")}/api/comentarios?produtoId=${encodeURIComponent(p.id)}`, { cache: "no-store" });
        const lista = res.ok ? await res.json() : [];
        allLoadedComments = Array.isArray(lista) ? lista : [];

        const total = allLoadedComments.length;
        const counts = [0, 0, 0, 0, 0, 0];
        let soma = 0;
        allLoadedComments.forEach((c) => {
          const n = Math.max(1, Math.min(5, Number(c.nota || c.notaProduto || 5)));
          counts[n] += 1;
          soma += n;
        });

        if (total === 0) {
          if (statusEl) statusEl.textContent = "Nenhum comentário ainda.";
          if (avgEl) avgEl.textContent = "-";
          if (avgStarsEl) avgStarsEl.textContent = "☆☆☆☆☆";
        } else {
          const media = (soma / total).toFixed(1);
          const cheias = Math.round(Number(media));
          if (statusEl) statusEl.textContent = `${total} avaliação(ões) de clientes`;
          if (avgEl) avgEl.textContent = media;
          if (avgStarsEl) avgStarsEl.textContent = "★".repeat(cheias) + "☆".repeat(5 - cheias);
        }

        for (let s = 1; s <= 5; s++) {
          const btnF = productModalBody.querySelector(`#appReviewFilters .review-filter-btn[data-star="${s}"]`);
          if (btnF) btnF.textContent = `${s} ${s === 1 ? "Estrela" : "Estrelas"} (${counts[s]})`;
          const pct = total > 0 ? Math.round((counts[s] / total) * 100) : 0;
          const barEl = productModalBody.querySelector(`#appReviewBars .review-bar-fill[data-bar="${s}"]`);
          const pctEl = productModalBody.querySelector(`#appReviewBars .review-bar-pct[data-pct="${s}"]`);
          if (barEl) barEl.style.width = `${pct}%`;
          if (pctEl) pctEl.textContent = `${pct}%`;
        }

        renderCommentsList();
      } catch (_) {
        if (listEl) listEl.innerHTML = '<p style="font-size:0.82rem;color:#64748b;text-align:center;">Conecte-se ao servidor para ver as avaliações.</p>';
      }
    }

    const reviewForm = productModalBody.querySelector("#appReviewForm");
    if (reviewForm) {
      reviewForm.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const textEl = productModalBody.querySelector("#appReviewText");
        const msgEl = productModalBody.querySelector("#appReviewMsg");
        const texto = (textEl?.value || "").trim();
        if (!texto) return;

        if (!currentUser || !currentUser.email) {
          productModal.classList.remove("open");
          openAuthModal("Entre na sua conta ou cadastre-se para enviar um comentário.");
          return;
        }

        if (msgEl) { msgEl.textContent = "Enviando..."; msgEl.style.color = "#475569"; }
        try {
          const base = await resolveApiBase();
          const autor = [currentUser.nome, currentUser.sobrenome].filter(Boolean).join(" ") || currentUser.email;
          const res = await fetch(`${base.replace(/\/$/, "")}/api/comentarios`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(currentUser.token ? { Authorization: `Bearer ${currentUser.token}` } : {})
            },
            body: JSON.stringify({
              produtoId: p.id,
              autor,
              clienteId: currentUser.id || null,
              texto,
              nota: selectedStars
            })
          });
          if (!res.ok) throw new Error("Erro ao enviar");
          if (textEl) textEl.value = "";
          if (msgEl) { msgEl.textContent = "Avaliação publicada!"; msgEl.style.color = "#16a34a"; }
          await loadAppProductComments();
        } catch (_) {
          if (msgEl) { msgEl.textContent = "Não foi possível enviar o comentário."; msgEl.style.color = "#ef4444"; }
        }
      });
    }

    loadAppProductComments();

    productModal.classList.add("open");

    if (activeApiBase && p.id) {
      fetch(`${activeApiBase}/api/produtos/${encodeURIComponent(p.id)}/visualizacao`, {
        method: "POST"
      }).catch(() => {});
    }
  }

  function renderCartModal() {
    if (!cartItemsList || !cartTotalEl) return;
    cartItemsList.innerHTML = "";

    if (cartCountrySelect) cartCountrySelect.value = shippingCountry;
    if (cartCepInput && shippingCep && !cartCepInput.value) cartCepInput.value = shippingCep;
    if (cartCepRow) cartCepRow.style.display = shippingCountry === "BR" ? "flex" : "none";

    if (cart.length === 0) {
      cartItemsList.innerHTML = '<p style="text-align:center;color:#64748b;padding:24px 0;">Seu carrinho está vazio.</p>';
      if (cartSubtotalEl) cartSubtotalEl.textContent = "R$ 0,00";
      if (cartFreteNacRow) cartFreteNacRow.style.display = "none";
      if (cartFreteIntRow) cartFreteIntRow.style.display = "none";
      if (cartIcmsRow) cartIcmsRow.style.display = "none";
      if (cartDiscountRow) cartDiscountRow.style.display = "none";
      if (cartShippingMsg) cartShippingMsg.textContent = "";
      cartTotalEl.textContent = "R$ 0,00";
      return;
    }

    const placeholder = "https://placehold.co/80x80?text=MIX";

    cart.forEach((item, idx) => {
      const meta = resolveCartItemMeta(item);
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = `
        <img src="${escapeHtml(item.imagem || placeholder)}" alt="${escapeHtml(item.nome)}" onerror="this.onerror=null;this.src='${placeholder}';" />
        <div class="cart-item-info">
          <div class="cart-item-title">${escapeHtml(item.nome)}</div>
          <div class="cart-item-badges">
            ${meta.internacional
              ? '<span class="badge-origem badge-internacional"><i class="fa-solid fa-plane-departure"></i> INTERNACIONAL</span>'
              : '<span class="badge-origem badge-nacional"><span class="origem-flag">BR</span> BR NACIONAL</span>'}
            ${meta.freteGratis ? '<span class="cart-free-tag">🚚 Frete Grátis</span>' : ""}
          </div>
          <div class="cart-item-price">${formatMoney(item.preco)}</div>
        </div>
        <div class="cart-qty">
          <button type="button" class="qty-dec">-</button>
          <span>${item.qty}</span>
          <button type="button" class="qty-inc">+</button>
        </div>
      `;
      row.querySelector(".qty-dec").addEventListener("click", () => {
        if (item.qty > 1) item.qty -= 1;
        else cart.splice(idx, 1);
        saveCart();
        renderCartModal();
      });
      row.querySelector(".qty-inc").addEventListener("click", () => {
        item.qty += 1;
        saveCart();
        renderCartModal();
      });
      cartItemsList.appendChild(row);
    });

    const totals = getCartTotals();
    if (cartSubtotalEl) cartSubtotalEl.textContent = formatMoney(totals.subtotal);

    if (cartFreteNacRow && cartFreteNacVal) {
      if (totals.temNacional && shippingCountry === "BR") {
        cartFreteNacRow.style.display = "flex";
        cartFreteNacVal.innerHTML = totals.freteNacional === 0
          ? '<strong style="color:#16a34a;">Grátis</strong>'
          : formatMoney(totals.freteNacional);
      } else {
        cartFreteNacRow.style.display = "none";
      }
    }

    if (cartFreteIntRow && cartFreteIntVal) {
      if (totals.temInternacional || shippingCountry !== "BR") {
        cartFreteIntRow.style.display = "flex";
        cartFreteIntVal.innerHTML = totals.freteInternacional === 0
          ? '<strong style="color:#16a34a;">Grátis</strong>'
          : formatMoney(totals.freteInternacional);
      } else {
        cartFreteIntRow.style.display = "none";
      }
    }

    if (cartIcmsRow && cartIcmsVal) {
      if (totals.temInternacional && totals.valorICMS > 0) {
        cartIcmsRow.style.display = "flex";
        cartIcmsVal.textContent = formatMoney(totals.valorICMS);
      } else {
        cartIcmsRow.style.display = "none";
      }
    }

    if (cartShippingMsg) {
      if (totals.todosFreteGratis) {
        cartShippingMsg.textContent = "🚚 Todos os itens possuem Frete Grátis!";
        cartShippingMsg.style.color = "#16a34a";
      } else if (totals.temNacional && totals.freteNacional === 0 && shippingCountry === "BR") {
        cartShippingMsg.textContent = "✅ Frete Nacional Grátis aplicado (compras a partir de R$ 100,00)!";
        cartShippingMsg.style.color = "#16a34a";
      } else if (totals.temInternacional) {
        cartShippingMsg.textContent = "✈️ Compra internacional: Imposto de Importação isento • ICMS 17% incluso.";
        cartShippingMsg.style.color = "#475569";
      } else {
        cartShippingMsg.textContent = "💡 Frete Nacional Grátis em compras a partir de R$ 100,00.";
        cartShippingMsg.style.color = "#64748b";
      }
    }

    if (totals.desconto > 0 && totals.cupomObj) {
      if (cartDiscountRow) cartDiscountRow.style.display = "flex";
      if (cartDiscountLabel) cartDiscountLabel.textContent = `Cupom ${appliedCoupon} (${totals.cupomObj.percentual}% OFF):`;
      if (cartDiscountValue) cartDiscountValue.textContent = `- ${formatMoney(totals.desconto)}`;
      if (cartCouponInput && !cartCouponInput.value) cartCouponInput.value = appliedCoupon;
    } else {
      if (cartDiscountRow) cartDiscountRow.style.display = "none";
    }

    cartTotalEl.textContent = formatMoney(totals.finalTotal);
  }

  async function fetchProductsFromApi(baseUrl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(`${baseUrl.replace(/\/$/, "")}/api/produtos`, {
        signal: controller.signal,
        cache: "no-store"
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.sucesso && Array.isArray(data.produtos)) {
        return data.produtos;
      }
      return null;
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function checkServerAndCloudDb(baseUrl) {
    try {
      const res = await fetch(`${baseUrl.replace(/\/$/, "")}/api/app/status`, { cache: "no-store" });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  async function openServerModal() {
    if (!serverModal) return;
    if (serverUrlInput) serverUrlInput.value = activeApiBase || localStorage.getItem(API_OVERRIDE_KEY) || "http://10.0.2.2:3000";
    if (serverConfigMsg) serverConfigMsg.textContent = "";
    serverModal.classList.add("open");

    if (serverStatusBox) {
      serverStatusBox.textContent = "Verificando conexão com Node.js e Banco na Nuvem...";
      const base = activeApiBase || await resolveApiBase();
      const status = await checkServerAndCloudDb(base);
      if (status && status.sucesso) {
        serverStatusBox.style.background = "#dcfce7";
        serverStatusBox.style.color = "#166534";
        serverStatusBox.style.borderColor = "#86efac";
        serverStatusBox.textContent = status.bancoConectado
          ? `🟢 Conectado ao Node.js (${base}) • Banco na Nuvem Online`
          : `🟡 Node.js Online (${base}) • Aguardando conexão com Banco na Nuvem`;
      } else {
        serverStatusBox.style.background = "#fee2e2";
        serverStatusBox.style.color = "#991b1b";
        serverStatusBox.style.borderColor = "#fca5a5";
        serverStatusBox.textContent = "🔴 Servidor Node.js não alcançado. Informe o endereço abaixo.";
      }
    }
  }

  // ===== Notificações Personalizadas no Celular (Capacitor LocalNotifications + Banner Visual) =====
  async function requestAppNotificationPermission() {
    try {
      const localNotif = window.Capacitor?.Plugins?.LocalNotifications;
      if (localNotif && typeof localNotif.checkPermissions === "function") {
        const status = await localNotif.checkPermissions();
        if (status?.display !== "granted" && typeof localNotif.requestPermissions === "function") {
          await localNotif.requestPermissions();
        }
        if (typeof localNotif.addListener === "function" && !window.__mixNotifTapBound) {
          window.__mixNotifTapBound = true;
          localNotif.addListener("localNotificationActionPerformed", (ev) => {
            const pid = ev?.notification?.extra?.productId;
            if (pid && Array.isArray(allProducts)) {
              const found = allProducts.find((item) => String(item.id) === String(pid));
              if (found) openProductDetail(found);
            }
          });
        }
      } else if ("Notification" in window && Notification.permission === "default") {
        await Notification.requestPermission();
      }
    } catch (_) {}
  }

  async function sendNativePhoneNotification(title, body, product) {
    try {
      const localNotif = window.Capacitor?.Plugins?.LocalNotifications;
      if (localNotif && typeof localNotif.schedule === "function") {
        const imgUrl = product && product.imagem && /^https?:\/\//i.test(product.imagem) ? product.imagem : null;
        await localNotif.schedule({
          notifications: [
            {
              title,
              body,
              largeBody: body,
              id: Math.floor(Date.now() % 2147483647),
              schedule: { at: new Date(Date.now() + 400) },
              smallIcon: "ic_launcher",
              iconColor: "#f59e0b",
              ...(imgUrl ? { attachments: [{ id: "prod-img", url: imgUrl }] } : {}),
              extra: product ? { productId: product.id } : {}
            }
          ]
        });
        return;
      }
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(title, {
          body,
          icon: (product && product.imagem) || "./icons/icon-192.png",
          image: (product && product.imagem) || undefined
        });
      }
    } catch (_) {}
  }

  function loadNotificationsHistory() {
    try {
      const raw = localStorage.getItem(NOTIFS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      notificationsHistory = Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      notificationsHistory = [];
    }
    updateNotifBadge();
  }

  function saveNotificationsHistory() {
    try {
      localStorage.setItem(NOTIFS_KEY, JSON.stringify(notificationsHistory.slice(0, 30)));
    } catch (_) {}
    updateNotifBadge();
  }

  function updateNotifBadge() {
    if (!notifBadge) return;
    const unread = notificationsHistory.filter((n) => !n.read).length;
    if (unread > 0) {
      notifBadge.textContent = unread > 99 ? "99+" : String(unread);
      notifBadge.style.display = "inline-flex";
    } else {
      notifBadge.style.display = "none";
    }
  }

  function addNotificationToHistory(entry) {
    if (!entry || !entry.body) return;
    const latest = notificationsHistory[0];
    if (latest && latest.title === entry.title && latest.body === entry.body && Date.now() - (latest.ts || 0) < 15000) {
      return;
    }
    notificationsHistory.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: entry.title || "MIX-PROMOÇÃO",
      body: entry.body,
      image: entry.image || "",
      productId: entry.productId || null,
      couponCode: entry.couponCode || "",
      actionUrl: entry.actionUrl || "",
      ts: Date.now(),
      read: false
    });
    if (notificationsHistory.length > 30) notificationsHistory.length = 30;
    saveNotificationsHistory();
  }

  function renderNotificationsModal() {
    if (!notificationsList) return;
    const unreadCount = notificationsHistory.filter((n) => !n.read).length;
    if (notifUnreadSummary) {
      notifUnreadSummary.textContent = unreadCount > 0
        ? `${unreadCount} notificação(ões) não lida(s)`
        : `${notificationsHistory.length} notificação(ões) salva(s)`;
    }

    if (notificationsHistory.length === 0) {
      notificationsList.innerHTML = `<div class="notif-empty"><i class="fa-regular fa-bell-slash" style="font-size:1.8rem;display:block;margin-bottom:8px;color:#94a3b8;"></i>Nenhuma notificação ainda.<br>As ofertas e cupons aparecerão aqui!</div>`;
      return;
    }

    const placeholder = "https://placehold.co/80x80?text=MIX";
    notificationsList.innerHTML = "";
    notificationsHistory.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "notif-item" + (item.read ? "" : " unread");
      const timeStr = new Date(item.ts || Date.now()).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      const thumbHtml = item.image
        ? `<img class="notif-item-img" src="${escapeHtml(item.image)}" alt="" onerror="this.onerror=null;this.src='${placeholder}';" />`
        : `<span class="notif-item-icon"><i class="fa-solid fa-bell"></i></span>`;
      btn.innerHTML = `
        ${thumbHtml}
        <div class="notif-item-body">
          <div class="notif-item-title">${escapeHtml(item.title)}</div>
          <div class="notif-item-text">${escapeHtml(item.body)}</div>
          <div class="notif-item-time">${timeStr}</div>
        </div>
      `;
      btn.addEventListener("click", () => {
        if (item.productId) {
          const prod = allProducts.find((p) => String(p.id) === String(item.productId));
          if (prod) {
            notificationsModal.classList.remove("open");
            openProductDetail(prod);
            return;
          }
        }
        if (item.couponCode) {
          appliedCoupon = item.couponCode;
          localStorage.setItem(COUPON_KEY, item.couponCode);
          if (cartCouponInput) cartCouponInput.value = item.couponCode;
          notificationsModal.classList.remove("open");
          renderCartModal();
          cartModal.classList.add("open");
          return;
        }
        if (item.actionUrl && /^https?:\/\//i.test(item.actionUrl)) {
          window.open(item.actionUrl, "_blank");
        }
      });
      notificationsList.appendChild(btn);
    });
  }

  function showPersonalizedPromoNotification(product, badgeText) {
    if (!product) return;
    const existing = document.getElementById("promoPushCard");
    if (existing) existing.remove();

    const priceStr = formatMoney(product.precoAtual || product.preco_atual || product.preco);
    const title = `🛒 ${badgeText || "OFERTA MIX-PROMOÇÃO"}`;
    const body = `${product.nome} por ${priceStr} • 10% OFF no PIX!`;
    sendNativePhoneNotification(title, body, product);
    addNotificationToHistory({
      title,
      body,
      image: product.imagem || "",
      productId: product.id
    });

    const placeholder = "https://placehold.co/80x80?text=MIX";
    const card = document.createElement("div");
    card.id = "promoPushCard";
    card.className = "promo-push-card";
    card.innerHTML = `
      <img src="${escapeHtml(product.imagem || placeholder)}" alt="${escapeHtml(product.nome)}" onerror="this.onerror=null;this.src='${placeholder}';" />
      <div class="promo-push-info">
        <div class="promo-push-badge">🔥 ${escapeHtml(badgeText || "PROMOÇÃO EXCLUSIVA")}</div>
        <div class="promo-push-title">${escapeHtml(product.nome || "Oferta Especial")}</div>
        <div class="promo-push-price">${priceStr} • Cupom BEMVINDO (10% OFF)</div>
      </div>
      <button class="promo-push-btn" type="button">Ver</button>
      <button class="promo-push-close" type="button" aria-label="Fechar">&times;</button>
    `;

    card.querySelector(".promo-push-btn").addEventListener("click", () => {
      card.remove();
      openProductDetail(product);
    });
    card.querySelector(".promo-push-close").addEventListener("click", () => card.remove());
    document.body.appendChild(card);

    setTimeout(() => { if (card.parentNode) card.remove(); }, 8000);
  }

  function showUpdateNotification(message, actionLabel, actionUrl, autoHideMs, isAppUpdate) {
    const couponMatch = String(actionUrl || "").match(/^#apply-coupon:([A-Z0-9_-]+)$/i);
    if (!isAppUpdate && updateToast && updateToast.style.display === "flex" && updateToast.dataset.isUpdate === "1") {
      addNotificationToHistory({
        title: couponMatch ? "🎟️ Cupom de Desconto" : "🔔 Aviso MIX-PROMOÇÃO",
        body: message,
        couponCode: couponMatch ? couponMatch[1].toUpperCase() : "",
        actionUrl: !couponMatch && actionUrl ? actionUrl : ""
      });
      return;
    }
    addNotificationToHistory({
      title: isAppUpdate ? "🚀 Nova Versão do App" : (couponMatch ? "🎟️ Cupom de Desconto" : "🔔 Aviso MIX-PROMOÇÃO"),
      body: message,
      couponCode: couponMatch ? couponMatch[1].toUpperCase() : "",
      actionUrl: !couponMatch && actionUrl ? actionUrl : ""
    });
    if (!updateToast || !updateToastMsg) return;
    if (updateToastTimer) clearTimeout(updateToastTimer);
    updateToast.dataset.isUpdate = isAppUpdate ? "1" : "0";
    if (updateProgressWrap) updateProgressWrap.style.display = "none";
    if (updateProgressBar) updateProgressBar.style.width = "0%";
    if (updateProgressPct) updateProgressPct.textContent = "0%";
    if (btnUpdateAction) btnUpdateAction.disabled = false;
    updateToastMsg.textContent = message;
    if (btnUpdateAction && actionLabel && actionUrl) {
      btnUpdateAction.textContent = actionLabel;
      btnUpdateAction.style.display = "inline-block";
      btnUpdateAction.onclick = () => window.open(actionUrl, "_blank");
    } else if (btnUpdateAction) {
      btnUpdateAction.style.display = "none";
    }
    updateToast.style.display = "flex";
    if (autoHideMs) {
      updateToastTimer = setTimeout(() => {
        updateToast.dataset.isUpdate = "0";
        updateToast.style.display = "none";
      }, autoHideMs);
    }
  }

  async function runAppUpdateWithProgress(remoteVer, downloadUrl, openDownload = false) {
    if (!updateToast || !updateToastMsg) return;
    if (updateToastTimer) clearTimeout(updateToastTimer);
    updateToast.dataset.isUpdate = "1";
    updateToast.style.display = "flex";
    if (updateProgressWrap) updateProgressWrap.style.display = "flex";
    if (btnUpdateAction) {
      btnUpdateAction.disabled = true;
      btnUpdateAction.textContent = "Atualizando...";
    }
    updateToastMsg.textContent = `Atualizando aplicativo${remoteVer ? ` (${remoteVer})` : ""}...`;

    let pct = 0;
    const setProgress = (v) => {
      pct = Math.max(0, Math.min(100, v));
      if (updateProgressBar) updateProgressBar.style.width = `${pct}%`;
      if (updateProgressPct) updateProgressPct.textContent = `${pct}%`;
    };
    setProgress(5);

    const progressTimer = setInterval(() => {
      if (pct < 90) setProgress(pct + 7);
    }, 90);

    try {
      await syncCatalog();
    } catch (_) {}

    clearInterval(progressTimer);
    setProgress(100);

    const successMsg = `✅ App atualizado com sucesso${remoteVer ? ` (${remoteVer})` : ""}!`;
    if (remoteVer) {
      localStorage.setItem("mix_app_synced_ver", remoteVer);
      if (appVersionBadge) appVersionBadge.textContent = remoteVer;
      if (splashVersionEl) splashVersionEl.textContent = remoteVer;
      if (drawerVersion) drawerVersion.textContent = `MIX-PROMOÇÃO ${remoteVer}`;
    }
    updateToastMsg.textContent = successMsg;
    if (btnUpdateAction) {
      btnUpdateAction.style.display = "none";
      btnUpdateAction.disabled = false;
    }

    addNotificationToHistory({
      title: "✅ Atualização do App",
      body: successMsg,
      actionUrl: downloadUrl || ""
    });
    sendNativePhoneNotification("MIX-PROMOÇÃO", successMsg, null);

    if (downloadUrl && openDownload) {
      setTimeout(() => {
        window.open(downloadUrl, "_blank");
      }, 650);
    }

    updateToastTimer = setTimeout(() => {
      updateToast.dataset.isUpdate = "0";
      updateToast.style.display = "none";
      if (updateProgressWrap) updateProgressWrap.style.display = "none";
    }, 4500);
  }

  function getEffectiveAppVersion() {
    const synced = localStorage.getItem("mix_app_synced_ver");
    if (synced && isNewerVersion(synced, APP_VERSION)) return synced;
    return APP_VERSION;
  }

  function parseSemver(v) {
    return String(v || "0.0.0").replace(/^v/i, "").split(".").map(n => parseInt(n, 10) || 0);
  }

  function isNewerVersion(remoteVer, localVer) {
    const r = parseSemver(remoteVer);
    const l = parseSemver(localVer);
    for (let i = 0; i < 3; i++) {
      if ((r[i] || 0) > (l[i] || 0)) return true;
      if ((r[i] || 0) < (l[i] || 0)) return false;
    }
    return false;
  }

  async function checkSiteAppUpdate(manualCheck) {
    try {
      const ts = Date.now();
      let remoteVer = null;
      let downloadUrl = "https://github.com/Chip360z/Dropshop/releases/latest/download/mix-promocao.apk";

      const [pkgRes, relRes] = await Promise.allSettled([
        fetch(`https://raw.githubusercontent.com/Chip360z/Dropshop/main/package.json?t=${ts}`, { cache: "no-store" }),
        fetch(`https://api.github.com/repos/Chip360z/Dropshop/releases/latest`, { cache: "no-store" })
      ]);

      if (pkgRes.status === "fulfilled" && pkgRes.value.ok) {
        const pkg = await pkgRes.value.json();
        if (pkg && pkg.version) remoteVer = `V${pkg.version}`;
      }

      if (relRes.status === "fulfilled" && relRes.value.ok) {
        const rel = await relRes.value.json();
        if (!remoteVer && rel && rel.tag_name) {
          remoteVer = rel.tag_name.startsWith("V") || rel.tag_name.startsWith("v")
            ? rel.tag_name.toUpperCase()
            : `V${rel.tag_name}`;
        }
        const apkAsset = Array.isArray(rel?.assets)
          ? rel.assets.find((a) => String(a.name || "").endsWith(".apk"))
          : null;
        if (apkAsset && apkAsset.browser_download_url) {
          downloadUrl = apkAsset.browser_download_url;
        }
      }

      const currentVer = getEffectiveAppVersion();
      if (remoteVer && isNewerVersion(remoteVer, currentVer)) {
        await runAppUpdateWithProgress(remoteVer, downloadUrl, false);
      } else if (manualCheck) {
        showUpdateNotification(`✅ Loja e app atualizados (${currentVer})!`, null, null, 3000);
      }
    } catch (_) {
      if (manualCheck) {
        showUpdateNotification(`✅ Catálogo sincronizado (${getEffectiveAppVersion()})!`, null, null, 3000);
      }
    }
  }

  async function fetchProductsFromGithubOrBundle() {
    try {
      const ghRes = await fetch(`https://raw.githubusercontent.com/Chip360z/Dropshop/main/mobile-app/data/produtos.json?t=${Date.now()}`, {
        cache: "no-store"
      });
      if (ghRes.ok) {
        const ghList = await ghRes.json();
        if (Array.isArray(ghList) && ghList.length > 0) return ghList;
      }
    } catch (_) {}

    try {
      const localRes = await fetch("./data/produtos.json", { cache: "no-store" });
      if (localRes.ok) {
        const localList = await localRes.json();
        if (Array.isArray(localList) && localList.length > 0) return localList;
      }
    } catch (_) {}

    if (Array.isArray(window.MIX_BUNDLED_PRODUCTS) && window.MIX_BUNDLED_PRODUCTS.length > 0) {
      return window.MIX_BUNDLED_PRODUCTS;
    }

    return null;
  }

  async function syncCatalog() {
    if (btnSync) btnSync.classList.add("is-spinning");
    if (syncStatusText) syncStatusText.textContent = "Atualizando produtos da loja...";

    try {
      let fetched = null;
      const candidates = activeApiBase ? [activeApiBase, ...API_CANDIDATES] : API_CANDIDATES;
      const uniqueCandidates = Array.from(new Set(candidates));

      for (const base of uniqueCandidates) {
        const result = await fetchProductsFromApi(base);
        if (result !== null) {
          fetched = result;
          activeApiBase = base;
          break;
        }
      }

      let fromInternetCatalog = false;
      if (fetched === null) {
        fetched = await fetchProductsFromGithubOrBundle();
        fromInternetCatalog = Boolean(fetched !== null);
      }

      if (fetched !== null) {
        const prevCache = localStorage.getItem(CACHE_KEY);
        const nextCache = JSON.stringify(fetched);
        if (prevCache && prevCache !== nextCache) {
          showUpdateNotification("🔔 Produtos atualizados pelo site!", null, null, 4500);
          if (Array.isArray(fetched) && fetched.length > 0) {
            showPersonalizedPromoNotification(fetched[0], "NOVIDADE NA LOJA");
          }
        }
        allProducts = fetched;
        localStorage.setItem(CACHE_KEY, nextCache);
        const now = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
        if (syncStatusText) {
          syncStatusText.textContent = fromInternetCatalog
            ? `Online (Wi-Fi/Dados Móveis) • ${allProducts.length} produto(s) às ${now}`
            : `${allProducts.length} produto(s) do site sincronizado(s) às ${now}`;
        }
      } else {
        try {
          const cached = localStorage.getItem(CACHE_KEY);
          allProducts = cached ? JSON.parse(cached) : [];
        } catch (_) {
          allProducts = [];
        }
        if (syncStatusText) syncStatusText.textContent = "Sem conexão com o servidor • Configure o endereço no menu ☰";
      }

      renderCategories();
      renderProducts();
    } finally {
      if (btnSync) btnSync.classList.remove("is-spinning");
    }
  }

  function resolveCartItemMeta(item) {
    const prod = allProducts.find((p) => String(p.id) === String(item.id));
    const internacional = typeof item.internacional === "boolean"
      ? item.internacional
      : (prod ? isInternationalProduct(prod) : false);
    const freteGratis = typeof item.freteGratis === "boolean"
      ? item.freteGratis
      : (prod ? hasFreeShipping(prod) : false);
    return { internacional, freteGratis };
  }

  function getCepBaseShipping(cepStr) {
    const digits = String(cepStr || "").replace(/\D/g, "");
    if (digits.length < 8) return 18.90;
    const first = parseInt(digits[0], 10);
    if (first <= 3) return 14.90; // Sudeste
    if (first >= 8) return 18.90; // Sul
    if (first === 7) return 19.90; // Centro-Oeste
    return 24.90; // Norte / Nordeste
  }

  function getCartTotals() {
    let subtotal = 0;
    let subtotalNacional = 0;
    let subtotalInternacional = 0;
    let temNacional = false;
    let temInternacional = false;
    let todosNacionaisGratis = true;
    let todosInternacionaisGratis = true;

    cart.forEach((item) => {
      const lineTotal = (item.preco || 0) * (item.qty || 1);
      const meta = resolveCartItemMeta(item);
      subtotal += lineTotal;
      if (meta.internacional) {
        temInternacional = true;
        subtotalInternacional += lineTotal;
        if (!meta.freteGratis) todosInternacionaisGratis = false;
      } else {
        temNacional = true;
        subtotalNacional += lineTotal;
        if (!meta.freteGratis) todosNacionaisGratis = false;
      }
    });

    const todosFreteGratis = cart.length > 0 &&
      (!temNacional || todosNacionaisGratis) &&
      (!temInternacional || todosInternacionaisGratis);

    const cupomObj = appliedCoupon ? CUPONS_VALIDOS[appliedCoupon] : null;
    const desconto = (cupomObj && subtotal >= cupomObj.minValor) ? subtotal * (cupomObj.percentual / 100) : 0;

    let freteNacional = 0;
    let freteInternacional = 0;

    if (!todosFreteGratis && cart.length > 0) {
      if (shippingCountry !== "BR") {
        freteInternacional = 24.90;
      } else {
        if (temNacional && !todosNacionaisGratis && subtotalNacional < 100) {
          freteNacional = getCepBaseShipping(shippingCep);
        }
        if (temInternacional && !todosInternacionaisGratis) {
          freteInternacional = 30.00;
        }
      }
    }

    const frete = freteNacional + freteInternacional;

    // ICMS estadual (17% por dentro) apenas para itens internacionais, mantendo Imposto de Importação isento
    let valorICMS = 0;
    if (temInternacional && subtotalInternacional > 0) {
      const proporcaoInter = subtotal > 0 ? (subtotalInternacional / subtotal) : 1;
      const subtotalInterComDesconto = Math.max(0, subtotalInternacional - desconto * proporcaoInter);
      const valorAduaneiroBRL = subtotalInterComDesconto + freteInternacional;
      const baseICMS = valorAduaneiroBRL / (1 - 0.17);
      valorICMS = baseICMS * 0.17;
    }

    const finalTotal = Math.max(0, subtotal - desconto) + frete + valorICMS;
    return {
      subtotal,
      subtotalNacional,
      subtotalInternacional,
      temNacional,
      temInternacional,
      todosFreteGratis,
      freteNacional,
      freteInternacional,
      frete,
      valorICMS,
      desconto,
      cupomObj,
      finalTotal
    };
  }

  async function openPagbankCheckout() {
    if (!pagbankModal) return;
    const { finalTotal } = getCartTotals();
    if (pagbankTotalBanner) {
      pagbankTotalBanner.innerHTML = `<span>Total a pagar:</span><strong>${formatMoney(finalTotal)}</strong>`;
    }
    if (appPagbankResult) {
      appPagbankResult.style.display = "none";
      appPagbankResult.innerHTML = "";
    }
    if (appPagbankForm) appPagbankForm.style.display = "flex";
    if (pbErrorMsg) pbErrorMsg.textContent = "";
    pagbankModal.classList.add("open");

    try {
      const base = await resolveApiBase();
      const resp = await fetch(`${base.replace(/\/$/, "")}/api/pagbank/public-key`, {
        headers: { "Content-Type": "application/json", "x-use-pagbank-fake": "1" }
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.sucesso && data.publicKey) pagBankPublicKey = data.publicKey;
      }
    } catch (_) {}
  }

  function finishOrder() {
    cartModal.classList.remove("open");
    openPagbankCheckout();
  }

  function initEvents() {
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value || "";
        renderProducts();
      });
    }

    if (btnSync) btnSync.addEventListener("click", async () => { await syncCatalog(); await checkSiteAppUpdate(true); });
    if (btnRetrySync) btnRetrySync.addEventListener("click", async () => { await syncCatalog(); await checkSiteAppUpdate(true); });

    if (btnOpenCart) {
      btnOpenCart.addEventListener("click", () => {
        renderCartModal();
        cartModal.classList.add("open");
      });
    }

    // Drawer Menu
    if (btnMenuToggle && drawerOverlay) {
      btnMenuToggle.addEventListener("click", () => drawerOverlay.classList.add("open"));
    }
    if (btnCloseDrawer && drawerOverlay) {
      btnCloseDrawer.addEventListener("click", () => drawerOverlay.classList.remove("open"));
    }
    if (drawerOverlay) {
      drawerOverlay.addEventListener("click", (e) => {
        if (e.target === drawerOverlay) drawerOverlay.classList.remove("open");
      });
      drawerOverlay.querySelectorAll(".drawer-link").forEach((link) => {
        link.addEventListener("click", () => {
          const action = link.dataset.action;
          drawerOverlay.classList.remove("open");

          if (action === "loja") {
            onlyOffers = false;
            renderProducts();
          } else if (action === "ofertas") {
            onlyOffers = true;
            renderProducts();
          } else if (action === "chat") {
            openSupportChat();
          } else if (action === "sobre" || action === "termos" || action === "ajuda") {
            openInfoModal(action);
          } else if (action === "servidor") {
            openServerModal();
          }
        });
      });
    }

    if (btnDrawerLogin) {
      btnDrawerLogin.addEventListener("click", () => {
        drawerOverlay.classList.remove("open");
        openAuthModal(null, "login");
      });
    }
    if (btnDrawerRegister) {
      btnDrawerRegister.addEventListener("click", () => {
        drawerOverlay.classList.remove("open");
        openAuthModal(null, "register");
      });
    }
    if (btnDrawerLogout) {
      btnDrawerLogout.addEventListener("click", () => {
        saveUser(null);
        drawerOverlay.classList.remove("open");
      });
    }

    if (closeInfoModal) closeInfoModal.addEventListener("click", () => infoModal.classList.remove("open"));
    if (closePagbankModal && pagbankModal) {
      closePagbankModal.addEventListener("click", () => pagbankModal.classList.remove("open"));
      pagbankModal.addEventListener("click", (e) => {
        if (e.target === pagbankModal) pagbankModal.classList.remove("open");
      });
    }
    if (pbMetodo && pbCardFields) {
      pbMetodo.addEventListener("change", () => {
        pbCardFields.style.display = (pbMetodo.value === "credito" || pbMetodo.value === "debito") ? "flex" : "none";
      });
    }
    if (appPagbankForm) {
      appPagbankForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const metodo = pbMetodo ? pbMetodo.value : "pix";
        const { subtotal, finalTotal, frete } = getCartTotals();
        const fatorDesconto = subtotal > 0 ? (finalTotal / subtotal) : 1;

        const cliente = {
          nome: [currentUser?.nome, currentUser?.sobrenome].filter(Boolean).join(" ") || "Cliente App",
          email: currentUser?.email || "",
          cpf: (document.getElementById("pbCpf")?.value || "").trim(),
          telefone: (document.getElementById("pbTelefone")?.value || "").trim(),
          cep: (document.getElementById("pbCep")?.value || "").trim(),
          endereco: {
            rua: (document.getElementById("pbRua")?.value || "").trim(),
            numero: (document.getElementById("pbNumero")?.value || "").trim(),
            bairro: (document.getElementById("pbBairro")?.value || "").trim(),
            estado: (document.getElementById("pbEstado")?.value || "").trim().toUpperCase()
          }
        };

        const itens = cart.map((item) => ({
          id: item.id || "item",
          nome: item.nome || "Produto",
          quantidade: Number(item.qty || 1),
          precoUnitario: Number(((item.preco || 0) * fatorDesconto).toFixed(2))
        }));

        if (pbErrorMsg) {
          pbErrorMsg.textContent = "Processando pagamento via PagBank...";
          pbErrorMsg.style.color = "#475569";
        }
        if (btnSubmitPagbank) btnSubmitPagbank.disabled = true;

        try {
          const base = await resolveApiBase();
          // Completa/atualiza os dados de entrega no cadastro do cliente para entregas
          if (cliente.email || currentUser?.id) {
            fetch(`${base.replace(/\/$/, "")}/api/cliente/completar-cadastro`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                clienteId: currentUser?.id || null,
                email: cliente.email,
                cpf: cliente.cpf,
                telefone: cliente.telefone,
                cep: cliente.cep,
                rua: cliente.endereco.rua,
                numero: cliente.endereco.numero,
                bairro: cliente.endereco.bairro,
                estado: cliente.endereco.estado
              })
            }).catch(() => {});
          }
          const referencia = `MIX-APP-${Date.now()}`;
          let endpoint = `${base.replace(/\/$/, "")}/api/pagbank/${metodo}`;
          let payload = { referencia, cliente, itens, frete };

          if (metodo === "credito" || metodo === "debito") {
            const num = (document.getElementById("pbCardNumber")?.value || "").replace(/\s/g, "");
            const val = (document.getElementById("pbCardExpiry")?.value || "").trim();
            const cvv = (document.getElementById("pbCardCvv")?.value || "").trim();
            const titular = (document.getElementById("pbCardHolder")?.value || cliente.nome).trim();
            const [mes = "", ano = ""] = val.split("/");

            if (!num || !mes || !ano || !cvv) {
              throw new Error("Preencha todos os dados do cartão.");
            }

            let encrypted = null;
            if (typeof PagSeguro !== "undefined" && PagSeguro.encryptCard && pagBankPublicKey) {
              const enc = PagSeguro.encryptCard({
                publicKey: pagBankPublicKey,
                holder: titular,
                number: num,
                expMonth: mes,
                expYear: ano.length === 2 ? "20" + ano : ano,
                securityCode: cvv
              });
              if (!enc.hasErrors) encrypted = enc.encryptedCard;
            }
            if (!encrypted) {
              encrypted = btoa(JSON.stringify({ number: num, exp_month: mes, exp_year: "20" + ano, security_code: cvv }));
            }
            endpoint = `${base.replace(/\/$/, "")}/api/pagbank/cartao`;
            payload = { referencia, cliente, itens, frete, tipo: metodo, cartao: { encrypted } };
          }

          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (!res.ok || !data.sucesso) {
            throw new Error(data.mensagem || "Erro ao processar pagamento no PagBank.");
          }

          appPagbankForm.style.display = "none";
          appPagbankResult.style.display = "block";

          if (metodo === "pix" && data.qrCode) {
            appPagbankResult.innerHTML = `
              <h3 style="color:#0f766e;margin-bottom:6px;">PIX Gerado via PagBank!</h3>
              ${data.qrCode.imagemBase64 ? `<img src="${data.qrCode.imagemBase64}" alt="QR Code PIX" />` : ""}
              <div class="pb-copy-row">
                <input id="pbPixCode" type="text" readonly value="${escapeHtml(data.qrCode.texto || "")}" />
                <button id="btnCopyPbPix" class="btn-primary" type="button">Copiar</button>
              </div>
              <p style="font-size:0.8rem;color:#475569;margin-top:8px;">Pedido: <strong>${escapeHtml(data.pedidoId || referencia)}</strong></p>
            `;
            const copyBtn = appPagbankResult.querySelector("#btnCopyPbPix");
            if (copyBtn) {
              copyBtn.addEventListener("click", () => {
                const inp = appPagbankResult.querySelector("#pbPixCode");
                if (inp && navigator.clipboard) navigator.clipboard.writeText(inp.value).catch(() => {});
                copyBtn.textContent = "Copiado!";
              });
            }
          } else if (metodo === "boleto") {
            const linha = data.boleto?.linhaDigitavel || data.linhaDigitavel || "";
            appPagbankResult.innerHTML = `
              <h3 style="color:#92400e;margin-bottom:6px;">Boleto Gerado via PagBank!</h3>
              <div class="pb-copy-row">
                <input id="pbBoletoCode" type="text" readonly value="${escapeHtml(linha)}" />
                <button id="btnCopyPbBoleto" class="btn-primary" type="button">Copiar</button>
              </div>
              <p style="font-size:0.8rem;color:#475569;margin-top:8px;">Pedido: <strong>${escapeHtml(data.pedidoId || referencia)}</strong></p>
            `;
          } else {
            appPagbankResult.innerHTML = `
              <h3 style="color:#15803d;margin-bottom:6px;">✅ Pagamento Confirmado!</h3>
              <p style="font-size:0.88rem;color:#334155;">Seu pedido <strong>${escapeHtml(data.pedidoId || referencia)}</strong> foi processado com sucesso via PagBank.</p>
            `;
          }

          cart = [];
          saveCart();
          renderCartModal();
        } catch (err) {
          if (pbErrorMsg) {
            pbErrorMsg.textContent = err.message || "Falha ao conectar ao PagBank no servidor.";
            pbErrorMsg.style.color = "#ef4444";
          }
        } finally {
          if (btnSubmitPagbank) btnSubmitPagbank.disabled = false;
        }
      });
    }
    if (infoModal) {
      infoModal.addEventListener("click", (e) => {
        if (e.target === infoModal) infoModal.classList.remove("open");
      });
    }

    if (btnChatFab) btnChatFab.addEventListener("click", openSupportChat);
    if (closeChatModal) closeChatModal.addEventListener("click", closeSupportChat);
    if (chatModal) {
      chatModal.addEventListener("click", (e) => {
        if (e.target === chatModal) closeSupportChat();
      });
    }
    async function handleChatSend(text) {
      const msg = String(text || "").trim();
      if (!msg) return;

      if (!chatHumanMode) {
        appendAiMessage("user", "Você", msg);
        if (wantsHumanSupport(msg)) {
          await escalateToHumanSupport(msg);
          return;
        }
        setTimeout(() => {
          const reply = gerarRespostaIA(msg);
          appendAiMessage("support", "MixIA", reply);
        }, 450);
        return;
      }

      try {
        let info = await ensureChatConversation();
        if (!info) throw new Error("Sem conversa");
        const fromName = currentUser
          ? [currentUser.nome, currentUser.sobrenome].filter(Boolean).join(" ") || currentUser.email
          : "Cliente App";
        const body = JSON.stringify({ from: "user", fromName: `${fromName} (Via App)`, text: msg });
        let res = await fetch(`${info.base.replace(/\/$/, "")}/api/conversations/${encodeURIComponent(info.id)}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body
        });
        if (res.status === 404) {
          chatConversationId = null;
          localStorage.removeItem(CHAT_CONV_KEY);
          info = await ensureChatConversation();
          if (info) {
            res = await fetch(`${info.base.replace(/\/$/, "")}/api/conversations/${encodeURIComponent(info.id)}/messages`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body
            });
          }
        }
        if (!res.ok) throw new Error("Erro HTTP " + res.status);
        await fetchChatMessages();
      } catch (_) {
        if (chatMessagesEl) {
          const errBubble = document.createElement("div");
          errBubble.className = "chat-bubble system";
          errBubble.textContent = "Falha ao enviar mensagem. Verifique a conexão com o servidor.";
          chatMessagesEl.appendChild(errBubble);
        }
      }
    }

    if (chatSuggestions) {
      chatSuggestions.querySelectorAll(".chat-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
          handleChatSend(chip.dataset.msg || chip.textContent);
        });
      });
    }

    if (chatForm) {
      chatForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = (chatInput.value || "").trim();
        if (!text) return;
        chatInput.value = "";
        await handleChatSend(text);
      });
    }

    // Modals close
    if (closeProductModal) closeProductModal.addEventListener("click", () => productModal.classList.remove("open"));
    if (closeCartModal) closeCartModal.addEventListener("click", () => cartModal.classList.remove("open"));
    if (closeAuthModal) closeAuthModal.addEventListener("click", () => authModal.classList.remove("open"));

    [productModal, cartModal, authModal].forEach((modal) => {
      if (!modal) return;
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.remove("open");
      });
    });

    if (cartCountrySelect) {
      cartCountrySelect.addEventListener("change", () => {
        shippingCountry = cartCountrySelect.value || "BR";
        localStorage.setItem(SHIPPING_COUNTRY_KEY, shippingCountry);
        renderCartModal();
      });
    }

    if (btnCalcFrete && cartCepInput) {
      btnCalcFrete.addEventListener("click", () => {
        const cep = (cartCepInput.value || "").trim();
        shippingCep = cep;
        localStorage.setItem(SHIPPING_CEP_KEY, cep);
        renderCartModal();
      });
    }

    // Checkout exige login do cliente
    if (btnApplyCoupon && cartCouponInput) {
      btnApplyCoupon.addEventListener("click", () => {
        const code = (cartCouponInput.value || "").trim().toUpperCase();
        if (!code) {
          appliedCoupon = "";
          localStorage.removeItem(COUPON_KEY);
          if (cartCouponMsg) cartCouponMsg.textContent = "";
          renderCartModal();
          return;
        }
        const cupom = CUPONS_VALIDOS[code];
        if (!cupom) {
          if (cartCouponMsg) {
            cartCouponMsg.textContent = "Cupom inválido. Tente PROMO10 ou DESCONTO5.";
            cartCouponMsg.style.color = "#ef4444";
          }
          return;
        }
        const subtotal = cart.reduce((sum, item) => sum + (item.preco || 0) * (item.qty || 1), 0);
        if (subtotal < cupom.minValor) {
          if (cartCouponMsg) {
            cartCouponMsg.textContent = `Válido para compras a partir de ${formatMoney(cupom.minValor)}.`;
            cartCouponMsg.style.color = "#d97706";
          }
          return;
        }
        appliedCoupon = code;
        localStorage.setItem(COUPON_KEY, code);
        if (cartCouponMsg) {
          cartCouponMsg.textContent = `Cupom ${code} (${cupom.descricao}) aplicado!`;
          cartCouponMsg.style.color = "#16a34a";
        }
        renderCartModal();
      });
    }

    if (btnCheckout) {
      btnCheckout.addEventListener("click", () => {
        if (cart.length === 0) return;
        if (!currentUser || !currentUser.email) {
          pendingCheckoutAfterLogin = true;
          cartModal.classList.remove("open");
          openAuthModal("Entre na sua conta ou crie um cadastro para finalizar a compra.");
          return;
        }
        finishOrder();
      });
    }

    // Tabs Login / Cadastro
    if (tabBtnLogin && tabBtnRegister && appLoginForm && appRegisterForm) {
      tabBtnLogin.addEventListener("click", () => {
        tabBtnLogin.classList.add("active");
        tabBtnRegister.classList.remove("active");
        appLoginForm.style.display = "flex";
        appRegisterForm.style.display = "none";
      });
      tabBtnRegister.addEventListener("click", () => {
        tabBtnRegister.classList.add("active");
        tabBtnLogin.classList.remove("active");
        appRegisterForm.style.display = "flex";
        appLoginForm.style.display = "none";
      });
    }

    function bindPasswordToggle(btnId, inputId) {
      const btn = typeof btnId === "string" ? document.getElementById(btnId) : btnId;
      if (!btn) return;
      btn.addEventListener("click", () => {
        const inp = document.getElementById(inputId);
        if (!inp) return;
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        const icon = btn.querySelector("i");
        if (icon) {
          icon.classList.toggle("fa-eye", !show);
          icon.classList.toggle("fa-eye-slash", show);
        }
      });
    }

    bindPasswordToggle(toggleLoginPass, "loginPassword");
    bindPasswordToggle("toggleRegPass", "regSenha");
    bindPasswordToggle("toggleRegConfirmPass", "regConfirmaSenha");

    const regSenhaInput = document.getElementById("regSenha");
    const regPassCounter = document.getElementById("regPassCounter");
    if (regSenhaInput && regPassCounter) {
      regSenhaInput.addEventListener("input", () => {
        const len = regSenhaInput.value.length;
        regPassCounter.textContent = `${len} / 20 caracteres (mínimo 6)`;
        regPassCounter.style.color = len >= 6 ? "#16a34a" : "#64748b";
      });
    }

    async function startAppSocialLogin(provider) {
      if (loginError) {
        loginError.textContent = `Abrindo login com ${provider}...`;
        loginError.style.color = "#475569";
      }
      const base = await resolveApiBase();
      const returnUrl = window.location.href.split("?")[0];
      const authUrl = `${base.replace(/\/$/, "")}/auth/${provider}?popup=1&returnTo=${encodeURIComponent(returnUrl)}`;
      const popup = window.open(authUrl, "mixSocialLogin", "width=520,height=640,resizable=yes,scrollbars=yes");
      if (!popup) {
        window.location.href = authUrl;
      }
    }

    window.addEventListener("message", (event) => {
      const msg = event && event.data;
      if (!msg || msg.type !== "MIX_SOCIAL_LOGIN" || !msg.payload) return;
      const d = msg.payload;
      if (d.social_error) {
        if (loginError) {
          loginError.textContent = d.social_error;
          loginError.style.color = "#ef4444";
        }
        return;
      }
      if (d.social_token) {
        saveUser({
          id: d.clienteId || null,
          token: d.social_token,
          nome: d.nome || "",
          sobrenome: d.sobrenome || "",
          email: d.email || ""
        });
        if (authModal) authModal.classList.remove("open");
        if (pendingCheckoutAfterLogin) {
          pendingCheckoutAfterLogin = false;
          finishOrder();
        }
      }
    });

    if (btnAppGoogle) btnAppGoogle.addEventListener("click", () => startAppSocialLogin("google"));
    if (btnAppFacebook) btnAppFacebook.addEventListener("click", () => startAppSocialLogin("facebook"));
    if (btnAppInstagram) btnAppInstagram.addEventListener("click", () => startAppSocialLogin("instagram"));

    // Submit Login
    if (appLoginForm) {
      appLoginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        loginError.textContent = "Conectando...";
        loginError.style.color = "#475569";

        const email = document.getElementById("loginEmail").value.trim();
        const senha = document.getElementById("loginPassword").value.trim();

        try {
          const base = await resolveApiBase();
          const res = await fetch(`${base.replace(/\/$/, "")}/login-cliente`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, senha })
          });
          const data = await res.json();

          if (res.ok && data.sucesso) {
            saveUser({
              id: data.id,
              token: data.token,
              nome: data.nome || "",
              sobrenome: data.sobrenome || "",
              email: data.email || email
            });
            loginError.textContent = "Login realizado!";
            loginError.style.color = "#16a34a";
            setTimeout(() => {
              authModal.classList.remove("open");
              if (pendingCheckoutAfterLogin) {
                pendingCheckoutAfterLogin = false;
                finishOrder();
              }
            }, 600);
          } else {
            loginError.textContent = data.mensagem || "E-mail ou senha inválidos.";
            loginError.style.color = "#ef4444";
          }
        } catch (_) {
          loginError.textContent = "Erro ao conectar ao servidor. Verifique o endereço no menu ☰.";
          loginError.style.color = "#ef4444";
        }
      });
    }

    // Máscaras e auto-preenchimento de CEP no cadastro do app
    const regTelEl = document.getElementById("regTelefone");
    const regCpfEl = document.getElementById("regCpf");
    const regCepEl = document.getElementById("regCep");
    if (regTelEl) {
      regTelEl.addEventListener("input", (e) => {
        const d = e.target.value.replace(/\D/g, "").slice(0, 11);
        if (d.length > 6) e.target.value = `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
        else if (d.length > 2) e.target.value = `(${d.slice(0, 2)}) ${d.slice(2)}`;
        else e.target.value = d;
      });
    }
    if (regCpfEl) {
      regCpfEl.addEventListener("input", (e) => {
        const d = e.target.value.replace(/\D/g, "").slice(0, 11);
        if (d.length > 9) e.target.value = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
        else if (d.length > 6) e.target.value = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
        else if (d.length > 3) e.target.value = `${d.slice(0, 3)}.${d.slice(3)}`;
        else e.target.value = d;
      });
    }
    if (regCepEl) {
      regCepEl.addEventListener("input", async (e) => {
        const d = e.target.value.replace(/\D/g, "").slice(0, 8);
        e.target.value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
        if (d.length === 8) {
          try {
            const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
            const v = await r.json();
            if (v && !v.erro) {
              if (document.getElementById("regRua") && v.logradouro) document.getElementById("regRua").value = v.logradouro;
              if (document.getElementById("regBairro") && v.bairro) document.getElementById("regBairro").value = v.bairro;
              if (document.getElementById("regCidade") && v.localidade) document.getElementById("regCidade").value = v.localidade;
              if (document.getElementById("regEstado") && v.uf) document.getElementById("regEstado").value = v.uf;
            }
          } catch (_) {}
        }
      });
    }

    // Submit Cadastro
    if (appRegisterForm) {
      appRegisterForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nome = document.getElementById("regNome").value.trim();
        const sobrenome = document.getElementById("regSobrenome").value.trim();
        const email = document.getElementById("regEmail").value.trim();
        const telefone = document.getElementById("regTelefone").value.trim();
        const cpf = (document.getElementById("regCpf")?.value || "").trim();
        const dataNascimento = (document.getElementById("regDataNascimento")?.value || "").trim();
        const cep = (document.getElementById("regCep")?.value || "").trim();
        const estado = (document.getElementById("regEstado")?.value || "").trim().toUpperCase();
        const rua = (document.getElementById("regRua")?.value || "").trim();
        const numero = (document.getElementById("regNumero")?.value || "").trim();
        const bairro = (document.getElementById("regBairro")?.value || "").trim();
        const cidade = (document.getElementById("regCidade")?.value || "").trim();
        const complemento = (document.getElementById("regComplemento")?.value || "").trim();
        const senha = document.getElementById("regSenha").value;
        const confirma = document.getElementById("regConfirmaSenha").value;

        if (senha.length < 6 || senha.length > 20) {
          registerError.textContent = "A senha deve ter entre 6 e 20 caracteres.";
          registerError.style.color = "#ef4444";
          return;
        }
        if (senha !== confirma) {
          registerError.textContent = "As senhas não coincidem.";
          registerError.style.color = "#ef4444";
          return;
        }

        registerError.textContent = "Salvando cadastro no banco da nuvem...";
        registerError.style.color = "#475569";

        try {
          const base = await resolveApiBase();
          const res = await fetch(`${base.replace(/\/$/, "")}/api/app/clientes/cadastro`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              nome, sobrenome, email, telefone, cpf, dataNascimento,
              cep, estado, rua, numero, bairro, cidade, complemento,
              senha, plataforma: "Android APK", versaoApp: typeof getEffectiveAppVersion === "function" ? getEffectiveAppVersion() : ""
            })
          });
          const data = await res.json();

          if (res.ok && data.sucesso) {
            registerError.textContent = "Conta criada e salva na tabela do app!";
            registerError.style.color = "#16a34a";

            let token = data.token || "";
            let clienteId = data.id || null;
            if (!token) {
              const loginRes = await fetch(`${base.replace(/\/$/, "")}/login-cliente`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, senha })
              });
              const loginData = await loginRes.json().catch(() => ({}));
              token = loginData.token || "";
              clienteId = loginData.id || clienteId;
            }

            const cliSalvo = data.cliente || {};
            saveUser({
              id: clienteId,
              token,
              nome: cliSalvo.nome || nome,
              sobrenome: cliSalvo.sobrenome || sobrenome,
              email: cliSalvo.email || email,
              telefone: cliSalvo.telefone || telefone,
              cpf: cliSalvo.cpf || cpf,
              cep: cliSalvo.cep || cep,
              rua: cliSalvo.rua || rua,
              numero: cliSalvo.numero || numero,
              bairro: cliSalvo.bairro || bairro,
              cidade: cliSalvo.cidade || cidade,
              estado: cliSalvo.estado || estado
            });

            setTimeout(() => {
              authModal.classList.remove("open");
              if (pendingCheckoutAfterLogin) {
                pendingCheckoutAfterLogin = false;
                finishOrder();
              }
            }, 600);
          } else {
            registerError.textContent = data.mensagem || "Não foi possível criar a conta.";
            registerError.style.color = "#ef4444";
          }
        } catch (_) {
          registerError.textContent = "Sem conexão com o servidor/banco. Configure o endereço do servidor no menu ☰.";
          registerError.style.color = "#ef4444";
        }
      });
    }

    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        saveUser(null);
        authModal.classList.remove("open");
      });
    }

    // Bottom Navigation
    document.querySelectorAll(".bottom-nav .nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tab;
        if (tab === "carrinho") {
          renderCartModal();
          cartModal.classList.add("open");
          return;
        }
        if (tab === "conta") {
          openAuthModal();
          return;
        }
        document.querySelectorAll(".bottom-nav .nav-item").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        onlyOffers = tab === "ofertas";
        renderProducts();
      });
    });

    window.addEventListener("online", () => {
      if (syncStatusText) syncStatusText.textContent = "Internet reconectada • Atualizando loja...";
      syncCatalog();
      checkSiteAppUpdate();
      if (chatHumanMode && chatModal && chatModal.classList.contains("open")) {
        fetchChatMessages();
      }
    });

    window.addEventListener("offline", () => {
      if (syncStatusText) syncStatusText.textContent = "Sem conexão com a internet • Exibindo catálogo salvo";
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        syncCatalog();
        checkSiteAppUpdate();
      }
    });
    setInterval(syncCatalog, 30000);
  }

  function handleAppOAuthReturn() {
    try {
      const p = new URLSearchParams(window.location.search);
      const err = p.get("social_error");
      if (err) {
        openAuthModal(err, "login");
        window.history.replaceState({}, "", window.location.pathname);
        return;
      }
      const token = p.get("social_token");
      if (token) {
        saveUser({
          id: p.get("clienteId") || null,
          token,
          nome: p.get("nome") || "",
          sobrenome: p.get("sobrenome") || "",
          email: p.get("email") || ""
        });
        window.history.replaceState({}, "", window.location.pathname);
        showUpdateNotification("Login social realizado com sucesso!", null, null, 3500);
      }
    } catch (_) {}
  }

  function init() {
    const effectiveVer = getEffectiveAppVersion();
    if (splashVersionEl) splashVersionEl.textContent = effectiveVer;
    if (appVersionBadge) appVersionBadge.textContent = effectiveVer;
    if (drawerVersion) drawerVersion.textContent = `MIX-PROMOÇÃO ${effectiveVer}`;

    loadUser();
    handleAppOAuthReturn();
    loadNotificationsHistory();
    loadCart();
    initEvents();

    if (btnNotifications && notificationsModal) {
      btnNotifications.addEventListener("click", () => {
        renderNotificationsModal();
        notificationsModal.classList.add("open");
        notificationsHistory.forEach((n) => { n.read = true; });
        saveNotificationsHistory();
      });
    }
    if (closeNotificationsModal && notificationsModal) {
      closeNotificationsModal.addEventListener("click", () => notificationsModal.classList.remove("open"));
      notificationsModal.addEventListener("click", (e) => {
        if (e.target === notificationsModal) notificationsModal.classList.remove("open");
      });
    }
    if (btnClearNotifications) {
      btnClearNotifications.addEventListener("click", () => {
        notificationsHistory = [];
        saveNotificationsHistory();
        renderNotificationsModal();
      });
    }
    requestAppNotificationPermission();

    let promoNotifIdx = 0;
    function schedulePromoNotifications() {
      if (!Array.isArray(allProducts) || allProducts.length === 0) return;
      const prod = allProducts[promoNotifIdx % allProducts.length];
      promoNotifIdx += 1;
      const pct = getDiscountPct(prod);
      const badge = pct > 0 ? `OFERTA -${pct}% OFF` : "DESTAQUE MIX-PROMOÇÃO";
      showPersonalizedPromoNotification(prod, badge);
    }

    setTimeout(schedulePromoNotifications, 18000);
    setInterval(schedulePromoNotifications, 300000);

    if (closeServerModal && serverModal) {
      closeServerModal.addEventListener("click", () => serverModal.classList.remove("open"));
      serverModal.addEventListener("click", (e) => {
        if (e.target === serverModal) serverModal.classList.remove("open");
      });
    }
    if (btnSaveServer) {
      btnSaveServer.addEventListener("click", async () => {
        const url = (serverUrlInput.value || "").trim().replace(/\/$/, "");
        if (!url) return;
        serverConfigMsg.textContent = "Testando conexão...";
        serverConfigMsg.style.color = "#475569";

        const status = await checkServerAndCloudDb(url);
        activeApiBase = url;
        localStorage.setItem(API_OVERRIDE_KEY, url);

        if (status && status.sucesso) {
          serverConfigMsg.textContent = status.bancoConectado
            ? "✅ Conectado ao servidor Node.js e Banco na Nuvem!"
            : "✅ Servidor Node.js conectado!";
          serverConfigMsg.style.color = "#16a34a";
          await syncCatalog();
          setTimeout(() => serverModal.classList.remove("open"), 700);
        } else {
          await syncCatalog();
          serverConfigMsg.textContent = "⚠️ Endereço salvo, mas o servidor não respondeu agora.";
          serverConfigMsg.style.color = "#d97706";
        }
      });
    }

    if (btnCloseUpdateToast && updateToast) {
      btnCloseUpdateToast.addEventListener("click", () => {
        updateToast.style.display = "none";
      });
    }

    const APP_COUPONS = [
      { code: "PROMO10", text: "🎟️ Cupom PROMO10: ganhe 10% OFF na compra!" },
      { code: "BEMVINDO", text: "🎟️ Cupom BEMVINDO: ganhe 10% OFF na compra!" },
      { code: "DROPSHOP10", text: "🎟️ Cupom DROPSHOP10: ganhe 10% OFF agora!" },
      { code: "DESCONTO5", text: "🎟️ Cupom DESCONTO5: ganhe 5% OFF na compra!" }
    ];
    let appCouponIdx = 0;

    function showAppCouponNotification() {
      const item = APP_COUPONS[appCouponIdx % APP_COUPONS.length];
      appCouponIdx += 1;
      showUpdateNotification(item.text, "Aplicar", "#apply-coupon:" + item.code, 9000);
      if (btnUpdateAction) {
        btnUpdateAction.onclick = () => {
          appliedCoupon = item.code;
          localStorage.setItem(COUPON_KEY, item.code);
          if (cartCouponInput) cartCouponInput.value = item.code;
          if (updateToast) updateToast.style.display = "none";
          if (syncStatusText) syncStatusText.textContent = `Cupom ${item.code} aplicado ao carrinho!`;
        };
      }
    }

    function showAppWelcomeCouponPopup() {
      // Exibe a campanha de boas-vindas apenas para clientes ainda não cadastrados/logados
      if (currentUser && currentUser.email) return;
      if (sessionStorage.getItem("mix_app_welcome_seen") === "1") return;
      if (document.getElementById("appWelcomeOverlay")) return;
      sessionStorage.setItem("mix_app_welcome_seen", "1");

      const overlay = document.createElement("div");
      overlay.id = "appWelcomeOverlay";
      overlay.style.cssText = [
        "position:fixed",
        "inset:0",
        "z-index:10050",
        "background:rgba(5,10,20,0.75)",
        "backdrop-filter:blur(6px)",
        "display:flex",
        "align-items:center",
        "justify-content:center",
        "padding:18px"
      ].join(";");

      const card = document.createElement("div");
      card.style.cssText = [
        "width:100%",
        "max-width:380px",
        "background:linear-gradient(145deg,#0f172a 0%,#1e1b4b 55%,#050a14 100%)",
        "color:#ffffff",
        "border-radius:22px",
        "padding:24px 20px",
        "border:1px solid rgba(16,185,129,0.5)",
        "box-shadow:0 24px 60px rgba(0,0,0,0.55)",
        "position:relative",
        "text-align:center"
      ].join(";");

      card.innerHTML = `
        <button id="appWelcomeClose" type="button" aria-label="Fechar" style="position:absolute;top:12px;right:12px;width:30px;height:30px;border-radius:50%;border:none;background:rgba(255,255,255,0.1);color:#cbd5e1;font-size:1.2rem;cursor:pointer;">&times;</button>
        <div style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:rgba(16,185,129,0.16);border:1px solid rgba(16,185,129,0.45);color:#34d399;font-size:0.74rem;font-weight:800;letter-spacing:0.06em;margin-bottom:10px;">
          🎁 CAMPANHA DE BOAS-VINDAS
        </div>
        <h2 style="font-size:clamp(1.05rem, 4.2vw, 1.3rem);font-weight:900;margin:0 0 8px;line-height:1.25;white-space:nowrap;">
          Ganhe <span style="color:#fbbf24;">10% OFF</span> no seu cadastro!
        </h2>
        <p style="font-size:0.86rem;color:#cbd5e1;margin:0 0 14px;line-height:1.45;">
          Ainda não tem conta? Cadastre-se agora pelo app e ganhe <strong>10% de desconto</strong> com o cupom abaixo:
        </p>
        <div style="background:rgba(245,158,11,0.12);border:2px dashed #f59e0b;border-radius:14px;padding:12px;margin-bottom:14px;">
          <div style="font-size:0.7rem;color:#fbbf24;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:2px;">Código de Boas-Vindas</div>
          <div style="font-size:1.5rem;font-weight:900;letter-spacing:0.12em;color:#ffffff;">BEMVINDO</div>
        </div>
        <button id="appWelcomeApply" type="button" style="width:100%;padding:12px;border:none;border-radius:12px;background:linear-gradient(135deg,#10b981,#059669);color:#ffffff;font-size:0.94rem;font-weight:800;cursor:pointer;">
          ✨ Cadastrar e Ganhar 10% OFF
        </button>
      `;

      overlay.appendChild(card);
      document.body.appendChild(overlay);

      const close = () => overlay.remove();
      card.querySelector("#appWelcomeClose").addEventListener("click", close);
      overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
      card.querySelector("#appWelcomeApply").addEventListener("click", () => {
        appliedCoupon = "BEMVINDO";
        localStorage.setItem(COUPON_KEY, "BEMVINDO");
        if (cartCouponInput) cartCouponInput.value = "BEMVINDO";
        if (syncStatusText) syncStatusText.textContent = "Cupom BEMVINDO (10% OFF) ativado no carrinho!";
        close();
        openAuthModal("Crie sua conta para aproveitar seus 10% OFF com o cupom BEMVINDO!", "register");
      });
    }

    setTimeout(showAppCouponNotification, 8000);
    setInterval(showAppCouponNotification, 300000);

    const minSplashTime = new Promise((resolve) => setTimeout(resolve, 1600));
    Promise.all([syncCatalog(), minSplashTime]).then(() => {
      if (splashEl) splashEl.classList.add("is-hidden");
      setTimeout(showAppWelcomeCouponPopup, 700);
      checkSiteAppUpdate();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
