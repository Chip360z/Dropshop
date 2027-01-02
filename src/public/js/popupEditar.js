/**
 * popupEditar.js
 * Painel Administrativo de Cadastro e Edição de Produtos
 * MIX-PROMOÇÃO (Dropshop) - 2026
 */

// Subcategorias mapeadas por categoria principal
const subcategoriasPorCategoria = {
  eletronicos: ["Celulares", "Notebooks", "Acessórios", "TVs", "Áudio"],
  informatica: ["Computadores", "Periféricos", "Redes", "Armazenamento"],
  eletrica: ["Fios", "Tomadas", "Lâmpadas", "Ferramentas"],
  moda: ["Masculina", "Feminina", "Calçados", "Acessórios"],
  "moda-infantil": ["Roupas Infantis", "Calçados Infantis", "Acessórios Infantis"],
  acessorios: [
    "Relógios",
    "Óculos de Sol e Grau",
    "Bolsas e Mochilas",
    "Carteiras",
    "Cintos",
    "Bonés e Chapéus",
    "Bijuterias e Joias",
    "Acessórios para Celular",
    "Lenços e Cachecóis",
    "Diversos"
  ],
  casa: ["Cozinha", "Quarto", "Sala", "Banheiro", "Decoração"],
  esportes: ["Academia", "Ciclismo", "Futebol", "Natação"],
  beleza: ["Maquiagem", "Cabelos", "Corpo", "Perfumes"],
  brinquedos: ["Educativos", "Bonecos", "Jogos", "Ao ar livre"],
  outros: ["Papelaria e Escritório", "Pet Shop", "Automotivo", "Livros", "Diversos"]
};

// Referência ao produto atualmente aberto no modal
let produtoEmEdicao = null;

/**
 * Gera um código SKU limpo e único
 */
function gerarNovoSkuAutomatico(idProduto) {
  const proximo = idProduto || Math.floor(1000 + Math.random() * 9000);
  const sufixo = Math.floor(100 + Math.random() * 900);
  return `SKU-${String(proximo).padStart(4, "0")}-${sufixo}`;
}

/**
 * Calcula o percentual de desconto automaticamente baseado nos preços
 */
function calcularDesconto() {
  const campoAntigo = document.getElementById("editPrecoAntigo");
  const campoAtual = document.getElementById("editPrecoAtual");
  const campoDesconto = document.getElementById("editDesconto");
  if (!campoDesconto) return;

  // Se o usuário digitou ou editou o desconto manualmente, preserva o valor digitado
  if (campoDesconto.dataset.manual === "1") return;

  const antigoStr = campoAntigo ? campoAntigo.value : "";
  const atualStr = campoAtual ? campoAtual.value : "";

  const vAntigo = parseFloat(antigoStr.toString().replace(/[^\d,]/g, "").replace(",", ".")) || 0;
  const vAtual = parseFloat(atualStr.toString().replace(/[^\d,]/g, "").replace(",", ".")) || 0;

  if (vAntigo > vAtual && vAtual > 0) {
    const perc = Math.round(((vAntigo - vAtual) / vAntigo) * 100);
    campoDesconto.value = `-${perc}% OFF`;
  }
}

/**
 * Atualiza o dropdown de subcategorias conforme a categoria selecionada
 */
function atualizarSubcategorias(subcatSelecionada) {
  const catSelect = document.getElementById("editCategoria");
  const subcatSelect = document.getElementById("editSubcategoria");
  const grupoSubcat = document.getElementById("grupoSubcategoria");
  if (!catSelect || !subcatSelect) return;

  const cat = catSelect.value;
  let items = [];

  if (typeof window !== "undefined" && window.subcategoriasPorCategoria && Array.isArray(window.subcategoriasPorCategoria[cat])) {
    items = window.subcategoriasPorCategoria[cat].map(item => {
      if (typeof item === "object" && item !== null) {
        return { value: item.label, slug: item.value, label: item.label };
      }
      return { value: item, slug: item, label: item };
    });
  } else if (subcategoriasPorCategoria[cat]) {
    items = subcategoriasPorCategoria[cat].map(item => ({ value: item, slug: item, label: item }));
  }

  subcatSelect.innerHTML = "";
  if (items.length > 0) {
    const selClean = subcatSelecionada ? String(subcatSelecionada).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim() : "";

    items.forEach(it => {
      const opt = document.createElement("option");
      opt.value = it.label;
      opt.textContent = it.label;

      const labelClean = String(it.label).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
      const slugClean = String(it.slug).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

      if (selClean && (selClean === labelClean || selClean === slugClean || selClean === String(it.value).toLowerCase())) {
        opt.selected = true;
      }
      subcatSelect.appendChild(opt);
    });
    if (grupoSubcat) grupoSubcat.style.display = "block";
  } else {
    if (grupoSubcat) grupoSubcat.style.display = "none";
  }
}

/**
 * Alterna entre as abas do popup ("Dados da Vitrine" e "Detalhes do Produto")
 */
function mostrarCategoria(catName) {
  const cards = document.querySelectorAll(".categoria-card");
  cards.forEach(card => {
    if (card.getAttribute("data-categoria") === catName) {
      card.classList.add("active");
    } else {
      card.classList.remove("active");
    }
  });

  const secVitrine = document.getElementById("categoria-vitrine");
  const secDetalhes = document.getElementById("categoria-detalhes");
  const secAutomacao = document.getElementById("categoria-automacao");

  if (secVitrine) {
    if (catName === "vitrine") {
      secVitrine.classList.add("active");
      secVitrine.style.display = "block";
    } else {
      secVitrine.classList.remove("active");
      secVitrine.style.display = "none";
    }
  }

  if (secDetalhes) {
    if (catName === "detalhes") {
      secDetalhes.classList.add("active");
      secDetalhes.style.display = "block";
    } else {
      secDetalhes.classList.remove("active");
      secDetalhes.style.display = "none";
    }
  }

  if (secAutomacao) {
    if (catName === "automacao") {
      secAutomacao.classList.add("active");
      secAutomacao.style.display = "block";
    } else {
      secAutomacao.classList.remove("active");
      secAutomacao.style.display = "none";
    }
  }
}

/**
 * Abre o popup de edição / cadastro de produto
 */
