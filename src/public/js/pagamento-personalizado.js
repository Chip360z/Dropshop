// Exibe campos personalizados para cada forma de pagamento (integrado com PagBank)

(function() {
  const selectPagamento = document.getElementById('pagamento');
  const cartaoCampos = document.getElementById('cartaoCampos');

  function criarPixInfo() {
    const div = document.createElement('div');
    div.className = 'pagbank-info-preview';
    div.id = 'pixInfoPreview';
    div.innerHTML = `
      <div style="padding: 20px; background: linear-gradient(135deg, #f0fdfa, #ecfdf5); border-radius: 12px; border: 2px solid #99f6e4; text-align: center;">
        <i class="fa-brands fa-pix" style="font-size: 2.5rem; color: #00b4a0; margin-bottom: 10px;"></i>
        <p style="font-weight: 700; color: #0f766e; margin: 0 0 6px;">Pagamento via PIX</p>
        <p style="font-size: 0.85rem; color: #64748b; margin: 0;">Ao confirmar o pedido, o QR Code será gerado automaticamente via PagBank.</p>
      </div>
    `;
    return div;
  }

  function criarBoletoInfo() {
    const div = document.createElement('div');
    div.className = 'pagbank-info-preview';
    div.id = 'boletoInfoPreview';
    div.innerHTML = `
      <div style="padding: 20px; background: linear-gradient(135deg, #fffbeb, #fef3c7); border-radius: 12px; border: 2px solid #fcd34d; text-align: center;">
        <i class="fa-solid fa-barcode" style="font-size: 2.5rem; color: #d97706; margin-bottom: 10px;"></i>
        <p style="font-weight: 700; color: #92400e; margin: 0 0 6px;">Pagamento via Boleto</p>
        <p style="font-size: 0.85rem; color: #64748b; margin: 0;">O boleto com vencimento em 3 dias será gerado ao confirmar o pedido.</p>
      </div>
    `;
    return div;
  }

  const JUROS_PARCELAS_PAGBANK = {
    1: 0,
    2: 2.91,
    3: 4.41,
    4: 5.91,
    5: 7.41,
    6: 8.86,
    7: 10.30,
    8: 11.70,
    9: 13.05,
    10: 14.36,
    11: 15.75,
    12: 17.14
  };

  function obterTotalBaseCheckout() {
    const elTotal = document.getElementById('checkoutTotal') || document.getElementById('resumoTotal') || document.querySelector('.total-valor');
    if (elTotal) {
      const txt = String(elTotal.textContent || '').replace(/R\$/gi, '').replace(/\./g, '').replace(',', '.').trim();
      const n = parseFloat(txt);
      if (!isNaN(n) && n > 0) return n;
    }
    try {
      const car = JSON.parse(localStorage.getItem('carrinho') || '[]');
      const sub = car.reduce((acc, i) => acc + (parseFloat(i.preco) || 0) * (parseInt(i.qtd) || 1), 0);
      const frete = parseFloat(localStorage.getItem('valorFreteSelecionado') || '0') || 0;
      return sub + frete;
    } catch (_) {
      return 0;
    }
  }

  function moedaCheckout(v) {
    return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function garantirBoxParcelamento() {
    let box = document.getElementById('boxParcelamentoCredito');
    if (box) return box;
    if (!cartaoCampos) return null;
    box = document.createElement('div');
    box.id = 'boxParcelamentoCredito';
    box.style.cssText = 'display:none;margin-top:12px;padding:14px;border-radius:12px;background:rgba(15,23,42,0.86);border:1px solid rgba(56,189,248,0.35);';
    box.innerHTML = `
      <label for="parcelasCartaoCheckout" style="display:block;font-size:0.84rem;font-weight:700;color:#e2e8f0;margin-bottom:6px;">
        <i class="fa-solid fa-percent" style="color:#38bdf8;"></i> Parcelas no Cartão de Crédito (com Taxa de Juros)
      </label>
      <select id="parcelasCartaoCheckout" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid rgba(56,189,248,0.35);background:#081326;color:#fff;font-size:0.88rem;"></select>
      <div id="resumoJurosCartaoBox" style="margin-top:10px;padding:10px 12px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);font-size:0.82rem;color:#fde68a;line-height:1.5;"></div>
    `;
    cartaoCampos.appendChild(box);
    box.querySelector('#parcelasCartaoCheckout')?.addEventListener('change', atualizarParcelasCredito);
    return box;
  }

  function atualizarParcelasCredito() {
    garantirBoxParcelamento();
    const sel = document.getElementById('parcelasCartaoCheckout');
    const resumo = document.getElementById('resumoJurosCartaoBox');
    if (!sel) return;
    const base = obterTotalBaseCheckout();
    const valorAtualSel = Number(sel.value || 1);

    sel.innerHTML = Object.keys(JUROS_PARCELAS_PAGBANK).map(nStr => {
      const n = Number(nStr);
      const pctJuros = JUROS_PARCELAS_PAGBANK[n];
      const totalComJuros = base * (1 + pctJuros / 100);
      const valorParcela = totalComJuros / n;
      const labelJuros = pctJuros === 0 ? 'sem juros' : `+${pctJuros.toFixed(2).replace('.', ',')}% juros • Total: ${moedaCheckout(totalComJuros)}`;
      return `<option value="${n}" ${n === valorAtualSel ? 'selected' : ''}>${n}x de ${moedaCheckout(valorParcela)} (${labelJuros})</option>`;
    }).join('');

    const nEscolhido = Number(sel.value || 1);
    const pct = JUROS_PARCELAS_PAGBANK[nEscolhido] || 0;
    const totalFinal = base * (1 + pct / 100);
    const jurosReais = totalFinal - base;
    if (resumo) {
      if (pct === 0) {
        resumo.innerHTML = `✅ <strong>1x à vista sem juros:</strong> você paga exatamente <strong>${moedaCheckout(base)}</strong>.`;
      } else {
        resumo.innerHTML = `💳 <strong>Parcelamento em ${nEscolhido}x com juros (${pct.toFixed(2).replace('.', ',')}%):</strong><br/>Valor do pedido: <strong>${moedaCheckout(base)}</strong> + Juros: <strong>${moedaCheckout(jurosReais)}</strong> = Total no Cartão: <strong style="color:#fff;">${moedaCheckout(totalFinal)}</strong>`;
      }
    }
  }

  document.getElementById('parcelasCartaoCheckout')?.addEventListener('change', atualizarParcelasCredito);

  if (selectPagamento) {
    selectPagamento.addEventListener('change', function() {
      cartaoCampos.style.display = 'none';
      const boxParc = document.getElementById('boxParcelamentoCredito');
      if (boxParc) boxParc.style.display = 'none';

      // Remove previews anteriores
      const prevPix = document.getElementById('pixInfoPreview');
      const prevBoleto = document.getElementById('boletoInfoPreview');
      if (prevPix) prevPix.remove();
      if (prevBoleto) prevBoleto.remove();

      // Remove resultado PagBank anterior ao trocar forma
      const resultado = document.getElementById('pagbankResultado');
      if (resultado) resultado.remove();

      const container = document.getElementById('secaoPagamento') || this.parentElement;
      const btnsNav = container.querySelector('.btns-navegacao');

      if (this.value === 'credito' || this.value === 'debito') {
        cartaoCampos.style.display = 'block';
        if (this.value === 'credito') {
          const boxParcNovo = garantirBoxParcelamento();
          if (boxParcNovo) boxParcNovo.style.display = 'block';
          atualizarParcelasCredito();
        }
      } else if (this.value === 'pix') {
        const el = criarPixInfo();
        if (btnsNav) container.insertBefore(el, btnsNav);
        else container.appendChild(el);
      } else if (this.value === 'boleto') {
        const el = criarBoletoInfo();
        if (btnsNav) container.insertBefore(el, btnsNav);
        else container.appendChild(el);
      }
    });
  }
})();
