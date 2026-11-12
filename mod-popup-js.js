const fs = require('fs');
let js = fs.readFileSync('src/public/js/popupEditar.js', 'utf8');

js = js.replace('const desconto = document.getElementById("editDesconto")?.value.trim() || "";', 'const desconto = document.getElementById("editDesconto")?.value.trim() || "";\n    const superOferta = document.getElementById("editSuperOferta")?.checked || false;');

js = js.replace('desconto: desconto,', 'desconto: desconto,\n      superOferta: superOferta,');

js = js.replace('if (editDesconto) {', 'const editSuperOferta = document.getElementById("editSuperOferta");\n    if (editSuperOferta) editSuperOferta.checked = Boolean(produtoEmEdicao.superOferta);\n    if (editDesconto) {');

fs.writeFileSync('src/public/js/popupEditar.js', js);
