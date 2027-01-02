/**
 * Adição de itens ao carrinho.
 * Lê o produto atual pela URL, monta o objeto do carrinho
 * e salva no localStorage antes de redirecionar.
 */
document.addEventListener("DOMContentLoaded", () => {
  const btnAdicionar = document.getElementById("btnAdicionarCarrinho");
  const mensagemFrete = document.getElementById("mensagemFrete");
  const btnIrFrete = document.getElementById("btnIrFrete");
  const mensagemTexto = document.getElementById("mensagemTexto");

  if (!btnAdicionar) return;

  if (btnIrFrete) {
    btnIrFrete.addEventListener("click", () => {
      mensagemFrete.style.display = "none";
      document.getElementById("cep").scrollIntoView({ behavior: "smooth", block: "center" });
      document.getElementById("cep").focus();
    });
  }

  function extrairPrecoReal(val) {
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    if (!val) return 0;
    let str = String(val).trim().replace(/R\$\s*/gi, '');
    if (str.includes(',') && str.includes('.')) {
      if (str.lastIndexOf(',') > str.lastIndexOf('.')) {
        str = str.replace(/\./g, '').replace(',', '.');
      } else {
        str = str.replace(/,/g, '');
      }
    } else if (str.includes(',')) {
      str = str.replace(',', '.');
    }
    const num = parseFloat(str.replace(/[^\d.-]/g, ''));
    return isNaN(num) ? 0 : num;
  }

  // 🔹 Função genérica para adicionar ao carrinho e redirecionar
  // Função central de persistência do carrinho.
  // Adiciona o item na lista salva e envia o usuário para a página do carrinho.
  function adicionarAoCarrinho(produto) {
    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];

    carrinho.push(produto);
    localStorage.setItem("carrinho", JSON.stringify(carrinho));

    // Redireciona para a página do carrinho
    window.location.href = "carrinho.html";
  }

  // Ao clicar no botão, localiza o produto atual e adiciona no carrinho.
  btnAdicionar.onclick = (event) => {
    event.preventDefault();

    let carrinho = JSON.parse(localStorage.getItem("carrinho")) || [];

    const params = new URLSearchParams(window.location.search);
    const id = parseInt(params.get("id"));
    const produtos = JSON.parse(localStorage.getItem("loja")) || [];
    const produto = produtos.find(p => p.id === id);

    if (!produto) {
      mensagemTexto.textContent = "❌ Produto não encontrado.";
      mensagemFrete.style.display = "block";
      return;
    }

    // Identifica se é acessório (acessórios não exigem e não usam tamanho)
    const cat = (produto.categoria || "").toLowerCase();
    const sub = (produto.subcategoria || "").toLowerCase();
    const nome = (produto.nome || "").toLowerCase();
    const isAcessorio = cat === "acessorios" || cat === "acessórios" || sub.includes("acessorio") || sub.includes("acessórios") || nome.includes("smartwatch") || nome.includes("relógio") || nome.includes("relogio") || nome.includes("óculos") || nome.includes("oculos") || nome.includes("bolsa") || nome.includes("carteira") || nome.includes("cinto") || nome.includes("fone");
    const isRoupa = !isAcessorio && (cat === "moda" || cat === "moda-infantil" || sub.includes("roupa") || nome.includes("camiseta") || nome.includes("camisa") || nome.includes("calça"));

    // Verifica se produto de roupa precisa de tamanho selecionado
    if (isRoupa && !window.tamanhoSelecionado) {
      mensagemTexto.textContent = "⚠️ Selecione um tamanho antes de adicionar ao carrinho.";
      mensagemFrete.style.display = "block";
      const secaoTamanho = document.getElementById("selecaoTamanho");
      if (secaoTamanho) secaoTamanho.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const precoBase = extrairPrecoReal(produto.precoAtual || produto.preco);
    const precoFinal = (window.kitSelecionado && window.kitSelecionado.preco) ? window.kitSelecionado.preco : precoBase;
    const nomeComKit = (window.kitSelecionado && window.kitSelecionado.nome) ? `${produto.nome} (${window.kitSelecionado.nome})` : produto.nome;

    let imagemCarrinho = window.imagemSelecionada || produto.imagem || "";

    const isInternacional = Boolean(
      produto.internacional === true || produto.internacional === "true" || produto.internacional === 1 || produto.internacional === "1" ||
      produto.origem === "internacional" || produto.tipoEnvio === "internacional"
    );

    const itemCarrinho = {
      id: produto.id,
      sku: produto.sku || `SKU-${String(produto.id).padStart(4, "0")}`,
      nome: nomeComKit,
      preco: precoFinal,
      imagem: imagemCarrinho,
      qtd: 1,
      internacional: isInternacional,
      origem: isInternacional ? "internacional" : "nacional",
      cor: window.corSelecionada || null,
      tamanho: (!isAcessorio && window.tamanhoSelecionado) ? window.tamanhoSelecionado : null,
      kit: (window.kitSelecionado && window.kitSelecionado.nome) ? window.kitSelecionado.nome : null
    };

    // 🔹 Limpa seleção de frete ao adicionar produto (abaixo de 100 reais)
    let subtotalTemp = (carrinho.reduce((acc, p) => acc + (parseFloat(p.preco) * p.qtd), 0) + itemCarrinho.preco);
    if (subtotalTemp < 100) {
      localStorage.removeItem('tipoFreteSelecionado');
      localStorage.removeItem('calculouFrete');
    }
    adicionarAoCarrinho(itemCarrinho);
  };
});
