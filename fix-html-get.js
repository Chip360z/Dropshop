const fs = require('fs');
let html = fs.readFileSync('src/public/admin-email-ia.html', 'utf8');

const oldFetch = `
        const response = await fetch(apiUrl + '/api/marketing-ia/gerar-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ produtos: promocoes.slice(0, 4) })
        });
`;
const newFetch = `
        const response = await fetch(apiUrl + '/api/marketing-ia/gerar-email');
`;

html = html.replace(oldFetch.trim(), newFetch.trim());
// Also remove the localStorage product fetch logic since we don't need it for validation now.
const oldLocal = `
        const produtos = JSON.parse(localStorage.getItem("loja")) || [];
        const promocoes = produtos.filter(p => p.desconto || p.superOferta || p.precoAntigo > p.precoAtual).slice(0, 4);
        
        if (promocoes.length < 2) {
          alert('Você precisa ter pelo menos 2 produtos com desconto cadastrados!');
          loader.style.display = 'none';
          btn.disabled = false;
          return;
        }
`;
html = html.replace(oldLocal, '');

fs.writeFileSync('src/public/admin-email-ia.html', html);
console.log('Fixed HTML script.');
