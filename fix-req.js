const fs = require('fs');
let t = fs.readFileSync('src/services/marketingAI.js', 'utf8');
t = t.replace(\"const db = require('../db');\", \"\");
fs.writeFileSync('src/services/marketingAI.js', t);
