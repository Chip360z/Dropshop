/**
 * APPLICATION JS - MIX MAIL (ESTILO GOOGLE GMAIL) - 2026
 * Gerencia a caixa de entrada, leitura de e-mails, filtros por abas, busca em tempo real,
 * alteração de estrelas/lidos, janela flutuante "Escrever", envio de mensagens com IA,
 * gerenciamento de SPAM & Lixeira com avisos de segurança, esvaziamento em massa e ações em lote estilo Gmail.
 */

(function () {
  "use strict";

  // E-mails iniciais pré-carregados (Caixa de Entrada, Promoções, Atualizações, Spam e Lixeira)
  const EMAILS_INICIAIS = [
    {
      id: 101,
      remetente: "Rodrigo Cezar",
      emailRemetente: "rodrigo.cezar2026@gmail.com",
      assunto: "Confirmação do Pedido #MIX-1049 — Smartwatch Xiaomi",
      preview: "Olá! Realizei o pagamento via PIX do meu pedido #MIX-1049. Gostaria de confirmar se o pagamento já foi aprovado...",
      mensagem: "Olá Equipe MIX-PROMOÇÃO,\n\nRealizei o pagamento via PIX do meu pedido #MIX-1049 (Smartwatch Xiaomi Amazfit) no valor de R$ 249,90.\n\nGostaria de confirmar se a transação foi aprovada e qual o prazo estimado para envio do código de rastreamento.\n\nMuito obrigado!\nRodrigo Cezar",
      data: "21 de set.",
      categoria: "principal",
      lido: false,
      estrelado: true,
      tipo: "pedido"
    },
    {
      id: 102,
      remetente: "Ana Paula Silva",
      emailRemetente: "anapaula.silva@gmail.com",
      assunto: "Dúvida sobre Frete Grátis e Prazo de Entrega para SP",
      preview: "Boa tarde! Gostaria de saber se o frete grátis se aplica para o CEP 01310-100 na compra do Teclado Gamer...",
      mensagem: "Boa tarde suporte,\n\nEstou interessada em comprar o Teclado Mecânico Gamer RGB + Mouse Pad na loja de vocês.\n\nComo o valor é R$ 149,90, o Frete Grátis já é aplicado automaticamente para São Paulo (CEP 01310-100)?\n\nNo aguardo,\nAna Paula Silva",
      data: "20 de set.",
      categoria: "principal",
      lido: false,
      estrelado: false,
      tipo: "suporte"
    },
    {
      id: 103,
      remetente: "SCPC — Aviso de Registro",
      emailRemetente: "notificacoes@scpc-oficial.com.br",
      assunto: "Atualização importante sobre seu cadastro de cliente",
      preview: "Comunicado oficial de atualização cadastral e validação de segurança da sua conta comercial...",
      mensagem: "Prezado Administrador,\n\nComunicamos que seu cadastro de e-commerce foi validado com sucesso e encontra-se com selo de verificação ativado.\n\nQualidade garantida com proteção SSL 256-BIT.",
      data: "19 de set.",
      categoria: "atualizacoes",
      lido: true,
      estrelado: false,
      tipo: "novo"
    },
    {
      id: 104,
      remetente: "Carlos Eduardo",
      emailRemetente: "carlos.eduardo@hotmail.com",
      assunto: "Solicitação de Troca de Tamanho — Tênis Esportivo",
      preview: "Olá! Recebi o tênis esportivo ontem, porém ficou um pouco apertado. Como faço para solicitar a troca pelo tamanho 42?",
      mensagem: "Olá equipe de pós-venda,\n\nRecebi minha compra ontem e o produto é lindo! Porém, o número 41 ficou um pouco justo nos pés.\n\nGostaria de saber como funciona o procedimento para efetuar a troca pelo número 42.\n\nObrigado,\nCarlos Eduardo",
      data: "18 de set.",
      categoria: "principal",
      lido: true,
      estrelado: false,
      tipo: "suporte"
    },
    {
      id: 105,
      remetente: "Mariana Costa",
      emailRemetente: "mariana.costa@outlook.com",
      assunto: "Cupom de Desconto de Boas-Vindas",
      preview: "Oi pessoal! Acabei de me cadastrar no site e gostaria de saber se há algum cupom de desconto para a primeira compra...",
      mensagem: "Oi equipe MIX-PROMOÇÃO!\n\nMe cadastrei hoje na loja de vocês e amei os produtos de Casa & Decoração!\n\nExiste algum cupom de boas-vindas ativo no momento para eu usar na minha primeira compra?\n\nBeijos,\nMariana Costa",
      data: "17 de set.",
      categoria: "promocoes",
      lido: true,
      estrelado: true,
      tipo: "novo"
    },
    {
      id: 106,
      remetente: "Prêmios PIX 2026",
      emailRemetente: "sorteios@pix2026-premiado.com",
      assunto: "⚠️ VOCÊ RECEBEU UM PIX DE R$ 5.000,00! CLIQUE PARA RESGATAR",
      preview: "Parabéns! Sua chave PIX foi contemplada na promoção nacional de fim de ano. Resgate imediato...",
      mensagem: "PREZADO CLIENTE,\n\nVOCÊ FOI CONTEMPLADO COM O PRÊMIO PIX DE R$ 5.000,00!\n\nPara liberar o crédito imediato em sua conta bancária, confirme seus dados no link abaixo:\n\nhttp://resgatar-pix-premiado-agora.com.br\n\nAtenção: O prazo de expiração é de 24 horas.",
      data: "21 de set.",
      categoria: "spam",
      lido: false,
      estrelado: false,
      tipo: "spam"
    },
    {
      id: 107,
      remetente: "Notificação Banco Central",
      emailRemetente: "alerta-seguranca@bacen-notificacao.com",
      assunto: "Alerta Urgente: Bloqueio de chave PIX por irregularidade",
      preview: "Prezado correntista, detectamos uma inconsistência no seu cadastro do Banco Central...",
      mensagem: "Prezado Cliente,\n\nDetectamos uma inconsistência cadastral na sua chave PIX principal.\n\nPara evitar o bloqueio temporário das suas movimentações financeiras, faça a recertificação de segurança imediatamente.\n\nAtenciosamente,\nCentral de Segurança Bancária",
      data: "20 de set.",
      categoria: "spam",
      lido: false,
      estrelado: false,
      tipo: "spam"
    },
    {
      id: 108,
      remetente: "Marketing Digital VIP",
      emailRemetente: "contato@robo-vendas-fast.net",
      assunto: "Aumente suas vendas em 500% com o robô de PIX automático!",
      preview: "Descubra o segredo dos maiores e-commerces para vender no automático sem gastar com anúncios...",
      mensagem: "Olá Empreendedor,\n\nQuer dobrar suas vendas na loja virtual ainda esta semana?\n\nConheça a ferramenta oficial de automação de PIX e vendas automáticas por WhatsApp.\n\nDemonstração gratuita disponível!",
      data: "18 de set.",
      categoria: "spam",
      lido: true,
      estrelado: false,
      tipo: "spam"
    },
    {
      id: 109,
      remetente: "Newsletter Ofertas Antigas",
      emailRemetente: "news@ofertas-antigas.com.br",
      assunto: "Promoção Expirada — Cupom 10% OFF da Semana Passada",
      preview: "Confira o resumo das ofertas da semana passada...",
      mensagem: "Esta promoção expirou em 15 de setembro de 2026.",
      data: "15 de set.",
      categoria: "lixeira",
      lido: true,
      estrelado: false,
      tipo: "lixeira"
    }
  ];

  let emailsLista = [];
  let filtroPasta = "entrada"; // entrada, estrelados, adiados, enviados, rascunhos, compras, importante, programados, todos, spam, lixeira
  let filtroCategoria = "principal"; // principal, promocoes, atualizacoes
  let emailSelecionado = null;

  // Carrega e-mails salvos no localStorage + mensagens enviadas
  function carregarEmails() {
    let armazenados = [];
    try {
      armazenados = JSON.parse(localStorage.getItem("mix_gmail_database") || "[]");
    } catch (e) {}

    if (!armazenados || !armazenados.length) {
      emailsLista = [...EMAILS_INICIAIS];
      salvarNoLocalStorage();
    } else {
      emailsLista = armazenados;
    }

    // Carrega envios feitos pelo formulário
    try {
      const enviosLocais = JSON.parse(localStorage.getItem("mix_emails_enviados") || "[]");
      enviosLocais.forEach((env) => {
        if (!emailsLista.some((e) => e.id === env.id)) {
          emailsLista.unshift({
            id: env.id || Date.now(),
            remetente: "Eu (MIX-PROMOÇÃO)",
            emailRemetente: env.destinatario,
            assunto: env.assunto,
            preview: env.mensagem.substring(0, 90) + "...",
            mensagem: env.mensagem,
            data: env.data || "Hoje",
            categoria: "principal",
            lido: true,
            estrelado: false,
            tipo: "enviado",
            enviadoPorMim: true
          });
        }
      });
    } catch (e) {}

    atualizarBadgesSidebar();
  }

  function salvarNoLocalStorage() {
    try {
      localStorage.setItem("mix_gmail_database", JSON.stringify(emailsLista));
    } catch (e) {}
  }

  // Atualiza os números nos badges da sidebar
  function atualizarBadgesSidebar() {
    const unreadInbox = emailsLista.filter((e) => !e.enviadoPorMim && !e.lido && e.categoria !== "spam" && e.categoria !== "lixeira").length;
    const totalEnviados = emailsLista.filter((e) => e.enviadoPorMim).length;
    const totalEstrelados = emailsLista.filter((e) => e.estrelado && e.categoria !== "lixeira").length;
    const totalSpam = emailsLista.filter((e) => e.categoria === "spam").length;
    const totalLixeira = emailsLista.filter((e) => e.categoria === "lixeira").length;

    const bEntrada = document.getElementById("badgeInbox");
    const bEstrelados = document.getElementById("badgeStarred");
    const bEnviados = document.getElementById("badgeSent");
    const bSpam = document.getElementById("badgeSpam");
    const bTrash = document.getElementById("badgeTrash");

    if (bEntrada) bEntrada.textContent = unreadInbox > 0 ? unreadInbox : "";
    if (bEstrelados) bEstrelados.textContent = totalEstrelados > 0 ? totalEstrelados : "";
    if (bEnviados) bEnviados.textContent = totalEnviados > 0 ? totalEnviados : "";
    if (bSpam) bSpam.textContent = totalSpam > 0 ? totalSpam : "";
    if (bTrash) bTrash.textContent = totalLixeira > 0 ? totalLixeira : "";
  }

  // Atualiza toolbar de seleção em massa
  function atualizarEstadoSelecaoToolbar() {
    const allRowChecks = Array.from(document.querySelectorAll(".row-select"));
    const checkedChecks = allRowChecks.filter((c) => c.checked);
    const masterCheck = document.getElementById("selectAllCheckbox");
    const batchGroup = document.getElementById("batchActionsGroup");
    const refreshBtn = document.getElementById("btnDefaultRefresh");

    if (checkedChecks.length > 0) {
      if (batchGroup) batchGroup.style.display = "flex";
      if (refreshBtn) refreshBtn.style.display = "none";
    } else {
      if (batchGroup) batchGroup.style.display = "none";
      if (refreshBtn) refreshBtn.style.display = "inline-flex";
    }

    if (masterCheck) {
      if (checkedChecks.length === 0) {
        masterCheck.checked = false;
        masterCheck.indeterminate = false;
      } else if (checkedChecks.length === allRowChecks.length && allRowChecks.length > 0) {
        masterCheck.checked = true;
        masterCheck.indeterminate = false;
      } else {
        masterCheck.checked = false;
        masterCheck.indeterminate = true;
      }
    }
  }

  // Renderiza a lista de e-mails de acordo com a pasta e filtros ativos
  function renderizarListaEmails(buscaTermo = "") {
    const feed = document.getElementById("emailFeedList");
    const readerView = document.getElementById("emailReaderView");
    const paginateText = document.getElementById("toolbarPaginateText");

    if (!feed) return;

    if (readerView) readerView.style.display = "none";
    feed.style.display = "block";
    feed.innerHTML = "";

    const termo = buscaTermo.toLowerCase().trim();

    // Filtra e-mails de acordo com a pasta atual da sidebar
    const filtrados = emailsLista.filter((item) => {
      if (termo) {
        const matchSearch =
          item.remetente.toLowerCase().includes(termo) ||
          item.emailRemetente.toLowerCase().includes(termo) ||
          item.assunto.toLowerCase().includes(termo) ||
          item.mensagem.toLowerCase().includes(termo);
        if (!matchSearch) return false;
      }

      if (filtroPasta === "entrada") return !item.enviadoPorMim && item.categoria !== "spam" && item.categoria !== "lixeira";
      if (filtroPasta === "enviados") return item.enviadoPorMim && item.categoria !== "lixeira";
      if (filtroPasta === "estrelados") return item.estrelado && item.categoria !== "lixeira";
      if (filtroPasta === "compras") return item.tipo === "pedido" && item.categoria !== "lixeira";
      if (filtroPasta === "spam") return item.categoria === "spam";
      if (filtroPasta === "lixeira") return item.categoria === "lixeira";
      if (filtroPasta === "todos") return item.categoria !== "lixeira";

      return true;
    });

    // Filtro por abas de categoria (apenas na caixa de entrada)
    let finais = filtrados;
    if (filtroPasta === "entrada" && !termo) {
      finais = filtrados.filter((e) => e.categoria === filtroCategoria);
    }

    if (paginateText) {
      paginateText.textContent = finais.length > 0 ? `1-${finais.length} de ${emailsLista.length}` : "0 de 0";
    }

    // Adiciona Banner Informativo de Esvaziar SPAM ou LIXEIRA
    if (filtroPasta === "spam") {
      const spamBanner = document.createElement("div");
      spamBanner.className = "folder-info-banner spam-banner";
      spamBanner.innerHTML = `
        <span><i class="fa-solid fa-circle-exclamation"></i> Mensagens na pasta Spam há mais de 30 dias são excluídas automaticamente.</span>
        <button type="button" class="btn-empty-folder" id="btnEmptySpamNow">Esvaziar Spam agora</button>
      `;
      feed.appendChild(spamBanner);
    } else if (filtroPasta === "lixeira") {
      const trashBanner = document.createElement("div");
      trashBanner.className = "folder-info-banner trash-banner";
      trashBanner.innerHTML = `
        <span><i class="fa-solid fa-trash-can"></i> As mensagens na Lixeira há mais de 30 dias serão excluídas automaticamente.</span>
        <button type="button" class="btn-empty-folder" id="btnEmptyTrashNow">Esvaziar Lixeira agora</button>
      `;
      feed.appendChild(trashBanner);
    }

    if (!finais.length) {
      const emptyBox = document.createElement("div");
      emptyBox.style.textAlign = "center";
      emptyBox.style.padding = "60px 20px";
      emptyBox.style.color = "#5e5e5e";

      let icone = "fa-inbox";
      let titulo = "Nenhum e-mail encontrado";
      let desc = "Sua caixa nesta pasta está completamente em dia!";

      if (filtroPasta === "spam") {
        icone = "fa-shield-halved";
        titulo = "Nenhuma mensagem no Spam";
        desc = "Que ótimo! Você não tem nenhuma mensagem indesejada ou suspeita no momento.";
      } else if (filtroPasta === "lixeira") {
        icone = "fa-trash-can";
        titulo = "A Lixeira está vazia";
        desc = "Nenhum e-mail excluído na sua lixeira.";
      }

      emptyBox.innerHTML = `
        <i class="fa-solid ${icone}" style="font-size:3rem; color:#0b57d0; margin-bottom:16px;"></i>
        <h3 style="font-size:1.2rem; font-weight:700; color:#1f1f1f; margin-bottom:6px;">${titulo}</h3>
        <p style="font-size:0.9rem;">${desc}</p>
      `;
      feed.appendChild(emptyBox);
      atualizarEstadoSelecaoToolbar();
      vincularEventosEsvaziarPasta();
      return;
    }

    finais.forEach((item) => {
      const row = document.createElement("div");
      row.className = `email-row ${item.lido ? "read" : "unread"}`;
      row.dataset.id = item.id;

      let badgeTag = "";
      if (item.categoria === "spam") badgeTag = `<span class="email-badge-tag suporte" style="background:#fee2e2; color:#dc2626;">SPAM</span>`;
      else if (item.tipo === "pedido") badgeTag = `<span class="email-badge-tag pedido">Pedido</span>`;
      else if (item.tipo === "suporte") badgeTag = `<span class="email-badge-tag suporte">SAC</span>`;
      else if (!item.lido) badgeTag = `<span class="email-badge-tag novo">Novo</span>`;

      row.innerHTML = `
        <div class="email-row-controls">
          <input type="checkbox" class="toolbar-checkbox row-select" onclick="event.stopPropagation();">
          <i class="fa-star icon-star ${item.estrelado ? "fa-solid starred" : "fa-regular"}" data-id="${item.id}" title="Com estrela"></i>
        </div>
        <div class="email-sender">${escaparHtml(item.remetente)}</div>
        <div class="email-snippet-wrap">
          ${badgeTag}
          <span class="email-subject">${escaparHtml(item.assunto)}</span>
          <span class="email-preview">— ${escaparHtml(item.preview)}</span>
        </div>
        <div class="email-date">${item.data}</div>
      `;

      row.addEventListener("click", () => abrirLeituraEmail(item.id));

      const rowCheck = row.querySelector(".row-select");
      if (rowCheck) {
        rowCheck.addEventListener("change", (e) => {
          e.stopPropagation();
          atualizarEstadoSelecaoToolbar();
        });
      }

      feed.appendChild(row);
    });

    atualizarEstadoSelecaoToolbar();
    atualizarBadgesSidebar();
    vincularEventosEsvaziarPasta();
  }

  // Eventos de Esvaziar Pasta Spam / Lixeira
  function vincularEventosEsvaziarPasta() {
    const btnEmptySpam = document.getElementById("btnEmptySpamNow");
    if (btnEmptySpam) {
      btnEmptySpam.addEventListener("click", (e) => {
        e.stopPropagation();
        if (confirm("Tem certeza que deseja excluir permanentemente todos os e-mails da pasta Spam?")) {
          emailsLista = emailsLista.filter((item) => item.categoria !== "spam");
          salvarNoLocalStorage();
          renderizarListaEmails();
          mostrarToastGmail("Todos os e-mails da pasta Spam foram excluídos.");
        }
      });
    }

    const btnEmptyTrash = document.getElementById("btnEmptyTrashNow");
    if (btnEmptyTrash) {
      btnEmptyTrash.addEventListener("click", (e) => {
        e.stopPropagation();
        if (confirm("Tem certeza que deseja esvaziar a Lixeira? Todos os e-mails serão excluídos permanentemente.")) {
          emailsLista = emailsLista.filter((item) => item.categoria !== "lixeira");
          salvarNoLocalStorage();
          renderizarListaEmails();
          mostrarToastGmail("A Lixeira foi esvaziada com sucesso.");
        }
      });
    }
  }

  // Abre a visualização detalhada do e-mail com avisos de Spam e Lixeira no estilo Gmail
  function abrirLeituraEmail(emailId) {
    const emailObj = emailsLista.find((e) => e.id === Number(emailId));
    if (!emailObj) return;

    // Se for um rascunho, abre no compositor flutuante
    if (emailObj.tipo === "rascunho") {
      const composeWin = document.getElementById("gmailComposeWindow");
      if (composeWin) {
        composeWin.style.display = "flex";
        composeWin.classList.remove("minimized");
        if (document.getElementById("composePara")) document.getElementById("composePara").value = emailObj.emailRemetente || "";
        if (document.getElementById("composeAssunto")) document.getElementById("composeAssunto").value = emailObj.assunto || "";
        if (document.getElementById("composeBody")) document.getElementById("composeBody").value = emailObj.mensagem || "";
      }
      return;
    }

    emailSelecionado = emailObj;
    emailObj.lido = true;
    salvarNoLocalStorage();

    const feed = document.getElementById("emailFeedList");
    const readerView = document.getElementById("emailReaderView");
    const categoryTabs = document.querySelector(".email-category-tabs");

    if (feed) feed.style.display = "none";
    if (categoryTabs) categoryTabs.style.display = "none";

    // Card de Aviso de Segurança de SPAM ou LIXEIRA
    let warningBannerHtml = "";
    if (emailObj.categoria === "spam") {
      warningBannerHtml = `
        <div class="reader-warning-card spam-card">
          <div class="warning-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
          <div class="warning-content">
            <strong>Por que esta mensagem está na pasta Spam?</strong>
            <p>Ela é semelhante a mensagens que foram identificadas como spam por nossos filtros de segurança ou contêm links suspeitos.</p>
            <div class="warning-actions">
              <button type="button" class="btn-warning-action primary" id="btnNotSpamReader">Não é spam</button>
              <button type="button" class="btn-warning-action secondary" id="btnDeleteForeverReader">Excluir definitivamente</button>
            </div>
          </div>
        </div>
      `;
    } else if (emailObj.categoria === "lixeira") {
      warningBannerHtml = `
        <div class="reader-warning-card trash-card">
          <div class="warning-icon"><i class="fa-solid fa-trash-can"></i></div>
          <div class="warning-content">
            <strong>Esta mensagem está na Lixeira.</strong>
            <p>Ela será excluída permanentemente após 30 dias na lixeira.</p>
            <div class="warning-actions">
              <button type="button" class="btn-warning-action primary" id="btnRestoreInboxReader">Restaurar para a Caixa de entrada</button>
              <button type="button" class="btn-warning-action secondary" id="btnDeleteForeverReader">Excluir definitivamente</button>
            </div>
          </div>
        </div>
      `;
    }

    if (readerView) {
      readerView.style.display = "flex";
      readerView.innerHTML = `
        <div class="reader-header-actions">
          <button type="button" class="btn-voltar-lista" id="btnVoltarLista">
            <i class="fa-solid fa-arrow-left"></i> Voltar para a Lista
          </button>
          <div style="margin-left:auto; display:flex; gap:12px;">
            ${
              emailObj.categoria === "spam"
                ? `<button type="button" class="toolbar-btn" id="btnHeaderNotSpam" title="Não é spam"><i class="fa-solid fa-inbox"></i></button>`
                : `<button type="button" class="toolbar-btn" id="btnHeaderReportSpam" title="Denunciar spam"><i class="fa-solid fa-circle-exclamation"></i></button>`
            }
            <button type="button" class="toolbar-btn" id="btnExcluirEmail" title="Mover para a Lixeira"><i class="fa-regular fa-trash-can"></i></button>
            <button type="button" class="toolbar-btn" id="btnMarcarNaoLido" title="Marcar como não lido"><i class="fa-regular fa-envelope"></i></button>
          </div>
        </div>

        ${warningBannerHtml}

        <h2 class="reader-subject">${escaparHtml(emailObj.assunto)}</h2>

        <div class="reader-sender-card">
          <div class="sender-info-left">
            <div class="sender-avatar-circle">${escaparHtml(emailObj.remetente.charAt(0).toUpperCase())}</div>
            <div class="sender-meta">
              <h4>${escaparHtml(emailObj.remetente)} <span style="font-size:0.82rem; font-weight:400; color:#64748b;">&lt;${escaparHtml(emailObj.emailRemetente)}&gt;</span></h4>
              <p>para mim (MIX-PROMOÇÃO Suporte)</p>
            </div>
          </div>
          <div class="reader-date">${emailObj.data}</div>
        </div>

        <div class="reader-body-content">
          ${(emailObj.isHtml || (emailObj.mensagem && emailObj.mensagem.trim().startsWith('<div'))) ? emailObj.mensagem : escaparHtml(emailObj.mensagem)}
        </div>

        <!-- Caixa de Resposta Inline -->
        <div class="inline-reply-box">
          <h4><i class="fa-solid fa-reply" style="color:#0b57d0;"></i> Responder para ${escaparHtml(emailObj.remetente)}</h4>
          <textarea id="inlineReplyText" placeholder="Escreva aqui sua resposta oficial ao cliente..."></textarea>
          <div class="inline-reply-actions">
            <button type="button" id="btnGerarRespostaIA" class="btn-ia-compose" style="padding:8px 16px;">
              <i class="fa-solid fa-wand-magic-sparkles"></i> Gerar Resposta com IA
            </button>
            <button type="button" id="btnEnviarRespostaInline" class="btn-gmail-send">
              <i class="fa-solid fa-paper-plane"></i> Responder
            </button>
          </div>
        </div>
      `;

      // Eventos das Ações nos Cards de Aviso de Spam e Lixeira
      const btnNotSpam = document.getElementById("btnNotSpamReader") || document.getElementById("btnHeaderNotSpam");
      if (btnNotSpam) {
        btnNotSpam.addEventListener("click", () => {
          emailObj.categoria = "principal";
          salvarNoLocalStorage();
          mostrarToastGmail("Mensagem desmarcada como spam e movida para a Caixa de Entrada.");
          renderizarListaEmails();
        });
      }

      const btnRestore = document.getElementById("btnRestoreInboxReader");
      if (btnRestore) {
        btnRestore.addEventListener("click", () => {
          emailObj.categoria = "principal";
          salvarNoLocalStorage();
          mostrarToastGmail("Mensagem restaurada para a Caixa de Entrada.");
          renderizarListaEmails();
        });
      }

      const btnDeleteForever = document.getElementById("btnDeleteForeverReader");
      if (btnDeleteForever) {
        btnDeleteForever.addEventListener("click", () => {
          emailsLista = emailsLista.filter((item) => item.id !== emailObj.id);
          salvarNoLocalStorage();
          mostrarToastGmail("Mensagem excluída definitivamente.");
          renderizarListaEmails();
        });
      }

      const btnHeaderSpam = document.getElementById("btnHeaderReportSpam");
      if (btnHeaderSpam) {
        btnHeaderSpam.addEventListener("click", () => {
          emailObj.categoria = "spam";
          salvarNoLocalStorage();
          mostrarToastGmail("Mensagem marcada como Spam e movida para a pasta Spam.");
          renderizarListaEmails();
        });
      }
    }
  }

  // Auxiliar para obter IDs dos e-mails cujas caixas estão marcadas
  function obterIdsSelecionados() {
    const ids = [];
    document.querySelectorAll(".email-row").forEach((row) => {
      const cb = row.querySelector(".row-select");
      if (cb && cb.checked) {
        ids.push(Number(row.dataset.id));
      }
    });
    return ids;
  }

  // Auxiliar para escapar caracteres HTML de forma segura
  function escaparHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // Notificação Toast estilo Gmail
  function mostrarToastGmail(msg) {
    const antigo = document.querySelector(".toast-email-sucesso");
    if (antigo) antigo.remove();

    const toast = document.createElement("div");
    toast.className = "toast-email-sucesso";
    toast.style.background = "#202124";
    toast.style.color = "#ffffff";
    toast.style.borderRadius = "8px";
    toast.style.fontSize = "0.9rem";
    toast.innerHTML = `<i class="fa-solid fa-check-circle" style="color:#34a853;"></i> <span>${msg}</span>`;

    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.4s ease";
      setTimeout(() => toast.remove(), 400);
    }, 4000);
  }

  // Função para aplicar e salvar o Tema do Webmail
  function aplicarTema(tema) {
    document.body.classList.remove("theme-dark", "theme-ocean", "theme-sunset", "theme-emerald");
    if (tema && tema !== "light") {
      document.body.classList.add(`theme-${tema}`);
    }
    try {
      localStorage.setItem("mix_gmail_theme", tema);
    } catch (e) {}

    document.querySelectorAll(".theme-option-btn").forEach((btn) => {
      if (btn.dataset.theme === tema) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });
  }

  // Inicialização de Eventos do App Gmail
  document.addEventListener("DOMContentLoaded", () => {
    const temaSalvo = localStorage.getItem("mix_gmail_theme") || "light";
    aplicarTema(temaSalvo);

    const btnToggleTheme = document.getElementById("btnThemeToggle");
    const menuTheme = document.getElementById("themeDropdownMenu");

    if (btnToggleTheme && menuTheme) {
      btnToggleTheme.addEventListener("click", (e) => {
        e.stopPropagation();
        const estaVisivel = menuTheme.style.display === "flex";
        menuTheme.style.display = estaVisivel ? "none" : "flex";
      });

      document.addEventListener("click", () => {
        menuTheme.style.display = "none";
      });

      document.querySelectorAll(".theme-option-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const tema = btn.dataset.theme || "light";
          aplicarTema(tema);
          menuTheme.style.display = "none";
          const labelSpan = btn.querySelector("span:last-child");
          const nomeTema = labelSpan ? labelSpan.textContent.trim() : tema;
          mostrarToastGmail(`Tema alterado para ${nomeTema}!`);
        });
      });
    }

    carregarEmails();
    renderizarListaEmails();

    // Evento de Seleção Mestre (Checkbox Principal)
    const masterCheck = document.getElementById("selectAllCheckbox");
    if (masterCheck) {
      masterCheck.addEventListener("change", () => {
        const isChecked = masterCheck.checked;
        document.querySelectorAll(".row-select").forEach((cb) => {
          cb.checked = isChecked;
        });
        atualizarEstadoSelecaoToolbar();
      });
    }

    // Dropdown de Opções de Seleção
    const btnSelectDropdown = document.getElementById("btnSelectDropdownToggle");
    const selectMenu = document.getElementById("selectDropdownMenu");

    if (btnSelectDropdown && selectMenu) {
      btnSelectDropdown.addEventListener("click", (e) => {
        e.stopPropagation();
        const vis = selectMenu.style.display === "flex";
        selectMenu.style.display = vis ? "none" : "flex";
      });

      document.addEventListener("click", () => {
        selectMenu.style.display = "none";
      });

      document.querySelectorAll(".select-opt").forEach((optBtn) => {
        optBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const opt = optBtn.dataset.opt;
          selectMenu.style.display = "none";

          const rows = document.querySelectorAll(".email-row");
          rows.forEach((row) => {
            const id = Number(row.dataset.id);
            const email = emailsLista.find((item) => item.id === id);
            const cb = row.querySelector(".row-select");
            if (!cb || !email) return;

            if (opt === "all") cb.checked = true;
            else if (opt === "none") cb.checked = false;
            else if (opt === "read") cb.checked = email.lido;
            else if (opt === "unread") cb.checked = !email.lido;
            else if (opt === "starred") cb.checked = email.estrelado;
            else if (opt === "unstarred") cb.checked = !email.estrelado;
          });

          atualizarEstadoSelecaoToolbar();
        });
      });
    }

    // Handlers para Ações em Lote (Batch Actions Toolbar)
    const btnBatchDelete = document.getElementById("btnBatchDelete");
    if (btnBatchDelete) {
      btnBatchDelete.addEventListener("click", () => {
        const selIds = obterIdsSelecionados();
        if (!selIds.length) return;
        emailsLista.forEach((e) => {
          if (selIds.includes(e.id)) e.categoria = "lixeira";
        });
        salvarNoLocalStorage();
        renderizarListaEmails();
        mostrarToastGmail(`${selIds.length} mensagem(ns) movida(s) para a Lixeira.`);
      });
    }

    const btnBatchArchive = document.getElementById("btnBatchArchive");
    if (btnBatchArchive) {
      btnBatchArchive.addEventListener("click", () => {
        const selIds = obterIdsSelecionados();
        if (!selIds.length) return;
        emailsLista.forEach((e) => {
          if (selIds.includes(e.id)) e.categoria = "arquivados";
        });
        salvarNoLocalStorage();
        renderizarListaEmails();
        mostrarToastGmail(`${selIds.length} mensagem(ns) arquivada(s).`);
      });
    }

    const btnBatchSpam = document.getElementById("btnBatchSpam");
    if (btnBatchSpam) {
      btnBatchSpam.addEventListener("click", () => {
        const selIds = obterIdsSelecionados();
        if (!selIds.length) return;
        emailsLista.forEach((e) => {
          if (selIds.includes(e.id)) e.categoria = "spam";
        });
        salvarNoLocalStorage();
        renderizarListaEmails();
        mostrarToastGmail(`${selIds.length} mensagem(ns) marcada(s) como Spam e movida(s) para a pasta Spam.`);
      });
    }

    const btnBatchMarkRead = document.getElementById("btnBatchMarkRead");
    if (btnBatchMarkRead) {
      btnBatchMarkRead.addEventListener("click", () => {
        const selIds = obterIdsSelecionados();
        if (!selIds.length) return;
        const todosLidos = emailsLista.filter((e) => selIds.includes(e.id)).every((e) => e.lido);

        emailsLista.forEach((e) => {
          if (selIds.includes(e.id)) e.lido = !todosLidos;
        });
        salvarNoLocalStorage();
        renderizarListaEmails();
        mostrarToastGmail(
          todosLidos
            ? `${selIds.length} mensagem(ns) marcada(s) como não lida(s).`
            : `${selIds.length} mensagem(ns) marcada(s) como lida(s).`
        );
      });
    }

    const btnBatchMove = document.getElementById("btnBatchMove");
    if (btnBatchMove) {
      btnBatchMove.addEventListener("click", () => {
        const selIds = obterIdsSelecionados();
        if (!selIds.length) return;
        mostrarToastGmail(`Movendo ${selIds.length} mensagem(ns) para a pasta selecionada.`);
      });
    }

    // Expandir / Recolher Sidebar
    const btnToggleMore = document.getElementById("btnToggleSidebarMore");
    const expandedSec = document.getElementById("sidebarExpandedSection");
    const iconMore = document.getElementById("iconSidebarMore");
    const textMore = document.getElementById("textSidebarMore");

    if (btnToggleMore && expandedSec) {
      btnToggleMore.addEventListener("click", (e) => {
        e.stopPropagation();
        const isHidden = expandedSec.style.display === "none";
        if (isHidden) {
          expandedSec.style.display = "block";
          if (iconMore) iconMore.className = "fa-solid fa-chevron-up";
          if (textMore) textMore.textContent = "Menos";
        } else {
          expandedSec.style.display = "none";
          if (iconMore) iconMore.className = "fa-solid fa-chevron-down";
          if (textMore) textMore.textContent = "Mais";
        }
      });
    }

    // Eventos da Sidebar (Alternar Pastas)
    document.querySelectorAll(".sidebar-nav-item").forEach((item) => {
      if (item.id === "btnToggleSidebarMore") return;

      item.addEventListener("click", () => {
        document.querySelectorAll(".sidebar-nav-item").forEach((i) => i.classList.remove("active"));
        item.classList.add("active");

        filtroPasta = item.dataset.pasta || "entrada";
        const categoryTabs = document.querySelector(".email-category-tabs");
        if (categoryTabs) {
          categoryTabs.style.display = filtroPasta === "entrada" ? "flex" : "none";
        }

        renderizarListaEmails();
      });
    });

    // Eventos das Abas de Categoria (Principal, Promoções, Atualizações)
    document.querySelectorAll(".cat-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".cat-tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        filtroCategoria = tab.dataset.cat || "principal";
        renderizarListaEmails();
      });
    });

    // Busca em Tempo Real no Header
    const searchInput = document.getElementById("gmailSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        renderizarListaEmails(e.target.value);
      });
    }

    // Toggle de Estrela e botões globais da lista
    document.addEventListener("click", (e) => {
      if (e.target.classList.contains("icon-star")) {
        e.stopPropagation();
        const id = Number(e.target.dataset.id);
        const targetEmail = emailsLista.find((item) => item.id === id);
        if (targetEmail) {
          targetEmail.estrelado = !targetEmail.estrelado;
          salvarNoLocalStorage();
          renderizarListaEmails();
        }
      }

      if (e.target.closest("#btnVoltarLista")) {
        const categoryTabs = document.querySelector(".email-category-tabs");
        if (categoryTabs && filtroPasta === "entrada") categoryTabs.style.display = "flex";
        renderizarListaEmails();
      }

      if (e.target.closest("#btnExcluirEmail")) {
        if (emailSelecionado) {
          emailSelecionado.categoria = "lixeira";
          salvarNoLocalStorage();
          mostrarToastGmail("E-mail movido para a Lixeira.");
          const categoryTabs = document.querySelector(".email-category-tabs");
          if (categoryTabs && filtroPasta === "entrada") categoryTabs.style.display = "flex";
          renderizarListaEmails();
        }
      }

      if (e.target.closest("#btnMarcarNaoLido")) {
        if (emailSelecionado) {
          emailSelecionado.lido = false;
          salvarNoLocalStorage();
          mostrarToastGmail("Marcado como não lido.");
          const categoryTabs = document.querySelector(".email-category-tabs");
          if (categoryTabs && filtroPasta === "entrada") categoryTabs.style.display = "flex";
          renderizarListaEmails();
        }
      }

      // Resposta Inline com IA
      if (e.target.closest("#btnGerarRespostaIA")) {
        const txtArea = document.getElementById("inlineReplyText");
        if (txtArea && emailSelecionado) {
          txtArea.value = `Olá ${emailSelecionado.remetente.split(" ")[0]},\n\nAgradecemos seu contato com a MIX-PROMOÇÃO!\n\nAnalisamos sua solicitação sobre "${emailSelecionado.assunto}" e já tomamos todas as providências necessárias. Seu atendimento foi concluído com sucesso.\n\nFicamos à disposição para qualquer outra dúvida!\n\nAtenciosamente,\nEquipe MIX-PROMOÇÃO`;
        }
      }

      // Enviar Resposta Inline
      if (e.target.closest("#btnEnviarRespostaInline")) {
        const txtArea = document.getElementById("inlineReplyText");
        const msg = txtArea ? txtArea.value.trim() : "";
        if (!msg) {
          alert("Por favor, digite sua resposta antes de enviar.");
          return;
        }

        emailsLista.unshift({
          id: Date.now(),
          remetente: "Eu (MIX-PROMOÇÃO)",
          emailRemetente: emailSelecionado.emailRemetente,
          assunto: "Re: " + emailSelecionado.assunto,
          preview: msg.substring(0, 90) + "...",
          mensagem: msg,
          data: "Hoje",
          categoria: "principal",
          lido: true,
          estrelado: false,
          tipo: "enviado",
          enviadoPorMim: true
        });

        salvarNoLocalStorage();
        txtArea.value = "";
        mostrarToastGmail(`Resposta enviada com sucesso para ${emailSelecionado.remetente}!`);
      }
    });

    // Controladores da Janela Flutuante de Composição de E-mail (Escrever)
    const btnEscrever = document.getElementById("btnEscreverPill");
    const composeWin = document.getElementById("gmailComposeWindow");
    const btnFecharCompose = document.getElementById("btnFecharCompose");
    const btnMinimizarCompose = document.getElementById("btnMinimizarCompose");
    const formCompose = document.getElementById("gmailComposeForm");

    if (btnEscrever && composeWin) {
      btnEscrever.addEventListener("click", () => {
        composeWin.style.display = "flex";
        composeWin.classList.remove("minimized");
      });
    }

    if (btnFecharCompose && composeWin) {
      btnFecharCompose.addEventListener("click", () => {
        composeWin.style.display = "none";
      });
    }

    if (btnMinimizarCompose && composeWin) {
      btnMinimizarCompose.addEventListener("click", () => {
        composeWin.classList.toggle("minimized");
      });
    }

    // Botão IA no Compositor Flutuante
    const btnIaCompose = document.getElementById("btnIaCompose");
    if (btnIaCompose) {
      btnIaCompose.addEventListener("click", () => {
        const para = document.getElementById("composePara") ? document.getElementById("composePara").value : "";
        const assunto = document.getElementById("composeAssunto") ? document.getElementById("composeAssunto").value : "";
        const body = document.getElementById("composeBody");

        if (body) {
          body.value = `Olá ${para ? para.split("@")[0] : "Cliente"},\n\nTemos uma oferta especial e exclusiva preparada especialmente para você na MIX-PROMOÇÃO!\n\nAproveite os descontos de até 20% OFF e Frete Grátis em todo o catálogo.\n\nQualquer dúvida, nossa equipe de suporte está à disposição.\n\nAtenciosamente,\nEquipe MIX-PROMOÇÃO`;
        }
      });
    }

    // Envio do formulário do compositor flutuante
    if (formCompose) {
      formCompose.addEventListener("submit", (e) => {
        e.preventDefault();

        const para = document.getElementById("composePara").value.trim();
        const assunto = document.getElementById("composeAssunto").value.trim();
        const body = document.getElementById("composeBody").value.trim();
        const btnSend = document.getElementById("btnSendCompose");

        if (!para || !para.includes("@")) {
          alert("Por favor, informe um endereço de e-mail válido.");
          return;
        }

        if (!assunto || !body) {
          alert("Por favor, preencha o assunto e o texto da mensagem.");
          return;
        }

        if (btnSend) {
          btnSend.disabled = true;
          btnSend.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Enviando...`;
        }

        setTimeout(() => {
          emailsLista.unshift({
            id: Date.now(),
            remetente: "Eu (MIX-PROMOÇÃO)",
            emailRemetente: para,
            assunto: assunto,
            preview: body.substring(0, 90) + "...",
            mensagem: body,
            data: "Hoje",
            categoria: "principal",
            lido: true,
            estrelado: false,
            tipo: "enviado",
            enviadoPorMim: true
          });

          salvarNoLocalStorage();

          if (btnSend) {
            btnSend.disabled = false;
            btnSend.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Enviar`;
          }

          if (composeWin) composeWin.style.display = "none";
          document.getElementById("composePara").value = "";
          document.getElementById("composeAssunto").value = "";
          document.getElementById("composeBody").value = "";

          mostrarToastGmail(`Mensagem enviada com sucesso para ${para}.`);

          if (filtroPasta === "enviados") renderizarListaEmails();
        }, 1000);
      });
    }
  });
})();
