/**
 * Página do carrinho de compras — Layout de Cards com Tributação Internacional Remessa Conforme.
 * Lista os produtos escolhidos, recalcula subtotal/desconto/frete/tributos internacionais (Imposto de Importação + ICMS)
 * e permite gerenciar itens do pedido.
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

  // Regras de tributação internacional
  const COTACAO_DOLAR_PADRAO = 5.50;
  const LIMITE_ISENCAO_USD = 50.00;
  const ALIQUOTA_ICMS = 0.17; // 17% unificado nos estados brasileiros
  const ALIQUOTA_IMPORTACAO = 0.60; // 60% alíquota federal
  const DEDUCAO_IMPORTACAO_USD = 20.00; // Dedução legal de US$ 20 para compras acima de US$ 50

  // Cupons disponíveis
  const CUPONS_VALIDOS = {
    "PROMO10": { percentual: 10, descricao: "10% de desconto" },
    "DROPSHOP10": { percentual: 10, descricao: "10% de desconto" },
    "PRIMEIRACOMPRA": { percentual: 15, descricao: "15% de desconto" },
    "DESCONTO5": { percentual: 5, descricao: "5% de desconto" }
  };

  function getCotacaoDolar() {
    const cotacaoSalva = parseFloat(localStorage.getItem("cotacaoDolar"));
    return (cotacaoSalva && !isNaN(cotacaoSalva) && cotacaoSalva > 0) ? cotacaoSalva : COTACAO_DOLAR_PADRAO;
  }

  function getDescontoCupom(subtotal) {
    let cupomSalvo = null;
    try {
      cupomSalvo = JSON.parse(localStorage.getItem("cupomAplicado"));
    } catch (e) {}

    if (cupomSalvo && cupomSalvo.percentual > 0) {
      return (subtotal * cupomSalvo.percentual) / 100;
    }
    return 0;
  }

  function getValorFreteAtual(subtotal) {
    if (subtotal >= 100) return 0;

    const calculouFrete = localStorage.getItem("calculouFrete") === "1";
    const valorFreteSalvo = parseFloat(localStorage.getItem("valorFreteSelecionado"));
    if (calculouFrete && !isNaN(valorFreteSalvo) && valorFreteSalvo > 0) {
      return valorFreteSalvo;
    }

    const tipoFreteSelecionado = localStorage.getItem("tipoFreteSelecionado");
    const tabelaFrete = { PAC: 25, SEDEX: 40, SEDEX10: 55 };
    if (tipoFreteSelecionado && tabelaFrete[tipoFreteSelecionado]) {
      return tabelaFrete[tipoFreteSelecionado];
    }

    return 0;
  }

  function atualizarContadorCarrinho() {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
    const totalItens = carrinho.reduce((acc, p) => acc + p.qtd, 0);
    if (cartCount) {
      cartCount.textContent = totalItens;
      cartCount.style.display = totalItens > 0 ? "inline-block" : "none";
    }
    if (totalItensTexto) {
      totalItensTexto.textContent = totalItens + (totalItens === 1 ? " item" : " itens");
    }
  }

  function calcularTributos({ subtotal, desconto, valorFrete, cotacaoDolar, temInternacional }) {
    const subtotalComDesconto = Math.max(0, subtotal - desconto);
    const valorAduaneiroBRL = subtotalComDesconto + valorFrete;
    const totalUSD = valorAduaneiroBRL / cotacaoDolar;

    let impostoImportacao = 0;
    let impostoImportacaoUSD = 0;
    let baseICMS = 0;
    let valorICMS = 0;
    let isento = true;

    if (temInternacional) {
      isento = totalUSD <= LIMITE_ISENCAO_USD;
      if (!isento) {
        // Acima de US$ 50: 60% com dedução de US$ 20.00
        impostoImportacaoUSD = Math.max(0, (totalUSD * ALIQUOTA_IMPORTACAO) - DEDUCAO_IMPORTACAO_USD);
        impostoImportacao = impostoImportacaoUSD * cotacaoDolar;
      } else {
        // Até US$ 50: isento de Imposto de Importação federal
        impostoImportacaoUSD = 0;
        impostoImportacao = 0;
      }

      // ICMS estadual de 17% calculado "por dentro"
      baseICMS = (valorAduaneiroBRL + impostoImportacao) / (1 - ALIQUOTA_ICMS);
      valorICMS = baseICMS * ALIQUOTA_ICMS;
    }

    const totalFinal = subtotalComDesconto + valorFrete + impostoImportacao + valorICMS;

    return {
      subtotal,
      desconto,
      subtotalComDesconto,
      valorFrete,
      cotacaoDolar,
      totalUSD,
      isento,
      impostoImportacaoUSD,
      impostoImportacao,
      baseICMS,
      valorICMS,
      totalFinal
    };
  }

  function atualizarResumo(subtotal) {
    const btnFinalizar = document.querySelector('.btn-finalizar');
    const cotacaoDolar = getCotacaoDolar();
    const desconto = getDescontoCupom(subtotal);
    const valorFrete = getValorFreteAtual(subtotal);

    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
    const temInternacional = carrinho.some(p => 
      p.internacional === true || p.internacional === "true" || p.internacional === 1 || p.internacional === "1" ||
      p.origem === 'internacional' || p.tipoEnvio === 'internacional' ||
      p.id == 1 || p.id == 5 ||
      (p.sku && (p.sku.includes("0001") || p.sku.includes("0005") || p.sku.includes("0006")))
    );

    const temNacional = carrinho.length === 0 || carrinho.some(p => 
      p.internacional === false || p.internacional === "false" || p.internacional === 0 || p.nacional === true ||
      p.origem === 'nacional' || p.tipoEnvio === 'nacional' ||
      (!p.internacional && p.origem !== 'internacional' && p.tipoEnvio !== 'internacional' && p.id != 1 && p.id != 5)
    );

    const tributos = calcularTributos({ subtotal, desconto, valorFrete, cotacaoDolar, temInternacional });

    // Salvar tributos calculados para uso no checkout
    localStorage.setItem("tributosInternacionais", JSON.stringify(tributos));

    // Exibir subtotal
    if (subtotalSpan) {
      subtotalSpan.textContent = subtotal.toFixed(2).replace(".", ",");
    }

    // Exibir desconto de cupom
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

    // Exibir frete
    if (freteValorSpan) {
      if (subtotal >= 100 || valorFrete === 0) {
        freteValorSpan.innerHTML = '<span class="frete-gratis-txt">grátis</span>';
        if (freteTipoSpan) freteTipoSpan.textContent = "Frete Grátis";
      } else {
        freteValorSpan.innerHTML = `R$ ${valorFrete.toFixed(2).replace(".", ",")}`;
        const tipoFreteSelecionado = localStorage.getItem("tipoFreteSelecionado") || "Padrão";
        if (freteTipoSpan) freteTipoSpan.textContent = tipoFreteSelecionado;
      }
    }

    // Ocultar/exibir caixa de calcular frete (.resumo-frete) - Apenas se houver produto nacional
    const resumoFreteBox = document.querySelector(".resumo-frete");
    if (resumoFreteBox) {
      resumoFreteBox.style.display = temNacional ? "block" : "none";
    }

    // Ocultar/exibir linhas de tributos internacionais - Apenas se houver produto internacional
    const linhasTributo = document.querySelectorAll(".resumo-linha-tributo");
    linhasTributo.forEach(el => {
      el.style.display = temInternacional ? "flex" : "none";
    });

    if (statusTributacaoBadge) {
      statusTributacaoBadge.style.display = temInternacional ? "flex" : "none";
    }

    // Atualizar badges no cabeçalho do Resumo (exibindo ambos se houver produtos nacional e internacional)
    const resumoOrigemBadges = document.getElementById("resumoOrigemBadges");
    if (resumoOrigemBadges) {
      let badgesHtml = "";
      if (temNacional) {
        badgesHtml += `<span class="badge-nacional" title="Compra Nacional"><img src="./images/bandeira-brasil.png" class="flag-icon-img" alt="Brasil"> NACIONAL</span>`;
      }
      if (temInternacional) {
        badgesHtml += `<span class="badge-internacional" title="Compra Internacional"><i class="fa-solid fa-plane-departure"></i> INTERNACIONAL</span>`;
      }
      resumoOrigemBadges.innerHTML = badgesHtml;
    }

    // Exibir tributos
    if (impostoImportacaoSpan) {
      impostoImportacaoSpan.textContent = tributos.impostoImportacao.toFixed(2).replace(".", ",");
    }
    if (icmsSpan) {
      icmsSpan.textContent = tributos.valorICMS.toFixed(2).replace(".", ",");
    }

    // Exibir badge informativo de isenção / tributação
    if (statusTributacaoBadge && statusTributacaoTitulo && statusTributacaoDesc) {
      const iconeEl = statusTributacaoBadge.querySelector(".status-tributo-icon");
      if (tributos.isento) {
        statusTributacaoBadge.className = "status-tributo-card isento";
        if (iconeEl) iconeEl.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
        statusTributacaoTitulo.textContent = `Isenção do Imposto de Importação (US$ ${tributos.totalUSD.toFixed(2)})`;
        statusTributacaoDesc.textContent = "Total abaixo de US$ 50,00 (paga apenas o ICMS estadual de 17%).";
      } else {
        statusTributacaoBadge.className = "status-tributo-card tributado";
        if (iconeEl) iconeEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
        statusTributacaoTitulo.textContent = `Compra Tributada (US$ ${tributos.totalUSD.toFixed(2)})`;
        const statusDescTexto = `Total acima de US$ 50,00: Incide Imposto de Importação federal (60% c/ dedução) + ICMS estadual (17%).`;
        statusTributacaoDesc.textContent = statusDescTexto;
      }
    }

    // Exibir total final
    if (totalSpan) {
      totalSpan.textContent = tributos.totalFinal.toFixed(2).replace(".", ",");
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

    // Toggle dropdown
    btnToggleCupom.onclick = (e) => {
      e.stopPropagation();
      const estaAberto = cupomContainer.style.display === "block";
      cupomContainer.style.display = estaAberto ? "none" : "block";
      btnToggleCupom.classList.toggle("ativo", !estaAberto);
      if (!estaAberto && cupomInput) {
        cupomInput.focus();
      }
    };

    // Restaurar estado de cupom salvo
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
        recalcularTudo();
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
      if (subtotalSpan) subtotalSpan.textContent = "0,00";
      if (freteValorSpan) freteValorSpan.innerHTML = "0,00";
      if (freteTipoSpan) freteTipoSpan.textContent = "-";
      if (impostoImportacaoSpan) impostoImportacaoSpan.textContent = "0,00";
      if (icmsSpan) icmsSpan.textContent = "0,00";
      if (totalSpan) totalSpan.textContent = "0,00";
      const btnFinalizar = document.querySelector('.btn-finalizar');
      if (btnFinalizar) btnFinalizar.disabled = true;
      atualizarContadorCarrinho();
      return;
    }

    lista.style.display = "flex";
    if (carrinhoVazio) carrinhoVazio.style.display = "none";

    // Calcula subtotal geral
    let subtotal = carrinho.reduce((acc, p) => acc + (parseFloat(p.preco) * p.qtd), 0);

    // Monta cada card
    carrinho.forEach((produto, index) => {
      const precoUnitario = parseFloat(produto.preco);
      const subtotalProduto = precoUnitario * produto.qtd;

      let freteHtml = "";
      if (subtotal >= 100) {
        freteHtml = `<div class="card-frete"><span class="frete-gratis-inline"><i class="fa-solid fa-truck"></i> Frete Grátis</span></div>`;
      }

      const isInter = Boolean(
        produto.internacional === true || produto.internacional === "true" || produto.internacional === 1 || produto.internacional === "1" ||
        produto.origem === 'internacional' || produto.tipoEnvio === 'internacional' ||
        produto.id == 1 || produto.id == 5 ||
        (produto.sku && (produto.sku.includes("0001") || produto.sku.includes("0005") || produto.sku.includes("0006"))) ||
        (produto.nome && (produto.nome.toLowerCase().includes("xiaomi") || produto.nome.toLowerCase().includes("smartwatch")))
      );

      const badgeOrigemHtml = isInter
        ? `<span class="badge-internacional" title="Compra Internacional"><i class="fa-solid fa-plane-departure"></i> INTERNACIONAL</span>`
        : `<span class="badge-nacional" title="Produto Nacional"><img src="./images/bandeira-brasil.png" class="flag-icon-img" alt="Brasil"> NACIONAL</span>`;

      const tamanhoHtml = produto.tamanho ? `<span class="tamanho-badge">Tam: ${produto.tamanho}</span>` : "";
      const corHtml = produto.cor ? `<span class="tamanho-badge" style="background:#eff6ff; color:#1e40af; border-color:#bfdbfe; margin-left:4px;">Cor: ${produto.cor}</span>` : "";

      const card = document.createElement("div");
      card.className = "carrinho-card";
      card.innerHTML = `
        <div class="card-img-wrapper">
          <img src="${produto.imagem}" alt="${produto.nome}" />
        </div>
        <div class="card-info">
          <span class="card-nome">${produto.nome}</span>
          <span class="card-preco-unitario">R$ ${precoUnitario.toFixed(2).replace(".", ",")} / un</span>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin:4px 0; align-items:center;">${tamanhoHtml}${corHtml}${badgeOrigemHtml}</div>
          ${freteHtml}
        </div>
        <div class="card-actions">
          <span class="card-subtotal">R$ ${subtotalProduto.toFixed(2).replace(".", ",")}</span>
          <div class="qty-control">
            <button class="qty-btn qty-menos" data-index="${index}">−</button>
            <input type="number" class="qty-value" value="${produto.qtd}" min="1" data-index="${index}" />
            <button class="qty-btn qty-mais" data-index="${index}">+</button>
          </div>
          <button class="btn-remover-card" data-index="${index}"><i class="fa-solid fa-trash-can"></i> Remover</button>
        </div>
      `;
      lista.appendChild(card);
    });

    atualizarResumo(subtotal);
    atualizarContadorCarrinho();
    localStorage.setItem("carrinho", JSON.stringify(carrinho));
    configurarEventos();
    configurarCupom();
  }

  function recalcularTudo() {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
    let subtotal = carrinho.reduce((acc, p) => acc + (parseFloat(p.preco) * p.qtd), 0);
    atualizarResumo(subtotal);
    atualizarContadorCarrinho();
    window.dispatchEvent(new StorageEvent('storage', { key: 'carrinho' }));
  }

  // Expor globalmente para ser chamado quando o frete for recalculado via frete.js
  window.atualizarResumoCarrinho = recalcularTudo;

  function configurarEventos() {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];

    // Remover produto
    document.querySelectorAll(".btn-remover-card").forEach(btn => {
      btn.addEventListener("click", () => {
        const index = btn.getAttribute("data-index");
        carrinho.splice(index, 1);
        localStorage.setItem("carrinho", JSON.stringify(carrinho));
        carregarCarrinho();
      });
    });

    // Botões − e +
    document.querySelectorAll(".qty-menos").forEach(btn => {
      btn.addEventListener("click", () => {
        const index = parseInt(btn.getAttribute("data-index"));
        if (carrinho[index].qtd > 1) {
          carrinho[index].qtd--;
          localStorage.setItem("carrinho", JSON.stringify(carrinho));
          const card = btn.closest(".carrinho-card");
          card.querySelector(".qty-value").value = carrinho[index].qtd;
          const sub = parseFloat(carrinho[index].preco) * carrinho[index].qtd;
          card.querySelector(".card-subtotal").textContent = "R$ " + sub.toFixed(2).replace(".", ",");
          recalcularTudo();
        }
      });
    });

    document.querySelectorAll(".qty-mais").forEach(btn => {
      btn.addEventListener("click", () => {
        const index = parseInt(btn.getAttribute("data-index"));
        carrinho[index].qtd++;
        localStorage.setItem("carrinho", JSON.stringify(carrinho));
        const card = btn.closest(".carrinho-card");
        card.querySelector(".qty-value").value = carrinho[index].qtd;
        const sub = parseFloat(carrinho[index].preco) * carrinho[index].qtd;
        card.querySelector(".card-subtotal").textContent = "R$ " + sub.toFixed(2).replace(".", ",");
        recalcularTudo();
      });
    });

    // Alterar quantidade pelo input direto
    document.querySelectorAll(".qty-value").forEach(input => {
      input.addEventListener("change", () => {
        const index = parseInt(input.getAttribute("data-index"));
        const novaQtd = parseInt(input.value);
        if (novaQtd > 0) {
          carrinho[index].qtd = novaQtd;
          localStorage.setItem("carrinho", JSON.stringify(carrinho));
          const card = input.closest(".carrinho-card");
          const sub = parseFloat(carrinho[index].preco) * carrinho[index].qtd;
          card.querySelector(".card-subtotal").textContent = "R$ " + sub.toFixed(2).replace(".", ",");
          recalcularTudo();
        } else {
          input.value = carrinho[index].qtd;
        }
      });
    });
  }

  carregarCarrinho();

  // Botão continuar
  const btnContinuar = document.querySelector(".btn-continuar");
  if (btnContinuar) {
    btnContinuar.addEventListener("click", () => {
      window.location.href = "loja.html";
    });
  }

  // Atualiza contador em todas as páginas
  atualizarContadorCarrinho();
});




