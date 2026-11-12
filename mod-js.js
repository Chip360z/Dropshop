const fs = require('fs');
let js = fs.readFileSync('src/public/js/carrossel-destaques.js', 'utf8');

const target = \
      let badgeDesconto = "";
      const rawDesc = produto.desconto ? String(produto.desconto).trim() : "";
      if (rawDesc !== "") {
        const textoLimpo = rawDesc.replace(/^\\s*\\n\\s*/, "");
        badgeDesconto = \<div class="desconto-tag"><i class="fa-solid fa-bolt"></i> \</div>\;
      } else if (pAntigo > pAtual && pAntigo > 0) {
        const pct = Math.round(((pAntigo - pAtual) / pAntigo) * 100);
        if (pct > 0) {
          badgeDesconto = \<div class="desconto-tag"><i class="fa-solid fa-bolt"></i> -\% OFF</div>\;
        }
      }
\;

// Actually we will just replace the exact template string inside card.innerHTML
// The target is:
// <div class="card-badges-topo">
//   \
//   \
// </div>
