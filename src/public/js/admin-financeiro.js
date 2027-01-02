document.addEventListener("DOMContentLoaded", () => {
  const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const apiBase = isLocal ? "http://localhost:3000" : window.location.origin;

  let todosPedidos = [];
  let catalogoProdutos = [];
  let chartVendas = null;
  let chartPagamentos = null;
  let mostrarTodosMeses = false;

  const inputMes = document.getElementById("filtroMesFinanceiro");
  const agora = new Date();
  if (inputMes) {
    inputMes.value = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
  }

  document.getElementById("btnExitHeader")?.addEventListener("click", () => {
    const isDesktopExe = (navigator.userAgent && navigator.userAgent.indexOf("MixPromocaoAdminDesktop") !== -1) || window.mixDesktopApp === true;
    window.location.href = isDesktopExe ? "./admin-login.html?deslogar=1" : "./index.html?deslogar=1";
  });

  function parseNum(v) {
    if (typeof v === "number") return isNaN(v) ? 0 : v;
    const s = String(v || "").replace(/R\$/gi, "").trim();
    if (s.includes(",")) return parseFloat(s.replace(/\./g, "").replace(",", ".")) || 0;
    return parseFloat(s) || 0;
  }

  function moeda(v) {
    return parseNum(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function calcularCustoPedido(ped) {
    const itens = Array.isArray(ped.itens) ? ped.itens : [];
    let custoProdutos = 0;
    itens.forEach(item => {
      const qtd = Number(item.quantidade || item.qtd || 1);
      const prodCat = catalogoProdutos.find(p =>
        (item.id && String(p.id) === String(item.id)) ||
        (item.sku && p.sku && String(p.sku).toUpperCase() === String(item.sku).toUpperCase())
      );
      const custoBase = parseNum(prodCat?.custoBase || prodCat?.custo_base);
      const extra = parseNum(prodCat?.custosExtra || prodCat?.custos_extra);
      if (custoBase > 0) {
        custoProdutos += (custoBase + extra) * qtd;
      } else {
        // Se não tiver custo cadastrado ainda, estima 75% do valor de venda
        const unit = parseNum(item.precoUnitario || item.preco || 0);
        custoProdutos += unit * 0.75 * qtd;
      }
    });

    const totalVenda = parseNum(ped.total || ped.subtotal || 0);
    const pag = String(ped.formaPagamento || ped.forma_pagamento || "").toLowerCase();
    const taxaPct = pag.includes("pix") ? 0.0189 : (pag.includes("boleto") ? 0.02 : 0.0499);
    const taxaGateway = totalVenda * taxaPct;

    return {
      totalVenda,
      custoETaxa: custoProdutos + taxaGateway,
      lucro: totalVenda - (custoProdutos + taxaGateway)
    };
  }

  function renderizarDashboard() {
    const mesSelecionado = inputMes ? inputMes.value : "";
    const pedidosValidos = todosPedidos.filter(p => {
      const st = String(p.status || "").toLowerCase();
      if (st.includes("cancelado")) return false;
      if (mostrarTodosMeses || !mesSelecionado) return true;
      const dt = new Date(p.criadoEm || p.data_pedido || Date.now());
      const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
      return ym === mesSelecionado;
    });

    let faturamentoTotal = 0;
    let lucroTotal = 0;
    const porDia = {};
    const porPagamento = { "PIX": 0, "Cartão": 0, "Boleto / Outros": 0 };

    const linhasHtml = pedidosValidos.map(ped => {
      const calc = calcularCustoPedido(ped);
      faturamentoTotal += calc.totalVenda;
      lucroTotal += calc.lucro;

      const dt = new Date(ped.criadoEm || ped.data_pedido || Date.now());
      const chaveDia = mostrarTodosMeses
        ? `${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`
        : `Dia ${String(dt.getDate()).padStart(2, "0")}`;

      if (!porDia[chaveDia]) porDia[chaveDia] = { venda: 0, lucro: 0 };
      porDia[chaveDia].venda += calc.totalVenda;
      porDia[chaveDia].lucro += calc.lucro;

      const fp = String(ped.formaPagamento || ped.forma_pagamento || "Outros");
      if (/pix/i.test(fp)) porPagamento["PIX"] += calc.totalVenda;
      else if (/cart|cr[eé]dito|d[eé]bito|visa|master/i.test(fp)) porPagamento["Cartão"] += calc.totalVenda;
      else porPagamento["Boleto / Outros"] += calc.totalVenda;

      const cliNome = (ped.cliente && ped.cliente.nome) || ped.cliente_nome || "Cliente";
      return `
        <tr>
          <td>${dt.toLocaleDateString("pt-BR")}</td>
          <td><strong>${ped.id || "-"}</strong></td>
          <td>${cliNome}</td>
          <td>${fp}</td>
          <td><strong>${moeda(calc.totalVenda)}</strong></td>
          <td style="color:#fbbf24;">${moeda(calc.custoETaxa)}</td>
          <td><strong style="color:${calc.lucro >= 0 ? "#34d399" : "#f87171"};">${moeda(calc.lucro)}</strong></td>
        </tr>
      `;
    }).join("");

    document.getElementById("kpiFinFaturamento").textContent = moeda(faturamentoTotal);
    const elLucro = document.getElementById("kpiFinLucro");
    elLucro.textContent = moeda(lucroTotal);
    elLucro.style.color = lucroTotal >= 0 ? "#34d399" : "#f87171";
    document.getElementById("kpiFinQtdPedidos").textContent = String(pedidosValidos.length);
    document.getElementById("kpiFinTicketMedio").textContent = moeda(pedidosValidos.length > 0 ? (faturamentoTotal / pedidosValidos.length) : 0);

    const tbody = document.getElementById("tbodyVendasMes");
    if (tbody) {
      tbody.innerHTML = linhasHtml || `<tr><td colspan="7" style="text-align:center;color:#94a3b8;padding:24px;">Nenhuma venda registrada neste período.</td></tr>`;
    }

    const tituloGraf = document.getElementById("tituloGraficoVendas");
    if (tituloGraf) {
      tituloGraf.textContent = mostrarTodosMeses ? "Vendas e Lucro por Mês" : `Vendas e Lucro Diário (${mesSelecionado})`;
    }

    // Gráfico 1: Barras Vendas vs Lucro
    const labels = Object.keys(porDia);
    const dataVendas = labels.map(k => Number(porDia[k].venda.toFixed(2)));
    const dataLucros = labels.map(k => Number(porDia[k].lucro.toFixed(2)));

    const ctx1 = document.getElementById("chartVendasLucroMes")?.getContext("2d");
    if (ctx1 && window.Chart) {
      if (chartVendas) chartVendas.destroy();
      chartVendas = new Chart(ctx1, {
        type: "bar",
        data: {
          labels: labels.length ? labels : ["Sem vendas"],
          datasets: [
            { label: "Total de Vendas (R$)", data: dataVendas.length ? dataVendas : [0], backgroundColor: "rgba(56,189,248,0.75)", borderRadius: 6 },
            { label: "Lucro Líquido (R$)", data: dataLucros.length ? dataLucros : [0], backgroundColor: "rgba(16,185,129,0.85)", borderRadius: 6 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: "#e2e8f0" } } },
          scales: {
            x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.06)" } },
            y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.06)" } }
          }
        }
      });
    }

    // Gráfico 2: Pagamentos
    const ctx2 = document.getElementById("chartPagamentosMes")?.getContext("2d");
    if (ctx2 && window.Chart) {
      if (chartPagamentos) chartPagamentos.destroy();
      chartPagamentos = new Chart(ctx2, {
        type: "doughnut",
        data: {
          labels: Object.keys(porPagamento),
          datasets: [{
            data: Object.values(porPagamento).map(v => Number(v.toFixed(2))),
            backgroundColor: ["#10b981", "#38bdf8", "#f59e0b"],
            borderColor: "#0f172a",
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom", labels: { color: "#e2e8f0" } } }
        }
      });
    }
  }

  async function carregarDados() {
    try {
      const [rPed, rProd] = await Promise.all([
        fetch(`${apiBase}/api/pedidos`).catch(() => null),
        fetch(`${apiBase}/api/produtos`).catch(() => null)
      ]);
      if (rProd && rProd.ok) {
        const dp = await rProd.json();
        catalogoProdutos = Array.isArray(dp) ? dp : (dp.produtos || []);
      }
      if (rPed && rPed.ok) {
        const d = await rPed.json();
        todosPedidos = Array.isArray(d) ? d : (d.pedidos || []);
      }
    } catch (_) {}

    if (todosPedidos.length === 0) {
      try { todosPedidos = JSON.parse(localStorage.getItem("mixPedidosCliente") || "[]"); } catch (_) {}
    }
    if (catalogoProdutos.length === 0) {
      try { catalogoProdutos = JSON.parse(localStorage.getItem("loja") || "[]"); } catch (_) {}
    }

    renderizarDashboard();
  }

  inputMes?.addEventListener("change", () => {
    mostrarTodosMeses = false;
    renderizarDashboard();
  });
  document.getElementById("btnTodosMesesFin")?.addEventListener("click", () => {
    mostrarTodosMeses = !mostrarTodosMeses;
    document.getElementById("btnTodosMesesFin").textContent = mostrarTodosMeses ? "Filtrar por Mês" : "Ver Todos os Meses";
    renderizarDashboard();
  });
  document.getElementById("btnAtualizarFin")?.addEventListener("click", carregarDados);

  carregarDados();
});
