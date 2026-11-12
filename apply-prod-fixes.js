const fs = require('fs');
let js = fs.readFileSync('src/public/js/produto.js', 'utf8');

// 1. elInternacional
const oldInter = \
      const elInternacional = document.getElementById("detalheInternacional");
      if (elInternacional) {
        let isInter = false;
        if (produto.internacional !== undefined && produto.internacional !== null) {
          isInter = Boolean(produto.internacional === true || produto.internacional === "true" || produto.internacional === 1 || produto.internacional === "1");
        } else {
          isInter = Boolean(
            produto.id == 1 ||
            produto.id == 5 ||
            (produto.sku && (produto.sku.includes("0001") || produto.sku.includes("0005") || produto.sku.includes("0006"))) ||
            (produto.nome && (produto.nome.toLowerCase().includes("xiaomi") || produto.nome.toLowerCase().includes("smartwatch")))
          );
        }
        elInternacional.style.display = isInter ? "inline-flex" : "none";
      }
\;

const newInter = \
      const elInternacional = document.getElementById("detalheInternacional");
      if (elInternacional) {
        let isInter = false;
        if (produto.internacional !== undefined && produto.internacional !== null) {
          isInter = Boolean(produto.internacional === true || produto.internacional === "true" || produto.internacional === 1 || produto.internacional === "1");
        } else {
          const skuStr = String(produto.sku || "").toLowerCase();
          const nomeStr = String(produto.nome || "").toLowerCase();
          isInter = Boolean(skuStr.includes("0005") || skuStr.includes("0006") || skuStr.includes("0001") || nomeStr.includes("smartwatch") || nomeStr.includes("xiaomi"));
        }
        
        if (isInter) {
          elInternacional.innerHTML = '<i class="fa-solid fa-plane-departure"></i> INTERNACIONAL';
          elInternacional.style.background = '#eef2ff';
          elInternacional.style.color = '#4f46e5';
          elInternacional.style.border = '1px solid #c7d2fe';
        } else {
          elInternacional.innerHTML = '<img src="./images/bandeira-brasil.png" style="width:14px; height:10px; margin-right:4px;" alt="Brasil"> NACIONAL';
          elInternacional.style.background = '#f0fdf4';
          elInternacional.style.color = '#16a34a';
          elInternacional.style.border = '1px solid #bbf7d0';
        }
        elInternacional.style.display = "inline-flex";
      }
\;
js = js.replace(oldInter.trim(), newInter.trim());


// 2. elDesconto styling & 3. Timer under elPrecoAtual
const oldPreco = \
      if (elPrecoAtual) elPrecoAtual.textContent = precoAtual;
\;

const newTimer = \
      if (elPrecoAtual) elPrecoAtual.textContent = precoAtual;

      const isOferta = produto.superOferta === true || produto.superOferta === 'true';
      if (isOferta) {
        if (elDesconto) {
          elDesconto.innerHTML = '<i class="fa-solid fa-fire" style="margin-right:5px;"></i> SUPER OFERTA';
          elDesconto.style.background = 'linear-gradient(135deg, #f43f5e, #e11d48)';
          elDesconto.style.color = '#fff';
          elDesconto.style.display = 'inline-flex';
          elDesconto.style.border = 'none';
          elDesconto.style.boxShadow = '0 4px 10px rgba(225, 29, 72, 0.4)';
        }

        if (elPrecoAtual) {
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
      }
\;

js = js.replace(oldPreco.trim(), newTimer.trim());

fs.writeFileSync('src/public/js/produto.js', js);
