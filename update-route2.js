const fs = require('fs');
let js = fs.readFileSync('src/server.js', 'utf8');

const oldRoute = js.substring(js.indexOf("app.post('/api/marketing-ia/gerar-email'"), js.indexOf("});\n\napp.get('/api/marketing-ia/campanha-ativa'") + 3);

const newRoute = `app.get('/api/marketing-ia/gerar-email', async (req, res) => {
  try {
    const [produtos] = await pool.query("SELECT * FROM produtos WHERE desconto IS NOT NULL OR superOferta = 1 OR precoAntigo > preco ORDER BY RAND() LIMIT 4");
    
    if (!produtos || produtos.length === 0) {
      return res.status(400).json({ error: 'Nenhum produto em promoção encontrado no banco de dados.' });
    }

    let p1 = produtos[0];
    let p2 = produtos.length > 1 ? produtos[1] : produtos[0];
    let p3 = produtos.length > 2 ? produtos[2] : p1;
    let p4 = produtos.length > 3 ? produtos[3] : p2;

    const img = (p) => p.imagem || 'https://placehold.co/300x300';
    const prA = (p) => 'R$ ' + Number(p.preco || 0).toFixed(2).replace('.', ',');
    const desc = (p) => p.superOferta ? 'SUPER OFERTA' : (p.desconto ? p.desconto + '% OFF' : '-10%');

    const mockResponse = {
      titulo: 'Destaques da esta&ccedil;&atilde;o',
      subtitulo: '',
      copy: '',
      produtos_html: \`
        <div class="email-top-logo">Dropshop VIP</div>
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
      \`
    };

    setTimeout(() => res.json(mockResponse), 1500);
  } catch (error) {
    console.error("Erro gerar-email:", error);
    res.status(500).json({ error: 'Erro ao gerar email.' });
  }
});`;

if (oldRoute && js.includes(oldRoute)) {
  js = js.replace(oldRoute, newRoute);
  fs.writeFileSync('src/server.js', js);
  console.log('Route replaced.');
} else {
  console.log('Old route not found exactly.');
}
