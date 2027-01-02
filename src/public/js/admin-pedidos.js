/**
 * Painel Administrativo de Pedidos dos Clientes (Dropshipping)
 * Exibe lista completa de pedidos, métricas de vendas, dados do cliente e produtos comprados.
 */

document.addEventListener("DOMContentLoaded", () => {
  // Permite acesso de Administrador e Funcionário
  const tipoUsuario = localStorage.getItem("tipoUsuario");
  if (tipoUsuario && tipoUsuario !== "Administrador" && tipoUsuario !== "Funcionario") {
    const isFuncionario = window.location.pathname.includes("funcionario");
    window.location.href = isFuncionario ? "login-funcionario.html" : "admin-login.html";
    return;
  }

  // Configura botão Sair no cabeçalho
  const btnExitHeader = document.getElementById("btnExitHeader");
  if (btnExitHeader) {
    btnExitHeader.addEventListener("click", () => {
      const isFuncionario = window.location.pathname.includes("funcionario") || tipoUsuario === "Funcionario";
      localStorage.removeItem("tipoUsuario");
      localStorage.removeItem("token");
      localStorage.removeItem("nome");
      localStorage.removeItem("sobrenome");
      localStorage.removeItem("isAdmin");
      localStorage.removeItem("foto");
      localStorage.removeItem("fotoMime");
      const keys = ['tipoUsuario','token','nome','sobrenome','isAdmin','foto','fotoMime','clienteCPF','email','clienteTelefone','clienteId','activeClienteSession'];
      keys.forEach(k => { try { localStorage.removeItem(k); } catch(err){} });
      try { sessionStorage.clear(); } catch(err){}
      const isDesktopExe = (navigator.userAgent && navigator.userAgent.indexOf("MixPromocaoAdminDesktop") !== -1) || window.mixDesktopApp === true;
      const isHtmlDir = window.location.pathname.includes("/html/");
      if (isDesktopExe) {
        window.location.href = isHtmlDir ? "../admin-login.html?deslogar=1" : "./admin-login.html?deslogar=1";
      } else {
        window.location.href = isHtmlDir ? "index.html" : "./index.html";
      }
    });
  }

  const lista = document.getElementById("listaPedidosAdmin");
  const filtroStatus = document.getElementById("filtroStatus");
  const filtroBusca = document.getElementById("filtroBusca");
  const filtroOrdenacao = document.getElementById("filtroOrdenacao");
  const btnLimparBusca = document.getElementById("btnLimparBusca");
  const contagemEl = document.getElementById("contagemPedidos");
  const btnGerarExemplo = document.getElementById("btnGerarPedidoExemplo");
  const btnRecarregar = document.getElementById("btnRecarregarPedidos");

  // Elementos de Métricas
  const metricaTotalPedidos = document.getElementById("metricaTotalPedidos");
  const metricaFaturamento = document.getElementById("metricaFaturamento");
  const metricaConfirmados = document.getElementById("metricaConfirmados");
  const metricaProdutosVendidos = document.getElementById("metricaProdutosVendidos");

  const chavePedidos = "mixPedidosCliente";
  let catalogoProdutos = [];
  try { catalogoProdutos = JSON.parse(localStorage.getItem("loja") || "[]"); } catch (_) {}
  (async () => {
    try {
      const isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
      const base = isLocal ? "http://localhost:3000" : location.origin;
      const r = await fetch(`${base}/api/produtos`);
      if (r.ok) {
        const d = await r.json();
        catalogoProdutos = Array.isArray(d) ? d : (d.produtos || catalogoProdutos);
        renderizarPedidos();
      }
    } catch (_) {}
  })();

  function encontrarProdutoCatalogo(item) {
    if (!item || !Array.isArray(catalogoProdutos)) return null;
    return catalogoProdutos.find(p =>
      (item.id && String(p.id) === String(item.id)) ||
      (item.sku && p.sku && String(p.sku).toUpperCase() === String(item.sku).toUpperCase()) ||
      (item.nome && p.nome && String(p.nome).trim().toLowerCase() === String(item.nome).trim().toLowerCase())
    ) || null;
  }

  function detectarLojaFornecedor(url) {
    const u = String(url || "").toLowerCase();
    if (u.includes("shopee")) return "Shopee";
    if (u.includes("mercadolivre") || u.includes("mercadolibre")) return "Mercado Livre";
    if (u.includes("aliexpress")) return "AliExpress";
    if (u.includes("amazon")) return "Amazon";
    if (u.includes("shein")) return "Shein";
    if (u.includes("temu")) return "Temu";
    if (u.includes("magazineluiza") || u.includes("magalu")) return "Magalu";
    return "Fornecedor";
  }

  // SVG inline padrão para avatar sem imagem
  const defaultAvatarSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 24 24' fill='none' stroke='%233b82f6' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='8' r='3.5' fill='%23dbeafe'/><path d='M4 20c0-3.3137 2.6863-6 6-6h4c3.3137 0 6 2.6863 6 6' fill='%23dbeafe'/></svg>`;
  const defaultAvatarDataUri = 'data:image/svg+xml;utf8,' + encodeURIComponent(defaultAvatarSvg);

  if (!lista) return;

  // Catálogo base de produtos para pedidos de exemplo
  const produtosExemploCatalogo = [
    {
      id: 1,
      sku: "SKU-0001",
      nome: "Controle De Xbox 360 Sem Fio",
      preco: 39.99,
      imagem: "https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?w=300&auto=format&fit=crop&q=80",
      descricao: "Controle ergonômico de alta precisão com vibração dupla e acabamento premium."
    },
    {
      id: 2,
      sku: "SKU-0002",
      nome: "Cadeira Gamer RGB Reclinável",
      preco: 539.60,
      imagem: "https://images.unsplash.com/photo-1598550476439-6847785fdd52?w=300&auto=format&fit=crop&q=80",
      descricao: "Cadeira ergonômica com iluminação LED RGB integrada, apoio lombar e ajuste de altura."
    },
    {
      id: 3,
      sku: "SKU-0003",
      nome: "Video Game Stick 4K Retrô",
      preco: 99.88,
      imagem: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=300&auto=format&fit=crop&q=80",
      descricao: "Mais de 10.000 jogos clássicos instalados com 2 controles sem fio 2.4G inclusos."
    },
    {
      id: 4,
      sku: "SKU-0004",
      nome: "Tapete Geométrico Luxuoso Sala",
      preco: 65.99,
      imagem: "https://images.unsplash.com/photo-1600121848594-d8644e57abab?w=300&auto=format&fit=crop&q=80",
      descricao: "Toque aveludado antiderrapante com padrão geométrico moderno para salas e quartos."
    },
    {
      id: 5,
      sku: "SKU-0005",
      nome: "Nobreak JBR Guard 600VA Bivolt",
      preco: 331.55,
      imagem: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300&auto=format&fit=crop&q=80",
      descricao: "Proteção completa contra oscilações de energia, picos de tensão e queda de luz."
    }
  ];

  // Garante que existam pedidos de demonstração caso esteja totalmente vazio
  garantirPedidosIniciais();

  // Event Listeners dos Filtros
  if (filtroStatus) filtroStatus.addEventListener("change", renderizarPedidos);
  if (filtroOrdenacao) filtroOrdenacao.addEventListener("change", renderizarPedidos);

  if (filtroBusca) {
    filtroBusca.addEventListener("input", () => {
      if (btnLimparBusca) {
        btnLimparBusca.style.display = filtroBusca.value.trim() ? "block" : "none";
      }
      renderizarPedidos();
    });
  }

  if (btnLimparBusca) {
    btnLimparBusca.addEventListener("click", () => {
      filtroBusca.value = "";
      btnLimparBusca.style.display = "none";
      filtroBusca.focus();
      renderizarPedidos();
    });
  }

  if (btnGerarExemplo) {
    btnGerarExemplo.addEventListener("click", () => {
      gerarPedidoSimulado(true);
    });
  }

  if (btnRecarregar) {
    btnRecarregar.addEventListener("click", async () => {
      btnRecarregar.innerHTML = '<i class="fa-solid fa-rotate fa-spin"></i> Atualizando...';
      await carregarPedidosServidor();
      renderizarPedidos();
      setTimeout(() => {
        btnRecarregar.innerHTML = '<i class="fa-solid fa-rotate"></i> Atualizar';
        mostrarToast("Pedidos atualizados com sucesso!");
      }, 400);
    });
  }

  // Carrega do servidor se disponível e renderiza
  carregarPedidosServidor().then(() => {
    renderizarPedidos();
  });

  // ================= FUNÇÕES DE APOIO E DADOS =================

  function obterPedidosLocais() {
    try {
      const data = localStorage.getItem(chavePedidos);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.warn("Erro ao ler mixPedidosCliente do storage:", e);
      return [];
    }
  }

  function salvarPedidosLocais(pedidos) {
    try {
      localStorage.setItem(chavePedidos, JSON.stringify(pedidos));
    } catch (e) {
      console.warn("Erro ao salvar mixPedidosCliente no storage:", e);
    }
  }

  function garantirPedidosIniciais() {
    const pedidos = obterPedidosLocais();
    if (!pedidos || pedidos.length === 0) {
      const pedidosIniciais = [
        {
          id: "PED-2026-0042",
          clienteId: 101,
          cliente: {
            nome: "Rodrigo Cezar Silva",
            email: "rodrigo.cezar@email.com",
            telefone: "(11) 98765-4321",
            cpf: "384.921.058-22",
            foto: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
            endereco: {
              rua: "Av. Paulista",
              numero: "1842",
              bairro: "Bela Vista",
              cidade: "São Paulo",
              estado: "SP",
              cep: "01310-200",
              complemento: "Apt 84"
            }
          },
          formaPagamento: "Cartão de Crédito (Mastercard 12x)",
          frete: { tipo: "SEDEX", valor: 25.00 },
          itens: [
            {
              id: 5,
              sku: "SKU-0005",
              nome: "Nobreak JBR Guard 600VA Bivolt",
              descricao: "Proteção completa contra oscilações de energia e queda de luz.",
              imagem: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300&auto=format&fit=crop&q=80",
              quantidade: 1,
              precoUnitario: 331.55,
              subtotal: 331.55
            },
            {
              id: 1,
              sku: "SKU-0001",
              nome: "Controle De Xbox 360 Sem Fio",
              descricao: "Controle ergonômico de alta precisão com vibração dupla.",
              imagem: "https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?w=300&auto=format&fit=crop&q=80",
              quantidade: 2,
              precoUnitario: 39.99,
              subtotal: 79.98
            }
          ],
          subtotal: 411.53,
          total: 436.53,
          status: "Confirmado",
          criadoEm: new Date(Date.now() - 3600 * 1000 * 3).toISOString() // 3 horas atrás
        },
        {
          id: "PED-2026-0041",
          clienteId: 102,
          cliente: {
            nome: "Mariana Albuquerque Ferreira",
            email: "mariana.ferreira@gmail.com",
            telefone: "(21) 99123-8877",
            cpf: "219.840.117-09",
            foto: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80",
            endereco: {
              rua: "Rua Visconde de Pirajá",
              numero: "351",
              bairro: "Ipanema",
              cidade: "Rio de Janeiro",
              estado: "RJ",
              cep: "22410-003",
              complemento: "Bloco B, Ap 402"
            }
          },
          formaPagamento: "PIX (À Vista com Desconto)",
          frete: { tipo: "Frete Grátis", valor: 0.00 },
          itens: [
            {
              id: 2,
              sku: "SKU-0002",
              nome: "Cadeira Gamer RGB Reclinável",
              descricao: "Cadeira ergonômica com iluminação LED RGB integrada e apoio lombar.",
              imagem: "https://images.unsplash.com/photo-1598550476439-6847785fdd52?w=300&auto=format&fit=crop&q=80",
              quantidade: 1,
              precoUnitario: 539.60,
              subtotal: 539.60
            }
          ],
          subtotal: 539.60,
          total: 539.60,
          status: "Enviado",
          criadoEm: new Date(Date.now() - 3600 * 1000 * 24).toISOString() // ontem
        }
      ];
      salvarPedidosLocais(pedidosIniciais);
    }
  }

  async function carregarPedidosServidor() {
    try {
      const apiBase = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
        ? `${window.location.protocol}//${window.location.hostname}:3000`
        : window.location.origin;
      const resp = await fetch(`${apiBase}/api/pedidos`);
      if (resp.ok) {
        const data = await resp.json();
        if (data.sucesso && Array.isArray(data.pedidos) && data.pedidos.length > 0) {
          const locais = obterPedidosLocais();
          // Mesclar evitando duplicatas por ID
          const mapa = new Map();
          locais.forEach(p => mapa.set(String(p.id), p));
          data.pedidos.forEach(p => {
            // Normalizar itens se necessário
            if (!mapa.has(String(p.id))) {
              mapa.set(String(p.id), p);
            }
          });
          const mesclados = Array.from(mapa.values());
          salvarPedidosLocais(mesclados);
        }
      }
    } catch (e) {
      // Backend offline, continua usando localStorage perfeitamente
    }
  }

  function formatarMoeda(valor) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor || 0);
  }

  function formatarData(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString("pt-BR") + " às " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }

  function normalizarStatus(status) {
    if (!status) return "Confirmado";
    const s = String(status).toLowerCase();
    if (s.includes("cancel")) return "Cancelado";
    if (s.includes("enviad")) return "Enviado";
    if (s.includes("conclui") || s.includes("entreg")) return "Concluído";
    if (s.includes("teste")) return "Pedido de teste";
    return "Confirmado";
  }

  function classeStatus(status) {
    const s = normalizarStatus(status).toLowerCase();
    if (s.includes("cancel")) return "status-cancelado";
    if (s.includes("enviad")) return "status-enviado";
    if (s.includes("conclui") || s.includes("entreg")) return "status-concluido";
    if (s.includes("teste")) return "status-teste";
    return "status-confirmado";
  }

  function formatarWhatsApp(tel) {
    if (!tel) return "";
    return tel.replace(/\D/g, "");
  }

  function atualizarMetricas(pedidos) {
    const total = pedidos.length;
    const faturamento = pedidos.reduce((acc, p) => {
      const st = normalizarStatus(p.status);
      return st !== "Cancelado" ? acc + Number(p.total || 0) : acc;
    }, 0);
    const confirmados = pedidos.filter(p => normalizarStatus(p.status) !== "Cancelado").length;
    const totalItens = pedidos.reduce((acc, p) => {
      return acc + (p.itens || []).reduce((soma, i) => soma + Number(i.quantidade || i.qtd || 1), 0);
    }, 0);

    if (metricaTotalPedidos) metricaTotalPedidos.textContent = String(total);
    if (metricaFaturamento) metricaFaturamento.textContent = formatarMoeda(faturamento);
    if (metricaConfirmados) metricaConfirmados.textContent = String(confirmados);
    if (metricaProdutosVendidos) metricaProdutosVendidos.textContent = `${totalItens} ${totalItens === 1 ? 'item' : 'itens'}`;
  }

  // ================= RENDERIZAÇÃO PRINCIPAL =================

  function renderizarPedidos() {
    let pedidos = obterPedidosLocais();

    // Atualiza contadores globais
    atualizarMetricas(pedidos);

    const statusFiltro = filtroStatus ? filtroStatus.value : "todos";
    if (statusFiltro !== "todos") {
      pedidos = pedidos.filter(p => normalizarStatus(p.status) === statusFiltro);
    }

    const busca = filtroBusca ? String(filtroBusca.value).trim().toLowerCase() : "";
    if (busca) {
      pedidos = pedidos.filter(p => {
        const idMatch = (p.id || "").toLowerCase().includes(busca);
        const nomeMatch = (p.cliente?.nome || "").toLowerCase().includes(busca);
        const emailMatch = (p.cliente?.email || "").toLowerCase().includes(busca);
        const telMatch = (p.cliente?.telefone || "").toLowerCase().includes(busca);
        const produtoMatch = (p.itens || []).some(item =>
          (item.nome || "").toLowerCase().includes(busca) ||
          (item.sku || "").toLowerCase().includes(busca)
        );
        return idMatch || nomeMatch || emailMatch || telMatch || produtoMatch;
      });
    }

    // Ordenação
    const ordem = filtroOrdenacao ? filtroOrdenacao.value : "recente";
    pedidos.sort((a, b) => {
      if (ordem === "recente") return new Date(b.criadoEm || 0) - new Date(a.criadoEm || 0);
      if (ordem === "antigo") return new Date(a.criadoEm || 0) - new Date(b.criadoEm || 0);
      if (ordem === "maior_valor") return Number(b.total || 0) - Number(a.total || 0);
      if (ordem === "menor_valor") return Number(a.total || 0) - Number(b.total || 0);
      return 0;
    });

    if (contagemEl) {
      contagemEl.innerHTML = `<i class="fa-solid fa-cubes"></i> ${pedidos.length} pedido${pedidos.length !== 1 ? "s" : ""}`;
    }

    if (pedidos.length === 0) {
      lista.innerHTML = `
        <div class="admin-pedidos-vazio-card">
          <div class="vazio-icone-box">
            <i class="fa-solid fa-box-open"></i>
          </div>
          <h3>Nenhum pedido encontrado</h3>
          <p>Não há pedidos para o filtro selecionado. Você pode simular novos pedidos para visualizar como os produtos comprados aparecem na tela.</p>
          <button type="button" class="btn-criar-primeiro-pedido" id="btnCriarPrimeiro">
            <i class="fa-solid fa-wand-magic-sparkles"></i> Simular Pedido de Cliente com Produtos da Loja
          </button>
        </div>
      `;
      const btnPrimeiro = document.getElementById("btnCriarPrimeiro");
      if (btnPrimeiro) {
        btnPrimeiro.addEventListener("click", () => gerarPedidoSimulado(true));
      }
      return;
    }

    const isHtmlDir = window.location.pathname.includes("/html/");
    const baseProdUrl = isHtmlDir ? "produto.html" : "./html/produto.html";

    lista.innerHTML = pedidos.map(pedido => {
      const statusFormatado = normalizarStatus(pedido.status);
      const statusCl = classeStatus(statusFormatado);

      // Produtos do Cliente (Seção Principal)
      const itensHtml = (pedido.itens || []).map(item => {
        const nome = item.nome || "Produto da Loja";
        const qtd = Number(item.quantidade || item.qtd || 1);
        const precoUnit = Number(item.precoUnitario || item.preco || 0);
        const subtotalItem = Number(item.subtotal || (precoUnit * qtd));
        const skuItem = item.sku || `SKU-${String(item.id || "0001").padStart(4, "0")}`;
        const imagem = item.imagem || item.img || "https://placehold.co/100x100?text=Produto";
        const prodLink = item.id ? `${baseProdUrl}?id=${encodeURIComponent(item.id)}` : "#";
        const prodCat = encontrarProdutoCatalogo(item);
        const linkForn = item.linkFornecedor || (prodCat && (prodCat.linkFornecedor || prodCat.link_fornecedor)) || "";
        const nomeLojaForn = (prodCat && prodCat.lojaFornecedora) || detectarLojaFornecedor(linkForn);

        return `
          <div class="adm-prod-card">
            <div class="adm-prod-img-wrap">
              <img class="adm-prod-img" src="${imagem}" alt="${nome}" onerror="this.src='https://placehold.co/100x100?text=Sem+Foto'">
            </div>
            <div class="adm-prod-dados">
              <a href="${prodLink}" target="_blank" class="adm-prod-nome" title="Ver detalhes de ${nome}">
                ${nome}
              </a>
              <span class="adm-prod-sku-tag">
                <i class="fa-solid fa-barcode"></i> ${skuItem}
              </span>
              <div class="adm-prod-valores">
                <span class="adm-prod-qtd">Qtd: ${qtd}</span>
                <span style="color:#64748b;font-size:0.8rem;">Unit: ${formatarMoeda(precoUnit)}</span>
                <strong class="adm-prod-subtotal">${formatarMoeda(subtotalItem)}</strong>
              </div>
              ${linkForn ? `
                <button type="button" class="btn-comprar-fornecedor" data-link="${linkForn.replace(/"/g, '&quot;')}" data-pedido="${pedido.id}"
                  style="margin-top:6px;padding:6px 10px;border:none;border-radius:8px;background:linear-gradient(135deg,#f59e0b,#ea580c);color:#fff;font-size:0.76rem;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:5px;">
                  <i class="fa-solid fa-cart-shopping"></i> Comprar no ${nomeLojaForn} (Copiar Endereço)
                </button>
              ` : ""}
            </div>
          </div>
        `;
      }).join("");

      // Dados do Cliente
      const cliente = pedido.cliente || {};
      const foto = cliente.foto || defaultAvatarDataUri;
      const end = cliente.endereco || {};
      const enderecoTexto = [
        end.rua ? `${end.rua}, ${end.numero || "S/N"}` : "",
        end.complemento ? `(${end.complemento})` : "",
        end.bairro || "",
        (end.cidade || end.estado) ? `${end.cidade || ""} - ${end.estado || ""}` : "",
        end.cep ? `CEP: ${end.cep}` : ""
      ].filter(Boolean).join(" • ") || "Endereço não informado.";

      const rawTel = formatarWhatsApp(cliente.telefone);
      const linkWhatsApp = rawTel ? `https://wa.me/55${rawTel}?text=${encodeURIComponent(`Olá ${cliente.nome || 'cliente'}, confirmamos o seu pedido ${pedido.id} na MIX-PROMOÇÃO!`)}` : "";

      // Dados de Frete e Pagamento
      const freteInfo = (!pedido.frete?.valor || pedido.frete?.tipo === "GRATIS" || pedido.frete?.tipo === "Frete Grátis")
        ? "Frete Grátis"
        : `${pedido.frete.tipo || "Frete"} — ${formatarMoeda(pedido.frete.valor)}`;

      return `
        <article class="adm-pedido" id="pedido-${pedido.id}">
          <!-- Topo do Pedido -->
          <div class="adm-pedido-topo">
            <div class="adm-pedido-id-wrap">
              <span class="adm-pedido-id" onclick="navigator.clipboard.writeText('${pedido.id}'); window.mostrarAdminToast('ID ${pedido.id} copiado!');" title="Clique para copiar o ID">
                <i class="fa-solid fa-receipt" style="color:#2563eb;"></i> ${pedido.id} <i class="fa-regular fa-copy" style="font-size:0.85em;color:#94a3b8;"></i>
              </span>
              <span class="adm-pedido-data">
                <i class="fa-regular fa-calendar-days"></i> ${formatarData(pedido.criadoEm)}
              </span>
            </div>

            <div class="adm-pedido-topo-acoes">
              <span class="adm-badge ${statusCl}">
                <i class="fa-solid fa-circle-dot"></i> ${statusFormatado}
              </span>

              <!-- Seletor de Status Direto -->
              <select class="adm-status-select" data-id="${pedido.id}">
                <option value="Confirmado" ${statusFormatado === "Confirmado" ? "selected" : ""}>Confirmado</option>
                <option value="Enviado" ${statusFormatado === "Enviado" ? "selected" : ""}>Enviado</option>
                <option value="Concluído" ${statusFormatado === "Concluído" ? "selected" : ""}>Concluído</option>
                <option value="Cancelamento Solicitado" ${statusFormatado === "Cancelamento Solicitado" ? "selected" : ""}>Cancelamento Solicitado</option>
                <option value="Cancelado" ${statusFormatado === "Cancelado" ? "selected" : ""}>Cancelado</option>
                <option value="Pedido de teste" ${statusFormatado === "Pedido de teste" ? "selected" : ""}>Pedido de teste</option>
              </select>

              <button type="button" class="btn-excluir-pedido" data-id="${pedido.id}" title="Remover este pedido">
                <i class="fa-regular fa-trash-can"></i>
              </button>
            </div>
          </div>

          ${statusFormatado === "Cancelamento Solicitado" ? `
            <div style="margin:10px 18px 0;padding:12px 16px;border-radius:12px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.45);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;color:#fecaca;">
              <div style="display:flex;align-items:center;gap:10px;font-size:0.88rem;font-weight:700;">
                <i class="fa-solid fa-triangle-exclamation" style="color:#ef4444;font-size:1.15rem;"></i>
                <span>O cliente solicitou o cancelamento deste pedido! Verifique o reembolso conforme a forma de pagamento (${pedido.formaPagamento || "informada"}) e altere o status para Cancelado.</span>
              </div>
            </div>
          ` : ""}

          <!-- Informações do Cliente e Entrega -->
          <div class="adm-pedido-cliente-area">
            <div class="adm-cliente-bloco">
              <div class="adm-bloco-titulo"><i class="fa-solid fa-user-check"></i> Dados do Cliente</div>
              <div class="adm-cliente-perfil">
                <img class="adm-cliente-foto" src="${foto}" alt="${cliente.nome || 'Cliente'}" onerror="this.src='${defaultAvatarDataUri}'">
                <div class="adm-cliente-nome-wrap">
                  <strong>${cliente.nome || "Cliente sem nome"}</strong>
                  <span class="adm-cliente-cpf"><i class="fa-solid fa-id-card"></i> ${cliente.cpf || "CPF não informado"}</span>
                </div>
              </div>
              <div class="adm-cliente-contatos">
                ${cliente.email ? `
                  <a href="mailto:${cliente.email}" class="adm-cliente-link">
                    <i class="fa-solid fa-envelope" style="color:#64748b;"></i> ${cliente.email}
                  </a>
                ` : ""}
                ${cliente.telefone ? `
                  <div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;">
                    <a href="tel:${cliente.telefone}" class="adm-cliente-link">
                      <i class="fa-solid fa-phone" style="color:#64748b;"></i> ${cliente.telefone}
                    </a>
                    ${linkWhatsApp ? `
                      <a href="${linkWhatsApp}" target="_blank" class="btn-whatsapp-cliente" title="Enviar WhatsApp para o cliente">
                        <i class="fa-brands fa-whatsapp"></i> WhatsApp
                      </a>
                    ` : ""}
                  </div>
                ` : ""}
              </div>
            </div>

            <div class="adm-endereco-bloco">
              <div class="adm-bloco-titulo"><i class="fa-solid fa-truck-ramp-box"></i> Endereço para Envio Dropshipping</div>
              <div class="adm-endereco-dados">
                <strong>Destinatário:</strong> ${cliente.nome || "Cliente"}<br>
                <span>${enderecoTexto}</span>
              </div>
              <button type="button" class="btn-copiar-end-drop" data-pedido="${pedido.id}"
                style="margin-top:8px;padding:6px 12px;border-radius:8px;border:1px solid rgba(56,189,248,0.45);background:rgba(56,189,248,0.12);color:#38bdf8;font-size:0.78rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;">
                <i class="fa-regular fa-copy"></i> Copiar Dados p/ Comprar no Fornecedor
              </button>
            </div>
          </div>

          <!-- PRODUTOS DO CLIENTE (DESTAQUE DA PÁGINA) -->
          <div class="adm-produtos-secao">
            <div class="adm-produtos-titulo">
              <div class="adm-produtos-titulo-texto">
                <i class="fa-solid fa-boxes-stacked"></i>
                <span>Produtos Comprados pelo Cliente</span>
              </div>
              <span class="adm-produtos-badge-qtd">${(pedido.itens || []).length} ${(pedido.itens || []).length === 1 ? 'item' : 'itens'}</span>
            </div>
            <div class="adm-produtos-grid">
              ${itensHtml}
            </div>
          </div>

          <!-- Rodapé com Pagamento, Frete e Total -->
          <div class="adm-pedido-footer">
            <div class="adm-pagamento-frete-wrap">
              <div class="adm-pill-info" title="Forma de Pagamento">
                <i class="fa-solid fa-credit-card"></i>
                <span>${pedido.formaPagamento || "Pagamento Confirmado"}</span>
              </div>
              <div class="adm-pill-info" title="Frete Selecionado">
                <i class="fa-solid fa-truck-fast"></i>
                <span>${freteInfo}</span>
              </div>
            </div>

            <div class="adm-totais-wrap">
              <div class="adm-totais-detalhes">
                <span>Subtotal: ${formatarMoeda(pedido.subtotal)}</span>
                <span>Frete: ${(!pedido.frete?.valor || pedido.frete?.tipo === "GRATIS" || pedido.frete?.tipo === "Frete Grátis") ? "Grátis" : formatarMoeda(pedido.frete.valor)}</span>
              </div>
              <div class="adm-total-destaque" title="Valor Total Pago">
                ${formatarMoeda(pedido.total)}
              </div>
            </div>
          </div>
        </article>
      `;
    }).join("");

    // Vincula eventos dos seletores de status
    document.querySelectorAll(".adm-status-select").forEach(select => {
      select.addEventListener("change", e => {
        const id = e.target.getAttribute("data-id");
        const novoStatus = e.target.value;
        atualizarStatusPedido(id, novoStatus);
      });
    });

    // Vincula eventos dos botões de exclusão
    document.querySelectorAll(".btn-excluir-pedido").forEach(btn => {
      btn.addEventListener("click", e => {
        const id = btn.getAttribute("data-id");
        excluirPedido(id);
      });
    });

    function copiarDadosEntregaPedido(pedidoId) {
      const ped = pedidosGlobais.find(p => String(p.id) === String(pedidoId));
      if (!ped) return;
      const c = ped.cliente || {};
      const e = c.endereco || {};
      const texto = [
        `Destinatário: ${c.nome || ""}`,
        `CPF: ${c.cpf || ""}`,
        `Telefone: ${c.telefone || ""}`,
        `CEP: ${e.cep || ""}`,
        `Endereço: ${e.rua || ""}, Nº ${e.numero || "S/N"} ${e.complemento ? "- " + e.complemento : ""}`,
        `Bairro: ${e.bairro || ""}`,
        `Cidade/UF: ${e.cidade || ""} - ${e.estado || ""}`
      ].join("\n");
      navigator.clipboard.writeText(texto).then(() => {
        mostrarToast("📋 Dados de entrega do cliente copiados! Cole no checkout do fornecedor.");
      }).catch(() => {});
    }

    document.querySelectorAll(".btn-copiar-end-drop").forEach(btn => {
      btn.addEventListener("click", () => {
        copiarDadosEntregaPedido(btn.getAttribute("data-pedido"));
      });
    });

    document.querySelectorAll(".btn-comprar-fornecedor").forEach(btn => {
      btn.addEventListener("click", () => {
        const link = btn.getAttribute("data-link");
        const pedId = btn.getAttribute("data-pedido");
        copiarDadosEntregaPedido(pedId);
        if (link) window.open(link, "_blank");
      });
    });
  }

  // ================= AÇÕES DO ADMINISTRADOR =================

  async function atualizarStatusPedido(id, novoStatus) {
    const pedidos = obterPedidosLocais();
    const index = pedidos.findIndex(p => String(p.id) === String(id));
    if (index !== -1) {
      pedidos[index].status = novoStatus;
      salvarPedidosLocais(pedidos);
      renderizarPedidos();
      mostrarToast(`Pedido ${id} atualizado para "${novoStatus}"`);

      // Tenta atualizar no servidor
      try {
        const apiBase = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
          ? `${window.location.protocol}//${window.location.hostname}:3000`
          : window.location.origin;
        await fetch(`${apiBase}/api/pedidos/${encodeURIComponent(id)}/status`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: novoStatus })
        });
      } catch (err) {}
    }
  }

  async function excluirPedido(id) {
    if (!confirm(`Deseja realmente remover o pedido ${id} do painel?`)) return;

    let pedidos = obterPedidosLocais();
    pedidos = pedidos.filter(p => String(p.id) !== String(id));
    salvarPedidosLocais(pedidos);
    renderizarPedidos();
    mostrarToast(`Pedido ${id} removido com sucesso.`);

    // Tenta remover no servidor
    try {
      const apiBase = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
        ? `${window.location.protocol}//${window.location.hostname}:3000`
        : window.location.origin;
      await fetch(`${apiBase}/api/pedidos/${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
    } catch (err) {}
  }

  function gerarPedidoSimulado(animar = false) {
    // Escolhe aleatoriamente 1 ou 2 produtos do catálogo
    const shuffled = [...produtosExemploCatalogo].sort(() => 0.5 - Math.random());
    const qtdItens = Math.floor(Math.random() * 2) + 1;
    const selecionados = shuffled.slice(0, qtdItens);

    const itensPedido = selecionados.map(prod => {
      const quantidade = Math.floor(Math.random() * 2) + 1;
      return {
        id: prod.id,
        sku: prod.sku,
        nome: prod.nome,
        descricao: prod.descricao,
        imagem: prod.imagem,
        quantidade: quantidade,
        precoUnitario: prod.preco,
        subtotal: prod.preco * quantidade
      };
    });

    const subtotal = itensPedido.reduce((acc, i) => acc + i.subtotal, 0);
    const freteValor = subtotal >= 200 ? 0 : 25.00;
    const freteTipo = subtotal >= 200 ? "Frete Grátis" : "PAC";
    const total = subtotal + freteValor;

    const clientesFicticios = [
      {
        nome: "Carlos Eduardo Ribeiro",
        email: "carlos.edu@outlook.com",
        telefone: "(11) 97123-4567",
        cpf: "412.839.201-90",
        foto: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
        endereco: { rua: "Rua das Laranjeiras", numero: "450", bairro: "Laranjeiras", cidade: "Rio de Janeiro", estado: "RJ", cep: "22240-006", complemento: "Apto 302" }
      },
      {
        nome: "Fernanda Costa Souza",
        email: "fernanda.costa@gmail.com",
        telefone: "(31) 98844-1122",
        cpf: "192.837.465-11",
        foto: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80",
        endereco: { rua: "Av. do Contorno", numero: "6283", bairro: "Savassi", cidade: "Belo Horizonte", estado: "MG", cep: "30110-043", complemento: "Sala 5" }
      },
      {
        nome: "Lucas Gabriel Santos",
        email: "lucas.santos@terra.com.br",
        telefone: "(41) 99654-3321",
        cpf: "518.293.847-33",
        foto: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80",
        endereco: { rua: "Rua XV de Novembro", numero: "900", bairro: "Centro", cidade: "Curitiba", estado: "PR", cep: "80020-310", complemento: "Fundos" }
      }
    ];

    const clienteSorteado = clientesFicticios[Math.floor(Math.random() * clientesFicticios.length)];
    const formasPagamento = ["PIX (À Vista)", "Cartão de Crédito (3x sem juros)", "Boleto Bancário"];
    const formaSorteada = formasPagamento[Math.floor(Math.random() * formasPagamento.length)];

    const idRandom = "PED-2026-" + String(Math.floor(Math.random() * 9000) + 1000);

    const novoPedido = {
      id: idRandom,
      clienteId: Math.floor(Math.random() * 500) + 200,
      cliente: clienteSorteado,
      formaPagamento: formaSorteada,
      frete: { tipo: freteTipo, valor: freteValor },
      itens: itensPedido,
      subtotal: subtotal,
      total: total,
      status: "Confirmado",
      criadoEm: new Date().toISOString()
    };

    const pedidos = obterPedidosLocais();
    pedidos.unshift(novoPedido);
    salvarPedidosLocais(pedidos);
    renderizarPedidos();

    if (animar) {
      mostrarToast(`✨ Pedido ${idRandom} criado com ${itensPedido.length} produto(s)!`);
      const cardCriado = document.getElementById(`pedido-${idRandom}`);
      if (cardCriado) {
        cardCriado.scrollIntoView({ behavior: "smooth", block: "center" });
        cardCriado.style.outline = "3px solid #2563eb";
        setTimeout(() => { cardCriado.style.outline = ""; }, 2000);
      }
    }
  }

  // Toast Flutuante
  function mostrarToast(mensagem) {
    const existing = document.querySelector(".admin-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.className = "admin-toast";
    toast.innerHTML = `<i class="fa-solid fa-circle-check" style="color:#10b981;font-size:1.2rem;"></i> <span>${mensagem}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.transition = "opacity 0.4s ease, transform 0.4s ease";
      toast.style.opacity = "0";
      toast.style.transform = "translateY(20px)";
      setTimeout(() => toast.remove(), 400);
    }, 2800);
  }

  window.mostrarAdminToast = mostrarToast;
});

