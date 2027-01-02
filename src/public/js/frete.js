/**
 * =========================================================================
 * SISTEMA DE CÁLCULO DE FRETE NACIONAL E INTERNACIONAL
 * Integração Front-end (Vanilla JS) + Back-end (/api/frete/calcular)
 * =========================================================================
 */

// Formata valor em Real (BRL)
function formatarMoedaFrete(valor) {
  const n = typeof valor === 'number' ? valor : parseFloat(valor) || 0;
  return `R$ ${n.toFixed(2).replace('.', ',')}`;
}

// Formata CEP brasileiro (00000-000)
function formatarCepMascara(valor) {
  const limpo = String(valor || '').replace(/\D/g, '').slice(0, 8);
  if (limpo.length > 5) {
    return `${limpo.slice(0, 5)}-${limpo.slice(5)}`;
  }
  return limpo;
}

// Obtém elemento com fallback de IDs
function obterCampoPais() {
  return document.getElementById('paisFrete') || document.getElementById('selectPaisFrete');
}

function obterCampoCep() {
  return document.getElementById('cepFrete') || document.getElementById('cep');
}

// Determina a URL base do backend (porta 3000 em ambiente local / Live Server)
function getBackendBase() {
  if (typeof window.__API_BASE__ !== 'undefined' && window.__API_BASE__) return window.__API_BASE__;
  const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (isLocalHost && window.location.port !== '3000') {
    return `${window.location.protocol}//${window.location.hostname}:3000`;
  }
  return window.location.origin || '';
}

