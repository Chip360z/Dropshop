const fs = require('fs');
let t = fs.readFileSync('src/public/admin-area.html', 'utf8');
const c = `\n<article class="admin-card card-theme-purple" data-category="marketing"><div class="admin-card-header"><div class="admin-card-icon"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i></div><span class="card-category-badge" style="background: linear-gradient(135deg, #7c3aed, #db2777); color: white;">Marketing IA</span></div><h2>Campanhas com IA</h2><p>Aprove campanhas de vendas e descontos sazonais geradas automaticamente pelo motor de IA Gemini.</p><a class="admin-card-link" href="./admin-marketing-ia.html">Ver Campanhas <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></article>`;
t = t.replace('theme-amber' data-category="vendas">', 'theme-amber' data-category="vendas">' + c);
t = t.replace('vendas e pedidos, dispare campanhas de marketing e configure a inteligência artificial da loja', 'vendas e pedidos, dispare campanhas de marketing e configure a inteligência artificial da loja');
fs.writeFileSync('src/public/admin-area.html', t);
