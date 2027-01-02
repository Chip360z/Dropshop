const { app, BrowserWindow, shell, dialog } = require("electron");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

let autoUpdater = null;
try {
  ({ autoUpdater } = require("electron-updater"));
} catch (_) {}

const SERVER_PORT = Number(process.env.PORT || 3000);
const ADMIN_START_URL = `http://localhost:${SERVER_PORT}/admin-login.html`;

let mainWindow = null;
let serverProcess = null;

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
  serverProcess = spawn(process.execPath, [serverEntry], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, PORT: String(SERVER_PORT), ELECTRON_RUN_AS_NODE: "1" },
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
  return (
    u.includes("admin-") ||
    u.includes("controle-estoque") ||
    u.includes("cadastro-funcionario") ||
    u.includes("login-funcionario") ||
    u.includes("funcionario-area")
  );
}

function configurarAutoUpdate() {
  if (!autoUpdater || !app.isPackaged) return;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("update-downloaded", (info) => {
    const versaoNova = info && info.version ? `V${info.version}` : "nova versão";
    dialog.showMessageBox(mainWindow, {
      type: "info",
      title: "Atualização Disponível • MIX-PROMOÇÃO Admin",
      message: `A atualização (${versaoNova}) foi baixada do GitHub!`,
      detail: "Deseja reiniciar o aplicativo agora para aplicar a nova versão?",
      buttons: ["Atualizar e Reiniciar", "Depois"],
      defaultId: 0,
      cancelId: 1
    }).then((res) => {
      if (res.response === 0) {
        autoUpdater.quitAndInstall();
      }
    }).catch(() => {});
  });

  autoUpdater.on("error", () => {});

  // Verifica na abertura e a cada 30 minutos
  setTimeout(() => {
    autoUpdater.checkForUpdates().catch(() => {});
  }, 4000);
  setInterval(() => {
    autoUpdater.checkForUpdates().catch(() => {});
  }, 30 * 60 * 1000);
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

  mainWindow.loadURL(ADMIN_START_URL);

  mainWindow.webContents.on("will-navigate", (event, url) => {
    if ((url.startsWith(`http://localhost:${SERVER_PORT}`) || url.startsWith(`http://127.0.0.1:${SERVER_PORT}`)) && !ehRotaAdmin(url)) {
      event.preventDefault();
      shell.openExternal(url);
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