// Cálculo de contingência local offline/Live Server para garantir resposta imediata
function calcularFreteLocalmente(dadosCarrinho) {
  const { pais = 'BR', cep = '', subtotal = 0, itens = [] } = dadosCarrinho || {};
  const paisUpper = String(pais || 'BR').toUpperCase().trim();
  const subtotalNum = parseFloat(subtotal) || 0;

  const temNacional = Array.isArray(itens) && itens.some(i => (i.origem || '').toLowerCase() === 'nacional');
  const temInternacional = Array.isArray(itens) && itens.some(i => (i.origem || '').toLowerCase() === 'internacional');
  const isMisto = temNacional && temInternacional;

  // 1. Regra de Frete Grátis: se todos os produtos possuem Frete Grátis ativado
  const todosFreteGratis = Array.isArray(itens) && itens.length > 0 && itens.every(i => {
    return i.freteGratis === true || i.freteGratis === "true" || i.freteGratis === 1 || i.freteGratis === "1";
  });
  if (todosFreteGratis) {
    let nomeOpcao = paisUpper === 'BR' ? 'Frete Grátis (Brasil)' : 'Frete Grátis Internacional';
    if (isMisto && paisUpper === 'BR') {
      nomeOpcao = 'Envio Combinado Grátis (Nacional + Internacional)';
    }
    return {
      sucesso: true,
      pais: paisUpper,
      isMisto: isMisto,
      freteGratis: true,
      mensagem: 'Frete Grátis aplicado nos produtos selecionados!',
      opcoes: [
        {
          tipo: isMisto ? 'COMBINADO_GRATIS' : 'GRATIS',
          nome: nomeOpcao,
          transportadora: isMisto ? 'Correios + Envio Internacional' : (paisUpper === 'BR' ? 'Correios / Transportadora' : 'Global Shipping'),
          preco: 0,
          prazo: isMisto ? 'Nacional: 3-5 dias | Inter: 8-15 dias' : (paisUpper === 'BR' ? '3 a 7 dias úteis' : '8 a 15 dias úteis'),
          selecionado: true
        }
      ]
    };
  }

  // 2. Destino Brasil (Nacional, Misto ou Internacional)
  if (paisUpper === 'BR') {
    const cepLimpo = String(cep || '').replace(/\D/g, '');
    const digito = cepLimpo.charAt(0);
    let pacPreco = 18.90;
    let pacPrazo = '4 a 7 dias úteis';
    let sedexPreco = 32.90;
    let sedexPrazo = '1 a 3 dias úteis';

    if (digito === '0' || digito === '1') {
      pacPreco = 14.90; pacPrazo = '2 a 4 dias úteis';
      sedexPreco = 22.50; sedexPrazo = '1 a 2 dias úteis';
    } else if (digito === '2' || digito === '3') {
      pacPreco = 18.90; pacPrazo = '3 a 5 dias úteis';
      sedexPreco = 32.90; sedexPrazo = '1 a 2 dias úteis';
    } else if (digito === '8' || digito === '9') {
      pacPreco = 22.90; pacPrazo = '4 a 6 dias úteis';
      sedexPreco = 39.90; sedexPrazo = '2 a 3 dias úteis';
    } else if (digito === '7') {
      pacPreco = 24.90; pacPrazo = '4 a 7 dias úteis';
      sedexPreco = 44.90; sedexPrazo = '2 a 3 dias úteis';
    } else if (['4', '5', '6'].includes(digito)) {
      pacPreco = 28.90; pacPrazo = '5 a 9 dias úteis';
      sedexPreco = 54.90; sedexPrazo = '2 a 4 dias úteis';
    }

    if (isMisto) {
      const taxaInter = 30.00;
      return {
        sucesso: true,
        pais: 'BR',
        isMisto: true,
        freteGratis: false,
        opcoes: [
          {
            tipo: 'COMBINADO_PAC',
            nome: 'Envio Combinado (Produtos Nacionais + Internacionais)',
            transportadora: 'Correios PAC + Courier Internacional (+ R$ 30,00)',
            preco: Math.round((pacPreco + taxaInter) * 100) / 100,
            prazo: 'Nacional: ' + pacPrazo + ' | Inter: 10 a 18 dias úteis',
            selecionado: true
          },
          {
            tipo: 'COMBINADO_SEDEX',
            nome: 'Envio Combinado Expresso (SEDEX + Courier)',
            transportadora: 'Correios SEDEX + Express Internacional (+ R$ 30,00)',
            preco: Math.round((sedexPreco + taxaInter) * 100) / 100,
            prazo: 'Nacional: ' + sedexPrazo + ' | Inter: 8 a 14 dias úteis',
            selecionado: false
          }
        ]
      };
    }

    if (temInternacional && !temNacional) {
      return {
        sucesso: true,
        pais: 'BR',
        isMisto: false,
        freteGratis: false,
        opcoes: [
          {
            tipo: 'INTER_STANDARD',
            nome: 'Packet Standard Internacional',
            transportadora: 'Postal Global / Receita Federal',
            preco: 29.90,
            prazo: '10 a 18 dias úteis',
            selecionado: true
          },
          {
            tipo: 'INTER_EXPRESS',
            nome: 'DHL Express Internacional',
            transportadora: 'DHL Express',
            preco: 59.90,
            prazo: '4 a 7 dias úteis',
            selecionado: false
          }
        ]
      };
    }

    const jadlogPreco = Math.round((pacPreco + 4.00) * 100) / 100;
    const jadlogPrazo = digito === '0' || digito === '1' ? '2 a 3 dias úteis' : '3 a 5 dias úteis';
    return {
      sucesso: true,
      pais: 'BR',
      isMisto: false,
      freteGratis: false,
      opcoes: [
        {
          tipo: 'PAC',
          nome: 'Correios PAC (Econômico)',
          transportadora: 'Correios / Melhor Envio',
          preco: pacPreco,
          prazo: pacPrazo,
          selecionado: true
        },
        {
          tipo: 'JADLOG',
          nome: 'Jadlog .Package (Transportadora)',
          transportadora: 'Jadlog Express',
          preco: jadlogPreco,
          prazo: jadlogPrazo,
          selecionado: false
        },
        {
          tipo: 'SEDEX',
          nome: 'Correios SEDEX (Expresso)',
          transportadora: 'Correios / Melhor Envio',
          preco: sedexPreco,
          prazo: sedexPrazo,
          selecionado: false
        }
      ]
    };
  }

  // 3. Internacional
  let opcoesInter = [];
  if (paisUpper === 'US' || paisUpper === 'CA') {
    opcoesInter = [
      {
        tipo: 'PACKET_STANDARD',
        nome: 'Packet Standard Internacional',
        transportadora: 'USPS / Postal Global',
        preco: 24.90,
        prazo: '8 a 14 dias úteis',
        selecionado: true
      },
      {
        tipo: 'EXPRESS_COURIER',
        nome: 'DHL Express / FedEx',
        transportadora: 'DHL Express',
        preco: 59.90,
        prazo: '4 a 7 dias úteis',
        selecionado: false
      }
    ];
  } else if (['PT', 'ES', 'GB', 'FR', 'DE', 'IT'].includes(paisUpper)) {
    opcoesInter = [
      {
        tipo: 'EUROPE_STANDARD',
        nome: 'Euro Priority Packet',
        transportadora: 'CTT / Correos / Royal Mail',
        preco: 26.50,
        prazo: '7 a 12 dias úteis',
        selecionado: true
      },
      {
        tipo: 'EUROPE_EXPRESS',
        nome: 'DHL Express Europa',
        transportadora: 'DHL Express',
        preco: 64.90,
        prazo: '3 a 6 dias úteis',
        selecionado: false
      }
    ];
  } else {
    opcoesInter = [
      {
        tipo: 'GLOBAL_STANDARD',
        nome: 'International Standard Delivery',
        transportadora: 'Global Postal Network',
        preco: 29.90,
        prazo: '10 a 18 dias úteis',
        selecionado: true
      },
      {
        tipo: 'GLOBAL_EXPRESS',
        nome: 'DHL Express Worldwide',
        transportadora: 'DHL Express',
        preco: 69.90,
        prazo: '5 a 9 dias úteis',
        selecionado: false
      }
    ];
  }

  return {
    sucesso: true,
    pais: paisUpper,
    freteGratis: false,
    opcoes: opcoesInter
  };
}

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

