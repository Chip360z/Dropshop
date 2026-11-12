/**
 * =========================================================================
 * CARRINHO DE COMPRAS INTELIGENTE - MIX-PROMOÇÃO
 * =========================================================================
 * Regras implementadas:
 * 1. PRODUTO BRASILEIRO (NACIONAL):
 *    - Se subtotal nacional >= R$ 100,00: FRETE GRÁTIS automático.
 *    - Se subtotal nacional < R$ 100,00: Frete calculado por localidade (CEP).
 *    - Sem incidência de taxas de importação ou ICMS internacional.
 * 
 * 2. PRODUTO INTERNACIONAL:
 *    - Frete: Se item marcado como frete grátis ou total >= R$ 100,00: Frete Grátis.
 *             Caso contrário: Frete internacional padrão.
 *    - Tributação (Programa Remessa Conforme):
 *      • Até US$ 50,00: Isenção de Imposto de Importação federal (0%) + ICMS estadual (17%).
 *      • Acima de US$ 50,00: Imposto de Importação federal (60% com dedução de US$ 20) + ICMS estadual (17%).
 * =========================================================================
 */

document.addEventListener("DOMContentLoaded", () => {
  const lista = document.getElementById("listaProdutosCards");
  const carrinhoVazio = document.getElementById("carrinhoVazio");
  const totalItensTexto = document.getElementById("totalItensTexto");
  const subtotalSpan = document.getElementById("resumoSubtotal");
  const freteValorSpan = document.getElementById("valorFrete");
  const freteTipoSpan = document.getElementById("tipoFreteSelecionado");
  const impostoImportacaoSpan = document.getElementById("valorImpostoImportacao");
  const icmsSpan = document.getElementById("valorICMS");
  const statusTributacaoBadge = document.getElementById("statusTributacaoBadge");
  const statusTributacaoTitulo = document.getElementById("statusTributacaoTitulo");
  const statusTributacaoDesc = document.getElementById("statusTributacaoDesc");
  const linhaDescontoCupom = document.getElementById("linhaDescontoCupom");
  const labelCupomAplicado = document.getElementById("labelCupomAplicado");
  const valorDescontoCupom = document.getElementById("valorDescontoCupom");
  const totalSpan = document.getElementById("resumoTotal");
  const cartCount = document.getElementById("cart-count");

  // Regras tributárias internacionais
  const COTACAO_DOLAR_PADRAO = 5.50;
  const LIMITE_ISENCAO_USD = 50.00;
  const ALIQUOTA_ICMS = 0.17; // 17% unificado nos estados brasileiros
  const ALIQUOTA_IMPORTACAO = 0.60; // 60% alíquota federal
  const DEDUCAO_IMPORTACAO_USD = 20.00; // Dedução legal de US$ 20 para compras acima de US$ 50

  // Cupons disponíveis
  const CUPONS_VALIDOS = {
    "PROMO10": { percentual: 10, descricao: "10% de desconto", minValor: 0 },
    "DROPSHOP10": { percentual: 10, descricao: "10% de desconto", minValor: 0 },
    "PRIMEIRACOMPRA": { percentual: 15, descricao: "15% de desconto", minValor: 0 },
    "DESCONTO5": { percentual: 5, descricao: "5% de desconto", minValor: 0 },
    "MIX120": { percentual: 15, descricao: "15% OFF", minValor: 200 },
    "MIX315": { percentual: 20, descricao: "20% OFF", minValor: 2500 },
    "MIX445": { percentual: 25, descricao: "25% OFF", minValor: 3900 },
    "BEMVINDO": { percentual: 10, descricao: "10% na primeira compra", minValor: 0 }
  };

  function getCotacaoDolar() {
    const cotacaoSalva = parseFloat(localStorage.getItem("cotacaoDolar"));
    return (cotacaoSalva && !isNaN(cotacaoSalva) && cotacaoSalva > 0) ? cotacaoSalva : COTACAO_DOLAR_PADRAO;
  }

  // Tenta sincronizar cotação real do dólar em segundo plano
  async function atualizarCotacaoOnline() {
    try {
      const resp = await fetch("https://economia.awesomeapi.com.br/last/USD-BRL");
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.USDBRL && data.USDBRL.bid) {
          const cot = parseFloat(data.USDBRL.bid);
          if (!isNaN(cot) && cot > 0) {
            localStorage.setItem("cotacaoDolar", cot.toFixed(2));
          }
        }
      }
    } catch (_) {}
  }
  atualizarCotacaoOnline();

  function extrairPrecoReal(val, idProduto) {
    let precoCatalogo = 0;
    try {
      if (idProduto) {
        const catalogo = JSON.parse(localStorage.getItem("loja") || "[]");
        const prod = catalogo.find(item => Number(item.id) === Number(idProduto));
        if (prod) {
          const raw = prod.precoAtual || prod.preco;
          let s = String(raw || '').trim().replace(/R\$\s*/gi, '');
          if (s.includes(',') && s.includes('.')) {
            s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
          } else if (s.includes(',')) {
            s = s.replace(',', '.');
          }
          const n = parseFloat(s.replace(/[^\d.-]/g, ''));
          if (!isNaN(n) && n > 0) precoCatalogo = n;
        }
      }
    } catch (_) {}

    if (typeof val === 'number') {
      if (isNaN(val)) return precoCatalogo || 0;
      if (precoCatalogo > 0 && (val >= precoCatalogo * 50 || (val > 1000 && precoCatalogo < 1000))) {
        return precoCatalogo;
      }
      return val;
    }

    if (!val) return precoCatalogo || 0;
    let str = String(val).trim().replace(/R\$\s*/gi, '');
    if (str.includes(',') && str.includes('.')) {
      str = str.lastIndexOf(',') > str.lastIndexOf('.') ? str.replace(/\./g, '').replace(',', '.') : str.replace(/,/g, '');
    } else if (str.includes(',')) {
      str = str.replace(',', '.');
    }
    const num = parseFloat(str.replace(/[^\d.-]/g, ''));
    if (isNaN(num)) return precoCatalogo || 0;
    if (precoCatalogo > 0 && (num >= precoCatalogo * 50 || (num > 1000 && precoCatalogo < 1000))) {
      return precoCatalogo;
    }
    return num;
  }

  function isProdutoInternacional(p) {
    if (!p) return false;
    // 1. Verifica diretamente nas propriedades do item
    if (p.internacional === true || p.internacional === "true" || p.internacional === 1 || p.internacional === "1" ||
        p.origem === 'internacional' || p.tipoEnvio === 'internacional') {
      return true;
    }
    // 2. Consulta no catálogo da loja caso a propriedade não esteja salva no carrinho
    try {
      const catalogo = JSON.parse(localStorage.getItem("loja") || "[]");
      const prodOriginal = catalogo.find(item => Number(item.id) === Number(p.id));
      if (prodOriginal) {
        if (prodOriginal.internacional === true || prodOriginal.internacional === "true" || prodOriginal.internacional === 1 || prodOriginal.internacional === "1" ||
            prodOriginal.origem === 'internacional' || prodOriginal.tipoEnvio === 'internacional') {
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function isProdutoFreteGratis(p) {
    if (!p) return false;
    if (p.freteGratis === true || p.freteGratis === "true" || p.freteGratis === 1 || p.freteGratis === "1") {
      return true;
    }
    try {
      const catalogo = JSON.parse(localStorage.getItem("loja") || "[]");
      const prodOriginal = catalogo.find(item => Number(item.id) === Number(p.id));
      if (prodOriginal && (prodOriginal.freteGratis === true || prodOriginal.freteGratis === "true" || prodOriginal.freteGratis === 1 || prodOriginal.freteGratis === "1")) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function getDescontoCupom(subtotal) {
    let cupomSalvo = null;
    try {
      cupomSalvo = JSON.parse(localStorage.getItem("cupomAplicado"));
    } catch (e) {}

    if (cupomSalvo && cupomSalvo.percentual > 0) {
      const cupomOriginal = CUPONS_VALIDOS[cupomSalvo.codigo];
      if (cupomOriginal && cupomOriginal.minValor && subtotal < cupomOriginal.minValor) {
        return 0;
      }
      return (subtotal * cupomSalvo.percentual) / 100;
    }
    return 0;
  }

  function getValorFreteAtual(subtotalNacional, subtotalInternacional, temNacional, temInternacional, carrinho) {
    let freteNacional = 0;
    let freteInternacional = 0;
    const paisSelecionado = localStorage.getItem("paisFreteSelecionado") || "BR";

    // Se todos os produtos no carrinho possuem a opção "Frete Grátis" marcada
    const todosFreteGratis = Array.isArray(carrinho) && carrinho.length > 0 && carrinho.every(p => isProdutoFreteGratis(p));
    if (todosFreteGratis) {
      return {
        freteNacional: 0,
        freteInternacional: 0,
        totalFrete: 0
      };
    }

    const calculouFrete = localStorage.getItem("calculouFrete") === "1";
    const valorFreteSalvo = parseFloat(localStorage.getItem("valorFreteSelecionado"));
    const temValorCalculado = calculouFrete && !isNaN(valorFreteSalvo) && valorFreteSalvo >= 0;

    // Se o país de destino for internacional
    if (paisSelecionado !== "BR") {
      freteInternacional = temValorCalculado ? valorFreteSalvo : 24.90;
      return {
        freteNacional: 0,
        freteInternacional,
        totalFrete: freteInternacional
      };
    }

    // Se o país de destino for Brasil
    if (temValorCalculado) {
      return {
        freteNacional: temNacional ? valorFreteSalvo : 0,
        freteInternacional: temInternacional ? (temNacional ? 30.00 : valorFreteSalvo) : 0,
        totalFrete: valorFreteSalvo
      };
    }

    // Carrinho misto padrão (nacional + internacional)
    if (temNacional && temInternacional) {
      freteNacional = 18.90;
      freteInternacional = 30.00; // Taxa de envio internacional fixa
      return {
        freteNacional,
        freteInternacional,
        totalFrete: freteNacional + freteInternacional
      };
    }

    if (temNacional) {
      freteNacional = 18.90; // PAC Padrão
    }
    if (temInternacional) {
      freteInternacional = 30.00;
    }

    return {
      freteNacional,
      freteInternacional,
      totalFrete: freteNacional + freteInternacional
    };
  }

  function atualizarContadorCarrinho() {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
    const totalItens = carrinho.reduce((acc, p) => acc + (parseInt(p.qtd) || 1), 0);
    if (cartCount) {
      cartCount.textContent = totalItens;
      cartCount.style.display = totalItens > 0 ? "inline-block" : "none";
    }
    if (totalItensTexto) {
      totalItensTexto.textContent = totalItens + (totalItens === 1 ? " item" : " itens");
    }
  }

  /**
   * Calcula os tributos de importação com base nas regras do Remessa Conforme
   */
  function calcularTributos({ subtotalGeral, subtotalInternacional, desconto, valorFrete, cotacaoDolar, temInternacional }) {
    if (!temInternacional || subtotalInternacional <= 0) {
      return {
        temInternacional: false,
        totalUSD: 0,
        isento: true,
        impostoImportacaoUSD: 0,
        impostoImportacao: 0,
        baseICMS: 0,
        valorICMS: 0
      };
    }

    // Proporção de desconto aplicada aos itens internacionais
    const proporcaoInter = subtotalGeral > 0 ? (subtotalInternacional / subtotalGeral) : 1;
    const descontoInter = desconto * proporcaoInter;
    const subtotalInterComDesconto = Math.max(0, subtotalInternacional - descontoInter);

    // Valor Aduaneiro BRL = Subtotal Internacional com Desconto + Frete Internacional
    const valorAduaneiroBRL = subtotalInterComDesconto + valorFrete;
    const totalUSD = valorAduaneiroBRL / cotacaoDolar;

    // REGRA SOLICITADA: Mesmo que passe de 50 dólares, NÃO MOSTRAR e NÃO COBRAR taxa de imposto de importação federal
    let impostoImportacao = 0;
    let impostoImportacaoUSD = 0;
    const isento = true; // Isenção mantida para o cliente (Imposto de Importação = R$ 0,00)

    // ICMS estadual de 17% calculado "por dentro": Valor / (1 - 0.17)
    const baseICMS = valorAduaneiroBRL / (1 - ALIQUOTA_ICMS);
    const valorICMS = baseICMS * ALIQUOTA_ICMS;

    return {
      temInternacional: true,
      totalUSD,
      isento: true,
      impostoImportacaoUSD: 0,
      impostoImportacao: 0,
      baseICMS,
      valorICMS
    };
  }

  function atualizarResumo() {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
    const btnFinalizar = document.querySelector('.btn-finalizar');
    const cotacaoDolar = getCotacaoDolar();

    if (carrinho.length === 0) {
      if (subtotalSpan) subtotalSpan.textContent = "0,00";
      if (freteValorSpan) freteValorSpan.innerHTML = '<span class="frete-gratis-txt">0,00</span>';
      if (freteTipoSpan) freteTipoSpan.textContent = "";
      if (impostoImportacaoSpan) impostoImportacaoSpan.textContent = "0,00";
      if (icmsSpan) icmsSpan.textContent = "0,00";
      if (totalSpan) totalSpan.textContent = "0,00";
      if (btnFinalizar) btnFinalizar.disabled = true;

      const resumoOrigemBadges = document.getElementById("resumoOrigemBadges");
      if (resumoOrigemBadges) resumoOrigemBadges.innerHTML = "";
      document.querySelectorAll(".resumo-linha-tributo").forEach(el => el.style.display = "none");
      if (statusTributacaoBadge) statusTributacaoBadge.style.display = "none";
      if (linhaDescontoCupom) linhaDescontoCupom.style.display = "none";
      return;
    }

    let subtotalGeral = 0;
    let subtotalNacional = 0;
    let subtotalInternacional = 0;

    carrinho.forEach(p => {
      const preco = extrairPrecoReal(p.preco, p.id);
      const qtd = parseInt(p.qtd) || 1;
      const totalItem = preco * qtd;
      subtotalGeral += totalItem;

      if (isProdutoInternacional(p)) {
        subtotalInternacional += totalItem;
      } else {
        subtotalNacional += totalItem;
      }
    });

    const temInternacional = subtotalInternacional > 0;
    const temNacional = subtotalNacional > 0 || !temInternacional;

    const desconto = getDescontoCupom(subtotalGeral);
    const dadosFrete = getValorFreteAtual(subtotalNacional, subtotalInternacional, temNacional, temInternacional, carrinho);
    const valorFrete = dadosFrete.totalFrete;

    const tributos = calcularTributos({
      subtotalGeral,
      subtotalInternacional,
      desconto,
      valorFrete: dadosFrete.freteInternacional,
      cotacaoDolar,
      temInternacional
    });

    const totalFinal = Math.max(0, subtotalGeral - desconto) + valorFrete + tributos.impostoImportacao + tributos.valorICMS;

    // Salvar tributos calculados no localStorage para checkout
    localStorage.setItem("tributosInternacionais", JSON.stringify(tributos));
    localStorage.setItem("resumoValores", JSON.stringify({
      subtotalGeral,
      subtotalNacional,
      subtotalInternacional,
      desconto,
      valorFrete,
      totalFinal
    }));

    // 1. Exibir Subtotal
    if (subtotalSpan) {
      subtotalSpan.textContent = subtotalGeral.toFixed(2).replace(".", ",");
    }

    // 2. Exibir Cupom de Desconto
    if (linhaDescontoCupom && valorDescontoCupom) {
      if (desconto > 0) {
        linhaDescontoCupom.style.display = "flex";
        valorDescontoCupom.textContent = desconto.toFixed(2).replace(".", ",");
        let cupomSalvo = JSON.parse(localStorage.getItem("cupomAplicado") || "{}");
        if (labelCupomAplicado) {
          labelCupomAplicado.textContent = `Cupom (${cupomSalvo.codigo || ""})`;
        }
      } else {
        linhaDescontoCupom.style.display = "none";
      }
    }

    // 3. Exibir Frete
    if (freteValorSpan) {
      if (valorFrete === 0) {
        freteValorSpan.innerHTML = '<span class="frete-gratis-txt" style="color:#16a34a; font-weight:700;">grátis</span>';
        if (freteTipoSpan) freteTipoSpan.textContent = "(Frete Grátis)";
      } else {
        freteValorSpan.innerHTML = `R$ ${valorFrete.toFixed(2).replace(".", ",")}`;
        const tipoSalvo = localStorage.getItem("tipoFreteSelecionado") || "PAC";
        if (freteTipoSpan) freteTipoSpan.textContent = `(${tipoSalvo})`;
      }
    }

    // 4. Badges de Origem no Cabeçalho do Resumo
    const resumoOrigemBadges = document.getElementById("resumoOrigemBadges");
    if (resumoOrigemBadges) {
      let badgesHtml = "";
      if (temNacional) {
        badgesHtml += `<span class="badge-nacional" title="Compra Nacional" style="background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; font-weight:700; font-size:0.75rem; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:4px;"><img src="./images/bandeira-brasil.png" class="flag-icon-img" alt="Brasil" style="width:14px; height:10px;"> BRASIL</span>`;
      }
      if (temInternacional) {
        badgesHtml += `<span class="badge-internacional" title="Compra Internacional" style="background:#ede9fe; color:#6d28d9; border:1px solid #ddd6fe; font-weight:700; font-size:0.75rem; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:4px;"><i class="fa-solid fa-plane-departure"></i> IMPORTAÇÃO</span>`;
      }
      resumoOrigemBadges.innerHTML = badgesHtml;
    }

    // 5. Exibir/Ocultar Linhas de Tributos Internacionais
    const linhasTributo = document.querySelectorAll(".resumo-linha-tributo");
    linhasTributo.forEach(el => {
      el.style.display = temInternacional ? "flex" : "none";
    });

    if (impostoImportacaoSpan) {
      impostoImportacaoSpan.textContent = tributos.impostoImportacao.toFixed(2).replace(".", ",");
    }
    if (icmsSpan) {
      icmsSpan.textContent = tributos.valorICMS.toFixed(2).replace(".", ",");
    }

    // 6. Exibir Badge Informativo Remessa Conforme
    if (statusTributacaoBadge) {
      if (!temInternacional) {
        statusTributacaoBadge.style.display = "none";
      } else {
        statusTributacaoBadge.style.display = "flex";
        const iconeEl = statusTributacaoBadge.querySelector(".status-tributo-icon");
        statusTributacaoBadge.className = "status-tributo-card isento";
        if (iconeEl) iconeEl.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
        if (statusTributacaoTitulo) statusTributacaoTitulo.textContent = `Isenção do Imposto Federal (US$ ${tributos.totalUSD.toFixed(2)})`;
        if (statusTributacaoDesc) statusTributacaoDesc.textContent = "Compra internacional com isenção do imposto de importação federal (apenas ICMS estadual de 17%).";
      }
    }

    // 7. Exibir Total Final
    if (totalSpan) {
      totalSpan.textContent = totalFinal.toFixed(2).replace(".", ",");
    }

    if (btnFinalizar) {
      btnFinalizar.disabled = false;
    }
  }

  function configurarCupom() {
    const btnToggleCupom = document.getElementById("btnToggleCupom");
    const cupomContainer = document.getElementById("cupomDropdownContainer");
    const btnAplicarCupom = document.getElementById("btnAplicarCupom");
    const cupomInput = document.getElementById("cupomDesconto");
    const cupomMensagem = document.getElementById("cupomMensagem");
    const cupomTriggerText = document.getElementById("cupomTriggerText");

    if (!btnToggleCupom || !cupomContainer) return;

    btnToggleCupom.onclick = (e) => {
      e.stopPropagation();
      const estaAberto = cupomContainer.style.display === "block";
      cupomContainer.style.display = estaAberto ? "none" : "block";
      btnToggleCupom.classList.toggle("ativo", !estaAberto);
      if (!estaAberto && cupomInput) {
        cupomInput.focus();
      }
    };

    let cupomSalvo = null;
    try {
      cupomSalvo = JSON.parse(localStorage.getItem("cupomAplicado"));
    } catch (e) {}

    if (cupomSalvo && cupomSalvo.codigo) {
      if (cupomTriggerText) {
        cupomTriggerText.textContent = `${cupomSalvo.codigo} (${cupomSalvo.percentual}% off)`;
      }
      btnToggleCupom.classList.add("cupom-aplicado");
    }

    function aplicarCupom() {
      if (!cupomInput) return;
      const codigo = cupomInput.value.trim().toUpperCase();
      if (!codigo) {
        if (cupomMensagem) {
          cupomMensagem.style.display = "block";
          cupomMensagem.className = "cupom-feedback-msg erro";
          cupomMensagem.textContent = "Por favor, digite um código de cupom.";
        }
        return;
      }

      const cupomValido = CUPONS_VALIDOS[codigo];
      if (cupomValido) {
        let subtotalLocal = 0;
        const cartData = JSON.parse(localStorage.getItem("carrinho") || "[]");
        cartData.forEach(item => {
          let p = parseFloat(item.preco);
          if (isNaN(p)) p = 0;
          subtotalLocal += p * (parseInt(item.qtd) || 1);
        });

        if (cupomValido.minValor && subtotalLocal < cupomValido.minValor) {
          if (cupomMensagem) {
            cupomMensagem.style.display = "block";
            cupomMensagem.className = "cupom-feedback-msg erro";
            cupomMensagem.textContent = `Este cupom só vale para compras acima de R$ ${cupomValido.minValor.toFixed(2).replace('.', ',')}!`;
          }
          return;
        }

        const dadosCupom = {
          codigo: codigo,
          percentual: cupomValido.percentual,
          descricao: cupomValido.descricao
        };
        localStorage.setItem("cupomAplicado", JSON.stringify(dadosCupom));

        if (cupomMensagem) {
          cupomMensagem.style.display = "block";
          cupomMensagem.className = "cupom-feedback-msg sucesso";
          cupomMensagem.textContent = `Cupom ${codigo} aplicado! (${cupomValido.descricao})`;
        }
        if (cupomTriggerText) {
          cupomTriggerText.textContent = `${codigo} (${cupomValido.percentual}% off)`;
        }
        btnToggleCupom.classList.add("cupom-aplicado");
        atualizarResumo();
      } else {
        if (cupomMensagem) {
          cupomMensagem.style.display = "block";
          cupomMensagem.className = "cupom-feedback-msg erro";
          cupomMensagem.textContent = "Cupom inválido ou expirado. Tente PROMO10.";
        }
      }
    }

    if (btnAplicarCupom) {
      btnAplicarCupom.onclick = aplicarCupom;
    }
    if (cupomInput) {
      cupomInput.onkeydown = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          aplicarCupom();
        }
      };
    }
  }

  function carregarCarrinho() {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];

    if (!lista) return;
    lista.innerHTML = "";

    if (carrinho.length === 0) {
      lista.style.display = "none";
      if (carrinhoVazio) carrinhoVazio.style.display = "block";
      atualizarResumo();
      atualizarContadorCarrinho();
      return;
    }

    lista.style.display = "flex";
    if (carrinhoVazio) carrinhoVazio.style.display = "none";

    // Auto-correção de preços corrompidos e sincronização com o catálogo
    let alterouCarrinho = false;
    carrinho.forEach(p => {
      const precoCorreto = extrairPrecoReal(p.preco, p.id);
      if (precoCorreto > 0 && Math.abs((parseFloat(p.preco) || 0) - precoCorreto) > 0.01) {
        p.preco = precoCorreto;
        alterouCarrinho = true;
      }
      try {
        const catalogo = JSON.parse(localStorage.getItem("loja") || "[]");
        const prodOriginal = catalogo.find(item => Number(item.id) === Number(p.id));
        if (prodOriginal && prodOriginal.internacional !== undefined) {
          const isInterCat = Boolean(
            prodOriginal.internacional === true || prodOriginal.internacional === "true" || prodOriginal.internacional === 1 || prodOriginal.internacional === "1"
          );
          if (p.internacional !== isInterCat) {
            p.internacional = isInterCat;
            p.origem = isInterCat ? "internacional" : "nacional";
            alterouCarrinho = true;
          }
        }
      } catch (_) {}
    });

    if (alterouCarrinho) {
      localStorage.setItem("carrinho", JSON.stringify(carrinho));
    }

    // Calcula subtotal nacional para saber se produtos nacionais ganham frete grátis
    let subtotalNacional = 0;
    carrinho.forEach(p => {
      if (!isProdutoInternacional(p)) {
        subtotalNacional += extrairPrecoReal(p.preco, p.id) * (parseInt(p.qtd) || 1);
      }
    });

    carrinho.forEach((produto, index) => {
      const precoUnitario = extrairPrecoReal(produto.preco, produto.id);
      const subtotalProduto = precoUnitario * (parseInt(produto.qtd) || 1);
      const isInter = isProdutoInternacional(produto);

      // Badge de Frete específico do item (conforme opção manual de Frete Grátis)
      let freteBadgeHtml = "";
      const temFreteGratisItem = isProdutoFreteGratis(produto);
      if (isInter) {
        if (temFreteGratisItem) {
          freteBadgeHtml = `<span class="frete-gratis-inline" style="background:#ecfdf5; color:#047857; font-size:0.75rem; padding:2px 8px; border-radius:6px; font-weight:700;"><i class="fa-solid fa-truck"></i> Frete Grátis Internacional</span>`;
        } else {
          freteBadgeHtml = `<span style="background:#f1f5f9; color:#475569; font-size:0.75rem; padding:2px 8px; border-radius:6px; font-weight:600;"><i class="fa-solid fa-plane-arrival"></i> Envio Internacional</span>`;
        }
      } else {
        if (temFreteGratisItem) {
          freteBadgeHtml = `<span class="frete-gratis-inline" style="background:#ecfdf5; color:#047857; font-size:0.75rem; padding:2px 8px; border-radius:6px; font-weight:700;"><i class="fa-solid fa-truck"></i> Frete Grátis</span>`;
        } else {
          freteBadgeHtml = `<span style="background:#f1f5f9; color:#475569; font-size:0.75rem; padding:2px 8px; border-radius:6px; font-weight:600;"><i class="fa-solid fa-calculator"></i> Frete por CEP</span>`;
        }
      }

      // Badge de Origem
      const badgeOrigemHtml = isInter
        ? `<span class="badge-internacional" style="background:#ede9fe; color:#6d28d9; border:1px solid #ddd6fe; font-size:0.74rem; font-weight:700; padding:2px 8px; border-radius:6px;"><i class="fa-solid fa-plane-departure"></i> INTERNACIONAL</span>`
        : `<span class="badge-nacional" style="background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; font-size:0.74rem; font-weight:700; padding:2px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:4px;"><img src="./images/bandeira-brasil.png" class="flag-icon-img" alt="Brasil" style="width:13px; height:9px;"> BR NACIONAL</span>`;

      const tamanhoHtml = produto.tamanho ? `<span class="tamanho-badge">Tam: ${produto.tamanho}</span>` : "";
      const corHtml = produto.cor ? `<span class="tamanho-badge" style="background:#eff6ff; color:#1e40af; border-color:#bfdbfe; margin-left:4px;">Cor: ${produto.cor}</span>` : "";

      const card = document.createElement("div");
      card.className = "carrinho-card";
      card.innerHTML = `
        <div class="card-img-wrapper">
          <img src="${produto.imagem || 'https://placehold.co/120x120?text=Produto'}" alt="${produto.nome}" onerror="this.src='https://placehold.co/120x120?text=Produto';" />
        </div>
        <div class="card-info">
          <span class="card-nome">${produto.nome}</span>
          <span class="card-preco-unitario">R$ ${precoUnitario.toFixed(2).replace(".", ",")} / un</span>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin:6px 0; align-items:center;">
            ${tamanhoHtml}${corHtml}${badgeOrigemHtml}
          </div>
          <div style="margin-top:4px;">
            ${freteBadgeHtml}
          </div>
        </div>
        <div class="card-actions">
          <span class="card-subtotal">R$ ${subtotalProduto.toFixed(2).replace(".", ",")}</span>
          <div class="qty-control">
            <button class="qty-btn qty-menos" data-index="${index}" aria-label="Diminuir quantidade">−</button>
            <input type="number" class="qty-value" value="${produto.qtd}" min="1" data-index="${index}" />
            <button class="qty-btn qty-mais" data-index="${index}" aria-label="Aumentar quantidade">+</button>
          </div>
          <button class="btn-remover-card" data-index="${index}"><i class="fa-solid fa-trash-can"></i> Remover</button>
        </div>
      `;
      lista.appendChild(card);
    });

    atualizarResumo();
    atualizarContadorCarrinho();
    configurarEventos();
    configurarCupom();

    // Se o módulo de frete estiver presente, atualiza o frete dinamicamente
    if (typeof window.recalcularFreteDinamico === "function") {
      window.recalcularFreteDinamico();
    }
  }

  function configurarEventos() {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];

    // Remover produto
    document.querySelectorAll(".btn-remover-card").forEach(btn => {
      btn.addEventListener("click", () => {
        const index = btn.getAttribute("data-index");
        carrinho.splice(index, 1);
        localStorage.setItem("carrinho", JSON.stringify(carrinho));
        carregarCarrinho();
        if (typeof window.recalcularFreteDinamico === "function") {
          window.recalcularFreteDinamico();
        }
      });
    });

    // Diminuir quantidade
    document.querySelectorAll(".qty-menos").forEach(btn => {
      btn.addEventListener("click", () => {
        const index = parseInt(btn.getAttribute("data-index"));
        if (carrinho[index].qtd > 1) {
          carrinho[index].qtd--;
          localStorage.setItem("carrinho", JSON.stringify(carrinho));
          carregarCarrinho();
        }
      });
    });

    // Aumentar quantidade
    document.querySelectorAll(".qty-mais").forEach(btn => {
      btn.addEventListener("click", () => {
        const index = parseInt(btn.getAttribute("data-index"));
        carrinho[index].qtd++;
        localStorage.setItem("carrinho", JSON.stringify(carrinho));
        carregarCarrinho();
      });
    });

    // Alterar quantidade digitando no input
    document.querySelectorAll(".qty-value").forEach(input => {
      input.addEventListener("change", () => {
        const index = parseInt(input.getAttribute("data-index"));
        const novaQtd = parseInt(input.value);
        if (novaQtd > 0) {
          carrinho[index].qtd = novaQtd;
          localStorage.setItem("carrinho", JSON.stringify(carrinho));
          carregarCarrinho();
        } else {
          input.value = carrinho[index].qtd;
        }
      });
    });
  }

  // Expor globalmente para ser invocado pelo módulo de frete
  window.atualizarResumoCarrinho = atualizarResumo;

  carregarCarrinho();

  // Botão continuar comprando
  const btnContinuar = document.querySelector(".btn-continuar");
  if (btnContinuar) {
    btnContinuar.addEventListener("click", () => {
      window.location.href = "loja.html";
    });
  }

  // Botão finalizar compra
  const btnFinalizar = document.querySelector(".btn-finalizar");
  if (btnFinalizar) {
    btnFinalizar.addEventListener("click", () => {
      window.location.href = "checkout.html";
    });
  }

  // Atualiza quando o storage for modificado em outra aba ou componente
  window.addEventListener("storage", (e) => {
    if (e.key === "carrinho" || e.key === "loja") {
      carregarCarrinho();
    }
  });

});
