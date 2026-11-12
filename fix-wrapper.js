const fs = require('fs');
const files = [
  'src/public/loja.html', 'src/public/index.html', 'src/public/produto.html',
  'src/public/html/loja.html', 'src/public/html/index.html', 'src/public/html/produto.html'
];
for(const f of files) {
  try {
    let t = fs.readFileSync(f, 'utf8');
    // We need to find </div> right before <!-- Menu --> and replace it with </div>\n    </div>
    t = t.replace(/<\/div>\s*<!-- Menu -->/, '</div>\n    </div>\n\n    <!-- Menu -->');
    fs.writeFileSync(f, t);
    console.log('Fixed wrapper in ' + f);
  } catch(e) {}
}
