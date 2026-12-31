/**
 * MIX-PROMOÇÃO - Interações Visuais, Overlays e Filtros Dinâmicos
 * Arquivo: js/admin-cards.js
 */
document.addEventListener('DOMContentLoaded', function () {
  const cards = document.querySelectorAll('.admin-card');
  const filterTabs = document.querySelectorAll('.filter-tab');

  // 1. Efeito de Spotlight / Overlay de Luz Neon Dinâmica que segue o mouse
  cards.forEach(card => {
    if (!card.hasAttribute('tabindex')) card.setAttribute('tabindex', '0');

    card.addEventListener('mousemove', function (e) {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
    });

    card.addEventListener('mouseenter', function () {
      card.classList.add('is-hover');
    });

    card.addEventListener('mouseleave', function () {
      card.classList.remove('is-hover');
    });

    // Touch support para dispositivos móveis
    card.addEventListener('touchstart', function () { card.classList.add('is-hover'); }, { passive: true });
    card.addEventListener('touchend', function () {
      setTimeout(() => card.classList.remove('is-hover'), 400);
    }, { passive: true });
  });

  // 2. Sistema de Filtro Suave das Categorias de Módulos (com Animação)
  if (filterTabs.length && cards.length) {
    filterTabs.forEach(tab => {
      tab.addEventListener('click', function () {
        const filter = this.getAttribute('data-filter') || 'all';

        // Atualizar aba ativa
        filterTabs.forEach(t => t.classList.remove('active'));
        this.classList.add('active');

        // Filtrar cards com transição suave
        cards.forEach(card => {
          const category = card.getAttribute('data-category') || '';
          const match = filter === 'all' || category.split(/\s+/).includes(filter);
          card.dataset.filterMatch = match ? 'true' : 'false';

          if (match) {
            card.classList.remove('is-filtered-out');
            card.style.setProperty('display', 'flex', 'important');
            card.style.opacity = '0';
            card.style.transform = 'translateY(15px) scale(0.97)';

            setTimeout(() => {
              if (card.dataset.filterMatch !== 'true') return;
              card.style.transition = 'opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1), transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)';
              card.style.opacity = '1';
              card.style.transform = 'translateY(0) scale(1)';
            }, 30);
          } else {
            card.style.opacity = '0';
            card.style.transform = 'translateY(-10px) scale(0.97)';
            setTimeout(() => {
              if (card.dataset.filterMatch === 'false') {
                card.classList.add('is-filtered-out');
                card.style.setProperty('display', 'none', 'important');
              }
            }, 250);
          }
        });
      });
    });
  }
});
