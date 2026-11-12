const fs = require('fs');

// Fix HTML links
const files = ['src/public/produto.html', 'src/public/html/produto.html'];
for (const f of files) {
  try {
    let t = fs.readFileSync(f, 'utf8');
    t = t.replace('transition:0.3s;"', 'transition:0.3s; white-space:nowrap;"');
    t = t.replace('Cadastrar-se</button>', 'Cadastrar-se</button>');
    fs.writeFileSync(f, t);
    console.log('Fixed inline CSS in ' + f);
  } catch(e) { console.error(e); }
}

const cssFile = 'src/public/css/comentarios.css';
try {
  let css = fs.readFileSync(cssFile, 'utf8');
  if (!css.includes('.btn-ir-cadastro')) {
    css += '\n\n/* Cadastrar button in popup */\n.btn-ir-cadastro {\n  white-space: nowrap !important;\n}\n';
    fs.writeFileSync(cssFile, css);
    console.log('Fixed CSS in comentarios.css');
  }
} catch(e) {}
