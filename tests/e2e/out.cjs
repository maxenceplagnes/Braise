// Dossier des captures et fichiers temporaires des tests (jamais publié).
const fs = require('fs'), path = require('path');
const OUT = process.env.E2E_OUT || path.join(__dirname, '.out');
for (const d of ['shots17', 'shots18', 'shots20', 'shots23', 'shots24', 'shots26', 'shots68', 'shots69', 'shots70', 'shots71', 'shots74', 'shots75', 'shots76']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
module.exports = OUT;
