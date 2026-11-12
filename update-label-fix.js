const fs = require('fs');
const files = ['src/public/js/carrossel-destaques.js', 'src/public/js/script-vitrine.js'];
for (const f of files) {
  let js = fs.readFileSync(f, 'utf8');
  js = js.replace(/Super Oferta \? Termina em:/g, 'Super Oferta | Termina em:');
  js = js.replace(/Super Oferta . Termina em:/g, 'Super Oferta | Termina em:');
  fs.writeFileSync(f, js);
}
