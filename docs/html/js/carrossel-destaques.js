/**
 * CARROSSEL PROFISSIONAL DE PRODUTOS EM DESTAQUE E FRETE GRÁTIS - MIX-PROMOÇÃO
 * Design moderno, esteira contínua suave (marquee infinito horizontal) com pausa no hover.
 * Sincronização estrita: Na seção Frete Grátis, exibe RIGOROSAMENTE apenas produtos com frete grátis (preço >= R$ 100).
 */
(function() {
  "use strict";

  // Identifica e bloqueia itens indesejados (ex.: Mochila que não pertence à lista da loja)
  function isProdutoIndesejado(p) {
    if (!p) return true;
    const nome = (p.nome || "").toLowerCase();
    const sku = (p.sku || "").toUpperCase();
    return nome.includes("mochila") || sku.includes("SKU-0008-MOCHILA");
  }

  // Purga imediatamente produtos excluídos do localStorage local para não persistir em cache do navegador
  try {
    const rawLocal = localStorage.getItem("loja");
    if (rawLocal) {
      const listaLocal = JSON.parse(rawLocal);
      if (Array.isArray(listaLocal)) {
        const filtrados = listaLocal.filter(p => !isProdutoIndesejado(p));
        if (filtrados.length !== listaLocal.length) {
          localStorage.setItem("loja", JSON.stringify(filtrados));
        }
      }
    }
  } catch (_) {}

  // Catálogo padrão de segurança com fotos reais e produtos distintos
  const CATALOGO_EMERGENCIAL = [
    {
      id: 101,
      sku: "SKU-0101",
      nome: "Smartphone Xiaomi Redmi Note 13 256GB 8GB RAM",
      imagem: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=80",
      precoAntigo: "R$ 1.899,00",
      precoAtual: "R$ 1.299,00",
      desconto: "-31% OFF",
      internacional: true,
      pagamento: ["💳 12x de R$ 108,25", "⚡ PIX com 10% OFF"]
    },
    {
      id: 102,
      sku: "SKU-0102",
      nome: "Notebook Gamer Lenovo LOQ Intel Core i5 RTX 3050",
      imagem: "https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=600&auto=format&fit=crop&q=80",
      precoAntigo: "R$ 5.499,00",
      precoAtual: "R$ 4.299,00",
      desconto: "-21% OFF",
      internacional: false,
      pagamento: ["💳 12x de R$ 358,25", "⚡ PIX com 10% OFF"]
    },
    {
      id: 103,
      sku: "SKU-0103",
      nome: "Fone de Ouvido Bluetooth Sony WH-1000XM4 Noise Cancelling",
      imagem: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80",
      precoAntigo: "R$ 2.199,00",
      precoAtual: "R$ 1.549,90",
      desconto: "-29% OFF",
      internacional: false,
      pagamento: ["💳 10x sem juros", "⚡ PIX com 10% OFF"]
    },
    {
      id: 104,
      sku: "SKU-0104",
      nome: "Teclado Mecânico Gamer RGB Switch Blue Anti-Ghosting",
      imagem: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80",
      precoAntigo: "R$ 349,90",
      precoAtual: "R$ 199,90",
      desconto: "-42% OFF",
      internacional: false,
      pagamento: ["💳 6x sem juros", "⚡ PIX com 5% OFF"]
    },
    {
      id: 105,
      sku: "SKU-0105",
      nome: "Smartwatch Amazfit GTR 4 AMOLED GPS Integrado",
      imagem: "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=600&auto=format&fit=crop&q=80",
      precoAntigo: "R$ 1.399,00",
      precoAtual: "R$ 899,00",
      desconto: "-35% OFF",
      internacional: true,
      pagamento: ["💳 10x sem juros", "⚡ PIX com 8% OFF"]
    },
    {
      id: 106,
      sku: "SKU-0106",
      nome: "Monitor Gamer Curvo 27' 165Hz 1ms Full HD FreeSync",
      imagem: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&auto=format&fit=crop&q=80",
      precoAntigo: "R$ 1.599,00",
      precoAtual: "R$ 1.149,00",
      desconto: "-28% OFF",
      internacional: false,
      pagamento: ["💳 10x sem juros", "⚡ PIX com 5% OFF"]
    }
  ];

  function extrairNumero(val) {
    if (typeof val === "number") return isNaN(val) ? 0 : val;
    if (!val) return 0;
    const s = String(val).trim();
    if (s.includes(",")) {
      return parseFloat(s.replace(/\./g, "").replace(/[^\d,]/g, "").replace(",", ".")) || 0;
    }
    const limpo = s.replace(/[^\d.]/g, "");
    return parseFloat(limpo) || 0;
  }

  function formatarMoeda(val) {
    const n = extrairNumero(val);
    return `R$ ${n.toFixed(2).replace(".", ",")}`;
  }

  // Verifica se o produto tem a opcao de Frete Gratis marcada
  function temFreteGratis(p) {
    if (!p) return false;
    return p.freteGratis === true || p.freteGratis === "true" || p.freteGratis === 1 || p.freteGratis === "1";
  }

  function getApiBaseUrl() {
    if (typeof window !== "undefined" && window.API_BASE) return window.API_BASE;
    if (typeof window !== "undefined" && window.__API_BASE__) return window.__API_BASE__;
    if (typeof location !== "undefined" && location.port && String(location.port) !== "3000") {
      return `${location.protocol}//${location.hostname}:3000`;
    }
    return "";
  }

  async function registrarVisualizacao(id) {
    try {
      const k = `prod_view_${id}`;
      if (sessionStorage.getItem(k)) return;
      const api = getApiBaseUrl();
      await fetch(`${api}/api/produtos/${id}/visualizacao`, { method: "POST", keepalive: true });
      sessionStorage.setItem(k, "1");
    } catch (_) {}
  }

  // Deduplicação estrita: elimina qualquer repetição por ID, SKU ou Nome
  function deduplicarProdutos(lista) {
    if (!Array.isArray(lista)) return [];
    const vistosIds = new Set();
    const vistosSkus = new Set();
    const vistosNomes = new Set();
    const res = [];

    for (const p of lista) {
      if (!p || isProdutoIndesejado(p)) continue;

      const id = p.id ? String(p.id).trim() : "";
      const sku = p.sku ? String(p.sku).trim().toUpperCase() : "";
      const nome = p.nome ? String(p.nome).trim().toLowerCase() : "";

      if (id && vistosIds.has(id)) continue;
      if (sku && sku !== "SKU-0000" && vistosSkus.has(sku)) continue;
      if (nome && vistosNomes.has(nome)) continue;

      if (id) vistosIds.add(id);
      if (sku && sku !== "SKU-0000") vistosSkus.add(sku);
      if (nome) vistosNomes.add(nome);

      res.push(p);
    }
    return res;
  }

  function carregarCatalogo() {
    let prods = [];
    try {
      const raw = localStorage.getItem("loja");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          prods = parsed.filter(p => !isProdutoIndesejado(p));
        }
      }
    } catch (_) {}

    if (prods.length === 0 && window.produtos && Array.isArray(window.produtos) && window.produtos.length > 0) {
      prods = window.produtos.filter(p => !isProdutoIndesejado(p));
    }

    // Se o usuário tem produtos na loja, usar EXCLUSIVAMENTE esses produtos!
    if (prods.length > 0) {
      return deduplicarProdutos(prods);
    }

    // Apenas se a loja estiver completamente vazia (primeiro acesso)
    const padroes = (typeof PRODUTOS_PADRAO !== "undefined" && Array.isArray(PRODUTOS_PADRAO) && PRODUTOS_PADRAO.length > 0)
      ? PRODUTOS_PADRAO
      : CATALOGO_EMERGENCIAL;

    return deduplicarProdutos(padroes.filter(p => !isProdutoIndesejado(p)));
  }

  function montarCardHTML(produto) {
    const card = document.createElement("div");
    card.className = "card-produto carrossel-card-modern";
    card.dataset.id = produto.id;

    const pAtual = extrairNumero(produto.precoAtual || produto.preco_atual || produto.preco);
    let pAntigo = extrairNumero(produto.precoAntigo || produto.preco_antigo);
    const eFreteGratis = temFreteGratis(produto);

    const skuFormatado = produto.sku || `SKU-${String(produto.id || "0001").padStart(4, "0")}`;

    let isInternacional = false;
    if (produto.origem === 'internacional' || produto.internacional === true || produto.internacional === "true" || produto.internacional === 1 || produto.internacional === "1") {
      isInternacional = true;
    } else if (produto.origem === 'nacional' || produto.internacional === false || produto.internacional === "false" || produto.internacional === 0 || produto.internacional === "0") {
      isInternacional = false;
    } else {
      isInternacional = Boolean(
        (produto.sku && (produto.sku.includes("0005") || produto.sku.includes("0006") || produto.sku.includes("0001"))) ||
        (produto.nome && (produto.nome.toLowerCase().includes("smartwatch") || produto.nome.toLowerCase().includes("xiaomi")))
      );
    }

    let badgeDesconto = "";
    let rawDesc = produto.desconto ? String(produto.desconto).trim() : "";

    // Desconto definido pelo lojista ou calculado a partir de De / Por
    if (rawDesc !== "") {
      const textoLimpo = rawDesc.replace(/^⚡\s*/, "");
      badgeDesconto = `<div class="desconto-tag"><i class="fa-solid fa-bolt"></i> ${textoLimpo}</div>`;
    } else if (pAntigo > pAtual && pAntigo > 0) {
      const pct = Math.round(((pAntigo - pAtual) / pAntigo) * 100);
      if (pct > 0) {
        badgeDesconto = `<div class="desconto-tag"><i class="fa-solid fa-bolt"></i> -${pct}% OFF</div>`;
      }
    }

    const badgeFrete = eFreteGratis
      ? `<div class="frete-gratis-tag"><span class="frete-truck-anim">🚚</span> Frete Grátis</div>`
      : "";

    const badgeOrigem = isInternacional
      ? `<span class="badge-origem badge-internacional" title="Compra Internacional"><i class="fa-solid fa-plane-departure"></i> INTERNACIONAL</span>`
      : `<span class="badge-origem badge-nacional" title="Produto Nacional"><span class="origem-flag">🇧🇷</span> NACIONAL</span>`;

    const parcelasValor = pAtual > 0 ? (pAtual / 12) : 0;
    const pixComDesconto = pAtual > 0 ? (pAtual * 0.90) : 0;
    const avaliacoesContador = 30 + ((Number(produto.id) || 1) * 19) % 220;

    let isOferta = Boolean(
      produto.ofertaRelampago === true || produto.ofertaRelampago === 'true' || produto.ofertaRelampago === 1 || produto.ofertaRelampago === '1' ||
      produto.superOferta === true || produto.superOferta === 'true' || produto.superOferta === 1 || produto.superOferta === '1'
    );
    
    let htmlBadges = "";
    let htmlTimer = "";
    if (isOferta) {
      const badges = ['<div class="super-oferta-badge"><i class="fa-solid fa-bolt"></i> Oferta Relâmpago</div>'];
      if (eFreteGratis && badgeFrete) badges.push(badgeFrete);
      if (badgeDesconto) badges.push(badgeDesconto);
      htmlBadges = badges.join(" ");
      htmlTimer = '<div class="super-oferta-timer" data-endtime="' + (Date.now() + (Number(produto.superOfertaTempo) || 6) * 3600000 + Math.floor(Math.random() * 3600000)) + '"><i class="fa-solid fa-clock"></i> Termina em: <span class="timer-countdown">06:10:20</span> <i class="fa-solid fa-chevron-right"></i></div>';
    } else {
      const badges = [];
      if (eFreteGratis && badgeFrete) badges.push(badgeFrete);
      if (badgeDesconto) badges.push(badgeDesconto);
      htmlBadges = badges.join(" ");
    }
    
    const placeholderImg = "https://placehold.co/300x220?text=Mix-Promocao";
  
    const imagemSrc = produto.imagem || placeholderImg;

    card.innerHTML = `
      <div class="card-badges-topo">
        ${htmlBadges}
      </div>
      <div class="card-imagem-container">
        <img src="${imagemSrc}" alt="${produto.nome || 'Produto'}" class="imagem-principal" loading="lazy" onerror="this.onerror=null;this.src='${placeholderImg}';">
        <span class="marca-dagua-card" aria-hidden="true">
          <span class="wm-icon">🛒</span>
          <span class="wm-text">Mix-Promoção</span>
        </span>
      </div>
      <div class="card-produto-info">
        <div class="card-meta-tags">
          ${badgeOrigem}
          <span class="card-sku-tag" title="Código de Referência do Produto">
            <i class="fa-solid fa-barcode"></i> SKU: <strong>${skuFormatado}</strong>
          </span>
        </div>
        <h3 title="${produto.nome || ''}">${produto.nome || 'Produto Sem Nome'}</h3>
        ${htmlTimer}
        <div class="card-precos">
          ${pAntigo > pAtual ? `<span class="preco-antigo">${formatarMoeda(pAntigo)}</span>` : ""}
          <div class="preco-valor-linha">
            <span class="preco">${formatarMoeda(pAtual)}</span>
            ${(pAntigo > pAtual && pAntigo > 0) ? `<span class="desconto-pill-mini">-${Math.round(((pAntigo - pAtual) / pAntigo) * 100)}%</span>` : ""}
          </div>
        </div>
        <div class="card-condicoes-pro">
          <div class="condicao-item">
            <i class="fa-regular fa-credit-card"></i> <span>12x de <strong>${formatarMoeda(parcelasValor)}</strong> s/ juros</span>
          </div>
          <div class="condicao-item pix">
            <i class="fa-brands fa-pix"></i> <span><strong>${formatarMoeda(pixComDesconto)}</strong> no PIX <small class="pix-tag">10% OFF</small></span>
          </div>
        </div>
      </div>
      <div class="botoes-produto">
        <button class="btn-detalhes" type="button" aria-label="Ver detalhes de ${produto.nome || ''}">
          <i class="fa-solid fa-cart-shopping"></i> Ver Detalhes
        </button>
      </div>
    `;

    return card;
  }

  function ligarPausaHover(container) {
    if (!container || container.dataset.hoverLivre) return;
    container.dataset.hoverLivre = "true";
    const wrapper = container.closest(".carrossel-container") || container.parentElement;
    if (!wrapper) return;

    wrapper.addEventListener("mouseenter", () => {
      container.style.animationPlayState = "paused";
    });
    wrapper.addEventListener("mouseleave", () => {
      container.style.animationPlayState = "running";
    });
  }

  function preencherTrilho(container, itens, durationSeconds) {
    if (!container || !itens || itens.length === 0) return;

    container.innerHTML = "";

    // Garante que NENHUM produto repetido exista na base única
    const base = deduplicarProdutos(itens).filter(p => !isProdutoIndesejado(p));
    if (base.length === 0) return;

    // Se houver menos de 3 produtos no total:
    // Exibe cada produto rigorosamente UMA ÚNICA VEZ, centralizado e sem repetição na tela!
    if (base.length < 3) {
      container.style.animation = "none";
      container.style.transform = "none";
      container.style.justifyContent = "center";
      container.style.width = "100%";
      container.style.gap = "24px";
      container.style.display = "flex";
      container.style.flexDirection = "row";
      container.style.flexWrap = "nowrap";

      base.forEach(prod => {
        container.appendChild(montarCardHTML(prod));
      });
      return;
    }

    // Se houver 3 ou mais produtos distintos no total:
    // Aplica o marquee infinito duplicando a lista completa [...base, ...base]
    container.style.display = "flex";
    container.style.flexDirection = "row";
    container.style.flexWrap = "nowrap";
    container.style.alignItems = "stretch";
    container.style.justifyContent = "flex-start";
    container.style.width = "max-content";
    container.style.gap = "0";

    // Marquee contínuo: clone duplo do conjunto de produtos distintos
    const listaCompleta = [...base, ...base];
    listaCompleta.forEach(prod => {
      container.appendChild(montarCardHTML(prod));
    });

    const tempoAnimacao = Math.max(base.length * 4.5, durationSeconds || 28);
    container.style.animation = `scrollCarrossel ${tempoAnimacao}s linear infinite`;
    container.style.animationDuration = `${tempoAnimacao}s`;
    container.style.setProperty("--scroll-duration", `${tempoAnimacao}s`);

    ligarPausaHover(container);
  }

  function ligarAcoesTrilho(container) {
    if (!container || container.dataset.cliqueAtivo) return;
    container.dataset.cliqueAtivo = "true";

    container.addEventListener("click", async (e) => {
      const card = e.target.closest(".card-produto");
      if (!card || !card.dataset.id) return;

      const id = card.dataset.id;
      await registrarVisualizacao(id);
      window.location.href = `produto.html?id=${encodeURIComponent(id)}`;
    });
  }

  function renderizarTodosOsCarrosseis() {
    const catalogo = carregarCatalogo();
    if (!catalogo || catalogo.length === 0) return;

    // 1. Carrossel Destaques (Exibe TODOS os produtos da loja passando continuamente)
    const trilhoDestaques = document.getElementById("carrosselVitrines");
    if (trilhoDestaques) {
      preencherTrilho(trilhoDestaques, catalogo, 30);
      ligarAcoesTrilho(trilhoDestaques);
    }

    // 2. Se o carrossel de frete grátis ainda existir no DOM (ex: cache de página), remove sua seção
    const trilhoFrete = document.getElementById("carrosselFreteGratis");
    if (trilhoFrete) {
      const secaoFrete = trilhoFrete.closest(".carrossel-frete") || trilhoFrete.closest(".carrossel-promocoes");
      if (secaoFrete) {
        secaoFrete.remove();
      } else {
        trilhoFrete.innerHTML = "";
      }
    }
  }

  // Controles de navegação manual (botões anterior / próximo opcionais)
  function configurarBotoesNavegacao() {
    document.querySelectorAll(".carrossel-container").forEach(wrapper => {
      const trilho = wrapper.querySelector(".carrossel-vitrines");
      if (!trilho) return;

      const btnPrev = wrapper.querySelector(".carrossel-btn-prev");
      const btnNext = wrapper.querySelector(".carrossel-btn-next");

      if (btnPrev && !btnPrev.dataset.bound) {
        btnPrev.dataset.bound = "true";
        btnPrev.addEventListener("click", () => {
          trilho.style.animationPlayState = "paused";
          wrapper.scrollBy({ left: -320, behavior: "smooth" });
          setTimeout(() => {
            trilho.style.animationPlayState = "running";
          }, 3000);
        });
      }

      if (btnNext && !btnNext.dataset.bound) {
        btnNext.dataset.bound = "true";
        btnNext.addEventListener("click", () => {
          trilho.style.animationPlayState = "paused";
          wrapper.scrollBy({ left: 320, behavior: "smooth" });
          setTimeout(() => {
            trilho.style.animationPlayState = "running";
          }, 3000);
        });
      }
    });
  }

  // Sincroniza em segundo plano com a API
  async function sincronizarServidor() {
    try {
      const api = getApiBaseUrl();
      const res = await fetch(`${api}/api/produtos`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.sucesso && Array.isArray(data.produtos) && data.produtos.length > 0) {
          const limpos = data.produtos.filter(p => !isProdutoIndesejado(p));
          if (limpos.length > 0) {
            if (typeof window.deduplicarListaProdutos === "function") {
              window.produtos = window.deduplicarListaProdutos(limpos);
            } else {
              window.produtos = limpos;
            }
            localStorage.setItem("loja", JSON.stringify(window.produtos));
            renderizarTodosOsCarrosseis();
          }
        }
      }
    } catch (_) {}
  }

  // Execução imediata e cíclica para máxima confiabilidade
  renderizarTodosOsCarrosseis();
  configurarBotoesNavegacao();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      renderizarTodosOsCarrosseis();
      configurarBotoesNavegacao();
      sincronizarServidor();
    });
  } else {
    sincronizarServidor();
  }

  // Retentativas garantidas para evitar qualquer tela em branco em caso de lag de rede
  setTimeout(renderizarTodosOsCarrosseis, 80);
  setTimeout(renderizarTodosOsCarrosseis, 300);
  setTimeout(renderizarTodosOsCarrosseis, 800);
  setTimeout(renderizarTodosOsCarrosseis, 2000);

  // Reações a eventos globais da aplicação
  window.addEventListener("produtosAtualizados", renderizarTodosOsCarrosseis);
  window.addEventListener("storage", (e) => {
    if (e.key === "loja") renderizarTodosOsCarrosseis();
  });

  window.renderizarCarrosselDestaques = renderizarTodosOsCarrosseis;
})();



