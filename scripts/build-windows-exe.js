const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const electronExe = path.join(root, "node_modules", "electron", "dist", "electron.exe");
const electronInstall = path.join(root, "node_modules", "electron", "install.js");

if (!fs.existsSync(electronExe)) {
  console.log("Instalando binário do Electron...");
  if (fs.existsSync(electronInstall)) {
    execSync(`node "${electronInstall}"`, { cwd: root, stdio: "inherit" });
  } else {
    execSync("npm install electron electron-builder --save-dev", { cwd: root, stdio: "inherit" });
  }
}

console.log("Gerando instalador Windows (.exe) do Painel Admin...");
execSync("npx electron-builder --win nsis", { cwd: root, stdio: "inherit" });
console.log("Concluído! Instalador gerado na pasta dist-admin/");
