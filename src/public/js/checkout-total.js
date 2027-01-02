// Preenche o valor total da compra no checkout com base no carrinho, cupom, frete e tributos internacionais (Remessa Conforme)
(function() {
  const COTACAO_DOLAR_PADRAO = 5.50;
  const LIMITE_ISENCAO_USD = 50.00;
  const ALIQUOTA_ICMS = 0.17;
  const ALIQUOTA_IMPORTACAO = 0.60;
  const DEDUCAO_IMPORTACAO_USD = 20.00;

  function getSubtotal() {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
    return carrinho.reduce((acc, p) => acc + (parseFloat(p.preco) * p.qtd), 0);
  }

  function getFrete() {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
    const todosFreteGratis = carrinho.length > 0 && carrinho.every(p => {
      if (p.freteGratis === true || p.freteGratis === "true" || p.freteGratis === 1 || p.freteGratis === "1") return true;
      try {
        const catalogo = JSON.parse(localStorage.getItem("loja")) || [];
        const item = catalogo.find(c => Number(c.id) === Number(p.id));
        if (item && (item.freteGratis === true || item.freteGratis === "true" || item.freteGratis === 1 || item.freteGratis === "1")) return true;
      } catch (_) {}
      return false;
    });
    if (todosFreteGratis) return 0;
    const valor = parseFloat(localStorage.getItem('valorFreteSelecionado'));
    return (!isNaN(valor) && valor > 0) ? valor : 0;
  }

  function getDesconto(subtotal) {
    try {
      const cupom = JSON.parse(localStorage.getItem('cupomAplicado'));
      if (cupom && cupom.percentual > 0) {
        return (subtotal * cupom.percentual) / 100;
      }
    } catch(e) {}
    return 0;
  }

  function calcularTributos(subtotal, desconto, frete, temInternacional) {
    const cotacaoSalva = parseFloat(localStorage.getItem("cotacaoDolar"));
    const cotacaoDolar = (!isNaN(cotacaoSalva) && cotacaoSalva > 0) ? cotacaoSalva : COTACAO_DOLAR_PADRAO;
    const subtotalComDesconto = Math.max(0, subtotal - desconto);
    const valorAduaneiroBRL = subtotalComDesconto + frete;
    const totalUSD = valorAduaneiroBRL / cotacaoDolar;

    let impostoImportacao = 0;
    let valorICMS = 0;
    if (temInternacional) {
      const baseICMS = valorAduaneiroBRL / (1 - ALIQUOTA_ICMS);
      valorICMS = baseICMS * ALIQUOTA_ICMS;
    }

    const totalFinal = subtotalComDesconto + frete + impostoImportacao + valorICMS;

    return {
      totalUSD,
      isento: true,
      impostoImportacao: 0,
      valorICMS,
      totalFinal
    };
  }

  function atualizarTotalCheckout() {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
    const temInternacional = carrinho.some(p => 
      p.internacional === true || p.internacional === "true" || p.internacional === 1 || p.internacional === "1" ||
      p.origem === 'internacional' || p.tipoEnvio === 'internacional' ||
      p.id == 1 || p.id == 5 ||
      (p.sku && (p.sku.includes("0001") || p.sku.includes("0005") || p.sku.includes("0006")))
    );

    const subtotal = getSubtotal();
    const frete = getFrete();
    const desconto = getDesconto(subtotal);
    const tributos = calcularTributos(subtotal, desconto, frete, temInternacional);

    const subtotalEl = document.getElementById('sidebarSubtotal');
    if (subtotalEl) subtotalEl.textContent = 'R$ ' + subtotal.toFixed(2).replace('.', ',');

    const freteEl = document.getElementById('resumoFreteCheckout');
    if (freteEl) {
      if (frete === 0) {
        freteEl.innerHTML = '<span style="color:#16a34a;font-weight:700;">Grátis</span>';
      } else {
        freteEl.textContent = 'R$ ' + frete.toFixed(2).replace('.', ',');
      }
    }

    const impostoEl = document.getElementById('sidebarImpostoImportacao');
    if (impostoEl) {
      const linhaImposto = impostoEl.closest('.sidebar-linha');
      if (linhaImposto) linhaImposto.style.display = temInternacional ? 'flex' : 'none';
      impostoEl.textContent = 'R$ ' + tributos.impostoImportacao.toFixed(2).replace('.', ',');
    }

    const icmsEl = document.getElementById('sidebarICMS');
    if (icmsEl) {
      const linhaICMS = icmsEl.closest('.sidebar-linha');
      if (linhaICMS) linhaICMS.style.display = temInternacional ? 'flex' : 'none';
      icmsEl.textContent = 'R$ ' + tributos.valorICMS.toFixed(2).replace('.', ',');
    }

    const descontoLinha = document.getElementById('sidebarDescontoLinha');
    if (descontoLinha) {
      if (desconto > 0) {
        descontoLinha.style.display = 'flex';
        const descValorEl = descontoLinha.querySelector('.valor-desconto');
        if (descValorEl) descValorEl.textContent = '- R$ ' + desconto.toFixed(2).replace('.', ',');
      } else {
        descontoLinha.style.display = 'none';
      }
    }

    const totalEl = document.getElementById('totalResumo');
    if (totalEl) {
      totalEl.textContent = tributos.totalFinal.toFixed(2).replace('.', ',');
    }
  }

  document.addEventListener('DOMContentLoaded', atualizarTotalCheckout);
  window.addEventListener('storage', function(e) {
    if (['carrinho', 'tipoFreteSelecionado', 'valorFreteSelecionado', 'cupomAplicado'].includes(e.key)) {
      atualizarTotalCheckout();
    }
  });
})();


