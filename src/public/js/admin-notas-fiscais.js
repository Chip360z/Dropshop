document.addEventListener("DOMContentLoaded", () => {
  const tipoUsuario = localStorage.getItem("tipoUsuario");
  if (tipoUsuario && tipoUsuario !== "Administrador" && tipoUsuario !== "Funcionario") {
    window.location.href = "admin-login.html";
    return;
  }

  const STORAGE_KEY = "mixNotasFiscaisLiberadas";
  const isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  const apiBase = isLocal ? "http://localhost:3000" : location.origin;

  let pedidos = [];
  let pedidoAtual = null;
  let arquivoPdfBase64 = "";
  let arquivoPdfNome = "";

  function obterNotas() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  }

  function salvarNotas(lista) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
  }

  function formatarMoeda(v) {
    return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function gerarChaveExemplo() {
    return Array.from({ length: 44 }, () => Math.floor(Math.random() * 10)).join("");
  }

  // Preencher valores iniciais padrão
  const numInput = document.getElementById("nfNumero");
  const chaveInput = document.getElementById("nfChave");
  const dataInput = document.getElementById("nfDataEmissao");
  if (numInput && !numInput.value) numInput.value = String(Math.floor(100000 + Math.random() * 899999));
  if (chaveInput && !chaveInput.value) chaveInput.value = gerarChaveExemplo();
  if (dataInput && !dataInput.value) {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    dataInput.value = d.toISOString().slice(0, 16);
  }

  async function carregarPedidos() {
    let locais = [];
    try {
      locais = JSON.parse(localStorage.getItem("mixPedidosCliente") || "[]");
      if (!Array.isArray(locais)) locais = [];
    } catch (_) {}

    let servidor = [];
    try {
      const r = await fetch(`${apiBase}/api/pedidos`);
      if (r.ok) {
        const d = await r.json();
        servidor = Array.isArray(d) ? d : (d.pedidos || []);
      }
    } catch (_) {}

    const mapa = new Map();
    [...servidor, ...locais].forEach(p => {
      if (p && p.id) mapa.set(String(p.id), p);
    });
    pedidos = Array.from(mapa.values());

    const sel = document.getElementById("nfPedidoSelect");
    if (sel) {
      sel.innerHTML = `<option value="">-- Selecione o pedido --</option>` +
        pedidos.map(p => `<option value="${p.id}">#${p.id} — ${p.cliente?.nome || "Cliente"} (${formatarMoeda(p.total || 0)})</option>`).join("");
      if (pedidos.length > 0) {
        sel.value = pedidos[0].id;
        selecionarPedido(pedidos[0].id);
      }
    }
    renderizarPreview();
  }

  function selecionarPedido(id) {
    pedidoAtual = pedidos.find(p => String(p.id) === String(id)) || null;
    if (pedidoAtual) {
      const valInput = document.getElementById("nfValorTotal");
      if (valInput) valInput.value = Number(pedidoAtual.total || 0).toFixed(2).replace(".", ",");
    }
    renderizarPreview();
  }

  function coletarDadosForm() {
    const ped = pedidoAtual || { cliente: { nome: "Cliente Exemplo", cpf: "000.000.000-00", telefone: "(11) 99999-9999", endereco: {} }, itens: [], total: 0 };
    const valStr = (document.getElementById("nfValorTotal")?.value || "0").replace(/\./g, "").replace(",", ".");
    return {
      pedidoId: ped.id || "SEM-PEDIDO",
      numeroNfe: document.getElementById("nfNumero")?.value.trim() || "000001",
      serie: document.getElementById("nfSerie")?.value.trim() || "1",
      chaveAcesso: document.getElementById("nfChave")?.value.trim() || gerarChaveExemplo(),
      emitente: document.getElementById("nfEmitente")?.value.trim() || "MIX-PROMOÇÃO COMÉRCIO ELETRÔNICO",
      cnpjEmitente: document.getElementById("nfCnpj")?.value.trim() || "00.000.000/0001-99",
      dataEmissao: document.getElementById("nfDataEmissao")?.value || new Date().toISOString(),
      valorTotal: parseFloat(valStr) || Number(ped.total || 0),
      obs: document.getElementById("nfObs")?.value.trim() || "Documento emitido para acompanhamento de entrega e garantia.",
      cliente: ped.cliente || {},
      itens: ped.itens || [],
      arquivoPdfBase64,
      arquivoPdfNome
    };
  }

  function gerarHtmlDanfeEstilosa(dados) {
    const cli = dados.cliente || {};
    const end = cli.endereco || {};
    const dataFmt = new Date(dados.dataEmissao || Date.now()).toLocaleString("pt-BR");
    const itens = (dados.itens && dados.itens.length) ? dados.itens : [{ nome: "Produto do Pedido", quantidade: 1, precoUnitario: dados.valorTotal, subtotal: dados.valorTotal }];

    return `
      <div style="border:2px solid #0f172a;border-radius:12px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#0f172a,#1e3a8a);color:#fff;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <div style="font-size:1.1rem;font-weight:900;letter-spacing:0.4px;">🛒 ${dados.emitente}</div>
            <div style="font-size:0.75rem;color:#cbd5e1;">CNPJ: ${dados.cnpjEmitente} • Pedido #${dados.pedidoId}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:1.15rem;font-weight:900;color:#38bdf8;">DANFE / NF-e</div>
            <div style="font-size:0.78rem;color:#e2e8f0;">Nº <strong>${dados.numeroNfe}</strong> • Série <strong>${dados.serie}</strong></div>
          </div>
        </div>

        <div style="padding:14px 16px;">
          <div class="danfe-pv-box">
            <span class="danfe-pv-label">Chave de Acesso da Nota Fiscal Eletrônica</span>
            <div class="danfe-pv-chave">${dados.chaveAcesso}</div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;" class="danfe-pv-box">
            <div><span class="danfe-pv-label">Natureza da Operação</span><strong>Venda de Mercadoria</strong></div>
            <div><span class="danfe-pv-label">Data de Emissão</span><strong>${dataFmt}</strong></div>
            <div><span class="danfe-pv-label">Valor Total da Nota</span><strong style="color:#059669;font-size:0.95rem;">${formatarMoeda(dados.valorTotal)}</strong></div>
          </div>

          <div class="danfe-pv-box">
            <span class="danfe-pv-label">Destinatário / Cliente</span>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:4px;">
              <div><strong>Nome:</strong> ${cli.nome || "Cliente"}</div>
              <div><strong>CPF:</strong> ${cli.cpf || "Não informado"}</div>
              <div><strong>Telefone:</strong> ${cli.telefone || "Não informado"}</div>
              <div style="grid-column:1/-1;"><strong>Endereço:</strong> ${end.rua || "Não informado"}, ${end.numero || "S/N"} — ${end.bairro || ""} • ${end.cidade || ""}/${end.estado || ""} ${end.cep ? `(${end.cep})` : ""}</div>
            </div>
          </div>

          <div class="danfe-pv-box">
            <span class="danfe-pv-label">Produtos / Serviços</span>
            <table class="danfe-pv-table">
              <thead>
                <tr><th>Item</th><th>Descrição</th><th>Qtd</th><th>Unitário</th><th>Subtotal</th></tr>
              </thead>
              <tbody>
                ${itens.map((it, i) => `
                  <tr>
                    <td>#${i + 1}</td>
                    <td>${it.nome || "Produto"}</td>
                    <td>${it.quantidade || 1}</td>
                    <td>${formatarMoeda(it.precoUnitario || 0)}</td>
                    <td><strong>${formatarMoeda(it.subtotal || 0)}</strong></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>

          <div class="danfe-pv-box" style="margin-bottom:0;">
            <span class="danfe-pv-label">Observações / Informações Complementares</span>
            <div style="font-size:0.76rem;color:#334155;">${dados.obs}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderizarPreview() {
    const container = document.getElementById("danfePreviewContainer");
    if (!container) return;
    const dados = coletarDadosForm();
    container.innerHTML = gerarHtmlDanfeEstilosa(dados);
  }

  function abrirPdfParaImpressao(dados) {
    if (dados.arquivoPdfBase64 && dados.arquivoPdfBase64.startsWith("data:application/pdf")) {
      const w = window.open("", "_blank");
      if (w) {
        w.document.write(`<title>NF-e #${dados.numeroNfe}</title><iframe src="${dados.arquivoPdfBase64}" style="width:100%;height:100vh;border:0;"></iframe>`);
        w.document.close();
        return;
      }
    }

    const corpo = gerarHtmlDanfeEstilosa(dados);
    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>DANFE NF-e Nº ${dados.numeroNfe}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; margin: 20px; background: #f1f5f9; color: #0f172a; }
    .danfe-pv-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; margin-bottom: 10px; background: #f8fafc; }
    .danfe-pv-label { display: block; font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b; margin-bottom: 2px; }
    .danfe-pv-chave { font-family: 'Courier New', monospace; font-weight: 800; letter-spacing: 1.2px; font-size: 13px; background: #e2e8f0; padding: 6px 10px; border-radius: 6px; text-align: center; }
    .danfe-pv-table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    .danfe-pv-table th, .danfe-pv-table td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; font-size: 12px; }
    .danfe-pv-table th { background: #e2e8f0; font-size: 10px; text-transform: uppercase; }
    .top-bar { margin-bottom: 14px; display: flex; gap: 10px; }
    .btn-print { background: #0284c7; color: #fff; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    @media print { .top-bar { display: none; } body { background: #fff; margin: 0; } }
  </style>
</head>
<body>
  <div class="top-bar">
    <button class="btn-print" onclick="window.print()">Imprimir / Salvar em PDF</button>
  </div>
  <div style="background:#fff;border-radius:12px;">${corpo}</div>
</body>
</html>`;
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(html);
      win.document.close();
    }
  }

  function renderizarListaLiberadas() {
    const el = document.getElementById("listaNotasLiberadas");
    if (!el) return;
    const notas = obterNotas();
    if (!notas.length) {
      el.innerHTML = `<div style="margin-top:12px;padding:16px;border-radius:12px;border:1px dashed rgba(255,255,255,0.15);color:#94a3b8;font-size:0.84rem;text-align:center;">Nenhuma nota fiscal liberada ainda.</div>`;
      return;
    }

    el.innerHTML = notas.map(nf => {
      const tel = String(nf.cliente?.telefone || "").replace(/\D/g, "");
      const linkWpp = tel ? `https://wa.me/55${tel}?text=${encodeURIComponent(`Olá ${nf.cliente?.nome || ""}! A Nota Fiscal (NF-e Nº ${nf.numeroNfe}) do seu pedido #${nf.pedidoId} já foi liberada no seu perfil em Meus Pedidos!`)}` : "";
      return `
        <div class="nf-lista-item">
          <div>
            <strong style="color:#fff;font-size:0.92rem;">Pedido #${nf.pedidoId} • NF-e ${nf.numeroNfe}</strong>
            <div style="font-size:0.78rem;color:#94a3b8;">Cliente: ${nf.cliente?.nome || "Cliente"} • ${formatarMoeda(nf.valorTotal)}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="nf-btn-sm btn-ver-nf" data-id="${nf.id}"><i class="fa-solid fa-file-pdf"></i> PDF</button>
            ${linkWpp ? `<a class="nf-btn-sm green" href="${linkWpp}" target="_blank"><i class="fa-brands fa-whatsapp"></i> Avisar Cliente</a>` : ""}
            <button type="button" class="nf-btn-sm red btn-rem-nf" data-id="${nf.id}"><i class="fa-regular fa-trash-can"></i></button>
          </div>
        </div>
      `;
    }).join("");

    document.querySelectorAll(".btn-ver-nf").forEach(btn => {
      btn.addEventListener("click", () => {
        const nf = obterNotas().find(x => String(x.id) === String(btn.getAttribute("data-id")));
        if (nf) abrirPdfParaImpressao(nf);
      });
    });

    document.querySelectorAll(".btn-rem-nf").forEach(btn => {
      btn.addEventListener("click", () => {
        if (!confirm("Remover liberação desta NF-e?")) return;
        const novas = obterNotas().filter(x => String(x.id) !== String(btn.getAttribute("data-id")));
        salvarNotas(novas);
        renderizarListaLiberadas();
      });
    });
  }

  document.getElementById("nfPedidoSelect")?.addEventListener("change", (e) => selecionarPedido(e.target.value));
  ["nfNumero", "nfSerie", "nfChave", "nfEmitente", "nfCnpj", "nfDataEmissao", "nfValorTotal", "nfObs"].forEach(id => {
    document.getElementById(id)?.addEventListener("input", renderizarPreview);
  });

  document.getElementById("nfArquivoPdf")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    const info = document.getElementById("nfArquivoInfo");
    if (!file) { arquivoPdfBase64 = ""; arquivoPdfNome = ""; if (info) info.textContent = ""; return; }
    if (file.size > 4 * 1024 * 1024) { alert("Arquivo máximo 4 MB."); e.target.value = ""; return; }
    arquivoPdfNome = file.name;
    const reader = new FileReader();
    reader.onload = (ev) => {
      arquivoPdfBase64 = ev.target?.result || "";
      if (info) info.textContent = `Anexado: ${file.name}`;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("btnGerarPdfPreview")?.addEventListener("click", () => {
    abrirPdfParaImpressao(coletarDadosForm());
  });

  document.getElementById("formNotaFiscalAdmin")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const dados = coletarDadosForm();
    if (!dados.pedidoId || dados.pedidoId === "SEM-PEDIDO") {
      alert("Selecione um pedido do cliente primeiro.");
      return;
    }

    const notas = obterNotas().filter(x => String(x.pedidoId) !== String(dados.pedidoId));
    notas.unshift({
      id: `NF-${Date.now()}`,
      liberada: true,
      criadaEm: new Date().toISOString(),
      ...dados
    });
    salvarNotas(notas);
    renderizarListaLiberadas();
    alert(`Nota Fiscal Nº ${dados.numeroNfe} liberada para o pedido #${dados.pedidoId}! O cliente já pode visualizar e baixar o PDF no perfil.`);
  });

  carregarPedidos();
  renderizarListaLiberadas();
});
