// Rythme des exercices : beaucoup d'écart quand c'est réussi, retour rapide sinon ; les cartes gardent le leur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lib } from './setup.mjs';

const { step, nextInterval, replay, statusOf, cardLevel, cardStatus, CARD_PARAMS, EX_PARAMS } = await lib('srs.js');
const { addDays } = await lib('dates.js');
const D = '2026-09-07';
/** Écarts successifs quand chaque exercice est refait le jour prévu. */
const gaps = (ratings, stars = 3, P, late = 0) => { let s = null, day = D; return ratings.map((r) => { s = step(s, r, day, stars, 'x', P); day = addDays(s.due, late); return s.interval; }); };
const near = (x, lo, hi) => assert.ok(x >= lo && x <= hi, `${x} pas entre ${lo} et ${hi}`);

test('exercice raté ou aidé : demain ou dans 2 jours', () => {
  assert.equal(gaps([0])[0], 1);
  assert.equal(gaps([1])[0], 2);
  assert.deepEqual(gaps([3, 0]).slice(1), [1]);
  assert.deepEqual(gaps([3, 1]).slice(1), [2]); // même après un long écart
  assert.ok(Math.max(...gaps([0, 0, 0, 1, 1, 1, 1])) <= 5);
});
test('exercice réussi : 2 semaines, 6 semaines, 4 mois ; facile : 6 semaines, 6 mois', () => {
  const g = gaps([2, 2, 2, 2]); near(g[0], 12, 16); near(g[1], 34, 52); near(g[2], 100, 170); near(g[3], 160, 180);
  const e = gaps([3, 3]); near(e[0], 41, 49); near(e[1], 165, 180);
  near(gaps([0, 2])[1], 6, 8); near(gaps([1, 3])[1], 19, 23);
});
test('toujours raté ≤ aidé < réussi < facile, quel que soit le passé, et plus long quand c’est plus facile', () => {
  for (const past of [[], [0], [1, 1, 1], [2], [2, 2], [3], [2, 0], [2, 1, 2]]) for (const wait of [0, 1, 5, 40]) for (const st of [1, 3, 5]) {
    let s = null, day = D; for (const r of past) { s = step(s, r, day, st, 'y'); day = s.due; }
    const at = s ? addDays(s.last, wait) : D, v = [0, 1, 2, 3].map((r) => nextInterval(s, r, st, 'y', undefined, at));
    assert.ok(v[0] <= v[1] || past.at(-1) === 0, `${past} ${wait} ${v}`);
    assert.ok(v[2] >= 1 && v[2] <= v[3] && v[3] <= 180, `${past} ${wait} ${v}`);
    if (s && s.lastRating >= 2) assert.ok(addDays(at, Math.ceil(v[2] / 0.9)) >= s.due, 'refait en avance : l’échéance ne recule pas');
  }
  assert.ok(gaps([2], 1)[0] > gaps([2], 5)[0]);
});
test('refaire le même jour ne gonfle pas l’écart ; réussir en retard compte plus', () => {
  const s1 = step(null, 2, D, 3, 'z'), s2 = step(s1, 2, D, 3, 'z');
  near(s2.interval, s1.interval - 2, s1.interval + 2);
  assert.ok(gaps([2, 2], 3, undefined, 20)[1] > gaps([2, 2])[1]);
});
test('sans note d’étoiles, tout marche ; « maîtrisé » demande deux réussites ou « Facile »', () => {
  for (const st of [null, undefined, 0]) assert.ok(Number.isFinite(nextInterval(null, 2, st)));
  const ts = Date.parse(`${D}T10:00:00`), day = (n) => ts + n * 864e5;
  assert.equal(statusOf(replay([{ rating: 2, ts }], 1, 'a'), D), 'learning');
  assert.equal(statusOf(replay([{ rating: 3, ts }], 3, 'a'), D), 'mastered');
  assert.equal(statusOf(replay([{ rating: 2, ts }, { rating: 2, ts: day(15) }], 3, 'a'), addDays(D, 15)), 'mastered');
});
test('les cartes gardent leur rythme', () => {
  assert.deepEqual([0, 1, 2].map((r) => nextInterval(null, r, 3, 'x', CARD_PARAMS)), [1, 1, 3]);
  assert.deepEqual(gaps([2, 2, 2, 2], 3, CARD_PARAMS), [3, 7, 17, 40]);
});
test('revoir en avance, même dix fois par jour, ne casse pas les échéances', () => {
  for (const P of [CARD_PARAMS, EX_PARAMS]) for (const r of [2, 3]) {
    const s1 = step(null, r, D, 3, 'e', P); let s = s1;
    for (let i = 0; i < 10; i++) s = step(s, r, D, 3, 'e', P);
    assert.equal(s.due, s1.due); assert.equal(s.interval, s1.interval); assert.equal(s.count, 11);
    // tous les jours : l'échéance n'avance jamais et ne recule que doucement
    s = step(s1, r, s1.due, 3, 'e', P);
    let day = s1.due; for (let i = 0; i < 60; i++) { day = addDays(day, 1); const n = step(s, r, day, 3, 'e', P); assert.ok(n.due >= s.due && n.due > day); s = n; }
  }
});
test('carte : oubliée en avance, elle revient demain ; difficile en avance, l’échéance reste', () => {
  let s = null, day = D; for (const r of [2, 2, 2]) { s = step(s, r, day, 3, 'f', CARD_PARAMS); day = s.due; }
  const early = addDays(s.last, 2);
  assert.equal(step(s, 0, early, 3, 'f', CARD_PARAMS).due, addDays(early, 1));
  assert.equal(step(s, 1, early, 3, 'f', CARD_PARAMS).due, s.due);
  assert.equal(nextInterval(s, 2, 3, 'f', CARD_PARAMS, early), s.interval - 2);
});
test('carte sue dès la première bonne réponse, à revoir quand son jour arrive', () => {
  const s = step(null, 2, D, 3, 'g', CARD_PARAMS);
  assert.equal(cardLevel(null), 'new'); assert.equal(cardLevel(s), 'mastered'); assert.equal(cardLevel(step(s, 0, D, 3, 'g', CARD_PARAMS)), 'learning');
  assert.equal(cardStatus(s, D), 'mastered'); assert.equal(cardStatus(s, s.due), 'due');
});
