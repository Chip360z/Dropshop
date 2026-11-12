const fs = require('fs');
const files = [
  'src/public/loja.html', 'src/public/index.html', 'src/public/produto.html',
  'src/public/html/loja.html', 'src/public/html/index.html', 'src/public/html/produto.html'
];
for(const f of files) {
  try {
    let t = fs.readFileSync(f, 'utf8');
    if(!t.includes('responsive-nav.js')) {
      t = t.replace('</body>', '<script src=\"./js/responsive-nav.js\"></script>\\n</body>');
      fs.writeFileSync(f, t);
      console.log('Added responsive-nav to ' + f);
    } else {
      console.log('Already has responsive-nav: ' + f);
    }
  } catch(e) {}
}
