const fs = require('fs');
let t = fs.readFileSync('src/services/marketingAI.js', 'utf8');

// Modify the Prompt
t = t.replace(
  /A estrutura deve ser:\n{\n  "nome_campanha": "Nome curto e cativante da campanha",\n  "desconto_percentual": 15, \n  "motivo_urgencia": "Por que o cliente deve comprar agora\?",\n  "mensagem_whatsapp": "Um texto altamente persuasivo.*/,
  \A estrutura deve ser:
{
  "nome_campanha": "Nome curto e cativante da campanha",
  "desconto_percentual": 15,
  "motivo_urgencia": "Por que o cliente deve comprar agora?",
  "mensagem_whatsapp": "Um texto altamente persuasivo para WhatsApp com emojis.",
  "banner_site_titulo": "Título curto e impactante para o banner do site (ex: Ofertas de Natal)",
  "banner_site_subtitulo": "Subtítulo chamativo (ex: Toda a loja com até 15% OFF!)"
}\
);

// Modify the INSERT query
t = t.replace(
  /\INSERT INTO campanhas_ia \\(evento, nome_campanha, desconto, mensagem\\) VALUES \\(\\?, \\?, \\?, \\?\\)\,/,
  \\\\INSERT INTO campanhas_ia (evento, nome_campanha, desconto, mensagem, banner_titulo, banner_subtitulo) VALUES (?, ?, ?, ?, ?, ?)\\\,\
);

// Modify the INSERT array
t = t.replace(
  /\\[eventoNome, dados\.nome_campanha, dados\.desconto_percentual, dados\.mensagem_whatsapp\\]/,
  \[eventoNome, dados.nome_campanha, dados.desconto_percentual, dados.mensagem_whatsapp, dados.banner_site_titulo, dados.banner_site_subtitulo]\
);

// Modify the CREATE TABLE query to include the new columns
t = t.replace(
  /mensagem TEXT,/,
  \mensagem TEXT,
        banner_titulo VARCHAR(255),
        banner_subtitulo VARCHAR(255),\
);

fs.writeFileSync('src/services/marketingAI.js', t);
