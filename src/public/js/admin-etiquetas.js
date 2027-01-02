document.addEventListener("DOMContentLoaded", () => {
  const tipoUsuario = localStorage.getItem("tipoUsuario");
  if (tipoUsuario && tipoUsuario !== "Administrador" && tipoUsuario !== "Funcionario") {
    window.location.href = "admin-login.html";
    return;
  }

  const STORAGE_KEY = "mixEtiquetasFornecedor";
  const isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  const apiBase = isLocal ? "http://localhost:3000" : location.origin;

  let pedidosDisponiveis = [];
  let arquivoBase64Atual = "";
  let arquivoNomeAtual = "";

  function obterEtiquetas() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  }

  function salvarEtiquetas(lista) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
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
    pedidosDisponiveis = Array.from(mapa.values());

    // Ordenar: Cancelamento Solicitado primeiro
    pedidosDisponiveis.sort((a, b) => {
      const aCanc = String(a.status || "").toLowerCase().includes("cancel") ? 0 : 1;
      const bCanc = String(b.status || "").toLowerCase().includes("cancel") ? 0 : 1;
      if (aCanc !== bCanc) return aCanc - bCanc;
      return new Date(b.criadoEm || b.dataPedido || 0) - new Date(a.criadoEm || a.dataPedido || 0);
    });

    const sel = document.getElementById("etqPedidoSelect");
    if (sel) {
      sel.innerHTML = `<option value="">-- Selecione um pedido ou preencha manualmente --</option>` +
        pedidosDisponiveis.map(p => {
          const cli = p.cliente?.nome || "Cliente";
          const st = p.status || "Confirmado";
          const prefix = st.toLowerCase().includes("cancel") ? "⚠️ " : "";
          return `<option value="${p.id}">${prefix}#${p.id} — ${cli} (${st})</option>`;
        }).join("");
    }
  }

  document.getElementById("etqPedidoSelect")?.addEventListener("change", (e) => {
    const id = e.target.value;
    const ped = pedidosDisponiveis.find(p => String(p.id) === String(id));
    if (!ped) return;

    document.getElementById("etqPedidoId").value = ped.id || "";
    document.getElementById("etqClienteNome").value = ped.cliente?.nome || "";
    document.getElementById("etqClienteTel").value = ped.cliente?.telefone || "";
    const nomesItens = (ped.itens || []).map(i => `${i.quantidade || 1}x ${i.nome || "Produto"}`).join(", ");
    document.getElementById("etqProduto").value = nomesItens || "";
  });

  document.getElementById("etqArquivo")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    const infoEl = document.getElementById("etqArquivoInfo");
    if (!file) {
      arquivoBase64Atual = "";
      arquivoNomeAtual = "";
      if (infoEl) infoEl.textContent = "";
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      alert("O arquivo deve ter no máximo 4 MB.");
      e.target.value = "";
      return;
    }
    arquivoNomeAtual = file.name;
    const reader = new FileReader();
    reader.onload = (ev) => {
      arquivoBase64Atual = ev.target?.result || "";
      if (infoEl) infoEl.textContent = `Arquivo pronto: ${file.name}`;
    };
    reader.readAsDataURL(file);
  });

  function atualizarMetricas(lista) {
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    set("metTotalEtiquetas", lista.length);
    set("metAguardando", lista.filter(x => x.status === "Aguardando Postagem").length);
    set("metTransito", lista.filter(x => x.status === "Em Trânsito p/ Fornecedor").length);
    set("metConcluidas", lista.filter(x => x.status === "Recebido pelo Fornecedor" || x.status === "Reembolso Concluído").length);
  }

  function renderizarEtiquetas() {
    const listaEl = document.getElementById("listaEtiquetas");
    const busca = (document.getElementById("etqBusca")?.value || "").trim().toLowerCase();
    const filtroSt = document.getElementById("etqFiltroStatus")?.value || "todos";

    const todas = obterEtiquetas();
    atualizarMetricas(todas);

    let filtradas = todas;
    if (filtroSt !== "todos") {
      filtradas = filtradas.filter(x => x.status === filtroSt);
    }
    if (busca) {
      filtradas = filtradas.filter(x =>
        [x.pedidoId, x.clienteNome, x.produto, x.fornecedor, x.codigo]
          .some(v => String(v || "").toLowerCase().includes(busca))
      );
    }

    if (!listaEl) return;
    if (filtradas.length === 0) {
      listaEl.innerHTML = `<div style="text-align:center;padding:34px 16px;color:#94a3b8;border:1px dashed rgba(255,255,255,0.14);border-radius:14px;">
        <i class="fa-solid fa-tag" style="font-size:2rem;color:#38bdf8;margin-bottom:10px;display:block;"></i>
        Nenhuma etiqueta cadastrada ainda. Use o formulário ao lado para gerar a primeira etiqueta de devolução.
      </div>`;
      return;
    }

    listaEl.innerHTML = filtradas.map(item => {
      const corBadge = item.status === "Reembolso Concluído" || item.status === "Recebido pelo Fornecedor"
        ? "background:rgba(16,185,129,0.16);color:#34d399;border:1px solid rgba(16,185,129,0.35);"
        : item.status === "Em Trânsito p/ Fornecedor"
          ? "background:rgba(56,189,248,0.16);color:#7dd3fc;border:1px solid rgba(56,189,248,0.35);"
          : "background:rgba(245,158,11,0.16);color:#fbbf24;border:1px solid rgba(245,158,11,0.35);";

      const telLimpo = String(item.clienteTel || "").replace(/\D/g, "");
      const msgWpp = encodeURIComponent(
        `Olá ${item.clienteNome}! Segue a etiqueta/código de devolução do pedido #${item.pedidoId} (${item.produto}):\n\n` +
        `📦 Transportadora: ${item.transportadora}\n` +
        `🔖 Código de Postagem: ${item.codigo}\n` +
        (item.url ? `🔗 Link da Etiqueta: ${item.url}\n` : "") +
        (item.obs ? `📝 Instruções: ${item.obs}` : "")
      );
      const linkWpp = telLimpo ? `https://wa.me/55${telLimpo}?text=${msgWpp}` : "";

      return `
        <article class="etq-item">
          <div class="etq-item-top">
            <div>
              <strong style="color:#fff;font-size:0.96rem;">Pedido #${item.pedidoId}</strong>
              <span style="display:block;font-size:0.78rem;color:#94a3b8;">Criada em ${new Date(item.criadoEm).toLocaleString("pt-BR")}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="etq-badge" style="${corBadge}">${item.status}</span>
              <select class="etq-status-select" data-id="${item.id}" style="padding:5px 8px;border-radius:8px;background:#0f172a;color:#fff;border:1px solid rgba(56,189,248,0.3);font-size:0.78rem;">
                <option value="Aguardando Postagem" ${item.status === "Aguardando Postagem" ? "selected" : ""}>Aguardando Postagem</option>
                <option value="Em Trânsito p/ Fornecedor" ${item.status === "Em Trânsito p/ Fornecedor" ? "selected" : ""}>Em Trânsito p/ Fornecedor</option>
                <option value="Recebido pelo Fornecedor" ${item.status === "Recebido pelo Fornecedor" ? "selected" : ""}>Recebido pelo Fornecedor</option>
                <option value="Reembolso Concluído" ${item.status === "Reembolso Concluído" ? "selected" : ""}>Reembolso Concluído</option>
              </select>
            </div>
          </div>

          <div style="font-size:0.85rem;color:#cbd5e1;line-height:1.55;">
            <div><strong>Cliente:</strong> ${item.clienteNome} ${item.clienteTel ? `(${item.clienteTel})` : ""}</div>
            <div><strong>Produto:</strong> ${item.produto}</div>
            <div><strong>Fornecedor:</strong> ${item.fornecedor} • <strong>Envio:</strong> ${item.transportadora}</div>
            <div><strong>Código Etiqueta:</strong> <code style="background:rgba(56,189,248,0.14);color:#7dd3fc;padding:2px 7px;border-radius:6px;font-weight:700;">${item.codigo}</code></div>
            ${item.obs ? `<div style="color:#94a3b8;margin-top:4px;"><strong>Obs:</strong> ${item.obs}</div>` : ""}
          </div>

          <div class="etq-actions">
            <button type="button" class="etq-btn-sm btn-copiar-cod" data-cod="${item.codigo}">
              <i class="fa-regular fa-copy"></i> Copiar Código
            </button>
            ${item.arquivoBase64 ? `
              <a class="etq-btn-sm" href="${item.arquivoBase64}" download="${item.arquivoNome || `etiqueta-${item.pedidoId}`}">
                <i class="fa-solid fa-download"></i> Baixar Etiqueta
              </a>
            ` : ""}
            ${item.url ? `
              <a class="etq-btn-sm" href="${item.url}" target="_blank">
                <i class="fa-solid fa-up-right-from-square"></i> Abrir Link Etiqueta
              </a>
            ` : ""}
            ${item.linkFornecedor ? `
              <a class="etq-btn-sm" href="${item.linkFornecedor}" target="_blank">
                <i class="fa-solid fa-store"></i> Abrir Fornecedor
              </a>
            ` : ""}
            ${linkWpp ? `
              <a class="etq-btn-sm green" href="${linkWpp}" target="_blank">
                <i class="fa-brands fa-whatsapp"></i> Enviar p/ Cliente
              </a>
            ` : ""}
            <button type="button" class="etq-btn-sm red btn-excluir-etq" data-id="${item.id}">
              <i class="fa-regular fa-trash-can"></i> Excluir
            </button>
          </div>
        </article>
      `;
    }).join("");

    document.querySelectorAll(".etq-status-select").forEach(sel => {
      sel.addEventListener("change", (e) => {
        const id = e.target.getAttribute("data-id");
        const novo = e.target.value;
        const lista = obterEtiquetas();
        const idx = lista.findIndex(x => String(x.id) === String(id));
        if (idx !== -1) {
          lista[idx].status = novo;
          salvarEtiquetas(lista);
          renderizarEtiquetas();
        }
      });
    });

    document.querySelectorAll(".btn-copiar-cod").forEach(btn => {
      btn.addEventListener("click", () => {
        const cod = btn.getAttribute("data-cod") || "";
        navigator.clipboard.writeText(cod).then(() => {
          btn.innerHTML = '<i class="fa-solid fa-check"></i> Copiado!';
          setTimeout(() => {
            btn.innerHTML = '<i class="fa-regular fa-copy"></i> Copiar Código';
          }, 1500);
        });
      });
    });

    document.querySelectorAll(".btn-excluir-etq").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        if (!confirm("Deseja excluir esta etiqueta?")) return;
        const lista = obterEtiquetas().filter(x => String(x.id) !== String(id));
        salvarEtiquetas(lista);
        renderizarEtiquetas();
      });
    });
  }

  document.getElementById("formEtiquetaFornecedor")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nova = {
      id: `ETQ-${Date.now()}`,
      pedidoId: document.getElementById("etqPedidoId").value.trim(),
      clienteNome: document.getElementById("etqClienteNome").value.trim(),
      clienteTel: document.getElementById("etqClienteTel").value.trim(),
      produto: document.getElementById("etqProduto").value.trim(),
      fornecedor: document.getElementById("etqFornecedor").value,
      transportadora: document.getElementById("etqTransportadora").value,
      codigo: document.getElementById("etqCodigo").value.trim(),
      linkFornecedor: document.getElementById("etqLinkFornecedor").value.trim(),
      url: document.getElementById("etqUrl").value.trim(),
      obs: document.getElementById("etqObs").value.trim(),
      arquivoBase64: arquivoBase64Atual,
      arquivoNome: arquivoNomeAtual,
      status: "Aguardando Postagem",
      criadoEm: new Date().toISOString()
    };

    const lista = obterEtiquetas();
    lista.unshift(nova);
    salvarEtiquetas(lista);

    e.target.reset();
    arquivoBase64Atual = "";
    arquivoNomeAtual = "";
    const infoEl = document.getElementById("etqArquivoInfo");
    if (infoEl) infoEl.textContent = "";

    renderizarEtiquetas();
  });

  const btnTeste = document.getElementById("btnPreencherEtiquetaTeste");
  if (btnTeste && isLocal) {
    btnTeste.style.display = "inline-flex";
    btnTeste.addEventListener("click", () => {
      if (!document.getElementById("etqPedidoId").value.trim()) {
        document.getElementById("etqPedidoId").value = `PED-${Math.floor(10000 + Math.random() * 89999)}`;
      }
      if (!document.getElementById("etqClienteNome").value.trim()) {
        document.getElementById("etqClienteNome").value = "Rodrigo Cezar (Teste)";
      }
      if (!document.getElementById("etqClienteTel").value.trim()) {
        document.getElementById("etqClienteTel").value = "(11) 98765-4321";
      }
      if (!document.getElementById("etqProduto").value.trim()) {
        document.getElementById("etqProduto").value = "1x Painel Nairóbi Tv 32 36 40 42 46 48";
      }
      document.getElementById("etqFornecedor").value = "Shopee";
      document.getElementById("etqTransportadora").value = "Correios (Logística Reversa)";
      document.getElementById("etqCodigo").value = `BR${Math.floor(100000000 + Math.random() * 899999999)}BR`;
      document.getElementById("etqLinkFornecedor").value = "https://shopee.com.br/user/purchase/";
      document.getElementById("etqUrl").value = "https://www.correios.com.br/logistica-reversa/etiqueta-teste.pdf";
      document.getElementById("etqObs").value = "Embale o produto com a nota fiscal e apresente este código de postagem em qualquer agência dos Correios em até 5 dias úteis.";
    });
  }

  document.getElementById("etqBusca")?.addEventListener("input", renderizarEtiquetas);
  document.getElementById("etqFiltroStatus")?.addEventListener("change", renderizarEtiquetas);

  carregarPedidos();
  renderizarEtiquetas();
});
