const fs = require('fs');
let js = fs.readFileSync('src/public/js/produto.js', 'utf8');

const replacement = \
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
          elInternacional.innerHTML = '<img src="./images/bandeira-brasil.png" style="width:14px; height:10px; margin-right:4px;"> NACIONAL';
          elInternacional.style.background = '#f0fdf4';
          elInternacional.style.color = '#16a34a';
          elInternacional.style.border = '1px solid #bbf7d0';
        }
        elInternacional.style.display = "inline-flex";
      }
\;

js = js.replace(/const elInternacional = document\.getElementById\("detalheInternacional"\);[\s\S]*?elInternacional\.style\.display = isInter \? "inline-flex" : "none";\s*\}/, replacement);
fs.writeFileSync('src/public/js/produto.js', js);
