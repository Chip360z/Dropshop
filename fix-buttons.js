const fs = require('fs');
let html = fs.readFileSync('src/public/admin-email-ia.html', 'utf8');

const oldDiv = '<div class="whatsapp-pro-controls" style="flex-wrap: wrap; gap: 10px;">';
const newDiv = '<div class="whatsapp-pro-controls" style="display: flex; flex-direction: row; flex-wrap: wrap; gap: 15px; margin-bottom: 25px;">';

html = html.replace(oldDiv, newDiv);
fs.writeFileSync('src/public/admin-email-ia.html', html);
console.log('Fixed flex layout for buttons.');
