const fs = require('fs');
let html = fs.readFileSync('src/public/admin-email-ia.html', 'utf8');

html = html.replace(/canvas\.innerHTML = `[\s\S]*?`;/, "canvas.innerHTML = data.produtos_html;");

fs.writeFileSync('src/public/admin-email-ia.html', html);
console.log("HTML replaced.");
