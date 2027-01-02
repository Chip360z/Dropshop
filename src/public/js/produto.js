/**
 * Página de detalhes do produto.
 * Carrega os dados do produto cadastrado (localStorage ou API),
 * monta o carrossel moderno com miniaturas verticais à esquerda,
 * suporte a vídeos, zoom, swipe mobile e múltiplos formatos de produtos cadastrados.
 */
function inicializarPaginaProduto() {
  let produtoAtual = null;

  async function registrarVisualizacaoProduto(id) {
    try {
      const chave = `produto_visualizado_${id}`;
      if (sessionStorage.getItem(chave)) return;

      const base = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
        ? `${window.location.protocol}//${window.location.hostname}:3000`
        : window.location.origin;

      const response = await fetch(`${base}/api/produtos/${id}/visualizacao`, {
        method: "POST"
      });

      if (response.ok) {
        sessionStorage.setItem(chave, "1");
      }
    } catch (error) {
      // Silencioso em caso de erro na contagem
    }
  }

  // 🔹 Normaliza campos de imagens extras de qualquer produto cadastrado
  function extrairImagensExtras(produto) {
    let extras = [];

    const raw = produto.imagensExtras ||
                produto.imagens_extras ||
                produto.imagens_extras_json ||
                produto.fotosExtras ||
                produto.fotos ||
                produto.imagens;

    if (Array.isArray(raw)) {
      extras = raw;
    } else if (typeof raw === "string" && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) extras = parsed;
        else extras = [raw];
      } catch (_) {
        // Pode ser lista separada por vírgula ou quebra de linha
        extras = raw.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
      }
    }

    // Filtra strings válidas
    return extras
      .map(s => typeof s === "string" ? s.trim() : (s?.url || s?.src || ""))
      .filter(url => url && url.length > 3 && !url.includes("undefined") && !url.includes("null"));
  }

  // 🔹 Busca produto no banco caso não esteja em cache no localStorage
  async function buscarProdutoBancoOuFallback(id) {
    try {
      const bases = [];
      const port = window.location.port;
      if (port && port !== '3000') bases.push('http://localhost:3000');
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') bases.push(window.location.origin);

      for (const base of bases) {
        try {
          const resp = await fetch(`${base}/api/produtos/${id}`, { cache: 'no-store' });
          if (resp.ok) {
            const data = await resp.json();
            if (data && (data.produto || data.sucesso)) {
              return data.produto || data;
            }
          }
        } catch (_) {}
      }

      // Tenta rota /api/produtos geral
      for (const base of bases) {
        try {
          const resp = await fetch(`${base}/api/produtos`, { cache: 'no-store' });
          if (resp.ok) {
            const data = await resp.json();
            const lista = Array.isArray(data) ? data : (data.produtos || []);
            const encontrado = lista.find(p => p.id == id || String(p.id) === String(id) || String(p._id) === String(id));
            if (encontrado) {
              // Atualiza cache local
              let lojaCache = JSON.parse(localStorage.getItem("loja") || "[]");
              const idx = lojaCache.findIndex(p => p.id == id || String(p.id) === String(id));
              if (idx >= 0) lojaCache[idx] = encontrado;
              else lojaCache.push(encontrado);
              localStorage.setItem("loja", JSON.stringify(lojaCache));
              return encontrado;
            }
          }
        } catch (_) {}
      }
    } catch (_) {}
    return null;
  }

  // 🔹 Carrega os dados do produto usando o parâmetro `id` da URL.
  async function carregarDadosProduto() {
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get("id");

    if (!idParam) {
      console.error("ID do produto não encontrado na URL");
      return;
    }

    const id = parseInt(idParam, 10) || idParam;

    const produtos = JSON.parse(localStorage.getItem("loja")) || [];
    let produto = produtos.find(p => p.id == id || String(p.id) === String(id) || String(p._id) === String(id));

    if (!produto) {
      const produtosLoja = JSON.parse(localStorage.getItem("produtosLoja")) || [];
      produto = produtosLoja.find(p => p.id == id || String(p.id) === String(id) || String(p._id) === String(id));
    }

    if (!produto) {
      produto = await buscarProdutoBancoOuFallback(id);
    }

    // 🔹 Fallback com catálogo padrão caso o banco ou o cache estejam vazios
    if (!produto) {
      const produtosPadrao = [
        {
          id: 1,
          nome: "Camiseta Streetwear Oversized",
          nomeDetalhes: "Camiseta Streetwear Oversized 100% Algodão Premium",
          precoAntigo: "R$ 149,90",
          precoAtual: "R$ 89,90",
          desconto: "-40% DESCONTO",
          categoria: "moda",
          subcategoria: "roupas-masculinas",
          imagem: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80",
          imagensExtras: [
            "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800&auto=format&fit=crop&q=80"
          ],
          descricao: "Camiseta streetwear premium confeccionada em algodão fio 30.1 penteado. Modelagem oversized com caimento perfeito, gola canelada e costura reforçada.",
          pagamento: ["💳 Cartão de crédito (até 12x)", "🏦 Boleto bancário", "📱 PIX com 10% OFF"]
        },
        {
          id: 2,
          nome: "Tênis Esportivo Running Ultra",
          nomeDetalhes: "Tênis Esportivo Running Ultra Amortecimento",
          precoAntigo: "R$ 399,90",
          precoAtual: "R$ 199,90",
          desconto: "-50% DESCONTO",
          categoria: "calcados",
          subcategoria: "sapatos-masculinos",
          imagem: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80",
          imagensExtras: [
            "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&auto=format&fit=crop&q=80"
          ],
          descricao: "Tênis esportivo de alta performance com tecnologia de amortecimento responsivo e tecido respirável para o máximo conforto nos treinos e dia a dia.",
          pagamento: ["💳 Cartão de crédito (até 12x)", "🏦 Boleto bancário", "📱 PIX com 10% OFF"]
        },
        {
          id: 3,
          nome: "Relógio Smartwatch Pro Series",
          nomeDetalhes: "Smartwatch Pro Series Resistente à Água com Monitor Cardíaco",
          precoAntigo: "R$ 499,90",
          precoAtual: "R$ 249,90",
          desconto: "-50% DESCONTO",
          categoria: "eletronicos",
          subcategoria: "relogios",
          imagem: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80",
          imagensExtras: [
            "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800&auto=format&fit=crop&q=80"
          ],
          descricao: "Smartwatch moderno com tela AMOLED, monitoramento de saúde 24h, notificações integradas, múltiplos modos esportivos e bateria de longa duração.",
          pagamento: ["💳 Cartão de crédito (até 12x)", "🏦 Boleto bancário", "📱 PIX com 10% OFF"]
        },
        {
          id: 4,
          nome: "Fone de Ouvido Bluetooth Noise Cancelling",
          nomeDetalhes: "Fone de Ouvido Sem Fio Bluetooth com Cancelamento Ativo de Ruído",
          precoAntigo: "R$ 475,75",
          precoAtual: "R$ 150,00",
          desconto: "-68% DESCONTO",
          categoria: "eletronicos",
          subcategoria: "acessorios",
          imagem: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80",
          imagensExtras: [
            "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&auto=format&fit=crop&q=80"
          ],
          descricao: "Fone de ouvido bluetooth com áudio de alta fidelidade, cancelamento ativo de ruído (ANC), microfone embutido para chamadas cristalinas e até 30 horas de autonomia de bateria.",
          pagamento: ["💳 Cartão de crédito (até 12x)", "🏦 Boleto bancário", "📱 PIX com 10% OFF"]
        }
      ];

      produto = produtosPadrao.find(p => p.id == id || String(p.id) === String(id));
      if (!produto && produtosPadrao.length > 0) {
        produto = {
          ...produtosPadrao[0],
          id: id,
          nome: `Produto #${id}`,
          nomeDetalhes: `Produto Exclusivo #${id} - Edição Especial`
        };
      }
    }

    if (!produto) {
      console.error("Produto não encontrado no sistema para o ID:", id);
      const tituloEl = document.getElementById("detalheTitulo");
      if (tituloEl) tituloEl.textContent = "Produto não encontrado";
      return;
    }

    produtoAtual = produto;
    registrarVisualizacaoProduto(id);

    // ── Preenche textos e preços ──
    const titulo = produto.nomeDetalhes || produto.nome || produto.nome_detalhes || "Produto";
    const precoAtual = produto.precoAtual || produto.preco_atual || produto.preco || "R$ 0,00";
    const precoAntigo = produto.precoAntigo || produto.preco_antigo || "";

    const elTitulo = document.getElementById("detalheTitulo");
    const elPrecoAtual = document.getElementById("detalhePreco");
    const elPrecoAntigo = document.getElementById("detalhePrecoAntigo");
    const elBreadcrumb = document.getElementById("breadcrumbProduto");
    const elDesconto = document.getElementById("detalheDesconto");
    const elFreteGratis = document.getElementById("badgeFreteGratisProduto");
    const elSku = document.getElementById("detalheSku");

    if (elSku) {
      const skuFormatado = produto.sku || `SKU-${String(produto.id || "0001").padStart(4, "0")}`;
      elSku.innerHTML = `<i class="fa-solid fa-barcode" style="color:#6366f1;"></i> SKU: ${skuFormatado}`;
      elSku.style.display = "inline-flex";
    }

    // ── Origem do Produto: Nacional vs Internacional ao lado do SKU ──
    const elOrigem = document.getElementById("detalheOrigem");
    let isInter = false;
    if (produto.origem === 'internacional' || produto.internacional === true || produto.internacional === "true" || produto.internacional === 1 || produto.internacional === "1") {
      isInter = true;
    } else if (produto.origem === 'nacional' || produto.internacional === false || produto.internacional === "false" || produto.internacional === 0 || produto.internacional === "0") {
      isInter = false;
    } else {
      isInter = Boolean(
        produto.id == 1 ||
        produto.id == 5 ||
        (produto.sku && (produto.sku.includes("0001") || produto.sku.includes("0005") || produto.sku.includes("0006"))) ||
        (produto.nome && (produto.nome.toLowerCase().includes("xiaomi") || produto.nome.toLowerCase().includes("smartwatch")))
      );
    }

    if (elOrigem) {
      if (isInter) {
        elOrigem.innerHTML = '<i class="fa-solid fa-plane-departure"></i> INTERNACIONAL';
        elOrigem.style.background = '#eff6ff';
        elOrigem.style.color = '#1e40af';
        elOrigem.style.border = '1px solid #bfdbfe';
        elOrigem.style.display = 'inline-flex';
      } else {
        elOrigem.innerHTML = '<span style="display:inline-flex;align-items:center;flex-shrink:0;"><svg width="18" height="12" viewBox="0 0 18 12" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:block;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,0.08);"><rect width="18" height="12" fill="#009c3b"/><polygon points="9,1.2 16.2,6 9,10.8 1.8,6" fill="#ffdf00"/><circle cx="9" cy="6" r="2.7" fill="#002776"/><path d="M6.4 5.5 Q9 4.5 11.6 6.2" stroke="#ffffff" stroke-width="0.65" fill="none"/></svg></span><span>NACIONAL</span>';
        elOrigem.style.background = '#f0fdf4';
        elOrigem.style.color = '#15803d';
        elOrigem.style.border = '1px solid #bbf7d0';
        elOrigem.style.display = 'inline-flex';
        elOrigem.style.alignItems = 'center';
        elOrigem.style.gap = '6px';
      }
    }

    if (typeof inicializarFreteProduto === "function") {
      inicializarFreteProduto(produto, isInter);
    }

    const elInternacional = document.getElementById("detalheInternacional");
    if (elInternacional) {
      elInternacional.style.display = "none";
    }

    if (elTitulo) {
      elTitulo.textContent = titulo;
      elTitulo.title = titulo;
    }
    if (elPrecoAtual) elPrecoAtual.textContent = precoAtual;

    // ── Oferta Relâmpago ──
    const isRelampago = Boolean(
      produto.ofertaRelampago === true || produto.ofertaRelampago === 'true' || produto.ofertaRelampago === 1 || produto.ofertaRelampago === '1' ||
      produto.superOferta === true || produto.superOferta === 'true' || produto.superOferta === 1 || produto.superOferta === '1'
    );
    const elRelampago = document.getElementById("detalheRelampago");
    if (elRelampago) {
      elRelampago.style.display = isRelampago ? "inline-flex" : "none";
    }

    if (isRelampago) {
      if (elPrecoAtual) {
        const oldTimer = elPrecoAtual.parentNode.parentNode.querySelector('.super-oferta-timer-produto');
        if (oldTimer) oldTimer.remove();
        
        const hOferta = Number(produto.superOfertaTempo || produto.ofertaRelampagoTempo || 6) || 6;
        const keyOferta = `mix_oferta_endtime_${produto.id || 'default'}`;
        let tempoEnd = 0;
        try {
          const saved = JSON.parse(localStorage.getItem(keyOferta) || 'null');
          if (saved && Number(saved.hours) === hOferta && Number(saved.endTime) > Date.now()) {
            tempoEnd = Number(saved.endTime);
          }
        } catch (_) {}
        if (!tempoEnd) {
          tempoEnd = Date.now() + hOferta * 3600000;
          try { localStorage.setItem(keyOferta, JSON.stringify({ hours: hOferta, endTime: tempoEnd })); } catch (_) {}
        }
        
        const timerDiv = document.createElement('div');
        timerDiv.className = 'super-oferta-timer super-oferta-timer-produto';
        timerDiv.setAttribute('data-endtime', tempoEnd);
        timerDiv.style.marginTop = '15px';
        timerDiv.style.marginBottom = '25px';
        timerDiv.style.display = 'inline-flex';
        timerDiv.style.background = 'transparent';
        timerDiv.style.border = 'none';
        timerDiv.style.boxShadow = 'none';
        timerDiv.style.padding = '0';
        timerDiv.style.color = '#111827';
        timerDiv.style.fontSize = '16px';
        timerDiv.style.fontWeight = '500';
        timerDiv.style.fontFamily = 'monospace';
        timerDiv.style.letterSpacing = '0.5px';
        timerDiv.style.alignItems = 'center';
        timerDiv.innerHTML = '<div style="background:#111827; color:#fff; border-radius:50%; width:20px; height:20px; display:flex; align-items:center; justify-content:center; margin-right:6px;"><i class="fa-solid fa-clock" style="font-size:11px;"></i></div> Termina em:<span class="timer-countdown" style="margin: 0 4px; font-weight: 700;">06:10:20</span> <i class="fa-solid fa-chevron-right" style="margin-left:2px; font-size:14px; font-weight:900;"></i>';
        
        elPrecoAtual.parentNode.parentNode.insertBefore(timerDiv, elPrecoAtual.parentNode.nextSibling);
      }
    } else {
      if (elPrecoAtual) {
        const oldTimer = elPrecoAtual.parentNode.parentNode.querySelector('.super-oferta-timer-produto');
        if (oldTimer) oldTimer.remove();
      }
    }

    if (elPrecoAntigo) {
      if (precoAntigo) {
        elPrecoAntigo.textContent = precoAntigo;
        elPrecoAntigo.style.display = "inline-block";
      } else {
        elPrecoAntigo.style.display = "none";
      }
    }
    if (elBreadcrumb) elBreadcrumb.textContent = titulo;

    // ── Extração do valor numérico do preço para frete e desconto ──
    function extrairPreco(valor) {
      if (typeof valor === "number") return valor;
      if (!valor) return 0;
      return parseFloat(String(valor).replace(/[^\d,]/g, "").replace(",", ".")) || 0;
    }

    const precoNum = extrairPreco(precoAtual);

    // ── Selo de Desconto: APENAS quando explicitamente configurado pelo usuário ──
    if (elDesconto) {
      let textoDesconto = "";
      let rawDesc = (produto.desconto || "").trim();

      if (rawDesc) {
        let limpo = rawDesc.replace(/^⚡\s*/, "").replace(/[\u{1F300}-\u{1FAFF}]/gu, "").trim();
        if (!/desconto/i.test(limpo) && !/off/i.test(limpo)) {
          if (!limpo.startsWith("-")) limpo = "-" + limpo;
          if (!limpo.includes("%")) limpo = limpo + "%";
          limpo = limpo + " DESCONTO";
        }
        textoDesconto = limpo.toUpperCase();
      } else if (precoAntigo) {
        const precoAntigoNum = extrairPreco(precoAntigo);
        if (precoAntigoNum > precoNum && precoAntigoNum > 0) {
          const perc = Math.round(((precoAntigoNum - precoNum) / precoAntigoNum) * 100);
          if (perc > 0) {
            textoDesconto = `-${perc}% DESCONTO`;
          }
        }
      }

      if (textoDesconto) {
        elDesconto.textContent = textoDesconto;
        elDesconto.style.display = "inline-flex";
      } else {
        elDesconto.style.display = "none";
      }
    }

    // ── Selo de Frete Grátis: APENAS se o lojista marcou a opção na edição ──
    const temFreteGratis = Boolean(
      produto.freteGratis === true || produto.freteGratis === "true" || produto.freteGratis === 1 || produto.freteGratis === "1"
    );
    if (elFreteGratis) {
      elFreteGratis.style.display = temFreteGratis ? "inline-flex" : "none";
    }
    const garantiaFrete = document.getElementById("garantiaFreteTexto");
    if (garantiaFrete) {
      garantiaFrete.textContent = temFreteGratis ? "Frete Grátis neste produto" : "Frete Seguro e Rastreado";
    }

    // ── Montagem do carrossel para qualquer produto cadastrado ──
    montarCarrosselProduto(produto);

    // ── Formas de pagamento ──
    const pagamentoList = document.getElementById("detalhePagamento");
    if (pagamentoList) {
      let pagamentos = produto.pagamento || produto.pagamento_json || [];
      if (typeof pagamentos === "string") {
        try { pagamentos = JSON.parse(pagamentos); } catch(_) { pagamentos = pagamentos.split("\n"); }
      }
      if (Array.isArray(pagamentos) && pagamentos.length > 0) {
        pagamentoList.innerHTML = pagamentos.filter(Boolean).map(p => `<li>${p}</li>`).join("");
      }
    }

    // ── Descrição ──
    const descricaoElement = document.getElementById("detalheDescricao");
    if (descricaoElement) {
      if (produto.descricao) {
        descricaoElement.innerHTML = produto.descricao;
      }
      if (isInter) {
        const cotacaoUsd = parseFloat(localStorage.getItem("cotacaoDolar")) || 5.50;
        const valorUsd = precoNum > 0 ? (precoNum / cotacaoUsd) : 0;
        const acimaDe50 = valorUsd > 50;
        const avisoImportacaoHtml = `
          <div style="margin-top:16px;padding:14px 16px;border-radius:12px;background:${acimaDe50 ? "rgba(245,158,11,0.12)" : "rgba(16,185,129,0.12)"};border:1px solid ${acimaDe50 ? "rgba(251,191,36,0.38)" : "rgba(52,211,153,0.35)"};color:#e2e8f0;font-size:0.88rem;line-height:1.5;">
            <div style="font-weight:800;color:${acimaDe50 ? "#fbbf24" : "#34d399"};margin-bottom:6px;display:flex;align-items:center;gap:7px;">
              <i class="fa-solid fa-plane-departure"></i> Informações de Importação (Remessa Conforme)
            </div>
            <div>
              Este produto possui envio internacional (valor estimado: <strong>US$ ${valorUsd.toFixed(2)}</strong>).<br>
              ${acimaDe50
                ? "• <strong>Acima de US$ 50,00:</strong> Incide <strong>Imposto de Importação federal de 60%</strong> (com dedução legal de US$ 20,00) + <strong>ICMS estadual de 17%</strong> calculados no carrinho."
                : "• <strong>Até US$ 50,00:</strong> Isento do imposto federal de importação (incide apenas <strong>ICMS estadual de 17%</strong> no carrinho). Caso o total do pedido ultrapasse US$ 50,00, a taxa federal será aplicada automaticamente."
              }<br>
              • <strong>Prazo de entrega estimado:</strong> 10 a 18 dias úteis (Packet Standard) ou 4 a 7 dias úteis (DHL Express).
            </div>
          </div>
        `;
        descricaoElement.insertAdjacentHTML("beforeend", avisoImportacaoHtml);
      }
    }

    // ── Seleção de pacotes/kits, cores e tamanhos (estilo Shopee/AliExpress) ──
    configurarKitsProduto(produto);
    configurarCoresProduto(produto);
    configurarTamanhosProduto(produto);
  }

  // 🔹 Monta o carrossel moderno (miniaturas na esquerda + imagem principal)
  function montarCarrosselProduto(produto) {
    const carrosselState = {
      index: 0,
      items: []
    };

    const imagemPrincipal = document.getElementById("imagemPrincipal");
    const videoPrincipal = document.getElementById("videoPrincipal");
    const mediaWrapper = document.getElementById("mediaWrapper");
    const carrosselPrincipal = document.querySelector(".carrossel-principal");
    const miniaturasCol = document.getElementById("miniaturasCol");
    const btnPrev = document.getElementById("btnPrev");
    const btnNext = document.getElementById("btnNext");

    if (!imagemPrincipal || !carrosselPrincipal) return;

    // Remove marcas d'água obsoletas soltas no DOM, se houver
    document.querySelectorAll(".carrossel-principal > .marca-dagua, .miniaturas .marca-dagua").forEach(el => el.remove());

    // Garante a marca d'água oficial "Mix-Promoção" no canto inferior direito
    if (mediaWrapper) {
      let marcaDagua = mediaWrapper.querySelector(".marca-dagua-produto");
      if (!marcaDagua) {
        marcaDagua = document.createElement("div");
        marcaDagua.className = "marca-dagua-produto";
        marcaDagua.id = "marcaDaguaProduto";
        marcaDagua.setAttribute("aria-hidden", "true");
        marcaDagua.innerHTML = `<span class="wm-icon">🛒</span> <span class="wm-text">Mix-Promoção</span>`;
        mediaWrapper.appendChild(marcaDagua);
      }
      marcaDagua.style.display = "inline-flex";
    }

    // 1) Imagem principal
    const imgPrincipalUrl = produto.imagem || produto.foto || produto.imagem_principal || "/images/sem-imagem.svg";
    carrosselState.items.push({ type: "img", src: imgPrincipalUrl });

    // 2) Imagens extras (sem duplicar a principal)
    const extras = extrairImagensExtras(produto);
    extras.forEach(imgSrc => {
      if (imgSrc && imgSrc !== imgPrincipalUrl && !carrosselState.items.some(i => i.src === imgSrc)) {
        carrosselState.items.push({ type: "img", src: imgSrc });
      }
    });

    // 3) Vídeo do produto (se houver)
    const videoUrl = produto.video || produto.video_url || produto.videoUrl;
    if (videoUrl && typeof videoUrl === "string" && videoUrl.trim().length > 3) {
      carrosselState.items.push({ type: "video", src: videoUrl.trim() });
    }

    const totalItens = carrosselState.items.length;

    // ── Cria / obtém o contador de slides ──
    let slideCounter = carrosselPrincipal.querySelector(".slide-counter");
    if (!slideCounter) {
      slideCounter = document.createElement("span");
      slideCounter.className = "slide-counter";
      mediaWrapper.appendChild(slideCounter);
    }

    // ── Cria / obtém o container de dots ──
    let dotsContainer = carrosselPrincipal.querySelector(".galeria-dots");
    if (!dotsContainer) {
      dotsContainer = document.createElement("div");
      dotsContainer.className = "galeria-dots";
      carrosselPrincipal.appendChild(dotsContainer);
    }

    const miniLateral = document.querySelector(".miniaturas-container-lateral");

    // ── Se tiver apenas 1 mídia: oculta miniaturas, dots, setas e contador ──
    if (totalItens <= 1) {
      if (miniaturasCol) miniaturasCol.style.display = "none";
      if (btnPrev) btnPrev.style.display = "none";
      if (btnNext) btnNext.style.display = "none";
      if (slideCounter) slideCounter.style.display = "none";
      if (dotsContainer) dotsContainer.style.display = "none";

      imagemPrincipal.src = carrosselState.items[0].src;
      imagemPrincipal.style.display = "block";
      if (videoPrincipal) videoPrincipal.style.display = "none";
      return;
    }

    // ── Se tiver 2 ou mais mídias: exibe todos os controles ──
    if (miniLateral) miniLateral.style.display = "flex";
    if (miniaturasCol) miniaturasCol.style.display = "flex";
    if (btnPrev) btnPrev.style.display = "flex";
    if (btnNext) btnNext.style.display = "flex";
    if (slideCounter) slideCounter.style.display = "block";
    if (dotsContainer) dotsContainer.style.display = "flex";

    // ── Renderiza as miniaturas na coluna lateral ──
    if (miniaturasCol) {
      miniaturasCol.innerHTML = "";
      carrosselState.items.forEach((item, index) => {
        const thumbItem = document.createElement("div");
        thumbItem.className = "thumb-item" + (index === 0 ? " active" : "");
        thumbItem.title = item.type === "video" ? "Vídeo do produto" : `Imagem ${index + 1}`;

        if (item.type === "video") {
          const vid = document.createElement("video");
          vid.src = item.src;
          vid.muted = true;
          vid.loop = true;
          vid.autoplay = true;
          vid.playsInline = true;
          vid.addEventListener("contextmenu", e => e.preventDefault());
          thumbItem.appendChild(vid);

          const badge = document.createElement("span");
          badge.className = "thumb-video-badge";
          badge.textContent = "▶ VÍDEO";
          thumbItem.appendChild(badge);
        } else {
          const img = document.createElement("img");
          img.src = item.src;
          img.alt = `Miniatura ${index + 1}`;
          img.draggable = false;
          img.addEventListener("contextmenu", e => e.preventDefault());
          img.addEventListener("dragstart", e => e.preventDefault());
          thumbItem.appendChild(img);
        }

        thumbItem.addEventListener("click", () => {
          if (carrosselState.index === index) return;
          const dir = index > carrosselState.index ? "forward" : "back";
          carrosselState.index = index;
          renderCarrossel(dir);
        });

        miniaturasCol.appendChild(thumbItem);
      });
    }

    // ── Renderiza as bolinhas indicadoras (dots) ──
    dotsContainer.innerHTML = "";
    carrosselState.items.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.className = "galeria-dot" + (i === 0 ? " active" : "");
      dot.setAttribute("aria-label", `Slide ${i + 1}`);
      dot.addEventListener("click", () => {
        if (carrosselState.index === i) return;
        const dir = i > carrosselState.index ? "forward" : "back";
        carrosselState.index = i;
        renderCarrossel(dir);
      });
      dotsContainer.appendChild(dot);
    });

    let slideTimer = null;

    // ── Função central de renderização com transição suave ──
    const renderCarrossel = (direction = "forward") => {
      const item = carrosselState.items[carrosselState.index];
      if (!item) return;

      if (slideTimer) clearTimeout(slideTimer);

      const animOut = direction === "forward" ? "slide-out-left" : "slide-out-right";
      const animIn  = direction === "forward" ? "slide-in-right" : "slide-in-left";

      imagemPrincipal.classList.remove("slide-out-left", "slide-in-right", "slide-out-right", "slide-in-left", "zoomed");

      if (item.type === "img") {
        imagemPrincipal.classList.add(animOut);
        slideTimer = setTimeout(() => {
          imagemPrincipal.src = item.src;
          imagemPrincipal.style.display = "block";
          if (videoPrincipal) {
            videoPrincipal.style.display = "none";
            if (typeof videoPrincipal.pause === "function") videoPrincipal.pause();
          }
          imagemPrincipal.classList.remove(animOut);
          imagemPrincipal.classList.add(animIn);
          setTimeout(() => imagemPrincipal.classList.remove(animIn), 240);
        }, 120);
      } else if (item.type === "video") {
        imagemPrincipal.style.display = "none";
        if (videoPrincipal) {
          videoPrincipal.style.display = "block";
          videoPrincipal.src = item.src;
          videoPrincipal.play().catch(() => {});
        }
      }

      // Atualiza estado ativo das miniaturas e faz scroll suave até a miniatura ativa
      if (miniaturasCol) {
        const thumbs = miniaturasCol.querySelectorAll(".thumb-item");
        thumbs.forEach((el, i) => {
          const isActive = i === carrosselState.index;
          el.classList.toggle("active", isActive);
          if (isActive) {
            el.scrollIntoView({ block: "nearest", behavior: "smooth" });
          }
        });
      }

      // Atualiza dots
      dotsContainer.querySelectorAll(".galeria-dot").forEach((d, i) => {
        d.classList.toggle("active", i === carrosselState.index);
      });

      // Atualiza contador textual
      if (slideCounter) {
        slideCounter.textContent = `${carrosselState.index + 1} / ${totalItens}`;
      }
    };

    // ── Botões Prev e Next ──
    if (btnPrev) {
      btnPrev.onclick = () => {
        carrosselState.index = (carrosselState.index - 1 + totalItens) % totalItens;
        renderCarrossel("back");
      };
    }
    if (btnNext) {
      btnNext.onclick = () => {
        carrosselState.index = (carrosselState.index + 1) % totalItens;
        renderCarrossel("forward");
      };
    }

    // ── Navegação por teclado (quando foco no carrossel) ──
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        carrosselState.index = (carrosselState.index - 1 + totalItens) % totalItens;
        renderCarrossel("back");
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        carrosselState.index = (carrosselState.index + 1) % totalItens;
        renderCarrossel("forward");
      }
    });

    // ── Swipe para Mobile ──
    let touchStartX = 0;
    let touchStartY = 0;
    mediaWrapper.addEventListener("touchstart", (e) => {
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    }, { passive: true });

    mediaWrapper.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
        if (dx < 0) {
          carrosselState.index = (carrosselState.index + 1) % totalItens;
          renderCarrossel("forward");
        } else {
          carrosselState.index = (carrosselState.index - 1 + totalItens) % totalItens;
          renderCarrossel("back");
        }
      }
    }, { passive: true });

    // ── Zoom na imagem principal ao clicar ──
    imagemPrincipal.style.cursor = "zoom-in";
    imagemPrincipal.onclick = () => {
      const isZoomed = imagemPrincipal.classList.toggle("zoomed");
      imagemPrincipal.style.cursor = isZoomed ? "zoom-out" : "zoom-in";
    };

    // Renderiza o primeiro slide inicialmente
    renderCarrossel("forward");
  }

  // ── Identificadores de categoria e tipo de produto ──
  function ehAcessorio(prod) {
    if (!prod) return false;
    const cat = (prod.categoria || "").toLowerCase();
    const sub = (prod.subcategoria || "").toLowerCase();
    const nome = (prod.nome || "").toLowerCase();

    if (cat === "acessorios" || cat === "acessórios") return true;
    if (sub.includes("acessorio") || sub.includes("acessórios") || sub.includes("relogio") || sub.includes("relogios") || sub.includes("oculos") || sub.includes("óculos") || sub.includes("bolsa") || sub.includes("carteira") || sub.includes("cinto") || sub.includes("joia") || sub.includes("bijuteria") || sub.includes("bone") || sub.includes("bonés") || sub.includes("chapeu") || sub.includes("chapéus") || sub.includes("lenco") || sub.includes("cachecol")) return true;
    if (nome.includes("óculos") || nome.includes("oculos") || nome.includes("smartwatch") || nome.includes("relógio") || nome.includes("relogio") || nome.includes("bolsa") || nome.includes("carteira") || nome.includes("cinto") || nome.includes("mochila") || nome.includes("fone") || nome.includes("pulseira") || nome.includes("colar") || nome.includes("brinco") || nome.includes("anel")) return true;
    return false;
  }

  function ehRoupa(prod) {
    if (!prod) return false;
    if (ehAcessorio(prod)) return false; // Acessórios NUNCA exibem tamanhos
    const cat = (prod.categoria || "").toLowerCase();
    const sub = (prod.subcategoria || "").toLowerCase();
    const nome = (prod.nome || "").toLowerCase();

    if (cat === "moda" || cat === "moda-infantil") {
      if (sub.includes("calcado") || sub.includes("calçado") || sub.includes("sapato") || sub.includes("tenis") || sub.includes("tênis") || sub.includes("sandalia") || sub.includes("chinelo") || sub.includes("bota")) return false;
      return true;
    }
    if (sub.includes("roupa") || sub.includes("camisa") || sub.includes("vestuario") || sub.includes("moda")) return true;
    if (nome.includes("camiseta") || nome.includes("camisa") || nome.includes("calça") || nome.includes("calca") || nome.includes("vestido") || nome.includes("bermuda") || nome.includes("short") || nome.includes("moletom") || nome.includes("jaqueta") || nome.includes("casaco") || nome.includes("blusa") || nome.includes("t-shirt") || nome.includes("polo") || nome.includes("regata") || nome.includes("cropped") || nome.includes("agasalho")) return true;
    return false;
  }

  function ehCalcado(prod) {
    if (!prod) return false;
    if (ehAcessorio(prod)) return false;
    const cat = (prod.categoria || "").toLowerCase();
    const sub = (prod.subcategoria || "").toLowerCase();
    const nome = (prod.nome || "").toLowerCase();

    if (cat === "calcados" || cat === "calçados") return true;
    if (sub.includes("calcado") || sub.includes("calçado") || sub.includes("sapato") || sub.includes("tenis") || sub.includes("tênis") || sub.includes("sandalia") || sub.includes("chinelo") || sub.includes("bota")) return true;
    if (nome.includes("tênis") || nome.includes("tenis") || nome.includes("sapato") || nome.includes("sandália") || nome.includes("sandalia") || nome.includes("chinelo") || nome.includes("bota") || nome.includes("sneaker")) return true;
    return false;
  }

  // 🔹 Configuração de seleção de Pacotes / Kits (Hardware, Informática, Combos)
  function configurarKitsProduto(produto) {
    const secaoKits = document.getElementById("secaoKits");
    const kitsGrid = document.getElementById("kitsGrid");
    const kitTexto = document.getElementById("kitSelecionadoTexto");
    const elPreco = document.getElementById("detalhePreco");
    const elPrecoAntigo = document.getElementById("detalhePrecoAntigo");

    if (!secaoKits || !kitsGrid) return;

    let listaKits = [];

    // Se o produto tiver kits definidos explicitamente
    if (Array.isArray(produto.kits) && produto.kits.length > 0) {
      listaKits = produto.kits;
    } else if (Array.isArray(produto.pacotes) && produto.pacotes.length > 0) {
      listaKits = produto.pacotes;
    } else {
      // Detecção inteligente por categoria/nome (Informática, Hardware, Placa-mãe, Kit, PC, etc.)
      const cat = (produto.categoria || "").toLowerCase();
      const sub = (produto.subcategoria || "").toLowerCase();
      const nome = (produto.nome || "").toLowerCase();
      const ehInformatica = cat.includes("informatica") || cat.includes("informática") || cat.includes("hardware") || cat.includes("computador") || cat.includes("eletronico") || cat.includes("eletrônico") ||
                            sub.includes("informatica") || sub.includes("hardware") || sub.includes("placa") ||
                            nome.includes("placa-mãe") || nome.includes("placa mae") || nome.includes("placa-mae") || nome.includes("kit") || nome.includes("xeon") || nome.includes("ryzen") || nome.includes("intel") || nome.includes("combo");

      if (ehInformatica) {
        const precoBase = extrairPreco(produto.precoAtual || produto.preco || 250);
        if (nome.includes("placa") || nome.includes("machinist") || nome.includes("huananzhi") || nome.includes("combo") || nome.includes("kit")) {
          listaKits = [
            { nome: "Placas-mãe", preco: precoBase, precoAntigo: precoBase * 1.5 },
            { nome: "Placa-mãe + cpu", preco: Math.round(precoBase * 1.65), precoAntigo: Math.round(precoBase * 1.65 * 1.4) },
            { nome: "Placa-mãe + cpu + ram", preco: Math.round(precoBase * 2.2), precoAntigo: Math.round(precoBase * 2.2 * 1.35) }
          ];
        } else {
          // Outros produtos de informática / tecnologia com opções de kit
          listaKits = [
            { nome: "Padrão (1 Unidade)", preco: precoBase, precoAntigo: precoBase * 1.4 },
            { nome: "Kit Combo Completo", preco: Math.round(precoBase * 1.7), precoAntigo: Math.round(precoBase * 1.7 * 1.3) }
          ];
        }
      }
    }

    if (listaKits.length === 0) {
      secaoKits.style.display = "none";
      window.kitSelecionado = null;
      return;
    }

    secaoKits.style.display = "flex";
    kitsGrid.innerHTML = "";

    const kitInicial = listaKits[0];
    window.kitSelecionado = kitInicial;
    if (kitTexto) kitTexto.textContent = kitInicial.nome;

    listaKits.forEach((kit, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-kit" + (idx === 0 ? " active" : "");
      btn.textContent = kit.nome;
      btn.setAttribute("aria-label", `Pacote ${kit.nome}`);

      btn.addEventListener("click", () => {
        kitsGrid.querySelectorAll(".btn-kit").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        window.kitSelecionado = kit;

        if (kitTexto) {
          kitTexto.textContent = kit.nome;
        }

        // Atualiza preço na tela em tempo real conforme o kit escolhido
        if (elPreco && kit.preco) {
          elPreco.textContent = formatarMoeda(kit.preco);
        }
        if (elPrecoAntigo && kit.precoAntigo) {
          elPrecoAntigo.textContent = formatarMoeda(kit.precoAntigo);
        }
      });

      kitsGrid.appendChild(btn);
    });
  }

  // 🔹 Monta o seletor visual de cores em miniaturas quadradas estilo Shopee/AliExpress
  function configurarCoresProduto(produto) {
    const secaoCores = document.getElementById("secaoCores");
    const coresGrid = document.getElementById("coresGrid");
    const corSelecionadaTexto = document.getElementById("corSelecionadaTexto");
    if (!secaoCores || !coresGrid) return;

    const listaVariantes = [];
    const imagemPrincipalOriginal = produto.imagem || "https://placehold.co/300x200?text=MIX+PROMOÇÃO";
    const extras = extrairImagensExtras(produto);

    let coresNomes = [];
    if (Array.isArray(produto.cores)) {
      coresNomes = produto.cores;
    } else if (typeof produto.cores === "string" && produto.cores.trim()) {
      try {
        coresNomes = JSON.parse(produto.cores);
      } catch (_) {
        coresNomes = produto.cores.split(",").map(c => c.trim()).filter(Boolean);
      }
    }

    const todasImagens = [imagemPrincipalOriginal, ...extras];

    if (todasImagens.length <= 1 && coresNomes.length > 1) {
      coresNomes.forEach((corNome, idx) => {
        listaVariantes.push({
          nome: corNome,
          imagem: imagemPrincipalOriginal,
          temFogo: idx === 1
        });
      });
    } else {
      todasImagens.forEach((imgUrl, idx) => {
        const nomeCor = coresNomes[idx] ? coresNomes[idx] : String(idx + 1);
        listaVariantes.push({
          nome: nomeCor,
          imagem: imgUrl,
          temFogo: idx === 1 // O segundo item com ícone 🔥 idêntico à imagem de referência
        });
      });
    }

    // Se o produto tiver apenas 1 imagem mas for roupa ou acessório, cria opções numeradas adicionais para demonstrar a paleta
    if (listaVariantes.length <= 1 && (ehRoupa(produto) || ehAcessorio(produto))) {
      listaVariantes.push(
        { nome: "2", imagem: imagemPrincipalOriginal, temFogo: true },
        { nome: "3", imagem: imagemPrincipalOriginal, temFogo: false },
        { nome: "4", imagem: imagemPrincipalOriginal, temFogo: false },
        { nome: "5", imagem: imagemPrincipalOriginal, temFogo: false },
        { nome: "6", imagem: imagemPrincipalOriginal, temFogo: false }
      );
    }

    if (listaVariantes.length === 0) {
      secaoCores.style.display = "none";
      return;
    }

    secaoCores.style.display = "flex";
    coresGrid.innerHTML = "";

    const corInicial = listaVariantes[0];
    window.corSelecionada = corInicial.nome;
    window.imagemSelecionada = corInicial.imagem;
    if (corSelecionadaTexto) {
      corSelecionadaTexto.textContent = corInicial.nome;
    }

    listaVariantes.forEach((variante, idx) => {
      const swatch = document.createElement("button");
      swatch.type = "button";
      swatch.className = "swatch-cor" + (idx === 0 ? " active" : "");
      swatch.setAttribute("aria-label", `Cor ${variante.nome}`);
      swatch.setAttribute("title", `Cor: ${variante.nome}`);

      const img = document.createElement("img");
      img.src = variante.imagem;
      img.alt = `Cor ${variante.nome}`;
      img.onerror = () => { img.src = "https://placehold.co/100x100?text=Cor+" + variante.nome; };
      swatch.appendChild(img);

      if (variante.temFogo) {
        const fireBadge = document.createElement("span");
        fireBadge.className = "badge-fogo";
        fireBadge.textContent = "🔥";
        fireBadge.title = "Mais vendido / Destaque";
        swatch.appendChild(fireBadge);
      }

      swatch.addEventListener("click", () => {
        coresGrid.querySelectorAll(".swatch-cor").forEach(s => s.classList.remove("active"));
        swatch.classList.add("active");

        window.corSelecionada = variante.nome;
        window.imagemSelecionada = variante.imagem;

        if (corSelecionadaTexto) {
          corSelecionadaTexto.textContent = variante.nome;
        }

        const elImgPrincipal = document.getElementById("imagemPrincipal");
        if (elImgPrincipal && variante.imagem) {
          elImgPrincipal.src = variante.imagem;
        }
      });

      coresGrid.appendChild(swatch);
    });
  }

  // 🔹 Configuração de seleção de tamanho com regra de negócio estrita:
  // - Para Roupas/Moda: mostra tamanhos completos (120, 100, 110... XXS a 6XL) com 100 pré-selecionado
  // - Para Acessórios: OCULTA COMPLETAMENTE a seção de tamanhos (apenas cores aparecem)
  function configurarTamanhosProduto(produto) {
    const secaoTamanho = document.getElementById("selecaoTamanho");
    const tamanhosGrid = document.getElementById("tamanhosGrid");
    const tamanhoTexto = document.getElementById("tamanhoSelecionadoTexto");
    if (!secaoTamanho || !tamanhosGrid) return;

    // Regra prioritária: ACESSÓRIOS NÃO TÊM TAMANHOS (Aparece apenas cores)
    if (ehAcessorio(produto)) {
      secaoTamanho.style.display = "none";
      window.tamanhoSelecionado = null;
      return;
    }

    // Se for Calçado (tênis/sapato)
    if (ehCalcado(produto)) {
      secaoTamanho.style.display = "flex";
      const tamanhosCalcados = ["34", "35", "36", "37", "38", "39", "40", "41", "42", "43", "44"];
      renderizarBotoesTamanho(tamanhosCalcados, "39");
      return;
    }

    // Se for Roupa (Moda / Camisetas / Calças / etc.)
    if (ehRoupa(produto)) {
      secaoTamanho.style.display = "flex";
      // Grade exata da imagem de referência do usuário:
      // 120, 100, 110, 130, 140, 150, 160, XXS, XS, S, M, L, XL, XXL, XXXL, 4XL, 5XL, 6XL
      let tamanhosRoupas = [
        "120", "100", "110", "130", "140", "150", "160", "XXS",
        "XS", "S", "M", "L", "XL", "XXL", "XXXL", "4XL",
        "5XL", "6XL"
      ];

      if (Array.isArray(produto.tamanhos) && produto.tamanhos.length > 0) {
        tamanhosRoupas = produto.tamanhos;
      } else if (typeof produto.tamanhos === "string" && produto.tamanhos.trim()) {
        tamanhosRoupas = produto.tamanhos.split(",").map(t => t.trim()).filter(Boolean);
      }

      // Pré-seleciona "100" idêntico à imagem de referência
      const tamanhoInicial = tamanhosRoupas.includes("100") ? "100" : tamanhosRoupas[0];
      renderizarBotoesTamanho(tamanhosRoupas, tamanhoInicial);
      return;
    }

    // Qualquer outro produto
    secaoTamanho.style.display = "none";
    window.tamanhoSelecionado = null;

    function renderizarBotoesTamanho(lista, ativoInicial) {
      tamanhosGrid.innerHTML = "";
      window.tamanhoSelecionado = ativoInicial;
      if (tamanhoTexto) {
        tamanhoTexto.textContent = ativoInicial;
      }

      lista.forEach(tam => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-tamanho" + (tam === ativoInicial ? " active" : "");
        btn.textContent = tam;
        btn.setAttribute("aria-label", `Tamanho ${tam}`);

        btn.addEventListener("click", () => {
          tamanhosGrid.querySelectorAll(".btn-tamanho").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          window.tamanhoSelecionado = tam;
          if (tamanhoTexto) {
            tamanhoTexto.textContent = tam;
          }
        });

        tamanhosGrid.appendChild(btn);
      });
    }
  }

  function inicializarFreteProduto(produto, isInter) {
    const cepInput = document.getElementById("produtoCepInput");
    const btnCalc = document.getElementById("btnCalcularFreteProduto");
    const resultadoEl = document.getElementById("produtoFreteResultado");
    const cepRow = document.getElementById("produtoCepInputRow");
    const origemTag = document.getElementById("produtoFreteOrigemTag");
    if (!resultadoEl) return;

    const isFreteGratis = Boolean(
      produto.freteGratis === true || produto.freteGratis === "true" || produto.freteGratis === 1 || produto.freteGratis === "1"
    );

    if (origemTag) {
      origemTag.textContent = isInter ? "Envio Internacional" : "Envio Nacional (Brasil)";
    }

    if (isFreteGratis) {
      if (cepRow) cepRow.style.display = "none";
      const prazoGratis = isInter ? "10 a 18 dias úteis" : "3 a 7 dias úteis";
      const tituloFreteGratis = isInter ? "✈️ Frete Grátis Internacional" : '<i class="fa-solid fa-truck-fast"></i> Frete Grátis';
      resultadoEl.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:rgba(16,185,129,0.14);border:1px solid rgba(52,211,153,0.35);">
          <div>
            <strong style="display:block;font-size:0.86rem;color:#6ee7b7;">${tituloFreteGratis}</strong>
            <span style="font-size:0.76rem;color:#cbd5e1;">Prazo estimado de chegada: <strong>${prazoGratis}</strong></span>
          </div>
          <span style="font-weight:800;font-size:0.8rem;color:#042f2e;background:#34d399;padding:4px 9px;border-radius:6px;">GRÁTIS</span>
        </div>
      `;
      return;
    }

    if (cepRow) cepRow.style.display = "flex";

    function formatarCep(v) {
      const limpo = String(v || "").replace(/\D/g, "").slice(0, 8);
      return limpo.length > 5 ? `${limpo.slice(0, 5)}-${limpo.slice(5)}` : limpo;
    }

    function calcularLocalPorCep(cepStr) {
      if (isInter) {
        return [
          { tipo: "INTER_STANDARD", nome: "Packet Standard Internacional", transportadora: "Postal Global / Receita Federal", preco: 29.90, prazo: "10 a 18 dias úteis" },
          { tipo: "INTER_EXPRESS", nome: "DHL Express Internacional", transportadora: "DHL Express", preco: 59.90, prazo: "4 a 7 dias úteis" }
        ];
      }
      const d = cepStr.replace(/\D/g, "").charAt(0);
      let pacPreco = 18.90, pacPrazo = "4 a 7 dias úteis";
      let sedexPreco = 32.90, sedexPrazo = "1 a 3 dias úteis";
      if (d === "0" || d === "1") { pacPreco = 14.90; pacPrazo = "2 a 4 dias úteis"; sedexPreco = 22.50; sedexPrazo = "1 a 2 dias úteis"; }
      else if (d === "2" || d === "3") { pacPreco = 18.90; pacPrazo = "3 a 5 dias úteis"; sedexPreco = 32.90; sedexPrazo = "1 a 2 dias úteis"; }
      else if (d === "8" || d === "9") { pacPreco = 22.90; pacPrazo = "4 a 6 dias úteis"; sedexPreco = 39.90; sedexPrazo = "2 a 3 dias úteis"; }
      else if (d === "7") { pacPreco = 24.90; pacPrazo = "4 a 7 dias úteis"; sedexPreco = 44.90; sedexPrazo = "2 a 3 dias úteis"; }
      else if (["4", "5", "6"].includes(d)) { pacPreco = 28.90; pacPrazo = "5 a 9 dias úteis"; sedexPreco = 54.90; sedexPrazo = "2 a 4 dias úteis"; }
      const jadlogPreco = Math.round((pacPreco + 4.00) * 100) / 100;
      const jadlogPrazo = (d === "0" || d === "1") ? "2 a 3 dias úteis" : "3 a 5 dias úteis";
      return [
        { tipo: "PAC", nome: "Correios PAC (Econômico)", transportadora: "Correios", preco: pacPreco, prazo: pacPrazo },
        { tipo: "JADLOG", nome: "Jadlog .Package (Transportadora)", transportadora: "Jadlog Express", preco: jadlogPreco, prazo: jadlogPrazo },
        { tipo: "SEDEX", nome: "Correios SEDEX (Expresso)", transportadora: "Correios", preco: sedexPreco, prazo: sedexPrazo }
      ];
    }

    function renderOpcoes(opcoes) {
      const tipoSalvo = localStorage.getItem("tipoFreteSelecionado");
      const ativa = opcoes.find(o => o.tipo === tipoSalvo) || opcoes[0];

      resultadoEl.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:7px;">
          ${opcoes.map(op => {
            const checked = op.tipo === ativa.tipo;
            return `
              <label style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:10px;border:1.5px solid ${checked ? "#38bdf8" : "rgba(148,163,184,0.22)"};background:${checked ? "rgba(56,189,248,0.12)" : "rgba(8,19,38,0.75)"};">
                <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                  <input type="radio" name="produtoOpcaoFrete" value="${op.preco}" data-tipo="${op.tipo}" data-prazo="${op.prazo}" ${checked ? "checked" : ""} style="accent-color:#38bdf8;margin:0;">
                  <div style="min-width:0;">
                    <strong style="display:block;font-size:0.82rem;color:#f8fafc;">${op.nome}</strong>
                    <span style="display:block;font-size:0.74rem;color:#94a3b8;">Prazo de entrega: <strong style="color:#cbd5e1;">${op.prazo}</strong></span>
                  </div>
                </div>
                <strong style="font-size:0.86rem;color:#38bdf8;white-space:nowrap;">R$ ${Number(op.preco).toFixed(2).replace(".", ",")}</strong>
              </label>
            `;
          }).join("")}
        </div>
      `;

      const salvarEscolha = (opTipo, opPreco, opPrazo) => {
        localStorage.setItem("tipoFreteSelecionado", opTipo);
        localStorage.setItem("valorFreteSelecionado", String(opPreco));
        localStorage.setItem("prazoFreteSelecionado", opPrazo);
        localStorage.setItem("calculouFrete", "1");
      };

      salvarEscolha(ativa.tipo, ativa.preco, ativa.prazo);

      resultadoEl.querySelectorAll("input[name='produtoOpcaoFrete']").forEach(radio => {
        radio.addEventListener("change", (e) => {
          salvarEscolha(
            e.target.getAttribute("data-tipo"),
            parseFloat(e.target.value) || 0,
            e.target.getAttribute("data-prazo") || ""
          );
          renderOpcoes(opcoes);
        });
      });
    }

    async function consultar() {
      const cepVal = cepInput ? cepInput.value.trim() : "";
      if (cepVal.replace(/\D/g, "").length !== 8) {
        resultadoEl.innerHTML = `<span style="font-size:0.78rem;color:#fca5a5;"><i class="fa-solid fa-triangle-exclamation"></i> Digite um CEP válido com 8 dígitos.</span>`;
        return;
      }

      localStorage.setItem("cepDestino", cepVal);
      localStorage.setItem("paisFreteSelecionado", "BR");

      const base = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") && window.location.port !== "3000"
        ? `${window.location.protocol}//${window.location.hostname}:3000`
        : window.location.origin;

      let opcoes = null;
      try {
        const resp = await fetch(`${base}/api/frete/calcular`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pais: "BR",
            cep: cepVal,
            subtotal: parseFloat(String(produto.precoAtual || "0").replace(/[^\d,]/g, "").replace(",", ".")) || 0,
            itens: [{ id: produto.id, nome: produto.nome, origem: isInter ? "internacional" : "nacional", qtd: 1, freteGratis: false }]
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.sucesso && Array.isArray(data.opcoes) && data.opcoes.length) {
            opcoes = data.opcoes;
          }
        }
      } catch (_) {}

      renderOpcoes(opcoes || calcularLocalPorCep(cepVal));
    }

    if (cepInput) {
      const cepSalvo = localStorage.getItem("cepDestino") || "";
      if (cepSalvo) {
        cepInput.value = formatarCep(cepSalvo);
        if (cepInput.value.replace(/\D/g, "").length === 8) consultar();
      }
      cepInput.addEventListener("input", (e) => {
        e.target.value = formatarCep(e.target.value);
        if (e.target.value.replace(/\D/g, "").length === 8) consultar();
      });
      cepInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); consultar(); }
      });
    }
    if (btnCalc) btnCalc.addEventListener("click", consultar);
  }

  // Inicializa carregamento
  carregarDadosProduto();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", inicializarPaginaProduto);
} else {
  inicializarPaginaProduto();
}
