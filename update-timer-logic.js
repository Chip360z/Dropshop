const fs = require('fs');

const files = ['src/public/js/script-vitrine.js', 'src/public/js/carrossel-destaques.js'];

files.forEach(f => {
  let js = fs.readFileSync(f, 'utf8');
  js = js.replace(/Date\.now\(\) \+ 6 \* 3600000/g, "Date.now() + (Number(produto.superOfertaTempo) || 6) * 3600000");
  fs.writeFileSync(f, js);
});
