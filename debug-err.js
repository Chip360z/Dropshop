const fs = require('fs');
let js = fs.readFileSync('src/server.js', 'utf8');
js = js.replace("res.status(500).json({ error: 'Erro ao gerar email.' });", "res.status(500).json({ error: 'Erro ao gerar email: ' + String(error.message) });");
fs.writeFileSync('src/server.js', js);
console.log('Added error message to response.');
