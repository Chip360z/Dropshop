const fs = require('fs');
const files = ['src/public/produto.html', 'src/public/html/produto.html'];
for (const f of files) {
  try {
    let t = fs.readFileSync(f, 'utf8');
    t = t.replace('Cadastrar-se', 'Cadastrar&#8209;se');
    fs.writeFileSync(f, t);
    console.log('Fixed hyphen in ' + f);
  } catch(e) {}
}
