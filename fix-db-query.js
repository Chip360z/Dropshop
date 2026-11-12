const fs = require('fs');
let js = fs.readFileSync('src/server.js', 'utf8');

const oldQuery = 'SELECT * FROM produtos WHERE desconto IS NOT NULL OR superOferta = 1 OR precoAntigo > preco ORDER BY RAND() LIMIT 4';
const newQuery = 'SELECT * FROM produtos WHERE desconto IS NOT NULL OR preco_antigo > preco_atual ORDER BY RAND() LIMIT 4';

js = js.replace(oldQuery, newQuery);

// Also let's fix the Test Mode template in admin-email-ia.html to use "MIX Promoção" as the user asked:
let html = fs.readFileSync('src/public/admin-email-ia.html', 'utf8');
html = html.replace('AliExpress VIP', 'MIX PROMOÇÃO');
fs.writeFileSync('src/public/admin-email-ia.html', html);
fs.writeFileSync('src/server.js', js);
console.log('Fixed DB query and Test Mode title.');
