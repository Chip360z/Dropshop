const fs = require('fs');
let html = fs.readFileSync('src/public/produto.html', 'utf8');

if (!html.includes('banner-ia.css')) {
  html = html.replace('</head>', '  <link rel="stylesheet" href="./css/banner-ia.css" />\n</head>');
}
if (!html.includes('banner-ia.js')) {
  html = html.replace('</body>', '  <script src="./js/banner-ia.js"></script>\n</body>');
}

fs.writeFileSync('src/public/produto.html', html);
