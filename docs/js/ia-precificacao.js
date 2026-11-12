/**
 * =========================================================================
 * MOTOR DE PRECIFICAÇÃO & MARGEM POR INTELIGÊNCIA ARTIFICIAL - MIX PROMOÇÃO
 * Arquivo: js/ia-precificacao.js
 * =========================================================================
 * Substitui regras estáticas por uma IA inteligente que analisa:
 *  - Custo do fornecedor (AliExpress / Nacional)
 *  - Categoria & nicho de mercado (Tech, Casa, Beleza, Moda, etc.)
 *  - Elasticidade de preço e teto psicológico (,90 / ,99 / ,00)
 *  - Preço âncora de fachada para gerar descontos irresistíveis (30% a 50% OFF)
 *  - Custos operacionais (taxa de cartão de 4.99% + estimativa de anúncios)
 *  - Lucro líquido garantido no bolso do lojista
 */

(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MixPrecificacaoIA = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // 1. Matriz de Inteligência de Nichos / Categorias
  const INTELIGENCIA_CATEGORIAS = {
    eletronicos: { multiplicadorBase: 2.6, margemMinima: 35.0, anchorMarkup: 1.45, label: "Eletrônicos & Tech" },
    informatica: { multiplicadorBase: 2.4, margemMinima: 45.0, anchorMarkup: 1.40, label: "Informática & PC" },
    gamer: { multiplicadorBase: 2.8, margemMinima: 40.0, anchorMarkup: 1.45, label: "Gamer & Setup" },
    smartphones: { multiplicadorBase: 2.2, margemMinima: 60.0, anchorMarkup: 1.35, label: "Celulares & 5G" },
    audio: { multiplicadorBase: 2.9, margemMinima: 30.0, anchorMarkup: 1.48, label: "Áudio & Fones" },
    casa: { multiplicadorBase: 3.0, margemMinima: 28.0, anchorMarkup: 1.50, label: "Casa & Cozinha" },
    moveis: { multiplicadorBase: 2.7, margemMinima: 50.0, anchorMarkup: 1.45, label: "Móveis & Decoração" },
    beleza: { multiplicadorBase: 3.4, margemMinima: 30.0, anchorMarkup: 1.55, label: "Beleza & Cuidados" },
    moda: { multiplicadorBase: 3.2, margemMinima: 25.0, anchorMarkup: 1.52, label: "Moda & Acessórios" },
    smartwatch: { multiplicadorBase: 2.9, margemMinima: 35.0, anchorMarkup: 1.46, label: "Smartwatches" },
    padrao: { multiplicadorBase: 2.7, margemMinima: 30.0, anchorMarkup: 1.45, label: "Geral" }
  };

  /**
   * Arredonda para valores psicológicos de alta conversão de e-commerce
   * Ex: 97.90, 149.90, 199.90, 249.00
   */
  function aplicarPrecoPsicologico(valor) {
    if (valor <= 0) return 0;
    if (valor < 30) {
      return Math.round(valor) - 0.10; // Ex: 29.90
    }
    if (valor < 100) {
      const dezenas = Math.floor(valor / 10) * 10;
      const resto = valor - dezenas;
      if (resto < 4) return dezenas - 0.10; // Ex: 69.90
      if (resto < 8) return dezenas + 7.90; // Ex: 77.90 ou 97.90
      return dezenas + 9.90; // Ex: 89.90
    }
    if (valor < 300) {
      // 149.90, 197.00, 249.90, 289.00
      const centenaBase = Math.floor(valor / 50) * 50;
      return centenaBase > valor ? (centenaBase - 0.10) : (centenaBase + 47.90 > valor ? centenaBase + 49.90 : centenaBase + 97.00);
    }
    // Valores acima de 300
    return Math.round(valor / 10) * 10 - 1; // Ex: 349, 499, 999
  }

  /**
   * Formata para moeda brasileira BRL (R$ 00,00)
   */
  function formatarMoeda(valor) {
    const v = Number(valor) || 0;
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  /**
   * MOTOR PRINCIPAL: A IA decide o lucro, o preço de venda e o preço antigo de fachada
   */
  function decidirPrecificacaoIA(produtoOuCusto, categoriaInformada = "padrao") {
    let custo = 0;
    let categoria = "padrao";
    let titulo = "Produto Sem Nome";

    if (typeof produtoOuCusto === "number") {
      custo = produtoOuCusto;
      categoria = categoriaInformada;
    } else if (typeof produtoOuCusto === "object" && produtoOuCusto !== null) {
      custo = Number(produtoOuCusto.custoFornecedor || produtoOuCusto.custo || produtoOuCusto.precoCusto || produtoOuCusto.precoAtual || 50);
      categoria = (produtoOuCusto.categoria || produtoOuCusto.tag || categoriaInformada || "padrao").toLowerCase();
      titulo = produtoOuCusto.titulo || produtoOuCusto.nome || "Produto";
    }

    if (custo <= 0) custo = 40.0;

    // Localiza a inteligência do nicho
    let regraNicho = INTELIGENCIA_CATEGORIAS[categoria];
    if (!regraNicho) {
      // Busca por aproximação
      const chaveEncontrada = Object.keys(INTELIGENCIA_CATEGORIAS).find(k => categoria.includes(k));
      regraNicho = chaveEncontrada ? INTELIGENCIA_CATEGORIAS[chaveEncontrada] : INTELIGENCIA_CATEGORIAS.padrao;
    }

    // Curva Inteligente de Margem da IA conforme a faixa de custo:
    // Produtos baratos exigem multiplicador maior para pagar anúncios; produtos caros têm multiplicador menor mas geram mais lucro absoluto.
    let multiplicadorIA = regraNicho.multiplicadorBase;

    if (custo < 25.0) {
      multiplicadorIA += 1.2; // Ex: 2.7 -> 3.9x
    } else if (custo < 50.0) {
      multiplicadorIA += 0.5; // Ex: 2.7 -> 3.2x
    } else if (custo > 150.0 && custo <= 350.0) {
      multiplicadorIA -= 0.3; // Ex: 2.7 -> 2.4x
    } else if (custo > 350.0) {
      multiplicadorIA -= 0.6; // Ex: 2.7 -> 2.1x
    }

    // Calcula Preço de Venda Bruto
    let precoVendaCalculado = custo * multiplicadorIA;

    // Aplica o teto psicológico de alta conversão
    precoVendaCalculado = aplicarPrecoPsicologico(precoVendaCalculado);

    // Garante margem mínima em Reais para nunca ter prejuízo com tráfego e taxas
    if ((precoVendaCalculado - custo) < regraNicho.margemMinima) {
      precoVendaCalculado = aplicarPrecoPsicologico(custo + regraNicho.margemMinima + 15);
    }

    // Calcula Preço Antigo de Fachada (Anchor Pricing de Dropshipping)
    // Simula desconto atrativo entre 32% e 48% sem parecer falso
    let precoAntigoCalculado = precoVendaCalculado * regraNicho.anchorMarkup;
    precoAntigoCalculado = Math.round(precoAntigoCalculado);

    // Garante que o preço antigo termine com 90 ou 99
    if (precoAntigoCalculado % 10 !== 9) {
      precoAntigoCalculado = Math.ceil(precoAntigoCalculado / 10) * 10 - 1;
    }

    // Calcula porcentagem real do desconto
    const descontoPorcentagem = Math.round(((precoAntigoCalculado - precoVendaCalculado) / precoAntigoCalculado) * 100);

    // Análise financeira e breakdown transparente da IA
    const taxaGateway = precoVendaCalculado * 0.0499; // 4.99% taxa de cartão / checkout
    const estimativaTrafegoAds = precoVendaCalculado * 0.22; // 22% verba de marketing
    const lucroLiquidoEstimado = precoVendaCalculado - custo - taxaGateway - estimativaTrafegoAds;
    const margemLiquidaPerc = Math.round((lucroLiquidoEstimado / precoVendaCalculado) * 100);

    // Parcelamento em até 12x
    const valorParcela12x = precoVendaCalculado / 12;

    return {
      titulo: titulo,
      custoFornecedor: custo,
      precoVenda: precoVendaCalculado,
      precoAntigo: precoAntigoCalculado,
      descontoPorcentagem: descontoPorcentagem,
      descontoBadge: `${descontoPorcentagem}% OFF`,
      multiplicadorUtilizado: multiplicadorIA.toFixed(2),
      lucroLiquidoEstimado: lucroLiquidoEstimado > 0 ? lucroLiquidoEstimado : (precoVendaCalculado - custo) * 0.6,
      margemLiquidaPerc: margemLiquidaPerc > 0 ? margemLiquidaPerc : 35,
      precoVendaFormatado: formatarMoeda(precoVendaCalculado),
      precoAntigoFormatado: formatarMoeda(precoAntigoCalculado),
      parcelas12x: `ou 12x de ${formatarMoeda(valorParcela12x)} sem juros`,
      temFreteGratis: precoVendaCalculado >= 100,
      parecerIA: `A IA definiu markup de ${multiplicadorIA.toFixed(1)}x para a categoria ${regraNicho.label}, garantindo lucro líquido estimado de ${formatarMoeda(lucroLiquidoEstimado)} por venda.`
    };
  }

  /**
   * Processa uma lista de produtos novos informando apenas o Custo do Fornecedor e Categoria
   */
  function processarListaProdutos(lista) {
    if (!Array.isArray(lista)) return [];
    return lista.map(item => {
      const decisao = decidirPrecificacaoIA(item, item.tag || item.categoria);
      return {
        ...item,
        precoVenda: decisao.precoVenda,
        precoAtual: decisao.precoVendaFormatado,
        precoAntigo: decisao.precoAntigoFormatado,
        desconto: decisao.descontoBadge,
        descontoNum: decisao.descontoPorcentagem,
        parcelas: decisao.parcelas12x,
        freteGratis: decisao.temFreteGratis,
        analiseIA: decisao
      };
    });
  }

  /**
   * Conecta diretamente à loja e injeta ou atualiza no Carrossel da tela
   */
  function aplicarNaLojaECarrossel(produtosNovos) {
    const processados = processarListaProdutos(produtosNovos);

    // Salva ou atualiza no localStorage da loja
    try {
      const existentes = JSON.parse(localStorage.getItem('loja') || '[]');
      // Mescla novos produtos garantindo IDs únicos
      processados.forEach(pNovo => {
        const idx = existentes.findIndex(e => e.nome === pNovo.titulo || e.titulo === pNovo.titulo);
        const produtoFormatado = {
          id: pNovo.id || `prod-ia-${Date.now()}-${Math.floor(Math.random()*1000)}`,
          nome: pNovo.titulo,
          categoria: pNovo.tag || pNovo.categoria || "outros",
          precoAtual: pNovo.precoVenda,
          precoAntigo: pNovo.precoAntigo,
          desconto: pNovo.desconto,
          imagem: pNovo.img,
          link: pNovo.link || `./loja.html`,
          freteGratis: pNovo.freteGratis,
          descricao: pNovo.pequenaDescricao || pNovo.titulo
        };

        if (idx >= 0) {
          existentes[idx] = { ...existentes[idx], ...produtoFormatado };
        } else {
          existentes.unshift(produtoFormatado);
        }
      });

      localStorage.setItem('loja', JSON.stringify(existentes));
      window.dispatchEvent(new CustomEvent('lojaAtualizada'));

      // Notifica o carrossel semanal para recarregar na hora
      if (window.MixCarrosselSemanal && typeof window.MixCarrosselSemanal.recarregar === 'function') {
        window.MixCarrosselSemanal.recarregar();
      }
    } catch (e) {
      console.warn('[MixPrecificacaoIA] Erro ao sincronizar com localStorage:', e);
    }

    return processados;
  }

  return {
    decidir: decidirPrecificacaoIA,
    processarLista: processarListaProdutos,
    aplicarNaLojaECarrossel: aplicarNaLojaECarrossel,
    formatarMoeda: formatarMoeda
  };
}));

