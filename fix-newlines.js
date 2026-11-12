const fs = require('fs');
const files = [
  'src/public/loja.html', 'src/public/index.html', 'src/public/produto.html',
  'src/public/html/loja.html', 'src/public/html/index.html', 'src/public/html/produto.html'
];
for(const f of files) {
  try {
    let t = fs.readFileSync(f, 'utf8');
    // Remove literal \n
    t = t.replace(/\\n\s*/g, '\n');
    fs.writeFileSync(f, t);
    console.log('Fixed newlines in ' + f);
  } catch(e) {}
}
