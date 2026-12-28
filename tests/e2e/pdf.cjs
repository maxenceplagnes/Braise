// Petit PDF d'exercices fabriqué pour les tests (aucun document de la classe dans le dépôt).
const fs = require('fs');
const LINES = [
  [18, 'Chapitre 3 : Nombres complexes'], [14, 'Travaux dirig\\351s'],
  [12, 'Exercice 1'], [10, 'Calculer le module et un argument de z = 1 + i, puis de son carr\\351.'],
  [12, 'Exercice 2'], [10, 'R\\351soudre dans C l\\047\\351quation z\\262 + z + 1 = 0 et placer les solutions.'],
  [12, 'Exercice 3'], [10, 'D\\351terminer les racines quatri\\350mes de 16 sous forme alg\\351brique.'],
];
/** `more` : nombre d'exercices ajoutés aux trois de base ; `chap` : numéro du chapitre. */
function writePdf(file, more = 0, chap = 3) {
  let y = 780;
  const lines = [...LINES.map(([z, t]) => [z, t.replace('Chapitre 3', `Chapitre ${chap}`)]), ...Array.from({ length: more }, (_, i) => [[12, `Exercice ${i + 4}`], [10, `Calculer la somme des ${i + 5} premiers termes de la suite g\\351om\\351trique de raison ${i + 2}.`]]).flat()];
  const text = lines.map(([size, t]) => { y -= size * 2.4; return `BT /F1 ${size} Tf 60 ${y.toFixed(0)} Td (${t}) Tj ET`; }).join('\n');
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
  let out = '%PDF-1.4\n'; const at = [];
  objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  fs.writeFileSync(file, out, 'latin1');
  return file;
}
module.exports = { writePdf };
