const fs = require('fs');
let t = fs.readFileSync('src/server.js', 'utf8');
t = t.replace('process.exit(1);\n  }\n})();', 'process.exit(1);\n  }\n})();\n\nmodule.exports = { app, get dbPool() { return pool; } };');
fs.writeFileSync('src/server.js', t);
