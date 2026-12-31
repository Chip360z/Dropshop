// Botão flutuante de voltar ao topo
(function() {
  function criarBtnTopo() {
    if (document.getElementById('btnTopo')) return;
    const btn = document.createElement('button');
    btn.id = 'btnTopo';
    btn.title = 'Voltar ao topo';
    btn.innerHTML = '<i class="fas fa-arrow-up"></i>';
    document.body.appendChild(btn);
    btn.onclick = function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  }
  function garantirFooterFeatures() {
    const footer = document.querySelector('.site-footer');
    if (!footer || footer.querySelector('.footer-features')) return;

    const features = document.createElement('div');
    features.className = 'footer-features';
    features.innerHTML = `
      <div class="footer-features-inner">
        <div class="feature-item">
          <div class="feature-icon"><i class="fa-solid fa-truck-fast"></i></div>
          <div class="feature-text">
            <h4>Frete Grátis</h4>
            <p>Em compras acima de R$ 100</p>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon"><i class="fa-solid fa-shield-halved"></i></div>
          <div class="feature-text">
            <h4>Compra 100% Segura</h4>
            <p>Seus dados protegidos por SSL</p>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon"><i class="fa-solid fa-credit-card"></i></div>
          <div class="feature-text">
            <h4>Até 12x no Cartão</h4>
            <p>Ou com desconto no PIX</p>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon"><i class="fa-solid fa-rotate-left"></i></div>
          <div class="feature-text">
            <h4>Troca Sem Complicação</h4>
            <p>7 dias para trocas fáceis</p>
          </div>
        </div>
      </div>
    `;

    const topBar = footer.querySelector('.footer-top-bar');
    if (topBar && topBar.nextSibling) {
      footer.insertBefore(features, topBar.nextSibling);
    } else if (topBar) {
      footer.appendChild(features);
    } else {
      footer.insertBefore(features, footer.firstChild);
    }
  }

  criarBtnTopo();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', garantirFooterFeatures);
  } else {
    garantirFooterFeatures();
  }
  window.addEventListener('scroll', function() {
    const btn = document.getElementById('btnTopo');
    if (!btn) return;
    if (window.scrollY > 350) {
      btn.classList.add('show');
    } else {
      btn.classList.remove('show');
      btn.style.display = 'none';
      setTimeout(() => { btn.style.display = ''; }, 300);
    }
  });
})();
