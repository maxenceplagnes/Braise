import test from 'node:test';
import assert from 'node:assert/strict';
import { lib } from './setup.mjs';
const { mergeKv, LIST_KEYS, MAP_KEYS, canonJson, hashStr } = await lib('sync.js');

test('toutes les listes synchronisées survivent à la fusion, dans les deux sens', () => {
  for (const k of LIST_KEYS) {
    const side = { [k]: MAP_KEYS.includes(k) ? { x: { v: 1, updatedAt: 5 } } : [{ id: 'x', v: 1, ts: 1, updatedAt: 5 }] };
    for (const m of [mergeKv(side, {}), mergeKv({}, side)]) assert.deepEqual(m[k], side[k], k);
  }
});
test('le plus récent gagne, suppressions comprises', () => {
  const old = { grades: [{ id: 'a', value: 1, updatedAt: 1 }] }, del = { grades: [{ id: 'a', deleted: true, updatedAt: 2 }] };
  assert.equal(mergeKv(old, del).grades[0].deleted, true);
  assert.equal(mergeKv(del, old).grades[0].deleted, true);
});
test('PDF supprimé puis réimporté : il n’est plus supprimé, même si l’autre appareil l’ignore encore', () => {
  const cloud = { deletedDocs: ['p', 'q'] };
  const here = { deletedDocs: [], tomb: { 'doc:p': { del: false, updatedAt: 9 } } };
  assert.deepEqual(mergeKv(here, cloud).deletedDocs, ['q']);
  assert.deepEqual(mergeKv(cloud, here).deletedDocs, ['q']);
  // supprimé de nouveau, plus tard, ailleurs
  const again = mergeKv(mergeKv(here, cloud), { deletedDocs: ['p'], tomb: { 'doc:p': { del: true, updatedAt: 12 } } });
  assert.deepEqual([...again.deletedDocs].sort(), ['p', 'q']);
});
test('une matière retirée ne revient pas, sauf si un PDF l’utilise encore', () => {
  const s = [{ id: 'maths' }, { id: 'philo' }];
  const here = { subjects: [{ id: 'maths' }], tomb: { 'sub:philo': { del: true, updatedAt: 3 } } };
  assert.deepEqual(mergeKv(here, { subjects: s }).subjects.map((x) => x.id), ['maths']);
  assert.deepEqual(mergeKv(here, { subjects: s, docsMeta: [{ id: 'd', subjectId: 'philo', updatedAt: 1 }] }).subjects.map((x) => x.id), ['maths', 'philo']);
  assert.deepEqual(mergeKv(here, { subjects: s, tomb: { 'sub:philo': { del: false, updatedAt: 4 } } }).subjects.map((x) => x.id), ['maths', 'philo']);
});
test('fusionner deux fois ne change plus rien', () => {
  const a = { subjects: [{ id: 'm' }], grades: [{ id: '1', updatedAt: 1 }], elements: { Fe: { n: 1, updatedAt: 1 } } }, b = { grades: [{ id: '2', updatedAt: 2 }] };
  const m = mergeKv(a, b);
  assert.deepEqual(mergeKv(m, b), m);
  assert.equal(hashStr(canonJson('grades', mergeKv(a, b).grades)), hashStr(canonJson('grades', mergeKv(b, a).grades)));
});
