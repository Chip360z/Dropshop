document.addEventListener('DOMContentLoaded', function () {
  // Ignorar páginas dedicadas de login, cadastro ou telas sem cabeçalho principal
  if (
    document.body.classList.contains('login-bg') ||
    document.querySelector('.login-container') ||
    document.querySelector('.logo-topo') ||
    document.querySelector('.cadastro-container') ||
    window.location.pathname.includes('login') ||
    window.location.pathname.includes('cadastro') ||
    window.location.pathname.includes('esqueci-senha')
  ) {
    return;
  }

  const header = document.querySelector('header.site-header') || document.querySelector('header.atendimento-header') || document.querySelector('header');
  if (!header || header.classList.contains('logo-topo')) return;

  const logo = header.querySelector('.logo');
  const loginButtons = header.querySelector('#loginButtons');

  const isComputadorLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.protocol === 'file:';
  if (isComputadorLocal) {
    try { localStorage.setItem('mix_dev_owner_pc', '1'); } catch (_) {}
  }
  const isComputadorAutorizado = isComputadorLocal;

  // Ajusta textos dos botões de login se existirem (oculta Admin/Funcionário fora deste computador)
  if (loginButtons) {
    const adminButton = loginButtons.querySelector('a.btn-login.admin[href*="admin-login.html"]');
    const funcionarioButton = loginButtons.querySelector('a.btn-login[href*="login-funcionario.html"]');

    if (adminButton) {
      if (isComputadorAutorizado) adminButton.innerHTML = '👤 Login Admin';
      else adminButton.style.display = 'none';
    }
    if (funcionarioButton) {
      if (isComputadorAutorizado) {
        funcionarioButton.classList.remove('admin');
        funcionarioButton.classList.add('funcionario');
        funcionarioButton.innerHTML = '👤 Login Funcionário';
      } else {
        funcionarioButton.style.display = 'none';
      }
    }
  }

  // 1. Criar ou Obter o Botão Hambúrguer Ultra Visível no Header
  let btn = header.querySelector('.menu-toggle');
  if (!btn) {
    btn = document.createElement('button');
    btn.className = 'menu-toggle';
    btn.id = 'menuToggle';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Abrir Menu');
    btn.innerHTML = `
      <span class="hamburger-box">
        <span class="hamburger-inner"></span>
      </span>
      <span class="menu-toggle-label">MENU</span>
    `;

    // Inserir à esquerda do nome do site (antes da div.logo)
    if (logo) {
      header.insertBefore(btn, logo);
    } else {
      header.prepend(btn);
    }
  } else {
    // Garante conteúdo visual e id corretos caso o botão já exista
    btn.id = 'menuToggle';
    if (!btn.querySelector('.hamburger-box')) {
      btn.innerHTML = `
        <span class="hamburger-box">
          <span class="hamburger-inner"></span>
        </span>
        <span class="menu-toggle-label">MENU</span>
      `;
    }
  }

  // 2. Criar ou Obter o Menu Painel Lateral Personalizado (Side Drawer)
  let overlay = document.getElementById('customDrawerOverlay');
  let panel = document.getElementById('customDrawerPanel');

  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'custom-drawer-overlay';
    overlay.id = 'customDrawerOverlay';
    document.body.appendChild(overlay);
  }

  if (!panel) {
    panel = document.createElement('aside');
    panel.className = 'custom-drawer-panel';
    panel.id = 'customDrawerPanel';
    document.body.appendChild(panel);
  }

  // Função para checar se o usuário está REALMENTE autenticado
  function isUserLoggedIn() {
    const rawTipo = (localStorage.getItem('tipoUsuario') || '').trim();
    const tipo = (rawTipo && rawTipo !== 'null' && rawTipo !== 'undefined') ? rawTipo : '';
    const token = (localStorage.getItem('token') || '').trim();
    const activeSession = sessionStorage.getItem('activeClienteSession') === '1' || localStorage.getItem('activeClienteSession') === '1';

    if (!tipo) return false;
    if (tipo === 'Cliente') {
      return !!(token || activeSession);
    }
    return !!token;
  }

  // Função para resolver URL/base64 de foto com segurança
  function resolveUserPhoto(raw, fallbackMime) {
    if (!raw || typeof raw !== 'string') return '';
    const p = raw.trim();
    if (!p || p === 'null' || p === 'undefined' || p.length < 10) return '';
    if (p.startsWith('data:image/')) return p;
    if (p.startsWith('http://') || p.startsWith('https://') || p.startsWith('blob:')) return p;
    if (p.startsWith('./') || p.startsWith('../') || (p.startsWith('/') && !p.startsWith('/9j/'))) {
      return p;
    }
    const mime = p.startsWith('/9j/')
      ? 'image/jpeg'
      : (p.startsWith('iVBOR')
        ? 'image/png'
        : (p.startsWith('R0lGOD')
          ? 'image/gif'
          : (p.startsWith('UklGR')
            ? 'image/webp'
            : (fallbackMime || 'image/jpeg'))));
    return `data:${mime};base64,${p}`;
  }

  // Função para renderizar/atualizar o conteúdo do drawer com base no estado do usuário
  function renderDrawerContent() {
    const isLogged = isUserLoggedIn();
    const rawTipo = (localStorage.getItem('tipoUsuario') || '').trim();
    const tipoUsuario = isLogged ? ((rawTipo && rawTipo !== 'null' && rawTipo !== 'undefined') ? rawTipo : 'Cliente') : '';
    const nome = isLogged ? (localStorage.getItem('nome') || '').trim() : '';
    const sobrenome = isLogged ? (localStorage.getItem('sobrenome') || '').trim() : '';
    const rawPhoto = isLogged ? (
      localStorage.getItem('fotoPerfil') ||
      localStorage.getItem('userPhotoDataUrl') ||
      localStorage.getItem('mix_user_photo') ||
      localStorage.getItem('foto') ||
      ''
    ) : '';
    const storedMime = (localStorage.getItem('fotoMime') || 'image/jpeg').trim();
    const fotoSrc = isLogged ? resolveUserPhoto(rawPhoto, storedMime) : '';

    const isHtmlDir = window.location.pathname.includes('/html/');
    const rootPath = isHtmlDir ? '../' : './';

    const rawTipoLower = tipoUsuario.toLowerCase();
    const isFuncionario = rawTipoLower === 'funcionario';
    const isAdmin = rawTipoLower === 'admin' || rawTipoLower === 'administrador';

    let userBadgeHtml = '';
    let navCardsHtml = '';
    let acessoContaHtml = '';

    if (isLogged) {
      // 1. USUÁRIO LOGADO
      const displayName = (nome || sobrenome) ? `${nome} ${sobrenome}`.trim() : (tipoUsuario ? tipoUsuario : 'Usuário Conectado');
      const roleText = tipoUsuario ? tipoUsuario.toUpperCase() : 'CLIENTE';

      const userInitials = (displayName || 'U')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part[0].toUpperCase())
        .join('') || '👤';

      let avatarContent = `<div class="drawer-user-avatar">${userInitials}</div>`;
      if (fotoSrc) {
        avatarContent = `
          <div class="drawer-user-avatar-wrap" style="position:relative; width:44px; height:44px; flex-shrink:0;">
            <img src="${fotoSrc}" alt="" class="drawer-user-img" style="width:44px; height:44px; border-radius:50%; object-fit:cover; display:block;" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='flex';" />
            <div class="drawer-user-avatar" style="display:none; width:44px; height:44px;">${userInitials}</div>
          </div>
        `;
      }

      if (isFuncionario) {
        // PERFIL FUNCIONÁRIO
        userBadgeHtml = `
          <div class="drawer-user-card">
            <div class="drawer-user-top">
              ${avatarContent}
              <div class="drawer-user-info">
                <strong class="drawer-user-name">${displayName}</strong>
                <span class="user-role-badge user-role-funcionario">${roleText}</span>
              </div>
            </div>
          </div>
        `;

        // CARDS OPERACIONAIS DO FUNCIONÁRIO (SEM NAVEGAÇÃO DA LOJA)
        navCardsHtml = `
          <span class="drawer-menu-title"><i class="fa-solid fa-briefcase"></i> Módulos do Funcionário</span>
          <ul class="drawer-nav-list drawer-funcionario-cards">
            <li><a href="${rootPath}admin-chat-center.html" class="drawer-nav-card"><i class="fa-solid fa-headset"></i> <span>Central de Atendimento</span></a></li>
          </ul>
        `;

        acessoContaHtml = `
          <span class="drawer-menu-title"><i class="fa-solid fa-user-gear"></i> Opções da Conta</span>
          <ul class="drawer-nav-list">
            <li><a href="${rootPath}funcionario-area.html"><i class="fa-solid fa-id-badge"></i> Área do Funcionário</a></li>
            <li><a href="#" id="drawerLogoutBtn" class="drawer-logout-link"><i class="fa-solid fa-right-from-bracket"></i> Sair da Conta</a></li>
          </ul>
        `;

      } else if (isAdmin) {
        // PERFIL ADMINISTRADOR
        userBadgeHtml = `
          <div class="drawer-user-card">
            <div class="drawer-user-top">
              ${avatarContent}
              <div class="drawer-user-info">
                <strong class="drawer-user-name">${displayName}</strong>
                <span class="user-role-badge user-role-admin">${roleText}</span>
              </div>
            </div>
          </div>
        `;

        navCardsHtml = `
          <span class="drawer-menu-title"><i class="fa-solid fa-crown"></i> Painel Geral</span>
          <ul class="drawer-nav-list drawer-admin-cards">
            <li><a href="${rootPath}admin-area.html" class="drawer-nav-card"><i class="fa-solid fa-gauge-high"></i> <span>Todos os Módulos</span></a></li>
          </ul>

          <span class="drawer-menu-title"><i class="fa-solid fa-boxes-stacked"></i> Gestão & Estoque</span>
          <ul class="drawer-nav-list drawer-admin-cards">
            <li><a href="${rootPath}admin-produtos.html" class="drawer-nav-card"><i class="fa-solid fa-pen-to-square"></i> <span>Editar & Excluir Produtos</span></a></li>
            <li><a href="${rootPath}controle-estoque.html" class="drawer-nav-card"><i class="fa-solid fa-warehouse"></i> <span>Controle de Estoque</span></a></li>
            <li><a href="${rootPath}admin-estatisticas.html" class="drawer-nav-card"><i class="fa-solid fa-chart-line"></i> <span>Estatísticas da Loja</span></a></li>
          </ul>

          <span class="drawer-menu-title"><i class="fa-solid fa-chart-line"></i> Vendas & Pedidos</span>
          <ul class="drawer-nav-list drawer-admin-cards">
            <li><a href="${rootPath}admin-financeiro.html" class="drawer-nav-card"><i class="fa-solid fa-sack-dollar"></i> <span>Lucros & Vendas Mensais</span></a></li>
            <li><a href="${rootPath}admin-pedidos.html" class="drawer-nav-card"><i class="fa-solid fa-clipboard-list"></i> <span>Pedidos dos Clientes</span></a></li>
            <li><a href="${rootPath}admin-etiquetas.html" class="drawer-nav-card"><i class="fa-solid fa-tags"></i> <span>Etiquetas p/ Fornecedor</span></a></li>
            <li><a href="${rootPath}admin-notas-fiscais.html" class="drawer-nav-card"><i class="fa-solid fa-file-invoice-dollar"></i> <span>Notas Fiscais (NF-e)</span></a></li>
          </ul>

          <span class="drawer-menu-title"><i class="fa-solid fa-headset"></i> Atendimento & IA</span>
          <ul class="drawer-nav-list drawer-admin-cards">
            <li><a href="${rootPath}admin-reclamacoes.html" class="drawer-nav-card"><i class="fa-solid fa-headset"></i> <span>SAC & Reclamações</span></a></li>
            <li><a href="${rootPath}admin-chat-center.html" class="drawer-nav-card"><i class="fa-solid fa-comments"></i> <span>Central de Conversas</span></a></li>
            <li><a href="${rootPath}admin-chatbot.html" class="drawer-nav-card"><i class="fa-solid fa-robot"></i> <span>Chatbot com IA</span></a></li>
            <li><a href="${rootPath}admin-avaliacoes.html" class="drawer-nav-card"><i class="fa-solid fa-star"></i> <span>Moderação de Avaliações</span></a></li>
          </ul>

          <span class="drawer-menu-title"><i class="fa-solid fa-bullhorn"></i> Marketing</span>
          <ul class="drawer-nav-list drawer-admin-cards">
            <li><a href="${rootPath}admin-whatsapp.html" class="drawer-nav-card"><i class="fab fa-whatsapp"></i> <span>WhatsApp Promocional</span></a></li>
            <li><a href="${rootPath}admin-instagram.html" class="drawer-nav-card"><i class="fab fa-instagram"></i> <span>Instagram Promocional</span></a></li>
            <li><a href="${rootPath}admin-emails.html" class="drawer-nav-card"><i class="fa-solid fa-envelope-open-text"></i> <span>E-mails Promocionais</span></a></li>
            <li><a href="${rootPath}admin-divulgacao.html" class="drawer-nav-card"><i class="fa-solid fa-bullhorn"></i> <span>Divulgação & Banners</span></a></li>
            <li><a href="${rootPath}admin-marketing-ia.html" class="drawer-nav-card"><i class="fa-solid fa-wand-magic-sparkles"></i> <span>Campanhas com IA</span></a></li>
          </ul>

          <span class="drawer-menu-title"><i class="fa-solid fa-users-gear"></i> Equipe & Sistema</span>
          <ul class="drawer-nav-list drawer-admin-cards">
            <li><a href="${rootPath}cadastro-funcionario.html" class="drawer-nav-card"><i class="fa-solid fa-user-plus"></i> <span>Cadastrar Funcionário</span></a></li>
            <li><a href="${rootPath}admin-banco-dados.html" class="drawer-nav-card"><i class="fa-solid fa-database"></i> <span>Banco de Dados & Nuvem</span></a></li>
          </ul>
        `;

        acessoContaHtml = `
          <span class="drawer-menu-title"><i class="fa-solid fa-user-gear"></i> Opções da Conta</span>
          <ul class="drawer-nav-list">
            <li><a href="${rootPath}admin-area.html"><i class="fa-solid fa-crown"></i> Painel Administrador</a></li>
            <li><a href="#" id="drawerLogoutBtn" class="drawer-logout-link"><i class="fa-solid fa-right-from-bracket"></i> Sair da Conta</a></li>
          </ul>
        `;

      } else {
        // PERFIL CLIENTE
        userBadgeHtml = `
          <div class="drawer-user-card">
            <div class="drawer-user-top">
              ${avatarContent}
              <div class="drawer-user-info">
                <strong class="drawer-user-name">${displayName}</strong>
                <span class="user-role-badge">${roleText}</span>
              </div>
            </div>
          </div>
        `;

        navCardsHtml = `
          <span class="drawer-menu-title"><i class="fa-solid fa-compass"></i> Navegação Principal</span>
          <ul class="drawer-nav-list">
            <li><a href="${rootPath}index.html"><i class="fa-solid fa-house"></i> Início</a></li>
            <li><a href="${rootPath}loja.html"><i class="fa-solid fa-store"></i> Nossa Loja</a></li>
            <li><a href="${rootPath}QuemSomos.html"><i class="fa-solid fa-circle-info"></i> Sobre Nós</a></li>
            <li><a href="${rootPath}termos-de-servico.html"><i class="fa-solid fa-file-contract"></i> Termos de Serviço</a></li>
            <li><a href="${rootPath}politica-reembolso.html"><i class="fa-solid fa-rotate-left"></i> Política de Reembolso</a></li>
            <li><a href="${rootPath}ajuda.html"><i class="fa-solid fa-circle-question"></i> Ajuda & Suporte</a></li>
          </ul>
        `;

        acessoContaHtml = `
          <span class="drawer-menu-title"><i class="fa-solid fa-user-gear"></i> Opções da Conta</span>
          <ul class="drawer-nav-list">
            <li><a href="${rootPath}meu-perfil.html"><i class="fa-solid fa-id-card"></i> Meu Perfil & Suporte</a></li>
            <li><a href="#" id="drawerLogoutBtn" class="drawer-logout-link"><i class="fa-solid fa-right-from-bracket"></i> Sair da Conta</a></li>
          </ul>
        `;
      }
    } else {
      // 2. USUÁRIO NÃO LOGADO: Botões um embaixo do outro (Entrar em cima, Cadastre-se Agora embaixo)
      userBadgeHtml = `
        <div class="drawer-guest-box">
          <div class="drawer-guest-header">
            <div class="drawer-guest-avatar"><i class="fa-solid fa-user-plus"></i></div>
            <div class="drawer-guest-texts">
              <strong class="drawer-guest-greeting">Não possui cadastro?</strong>
              <span class="drawer-guest-sub">Crie sua conta para aproveitar todas as promoções</span>
            </div>
          </div>
          <div class="drawer-guest-actions">
            <a href="${rootPath}login-cliente.html" class="drawer-btn-login">
              <i class="fa-solid fa-right-to-bracket"></i> <span>Entrar</span>
            </a>
            <a href="${rootPath}cadastro-cliente-novo.html" class="drawer-btn-register">
              <i class="fa-solid fa-user-plus"></i> <span>Cadastre-se Agora</span>
            </a>
          </div>
        </div>
      `;

      navCardsHtml = `
        <span class="drawer-menu-title"><i class="fa-solid fa-compass"></i> Navegação Principal</span>
        <ul class="drawer-nav-list">
          <li><a href="${rootPath}index.html"><i class="fa-solid fa-house"></i> Início</a></li>
          <li><a href="${rootPath}loja.html"><i class="fa-solid fa-store"></i> Nossa Loja</a></li>
          <li><a href="${rootPath}QuemSomos.html"><i class="fa-solid fa-circle-info"></i> Sobre Nós</a></li>
          <li><a href="${rootPath}termos-de-servico.html"><i class="fa-solid fa-file-contract"></i> Termos de Serviço</a></li>
          <li><a href="${rootPath}politica-reembolso.html"><i class="fa-solid fa-rotate-left"></i> Política de Reembolso</a></li>
          <li><a href="${rootPath}ajuda.html"><i class="fa-solid fa-circle-question"></i> Ajuda & Suporte</a></li>
        </ul>
      `;

      const botoesEquipeLocalHtml = isComputadorAutorizado
        ? `
          <li><a href="${rootPath}admin-login.html"><i class="fa-solid fa-crown"></i> Painel Administrador</a></li>
          <li><a href="${rootPath}login-funcionario.html"><i class="fa-solid fa-id-badge"></i> Acesso Funcionário</a></li>
        `
        : '';

      acessoContaHtml = `
        <span class="drawer-menu-title"><i class="fa-solid fa-user-lock"></i> Acesso & Cadastro</span>
        <ul class="drawer-nav-list">
          <li><a href="${rootPath}login-cliente.html"><i class="fa-solid fa-arrow-right-to-bracket"></i> Entrar na Conta</a></li>
          <li><a href="${rootPath}cadastro-cliente-novo.html" class="drawer-highlight-link"><i class="fa-solid fa-user-plus"></i> <strong>Cadastre-se Agora</strong></a></li>
          ${botoesEquipeLocalHtml}
        </ul>
      `;
    }

    panel.innerHTML = `
      <div class="drawer-header">
        <div class="drawer-logo">
          <span class="logo-icon">🛒</span>
          <span class="logo-text"><span class="mix">MIX</span><span class="promocao">PROMOÇÃO</span></span>
        </div>
        <button class="drawer-close-btn" id="drawerCloseBtn" aria-label="Fechar">&times;</button>
      </div>

      ${userBadgeHtml}

      <div class="drawer-body">
        ${navCardsHtml}
        ${acessoContaHtml}
      </div>

      <div class="drawer-footer">
        <p>🛒 <strong>MIX-PROMOÇÃO</strong> &copy; 2026</p>
      </div>
    `;

    // Fechar ao clicar no botão 'Fechar'
    const closeBtn = panel.querySelector('#drawerCloseBtn');
    if (closeBtn) {
      closeBtn.addEventListener('click', fecharMenuDrawer);
    }

    // Evento de Logout no drawer
    const drawerLogoutBtn = panel.querySelector('#drawerLogoutBtn');
    if (drawerLogoutBtn) {
      drawerLogoutBtn.addEventListener('click', function (e) {
        e.preventDefault();
        const keys = [
          'tipoUsuario', 'token', 'nome', 'sobrenome', 'isAdmin',
          'foto', 'fotoMime', 'clienteCPF', 'email', 'clienteEmail',
          'clienteTelefone', 'clienteId', 'activeClienteSession',
          'userPhotoDataUrl', 'mix_user_photo', 'fotoPerfil'
        ];
        keys.forEach(k => { try { localStorage.removeItem(k); } catch(err){} });
        try { sessionStorage.clear(); } catch(err){}
        const isDesktopExe = (navigator.userAgent && navigator.userAgent.indexOf('MixPromocaoAdminDesktop') !== -1) || window.mixDesktopApp === true;
        const isHtmlDir = window.location.pathname.includes('/html/');
        if (isDesktopExe) {
          window.location.href = isHtmlDir ? '../admin-login.html?deslogar=1' : './admin-login.html?deslogar=1';
        } else {
          window.location.href = isHtmlDir ? '../index.html?deslogar=1' : './index.html?deslogar=1';
        }
      });
    }

    // Fechar ao clicar em qualquer link do menu
    panel.querySelectorAll('a:not(#drawerLogoutBtn)').forEach(link => {
      link.addEventListener('click', fecharMenuDrawer);
    });
  }

  // Funções de abrir e fechar o menu lateral
  function abrirMenuDrawer() {
    renderDrawerContent();
    overlay.classList.add('active');
    panel.classList.add('active');
    btn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function fecharMenuDrawer() {
    overlay.classList.remove('active');
    panel.classList.remove('active');
    btn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  // Evento de clique no botão Hambúrguer
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    e.preventDefault();
    if (panel.classList.contains('active')) {
      fecharMenuDrawer();
    } else {
      abrirMenuDrawer();
    }
  });

  overlay.addEventListener('click', fecharMenuDrawer);

  // Suporte à tecla Esc
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel.classList.contains('active')) {
      fecharMenuDrawer();
    }
  });

  // Renderizar conteúdo inicial
  renderDrawerContent();
});
