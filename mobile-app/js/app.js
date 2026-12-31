(function () {
  "use strict";

  const APP_VERSION = "V1.0.9";
  const CACHE_KEY = "mix_app_produtos_cache";
  const CART_KEY = "mix_app_carrinho";
  const API_OVERRIDE_KEY = "mix_app_api_url";
  const USER_KEY = "mix_app_cliente";

  const API_CANDIDATES = [
    localStorage.getItem(API_OVERRIDE_KEY),
    "https://dropshop-api.onrender.com",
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
  const btnRetrySync = document.getElementById("btnRetrySync");
  const btnOpenCart = document.getElementById("btnOpenCart");
  const cartBadge = document.getElementById("cartBadge");
  const productModal = document.getElementById("productModal");
  const productModalBody = document.getElementById("productModalBody");
  const closeProductModal = document.getElementById("closeProductModal");
  const cartModal = document.getElementById("cartModal");
  const cartItemsList = document.getElementById("cartItemsList");
  const cartTotalEl = document.getElementById("cartTotal");
  const closeCartModal = document.getElementById("closeCartModal");
  const btnCheckout = document.getElementById("btnCheckout");

  // Menu Drawer
  const btnMenuToggle = document.getElementById("btnMenuToggle");
  const drawerOverlay = document.getElementById("drawerOverlay");
  const btnCloseDrawer = document.getElementById("btnCloseDrawer");
  const drawerUserName = document.getElementById("drawerUserName");
  const drawerUserEmail = document.getElementById("drawerUserEmail");
  const btnDrawerLogout = document.getElementById("btnDrawerLogout");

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
    return p && (p.freteGratis === true || p.freteGratis === "true" || p.freteGratis === 1 || p.freteGratis === "1");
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
    if (btnDrawerLogout) btnDrawerLogout.style.display = logged ? "flex" : "none";
    if (navAccountLabel) navAccountLabel.textContent = logged ? (currentUser.nome || "Perfil") : "Entrar";

    if (profileView && authFormsView) {
      profileView.style.display = logged ? "block" : "none";
      authFormsView.style.display = logged ? "none" : "block";
    }
    if (profileName) profileName.textContent = fullName;
    if (profileEmail) profileEmail.textContent = logged ? currentUser.email : "";
  }

  function openAuthModal(noticeText) {
    if (!authModal) return;
    updateUserUI();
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
    } else {
      cart.push({
        id: product.id,
        nome: product.nome || "Produto",
        imagem: product.imagem || "",
        preco: parsePrice(product.precoAtual || product.preco_atual || product.preco),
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
      if (onlyOffers && getDiscountPct(p) <= 0) return false;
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
      const pct = getDiscountPct(p);
      const freeShip = hasFreeShipping(p);
      const sku = p.sku || `SKU-${String(p.id || "0001").padStart(4, "0")}`;
      const pix = curr * 0.9;

      const card = document.createElement("article");
      card.className = "product-card";
      card.innerHTML = `
        <div class="product-img-wrap">
          ${pct > 0 ? `<span class="badge-discount">-${pct}% OFF</span>` : ""}
          ${freeShip ? `<span class="badge-frete">Frete Grátis</span>` : ""}
          <img src="${escapeHtml(p.imagem || placeholder)}" alt="${escapeHtml(p.nome)}" loading="lazy" onerror="this.onerror=null;this.src='${placeholder}';" />
        </div>
        <div class="product-body">
          <span class="product-sku">${escapeHtml(sku)}</span>
          <h3 class="product-title">${escapeHtml(p.nome || "Produto")}</h3>
          ${old > curr ? `<span class="product-old-price">${formatMoney(old)}</span>` : ""}
          <div class="product-price">${formatMoney(curr)}</div>
          <div class="product-pix">${formatMoney(pix)} no PIX (10% OFF)</div>
          <div class="product-actions">
            <button class="btn-secondary btn-detail" type="button">Detalhes</button>
            <button class="btn-primary btn-add" type="button" style="flex:1;">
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

    productModalBody.innerHTML = `
      <img class="detail-img" src="${escapeHtml(p.imagem || placeholder)}" alt="${escapeHtml(p.nome)}" onerror="this.onerror=null;this.src='${placeholder}';" />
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
    `;

    productModalBody.querySelector("#modalAddBtn").addEventListener("click", () => {
      addToCart(p);
      productModal.classList.remove("open");
    });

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

    if (cart.length === 0) {
      cartItemsList.innerHTML = '<p style="text-align:center;color:#64748b;padding:24px 0;">Seu carrinho está vazio.</p>';
      cartTotalEl.textContent = "R$ 0,00";
      return;
    }

    let total = 0;
    const placeholder = "https://placehold.co/80x80?text=MIX";

    cart.forEach((item, idx) => {
      total += (item.preco || 0) * (item.qty || 1);
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = `
        <img src="${escapeHtml(item.imagem || placeholder)}" alt="${escapeHtml(item.nome)}" onerror="this.onerror=null;this.src='${placeholder}';" />
        <div class="cart-item-info">
          <div class="cart-item-title">${escapeHtml(item.nome)}</div>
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

    cartTotalEl.textContent = formatMoney(total);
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

  async function syncCatalog() {
    if (btnSync) btnSync.classList.add("is-spinning");
    if (syncStatusText) syncStatusText.textContent = "Atualizando produtos da loja...";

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

    if (fetched !== null) {
      allProducts = fetched;
      localStorage.setItem(CACHE_KEY, JSON.stringify(allProducts));
      const now = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      if (syncStatusText) syncStatusText.textContent = `${allProducts.length} produto(s) do site sincronizado(s) às ${now}`;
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
    if (btnSync) btnSync.classList.remove("is-spinning");
  }

  function finishOrder() {
    const clienteNome = [currentUser.nome, currentUser.sobrenome].filter(Boolean).join(" ") || currentUser.email;
    alert(`Pedido registrado para ${clienteNome}! Em breve nossa equipe entrará em contato.`);
    cart = [];
    saveCart();
    renderCartModal();
    cartModal.classList.remove("open");
  }

  function initEvents() {
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value || "";
        renderProducts();
      });
    }

    if (btnSync) btnSync.addEventListener("click", syncCatalog);
    if (btnRetrySync) btnRetrySync.addEventListener("click", syncCatalog);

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
          } else if (action === "conta") {
            openAuthModal();
          } else if (action === "carrinho") {
            renderCartModal();
            cartModal.classList.add("open");
          } else if (action === "atualizar") {
            syncCatalog();
          } else if (action === "servidor") {
            const atual = activeApiBase || "http://192.168.0.100:3000";
            const novaUrl = prompt("Informe o endereço do servidor da loja (ex: https://seusite.com ou http://192.168.x.x:3000):", atual);
            if (novaUrl && novaUrl.trim()) {
              activeApiBase = novaUrl.trim().replace(/\/$/, "");
              localStorage.setItem(API_OVERRIDE_KEY, activeApiBase);
              syncCatalog();
            }
          } else if (action === "sair") {
            saveUser(null);
          }
        });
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

    // Checkout exige login do cliente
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

    if (toggleLoginPass) {
      toggleLoginPass.addEventListener("click", () => {
        const inp = document.getElementById("loginPassword");
        if (!inp) return;
        inp.type = inp.type === "password" ? "text" : "password";
      });
    }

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

    // Submit Cadastro
    if (appRegisterForm) {
      appRegisterForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nome = document.getElementById("regNome").value.trim();
        const sobrenome = document.getElementById("regSobrenome").value.trim();
        const email = document.getElementById("regEmail").value.trim();
        const telefone = document.getElementById("regTelefone").value.trim();
        const senha = document.getElementById("regSenha").value;
        const confirma = document.getElementById("regConfirmaSenha").value;

        if (senha !== confirma) {
          registerError.textContent = "As senhas não coincidem.";
          registerError.style.color = "#ef4444";
          return;
        }

        registerError.textContent = "Criando conta...";
        registerError.style.color = "#475569";

        try {
          const base = await resolveApiBase();
          const formData = new FormData();
          formData.append("nome", nome);
          formData.append("sobrenome", sobrenome);
          formData.append("email", email);
          formData.append("telefone", telefone);
          formData.append("senha", senha);

          const res = await fetch(`${base.replace(/\/$/, "")}/cliente/cadastro`, {
            method: "POST",
            body: formData
          });
          const data = await res.json();

          if (res.ok && data.sucesso) {
            registerError.textContent = "Conta criada! Entrando...";
            registerError.style.color = "#16a34a";

            // Faz login automático após cadastrar
            const loginRes = await fetch(`${base.replace(/\/$/, "")}/login-cliente`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email, senha })
            });
            const loginData = await loginRes.json().catch(() => ({}));

            saveUser({
              id: loginData.id || null,
              token: loginData.token || "",
              nome,
              sobrenome,
              email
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
          registerError.textContent = "Erro ao conectar ao servidor. Verifique o endereço no menu ☰.";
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

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") syncCatalog();
    });
    setInterval(syncCatalog, 30000);
  }

  function init() {
    if (splashVersionEl) splashVersionEl.textContent = APP_VERSION;
    if (appVersionBadge) appVersionBadge.textContent = APP_VERSION;
    if (drawerVersion) drawerVersion.textContent = `MIX-PROMOÇÃO ${APP_VERSION}`;

    loadUser();
    loadCart();
    initEvents();

    const minSplashTime = new Promise((resolve) => setTimeout(resolve, 1600));
    Promise.all([syncCatalog(), minSplashTime]).then(() => {
      if (splashEl) splashEl.classList.add("is-hidden");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
