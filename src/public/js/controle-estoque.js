window.addEventListener("DOMContentLoaded", () => {
  const tbody = document.getElementById("estoque-pro-tbody");
  const contador = document.getElementById("estoque-pro-contador");
  const btnVerificar = document.getElementById("btnVerificarFornecedores");
  const placeholderImagem = "https://via.placeholder.com/80x80?text=Sem+Imagem";

  if (!tbody) return;

  let produtos = [];

  const API_BASE = (() => {
    try {
      const host = location.hostname;
      const port = location.port;
      if (port && port !== "3000") return `${location.protocol}//${host}:3000`;
    } catch (error) {
      console.warn("Nao foi possivel detectar a base da API:", error);
    }
    return "";
  })();

  function apiUrl(path) {
    return `${API_BASE}${path}`;
  }

  function lerProdutosLocais() {
    const chaves = ["produtosLoja", "loja"];
    for (const chave of chaves) {
      try {
        const lista = JSON.parse(localStorage.getItem(chave) || "[]");
        if (Array.isArray(lista) && lista.length) return lista;
      } catch (error) {
        console.warn(`Nao foi possivel ler ${chave}:`, error);
      }
    }
    return [];
  }

  function sincronizarLocalStorage(lista) {
    localStorage.setItem("loja", JSON.stringify(lista));
    localStorage.setItem("produtosLoja", JSON.stringify(lista));
    // Dispara evento para que a vitrine e carrossel atualizem na hora
    window.dispatchEvent(new Event("lojaAtualizada"));
  }

  function escapeHtml(valor) {
    const div = document.createElement("div");
    div.textContent = valor == null ? "" : String(valor);
    return div.innerHTML;
  }

  function formatarPreco(produto) {
    if (produto.precoAtual) {
      const texto = String(produto.precoAtual);
      return texto.trim().startsWith("R$") ? texto : `R$ ${texto}`;
    }
    if (typeof produto.preco === "number") {
      return `R$ ${produto.preco.toFixed(2).replace(".", ",")}`;
    }
    return "-";
  }

  function formatarData(produto) {
    const dataBruta = produto.dataCadastro || produto.dataPostagem || produto.data_cadastro;
    if (!dataBruta) return "-";

    const data = new Date(dataBruta);
    if (Number.isNaN(data.getTime())) return String(dataBruta);

    return data.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function mostrarMensagem(mensagem, detalhe = "") {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="color:#64748b;text-align:center;padding:40px 0;font-size:1.15em;font-weight:600;background:linear-gradient(90deg,#e0e7ef 60%,#f1f5f9 100%);border-radius:14px;box-shadow:0 2px 12px #2563eb22;">
          <i class="fa-solid fa-box-open" style="font-size:2em;color:#2563eb;margin-bottom:8px;"></i><br>
          ${escapeHtml(mensagem)}
          ${detalhe ? `<br><span style="font-size:0.95em;font-weight:400;color:#94a3b8;">${escapeHtml(detalhe)}</span>` : ""}
        </td>
      </tr>
    `;
    if (contador) contador.textContent = "0";
  }

  function fadeIn(element) {
    element.style.opacity = 0;
    element.style.transition = "opacity 0.4s ease";
    requestAnimationFrame(() => {
      element.style.opacity = 1;
    });
  }

  function abrirModalEditarEstoque(produto) {
    const existing = document.getElementById("mixEstoqueEditModal");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "mixEstoqueEditModal";
    overlay.style.cssText = "position:fixed;inset:0;z-index:10080;background:rgba(4,9,20,0.75);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;";

    const isInter = Boolean(produto.origem === "internacional" || produto.internacional === true || produto.internacional === "true" || produto.internacional === 1);
    const isFrete = Boolean(produto.freteGratis === true || produto.freteGratis === "true" || produto.freteGratis === 1);
    const isFlash = Boolean(produto.ofertaRelampago === true || produto.ofertaRelampago === "true" || produto.ofertaRelampago === 1 || produto.superOferta);

    overlay.innerHTML = `
      <div style="width:100%;max-width:480px;background:linear-gradient(165deg,#10203a 0%,#0a1628 100%);border:1px solid rgba(0,208,255,0.3);border-radius:20px;padding:24px;color:#f1f5f9;box-shadow:0 24px 60px rgba(0,0,0,0.6);max-height:90vh;overflow-y:auto;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
          <h3 style="margin:0;font-size:1.15rem;font-weight:800;color:#fff;"><i class="fa-solid fa-pen-to-square" style="color:#f59e0b;"></i> Editar Produto</h3>
          <button type="button" id="estEditClose" style="background:none;border:none;color:#94a3b8;font-size:1.4rem;cursor:pointer;">&times;</button>
        </div>
        <form id="estEditForm" style="display:flex;flex-direction:column;gap:10px;">
          <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;">Nome do Produto</label>
          <input id="estEditNome" type="text" value="${escapeHtml(produto.nome || "")}" required style="padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;" />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;display:block;margin-bottom:4px;">Preço Atual</label>
              <input id="estEditPreco" type="text" value="${escapeHtml(produto.precoAtual || "")}" required style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;" />
            </div>
            <div>
              <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;display:block;margin-bottom:4px;">Preço Antigo (De)</label>
              <input id="estEditPrecoAntigo" type="text" value="${escapeHtml(produto.precoAntigo || "")}" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;" />
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;display:block;margin-bottom:4px;">Quantidade em Estoque</label>
              <input id="estEditQtd" type="number" min="0" value="${Number(produto.quantidade) || 1}" required style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;" />
            </div>
            <div>
              <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;display:block;margin-bottom:4px;">Origem</label>
              <select id="estEditOrigem" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;">
                <option value="nacional" ${!isInter ? "selected" : ""}>🇧🇷 BR Nacional</option>
                <option value="internacional" ${isInter ? "selected" : ""}>✈️ Internacional</option>
              </select>
            </div>
          </div>
          <label style="font-size:0.8rem;font-weight:700;color:#cbd5e1;">Link do Fornecedor</label>
          <input id="estEditLink" type="url" value="${escapeHtml(produto.linkFornecedor || "")}" placeholder="https://..." style="padding:10px;border-radius:10px;border:1px solid rgba(0,208,255,0.28);background:#081326;color:#fff;" />

          <div style="margin-top:4px;padding:12px;border-radius:12px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.28);">
            <div style="font-size:0.82rem;font-weight:800;color:#34d399;margin-bottom:8px;display:flex;align-items:center;gap:6px;">
              <i class="fa-solid fa-sack-dollar"></i> Calculadora de Lucro (Dropshipping)
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
              <div>
                <label style="font-size:0.72rem;color:#cbd5e1;display:block;margin-bottom:3px;">Custo Forn. (R$)</label>
                <input id="estEditCusto" type="number" step="0.01" min="0" value="${Number(produto.custoBase) || ""}" placeholder="0.00" style="width:100%;box-sizing:border-box;padding:8px;border-radius:8px;border:1px solid rgba(16,185,129,0.3);background:#081326;color:#fff;font-size:0.84rem;" />
              </div>
              <div>
                <label style="font-size:0.72rem;color:#cbd5e1;display:block;margin-bottom:3px;">Frete/Taxa (R$)</label>
                <input id="estEditFreteCusto" type="number" step="0.01" min="0" value="${Number(produto.freteMedio) || ""}" placeholder="0.00" style="width:100%;box-sizing:border-box;padding:8px;border-radius:8px;border:1px solid rgba(16,185,129,0.3);background:#081326;color:#fff;font-size:0.84rem;" />
              </div>
              <div>
                <label style="font-size:0.72rem;color:#cbd5e1;display:block;margin-bottom:3px;">Lucro (%)</label>
                <input id="estEditMargem" type="number" step="1" min="0" value="${Number(produto.margemLucro) || ""}" placeholder="Ex: 50" style="width:100%;box-sizing:border-box;padding:8px;border-radius:8px;border:1px solid rgba(16,185,129,0.3);background:#081326;color:#fff;font-size:0.84rem;" />
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
              <button type="button" class="est-margem-preset" data-margem="30" style="padding:4px 9px;border-radius:999px;border:1px solid rgba(52,211,153,0.4);background:rgba(16,185,129,0.15);color:#6ee7b7;font-size:0.74rem;font-weight:700;cursor:pointer;">+30%</button>
              <button type="button" class="est-margem-preset" data-margem="50" style="padding:4px 9px;border-radius:999px;border:1px solid rgba(52,211,153,0.4);background:rgba(16,185,129,0.15);color:#6ee7b7;font-size:0.74rem;font-weight:700;cursor:pointer;">+50%</button>
              <button type="button" class="est-margem-preset" data-margem="80" style="padding:4px 9px;border-radius:999px;border:1px solid rgba(52,211,153,0.4);background:rgba(16,185,129,0.15);color:#6ee7b7;font-size:0.74rem;font-weight:700;cursor:pointer;">+80%</button>
              <button type="button" class="est-margem-preset" data-margem="100" style="padding:4px 9px;border-radius:999px;border:1px solid rgba(52,211,153,0.4);background:rgba(16,185,129,0.15);color:#6ee7b7;font-size:0.74rem;font-weight:700;cursor:pointer;">+100%</button>
            </div>
            <div id="estEditLucroPreview" style="margin-top:8px;font-size:0.8rem;color:#a7f3d0;font-weight:700;"></div>
          </div>

          <div style="display:flex;gap:14px;flex-wrap:wrap;margin:4px 0;">
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.82rem;cursor:pointer;">
              <input id="estEditFrete" type="checkbox" ${isFrete ? "checked" : ""} /> 🚚 Frete Grátis
            </label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.82rem;cursor:pointer;">
              <input id="estEditFlash" type="checkbox" ${isFlash ? "checked" : ""} /> ⚡ Oferta Relâmpago
            </label>
          </div>
          <button type="submit" style="margin-top:6px;padding:12px;border:none;border-radius:12px;background:linear-gradient(135deg,#10b981,#059669);color:#fff;font-weight:800;font-size:0.95rem;cursor:pointer;">
            Salvar Alterações
          </button>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);
    const fechar = () => overlay.remove();
    overlay.querySelector("#estEditClose").addEventListener("click", fechar);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) fechar(); });

    const inpCusto = overlay.querySelector("#estEditCusto");
    const inpFreteCusto = overlay.querySelector("#estEditFreteCusto");
    const inpMargem = overlay.querySelector("#estEditMargem");
    const inpPreco = overlay.querySelector("#estEditPreco");
    const previewLucro = overlay.querySelector("#estEditLucroPreview");

    function atualizarCalculoLucroModal(aplicarNoPreco = true) {
      const custo = parseFloat(inpCusto.value) || 0;
      const freteC = parseFloat(inpFreteCusto.value) || 0;
      const margem = parseFloat(inpMargem.value) || 0;
      const custoTotal = custo + freteC;

      if (custoTotal > 0 && margem > 0) {
        const precoVenda = custoTotal * (1 + margem / 100);
        const lucroR = precoVenda - custoTotal;
        if (aplicarNoPreco) {
          inpPreco.value = `R$ ${precoVenda.toFixed(2).replace(".", ",")}`;
        }
        previewLucro.innerHTML = `Preço sugerido: <strong style="color:#fff;">R$ ${precoVenda.toFixed(2).replace(".", ",")}</strong> • Lucro líquido: <strong style="color:#34d399;">+R$ ${lucroR.toFixed(2).replace(".", ",")}</strong>`;
      } else {
        const precoAtualNum = parseFloat(String(inpPreco.value || "").replace(/[^\d,]/g, "").replace(",", ".")) || 0;
        if (custoTotal > 0 && precoAtualNum > 0) {
          const lucroR = precoAtualNum - custoTotal;
          previewLucro.innerHTML = lucroR >= 0
            ? `Lucro líquido atual: <strong style="color:#34d399;">+R$ ${lucroR.toFixed(2).replace(".", ",")}</strong>`
            : `<span style="color:#fca5a5;">Atenção: preço abaixo do custo (-R$ ${Math.abs(lucroR).toFixed(2).replace(".", ",")})</span>`;
        } else {
          previewLucro.textContent = "Informe o custo do fornecedor e a % de lucro para calcular automaticamente.";
        }
      }
    }

    [inpCusto, inpFreteCusto, inpMargem].forEach(el => {
      if (el) el.addEventListener("input", () => atualizarCalculoLucroModal(true));
    });
    overlay.querySelectorAll(".est-margem-preset").forEach(btn => {
      btn.addEventListener("click", () => {
        inpMargem.value = btn.getAttribute("data-margem");
        atualizarCalculoLucroModal(true);
      });
    });
    atualizarCalculoLucroModal(false);

    overlay.querySelector("#estEditForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const atualizado = {
        ...produto,
        nome: overlay.querySelector("#estEditNome").value.trim(),
        precoAtual: overlay.querySelector("#estEditPreco").value.trim(),
        precoAntigo: overlay.querySelector("#estEditPrecoAntigo").value.trim(),
        quantidade: Number(overlay.querySelector("#estEditQtd").value) || 0,
        origem: overlay.querySelector("#estEditOrigem").value,
        internacional: overlay.querySelector("#estEditOrigem").value === "internacional",
        linkFornecedor: overlay.querySelector("#estEditLink").value.trim(),
        custoBase: parseFloat(inpCusto.value) || undefined,
        freteMedio: parseFloat(inpFreteCusto.value) || undefined,
        margemLucro: parseFloat(inpMargem.value) || undefined,
        freteGratis: overlay.querySelector("#estEditFrete").checked,
        ofertaRelampago: overlay.querySelector("#estEditFlash").checked,
        superOferta: overlay.querySelector("#estEditFlash").checked
      };

      const idx = produtos.findIndex(p => String(p.id) === String(produto.id));
      if (idx !== -1) produtos[idx] = atualizado;
      sincronizarLocalStorage(produtos);
      try { localStorage.removeItem(`mix_oferta_endtime_${produto.id}`); } catch (_) {}

      try {
        const token = localStorage.getItem("token") || "MOCK_TOKEN";
        await fetch(apiUrl(`/api/produtos/${encodeURIComponent(produto.id)}`), {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify(atualizado)
        });
      } catch (_) {}

      fechar();
      tbody.innerHTML = "";
      produtos.forEach(p => tbody.appendChild(montarLinha(p)));
    });
  }

  function montarLinha(produto) {
    const tr = document.createElement("tr");
    tr.className = "estoque-pro-row";
    tr.dataset.id = String(produto.id);

    const imgUrl = produto.imagem || produto.img || placeholderImagem;
    const nomeProd = produto.nome || "Produto sem nome";
    const skuProd = produto.sku || ('SKU-' + String(produto.id || '0001').padStart(4, '0'));
    const linkForn = produto.linkFornecedor || "";
    const custoTotalProd = (Number(produto.custoBase) || 0) + (Number(produto.freteMedio) || 0);
    const precoNumProd = parseFloat(String(produto.precoAtual || produto.preco || "0").replace(/[^\d,]/g, "").replace(",", ".")) || 0;
    const lucroProd = custoTotalProd > 0 && precoNumProd > 0 ? (precoNumProd - custoTotalProd) : 0;

    tr.innerHTML = `
      <td class="col-td-imagem">
        <img class="estoque-pro-img" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(nomeProd)}">
      </td>
      <td class="col-td-nome">
        <div class="estoque-prod-titulo" title="${escapeHtml(nomeProd)}">${escapeHtml(nomeProd)}</div>
        <span class="estoque-prod-sku">
          <i class="fa-solid fa-barcode"></i> SKU: ${escapeHtml(skuProd)}
        </span>
      </td>
      <td class="col-td-preco">
        <span class="estoque-prod-preco">${escapeHtml(formatarPreco(produto))}</span>
        ${custoTotalProd > 0 ? `<div style="margin-top:4px;font-size:0.72rem;font-weight:700;color:${lucroProd >= 0 ? '#15803d' : '#dc2626'};background:${lucroProd >= 0 ? '#dcfce7' : '#fee2e2'};padding:2px 7px;border-radius:6px;display:inline-block;white-space:nowrap;">${lucroProd >= 0 ? 'Lucro: +' : 'Prejuízo: '}R$ ${Math.abs(lucroProd).toFixed(2).replace('.', ',')}</div>` : ""}
      </td>
      <td class="col-td-qtd">
        <input type="number" class="estoque-pro-qtd" value="${Number(produto.quantidade) || 1}" readonly>
      </td>
      <td class="col-td-fornecedor">
        ${linkForn ? `
          <a href="${escapeHtml(linkForn)}" target="_blank" class="estoque-pro-btn" style="background:#f0fdf4; color:#166534; border:1px solid #bbf7d0; font-size:0.78rem; padding:6px 10px; text-decoration:none; display:inline-flex; align-items:center; gap:5px; border-radius:8px; font-weight:700; white-space:nowrap;" title="Abrir página do fornecedor em nova aba">
            <i class="fa-solid fa-arrow-up-right-from-square"></i> Ver no Fornecedor
          </a>
        ` : `
          <span style="color:#94a3b8; font-size:0.8rem; font-style:italic; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;">
            <i class="fa-solid fa-link-slash"></i> Sem link de origem
          </span>
        `}
      </td>
      <td class="col-td-monitor" style="text-align:center; white-space:nowrap;">
        ${linkForn ? `
          <span class="status-link-pill" style="font-size:0.75rem; color:#15803d; background:#dcfce7; border:1px solid #86efac; padding:5px 10px; border-radius:999px; font-weight:700; display:inline-flex; align-items:center; gap:5px;">
            <i class="fa-solid fa-circle-check"></i> Monitorado Ativo
          </span>
        ` : `
          <span style="font-size:0.75rem; color:#64748b; background:#f1f5f9; border:1px solid #cbd5e1; padding:5px 10px; border-radius:999px; font-weight:600; display:inline-flex; align-items:center; gap:5px;">
            <i class="fa-regular fa-circle-pause"></i> Não monitorado
          </span>
        `}
      </td>
      <td class="col-td-data">
        <span class="estoque-prod-data">${escapeHtml(formatarData(produto))}</span>
      </td>
      <td class="col-td-acoes">
        <div class="estoque-acoes-btns" style="display:flex; flex-direction:row; align-items:center; justify-content:flex-end; gap:4px; flex-wrap:nowrap;">
          <a href="produto.html?id=${encodeURIComponent(produto.id)}" class="estoque-pro-btn btn-ver-produto" target="_blank" style="display:inline-flex; align-items:center; justify-content:center; gap:4px; padding:6px 8px; border-radius:8px; white-space:nowrap; font-size:0.73rem; font-weight:700; text-decoration:none; width:auto;">
            <i class="fa-solid fa-eye"></i> Ver
          </a>
          <button type="button" class="estoque-pro-btn btn-editar-estoque" style="background:linear-gradient(135deg,#f59e0b,#d97706); color:#ffffff; border:none; padding:6px 8px; font-size:0.73rem; border-radius:8px; cursor:pointer; font-weight:700; white-space:nowrap; display:inline-flex; align-items:center; justify-content:center; gap:4px; width:auto;" title="Editar produto">
            <i class="fa-solid fa-pen-to-square"></i> Editar
          </button>
          <button type="button" class="estoque-pro-btn btn-remover estoque-pro-remover" data-id="${escapeHtml(produto.id)}" style="display:inline-flex; align-items:center; justify-content:center; gap:4px; padding:6px 8px; border-radius:8px; white-space:nowrap; font-size:0.73rem; font-weight:700; width:auto;">
            <i class="fa-solid fa-trash-can"></i> Remover
          </button>
        </div>
      </td>
    `;

    // Botão normal de remover
    tr.querySelector(".estoque-pro-remover").addEventListener("click", () => removerProduto(produto.id, tr));

    // Botão de editar produto
    const btnEditar = tr.querySelector(".btn-editar-estoque");
    if (btnEditar) {
      btnEditar.addEventListener("click", () => abrirModalEditarEstoque(produto));
    }

    // Botão de remoção por produto excluído/esgotado no fornecedor
    const btnEsgotado = tr.querySelector(".btn-esgotado-fornecedor");
    if (btnEsgotado) {
      btnEsgotado.addEventListener("click", () => {
        if (confirm(`⚠️ O produto "${nomeProd}" foi excluído ou esgotado no site do fornecedor?\n\nAo confirmar, ele será EXCLUÍDO AUTOMATICAMENTE da sua loja virtual e do estoque agora.`)) {
          removerProduto(produto.id, tr, true);
        }
      });
    }

    return tr;
  }

  function renderizar(lista) {
    produtos = Array.isArray(lista) ? lista : [];

    if (contador) contador.textContent = String(produtos.length);
    if (!produtos.length) {
      mostrarMensagem("Nenhum produto cadastrado no estoque.", "Adicione produtos para começar a gerenciar seu estoque!");
      return;
    }

    tbody.innerHTML = "";
    produtos.forEach(produto => {
      const tr = montarLinha(produto);
      tbody.appendChild(tr);
      fadeIn(tr);
    });
  }

  async function carregarProdutos() {
    mostrarMensagem("Carregando produtos cadastrados...");

    try {
      const response = await fetch(apiUrl("/api/produtos"));
      const data = await response.json();

      if (!response.ok || !data.sucesso || !Array.isArray(data.produtos)) {
        throw new Error(data.mensagem || "Não foi possível carregar os produtos do banco.");
      }

      // Preserva linkFornecedor e alterações locais (origem/internacional/frete/oferta)
      const locais = lerProdutosLocais();
      const mapaLocais = new Map();
      locais.forEach(p => {
        if (p && p.id != null) mapaLocais.set(String(p.id), p);
      });

      const produtosMesclados = data.produtos.map(p => {
        const lp = mapaLocais.get(String(p.id));
        const linkBanco = p.linkFornecedor ? String(p.linkFornecedor).trim() : "";
        const linkLocal = lp && lp.linkFornecedor ? String(lp.linkFornecedor).trim() : "";
        if (lp && lp._editadoLocal) {
          return {
            ...p,
            origem: lp.origem || p.origem,
            internacional: lp.internacional !== undefined ? lp.internacional : p.internacional,
            freteGratis: lp.freteGratis !== undefined ? lp.freteGratis : p.freteGratis,
            ofertaRelampago: lp.ofertaRelampago !== undefined ? lp.ofertaRelampago : p.ofertaRelampago,
            superOferta: lp.superOferta !== undefined ? lp.superOferta : p.superOferta,
            linkFornecedor: linkBanco || linkLocal,
            _editadoLocal: lp._editadoLocal
          };
        }
        return {
          ...p,
          linkFornecedor: linkBanco || linkLocal
        };
      });

      sincronizarLocalStorage(produtosMesclados);
      renderizar(produtosMesclados);
    } catch (error) {
      const produtosLocais = lerProdutosLocais();
      renderizar(produtosLocais);

      if (!produtosLocais.length) {
        mostrarMensagem("Não foi possível carregar os produtos.", "Cadastre produtos na vitrine para visualizá-los aqui.");
      }
    }
  }

  async function removerProduto(id, tr, porFornecedor = false) {
    if (!porFornecedor) {
      if (!confirm("Tem certeza que deseja remover este produto da loja e do estoque?")) return;
    }

    const token = localStorage.getItem("token");
    const produtoRemovido = produtos.find(produto => String(produto.id) === String(id));
    const listaAnterior = [...produtos];
    const listaAtualizada = produtos.filter(produto => String(produto.id) !== String(id));

    tr.style.transition = "opacity 0.5s, transform 0.5s";
    tr.style.opacity = 0;
    tr.style.transform = "scale(0.97)";

    try {
      if (token) {
        const response = await fetch(apiUrl(`/api/produtos/${encodeURIComponent(id)}`), {
          method: "DELETE",
          headers: {
            "Authorization": `Bearer ${token}`
          }
        });
        const data = await response.json().catch(() => ({}));
      }

      // Adiciona à lista de removidos para não voltar
      try {
        let removidos = JSON.parse(localStorage.getItem("produtos_removidos") || "[]");
        if (!removidos.includes(Number(id))) {
          removidos.push(Number(id));
          localStorage.setItem("produtos_removidos", JSON.stringify(removidos));
        }
      } catch (_) {}

      // Sincroniza 'loja' e 'produtosLoja'
      sincronizarLocalStorage(listaAtualizada);

      setTimeout(() => {
        renderizar(listaAtualizada);
        if (porFornecedor) {
          alert(`✅ O produto "${produtoRemovido ? produtoRemovido.nome : ''}" foi excluído da sua loja virtual e do estoque com sucesso!`);
        }
      }, 350);

    } catch (error) {
      console.error("Erro ao remover produto:", error);
      alert(error.message || "Não foi possível remover o produto.");
      renderizar(listaAnterior);
      if (produtoRemovido) sincronizarLocalStorage(listaAnterior);
    }
  }

  const NOTIF_STORAGE_KEY = "estoque_notificacoes_exclusao";
  const btnNotificacoes = document.getElementById("btnNotificacoesEstoque");
  const badgeNotificacoes = document.getElementById("badgeNotificacoesEstoque");
  let verificacaoEmAndamento = false;

  function obterNotificacoes() {
    try {
      const parsed = JSON.parse(localStorage.getItem(NOTIF_STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function salvarNotificacoes(lista) {
    try {
      localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(lista.slice(0, 50)));
    } catch (_) {}
    atualizarBadgeNotificacoes();
  }

  function atualizarBadgeNotificacoes() {
    if (!badgeNotificacoes) return;
    const naoLidas = obterNotificacoes().filter(n => !n.lida).length;
    if (naoLidas > 0) {
      badgeNotificacoes.textContent = naoLidas > 99 ? "99+" : String(naoLidas);
      badgeNotificacoes.style.display = "inline-block";
    } else {
      badgeNotificacoes.style.display = "none";
    }
  }

  function registrarNotificacoesExclusao(removidos) {
    if (!Array.isArray(removidos) || !removidos.length) return;
    const atuais = obterNotificacoes();
    const agora = new Date().toLocaleString("pt-BR");
    const novas = removidos.map(item => ({
      id: item.id,
      nome: item.nome || "Produto",
      sku: item.sku || "",
      imagem: item.imagem || "https://via.placeholder.com/80?text=Produto",
      linkFornecedor: item.linkFornecedor || "",
      motivo: item.motivo || "Link do fornecedor saiu da internet",
      dataHora: agora,
      lida: false
    }));
    salvarNotificacoes([...novas, ...atuais]);
  }

  function injetarEstilosPopupFornecedor() {
    if (document.getElementById("estilo-popup-fornecedor-auto")) return;
    const style = document.createElement("style");
    style.id = "estilo-popup-fornecedor-auto";
    style.textContent = `
      @keyframes popInFornecedor {
        0% { opacity: 0; transform: translateY(18px) scale(0.95); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes pulseAlertGlow {
        0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.45); }
        50% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
      }
      .forn-popup-overlay {
        position: fixed; inset: 0; z-index: 10000;
        background: rgba(2, 6, 23, 0.78);
        backdrop-filter: blur(8px);
        display: flex; align-items: center; justify-content: center; padding: 18px;
      }
      .forn-popup-card {
        width: 100%; max-width: 540px;
        background: linear-gradient(160deg, #0f172a 0%, #1e1b4b 55%, #0f172a 100%);
        border: 1px solid rgba(248, 113, 113, 0.35);
        border-radius: 20px;
        box-shadow: 0 25px 60px rgba(0, 0, 0, 0.65), 0 0 40px rgba(239, 68, 68, 0.16);
        color: #f8fafc;
        overflow: hidden;
        animation: popInFornecedor 0.28s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .forn-popup-card.sucesso {
        border-color: rgba(52, 211, 153, 0.35);
        box-shadow: 0 25px 60px rgba(0, 0, 0, 0.65), 0 0 40px rgba(16, 185, 129, 0.16);
      }
      .forn-popup-header {
        padding: 20px 22px 16px;
        display: flex; align-items: center; gap: 14px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.14);
        background: rgba(239, 68, 68, 0.08);
      }
      .forn-popup-card.sucesso .forn-popup-header {
        background: rgba(16, 185, 129, 0.08);
      }
      .forn-popup-icon {
        width: 48px; height: 48px; border-radius: 14px; flex-shrink: 0;
        display: flex; align-items: center; justify-content: center;
        font-size: 22px; color: #fff;
        background: linear-gradient(135deg, #ef4444, #dc2626);
        animation: pulseAlertGlow 2s infinite;
      }
      .forn-popup-card.sucesso .forn-popup-icon {
        background: linear-gradient(135deg, #10b981, #059669);
        animation: none;
      }
      .forn-popup-badge {
        display: inline-block; font-size: 10px; font-weight: 800; letter-spacing: 0.08em;
        text-transform: uppercase; padding: 3px 9px; border-radius: 999px;
        background: rgba(239, 68, 68, 0.2); color: #fca5a5;
        border: 1px solid rgba(248, 113, 113, 0.35); margin-bottom: 4px;
      }
      .forn-popup-card.sucesso .forn-popup-badge {
        background: rgba(16, 185, 129, 0.2); color: #6ee7b7;
        border-color: rgba(52, 211, 153, 0.35);
      }
      .forn-popup-body {
        padding: 18px 22px; max-height: 54vh; overflow-y: auto;
        display: flex; flex-direction: column; gap: 12px;
      }
      .forn-item-removido {
        display: flex; gap: 12px; align-items: center;
        padding: 12px; border-radius: 14px;
        background: rgba(15, 23, 42, 0.72);
        border: 1px solid rgba(148, 163, 184, 0.16);
      }
      .forn-item-removido img {
        width: 54px; height: 54px; object-fit: cover; border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.2); flex-shrink: 0;
      }
      .forn-popup-footer {
        padding: 14px 22px 18px;
        display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap;
        border-top: 1px solid rgba(148, 163, 184, 0.12);
        background: rgba(2, 6, 23, 0.35);
      }
    `;
    document.head.appendChild(style);
  }

  function mostrarPopupProdutoDeletado(removidos) {
    if (!Array.isArray(removidos) || !removidos.length) return;
    injetarEstilosPopupFornecedor();
    const antigo = document.getElementById("modalPopupProdutoDeletadoAuto");
    if (antigo) antigo.remove();

    const overlay = document.createElement("div");
    overlay.id = "modalPopupProdutoDeletadoAuto";
    overlay.className = "forn-popup-overlay";

    const itensHtml = removidos.map(item => `
      <div class="forn-item-removido">
        <img src="${item.imagem || "https://via.placeholder.com/80?text=Produto"}" alt="${item.nome}" onerror="this.src='https://via.placeholder.com/80?text=Produto'">
        <div style="min-width:0; flex:1;">
          <div style="font-weight:700; font-size:14px; color:#f8fafc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.nome}</div>
          ${item.sku ? `<div style="font-size:11px; color:#94a3b8; margin-top:2px;">SKU: ${item.sku}</div>` : ""}
          <div style="font-size:12px; color:#fca5a5; margin-top:4px;"><i class="fa-solid fa-link-slash"></i> ${item.motivo || "Link do fornecedor saiu do ar"}</div>
          <div style="font-size:11px; color:#64748b; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.linkFornecedor || ""}</div>
        </div>
      </div>
    `).join("");

    overlay.innerHTML = `
      <div class="forn-popup-card">
        <div class="forn-popup-header">
          <div class="forn-popup-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
          <div style="flex:1;">
            <span class="forn-popup-badge">Exclusão Automática</span>
            <h3 style="margin:0; font-size:17px; font-weight:800; color:#fff;">
              ${removidos.length === 1 ? "Produto removido automaticamente" : `${removidos.length} produtos removidos automaticamente`}
            </h3>
            <p style="margin:4px 0 0; font-size:12.5px; color:#cbd5e1;">
              O link do fornecedor saiu da internet. O item foi excluído da loja e do estoque.
            </p>
          </div>
        </div>
        <div class="forn-popup-body">${itensHtml}</div>
        <div class="forn-popup-footer">
          <button type="button" id="btnFornecedorVerHistorico" style="padding:10px 16px; border-radius:10px; border:1px solid rgba(148,163,184,0.3); background:rgba(30,41,59,0.85); color:#e2e8f0; font-weight:600; cursor:pointer;">
            <i class="fa-solid fa-bell"></i> Ver Notificações
          </button>
          <button type="button" id="btnFornecedorEntendido" style="padding:10px 20px; border-radius:10px; border:none; background:linear-gradient(135deg,#ef4444,#dc2626); color:#fff; font-weight:700; cursor:pointer; box-shadow:0 6px 18px rgba(239,68,68,0.35);">
            Entendido
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const fechar = () => overlay.remove();
    overlay.querySelector("#btnFornecedorEntendido").addEventListener("click", fechar);
    overlay.querySelector("#btnFornecedorVerHistorico").addEventListener("click", () => {
      fechar();
      abrirModalNotificacoesEstoque();
    });
    overlay.addEventListener("click", (e) => { if (e.target === overlay) fechar(); });
  }

  function mostrarPopupStatusFornecedores({ tipo = "sucesso", titulo, mensagem }) {
    injetarEstilosPopupFornecedor();
    const antigo = document.getElementById("modalPopupStatusFornecedor");
    if (antigo) antigo.remove();

    const overlay = document.createElement("div");
    overlay.id = "modalPopupStatusFornecedor";
    overlay.className = "forn-popup-overlay";

    overlay.innerHTML = `
      <div class="forn-popup-card ${tipo === "sucesso" ? "sucesso" : ""}">
        <div class="forn-popup-header">
          <div class="forn-popup-icon">
            <i class="fa-solid ${tipo === "sucesso" ? "fa-circle-check" : "fa-circle-info"}"></i>
          </div>
          <div>
            <span class="forn-popup-badge">Monitoramento de Fornecedores</span>
            <h3 style="margin:0; font-size:17px; font-weight:800; color:#fff;">${titulo}</h3>
          </div>
        </div>
        <div class="forn-popup-body">
          <p style="margin:0; font-size:14px; line-height:1.55; color:#cbd5e1;">${mensagem}</p>
        </div>
        <div class="forn-popup-footer">
          <button type="button" id="btnFecharStatusForn" style="padding:10px 20px; border-radius:10px; border:none; background:linear-gradient(135deg,#10b981,#059669); color:#fff; font-weight:700; cursor:pointer;">
            Fechar
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const fechar = () => overlay.remove();
    overlay.querySelector("#btnFecharStatusForn").addEventListener("click", fechar);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) fechar(); });
  }

  function abrirModalNotificacoesEstoque() {
    injetarEstilosPopupFornecedor();
    const antigo = document.getElementById("modalHistoricoNotificacoesEstoque");
    if (antigo) antigo.remove();

    const lista = obterNotificacoes().map(n => ({ ...n, lida: true }));
    salvarNotificacoes(lista);

    const overlay = document.createElement("div");
    overlay.id = "modalHistoricoNotificacoesEstoque";
    overlay.className = "forn-popup-overlay";

    const corpoHtml = lista.length
      ? lista.map(n => `
        <div class="forn-item-removido">
          <img src="${n.imagem || "https://via.placeholder.com/80?text=Produto"}" alt="${n.nome}" onerror="this.src='https://via.placeholder.com/80?text=Produto'">
          <div style="min-width:0; flex:1;">
            <div style="display:flex; justify-content:space-between; gap:8px; align-items:center;">
              <strong style="font-size:13.5px; color:#f8fafc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${n.nome}</strong>
              <span style="font-size:10.5px; color:#94a3b8; flex-shrink:0;">${n.dataHora || ""}</span>
            </div>
            <div style="font-size:12px; color:#fca5a5; margin-top:3px;"><i class="fa-solid fa-trash-can"></i> ${n.motivo}</div>
            <div style="font-size:11px; color:#64748b; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${n.linkFornecedor || ""}</div>
          </div>
        </div>
      `).join("")
      : `<div style="text-align:center; padding:26px 12px; color:#94a3b8; font-size:14px;">
          <i class="fa-regular fa-bell-slash" style="font-size:28px; display:block; margin-bottom:10px; color:#64748b;"></i>
          Nenhum produto foi deletado automaticamente até o momento.
        </div>`;

    overlay.innerHTML = `
      <div class="forn-popup-card">
        <div class="forn-popup-header">
          <div class="forn-popup-icon"><i class="fa-solid fa-bell"></i></div>
          <div>
            <span class="forn-popup-badge">Central de Alertas</span>
            <h3 style="margin:0; font-size:17px; font-weight:800; color:#fff;">Produtos Deletados Automaticamente</h3>
            <p style="margin:3px 0 0; font-size:12px; color:#cbd5e1;">Histórico de itens removidos quando o link do fornecedor saiu do ar.</p>
          </div>
        </div>
        <div class="forn-popup-body">${corpoHtml}</div>
        <div class="forn-popup-footer">
          ${lista.length ? `<button type="button" id="btnLimparNotifEstoque" style="padding:10px 16px; border-radius:10px; border:1px solid rgba(248,113,113,0.35); background:rgba(239,68,68,0.12); color:#fca5a5; font-weight:600; cursor:pointer;">Limpar Histórico</button>` : ""}
          <button type="button" id="btnFecharNotifEstoque" style="padding:10px 20px; border-radius:10px; border:none; background:linear-gradient(135deg,#2563eb,#1d4ed8); color:#fff; font-weight:700; cursor:pointer;">Fechar</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const fechar = () => overlay.remove();
    overlay.querySelector("#btnFecharNotifEstoque").addEventListener("click", fechar);
    const btnLimpar = overlay.querySelector("#btnLimparNotifEstoque");
    if (btnLimpar) {
      btnLimpar.addEventListener("click", () => {
        salvarNotificacoes([]);
        fechar();
      });
    }
    overlay.addEventListener("click", (e) => { if (e.target === overlay) fechar(); });
  }

  async function verificarLinksFornecedores({ silencioso = false } = {}) {
    if (verificacaoEmAndamento) return;
    const produtosComLink = produtos.filter(p => p.linkFornecedor && String(p.linkFornecedor).trim() !== "");

    if (!produtosComLink.length) {
      if (!silencioso) {
        mostrarPopupStatusFornecedores({
          tipo: "info",
          titulo: "Nenhum link monitorado",
          mensagem: "Nenhum produto possui link de fornecedor cadastrado ainda. Edite um produto e preencha o campo <strong>Link de Origem</strong> para ativar a exclusão automática."
        });
      }
      return;
    }

    verificacaoEmAndamento = true;
    const htmlOriginalBtn = btnVerificar ? btnVerificar.innerHTML : "";
    if (btnVerificar && !silencioso) {
      btnVerificar.disabled = true;
      btnVerificar.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Verificando links...`;
    }

    try {
      const resp = await fetch(apiUrl("/api/fornecedor/verificar-links"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          autoDeletar: true,
          produtos: produtosComLink.map(p => ({
            id: p.id,
            nome: p.nome,
            sku: p.sku,
            imagem: p.imagem,
            linkFornecedor: p.linkFornecedor
          }))
        })
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.sucesso) {
        throw new Error(data.mensagem || "Não foi possível verificar os links dos fornecedores.");
      }

      const removidos = Array.isArray(data.removidos) ? data.removidos : [];
      if (removidos.length > 0) {
        const idsRemovidos = new Set(removidos.map(r => String(r.id)));
        const token = localStorage.getItem("token");

        // Garante exclusão no localStorage e na API caso o backend esteja sem pool
        for (const rem of removidos) {
          if (token && !rem.deletado) {
            try {
              await fetch(apiUrl(`/api/produtos/${encodeURIComponent(rem.id)}`), {
                method: "DELETE",
                headers: { "Authorization": `Bearer ${token}` }
              });
            } catch (_) {}
          }
          try {
            let listaRemovidos = JSON.parse(localStorage.getItem("produtos_removidos") || "[]");
            if (!listaRemovidos.includes(Number(rem.id))) {
              listaRemovidos.push(Number(rem.id));
              localStorage.setItem("produtos_removidos", JSON.stringify(listaRemovidos));
            }
          } catch (_) {}
        }

        const listaAtualizada = produtos.filter(p => !idsRemovidos.has(String(p.id)));
        sincronizarLocalStorage(listaAtualizada);
        renderizar(listaAtualizada);

        registrarNotificacoesExclusao(removidos);
        mostrarPopupProdutoDeletado(removidos);
      } else if (!silencioso) {
        mostrarPopupStatusFornecedores({
          tipo: "sucesso",
          titulo: "Todos os fornecedores estão online!",
          mensagem: `Foram verificados <strong>${data.totalVerificados}</strong> link(s) de fornecedor e todos continuam ativos na internet.`
        });
      }
    } catch (err) {
      console.error("[FORNECEDOR] Erro na verificação automática:", err);
      if (!silencioso) {
        mostrarPopupStatusFornecedores({
          tipo: "info",
          titulo: "Aviso na verificação",
          mensagem: err.message || "Não foi possível conectar ao servidor para verificar os links agora."
        });
      }
    } finally {
      verificacaoEmAndamento = false;
      if (btnVerificar && !silencioso) {
        btnVerificar.disabled = false;
        btnVerificar.innerHTML = htmlOriginalBtn;
      }
    }
  }

  /**
   * Varredura de integridade dos links de fornecedores
   */
  if (btnVerificar) {
    btnVerificar.addEventListener("click", () => {
      verificarLinksFornecedores({ silencioso: false });
    });
  }

  if (btnNotificacoes) {
    btnNotificacoes.addEventListener("click", abrirModalNotificacoesEstoque);
  }

  atualizarBadgeNotificacoes();
  carregarProdutos().then(() => {
    setTimeout(() => verificarLinksFornecedores({ silencioso: true }), 2000);
    setInterval(() => verificarLinksFornecedores({ silencioso: true }), 5 * 60 * 1000);
  });
});
