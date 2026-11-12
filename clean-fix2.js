const fs = require('fs');
let js = fs.readFileSync('src/public/js/produto.js', 'utf8');

const s1 = "// L\u00f3gica do Timer de Super Oferta na P\u00e1gina do Produto";
const s2 = "elTitulo.parentNode.insertBefore(timerDiv, elTitulo.nextSibling);";
const s3 = "elDesconto.style.display = \"none\";";

const startIdx = js.indexOf(s1);
if (startIdx !== -1) {
  const endIdx = js.indexOf(s3, startIdx);
  if (endIdx !== -1) {
    js = js.substring(0, startIdx) + js.substring(endIdx + s3.length);
  }
}

const newLogic = "\n" +
"      const isOfertaObj = produto.superOferta === true || produto.superOferta === 'true';\n" +
"      if (isOfertaObj && elPrecoAtual) {\n" +
"        const oldTimer = elPrecoAtual.parentNode.parentNode.querySelector('.super-oferta-timer-produto');\n" +
"        if (oldTimer) oldTimer.remove();\n" +
"        const tempoEnd = Date.now() + (Number(produto.superOfertaTempo) || 6) * 3600000 + Math.floor(Math.random() * 3600000);\n" +
"        const timerDiv = document.createElement('div');\n" +
"        timerDiv.className = 'super-oferta-timer super-oferta-timer-produto';\n" +
"        timerDiv.setAttribute('data-endtime', tempoEnd);\n" +
"        timerDiv.style.marginTop = '15px';\n" +
"        timerDiv.style.marginBottom = '25px';\n" +
"        timerDiv.style.display = 'inline-flex';\n" +
"        timerDiv.style.background = 'transparent';\n" +
"        timerDiv.style.border = 'none';\n" +
"        timerDiv.style.boxShadow = 'none';\n" +
"        timerDiv.style.padding = '0';\n" +
"        timerDiv.style.color = '#111827';\n" +
"        timerDiv.style.fontSize = '16px';\n" +
"        timerDiv.style.fontWeight = '500';\n" +
"        timerDiv.style.fontFamily = 'monospace';\n" +
"        timerDiv.style.letterSpacing = '0.5px';\n" +
"        timerDiv.style.alignItems = 'center';\n" +
"        timerDiv.innerHTML = '<div style=\"background:#111827; color:#fff; border-radius:50%; width:20px; height:20px; display:flex; align-items:center; justify-content:center; margin-right:6px;\"><i class=\"fa-solid fa-clock\" style=\"font-size:11px;\"></i></div> Termina em:<span class=\"timer-countdown\" style=\"margin: 0 4px; font-weight: 700;\">06:10:20</span> <i class=\"fa-solid fa-chevron-right\" style=\"margin-left:2px; font-size:14px; font-weight:900;\"></i>';\n" +
"        elPrecoAtual.parentNode.parentNode.insertBefore(timerDiv, elPrecoAtual.parentNode.nextSibling);\n" +
"      }\n";

js = js.replace('if (elPrecoAtual) elPrecoAtual.textContent = precoAtual;', 'if (elPrecoAtual) elPrecoAtual.textContent = precoAtual;\n' + newLogic);

fs.writeFileSync('src/public/js/produto.js', js);
console.log("Success");