// Calcula subtotal atual dos itens do carrinho
function calcularSubtotal() {
  let carrinho = [];
  try {
    carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
  } catch (_) {
    carrinho = [];
  }
  return carrinho.reduce((acc, p) => acc + (extrairPrecoReal(p.preco, p.id) * (parseInt(p.qtd) || 1)), 0);
}

// Determina se o produto é internacional ou nacional
function identificarOrigemProduto(item) {
  if (!item) return 'nacional';
  if (
    item.internacional === true || item.internacional === "true" || item.internacional === 1 || item.internacional === "1" ||
    item.origem === 'internacional' || item.tipoEnvio === 'internacional'
  ) {
    return 'internacional';
  }
  try {
    const catalogo = JSON.parse(localStorage.getItem("loja") || "[]");
    const prod = catalogo.find(p => Number(p.id) === Number(item.id));
    if (prod && (prod.internacional === true || prod.internacional === "true" || prod.internacional === 1 || prod.origem === 'internacional')) {
      return 'internacional';
    }
  } catch (_) {}
  return 'nacional';
}

/**
 * Função principal: disparada ao clicar no botão "Calcular" ou pressionar Enter
 */
async function calcularFrete() {
  const selectPais = obterCampoPais();
  const cepInput = obterCampoCep();
  const btnCalcular = document.getElementById("btnCalcularFrete");
  const resultadoFrete = document.getElementById("resultadoFrete");

  const pais = selectPais ? selectPais.value : (localStorage.getItem("paisFreteSelecionado") || "BR");
  const isBrasil = pais === "BR";
  const codigoPostal = cepInput ? cepInput.value.trim() : "";

  let carrinho = [];
  try {
    carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];
  } catch (_) {
    carrinho = [];
  }

  const wrapperPais = document.querySelector(".frete-pais-wrapper");
  const inputGroup = document.querySelector(".frete-input-group");
  const labelFrete = document.querySelector(".resumo-frete label");

  const itensMapeados = carrinho.map(item => {
    const origem = identificarOrigemProduto(item);
    const pesoPadrao = origem === 'internacional' ? 0.8 : 0.5;
    let isFreteGratis = item.freteGratis === true || item.freteGratis === "true" || item.freteGratis === 1 || item.freteGratis === "1";
    try {
      const catalogo = JSON.parse(localStorage.getItem("loja") || "[]");
      const prod = catalogo.find(p => Number(p.id) === Number(item.id));
      if (prod && (prod.freteGratis === true || prod.freteGratis === "true" || prod.freteGratis === 1 || prod.freteGratis === "1")) {
        isFreteGratis = true;
      }
    } catch (_) {}
    return {
      id: Number(item.id),
      nome: item.nome || "Produto",
      origem: origem,
      peso: parseFloat(item.peso) || pesoPadrao,
      qtd: parseInt(item.qtd) || 1,
      freteGratis: isFreteGratis
    };
  });

  // Se o carrinho estiver vazio, oculta as opções de frete
  if (!carrinho.length) {
    localStorage.removeItem("tipoFreteSelecionado");
    localStorage.removeItem("valorFreteSelecionado");
    localStorage.removeItem("prazoFreteSelecionado");
    localStorage.removeItem("calculouFrete");
    if (resultadoFrete) resultadoFrete.innerHTML = "";
    return;
  }

  // Se TODOS os produtos do carrinho têm frete grátis, não precisa de CEP nem país:
  const todosPossuemFreteGratis = itensMapeados.length > 0 && itensMapeados.every(i => i.freteGratis);
  if (todosPossuemFreteGratis) {
    if (wrapperPais) wrapperPais.style.display = "none";
    if (inputGroup) inputGroup.style.display = "none";
    if (labelFrete) labelFrete.style.display = "none";
    const resLoc = calcularFreteLocalmente({ pais, cep: "", subtotal: calcularSubtotal(), itens: itensMapeados });
    if (resLoc && resLoc.opcoes) {
      renderizarOpcoesFrete(resLoc.opcoes, pais);
    }
    return;
  }

  // Se tem produtos que pagam frete, exibe os campos de CEP/País normalmente
  if (wrapperPais) wrapperPais.style.display = "";
  if (inputGroup) inputGroup.style.display = "";
  if (labelFrete) labelFrete.style.display = "";

  // Limpa frete grátis residual caso o carrinho atual tenha produtos que pagam frete
  const tipoSalvoAtual = localStorage.getItem("tipoFreteSelecionado") || "";
  const valorSalvoAtual = parseFloat(localStorage.getItem("valorFreteSelecionado"));
  if (tipoSalvoAtual.includes("GRATIS") || valorSalvoAtual === 0) {
    localStorage.removeItem("tipoFreteSelecionado");
    localStorage.removeItem("valorFreteSelecionado");
    localStorage.removeItem("prazoFreteSelecionado");
    localStorage.removeItem("calculouFrete");
    if (typeof window.atualizarResumoCarrinho === "function") {
      window.atualizarResumoCarrinho();
    }
  }

  // 1. Validação básica antes de enviar
  if (!codigoPostal) {
    localStorage.removeItem("cepDestino");
    localStorage.removeItem("tipoFreteSelecionado");
    localStorage.removeItem("valorFreteSelecionado");
    localStorage.removeItem("prazoFreteSelecionado");
    localStorage.removeItem("calculouFrete");
    if (typeof window.atualizarResumoCarrinho === "function") {
      window.atualizarResumoCarrinho();
    }
    if (resultadoFrete) {
      resultadoFrete.innerHTML = "";
    }
    return;
  }

  if (isBrasil && codigoPostal.replace(/\D/g, '').length !== 8) {
    if (resultadoFrete) {
      resultadoFrete.innerHTML = `
        <div style="color: #dc2626; font-size: 0.82rem; margin-top: 6px; padding: 6px 10px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px;">
          <i class="fa-solid fa-triangle-exclamation"></i> Digite um CEP válido com 8 dígitos (ex: 01310-100).
        </div>
      `;
    }
    return;
  }

  // 2. Feedback visual de carregamento (Loading)
  if (btnCalcular) {
    btnCalcular.disabled = true;
    btnCalcular.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Calculando...`;
  }
  if (resultadoFrete) {
    resultadoFrete.innerHTML = `
      <div style="text-align: center; padding: 12px; color: #64748b; font-size: 0.85rem;">
        <i class="fa-solid fa-spinner fa-spin"></i> Consultando cotação de frete ${isBrasil ? 'nacional' : 'internacional'}...
      </div>
    `;
  }

  // 3. Estrutura dos dados do carrinho para cotação
  const dadosCarrinho = {
    pais: selectPais ? selectPais.value : 'BR',
    cep: codigoPostal,
    subtotal: calcularSubtotal(),
    itens: itensMapeados
  };

  let dados = null;

  try {
    // 4. Envio ao servidor back-end via fetch() com suporte a Live Server e porta 3000
    const apiBase = getBackendBase();
    try {
      const resposta = await fetch(`${apiBase}/api/frete/calcular`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(dadosCarrinho)
      });

      if (resposta && resposta.ok) {
        const texto = await resposta.text();
        if (texto && texto.trim().startsWith('{')) {
          dados = JSON.parse(texto);
        }
      }
    } catch (redeErr) {
      console.warn("Back-end inacessível no momento, aplicando contingência local de frete:", redeErr);
    }

    // Se o back-end estiver offline ou não retornou sucesso, executa contingência local imediata
    if (!dados || !dados.sucesso || !Array.isArray(dados.opcoes)) {
      dados = calcularFreteLocalmente(dadosCarrinho);
    }

    if (!dados || !dados.sucesso || !dados.opcoes || dados.opcoes.length === 0) {
      throw new Error("Não foi possível cotar o frete para este código postal.");
    }

    // Salva o país e CEP utilizados
    localStorage.setItem("paisFreteSelecionado", pais);
    localStorage.setItem("cepDestino", codigoPostal);

    // 5. Renderizar opções retornadas
    renderizarOpcoesFrete(dados.opcoes, dados.pais || pais);

  } catch (erro) {
    if (resultadoFrete) {
      resultadoFrete.innerHTML = `
        <div style="color: #dc2626; font-size: 0.82rem; margin-top: 6px; padding: 8px 10px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px;">
          <i class="fa-solid fa-triangle-exclamation"></i> ${erro.message}
        </div>
      `;
    }
  } finally {
    // 6. Restaura estado do botão
    if (btnCalcular) {
      btnCalcular.disabled = false;
      btnCalcular.innerHTML = "Calcular";
    }
  }
}

/**
 * Monta e renderiza os cards com as opções de frete (PAC, SEDEX, DHL, etc.)
 */
function renderizarOpcoesFrete(opcoes, paisCodigo) {
  const resultadoFrete = document.getElementById("resultadoFrete");
  const selectPais = obterCampoPais();
  if (!resultadoFrete) return;

  if (!opcoes || opcoes.length === 0) {
    resultadoFrete.innerHTML = `
      <div style="color: #64748b; font-size: 0.85rem; padding: 8px; text-align: center;">
        Nenhuma opção de entrega encontrada para este local.
      </div>
    `;
    return;
  }

  const isBrasil = (paisCodigo || (selectPais ? selectPais.value : "BR")) === "BR";
  const tipoSalvo = localStorage.getItem("tipoFreteSelecionado");
  const opcaoPadrao = opcoes.find(op => op.tipo === tipoSalvo) || opcoes[0];

  // Se todos os produtos possuem Frete Grátis ativado:
  // Oculta a caixa de cálculo de CEP/País e exibe apenas o card informativo de Frete Grátis
  const wrapperPais = document.querySelector(".frete-pais-wrapper");
  const inputGroup = document.querySelector(".frete-input-group");
  const labelFrete = document.querySelector(".resumo-frete label");

  const todasGratis = opcoes.length > 0 && opcoes.every(op => Number(op.preco) === 0);
  if (todasGratis) {
    selecionarFrete(opcaoPadrao.tipo, 0, opcaoPadrao.prazo);
    if (wrapperPais) wrapperPais.style.display = "none";
    if (inputGroup) inputGroup.style.display = "none";
    if (labelFrete) labelFrete.style.display = "none";
    resultadoFrete.innerHTML = `
      <div class="frete-gratis-confirmado" style="display:flex; align-items:center; justify-content:space-between; gap:10px; background:#ecfdf5; border:1.5px solid #a7f3d0; border-radius:10px; padding:10px 14px; margin-top:4px;">
        <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:0;">
          <div style="width:30px; height:30px; border-radius:50%; background:#d1fae5; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
            <i class="fa-solid fa-truck-fast" style="color:#059669; font-size:0.9rem;"></i>
          </div>
          <div style="min-width:0;">
            <strong style="display:block; font-size:0.86rem; color:#065f46; font-weight:700; line-height:1.2;">${opcaoPadrao.nome}</strong>
            <span style="font-size:0.75rem; color:#047857; display:block; margin-top:2px;">Prazo estimado: ${opcaoPadrao.prazo} • Nenhuma taxa de frete</span>
          </div>
        </div>
        <span style="font-weight:900; color:#047857; font-size:0.82rem; white-space:nowrap; flex-shrink:0; background:#a7f3d0; padding:4px 9px; border-radius:6px; letter-spacing:0.5px;">
          GRÁTIS
        </span>
      </div>
    `;
    return;
  }

  // Se tem produtos que pagam frete: garante que os campos de CEP e país estejam visíveis
  if (wrapperPais) wrapperPais.style.display = "";
  if (inputGroup) inputGroup.style.display = "";
  if (labelFrete) labelFrete.style.display = "";

  // Quando o produto/carrinho cobra frete: exibe as opções para escolha
  let html = `<div class="frete-opcoes-lista" style="display:flex; flex-direction:column; gap:8px; margin-top:8px;">`;

  opcoes.forEach((op) => {
    const isAtiva = op.tipo === opcaoPadrao.tipo;
    const isGratis = op.preco === 0;
    const icone = op.tipo.includes('SEDEX') || op.tipo.includes('EXPRESS') ? '🚀' : (isBrasil ? '📦' : '✈️');

    html += `
      <label class="frete-opcao ${isAtiva ? 'frete-opcao-ativa' : ''}" style="cursor:pointer; width:100%; box-sizing:border-box; display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 12px; border:1.5px solid ${isAtiva ? '#2563eb' : '#e2e8f0'}; border-radius:10px; background:${isAtiva ? '#f0f7ff' : '#ffffff'}; transition:all 0.2s;">
        <div style="display:flex; align-items:flex-start; gap:10px; flex:1; min-width:0;">
          <input type="radio" name="opcaoFrete" value="${op.preco}" data-tipo="${op.tipo}" data-prazo="${op.prazo || ''}" ${isAtiva ? "checked" : ""} style="accent-color:#2563eb; width:16px; height:16px; margin:2px 0 0; flex-shrink:0;">
          <div style="flex:1; min-width:0;">
            <strong style="display:block; font-size:0.84rem; color:#0f172a; line-height:1.3; white-space:normal; word-break:break-word;">${icone} ${op.nome}</strong>
            <span style="font-size:0.74rem; color:#475569; display:block; margin-top:3px; line-height:1.35; white-space:normal; word-break:break-word;">${op.transportadora ? `${op.transportadora}<br>` : ''}<strong>Prazo de chegada: ${op.prazo}</strong></span>
          </div>
        </div>
        <span style="font-weight:800; color:${isGratis ? '#16a34a' : '#2563eb'}; font-size:0.9rem; white-space:nowrap; flex-shrink:0; text-align:right;">
          ${isGratis ? 'GRÁTIS' : formatarMoedaFrete(op.preco)}
        </span>
      </label>
    `;
  });

  html += `</div>`;
  resultadoFrete.innerHTML = html;

  // Vincula evento de troca nos rádios
  document.querySelectorAll("input[name='opcaoFrete']").forEach(radio => {
    radio.addEventListener("change", (e) => {
      const tipoEscolhido = e.target.getAttribute("data-tipo");
      const prazoEscolhido = e.target.getAttribute("data-prazo") || "";
      const precoEscolhido = parseFloat(e.target.value) || 0;
      selecionarFrete(tipoEscolhido, precoEscolhido, prazoEscolhido);

      document.querySelectorAll(".frete-opcao").forEach(card => card.classList.remove("frete-opcao-ativa"));
      const cardPai = e.target.closest(".frete-opcao");
      if (cardPai) cardPai.classList.add("frete-opcao-ativa");
    });
  });

  // Aplica a opção padrão selecionada
  selecionarFrete(opcaoPadrao.tipo, opcaoPadrao.preco, opcaoPadrao.prazo);
}

/**
 * Atualiza o frete escolhido no localStorage e no resumo do carrinho
 */
function selecionarFrete(tipo, preco, prazo = "") {
  const valorFreteEl = document.getElementById("valorFrete");
  const tipoFreteEl = document.getElementById("tipoFreteSelecionado");

  localStorage.setItem("tipoFreteSelecionado", tipo);
  localStorage.setItem("valorFreteSelecionado", preco.toString());
  if (prazo) localStorage.setItem("prazoFreteSelecionado", prazo);
  localStorage.setItem("calculouFrete", "1");

  if (valorFreteEl) {
    valorFreteEl.innerHTML = preco === 0
      ? '<span class="frete-gratis-txt" style="color:#16a34a; font-weight:700;">grátis</span>'
      : formatarMoedaFrete(preco);
  }

  if (tipoFreteEl) {
    const prazoSalvo = prazo || localStorage.getItem("prazoFreteSelecionado") || "";
    tipoFreteEl.textContent = prazoSalvo ? `(${tipo} • Prazo: ${prazoSalvo})` : `(${tipo})`;
  }

  // Recalcula totais do carrinho
  if (typeof window.atualizarResumoCarrinho === "function") {
    window.atualizarResumoCarrinho();
  }
}

/**
 * Atualiza visual e comportamentos de acordo com o país selecionado
 */
function atualizarConfiguracaoPais() {
  const selectPais = obterCampoPais();
  const prefixoBandeira = document.getElementById("prefixoBandeiraPais");
  const cepInput = obterCampoCep();
  const labelFreteTexto = document.getElementById("labelFreteTexto");

  if (!selectPais || !cepInput) return;

  const opt = selectPais.options[selectPais.selectedIndex];
  const bandeira = opt ? opt.getAttribute("data-bandeira") || "🇧🇷" : "🇧🇷";
  const placeholder = opt ? opt.getAttribute("data-placeholder") || "00000-000" : "00000-000";
  const isBrasil = selectPais.value === "BR";

  if (prefixoBandeira) {
    prefixoBandeira.textContent = bandeira;
  }

  cepInput.placeholder = placeholder;

  if (isBrasil) {
    cepInput.maxLength = 9;
    if (labelFreteTexto) labelFreteTexto.textContent = "Calcular frete (CEP)";
    cepInput.value = formatarCepMascara(cepInput.value);
  } else {
    cepInput.maxLength = 15;
    if (labelFreteTexto) labelFreteTexto.textContent = `Calcular frete (${opt ? opt.text.trim() : 'Internacional'})`;
  }

  localStorage.setItem("paisFreteSelecionado", selectPais.value);
}

/**
 * Inicialização e vinculação de eventos
 */
function inicializarEventosFrete() {
  const selectPais = obterCampoPais();
  const cepInput = obterCampoCep();
  const btnCalcular = document.getElementById("btnCalcularFrete");

  if (!cepInput && !btnCalcular) return;

  // 1. Restaura país salvo
  const paisSalvo = localStorage.getItem("paisFreteSelecionado") || "BR";
  if (selectPais) {
    selectPais.value = paisSalvo;
    atualizarConfiguracaoPais();

    selectPais.addEventListener("change", () => {
      atualizarConfiguracaoPais();
      if (cepInput && cepInput.value.trim().length > 0) {
        calcularFrete();
      }
    });
  }

  // 2. Input de CEP / Código Postal com máscara
  if (cepInput) {
    cepInput.addEventListener("input", (e) => {
      const paisAtual = selectPais ? selectPais.value : "BR";
      const resultadoFreteEl = document.getElementById("resultadoFrete");
      if (paisAtual === "BR") {
        e.target.value = formatarCepMascara(e.target.value);
        const digitos = e.target.value.replace(/\D/g, '');
        if (digitos.length === 8) {
          calcularFrete();
        } else {
          localStorage.removeItem("cepDestino");
          localStorage.removeItem("tipoFreteSelecionado");
          localStorage.removeItem("valorFreteSelecionado");
          localStorage.removeItem("prazoFreteSelecionado");
          localStorage.removeItem("calculouFrete");
          if (resultadoFreteEl) resultadoFreteEl.innerHTML = "";
          if (typeof window.atualizarResumoCarrinho === "function") {
            window.atualizarResumoCarrinho();
          }
        }
      } else {
        e.target.value = e.target.value.toUpperCase();
        if (!e.target.value.trim()) {
          localStorage.removeItem("cepDestino");
          localStorage.removeItem("tipoFreteSelecionado");
          localStorage.removeItem("valorFreteSelecionado");
          localStorage.removeItem("prazoFreteSelecionado");
          localStorage.removeItem("calculouFrete");
          if (resultadoFreteEl) resultadoFreteEl.innerHTML = "";
          if (typeof window.atualizarResumoCarrinho === "function") {
            window.atualizarResumoCarrinho();
          }
        }
      }
    });

    cepInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        calcularFrete();
      }
    });
  }

  // 3. Clique no botão "Calcular"
  if (btnCalcular) {
    btnCalcular.addEventListener("click", calcularFrete);
  }

  // 4. Restaura CEP digitado anteriormente
  const cepSalvo = localStorage.getItem("cepDestino");
  if (cepSalvo && cepInput) {
    cepInput.value = (paisSalvo === "BR") ? formatarCepMascara(cepSalvo) : cepSalvo;
  }

  // 5. Verificação inicial (se já tiver frete calculado ou se tem frete grátis garantido)
  calcularFrete();
}

// Expõe globalmente para quando o carrinho mudar de quantidade
window.recalcularFreteDinamico = function () {
  calcularFrete();
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", inicializarEventosFrete);
} else {
  inicializarEventosFrete();
}