function abrirPopupEditar(produto) {
  const popup = document.getElementById("popupEditar");
  if (!popup) {
    console.error("Elemento #popupEditar não encontrado na página.");
    return;
  }

  const isNovo = !produto || !produto.id;
  produtoEmEdicao = produto ? { ...produto } : {
    id: null,
    isNovo: true,
    sku: "",
    nome: "",
    nomeDetalhes: "",
    imagem: "",
    precoAntigo: "",
    precoAtual: "",
    desconto: "",
    categoria: "eletronicos",
    subcategoria: "",
    quantidade: 1,
    pagamento: [
      "💳 Cartão de crédito (até 12x)",
      "📱 PIX com 10% OFF",
      "🏦 Boleto bancário à vista"
    ],
    descricao: "",
    imagensExtras: []
  };

  // Ajusta o título do modal
  const tituloModal = document.getElementById("tituloPopupEditar");
  if (tituloModal) {
    tituloModal.textContent = isNovo ? "Cadastrar Novo Produto" : "Editar Produto";
  }

  // Preenche dados da Vitrine
  const editNome = document.getElementById("editNome");
  if (editNome) editNome.value = produtoEmEdicao.nome || "";

  const editSku = document.getElementById("editSku");
  if (editSku) {
    editSku.value = produtoEmEdicao.sku || gerarNovoSkuAutomatico(produtoEmEdicao.id);
  }

  const editCategoria = document.getElementById("editCategoria");
  if (editCategoria) {
    editCategoria.value = produtoEmEdicao.categoria || "eletronicos";
  }

  atualizarSubcategorias(produtoEmEdicao.subcategoria);

  const editQuantidade = document.getElementById("editQuantidade");
  if (editQuantidade) {
    editQuantidade.value = produtoEmEdicao.quantidade || 1;
  }

  const editInternacional = document.getElementById("editInternacional");
  if (editInternacional) {
    editInternacional.checked = Boolean(
      produtoEmEdicao.internacional === true || produtoEmEdicao.internacional === "true" || produtoEmEdicao.internacional === 1 || produtoEmEdicao.internacional === "1" ||
      produtoEmEdicao.origem === 'internacional' || produtoEmEdicao.tipoEnvio === 'internacional'
    );
  }

  const editFreteGratis = document.getElementById("editFreteGratis");
  if (editFreteGratis) {
    editFreteGratis.checked = Boolean(
      produtoEmEdicao.freteGratis === true || produtoEmEdicao.freteGratis === "true" || produtoEmEdicao.freteGratis === 1 || produtoEmEdicao.freteGratis === "1"
    );
  }

  const editOfertaRelampago = document.getElementById("editOfertaRelampago");
  if (editOfertaRelampago) {
    editOfertaRelampago.checked = Boolean(
      produtoEmEdicao.ofertaRelampago === true || produtoEmEdicao.ofertaRelampago === "true" || produtoEmEdicao.ofertaRelampago === 1 || produtoEmEdicao.ofertaRelampago === "1" ||
      produtoEmEdicao.superOferta === true || produtoEmEdicao.superOferta === "true" || produtoEmEdicao.superOferta === 1
    );
  }

  const editLinkFornecedor = document.getElementById("editLinkFornecedor");
  if (editLinkFornecedor) {
    editLinkFornecedor.value = produtoEmEdicao.linkFornecedor || "";
  }

  const editPrecoAntigo = document.getElementById("editPrecoAntigo");
  if (editPrecoAntigo) {
    editPrecoAntigo.value = produtoEmEdicao.precoAntigo || "";
  }

  const editPrecoAtual = document.getElementById("editPrecoAtual");
  if (editPrecoAtual) {
    editPrecoAtual.value = produtoEmEdicao.precoAtual || "";
  }

  const editDesconto = document.getElementById("editDesconto");
  const editSuperOferta = document.getElementById("editSuperOferta");
  const editSuperOfertaTempo = document.getElementById("editSuperOfertaTempo");
  if (editSuperOferta) {
    editSuperOferta.checked = Boolean(produtoEmEdicao.superOferta);
    document.getElementById("superOfertaTempoBox").style.display = editSuperOferta.checked ? "block" : "none";
  }
  if (editSuperOfertaTempo) {
    editSuperOfertaTempo.value = produtoEmEdicao.superOfertaTempo || 6;
  }
  if (editDesconto) {
    editDesconto.readOnly = false;
    editDesconto.value = produtoEmEdicao.desconto || "";
    editDesconto.placeholder = "Ex: 15% OFF ou digite o desconto...";
    editDesconto.dataset.manual = produtoEmEdicao.desconto ? "1" : "0";
    editDesconto.oninput = () => { editDesconto.dataset.manual = "1"; };
  }
  if (!editDesconto?.value) {
    calcularDesconto();
  }

  // Preenche dados dos Detalhes
  const editImagem = document.getElementById("editImagem");
  if (editImagem) editImagem.value = produtoEmEdicao.imagem || "";

  const editNomeDetalhes = document.getElementById("editNomeDetalhes");
  if (editNomeDetalhes) editNomeDetalhes.value = produtoEmEdicao.nomeDetalhes || "";

  const editVideo = document.getElementById("editVideo");
  if (editVideo) editVideo.value = produtoEmEdicao.video || "";

  const editDescricao = document.getElementById("editDescricao");
  if (editDescricao) editDescricao.value = produtoEmEdicao.descricao || "";

  const editPagamento = document.getElementById("editPagamento");
  if (editPagamento) {
    if (Array.isArray(produtoEmEdicao.pagamento)) {
      editPagamento.value = produtoEmEdicao.pagamento.join("\n");
    } else if (typeof produtoEmEdicao.pagamento === "string") {
      editPagamento.value = produtoEmEdicao.pagamento;
    } else {
      editPagamento.value = "💳 Cartão de crédito (até 12x)\n📱 PIX com 10% OFF\n🏦 Boleto bancário à vista";
    }
  }

  for (let i = 1; i <= 5; i++) {
    const campoExtra = document.getElementById("editImagemExtra" + i);
    if (campoExtra) {
      campoExtra.value = (produtoEmEdicao.imagensExtras && produtoEmEdicao.imagensExtras[i - 1]) || "";
    }
  }

  const editCores = document.getElementById("editCores");
  if (editCores) {
    editCores.value = Array.isArray(produtoEmEdicao.cores)
      ? produtoEmEdicao.cores.join(", ")
      : (produtoEmEdicao.cores || "");
  }

  const editTamanhos = document.getElementById("editTamanhos");
  if (editTamanhos) {
    editTamanhos.value = Array.isArray(produtoEmEdicao.tamanhos)
      ? produtoEmEdicao.tamanhos.join(", ")
      : (produtoEmEdicao.tamanhos || "");
  }

  const grupoEditTamanhos = document.getElementById("grupoEditTamanhos");
  if (grupoEditTamanhos) {
    const isAcessorio = produtoEmEdicao.categoria === "acessorios";
    grupoEditTamanhos.style.opacity = isAcessorio ? "0.6" : "1";
  }
  // Preenche valores de precificação estratégica (Robô)
  const calcCusto = document.getElementById("calcCusto");
  const calcFrete = document.getElementById("calcFrete");
  const calcCustosExtra = document.getElementById("calcCustosExtra");
  const calcMargem = document.getElementById("calcMargem");

  if (calcCusto) calcCusto.value = produtoEmEdicao.custoBase !== undefined ? produtoEmEdicao.custoBase : 80;
  if (calcFrete) calcFrete.value = produtoEmEdicao.freteMedio !== undefined ? produtoEmEdicao.freteMedio : 15;
  if (calcCustosExtra) calcCustosExtra.value = produtoEmEdicao.custosExtra !== undefined ? produtoEmEdicao.custosExtra : 5;
  if (calcMargem) calcMargem.value = produtoEmEdicao.margemLucro !== undefined ? produtoEmEdicao.margemLucro : 40;
  
  if (typeof calcularPrecoBot === "function") {
    calcularPrecoBot();
  }

  // Volta para a aba "vitrine"
  mostrarCategoria("vitrine");

  // Exibe o popup
  popup.style.display = "block";
  document.body.style.overflow = "hidden";
  popup.scrollTop = 0;
  const conteudo = popup.querySelector(".conteudo-popup");
  if (conteudo) conteudo.scrollTop = 0;
}

/**
 * Fecha o popup de edição / cadastro de produto
 */
