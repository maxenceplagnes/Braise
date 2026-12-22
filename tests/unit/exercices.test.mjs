import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { lib, data } from './setup.mjs';

/** Valeur numérique de ±(a+ib), écrit en LaTeX, au signe près. */
function complexe(tex) {
  const t = tex.replace(/[$\\{}() ]|pm/g, '');
  const m = t.match(/^([+-]?\d+)?(?:([+-]?\d*)i)?$/);
  if (!m) return null;
  const im = m[2] === undefined ? 0 : ['', '+'].includes(m[2]) ? 1 : m[2] === '-' ? -1 : Number(m[2]);
  const re = Number(m[1] || 0), s = re < 0 || (re === 0 && im < 0) ? -1 : 1;
  return `${re * s + 0},${im * s + 0}`;
}
test('Gammes : jamais deux bonnes réponses pour les racines carrées de z', async () => {
  const g = await lib('gammes.js');
  const src = readFileSync(new URL('../../src/lib/gammes.js', import.meta.url), 'utf8');
  assert.match(src, /Racines carrées de/);
  let n = 0;
  for (const bank of Object.values(g).flatMap((v) => (Array.isArray(v) ? v : typeof v === 'object' && v ? Object.values(v) : []))) {
    const gens = Array.isArray(bank) ? bank : Array.isArray(bank?.gen) ? bank.gen : Array.isArray(bank?.gens) ? bank.gens : [];
    for (const f of gens) {
      if (typeof f !== 'function' || !/Racines carrées de/.test(String(f))) continue;
      for (let i = 0; i < 4000; i++) {
        const q = f(); n++;
        const all = [q.a, ...q.w].map(complexe);
        assert.ok(all.every(Boolean), JSON.stringify(q));
        assert.equal(new Set(all).size, all.length, JSON.stringify(q));
        assert.ok(q.w.length >= 3, JSON.stringify(q));
      }
    }
  }
  assert.ok(n > 0, 'générateur introuvable');
});
test('QCM : l’intégrale de e^{-x} n’a qu’une bonne réponse', async () => {
  const { calcRaw } = await lib('qcm.js');
  const val = (t) => { // valeur numérique d'une réponse écrite en LaTeX avec e^{n}
    const js = t.replace(/\$/g, '').replace(/\\frac\{((?:[^{}]|\{[^{}]*\})*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/e\^\{?(-?\d+)\}?/g, 'Math.exp($1)').replace(/(\d)\(/g, '$1*(');
    return /^[-+*/().\d\sMathexp]*$/.test(js) ? Function(`return ${js}`)() : null;
  };
  let n = 0;
  for (let i = 0; i < 20000; i++) {
    const r = calcRaw('c6');
    if (!r || !/int_0\^\{1\} e\^/.test(r.q)) continue;
    const a = val(r.a), w = r.w.map(val);
    assert.ok(Number.isFinite(a) && w.every(Number.isFinite), JSON.stringify(r));
    assert.ok(w.every((x) => Math.abs(x - a) > 1e-9), JSON.stringify(r));
    n++;
  }
  assert.ok(n > 100);
});
test('Tournures : le tirage de la semaine est le même partout', async () => {
  const { drawChallenge } = await lib('tournures.js');
  const { TOURNURES, SUJETS } = await data('tournures.js');
  const c = drawChallenge('defi:2026-12-21', TOURNURES, SUJETS.length);
  const sort = Array.prototype.sort;
  try {
    Array.prototype.sort = function (f) { return f ? sort.call(this, f).reverse() : sort.call(this); }; // autre navigateur
    assert.deepEqual(drawChallenge('defi:2026-12-21', TOURNURES, SUJETS.length), c);
  } finally { Array.prototype.sort = sort; }
  assert.equal(new Set(c.ids).size, 3);
});
test('chrono : un ancien brouillon ne donne pas de durée absurde', async () => {
  const { savedSecs } = await lib('essayTimer.js');
  assert.equal(savedSecs({ startedAt: 1 }), 0); assert.equal(savedSecs(null), 0); assert.equal(savedSecs({ secs: 90 }), 90);
});
test('intertitres de SI et noms de fichiers', async () => {
  const { headMatch } = await lib('siParser.js');
  assert.deepEqual(headMatch('1.2 Produit').slice(1), ['1.2', 'Produit']);
  assert.deepEqual(headMatch('3) Bilan').slice(1), ['3', 'Bilan']);
  assert.equal(headMatch('12 moteurs'), null);
  const { baseTitle, isCorrigeName } = await lib('siSource.js');
  assert.equal(baseTitle('Robot Spirit-corrigé.pdf'), 'Robot Spirit');
  assert.ok(isCorrigeName('TD3 (Correction).pdf')); assert.ok(!isCorrigeName('Corrigeons.pdf'));
});
// Une expression « (?<=…) » ou « (?<!…) » empêche tout le fichier de se charger avant iOS 16.4.
test('pas de lookbehind dans le code de l’appli', () => {
  const re = /\(\?<[=!]/, bad = [];
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const u = new URL(e.name + (e.isDirectory() ? '/' : ''), dir); if (e.isDirectory()) { if (e.name !== 'vendor') walk(u); } else if (/\.jsx?$/.test(e.name) && re.test(readFileSync(u, 'utf8'))) bad.push(u.pathname); } };
  walk(new URL('../../src/', import.meta.url));
  assert.deepEqual(bad, []);
  const dist = new URL('../../dist/index.html', import.meta.url);
  if (existsSync(dist)) for (const [, f] of readFileSync(dist, 'utf8').matchAll(/src="\.\/(assets\/[^"]+\.js)"/g)) assert.ok(!re.test(readFileSync(new URL(f, dist), 'utf8')), f);
});
