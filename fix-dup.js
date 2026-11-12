const fs = require('fs');
let js = fs.readFileSync('src/public/js/script-vitrine.js', 'utf8');

js = js.replace(/\\s*let isOferta = \\(pAntigo > pAtual.*?(?=\\s*let isOferta = \\(pAntigo > pAtual && pAntigo > 0\\) \\|\\| \\(produto\\.desconto)/s, '');

// Verify
if (js.indexOf('let isOferta') === js.lastIndexOf('let isOferta')) {
  fs.writeFileSync('src/public/js/script-vitrine.js', js);
  console.log("Fixed duplicate!");
} else {
  console.log("Still duplicate!");
}
