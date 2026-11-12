const fs = require('fs');
let html = fs.readFileSync('src/public/admin-area.html', 'utf8');

const newCard = \
  <article class="admin-card card-theme-orange" data-category="marketing">
    <div class="admin-card-header">
      <div class="admin-card-icon"><i class="fa-solid fa-envelope-open-text" aria-hidden="true"></i></div>
      <span class="card-category-badge" style="background: linear-gradient(135deg, #ea580c, #f97316); color: white;">E-mail IA</span>
    </div>
    <h2>E-mails Promocionais</h2>
    <p>Dispare e-mails com ofertas estilizadas (estilo AliExpress) criadas pela Inteligência Artificial.</p>
    <a class="admin-card-link" href="./admin-email-ia.html">
      Gerenciar E-mails <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
    </a>
  </article>
\;

html = html.replace(/(<a class="admin-card-link" href="\.\/admin-marketing-ia\.html">[\s\S]*?<\/a>\s*<\/article>)/, "\\n\n" + newCard);

fs.writeFileSync('src/public/admin-area.html', html);
