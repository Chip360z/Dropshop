const fs = require('fs');
let baseHtml = fs.readFileSync('src/public/admin-marketing-ia.html', 'utf8');

// The new Email IA content
const emailStyles = `
  <style>
    .whatsapp-pro-container {
      max-width: 900px;
      margin: 0 auto;
      padding: 20px;
      background: #fff;
      border-radius: 12px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.05);
    }
    .whatsapp-pro-header {
      display: flex;
      align-items: center;
      gap: 20px;
      margin-bottom: 30px;
    }
    .header-icon {
      width: 60px;
      height: 60px;
      background: #fff7ed;
      border-radius: 15px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
    }
    .header-title h1 {
      margin: 0;
      font-size: 24px;
      color: #1e293b;
    }
    .header-title p {
      margin: 4px 0 0;
      color: #64748b;
    }
    .btn-voltar {
      margin-left: auto;
      text-decoration: none;
      color: #64748b;
      font-weight: 500;
      padding: 8px 16px;
      border-radius: 8px;
      background: #f1f5f9;
    }
    .whatsapp-pro-controls {
      display: flex;
      gap: 15px;
      margin-bottom: 20px;
    }
    .btn-gerar, .btn-enviar {
      padding: 12px 24px;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: bold;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
      color: #fff;
    }
    .btn-gerar {
      background: #3b82f6;
    }
    .btn-gerar:hover { background: #2563eb; }
    .btn-enviar { background: #ea580c; }
    .btn-enviar:hover { background: #c2410c; }
    .btn-enviar:disabled { background: #94a3b8; cursor: not-allowed; }

    .email-preview {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 30px;
    }
    
    .email-canvas {
      background: #fff;
      max-width: 500px;
      margin: 0 auto;
      font-family: 'Times New Roman', Times, serif;
      overflow: hidden;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
    }
    .email-top-logo {
      text-align: center;
      padding: 15px 0;
      color: #ff0055;
      font-family: Arial, sans-serif;
      font-size: 24px;
      font-weight: 900;
      letter-spacing: -1px;
    }
    .email-header {
      background-image: url('https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=800&auto=format&fit=crop&q=80');
      background-size: cover;
      background-position: center;
      padding: 30px 20px 20px;
      color: #fff;
      position: relative;
      border-radius: 12px 12px 0 0;
    }
    .email-header::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0; bottom: 0;
      background: linear-gradient(180deg, rgba(0,169,165,0.8) 0%, rgba(0,169,165,0.2) 100%);
      border-radius: 12px 12px 0 0;
    }
    .email-header-content {
      position: relative;
      z-index: 2;
    }
    .email-header h1 {
      margin: 0;
      font-size: 32px;
      font-weight: 800;
      font-family: 'Arial', sans-serif;
      line-height: 1.1;
      text-shadow: 1px 1px 3px rgba(0,0,0,0.3);
    }
    
    .email-hero-grid {
      position: relative;
      z-index: 2;
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
      margin-top: 15px;
    }
    .email-hero-card {
      background: #fff;
      border-radius: 8px;
      padding: 4px;
      position: relative;
      overflow: hidden;
    }
    .email-hero-img {
      width: 100%;
      height: 200px;
      object-fit: cover;
      border-radius: 4px;
    }
    .email-hero-badge {
      position: absolute;
      bottom: 12px;
      left: 12px;
      background: #ff0055;
      color: #fff;
      font-family: Arial, sans-serif;
      font-size: 12px;
      font-weight: bold;
      padding: 2px 6px;
      border-radius: 2px;
    }
    .email-hero-price {
      position: absolute;
      bottom: 12px;
      left: 65px;
      color: #fff;
      text-shadow: 1px 1px 2px #000;
      font-size: 16px;
      font-family: 'Times New Roman', serif;
    }

    .email-btn-veja {
      display: block;
      background: #000;
      color: #fff;
      text-align: center;
      padding: 12px;
      border-radius: 30px;
      text-decoration: none;
      font-family: 'Times New Roman', serif;
      font-size: 18px;
      margin: 20px 20px 10px;
    }

    .email-body {
      padding: 10px 20px 20px;
      background: #fff;
    }
    
    .email-product-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
      margin-top: 10px;
    }
    .email-product-card {
      background: #fff;
      text-align: left;
    }
    .email-product-image {
      width: 100%;
      aspect-ratio: 1;
      object-fit: cover;
      border-radius: 8px;
      margin-bottom: 8px;
      border: 1px solid #eee;
    }
    .email-product-price-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .email-product-discount {
      color: #ff0055;
      border: 1px solid #ff0055;
      padding: 1px 4px;
      border-radius: 3px;
      font-size: 11px;
      font-family: Arial, sans-serif;
    }
    .email-product-new {
      font-size: 16px;
      color: #000;
      font-weight: normal;
    }
  </style>
`;

