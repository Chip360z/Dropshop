const fs = require('fs');
const files = ['src/public/index.html', 'src/public/loja.html'];

for (const f of files) {
  let t = fs.readFileSync(f, 'utf8');
  
  if (!t.includes('banner-ia.css')) {
    t = t.replace('</head>', '  <link rel="stylesheet" href="./css/banner-ia.css" />\n</head>');
  }
  
  if (!t.includes('banner-ia.js')) {
    t = t.replace('</body>', '  <script src="./js/banner-ia.js"></script>\n</body>');
  }
  
  fs.writeFileSync(f, t);
}