function fecharPopupEditar() {
  const popup = document.getElementById("popupEditar");
  if (popup) {
    popup.style.display = "none";
  }
  document.body.style.overflow = "";
}

/**
 * Salva o produto: salva localmente no localStorage e sincroniza com a API
 */
async function salvarProduto() {
  const editNome = document.getElementById("editNome");
  const editPrecoAtual = document.getElementById("editPrecoAtual");

  const nome = editNome ? editNome.value.trim() : "";
  let precoAtual = editPrecoAtual ? editPrecoAtual.value.trim() : "";

  if (!nome) {
    mostrarCategoria("vitrine");
    editNome?.focus();
    alert("⚠️ Por favor, informe o Nome do Produto.");
    return;
  }

  if (!precoAtual) {
    mostrarCategoria("vitrine");
    editPrecoAtual?.focus();
    alert("⚠️ Por favor, informe o Preço Atual do produto.");
    return;
  }

  if (!precoAtual.startsWith("R$")) {
    precoAtual = `R$ ${precoAtual}`;
  }

  // Lista salva na loja
  let listaProdutos = [];
  try {
    listaProdutos = JSON.parse(localStorage.getItem("loja")) || [];
  } catch (e) {
    listaProdutos = [];
  }

  let id = produtoEmEdicao && produtoEmEdicao.id ? Number(produtoEmEdicao.id) : null;
  const isNovo = !id;

  if (isNovo) {
    id = (listaProdutos.length > 0 ? Math.max(0, ...listaProdutos.map(p => Number(p.id) || 0)) : 0) + 1;
  }

  const sku = document.getElementById("editSku")?.value.trim() || gerarNovoSkuAutomatico(id);
  const categoria = document.getElementById("editCategoria")?.value || "eletronicos";
  const subcategoria = document.getElementById("editSubcategoria")?.value || "";
  let precoAntigo = document.getElementById("editPrecoAntigo")?.value.trim() || "";
  let desconto = document.getElementById("editDesconto")?.value.trim() || "";
  const editFreteGratis = document.getElementById("editFreteGratis");
  const isFreteGratis = editFreteGratis ? editFreteGratis.checked : false;
  const editOfertaRelampago = document.getElementById("editOfertaRelampago");
  const isOfertaRelampago = editOfertaRelampago ? editOfertaRelampago.checked : false;

  const superOferta = document.getElementById("editSuperOferta")?.checked || false;
  const superOfertaTempo = document.getElementById("editSuperOfertaTempo")?.value || 6;
  const quantidade = Number(document.getElementById("editQuantidade")?.value) || 1;
  const imagem = document.getElementById("editImagem")?.value.trim() || "https://placehold.co/300x200?text=MIX+PROMOÇÃO";
  const nomeDetalhes = document.getElementById("editNomeDetalhes")?.value.trim() || "";
  const video = document.getElementById("editVideo")?.value.trim() || "";
  const descricao = document.getElementById("editDescricao")?.value.trim() || "";
  const editInternacional = document.getElementById("editInternacional");
  const isInternacional = editInternacional ? editInternacional.checked : false;
  const linkFornecedor = document.getElementById("editLinkFornecedor")?.value.trim() || "";

  const pagamentoTexto = document.getElementById("editPagamento")?.value || "";
  const pagamento = pagamentoTexto.split("\n").map(l => l.trim()).filter(Boolean);

  const imagensExtras = [];
  for (let i = 1; i <= 5; i++) {
    const val = document.getElementById("editImagemExtra" + i)?.value.trim();
    if (val) imagensExtras.push(val);
  }

  const coresTexto = document.getElementById("editCores")?.value.trim() || "";
  const coresArray = coresTexto ? coresTexto.split(",").map(c => c.trim()).filter(Boolean) : null;

  const tamanhosTexto = document.getElementById("editTamanhos")?.value.trim() || "";
  const tamanhosArray = tamanhosTexto ? tamanhosTexto.split(",").map(t => t.trim()).filter(Boolean) : null;

  const calcCustoVal = parseFloat(document.getElementById("calcCusto")?.value) || 0;
  const calcFreteVal = parseFloat(document.getElementById("calcFrete")?.value) || 0;
  const calcCustosExtraVal = parseFloat(document.getElementById("calcCustosExtra")?.value) || 0;
  const calcMargemVal = parseFloat(document.getElementById("calcMargem")?.value) || 0;

  const produtoSalvo = {
    id: id,
    sku: sku,
    nome: nome,
    nomeDetalhes: nomeDetalhes,
    imagem: imagem,
    precoAntigo: precoAntigo,
    precoAtual: precoAtual,
    desconto: desconto,
    freteGratis: isFreteGratis,
    ofertaRelampago: isOfertaRelampago,
    superOferta: isOfertaRelampago || superOferta,
    superOfertaTempo: superOfertaTempo,
    categoria: categoria,
    subcategoria: subcategoria,
    quantidade: quantidade,
    internacional: isInternacional,
    origem: isInternacional ? 'internacional' : 'nacional',
    tipoEnvio: isInternacional ? 'internacional' : 'nacional',
    linkFornecedor: linkFornecedor,
    cores: coresArray,
    tamanhos: tamanhosArray,
    pagamento: pagamento.length > 0 ? pagamento : [
      "💳 Cartão de crédito (até 12x)",
      "📱 PIX com 10% OFF",
      "🏦 Boleto bancário à vista"
    ],
    descricao: descricao,
    imagensExtras: imagensExtras,
    custoBase: calcCustoVal,
    freteMedio: calcFreteVal,
    custosExtra: calcCustosExtraVal,
    margemLucro: calcMargemVal,
    _editadoLocal: Date.now()
  };

  // Se o item estava na blacklist de removidos, limpa
  try {
    let removidos = JSON.parse(localStorage.getItem("produtos_removidos") || "[]");
    removidos = removidos.filter(rId => Number(rId) !== Number(id));
    localStorage.setItem("produtos_removidos", JSON.stringify(removidos));
  } catch (_) {}

  // 1. Atualiza no localStorage 'loja' com desduplicação
  const idx = listaProdutos.findIndex(p => Number(p.id) === Number(id));
  if (idx !== -1) {
    listaProdutos[idx] = produtoSalvo;
  } else {
    listaProdutos.unshift(produtoSalvo);
  }
  if (typeof window.deduplicarListaProdutos === "function") {
    listaProdutos = window.deduplicarListaProdutos(listaProdutos);
  }
  localStorage.setItem("loja", JSON.stringify(listaProdutos));
  try { localStorage.removeItem(`mix_oferta_endtime_${id}`); } catch (_) {}

  // 2. Atualiza no localStorage 'produtosLoja' (controle de estoque)
  try {
    let estoque = JSON.parse(localStorage.getItem("produtosLoja") || "[]");
    const idxEst = estoque.findIndex(p => Number(p.id) === Number(id));
    const precoNumerico = parseFloat(precoAtual.replace(/[^\d,]/g, "").replace(",", ".")) || 0;
    const itemEstoque = {
      id: id,
      sku: sku,
      nome: nome,
      imagem: imagem,
      precoAtual: precoAtual,
      quantidade: quantidade,
      linkFornecedor: linkFornecedor,
      preco: precoNumerico
    };
    if (idxEst !== -1) {
      estoque[idxEst] = { ...estoque[idxEst], ...itemEstoque };
    } else {
      estoque.unshift(itemEstoque);
    }
    localStorage.setItem("produtosLoja", JSON.stringify(estoque));
  } catch (e) {
    console.warn("Erro ao sincronizar estoque:", e);
  }

  // 3. Atualiza window.produtos e array global produtos com desduplicação
  if (typeof window.produtos !== "undefined" && Array.isArray(window.produtos)) {
    const idxWin = window.produtos.findIndex(p => Number(p.id) === Number(id));
    if (idxWin !== -1) {
      window.produtos[idxWin] = produtoSalvo;
    } else {
      window.produtos.unshift(produtoSalvo);
    }
    if (typeof window.deduplicarListaProdutos === "function") {
      window.produtos = window.deduplicarListaProdutos(window.produtos);
    }
  } else {
    window.produtos = [...listaProdutos];
  }

  if (typeof produtos !== "undefined" && Array.isArray(produtos)) {
    const idxGlobal = produtos.findIndex(p => Number(p.id) === Number(id));
    if (idxGlobal !== -1) {
      produtos[idxGlobal] = produtoSalvo;
    } else {
      produtos.unshift(produtoSalvo);
    }
    if (typeof window.deduplicarListaProdutos === "function") {
      produtos = window.deduplicarListaProdutos(produtos);
    }
  }

  // 4. Resetar filtros da vitrine para que o produto fique visível imediatamente na página
  if (typeof window.resetarFiltrosVitrine === "function") {
    window.resetarFiltrosVitrine();
  } else {
    if (typeof categoriaAtiva !== "undefined") categoriaAtiva = "todos";
    window.subcategoriaAtiva = "todos";
    if (typeof termoBusca !== "undefined") termoBusca = "";
    if (typeof paginaAtual !== "undefined") paginaAtual = 1;
    const inputBusca = document.getElementById("buscaProduto");
    if (inputBusca) inputBusca.value = "";
    const catBtns = document.querySelectorAll(".categoria-btn");
    catBtns.forEach(btn => {
      if (btn.getAttribute("data-categoria") === "todos") {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });
    const subcatDiv = document.getElementById("subcategorias-dinamicas");
    if (subcatDiv) subcatDiv.style.display = "none";
  }

  // 5. Fecha o popup
  fecharPopupEditar();

  // 6. Atualiza a vitrine
  if (typeof montarVitrine === "function") {
    montarVitrine(1);
  }

  // Notifica outros componentes da página
  window.dispatchEvent(new CustomEvent("produtosAtualizados", { detail: produtoSalvo }));

  // Scroll suave até a vitrine para o usuário ver o produto salvo
  const vitrineContainer = document.getElementById("vitrine-container");
  if (vitrineContainer) {
    vitrineContainer.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // 7. Popup estilizado de sucesso
  (function mostrarPopupSucessoSalvar() {
    const existing = document.getElementById("mixPopupSalvoOverlay");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "mixPopupSalvoOverlay";
    overlay.style.cssText = "position:fixed;inset:0;z-index:10090;background:rgba(4,9,20,0.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;";

    const card = document.createElement("div");
    card.style.cssText = "width:100%;max-width:380px;background:linear-gradient(165deg,#10203a 0%,#0a1628 100%);border:1px solid rgba(16,185,129,0.45);border-radius:22px;padding:28px 24px;text-align:center;color:#f1f5f9;box-shadow:0 24px 60px rgba(0,0,0,0.6);font-family:system-ui,-apple-system,sans-serif;";

    const titulo = isNovo ? "Novo Produto Adicionado!" : "Produto Salvo com Sucesso!";
    const subtitulo = isNovo
      ? "O novo produto já está disponível na vitrine da loja."
      : "Todas as alterações foram aplicadas e atualizadas na loja.";

    card.innerHTML = `
      <div style="width:64px;height:64px;margin:0 auto 14px;border-radius:50%;background:linear-gradient(135deg,#10b981,#059669);color:#ffffff;display:flex;align-items:center;justify-content:center;font-size:1.9rem;box-shadow:0 10px 26px rgba(16,185,129,0.4);">
        <i class="fa-solid fa-check"></i>
      </div>
      <h3 style="margin:0 0 8px;font-size:1.25rem;font-weight:800;color:#ffffff;">${titulo}</h3>
      <p style="margin:0 0 18px;font-size:0.88rem;color:#cbd5e1;line-height:1.5;">${subtitulo}</p>
      <button type="button" id="mixPopupSalvoOk" style="width:100%;padding:12px 18px;border:none;border-radius:12px;background:linear-gradient(135deg,#10b981,#059669);color:#ffffff;font-size:0.95rem;font-weight:800;cursor:pointer;box-shadow:0 6px 18px rgba(16,185,129,0.35);">
        OK, Entendido
      </button>
    `;

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    const fechar = () => {
      if (overlay.parentNode) overlay.remove();
    };
    card.querySelector("#mixPopupSalvoOk").addEventListener("click", fechar);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) fechar(); });
    setTimeout(fechar, 4000);
  })();

  // 8. Envio assíncrono para o servidor com API_BASE correto
  try {
    const apiBase = (function(){
      if (typeof window.__API_BASE__ !== 'undefined' && window.__API_BASE__) return window.__API_BASE__;
      try {
        const host = location.hostname;
        const port = location.port;
        if (port && port !== '3000' && (host === 'localhost' || host === '127.0.0.1')) {
          return `${location.protocol}//${host}:3000`;
        }
      } catch(e) {}
      return '';
    })();

    let token = localStorage.getItem("token");
    if (!token) {
      token = "MOCK_TOKEN";
    }
    const url = apiBase + (isNovo ? "/api/produtos" : `/api/produtos/${id}`);
    fetch(url, {
      method: isNovo ? "POST" : "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(produtoSalvo)
    }).then(async res => {
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data && data.produto && data.produto.id && isNovo) {
          const novoIdBanco = data.produto.id;
          produtoSalvo.id = novoIdBanco;
          let loja = JSON.parse(localStorage.getItem("loja") || "[]");
          const itemIdx = loja.findIndex(p => Number(p.id) === Number(id));
          if (itemIdx !== -1) {
            loja[itemIdx].id = novoIdBanco;
            localStorage.setItem("loja", JSON.stringify(loja));
          }
          if (Array.isArray(window.produtos)) {
            const winIdx = window.produtos.findIndex(p => Number(p.id) === Number(id));
            if (winIdx !== -1) window.produtos[winIdx].id = novoIdBanco;
          }
          if (typeof produtos !== "undefined" && Array.isArray(produtos)) {
            const pIdx = produtos.findIndex(p => Number(p.id) === Number(id));
            if (pIdx !== -1) produtos[pIdx].id = novoIdBanco;
          }
        }
      }
    }).catch(err => console.log("Servidor offline, produto mantido salvo localmente:", err));
  } catch (e) {}
}

