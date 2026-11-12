const fs = require('fs');
let css = fs.readFileSync('src/public/css/style-vitrine.css', 'utf8');

const newCss = \
.super-oferta-timer {
  background: #ffe3e3;
  color: #1f2937;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-shadow: 0 4px 10px rgba(255, 99, 132, 0.2);
  border: 1px solid rgba(255, 99, 132, 0.1);
  z-index: 5;
}
.super-oferta-timer i.fa-clock {
  background: #ff4d4f;
  color: #fff;
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 11px;
}
.super-oferta-timer i.fa-chevron-right {
  font-size: 10px;
  margin-left: 2px;
}
\;

if (!css.includes('super-oferta-timer')) {
  css += newCss;
  fs.writeFileSync('src/public/css/style-vitrine.css', css);
}
