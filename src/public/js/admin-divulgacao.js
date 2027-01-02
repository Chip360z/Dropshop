/**
 * MIX ADS - CENTRAL OFICIAL DE DIVULGAÇÃO & PUBLICIDADE
 * Exclusivo da MIX-PROMOÇÃO
 */

document.addEventListener("DOMContentLoaded", () => {
  // 1. Relógio ao Vivo no Topo
  const clockEl = document.getElementById("gadsLiveClock");
  function atualizarRelogio() {
    if (!clockEl) return;
    const now = new Date();
    clockEl.textContent = now.toLocaleDateString("pt-BR", {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  }
  atualizarRelogio();
  setInterval(atualizarRelogio, 1000);

  // 2. Elementos do Formulário
  const campNomeInput = document.getElementById("campNome");
  const campTipoBanner = document.getElementById("tipoBanner");
  const campTipoBusca = document.getElementById("tipoBusca");
  const campTituloInput = document.getElementById("campTitulo");
  const campSubtituloInput = document.getElementById("campSubtitulo");
  const campDescInput = document.getElementById("campDescricao");
  const campUrlInput = document.getElementById("campUrl");
  const campBadgeInput = document.getElementById("campBadge");
  const campKeywordsInput = document.getElementById("campKeywords");
  const campAlcanceRange = document.getElementById("campAlcance");
  const campAlcanceDisplay = document.getElementById("campAlcanceDisplay");
  const campImagemInput = document.getElementById("campImagem");
  const campPrecoInput = document.getElementById("campPreco");
  const formCampanha = document.getElementById("formMixAds");
  const btnGerarIA = document.getElementById("btnGerarIA");

  // Elementos de Integração com Produtos Cadastrados da Loja
  const selectProdutoLoja = document.getElementById("selectProdutoLoja");
  const selectProdutoPreview = document.getElementById("selectProdutoPreview");
  const badgeTotalProdutosLoja = document.getElementById("badgeTotalProdutosLoja");

  // Elementos do Preview 1: Banner da Vitrine Principal
  const pvBannerImg = document.getElementById("pvBannerImg");
  const pvBannerBadge = document.getElementById("pvBannerBadge");
  const pvBannerTitulo = document.getElementById("pvBannerTitulo");
  const pvBannerDesc = document.getElementById("pvBannerDesc");
  const pvBannerCta = document.getElementById("pvBannerCta");

  // Elementos do Preview 2: Produto Patrocinado na Busca da MixPromoção
  const pvBuscaQuery = document.getElementById("pvBuscaQuery");
  const pvBuscaThumb = document.getElementById("pvBuscaThumb");
  const pvBuscaBadge = document.getElementById("pvBuscaBadge");
  const pvBuscaTitulo = document.getElementById("pvBuscaTitulo");
  const pvBuscaDesc = document.getElementById("pvBuscaDesc");
  const pvBuscaPreco = document.getElementById("pvBuscaPreco");
  const pvBuscaCta = document.getElementById("pvBuscaCta");

  // Elementos do Preview 3: Anúncio na Pesquisa do Google
  const pvGoogleKeywords = document.getElementById("pvGoogleKeywords");
  const pvGoogleCaminho = document.getElementById("pvGoogleCaminho");
  const pvGoogleTitulo = document.getElementById("pvGoogleTitulo");
  const pvGoogleDesc = document.getElementById("pvGoogleDesc");

  // Links e Ferramentas de Divulgação
  const inputLinkDivulgacao = document.getElementById("inputLinkDivulgacao");
  const btnCopiarLink = document.getElementById("btnCopiarLink");

  // Tabs de Previews (Vitrine, Busca na Loja e Google)
  const tabBtnBanner = document.getElementById("tabBtnBanner");
  const tabBtnBusca = document.getElementById("tabBtnBusca");
  const tabBtnGoogle = document.getElementById("tabBtnGoogle");
  const previewBannerContainer = document.getElementById("previewBannerContainer");
  const previewBuscaContainer = document.getElementById("previewBuscaContainer");
  const previewGoogleContainer = document.getElementById("previewGoogleContainer");

  // 3. Atualização em Tempo Real dos Previews
  function sincronizarPreview() {
    const nome = campNomeInput?.value.trim() || "MixPromoção - Mega Ofertas";
    const titulo = campTituloInput?.value.trim() || "MixPromoção - Descontos Exclusivos";
    const subtitulo = campSubtituloInput?.value.trim() || "Frete Grátis para todo o Brasil";
    const desc = campDescInput?.value.trim() || "Encontre novidades, eletrônicos, relógios e utilidades com envio imediato e nota fiscal. Acesse agora!";
    const badge = campBadgeInput?.value.trim() || "DESTAQUE DA LOJA";
    const keywords = campKeywordsInput?.value.trim() || "compras online, eletrônicos, frete grátis";
    const url = campUrlInput?.value.trim() || "loja.html";
    const preco = campPrecoInput?.value.trim() || "R$ 119,90";
    const imagem = campImagemInput?.value.trim() || "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1200&q=80";

    // Preview 1: Banner da Vitrine Principal
    if (pvBannerBadge) pvBannerBadge.innerHTML = `<i class="fa-solid fa-fire"></i> ${escapeHtml(badge)}`;
    if (pvBannerTitulo) pvBannerTitulo.textContent = titulo;
    if (pvBannerDesc) pvBannerDesc.textContent = desc;
    if (pvBannerCta) pvBannerCta.href = url;
    if (pvBannerImg) {
      pvBannerImg.src = imagem;
      pvBannerImg.onerror = () => {
        pvBannerImg.src = "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1200&q=80";
      };
    }

    // Preview 2: Busca da Vitrine
    if (pvBuscaQuery) pvBuscaQuery.textContent = keywords.split(",")[0]?.trim() || keywords;
    if (pvBuscaBadge) pvBuscaBadge.textContent = badge;
    const tituloBuscaCompleto = (subtitulo && `${titulo} - ${subtitulo}`.length <= 48) ? `${titulo} - ${subtitulo}` : titulo;
    if (pvBuscaTitulo) pvBuscaTitulo.textContent = tituloBuscaCompleto;
    if (pvBuscaDesc) pvBuscaDesc.textContent = desc;
    if (pvBuscaPreco) pvBuscaPreco.textContent = preco;
    if (pvBuscaCta) pvBuscaCta.href = url;
    if (pvBuscaThumb) {
      pvBuscaThumb.src = imagem;
      pvBuscaThumb.onerror = () => {
        pvBuscaThumb.src = "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=400&q=80";
      };
    }

    // Preview 3: Busca no Google
    const slug = (nome || titulo)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    if (pvGoogleKeywords) pvGoogleKeywords.textContent = keywords.split(",")[0]?.trim() || "compras online";
    if (pvGoogleCaminho) pvGoogleCaminho.textContent = ` › ${slug || 'ofertas-da-semana'}`;
    if (pvGoogleTitulo) pvGoogleTitulo.textContent = `${titulo} | ${subtitulo || 'MIX-PROMOÇÃO'}`;
    if (pvGoogleDesc) pvGoogleDesc.textContent = desc;

    // Gerador de Link Rastreado com UTM
    if (inputLinkDivulgacao) {
      const baseOrigin = window.location.protocol.startsWith("http") ? window.location.origin : "https://mixpromocao.com";
      const targetPage = url.startsWith("http") ? url : `${baseOrigin}/${url.replace(/^\.?\//, '')}`;
      const separator = targetPage.includes("?") ? "&" : "?";
      inputLinkDivulgacao.value = `${targetPage}${separator}utm_source=google&utm_medium=cpc&utm_campaign=${encodeURIComponent(slug || 'mixads')}`;
    }

    // Contadores de caracteres
    const titleCount = document.getElementById("titleCharCount");
    if (titleCount && campTituloInput) {
      titleCount.textContent = `${campTituloInput.value.length}/35`;
    }
    const descCount = document.getElementById("descCharCount");
    if (descCount && campDescInput) {
      descCount.textContent = `${campDescInput.value.length}/120`;
    }
  }

  // Event Listeners dos Inputs
  [campNomeInput, campTituloInput, campSubtituloInput, campDescInput, campBadgeInput, campKeywordsInput, campUrlInput, campImagemInput, campPrecoInput].forEach(el => {
    if (el) el.addEventListener("input", sincronizarPreview);
  });

  // Slider de Alcance Interno
  if (campAlcanceRange && campAlcanceDisplay) {
    campAlcanceRange.addEventListener("input", (e) => {
      const val = parseInt(e.target.value, 10);
      const visualizacoes = (val * 400).toLocaleString('pt-BR');
      campAlcanceDisplay.textContent = `Até ${visualizacoes} exibições na vitrine`;
    });
  }

  // Alternador de Formato (Banner Vitrine vs Busca Patrocinada)
  let tipoCampanhaAtual = "banner";
  if (campTipoBanner && campTipoBusca) {
    campTipoBanner.addEventListener("click", () => {
      campTipoBanner.classList.add("active");
      campTipoBusca.classList.remove("active");
      tipoCampanhaAtual = "banner";
      alternarAbaPreview("banner");
    });
    campTipoBusca.addEventListener("click", () => {
      campTipoBusca.classList.add("active");
      campTipoBanner.classList.remove("active");
      tipoCampanhaAtual = "busca";
      alternarAbaPreview("busca");
    });
  }

  // Alternador de Abas de Preview (3 Modos)
  function alternarAbaPreview(tipo) {
    [tabBtnBanner, tabBtnBusca, tabBtnGoogle].forEach(btn => btn?.classList.remove("active"));
    if (previewBannerContainer) previewBannerContainer.style.display = "none";
    if (previewBuscaContainer) previewBuscaContainer.style.display = "none";
    if (previewGoogleContainer) previewGoogleContainer.style.display = "none";

    if (tipo === "banner") {
      tabBtnBanner?.classList.add("active");
      if (previewBannerContainer) previewBannerContainer.style.display = "block";
    } else if (tipo === "busca") {
      tabBtnBusca?.classList.add("active");
      if (previewBuscaContainer) previewBuscaContainer.style.display = "block";
    } else if (tipo === "google") {
      tabBtnGoogle?.classList.add("active");
      if (previewGoogleContainer) previewGoogleContainer.style.display = "block";
    }
  }

  if (tabBtnBanner) tabBtnBanner.addEventListener("click", () => alternarAbaPreview("banner"));
  if (tabBtnBusca) tabBtnBusca.addEventListener("click", () => alternarAbaPreview("busca"));
  if (tabBtnGoogle) tabBtnGoogle.addEventListener("click", () => alternarAbaPreview("google"));

  // Botão Copiar Link com Rastreamento
  if (btnCopiarLink) {
    btnCopiarLink.addEventListener("click", () => {
      const link = inputLinkDivulgacao?.value || "https://mixpromocao.com/loja.html";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(() => {
          mostrarToast("📋 Link de divulgação copiado para a área de transferência!");
        }).catch(() => {
          mostrarToast("📋 Link copiado com sucesso!");
        });
      } else {
        if (inputLinkDivulgacao) {
          inputLinkDivulgacao.select();
          document.execCommand("copy");
        }
        mostrarToast("📋 Link copiado com sucesso!");
      }
    });
  }

  // =========================================================================
  // 4. INTEGRAÇÃO COM PRODUTOS CADASTRADOS DA LOJA
  // =========================================================================
  let listaProdutosLoja = [];

  function normalizarProduto(p, idx) {
    if (!p) return null;
    const id = p.id || `prod_${idx + 1}`;
    const nome = (p.nome || p.name || p.titulo || `Produto ${idx + 1}`).trim();
    let precoAtual = p.precoAtual || p.preco_atual || p.preco || "R$ 99,90";
    if (typeof precoAtual === "number") {
      precoAtual = `R$ ${precoAtual.toFixed(2).replace(".", ",")}`;
    } else {
      precoAtual = String(precoAtual).trim();
      if (!precoAtual.startsWith("R$")) {
        precoAtual = `R$ ${precoAtual}`;
      }
    }
    const precoAntigo = p.precoAntigo || p.preco_antigo || "";
    const descricao = (p.descricao || p.description || p.detalhes || "Produto com procedência certificada e envio imediato pela MIX-PROMOÇÃO.").trim();
    const imagem = p.imagem || p.imagem_url || p.foto || p.img || "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=600&q=80";
    const categoria = (p.categoria || p.category || "Destaques").trim();
    const subcategoria = (p.subcategoria || "").trim();
    return { id, nome, precoAtual, precoAntigo, descricao, imagem, categoria, subcategoria };
  }

  async function inicializarProdutosLoja() {
    let prods = [];

    // 1. Tenta carregar do localStorage da loja
    try {
      const storageLoja = localStorage.getItem("loja") || localStorage.getItem("produtosLoja");
      if (storageLoja) {
        const parsed = JSON.parse(storageLoja);
        if (Array.isArray(parsed) && parsed.length > 0) {
          prods = parsed;
        }
      }
    } catch (e) {}

    // 2. Se vazio ou conectado a servidor, tenta buscar da API /api/produtos
    if (!prods || prods.length === 0) {
      try {
        const apiBase = (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") && window.location.port !== "3000" && window.location.port !== ""
          ? "http://localhost:3000"
          : "";
        const resp = await fetch(`${apiBase}/api/produtos`);
        if (resp.ok) {
          const dados = await resp.json();
          if (dados && Array.isArray(dados.produtos) && dados.produtos.length > 0) {
            prods = dados.produtos;
          } else if (Array.isArray(dados) && dados.length > 0) {
            prods = dados;
          }
        }
      } catch (e) {}
    }

    // 3. Catálogo Padrão MIX caso a loja não tenha produtos ainda
    if (!prods || prods.length === 0) {
      prods = [
        {
          id: "prod_fone_tws",
          nome: "Fone de Ouvido Bluetooth Sem Fio TWS Pro",
          precoAtual: "R$ 89,90",
          descricao: "Áudio HD de alta definição com cancelamento de ruído e estojo recarregável com display digital.",
          imagem: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80",
          categoria: "eletronicos"
        },
        {
          id: "prod_smartwatch_ultra",
          nome: "Smartwatch Relógio Inteligente Ultra Series",
          precoAtual: "R$ 149,90",
          descricao: "Monitor cardíaco, oxímetro, GPS integrado, notificações de mensagens e bateria de longa duração.",
          imagem: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80",
          categoria: "relogios"
        },
        {
          id: "prod_caixa_som",
          nome: "Caixa de Som Bluetooth Potente Resistente à Água",
          precoAtual: "R$ 119,90",
          descricao: "Som potente com graves profundos, iluminação LED RGB dinâmica e conexão ultra-rápida sem delay.",
          imagem: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=600&q=80",
          categoria: "audio"
        },
        {
          id: "prod_projetor_cinema",
          nome: "Mini Projetor Portátil Smart Cinema Full HD",
          precoAtual: "R$ 289,90",
          descricao: "Transforme qualquer parede em cinema com resolução 1080p, Wi-Fi integrado e espelhamento direto.",
          imagem: "https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=600&q=80",
          categoria: "eletronicos"
        },
        {
          id: "prod_suporte_articulado",
          nome: "Suporte Articulado 360° para Celular e Tablet",
          precoAtual: "R$ 49,90",
          descricao: "Base metálica ultra-resistente ideal para vídeos, estudo e trabalho com ajuste total de ângulo.",
          imagem: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=600&q=80",
          categoria: "acessorios"
        }
      ];
    }

    listaProdutosLoja = prods.map(normalizarProduto).filter(Boolean);

    // Preenche as opções nos dropdowns sem sobrescrever o preview padrão
    renderizarOpcoesDeProdutos();
  }

  function renderizarOpcoesDeProdutos() {
    if (badgeTotalProdutosLoja) {
      badgeTotalProdutosLoja.textContent = `${listaProdutosLoja.length} produtos cadastrados`;
    }

    const optionsHtml = listaProdutosLoja.map(p => {
      const precoTxt = p.precoAtual ? ` • ${p.precoAtual}` : "";
      return `<option value="${p.id}">${escapeHtml(p.nome)}${precoTxt}</option>`;
    }).join("");

    if (selectProdutoLoja) {
      selectProdutoLoja.innerHTML = `<option value="">-- Selecione um produto cadastrado na loja (${listaProdutosLoja.length}) --</option>` + optionsHtml;
    }

    if (selectProdutoPreview) {
      selectProdutoPreview.innerHTML = `<option value="">Escolher produto cadastrado em destaque...</option>` + optionsHtml;
    }
  }

  function aplicarProdutoNoFormulario(prod, exibirNotificacao = false) {
    if (!prod) return;

    // Higieniza descrição curta para nunca quebrar ou esticar o card
    let descCurta = String(prod.descricao || "")
      .replace(/[\n\r]+/g, " ")
      .replace(/[*#_~`[\]()-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (descCurta.length > 115) {
      descCurta = descCurta.slice(0, 112) + "...";
    }
    if (!descCurta) {
      descCurta = "Encontre novidades, eletrônicos, relógios e utilidades com envio imediato e nota fiscal. Acesse agora!";
    }

    const nomeCurto = prod.nome.length > 38 ? prod.nome.slice(0, 35) + "..." : prod.nome;

    if (campNomeInput) campNomeInput.value = `MixPromoção - ${nomeCurto}`;
    if (campTituloInput) campTituloInput.value = nomeCurto;
    if (campSubtituloInput) campSubtituloInput.value = "Frete Grátis para todo o Brasil";
    if (campDescInput) campDescInput.value = descCurta;
    if (campPrecoInput) campPrecoInput.value = prod.precoAtual || "R$ 119,90";
    if (campImagemInput) campImagemInput.value = prod.imagem || "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1200&q=80";
    if (campUrlInput) campUrlInput.value = `loja.html?produto=${encodeURIComponent(prod.id)}`;
    if (campKeywordsInput) {
      const cat = prod.categoria ? `, ${prod.categoria}` : "";
      campKeywordsInput.value = `${nomeCurto}${cat}, compras online, frete grátis`;
    }

    if (selectProdutoLoja) selectProdutoLoja.value = prod.id;
    if (selectProdutoPreview) selectProdutoPreview.value = prod.id;

    sincronizarPreview();

    if (exibirNotificacao) {
      mostrarToast(`📦 Produto "${nomeCurto}" selecionado!`);
    }
  }

  // Listeners dos seletores de produto
  if (selectProdutoLoja) {
    selectProdutoLoja.addEventListener("change", (e) => {
      const selectedId = e.target.value;
      if (!selectedId) return;
      const prod = listaProdutosLoja.find(p => String(p.id) === String(selectedId));
      if (prod) {
        aplicarProdutoNoFormulario(prod, true);
      }
    });
  }

  if (selectProdutoPreview) {
    selectProdutoPreview.addEventListener("change", (e) => {
      const selectedId = e.target.value;
      if (!selectedId) return;
      const prod = listaProdutosLoja.find(p => String(p.id) === String(selectedId));
      if (prod) {
        aplicarProdutoNoFormulario(prod, true);
      }
    });
  }

  // 5. Gerador de Anúncios com Inteligência Artificial
  const sugestoesIA = [
    {
      nome: "Super Queima de Estoque • Eletrônicos",
      tipo: "banner",
      badge: "QUEIMA DE ESTOQUE",
      titulo: "Mega Saldão MIX-PROMOÇÃO",
      subtitulo: "Descontos de até 70% com Envio Imediato",
      desc: "Smartwatches, fones bluetooth de última geração e acessórios selecionados com estoque nacional e nota fiscal.",
      keywords: "smartwatch, fone bluetooth, promoções da loja, queima de estoque",
      preco: "R$ 89,90",
      alcance: 60,
      imagem: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1200&q=80"
    },
    {
      nome: "Frete Grátis no Brasil Inteiro",
      tipo: "busca",
      badge: "FRETE GRÁTIS",
      titulo: "Frete Grátis em Toda a Loja",
      subtitulo: "Aproveite Hoje Sem Valor Mínimo",
      desc: "Compre produtos modernos e utilidades inovadoras com entrega rápida e rastreio direto no WhatsApp.",
      keywords: "compras online frete gratis, novidades do brasil, produtos importados",
      preco: "R$ 139,00",
      alcance: 80,
      imagem: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80"
    },
    {
      nome: "Lançamentos e Tendências da Semana",
      tipo: "banner",
      badge: "LANÇAMENTO EXCLUSIVO",
      titulo: "Novidades da MIX-PROMOÇÃO",
      subtitulo: "Tendências que acabaram de chegar na vitrine",
      desc: "Itens testados e aprovados para o seu dia a dia com preço justo e garantia total de 7 dias.",
      keywords: "tendências 2026, produtos virais, loja confiavel",
      preco: "R$ 69,90",
      alcance: 50,
      imagem: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80"
    }
  ];

  let indiceSugestao = 0;
  if (btnGerarIA) {
    btnGerarIA.addEventListener("click", () => {
      const s = sugestoesIA[indiceSugestao % sugestoesIA.length];
      indiceSugestao++;

      if (campNomeInput) campNomeInput.value = s.nome;
      if (campBadgeInput) campBadgeInput.value = s.badge;
      if (campTituloInput) campTituloInput.value = s.titulo;
      if (campSubtituloInput) campSubtituloInput.value = s.subtitulo;
      if (campDescInput) campDescInput.value = s.desc;
      if (campKeywordsInput) campKeywordsInput.value = s.keywords;
      if (campPrecoInput) campPrecoInput.value = s.preco;
      if (campImagemInput) campImagemInput.value = s.imagem;
      if (campAlcanceRange) {
        campAlcanceRange.value = s.alcance;
        campAlcanceRange.dispatchEvent(new Event("input"));
      }

      if (s.tipo === "banner") {
        campTipoBanner?.click();
      } else {
        campTipoBusca?.click();
      }

      sincronizarPreview();
      mostrarToast(`✨ Sugestão IA aplicada: "${s.nome}"`);
    });
  }

  // 6. Persistência de Campanhas (Local Storage)
  const STORAGE_KEY = "mix_ads_campanhas_v1";

  function carregarCampanhas() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) return JSON.parse(data);
    } catch (e) {}

    // Campanhas padrão da MIX-PROMOÇÃO
    return [
      {
        id: "camp_1",
        nome: "Banner Principal • Queima de Eletrônicos",
        tipo: "Banner Vitrine",
        status: "Ativo",
        alcance: "25.000 exibições",
        impressoes: 18450,
        cliques: 1420,
        conversoes: 114
      },
      {
        id: "camp_2",
        nome: "Destaque Patrocinado • Fone Bluetooth Sem Fio",
        tipo: "Busca na Loja",
        status: "Ativo",
        alcance: "35.000 exibições",
        impressoes: 24300,
        cliques: 1980,
        conversoes: 148
      },
      {
        id: "camp_3",
        nome: "Oferta Especial • Relógios e Smartwatches",
        tipo: "Busca na Loja",
        status: "Pausado",
        alcance: "15.000 exibições",
        impressoes: 5970,
        cliques: 440,
        conversoes: 50
      }
    ];
  }

  function salvarCampanhas(lista) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    } catch (e) {}
  }

  let campanhas = carregarCampanhas();

  function renderizarTabela() {
    const tbody = document.getElementById("tbodyCampanhas");
    if (!tbody) return;

    if (campanhas.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 25px; color:#64748b;">Nenhuma campanha ativa. Crie seu primeiro anúncio acima!</td></tr>`;
      return;
    }

    tbody.innerHTML = campanhas.map(c => {
      const statusClass = c.status === "Ativo" ? "status-ativo" : "status-pausado";
      const iconStatus = c.status === "Ativo" ? "fa-circle-check" : "fa-circle-pause";
      const iconFormato = c.tipo === "Banner Vitrine" ? "fa-image" : "fa-magnifying-glass";

      return `
        <tr>
          <td>
            <span class="status-chip ${statusClass}">
              <i class="fa-solid ${iconStatus}"></i> ${escapeHtml(c.status)}
            </span>
          </td>
          <td>
            <strong style="color: #1e293b;">${escapeHtml(c.nome)}</strong>
          </td>
          <td>
            <span style="display:inline-flex; align-items:center; gap:6px; font-size:0.85rem; color:#475569;">
              <i class="fa-solid ${iconFormato}" style="color:#0072ff;"></i> ${escapeHtml(c.tipo)}
            </span>
          </td>
          <td>${escapeHtml(c.alcance || "Vitrine Geral")}</td>
          <td><strong>${(c.impressoes || 0).toLocaleString("pt-BR")}</strong></td>
          <td style="color: #0072ff; font-weight: 700;">${(c.cliques || 0).toLocaleString("pt-BR")}</td>
          <td style="color: #10b981; font-weight: 700;">${(c.conversoes || 0).toLocaleString("pt-BR")}</td>
          <td>
            <div class="table-actions">
              <button class="btn-action-icon btn-toggle-status" data-id="${c.id}" title="${c.status === 'Ativo' ? 'Pausar' : 'Ativar'}">
                <i class="fa-solid ${c.status === 'Ativo' ? 'fa-pause' : 'fa-play'}"></i>
              </button>
              <button class="btn-action-icon delete btn-delete-camp" data-id="${c.id}" title="Excluir Campanha">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    // Eventos de clique nas ações da tabela
    tbody.querySelectorAll(".btn-toggle-status").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const camp = campanhas.find(item => item.id === id);
        if (camp) {
          camp.status = camp.status === "Ativo" ? "Pausado" : "Ativo";
          salvarCampanhas(campanhas);
          renderizarTabela();
          mostrarToast(`Campanha "${camp.nome}" ${camp.status.toLowerCase()} com sucesso!`);
        }
      });
    });

    tbody.querySelectorAll(".btn-delete-camp").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        if (confirm("Tem certeza que deseja excluir esta campanha de divulgação?")) {
          campanhas = campanhas.filter(item => item.id !== id);
          salvarCampanhas(campanhas);
          renderizarTabela();
          mostrarToast("Anúncio removido da vitrine!");
        }
      });
    });
  }

  // 7. Formulário Submit: Publica o Anúncio
  if (formCampanha) {
    formCampanha.addEventListener("submit", (e) => {
      e.preventDefault();

      const nome = campNomeInput?.value.trim() || "Nova Campanha MIX";
      const imagem = campImagemInput?.value.trim();
      const valAlcance = parseInt(campAlcanceRange?.value || "50", 10);
      const alcanceStr = `${(valAlcance * 400).toLocaleString('pt-BR')} exibições`;

      const novaCampanha = {
        id: "camp_" + Date.now(),
        nome: nome,
        tipo: tipoCampanhaAtual === "banner" ? "Banner Vitrine" : "Busca na Loja",
        status: "Ativo",
        alcance: alcanceStr,
        impressoes: 0,
        cliques: 0,
        conversoes: 0
      };

      // Se for Banner Vitrine, adiciona automaticamente à lista do carrossel da vitrine
      if (tipoCampanhaAtual === "banner" && imagem) {
        try {
          let manualBanners = JSON.parse(localStorage.getItem("manual_banners") || "[]");
          if (!Array.isArray(manualBanners)) manualBanners = [];
          if (!manualBanners.includes(imagem)) {
            manualBanners.unshift(imagem);
            localStorage.setItem("manual_banners", JSON.stringify(manualBanners));
          }
        } catch (err) {}
      }

      campanhas.unshift(novaCampanha);
      salvarCampanhas(campanhas);
      renderizarTabela();

      mostrarToast("🚀 Anúncio publicado e ativo na vitrine da MIX-PROMOÇÃO!");
      sincronizarPreview();
    });
  }

  // Toast Helper
  function mostrarToast(msg) {
    let toast = document.getElementById("gadsToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "gadsToast";
      toast.className = "gads-toast";
      document.body.appendChild(toast);
    }
    toast.innerHTML = `<i class="fa-solid fa-circle-check"></i> <span>${escapeHtml(msg)}</span>`;
    toast.classList.add("show");
    setTimeout(() => {
      toast.classList.remove("show");
    }, 3500);
  }

  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // Botão Sair no cabeçalho
  const btnExit = document.getElementById("btnExitHeader");
  if (btnExit) {
    btnExit.addEventListener("click", () => {
      if (confirm("Deseja sair do painel administrativo?")) {
        window.location.href = "login-funcionario.html";
      }
    });
  }

  // Inicialização
  inicializarProdutosLoja();
  sincronizarPreview();
  renderizarTabela();
});