/**
 * Motor inteligente de criação de descrição por IA
 * Analisa nome, detalhes, categoria, subcategoria, preços, desconto, fotos e formas de pagamento
 */
function construirDescricaoIAPersonalizada(dados) {
  const {
    nome,
    nomeDetalhes,
    categoriaValor,
    categoriaNome,
    subcategoria,
    precoAntigo,
    precoAtual,
    desconto,
    quantidade,
    imagemPrincipal,
    imagensExtras,
    video,
    pagamento
  } = dados;

  const nomeLimpo = nome.trim();
  const subcatTexto = subcategoria ? ` (${subcategoria})` : "";
  const nMin = nomeLimpo.toLowerCase();

  let headlineEmoji = "✨";
  let beneficio1 = "🚀 Alta Performance: Desenvolvido com padrões rigorosos para oferecer o máximo em rendimento e confiabilidade.";
  let beneficio2 = "💎 Acabamento Premium: Construção de altíssima durabilidade com materiais selecionados de primeira linha.";
  let beneficio3 = "🛡️ Qualidade Garantida: Testado sob rigorosos controles de fábrica para assegurar sua total satisfação.";
  let beneficio4 = "👌 Praticidade & Conforto: Fácil de usar no dia a dia, unindo ergonomia, elegância e versatilidade.";

  if (categoriaValor === "informatica" || nMin.includes("noobreak") || nMin.includes("nobreak") || nMin.includes("notebook") || nMin.includes("computador") || nMin.includes("teclado") || nMin.includes("mouse") || nMin.includes("guard")) {
    headlineEmoji = "⚡";
    if (nMin.includes("noobreak") || nMin.includes("nobreak") || nMin.includes("guard") || nMin.includes("estabilizador") || nMin.includes("600va") || nMin.includes("va")) {
      beneficio1 = "⚡ Proteção Elétrica Total: Mantém seus equipamentos seguros contra quedas bruscas de energia, oscilações de voltagem e picos elétricos.";
      beneficio2 = "🔋 Autonomia e Estabilidade: Garante tempo hábil para salvar seus trabalhos importantes e desligar seus eletrônicos em segurança.";
      beneficio3 = "🛡️ Filtro de Linha e Estabilização: Supressão avançada de ruídos e alta eficiência energética contínua.";
      beneficio4 = "🔌 Conexão Fácil (Plug & Play): Tomadas reforçadas padrão ABNT para conexão rápida em computadores, modems, TVs e periféricos.";
    } else {
      beneficio1 = "🚀 Alta Velocidade & Estabilidade: Ideal para elevar sua produtividade, rotina de trabalho ou partidas intensas em jogos.";
      beneficio2 = "💻 Compatibilidade Total: Integração perfeita com os principais sistemas operacionais e dispositivos atuais.";
      beneficio3 = "🛡️ Construção Robusta: Chassi durável projetado para suportar uso prolongado com excelente gerenciamento térmico.";
      beneficio4 = "✨ Design Funcional: Linhas modernas que valorizam sua bancada ou setup com muita elegância.";
    }
  } else if (categoriaValor === "acessorios" || categoriaValor === "moda" || nMin.includes("oculos") || nMin.includes("relogio") || nMin.includes("bolsa") || nMin.includes("mochila") || nMin.includes("carteira")) {
    headlineEmoji = "💎";
    if (nMin.includes("oculos") || nMin.includes("polarizado") || nMin.includes("uv")) {
      beneficio1 = "🕶️ Proteção Visual Avançada: Lentes com bloqueio UV400 que filtram reflexos intensos e aumentam a nitidez das cores.";
      beneficio2 = "🌟 Conforto Ergonômico: Armação ultraleve e resistente que se adapta perfeitamente ao rosto sem marcar ou cansar.";
      beneficio3 = "💎 Estilo Atemporal: Combinação sofisticada entre modernidade e elegância para qualquer ocasião.";
      beneficio4 = "🛡️ Alta Resistência: Lentes anti-risco e hastes reforçadas projetadas para máxima durabilidade.";
    } else if (nMin.includes("relogio") || nMin.includes("smartwatch")) {
      beneficio1 = "⌚ Precisão & Sofisticação: Mecanismo de alta precisão que une elegância com funções essenciais para a sua rotina.";
      beneficio2 = "💎 Materiais Nobres: Caixa resistente com pulseira anatômica de toque suave e fecho de alta segurança.";
      beneficio3 = "🛡️ Durabilidade Superior: Resistente ao uso diário, poeira e respingos d'água.";
      beneficio4 = "🌟 Versatilidade Elegante: Transita perfeitamente do trabalho para eventos e ocasiões especiais.";
    } else if (nMin.includes("bolsa") || nMin.includes("mochila") || nMin.includes("carteira")) {
      beneficio1 = "🎒 Amplo Espaço & Organização: Compartimentos internos inteligentes para manter seus pertences sempre protegidos e à mão.";
      beneficio2 = "🌧️ Material Impermeável / Reforçado: Protege seus itens contra respingos e desgaste diário.";
      beneficio3 = "🧵 Costuras Duplas Reforçadas: Zíperes macios de alta durabilidade e acabamento reforçado.";
      beneficio4 = "👌 Alças Anatômicas Acolchoadas: Conforto prolongado mesmo com peso, distribuindo a carga de forma equilibrada.";
    } else {
      beneficio1 = "✨ Toque de Elegância: Peça exclusiva desenhada para valorizar seu visual em qualquer momento do dia.";
      beneficio2 = "💎 Acabamento Refinado: Detalhes impecáveis e materiais selecionados com rigoroso padrão de qualidade.";
      beneficio3 = "🌟 Conforto Incomparável: Leveza e caimento agradável durante todo o dia.";
      beneficio4 = "🛡️ Longevidade Comprovada: Não desbota e mantém o brilho e textura por muito mais tempo.";
    }
  } else if (categoriaValor === "eletronicos" || nMin.includes("fone") || nMin.includes("bluetooth") || nMin.includes("som") || nMin.includes("caixa") || nMin.includes("carregador")) {
    headlineEmoji = "🎧";
    beneficio1 = "🔊 Áudio Imersivo & Cristalino: Graves potentes e agudos nítidos para você sentir cada detalhe sonoro.";
    beneficio2 = "🔋 Bateria de Longa Duração: Horas ininterruptas de uso para você aproveitar sem se preocupar com recargas constantes.";
    beneficio3 = "📶 Conexão Sem Fio Estável: Emparelhamento instantâneo de longo alcance e sem travamentos.";
    beneficio4 = "👌 Design Leve e Portátil: Fácil de transportar para qualquer lugar com máxima ergonomia.";
  } else if (categoriaValor === "eletrica") {
    headlineEmoji = "⚡";
    beneficio1 = "🔌 Máxima Condutividade & Segurança: Projetado sob rigorosas normas técnicas de segurança elétrica.";
    beneficio2 = "🔥 Isolamento Anti-Chamas: Materiais autoextinguíveis que previnem riscos de curto-circuito e aquecimento.";
    beneficio3 = "⚙️ Fácil Instalação: Encaixes precisos que agilizam o trabalho e oferecem acabamento perfeito.";
    beneficio4 = "🛡️ Alta Durabilidade: Resistente a impactos, intempéries e corrosão para uso prolongado.";
  } else if (categoriaValor === "casa") {
    headlineEmoji = "🏡";
    beneficio1 = "🏡 Sofisticação & Praticidade: Torna seu lar mais acolhedor, bonito e perfeitamente funcional.";
    beneficio2 = "🧼 Fácil de Limpar e Cuidar: Superfície lisa e resistente a manchas que simplifica a manutenção diária.";
    beneficio3 = "💎 Construção Premium: Feito com matérias-primas nobres para suportar o uso diário sem perder o encanto.";
    beneficio4 = "📐 Aproveitamento Inteligente de Espaço: Encaixa com harmonia em cozinhas, salas, quartos ou varandas.";
  } else if (categoriaValor === "esportes") {
    headlineEmoji = "🏃";
    beneficio1 = "🔥 Máxima Performance Esportiva: Auxilia você a atingir seus melhores resultados com segurança.";
    beneficio2 = "💨 Tecnologia Respirável & Leve: Mantém a circulação de ar e liberdade total de movimentos.";
    beneficio3 = "🛡️ Absorção de Impacto & Proteção: Reduz a fadiga muscular e aumenta a durabilidade do treino.";
    beneficio4 = "💪 Resistente a Treinos Intensos: Materiais elásticos e firmes que resistem ao atrito constante.";
  } else if (categoriaValor === "beleza") {
    headlineEmoji = "🌸";
    beneficio1 = "✨ Realce da Beleza Natural: Resultados visíveis e toque sedoso desde a primeira aplicação.";
    beneficio2 = "🌿 Fórmula Cuidadosa & Dermatologicamente Aprovada: Não agride e mantém o equilíbrio saudável.";
    beneficio3 = "💖 Sensação de Frescor e Bem-Estar: Textura leve, rápida absorção e fragrância suave agradável.";
    beneficio4 = "💎 Prático para o Dia a Dia: Compacto e versátil para levar na bolsa e usar sempre que desejar.";
  } else if (categoriaValor === "brinquedos" || categoriaValor === "moda-infantil") {
    headlineEmoji = "🧸";
    beneficio1 = "👶 100% Seguro para Crianças: Produzido com materiais atóxicos, bordas arredondadas e livre de substâncias nocivas.";
    beneficio2 = "🎨 Estimula o Desenvolvimento: Estimula a coordenação motora, criatividade e imaginação dos pequenos.";
    beneficio3 = "🛡️ Resistente a Quedas e Brincadeiras: Estrutura reforçada feita para resistir à diversão do dia a dia.";
    beneficio4 = "🌈 Cores Vivas & Design Encantador: Atrai a atenção das crianças e garante momentos inesquecíveis em família.";
  }

  const linhas = [];
  linhas.push(`${headlineEmoji} ${nomeLimpo.toUpperCase()} ${headlineEmoji}`);
  linhas.push("");

  if (nomeDetalhes) {
    linhas.push(`⭐ ${nomeDetalhes}`);
    linhas.push("");
  }

  linhas.push(`Se você procura qualidade superior, praticidade e excelente custo-benefício, o **${nomeLimpo}** é a escolha ideal! Projetado especialmente para atender suas necessidades com excelência, ele reúne o que há de melhor em tecnologia, design e durabilidade.`);
  linhas.push("");

  linhas.push("───────────────────────────────────────");
  linhas.push("✨ PRINCIPAIS DESTAQUES & BENEFÍCIOS:");
  linhas.push(beneficio1);
  linhas.push(beneficio2);
  linhas.push(beneficio3);
  linhas.push(beneficio4);

  if (imagemPrincipal || (Array.isArray(imagensExtras) && imagensExtras.length > 0)) {
    const totalFotos = (imagemPrincipal ? 1 : 0) + (imagensExtras ? imagensExtras.length : 0);
    linhas.push(`📸 Fidelidade Visual Total: Produto idêntico às imagens do anúncio (${totalFotos} foto(s) de alta definição com riqueza de detalhes).`);
  }

  if (video) {
    linhas.push("🎬 Demonstração em Vídeo: Acompanhe o funcionamento prático através do vídeo demonstrativo.");
  }
  linhas.push("");

  linhas.push("───────────────────────────────────────");
  linhas.push("📋 ESPECIFICAÇÕES TÉCNICAS:");
  linhas.push(`• Item: ${nomeLimpo}`);
  linhas.push(`• Categoria: ${categoriaNome}${subcatTexto}`);
  if (subcategoria) {
    linhas.push(`• Segmento: ${subcategoria}`);
  }
  const qtdNum = Number(quantidade);
  if (qtdNum > 0) {
    linhas.push(`• Disponibilidade: Pronta Entrega (${qtdNum} unidades em estoque)`);
  }
  linhas.push("• Garantia: 90 dias de garantia contra defeitos de fabricação");
  linhas.push("• Condição: Produto 100% Novo e Lacrado na Caixa");
  linhas.push("");

  linhas.push("───────────────────────────────────────");
  linhas.push("💰 CONDIÇÕES ESPECIAIS:");
  if (precoAntigo && precoAtual && precoAntigo !== precoAtual) {
    linhas.push(`🔥 Promoção Imperdível: De ${precoAntigo} por APENAS ${precoAtual}${desconto ? ` (${desconto})` : ""}!`);
  } else if (precoAtual) {
    linhas.push(`🔥 Preço Promocional: Apenas ${precoAtual}${desconto ? ` (${desconto})` : ""}!`);
  }

  if (pagamento && pagamento.trim()) {
    const pags = pagamento.split("\n").map(p => p.trim()).filter(Boolean);
    pags.forEach(pg => {
      linhas.push(`• ${pg}`);
    });
  } else {
    linhas.push("• 💳 Parcelamento facilitado no cartão de crédito");
    linhas.push("• 📱 PIX com desconto especial e aprovação imediata");
    linhas.push("• 🏦 Boleto bancário com segurança total");
  }
  linhas.push("");

  linhas.push("───────────────────────────────────────");
  linhas.push("🚚 ENVIO & ENTREGA SEGURA:");
  linhas.push("📦 Despacho Rápido: Embalagem reforçada anti-impacto com código de rastreamento.");
  linhas.push("🔒 Compra 100% Protegida: Garantia de recebimento ou seu dinheiro de volta.");
  linhas.push("🤝 Suporte Especializado: Equipe dedicada pronta para tirar dúvidas antes e depois da compra.");
  linhas.push("");

  linhas.push("⚡ GARANTA O SEU AGORA MESMO! ⚡");
  linhas.push("As unidades com desconto promocional são limitadas. Aproveite esta oportunidade única e garanta o seu!");

  return linhas.join("\n");
}

