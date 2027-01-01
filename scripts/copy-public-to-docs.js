const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'src', 'public');
const destDir = path.join(__dirname, '..', 'docs');

async function copyRecursive(src, dest) {
  const entries = await fs.promises.readdir(src, { withFileTypes: true });
  await fs.promises.mkdir(dest, { recursive: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      await copyRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      const stat = await fs.promises.stat(srcPath);
      if (stat.size < 512) {
        const head = await fs.promises.readFile(srcPath, 'utf8').catch(() => '');
        if (head.includes('git-lfs.github.com/spec/v1')) {
          continue;
        }
      }
      await fs.promises.copyFile(srcPath, destPath);
    }
  }
}

async function main() {
  try {
    const srcExists = fs.existsSync(srcDir);
    if (!srcExists) {
      console.log(`Fonte não encontrada: ${srcDir}`);
      process.exit(0);
    }

    console.log('Copiando arquivos de public para docs...');
    await copyRecursive(srcDir, destDir);

    const mobileAppDir = path.join(__dirname, '..', 'mobile-app');
    const docsMobileDir = path.join(destDir, 'mobile-app');
    if (fs.existsSync(mobileAppDir)) {
      console.log('Copiando mobile-app para docs/mobile-app...');
      await copyRecursive(mobileAppDir, docsMobileDir);
    }

    console.log('Cópia concluída.');
  } catch (err) {
    console.error('Erro ao copiar public para docs:', err);
    process.exit(1);
  }
}

main();
