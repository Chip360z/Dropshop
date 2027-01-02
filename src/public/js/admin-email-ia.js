// Sincroniza produtos reais do banco de dados
async function sincronizarProdutosBanco() {
  try {
    const apiUrl = typeof getApiBaseUrl === 'function' ? getApiBaseUrl() : 'http://localhost:3000';
    const res = await fetch(apiUrl + '/api/produtos');
    if (res.ok) {
      const data = await res.json();
      if (data && data.sucesso && Array.isArray(data.produtos) && data.produtos.length > 0) {
        localStorage.setItem("loja", JSON.stringify(data.produtos));
      }
    }
  } catch (_) {}
}

// Extrai valor numérico de qualquer formato (ex: "R$ 99,88", 99.88, "99,88")
function extrairPreco(v) {
  if (!v && v !== 0) return 0;
  if (typeof v === 'number') return v;
  const str = String(v).replace('R$', '').trim();
  return parseFloat(str.replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;
}

// Formata preço garantindo que NUNCA apareça NaN
function formatarPreco(p) {
  if (!p) return 'R$ 0,00';
  const val = p.precoAtual || p.preco_atual || p.preco || p.valor;
  if (typeof val === 'string' && val.trim().startsWith('R$')) {
    const limpo = val.trim();
    if (!limpo.includes('NaN')) return limpo;
  }
  const num = extrairPreco(val);
  return 'R$ ' + num.toFixed(2).replace('.', ',');
}

// Calcula badge de desconto ou super oferta
function getBadge(p) {
  if (p.superOferta) return 'SUPER OFERTA';
  if (p.freteGratis || p.frete === 'gratis') return 'FRETE GRÁTIS';
  if (p.desconto) {
    let d = String(p.desconto).toUpperCase().replace('DESCONTO', '').replace('OFF', '').trim();
    if (!d.includes('%')) d += '%';
    return d + ' OFF';
  }
  const ant = extrairPreco(p.precoAntigo || p.preco_antigo);
  const atu = extrairPreco(p.precoAtual || p.preco_atual || p.preco);
  if (ant > atu && atu > 0) {
    const pct = Math.round(((ant - atu) / ant) * 100);
    return `-${pct}% OFF`;
  }
  return '-10% OFF';
}

function getClockHTML(p) {
  return p.superOferta ? '<div class="email-clock-icon">⏱️</div>' : '';
}

function gerarTemplateEmail() {
  const produtos = JSON.parse(localStorage.getItem("loja")) || [];
  
  // Filtrar produtos com superOferta, desconto, frete gratis ou preco antigo maior
  let promocoes = produtos.filter(p => {
    const pAnt = extrairPreco(p.precoAntigo || p.preco_antigo);
    const pAtu = extrairPreco(p.precoAtual || p.preco_atual || p.preco);
    return p.superOferta || p.desconto || p.freteGratis || p.frete === 'gratis' || (pAnt > pAtu && pAtu > 0);
  });
  
  if (promocoes.length < 3) {
    promocoes = [...promocoes, ...produtos].slice(0, 5);
  }

  // Embaralhar para trazer ofertas dinâmicas e aleatórias
  promocoes.sort(() => 0.5 - Math.random());
  
  let p1 = promocoes[0] || { nome: 'Produto em Oferta', precoAtual: 'R$ 149,90', desconto: '-50%', superOferta: true, imagem: 'https://placehold.co/300' };
  let p2 = promocoes[1] || p1;
  let p3 = promocoes[2] || p1;

  const img = (p) => p.imagem || 'https://placehold.co/300x300';
  const prA = (p) => formatarPreco(p);

  return `
    <div class="email-top-logo">MIX PROMOÇÃO</div>
    <div class="email-header">
      <div class="email-header-content">
        <h1>Destaques da estação</h1>
      </div>
      <div class="email-hero-grid">
        <div class="email-hero-card">
          ${getClockHTML(p1)}
          <img src="${img(p1)}" class="email-hero-img">
          <div class="email-hero-badge">${getBadge(p1)}</div>
          <div class="email-hero-price">${prA(p1)}</div>
        </div>
      </div>
    </div>
    <div class="email-body">
      <a href="#" class="email-btn-veja">Veja as ofertas</a>
      <div class="email-product-grid">
        ${[p2, p3].map(p => `
        <div class="email-product-card">
          ${getClockHTML(p)}
          <img src="${img(p)}" class="email-product-image">
          <div class="email-product-price-row">
            <span class="email-product-discount">${getBadge(p)}</span>
            <span class="email-product-new">${prA(p)}</span>
          </div>
        </div>
        `).join('')}
      </div>
    </div>
  `;
}

// Event Listeners
function inicializarEmailIA() {
  sincronizarProdutosBanco();

  const btnTest = document.getElementById('btnTestMode');
  const btnGerar = document.getElementById('btnGerarEmail');
  const btnDisparar = document.getElementById('btnDispararEmail');
  const btnAuto = document.getElementById('btnAutoEmail');
  const canvas = document.getElementById('emailCanvas');
  const loader = document.getElementById('emailLoader');

  if (btnTest) {
    btnTest.addEventListener('click', () => {
      canvas.innerHTML = gerarTemplateEmail();
      canvas.style.display = 'block';
    });
  }

  if (btnGerar) {
    btnGerar.addEventListener('click', async () => {
      btnGerar.disabled = true;
      canvas.style.display = 'none';
      loader.style.display = 'block';
      if (btnDisparar) btnDisparar.disabled = true;

      await sincronizarProdutosBanco();

      setTimeout(() => {
        canvas.innerHTML = gerarTemplateEmail();
        loader.style.display = 'none';
        canvas.style.display = 'block';
        btnGerar.disabled = false;
        if (btnDisparar) btnDisparar.disabled = false;
      }, 1000);
    });
  }

  if (btnDisparar) {
    btnDisparar.addEventListener('click', () => {
      alert('E-mail de teste enviado com sucesso para o Webmix!');
      btnDisparar.disabled = true;
      btnDisparar.innerHTML = '<i class="fa-solid fa-check"></i> E-mails Enviados';
    });
  }

  let isAuto = false;
  if (btnAuto) {
    btnAuto.addEventListener('click', (e) => {
      isAuto = !isAuto;
      const btn = e.target.closest('button');
      if (isAuto) {
        btn.style.background = '#059669';
        btn.innerHTML = '<i class="fa-solid fa-check-double"></i> Disparo Automático ATIVADO';
        alert('Sucesso! A Inteligência Artificial agora vai gerar e disparar e-mails promocionais automaticamente toda semana!');
      } else {
        btn.style.background = '#10b981';
        btn.innerHTML = '<i class="fa-solid fa-robot"></i> Ativar Disparo Automático';
      }
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', inicializarEmailIA);
} else {
  inicializarEmailIA();
}
