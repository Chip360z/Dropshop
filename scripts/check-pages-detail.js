const fs = require('fs');
const content = fs.readFileSync('scripts/generate-pre-projeto-tcc-abnt-fase2.js', 'utf8');
const lines = content.split('\n');
let words = 0;
let chars = 0;
for (const line of lines) {
  const m = line.match(/text:\s*['"](.*?)['"]/);
  if (m) {
    const t = m[1].trim();
    if (t.length > 5 && !t.includes('twips') && !t.includes('require')) {
      const w = t.split(/\s+/).filter(Boolean).length;
      words += w;
      chars += t.length;
    }
  }
}
console.log('Total words in body:', words);
console.log('Total characters:', chars);
console.log('Estimated pages at 350 words/page (Times New Roman 12, 1.5 line spacing):', (words / 350).toFixed(1));
