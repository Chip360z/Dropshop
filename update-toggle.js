const fs = require('fs');
function updateToggle(filepath) {
  if (!fs.existsSync(filepath)) return;
  let html = fs.readFileSync(filepath, 'utf8');
  const newHtml = `\
                    <label style="display:flex; align-items:center; gap:10px; cursor:pointer; margin:0; font-weight:700; color:#e11d48;">
                      <input type="checkbox" id="editSuperOferta" onchange="document.getElementById('superOfertaTempoBox').style.display = this.checked ? 'block' : 'none'" style="width:20px; height:20px; accent-color:#e11d48;">
                      <i class="fa-solid fa-fire"></i> Ativar Super Oferta (Timer Regressivo)
                    </label>
                    <small style="display:block; margin-top:5px; color:#475569; font-weight:normal; margin-left:30px;">Habilita o relogio e badge na imagem.</small>
                    <div id="superOfertaTempoBox" style="display:none; margin-top:15px; margin-left:30px;">
                      <label for="editSuperOfertaTempo" style="font-size:12px; color:#e11d48;">Duração do Cronômetro (4 a 48 horas)</label>
                      <input type="number" id="editSuperOfertaTempo" value="6" min="1" max="48" style="width:80px; padding:5px; border-radius:4px; border:1px solid #fda4af; margin-left:5px;">
                    </div>`;
  html = html.replace(/<label style="display:flex; align-items:center.*?<\/small>/s, newHtml);
  fs.writeFileSync(filepath, html);
}

updateToggle('src/public/loja.html');
updateToggle('src/public/index.html');
