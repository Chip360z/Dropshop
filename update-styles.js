const fs = require('fs');
let html = fs.readFileSync('src/public/admin-email-ia.html', 'utf8');

const betterStyles = \
  <style>
    .email-preview {
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 20px;
      margin-top: 20px;
    }
    .email-canvas {
      background: #fff;
      max-width: 500px;
      margin: 0 auto;
      font-family: 'Times New Roman', Times, serif;
      overflow: hidden;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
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
      background: linear-gradient(180deg, rgba(0,169,165,0.7) 0%, rgba(0,169,165,0.2) 100%);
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
    
    .btn-disparar { background: #ea580c; }
    .btn-disparar:hover { background: #c2410c; }
  </style>
\;

html = html.replace(/<style>[\s\S]*?<\/style>/, betterStyles);
fs.writeFileSync('src/public/admin-email-ia.html', html);
