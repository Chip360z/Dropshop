/**
 * Vitrine principal da loja.
 * Lê os produtos salvos, cria os cards na tela,
 * controla paginação, detalhes, edição, remoção,
 * busca, categorias e ordenação.
 */
// Carrega produtos do localStorage se existirem, senão cria lista padrão
let produtos = [];
try {
  const produtosStorage = localStorage.getItem("loja");
  if (produtosStorage) {
    produtos = JSON.parse(produtosStorage);
  }
} catch (e) {
  produtos = [];
}

// Garante que todos os produtos tenham o campo categoria
produtos.forEach(p => { if (!p.categoria) p.categoria = "outros"; });
localStorage.setItem("loja", JSON.stringify(produtos));

let paginaAtual = 1;
const itensPorPagina = 20;
let categoriaAtiva = "todos";
let termoBusca = "";
let ordenacao = "padrao";

async function carregarProdutosDoBanco() {
  try {
    if (window.location.port === '5501') return; // Evita erro vermelho no console do Live Server

    const apiBase = (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') && window.location.port !== '3000'
      ? 'http://localhost:3000'
      : '';
    const response = await fetch(`${apiBase}/api/produtos`);
    if (!response.ok) return;
    const data = await response.json();
    if (data && data.sucesso && Array.isArray(data.produtos)) {
      produtos = data.produtos;
      produtos.forEach(p => { if (!p.categoria) p.categoria = "outros"; });
      localStorage.setItem("loja", JSON.stringify(produtos));
    }
  } catch (error) {
    // Ignora silenciosamente
  }
}

// Retorna os produtos filtrados conforme busca, categoria, subcategoria e ordenação
function getProdutosFiltrados() {
  let filtrados = [...produtos];

  // Filtrar por categoria
  if (categoriaAtiva !== "todos") {
    filtrados = filtrados.filter(p => p.categoria === categoriaAtiva);
  }

  // Filtrar por subcategoria (se houver)
  if (window.subcategoriaAtiva && window.subcategoriaAtiva !== 'todos') {
    filtrados = filtrados.filter(p => p.subcategoria === window.subcategoriaAtiva);
  }

  // Filtrar por busca
  if (termoBusca.trim()) {
    const termo = termoBusca.toLowerCase().trim();
    filtrados = filtrados.filter(p =>
      p.nome.toLowerCase().includes(termo) ||
      (p.descricao && p.descricao.toLowerCase().includes(termo)) ||
      (p.categoria && p.categoria.toLowerCase().includes(termo))
    );
  }

  // Ordenar
  switch (ordenacao) {
    case "menor-preco":
      filtrados.sort((a, b) => extrairPreco(a.precoAtual) - extrairPreco(b.precoAtual));
      break;
    case "maior-preco":
      filtrados.sort((a, b) => extrairPreco(b.precoAtual) - extrairPreco(a.precoAtual));
      break;
    case "nome-az":
      filtrados.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
      break;
    case "nome-za":
      filtrados.sort((a, b) => b.nome.localeCompare(a.nome, "pt-BR"));
      break;
    case "desconto":
      filtrados.sort((a, b) => {
        const dA = a.desconto ? parseFloat(a.desconto.replace(/[^\d]/g, "")) || 0 : 0;
        const dB = b.desconto ? parseFloat(b.desconto.replace(/[^\d]/g, "")) || 0 : 0;
        return dB - dA;
      });
      break;
  }

  return filtrados;
}

function extrairNumero(val) {
  if (typeof val === "number") return isNaN(val) ? 0 : val;
  if (!val) return 0;
  const s = String(val).trim();
  if (s.includes(",")) {
    return parseFloat(s.replace(/\./g, "").replace(/[^\d,]/g, "").replace(",", ".")) || 0;
  }
  const limpo = s.replace(/[^\d.]/g, "");
  return parseFloat(limpo) || 0;
}

function formatarMoeda(val) {
  const n = extrairNumero(val);
  return `R$ ${n.toFixed(2).replace(".", ",")}`;
}

function temFreteGratis(p) {
  if (!p) return false;
  return p.freteGratis === true || p.freteGratis === "true" || p.freteGratis === 1 || p.freteGratis === "1";
}

function extrairPreco(str) {
  return extrairNumero(str);
}

async function registrarVisualizacaoProduto(id) {
  try {
    const chave = `produto_visualizado_${id}`;
    if (sessionStorage.getItem(chave)) return;

    const response = await fetch(`http://localhost:3000/api/produtos/${id}/visualizacao`, {
      method: "POST",
      keepalive: true
    });

    if (response.ok) {
      sessionStorage.setItem(chave, "1");
    }
  } catch (error) {
    console.error("Erro ao registrar visualizacao do produto:", error);
  }
}

// Monta visualmente os cards da vitrine conforme a página atual.
function montarVitrine(pagina = 1) {
  const container = document.getElementById("vitrine-container");
  if (!container) return;

  container.innerHTML = "";

  const filtrados = getProdutosFiltrados();
  const semResultados = document.getElementById("semResultados");
  const contadorEl = document.getElementById("contadorProdutos");

  // Atualiza contador
  if (contadorEl) {
    contadorEl.textContent = `${filtrados.length} produto${filtrados.length !== 1 ? "s" : ""}`;
  }

  // Atualiza hero
  const heroTotal = document.getElementById("heroTotalProdutos");
  if (heroTotal) heroTotal.textContent = produtos.length;

  // Sem resultados
  if (filtrados.length === 0) {
    if (semResultados) semResultados.style.display = "block";
    const paginacaoDiv = document.getElementById("paginacao");
    if (paginacaoDiv) paginacaoDiv.innerHTML = "";
    return;
  }
  if (semResultados) semResultados.style.display = "none";

  const inicio = (pagina - 1) * itensPorPagina;
  const fim = inicio + itensPorPagina;
  const produtosPagina = filtrados.slice(inicio, fim);

  // Cria um card visual para cada produto da página atual (idêntico ao index.html)
  produtosPagina.forEach(produto => {
    const card = document.createElement("div");
    card.className = "card-produto carrossel-card-modern";
    card.dataset.id = produto.id;

    const pAtual = extrairNumero(produto.precoAtual || produto.preco_atual || produto.preco);
    let pAntigo = extrairNumero(produto.precoAntigo || produto.preco_antigo);
    const eFreteGratis = temFreteGratis(produto);

    const skuFormatado = produto.sku || `SKU-${String(produto.id || "0001").padStart(4, "0")}`;

    let isInternacional = false;
    if (produto.origem === 'internacional' || produto.internacional === true || produto.internacional === "true" || produto.internacional === 1 || produto.internacional === "1") {
      isInternacional = true;
    } else if (produto.origem === 'nacional' || produto.internacional === false || produto.internacional === "false" || produto.internacional === 0 || produto.internacional === "0") {
      isInternacional = false;
    } else {
      isInternacional = Boolean(
        (produto.sku && (produto.sku.includes("0005") || produto.sku.includes("0006") || produto.sku.includes("0001"))) ||
        (produto.nome && (produto.nome.toLowerCase().includes("smartwatch") || produto.nome.toLowerCase().includes("xiaomi")))
      );
    }

    let badgeDesconto = "";
    let rawDesc = produto.desconto ? String(produto.desconto).trim() : "";

    // Desconto definido pelo lojista ou calculado a partir de De / Por
    if (rawDesc !== "") {
      const textoLimpo = rawDesc.replace(/^⚡\s*/, "");
      badgeDesconto = `<div class="desconto-tag"><i class="fa-solid fa-bolt"></i> ${textoLimpo}</div>`;
    } else if (pAntigo > pAtual && pAntigo > 0) {
      const pct = Math.round(((pAntigo - pAtual) / pAntigo) * 100);
      if (pct > 0) {
        badgeDesconto = `<div class="desconto-tag"><i class="fa-solid fa-bolt"></i> -${pct}% OFF</div>`;
      }
    }

    const badgeFrete = eFreteGratis
      ? `<div class="frete-gratis-tag"><span class="frete-truck-anim">🚚</span> Frete Grátis</div>`
      : "";

    const badgeOrigem = isInternacional
      ? `<span class="badge-origem badge-internacional" title="Compra Internacional"><i class="fa-solid fa-plane-departure"></i> INTERNACIONAL</span>`
      : `<span class="badge-origem badge-nacional" title="Produto Nacional"><span class="origem-flag"><svg width="18" height="12" viewBox="0 0 18 12" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:inline-block;vertical-align:middle;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,0.08);"><rect width="18" height="12" fill="#009c3b"/><polygon points="9,1.2 16.2,6 9,10.8 1.8,6" fill="#ffdf00"/><circle cx="9" cy="6" r="2.7" fill="#002776"/><path d="M6.4 5.5 Q9 4.5 11.6 6.2" stroke="#ffffff" stroke-width="0.65" fill="none"/></svg></span> NACIONAL</span>`;

    const parcelasValor = pAtual > 0 ? (pAtual / 12) : 0;
    const pixComDesconto = pAtual > 0 ? (pAtual * 0.90) : 0;
    const avaliacoesContador = 30 + ((Number(produto.id) || 1) * 19) % 220;

    let isOferta = Boolean(
      produto.ofertaRelampago === true || produto.ofertaRelampago === 'true' || produto.ofertaRelampago === 1 || produto.ofertaRelampago === '1' ||
      produto.superOferta === true || produto.superOferta === 'true' || produto.superOferta === 1 || produto.superOferta === '1'
    );
    
    let htmlBadges = "";
    let htmlTimer = "";
    if (isOferta) {
      const badges = ['<div class="super-oferta-badge"><i class="fa-solid fa-bolt"></i> Oferta Relâmpago</div>'];
      if (eFreteGratis && badgeFrete) badges.push(badgeFrete);
      if (badgeDesconto) badges.push(badgeDesconto);
      htmlBadges = badges.join(" ");
      const hOferta = Number(produto.superOfertaTempo || produto.ofertaRelampagoTempo || 6) || 6;
      const keyOferta = `mix_oferta_endtime_${produto.id || 'default'}`;
      let endOferta = 0;
      try {
        const saved = JSON.parse(localStorage.getItem(keyOferta) || 'null');
        if (saved && Number(saved.hours) === hOferta && Number(saved.endTime) > Date.now()) {
          endOferta = Number(saved.endTime);
        }
      } catch (_) {}
      if (!endOferta) {
        endOferta = Date.now() + hOferta * 3600000;
        try { localStorage.setItem(keyOferta, JSON.stringify({ hours: hOferta, endTime: endOferta })); } catch (_) {}
      }
      htmlTimer = '<div class="super-oferta-timer" data-endtime="' + endOferta + '"><i class="fa-solid fa-clock"></i> Termina em: <span class="timer-countdown">06:00:00</span> <i class="fa-solid fa-chevron-right"></i></div>';
    } else {
      const badges = [];
      if (eFreteGratis && badgeFrete) badges.push(badgeFrete);
      if (badgeDesconto) badges.push(badgeDesconto);
      htmlBadges = badges.join(" ");
    }
    
    const placeholderImg = "https://placehold.co/300x220?text=Mix-Promocao";
  
    const imagemSrc = produto.imagem || placeholderImg;

    card.innerHTML = `
      <div class="card-badges-topo">
        ${htmlBadges}
      </div>
      <div class="card-imagem-container">
        <img src="${imagemSrc}" alt="${produto.nome || 'Produto'}" class="imagem-principal" loading="lazy" onerror="this.onerror=null;this.src='${placeholderImg}';">
        <span class="marca-dagua-card" aria-hidden="true">
          <span class="wm-icon">🛒</span>
          <span class="wm-text">Mix-Promoção</span>
        </span>
      </div>
      <div class="card-produto-info">
        <div class="card-meta-tags">
          ${badgeOrigem}
          <span class="card-sku-tag" title="Código de Referência do Produto">
            <i class="fa-solid fa-barcode"></i> SKU: <strong>${skuFormatado}</strong>
          </span>
        </div>
        <h3 title="${produto.nome || ''}">${produto.nome || 'Produto Sem Nome'}</h3>
        ${htmlTimer}
        <div class="card-precos">
          ${pAntigo > pAtual ? `<span class="preco-antigo">${formatarMoeda(pAntigo)}</span>` : ""}
          <div class="preco-valor-linha">
            <span class="preco">${formatarMoeda(pAtual)}</span>
            ${(pAntigo > pAtual && pAntigo > 0) ? `<span class="desconto-pill-mini">-${Math.round(((pAntigo - pAtual) / pAntigo) * 100)}%</span>` : ""}
          </div>
        </div>
        <div class="card-condicoes-pro">
          <div class="condicao-item">
            <i class="fa-regular fa-credit-card"></i> <span>12x de <strong>${formatarMoeda(parcelasValor)}</strong> s/ juros</span>
          </div>
          <div class="condicao-item pix">
            <i class="fa-brands fa-pix"></i> <span><strong>${formatarMoeda(pixComDesconto)}</strong> no PIX <small class="pix-tag">10% OFF</small></span>
          </div>
        </div>
      </div>
      <div class="botoes-produto">
        <button class="btn-detalhes" type="button" aria-label="Ver detalhes de ${produto.nome || ''}">
          <i class="fa-solid fa-cart-shopping"></i> Ver Detalhes
        </button>
        <div class="admin-acoes-toolbar" style="display:none;">
          <button class="btn-editar" data-id="${produto.id}" type="button" title="Editar informações do produto">
            <i class="fa-solid fa-pen-to-square"></i> Editar
          </button>
          <button class="btn-remover" data-id="${produto.id}" type="button" title="Remover produto da loja">
            <i class="fa-solid fa-trash-can"></i> Excluir
          </button>
        </div>
      </div>
    `;

    // Botão detalhes
    card.querySelector(".btn-detalhes").addEventListener("click", async () => {
      await registrarVisualizacaoProduto(produto.id);
      window.location.href = `produto.html?id=${produto.id}`;
    });

    // Botão editar
    const btnEditar = card.querySelector(".btn-editar");
    if (btnEditar) {
      btnEditar.addEventListener("click", () => {
        abrirPopupEditar(produto);
      });
    }

    // Botão remover
    card.querySelector(".btn-remover").addEventListener("click", () => {
      if (confirm("Tem certeza que deseja remover este produto?")) {
        produtos = produtos.filter(p => p.id !== produto.id);
        localStorage.setItem("loja", JSON.stringify(produtos));
        montarVitrine(paginaAtual);
        alert("Produto removido com sucesso!");
      }
    });

    // Atualiza quantidade ao digitar
    const inputQtd = card.querySelector('.input-quantidade');
    if (inputQtd) {
      inputQtd.addEventListener('change', function() {
        const novaQtd = Number(this.value);
        const idx = produtos.findIndex(p => p.id === produto.id);
        if (idx !== -1) {
          produtos[idx].quantidade = novaQtd;
          localStorage.setItem('loja', JSON.stringify(produtos));
        }
      });
    }

    container.appendChild(card);
  });

  montarPaginacao();
  atualizarBotoesEditar();
}

// 🔹 Função de paginação
function montarPaginacao() {
  const paginacaoDiv = document.getElementById("paginacao");
  if (!paginacaoDiv) return;

  paginacaoDiv.innerHTML = "";
  const filtrados = getProdutosFiltrados();
  const totalPaginas = Math.ceil(filtrados.length / itensPorPagina);

  if (totalPaginas <= 1) return;

  for (let i = 1; i <= totalPaginas; i++) {
    const btn = document.createElement("button");
    btn.textContent = i;
    btn.className = (i === paginaAtual) ? "pagina-ativa" : "";
    btn.addEventListener("click", () => {
      paginaAtual = i;
      montarVitrine(paginaAtual);
      window.scrollTo({ top: document.querySelector(".vitrine-home").offsetTop - 20, behavior: "smooth" });
    });
    paginacaoDiv.appendChild(btn);
  }
}

// Ajusta a interface conforme o tipo de usuário logado.
// Admin vê botões de editar/remover; cliente vê apenas navegação comum.
function atualizarBotoesEditar() {
  const tipoUsuario = localStorage.getItem("tipoUsuario");
  console.log("🔍 Verificando login - Tipo de usuário:", tipoUsuario);
  console.log("🔍 Cliente ID:", localStorage.getItem("clienteId"));
  console.log("🔍 Nome:", localStorage.getItem("nome"));
  const botoesEditar = document.querySelectorAll(".btn-editar");
  const botoesRemover = document.querySelectorAll(".btn-remover");
  const btnNovaVitrine = document.getElementById("btnNovaVitrine");

  // Mostrar/ocultar status de login
  const statusLogado = document.getElementById("statusLogado");
  const clienteStatus = document.getElementById("clienteStatus");
  const loginButtons = document.getElementById("loginButtons");
  const adminLojaHero = document.getElementById("adminLojaHero");
  const adminHeroNovoProduto = document.getElementById("adminHeroNovoProduto");

  if (tipoUsuario === "Administrador") {
    document.body.classList.add("admin-loja-mode");
    if (statusLogado) statusLogado.style.display = "none";
    if (adminLojaHero) adminLojaHero.style.display = "flex";
    if (clienteStatus) clienteStatus.style.display = "none";
    if (loginButtons) loginButtons.style.display = "none";
  } else if (localStorage.getItem("clienteId")) {
    document.body.classList.remove("admin-loja-mode");
    // Cliente logado
    if (clienteStatus) {
      clienteStatus.style.display = "none";
    }
    if (adminLojaHero) adminLojaHero.style.display = "none";
    if (statusLogado) statusLogado.style.display = "none";
    if (loginButtons) loginButtons.style.display = "none";
  } else {
    document.body.classList.remove("admin-loja-mode");
    // Não logado
    if (statusLogado) statusLogado.style.display = "none";
    if (clienteStatus) clienteStatus.style.display = "none";
    if (loginButtons) loginButtons.style.display = "flex";
  }

  const isAdmin = (tipoUsuario === "Administrador");

  const toolbarsAdmin = document.querySelectorAll(".admin-acoes-toolbar");
  toolbarsAdmin.forEach(tb => {
    tb.style.display = isAdmin ? "grid" : "none";
  });

  botoesEditar.forEach(btn => {
    btn.style.display = isAdmin ? "inline-flex" : "none";
  });

  botoesRemover.forEach(btn => {
    btn.style.display = isAdmin ? "inline-flex" : "none";
  });

  if (btnNovaVitrine) {
    btnNovaVitrine.style.display = (tipoUsuario === "Administrador") ? "inline-block" : "none";
  }

  if (adminHeroNovoProduto) {
    adminHeroNovoProduto.style.display = (tipoUsuario === "Administrador") ? "inline-flex" : "none";
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  await carregarProdutosDoBanco();
  montarVitrine(paginaAtual);
  atualizarBotoesEditar();

  // Busca de produtos
  const inputBusca = document.getElementById("buscaProduto");
  if (inputBusca) {
    let debounceTimer;
    inputBusca.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        termoBusca = inputBusca.value;
        paginaAtual = 1;
        montarVitrine(paginaAtual);
      }, 300);
    });
  }

  // Filtro por categoria
  const categoriaBtns = document.querySelectorAll(".categoria-btn");
  categoriaBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      categoriaBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      categoriaAtiva = btn.dataset.categoria;
      paginaAtual = 1;
      montarVitrine(paginaAtual);
    });
  });

  // Ordenação
  const selectOrdenar = document.getElementById("ordenarPor");
  if (selectOrdenar) {
    selectOrdenar.addEventListener("change", () => {
      ordenacao = selectOrdenar.value;
      paginaAtual = 1;
      montarVitrine(paginaAtual);
    });
  }

  const btnNovaVitrine = document.getElementById("btnNovaVitrine");
  const adminHeroNovoProduto = document.getElementById("adminHeroNovoProduto");
  const abrirCadastroNovoProduto = () => {
      const novoProduto = {
        id: null,
        isNovo: true,
        nome: "",
        nomeDetalhes: "",
        imagem: "https://via.placeholder.com/300x200?text=Novo+Produto",
        precoAntigo: "",
        precoAtual: "",
        desconto: "",
        categoria: "outros",
        pagamento: [
          "💳 Cartão de crédito (até 12x)",
          "🏦 Boleto bancário",
          "📱 PIX com 10% OFF"
        ],
        descricao: "",
        imagensExtras: []
      };

      abrirPopupEditar(novoProduto);
    };
  if (btnNovaVitrine) {
    btnNovaVitrine.addEventListener("click", abrirCadastroNovoProduto);
  }
  if (adminHeroNovoProduto) {
    adminHeroNovoProduto.addEventListener("click", abrirCadastroNovoProduto);
  }

  const logoutBtn = document.getElementById("logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("tipoUsuario");
      localStorage.removeItem("nome");
      localStorage.removeItem("sobrenome");
      localStorage.removeItem("clienteId");
      atualizarBotoesEditar();
      window.location.reload(); // Recarregar página após logout
    });
  }

  const logoutBtnCliente = document.getElementById("logoutBtn");
  if (logoutBtnCliente) {
    logoutBtnCliente.addEventListener("click", () => {
      localStorage.removeItem("clienteId");
      localStorage.removeItem("nome");
      localStorage.removeItem("sobrenome");
      atualizarBotoesEditar();
      window.location.reload(); // Recarregar página após logout
    });
  }
});

