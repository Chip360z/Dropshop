const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const rootDir = path.resolve(__dirname, "..");
const pkgPath = path.join(rootDir, "package.json");
const readmePath = path.join(rootDir, "README.md");
const manifestPath = path.join(rootDir, "src", "public", "manifest.webmanifest");
const swPath = path.join(rootDir, "src", "public", "sw.js");
const pwaRegPath = path.join(rootDir, "src", "public", "js", "pwa-register.js");
const mobileAppHtmlPath = path.join(rootDir, "mobile-app", "index.html");
const mobileAppJsPath = path.join(rootDir, "mobile-app", "js", "app.js");
const adminLoginPath = path.join(rootDir, "src", "public", "admin-login.html");
const gradlePath = path.join(rootDir, "android", "app", "build.gradle");

function run(cmd) {
  execSync(cmd, { cwd: rootDir, stdio: "inherit" });
}

function incrementPatchVersion(version) {
  const parts = String(version || "1.0.0").trim().split(".").map(n => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  let [maj, min, pat] = parts;
  pat += 1;
  if (pat >= 100) {
    pat = 0;
    min += 1;
    if (min >= 10) {
      min = 0;
      maj += 1;
    }
  }
  return `${maj}.${min}.${pat}`;
}

function toVersionCode(version) {
  const [maj = 1, min = 0, pat = 0] = String(version).split(".").map(n => parseInt(n, 10) || 0);
  return maj * 10000 + min * 100 + pat;
}

function replaceInFile(filePath, regex, replacement) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  const updated = content.replace(regex, replacement);
  if (updated !== content) {
    fs.writeFileSync(filePath, updated, "utf8");
  }
}

function updateAppVersions(newVersion) {
  // README.md
  replaceInFile(
    readmePath,
    /<!-- VERSION_START -->[\s\S]*?<!-- VERSION_END -->/,
    `<!-- VERSION_START -->\n- **Versão atual:** \`V${newVersion}\`\n<!-- VERSION_END -->`
  );

  // PWA manifest.webmanifest
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      manifest.version = newVersion;
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
    } catch (_) {}
  }

  // PWA Service Worker (força atualização de cache no app instalado)
  replaceInFile(
    swPath,
    /const CACHE_NAME = "mix-promocao-pwa-v[^"]+";/,
    `const CACHE_NAME = "mix-promocao-pwa-v${newVersion}";`
  );

  // PWA Register (exibe a versão no app)
  replaceInFile(
    pwaRegPath,
    /const APP_VERSION = "V[^"]+";/,
    `const APP_VERSION = "V${newVersion}";`
  );

  // Mobile App APK (splash screen + badge do app cliente)
  replaceInFile(
    mobileAppJsPath,
    /const APP_VERSION = "V[^"]+";/,
    `const APP_VERSION = "V${newVersion}";`
  );
  replaceInFile(
    mobileAppHtmlPath,
    /(id="(?:splashVersion|appVersionBadge)"[^>]*>)V[^<]+(<\/)/g,
    `$1V${newVersion}$2`
  );
  replaceInFile(
    mobileAppHtmlPath,
    /(id="drawerVersion"[^>]*>MIX-PROMOÇÃO )V[^<]+(<\/)/g,
    `$1V${newVersion}$2`
  );

  // Tela de Login Admin (.exe e web)
  replaceInFile(
    adminLoginPath,
    /(id="adminVersaoTexto"[^>]*>)V[^<]+(<\/)/g,
    `$1V${newVersion}$2`
  );

  // Android Gradle (versionCode + versionName)
  if (fs.existsSync(gradlePath)) {
    const code = toVersionCode(newVersion);
    replaceInFile(gradlePath, /versionCode\s+\d+/, `versionCode ${code}`);
    replaceInFile(gradlePath, /versionName\s+"[^"]+"/, `versionName "V${newVersion}"`);
  }
}

function main() {
  const pkgRaw = fs.readFileSync(pkgPath, "utf8");
  const pkg = JSON.parse(pkgRaw);
  const oldVersion = pkg.version || "1.0.0";
  const newVersion = incrementPatchVersion(oldVersion);
  pkg.version = newVersion;

  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");
  updateAppVersions(newVersion);
  console.log(`1/4 Versão atualizada no site e no app: V${oldVersion} -> V${newVersion}`);

  console.log("2/5 Exportando produtos e ícones do app...");
  try {
    run("node scripts/sync-products-to-app.js");
  } catch (_) {}
  try {
    run("node scripts/generate-apk-icon.js");
  } catch (_) {}

  console.log("3/4 Salvando todo o projeto no Git...");
  run("git add -A");
  run(`git commit -m "Versão V${newVersion}"`);
  run(`git tag -f V${newVersion}`);

  console.log("5/5 Enviando para o GitHub...");
  run("git push --force origin main");
  run(`git push --force origin V${newVersion}`);

  console.log(`Publicado com sucesso: V${newVersion}`);
}

main();
