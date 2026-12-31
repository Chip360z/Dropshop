const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const rootDir = path.resolve(__dirname, "..");
const pkgPath = path.join(rootDir, "package.json");
const readmePath = path.join(rootDir, "README.md");

function run(cmd) {
  execSync(cmd, { cwd: rootDir, stdio: "inherit" });
}

function incrementPatchVersion(version) {
  const parts = String(version || "1.0.0").trim().split(".").map(n => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  parts[2] += 1;
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

function updateReadmeVersion(newVersion) {
  if (!fs.existsSync(readmePath)) return;
  const content = fs.readFileSync(readmePath, "utf8");
  const updated = content.replace(
    /<!-- VERSION_START -->[\s\S]*?<!-- VERSION_END -->/,
    `<!-- VERSION_START -->\n- **Versão atual:** \`v${newVersion}\`\n<!-- VERSION_END -->`
  );
  if (updated !== content) {
    fs.writeFileSync(readmePath, updated, "utf8");
  }
}

function main() {
  console.log("1/4 Atualizando pasta docs...");
  run("npm run prepare:docs");

  const pkgRaw = fs.readFileSync(pkgPath, "utf8");
  const pkg = JSON.parse(pkgRaw);
  const oldVersion = pkg.version || "1.0.0";
  const newVersion = incrementPatchVersion(oldVersion);
  pkg.version = newVersion;

  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");
  updateReadmeVersion(newVersion);
  console.log(`2/4 Versão atualizada: v${oldVersion} -> v${newVersion}`);

  console.log("3/4 Salvando alterações no Git...");
  run("git add .");
  run(`git commit -m "Versão v${newVersion}"`);
  run(`git tag -f v${newVersion}`);

  console.log("4/4 Enviando para o GitHub...");
  run("git push --force origin main");
  run(`git push --force origin v${newVersion}`);

  console.log(`Publicado com sucesso: v${newVersion}`);
}

main();
