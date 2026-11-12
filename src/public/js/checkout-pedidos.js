document.addEventListener("DOMContentLoaded", () => {
  const _defaultAvatarSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='8' r='3' fill='%23e6eef8'/><path d='M4 20c0-3.3137 2.6863-6 6-6h4c3.3137 0 6 2.6863 6 6' fill='%23e6eef8'/></svg>`;
  const _defaultAvatarDataUri = 'data:image/svg+xml;utf8,' + encodeURIComponent(_defaultAvatarSvg);
    // Busca endereço pelo CEP ao sair do campo
    const cepInput = document.getElementById("cep");
    if (cepInput) {
      cepInput.addEventListener("blur", async () => {
        const cep = cepInput.value.replace(/\D/g, "");
        if (cep.length !== 8) return;
        try {
          // Tenta buscar endereço do cliente pelo backend
          const email = document.getElementById("email")?.value || localStorage.getItem("email") || "";
          if (!email) return;
          const resp = await fetch(`http://localhost:3000/api/cliente/cep/${cep}?email=${encodeURIComponent(email)}`);
          if (resp.ok) {
            const data = await resp.json();
            if (data.sucesso && data.endereco) {
              definirValor("rua", data.endereco.rua || "");
              definirValor("bairro", data.endereco.bairro || "");
              definirValor("numero", data.endereco.numero || "");
              definirValor("complemento", data.endereco.complemento || "");
              definirValor("estado", data.endereco.estado || "");
            }
          }
        } catch (e) { /* ignora erro */ }
      });
    }
  const form = document.getElementById("checkoutForm");
  const pagamentoSelect = document.getElementById("pagamento");
  const mensagem = document.getElementById("checkoutMensagem");
  const listaItens = document.getElementById("checkoutListaItens");
  const btnPreencherTeste = document.getElementById("btnPreencherTeste");
  const btnGerarPedidoTeste = document.getElementById("btnGerarPedidoTeste");
  const totalResumo = document.getElementById("totalResumo");
  const areaTeste = document.getElementById("checkoutAreaTeste");
  const checkoutAmbiente = document.getElementById("checkoutAmbiente");

  const carrinho = () => JSON.parse(localStorage.getItem("carrinho")) || [];
  const chavePedidos = "mixPedidosCliente";
  const ambienteLocal = ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname) || window.location.protocol === "file:";
  const tipoUsuario = localStorage.getItem("tipoUsuario") || "";

  if (checkoutAmbiente) {
    checkoutAmbiente.textContent = ambienteLocal ? "Local / teste" : "Hospedagem";
  }

  // Mostrar área de teste apenas para administradores
  if (areaTeste) {
    if (tipoUsuario !== "Administrador") {
      areaTeste.classList.add("oculto");
    }
  }

  renderizarResumoItens();
  atualizarTotalCheckoutLocal();
  preencherDadosCliente();

  window.addEventListener("storage", event => {
    if (event.key === "carrinho" || event.key === "tipoFreteSelecionado") {
      renderizarResumoItens();
      atualizarTotalCheckoutLocal();
    }
  });

  if (btnPreencherTeste) {
    btnPreencherTeste.addEventListener("click", () => {
      if (!ambienteLocal && tipoUsuario !== "Administrador") return;
      preencherCheckoutTeste();
      exibirMensagem("Dados de teste preenchidos. Agora você pode confirmar o pedido.", "sucesso");
    });
  }

  // Botão específico para preencher dados do cartão e atualizar o preview
  const btnPreencherCartaoTeste = document.getElementById('btnPreencherCartaoTeste');
  if (btnPreencherCartaoTeste) {
    btnPreencherCartaoTeste.addEventListener('click', () => {
      if (!ambienteLocal && tipoUsuario !== "Administrador") return;
      // Dados fake
      const fakeNome = (localStorage.getItem('nome') || 'Rodrigo Cezar Silva de Souza').toUpperCase();
      definirValor('nomeTitular', fakeNome);
      definirValor('numeroCartao', '4111 1111 1111 1111');
      definirValor('validade', '12/30');
      definirValor('cvv', '123');
      // Disparar eventos para atualizar preview e detectar bandeira
      const nomeEl = document.getElementById('nomeTitular');
      if (nomeEl) nomeEl.dispatchEvent(new Event('input'));
      const numEl = document.getElementById('numeroCartao');
      if (numEl) numEl.dispatchEvent(new Event('input'));
      const valEl = document.getElementById('validade');
      if (valEl) valEl.dispatchEvent(new Event('input'));
      exibirMensagem('Dados de cartão de teste preenchidos.', 'sucesso');
    });
  }

  if (btnGerarPedidoTeste) {
    btnGerarPedidoTeste.addEventListener("click", () => {
      if (!ambienteLocal && tipoUsuario !== "Administrador") return;
      preencherCheckoutTeste();
      if (pagamentoSelect) pagamentoSelect.value = "pix";
      if (pagamentoSelect) pagamentoSelect.dispatchEvent(new Event("change"));
      gerarPedido(true);
    });
  }

  if (form) {
    form.addEventListener("submit", async event => {
      event.preventDefault();

      const pagamento = pagamentoSelect ? pagamentoSelect.value : "";
      if (!pagamento) {
        exibirMensagem("Escolha uma forma de pagamento.", "erro");
        return;
      }

      // Se PagBank estiver disponível, processar pagamento real primeiro
      if (typeof window.processarPagamentoPagBank === "function") {
        const sucesso = await window.processarPagamentoPagBank(pagamento);
        if (sucesso) {
          gerarPedido(false);
        }
      } else {
        gerarPedido(false);
      }
    });
  }

  function preencherDadosCliente() {
    const nome = localStorage.getItem("nome") || "";
    const email = localStorage.getItem("email") || "";
    if (email && document.getElementById("email")) {
      document.getElementById("email").value = email;
    }
    if (!nome) return;
  }

  function preencherCheckoutTeste() {
    definirValor("rua", "Rua das Ofertas");
    definirValor("bairro", "Centro");
    definirValor("numero", "123");
    definirValor("complemento", "Apto 202");
    definirValor("estado", "RJ");
    definirValor("cep", "20000-000");
    definirValor("telefone", "(21) 98888-7766");
    definirValor("email", localStorage.getItem("email") || "cliente.teste@mixpromocao.com");
    definirValor("cpf", "123.456.789-09");

    if (pagamentoSelect && !pagamentoSelect.value) {
      pagamentoSelect.value = "credito";
      pagamentoSelect.dispatchEvent(new Event("change"));
    }

    // Preencher nome do titular no cartão (preview) e disparar eventos para atualizar visual
    definirValor("nomeTitular", localStorage.getItem("nome") || "CLIENTE TESTE");
    const nomeTitularEl = document.getElementById("nomeTitular");
    if (nomeTitularEl) nomeTitularEl.dispatchEvent(new Event('input'));

    definirValor("numeroCartao", "4111 1111 1111 1111");
    definirValor("validade", "12/30");
    definirValor("cvv", "123");
    // Disparar eventos para atualizar preview e detectar bandeira
    const numCartaoEl = document.getElementById("numeroCartao");
    if (numCartaoEl) numCartaoEl.dispatchEvent(new Event('input'));
    const validadeEl = document.getElementById("validade");
    if (validadeEl) validadeEl.dispatchEvent(new Event('input'));
  }

  function renderizarResumoItens() {
    if (!listaItens) return;

    const itens = carrinho();
    if (!itens.length) {
      listaItens.innerHTML = "<li class='lista-vazia'>Seu carrinho está vazio. Adicione produtos antes de fechar o pedido.</li>";
      atualizarTotalCheckoutLocal();
      return;
    }

    listaItens.innerHTML = itens.map(item => {
      const quantidade = Number(item.qtd || 1);
      const preco = Number(item.preco || 0);
      const imagem = item.imagem || item.imagemPrincipal || _defaultAvatarDataUri;
      return `
        <li class="checkout-resumo-item">
          <img src="${imagem}" alt="${item.nome || "Produto"}">
          <div>
            <strong>${item.nome || "Produto sem nome"}</strong>
            <span>Quantidade: ${quantidade}</span>
            <small>${formatarMoeda(preco * quantidade)}</small>
          </div>
          <span>${formatarMoeda(preco)} cada</span>
        </li>
      `;
    }).join("");

    atualizarTotalCheckoutLocal();
  }

  function atualizarTotalCheckoutLocal() {
    if (!totalResumo) return;

    const subtotal = carrinho().reduce((acc, item) => acc + Number(item.preco || 0) * Number(item.qtd || 1), 0);
    const tipoFrete = localStorage.getItem("tipoFreteSelecionado") || "GRATIS";
    const valorFrete = obterValorFrete(tipoFrete, subtotal);
    totalResumo.textContent = (subtotal + valorFrete).toFixed(2).replace(".", ",");
  }

  function gerarPedido(modoTeste) {
    const itens = carrinho();
    let clienteId = localStorage.getItem("clienteId");
    let tipoUsuario = localStorage.getItem("tipoUsuario");

    if (modoTeste || ambienteLocal) {
      if (!clienteId || tipoUsuario !== "Cliente") {
        clienteId = clienteId || "CLI-TESTE-DEV";
        tipoUsuario = "Cliente";
        localStorage.setItem("clienteId", clienteId);
        localStorage.setItem("tipoUsuario", tipoUsuario);
        if (!localStorage.getItem("nome")) localStorage.setItem("nome", "Rodrigo Cezar");
        if (!localStorage.getItem("email")) localStorage.setItem("email", "rodrigocezarprofissional@gmail.com");
      }
    } else if (tipoUsuario !== "Cliente" || !clienteId) {
      exibirMensagem("Você precisa estar logado como cliente para confirmar o pedido.", "erro");
      return;
    }

    if (!itens.length) {
      exibirMensagem("Seu carrinho está vazio. Adicione produtos antes de confirmar.", "erro");
      return;
    }

    // Expor função global de execução de venda de teste
    window.executarVendaTeste = function(metodo) {
      let clienteId = localStorage.getItem("clienteId");
      if (!clienteId) {
        localStorage.setItem("clienteId", "CLI-TESTE-DEV");
        localStorage.setItem("tipoUsuario", "Cliente");
        localStorage.setItem("nome", localStorage.getItem("nome") || "Rodrigo Cezar");
        localStorage.setItem("email", localStorage.getItem("email") || "rodrigocezarprofissional@gmail.com");
      }

      if (typeof preencherCheckoutTeste === "function") {
        preencherCheckoutTeste();
      }

      if (pagamentoSelect) {
        pagamentoSelect.value = metodo || "pix";
        pagamentoSelect.dispatchEvent(new Event("change"));
      }

      gerarPedido(true);
    };

    if (!form.reportValidity()) {
      exibirMensagem("Preencha os campos obrigatórios do checkout.", "erro");
      return;
    }

    const pagamento = pagamentoSelect ? pagamentoSelect.value : "";
    if (!pagamento) {
      exibirMensagem("Escolha uma forma de pagamento.", "erro");
      return;
    }

    const subtotal = itens.reduce((acc, item) => acc + Number(item.preco || 0) * Number(item.qtd || 1), 0);
    let tipoFrete = localStorage.getItem("tipoFreteSelecionado") || "GRATIS";
    const valorFrete = obterValorFrete(tipoFrete, subtotal);
    if (valorFrete === 0) tipoFrete = "GRATIS";
    const pedido = {
      id: `PED-${Date.now()}`,
      clienteId,
      criadoEm: new Date().toISOString(),
      status: modoTeste ? "Pedido de teste" : "Confirmado",
      teste: !!modoTeste,
      formaPagamento: obterDescricaoPagamento(pagamento),
      pagamentoCodigo: pagamento,
      frete: {
        tipo: tipoFrete,
        valor: valorFrete
      },
      cliente: {
        nome: `${localStorage.getItem("nome") || ""} ${localStorage.getItem("sobrenome") || ""}`.trim(),
        email: valorCampo("email"),
        telefone: valorCampo("telefone"),
        cpf: valorCampo("cpf").replace(/\D/g, ""),
        endereco: {
          rua: valorCampo("rua"),
          bairro: valorCampo("bairro"),
          numero: valorCampo("numero"),
          complemento: valorCampo("complemento"),
          estado: valorCampo("estado")
        }
      },
      itens: itens.map(item => ({
        id: item.id || null,
        nome: item.nome || "Produto",
        descricao: item.descricao || "Sem descrição cadastrada.",
        imagem: item.imagem || item.imagemPrincipal || _defaultAvatarDataUri,
        quantidade: Number(item.qtd || 1),
        precoUnitario: Number(item.preco || 0),
        subtotal: Number(item.preco || 0) * Number(item.qtd || 1)
      })),
      total: subtotal + valorFrete,
      subtotal
    };

    // Tenta enviar para o backend (se disponível), senão salva localmente
    (async () => {
      try {
        const apiBase = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
          ? `${window.location.protocol}//${window.location.hostname}:3000`
          : window.location.origin;
        const resp = await fetch(`${apiBase}/api/pedidos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pedido)
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data.sucesso && data.pedido) {
            // usar id do banco quando disponível
            pedido.id = data.pedido.id;
          }
        } else {
          console.warn('Backend /api/pedidos retornou não-ok, salvando localmente');
          const pedidos = JSON.parse(localStorage.getItem(chavePedidos)) || [];
          pedidos.unshift(pedido);
          localStorage.setItem(chavePedidos, JSON.stringify(pedidos));
        }
      } catch (e) {
        // fallback local
        const pedidos = JSON.parse(localStorage.getItem(chavePedidos)) || [];
        pedidos.unshift(pedido);
        localStorage.setItem(chavePedidos, JSON.stringify(pedidos));
      }
    })();

    // Dispara o envio do e-mail automático personalizado para o cliente com botão de perfil
    try {
      enviarEmailConfirmacaoPedidoCliente(pedido);
    } catch (e) {
      console.warn("Aviso ao enviar e-mail de confirmação do pedido:", e);
    }

    localStorage.removeItem("carrinho");
    localStorage.removeItem("tipoFreteSelecionado");
    window.dispatchEvent(new StorageEvent("storage", { key: "carrinho" }));

    renderizarResumoItens();
    atualizarTotalCheckoutLocal();
    exibirMensagem(`Pedido ${modoTeste ? "de teste" : "confirmado"} com sucesso!`, "sucesso");
    form.reset();
    if (pagamentoSelect) pagamentoSelect.dispatchEvent(new Event("change"));

    // Exibe o Popup Modal de Sucesso com informação de e-mail, rastreamento e Nota Fiscal
    exibirModalSucessoCompra(pedido);
  }

  function enviarEmailConfirmacaoPedidoCliente(pedido) {
    if (!pedido) return;

    const clienteNome = (pedido.cliente && pedido.cliente.nome) || localStorage.getItem("nome") || "Cliente";
    const clienteEmail = (pedido.cliente && pedido.cliente.email) || localStorage.getItem("email") || "cliente@email.com";
    const isHtmlDir = window.location.pathname.includes('/html/');
    const baseDir = isHtmlDir ? './' : './html/';
    
    // Link direto para o login de cliente com redirecionamento ao perfil e id do pedido
    const linkBotao = `${baseDir}login-cliente.html?redirect=meu-perfil.html&pedidoId=${encodeURIComponent(pedido.id || '')}`;

    const dataObj = pedido.criadoEm ? new Date(pedido.criadoEm) : new Date();
    const dataFormatada = dataObj.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

    const fmtMoeda = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

    const itensHtml = (pedido.itens || []).map(item => `
      <tr style="border-bottom: 1px solid #f1f5f9;">
        <td style="padding: 12px; display: flex; align-items: center; gap: 12px;">
          <img src="${item.imagem}" alt="${item.nome}" style="width: 48px; height: 48px; object-fit: cover; border-radius: 8px; border: 1px solid #e2e8f0;">
          <div>
            <strong style="color: #1e293b; font-size: 14px;">${item.nome}</strong><br>
            <small style="color: #64748b;">${fmtMoeda(item.precoUnitario)} cada</small>
          </div>
        </td>
        <td style="padding: 12px; text-align: center; color: #334155; font-weight: 600;">
          ${item.quantidade}x
        </td>
        <td style="padding: 12px; text-align: right; color: #1e293b; font-weight: 700;">
          ${fmtMoeda(item.subtotal)}
        </td>
      </tr>
    `).join('');

    const end = (pedido.cliente && pedido.cliente.endereco) || {};
    const enderecoFormatado = [end.rua, end.numero ? `nº ${end.numero}` : '', end.bairro, end.estado].filter(Boolean).join(', ');

    const htmlMensagem = `
      <div style="font-family: 'Segoe UI', Helvetica, Arial, sans-serif; max-width: 620px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.08);">
        <!-- Cabeçalho Vendedor -->
        <div style="background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
          <div style="display: inline-block; background-color: rgba(255,255,255,0.2); width: 56px; height: 56px; line-height: 56px; border-radius: 50%; font-size: 28px; margin-bottom: 10px;">🛍️</div>
          <h1 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: 0.5px; color: #ffffff;">MIX-PROMOÇÃO</h1>
          <p style="margin: 6px 0 0 0; font-size: 14px; opacity: 0.95; color: #e0e7ff;">Confirmação Oficial do Seu Pedido</p>
        </div>

        <!-- Conteúdo Principal -->
        <div style="padding: 28px 24px; color: #334155; line-height: 1.6;">
          <h2 style="color: #1e293b; font-size: 19px; margin-top: 0; margin-bottom: 10px;">
            Olá, <strong style="color: #2563eb;">${clienteNome}</strong>! 🎉
          </h2>
          <p style="margin-top: 0; margin-bottom: 22px; font-size: 14px; color: #475569;">
            Seu pedido <strong style="color: #1e293b;">#${pedido.id}</strong> foi recebido com sucesso e já está sendo preparado por nossa equipe! Acompanhe os detalhes abaixo:
          </p>

          <!-- Quadro de Resumo Rápido -->
          <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 18px; margin-bottom: 24px;">
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <tr>
                <td style="padding: 5px 0; color: #64748b; font-weight: 600;">Código do Pedido:</td>
                <td style="padding: 5px 0; color: #0f172a; font-weight: 700; text-align: right;">#${pedido.id}</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; color: #64748b; font-weight: 600;">Data da Compra:</td>
                <td style="padding: 5px 0; color: #0f172a; font-weight: 600; text-align: right;">${dataFormatada}</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; color: #64748b; font-weight: 600;">Forma de Pagamento:</td>
                <td style="padding: 5px 0; color: #0f172a; font-weight: 600; text-align: right;">${pedido.formaPagamento || 'PIX'}</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; color: #64748b; font-weight: 600;">Status do Pagamento:</td>
                <td style="padding: 5px 0; text-align: right;"><span style="background-color: #dcfce7; color: #166534; font-weight: 700; padding: 3px 10px; border-radius: 12px; font-size: 11px;">✅ Aprovado</span></td>
              </tr>
              ${enderecoFormatado ? `
              <tr>
                <td style="padding: 5px 0; color: #64748b; font-weight: 600;">Endereço de Entrega:</td>
                <td style="padding: 5px 0; color: #0f172a; text-align: right;">${enderecoFormatado}</td>
              </tr>` : ''}
            </table>
          </div>

          <!-- Tabela de Produtos -->
          <h3 style="color: #1e293b; font-size: 16px; margin-bottom: 12px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px;">
            📦 Produtos Comprados
          </h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px;">
            <thead>
              <tr style="background-color: #f1f5f9; text-align: left; color: #475569;">
                <th style="padding: 10px; border-radius: 6px 0 0 6px;">Produto</th>
                <th style="padding: 10px; text-align: center;">Qtd</th>
                <th style="padding: 10px; text-align: right; border-radius: 0 6px 6px 0;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${itensHtml}
            </tbody>
          </table>

          <!-- Resumo de Valores -->
          <div style="background-color: #eff6ff; border-left: 4px solid #2563eb; border-radius: 8px; padding: 16px 20px; margin-bottom: 28px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px; color: #475569;">
              <span>Subtotal dos Produtos:</span>
              <span>${fmtMoeda(pedido.subtotal)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; color: #475569;">
              <span>Frete (${pedido.frete ? pedido.frete.tipo : 'Padrão'}):</span>
              <span>${(pedido.frete && pedido.frete.valor > 0) ? fmtMoeda(pedido.frete.valor) : '<strong style="color:#166534;">GRÁTIS</strong>'}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 17px; font-weight: 800; color: #1e1b4b; border-top: 1px dashed #bfdbfe; padding-top: 8px;">
              <span>Total Pago:</span>
              <span style="color: #2563eb;">${fmtMoeda(pedido.total)}</span>
            </div>
          </div>

          <!-- BOTÃO PERSONALIZADO DO CLIENTE -->
          <div style="text-align: center; margin: 32px 0 20px 0;">
            <a href="${linkBotao}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: #ffffff; text-decoration: none; font-size: 15px; font-weight: 700; padding: 14px 30px; border-radius: 30px; box-shadow: 0 4px 14px rgba(37, 99, 235, 0.4); transition: all 0.3s ease;">
              👤 Ver Detalhes do Pedido & Entrar no Perfil
            </a>
            <p style="margin-top: 12px; font-size: 12px; color: #94a3b8;">
              Clique no botão acima para entrar em sua conta de cliente e visualizar todos os detalhes do seu pedido em tempo real.
            </p>
          </div>
        </div>

        <!-- Rodapé do E-mail -->
        <div style="background-color: #f8fafc; padding: 18px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8;">
          <p style="margin: 0; font-weight: 600; color: #64748b;">Equipe MIX-PROMOÇÃO</p>
          <p style="margin: 4px 0 0 0;">Mensagem automática de confirmação de compra.</p>
        </div>
      </div>
    `;

    // 1. Salvar no mix_gmail_database para o leitor de e-mail (MIX Mail / email.html)
    try {
      const gdb = JSON.parse(localStorage.getItem("mix_gmail_database") || "[]");
      const novoEmail = {
        id: Date.now(),
        remetente: "MIX-PROMOÇÃO Vendas",
        emailRemetente: "vendas@mixpromocao.com.br",
        assunto: `🎉 Confirmação do Pedido #${pedido.id} — MIX-PROMOÇÃO`,
        preview: `Olá ${clienteNome}! Seu pedido #${pedido.id} de ${fmtMoeda(pedido.total)} foi confirmado com sucesso. Clique para ver os detalhes.`,
        mensagem: htmlMensagem,
        isHtml: true,
        data: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
        categoria: "principal",
        lido: false,
        estrelado: true,
        tipo: "pedido"
      };
      gdb.unshift(novoEmail);
      localStorage.setItem("mix_gmail_database", JSON.stringify(gdb));
    } catch (e) {
      console.warn("Erro ao salvar no mix_gmail_database:", e);
    }

    // 2. Registra no histórico de e-mails enviados
    try {
      const enviados = JSON.parse(localStorage.getItem("mix_emails_enviados") || "[]");
      enviados.push({
        id: Date.now(),
        destinatario: clienteEmail,
        assunto: `🎉 Confirmação do Pedido #${pedido.id} — MIX-PROMOÇÃO`,
        mensagem: htmlMensagem,
        data: new Date().toLocaleString("pt-BR"),
        status: "enviado"
      });
      localStorage.setItem("mix_emails_enviados", JSON.stringify(enviados));
    } catch (e) {}

    // 3. Tenta enviar via backend se ativo
    (async () => {
      try {
        const apiBase = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
          ? `${window.location.protocol}//${window.location.hostname}:3000`
          : window.location.origin;

        await fetch(`${apiBase}/api/enviar-email-pedido`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pedido)
        }).catch(() => {});

        await fetch(`${apiBase}/api/enviar-email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            destinatario: clienteEmail,
            assunto: `🎉 Confirmação do Pedido #${pedido.id} — MIX-PROMOÇÃO`,
            html: htmlMensagem
          })
        }).catch(() => {});
      } catch (e) {}
    })();
  }

  function exibirModalSucessoCompra(pedido) {
    const modal = document.getElementById("modalCompraSucesso");
    const elId = document.getElementById("modalPedidoId");
    const elForma = document.getElementById("modalFormaPagamento");
    const elTotal = document.getElementById("modalValorTotal");

    if (elId) elId.textContent = `#${pedido.id || "PED-0000"}`;
    if (elForma) elForma.textContent = pedido.formaPagamento || "PIX / Cartão";
    if (elTotal) elTotal.textContent = formatarMoeda(pedido.total || 0);

    if (modal) {
      modal.style.display = "flex";
    }
  }

  function obterDescricaoPagamento(codigo) {
    const mapa = {
      credito: "Cartão de Crédito",
      debito: "Cartão de Débito",
      pix: "PIX",
      boleto: "Boleto Bancário"
    };
    return mapa[codigo] || "Pagamento não informado";
  }

  function obterValorFrete(tipoFrete, subtotal) {
    if (subtotal >= 100 || !tipoFrete || tipoFrete === "GRATIS" || tipoFrete === "-") return 0;
    const valor = parseFloat(localStorage.getItem('valorFreteSelecionado'));
    return (!isNaN(valor) && valor > 0) ? valor : 0;
  }

  function formatarMoeda(valor) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor || 0);
  }

  function valorCampo(id) {
    const campo = document.getElementById(id);
    return campo ? campo.value.trim() : "";
  }

  function definirValor(id, valor) {
    const campo = document.getElementById(id);
    if (campo) campo.value = valor;
  }

  function exibirMensagem(texto, tipo) {
    if (!mensagem) return;
    mensagem.textContent = texto;
    mensagem.className = `checkout-mensagem show ${tipo}`;
  }
});

