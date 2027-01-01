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
    "PRIMEIRACOMPRA": { percentual: 15, descricao: "15% de desconto", minValor: 0, usoUnico: true },
    "DESCONTO5": { percentual: 5, descricao: "5% de desconto", minValor: 0 },
    "MIX120": { percentual: 15, descricao: "15% OFF", minValor: 200 },
    "MIX315": { percentual: 20, descricao: "20% OFF", minValor: 2500 },
    "MIX445": { percentual: 25, descricao: "25% OFF", minValor: 3900 },
    "BEMVINDO": { percentual: 10, descricao: "10% na primeira compra", minValor: 0, usoUnico: true }
  };

  function getChaveCuponsUsados() {
    const idUser = (localStorage.getItem("email") || localStorage.getItem("clienteId") || "anonimo").trim().toLowerCase();
    return `mix_cupons_usados_${idUser}`;
  }

  function getCuponsUsados() {
    try {
      const porUsuario = JSON.parse(localStorage.getItem(getChaveCuponsUsados()) || "[]");
      const geral = JSON.parse(localStorage.getItem("mix_cupons_usados_geral") || "[]");
      return Array.from(new Set([...(Array.isArray(porUsuario) ? porUsuario : []), ...(Array.isArray(geral) ? geral : [])]));
    } catch (_) {
      return [];
    }
  }

  function cupomJaUsado(codigo) {
    const cod = String(codigo || "").toUpperCase();
    if (getCuponsUsados().includes(cod)) return true;
    // Se for cupom de boas-vindas / primeira compra, verifica também se o cliente já concluiu algum pedido
    if (cod === "BEMVINDO" || cod === "PRIMEIRACOMPRA") {
      try {
        const clienteIdAtual = localStorage.getItem("clienteId");
        const pedidos = JSON.parse(localStorage.getItem("mixPedidosCliente") || "[]");
        if (clienteIdAtual && Array.isArray(pedidos)) {
          const jaComprou = pedidos.some(p => String(p.clienteId) === String(clienteIdAtual) && String(p.status || "").toLowerCase() !== "cancelado");
          if (jaComprou) return true;
        }
      } catch (_) {}
    }
    return false;
  }

  function registrarCupomUsado(codigo) {
    const cod = String(codigo || "").toUpperCase();
    if (!cod) return;
    try {
      const chave = getChaveCuponsUsados();
      const lista = JSON.parse(localStorage.getItem(chave) || "[]");
      if (!lista.includes(cod)) {
        lista.push(cod);
        localStorage.setItem(chave, JSON.stringify(lista));
      }
      const geral = JSON.parse(localStorage.getItem("mix_cupons_usados_geral") || "[]");
      if (!geral.includes(cod)) {
        geral.push(cod);
        localStorage.setItem("mix_cupons_usados_geral", JSON.stringify(geral));
      }
    } catch (_) {}
  }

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
    // 1. Consulta primeiro o catálogo atualizado da loja para respeitar alterações de origem
    try {
      const catalogo = JSON.parse(localStorage.getItem("loja") || "[]");
      const prodOriginal = catalogo.find(item => Number(item.id) === Number(p.id));
      if (prodOriginal) {
        if (prodOriginal.origem === 'nacional' || prodOriginal.internacional === false || prodOriginal.internacional === "false" || prodOriginal.internacional === 0 || prodOriginal.internacional === "0") {
          return false;
        }
        if (prodOriginal.internacional === true || prodOriginal.internacional === "true" || prodOriginal.internacional === 1 || prodOriginal.internacional === "1" ||
            prodOriginal.origem === 'internacional' || prodOriginal.tipoEnvio === 'internacional') {
          return true;
        }
      }
    } catch (_) {}
    // 2. Fallback para propriedades salvas no item do carrinho
    if (p.origem === 'nacional' || p.internacional === false || p.internacional === "false" || p.internacional === 0 || p.internacional === "0") {
      return false;
    }
    if (p.internacional === true || p.internacional === "true" || p.internacional === 1 || p.internacional === "1" ||
        p.origem === 'internacional' || p.tipoEnvio === 'internacional') {
      return true;
    }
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
      if (cupomOriginal && cupomOriginal.usoUnico && cupomJaUsado(cupomSalvo.codigo)) {
        localStorage.removeItem("cupomAplicado");
        return 0;
      }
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
    // Como não é frete grátis (todosFreteGratis é false), não aceita valor 0 residual de frete grátis anterior
    const temValorCalculado = calculouFrete && !isNaN(valorFreteSalvo) && valorFreteSalvo > 0;

    // Se o país de destino for internacional
    if (paisSelecionado !== "BR") {
      freteInternacional = temValorCalculado ? valorFreteSalvo : 24.90;
      return {
        freteNacional: 0,
        freteInternacional,
        totalFrete: freteInternacional
      };
    }

    const itensInter = Array.isArray(carrinho) ? carrinho.filter(isProdutoInternacional) : [];
    const interFreteGratis = itensInter.length > 0 && itensInter.every(isProdutoFreteGratis);

    // Se o país de destino for Brasil
    if (temValorCalculado) {
      return {
        freteNacional: temNacional ? valorFreteSalvo : 0,
        freteInternacional: (temInternacional && !interFreteGratis) ? (temNacional ? 30.00 : valorFreteSalvo) : 0,
        totalFrete: valorFreteSalvo
      };
    }

    // Carrinho misto padrão (nacional + internacional)
    if (temNacional && temInternacional) {
      freteNacional = 18.90;
      freteInternacional = interFreteGratis ? 0 : 30.00;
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
      freteInternacional = interFreteGratis ? 0 : 30.00;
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

    // REGRA REMESSA CONFORME:
    // • Até US$ 50,00: Isenção de Imposto de Importação federal (R$ 0,00)
    // • Acima de US$ 50,00: Alíquota federal de 60% com dedução legal de US$ 20,00
    let impostoImportacao = 0;
    let impostoImportacaoUSD = 0;
    let isento = true;

    if (totalUSD > 50) {
      isento = false;
      impostoImportacaoUSD = Math.max(0, totalUSD * 0.60 - 20.00);
      impostoImportacao = impostoImportacaoUSD * cotacaoDolar;
    }

    // ICMS estadual de 17% calculado "por dentro": (Valor Aduaneiro + Imposto Importação) / (1 - 0.17)
    const baseICMS = (valorAduaneiroBRL + impostoImportacao) / (1 - ALIQUOTA_ICMS);
    const valorICMS = baseICMS * ALIQUOTA_ICMS;

    return {
      temInternacional: true,
      totalUSD,
      isento,
      impostoImportacaoUSD,
      impostoImportacao,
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
      const svgFlagBR = '<svg width="15" height="10" viewBox="0 0 18 12" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:inline-block;vertical-align:middle;border-radius:2px;flex-shrink:0;"><rect width="18" height="12" fill="#009c3b"/><polygon points="9,1.2 16.2,6 9,10.8 1.8,6" fill="#ffdf00"/><circle cx="9" cy="6" r="2.7" fill="#002776"/><path d="M6.4 5.5 Q9 4.5 11.6 6.2" stroke="#ffffff" stroke-width="0.65" fill="none"/></svg>';
      let badgesHtml = "";
      if (temNacional) {
        badgesHtml += `<span class="badge-nacional" title="Compra Nacional" style="background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; font-weight:800; font-size:0.74rem; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:5px;">${svgFlagBR} NACIONAL</span>`;
      }
      if (temInternacional) {
        badgesHtml += `<span class="badge-internacional" title="Compra Internacional" style="background:#eff6ff; color:#1e40af; border:1px solid #bfdbfe; font-weight:800; font-size:0.74rem; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:5px;"><i class="fa-solid fa-plane-departure"></i> IMPORTAÇÃO</span>`;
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
        if (tributos.isento) {
          statusTributacaoBadge.className = "status-tributo-card isento";
          if (iconeEl) iconeEl.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
          if (statusTributacaoTitulo) statusTributacaoTitulo.textContent = `Isenção do Imposto Federal (US$ ${tributos.totalUSD.toFixed(2)})`;
          if (statusTributacaoDesc) statusTributacaoDesc.textContent = "Compra internacional até US$ 50,00: isenta do imposto federal (apenas ICMS estadual de 17%).";
        } else {
          statusTributacaoBadge.className = "status-tributo-card tributado";
          if (iconeEl) iconeEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
          if (statusTributacaoTitulo) statusTributacaoTitulo.textContent = `Acima de US$ 50,00 — Imposto Aplicado (US$ ${tributos.totalUSD.toFixed(2)})`;
          if (statusTributacaoDesc) statusTributacaoDesc.textContent = "Alíquota federal de 60% com dedução de US$ 20,00 + ICMS estadual de 17% (Remessa Conforme).";
        }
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
        if (cupomValido.usoUnico && cupomJaUsado(codigo)) {
          if (cupomMensagem) {
            cupomMensagem.style.display = "block";
            cupomMensagem.className = "cupom-feedback-msg erro";
            cupomMensagem.textContent = `O cupom ${codigo} é válido apenas uma vez por cliente e já foi utilizado!`;
          }
          return;
        }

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

    const svgFlagBrasil = '<svg width="16" height="11" viewBox="0 0 18 12" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:block;border-radius:2px;flex-shrink:0;"><rect width="18" height="12" fill="#009c3b"/><polygon points="9,1.2 16.2,6 9,10.8 1.8,6" fill="#ffdf00"/><circle cx="9" cy="6" r="2.7" fill="#002776"/><path d="M6.4 5.5 Q9 4.5 11.6 6.2" stroke="#ffffff" stroke-width="0.65" fill="none"/></svg>';

    // Agrupa visualmente Nacional vs Internacional quando houver os dois no carrinho
    const itensNacionais = [];
    const itensInternacionais = [];
    carrinho.forEach((p, idx) => {
      if (isProdutoInternacional(p)) itensInternacionais.push({ produto: p, index: idx });
      else itensNacionais.push({ produto: p, index: idx });
    });

    const grupos = [];
    if (itensNacionais.length > 0) {
      grupos.push({
        titulo: `${svgFlagBrasil} <span>Produtos Nacionais (Envio do Brasil)</span>`,
        corBorda: "rgba(16, 185, 129, 0.35)",
        itens: itensNacionais
      });
    }
    if (itensInternacionais.length > 0) {
      grupos.push({
        titulo: `<i class="fa-solid fa-plane-departure" style="color:#60a5fa;"></i> <span>Produtos Internacionais (Importação)</span>`,
        corBorda: "rgba(59, 130, 246, 0.35)",
        itens: itensInternacionais
      });
    }

    grupos.forEach(grupo => {
      const headerGrupo = document.createElement("div");
      headerGrupo.className = "carrinho-grupo-header";
      headerGrupo.style.cssText = `display:flex;align-items:center;gap:8px;padding:8px 12px;margin:4px 0 6px;border-radius:10px;background:rgba(15,23,42,0.55);border:1px solid ${grupo.corBorda};font-size:0.82rem;font-weight:800;color:#e2e8f0;letter-spacing:0.02em;`;
      headerGrupo.innerHTML = grupo.titulo;
      lista.appendChild(headerGrupo);

      grupo.itens.forEach(({ produto, index }) => {
        const precoUnitario = extrairPrecoReal(produto.preco, produto.id);
        const subtotalProduto = precoUnitario * (parseInt(produto.qtd) || 1);
        const isInter = isProdutoInternacional(produto);

        // Badge de Frete específico do item (conforme opção manual de Frete Grátis)
        let freteBadgeHtml = "";
        const temFreteGratisItem = isProdutoFreteGratis(produto);
        if (isInter) {
          if (temFreteGratisItem) {
            freteBadgeHtml = `<span class="frete-gratis-inline" style="background:#ecfdf5; color:#047857; font-size:0.75rem; padding:3px 9px; border-radius:6px; font-weight:700; display:inline-flex; align-items:center; gap:5px;"><i class="fa-solid fa-truck"></i> Frete Grátis Internacional • 10 a 18 dias úteis</span>`;
          } else {
            freteBadgeHtml = `<span style="background:#eff6ff; color:#1e40af; font-size:0.75rem; padding:3px 9px; border-radius:6px; font-weight:600; display:inline-flex; align-items:center; gap:5px;"><i class="fa-solid fa-plane-arrival"></i> Envio Internacional • 10 a 18 dias úteis (ou 4-7d DHL)</span>`;
          }
        } else {
          if (temFreteGratisItem) {
            freteBadgeHtml = `<span class="frete-gratis-inline" style="background:#ecfdf5; color:#047857; font-size:0.75rem; padding:3px 9px; border-radius:6px; font-weight:700; display:inline-flex; align-items:center; gap:5px;"><i class="fa-solid fa-truck"></i> Frete Grátis • 3 a 7 dias úteis</span>`;
          } else {
            freteBadgeHtml = `<span style="background:#f1f5f9; color:#334155; font-size:0.75rem; padding:3px 9px; border-radius:6px; font-weight:600; display:inline-flex; align-items:center; gap:5px;"><i class="fa-solid fa-calculator"></i> Frete por CEP (PAC / Jadlog / SEDEX)</span>`;
          }
        }

        // Badge de Origem
        const badgeOrigemHtml = isInter
          ? `<span class="badge-internacional" style="background:#eff6ff; color:#1e40af; border:1px solid #bfdbfe; font-size:0.74rem; font-weight:800; padding:2px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:5px;"><i class="fa-solid fa-plane-departure"></i> INTERNACIONAL</span>`
          : `<span class="badge-nacional" style="background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; font-size:0.74rem; font-weight:800; padding:2px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:5px;">${svgFlagBrasil} NACIONAL</span>`;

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

  // Botão finalizar compra — exige login e cadastro completo antes de concluir a venda
  function getApiBaseCarrinho() {
    if (window.API_BASE) return String(window.API_BASE).replace(/\/$/, "");
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
      return `${window.location.protocol}//${window.location.hostname}:3000`;
    }
    return window.location.origin;
  }

  function abrirModalCompletarCadastroSite(dadosAtuais, onComplete) {
    const existing = document.getElementById("mixCompleteRegModal");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "mixCompleteRegModal";
    overlay.style.cssText = "position:fixed;inset:0;z-index:10050;background:rgba(4,9,20,0.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;";
    overlay.innerHTML = `
      <div style="width:100%;max-width:460px;background:#0f1d32;color:#f1f5f9;border:1px solid rgba(0,208,255,0.35);border-radius:20px;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,0.6);max-height:90vh;overflow-y:auto;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <h3 style="margin:0;font-size:1.15rem;color:#ffffff;"><i class="fa-solid fa-user-check" style="color:#00d0ff;"></i> Complete seu Cadastro</h3>
          <button type="button" id="mixCloseCompleteReg" style="background:none;border:none;color:#94a3b8;font-size:1.4rem;cursor:pointer;">&times;</button>
        </div>
        <p style="margin:0 0 14px;font-size:0.85rem;color:#cbd5e1;line-height:1.45;">
          Para concluir sua venda com segurança e entrega garantida, preencha os dados que faltam no seu cadastro:
        </p>
        <form id="mixCompleteRegForm" style="display:flex;flex-direction:column;gap:10px;">
          <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;">CPF *</label>
          <input id="mcrCpf" type="text" value="${dadosAtuais.cpf || ""}" placeholder="000.000.000-00" required style="padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;" />
          <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;">Telefone / WhatsApp *</label>
          <input id="mcrTel" type="tel" value="${dadosAtuais.telefone || ""}" placeholder="(00) 00000-0000" required style="padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;" />
          <div style="display:grid;grid-template-columns:1fr 90px;gap:8px;">
            <div>
              <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;display:block;margin-bottom:4px;">CEP *</label>
              <input id="mcrCep" type="text" value="${dadosAtuais.cep || ""}" placeholder="00000-000" required style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;" />
            </div>
            <div>
              <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;display:block;margin-bottom:4px;">UF *</label>
              <input id="mcrEstado" type="text" maxlength="2" value="${dadosAtuais.estado || ""}" placeholder="SP" required style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;text-transform:uppercase;" />
            </div>
          </div>
          <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;">Rua / Avenida *</label>
          <input id="mcrRua" type="text" value="${dadosAtuais.rua || ""}" placeholder="Nome da rua" required style="padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;" />
          <div style="display:grid;grid-template-columns:100px 1fr;gap:8px;">
            <div>
              <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;display:block;margin-bottom:4px;">Número *</label>
              <input id="mcrNumero" type="text" value="${dadosAtuais.numero || ""}" placeholder="123" required style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;" />
            </div>
            <div>
              <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;display:block;margin-bottom:4px;">Bairro *</label>
              <input id="mcrBairro" type="text" value="${dadosAtuais.bairro || ""}" placeholder="Centro" required style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;" />
            </div>
          </div>
          <p id="mcrMsg" style="margin:2px 0;font-size:0.82rem;min-height:18px;color:#fbbf24;"></p>
          <button type="submit" style="padding:12px;border:none;border-radius:12px;background:linear-gradient(135deg,#0284c7,#00d0ff);color:#fff;font-weight:800;font-size:0.95rem;cursor:pointer;">
            Salvar Cadastro e Continuar Compra
          </button>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector("#mixCloseCompleteReg").addEventListener("click", () => overlay.remove());
    overlay.querySelector("#mixCompleteRegForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const msgEl = overlay.querySelector("#mcrMsg");
      msgEl.textContent = "Salvando dados no cadastro...";
      const payload = {
        clienteId: localStorage.getItem("clienteId") || null,
        email: localStorage.getItem("email") || "",
        cpf: overlay.querySelector("#mcrCpf").value.trim(),
        telefone: overlay.querySelector("#mcrTel").value.trim(),
        cep: overlay.querySelector("#mcrCep").value.trim(),
        estado: overlay.querySelector("#mcrEstado").value.trim().toUpperCase(),
        rua: overlay.querySelector("#mcrRua").value.trim(),
        numero: overlay.querySelector("#mcrNumero").value.trim(),
        bairro: overlay.querySelector("#mcrBairro").value.trim()
      };
      try {
        await fetch(`${getApiBaseCarrinho()}/api/cliente/completar-cadastro`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      } catch (_) {}
      localStorage.setItem("clienteCPF", payload.cpf);
      localStorage.setItem("clienteTelefone", payload.telefone);
      overlay.remove();
      onComplete();
    });
  }

  function abrirPopupLoginNecessario() {
    const existing = document.getElementById("mixLoginReqOverlay");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "mixLoginReqOverlay";
    overlay.style.cssText = "position:fixed;inset:0;z-index:10060;background:rgba(4,9,20,0.78);backdrop-filter:blur(7px);display:flex;align-items:center;justify-content:center;padding:16px;";
    overlay.innerHTML = `
      <div style="width:100%;max-width:400px;background:linear-gradient(160deg,#0f1d32 0%,#091324 100%);border:1px solid rgba(0,208,255,0.38);border-radius:20px;padding:28px 24px 22px;text-align:center;color:#f8fafc;box-shadow:0 24px 60px rgba(0,0,0,0.6);">
        <div style="width:56px;height:56px;margin:0 auto 14px;border-radius:16px;background:linear-gradient(135deg,#0284c7,#00d0ff);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;box-shadow:0 8px 22px rgba(0,208,255,0.35);">
          <i class="fa-solid fa-user-lock"></i>
        </div>
        <h3 style="margin:0 0 8px;font-size:1.2rem;font-weight:800;color:#fff;">Entre na sua Conta</h3>
        <p style="margin:0 0 20px;font-size:0.9rem;line-height:1.5;color:#cbd5e1;">
          Para finalizar sua compra com segurança, entre na sua conta ou faça seu cadastro agora mesmo.
        </p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" id="mixLoginReqVoltar" style="flex:1;min-width:110px;padding:11px 14px;border-radius:12px;border:1px solid rgba(148,163,184,0.35);background:rgba(30,41,59,0.8);color:#e2e8f0;font-weight:700;cursor:pointer;">Voltar</button>
          <button type="button" id="mixLoginReqIr" style="flex:1;min-width:150px;padding:11px 16px;border-radius:12px;border:none;background:linear-gradient(135deg,#0284c7,#00d0ff);color:#fff;font-weight:800;cursor:pointer;box-shadow:0 6px 18px rgba(0,208,255,0.32);">Entrar / Cadastrar</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector("#mixLoginReqVoltar").addEventListener("click", () => overlay.remove());
    overlay.querySelector("#mixLoginReqIr").addEventListener("click", () => {
      window.location.href = "login-cliente.html";
    });
    overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
  }

  const btnFinalizar = document.querySelector(".btn-finalizar");
  if (btnFinalizar) {
    btnFinalizar.addEventListener("click", async () => {
      const token = localStorage.getItem("token");
      const email = localStorage.getItem("email");
      if (!token || !email) {
        localStorage.setItem("checkoutPendente", "1");
        abrirPopupLoginNecessario();
        return;
      }

      try {
        const res = await fetch(`${getApiBaseCarrinho()}/api/cliente/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const cli = await res.json();
          const faltando = !cli.cpf || !cli.telefone || !cli.cep || !cli.rua || !cli.numero || !cli.bairro || !cli.estado;
          if (faltando) {
            abrirModalCompletarCadastroSite(cli, () => {
              // Registra cupom de uso único (ex: BEMVINDO) ao ir para finalização da compra
      try {
        const cupomAtual = JSON.parse(localStorage.getItem("cupomAplicado") || "null");
        if (cupomAtual && cupomAtual.codigo && CUPONS_VALIDOS[cupomAtual.codigo]?.usoUnico) {
          registrarCupomUsado(cupomAtual.codigo);
        }
      } catch (_) {}

      window.location.href = "checkout.html";
            });
            return;
          }
        }
      } catch (_) {}

      // Registra cupom de uso único (ex: BEMVINDO) ao ir para finalização da compra
      try {
        const cupomAtual = JSON.parse(localStorage.getItem("cupomAplicado") || "null");
        if (cupomAtual && cupomAtual.codigo && CUPONS_VALIDOS[cupomAtual.codigo]?.usoUnico) {
          registrarCupomUsado(cupomAtual.codigo);
        }
      } catch (_) {}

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
