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
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#fbbf24"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="110" fill="url(#bg)"/>
  <rect x="16" y="16" width="480" height="480" rx="98" fill="none" stroke="#f59e0b" stroke-opacity="0.35" stroke-width="6"/>
  <path d="M136 146h42l32 132h148l28-90H194" fill="none" stroke="#ffffff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="386" cy="188" r="14" fill="#ef4444"/>
  <circle cx="226" cy="316" r="20" fill="#cbd5e1"/>
  <circle cx="340" cy="316" r="20" fill="#cbd5e1"/>
  <text x="256" y="420" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="60" font-weight="900">
    <tspan fill="#ffffff">MIX</tspan><tspan fill="url(#gold)">PROMO</tspan>
  </text>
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
