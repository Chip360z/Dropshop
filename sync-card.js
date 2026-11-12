const fs = require('fs');

// Apply card to the 'html' folder copy if it exists
try {
  let t = fs.readFileSync('src/public/html/admin-area.html', 'utf8');
  if (!t.includes('admin-marketing-ia.html')) {
    const c = 
<article class="admin-card card-theme-purple" data-category="marketing">
  <div class="admin-card-header">
    <div class="admin-card-icon"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i></div>
    <span class="card-category-badge" style="background: linear-gradient(135deg, #7c3aed, #db2777); color: white;">Marketing IA</span>
  </div>
  <h2>Campanhas com IA</h2>
  <p>Aprove campanhas de vendas e descontos sazonais geradas automaticamente pelo motor de IA Gemini.</p>
  <a class="admin-card-link" href="./admin-marketing-ia.html">
    Ver Campanhas <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
  </a>
</article>
;
    t = t.replace('id="adminCardsGrid">', 'id="adminCardsGrid">\\n' + c);
    fs.writeFileSync('src/public/html/admin-area.html', t);
    console.log('Added to html/admin-area.html');
  }
} catch(e) {}
