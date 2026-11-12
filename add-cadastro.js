const fs = require('fs');
const files = ['src/public/produto.html', 'src/public/html/produto.html'];
for(const f of files) {
  try {
    let t = fs.readFileSync(f, 'utf8');
    const target = '<button id="btnIrLoginPopup" class="btn-ir-login"><i class="fa-solid fa-right-to-bracket"></i> Fazer Login</button>';
    const insert = '\n      <button id="btnIrCadastroPopup" class="btn-ir-cadastro" style="background:#10b981; color:#fff; border:none; padding:12px 18px; border-radius:12px; font-weight:700; cursor:pointer; gap:8px; display:inline-flex; align-items:center; transition:0.3s;" onmouseover="this.style.background=''#059669''" onmouseout="this.style.background=''#10b981''" onclick="window.location.href=''./cadastro.html''"><i class="fa-solid fa-user-plus"></i> Cadastrar-se</button>';
    
    if (t.includes(target) && !t.includes('btnIrCadastroPopup')) {
      t = t.replace(target, target + insert.replace(/''/g, "'"));
      fs.writeFileSync(f, t);
      console.log('Added to ' + f);
    }
  } catch(e) { console.error(e); }
}
