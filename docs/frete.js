/**
 * Exibição e seleção de frete do carrinho/checkout.
 * Exibe automaticamente as 3 opções de frete com preços e prazos quando subtotal < 100,
 * e concede Frete Grátis automaticamente quando subtotal >= 100.
 */
document.addEventListener("DOMContentLoaded", () => {

  const TABELA_FRETE = {
    PAC: { nome: "📦 PAC", preco: 18.90, prazo: "3 a 5 dias úteis" },
    SEDEX: { nome: "🚀 SEDEX", preco: 32.90, prazo: "1 a 2 dias úteis" },
    SEDEX10: { nome: "⚡ SEDEX 10", preco: 48.90, prazo: "1 dia útil" }
  };

  const resultadoFrete = document.getElementById("resultadoFrete");
  const resumoSubtotal = document.getElementById("resumoSubtotal");
  const valorFreteEl = document.getElementById("valorFrete");
  const tipoFreteEl = document.getElementById("tipoFreteSelecionado");
  const resumoTotal = document.getElementById("resumoTotal");

  const formatarValor = valor => (valor ? valor.toFixed(2).replace(".", ",") : "0,00");

  function getSubtotal() {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
    return carrinho.reduce((acc, p) => acc + (parseFloat(p.preco) * p.qtd), 0);
  }

  // Ocultar campo de input de CEP e o botão "Calcular"
  function ocultarFormularioCep() {
    const inputGroup = document.querySelector(".frete-input-group");
    if (inputGroup) {
      inputGroup.style.display = "none";
    }
    const labelCep = document.querySelector(".resumo-frete label");
    if (labelCep) {
      labelCep.innerHTML = '<i class="fa-solid fa-truck-fast"></i> Opções de Entrega / Frete';
    }
  }

  function atualizarOpcoesFrete() {
    ocultarFormularioCep();
    const subtotal = getSubtotal();

    if (resumoSubtotal) resumoSubtotal.textContent = formatarValor(subtotal);

    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
    const temNacional = carrinho.length === 0 || carrinho.some(p => 
      p.internacional === false || p.internacional === "false" || p.internacional === 0 || p.nacional === true ||
      p.origem === 'nacional' || p.tipoEnvio === 'nacional' ||
      (!p.internacional && p.origem !== 'internacional' && p.tipoEnvio !== 'internacional' && p.id != 1 && p.id != 5)
    );

    const resumoFreteBox = document.querySelector(".resumo-frete");
    if (resumoFreteBox) {
      resumoFreteBox.style.display = temNacional ? "block" : "none";
    }

    if (subtotal >= 100) {
      // FRETE GRÁTIS
      localStorage.setItem("tipoFreteSelecionado", "GRATIS");
      localStorage.setItem("valorFreteSelecionado", "0");
      localStorage.setItem("calculouFrete", "1");

      if (resultadoFrete) {
        resultadoFrete.innerHTML = `
          <div class="frete-gratis" style="font-size:1.05em;padding:12px 14px;margin:8px 0;background:linear-gradient(90deg,#e0ffe6,#b2f2d7);color:#15803d;border:1.5px solid #86efac;border-radius:12px;box-shadow:0 2px 10px rgba(34,197,94,0.15);text-align:center;font-weight:700;">
            🚚 Você ganhou Frete Grátis (compras acima de R$ 100,00)!
          </div>
        `;
      }
      if (valorFreteEl) valorFreteEl.innerHTML = '<span class="frete-gratis-txt" style="color:#16a34a;font-weight:700;">grátis</span>';
      if (tipoFreteEl) tipoFreteEl.textContent = "Frete Grátis";
      if (window.atualizarResumoCarrinho) window.atualizarResumoCarrinho();
      return;
    }

    // PRODUTO ABAIXO DE 100 REAIS: Exibe os 3 tipos de frete para escolha
    let tipoSalvo = localStorage.getItem("tipoFreteSelecionado");
    if (!tipoSalvo || !TABELA_FRETE[tipoSalvo]) {
      tipoSalvo = "PAC";
      localStorage.setItem("tipoFreteSelecionado", "PAC");
      localStorage.setItem("valorFreteSelecionado", TABELA_FRETE.PAC.preco.toString());
      localStorage.setItem("calculouFrete", "1");
    }

    const valorAtual = TABELA_FRETE[tipoSalvo] ? TABELA_FRETE[tipoSalvo].preco : TABELA_FRETE.PAC.preco;

    if (resultadoFrete) {
      resultadoFrete.innerHTML = `
        <p style="font-weight:700;margin:6px 0 10px;color:#334155;font-size:0.95em;">Escolha o frete para a sua entrega:</p>
        <div class="frete-opcao-card" style="display:flex;flex-direction:column;gap:8px;">
          <label style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:${tipoSalvo==='PAC'?'#f0f9ff':'#ffffff'};border:1.5px solid ${tipoSalvo==='PAC'?'#0284c7':'#cbd5e1'};border-radius:10px;transition:all 0.2s;">
            <div style="display:flex;align-items:center;gap:10px;">
              <input type="radio" name="freteRadioSelect" value="PAC" ${tipoSalvo==='PAC'?'checked':''} style="accent-color:#0284c7;width:18px;height:18px;">
              <div>
                <strong style="color:#0f172a;font-size:0.95em;">📦 PAC (Econômico)</strong>
                <span style="display:block;font-size:0.8em;color:#64748b;">Prazo: 3 a 5 dias úteis</span>
              </div>
            </div>
            <span style="font-weight:700;color:#0284c7;font-size:0.95em;">R$ 18,90</span>
          </label>

          <label style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:${tipoSalvo==='SEDEX'?'#f0fdf4':'#ffffff'};border:1.5px solid ${tipoSalvo==='SEDEX'?'#16a34a':'#cbd5e1'};border-radius:10px;transition:all 0.2s;">
            <div style="display:flex;align-items:center;gap:10px;">
              <input type="radio" name="freteRadioSelect" value="SEDEX" ${tipoSalvo==='SEDEX'?'checked':''} style="accent-color:#16a34a;width:18px;height:18px;">
              <div>
                <strong style="color:#0f172a;font-size:0.95em;">🚀 SEDEX (Rápido)</strong>
                <span style="display:block;font-size:0.8em;color:#64748b;">Prazo: 1 a 2 dias úteis</span>
              </div>
            </div>
            <span style="font-weight:700;color:#16a34a;font-size:0.95em;">R$ 32,90</span>
          </label>

          <label style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:${tipoSalvo==='SEDEX10'?'#fffbe7':'#ffffff'};border:1.5px solid ${tipoSalvo==='SEDEX10'?'#d97706':'#cbd5e1'};border-radius:10px;transition:all 0.2s;">
            <div style="display:flex;align-items:center;gap:10px;">
              <input type="radio" name="freteRadioSelect" value="SEDEX10" ${tipoSalvo==='SEDEX10'?'checked':''} style="accent-color:#d97706;width:18px;height:18px;">
              <div>
                <strong style="color:#0f172a;font-size:0.95em;">⚡ SEDEX 10 (Express)</strong>
                <span style="display:block;font-size:0.8em;color:#64748b;">Prazo: 1 dia útil</span>
              </div>
            </div>
            <span style="font-weight:700;color:#d97706;font-size:0.95em;">R$ 48,90</span>
          </label>
        </div>
      `;

      // Eventos nos radios de seleção
      document.querySelectorAll("input[name='freteRadioSelect']").forEach(radio => {
        radio.addEventListener("change", (e) => {
          const novoTipo = e.target.value;
          const novoValor = TABELA_FRETE[novoTipo].preco;
          localStorage.setItem("tipoFreteSelecionado", novoTipo);
          localStorage.setItem("valorFreteSelecionado", novoValor.toString());
          localStorage.setItem("calculouFrete", "1");

          atualizarOpcoesFrete();
        });
      });
    }

    if (valorFreteEl) valorFreteEl.textContent = formatarValor(valorAtual);
    if (tipoFreteEl) tipoFreteEl.textContent = tipoSalvo;
    if (window.atualizarResumoCarrinho) window.atualizarResumoCarrinho();
  }

  atualizarOpcoesFrete();

  window.addEventListener("storage", (e) => {
    if (e.key === "carrinho") {
      atualizarOpcoesFrete();
    }
  });
});
