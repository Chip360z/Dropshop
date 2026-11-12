const fs = require('fs');
let html = fs.readFileSync('src/public/admin-email-ia.html', 'utf8');

// Fix 1: "Dropshop VIP" -> "MIX PROMOÇÃO"
html = html.replace(/Dropshop VIP/g, 'MIX PROMOÇÃO');

// Fix 2: Remove <br> in "Destaques da<br>esta&ccedil;&atilde;o"
html = html.replace(/Destaques da<br>esta&ccedil;&atilde;o/g, 'Destaques da esta&ccedil;&atilde;o');

// Fix 3: Adjust CSS for the hero image and the overlapping prices
const oldCssBadge = '.email-hero-badge {';
const newCssBadge = \
    .email-hero-badge {
      position: absolute;
      bottom: 12px;
      left: 12px;
      background: #ff0055;
      color: #fff;
      font-family: Arial, sans-serif;
      font-size: 14px;
      font-weight: bold;
      padding: 4px 8px;
      border-radius: 4px;
      box-shadow: 0 2px 5px rgba(0,0,0,0.2);
      z-index: 5;
    }
    .email-hero-price {
      position: absolute;
      bottom: 12px;
      right: 12px;
      left: auto;
      background: rgba(0,0,0,0.7);
      padding: 4px 10px;
      border-radius: 4px;
      color: #fff;
      font-weight: bold;
      font-size: 18px;
      font-family: 'Arial', sans-serif;
      z-index: 5;
    }
    .email-hero-img {
      width: 100%;
      height: 250px;
      object-fit: contain;
      background: #fff;
      border-radius: 4px;
    }
    .email-header h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 800;
      font-family: 'Arial', sans-serif;
      line-height: 1.1;
      text-shadow: 1px 1px 3px rgba(0,0,0,0.3);
      text-align: center;
    }
\;

// We will just do a Regex replace for those exact classes if they exist, or append them.
// Wait, safer to just replace the whole <style> block to avoid regex parsing issues.
