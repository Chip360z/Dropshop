const fs = require('fs');
let js = fs.readFileSync('src/server.js', 'utf8');

const oldCode = \const [produtos] = await pool.query("SELECT * FROM produtos WHERE desconto IS NOT NULL OR preco_antigo > preco_atual ORDER BY RAND() LIMIT 4");\;
const newCode = \const connection = await createDbConnection();
    const [produtos] = await connection.execute("SELECT * FROM produtos WHERE desconto IS NOT NULL OR preco_antigo > preco_atual ORDER BY RAND() LIMIT 4");
    await connection.end();\;

js = js.replace(oldCode, newCode);
fs.writeFileSync('src/server.js', js);
console.log('Fixed DB connection logic.');
