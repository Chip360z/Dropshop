const fs = require('fs');

const files = ['src/public/js/script-vitrine.js', 'src/public/js/carrossel-destaques.js'];

files.forEach(f => {
  let js = fs.readFileSync(f, 'utf8');
  // Subsitutir a lógica falha
  js = js.replace(/let isOferta = \(pAntigo > pAtual.*?;/g, "let isOferta = produto.superOferta === true || produto.superOferta === 'true';");
  fs.writeFileSync(f, js);
});
