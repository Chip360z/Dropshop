/**
 * Sistema Unificado de Notificação com Som (Web Audio API) e Badge Visual para Cards Executivos:
 * 1. Pedidos dos Clientes
 * 2. Reclamações dos Clientes (SAC)
 * 3. Central de Conversas (Chat ao Vivo)
 * 4. Webmail MIX Mail (Gmail)
 */

(function () {
  'use strict';

  // Verifica se o ambiente atual é o computador local do desenvolvedor (localhost / 127.0.0.1 / file://)
  function ehAmbienteLocalDev() {
    try {
      const host = window.location.hostname.toLowerCase();
      const protocol = window.location.protocol.toLowerCase();

      // Permite ao admin habilitar botões de teste na hospedagem se passar ?teste=1 na URL
      if (window.location.search.includes('dev=1') || window.location.search.includes('teste=1')) {
        return true;
      }

      return host === 'localhost' || host === '127.0.0.1' || host === '::1' || protocol === 'file:';
    } catch (e) {
      return false;
    }
  }

  // Configuração dos cards que possuem notificação ativa
  const CONFIG = {
    pedido: {
      tituloCard: 'Pedidos dos Clientes',
      badgeId: 'badgeNovosPedidos',
      countId: 'countNovosPedidos',
      keyCount: 'novosPedidosNotificacaoCount',
      keyEvent: 'novoPedidoNotificacaoEvent',
      linkAdmin: 'admin-pedidos.html',
      linkFunc: 'funcionario-pedidos.html',
      toastTitulo: '🛍️ Novo Pedido Recebido!',
      toastIcone: 'fa-cart-shopping',
      freqs: [587.33, 880.00] // D5 -> A5
    },
    reclamacao: {
      tituloCard: 'Reclamações dos Clientes',
      badgeId: 'badgeNovasReclamacoes',
      countId: 'countNovasReclamacoes',
      keyCount: 'novasReclamacoesNotificacaoCount',
      keyEvent: 'novaReclamacaoNotificacaoEvent',
      linkAdmin: 'admin-reclamacoes.html',
      linkFunc: 'funcionario-reclamacoes.html',
      toastTitulo: '📩 Nova Reclamação / SAC!',
      toastIcone: 'fa-headset',
      freqs: [659.25, 987.77] // E5 -> B5
    },
    conversa: {
      tituloCard: 'Central de Conversas',
      aliases: ['Central de Conversas', 'Central de Atendimento'],
      badgeId: 'badgeNovasConversas',
      countId: 'countNovasConversas',
      keyCount: 'novasConversasNotificacaoCount',
      keyEvent: 'novaConversaNotificacaoEvent',
      linkAdmin: 'admin-chat-center.html',
      linkFunc: 'admin-chat-center.html',
      toastTitulo: '💬 Novo Atendimento / Mensagem!',
      toastIcone: 'fa-headset',
      freqs: [783.99, 1046.50] // G5 -> C6
    },
    email: {
      tituloCard: 'Webmail MIX Mail (Gmail)',
      badgeId: 'badgeNovosEmails',
      countId: 'countNovosEmails',
      keyCount: 'novosEmailsNotificacaoCount',
      keyEvent: 'novoEmailNotificacaoEvent',
      linkAdmin: 'email.html',
      linkFunc: 'email.html',
      toastTitulo: '📧 Novo E-mail Recebido!',
      toastIcone: 'fa-envelope',
      freqs: [523.25, 783.99] // C5 -> G5
    }
  };

  // Contexto de Áudio Reaproveitável
  let audioCtx = null;

  function obterContextoAudio() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // Toca o som de notificação (Chime comercial suave via Web Audio API)
  window.tocarSomNotificacao = function (tipo = 'pedido') {
    try {
      const cfg = CONFIG[tipo] || CONFIG.pedido;
      const ctx = obterContextoAudio();
      if (!ctx) return;

      const agora = ctx.currentTime;
      const freqs = cfg.freqs || [587.33, 880];

      // Nota 1
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freqs[0], agora);
      gain1.gain.setValueAtTime(0.35, agora);
      gain1.gain.exponentialRampToValueAtTime(0.0001, agora + 0.5);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(agora);
      osc1.stop(agora + 0.5);

      // Nota 2 com leve atraso
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freqs[1], agora + 0.12);
      gain2.gain.setValueAtTime(0.45, agora + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.0001, agora + 0.9);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(agora + 0.12);
      osc2.stop(agora + 0.9);
    } catch (err) {
      console.warn('[notificacao-cards] Erro ao tocar áudio:', err);
    }
  };

  // Alias retrocompatível
  window.tocarSomNotificacaoPedido = function() {
    window.tocarSomNotificacao('pedido');
  };

  // Disparadores de Notificação por Tipo
  function dispararNotificacaoGenerica(tipo, dados) {
    try {
      const cfg = CONFIG[tipo];
      if (!cfg) return;

      const atual = parseInt(localStorage.getItem(cfg.keyCount) || '0', 10);
      const novoTotal = atual + 1;
      localStorage.setItem(cfg.keyCount, novoTotal.toString());
      localStorage.setItem(cfg.keyEvent, JSON.stringify({
        timestamp: Date.now(),
        tipo,
        dados: dados || null
      }));

      window.tocarSomNotificacao(tipo);
      atualizarBadgeEToast(tipo, novoTotal, dados);
    } catch (e) {
      console.error('[notificacao-cards] Erro ao disparar notificação:', e);
    }
  }

  window.dispararNotificacaoNovoPedido = function (dados) {
    dispararNotificacaoGenerica('pedido', dados);
  };

  window.dispararNotificacaoNovaReclamacao = function (dados) {
    dispararNotificacaoGenerica('reclamacao', dados);
  };

  window.dispararNotificacaoNovaConversa = function (dados) {
    dispararNotificacaoGenerica('conversa', dados);
  };

  window.dispararNotificacaoNovoEmail = function (dados) {
    dispararNotificacaoGenerica('email', dados);
  };

  // Limpa notificações por tipo
  window.limparNotificacoes = function (tipo) {
    try {
      const cfg = CONFIG[tipo];
      if (!cfg) return;
      localStorage.setItem(cfg.keyCount, '0');
      atualizarBadgeCard(tipo, 0);
    } catch (e) {}
  };

  window.limparNotificacoesPedidos = function () {
    window.limparNotificacoes('pedido');
  };

  // Garante a existência dos Badges e dos Botões de Teste (Botões de teste aparecem apenas localmente)
  function garantirExistenciaBadges() {
    const cards = document.querySelectorAll('.admin-card');
    const isLocalDev = ehAmbienteLocalDev();

    cards.forEach(card => {
      const tituloEl = card.querySelector('h2');
      if (!tituloEl) return;
      const textoTitulo = tituloEl.textContent.trim();

      let tipoEncontrado = null;
      Object.keys(CONFIG).forEach(tipo => {
        const cfg = CONFIG[tipo];
        if (textoTitulo.includes(cfg.tituloCard) || (cfg.aliases && cfg.aliases.some(a => textoTitulo.includes(a)))) {
          tipoEncontrado = tipo;
        }
      });

      if (tipoEncontrado) {
        const cfg = CONFIG[tipoEncontrado];
        const header = card.querySelector('.admin-card-header');
        if (header && !header.querySelector(`#${cfg.badgeId}`)) {
          let rightContainer = header.querySelector('.card-header-right');
          if (!rightContainer) {
            rightContainer = document.createElement('div');
            rightContainer.className = 'card-header-right';
            const badgeCategoria = header.querySelector('.card-category-badge');
            if (badgeCategoria) {
              header.removeChild(badgeCategoria);
              rightContainer.appendChild(badgeCategoria);
            }
            header.appendChild(rightContainer);
          }

          const badge = document.createElement('div');
          badge.id = cfg.badgeId;
          badge.className = 'card-notification-badge';
          badge.title = `Notificações de ${cfg.tituloCard}`;
          badge.innerHTML = `
            <i class="fa-solid fa-bell bell-icon-anim" aria-hidden="true"></i>
            <span class="badge-count" id="${cfg.countId}">0</span>
            <span class="pulse-ring"></span>
          `;
          rightContainer.insertBefore(badge, rightContainer.firstChild);

          badge.addEventListener('click', (e) => {
            e.stopPropagation();
            const path = window.location.pathname.toLowerCase();
            const isFunc = path.includes('funcionario');
            const isHtmlDir = path.includes('/html/');
            const target = isFunc ? cfg.linkFunc : cfg.linkAdmin;
            window.location.href = isHtmlDir ? target : `./${target}`;
          });
        }

        // Injeta botão de teste de som APENAS em ambiente local de desenvolvimento e NUNCA na área do funcionário
        const classTeste = `btn-teste-${tipoEncontrado}`;
        const isFuncionarioPage = window.location.pathname.toLowerCase().includes('funcionario') ||
                                  document.body.classList.contains('is-funcionario-mode') ||
                                  !!document.getElementById('funcionarioHeroProfile');

        if (isLocalDev && !isFuncionarioPage) {
          if (!card.querySelector(`.${classTeste}`)) {
            const btnTeste = document.createElement('button');
            btnTeste.type = 'button';
            btnTeste.className = `btn-teste-notificacao ${classTeste}`;
            btnTeste.title = `Testar notificação de ${cfg.tituloCard} (Visível apenas em dev local)`;
            btnTeste.innerHTML = '<i class="fa-solid fa-volume-high"></i> Testar Som & Notificação';
            
            btnTeste.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();

              const fakeDados = {
                id: 'EML-' + Math.floor(Math.random() * 89999 + 10000),
                de: 'Cliente Exemplo',
                assunto: 'Assunto de Teste Local',
                nome: 'Cliente Exemplo'
              };
              dispararNotificacaoGenerica(tipoEncontrado, fakeDados);
            });

            const link = card.querySelector('.admin-card-link');
            if (link) {
              card.insertBefore(btnTeste, link);
            } else {
              card.appendChild(btnTeste);
            }
          }
        } else {
          // Se estiver na hospedagem / produção OU na página de funcionário, remove o botão de teste
          const btnTesteExistente = card.querySelector(`.${classTeste}`);
          if (btnTesteExistente) btnTesteExistente.remove();
        }
      } else {
        // Se este card não deve ter notificação, remove qualquer badge ou botão de teste
        const badgeExistente = card.querySelector('.card-notification-badge');
        if (badgeExistente) badgeExistente.remove();
        const btnTesteExistente = card.querySelector('.btn-teste-notificacao');
        if (btnTesteExistente) btnTesteExistente.remove();
      }
    });

    // Failsafe: na área do funcionário, remove qualquer botão de teste remanescente
    if (window.location.pathname.toLowerCase().includes('funcionario') ||
        document.body.classList.contains('is-funcionario-mode') ||
        !!document.getElementById('funcionarioHeroProfile')) {
      document.querySelectorAll('.btn-teste-notificacao').forEach(btn => btn.remove());
    }
  }

  // Atualiza a aparência do Badge individual do Card
  function atualizarBadgeCard(tipo, quantidade) {
    garantirExistenciaBadges();

    const cfg = CONFIG[tipo];
    if (!cfg) return;

    const count = parseInt(quantidade || '0', 10);
    const badge = document.getElementById(cfg.badgeId);
    const countEl = document.getElementById(cfg.countId);

    if (badge && countEl) {
      badge.style.display = 'inline-flex';
      countEl.textContent = count > 99 ? '99+' : count;

      if (count > 0) {
        badge.classList.add('tem-notificacao');
        badge.title = `${count} nova(s) notificação(ões) pendente(s) em ${cfg.tituloCard}!`;
      } else {
        badge.classList.remove('tem-notificacao');
        badge.title = `Nenhuma notificação pendente em ${cfg.tituloCard}.`;
      }
    }
  }

  // Exibe Toast Popup Flutuante
  function exibirToastNotificacao(tipo, dados) {
    const cfg = CONFIG[tipo] || CONFIG.pedido;
    let toastContainer = document.getElementById('toastNotificationContainerGlobal');
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.id = 'toastNotificationContainerGlobal';
      toastContainer.className = 'toast-novo-pedido-container';
      document.body.appendChild(toastContainer);
    }

    const clienteNome = (dados && dados.cliente && dados.cliente.nome) ? dados.cliente.nome : (dados && dados.nome ? dados.nome : (dados && dados.de ? dados.de : 'Cliente'));
    const detalhe = (dados && dados.assunto) ? dados.assunto : ((dados && typeof dados.total === 'number') ? dados.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Nova Mensagem');

    const toastItem = document.createElement('div');
    toastItem.className = 'toast-novo-pedido-card';
    toastItem.innerHTML = `
      <div class="toast-novo-pedido-icon"><i class="fa-solid ${cfg.toastIcone}"></i></div>
      <div class="toast-novo-pedido-content">
        <strong>${cfg.toastTitulo}</strong>
        <span>${clienteNome}</span>
        <small><b>${detalhe}</b></small>
      </div>
      <button class="toast-novo-pedido-close" aria-label="Fechar">&times;</button>
    `;

    toastItem.querySelector('.toast-novo-pedido-close').addEventListener('click', () => {
      toastItem.classList.add('toast-exit');
      setTimeout(() => toastItem.remove(), 300);
    });

    toastItem.addEventListener('click', (e) => {
      if (e.target.classList.contains('toast-novo-pedido-close')) return;
      const path = window.location.pathname.toLowerCase();
      const isFunc = path.includes('funcionario');
      const isHtmlDir = path.includes('/html/');
      const target = isFunc ? cfg.linkFunc : cfg.linkAdmin;
      window.location.href = isHtmlDir ? target : `./${target}`;
    });

    toastContainer.appendChild(toastItem);

    setTimeout(() => {
      if (toastItem && toastItem.parentNode) {
        toastItem.classList.add('toast-exit');
        setTimeout(() => toastItem.remove(), 350);
      }
    }, 8000);
  }

  function atualizarBadgeEToast(tipo, count, dados) {
    atualizarBadgeCard(tipo, count);
    if (dados) {
      exibirToastNotificacao(tipo, dados);
    }
  }

  // Inicialização do DOM
  function inicializar() {
    garantirExistenciaBadges();

    const path = window.location.pathname.toLowerCase();

    // Limpa a notificação correspondente à página atual
    if (path.includes('admin-pedidos') || path.includes('funcionario-pedidos')) {
      window.limparNotificacoes('pedido');
    }
    if (path.includes('admin-reclamacoes') || path.includes('funcionario-reclamacoes')) {
      window.limparNotificacoes('reclamacao');
    }
    if (path.includes('admin-chat') || path.includes('funcionario-chat')) {
      window.limparNotificacoes('conversa');
    }
    if (path.includes('email.html')) {
      window.limparNotificacoes('email');
    }

    // Atualiza badges de todos os cards
    Object.keys(CONFIG).forEach(tipo => {
      const cfg = CONFIG[tipo];
      const countAtual = parseInt(localStorage.getItem(cfg.keyCount) || '0', 10);
      atualizarBadgeCard(tipo, countAtual);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
  } else {
    inicializar();
  }

  // Sincronização entre abas via Storage Event
  window.addEventListener('storage', (event) => {
    Object.keys(CONFIG).forEach(tipo => {
      const cfg = CONFIG[tipo];
      if (event.key === cfg.keyEvent && event.newValue) {
        try {
          const payload = JSON.parse(event.newValue);
          const countAtual = parseInt(localStorage.getItem(cfg.keyCount) || '0', 10);
          window.tocarSomNotificacao(tipo);
          atualizarBadgeEToast(tipo, countAtual, payload ? payload.dados : null);
        } catch (e) {}
      } else if (event.key === cfg.keyCount) {
        const countAtual = parseInt(event.newValue || '0', 10);
        atualizarBadgeCard(tipo, countAtual);
      }
    });
  });

  // Desbloqueio do AudioContext do navegador na primeira interação
  const desbloquearAudio = () => {
    obterContextoAudio();
    document.removeEventListener('click', desbloquearAudio);
    document.removeEventListener('keydown', desbloquearAudio);
    document.removeEventListener('touchstart', desbloquearAudio);
  };
  document.addEventListener('click', desbloquearAudio);
  document.addEventListener('keydown', desbloquearAudio);
  document.addEventListener('touchstart', desbloquearAudio);
})();
