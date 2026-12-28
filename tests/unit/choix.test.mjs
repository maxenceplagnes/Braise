// Séance du jour : quels chapitres ? Simulation de plusieurs semaines, sur dix chapitres.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lib } from './setup.mjs';

const { pickExercises } = await lib('pick.js');
const { step } = await lib('srs.js');
const { addDays } = await lib('dates.js');
const LIST = Array.from({ length: 10 }, (_, c) => Array.from({ length: 30 }, (_, k) => ({ id: `${c + 1}:${k}`, ch: `m:${c + 1}`, diff: 1 + (k % 5), order: k }))).flat();
const RECENT = Array.from({ length: 10 }, (_, i) => `m:${10 - i}`);

/** Joue `days` jours ; `note(e, jour)` donne la note. Renvoie les chapitres du jour. */
function play({ days = 28, goal = 3, mode, boost = () => new Map(), note = () => 2, list = LIST, active }) {
  const srs = new Map(), log = [], out = []; let day = '2026-11-02';
  for (let d = 0; d < days; d++, day = addDays(day, 1)) {
    const used = new Map(); for (const [x, ch] of log) if (x > addDays(day, -14)) used.set(ch, (used.get(ch) || 0) + 1);
    const ids = pickExercises(list, goal, { srs, today: day, boost: boost(day), used, recent: RECENT, mode, active });
    assert.equal(new Set(ids).size, ids.length);
    const es = ids.map((id) => list.find((e) => e.id === id));
    out.push(es.map((e) => e.ch));
    for (const e of es) { const s = step(srs.get(e.id) || null, note(e, d), day, e.diff, e.id); s.first = srs.get(e.id)?.first || day; srs.set(e.id, s); log.push([day, e.ch]); }
  }
  return out;
}
const count = (out) => { const m = {}; for (const ch of out.flat()) m[ch] = (m[ch] || 0) + 1; return m; };
const rescue = () => new Map([['m:10', { w: 2, kind: 'rescue', until: '2027-01-01' }]]);
const prep = () => new Map([['m:10', { w: 4, kind: 'prep', until: '2027-01-01' }], ['m:9', { w: 3, kind: 'prep', until: '2027-01-01' }]]);

test('variés : jamais deux fois le même chapitre dans la journée, et tous les chapitres y passent', () => {
  const out = play({}); for (const d of out) { assert.equal(d.length, 3); assert.equal(new Set(d).size, 3); }
  const c = count(out); assert.equal(Object.keys(c).length, 10);
  assert.ok(Math.max(...Object.values(c)) <= 2 * Math.min(...Object.values(c)), JSON.stringify(c));
  // un seul exercice par jour : la rotation se fait d'un jour à l'autre
  const one = play({ goal: 1, days: 20 }).flat(); assert.equal(new Set(one.slice(0, 10)).size, 10, one.join(' '));
});
test('variés : même en ratant tout le chapitre 10, il ne remplit pas la séance', () => {
  const out = play({ note: (e) => (e.ch === 'm:10' ? 0 : 2) });
  for (const d of out) assert.ok(d.filter((x) => x === 'm:10').length <= 1, d.join(' '));
});
test('variés : rattrapage un tiers au plus, DS la moitié au plus', () => {
  for (const d of play({ boost: rescue })) { assert.equal(d.filter((x) => x === 'm:10').length, 1, d.join(' ')); assert.ok(new Set(d).size >= 3); }
  for (const d of play({ boost: prep, goal: 6, days: 8 })) assert.equal(d.filter((x) => x === 'm:10' || x === 'm:9').length, 3, d.join(' '));
});
test('variés : s’il n’y a rien ailleurs, la séance reste pleine', () => {
  const out = play({ boost: rescue, list: LIST.filter((e) => e.ch === 'm:10'), days: 5 }); for (const d of out) assert.equal(d.length, 3);
});
test('récents : surtout les deux derniers chapitres, le DS et le rattrapage d’abord', () => {
  const c = count(play({ mode: 'recent', days: 12 })), n = 36;
  assert.ok((c['m:10'] || 0) + (c['m:9'] || 0) >= n * 0.55, JSON.stringify(c)); assert.ok(Object.keys(c).length > 3, 'un peu des autres quand même');
  for (const d of play({ mode: 'recent', boost: rescue, days: 5 })) assert.deepEqual([...new Set(d)], ['m:10']);
});
test('chapitre en pause : pas de nouvel exercice ; moitié de révisions au plus tant qu’il reste du nouveau', () => {
  for (const mode of ['varied', 'recent']) {
    assert.ok(!play({ mode, active: (ch) => ch !== 'm:10' }).flat().includes('m:10'));
    const today = '2026-12-01', srs = new Map(LIST.slice(0, 200).map((e) => [e.id, { due: '2026-11-20', last: '2026-11-10', first: '2026-11-01', lastRating: 2, interval: 10 }]));
    for (const goal of [1, 3, 4, 7]) {
      const ids = pickExercises(LIST, goal, { srs, today, recent: RECENT, mode }); assert.equal(ids.length, goal);
      assert.equal(ids.filter((id) => srs.has(id)).length, Math.ceil(goal / 2));
    }
    // en cours de journée : ce qui est déjà fait compte
    const planned = LIST.slice(0, 2); assert.equal(pickExercises(LIST.slice(2), 1, { srs, today, recent: RECENT, mode, planned }).filter((id) => srs.has(id)).length, 0);
  }
});
