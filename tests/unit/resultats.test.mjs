import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bySubject, class20, trend, way } from '../../src/lib/resultats.js';
import { NEWS, newsSince } from '../../src/data/nouveautes.js';
import { APP_VERSION } from '../../src/lib/version.js';

const g = (v20, kind = 'ds', x = {}) => ({ v20, kind, subject: 'maths', ...x });
test('évolution : il faut au moins deux notes du même genre', () => {
  assert.equal(trend([]), null); assert.equal(trend([g(12)]), null); assert.equal(trend([g(8), g(15, 'colle')]), null);
  assert.equal(trend([g(8), g(12)]), 4);
});
test('évolution : passer d’un DS à une colle n’est pas un progrès', () => {
  assert.equal(way(trend([g(8), g(14, 'colle'), g(8), g(14, 'colle')])), 'flat');
  assert.equal(way(trend([g(14), g(14), g(14), g(9), g(9), g(9)])), 'down');
});
test('moyenne de classe : barème de Pronote ramené sur 20, saisie à la main laissée telle quelle', () => {
  assert.equal(class20({ classAvg: 5, outOf: 10, pn: { a: 5 } }), 10);
  assert.equal(class20({ classAvg: 9.8, outOf: 40 }), 9.8); assert.equal(class20({ value: 3 }), null);
});
test('par matière : DS, colles, coefficients, écart à la classe et rang', () => {
  const [m, a, ...rest] = bySubject([{ id: 'maths' }, { id: 'anglais' }, { id: 'si' }], [g(10, 'ds', { coef: 3, classAvg: 8, rank: 4, of: 40 }), g(14), g(16, 'colle')], [{ subject: 'anglais', avg: 13, cls: 11, rank: 2 }]);
  assert.equal(m.ds, 11); assert.equal(m.colles, 16); assert.equal(m.gap, 2); assert.deepEqual(m.rank, { r: 4, of: 40 });
  assert.equal(a.ec.rank, 2); assert.equal(rest.length, 0);
});
test('quoi de neuf : versions dans l’ordre, la plus récente n’est pas en avance sur l’appli', () => {
  const n = (v) => v.split('.').reduce((t, x) => t * 1000 + +x, 0);
  assert.ok(n(NEWS[0].v) <= n(APP_VERSION));
  NEWS.forEach((x, i) => { assert.ok(!i || n(NEWS[i - 1].v) > n(x.v)); assert.match(x.d, /^\d{4}-\d\d-\d\d$/); });
});
test('plus aucune fenêtre du navigateur (confirm, alert) dans les écrans', async () => {
  const { readdirSync } = await import('node:fs');
  for (const d of ['screens', 'components']) for (const f of readdirSync(new URL(`../../src/${d}/`, import.meta.url))) {
    const s = readFileSync(new URL(`../../src/${d}/${f}`, import.meta.url), 'utf8');
    assert.ok(!/(^|[^.\w])(confirm|alert)\(/m.test(s), `${d}/${f}`);
  }
});

test('nouveautés : seulement ce qui est arrivé depuis la dernière visite', () => {
  const l = [{ v: '1.100' }, { v: '1.73' }, { v: '1.72' }, { v: '1.70' }];
  const v = (s) => newsSince(s, l).map((n) => n.v).join();
  assert.equal(v('1.72'), '1.100,1.73');
  assert.equal(v('1.100'), '');
  assert.equal(v(null), '1.100,1.73,1.72');
});

test('nouveautés : toutes les icônes existent', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../src/components/Icon.jsx', import.meta.url), 'utf8');
  for (const n of NEWS) for (const [ic] of n.items) assert.match(src, new RegExp(`^\\s+${ic}: `, 'm'), ic);
});
