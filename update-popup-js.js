const fs = require('fs');
let js = fs.readFileSync('src/public/js/popupEditar.js', 'utf8');

// 1. Read the input and save it
js = js.replace('const superOferta = document.getElementById("editSuperOferta")?.checked || false;',  'const superOferta = document.getElementById("editSuperOferta")?.checked || false;\n    const superOfertaTempo = document.getElementById("editSuperOfertaTempo")?.value || 6;');

js = js.replace('superOferta: superOferta,', 'superOferta: superOferta,\n      superOfertaTempo: superOfertaTempo,');

// 2. Populate the input when opening the modal
js = js.replace('if (editSuperOferta) editSuperOferta.checked = Boolean(produtoEmEdicao.superOferta);', 'const editSuperOfertaTempo = document.getElementById("editSuperOfertaTempo");\n    if (editSuperOferta) {\n      editSuperOferta.checked = Boolean(produtoEmEdicao.superOferta);\n      document.getElementById("superOfertaTempoBox").style.display = editSuperOferta.checked ? "block" : "none";\n    }\n    if (editSuperOfertaTempo) {\n      editSuperOfertaTempo.value = produtoEmEdicao.superOfertaTempo || 6;\n    }');

fs.writeFileSync('src/public/js/popupEditar.js', js);
