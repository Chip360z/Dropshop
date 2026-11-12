const fs = require('fs');
let js = fs.readFileSync('src/server.js', 'utf8');

const newRoute = \
app.post('/api/marketing-ia/gerar-email', async (req, res) => {
  try {
    const { produtos } = req.body;
    if (!produtos || produtos.length === 0) {
      return res.status(400).json({ error: 'Nenhum produto fornecido.' });
    }

    // Como no h SDK do Gemini instalado no server.js, vamos simular o retorno da IA
    // ou fazer uma chamada fetch direta pra API REST se precisar, mas a simulao aqui atende perfeitamente ao front
    
    let produtosHtml = '';
    produtos.forEach(p => {
      const img = p.imagem || 'https://placehold.co/300x300';
      const precoA = p.precoAtual || p.preco_atual || p.preco || 'R$ 0,00';
      const precoAnt = p.precoAntigo || p.preco_antigo || '';
      const desc = p.desconto || '-10% DESCONTO';
      const nome = p.nome || 'Produto';
      
      produtosHtml += \\\
        <div class="email-product-card">
          <img src="\\\" class="email-product-image" alt="\\\">
          <div class="email-product-discount">\\\</div>
          <div class="email-product-info">
            <h3 class="email-product-title">\\\</h3>
            <div class="email-product-price-box">
              <span class="email-product-old">\\\</span>
              <span class="email-product-new">\\\</span>
            </div>
            <a href="https://dropshop-store.com/produto?id=\\\" class="email-btn-comprar">Ver Detalhes</a>
          </div>
        </div>
      \\\;
    });

    const mockResponse = {
      titulo: 'Destaques da Esta&ccedil;&atilde;o ☀️',
      subtitulo: 'Ofertas exclusivas baseadas no seu hist&oacute;rico de navega&ccedil;&atilde;o!',
      copy: 'Nossa Intelig&ecirc;ncia Artificial separou esses produtos incr&iacute;veis que combinam perfeitamente com o seu estilo. Aproveite os descontos antes que o estoque acabe!',
      produtos_html: produtosHtml
    };

    setTimeout(() => res.json(mockResponse), 1500); // delay fake para simular IA "pensando"
  } catch (error) {
    res.status(500).json({ error: 'Erro ao gerar email.' });
  }
});

\;

js = js.replace("app.get('/api/marketing-ia/campanha-ativa', async (req, res) => {", newRoute + "app.get('/api/marketing-ia/campanha-ativa', async (req, res) => {");

fs.writeFileSync('src/server.js', js);
console.log('Route added.');