// Função para abrir o popup de edição e preencher campos
function abrirPopupEditar(produto) {
  // Se o popupEditar.js moderno estiver carregado, delega para ele
  if (typeof window.abrirPopupEditarModerno === 'function') {
    window.abrirPopupEditarModerno(produto);
    return;
  }

  const popup = document.getElementById('popupEditar');
  if (!popup) return;
  popup.style.display = 'block';
  document.body.style.overflow = 'hidden';

  // Preencher campos
  document.getElementById('editNome').value = produto.nome || '';
  document.getElementById('editCategoria').value = produto.categoria || 'outros';
  if (document.getElementById('editSubcategoria')) {
    document.getElementById('editSubcategoria').value = produto.subcategoria || '';
  }
  document.getElementById('editPrecoAntigo').value = produto.precoAntigo || '';
  document.getElementById('editPrecoAtual').value = produto.precoAtual || '';
  document.getElementById('editDesconto').value = produto.desconto || '';
  document.getElementById('editImagem').value = produto.imagem || '';
  document.getElementById('editNomeDetalhes').value = produto.nomeDetalhes || '';
  document.getElementById('editVideo').value = produto.video || '';
  document.getElementById('editDescricao').value = produto.descricao || '';
  if (document.getElementById('editLinkFornecedor')) {
    document.getElementById('editLinkFornecedor').value = produto.linkFornecedor || '';
  }

  // Preenche a opção de Compra Internacional
  const editInternacional = document.getElementById('editInternacional');
  if (editInternacional) {
    editInternacional.checked = Boolean(
      produto.internacional === true || produto.internacional === "true" || produto.internacional === 1 || produto.internacional === "1" ||
      produto.origem === 'internacional' || produto.tipoEnvio === 'internacional'
    );
  }

  document.getElementById('editPagamento').value = (produto.pagamento || []).join('\n');
  // Campo de quantidade
  if (document.getElementById('editQuantidade')) {
    document.getElementById('editQuantidade').value = produto.quantidade || 1;
  }
  // Imagens extras
  for (let i = 1; i <= 5; i++) {
    if (document.getElementById('editImagemExtra'+i)) {
      document.getElementById('editImagemExtra'+i).value = (produto.imagensExtras && produto.imagensExtras[i-1]) || '';
    }
  }

  // Salvar alterações
  const btnSalvar = document.getElementById('btnSalvar');
  btnSalvar.onclick = function() {
    produto.nome = document.getElementById('editNome').value;
    produto.categoria = document.getElementById('editCategoria').value;
    if (document.getElementById('editSubcategoria')) {
      produto.subcategoria = document.getElementById('editSubcategoria').value;
    }
    produto.precoAntigo = document.getElementById('editPrecoAntigo').value;
    produto.precoAtual = document.getElementById('editPrecoAtual').value;
    produto.desconto = document.getElementById('editDesconto').value;
    produto.imagem = document.getElementById('editImagem').value;
    produto.nomeDetalhes = document.getElementById('editNomeDetalhes').value;
    produto.video = document.getElementById('editVideo').value;
    produto.descricao = document.getElementById('editDescricao').value;
    if (document.getElementById('editLinkFornecedor')) {
      produto.linkFornecedor = document.getElementById('editLinkFornecedor').value.trim();
    }

    // Salva status de Compra Internacional
    const editInterCheck = document.getElementById('editInternacional');
    const isInterSalvo = editInterCheck ? editInterCheck.checked : false;
    produto.internacional = isInterSalvo;
    produto.origem = isInterSalvo ? 'internacional' : 'nacional';
    produto.tipoEnvio = isInterSalvo ? 'internacional' : 'nacional';

    produto.pagamento = document.getElementById('editPagamento').value.split('\n');
    // Salvar quantidade
    if (document.getElementById('editQuantidade')) {
      produto.quantidade = Number(document.getElementById('editQuantidade').value) || 1;
    }
    // Imagens extras
    produto.imagensExtras = [];
    for (let i = 1; i <= 5; i++) {
      if (document.getElementById('editImagemExtra'+i)) {
        const val = document.getElementById('editImagemExtra'+i).value;
        if (val) produto.imagensExtras.push(val);
      }
    }
    // Atualiza no array principal
    const idx = produtos.findIndex(p => p.id === produto.id);
    if (idx !== -1) {
      produtos[idx] = produto;
    } else {
      produtos.push(produto);
    }
    localStorage.setItem('loja', JSON.stringify(produtos));

    // Sincroniza também com produtosLoja para o controle de estoque (garantindo nome e imagem corretos)
    let estoque = JSON.parse(localStorage.getItem('produtosLoja') || '[]');
    const idxEstoque = estoque.findIndex(p => p.id === produto.id);
    // Sempre pega nome e imagem atualizados da loja
    const produtoEstoque = {
      id: produto.id,
      nome: produto.nome,
      imagem: produto.imagem,
      precoAtual: produto.precoAtual,
      quantidade: produto.quantidade,
      linkFornecedor: produto.linkFornecedor || '',
      dataCadastro: produto.dataCadastro,
      preco: produto.precoAtual ? Number(produto.precoAtual.toString().replace(/[^\d,\.]/g, '').replace(',', '.')) : (produto.preco ? Number(produto.preco) : 0)
    };
    if (idxEstoque !== -1) {
      estoque[idxEstoque] = { ...estoque[idxEstoque], ...produtoEstoque };
    } else {
      estoque.push({ ...produtoEstoque });
    }
    localStorage.setItem('produtosLoja', JSON.stringify(estoque));

    montarVitrine(paginaAtual);
    popup.style.display = 'none';
    document.body.style.overflow = '';
  };

  // Fechar popup
  document.getElementById('fecharEditar').onclick = function() {
    popup.style.display = 'none';
    document.body.style.overflow = '';
  };
}
