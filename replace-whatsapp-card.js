const fs = require('fs');
let html = fs.readFileSync('src/public/admin-area.html', 'utf8');

const newCard = \
      <!-- 9. E-mail Promocional IA -->
      <article class="admin-card card-theme-orange" data-category="marketing">
        <div class="admin-card-header">
          <div class="admin-card-icon"><i class="fa-solid fa-envelope-open-text" aria-hidden="true" style="color: #ea580c;"></i></div>
          <span class="card-category-badge" style="background: linear-gradient(135deg, #ea580c, #f97316); color: white;">E-mail IA</span>
        </div>
        <h2>E-mails Promocionais</h2>
        <p>Dispare e-mails com ofertas estilizadas criadas pela Inteligência Artificial estilo AliExpress.</p>
        <a class="admin-card-link" href="./admin-email-ia.html">
          <span>Gerenciar E-mails</span>
          <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
        </a>
      </article>
\;

// Replace the WhatsApp article block
const startIdx = html.indexOf('<!-- 9. WhatsApp Promocional -->');
if (startIdx !== -1) {
  const endIdx = html.indexOf('</article>', startIdx) + '</article>'.length;
  html = html.substring(0, startIdx) + newCard + html.substring(endIdx);
  fs.writeFileSync('src/public/admin-area.html', html);
  console.log('Replaced successfully.');
} else {
  console.log('Could not find WhatsApp card.');
}
