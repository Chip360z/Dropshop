// Uso: node scripts/gerar-bandeira.js
// Gera a bandeira do Brasil (PNG real) e grava em todas as pastas "images" do projeto,
// para o arquivo bandeira-brasil.png nunca mais dar 404 (em /images/ e em /html/images/).
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const W = 120, H = 84;
const verde = [0, 156, 59], amarelo = [255, 223, 0], azul = [0, 39, 119], branco = [255, 255, 255];

function pixel(x, y) {
  const cx = W / 2, cy = H / 2;
  // círculo azul
  if ((x - cx) ** 2 + (y - cy) ** 2 <= (H * 0.23) ** 2) {
    // faixa branca curva (simplificada)
    const dx = x - cx, dy = y - cy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (dy > -4 + dx * -0.12 && dy < 1 + dx * -0.12 && d > 8) return branco;
    return azul;
  }
  // losango amarelo
  if (Math.abs(x - cx) / (W * 0.42) + Math.abs(y - cy) / (H * 0.42) <= 1) return amarelo;
  return verde;
}

// monta os pixels (filtro 0 em cada linha)
const raw = Buffer.alloc((W * 3 + 1) * H);
let p = 0;
for (let y = 0; y < H; y++) {
  raw[p++] = 0;
  for (let x = 0; x < W; x++) {
    const c = pixel(x, y);
    raw[p++] = c[0]; raw[p++] = c[1]; raw[p++] = c[2];
  }
}

// CRC32 para os chunks do PNG
const tabela = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = tabela[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(tipo, dados) {
  const len = Buffer.alloc(4); len.writeUInt32BE(dados.length);
  const corpo = Buffer.concat([Buffer.from(tipo), dados]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(corpo));
  return Buffer.concat([len, corpo, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8 bits, RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", zlib.deflateSync(raw)),
  chunk("IEND", Buffer.alloc(0)),
]);

const raiz = path.join(__dirname, "..");
const destinos = [
  "src/public/images", "src/public/html/images",
  "docs/images", "docs/html/images",
  "images", "html/images",
];
let n = 0;
for (const d of destinos) {
  const pasta = path.join(raiz, d);
  // só cria pastas dentro de src/public e docs (evita criar lixo na raiz)
  if (!fs.existsSync(pasta) && !/^(src|docs)/.test(d)) continue;
  fs.mkdirSync(pasta, { recursive: true });
  fs.writeFileSync(path.join(pasta, "bandeira-brasil.png"), png);
  n++;
}
console.log(`bandeira-brasil.png gravada em ${n} pasta(s).`);