/**
 * Função disparada pelo botão "Gerar com IA"
 */
async function gerarDescricaoComIA() {
  const btn = document.getElementById("btnGerarDescricaoIA");
  const textarea = document.getElementById("editDescricao");
  if (!textarea) return;

  const nome = (document.getElementById("editNome")?.value || "").trim();
  const nomeDetalhes = (document.getElementById("editNomeDetalhes")?.value || "").trim();
  const catSelect = document.getElementById("editCategoria");
  const categoriaValor = catSelect?.value || "outros";
  const categoriaNome = catSelect?.options[catSelect.selectedIndex]?.textContent || "Geral";
  const subcatSelect = document.getElementById("editSubcategoria");
  const subcategoria = subcatSelect?.value || "";
  const precoAntigo = (document.getElementById("editPrecoAntigo")?.value || "").trim();
  const precoAtual = (document.getElementById("editPrecoAtual")?.value || "").trim();
  const desconto = (document.getElementById("editDesconto")?.value || "").trim();
  const quantidade = (document.getElementById("editQuantidade")?.value || "").trim();
  const imagemPrincipal = (document.getElementById("editImagem")?.value || "").trim();
  const video = (document.getElementById("editVideo")?.value || "").trim();
  const pagamento = (document.getElementById("editPagamento")?.value || "").trim();

  const imagensExtras = [];
  for (let i = 1; i <= 5; i++) {
    const val = document.getElementById("editImagemExtra" + i)?.value.trim();
    if (val) imagensExtras.push(val);
  }

  if (!nome) {
    alert("⚠️ Por favor, informe pelo menos o Nome do Produto (na aba 'Dados da Vitrine') antes de gerar a descrição com IA.");
    mostrarCategoria("vitrine");
    const campoNome = document.getElementById("editNome");
    if (campoNome) campoNome.focus();
    return;
  }

  if (textarea.value.trim().length > 20) {
    const confirmar = confirm("Já existe uma descrição preenchida. Deseja que a IA gere uma nova descrição personalizada e substitua o texto atual?");
    if (!confirmar) return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>Criando com IA...</span>`;
  }

  const dados = {
    nome,
    nomeDetalhes,
    categoriaValor,
    categoriaNome,
    subcategoria,
    precoAntigo,
    precoAtual,
    desconto,
    quantidade,
    imagemPrincipal,
    imagensExtras,
    video,
    pagamento
  };

  try {
    let textoGerado = "";

    try {
      const apiBase = (function(){
        if (typeof window.__API_BASE__ !== 'undefined' && window.__API_BASE__) return window.__API_BASE__;
        try {
          const host = location.hostname;
          const port = location.port;
          if (port && port !== '3000' && (host === 'localhost' || host === '127.0.0.1')) {
            return `${location.protocol}//${host}:3000`;
          }
        } catch (_) {}
        return '';
      })();

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(`${apiBase}/api/ia/gerar-descricao`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        const json = await res.json();
        if (json && json.sucesso && json.descricao) {
          textoGerado = json.descricao;
        }
      }
    } catch (_) {}

    if (!textoGerado) {
      textoGerado = construirDescricaoIAPersonalizada(dados);
    }

    textarea.value = "";
    textarea.classList.add("textarea-ia-gerada");

    let idx = 0;
    const passo = textoGerado.length > 500 ? 5 : 2;
    const velocidade = 8;

    await new Promise(resolve => {
      const timer = setInterval(() => {
        idx += passo;
        if (idx >= textoGerado.length) {
          textarea.value = textoGerado;
          clearInterval(timer);
          resolve();
        } else {
          textarea.value = textoGerado.substring(0, idx);
          textarea.scrollTop = textarea.scrollHeight;
        }
      }, velocidade);
    });

    setTimeout(() => {
      textarea.classList.remove("textarea-ia-gerada");
    }, 2500);

  } catch (err) {
    console.error("Erro ao gerar descrição com IA:", err);
    textarea.value = construirDescricaoIAPersonalizada(dados);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> <span>Regerar com IA</span>`;
    }
  }
}

/**
 * Inicialização dos eventos do modal
 */
document.addEventListener("DOMContentLoaded", () => {
  // Cliques nas abas de categoria
  const cards = document.querySelectorAll(".categoria-card");
  cards.forEach(card => {
    card.addEventListener("click", () => {
      const cat = card.getAttribute("data-categoria");
      if (cat) mostrarCategoria(cat);
    });
  });

  // Botão fechar (X)
  const fecharBtn = document.getElementById("fecharEditar");
  if (fecharBtn) {
    fecharBtn.addEventListener("click", fecharPopupEditar);
  }

  // Bloqueio para NÃO sair do popup ao clicar fora do formulário (na parte preta/backdrop)
  const popup = document.getElementById("popupEditar");
  if (popup) {
    popup.addEventListener("click", (e) => {
      if (e.target === popup) {
        e.preventDefault();
        e.stopPropagation();
        // Efeito de destaque para sinalizar que o modal está travado (deve usar o botão X para fechar)
        const conteudo = popup.querySelector(".conteudo-popup");
        if (conteudo) {
          conteudo.classList.remove("modal-shake");
          void conteudo.offsetWidth; // Força repaint
          conteudo.classList.add("modal-shake");
          setTimeout(() => {
            conteudo.classList.remove("modal-shake");
          }, 400);
        }
      }
    });
  }

  // Botão Salvar
  const btnSalvar = document.getElementById("btnSalvar");
  if (btnSalvar) {
    btnSalvar.addEventListener("click", salvarProduto);
  }

  // Botão Gerar SKU
  const btnGerarSku = document.getElementById("btnGerarSku");
  if (btnGerarSku) {
    btnGerarSku.addEventListener("click", () => {
      const editSku = document.getElementById("editSku");
      if (editSku) {
        editSku.value = gerarNovoSkuAutomatico(produtoEmEdicao?.id);
      }
    });
  }

  // Calcular desconto ao digitar preços
  const editPrecoAntigo = document.getElementById("editPrecoAntigo");
  const editPrecoAtual = document.getElementById("editPrecoAtual");
  if (editPrecoAntigo) editPrecoAntigo.addEventListener("input", calcularDesconto);
  if (editPrecoAtual) editPrecoAtual.addEventListener("input", calcularDesconto);

  // Mudar subcategoria ao trocar categoria
  const editCategoria = document.getElementById("editCategoria");
  if (editCategoria) {
    editCategoria.addEventListener("change", () => {
      atualizarSubcategorias();
    });
  }

  // Botão voltar ao topo do popup
  const btnTopo = document.getElementById("btnTopoPopupEditar");
  if (btnTopo) {
    btnTopo.addEventListener("click", () => {
      const popup = document.getElementById("popupEditar");
      if (popup) popup.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Botão Gerar Descrição com IA
  const btnGerarIA = document.getElementById("btnGerarDescricaoIA");
  if (btnGerarIA) {
    btnGerarIA.addEventListener("click", gerarDescricaoComIA);
  }
});

// Exportar funções no window para compatibilidade total
window.abrirPopupEditar = abrirPopupEditar;
window.fecharPopupEditar = fecharPopupEditar;
window.salvarProduto = salvarProduto;
window.mostrarCategoria = mostrarCategoria;

/**
 * Calculadora de Precificação do Robô
 */
window.calcularPrecoBot = function() {
  const custo = parseFloat(document.getElementById("calcCusto").value) || 0;
  const frete = parseFloat(document.getElementById("calcFrete").value) || 0;
  const custosExtra = parseFloat(document.getElementById("calcCustosExtra").value) || 0;
  const margem = parseFloat(document.getElementById("calcMargem").value) || 0;

  // Custos totais = Custo base + Frete + (Custo base * % custos extra)
  const totalCustos = custo + frete + (custo * (custosExtra / 100));
  
  // Margem sobre a venda = Custos / (1 - Margem%)
  let precoFinal = 0;
  if (margem >= 100) {
    precoFinal = totalCustos * (1 + (margem / 100)); // Markup se >= 100%
  } else {
    precoFinal = totalCustos / (1 - (margem / 100));
  }
  const lucroLiquido = Math.max(0, precoFinal - totalCustos);

  const elResultado = document.getElementById("resultadoPrecoVenda");
  if (elResultado) {
    elResultado.innerHTML = `<strong>R$ ${precoFinal.toFixed(2).replace('.', ',')}</strong> <span style="display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:rgba(16,185,129,0.18);color:#10b981;font-size:0.82rem;font-weight:700;">Lucro: +R$ ${lucroLiquido.toFixed(2).replace('.', ',')}</span>`;
    
    // Atualiza o input de preço da vitrine
    const inputPreco = document.getElementById("editPrecoAtual");
    if (inputPreco && precoFinal > 0) {
      inputPreco.value = precoFinal.toFixed(2).replace('.', ',');
      if (typeof calcularDesconto === "function") calcularDesconto();
    }
  }
};

/**
 * Dispara Webhook Make/Zapier
 */
document.addEventListener("DOMContentLoaded", () => {
  const btnDispararRobo = document.getElementById("btnDispararRobo");
  if (btnDispararRobo) {
    btnDispararRobo.addEventListener("click", async () => {
      const url = document.getElementById("webhookUrl").value.trim();
      const statusEl = document.getElementById("webhookStatus");
      
      if (!url) {
        statusEl.textContent = "Insira a URL do Webhook!";
        statusEl.style.color = "#ef4444";
        return;
      }

      // Monta os dados do produto atual
      const dados = {
        nome: document.getElementById("editNome")?.value || "Produto Genérico",
        preco: document.getElementById("editPrecoAtual")?.value || "0",
        custo: document.getElementById("calcCusto")?.value || "0",
        frete: document.getElementById("calcFrete")?.value || "0",
        margem: document.getElementById("calcMargem")?.value || "0",
        categoria: document.getElementById("editCategoria")?.value || "",
        imagem: document.getElementById("editImagem")?.value || ""
      };

      try {
        statusEl.textContent = "Disparando...";
        statusEl.style.color = "#f59e0b";
        
        await fetch(url, {
          method: "POST",
          mode: "no-cors", // Necessário para enviar POST sem erro de CORS
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dados)
        });

        statusEl.textContent = "Dados disparados com sucesso! 🚀";
        statusEl.style.color = "#10b981";
      } catch (err) {
        statusEl.textContent = "Erro ao conectar.";
        statusEl.style.color = "#ef4444";
      }
    });
  }

  // Gerador de Copy Gemini e Analista de Preços
  const btnGerarCopyGemini = document.getElementById("btnGerarCopyGemini");
  if (btnGerarCopyGemini) {
    btnGerarCopyGemini.addEventListener("click", async () => {
      const statusEl = document.getElementById("geminiCopyStatus");
      const nome = document.getElementById("editNome")?.value || "";
      const custo = document.getElementById("calcCusto")?.value || "0";
      const frete = document.getElementById("calcFrete")?.value || "0";
      const imagemUrl = document.getElementById("editImagem")?.value || "https://placehold.co/300x300?text=Produto";

      if (!nome) {
        statusEl.textContent = "Preencha o nome do produto na aba 'Dados da Vitrine'.";
        statusEl.style.color = "#ef4444";
        return;
      }

      try {
        statusEl.textContent = "Analisando mercado e gerando design... 🧠";
        statusEl.style.color = "#f59e0b";
        btnGerarCopyGemini.disabled = true;

        const baseUrl = window.location.port === '5501' ? 'http://localhost:3000' : '';
        const res = await fetch(`${baseUrl}/api/ia/gerar-copy-carrossel`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nome, custo, frete })
        });

        const data = await res.json();
        
        if (data.sucesso) {
          // Preenche os textos editáveis (se existirem)
          const titEl = document.getElementById("geminiTitulo");
          if (titEl) titEl.value = data.titulo;
          
          const descEl = document.getElementById("geminiDescricao");
          if (descEl) descEl.value = data.descricao;
          
          // Preenche a Calculadora automaticamente
          if (data.margem_sugerida && document.getElementById("calcMargem")) {
            document.getElementById("calcMargem").value = data.margem_sugerida;
            if (typeof calcularPrecoBot === "function") calcularPrecoBot();
          }

          // Atualiza a Pré-Visualização do Banner (Live Preview)
          const finalPriceStr = document.getElementById("resultadoPrecoVenda")?.textContent || `R$ ${data.preco}`;
          
          document.getElementById("previewBannerTitle").innerHTML = data.titulo.replace(/(\d+% OFF)/i, '<span>$1</span>');
          document.getElementById("previewBannerDesc").textContent = data.descricao.substring(0, 45) + "...";
          document.getElementById("previewBannerImg").src = imagemUrl;
          document.getElementById("previewBannerPreco").textContent = finalPriceStr;

          statusEl.textContent = "Análise Concluída! Veja o Preview! ✨";
          statusEl.style.color = "#10b981";
        } else {
          throw new Error(data.mensagem || "Falha na resposta do Gemini");
        }
      } catch (err) {
        console.error(err);
        statusEl.textContent = "Erro ao gerar análise.";
        statusEl.style.color = "#ef4444";
      } finally {
        btnGerarCopyGemini.disabled = false;
      }
    });
  }

  // Pesquisar Preços na Internet
  const btnPesquisarPrecoIA = document.getElementById("btnPesquisarPrecoIA");
  if (btnPesquisarPrecoIA) {
    btnPesquisarPrecoIA.addEventListener("click", async () => {
      const statusEl = document.getElementById("pesquisaPrecoStatus");
      const nome = document.getElementById("editNome")?.value || "";
      const descricao = document.getElementById("editDescricao")?.value || "";

      if (!nome) {
        statusEl.textContent = "Preencha o nome do produto primeiro.";
        statusEl.style.color = "#ef4444";
        return;
      }

      try {
        statusEl.textContent = "Pesquisando preços...";
        statusEl.style.color = "#f59e0b";
        btnPesquisarPrecoIA.disabled = true;

        const baseUrl = window.location.port === '5501' ? 'http://localhost:3000' : '';
        const res = await fetch(`${baseUrl}/api/ia/pesquisar-precos`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nome, descricao })
        });

        const data = await res.json();
        
        if (data.sucesso) {
          const editAntigo = document.getElementById("editPrecoAntigo");
          if (editAntigo) editAntigo.value = data.preco_antigo.replace('.', ',');
          
          const editAtual = document.getElementById("editPrecoAtual");
          if (editAtual) {
            editAtual.value = data.preco_atual.replace('.', ',');
            // Dispara o cálculo automático de desconto
            if (typeof calcularDesconto === "function") calcularDesconto();
          }

          statusEl.textContent = "Preços atualizados! 🎯";
          statusEl.style.color = "#10b981";
        } else {
          throw new Error(data.mensagem || "Falha na resposta da IA.");
        }
      } catch (err) {
        console.error(err);
        statusEl.textContent = "Erro na pesquisa.";
        statusEl.style.color = "#ef4444";
      } finally {
        btnPesquisarPrecoIA.disabled = false;
      }
    });
  }

  // Cálculo automático ao digitar na calculadora de lucro dropshipping
  ["calcCusto", "calcFrete", "calcCustosExtra", "calcMargem"].forEach(idCampo => {
    const elCampo = document.getElementById(idCampo);
    if (elCampo) {
      elCampo.addEventListener("input", () => {
        if (typeof window.calcularPrecoBot === "function") window.calcularPrecoBot();
      });
    }
  });

  // Exporta função global moderna para que outros scripts possam abrir o popup
  window.abrirPopupEditarModerno = abrirPopupEditar;
  window.abrirPopupEditar = abrirPopupEditar;
});
window.gerarDescricaoComIA = gerarDescricaoComIA;

