document.addEventListener("DOMContentLoaded", () => {
  const isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  const apiBase = isLocal ? "http://localhost:3000" : location.origin;

  const JUROS_PAGBANK = {
    1: 0, 2: 2.91, 3: 4.41, 4: 5.91, 5: 7.41, 6: 8.86,
    7: 10.30, 8: 11.70, 9: 13.05, 10: 14.36, 11: 15.75, 12: 17.14
  };

  const COTACAO_DOLAR_PADRAO = 5.50;
  const ALIQUOTA_ICMS = 0.17;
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

  function cupomJaUsado(codigo) {
    const cod = String(codigo || "").toUpperCase();
    try {
      const porUsuario = JSON.parse(localStorage.getItem(getChaveCuponsUsados()) || "[]");
      const geral = JSON.parse(localStorage.getItem("mix_cupons_usados_geral") || "[]");
      if ((Array.isArray(porUsuario) && porUsuario.includes(cod)) || (Array.isArray(geral) && geral.includes(cod))) {
        return true;
      }
      if (cod === "BEMVINDO" || cod === "PRIMEIRACOMPRA") {
        const clienteIdAtual = localStorage.getItem("clienteId");
        const pedidos = JSON.parse(localStorage.getItem("mixPedidosCliente") || "[]");
        if (clienteIdAtual && Array.isArray(pedidos)) {
          const jaComprou = pedidos.some(p => String(p.clienteId) === String(clienteIdAtual) && String(p.status || "").toLowerCase() !== "cancelado");
          if (jaComprou) return true;
        }
      }
    } catch (_) {}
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

  let metodoAtual = "pix";
  let carrinho = [];
  try { carrinho = JSON.parse(localStorage.getItem("carrinho") || "[]"); } catch (_) {}

  function moeda(v) {
    return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function getCotacaoDolar() {
    const cotacaoSalva = parseFloat(localStorage.getItem("cotacaoDolar"));
    return (cotacaoSalva && !isNaN(cotacaoSalva) && cotacaoSalva > 0) ? cotacaoSalva : COTACAO_DOLAR_PADRAO;
  }

  function isProdutoInternacional(p) {
    if (!p) return false;
    try {
      const catalogo = JSON.parse(localStorage.getItem("loja") || "[]");
      const prodOriginal = catalogo.find(item => Number(item.id) === Number(p.id));
      if (prodOriginal) {
        if (prodOriginal.origem === "nacional" || prodOriginal.internacional === false || prodOriginal.internacional === "false" || prodOriginal.internacional === 0 || prodOriginal.internacional === "0") {
          return false;
        }
        if (prodOriginal.internacional === true || prodOriginal.internacional === "true" || prodOriginal.internacional === 1 || prodOriginal.internacional === "1" ||
            prodOriginal.origem === "internacional" || prodOriginal.tipoEnvio === "internacional") {
          return true;
        }
      }
    } catch (_) {}
    if (p.origem === "nacional" || p.internacional === false || p.internacional === "false" || p.internacional === 0 || p.internacional === "0") {
      return false;
    }
    return !!(p.internacional === true || p.internacional === "true" || p.internacional === 1 || p.internacional === "1" ||
      p.origem === "internacional" || p.tipoEnvio === "internacional");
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

  function obterDadosCupom(subtotal) {
    try {
      const cupom = JSON.parse(localStorage.getItem("cupomAplicado") || "null");
      if (cupom && cupom.codigo && cupom.percentual > 0) {
        const regra = CUPONS_VALIDOS[String(cupom.codigo).toUpperCase()];
        if (regra && regra.usoUnico && cupomJaUsado(cupom.codigo)) {
          localStorage.removeItem("cupomAplicado");
          return { codigo: "", percentual: 0, desconto: 0 };
        }
        if (regra && regra.minValor && subtotal < regra.minValor) {
          return { codigo: "", percentual: 0, desconto: 0 };
        }
        return {
          codigo: cupom.codigo || "",
          percentual: Number(cupom.percentual) || 0,
          desconto: (subtotal * Number(cupom.percentual)) / 100
        };
      }
    } catch (_) {}
    return { codigo: "", percentual: 0, desconto: 0 };
  }

  function obterFreteDetalhes(temNacional, temInternacional) {
    const todosFreteGratis = Array.isArray(carrinho) && carrinho.length > 0 && carrinho.every(isProdutoFreteGratis);
    if (todosFreteGratis) {
      return { freteNacional: 0, freteInternacional: 0, totalFrete: 0, tipoLabel: "(Frete Grátis)" };
    }

    const paisSelecionado = localStorage.getItem("paisFreteSelecionado") || "BR";
    const calculouFrete = localStorage.getItem("calculouFrete") === "1";
    const valorFreteSalvo = parseFloat(localStorage.getItem("valorFreteSelecionado"));
    const temValorCalculado = calculouFrete && !isNaN(valorFreteSalvo) && valorFreteSalvo > 0;

    if (paisSelecionado !== "BR") {
      const fi = temValorCalculado ? valorFreteSalvo : 24.90;
      return { freteNacional: 0, freteInternacional: fi, totalFrete: fi, tipoLabel: `(${localStorage.getItem("tipoFreteSelecionado") || "Internacional"})` };
    }

    const itensInter = carrinho.filter(isProdutoInternacional);
    const interFreteGratis = itensInter.length > 0 && itensInter.every(isProdutoFreteGratis);

    if (temValorCalculado) {
      const fn = temNacional ? valorFreteSalvo : 0;
      const fi = (temInternacional && !interFreteGratis) ? (temNacional ? 30.00 : valorFreteSalvo) : 0;
      return {
        freteNacional: fn,
        freteInternacional: fi,
        totalFrete: valorFreteSalvo,
        tipoLabel: `(${localStorage.getItem("tipoFreteSelecionado") || "PAC"})`
      };
    }

    if (temNacional && temInternacional) {
      const fn = 18.90;
      const fi = interFreteGratis ? 0 : 30.00;
      return { freteNacional: fn, freteInternacional: fi, totalFrete: fn + fi, tipoLabel: "(Padrão)" };
    }
    if (temInternacional) {
      const fi = interFreteGratis ? 0 : 30.00;
      return { freteNacional: 0, freteInternacional: fi, totalFrete: fi, tipoLabel: fi === 0 ? "(Frete Grátis)" : "(Internacional)" };
    }
    return { freteNacional: 18.90, freteInternacional: 0, totalFrete: 18.90, tipoLabel: "(PAC)" };
  }

  function calcularResumoCompleto() {
    let subtotalGeral = 0;
    let subtotalNacional = 0;
    let subtotalInternacional = 0;

    carrinho.forEach(i => {
      const tot = (parseFloat(i.preco) || 0) * (parseInt(i.qtd, 10) || 1);
      subtotalGeral += tot;
      if (isProdutoInternacional(i)) subtotalInternacional += tot;
      else subtotalNacional += tot;
    });

    const temInternacional = subtotalInternacional > 0;
    const temNacional = subtotalNacional > 0 || !temInternacional;
    const cupom = obterDadosCupom(subtotalGeral);
    const freteDados = obterFreteDetalhes(temNacional, temInternacional);

    let tributos = {
      temInternacional: false,
      totalUSD: 0,
      isento: true,
      impostoImportacao: 0,
      valorICMS: 0
    };

    if (temInternacional && subtotalInternacional > 0) {
      const cotacao = getCotacaoDolar();
      const proporcaoInter = subtotalGeral > 0 ? (subtotalInternacional / subtotalGeral) : 1;
      const descontoInter = cupom.desconto * proporcaoInter;
      const subtotalInterComDesconto = Math.max(0, subtotalInternacional - descontoInter);
      const valorAduaneiroBRL = subtotalInterComDesconto + freteDados.freteInternacional;
      const totalUSD = valorAduaneiroBRL / cotacao;

      let impostoImportacao = 0;
      let isento = true;
      if (totalUSD > 50) {
        isento = false;
        const impUSD = Math.max(0, totalUSD * 0.60 - 20.00);
        impostoImportacao = impUSD * cotacao;
      }

      const baseICMS = (valorAduaneiroBRL + impostoImportacao) / (1 - ALIQUOTA_ICMS);
      const valorICMS = baseICMS * ALIQUOTA_ICMS;

      tributos = { temInternacional: true, totalUSD, isento, impostoImportacao, valorICMS };
    }

    const baseTotal = Math.max(0, subtotalGeral - cupom.desconto) + freteDados.totalFrete + tributos.impostoImportacao + tributos.valorICMS;
    return {
      subtotal: subtotalGeral,
      temNacional,
      temInternacional,
      cupom,
      frete: freteDados.totalFrete,
      freteTipoLabel: freteDados.tipoLabel,
      tributos,
      baseTotal
    };
  }

  function renderizarResumo() {
    const listaEl = document.getElementById("ckListaItens");
    const qtdEl = document.getElementById("ckQtdItensTexto");
    const totalItens = carrinho.reduce((acc, i) => acc + (parseInt(i.qtd, 10) || 1), 0);
    if (qtdEl) qtdEl.textContent = `${totalItens} ${totalItens === 1 ? "item" : "itens"} no carrinho`;

    if (listaEl) {
      listaEl.innerHTML = carrinho.map(i => `
        <div class="ck-item-row">
          <img src="${i.imagem || "https://placehold.co/80x80?text=Produto"}" alt="${i.nome || ""}" />
          <div style="flex:1;min-width:0;">
            <strong style="display:block;font-size:0.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${i.nome || "Produto"}</strong>
            <span style="font-size:0.78rem;color:#94a3b8;">Qtd: ${i.qtd || 1}</span>
          </div>
          <strong style="font-size:0.88rem;color:#e2e8f0;">${moeda((parseFloat(i.preco) || 0) * (parseInt(i.qtd, 10) || 1))}</strong>
        </div>
      `).join("");
    }

    const dados = calcularResumoCompleto();

    // Badges Nacional / Importação
    const badgesEl = document.getElementById("ckResumoOrigemBadges");
    if (badgesEl) {
      const svgFlagBR = '<svg width="14" height="10" viewBox="0 0 18 12" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:inline-block;vertical-align:middle;border-radius:2px;"><rect width="18" height="12" fill="#009c3b"/><polygon points="9,1.2 16.2,6 9,10.8 1.8,6" fill="#ffdf00"/><circle cx="9" cy="6" r="2.7" fill="#002776"/></svg>';
      let htmlBadges = "";
      if (dados.temNacional && !dados.temInternacional) {
        htmlBadges += `<span style="background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0;font-weight:800;font-size:0.7rem;padding:3px 8px;border-radius:6px;display:inline-flex;align-items:center;gap:5px;">${svgFlagBR} NACIONAL</span>`;
      } else if (dados.temNacional && dados.temInternacional) {
        htmlBadges += `<span style="background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0;font-weight:800;font-size:0.7rem;padding:3px 8px;border-radius:6px;display:inline-flex;align-items:center;gap:5px;">${svgFlagBR} NACIONAL</span>`;
      }
      if (dados.temInternacional) {
        htmlBadges += `<span style="background:#eff6ff;color:#1e40af;border:1px solid #bfdbfe;font-weight:800;font-size:0.7rem;padding:3px 8px;border-radius:6px;display:inline-flex;align-items:center;gap:5px;"><i class="fa-solid fa-plane-departure"></i> IMPORTAÇÃO</span>`;
      }
      badgesEl.innerHTML = htmlBadges;
    }

    // Cupom
    const rowCupomInfo = document.getElementById("ckLinhaCupomInfo");
    const rowCupomVal = document.getElementById("ckLinhaDescontoCupom");
    if (dados.cupom.desconto > 0) {
      if (rowCupomInfo) rowCupomInfo.style.display = "flex";
      if (rowCupomVal) rowCupomVal.style.display = "flex";
      const codEl = document.getElementById("ckCupomCodigoTexto");
      const lblEl = document.getElementById("ckLabelCupomAplicado");
      const valEl = document.getElementById("ckDescontoCupom");
      if (codEl) codEl.textContent = `${dados.cupom.codigo} (${dados.cupom.percentual}% off)`;
      if (lblEl) lblEl.textContent = `Cupom (${dados.cupom.codigo}):`;
      if (valEl) valEl.textContent = `- ${moeda(dados.cupom.desconto)}`;
    } else {
      if (rowCupomInfo) rowCupomInfo.style.display = "none";
      if (rowCupomVal) rowCupomVal.style.display = "none";
    }

    // Frete
    const freteEl = document.getElementById("ckFrete");
    const freteTipoEl = document.getElementById("ckFreteTipo");
    if (freteTipoEl) freteTipoEl.textContent = dados.freteTipoLabel;
    if (freteEl) {
      if (dados.frete <= 0) {
        freteEl.textContent = "grátis";
        freteEl.style.color = "#34d399";
      } else {
        freteEl.textContent = moeda(dados.frete);
        freteEl.style.color = "";
      }
    }

    // Tributos Internacionais (Imposto de Importação + ICMS + Card Remessa Conforme)
    document.querySelectorAll(".ck-linha-tributo").forEach(el => {
      el.style.display = dados.temInternacional ? "flex" : "none";
    });
    const impEl = document.getElementById("ckImpostoImportacao");
    const icmsEl = document.getElementById("ckICMS");
    if (impEl) impEl.textContent = moeda(dados.tributos.impostoImportacao);
    if (icmsEl) icmsEl.textContent = moeda(dados.tributos.valorICMS);

    const cardTrib = document.getElementById("ckStatusTributacaoBadge");
    if (cardTrib) {
      if (!dados.temInternacional) {
        cardTrib.style.display = "none";
      } else {
        cardTrib.style.display = "flex";
        const iconEl = document.getElementById("ckStatusTributoIcon");
        const titEl = document.getElementById("ckStatusTributoTitulo");
        const descEl = document.getElementById("ckStatusTributoDesc");
        if (dados.tributos.isento) {
          cardTrib.style.background = "#f0fdf4";
          cardTrib.style.borderColor = "#bbf7d0";
          if (iconEl) { iconEl.innerHTML = '<i class="fa-solid fa-circle-check"></i>'; iconEl.style.color = "#16a34a"; }
          if (titEl) { titEl.textContent = `Isenção do Imposto Federal (US$ ${dados.tributos.totalUSD.toFixed(2)})`; titEl.style.color = "#15803d"; }
          if (descEl) { descEl.textContent = "Compra internacional até US$ 50,00: isenta do imposto federal (apenas ICMS estadual de 17%)."; descEl.style.color = "#166534"; }
        } else {
          cardTrib.style.background = "#eff6ff";
          cardTrib.style.borderColor = "#bfdbfe";
          if (iconEl) { iconEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>'; iconEl.style.color = "#2563eb"; }
          if (titEl) { titEl.textContent = `Acima de US$ 50,00 — Imposto Aplicado (US$ ${dados.tributos.totalUSD.toFixed(2)})`; titEl.style.color = "#1e40af"; }
          if (descEl) { descEl.textContent = "Alíquota federal de 60% com dedução de US$ 20,00 + ICMS estadual de 17% (Remessa Conforme)."; descEl.style.color = "#1e3a8a"; }
        }
      }
    }

    // Desconto PIX / Juros Cartão (só aplica e exibe na etapa de Forma de Pagamento)
    const secPagEl = document.getElementById("secaoPagamento");
    const naEtapaPagamento = !!(secPagEl && secPagEl.style.display !== "none");

    let descontoPix = 0;
    let jurosValor = 0;
    let totalFinal = dados.baseTotal;

    if (naEtapaPagamento && metodoAtual === "pix") {
      descontoPix = Math.max(0, dados.subtotal - dados.cupom.desconto) * 0.10;
      totalFinal = Math.max(0, dados.baseTotal - descontoPix);
    } else if (naEtapaPagamento && metodoAtual === "credito") {
      const nParc = Number(document.getElementById("parcelasCartao")?.value || 1);
      const pctJuros = JUROS_PAGBANK[nParc] || 0;
      jurosValor = dados.baseTotal * (pctJuros / 100);
      totalFinal = dados.baseTotal + jurosValor;
    }

    const subEl = document.getElementById("ckSubtotal");
    if (subEl) subEl.textContent = moeda(dados.subtotal);

    const rowPix = document.getElementById("ckLinhaDescontoPix");
    const rowJuros = document.getElementById("ckLinhaJuros");
    const pixValEl = document.getElementById("ckDescontoPix");
    const jurosValEl = document.getElementById("ckJurosValor");
    const totValEl = document.getElementById("ckTotalFinal");
    if (rowPix) rowPix.style.display = descontoPix > 0 ? "flex" : "none";
    if (rowJuros) rowJuros.style.display = jurosValor > 0 ? "flex" : "none";
    if (pixValEl) pixValEl.textContent = `- ${moeda(descontoPix)}`;
    if (jurosValEl) jurosValEl.textContent = `+ ${moeda(jurosValor)}`;
    if (totValEl) totValEl.textContent = moeda(totalFinal);

    return {
      subtotal: dados.subtotal,
      frete: dados.frete,
      cupom: dados.cupom,
      tributos: dados.tributos,
      descontoPix,
      jurosValor,
      totalFinal
    };
  }

  function atualizarParcelas() {
    const sel = document.getElementById("parcelasCartao");
    const info = document.getElementById("infoJurosCartao");
    if (!sel) return;

    const base = calcularResumoCompleto().baseTotal;
    const atual = Number(sel.value || 1);

    sel.innerHTML = Object.keys(JUROS_PAGBANK).map(k => {
      const n = Number(k);
      const pct = JUROS_PAGBANK[n];
      const tot = base * (1 + pct / 100);
      const parc = tot / n;
      const txtJ = pct === 0 ? "sem juros" : `+${pct.toFixed(2).replace(".", ",")}% juros • Total: ${moeda(tot)}`;
      return `<option value="${n}" ${n === atual ? "selected" : ""}>${n}x de ${moeda(parc)} (${txtJ})</option>`;
    }).join('');

    const esc = Number(sel.value || 1);
    const pctEsc = JUROS_PAGBANK[esc] || 0;
    const totEsc = base * (1 + pctEsc / 100);
    if (info) {
      info.innerHTML = pctEsc === 0
        ? `✅ <strong>1x à vista sem juros:</strong> Total exato de <strong>${moeda(base)}</strong>.`
        : `💳 <strong>Parcelamento em ${esc}x com juros (${pctEsc.toFixed(2).replace(".", ",")}%):</strong><br/>Valor base: <strong>${moeda(base)}</strong> + Juros: <strong>${moeda(totEsc - base)}</strong> = Total no Cartão: <strong style="color:#fff;">${moeda(totEsc)}</strong>`;
    }
    renderizarResumo();
  }

  // Preencher dados do cliente logado (banco de dados; se login social sem cadastro completo, mantém em branco)
  function limparValor(v) {
    if (v === undefined || v === null) return "";
    const s = String(v).trim();
    return (s === "null" || s === "undefined") ? "" : s;
  }

  function aplicarCamposCliente(raw) {
    if (!raw) return;
    let c = raw.cliente || raw.data || raw;
    if (Array.isArray(c)) c = c[0];
    if (!c || typeof c !== "object") return;

    if (c.id && !localStorage.getItem("clienteId")) {
      localStorage.setItem("clienteId", String(c.id));
    }
    if (limparValor(c.nome)) localStorage.setItem("nome", limparValor(c.nome));
    if (limparValor(c.email)) localStorage.setItem("email", limparValor(c.email));

    const mapa = {
      cep: c.cep,
      estado: c.estado,
      rua: c.rua,
      numero: c.numero,
      complemento: c.complemento || c.complemento_endereco,
      bairro: c.bairro,
      cidade: c.cidade,
      telefone: c.telefone,
      cpf: c.cpf,
      email: c.email
    };

    Object.entries(mapa).forEach(([id, val]) => {
      const el = document.getElementById(id);
      const limpo = limparValor(val);
      if (el && limpo) el.value = limpo;
    });
  }

  async function preencherCliente() {
    const emailLocal = limparValor(localStorage.getItem("email"));
    if (emailLocal && document.getElementById("email")) {
      document.getElementById("email").value = emailLocal;
    }

    const token = localStorage.getItem("token") || localStorage.getItem("tokenCliente");
    const clienteId = limparValor(localStorage.getItem("clienteId")).replace(/^#/, "");
    let carregou = false;

    if (token) {
      try {
        const r = await fetch(`${apiBase}/api/cliente/me`, { headers: { Authorization: `Bearer ${token}` } });
        if (r.ok) {
          const data = await r.json();
          if (data && (data.sucesso || data.id || data.email || data.cliente)) {
            aplicarCamposCliente(data);
            carregou = true;
          }
        }
      } catch (_) {}
    }

    if (!carregou && clienteId) {
      try {
        const r = await fetch(`${apiBase}/api/cliente/${clienteId}`);
        if (r.ok) {
          const data = await r.json();
          if (data && (data.sucesso || data.id || data.nome || data.cliente)) {
            aplicarCamposCliente(data);
            carregou = true;
          }
        }
      } catch (_) {}
    }

    if (!carregou && emailLocal) {
      try {
        const r = await fetch(`${apiBase}/api/cliente?email=${encodeURIComponent(emailLocal)}`);
        if (r.ok) {
          const data = await r.json();
          if (data && (data.sucesso || data.id || data.nome || data.cliente)) {
            aplicarCamposCliente(data);
          }
        }
      } catch (_) {}
    }
  }

  // Botões de Modo Teste (ambiente local)
  if (isLocal) {
    const btnTeste = document.getElementById("btnPreencherTeste");
    const btnCartaoTeste = document.getElementById("btnPreencherCartaoTeste");

    if (btnTeste) {
      btnTeste.style.display = "inline-flex";
      btnTeste.addEventListener("click", () => {
        const dadosTeste = {
          cep: "01310-100",
          estado: "SP",
          rua: "Av. Paulista",
          numero: "1000",
          complemento: "Apto 42",
          bairro: "Bela Vista",
          cidade: "São Paulo",
          telefone: "(11) 98765-4321",
          cpf: "123.456.789-00"
        };
        Object.entries(dadosTeste).forEach(([id, val]) => {
          const el = document.getElementById(id);
          if (el) el.value = val;
        });
        const emailEl = document.getElementById("email");
        if (emailEl && !emailEl.value.trim()) {
          emailEl.value = "teste@mixpromocao.com.br";
        }
      });
    }

    if (btnCartaoTeste) {
      btnCartaoTeste.style.display = "inline-flex";
      btnCartaoTeste.addEventListener("click", () => {
        const cartaoOpt = document.querySelector('.ck-pay-option[data-metodo="credito"]');
        if (cartaoOpt && metodoAtual !== "credito" && metodoAtual !== "debito") {
          cartaoOpt.click();
        }
        const camposCartao = {
          nomeTitular: (localStorage.getItem("nome") || "CLIENTE TESTE").toUpperCase(),
          numeroCartao: "4111 1111 1111 1111",
          validade: "12/29",
          cvv: "123"
        };
        Object.entries(camposCartao).forEach(([id, val]) => {
          const el = document.getElementById(id);
          if (el) el.value = val;
        });
      });
    }
  }

  // Busca CEP automática
  document.getElementById("cep")?.addEventListener("input", async (e) => {
    const d = e.target.value.replace(/\D/g, "").slice(0, 8);
    e.target.value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
    if (d.length === 8) {
      try {
        const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
        const v = await r.json();
        if (!v.erro) {
          if (v.logradouro) document.getElementById("rua").value = v.logradouro;
          if (v.bairro) document.getElementById("bairro").value = v.bairro;
          if (v.localidade) document.getElementById("cidade").value = v.localidade;
          if (v.uf) document.getElementById("estado").value = v.uf;
        }
      } catch (_) {}
    }
  });

  // Navegação Passo 1 -> Passo 2 -> Passo 3
  const secEnd = document.getElementById("secaoEndereco");
  const secPag = document.getElementById("secaoPagamento");
  const secConf = document.getElementById("secaoConfirmacao");
  const st1 = document.getElementById("stepInd1");
  const st2 = document.getElementById("stepInd2");
  const st3 = document.getElementById("stepInd3");

  document.getElementById("btnAvancarPagamento")?.addEventListener("click", () => {
    const reqs = ["cep", "estado", "rua", "numero", "bairro", "cidade", "telefone", "cpf", "email"];
    for (const id of reqs) {
      const el = document.getElementById(id);
      if (!el || !el.value.trim()) {
        el?.focus();
        alert("Preencha todos os campos obrigatórios de entrega antes de continuar.");
        return;
      }
    }
    secEnd.style.display = "none";
    secPag.style.display = "block";
    if (secConf) secConf.style.display = "none";
    st1?.classList.remove("active");
    st1?.classList.add("done");
    st2?.classList.add("active");
    atualizarParcelas();
  });

  document.getElementById("btnVoltarEndereco")?.addEventListener("click", () => {
    secPag.style.display = "none";
    if (secConf) secConf.style.display = "none";
    secEnd.style.display = "block";
    st2?.classList.remove("active");
    st1?.classList.remove("done");
    st1?.classList.add("active");
    renderizarResumo();
  });

  function preencherEtapaConfirmacao() {
    const totais = renderizarResumo();
    const entregaEl = document.getElementById("ckConfirmaEntrega");
    const pagEl = document.getElementById("ckConfirmaPagamento");
    const resEl = document.getElementById("ckConfirmaResumo");

    const nomeCli = localStorage.getItem("nome") || "Cliente";
    const email = document.getElementById("email")?.value.trim() || "";
    const tel = document.getElementById("telefone")?.value.trim() || "";
    const cpf = document.getElementById("cpf")?.value.trim() || "";
    const rua = document.getElementById("rua")?.value.trim() || "";
    const num = document.getElementById("numero")?.value.trim() || "";
    const comp = document.getElementById("complemento")?.value.trim() || "";
    const bairro = document.getElementById("bairro")?.value.trim() || "";
    const cidade = document.getElementById("cidade")?.value.trim() || "";
    const uf = document.getElementById("estado")?.value.trim().toUpperCase() || "";
    const cep = document.getElementById("cep")?.value.trim() || "";

    if (entregaEl) {
      entregaEl.innerHTML = `
        <div><strong>${nomeCli}</strong> • CPF: ${cpf}</div>
        <div>${rua}, ${num}${comp ? ` (${comp})` : ""} — ${bairro}</div>
        <div>${cidade}/${uf} • CEP: ${cep}</div>
        <div style="color:#94a3b8;margin-top:4px;">WhatsApp: ${tel} • E-mail: ${email}</div>
      `;
    }

    if (pagEl) {
      if (metodoAtual === "pix") {
        pagEl.innerHTML = `<strong style="color:#34d399;"><i class="fa-brands fa-pix"></i> PIX à Vista (10% de Desconto)</strong><div style="color:#94a3b8;margin-top:4px;">Aprovação imediata. Desconto aplicado de <strong>- ${moeda(totais.descontoPix)}</strong>.</div>`;
      } else if (metodoAtual === "boleto") {
        pagEl.innerHTML = `<strong style="color:#fbbf24;"><i class="fa-solid fa-barcode"></i> Boleto Bancário</strong><div style="color:#94a3b8;margin-top:4px;">Vencimento em 3 dias úteis. Pagamento à vista sem juros.</div>`;
      } else if (metodoAtual === "debito") {
        const numC = (document.getElementById("numeroCartao")?.value || "").replace(/\D/g, "");
        const ult4 = numC.slice(-4) || "0000";
        const tit = document.getElementById("nomeTitular")?.value.trim() || "";
        pagEl.innerHTML = `<strong style="color:#a78bfa;"><i class="fa-regular fa-credit-card"></i> Cartão de Débito (•••• ${ult4})</strong><div style="color:#94a3b8;margin-top:4px;">Titular: ${tit} • Pagamento à vista.</div>`;
      } else {
        const numC = (document.getElementById("numeroCartao")?.value || "").replace(/\D/g, "");
        const ult4 = numC.slice(-4) || "0000";
        const tit = document.getElementById("nomeTitular")?.value.trim() || "";
        const nParc = Number(document.getElementById("parcelasCartao")?.value || 1);
        const pctJ = JUROS_PAGBANK[nParc] || 0;
        const valParc = totais.totalFinal / nParc;
        pagEl.innerHTML = `
          <strong style="color:#38bdf8;"><i class="fa-solid fa-credit-card"></i> Cartão de Crédito (•••• ${ult4})</strong>
          <div style="color:#cbd5e1;margin-top:4px;">Titular: ${tit} • <strong>${nParc}x de ${moeda(valParc)}</strong> ${pctJ === 0 ? "(sem juros)" : `(+${pctJ.toFixed(2).replace(".", ",")}% juros)`}</div>
        `;
      }
    }

    if (resEl) {
      const itensHtml = carrinho.map(i => `
        <div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
          <span>${i.qtd || 1}x ${i.nome || "Produto"}</span>
          <strong>${moeda((parseFloat(i.preco) || 0) * (parseInt(i.qtd, 10) || 1))}</strong>
        </div>
      `).join("");

      resEl.innerHTML = `
        <div style="margin-bottom:10px;">${itensHtml}</div>
        <div class="ck-sum-line"><span>Subtotal:</span><strong>${moeda(totais.subtotal)}</strong></div>
        ${totais.cupom?.desconto > 0 ? `<div class="ck-sum-line" style="color:#34d399;"><span>Cupom (${totais.cupom.codigo}):</span><strong>- ${moeda(totais.cupom.desconto)}</strong></div>` : ""}
        <div class="ck-sum-line"><span>Frete:</span><strong style="${totais.frete <= 0 ? "color:#34d399;" : ""}">${totais.frete <= 0 ? "grátis" : moeda(totais.frete)}</strong></div>
        ${totais.tributos?.temInternacional ? `
          <div class="ck-sum-line"><span>Imposto de importação:</span><strong>${moeda(totais.tributos.impostoImportacao)}</strong></div>
          <div class="ck-sum-line"><span>ICMS:</span><strong>${moeda(totais.tributos.valorICMS)}</strong></div>
        ` : ""}
        ${totais.descontoPix > 0 ? `<div class="ck-sum-line" style="color:#34d399;"><span>Desconto PIX (10%):</span><strong>- ${moeda(totais.descontoPix)}</strong></div>` : ""}
        ${totais.jurosValor > 0 ? `<div class="ck-sum-line" style="color:#fbbf24;"><span>Juros Parcelamento:</span><strong>+ ${moeda(totais.jurosValor)}</strong></div>` : ""}
        <div class="ck-sum-total"><span>Total Final:</span><span>${moeda(totais.totalFinal)}</span></div>
      `;
    }
  }

  document.getElementById("btnAvancarConfirmacao")?.addEventListener("click", () => {
    const erroEl = document.getElementById("ckErroMsg");
    if (erroEl) erroEl.textContent = "";

    if (metodoAtual === "credito" || metodoAtual === "debito") {
      const tit = document.getElementById("nomeTitular")?.value.trim();
      const num = document.getElementById("numeroCartao")?.value.replace(/\D/g, "");
      const val = document.getElementById("validade")?.value.trim();
      const cvv = document.getElementById("cvv")?.value.trim();
      if (!tit || !num || num.length < 13 || !val || !cvv) {
        if (erroEl) erroEl.textContent = "Preencha corretamente os dados do cartão.";
        return;
      }
    }

    preencherEtapaConfirmacao();
    secPag.style.display = "none";
    if (secConf) secConf.style.display = "block";
    st2?.classList.remove("active");
    st2?.classList.add("done");
    st3?.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.getElementById("btnVoltarPagamento")?.addEventListener("click", () => {
    if (secConf) secConf.style.display = "none";
    secPag.style.display = "block";
    st3?.classList.remove("active");
    st2?.classList.remove("done");
    st2?.classList.add("active");
  });

  // Troca de método de pagamento
  document.querySelectorAll(".ck-pay-option").forEach(opt => {
    opt.addEventListener("click", () => {
      document.querySelectorAll(".ck-pay-option").forEach(o => o.classList.remove("active"));
      opt.classList.add("active");
      metodoAtual = opt.getAttribute("data-metodo") || "pix";

      document.getElementById("painelPix").style.display = metodoAtual === "pix" ? "block" : "none";
      document.getElementById("painelBoleto").style.display = metodoAtual === "boleto" ? "block" : "none";
      document.getElementById("painelCartao").style.display = (metodoAtual === "credito" || metodoAtual === "debito") ? "block" : "none";
      document.getElementById("boxParcelasCredito").style.display = metodoAtual === "credito" ? "block" : "none";

      atualizarParcelas();
    });
  });

  document.getElementById("parcelasCartao")?.addEventListener("change", atualizarParcelas);

  // Confirmar Pedido (Etapa 3)
  document.getElementById("formCheckoutNovo")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const erroEl = document.getElementById("ckErroFinalMsg") || document.getElementById("ckErroMsg");
    if (erroEl) erroEl.textContent = "";

    if ((metodoAtual === "credito" || metodoAtual === "debito")) {
      const tit = document.getElementById("nomeTitular")?.value.trim();
      const num = document.getElementById("numeroCartao")?.value.replace(/\D/g, "");
      const val = document.getElementById("validade")?.value.trim();
      const cvv = document.getElementById("cvv")?.value.trim();
      if (!tit || !num || num.length < 13 || !val || !cvv) {
        if (erroEl) erroEl.textContent = "Preencha corretamente os dados do cartão.";
        return;
      }
    }

    const totais = renderizarResumo();
    const parc = metodoAtual === "credito" ? Number(document.getElementById("parcelasCartao")?.value || 1) : 1;
    const formaLabel = metodoAtual === "pix" ? "PIX (10% OFF)"
      : metodoAtual === "boleto" ? "Boleto Bancário"
      : metodoAtual === "debito" ? "Cartão de Débito"
      : `Cartão de Crédito (${parc}x)`;

    const btn = document.getElementById("btnConfirmarPedido");
    if (btn) btn.disabled = true;

    const cIdLimpo = limparValor(localStorage.getItem("clienteId")).replace(/^#/, "") || null;
    const payload = {
      clienteId: cIdLimpo,
      cliente: {
        nome: localStorage.getItem("nome") || "Cliente",
        email: document.getElementById("email").value.trim(),
        telefone: document.getElementById("telefone").value.trim(),
        cpf: document.getElementById("cpf").value.trim(),
        endereco: {
          rua: document.getElementById("rua").value.trim(),
          numero: document.getElementById("numero").value.trim(),
          complemento: document.getElementById("complemento").value.trim(),
          bairro: document.getElementById("bairro").value.trim(),
          cidade: document.getElementById("cidade").value.trim(),
          estado: document.getElementById("estado").value.trim().toUpperCase(),
          cep: document.getElementById("cep").value.trim()
        }
      },
      formaPagamento: formaLabel,
      frete: { tipo: totais.frete > 0 ? "Padrão" : "Frete Grátis", valor: totais.frete },
      itens: carrinho.map(i => ({
        id: i.id,
        sku: i.sku || "",
        nome: i.nome,
        imagem: i.imagem,
        quantidade: parseInt(i.qtd, 10) || 1,
        precoUnitario: parseFloat(i.preco) || 0,
        subtotal: (parseFloat(i.preco) || 0) * (parseInt(i.qtd, 10) || 1)
      })),
      subtotal: totais.subtotal,
      total: totais.totalFinal,
      status: "Confirmado"
    };

    try {
      const r = await fetch(`${apiBase}/api/pedidos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const d = await r.json().catch(() => ({}));
      const pedidoId = d?.pedido?.id || d?.id || `PED-${Date.now()}`;

      // Salvar também no histórico local sincronizado com o banco na nuvem
      try {
        const listaPed = JSON.parse(localStorage.getItem("mixPedidosCliente") || "[]");
        listaPed.unshift({
          ...payload,
          id: pedidoId,
          criadoEm: d?.pedido?.dataPedido || new Date().toISOString()
        });
        localStorage.setItem("mixPedidosCliente", JSON.stringify(listaPed));
      } catch (_) {}

      // Salvar os dados cadastrados no perfil do cliente (localStorage + banco de dados)
      try {
        const dadosPerfil = {
          email: payload.cliente.email,
          telefone: payload.cliente.telefone,
          cpf: payload.cliente.cpf,
          cep: payload.cliente.endereco.cep,
          rua: payload.cliente.endereco.rua,
          numero: payload.cliente.endereco.numero,
          complemento: payload.cliente.endereco.complemento,
          bairro: payload.cliente.endereco.bairro,
          cidade: payload.cliente.endereco.cidade,
          estado: payload.cliente.endereco.estado
        };
        localStorage.setItem("email", dadosPerfil.email);
        localStorage.setItem("clienteTelefone", dadosPerfil.telefone);
        localStorage.setItem("clienteCPF", dadosPerfil.cpf);
        localStorage.setItem("clienteCEP", dadosPerfil.cep);
        localStorage.setItem("clienteRua", dadosPerfil.rua);
        localStorage.setItem("clienteNumero", dadosPerfil.numero);
        localStorage.setItem("clienteBairro", dadosPerfil.bairro);
        localStorage.setItem("clienteCidade", dadosPerfil.cidade);
        localStorage.setItem("clienteEstado", dadosPerfil.estado);

        const cId = limparValor(localStorage.getItem("clienteId")).replace(/^#/, "");
        const authTk = localStorage.getItem("token") || localStorage.getItem("tokenCliente");
        if (cId) {
          await fetch(`${apiBase}/api/cliente/${cId}`, {
            method: "PUT",
            headers: Object.assign({ "Content-Type": "application/json" }, authTk ? { Authorization: `Bearer ${authTk}` } : {}),
            body: JSON.stringify(dadosPerfil)
          }).catch(() => {});
        }
      } catch (_) {}

      localStorage.removeItem("carrinho");
      if (totais?.cupom?.codigo) {
        registrarCupomUsado(totais.cupom.codigo);
        localStorage.removeItem("cupomAplicado");
      }
      st2?.classList.remove("active");
      st2?.classList.add("done");
      st3?.classList.add("active", "done");

      document.getElementById("modalPedidoNumero").textContent = `#${pedidoId}`;
      const extraModal = document.getElementById("modalPagamentoExtra");
      if (extraModal) {
        extraModal.style.display = "block";
        extraModal.innerHTML = `<div>Forma de pagamento: <strong style="color:#38bdf8;">${formaLabel}</strong></div><div style="margin-top:4px;">Total pago: <strong style="color:#34d399;">${moeda(totais.totalFinal)}</strong></div>`;
      }
      document.getElementById("modalSucessoOverlay").style.display = "flex";
    } catch (_) {
      if (erroEl) erroEl.textContent = "Erro ao conectar com o servidor. Tente novamente.";
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  preencherCliente();
  renderizarResumo();
});
