document.addEventListener('DOMContentLoaded', () => {
  try {
    window.scrollTo(0, 0);
    if (document.documentElement) document.documentElement.scrollLeft = 0;
    if (document.body) document.body.scrollLeft = 0;
  } catch (e) {}

  function unique(values) {
    return values.filter((value, index) => value && values.indexOf(value) === index);
  }

  function getApiBases() {
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
    const hostname = window.location.hostname;
    const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
    const rawBase = window.AUTH_SERVER || null;
    const isInvalidAuthServer = rawBase && (
      rawBase.includes('.html') ||
      rawBase.includes('/admin-login') ||
      rawBase.includes('/repos') ||
      /SEU_API_DOMAIN|your-api|example\.com/i.test(rawBase)
    );
    const bases = [];

    if (rawBase && !isInvalidAuthServer) bases.push(rawBase);
    if (isLocalHost && window.location.port === '3000') bases.push(window.location.origin);
    if (isLocalHost || window.location.protocol === 'file:') {
      bases.push(`${protocol}//localhost:3000`, `${protocol}//127.0.0.1:3000`);
    } else {
      bases.push(window.location.origin);
    }

    return unique(bases).map((base) => base.replace(/\/$/, ''));
  }

  function resolvePhotoUrl(raw, fallbackMime) {
    if (!raw || typeof raw !== 'string') return '';
    const p = raw.trim();
    if (!p || p === 'null' || p === 'undefined') return '';
    if (p.startsWith('data:image/')) return p;
    if (p.startsWith('http://') || p.startsWith('https://') || p.startsWith('blob:')) return p;
    if (p.startsWith('./') || p.startsWith('../') || (p.startsWith('/') && !p.startsWith('/9j/'))) {
      return p;
    }
    const mime = p.startsWith('/9j/') ? 'image/jpeg' : (p.startsWith('iVBOR') ? 'image/png' : (fallbackMime || 'image/jpeg'));
    return `data:${mime};base64,${p}`;
  }

  function getStoredEmployeePhoto() {
    const photo = localStorage.getItem('fotoPerfil') ||
                  localStorage.getItem('userPhotoDataUrl') ||
                  localStorage.getItem('mix_user_photo') ||
                  localStorage.getItem('foto') ||
                  '';
    const mime = localStorage.getItem('fotoMime') || 'image/jpeg';
    return resolvePhotoUrl(photo, mime);
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('Não foi possível ler a imagem.'));
      reader.readAsDataURL(file);
    });
  }

  function splitDataUrl(dataUrl, fallbackMime) {
    const match = String(dataUrl || '').match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    return {
      mime: match ? match[1] : fallbackMime || 'image/jpeg',
      base64: match ? match[2] : ''
    };
  }

  function logoutFuncionario() {
    const keys = [
      'tipoUsuario', 'token', 'nome', 'sobrenome', 'isAdmin',
      'foto', 'fotoMime', 'fotoPerfil', 'userPhotoDataUrl', 'mix_user_photo',
      'clienteId', 'clienteCPF', 'email', 'clienteEmail', 'clienteTelefone',
      'activeClienteSession'
    ];
    keys.forEach(k => {
      try { localStorage.removeItem(k); } catch (e) {}
    });
    try { sessionStorage.clear(); } catch (e) {}
    const isHtmlDir = window.location.pathname.includes('/html/');
    window.location.href = isHtmlDir ? 'login-funcionario.html' : './login-funcionario.html';
  }

  const tipoUsuario = (localStorage.getItem('tipoUsuario') || '').toLowerCase();
  if (tipoUsuario !== 'funcionario') {
    const isHtmlDir = window.location.pathname.includes('/html/');
    window.location.href = isHtmlDir ? 'login-funcionario.html' : 'html/login-funcionario.html';
    return;
  }

  const nav = document.querySelector('nav.menu');
  const loginButtons = document.getElementById('loginButtons');
  const menuToggle = document.getElementById('menuToggle');

  if (nav) nav.style.display = 'none';
  if (loginButtons) loginButtons.style.display = 'none';
  if (menuToggle) menuToggle.style.display = 'none';
  document.body.classList.add('is-funcionario-mode');

  const statusAdmin = document.getElementById('statusLogado');
  const btnLogoutHeader = document.getElementById('btnLogoutHeader');
  if (statusAdmin) statusAdmin.style.display = 'none';
  if (btnLogoutHeader) btnLogoutHeader.style.display = 'none';

  const nomeUsuario = document.getElementById('nomeUsuario');
  const heroProfile = document.getElementById('funcionarioHeroProfile');
  const heroFoto = document.getElementById('funcionarioHeroFoto');
  const heroFallbackIcon = document.getElementById('funcionarioPhotoFallbackIcon');
  const heroNome = document.getElementById('funcionarioHeroNome');
  const fotoInput = document.getElementById('funcionarioFotoInput');
  const fotoStatus = document.getElementById('funcionarioFotoStatus');
  const fotoEl = document.getElementById('fotoFuncionario');
  const nomeCompleto = [localStorage.getItem('nome') || '', localStorage.getItem('sobrenome') || ''].filter(Boolean).join(' ').trim() || 'Funcionário';

  function setFotoStatus(texto, tipo) {
    if (!fotoStatus) return;
    fotoStatus.textContent = texto || '';
    fotoStatus.classList.toggle('is-error', tipo === 'erro');
    fotoStatus.classList.toggle('is-success', tipo === 'sucesso');
  }

  function setFuncionarioPhoto(photoUrl) {
    const validUrl = resolvePhotoUrl(photoUrl, localStorage.getItem('fotoMime') || 'image/jpeg');
    if (validUrl) {
      if (heroFoto) {
        heroFoto.src = validUrl;
        heroFoto.style.setProperty('display', 'block', 'important');
        heroFoto.classList.remove('is-hidden');
        heroFoto.onerror = () => {
          heroFoto.removeAttribute('src');
          heroFoto.style.setProperty('display', 'none', 'important');
          heroFoto.classList.add('is-hidden');
          if (heroFallbackIcon) {
            heroFallbackIcon.style.setProperty('display', 'flex', 'important');
            heroFallbackIcon.classList.remove('is-hidden');
          }
        };
      }
      if (heroFallbackIcon) {
        heroFallbackIcon.style.setProperty('display', 'none', 'important');
        heroFallbackIcon.classList.add('is-hidden');
      }
      if (fotoEl) {
        fotoEl.src = validUrl;
        fotoEl.style.display = '';
      }
    } else {
      if (heroFoto) {
        heroFoto.removeAttribute('src');
        heroFoto.style.setProperty('display', 'none', 'important');
        heroFoto.classList.add('is-hidden');
      }
      if (heroFallbackIcon) {
        heroFallbackIcon.style.setProperty('display', 'flex', 'important');
        heroFallbackIcon.classList.remove('is-hidden');
      }
      if (fotoEl) {
        fotoEl.removeAttribute('src');
        fotoEl.style.display = 'none';
      }
    }
    if (heroProfile) heroProfile.style.display = 'flex';
  }

  if (nomeUsuario) nomeUsuario.textContent = nomeCompleto;
  if (heroNome) heroNome.textContent = nomeCompleto;

  // 1. Relógio e Data em tempo real
  function atualizarDataHorario() {
    const dateEl = document.getElementById("funcionarioCurrentDateTime");
    if (!dateEl) return;
    const agora = new Date();
    const formatoData = new Intl.DateTimeFormat("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(agora);
    const dataCapitalizada = formatoData.charAt(0).toUpperCase() + formatoData.slice(1);
    const hora = agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    dateEl.textContent = `${dataCapitalizada} • ${hora}`;
  }
  atualizarDataHorario();
  setInterval(atualizarDataHorario, 1000);

  // 2. Configura botão Sair no canto direito do cabeçalho
  try {
    const header = document.querySelector('header.site-header') || document.querySelector('header');
    if (header) {
      header.querySelectorAll('#logoutBtn, #adminBadgeExit, #btnLogoutHeader, #btnLogoutInline, #btnExitNearStatus, #btnExitRight, #logout, .header-logout, .admin-badge-exit, .btn-exit-admin, #clienteStatus, #statusLogado, .status-admin, .header-user').forEach(el => el.remove());

      let btnExit = document.getElementById('btnExitHeader');
      if (!btnExit) {
        btnExit = document.createElement('button');
        btnExit.id = 'btnExitHeader';
        btnExit.className = 'btn-header-exit';
        btnExit.type = 'button';
        btnExit.title = 'Sair do modo funcionário';
        btnExit.innerHTML = '<i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i><span>Sair</span>';
        header.appendChild(btnExit);
      }
      btnExit.style.display = 'inline-flex';
      btnExit.onclick = logoutFuncionario;
    }
  } catch (e) { /* ignore */ }

  // 3. Inicializa foto do funcionário
  try {
    const initialPhoto = getStoredEmployeePhoto();
    setFuncionarioPhoto(initialPhoto);
  } catch (e) {
    setFuncionarioPhoto('');
  }

  // 4. Alteração de foto
  if (fotoInput) {
    fotoInput.addEventListener('change', async () => {
      const file = fotoInput.files && fotoInput.files[0];
      if (!file) return;

      if (!file.type || !file.type.startsWith('image/')) {
        setFotoStatus('Escolha uma imagem válida.', 'erro');
        fotoInput.value = '';
        return;
      }

      if (file.size > 8 * 1024 * 1024) {
        setFotoStatus('Use uma imagem de até 8 MB.', 'erro');
        fotoInput.value = '';
        return;
      }

      let previewUrl = '';
      try {
        previewUrl = await readFileAsDataUrl(file);
      } catch (error) {
        setFotoStatus('Não foi possível carregar a foto.', 'erro');
        return;
      }

      const savedMime = file.type || 'image/jpeg';
      const savedBase64 = splitDataUrl(previewUrl, savedMime).base64;
      try {
        localStorage.setItem('foto', savedBase64);
        localStorage.setItem('fotoMime', savedMime);
        localStorage.setItem('fotoPerfil', previewUrl);
        localStorage.setItem('userPhotoDataUrl', previewUrl);
        localStorage.setItem('mix_user_photo', previewUrl);
        sessionStorage.setItem('foto', savedBase64);
      } catch (e) {
        console.warn('Erro ao salvar no localStorage:', e);
      }

      setFuncionarioPhoto(previewUrl);
      setFotoStatus('Foto salva com sucesso!', 'sucesso');
      fotoInput.value = '';

      const token = localStorage.getItem('token');
      if (!token) return;

      for (const base of getApiBases()) {
        try {
          const formData = new FormData();
          formData.append('foto', file);
          const response = await fetch(`${base}/api/admin/me/foto`, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${token}` },
            body: formData
          });
          const data = await response.json().catch(() => ({}));
          if (response.ok && data.sucesso) {
            const apiMime = data.fotoMime || savedMime;
            const apiBase64 = data.fotoBase64 || savedBase64;
            const apiDataUrl = data.fotoBase64 ? resolvePhotoUrl(apiBase64, apiMime) : previewUrl;
            localStorage.setItem('foto', apiBase64);
            localStorage.setItem('fotoMime', apiMime);
            localStorage.setItem('fotoPerfil', apiDataUrl);
            localStorage.setItem('userPhotoDataUrl', apiDataUrl);
            localStorage.setItem('mix_user_photo', apiDataUrl);
            setFuncionarioPhoto(apiDataUrl);
            break;
          }
        } catch (error) {
          // Ignora erro de backend pois a foto já foi salva localmente
        }
      }
    });
  }

  [
    document.getElementById('btnLogoutInline'),
    document.getElementById('btnExitNearStatus'),
    document.getElementById('btnExitRight'),
    document.getElementById('logout')
  ].forEach((button) => {
    if (button) button.addEventListener('click', logoutFuncionario);
  });

  // Atualiza cargo do funcionário no banner de segurança se disponível
  const securityCargoEl = document.getElementById('funcionarioSecurityCargo');
  if (securityCargoEl) {
    securityCargoEl.textContent = `Funcionário (${nomeCompleto})`;
  }

  // Filtragem por categorias dos módulos (se houver abas de filtro)
  try {
    const filterTabs = document.querySelectorAll('.filter-tab');
    const adminCards = document.querySelectorAll('#adminCardsGrid .admin-card, .admin-card');
    const countAllEl = document.querySelector('.filter-tab[data-filter="all"] .filter-count');

    if (countAllEl) {
      countAllEl.textContent = adminCards.length;
    }

    if (filterTabs && filterTabs.length > 0) {
      filterTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          filterTabs.forEach((t) => t.classList.remove('active'));
          tab.classList.add('active');

          const filterVal = tab.getAttribute('data-filter') || 'all';
          adminCards.forEach((card) => {
            const category = card.getAttribute('data-category') || '';
            if (filterVal === 'all' || category.includes(filterVal)) {
              card.style.display = 'flex';
              card.style.opacity = '0';
              card.style.transform = 'scale(0.96)';
              requestAnimationFrame(() => {
                card.style.transition = 'opacity 0.28s ease, transform 0.28s ease';
                card.style.opacity = '1';
                card.style.transform = 'scale(1)';
              });
            } else {
              card.style.display = 'none';
            }
          });
        });
      });
    }
  } catch (err) {
    console.warn('Erro ao configurar filtros:', err);
  }
});
