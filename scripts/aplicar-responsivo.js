// Uso: node scripts/aplicar-responsivo.js
// Idempotente: pode rodar várias vezes sem duplicar nada.
const fs = require("fs");
const path = require("path");

const raiz = path.join(__dirname, "..");
const pastasHtml = [
  path.join(raiz, "src", "public"),
  path.join(raiz, "src", "public", "html"),
  path.join(raiz, "docs"),
  path.join(raiz, "docs", "html"),
];
const origemCss = path.join(raiz, "src", "public", "css", "responsive-universal.css");
const LINK = '<link rel="stylesheet" href="./css/responsive-universal.css" />';
const SCRIPT_DEVICE = '<script src="./js/device-mode.js"></script>';
const origemJs = path.join(raiz, "src", "public", "js", "device-mode.js");
const VIEWPORT = '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />';

let htmlAlterados = 0, cssCopiados = 0;

for (const pasta of pastasHtml) {
  if (!fs.existsSync(pasta)) continue;

  // 1) copia o CSS para <pasta>/css/
  const destCssDir = path.join(pasta, "css");
  if (fs.existsSync(destCssDir) && path.resolve(destCssDir) !== path.dirname(origemCss)) {
    fs.copyFileSync(origemCss, path.join(destCssDir, "responsive-universal.css"));
    fs.copyFileSync(path.join(path.dirname(origemCss), "tema-mobile.css"), path.join(destCssDir, "tema-mobile.css"));
    cssCopiados++;
  }

  const destJsDir = path.join(pasta, "js");
  if (fs.existsSync(destJsDir) && path.resolve(destJsDir) !== path.dirname(origemJs)) {
    fs.copyFileSync(origemJs, path.join(destJsDir, "device-mode.js"));
  }

  // 2) injeta viewport + link em cada HTML (somente arquivos diretos da pasta)
  for (const arq of fs.readdirSync(pasta)) {
    if (!arq.toLowerCase().endsWith(".html")) continue;
    const caminho = path.join(pasta, arq);
    let html = fs.readFileSync(caminho, "utf8");
    const original = html;

    if (!/<\/head>/i.test(html)) continue;

    // viewport: adiciona se não existir; se existir sem viewport-fit, acrescenta
    if (!/name=["']viewport["']/i.test(html)) {
      html = html.replace(/<head[^>]*>/i, (m) => `${m}\n  ${VIEWPORT}`);
    } else if (!/viewport-fit/i.test(html)) {
      html = html.replace(/(<meta[^>]*name=["']viewport["'][^>]*content=["'][^"']*)(["'])/i, "$1, viewport-fit=cover$2");
    }

    // link do CSS universal por último no <head>
    if (!/responsive-universal\.css/i.test(html)) {
      html = html.replace(/<\/head>/i, `  ${LINK}\n</head>`);
    }

    // link do tema mobile por último no <head>
    if (!/tema-mobile\.css/i.test(html)) {
      html = html.replace(/<\/head>/i, `  <link rel="stylesheet" href="./css/tema-mobile.css" />\n</head>`);
    }

    // detector de dispositivo (mobile/tablet/desktop) logo no início do <head>
    if (!/device-mode\.js/i.test(html)) {
      html = html.replace(/<head[^>]*>/i, (m) => `${m}\n  ${SCRIPT_DEVICE}`);
    }

    if (html !== original) {
      fs.writeFileSync(caminho, html, "utf8");
      htmlAlterados++;
    }
  }
}

console.log(`Concluído: ${htmlAlterados} HTML atualizados, ${cssCopiados} cópias do CSS.`);
