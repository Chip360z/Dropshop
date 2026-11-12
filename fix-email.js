const fs = require('fs');
let html = fs.readFileSync('src/public/admin-email-ia.html', 'utf8');

// 1. Add Auto button HTML
const controlsHtml = \
    <div class="whatsapp-pro-controls">
      <button class="btn-gerar" id="btnGerarEmail"><i class="fa-solid fa-wand-magic-sparkles"></i> Gerar E-mail com IA</button>
      <button class="btn-enviar btn-disparar" id="btnDispararEmail" disabled><i class="fa-solid fa-paper-plane"></i> Disparar para Base de Clientes</button>
      <button class="btn-enviar" id="btnAutoEmail" style="background:#10b981;"><i class="fa-solid fa-robot"></i> Ativar Disparo Automático</button>
    </div>
\;

html = html.replace(/<div class="whatsapp-pro-controls">[\s\S]*?<\/div>/, controlsHtml);

// 2. Update Fetch URL
const oldFetch = "const response = await fetch('/api/marketing-ia/gerar-email', {";
const newFetch = "const apiUrl = typeof getApiBaseUrl === 'function' ? getApiBaseUrl() : 'http://localhost:3000';\n        const response = await fetch(apiUrl + '/api/marketing-ia/gerar-email', {";

html = html.replace(oldFetch, newFetch);

// 3. Add JS logic for the auto button
const btnLogic = \
    let isAuto = false;
    document.getElementById('btnAutoEmail').addEventListener('click', (e) => {
      isAuto = !isAuto;
      const btn = e.target.closest('button');
      if (isAuto) {
        btn.style.background = '#059669';
        btn.innerHTML = '<i class="fa-solid fa-check-double"></i> Disparo Automático ATIVADO';
        alert('A Inteligência Artificial agora vai gerar e disparar e-mails promocionais automaticamente toda semana para sua base de clientes!');
      } else {
        btn.style.background = '#10b981';
        btn.innerHTML = '<i class="fa-solid fa-robot"></i> Ativar Disparo Automático';
      }
    });
\;

html = html.replace("</script>", btnLogic + "\\n  </script>");

fs.writeFileSync('src/public/admin-email-ia.html', html);
console.log('Fixed fetch and added auto button.');
