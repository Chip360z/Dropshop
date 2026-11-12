const fs = require('fs');
const files = [
  'src/public/loja.html', 'src/public/index.html', 'src/public/produto.html',
  'src/public/html/loja.html', 'src/public/html/index.html', 'src/public/html/produto.html'
];
for(const f of files) {
  try {
    let t = fs.readFileSync(f, 'utf8');
    // Fix literal \n
    t = t.replace('<button id=\"menuToggle\" class=\"menu-toggle\" aria-label=\"Abrir menu\"><i class=\"fa-solid fa-bars\"></i></button>\\n    <div class=\"logo\">', 
                  '<div style=\"display:flex; align-items:center; gap:10px;\">\\n      <button id=\"menuToggle\" class=\"menu-toggle\" style=\"margin-right:0;\" aria-label=\"Abrir menu\"><i class=\"fa-solid fa-bars\"></i></button>\\n      <div class=\"logo\">');
    t = t.replace('</span>\\n    </div> \\n\\n    <!-- Menu -->', '</span>\\n      </div>\\n    </div>\\n\\n    <!-- Menu -->');
    t = t.replace('</span>\\n    </div>   \\n\\n    <!-- Menu -->', '</span>\\n      </div>\\n    </div>\\n\\n    <!-- Menu -->');
    fs.writeFileSync(f, t);
    console.log('Fixed ' + f);
  } catch(e) {}
}
