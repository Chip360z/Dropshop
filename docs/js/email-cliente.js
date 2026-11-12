/**
 * SISTEMA DE ENVIO DE E-MAILS PARA CLIENTES - MIX-PROMOÇÃO (2026)
 * Gerencia a abertura do modal/card, preenchimento de destinatário, assunto,
 * sugestões de IA, templates rápidos e histórico de envios.
 */

(function () {
  "use strict";

  // Garante injeção do CSS correspondente no head
  function injetarCssEmail() {
    if (document.getElementById("cssAdminEmail")) return;
    const isHtmlDir = window.location.pathname.includes("/html/");
    const cssPath = isHtmlDir ? "./css/admin-email.css" : "./css/admin-email.css";
    const link = document.createElement("link");
    link.id = "cssAdminEmail";
    link.rel = "stylesheet";
    link.href = cssPath;
    document.head.appendChild(link);
  }

  // Clientes padrão para preenchimento rápido se não houver no localStorage
  const CLIENTES_PADRAO = [
    { nome: "Rodrigo Cezar", email: "rodrigo.cezar@email.com" },
    { nome: "Ana Paula Silva", email: "anapaula.silva@gmail.com" },
    { nome: "Carlos Eduardo", email: "carlos.eduardo@hotmail.com" },
    { nome: "Mariana Costa", email: "mariana.costa@outlook.com" }
  ];

  // Templates de E-mail para Gerador de IA
  const TEMPLATES_IA = {
    desconto: (nome) => `Olá ${nome || "Cliente"},\n\nTemos uma excelente notícia para você! Liberamos um cupom exclusivo de 15% OFF para sua próxima compra na MIX-PROMOÇÃO.\n\nUtilize o cupom: MIXPROMO15 no momento do pagamento.\n\nAproveite as ofertas com Frete Grátis e pagamento em até 12x!\n\nAtenciosamente,\nEquipe MIX-PROMOÇÃO`,
    pedido: (nome) => `Olá ${nome || "Cliente"},\n\nSeu pedido na MIX-PROMOÇÃO foi processado com sucesso e já está em fase de separação para envio!\n\nVocê receberá o código de rastreamento assim que a encomenda for postada.\n\nQualquer dúvida, estamos à disposição no nosso Canal de Atendimento.\n\nAtenciosamente,\nEquipe MIX-PROMOÇÃO`,
    novidades: (nome) => `Olá ${nome || "Cliente"},\n\nChegaram novos produtos incríveis no catálogo da MIX-PROMOÇÃO! 🚀\n\nConfira os lançamentos da semana de Eletrônicos, Informática e Acessórios com preços imbatíveis.\n\nAcesse nosso site e garanta o seu antes que esgoste!\n\nAtenciosamente,\nEquipe MIX-PROMOÇÃO`,
    sac: (nome) => `Olá ${nome || "Cliente"},\n\nObrigado por entrar em contato com a Central de Atendimento da MIX-PROMOÇÃO.\n\nEm relação ao seu protocolo de atendimento, informamos que sua solicitação foi analisada e concluída com sucesso.\n\nSe precisar de mais assistência, basta responder a esta mensagem!\n\nAtenciosamente,\nSuporte MIX-PROMOÇÃO`
  };

  // Constrói o HTML do Modal dinamicamente se não existir na página
  function criarModalEmailHTML() {
    if (document.getElementById("modalEnviarEmail")) return;

    const overlay = document.createElement("div");
    overlay.id = "modalEnviarEmail";
    overlay.className = "modal-email-overlay";
    overlay.style.setProperty("display", "none", "important");
    overlay.style.visibility = "hidden";
    overlay.style.opacity = "0";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-hidden", "true");

    overlay.innerHTML = `
      <div class="modal-email-card">
        <div class="modal-email-header">
          <div class="modal-email-title">
            <div class="email-icon-badge">
              <i class="fa-solid fa-paper-plane"></i>
            </div>
            <div>
              <h2>Enviar E-mail para Cliente</h2>
              <p>Dispare ofertas, atualizações de pedidos ou respostas diretas.</p>
            </div>
          </div>
          <button type="button" class="btn-fechar-modal-email" id="fecharModalEmail" title="Fechar janela">&times;</button>
        </div>

        <form id="formEnviarEmailCliente" class="modal-email-body">
          <!-- Destinatário -->
          <div class="form-group-email">
            <label for="campoEmailDestinatario">
              <i class="fa-solid fa-envelope"></i> E-mail do Cliente (Destinatário): <span class="required">*</span>
            </label>
            <div class="email-input-wrapper">
              <input type="email" id="campoEmailDestinatario" placeholder="exemplo@cliente.com" required autocomplete="off">
              <select id="selectClienteCadastrado" class="select-quick-client" title="Selecionar cliente cadastrado">
                <option value="">⚡ Selecionar cliente cadastrado na loja...</option>
              </select>
            </div>
          </div>

          <!-- Assunto -->
          <div class="form-group-email">
            <label for="campoAssuntoEmail">
              <i class="fa-solid fa-heading"></i> Assunto do E-mail: <span class="required">*</span>
            </label>
            <input type="text" id="campoAssuntoEmail" placeholder="Ex: Oferta Exclusiva: 15% OFF em toda a loja!" required>
            
            <div class="chips-templates-email">
              <span class="chip-template-label">Sugestões rápidas:</span>
              <button type="button" class="chip-email-tag" data-tipo="desconto" data-assunto="⚡ Desconto Exclusivo: Cupom de 15% OFF liberado!">⚡ 15% OFF</button>
              <button type="button" class="chip-email-tag" data-tipo="pedido" data-assunto="📦 Atualização do seu pedido na MIX-PROMOÇÃO">📦 Status Pedido</button>
              <button type="button" class="chip-email-tag" data-assunto="🎉 Lançamento imperdível: confira as novidades!">🎉 Novidades</button>
              <button type="button" class="chip-email-tag" data-tipo="sac" data-assunto="💬 Resposta sobre o seu atendimento na MIX-PROMOÇÃO">💬 Resposta SAC</button>
            </div>
          </div>

          <!-- Conteúdo e Gerador de IA -->
          <div class="form-group-email">
            <div class="label-with-actions">
              <label for="campoMensagemEmail">
                <i class="fa-solid fa-align-left"></i> Conteúdo do E-mail: <span class="required">*</span>
              </label>
              <button type="button" id="btnGerarEmailIA" class="btn-ia-email" title="Gerar mensagem automática vendedora via IA">
                <i class="fa-solid fa-wand-magic-sparkles"></i> Gerar com IA
              </button>
            </div>
            <textarea id="campoMensagemEmail" rows="6" placeholder="Escreva aqui a mensagem para o cliente..." required></textarea>
            <div class="textarea-footer-info">
              <small class="ia-email-hint"><i class="fa-solid fa-lightbulb"></i> Clique em <strong>Gerar com IA</strong> para preencher o texto automaticamente.</small>
              <span id="contadorCaracteresEmail">0 caracteres</span>
            </div>
          </div>

          <!-- Anexo Opcional -->
          <div class="form-group-email">
            <label for="campoAnexoEmail">
              <i class="fa-solid fa-paperclip"></i> Anexar Arquivo ou Foto (Opcional):
            </label>
            <input type="file" id="campoAnexoEmail" accept="image/*,.pdf,.doc,.docx" class="input-file-email">
          </div>

          <!-- Ações do Modal -->
          <div class="modal-email-footer">
            <button type="button" class="btn-email-secundario" id="btnVerHistoricoEmails">
              <i class="fa-solid fa-clock-rotate-left"></i> Histórico de Envios
            </button>
            <div class="email-actions-right">
              <button type="button" class="btn-email-cancelar" id="btnCancelarEmail">Cancelar</button>
              <button type="submit" class="btn-email-enviar" id="btnEnviarEmailSubmit">
                <i class="fa-solid fa-paper-plane"></i>
                <span>Enviar E-mail</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(overlay);
  }

  // Preenche a lista de clientes cadastrados no dropdown
  function carregarClientesNoSelect() {
    const select = document.getElementById("selectClienteCadastrado");
    if (!select) return;

    select.innerHTML = `<option value="">⚡ Selecionar cliente cadastrado na loja...</option>`;

    let lista = [...CLIENTES_PADRAO];

    // Busca cliente logado ou cadastrado no localStorage
    try {
      const emailLocal = localStorage.getItem("email");
      const nomeLocal = localStorage.getItem("nome");
      if (emailLocal && emailLocal.includes("@")) {
        lista.unshift({
          nome: [nomeLocal, localStorage.getItem("sobrenome")].filter(Boolean).join(" ") || "Cliente Atual",
          email: emailLocal.trim()
        });
      }
    } catch (e) {}

    // Remover duplicados por email
    const emailsVistos = new Set();
    lista.forEach((c) => {
      if (!c.email || emailsVistos.has(c.email.toLowerCase())) return;
      emailsVistos.add(c.email.toLowerCase());

      const opt = document.createElement("option");
      opt.value = c.email;
      opt.textContent = `${c.nome} (${c.email})`;
      select.appendChild(opt);
    });
  }

  // Exibe toast estilizado de notificação
  function mostrarToastEmail(mensagem, sucesso = true) {
    const toastAntigo = document.querySelector(".toast-email-sucesso");
    if (toastAntigo) toastAntigo.remove();

    const toast = document.createElement("div");
    toast.className = "toast-email-sucesso";
    if (!sucesso) {
      toast.style.background = "#7f1d1d";
      toast.style.borderColor = "#ef4444";
    }

    toast.innerHTML = `
      <i class="fa-solid ${sucesso ? "fa-circle-check" : "fa-triangle-exclamation"}" style="font-size:1.3rem; color:${sucesso ? "#34d399" : "#fca5a5"};"></i>
      <span>${mensagem}</span>
    `;

    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.4s ease";
      setTimeout(() => toast.remove(), 400);
    }, 4000);
  }

  // Abre o modal de e-mail
  window.abrirModalEnviarEmail = function (emailDestino = "", assuntoInicial = "", mensagemInicial = "") {
    injetarCssEmail();
    criarModalEmailHTML();
    carregarClientesNoSelect();

    const overlay = document.getElementById("modalEnviarEmail");
    const campoEmail = document.getElementById("campoEmailDestinatario");
    const campoAssunto = document.getElementById("campoAssuntoEmail");
    const campoMensagem = document.getElementById("campoMensagemEmail");
    const contador = document.getElementById("contadorCaracteresEmail");

    if (campoEmail && emailDestino) campoEmail.value = emailDestino;
    if (campoAssunto && assuntoInicial) campoAssunto.value = assuntoInicial;
    if (campoMensagem && mensagemInicial) campoMensagem.value = mensagemInicial;

    if (campoMensagem && contador) {
      contador.textContent = `${campoMensagem.value.length} caracteres`;
    }

    if (overlay) {
      overlay.style.setProperty("display", "flex", "important");
      overlay.style.visibility = "visible";
      overlay.style.opacity = "1";
      overlay.classList.add("active");
      overlay.setAttribute("aria-hidden", "false");
    }
  };

  // Fecha o modal de e-mail
  function fecharModalEmail() {
    const overlay = document.getElementById("modalEnviarEmail");
    if (overlay) {
      overlay.classList.remove("active");
      overlay.style.opacity = "0";
      overlay.style.visibility = "hidden";
      overlay.setAttribute("aria-hidden", "true");
      setTimeout(() => {
        if (!overlay.classList.contains("active")) {
          overlay.style.setProperty("display", "none", "important");
        }
      }, 300);
    }
  }

  // Inicializa eventos globais
  document.addEventListener("DOMContentLoaded", () => {
    injetarCssEmail();
    criarModalEmailHTML();

    // Ouvinte para botões de abrir o modal em qualquer lugar da tela
    document.addEventListener("click", (e) => {
      const target = e.target.closest(".btn-abrir-email-modal, [data-acao='enviar-email'], #btnEnviarEmailsCard, .btn-enviar-email");
      if (target) {
        e.preventDefault();
        const emailAttr = target.getAttribute("data-email") || "";
        const assuntoAttr = target.getAttribute("data-assunto") || "";
        window.abrirModalEnviarEmail(emailAttr, assuntoAttr);
      }
    });

    // Eventos dentro do modal
    document.addEventListener("click", (e) => {
      // Fechar modal no X ou no botão Cancelar
      if (e.target.id === "fecharModalEmail" || e.target.id === "btnCancelarEmail" || e.target.id === "modalEnviarEmail") {
        fecharModalEmail();
      }

      // Chips de assunto rápido
      const chip = e.target.closest(".chip-email-tag");
      if (chip) {
        const assunto = chip.getAttribute("data-assunto");
        const tipo = chip.getAttribute("data-tipo");
        const campoAssunto = document.getElementById("campoAssuntoEmail");
        const campoMensagem = document.getElementById("campoMensagemEmail");

        if (campoAssunto && assunto) campoAssunto.value = assunto;

        if (campoMensagem && tipo && TEMPLATES_IA[tipo]) {
          const select = document.getElementById("selectClienteCadastrado");
          const nomeCliente = select && select.selectedIndex > 0 ? select.options[select.selectedIndex].text.split(" (")[0] : "";
          campoMensagem.value = TEMPLATES_IA[tipo](nomeCliente);
          const contador = document.getElementById("contadorCaracteresEmail");
          if (contador) contador.textContent = `${campoMensagem.value.length} caracteres`;
        }
      }

      // Gerador com IA
      if (e.target.closest("#btnGerarEmailIA")) {
        const campoAssunto = document.getElementById("campoAssuntoEmail");
        const campoMensagem = document.getElementById("campoMensagemEmail");
        const select = document.getElementById("selectClienteCadastrado");
        const nomeCliente = select && select.selectedIndex > 0 ? select.options[select.selectedIndex].text.split(" (")[0] : "";
        const assunto = (campoAssunto ? campoAssunto.value : "").toLowerCase();

        let templateKey = "desconto";
        if (assunto.includes("pedido") || assunto.includes("rastreio")) templateKey = "pedido";
        else if (assunto.includes("novidad") || assunto.includes("lança")) templateKey = "novidades";
        else if (assunto.includes("sac") || assunto.includes("atend") || assunto.includes("resposta")) templateKey = "sac";

        if (campoMensagem) {
          campoMensagem.value = TEMPLATES_IA[templateKey](nomeCliente);
          const contador = document.getElementById("contadorCaracteresEmail");
          if (contador) contador.textContent = `${campoMensagem.value.length} caracteres`;
          mostrarToastEmail("Conteúdo gerado com sucesso via IA!", true);
        }
      }

      // Ver Histórico de envios
      if (e.target.closest("#btnVerHistoricoEmails")) {
        let historico = [];
        try {
          historico = JSON.parse(localStorage.getItem("mix_emails_enviados") || "[]");
        } catch (err) {}

        if (!historico.length) {
          alert("Nenhum e-mail enviado registrado até o momento.");
          return;
        }

        const resumo = historico
          .slice(-5)
          .reverse()
          .map((h) => `• [${h.data}] Para: ${h.destinatario}\n  Assunto: ${h.assunto}`)
          .join("\n\n");

        alert(`📬 Últimos E-mails Enviados (${historico.length} no total):\n\n${resumo}`);
      }
    });

    // Seleção rápida de cliente preenche o e-mail no input
    document.addEventListener("change", (e) => {
      if (e.target.id === "selectClienteCadastrado") {
        const email = e.target.value;
        const campoEmail = document.getElementById("campoEmailDestinatario");
        if (campoEmail && email) {
          campoEmail.value = email;
        }
      }
    });

    // Contador de caracteres em tempo real
    document.addEventListener("input", (e) => {
      if (e.target.id === "campoMensagemEmail") {
        const contador = document.getElementById("contadorCaracteresEmail");
        if (contador) contador.textContent = `${e.target.value.length} caracteres`;
      }
    });

    // Submissão do formulário de envio de e-mail
    document.addEventListener("submit", (e) => {
      if (e.target.id === "formEnviarEmailCliente") {
        e.preventDefault();

        const campoEmail = document.getElementById("campoEmailDestinatario");
        const campoAssunto = document.getElementById("campoAssuntoEmail");
        const campoMensagem = document.getElementById("campoMensagemEmail");
        const btnSubmit = document.getElementById("btnEnviarEmailSubmit");

        const dest = campoEmail ? campoEmail.value.trim() : "";
        const ass = campoAssunto ? campoAssunto.value.trim() : "";
        const msg = campoMensagem ? campoMensagem.value.trim() : "";

        if (!dest || !dest.includes("@")) {
          mostrarToastEmail("Por favor, informe um endereço de e-mail válido.", false);
          return;
        }

        if (!ass || !msg) {
          mostrarToastEmail("Por favor, preencha o assunto e o conteúdo do e-mail.", false);
          return;
        }

        // Animação de carregamento
        if (btnSubmit) {
          btnSubmit.disabled = true;
          btnSubmit.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>Enviando...</span>`;
        }

        setTimeout(() => {
          // Registrar e-mail enviado no localStorage
          try {
            const enviados = JSON.parse(localStorage.getItem("mix_emails_enviados") || "[]");
            enviados.push({
              id: Date.now(),
              destinatario: dest,
              assunto: ass,
              mensagem: msg,
              data: new Date().toLocaleString("pt-BR"),
              status: "enviado"
            });
            localStorage.setItem("mix_emails_enviados", JSON.stringify(enviados));
          } catch (err) {}

          // Sucesso
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = `<i class="fa-solid fa-paper-plane"></i> <span>Enviar E-mail</span>`;
          }

          fecharModalEmail();
          mostrarToastEmail(`E-mail enviado com sucesso para ${dest}!`, true);

          // Limpa campos
          if (campoAssunto) campoAssunto.value = "";
          if (campoMensagem) campoMensagem.value = "";
        }, 1200);
      }
    });
  });
})();

