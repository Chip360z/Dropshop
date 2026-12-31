(function () {
  "use strict";

  const APP_VERSION = "V1.0.8";
  const CACHE_KEY = "mix_app_produtos_cache";
  const CART_KEY = "mix_app_carrinho";
  const API_OVERRIDE_KEY = "mix_app_api_url";

  // URLs padrão tentadas pelo app (para servidor local/emulador ou domínio em produção)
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

  const splashEl = document.getElementById("appSplash");
  const splashVersionEl = document.getElementById("splashVersion");
  const appVersionBadge = document.getElementById("appVersionBadge");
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
    syncStatusText.textContent = `Adicionado ao carrinho: ${product.nome}`;
  }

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

    productModalBody.innerHTML = `
      <img class="detail-img" src="${escapeHtml(p.imagem || placeholder)}" alt="${escapeHtml(p.nome)}" onerror="this.onerror=null;this.src='${placeholder}';" />
      <span class="product-sku">${escapeHtml(p.sku || "")}</span>
      <h2 style="font-size:1.15rem;margin:4px 0 8px;">${escapeHtml(p.nome)}</h2>
      ${old > curr ? `<div class="product-old-price">${formatMoney(old)}</div>` : ""}
      <div class="product-price" style="font-size:1.4rem;">${formatMoney(curr)}</div>
      <div class="product-pix" style="margin-bottom:8px;">12x de ${formatMoney(curr / 12)} s/ juros • ${formatMoney(pix)} no PIX</div>
      <p class="detail-desc">${escapeHtml(p.descricao || "Produto disponível na loja MIX-PROMOÇÃO.")}</p>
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
      if (syncStatusText) syncStatusText.textContent = `${allProducts.length} produto(s) sincronizado(s) às ${now}`;
    } else {
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        allProducts = cached ? JSON.parse(cached) : [];
      } catch (_) {
        allProducts = [];
      }
      if (syncStatusText) syncStatusText.textContent = "Modo offline • Exibindo último catálogo salvo";
    }

    renderCategories();
    renderProducts();
    if (btnSync) btnSync.classList.remove("is-spinning");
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

    if (closeProductModal) {
      closeProductModal.addEventListener("click", () => productModal.classList.remove("open"));
    }
    if (closeCartModal) {
      closeCartModal.addEventListener("click", () => cartModal.classList.remove("open"));
    }

    [productModal, cartModal].forEach((modal) => {
      if (!modal) return;
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.remove("open");
      });
    });

    if (btnCheckout) {
      btnCheckout.addEventListener("click", () => {
        if (cart.length === 0) return;
        alert("Pedido registrado! Em breve nossa equipe entrará em contato.");
        cart = [];
        saveCart();
        renderCartModal();
        cartModal.classList.remove("open");
      });
    }

    document.querySelectorAll(".bottom-nav .nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tab;
        if (tab === "carrinho") {
          renderCartModal();
          cartModal.classList.add("open");
          return;
        }
        if (tab === "atualizar") {
          syncCatalog();
          return;
        }
        document.querySelectorAll(".bottom-nav .nav-item").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        onlyOffers = tab === "ofertas";
        renderProducts();
      });
    });

    // Atualiza automaticamente quando o usuário volta para o app ou a cada 30s
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") syncCatalog();
    });
    setInterval(syncCatalog, 30000);
  }

  function init() {
    if (splashVersionEl) splashVersionEl.textContent = APP_VERSION;
    if (appVersionBadge) appVersionBadge.textContent = APP_VERSION;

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
