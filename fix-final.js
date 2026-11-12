const fs = require('fs');

// --- 1. Fix admin-email-ia.html ---
let html = fs.readFileSync('src/public/admin-email-ia.html', 'utf8');

// Change button text and alert
html = html.replace('Disparar para Base', 'Disparo Teste (Webmix)');
html = html.replace("alert('E-mail enviado com sucesso para a fila de disparo! (Simulação)');", "alert('E-mail de teste enviado com sucesso para o Webmix!');");

// Fix Test Mode hardcoded template inside the JS
const oldTestMode = `
          <div class="email-top-logo">MIX PROMOÇÃO</div>
          <div class="email-header">
            <div class="email-header-content">
              <h1>Destaques da<br>esta&ccedil;&atilde;o</h1>
            </div>`;
const newTestMode = `
          <div class="email-top-logo">MIX PROMOÇÃO</div>
          <div class="email-header">
            <div class="email-header-content">
              <h1>Destaques da esta&ccedil;&atilde;o</h1>
            </div>`;
html = html.replace(oldTestMode, newTestMode);

// Make Test Mode show only 2 products instead of 4
html = html.replace(/\$\{\[p1, p2, p3, p4\]\.map/g, '${[p1, p2].map');

fs.writeFileSync('src/public/admin-email-ia.html', html);


// --- 2. Fix server.js ---
let js = fs.readFileSync('src/server.js', 'utf8');

// The line break was already removed in server.js but let's make sure it shows only 2 products
js = js.replace(/\$\{\[p1, p2, p3, p4\]\.map/g, '${[p1, p2].map');

// And ensure Dropshop VIP is gone just in case
js = js.replace(/Dropshop VIP/g, 'MIX PROMOÇÃO');

fs.writeFileSync('src/server.js', js);
console.log('Fixed button, text, and product count.');
