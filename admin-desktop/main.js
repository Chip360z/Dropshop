
const { app, BrowserWindow, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");
const { spawn, execFile } = require("child_process");
const axios = require("axios");

let autoUpdater = null;
try {
  ({ autoUpdater } = require("electron-updater"));
} catch (_) {}

const SERVER_PORT = Number(process.env.PORT || 3000);
const ADMIN_START_URL = `http://localhost:${SERVER_PORT}/admin-login.html`;
const USER_DATA_DIR = app.getPath("userData");
const LIVE_UPDATE_ROOT = path.join(USER_DATA_DIR, "live-update");
const LIVE_PUBLIC_DIR = path.join(LIVE_UPDATE_ROOT, "src", "public");
const LIVE_VERSION_FILE = path.join(USER_DATA_DIR, "mix-live-version.json");
const UPDATE_RECORD_FILE = path.join(USER_DATA_DIR, "mix-last-update.json");

const GITHUB_PKG_URL = "https://raw.githubusercontent.com/Chip360z/Dropshop/main/package.json";
const GITHUB_TAR_URL = "https://codeload.github.com/Chip360z/Dropshop/tar.gz/refs/heads/main";

let mainWindow = null;
let serverProcess = null;
let atualizacaoEmAndamento = false;

function obterVersaoAtualNoApp() {
  try {
    if (fs.existsSync(LIVE_VERSION_FILE)) {
      const info = JSON.parse(fs.readFileSync(LIVE_VERSION_FILE, "utf8"));
      if (info && info.version) return String(info.version).replace(/^V/i, "");
    }
  } catch (_) {}
  return app.getVersion();
}

function compararVersoes(a, b) {
  const pa = String(a || "0.0.0").replace(/^V/i, "").split(".").map(n => parseInt(n, 10) || 0);
  const pb = String(b || "0.0.0").replace(/^V/i, "").split(".").map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function verificarServidorAtivo() {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${SERVER_PORT}/api/versao`, (res) => {
      res.resume();
      resolve(true);
    });
    req.on("error", () => resolve(false));
    req.setTimeout(1200, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function iniciarComElectronNode(serverEntry) {
  if (!fs.existsSync(LIVE_PUBLIC_DIR)) {
    fs.mkdirSync(LIVE_PUBLIC_DIR, { recursive: true });
  }
  serverProcess = spawn(process.execPath, [serverEntry], {
    cwd: path.join(__dirname, ".."),
    env: {
      ...process.env,
      PORT: String(SERVER_PORT),
      ELECTRON_RUN_AS_NODE: "1",
      MIX_LIVE_PUBLIC_DIR: LIVE_PUBLIC_DIR,
      MIX_LIVE_VERSION_FILE: LIVE_VERSION_FILE
    },
    stdio: "ignore",
    windowsHide: true
  });
  serverProcess.on("error", () => {});
}

async function garantirServidorBackend() {
  const jaAtivo = await verificarServidorAtivo();
  if (jaAtivo) return;

  const serverEntry = path.join(__dirname, "..", "src", "server.js");
  iniciarComElectronNode(serverEntry);

  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 400));
    if (await verificarServidorAtivo()) break;
  }
}

function ehRotaAdmin(url) {
  const u = String(url || "").toLowerCase();
  const ehLojaPublica =
    u.includes("/index.html") ||
    u.includes("/loja.html") ||
    u.includes("/quemsomos.html") ||
    u.includes("/termos-de-servico.html") ||
    u.includes("/ajuda.html") ||
    u.includes("/carrinho.html") ||
    u.includes("/meu-perfil.html") ||
    u.includes("/login-cliente.html") ||
    u.includes("/cadastro-cliente");
  return !ehLojaPublica;
}

function mostrarBarraProgressoNoApp(versaoAntiga, versaoNova, pct, detalhe) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const percent = Math.max(0, Math.min(100, Math.round(pct || 0)));
  const js = `
    (function(){
      var box = document.getElementById("mixExeUpdateBar");
      if (!box) {
        box = document.createElement("div");
        box.id = "mixExeUpdateBar";
        box.style.cssText = "position:fixed;bottom:20px;right:20px;z-index:999999;width:360px;max-width:92vw;background:linear-gradient(145deg,#0f172a,#1e1b4b);color:#fff;border:1px solid rgba(56,189,248,0.55);border-radius:16px;padding:14px 16px;box-shadow:0 18px 45px rgba(0,0,0,0.6);font-family:'Segoe UI',sans-serif;";
        box.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:13px;font-weight:800;">' +
            '<span>🚀 Atualizando Online (Sem Reiniciar)</span>' +
            '<span id="mixExeUpdatePct" style="color:#38bdf8;">0%</span>' +
          '</div>' +
          '<div id="mixExeUpdateVers" style="font-size:12px;color:#cbd5e1;margin-bottom:8px;"></div>' +
          '<div style="width:100%;height:10px;background:rgba(255,255,255,0.12);border-radius:999px;overflow:hidden;">' +
            '<div id="mixExeUpdateFill" style="width:0%;height:100%;background:linear-gradient(90deg,#00d0ff,#10b981);transition:width 0.25s ease;"></div>' +
          '</div>' +
          '<div id="mixExeUpdateInfo" style="font-size:11px;color:#94a3b8;margin-top:6px;"></div>';
        document.body.appendChild(box);
      }
      var elVers = document.getElementById("mixExeUpdateVers");
      var elPct = document.getElementById("mixExeUpdatePct");
      var elFill = document.getElementById("mixExeUpdateFill");
      var elInfo = document.getElementById("mixExeUpdateInfo");
      if (elVers) elVers.innerHTML = "Versão atual: <strong>V${versaoAntiga}</strong> ➔ Nova: <strong style='color:#34d399;'>V${versaoNova}</strong>";
      if (elPct) elPct.textContent = "${percent}%";
      if (elFill) elFill.style.width = "${percent}%";
      if (elInfo) elInfo.textContent = ${JSON.stringify(detalhe || "Baixando atualização do GitHub...")};
    })();
  `;
  mainWindow.webContents.executeJavaScript(js).catch(() => {});
}

function exibirNotificacaoPosAtualizacao() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    if (!fs.existsSync(UPDATE_RECORD_FILE)) return;
    const reg = JSON.parse(fs.readFileSync(UPDATE_RECORD_FILE, "utf8"));
    fs.unlinkSync(UPDATE_RECORD_FILE);
    if (!reg || !reg.versaoAntiga || !reg.versaoNova) return;

    const js = `
      (function(){
        var old = document.getElementById("mixExeUpdatedToast");
        if (old) old.remove();
        var toast = document.createElement("div");
        toast.id = "mixExeUpdatedToast";
        toast.style.cssText = "position:fixed;top:22px;right:22px;z-index:999999;width:390px;max-width:92vw;background:linear-gradient(145deg,#064e3b,#0f172a);color:#fff;border:1px solid #10b981;border-radius:16px;padding:16px 18px;box-shadow:0 20px 50px rgba(0,0,0,0.6);font-family:'Segoe UI',sans-serif;";
        toast.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
            '<strong style="font-size:14px;color:#34d399;">🎉 Atualização Online Concluída!</strong>' +
            '<button onclick="this.parentElement.parentElement.remove()" style="background:transparent;border:none;color:#94a3b8;font-size:18px;cursor:pointer;">&times;</button>' +
          '</div>' +
          '<div style="font-size:12.5px;color:#e2e8f0;line-height:1.5;">' +
            'O sistema foi atualizado automaticamente pelo GitHub:<br/>' +
            '<span style="color:#fca5a5;">Versão antiga: <strong>V${reg.versaoAntiga}</strong></span> &nbsp;➔&nbsp; ' +
            '<span style="color:#34d399;">Nova versão: <strong>V${reg.versaoNova}</strong></span>' +
          '</div>';
        document.body.appendChild(toast);
        setTimeout(function(){ if (toast.parentNode) toast.remove(); }, 12000);
      })();
    `;
    mainWindow.webContents.executeJavaScript(js).catch(() => {});
  } catch (_) {}
}

async function verificarAtualizacaoOnlineGitHub() {
  if (atualizacaoEmAndamento) return;
  try {
    let remoteVersion = "";
    try {
      const apiResp = await axios.get(`https://api.github.com/repos/Chip360z/Dropshop/contents/package.json?ref=main&t=${Date.now()}`, {
        headers: { "Accept": "application/vnd.github.raw", "User-Agent": "MixPromocaoAdmin" },
        timeout: 8000
      });
      const parsed = typeof apiResp.data === "string" ? JSON.parse(apiResp.data) : apiResp.data;
      if (parsed && parsed.version) remoteVersion = String(parsed.version).replace(/^V/i, "");
    } catch (_) {
      const resp = await axios.get(`${GITHUB_PKG_URL}?t=${Date.now()}`, { timeout: 8000 });
      if (resp.data && resp.data.version) remoteVersion = String(resp.data.version).replace(/^V/i, "");
    }
    const localVersion = obterVersaoAtualNoApp();

    if (!remoteVersion || compararVersoes(remoteVersion, localVersion) <= 0) {
      return;
    }

    atualizacaoEmAndamento = true;
    mostrarBarraProgressoNoApp(localVersion, remoteVersion, 5, "Nova versão encontrada! Baixando arquivos...");

    const tarFile = path.join(USER_DATA_DIR, "mix-update.tar.gz");
    const dl = await axios.get(GITHUB_TAR_URL, {
      responseType: "arraybuffer",
      timeout: 45000,
      onDownloadProgress: (ev) => {
        const pct = ev.total ? Math.min(85, Math.round((ev.loaded / ev.total) * 80) + 5) : 45;
        const mb = (ev.loaded / (1024 * 1024)).toFixed(1);
        mostrarBarraProgressoNoApp(localVersion, remoteVersion, pct, `Baixando atualização online (${mb} MB)...`);
      }
    });

    fs.writeFileSync(tarFile, Buffer.from(dl.data));
    mostrarBarraProgressoNoApp(localVersion, remoteVersion, 92, "Aplicando arquivos atualizados...");

    if (!fs.existsSync(LIVE_UPDATE_ROOT)) {
      fs.mkdirSync(LIVE_UPDATE_ROOT, { recursive: true });
    }
    const tempExtractDir = path.join(USER_DATA_DIR, "live-extract-tmp");
    try { fs.rmSync(tempExtractDir, { recursive: true, force: true }); } catch (_) {}
    fs.mkdirSync(tempExtractDir, { recursive: true });

    await new Promise((resolve, reject) => {
      execFile("tar", ["-xzf", tarFile, "-C", tempExtractDir], { windowsHide: true }, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    const pastas = fs.readdirSync(tempExtractDir);
    const pastaRaiz = pastas.find((n) => fs.statSync(path.join(tempExtractDir, n)).isDirectory());
    if (pastaRaiz) {
      const origemPublic = path.join(tempExtractDir, pastaRaiz, "src", "public");
      if (fs.existsSync(origemPublic)) {
        fs.cpSync(origemPublic, LIVE_PUBLIC_DIR, { recursive: true, force: true });
      }
    }
    try { fs.rmSync(tempExtractDir, { recursive: true, force: true }); } catch (_) {}
    try { fs.unlinkSync(tarFile); } catch (_) {}

    fs.writeFileSync(LIVE_VERSION_FILE, JSON.stringify({
      version: remoteVersion,
      versao: `V${remoteVersion}`,
      atualizadoEm: new Date().toISOString()
    }), "utf8");

    fs.writeFileSync(UPDATE_RECORD_FILE, JSON.stringify({
      versaoAntiga: localVersion,
      versaoNova: remoteVersion,
      data: new Date().toISOString()
    }), "utf8");

    mostrarBarraProgressoNoApp(localVersion, remoteVersion, 100, "✅ 100% Atualizado! Aplicando tela...");

    setTimeout(async () => {
      atualizacaoEmAndamento = false;
      if (mainWindow && !mainWindow.isDestroyed()) {
        try {
          await mainWindow.webContents.session.clearCache();
          await mainWindow.webContents.session.clearStorageData({ storages: ["serviceworkers", "cachestorage"] });
        } catch (_) {}
        mainWindow.webContents.reloadIgnoringCache();
      }
    }, 800);
  } catch (_) {
    atualizacaoEmAndamento = false;
  }
}

function configurarAutoUpdate() {
  // Atualização online instantânea das telas/scripts enquanto usa o sistema (sem fechar/reiniciar o .exe)
  setTimeout(verificarAtualizacaoOnlineGitHub, 3000);
  setInterval(verificarAtualizacaoOnlineGitHub, 60 * 1000);
}

async function criarJanelaAdmin() {
  await garantirServidorBackend();

  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    title: "MIX-PROMOÇÃO • Painel Administrativo",
    backgroundColor: "#050a14",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "..", "src", "public", "icons", "icon-512.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const uaAtual = mainWindow.webContents.userAgent || "";
  mainWindow.webContents.setUserAgent(`${uaAtual} MixPromocaoAdminDesktop`);

  try {
    await mainWindow.webContents.session.clearCache();
    await mainWindow.webContents.session.clearStorageData({ storages: ["serviceworkers", "cachestorage"] });
  } catch (_) {}

  mainWindow.loadURL(ADMIN_START_URL);

  mainWindow.webContents.on("did-finish-load", () => {
    const vAtual = obterVersaoAtualNoApp();
    mainWindow.webContents.executeJavaScript(
      `(function(){ var el = document.getElementById("adminVersaoTexto"); if (el) el.textContent = "V${vAtual}"; })();`
    ).catch(() => {});
    exibirNotificacaoPosAtualizacao();
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    const isLocalServer = url.startsWith(`http://localhost:${SERVER_PORT}`) || url.startsWith(`http://127.0.0.1:${SERVER_PORT}`);
    if (isLocalServer && !ehRotaAdmin(url)) {
      event.preventDefault();
      if (url.includes("deslogar=") || url.includes("logout=") || url.endsWith("/index.html") || url === `http://localhost:${SERVER_PORT}/`) {
        mainWindow.loadURL(`${ADMIN_START_URL}?deslogar=1`);
      } else {
        shell.openExternal(url);
      }
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if ((url.startsWith(`http://localhost:${SERVER_PORT}`) || url.startsWith(`http://127.0.0.1:${SERVER_PORT}`)) && ehRotaAdmin(url)) {
      return { action: "allow" };
    }
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  configurarAutoUpdate();
}

app.whenReady().then(criarJanelaAdmin);

app.on("window-all-closed", () => {
  if (serverProcess) {
    try { serverProcess.kill(); } catch (_) {}
    serverProcess = null;
  }
  if (process.platform !== "darwin") app.quit();
});
