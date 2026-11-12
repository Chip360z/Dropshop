const fs = require('fs');
function addToggle(filepath) {
  if (!fs.existsSync(filepath)) return;
  let html = fs.readFileSync(filepath, 'utf8');
  const replacement = `<input type="text" id="editDesconto" readonly placeholder="Calculado automaticamente ao informar os precos...">
                  </div>
                  <div class="form-group full-width" style="margin-top: 15px; background: #fff1f2; padding: 15px; border-radius: 8px; border: 1px dashed #fda4af;">
                    <label style="display:flex; align-items:center; gap:10px; cursor:pointer; margin:0; font-weight:700; color:#e11d48;">
                      <input type="checkbox" id="editSuperOferta" style="width:20px; height:20px; accent-color:#e11d48;">
                      <i class="fa-solid fa-fire"></i> Ativar Super Oferta (Timer Regressivo)
                    </label>
                    <small style="display:block; margin-top:5px; color:#475569; font-weight:normal; margin-left:30px;">Habilita o relogio e badge na imagem.</small>
                  </div>`;
  html = html.replace(/<input type="text" id="editDesconto"[^>]*>\s*<\/div>/, replacement);
  fs.writeFileSync(filepath, html);
}
addToggle('src/public/loja.html');
addToggle('src/public/index.html');
