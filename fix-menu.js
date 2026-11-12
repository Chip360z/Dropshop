const fs = require('fs');
const files = [
  'src/public/loja.html', 'src/public/index.html', 'src/public/produto.html',
  'src/public/html/loja.html', 'src/public/html/index.html', 'src/public/html/produto.html'
];
for(const f of files) {
  try {
    let t = fs.readFileSync(f, 'utf8');
    if(!t.includes('id=\"menuToggle\"')) {
      t = t.replace('<div class=\"logo\">', '<button id=\"menuToggle\" class=\"menu-toggle\" aria-label=\"Abrir menu\"><i class=\"fa-solid fa-bars\"></i></button>\\n    <div class=\"logo\">');
      fs.writeFileSync(f, t);
      console.log('Added to ' + f);
    } else {
      console.log('Already in ' + f);
    }
  } catch(e) {}
}
