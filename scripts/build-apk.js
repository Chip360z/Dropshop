const fs = require("fs");
const os = require("os");
const path = require("path");
const { execSync } = require("child_process");

const rootDir = path.resolve(__dirname, "..");
const androidDir = path.join(rootDir, "android");
const capCoreDir = path.join(rootDir, "node_modules", "@capacitor", "core");
const capAndroidDir = path.join(rootDir, "node_modules", "@capacitor", "android");
const capLocalNotifDir = path.join(rootDir, "node_modules", "@capacitor", "local-notifications");
const outputApkDir = path.join(rootDir, "apk");

function run(cmd, cwd = rootDir) {
  execSync(cmd, { cwd, stdio: "inherit" });
}

function findAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    path.join(os.homedir(), "AppData", "Local", "Android", "Sdk"),
    "C:\\Android\\Sdk",
    "D:\\Android\\Sdk"
  ].filter(Boolean);

  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return null;
}

function ensureLocalProperties(sdkDir) {
  const localPropsPath = path.join(androidDir, "local.properties");
  const escaped = sdkDir.replace(/\\/g, "\\\\").replace(/:/g, "\\:");
  fs.writeFileSync(localPropsPath, `sdk.dir=${escaped}\n`, "utf8");
}

function getLocalLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        return net.address;
      }
    }
  }
  return "";
}

function writeServerConfig() {
  if (process.env.GITHUB_ACTIONS === "true") {
    console.log("Build no GitHub Actions: mantendo configuração de servidor do repositório.");
    return;
  }
  const ip = getLocalLanIp();
  const lanUrl = ip ? `http://${ip}:3000` : "";
  const cfgPath = path.join(rootDir, "mobile-app", "js", "server-config.js");
  fs.writeFileSync(
    cfgPath,
    `// Gerado automaticamente pelo build-apk.js\nwindow.MIX_LOCAL_LAN_URL = ${JSON.stringify(lanUrl)};\n`,
    "utf8"
  );
  if (lanUrl) {
    console.log(`Servidor local do PC configurado no APK: ${lanUrl}`);
  }
}

function main() {
  writeServerConfig();
  if (!fs.existsSync(capCoreDir) || !fs.existsSync(capAndroidDir) || !fs.existsSync(capLocalNotifDir)) {
    console.log("1/4 Instalando Capacitor, plataforma Android e notificações locais...");
    run("npm install --save-dev @capacitor/core @capacitor/cli @capacitor/android @capacitor/local-notifications");
  } else {
    console.log("1/4 Capacitor e notificações já instalados.");
  }

  if (!fs.existsSync(androidDir)) {
    console.log("2/4 Criando projeto Android (android/)...");
    run("npx cap add android");
  } else {
    console.log("2/4 Projeto Android já existe.");
  }

  console.log("3/5 Gerando ícone do APK MIX-PROMOÇÃO...");
  run("node scripts/generate-apk-icon.js");

  console.log("4/5 Sincronizando loja mobile (mobile-app) com o projeto Android...");
  run("npx cap sync android");

  const sdkDir = findAndroidSdk();
  if (!sdkDir) {
    console.error("\nAndroid SDK não encontrado neste computador.");
    console.error("Para gerar o APK, instale o Android Studio (ele instala o SDK em AppData\\Local\\Android\\Sdk)");
    console.error("ou defina a variável de ambiente ANDROID_HOME apontando para a pasta do Android SDK.");
    console.error("Depois, rode novamente: npm run apk");
    process.exit(1);
  }

  ensureLocalProperties(sdkDir);
  console.log(`4/4 Compilando APK usando Android SDK em: ${sdkDir}`);
  const gradlew = process.platform === "win32" ? "gradlew.bat" : "./gradlew";
  if (process.platform !== "win32") {
    const gradlewPath = path.join(androidDir, "gradlew");
    if (fs.existsSync(gradlewPath)) fs.chmodSync(gradlewPath, 0o755);
  }
  try {
    run(`${gradlew} assembleDebug`, androidDir);
  } catch (err) {
    console.error("\nFalha ao compilar o APK. Você também pode abrir o projeto no Android Studio com: npx cap open android");
    process.exit(1);
  }

  const builtApk = path.join(androidDir, "app", "build", "outputs", "apk", "debug", "app-debug.apk");
  if (fs.existsSync(builtApk)) {
    if (!fs.existsSync(outputApkDir)) fs.mkdirSync(outputApkDir, { recursive: true });
    const destApk = path.join(outputApkDir, "mix-promocao.apk");
    fs.copyFileSync(builtApk, destApk);
    console.log(`\nAPK gerado com sucesso em: ${destApk}`);
  } else {
    console.log("\nBuild finalizado. Verifique a pasta android/app/build/outputs/apk/debug/.");
  }
}

main();
