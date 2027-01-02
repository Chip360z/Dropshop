/**
 * Estado visual de autenticação do site.
 * Exibe informações do cliente/admin e controla logout no cabeçalho.
 */
// Tratamento de reinício de servidor (npm run dev) e abertura da página index
(function() {
  try {
    const params = new URLSearchParams(window.location.search);
    const path = window.location.pathname.toLowerCase();
    const isIndex = path.endsWith('index.html') || path === '/' || path === '';

    // Se vier com flag de logout explícito, limpa login
    if (params.has('deslogar') || params.has('logout')) {
      const keys = [
        'tipoUsuario', 'token', 'nome', 'sobrenome', 'isAdmin',
        'foto', 'fotoMime', 'clienteCPF', 'email', 'clienteEmail',
        'clienteTelefone', 'clienteId', 'activeClienteSession',
        'userPhotoDataUrl', 'mix_user_photo', 'fotoPerfil'
      ];
      keys.forEach(k => {
        try { localStorage.removeItem(k); } catch(err){}
      });
      try { sessionStorage.clear(); } catch(err){}
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.hash);
      } catch (e) {}
    }
  } catch (e) {}
})();

document.addEventListener("DOMContentLoaded", () => {
    // Helper para determinar a base da API backend (porta 3000 em ambiente dev)
    function getBackendBase() {
      if (typeof window.__API_BASE__ !== 'undefined' && window.__API_BASE__) return window.__API_BASE__;
      const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      if (isLocalHost) {
        return `${window.location.protocol}//${window.location.hostname}:3000`;
      }
      return window.location.origin;
    }

    // Helper unificado para determinar tipo de usuário logado
    function obterSessaoAtiva() {
      let tipo = localStorage.getItem("tipoUsuario");
      const hasActiveSession = localStorage.getItem("activeClienteSession") === "1" || sessionStorage.getItem("activeClienteSession") === "1";
      const token = localStorage.getItem("token");

      if (tipo === "Cliente") {
        if (!hasActiveSession && !token) {
          tipo = null;
        }
      }

      if (!tipo || tipo === "null" || tipo === "undefined" || tipo === "") {
        if (hasActiveSession && token) {
          tipo = "Cliente";
        } else if (localStorage.getItem("isAdmin") === "true" && token) {
          tipo = "Administrador";
        } else {
          tipo = null;
        }
      }
      return tipo;
    }

    // Fallback SVG embutido para evitar 404 quando arquivo não existir
    function getDefaultAvatarDataUri() {
      const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='8' r='3' fill='%23e6eef8'/><path d='M4 20c0-3.3137 2.6863-6 6-6h4c3.3137 0 6 2.6863 6 6' fill='%23e6eef8'/></svg>";
      return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }

    // Carrega foto preferencialmente do localStorage para persistencia garantida, ou do backend (MySQL)
    function carregarFotoBanco(imgEl, tipo) {
      if (!imgEl) return;
      const defaultAvatar = getDefaultAvatarDataUri();

      imgEl.onerror = function() {
        this.onerror = null;
        try {
          let fb = localStorage.getItem('foto') || localStorage.getItem('userPhotoDataUrl') || localStorage.getItem('mix_user_photo');
          if (fb && fb !== 'null' && fb.length > 30) {
            this.src = fb.startsWith('data:') ? fb : `data:image/jpeg;base64,${fb}`;
            return;
          }
        } catch(e) {}
        this.src = defaultAvatar;
      };

      // 1. Prioriza foto salva localmente no localStorage
      try {
        let localFoto = localStorage.getItem('foto') || localStorage.getItem('userPhotoDataUrl') || localStorage.getItem('mix_user_photo');
        if (localFoto && localFoto !== 'null' && localFoto.length > 30) {
          imgEl.src = localFoto.startsWith('data:') ? localFoto : `data:image/jpeg;base64,${localFoto}`;
          return;
        }
      } catch(e) {}

      // 2. Se nao houver foto local, busca no backend
      const clienteId = localStorage.getItem('clienteId');
      const clienteEmail = localStorage.getItem('email') || localStorage.getItem('clienteEmail');
      const backendBase = getBackendBase();

      if (tipo === 'Cliente' && clienteId) {
        imgEl.src = `${backendBase}/api/cliente/${clienteId}/foto?cb=${Date.now()}`;
        return;
      }
      if (tipo === 'Cliente' && clienteEmail) {
        imgEl.src = `${backendBase}/api/cliente/foto-por-email?email=${encodeURIComponent(clienteEmail)}&cb=${Date.now()}`;
        return;
      }

      imgEl.src = defaultAvatar;
    }

    // Logout global unificado
    function executarLogoutGlobal(e) {
      if (e && e.preventDefault) e.preventDefault();
      const keys = [
        'tipoUsuario', 'token', 'nome', 'sobrenome', 'isAdmin',
        'foto', 'fotoMime', 'clienteId', 'clienteCPF', 'email',
        'clienteEmail', 'clienteTelefone', 'activeClienteSession'
      ];
      keys.forEach(k => {
        try { localStorage.removeItem(k); } catch(err){}
      });
      try { sessionStorage.clear(); } catch(err){}

      const isDesktopExe = (navigator.userAgent && navigator.userAgent.indexOf('MixPromocaoAdminDesktop') !== -1) || window.mixDesktopApp === true;
      const isHtmlDir = window.location.pathname.includes('/html/');
      if (isDesktopExe) {
        window.location.href = isHtmlDir ? '../admin-login.html?deslogar=1' : './admin-login.html?deslogar=1';
      } else {
        window.location.href = isHtmlDir ? 'index.html?deslogar=1' : './index.html?deslogar=1';
      }
    }

    // Garante que os widgets de usuário e logout estejam no header antes do carrinho
    function ensureHeaderUserWidget() {
      const header = document.querySelector('header.site-header') || document.querySelector('header');
      if (!header) return;

      const path = window.location.pathname.toLowerCase();
      if (path.includes('funcionario-area') || path.includes('admin-area') || path.includes('controle-estoque') || path.includes('cadastro-') || path.includes('/funcionario-') || path.includes('admin-estatisticas') || path.includes('admin-avaliacoes')) {
        return;
      }

      // Higieniza dados de nome/sobrenome salvos como 'null' no localStorage
      try {
        if (localStorage.getItem("sobrenome") === "null" || localStorage.getItem("sobrenome") === "undefined") {
          localStorage.removeItem("sobrenome");
        }
        if (localStorage.getItem("nome") === "null" || localStorage.getItem("nome") === "undefined") {
          localStorage.removeItem("nome");
        }
      } catch(e) {}

      // Remove permanentemente qualquer widget de status, botões de login ou botão sair do cabeçalho
      header.querySelectorAll('#clienteStatus, .header-user, #logoutBtn, .btn-logout, .header-logout, #statusLogado, .status-admin, #btnMinhaConta, .btn-minha-conta, #adminBadgeExit, #btnLogoutHeader, #btnLogoutInline, #btnExitNearStatus, #btnExitRight, .admin-badge-exit, .btn-exit-admin, .btn-logout-funcionario, #loginButtons, .btn-login').forEach(el => el.remove());
    }

    ensureHeaderUserWidget();

    // Remove permanentemente botões de login do DOM (o acesso é unificado no menu hambúrguer)
    function removeLoginButtons() {
      try {
        document.querySelectorAll('#loginButtons, .btn-login').forEach(el => el.remove());
      } catch (e) {}
    }
    removeLoginButtons();

    // Aplicar tema salvo globalmente (mixTema) em todas as páginas
    try {
      const savedTheme = localStorage.getItem('mixTema');
      if (savedTheme === 'dark') document.body.classList.add('theme-dark');
      else document.body.classList.remove('theme-dark');
    } catch (e) { /* ignore */ }

    function removeClientStatusElement() {
      const el = document.getElementById('clienteStatus');
      if (el) {
        el.style.setProperty('display', 'none', 'important');
        el.classList.remove('show');
      }
      const lb = document.getElementById('logoutBtn');
      if (lb) {
        lb.style.setProperty('display', 'none', 'important');
      }
      removeLoginButtons();
    }

    function ajustarVisibilidadeBotoesLogin() {
      removeLoginButtons();
    }

    function ensureLoginButtonsExistAndShow() {
      removeLoginButtons();
      return null;
    }
    // Esconde o botão 'Minha Conta' nas páginas de login-cliente.html e admin-login.html
    const btnMinhaConta = document.getElementById("btnMinhaConta");
    const path = window.location.pathname.toLowerCase();
    if (btnMinhaConta) {
      if (path.includes("login-cliente.html") || path.includes("admin-login.html")) {
        btnMinhaConta.style.display = "none";
      } else {
        btnMinhaConta.style.display = "inline-flex";
        btnMinhaConta.addEventListener("click", function() {
          window.location.href = "/html/meu-perfil.html";
        });
      }
    }
  const formLogin = document.getElementById("formLogin");
  const mensagemErro = document.getElementById("mensagemErro");

  // Se o formulário não existir, apenas avisa e não quebra
  if (formLogin) {
    formLogin.addEventListener("submit", async (e) => {
      e.preventDefault();

      const usuario = document.getElementById("usuario")?.value.trim();
      const senha = document.getElementById("senha")?.value.trim();

      if (!usuario || !senha) {
        if (mensagemErro) {
          mensagemErro.innerText = "Por favor, preencha usuário e senha.";
          mensagemErro.style.color = "red";
        }
        return;
      }

      try {
        const response = await fetch("http://localhost:3000/login-admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ usuario, senha })
        });

        const result = await response.json();

        if (response.ok && result.sucesso) {
          // guarda dados no navegador
          localStorage.setItem("token", result.token);
          // Salva nome e sobrenome corretamente, nunca 'null' como string
          localStorage.setItem("nome", result.nome ? result.nome : "");
          localStorage.setItem("sobrenome", result.sobrenome ? result.sobrenome : "");
          localStorage.setItem("tipoUsuario", "Administrador");

          // redireciona para home
          window.location.href = "index.html";
        } else {
          if (mensagemErro) {
            mensagemErro.innerText = result.mensagem || "Usuário ou senha inválidos.";
            mensagemErro.style.color = "red";
          }
        }
      } catch (error) {
        console.error("Erro de conexão:", error);
        if (mensagemErro) {
          mensagemErro.innerText = "❌ Erro de conexão com servidor!";
          mensagemErro.style.color = "red";
        }
      }
    });
  }

  // ---------------- STATUS DE LOGIN ---------------- //
  const statusAdmin = document.getElementById("statusLogado");
  // Remover bloco de status apenas em páginas administrativas (por exemplo: admin-area, cadastro-admin, controle-estoque)
  const pathname = window.location.pathname.toLowerCase();
  const isAdminPage = pathname.includes('/html/admin') || pathname.includes('admin-area') || pathname.includes('cadastro-admin') || pathname.includes('controle-estoque') || pathname.includes('/admin-');
  // Não remover mais o bloco de status automaticamente em páginas admin.
  // Mantemos o elemento para permitir mostrar o botão ao lado do status.
  // Botão ao lado do status (pequeno) — mostrar quando status estiver visível
  try {
    const btnExitNear = document.getElementById('btnExitNearStatus');
    if (btnExitNear) {
      if (tipoUsuario === 'Administrador' && !isAdminPage) {
        btnExitNear.style.display = 'inline-flex';
      } else {
        btnExitNear.style.display = 'none';
      }
      btnExitNear.addEventListener('click', function () {
        try {
          localStorage.removeItem('tipoUsuario');
          localStorage.removeItem('token');
          localStorage.removeItem('nome');
          localStorage.removeItem('sobrenome');
          localStorage.removeItem('foto');
        } catch (e) { /* ignore */ }
        window.location.href = 'index.html';
      });
    }
  } catch (e) { /* ignore */ }

  // Botão pequeno à direita do status — aparece quando o status está visível
  try {
    const btnExitRight = document.getElementById('btnExitRight');
    if (btnExitRight) {
      // mostrar quando for administrador (em páginas públicas e admin-area também)
      if (tipoUsuario === 'Administrador') {
        btnExitRight.style.display = 'inline-flex';
      } else {
        btnExitRight.style.display = 'none';
      }
      btnExitRight.addEventListener('click', function () {
        try {
          localStorage.removeItem('tipoUsuario');
          localStorage.removeItem('token');
          localStorage.removeItem('nome');
          localStorage.removeItem('sobrenome');
          localStorage.removeItem('foto');
        } catch (e) { /* ignore */ }
        window.location.href = 'index.html';
      });
    }
  } catch (e) { /* ignore */ }

  // Botão externo (maior) para aparecer fora do bloco de status, à direita
  try {
    let btnOutside = document.getElementById('btnExitOutside');
    if (!btnOutside) {
      btnOutside = document.createElement('button');
      btnOutside.id = 'btnExitOutside';
      btnOutside.className = 'btn-exit-outside';
      btnOutside.textContent = 'Sair';
      const header = document.querySelector('header.site-header') || document.querySelector('header');
      // insert into header for absolute positioning
      if (header) header.appendChild(btnOutside);

      btnOutside.addEventListener('click', function () {
        try {
          localStorage.removeItem('tipoUsuario');
          localStorage.removeItem('token');
          localStorage.removeItem('nome');
          localStorage.removeItem('sobrenome');
          localStorage.removeItem('foto');
        } catch (e) { /* ignore */ }
        window.location.href = 'index.html';
      });

      // position it to the right outside the status box
      function positionBtnOutside() {
        try {
          const headerRect = header.getBoundingClientRect();
          const statusRect = statusAdmin ? statusAdmin.getBoundingClientRect() : null;
          if (!statusRect) return;
          // compute left relative to header
          const left = statusRect.right - headerRect.left + 12; // 12px gap
          const top = statusRect.top - headerRect.top + (statusRect.height/2) - (btnOutside.offsetHeight/2);
          btnOutside.style.position = 'absolute';
          btnOutside.style.left = `${left}px`;
          btnOutside.style.top = `${Math.max(top, 8)}px`;
          btnOutside.style.zIndex = 1500;
        } catch (e) { /* ignore */ }
      }

      window.addEventListener('resize', positionBtnOutside);
      // small delay to allow layout
      setTimeout(positionBtnOutside, 120);
    }
    try {
      if (btnOutside) btnOutside.style.display = (tipoUsuario === 'Administrador') ? 'inline-flex' : 'none';
    } catch (e) {}
  } catch (e) { /* ignore */ }
  // Garantir remoção de botão duplicado de saída em páginas admin
  try {
    const duplicateExit = document.getElementById('btnExitAdminPage');
    if (duplicateExit && duplicateExit.parentNode) {
      duplicateExit.parentNode.removeChild(duplicateExit);
    }
  } catch (e) { /* ignore */ }

  // Configura botão de logout do cabeçalho (visível quando houver usuário logado)
  try {
    const btnLogoutHeader = document.getElementById('btnLogoutHeader');
    if (btnLogoutHeader) {
      btnLogoutHeader.style.display = 'none';

      btnLogoutHeader.addEventListener('click', function () {
        try {
          localStorage.removeItem('tipoUsuario');
          localStorage.removeItem('token');
          localStorage.removeItem('nome');
          localStorage.removeItem('sobrenome');
          localStorage.removeItem('foto');
        } catch (e) { /* ignore */ }
        window.location.href = 'index.html';
      });
    }
  } catch (e) { /* ignore */ }
  // Botão de logout inline (lado esquerdo do status)
  try {
    const btnLogoutInline = document.getElementById('btnLogoutInline');
    if (btnLogoutInline) {
      // exibir somente quando for administrador e não estiver em páginas admin (evita duplicidade)
      if (tipoUsuario === 'Administrador' && !isAdminPage) {
        btnLogoutInline.style.display = 'inline-flex';
      } else {
        btnLogoutInline.style.display = 'none';
      }

      btnLogoutInline.addEventListener('click', function () {
        try {
          localStorage.removeItem('tipoUsuario');
          localStorage.removeItem('token');
          localStorage.removeItem('nome');
          localStorage.removeItem('sobrenome');
          localStorage.removeItem('foto');
        } catch (e) { /* ignore */ }
        // Recarrega página inicial após sair do modo admin
        window.location.href = 'index.html';
      });
    }
  } catch (e) { /* ignore */ }
  const nomeUsuario = document.getElementById("nomeUsuario");
  const logoutAdmin = document.getElementById("logout");
  const paginaAtual = window.location.pathname.toLowerCase();
  const isIndexPage = paginaAtual.endsWith('index.html') || paginaAtual === '/' || paginaAtual === '';

  const clienteStatus = document.getElementById("clienteStatus");
  const fotoCliente = document.getElementById("fotoCliente");
  const nomeCliente = document.getElementById("nomeCliente");
  const sobrenomeCliente = document.getElementById("sobrenomeCliente");
  const nomeCompletoEl = document.getElementById('nomeCompleto');
  const logoutCliente = document.getElementById("logoutBtn");

  const loginButtons = document.getElementById("loginButtons"); // 🔹 Botões de login

  // 🔹 Botões de administração
  const btnAddProduto = document.getElementById("btnAddProduto");
  const btnRemoverProduto = document.getElementById("btnRemoverProduto");
  const btnEditarProduto = document.getElementById("btnEditarProduto");

  // Verifica se há login armazenado de forma unificada
  let tipoUsuario = obterSessaoAtiva();

  // Marca o documento quando houver login para permitir CSS de alto impacto
  try {
    if (tipoUsuario) {
      document.body.classList.add('is-logged-in');
    } else {
      document.body.classList.remove('is-logged-in');
    }
    if (tipoUsuario === 'Administrador') {
      document.body.classList.add('is-admin-mode');
    } else {
      document.body.classList.remove('is-admin-mode');
    }
    if (tipoUsuario === 'Funcionario') {
      document.body.classList.add('is-funcionario-mode');
    } else {
      document.body.classList.remove('is-funcionario-mode');
    }
    if (tipoUsuario === 'Cliente') {
      document.body.classList.add('is-cliente-mode');
    } else {
      document.body.classList.remove('is-cliente-mode');
    }
  } catch (e) { /* ignore */ }

  // Tornar o nome/logo clicável para voltar à área administrativa
  try {
    if (tipoUsuario === 'Administrador') {
      const adminTargetSelectors = [
        '.logo-text.admin-name',
        '.logo .logo-text',
        '#nomeUsuario',
        '#statusLogado .status-text',
        '.logo-text'
      ];
      const redirectToAdmin = function () { window.location.href = '/html/admin-area.html'; };
      adminTargetSelectors.forEach(sel => {
        try {
          const el = document.querySelector(sel);
          if (el) {
            el.style.cursor = 'pointer';
            // remove previous handler guard
            try { el.removeEventListener && el.removeEventListener('click', redirectToAdmin); } catch(e){}
            el.addEventListener('click', redirectToAdmin);
          }
        } catch (e) { /* ignore */ }
      });
    }
  } catch (e) { /* ignore */ }

  if (tipoUsuario === "Administrador") {
    // Esconde o bloco antigo statusAdmin em páginas públicas e usa o chip elegante no header
    if (statusAdmin) {
      try { statusAdmin.style.setProperty('display', 'none', 'important'); } catch (e) {}
    }
    if (loginButtons) {
      loginButtons.style.setProperty('display', 'none', 'important');
      loginButtons.setAttribute('aria-hidden', 'true');
    }
    try {
      const headerEl = document.querySelector('header.site-header') || document.querySelector('header');
      if (headerEl) headerEl.querySelectorAll('.btn-login').forEach(el => el.remove());
    } catch (e) {}

    // Oculta status e botão sair do header (gerenciados pelo Drawer Menu)
    if (clienteStatus) {
      clienteStatus.style.setProperty('display', 'none', 'important');
      clienteStatus.remove();
    }
    if (logoutCliente) {
      logoutCliente.style.setProperty('display', 'none', 'important');
      logoutCliente.remove();
    }

    if (btnMinhaConta) btnMinhaConta.style.display = 'none';
    try { const adminLogout = document.getElementById('logout'); if (adminLogout) adminLogout.style.display = 'none'; } catch(e){}
    try { const headerLogout = document.getElementById('btnLogoutHeader'); if (headerLogout) headerLogout.style.display = 'none'; } catch(e) {}
    // Remove eventuais botões de login soltos no header
    try {
      const headerEl = document.querySelector('header.site-header') || document.querySelector('header');
      if (headerEl) headerEl.querySelectorAll('.btn-login').forEach(el => el.remove());
    } catch (e) {
      console.warn('Não foi possível remover botões de login soltos:', e);
    }

    // Mostra botões de administração
    if (btnAddProduto) btnAddProduto.style.display = "inline-block";
    if (btnRemoverProduto) btnRemoverProduto.style.display = "inline-block";
    if (btnEditarProduto) btnEditarProduto.style.display = "inline-block";

    // Esconde elementos de Ajuda para administradores
    try {
      document.querySelectorAll('.btn-ajuda, a[href$="ajuda.html"], nav.menu a[href*="ajuda.html"]').forEach(el => el.style.display = 'none');
    } catch (e) { /* ignore */ }

    // Mantém o menu estático oculto em favor do menu hambúrguer responsivo
    try {
      const nav = document.querySelector('nav.menu');
      if (nav) nav.style.display = 'none';
      if (!isIndexPage) {
        document.querySelectorAll('.top-buttons, .header-links, header .menu, header .nav, .site-nav').forEach(el => {
          try { el.style.display = 'none'; } catch(e) {}
        });
      }
    } catch (e) { /* ignore */ }

    // Esconder o ícone do carrinho especificamente na página de 'Gerenciar Produtos'
    try {
      const heading = document.querySelector('h1, h2');
      const headingText = heading ? (heading.textContent || '').trim().toLowerCase() : '';
      const path = window.location.pathname.toLowerCase();
      const isGerenciarPage = headingText.includes('gerenciar produtos') || path.includes('admin-area') || path.includes('loja.html');
      if (isGerenciarPage) {
        document.querySelectorAll('.cart-icon').forEach(el => { try { el.style.display = 'none'; } catch(e){} });
      }
    } catch (e) { /* ignore */ }

  } else if (tipoUsuario === "Cliente") {
    // Oculta completamente qualquer status ou botão sair do cabeçalho
    if (clienteStatus) {
      clienteStatus.style.setProperty('display', 'none', 'important');
      clienteStatus.remove();
    }
    if (logoutCliente) {
      logoutCliente.style.setProperty('display', 'none', 'important');
      logoutCliente.remove();
    }
    if (loginButtons) {
      loginButtons.style.setProperty('display', 'none', 'important');
      loginButtons.setAttribute('aria-hidden', 'true');
    }
    try {
      const headerEl = document.querySelector('header.site-header') || document.querySelector('header');
      if (headerEl) headerEl.querySelectorAll('.btn-login, #clienteStatus, #logoutBtn, .header-user, .btn-logout, #statusLogado, .status-admin').forEach(el => el.remove());
    } catch (e) {}

    // Esconde botões de administração
    if (btnAddProduto) btnAddProduto.style.display = "none";
    if (btnRemoverProduto) btnRemoverProduto.style.display = "none";
    if (btnEditarProduto) btnEditarProduto.style.display = "none";
    try { const nav = document.querySelector('nav.menu'); if (nav) nav.style.display = 'none'; } catch(e){}
    if (btnMinhaConta) btnMinhaConta.style.display = 'none';
    try { const adminLogout = document.getElementById('logout'); if (adminLogout) adminLogout.style.display = 'none'; } catch(e){}
  } else if (tipoUsuario === "Funcionario") {
    const isAreaPage = paginaAtual.includes('funcionario-area') || paginaAtual.includes('admin-area') || paginaAtual.includes('controle-estoque') || paginaAtual.includes('cadastro-') || paginaAtual.includes('/funcionario-');
    if (isAreaPage) {
      if (clienteStatus) {
        try { clienteStatus.classList.remove('show'); } catch(e) {}
        clienteStatus.style.display = 'none';
      }
      if (statusAdmin) statusAdmin.style.display = 'none';
      if (btnMinhaConta) btnMinhaConta.style.display = 'none';
      if (logoutCliente) logoutCliente.style.display = 'none';
      if (loginButtons) loginButtons.style.display = 'none';
      try {
        const nav = document.querySelector('nav.menu');
        if (nav) nav.style.display = 'none';
      } catch (e) {}

      // Garante que o logotipo mostre "Funcionário: <Nome>" no topo
      try {
        const logo = document.querySelector('.logo');
        if (logo) {
          const nome = (localStorage.getItem('nome') || '').trim();
          const sobrenome = (localStorage.getItem('sobrenome') || '').trim();
          const fullName = [nome, sobrenome].filter(Boolean).join(' ').trim() || 'Funcionário';
          const logoText = logo.querySelector('.logo-text') || logo;
          logoText.textContent = `Funcionário: ${fullName}`;
        }
      } catch (e) {}

      try {
        const headerEl = document.querySelector('header.site-header') || document.querySelector('header');
        if (headerEl) {
          headerEl.querySelectorAll('#logoutBtn, #adminBadgeExit, #btnLogoutHeader, #btnLogoutInline, #btnExitNearStatus, #btnExitRight, #logout, .header-logout, .admin-badge-exit, .btn-exit-admin, #clienteStatus, #statusLogado, .status-admin, .header-user').forEach(el => el.remove());

          // Garante que o botão Sair oficial esteja posicionado à direita
          let btnExitHeader = document.getElementById('btnExitHeader');
          if (!btnExitHeader) {
            btnExitHeader = document.createElement('button');
            btnExitHeader.id = 'btnExitHeader';
            btnExitHeader.className = 'btn-header-exit';
            btnExitHeader.type = 'button';
            btnExitHeader.title = 'Sair do modo funcionário';
            btnExitHeader.innerHTML = '<i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i><span>Sair</span>';
            headerEl.appendChild(btnExitHeader);
          }
          btnExitHeader.style.display = 'inline-flex';
          btnExitHeader.onclick = function(e) {
            e.preventDefault();
            localStorage.removeItem("tipoUsuario");
            localStorage.removeItem("token");
            localStorage.removeItem("nome");
            localStorage.removeItem("sobrenome");
            localStorage.removeItem("isAdmin");
            localStorage.removeItem("foto");
            localStorage.removeItem("fotoMime");
            const isHtmlDir = window.location.pathname.includes('/html/');
            window.location.href = isHtmlDir ? '../index.html' : './index.html';
            window.location.href = isHtmlDir ? 'index.html' : './index.html';
          };
        }
      } catch (e) {}
      return;
    }

    // 🔹 Mostra status funcionário apenas em páginas públicas (como index.html, loja.html)
    // Oculta completamente status ou botão sair do cabeçalho
    if (clienteStatus) {
      clienteStatus.style.setProperty('display', 'none', 'important');
      clienteStatus.remove();
    }
    let btnSairFuncionario = document.getElementById('logoutBtn');
    if (btnSairFuncionario) {
      btnSairFuncionario.style.setProperty('display', 'none', 'important');
      btnSairFuncionario.remove();
    }
    if (loginButtons) {
      loginButtons.style.setProperty('display', 'none', 'important');
      loginButtons.setAttribute('aria-hidden', 'true');
    }
    if (statusAdmin) statusAdmin.style.display = "none";
    try {
      const headerEl = document.querySelector('header.site-header') || document.querySelector('header');
      if (headerEl) headerEl.querySelectorAll('.btn-login, #clienteStatus, #logoutBtn, .header-user, .btn-logout, #statusLogado, .status-admin').forEach(el => el.remove());
    } catch (e) {}

    // Esconde botões de administração
    if (btnAddProduto) btnAddProduto.style.display = "none";
    if (btnRemoverProduto) btnRemoverProduto.style.display = "none";
    if (btnEditarProduto) btnEditarProduto.style.display = "none";
    try { const nav = document.querySelector('nav.menu'); if (nav) nav.style.display = 'none'; } catch(e){}
    if (btnMinhaConta) btnMinhaConta.style.display = 'none';

    try { const adminLogout = document.getElementById('logout'); if (adminLogout) adminLogout.style.display = 'none'; } catch(e){}
  } else {
    // usuário não logado: garantir estado de 'deslogado' visível
    try {
      if (clienteStatus) {
        clienteStatus.style.setProperty('display', 'none', 'important');
        clienteStatus.classList.remove('show');
      }
      const lbOut = document.getElementById('logoutBtn');
      if (lbOut) {
        lbOut.style.setProperty('display', 'none', 'important');
      }
      if (statusAdmin) statusAdmin.style.display = 'none';
      if (btnMinhaConta) btnMinhaConta.style.display = 'none';
      if (logoutCliente) logoutCliente.style.setProperty('display', 'none', 'important');
      const lb = ensureLoginButtonsExistAndShow();
      if (lb) {
        lb.style.removeProperty('display');
        lb.style.display = 'flex';
        lb.style.marginLeft = 'auto';
        try { const nav = document.querySelector('nav.menu'); if (nav) nav.style.display = 'none'; } catch(e){}
      }
    } catch (e) { /* ignore */ }
  }

    // Garantir que o badge de admin não seja mostrado para usuários não-admin
    try {
      const adminBadge = document.getElementById('adminBadge');
      if (adminBadge && tipoUsuario !== 'Administrador') {
        adminBadge.style.display = 'none';
      }
    } catch (e) { /* ignore */ }

  // Logout admin
if (logoutAdmin) {
  logoutAdmin.addEventListener("click", () => {
    const keys = [
      'tipoUsuario', 'token', 'nome', 'sobrenome', 'isAdmin',
      'foto', 'fotoMime', 'clienteCPF', 'email', 'clienteEmail',
      'clienteTelefone', 'clienteId', 'activeClienteSession',
      'userPhotoDataUrl', 'mix_user_photo', 'fotoPerfil'
    ];
    keys.forEach(k => { try { localStorage.removeItem(k); } catch(err){} });
    try { sessionStorage.clear(); } catch(err){}

    try {
      if (typeof removeClientStatusElement === 'function') removeClientStatusElement();
      if (statusAdmin) statusAdmin.style.display = 'none';
      ensureLoginButtonsExistAndShow();
    } catch (e) { /* ignore */ }
    const isHtmlDir = window.location.pathname.includes('/html/');
    window.location.href = isHtmlDir ? '../index.html?deslogar=1' : './index.html?deslogar=1';
  });
}

// Logout cliente e funcionário
if (logoutCliente) {
  logoutCliente.addEventListener("click", (e) => {
    e.preventDefault();
    const keys = [
      'tipoUsuario', 'token', 'nome', 'sobrenome', 'isAdmin',
      'foto', 'fotoMime', 'clienteCPF', 'email', 'clienteEmail',
      'clienteTelefone', 'clienteId', 'activeClienteSession',
      'userPhotoDataUrl', 'mix_user_photo', 'fotoPerfil'
    ];
    keys.forEach(k => { try { localStorage.removeItem(k); } catch(err){} });
    try { sessionStorage.clear(); } catch(err){}

    try {
      if (typeof removeClientStatusElement === 'function') removeClientStatusElement();
      if (statusAdmin) statusAdmin.style.display = 'none';
      ensureLoginButtonsExistAndShow();
    } catch (e) { /* ignore */ }
    const isHtmlDir = window.location.pathname.includes('/html/');
    window.location.href = isHtmlDir ? '../index.html?deslogar=1' : './index.html?deslogar=1';
  });
}

  // Garantia final: remove permanentemente botões de login do cabeçalho
  try {
    const headerEl = document.querySelector('header.site-header') || document.querySelector('header');
    if (headerEl) {
      headerEl.querySelectorAll('#loginButtons, .btn-login').forEach(el => el.remove());
    }
  } catch (e) { /* ignore */ }

// Mostrar/ocultar blocos "Contato" no rodapé conforme estado de login
(function toggleFooterContato() {
  try {
    const allFooterLinks = Array.from(document.querySelectorAll('.footer-links'));
    const contatoBlocks = allFooterLinks.filter(el => {
      const h4 = el.querySelector('h4');
      return h4 && h4.textContent.trim().toLowerCase() === 'contato';
    });

    // Mostrar 'Ajuda' apenas para clientes (não para administradores)
    const isLogged = tipoUsuario === 'Cliente';
    contatoBlocks.forEach(el => {
      el.style.display = isLogged ? '' : 'none';
    });

    // Mostrar/ocultar link 'Ajuda' no menu principal conforme estado de login
    try {
      const ajudaLink = document.querySelector('nav.menu a[href="ajuda.html"], nav.menu a[href="/html/ajuda.html"]');
      if (ajudaLink) ajudaLink.style.display = isLogged ? '' : 'none';
    } catch (e) { /* ignore */ }
  } catch (e) {
    console.warn('toggleFooterContato falhou:', e);
  }
})();

  // Garante que o link 'Ajuda' esteja posicionado logo após 'Trocas e Devoluções' quando logado
  function ensureHelpPosition(isLogged) {
    try {
      const nav = document.querySelector('nav.menu');
      if (!nav) return;
      const ul = nav.querySelector('ul');
      if (!ul) return;

      // procura o <li> com o link de trocas
      const trocasAnchor = ul.querySelector('a[href="termos-de-servico.html"], a[href="/html/termos-de-servico.html"]');
      const ajudaAnchor = ul.querySelector('a[href="ajuda.html"], a[href="/html/ajuda.html"]');

      if (!isLogged) {
        // esconder ou remover ajuda
        if (ajudaAnchor && ajudaAnchor.parentElement) {
          ajudaAnchor.parentElement.style.display = 'none';
        }
        return;
      }

      // quando logado, garantir que exista o item Ajuda
      let ajudaLi;
      if (ajudaAnchor && ajudaAnchor.parentElement) {
        ajudaLi = ajudaAnchor.parentElement;
        ajudaLi.style.display = '';
      } else {
        // criar li > a
        ajudaLi = document.createElement('li');
        const a = document.createElement('a');
        a.href = 'ajuda.html';
        a.innerHTML = '<i class="fa-solid fa-circle-question menu-link-icon" aria-hidden="true"></i><span>Ajuda</span>';
        a.className = '';
        ajudaLi.appendChild(a);
      }

      // inserir após o elemento de trocas se possível
      if (trocasAnchor && trocasAnchor.parentElement && trocasAnchor.parentElement.parentElement === ul) {
        const trocasLi = trocasAnchor.parentElement;
        if (trocasLi.nextSibling) ul.insertBefore(ajudaLi, trocasLi.nextSibling);
        else ul.appendChild(ajudaLi);
      } else {
        // fallback: manter no final do menu
        if (!ul.contains(ajudaLi)) ul.appendChild(ajudaLi);
      }
    } catch (e) {
      // ignore
    }
  }

  // Mostrar/ocultar global do botão Ajuda: apenas clientes devem ver
  try {
    const isCliente = tipoUsuario === 'Cliente';
    document.querySelectorAll('.btn-ajuda, a[href$="ajuda.html"], nav.menu a[href*="ajuda.html"]').forEach(el => {
      el.style.display = isCliente ? '' : 'none';
    });
  } catch (e) { /* ignore */ }

  // chamar inicialmente com o estado atual
  try { ensureHelpPosition(!!tipoUsuario); } catch (e) { /* ignore */ }

  // Destacar link do menu correspondente à página atual
  (function markCurrentMenuLink() {
    try {
      const path = window.location.pathname.split('/').pop().toLowerCase();
      if (!path) return;
      document.querySelectorAll('nav.menu a').forEach(a => {
        const href = (a.getAttribute('href') || '').split('/').pop().toLowerCase();
        if (!href) return;
        if (href === path || (path === 'index.html' && (href === 'index.html' || href === '/'))) {
          a.classList.add('menu-active');
        }
      });
    } catch (e) { /* ignore */ }
  })();

  // Garante que botões de login ou status/logout nunca apareçam no cabeçalho
  (function enforceHeaderCleanliness() {
    let attempts = 0;
    const maxAttempts = 10;
    const interval = 120; // ms
    const id = setInterval(() => {
      attempts++;
      try {
        const headerEl = document.querySelector('header.site-header') || document.querySelector('header');
        if (headerEl) {
          headerEl.querySelectorAll('#loginButtons, .btn-login, #clienteStatus, #logoutBtn, .header-user, .btn-logout, #statusLogado, .status-admin').forEach(el => el.remove());
        }
      } catch (e) { /* ignore */ }
      if (attempts >= maxAttempts) clearInterval(id);
    }, interval);
  })();

});


