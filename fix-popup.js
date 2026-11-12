const fs = require('fs');
const files = ['src/public/produto.html', 'src/public/html/produto.html'];
for (const f of files) {
  try {
    let t = fs.readFileSync(f, 'utf8');
    t = t.replace("'./cadastro.html'
"./cadastro-cliente-novo.html );
    fs.writeFileSync(f, t);
    console.log('Fixed link in ' + f);
  } catch(e) {}
}

const cssFile = 'src/public/css/comentarios.css';
let css = fs.readFileSync(cssFile, 'utf8');
css = css.replace('.popup-login-actions {', '.popup-login-actions {\n  flex-wrap: wrap;');
css = css.replace('.btn-ir-login {', '.btn-ir-login {\n  white-space: nowrap;');
css = css.replace('.btn-cancelar-login {', '.btn-cancelar-login {\n  white-space: nowrap;');
fs.writeFileSync(cssFile, css);
console.log('Fixed CSS');

