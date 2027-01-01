const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");

const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "mobile-app", "data");
const outFile = path.join(outDir, "produtos.json");

function getLocalLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) return net.address;
    }
  }
  return "";
}

function fetchFromLocalServer() {
  return new Promise((resolve) => {
    const req = http.get("http://127.0.0.1:3000/api/produtos", { timeout: 2500 }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        return resolve(null);
      }
      let raw = "";
      res.on("data", (chunk) => { raw += chunk; });
      res.on("end", () => {
        try {
          const data = JSON.parse(raw);
          if (data && data.sucesso && Array.isArray(data.produtos)) {
            return resolve(data.produtos);
          }
        } catch (_) {}
        resolve(null);
      });
    });
    req.on("error", () => resolve(null));
    req.on("timeout", () => { req.destroy(); resolve(null); });
  });
}

async function fetchFromMysql() {
  try {
    require("dotenv").config({ path: path.join(rootDir, ".env") });
    const mysql = require("mysql2/promise");
    const uri = process.env.DATABASE_URL || process.env.MYSQL_URL;
    const isRemote = process.env.DB_HOST && !["localhost", "127.0.0.1"].includes(process.env.DB_HOST);
    const config = uri
      ? { uri, ssl: { rejectUnauthorized: false } }
      : {
          host: process.env.DB_HOST || "localhost",
          port: Number(process.env.DB_PORT || 3306),
          user: process.env.DB_USER || "root",
          password: process.env.DB_PASSWORD || "",
          database: process.env.DB_NAME || "mix_promocao",
          ssl: (process.env.DB_SSL === "true" || isRemote) ? { rejectUnauthorized: false } : undefined
        };

    const conn = await mysql.createConnection(config);
    const [rows] = await conn.execute("SELECT * FROM produtos ORDER BY id DESC");
    await conn.end();

    return (rows || []).map((p) => {
      let pagamento = [];
      let imagensExtras = [];
      try { pagamento = p.pagamento_json ? JSON.parse(p.pagamento_json) : []; } catch (_) {}
      try { imagensExtras = p.imagens_extras_json ? JSON.parse(p.imagens_extras_json) : []; } catch (_) {}
      const precoAntigo = Number(p.preco_antigo || 0);
      const precoAtual = Number(p.preco_atual || 0);
      return {
        id: p.id,
        sku: p.sku || `SKU-${String(p.id).padStart(4, "0")}`,
        nome: p.nome,
        nomeDetalhes: p.nome_detalhes || "",
        categoria: p.categoria || "outros",
        subcategoria: p.subcategoria || "",
        precoAntigo: precoAntigo ? `R$ ${precoAntigo.toFixed(2).replace(".", ",")}` : "",
        precoAtual: precoAtual ? `R$ ${precoAtual.toFixed(2).replace(".", ",")}` : "",
        desconto: p.desconto || "",
        imagem: p.imagem || "",
        video: p.video || "",
        descricao: p.descricao || "",
        pagamento,
        imagensExtras,
        quantidade: p.quantidade || 1,
        freteGratis: Boolean(p.frete_gratis === 1 || p.frete_gratis === true || p.freteGratis === true || p.freteGratis === "true"),
        ofertaRelampago: Boolean(p.oferta_relampago === 1 || p.oferta_relampago === true || p.ofertaRelampago === true || p.ofertaRelampago === "true"),
        superOferta: Boolean(p.super_oferta === 1 || p.super_oferta === true || p.superOferta === true || p.superOferta === "true"),
        origem: p.origem || "",
        internacional: Boolean(p.internacional === 1 || p.internacional === true || p.internacional === "true" || p.origem === "internacional")
      };
    });
  } catch (_) {
    return null;
  }
}

async function main() {
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  // Grava SITE_URL pública (se existir no .env) e o IP local do PC na rede Wi-Fi em server-config.js
  try {
    require("dotenv").config({ path: path.join(rootDir, ".env") });
    const siteUrl = String(process.env.SITE_URL || "").trim().replace(/\/$/, "");
    const cloudVal = (siteUrl && !/localhost|127\.0\.0\.1/i.test(siteUrl)) ? siteUrl : "";
    const lanIp = getLocalLanIp();
    const lanVal = lanIp ? `http://${lanIp}:3000` : "";
    const cfgPath = path.join(rootDir, "mobile-app", "js", "server-config.js");
    fs.writeFileSync(
      cfgPath,
      `// Gerado automaticamente pelos scripts do projeto\nwindow.MIX_LOCAL_LAN_URL = ${JSON.stringify(lanVal)};\nwindow.MIX_CLOUD_SERVER_URL = ${JSON.stringify(cloudVal)};\n`,
      "utf8"
    );
  } catch (_) {}

  let produtos = await fetchFromLocalServer();
  if (!produtos) {
    produtos = await fetchFromMysql();
  }

  if (Array.isArray(produtos)) {
    fs.writeFileSync(outFile, JSON.stringify(produtos, null, 2) + "\n", "utf8");
    const publicDataDir = path.join(rootDir, "src", "public", "data");
    if (!fs.existsSync(publicDataDir)) fs.mkdirSync(publicDataDir, { recursive: true });
    fs.writeFileSync(path.join(publicDataDir, "produtos.json"), JSON.stringify(produtos, null, 2) + "\n", "utf8");
    const bundleJsPath = path.join(rootDir, "mobile-app", "js", "produtos-bundle.js");
    fs.writeFileSync(
      bundleJsPath,
      `// Gerado automaticamente por sync-products-to-app.js\nwindow.MIX_BUNDLED_PRODUCTS = ${JSON.stringify(produtos)};\n`,
      "utf8"
    );
    console.log(`Produtos exportados para o app (${produtos.length} itens): mobile-app/data/produtos.json`);
  } else if (!fs.existsSync(outFile)) {
    fs.writeFileSync(outFile, "[]\n", "utf8");
    console.log("Banco/servidor offline no momento; mantido mobile-app/data/produtos.json.");
  }
}

main();
