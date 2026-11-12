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
        <td colspan="7" style="color:#64748b;text-align:center;padding:40px 0;font-size:1.15em;font-weight:600;background:linear-gradient(90deg,#e0e7ef 60%,#f1f5f9 100%);border-radius:14px;box-shadow:0 2px 12px #2563eb22;">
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

  function montarLinha(produto) {
    const tr = document.createElement("tr");
    tr.className = "estoque-pro-row";
    tr.dataset.id = String(produto.id);

    const imgUrl = produto.imagem || produto.img || placeholderImagem;
    const nomeProd = produto.nome || "Produto sem nome";
    const skuProd = produto.sku || ('SKU-' + String(produto.id || '0001').padStart(4, '0'));
    const linkForn = produto.linkFornecedor || "";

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
      </td>
      <td class="col-td-qtd">
        <input type="number" class="estoque-pro-qtd" value="${Number(produto.quantidade) || 1}" readonly>
      </td>
      <td class="col-td-fornecedor">
        ${linkForn ? `
          <div style="display:flex; flex-direction:column; gap:4px; max-width:210px;">
            <a href="${escapeHtml(linkForn)}" target="_blank" class="estoque-pro-btn" style="background:#f0fdf4; color:#166534; border:1px solid #bbf7d0; font-size:0.78rem; padding:5px 8px; text-decoration:none; display:inline-flex; align-items:center; gap:5px; border-radius:6px; font-weight:700;" title="Abrir página do fornecedor em nova aba">
              <i class="fa-solid fa-arrow-up-right-from-square"></i> Ver no Fornecedor
            </a>
            <span class="status-link-pill" style="font-size:0.73rem; color:#15803d; font-weight:600; display:inline-flex; align-items:center; gap:3px;">
              <i class="fa-solid fa-circle-check"></i> Monitorado Ativo
            </span>
          </div>
        ` : `
          <span style="color:#94a3b8; font-size:0.8rem; font-style:italic; display:inline-flex; align-items:center; gap:4px;">
            <i class="fa-solid fa-link-slash"></i> Sem link de origem
          </span>
        `}
      </td>
      <td class="col-td-data">
        <span class="estoque-prod-data">${escapeHtml(formatarData(produto))}</span>
      </td>
      <td class="col-td-acoes">
        <div class="estoque-acoes-btns" style="display:flex; flex-direction:column; gap:4px;">
          <a href="produto.html?id=${encodeURIComponent(produto.id)}" class="estoque-pro-btn btn-ver-produto" target="_blank">
            Ver Produto
          </a>
          ${linkForn ? `
            <button type="button" class="estoque-pro-btn btn-esgotado-fornecedor" style="background:#fff1f2; color:#be123c; border:1px solid #fecdd3; padding:5px 8px; font-size:0.75rem; border-radius:6px; cursor:pointer; font-weight:700;" title="Clique aqui caso o fornecedor tenha deletado ou esgotado o produto">
              <i class="fa-solid fa-ban"></i> Esgotado no Fornecedor
            </button>
          ` : ''}
          <button type="button" class="estoque-pro-btn btn-remover estoque-pro-remover" data-id="${escapeHtml(produto.id)}">
            Remover
          </button>
        </div>
      </td>
    `;

    // Botão normal de remover
    tr.querySelector(".estoque-pro-remover").addEventListener("click", () => removerProduto(produto.id, tr));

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

      sincronizarLocalStorage(data.produtos);
      renderizar(data.produtos);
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

  /**
   * Varredura de integridade dos links de fornecedores
   */
  if (btnVerificar) {
    btnVerificar.addEventListener("click", () => {
      const produtosComLink = produtos.filter(p => p.linkFornecedor && String(p.linkFornecedor).trim() !== "");

      if (!produtosComLink.length) {
        alert("ℹ️ Nenhum produto possui link de fornecedor cadastrado ainda.\n\nEdite um produto na vitrine e preencha o campo 'Link de Onde o Produto Foi Encontrado' para ativar o monitoramento.");
        return;
      }

      let mensagem = `🔍 MONITORAMENTO DE FORNECEDORES\n\nForam encontrados ${produtosComLink.length} produto(s) com links de fornecedor cadastrados:\n`;
      produtosComLink.forEach((p, idx) => {
        mensagem += `\n${idx + 1}. [${p.nome}]\n   Origem: ${p.linkFornecedor.substring(0, 45)}...`;
      });
      mensagem += "\n\nDeseja testar se algum desses produtos foi excluído pelo fornecedor?";

      if (confirm(mensagem)) {
        // Abrir link do primeiro para conferência rápida ou permitir ação rápida
        const escolha = prompt(
          `Digite o NÚMERO do produto que foi excluído no fornecedor para retirá-lo da loja virtual (ou deixe em branco para cancelar):`,
          ""
        );

        const numEscolhido = parseInt(escolha, 10);
        if (numEscolhido >= 1 && numEscolhido <= produtosComLink.length) {
          const itemParaExcluir = produtosComLink[numEscolhido - 1];
          const trElement = tbody.querySelector(`tr[data-id="${itemParaExcluir.id}"]`);
          if (confirm(`Confirmar exclusão automática de "${itemParaExcluir.nome}" da loja virtual?`)) {
            removerProduto(itemParaExcluir.id, trElement || document.createElement("tr"), true);
          }
        }
      }
    });
  }

  carregarProdutos();
});
