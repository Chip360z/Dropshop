const fs = require('fs');
let js = fs.readFileSync('src/server.js', 'utf8');

js = js.replace(/Dropshop VIP/g, 'MIX PROMOÇÃO');
js = js.replace(/Destaques da<br>esta&ccedil;&atilde;o/g, 'Destaques da esta&ccedil;&atilde;o');

fs.writeFileSync('src/server.js', js);
console.log('Fixed server.js HTML generation.');
