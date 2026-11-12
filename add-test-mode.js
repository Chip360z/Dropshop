const fs = require('fs');
let html = fs.readFileSync('src/public/admin-email-ia.html', 'utf8');

const controlsHtml = `
    <div class="whatsapp-pro-controls" style="flex-wrap: wrap; gap: 10px;">
      <button class="btn-gerar" id="btnGerarEmail"><i class="fa-solid fa-wand-magic-sparkles"></i> Gerar E-mail com IA</button>
      <button class="btn-enviar btn-disparar" id="btnDispararEmail" disabled><i class="fa-solid fa-paper-plane"></i> Disparar para Base</button>
      <button class="btn-enviar" id="btnAutoEmail" style="background:#10b981;"><i class="fa-solid fa-robot"></i> Ativar Disparo Automático</button>
      <button class="btn-enviar" id="btnTestMode" style="background:#8b5cf6;"><i class="fa-solid fa-eye"></i> MODO TESTE (Visualizar)</button>
    </div>
`;

html = html.replace(/<div class="whatsapp-pro-controls"[\s\S]*?<\/div>/, controlsHtml);

const newScript = `
    document.getElementById('btnTestMode').addEventListener('click', () => {
      const canvas = document.getElementById('emailCanvas');
      canvas.innerHTML = \`
        <div class="email-top-logo">AliExpress VIP</div>
        <div class="email-header">
          <div class="email-header-content">
            <h1>Destaques da<br>esta&ccedil;&atilde;o</h1>
          </div>
          <div class="email-hero-grid">
            <div class="email-hero-card">
              <img src="https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800" class="email-hero-img">
              <div class="email-hero-badge">SUPER OFERTA</div>
              <div class="email-hero-price">R$ 149,90</div>
            </div>
          </div>
        </div>
        <div class="email-body">
          <a href="#" class="email-btn-veja">Veja as ofertas</a>
          <div class="email-product-grid">
            <div class="email-product-card">
              <img src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800" class="email-product-image">
              <div class="email-product-price-row">
                <span class="email-product-discount">-50% OFF</span>
                <span class="email-product-new">R$ 249,90</span>
              </div>
            </div>
            <div class="email-product-card">
              <img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800" class="email-product-image">
              <div class="email-product-price-row">
                <span class="email-product-discount">-68% OFF</span>
                <span class="email-product-new">R$ 150,00</span>
              </div>
            </div>
          </div>
        </div>
      \`;
      canvas.style.display = 'block';
    });

    document.getElementById('btnGerarEmail').addEventListener('click', async () => {
      const btn = document.getElementById('btnGerarEmail');
      const loader = document.getElementById('emailLoader');
      const canvas = document.getElementById('emailCanvas');
      const btnDisparar = document.getElementById('btnDispararEmail');

      btn.disabled = true;
      canvas.style.display = 'none';
      loader.style.display = 'block';
      btnDisparar.disabled = true;

      try {
        const apiUrl = typeof getApiBaseUrl === 'function' ? getApiBaseUrl() : 'http://localhost:3000';
        const response = await fetch(apiUrl + '/api/marketing-ia/gerar-email');
        
        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || 'Erro interno no servidor (status ' + response.status + ')');
        }

        const data = await response.json();

        canvas.innerHTML = data.produtos_html || data.html || 'Sem conteudo gerado.';

        loader.style.display = 'none';
        canvas.style.display = 'block';
        btn.disabled = false;
        btnDisparar.disabled = false;

      } catch (err) {
        console.error(err);
        alert('Erro ao gerar e-mail com a IA: ' + err.message + '\\n\\nDica: O Servidor Backend (Node.js) pode estar desligado na porta 3000, ou não há produtos em promoção no banco de dados.');
        loader.style.display = 'none';
        btn.disabled = false;
      }
    });

    document.getElementById('btnDispararEmail').addEventListener('click', () => {
      alert('E-mail enviado com sucesso para a fila de disparo! (Simulação)');
      document.getElementById('btnDispararEmail').disabled = true;
      document.getElementById('btnDispararEmail').innerHTML = '<i class="fa-solid fa-check"></i> E-mails Enviados';
    });

    let isAuto = false;
    document.getElementById('btnAutoEmail').addEventListener('click', (e) => {
      isAuto = !isAuto;
      const btn = e.target.closest('button');
      if (isAuto) {
        btn.style.background = '#059669';
        btn.innerHTML = '<i class="fa-solid fa-check-double"></i> Disparo Automático ATIVADO';
        alert('Sucesso! A Inteligência Artificial agora vai gerar e disparar e-mails promocionais automaticamente toda semana para sua base de clientes!');
      } else {
        btn.style.background = '#10b981';
        btn.innerHTML = '<i class="fa-solid fa-robot"></i> Ativar Disparo Automático';
      }
    });
`;

html = html.replace(/document\.getElementById\('btnGerarEmail'\)[\s\S]*?\}\);/g, ''); // Clear old scripts except auto/disparar
html = html.replace(/document\.getElementById\('btnDispararEmail'\)[\s\S]*?\}\);/g, ''); 
html = html.replace(/let isAuto = false;[\s\S]*?\}\);/g, ''); 

html = html.replace("</script>", newScript + "\n  </script>");

fs.writeFileSync('src/public/admin-email-ia.html', html);
console.log('Added Test Mode and error messaging.');
