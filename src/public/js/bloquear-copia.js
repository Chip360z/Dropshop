/**
 * Sistema de Proteção do Site MIX-PROMOÇÃO
 * - Bloqueia botão direito (contextmenu) em todos os computadores de visitantes/clientes.
 * - Libera o botão direito e ferramentas de desenvolvedor no computador autorizado do proprietário.
 * - Bloqueia cópia, seleção de texto, arraste de imagens e atalhos F12/Ctrl+Shift+I em computadores de visitantes.
 */
(function () {
  'use strict';

  const CHAVE_AUTORIZACAO = "mix_computador_autorizado";
  const CHAVE_DONO = "mix_owner_machine";

  // Identifica se a página está sendo aberta no computador autorizado do desenvolvedor/dono
  function ehComputadorAutorizado() {
    try {
      const host = window.location.hostname.toLowerCase();
      const protocol = window.location.protocol.toLowerCase();

      // 1. Se estiver rodando localmente (neste computador), é automaticamente autorizado
      if (
        host === "localhost" ||
        host === "127.0.0.1" ||
        host === "::1" ||
        protocol === "file:" ||
        host.startsWith("192.168.") ||
        host.startsWith("10.") ||
        host.endsWith(".local")
      ) {
        try {
          localStorage.setItem(CHAVE_AUTORIZACAO, "true");
          localStorage.setItem(CHAVE_DONO, "true");
        } catch (e) {}
        return true;
      }

      // 2. Parâmetro na URL para autorizar este computador mesmo se acessar o site publicado/hospedado (?dono=1, ?dev=1, ?admin=1, ?desbloquear=1)
      if (window.location.search) {
        const params = new URLSearchParams(window.location.search);
        if (
          params.has("dono") ||
          params.has("dev") ||
          params.has("owner") ||
          params.has("desbloquear") ||
          params.has("liberar") ||
          params.has("adminmaster")
        ) {
          try {
            localStorage.setItem(CHAVE_AUTORIZACAO, "true");
            localStorage.setItem(CHAVE_DONO, "true");
            // Remove o parâmetro da barra de navegação discretamente
            params.delete("dono");
            params.delete("dev");
            params.delete("owner");
            params.delete("desbloquear");
            params.delete("liberar");
            params.delete("adminmaster");
            const novoSearch = params.toString() ? `?${params.toString()}` : "";
            window.history.replaceState({}, document.title, window.location.pathname + novoSearch + window.location.hash);
          } catch (e) {}
          return true;
        }
      }

      // 3. Marcação persistente salva no navegador deste computador
      if (
        localStorage.getItem(CHAVE_AUTORIZACAO) === "true" ||
        localStorage.getItem(CHAVE_DONO) === "true"
      ) {
        return true;
      }

      // 4. Sessão ativa de Administrador logado
      const tipo = (localStorage.getItem("tipoUsuario") || "").toLowerCase();
      const isAdmin = localStorage.getItem("isAdmin") === "true";
      const token = localStorage.getItem("token");
      if ((tipo === "administrador" || tipo === "admin" || isAdmin) && token) {
        try {
          localStorage.setItem(CHAVE_AUTORIZACAO, "true");
        } catch (e) {}
        return true;
      }
    } catch (err) {
      // Ignora erro de acesso ao localStorage
    }
    return false;
  }

  // Atalho de emergência: pressione Ctrl + Alt + D para alternar a autorização neste computador
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.altKey && (e.key === "d" || e.key === "D")) {
      try {
        const atual = localStorage.getItem(CHAVE_AUTORIZACAO) === "true";
        if (atual) {
          localStorage.removeItem(CHAVE_AUTORIZACAO);
          localStorage.removeItem(CHAVE_DONO);
          console.info("[Segurança] Proteção ativada neste computador.");
        } else {
          localStorage.setItem(CHAVE_AUTORIZACAO, "true");
          localStorage.setItem(CHAVE_DONO, "true");
          console.info("[Segurança] Este computador foi AUTORIZADO com sucesso!");
        }
      } catch (err) {}
    }
  });

  function alvoEditavel(target) {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    return Boolean(
      target.closest("input, textarea, select, [contenteditable='true']")
    );
  }

  // =========================================================================
  // BLOQUEIO DO BOTÃO DIREITO DO MOUSE (Menu de contexto)
  // - Em computadores de visitantes/clientes: TOTALMENTE BLOQUEADO
  // - No seu computador autorizado: LIBERADO NORMALMENTE
  // =========================================================================
  document.addEventListener("contextmenu", (event) => {
    if (ehComputadorAutorizado()) {
      return; // Permite abrir o menu normalmente no computador autorizado
    }
    event.preventDefault();
    event.stopPropagation();
    return false;
  }, true);

  // Arraste de imagens e links (visitantes)
  document.addEventListener("dragstart", (event) => {
    if (ehComputadorAutorizado()) return;
    const target = event.target;
    if (target instanceof HTMLImageElement || target instanceof HTMLAnchorElement) {
      event.preventDefault();
    }
  });

  // Seleção de texto (visitantes)
  document.addEventListener("selectstart", (event) => {
    if (ehComputadorAutorizado()) return;
    if (!alvoEditavel(event.target)) {
      event.preventDefault();
    }
  });

  // Copiar (visitantes)
  document.addEventListener("copy", (event) => {
    if (ehComputadorAutorizado()) return;
    if (!alvoEditavel(event.target)) {
      event.preventDefault();
    }
  });

  // Recortar (visitantes)
  document.addEventListener("cut", (event) => {
    if (ehComputadorAutorizado()) return;
    if (!alvoEditavel(event.target)) {
      event.preventDefault();
    }
  });

  // Teclas F12, Ctrl+Shift+I, Ctrl+U, etc. (visitantes)
  document.addEventListener("keydown", (event) => {
    if (ehComputadorAutorizado()) return;

    const tecla = typeof event.key === 'string' ? event.key.toLowerCase() : '';
    const atalhoComCtrl = event.ctrlKey || event.metaKey;
    const alvoPodeEditar = alvoEditavel(event.target);

    if (event.key === "F12") {
      event.preventDefault();
      return;
    }

    if (atalhoComCtrl && event.shiftKey && ["i", "j", "c"].includes(tecla)) {
      event.preventDefault();
      return;
    }

    if (!atalhoComCtrl || alvoPodeEditar) {
      return;
    }

    if (["a", "c", "p", "s", "u", "x"].includes(tecla)) {
      event.preventDefault();
    }
  });
})();