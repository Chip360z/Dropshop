document.addEventListener("DOMContentLoaded", () => {
  const tipo = (localStorage.getItem("tipoUsuario") || '').toLowerCase();

  if (tipo !== "administrador" && tipo !== "admin") {
    const isHtmlDir = window.location.pathname.includes('/html/');
    window.location.href = isHtmlDir ? 'admin-login.html' : 'html/admin-login.html';
    return;
  }

  const nav = document.querySelector('nav.menu');
  const loginButtons = document.getElementById('loginButtons');
  const menuToggle = document.getElementById('menuToggle');

  if (nav) nav.style.display = 'none';
  if (loginButtons) loginButtons.style.display = 'none';
  if (menuToggle) menuToggle.style.display = 'none';

  // Helpers de Foto e Backend
  function resolvePhotoUrl(raw, fallbackMime) {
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

  function getStoredAdminPhoto() {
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
      reader.onerror = () => reject(reader.error || new Error('NÃ£o foi possÃ­vel ler a imagem.'));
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

  function getApiBases() {
    const { protocol, hostname } = window.location;
    const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
    const bases = [];
    if (isLocalHost && window.location.port === '3000') bases.push(window.location.origin);
    if (isLocalHost || window.location.protocol === 'file:') {
      bases.push(`${protocol}//localhost:3000`, `${protocol}//127.0.0.1:3000`);
    } else {
      bases.push(window.location.origin);
    }
    return Array.from(new Set(bases)).map(b => b.replace(/\/$/, ''));
  }

  // 1. PersonalizaÃ§Ã£o do Nome do Administrador
  try {
    const nome = (localStorage.getItem("nome") || "").trim();
    const sobrenome = (localStorage.getItem("sobrenome") || "").trim();
    const nomeCompleto = [nome, sobrenome].filter(Boolean).join(" ").trim() || "Rodrigo Cezar";

    const heroNomeEl = document.getElementById("heroAdminNome");
    if (heroNomeEl) heroNomeEl.textContent = nomeCompleto;

    const adminHeroNomeEl = document.getElementById("adminHeroNome");
    if (adminHeroNomeEl) adminHeroNomeEl.textContent = nomeCompleto;

    const nomeUsuarioEl = document.getElementById("nomeUsuario");
    if (nomeUsuarioEl) nomeUsuarioEl.textContent = nomeCompleto;
  } catch (err) {
    console.warn("Erro ao carregar dados do admin:", err);
  }

  // 2. Data e RelÃ³gio em Tempo Real (ex: Domingo, 26 de Setembro de 2026 â€¢ 22:15:30)
  function atualizarDataHorarioAdmin() {
    const dateEl = document.getElementById("adminCurrentDate");
    if (!dateEl) return;
    try {
      const agora = new Date();
      const formatador = new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      });
      const dataExtenso = formatador.format(agora);
      const dataCapitalizada = dataExtenso.charAt(0).toUpperCase() + dataExtenso.slice(1);
      const horas = String(agora.getHours()).padStart(2, '0');
      const minutos = String(agora.getMinutes()).padStart(2, '0');
      const segundos = String(agora.getSeconds()).padStart(2, '0');
      const horaFormatada = `${horas}:${minutos}:${segundos}`;
      dateEl.textContent = `${dataCapitalizada} â€¢ ${horaFormatada}`;
    } catch (err) {
      console.warn("Erro ao formatar data/horÃ¡rio:", err);
    }
  }
  atualizarDataHorarioAdmin();
  setInterval(atualizarDataHorarioAdmin, 1000);

  // 3. Foto do Administrador (Carregamento e AlteraÃ§Ã£o)
  const heroFoto = document.getElementById("adminHeroFoto");
  const heroFallbackIcon = document.getElementById("adminPhotoFallbackIcon");
  const fotoInput = document.getElementById("adminFotoInput");
  const fotoStatus = document.getElementById("adminFotoStatus");
  const heroProfile = document.getElementById("adminHeroProfile");

  function setFotoStatus(texto, statusTipo) {
    if (!fotoStatus) return;
    fotoStatus.textContent = texto || '';
    fotoStatus.classList.toggle('is-error', statusTipo === 'erro');
    fotoStatus.classList.toggle('is-success', statusTipo === 'sucesso');
  }

  function setAdminPhoto(photoUrl) {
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
    }
    if (heroProfile) heroProfile.style.display = 'flex';
  }

  try {
    const initialPhoto = getStoredAdminPhoto();
    setAdminPhoto(initialPhoto);
  } catch (e) {
    setAdminPhoto('');
  }

  if (fotoInput) {
    fotoInput.addEventListener('change', async () => {
      const file = fotoInput.files && fotoInput.files[0];
      if (!file) return;

      if (!file.type || !file.type.startsWith('image/')) {
        setFotoStatus('Escolha uma imagem vÃ¡lida.', 'erro');
        fotoInput.value = '';
        return;
      }

      if (file.size > 8 * 1024 * 1024) {
        setFotoStatus('Use uma imagem de atÃ© 8 MB.', 'erro');
        fotoInput.value = '';
        return;
      }

      let previewUrl = '';
      try {
        previewUrl = await readFileAsDataUrl(file);
      } catch (error) {
        setFotoStatus('NÃ£o foi possÃ­vel carregar a foto.', 'erro');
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

      setAdminPhoto(previewUrl);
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
            setAdminPhoto(apiDataUrl);
            break;
          }
        } catch (error) {
          // MantÃ©m foto salva localmente
        }
      }
    });
  }

  // 4. Contagem real de produtos para o KPI do Hero
  async function carregarContadorProdutos() {
    const kpiEl = document.getElementById("kpiTotalProdutos");
    if (!kpiEl) return;

    try {
      if (window.location.port !== '5501') {
        const apiBase = (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') && window.location.port !== '3000'
          ? 'http://localhost:3000'
          : '';
        const res = await fetch(`${apiBase}/api/produtos`);
        if (res.ok) {
          const dados = await res.json();
          if (dados && Array.isArray(dados.produtos)) {
            kpiEl.textContent = String(dados.produtos.length);
            return;
          }
        }
      }
    } catch (e) {
      // Falha de rede suave, tenta ler do localStorage
    }

    try {
      const locais = JSON.parse(localStorage.getItem("produtosLoja") || localStorage.getItem("loja") || "[]");
      if (Array.isArray(locais) && locais.length) {
        kpiEl.textContent = String(locais.length);
        return;
      }
    } catch (e) {}

    kpiEl.textContent = "12";
  }
  carregarContadorProdutos();

  // 5. Sistema Interativo de Filtro por Categorias
  try {
    const tabs = document.querySelectorAll(".filter-tab");
    const cards = document.querySelectorAll("#adminCardsGrid .admin-card");

    tabs.forEach(tab => {
      tab.addEventListener("click", () => {
        tabs.forEach(t => t.classList.remove("active"));
        tab.classList.add("active");

        const filter = tab.getAttribute("data-filter") || "all";

        cards.forEach(card => {
          const category = card.getAttribute("data-category") || "";
          if (filter === "all" || category.includes(filter)) {
            card.style.display = "flex";
            card.style.opacity = "0";
            card.style.transform = "scale(0.96)";
            requestAnimationFrame(() => {
              card.style.transition = "opacity 0.28s ease, transform 0.28s ease";
              card.style.opacity = "1";
              card.style.transform = "scale(1)";
            });
          } else {
            card.style.display = "none";
          }
        });
      });
    });
  } catch (err) {
    console.warn("Erro ao configurar filtros:", err);
  }

  // 6. Limpeza de botÃµes duplicados e configuraÃ§Ã£o de Logout
  function removerBotoesDuplicados() {
    try {
      const exits = document.querySelectorAll("#btnExitAdminPage, #btnExitOutside, #btnExitNearStatus, #btnExitRight, .btn-exit-admin:not(#adminBadgeExit)");
      exits.forEach(el => el.remove());
    } catch (e) {}
  }
  removerBotoesDuplicados();
  setTimeout(removerBotoesDuplicados, 100);
  setTimeout(removerBotoesDuplicados, 300);

  const logoutButtons = document.querySelectorAll("#adminBadgeExit, #btnExitAdminPage, #btnExitHeader, #logout");
  logoutButtons.forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const keys = [
        'tipoUsuario', 'token', 'nome', 'sobrenome', 'isAdmin',
        'foto', 'fotoMime', 'fotoPerfil', 'userPhotoDataUrl', 'mix_user_photo',
        'clienteId', 'clienteCPF', 'email', 'clienteEmail', 'clienteTelefone',
        'activeClienteSession'
      ];
      keys.forEach(k => { try { localStorage.removeItem(k); } catch(err){} });
      try { sessionStorage.clear(); } catch(err){}
      window.location.href = "index.html";
    });
  });
});