const emailContent = `
  <div class="whatsapp-pro-container">
    <div class="whatsapp-pro-header">
      <div class="header-icon"><i class="fa-solid fa-envelope-open-text" style="color: #ea580c;"></i></div>
      <div class="header-title">
        <h1>E-mail Marketing IA</h1>
        <p>Gere e-mails promocionais irresistíveis com produtos do seu catálogo e dispare para os clientes.</p>
      </div>
      <a href="./admin-area.html" class="btn-voltar"><i class="fa-solid fa-arrow-left"></i> Voltar</a>
    </div>

    <div class="whatsapp-pro-controls">
      <button class="btn-gerar" id="btnGerarEmail"><i class="fa-solid fa-wand-magic-sparkles"></i> Gerar E-mail com IA</button>
      <button class="btn-enviar btn-disparar" id="btnDispararEmail" disabled><i class="fa-solid fa-paper-plane"></i> Disparar para Base de Clientes</button>
    </div>

    <div class="email-preview">
      <div id="emailLoader" style="display: none; text-align: center; padding: 40px;">
        <i class="fa-solid fa-spinner fa-spin" style="font-size: 40px; color: #ea580c;"></i>
        <p style="margin-top: 15px; color: #64748b; font-weight: bold;">A Inteligência Artificial está analisando seu estoque e criando o e-mail perfeito...</p>
      </div>
      
      <div class="email-canvas" id="emailCanvas" style="display: none;">
        <!-- Email gerado dinamicamente -->
      </div>
    </div>
  </div>
`;

const emailScript = `
  <script>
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
        const produtos = JSON.parse(localStorage.getItem("loja")) || [];
        const promocoes = produtos.filter(p => p.desconto || p.superOferta || p.precoAntigo > p.precoAtual).slice(0, 4);
        
        if (promocoes.length < 2) {
          alert('Você precisa ter pelo menos 2 produtos com desconto cadastrados!');
          loader.style.display = 'none';
          btn.disabled = false;
          return;
        }

        const response = await fetch('/api/marketing-ia/gerar-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ produtos: promocoes.slice(0, 4) })
        });

        const data = await response.json();

        canvas.innerHTML = data.produtos_html;

        loader.style.display = 'none';
        canvas.style.display = 'block';
        btn.disabled = false;
        btnDisparar.disabled = false;

      } catch (err) {
        console.error(err);
        alert('Erro ao gerar e-mail com a IA.');
        loader.style.display = 'none';
        btn.disabled = false;
      }
    });

    document.getElementById('btnDispararEmail').addEventListener('click', () => {
      alert('E-mail enviado com sucesso para a fila de disparo! (Simulação)');
      document.getElementById('btnDispararEmail').disabled = true;
      document.getElementById('btnDispararEmail').innerHTML = '<i class="fa-solid fa-check"></i> E-mails Enviados';
    });
  </script>
`;

// Replace <title>
baseHtml = baseHtml.replace('<title>MIX-PROMOCAO - Campanhas IA</title>', '<title>MIX-PROMOCAO - E-mail IA</title>');

// Inject styles before </head>
baseHtml = baseHtml.replace('</head>', emailStyles + '\n</head>');

// Replace main content
const startContent = baseHtml.indexOf('<main class="wpp-main-container">');
const endContent = baseHtml.indexOf('</main>', startContent);
baseHtml = baseHtml.substring(0, startContent + '<main class="wpp-main-container">'.length) + '\n' + emailContent + '\n' + baseHtml.substring(endContent);

// Replace scripts at bottom
baseHtml = baseHtml.replace(/<script src="\.\/js\/admin-marketing-ia\.js"><\/script>/g, ''); 
baseHtml = baseHtml.replace('</body>', emailScript + '\n</body>');

fs.writeFileSync('src/public/admin-email-ia.html', baseHtml);
console.log('Rebuilt admin-email-ia.html successfully.');
