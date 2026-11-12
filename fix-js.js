const fs = require('fs');

function modifyFile(filepath) {
  let js = fs.readFileSync(filepath, 'utf8');

  // Step 1: Remove the old htmlBadges logic I accidentally injected
  js = js.replace(/\\/\\/ Modificacao IA: Se tem desconto.*?const placeholderImg = "https:\\/\\/placehold\\.co\\/300x220\\?text=Mix-Promocao";/s, 'const placeholderImg = "https://placehold.co/300x220?text=Mix-Promocao";');

  // Step 2: Inject the correct logic right before card.innerHTML
  const correctLogic = \
    let isOferta = (pAntigo > pAtual && pAntigo > 0) || (produto.desconto && String(produto.desconto).trim() !== "") || (produto.tags && produto.tags.toLowerCase().includes('promo')) || produto.superOferta === true;
    
    let htmlBadges = "";
    let htmlTimer = "";
    if (isOferta) {
      htmlBadges = '<div class="super-oferta-badge"><i class="fa-solid fa-fire"></i> Super Oferta</div>';
      htmlTimer = '<div class="super-oferta-timer" data-endtime="' + (Date.now() + 6 * 3600000 + Math.floor(Math.random() * 3600000)) + '"><i class="fa-solid fa-clock"></i> Termina em: <span class="timer-countdown">06:10:20</span> <i class="fa-solid fa-chevron-right"></i></div>';
    } else {
      htmlBadges = badgeDesconto + "\\n" + badgeFrete;
    }
    
    const placeholderImg = "https://placehold.co/300x220?text=Mix-Promocao";
  \;
  js = js.replace('const placeholderImg = "https://placehold.co/300x220?text=Mix-Promocao";', correctLogic);

  // Step 3: Replace \ \ with \
  js = js.replace(/<div class="card-badges-topo">.*?<\\/div>/s, '<div class="card-badges-topo">\\n        \\n      </div>');

  // Step 4: Inject \ below the title <h3 ...>
  js = js.replace(/<h3 title=".*?<\\/h3>/s, (match) => match + '\\n        ');

  fs.writeFileSync(filepath, js);
  console.log("Fixed " + filepath);
}

modifyFile('src/public/js/carrossel-destaques.js');
modifyFile('src/public/js/script-vitrine.js');

