const fs = require('fs');
let js = fs.readFileSync('src/public/js/produto.js', 'utf8');

// Step 1: Remove old injection after elTitulo
js = js.replace(/\\/\\/ Lógica do Timer de Super Oferta na Página do Produto[\\s\\S]*?elTitulo\\.parentNode\\.insertBefore\\(timerDiv, elTitulo\\.nextSibling\\);/s, '');

// Step 2: Add injection after elPrecoAtual
const newLogic = \
      // Lógica do Timer de Super Oferta na Página do Produto (Minimalista Preto e Branco)
      const isOfertaObj = produto.superOferta === true || produto.superOferta === 'true';
      if (isOfertaObj && elPrecoAtual) {
        // Remover timer antigo se existir
        const oldTimer = elPrecoAtual.parentNode.parentNode.querySelector('.super-oferta-timer-produto');
        if (oldTimer) oldTimer.remove();
        
        const tempoEnd = Date.now() + (Number(produto.superOfertaTempo) || 6) * 3600000 + Math.floor(Math.random() * 3600000);
        
        const timerDiv = document.createElement('div');
        timerDiv.className = 'super-oferta-timer super-oferta-timer-produto';
        timerDiv.setAttribute('data-endtime', tempoEnd);
        timerDiv.style.marginTop = '15px';
        timerDiv.style.marginBottom = '25px';
        timerDiv.style.display = 'inline-flex';
        // Estilo Minimalista (preto e branco transparente)
        timerDiv.style.background = 'transparent';
        timerDiv.style.border = 'none';
        timerDiv.style.boxShadow = 'none';
        timerDiv.style.padding = '0';
        timerDiv.style.color = '#111827';
        timerDiv.style.fontSize = '15px';
        timerDiv.style.fontWeight = '500';
        timerDiv.style.fontFamily = 'monospace';
        timerDiv.style.letterSpacing = '0.5px';
        
        timerDiv.innerHTML = '<div style="background:#111827; color:#fff; border-radius:50%; width:20px; height:20px; display:flex; align-items:center; justify-content:center; margin-right:6px;"><i class="fa-solid fa-clock" style="font-size:11px;"></i></div> Termina em:<span class="timer-countdown" style="margin: 0 4px; font-weight: 700;">06:10:20</span> <i class="fa-solid fa-chevron-right" style="margin-left:2px; font-size:14px; font-weight:900;"></i>';
        
        // Colocar DEPOIS do container de preços (elPrecoAtual.parentNode)
        elPrecoAtual.parentNode.parentNode.insertBefore(timerDiv, elPrecoAtual.parentNode.nextSibling);
      }
\;

js = js.replace('if (elPrecoAtual) elPrecoAtual.textContent = precoAtual;', 'if (elPrecoAtual) elPrecoAtual.textContent = precoAtual;\\n' + newLogic);

fs.writeFileSync('src/public/js/produto.js', js);
