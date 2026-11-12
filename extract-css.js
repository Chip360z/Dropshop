const fs = require('fs');

function processFile(filePath) {
  let html = fs.readFileSync(filePath, 'utf8');
  
  const styleStart = html.indexOf('<style>');
  const styleEnd = html.indexOf('</style>') + 8;
  
  if (styleStart !== -1 && styleEnd !== -1) {
    const styleBlock = html.substring(styleStart, styleEnd);
    if (styleBlock.includes('whatsapp-pro-container')) {
      html = html.replace(styleBlock, '<link rel="stylesheet" href="./css/admin-email-ia.css" />');
      fs.writeFileSync(filePath, html);
      console.log('Processed:', filePath);
    }
  }
}

processFile('src/public/admin-email-ia.html');
processFile('docs/admin-email-ia.html');
