const fs = require('fs');
const cssFile = 'src/public/css/comentarios.css';
try {
  let css = fs.readFileSync(cssFile, 'utf8');
  css = css.replace('width: 440px;', 'width: 580px; /* Aumentado para evitar quebra de linha no texto */');
  fs.writeFileSync(cssFile, css);
  console.log('Fixed width in comentarios.css');
} catch(e) {}
