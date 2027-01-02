/**
 * =========================================================================
 * CARROSSEL DE PROMOÇÕES ROTATIVO DINÂMICO - MIX PROMOÇÃO
 * Arquivo: js/carrossel-semanal.js
 * =========================================================================
 * Rotação automática de promoções durante o dia (Auto-Slide contínuo):
 * Exibe todas as ofertas com FRETE GRÁTIS e produtos com DESCONTO da loja.
 * Mantém layout enxuto: Nome, Imagem, Preço e Pequena Descrição de 1 linha.
 */

(function () {
  'use strict';

  // Configuração padrão de descontos caso o produto não tenha desconto fixado
  const DESCONTOS_PADRAO = ["25% OFF", "30% OFF", "35% OFF", "40% OFF", "20% OFF", "50% OFF"];

  // Variáveis de controle do carrossel rotativo
  let listaPromocoes = [];
  let indiceAtual = 0;
  let autoSlideTimer = null;
  let timerRegressivo = null;
  let isPausado = false;
  let ultimoHashLoja = "";

  function extrairNumero(val) {
    if (typeof val === "number") return isNaN(val) ? 0 : val;
    if (!val) return 0;
    const s = String(val).trim();
    if (s.includes(",")) {
      return parseFloat(s.replace(/\./g, "").replace(/[^\d,]/g, "").replace(",", ".")) || 0;
    }
    return parseFloat(s.replace(/[^\d.]/g, "")) || 0;
  }

  function formatarMoeda(val) {
    const n = extrairNumero(val);
    return `R$ ${n.toFixed(2).replace(".", ",")}`;
  }

  function verificarFreteGratis(p, precoAtual) {
    if (!p) return false;
    if (p.freteGratis === true || p.freteGratis === "true" || p.freteGratis === 1 || p.freteGratis === "1") {
      return true;
    }
    try {
      const catalogo = JSON.parse(localStorage.getItem("loja") || "[]");
      const prod = catalogo.find(item => Number(item.id) === Number(p.id));
      if (prod && (prod.freteGratis === true || prod.freteGratis === "true" || prod.freteGratis === 1 || prod.freteGratis === "1")) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function normalizarTexto(txt) {
    return (txt || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  /**
   * Gera pequena descrição limpa de 1 frase (NÃO usa a descrição da página do produto)
   */
  function gerarPequenaDescricao(p, index) {
    const nomeNorm = normalizarTexto(p.nome || p.titulo || '');

    // Se tiver uma pequena descrição explícita e diferente do nome
    if (p.pequenaDescricao && p.pequenaDescricao.length < 120) {
      if (normalizarTexto(p.pequenaDescricao) !== nomeNorm) {
        return p.pequenaDescricao;
      }
    }
    if (p.subtitulo && p.subtitulo.length < 120 && normalizarTexto(p.subtitulo) !== nomeNorm) {
      return p.subtitulo;
    }
    if (p.resumo && p.resumo.length < 120 && normalizarTexto(p.resumo) !== nomeNorm) {
      return p.resumo;
    }

    // Gerar frase comercial curta baseada na categoria/nicho (sem puxar a descrição técnica da página)
    const cat = (p.categoria || p.nicho || p.tag || '').toLowerCase();
    const nome = (p.nome || p.titulo || '').toLowerCase();

    if (cat.includes('moveis') || cat.includes('casa') || nome.includes('cabeceira') || nome.includes('mesa') || nome.includes('decor')) {
      return "Design moderno com acabamento premium e máxima praticidade para o seu ambiente.";
    }
    if (cat.includes('info') || cat.includes('computador') || nome.includes('notebook') || nome.includes('laptop')) {
      return "Alta performance, inicialização ultrarrápida e durabilidade para seu trabalho e estudos.";
    }
    if (cat.includes('gamer') || nome.includes('gamer')) {
      return "Desempenho de alta precisão e resposta instantânea para sua melhor experiência de jogo.";
    }
    if (cat.includes('celular') || cat.includes('smart') || nome.includes('smartphone')) {
      return "Tecnologia de ponta com fotos profissionais, tela fluida e conexão ultrarrápida.";
    }
    if (cat.includes('audio') || cat.includes('som') || nome.includes('fone') || nome.includes('headphone')) {
      return "Áudio de alta fidelidade com graves potentes, cancelamento de ruído e conforto prolongado.";
    }
    if (cat.includes('relogio') || cat.includes('smartwatch') || nome.includes('smartwatch') || nome.includes('relogio')) {
      return "Monitoramento inteligente de saúde, notificações em tempo real e bateria de longa duração.";
    }
    if (cat.includes('beleza') || cat.includes('cachos') || nome.includes('modelador') || nome.includes('cabelo')) {
      return "Praticidade profissional e cuidado especial para realçar sua beleza no dia a dia.";
    }
    if (cat.includes('cozinha') || nome.includes('processador') || nome.includes('panela')) {
      return "Mais agilidade e praticidade nas suas receitas com tecnologia compacta e eficiente.";
    }

    return "Alta qualidade, máxima eficiência e o melhor custo-benefício garantido.";
  }

  /**
   * Obtém todos os produtos qualificados com FRETE GRÁTIS ou DESCONTO
   */
  function carregarProdutosQualificados() {
    let produtos = [];

    const chaves = ["loja", "produtosLoja"];
    for (const chave of chaves) {
      try {
        const raw = localStorage.getItem(chave);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            produtos = parsed;
            break;
          }
        }
      } catch (_) {}
    }

    if (produtos.length === 0 && window.produtos && Array.isArray(window.produtos) && window.produtos.length > 0) {
      produtos = window.produtos;
    }

    // Filtra produtos com Frete Grátis OU Desconto
    let filtrados = produtos.filter(p => {
      const pAtual = extrairNumero(p.precoAtual || p.preco_atual || p.preco);
      const pAntigo = extrairNumero(p.precoAntigo || p.preco_antigo);
      const isRelampago = Boolean(p.ofertaRelampago === true || p.ofertaRelampago === "true" || p.ofertaRelampago === 1 || p.ofertaRelampago === "1" || p.superOferta || p.emPromocao);
      const temDesconto = Boolean((p.desconto && String(p.desconto).trim() !== "") || (pAntigo > pAtual && pAntigo > 0));
      const temFrete = verificarFreteGratis(p, pAtual);
      return isRelampago || temDesconto || temFrete;
    });

    // Se nenhum produto foi marcado explicitamente mas a loja tem produtos, usa todos os produtos da loja
    if (filtrados.length === 0 && produtos.length > 0) {
      filtrados = produtos;
    }

    // Se a loja não tem nenhum produto cadastrado ou qualificado, não exibe produtos falsos
    if (filtrados.length === 0) {
      listaPromocoes = [];
      return listaPromocoes;
    }

    // Monta o array enriquecido para exibição no carrossel
    listaPromocoes = filtrados.map((p, index) => {
      const pAtual = extrairNumero(p.precoAtual || p.preco_atual || p.preco);
      let pAntigo = extrairNumero(p.precoAntigo || p.preco_antigo);
      let descontoStr = "";

      if (p.desconto && String(p.desconto).trim() !== "") {
        descontoStr = String(p.desconto).replace(/^⚡\s*/, "");
        if (!descontoStr.toUpperCase().includes("OFF") && !descontoStr.includes("%")) {
          descontoStr += " OFF";
        }
      } else if (pAntigo > pAtual && pAntigo > 0) {
        const pctReal = Math.round(((pAntigo - pAtual) / pAntigo) * 100);
        descontoStr = `${pctReal}% OFF`;
      } else {
        descontoStr = "";
      }

      let precoFinal = pAtual > 0 ? pAtual : (pAntigo > 0 ? pAntigo : 0);
      let valorAntigo = pAntigo > precoFinal ? pAntigo : 0;

      let imagemSrc = p.imagem;
      if (!imagemSrc && Array.isArray(p.imagens) && p.imagens.length > 0) {
        imagemSrc = p.imagens[0];
      }
      if (!imagemSrc) {
        imagemSrc = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80";
      }

      const linkCompra = (p.id && !String(p.id).startsWith("fallback-"))
        ? `./produto.html?id=${p.id}`
        : `./loja.html?busca=${encodeURIComponent(p.nome || '')}`;

      const temFrete = verificarFreteGratis(p, precoFinal);
      const isRelampago = Boolean(
        p.ofertaRelampago === true || p.ofertaRelampago === "true" || p.ofertaRelampago === 1 || p.ofertaRelampago === "1" ||
        p.superOferta === true || p.superOferta === "true" || p.superOferta === 1
      );
      const ofertaHoras = Number(p.superOfertaTempo || p.ofertaRelampagoTempo || 6) || 6;
      const ofertaEndTime = obterOfertaEndTime(p.id, ofertaHoras, p.ofertaFim || p.ofertaRelampagoFim);
      const pequenaDesc = gerarPequenaDescricao(p, index);

      // Calcula avaliação real apenas se houver comentários/avaliações reais
      let totalAvaliacoes = 0;
      let mediaAvaliacao = "";
      try {
        const cacheAv = window.__mixAvaliacoesCache && window.__mixAvaliacoesCache[String(p.id)];
        if (cacheAv && cacheAv.total > 0) {
          totalAvaliacoes = cacheAv.total;
          mediaAvaliacao = cacheAv.media;
        } else {
          const comLocais = JSON.parse(localStorage.getItem(`comentarios_produto_${p.id}`) || "[]");
          const comNotas = Array.isArray(comLocais) ? comLocais.filter(c => Number(c.nota) > 0) : [];
          if (comNotas.length > 0) {
            totalAvaliacoes = comNotas.length;
            const soma = comNotas.reduce((acc, c) => acc + Number(c.nota), 0);
            mediaAvaliacao = (soma / totalAvaliacoes).toFixed(1);
          }
        }
      } catch (_) {}

      return {
        id: p.id,
        titulo: p.nome || "Produto em Promoção Mix",
        pequenaDescricao: pequenaDesc,
        desconto: descontoStr,
        temFreteGratis: temFrete,
        isOfertaRelampago: isRelampago,
        ofertaEndTime,
        de: valorAntigo > precoFinal ? formatarMoeda(valorAntigo) : "",
        por: formatarMoeda(precoFinal),
        parcelas: `ou 12x de ${formatarMoeda(precoFinal / 12)} sem juros`,
        img: imagemSrc,
        link: linkCompra,
        produtoOriginal: p,
        rating: mediaAvaliacao,
        avaliacoes: totalAvaliacoes
      };
    });

    return listaPromocoes;
  }

  /**
   * Renderiza a casca do carrossel com wrapper relativo para as setas e dots
   */
  function inicializarCarrossel() {
    const container = document.getElementById('carrosselSemanalContainer') || document.querySelector('.secao-carrossel-semanal');
    if (!container) return;

    carregarProdutosQualificados();

    // Se não houver produtos reais qualificados na loja, esconde o carrossel completamente
    if (!listaPromocoes || listaPromocoes.length === 0) {
      container.style.display = 'none';
      container.innerHTML = '';
      if (autoSlideTimer) clearInterval(autoSlideTimer);
      if (timerRegressivo) clearInterval(timerRegressivo);
      return;
    }

    container.style.display = '';
    if (indiceAtual >= listaPromocoes.length) indiceAtual = 0;

    container.innerHTML = `
      <section class="secao-carrossel-semanal" id="secaoCarrosselRotativo">
        <div class="section-header">
          <div class="section-tag">
            <i class="fas fa-fire"></i> Promoções do Dia • Frete Grátis & Super Descontos
          </div>
          <h2 class="section-title">Ofertas Especiais em Destaque</h2>
          <p class="section-subtitle">Aproveite as maiores oportunidades da loja com frete grátis e preços promocionais que passam o dia todo!</p>
        </div>

        <!-- Wrapper do Card com Setas Laterais e Auto-Slide -->
        <div class="promo-carousel-wrapper" id="promoCarouselWrapper">
          <!-- Seta Anterior -->
          <button type="button" class="promo-nav-arrow prev" id="btnPromoPrev" aria-label="Promoção anterior">
            <i class="fa-solid fa-chevron-left"></i>
          </button>

          <!-- Card da Promoção Ativa -->
          <div id="promoCardContainer"></div>

          <!-- Seta Próxima -->
          <button type="button" class="promo-nav-arrow next" id="btnPromoNext" aria-label="Próxima promoção">
            <i class="fa-solid fa-chevron-right"></i>
          </button>
        </div>

        <!-- Barra de Dots / Indicadores de Navegação -->
        <div class="promo-dots-bar" id="promoDotsBar"></div>
      </section>
    `;

    renderizarCard(indiceAtual);
    configurarControles();
    iniciarAutoSlide();
    iniciarContadorRegressivo();
  }

  /**
   * Renderiza o Card de uma Promoção específica
   */
  function renderizarCard(index) {
    if (listaPromocoes.length === 0) carregarProdutosQualificados();
    const container = document.getElementById('carrosselSemanalContainer') || document.querySelector('.secao-carrossel-semanal');
    if (!listaPromocoes || listaPromocoes.length === 0) {
      if (container) {
        container.style.display = 'none';
        container.innerHTML = '';
      }
      return;
    }
    if (container && container.style.display === 'none') {
      container.style.display = '';
    }

    indiceAtual = (index + listaPromocoes.length) % listaPromocoes.length;
    const promo = listaPromocoes[indiceAtual];
    const cardContainer = document.getElementById('promoCardContainer');
    if (!cardContainer || !promo) return;

    cardContainer.style.overflow = "hidden";
    cardContainer.innerHTML = `
      <div class="promo-card" id="promoSlideCardInner" style="transform:translateX(100%);transition:transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);">
        <!-- 1. Imagem do Produto Limpa -->
        <div class="promo-visual">
          <img src="${promo.img}" alt="${promo.titulo}" class="promo-img" loading="lazy" onerror="this.onerror=null; this.src='https://placehold.co/600x450?text=Mix-Promocao';" />
        </div>

        <!-- 2. Conteúdo Limpo: Nome, Pequena Descrição e Preço -->
        <div class="promo-content">
          <div>
            <!-- Badges / Selos destacados na área branca -->
            <div class="promo-badges-row">
              ${promo.isOfertaRelampago ? `
                <span class="badge-relampago-content">
                  <i class="fas fa-bolt"></i> OFERTA RELÂMPAGO • HOJE
                </span>
              ` : ''}
              ${promo.temFreteGratis ? `
                <span class="badge-frete-content">
                  <i class="fa-solid fa-truck-fast"></i> FRETE GRÁTIS
                </span>
              ` : ''}
              ${promo.desconto ? `
                <span class="badge-desconto-content">
                  <i class="fas fa-tag"></i> ${promo.desconto}
                </span>
              ` : ''}
            </div>

            <div class="promo-meta">
              <span class="day-highlight">
                <i class="far fa-clock"></i> Promoção do Dia
              </span>
              <span class="promo-order-tag">
                <i class="fa-solid fa-layer-group"></i> ${indiceAtual + 1} de ${listaPromocoes.length}
              </span>
              ${Number(promo.avaliacoes) > 0 ? `
              <div class="rating-box">
                <i class="fas fa-star"></i>
                <span>${promo.rating}</span>
                <span class="rating-count">(${promo.avaliacoes})</span>
              </div>
              ` : ''}
            </div>

            <!-- Nome do Produto -->
            <h3 class="promo-title">${promo.titulo}</h3>

            <!-- Pequena Descrição (1 Linha Curta e Direta) -->
            <p class="promo-pequena-descricao">${promo.pequenaDescricao}</p>
          </div>

          <!-- 3. Preço & Contador Regressivo -->
          <div>
            <div class="pricing-box">
              <div class="price-values">
                ${promo.de ? `<span class="old-price">${promo.de}</span>` : ''}
                <span class="current-price">${promo.por}</span>
                <span class="installments">${promo.parcelas}</span>
              </div>
              ${promo.isOfertaRelampago ? `
              <div class="countdown-timer">
                <div class="countdown-label">Termina em</div>
                <div class="countdown-digits" id="promoCountdown">00:00:00</div>
              </div>
              ` : ''}
            </div>

            <div class="promo-actions">
              <a href="${promo.link}" class="btn-buy" id="btnComprarPromo">
                <i class="fas fa-shopping-bag"></i> Comprar Agora ${promo.temFreteGratis ? 'com Frete Grátis' : ''}
              </a>
              <button type="button" class="btn-cart" title="Adicionar ao Carrinho" onclick="window.adicionarPromoAtualAoCarrinho()">
                <i class="fas fa-cart-plus"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    atualizarDots();
    atualizarTextoContador();

    requestAnimationFrame(() => {
      const inner = document.getElementById("promoSlideCardInner");
      if (inner) {
        requestAnimationFrame(() => {
          inner.style.transform = "translateX(0)";
        });
      }
    });
  }

  /**
   * Atualiza as bolinhas indicadoras
   */
  function atualizarDots() {
    const dotsBar = document.getElementById('promoDotsBar');
    if (!dotsBar) return;

    dotsBar.innerHTML = listaPromocoes.map((_, i) => `
      <button type="button" class="promo-dot-indicator ${i === indiceAtual ? 'active' : ''}" data-index="${i}" title="Ver oferta ${i + 1}" aria-label="Ir para promoção ${i + 1}"></button>
    `).join('');

    dotsBar.querySelectorAll('.promo-dot-indicator').forEach(dot => {
      dot.addEventListener('click', () => {
        const idx = parseInt(dot.getAttribute('data-index'), 10);
        renderizarCard(idx);
        reiniciarAutoSlide();
      });
    });
  }

  /**
   * Configura setas de navegação e pausa no hover
   */
  function configurarControles() {
    const btnPrev = document.getElementById('btnPromoPrev');
    const btnNext = document.getElementById('btnPromoNext');
    const wrapper = document.getElementById('promoCarouselWrapper');

    if (btnPrev) {
      btnPrev.addEventListener('click', () => {
        renderizarCard(indiceAtual - 1);
        reiniciarAutoSlide();
      });
    }

    if (btnNext) {
      btnNext.addEventListener('click', () => {
        renderizarCard(indiceAtual + 1);
        reiniciarAutoSlide();
      });
    }

    // Pausa no hover para o usuário conseguir ler e clicar sem interrupção
    if (wrapper) {
      wrapper.addEventListener('mouseenter', () => {
        isPausado = true;
      });
      wrapper.addEventListener('mouseleave', () => {
        isPausado = false;
      });
      wrapper.addEventListener('touchstart', () => {
        isPausado = true;
      }, { passive: true });
    }
  }

  /**
   * Auto-Slide: avança para a próxima promoção a cada 4 segundos
   */
  function iniciarAutoSlide() {
    pararAutoSlide();
    autoSlideTimer = setInterval(() => {
      if (!isPausado && listaPromocoes.length > 1) {
        renderizarCard(indiceAtual + 1);
      }
    }, 4200);
  }

  function pararAutoSlide() {
    if (autoSlideTimer) {
      clearInterval(autoSlideTimer);
      autoSlideTimer = null;
    }
  }

  function reiniciarAutoSlide() {
    iniciarAutoSlide();
  }

  /**
   * Contador regressivo até a meia-noite
   */
  function iniciarContadorRegressivo() {
    if (timerRegressivo) clearInterval(timerRegressivo);
    atualizarTextoContador();
    timerRegressivo = setInterval(atualizarTextoContador, 1000);
  }

  function obterOfertaEndTime(prodId, horas, explicitEnd) {
    if (explicitEnd) {
      const ts = new Date(explicitEnd).getTime();
      if (!Number.isNaN(ts) && ts > 0) return ts;
    }
    const h = Number(horas) || 6;
    const key = `mix_oferta_endtime_${prodId || 'default'}`;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved && Number(saved.hours) === h && Number(saved.endTime) > Date.now()) {
        return Number(saved.endTime);
      }
    } catch (_) {}
    const endTime = Date.now() + h * 3600000;
    try { localStorage.setItem(key, JSON.stringify({ hours: h, endTime })); } catch (_) {}
    return endTime;
  }

  function atualizarTextoContador() {
    const el = document.getElementById('promoCountdown');
    if (!el) return;

    const promo = listaPromocoes[indiceAtual];
    const endTs = (promo && promo.ofertaEndTime) ? promo.ofertaEndTime : Date.now();
    const diff = endTs - Date.now();
    if (diff <= 0) {
      el.textContent = "00:00:00";
      return;
    }

    const horas = Math.floor(diff / (1000 * 60 * 60));
    const minutos = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const segundos = Math.floor((diff % (1000 * 60)) / 1000);

    const fH = String(horas).padStart(2, '0');
    const fM = String(minutos).padStart(2, '0');
    const fS = String(segundos).padStart(2, '0');

    el.textContent = `${fH}:${fM}:${fS}`;
  }

  /**
   * Adiciona o produto exibido no momento ao carrinho
   */
  window.adicionarPromoAtualAoCarrinho = function() {
    if (!listaPromocoes[indiceAtual]) return;
    const promo = listaPromocoes[indiceAtual];
    const precoNum = extrairNumero(promo.por);

    if (window.carrinho && typeof window.carrinho.adicionar === 'function') {
      window.carrinho.adicionar({
        id: promo.id || `promo-auto-${indiceAtual}`,
        nome: promo.titulo,
        preco: precoNum,
        imagem: promo.img,
        quantidade: 1
      });
      alert(`🎉 "${promo.titulo}" adicionado ao carrinho com sucesso!`);
    } else {
      window.location.href = promo.link;
    }
  };

  /**
   * Monitora em tempo real quando o lojista cadastra ou edita produtos
   */
  function monitorarMudancasNaLoja() {
    ultimoHashLoja = localStorage.getItem("loja") || localStorage.getItem("produtosLoja") || "";

    window.addEventListener('storage', (e) => {
      if (e.key === 'loja' && (e.newValue || "") !== ultimoHashLoja) {
        ultimoHashLoja = e.newValue || "";
        carregarProdutosQualificados();
        renderizarCard(indiceAtual);
      }
    });

    window.addEventListener('lojaAtualizada', () => {
      const raw = localStorage.getItem("loja") || "";
      if (raw !== ultimoHashLoja) {
        ultimoHashLoja = raw;
        carregarProdutosQualificados();
        renderizarCard(indiceAtual);
      }
    });

    try {
      const apiBase = (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') && window.location.port !== '3000'
        ? 'http://localhost:3000'
        : '';
      fetch(`${apiBase}/api/produtos`)
        .then(res => res.json())
        .then(data => {
          if (data && data.sucesso && Array.isArray(data.produtos) && data.produtos.length > 0) {
            carregarProdutosQualificados();
            renderizarCard(indiceAtual);
          }
        })
        .catch(() => {});

      fetch(`${apiBase}/api/comentarios`)
        .then(res => res.json())
        .then(lista => {
          if (Array.isArray(lista) && lista.length > 0) {
            const mapa = {};
            lista.forEach(c => {
              const pid = String(c.produtoId || c.produto_id || "");
              const nota = Number(c.nota || 0);
              if (!pid || nota <= 0) return;
              if (!mapa[pid]) mapa[pid] = { soma: 0, total: 0 };
              mapa[pid].soma += nota;
              mapa[pid].total += 1;
            });
            const cache = {};
            Object.keys(mapa).forEach(pid => {
              cache[pid] = {
                total: mapa[pid].total,
                media: (mapa[pid].soma / mapa[pid].total).toFixed(1)
              };
            });
            window.__mixAvaliacoesCache = cache;
            carregarProdutosQualificados();
            renderizarCard(indiceAtual);
          }
        })
        .catch(() => {});
    } catch (_) {}
  }

  // Expor globalmente
  window.MixCarrosselSemanal = {
    promocoes: () => listaPromocoes,
    proxima: () => { renderizarCard(indiceAtual + 1); reiniciarAutoSlide(); },
    anterior: () => { renderizarCard(indiceAtual - 1); reiniciarAutoSlide(); },
    obterAtual: () => listaPromocoes[indiceAtual],
    recarregar: () => {
      carregarProdutosQualificados();
      renderizarCard(indiceAtual);
    },
    iniciar: inicializarCarrossel
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      inicializarCarrossel();
      monitorarMudancasNaLoja();
    });
  } else {
    inicializarCarrossel();
    monitorarMudancasNaLoja();
  }
})();
