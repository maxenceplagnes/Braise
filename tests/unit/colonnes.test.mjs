// Mise en page sur ordinateur : colonnes équilibrées, pas de tuile seule sur sa ligne.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lib } from './setup.mjs';

const { share, tileCols } = await lib('columns.js');

test('colonnes : tous les blocs, une fois, et des hauteurs proches', () => {
  const w = [5, 3, 4, 2, 6, 3, 1, 4, 2, 5];
  for (const n of [1, 2, 3, 4]) {
    const cols = share(w, n); assert.equal(cols.length, n); assert.deepEqual(cols.flat().sort((a, b) => a - b), w.map((_, i) => i));
    const h = cols.map((c) => c.reduce((a, i) => a + w[i], 0)); assert.ok(Math.max(...h) - Math.min(...h) <= Math.max(...w));
    for (const c of cols) assert.deepEqual(c, [...c].sort((a, b) => a - b)); // l'ordre de lecture est gardé
  }
});

test('tuiles : jamais une seule sur la dernière ligne quand on peut l’éviter', () => {
  assert.equal(tileCols(7, 6), 4); assert.equal(tileCols(13, 10), 7); assert.equal(tileCols(12, 11), 6); assert.equal(tileCols(3, 8), 3); assert.equal(tileCols(5, 1), 1); assert.equal(tileCols(1, 5), 1);
  for (let max = 3; max <= 12; max++) for (let n = max + 1; n <= 60; n++) { const c = tileCols(n, max); assert.ok(c >= 2 && c <= max); const possible = Array.from({ length: max - 1 }, (_, i) => i + 2).some((k) => n % k !== 1); assert.ok(n % c !== 1 || !possible, `${n} tuiles, ${max} colonnes au plus → ${c}`); }
});
