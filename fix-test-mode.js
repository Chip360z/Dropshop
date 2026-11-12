const fs = require('fs');
let html = fs.readFileSync('src/public/admin-email-ia.html', 'utf8');

const newScript = `
    document.getElementById('btnTestMode').addEventListener('click', () => {
      const canvas = document.getElementById('emailCanvas');
      try {
        const produtos = JSON.parse(localStorage.getItem("loja")) || [];
        const promocoes = produtos.filter(p => p.desconto || p.superOferta || p.precoAntigo > p.precoAtual).slice(0, 4);
        
        let p1 = promocoes[0] || { nome: 'Produto Exemplo', precoAtual: '99.90', imagem: 'https://placehold.co/300' };
        let p2 = promocoes[1] || p1;
        let p3 = promocoes[2] || p1;
        let p4 = promocoes[3] || p2;

        const img = (p) => p.imagem || 'https://placehold.co/300x300';
        const prA = (p) => 'R$ ' + Number(p.precoAtual || p.preco || 0).toFixed(2).replace('.', ',');
        const desc = (p) => p.superOferta ? 'SUPER OFERTA' : (p.desconto ? String(p.desconto).replace('Desconto', 'OFF') : '-10% OFF');

        canvas.innerHTML = \`
          <div class="email-top-logo">MIX PROMOÇÃO</div>
          <div class="email-header">
            <div class="email-header-content">
              <h1>Destaques da<br>esta&ccedil;&atilde;o</h1>
            </div>
            <div class="email-hero-grid">
              <div class="email-hero-card">
                <img src="\${img(p1)}" class="email-hero-img">
                <div class="email-hero-badge">\${desc(p1)}</div>
                <div class="email-hero-price">\${prA(p1)}</div>
              </div>
            </div>
          </div>
          <div class="email-body">
            <a href="#" class="email-btn-veja">Veja as ofertas</a>
            <div class="email-product-grid">
              \${[p1, p2, p3, p4].map(p => \`
              <div class="email-product-card">
                <img src="\${img(p)}" class="email-product-image">
                <div class="email-product-price-row">
                  <span class="email-product-discount">\${desc(p)}</span>
                  <span class="email-product-new">\${prA(p)}</span>
                </div>
              </div>
              \`).join('')}
            </div>
          </div>
        \`;
        canvas.style.display = 'block';
      } catch (err) {
        console.error(err);
        alert('Erro ao carregar modo teste: ' + err.message);
      }
    });
`;

html = html.replace(/document\.getElementById\('btnTestMode'\)[\s\S]*?\}\);/, newScript.trim());
fs.writeFileSync('src/public/admin-email-ia.html', html);
console.log('Fixed Test Mode to use LocalStorage.');
