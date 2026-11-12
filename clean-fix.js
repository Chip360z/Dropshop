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

const newLogic = 
      // Timer super oferta minimalista
      const isOfertaObj = produto.superOferta === true || produto.superOferta === 'true';
      if (isOfertaObj && elPrecoAtual) {
        const oldTimer = elPrecoAtual.parentNode.parentNode.querySelector('.super-oferta-timer-produto');
        if (oldTimer) oldTimer.remove();
        
        const tempoEnd = Date.now() + (Number(produto.superOfertaTempo) || 6) * 3600000 + Math.floor(Math.random() * 3600000);
        
        const timerDiv = document.createElement('div');
        timerDiv.className = 'super-oferta-timer super-oferta-timer-produto';
        timerDiv.setAttribute('data-endtime', tempoEnd);
        timerDiv.style.marginTop = '15px';
        timerDiv.style.marginBottom = '25px';
        timerDiv.style.display = 'inline-flex';
        timerDiv.style.background = 'transparent';
        timerDiv.style.border = 'none';
        timerDiv.style.boxShadow = 'none';
        timerDiv.style.padding = '0';
        timerDiv.style.color = '#111827';
        timerDiv.style.fontSize = '16px';
        timerDiv.style.fontWeight = '500';
        timerDiv.style.fontFamily = 'monospace';
        timerDiv.style.letterSpacing = '0.5px';
        timerDiv.style.alignItems = 'center';
        
        timerDiv.innerHTML = '<div style="background:#111827; color:#fff; border-radius:50%; width:20px; height:20px; display:flex; align-items:center; justify-content:center; margin-right:6px;"><i class="fa-solid fa-clock" style="font-size:11px;"></i></div> Termina em:<span class="timer-countdown" style="margin: 0 4px; font-weight: 700;">06:10:20</span> <i class="fa-solid fa-chevron-right" style="margin-left:2px; font-size:14px; font-weight:900;"></i>';
        
        elPrecoAtual.parentNode.parentNode.insertBefore(timerDiv, elPrecoAtual.parentNode.nextSibling);
      }
;

js = js.replace('if (elPrecoAtual) elPrecoAtual.textContent = precoAtual;', 'if (elPrecoAtual) elPrecoAtual.textContent = precoAtual;\\n' + newLogic);

fs.writeFileSync('src/public/js/produto.js', js);
console.log("Success");
