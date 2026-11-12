const fs = require('fs');
let css = fs.readFileSync('src/public/css/style-vitrine.css', 'utf8');

const badgeCss = \
.super-oferta-badge {
  background: linear-gradient(135deg, #f43f5e, #e11d48);
  color: #fff;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  box-shadow: 0 4px 10px rgba(225, 29, 72, 0.4);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 5px;
}
.super-oferta-badge i {
  font-size: 12px;
  color: #fbbf24;
}
\;

if (!css.includes('super-oferta-badge')) {
  css += badgeCss;
  fs.writeFileSync('src/public/css/style-vitrine.css', css);
}
