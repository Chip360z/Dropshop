const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const rootDir = path.resolve(__dirname, "..");
const resDir = path.join(rootDir, "android", "app", "src", "main", "res");

const ICON_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#050a14"/>
      <stop offset="100%" stop-color="#0a1220"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="110" fill="url(#bg)"/>
  <!-- Carrinho voltado para a esquerda com cabo vermelho na ponta -->
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <!-- Cabo e ponta vermelha -->
    <path d="M398 128 L358 172" stroke="#e2e8f0" stroke-width="20"/>
    <circle cx="398" cy="128" r="16" fill="#ff3b1f" stroke="none"/>
    <!-- Cesta externa -->
    <path d="M114 176 L358 176 L326 286 L142 286 Z" stroke="#e2e8f0" stroke-width="20" fill="rgba(226,232,240,0.06)"/>
    <!-- Grade interna da cesta -->
    <line x1="130" y1="231" x2="342" y2="231" stroke="#e2e8f0" stroke-width="14"/>
    <line x1="184" y1="176" x2="192" y2="286" stroke="#e2e8f0" stroke-width="14"/>
    <line x1="242" y1="176" x2="242" y2="286" stroke="#e2e8f0" stroke-width="14"/>
    <line x1="300" y1="176" x2="290" y2="286" stroke="#e2e8f0" stroke-width="14"/>
    <!-- Base inferior do carrinho -->
    <path d="M326 286 L340 326 L138 326" stroke="#e2e8f0" stroke-width="20"/>
    <!-- Suporte e rodas -->
    <line x1="186" y1="326" x2="186" y2="360" stroke="#e2e8f0" stroke-width="20"/>
    <line x1="300" y1="326" x2="300" y2="360" stroke="#e2e8f0" stroke-width="20"/>
    <circle cx="186" cy="368" r="24" fill="#94a3b8" stroke="#e2e8f0" stroke-width="6"/>
    <circle cx="300" cy="368" r="24" fill="#94a3b8" stroke="#e2e8f0" stroke-width="6"/>
  </g>
</svg>
`;

const MIPMAP_SIZES = [
  { folder: "mipmap-mdpi", size: 48, fgSize: 108 },
  { folder: "mipmap-hdpi", size: 72, fgSize: 162 },
  { folder: "mipmap-xhdpi", size: 96, fgSize: 216 },
  { folder: "mipmap-xxhdpi", size: 144, fgSize: 324 },
  { folder: "mipmap-xxxhdpi", size: 192, fgSize: 432 }
];

async function generateIcons() {
  if (!fs.existsSync(resDir)) {
    console.log("Pasta android/app/src/main/res ainda não existe; pulando geração de ícones.");
    return;
  }

  const svgBuf = Buffer.from(ICON_SVG);

  // Gera também os ícones PNG para o PWA (necessário para o botão nativo "Instalar App" no Chrome Android)
  const pwaIconsDir = path.join(rootDir, "src", "public", "icons");
  if (!fs.existsSync(pwaIconsDir)) fs.mkdirSync(pwaIconsDir, { recursive: true });
  await sharp(svgBuf).resize(192, 192).png().toFile(path.join(pwaIconsDir, "icon-192.png"));
  await sharp(svgBuf).resize(512, 512).png().toFile(path.join(pwaIconsDir, "icon-512.png"));

  for (const item of MIPMAP_SIZES) {
    const targetDir = path.join(resDir, item.folder);
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

    await sharp(svgBuf)
      .resize(item.size, item.size)
      .png()
      .toFile(path.join(targetDir, "ic_launcher.png"));

    await sharp(svgBuf)
      .resize(item.size, item.size)
      .png()
      .toFile(path.join(targetDir, "ic_launcher_round.png"));

    await sharp(svgBuf)
      .resize(item.fgSize, item.fgSize)
      .png()
      .toFile(path.join(targetDir, "ic_launcher_foreground.png"));
  }

  console.log("Ícones do APK MIX-PROMOÇÃO gerados com sucesso.");
}

generateIcons().catch((err) => {
  console.warn("Aviso ao gerar ícones do APK:", err.message);
});
