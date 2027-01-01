// Culture générale : données complètes, questions justes et sans la réponse dedans, espacement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lib } from './setup.mjs';

const L = await lib('culture.js');
const D = (f) => import(new URL(`../../src/data/${f}.js`, import.meta.url));
const { CULTURE_DOC, CULTURE_THEMES } = await D('culture'), { CULTURE_PLUS } = await D('culturePlus'), { CULTURE_BONUS } = await D('cultureBonus'), { CULTURE_SUBJECTS } = await D('cultureMap'), { CULTURE_QUIZ } = await D('cultureQuiz'), { CULTURE_PB, CULTURE_CIT } = await D('culturePb');
const MAIN = [...CULTURE_DOC, ...CULTURE_PLUS], ALL = [...MAIN, ...CULTURE_BONUS], IDS = ALL.map((w) => w.id), DAY = 864e5;

test('fiches : complètes, sans doublon, un thème et des questions pour chacune', () => {
  assert.equal(new Set(IDS).size, IDS.length); assert.equal(CULTURE_THEMES.length, 12); assert.equal(CULTURE_DOC.length, 113); assert.deepEqual([MAIN.length, CULTURE_BONUS.length], [210, 90]);
  for (const w of ALL) {
    for (const k of ['id', 't', 'a', 'd', 'g', 'i', 'n', 's', ...(w.u ? ['u', 'ctx', 'hl', 'h', 'dire'] : ['o', 'c'])]) assert.ok(typeof w[k] === 'string' && w[k].trim(), `${w.id}.${k}`);
    assert.equal(w.y < 0, /av\./.test(w.d), `${w.id} : année ${w.y} pour « ${w.d} »`); assert.ok(w.th >= 1 && w.th <= 12 && Number.isInteger(w.y) && w.y, w.id); assert.ok(CULTURE_QUIZ[w.id]?.length, w.id);
  }
  for (const [th, , , refs] of CULTURE_PB) { assert.ok(th >= 1 && th <= 12); for (const r of refs) assert.ok(IDS.includes(r), r); }
  for (const [id] of CULTURE_CIT) assert.ok(id == null || IDS.includes(id), id);
  const tile = readFileSync(new URL('../../src/screens/Outils.jsx', import.meta.url), 'utf8'); assert.ok(tile.includes(`${ALL.length} œuvres à apprendre`));
});

test('fiches : toutes au même niveau de détail, celles du document comme les autres', async () => {
  const { CULTURE_FULL } = await D('cultureFull'), n = (t) => t.trim().split(/\s+/).length;
  assert.deepEqual(Object.keys(CULTURE_FULL).sort(), ALL.filter((w) => !w.u).map((w) => w.id).sort());
  for (const w of ALL) {
    const x = w.u ? { ...w, idee: w.i } : CULTURE_FULL[w.id];
    for (const [k, min] of [['u', 7], ['ctx', 35], ['h', 120], ['idee', 45], ['dire', 75]]) assert.ok(n(x[k]) >= min, `${w.id}.${k} : ${n(x[k])} mots`);
    assert.ok(x.hl && !/["']/.test(Object.values(CULTURE_FULL[w.id] || {}).join('')), w.id);
  }
});

test('questions : quatre choix distincts, la bonne réponse dedans, jamais donnée par le texte', () => {
  const kinds = {};
  for (let k = 0; k < 3; k++) for (const w of ALL) {
    const qs = L.questionsOn(w, ALL, { quiz: CULTURE_QUIZ, cits: CULTURE_CIT }); assert.ok(qs.length >= 3, w.id);
    for (const q of qs) {
      kinds[q.kind] = (kinds[q.kind] || 0) + 1;
      assert.equal(new Set(q.opts).size, 4, q.key); assert.ok(q.opts.includes(q.good), q.key); if (q.kind === 'resume') assert.ok(!q.good.includes('…') || ALL.some((x) => [x.u, x.i, x.c].includes(q.good)), q.key);
      if (q.text && q.kind !== 'citation') { const t = L.norm(q.text); for (const x of L.norm(L.author(w)).split(/[^a-z]+/).filter((y) => y.length >= 5)) assert.ok(!new RegExp(`\\b${x}\\b`).test(t), `${q.key} : ${x}`); }
      if (q.kind === 'auteur') for (const o of q.opts) if (o !== q.good) assert.ok(!ALL.some((x) => x.t === w.t && L.author(x) === o), q.key);
    }
  }
  assert.deepEqual(Object.keys(kinds).sort(), ['auteur', 'citation', 'contenu', 'epoque', 'idee', 'oeuvre', 'resume', 'scene']);
});

test('carte : chaque œuvre reliée, chaque sujet fourni, des mots qui existent', () => {
  const { subjects, of } = L.linkSubjects(ALL.map((w) => (CULTURE_BONUS.includes(w) ? { ...w, x: 1 } : w)), CULTURE_SUBJECTS), tags = new Set(ALL.flatMap((w) => L.tagsOf(w).map((t) => t.toLowerCase())));
  assert.equal(new Set(subjects.map((s) => s.id)).size, subjects.length); assert.equal(new Set(subjects.map((s) => s.th)).size, 12);
  for (const [id, , , ask, words, extra] of CULTURE_SUBJECTS) {
    assert.ok(ask.endsWith(' ?'), id); for (const k of words.split(', ')) assert.ok(tags.has(k), `${id} : « ${k} » ne sert à aucune œuvre`); for (const x of extra.split(', ')) assert.ok(IDS.includes(x), `${id} : ${x}`);
  }
  for (const s of subjects) assert.ok(s.works.filter((w) => !w.x).length >= 8, `${s.id} : ${s.works.length}`);
  for (const w of ALL) assert.ok(of.get(w.id).length >= 1, w.id);
  assert.ok([...of.values()].filter((l) => l.length >= 2).length >= 295);
  // l'arbre : les secondaires après les principales, le reste replié derrière « autres œuvres »
  const t = L.cultureTree(CULTURE_THEMES, { subjects, of }, { max: 8 }), lib = t.children[4].children[0];
  assert.equal(t.children.length, 12); assert.equal(lib.children.length, 9); assert.equal(lib.children[8].kind, 'more');
  const full = L.cultureTree(CULTURE_THEMES, { subjects, of }, { more: new Set(['liberte']) }).children[4].children[0].children.map((n) => !!n.work.x);
  assert.equal(full.length, lib.count); assert.ok(full.indexOf(true) > full.lastIndexOf(false));
  assert.equal(L.cultureTree(CULTURE_THEMES, { subjects, of }, { keep: () => false }).children.length, 0);
});

test('époques et formulations', () => {
  const by = (id) => ALL.find((w) => w.id === id);
  assert.equal(L.era(-441), 'Ve siècle av. J.-C.'); assert.equal(L.era(8), 'Ier siècle'); assert.equal(L.era(1862), 'XIXe siècle'); assert.equal(L.era(1984), 'Années 1980');
  assert.ok(!L.clearEra(by('hamlet')) && !L.clearEra(by('maus')) && L.clearEra(by('miserables')));
  assert.equal(L.authorAsk(by('guernica')), 'Qui a peint'); assert.equal(L.authorAsk(by('matrix')), 'Qui a réalisé'); assert.equal(L.authorAsk(by('antigone')), 'Qui a écrit'); assert.equal(L.authorAsk(by('sacre-printemps')), 'Qui a composé'); assert.equal(L.authorAsk(by('fontaine')), 'Qui a créé');
});

test('série : seulement les œuvres demandées, celles à revoir d’abord, pas deux fois la même question', () => {
  const ids = IDS.slice(0, 14), now = Date.now(), items = ids.map((id, i) => ({ id, due: i < 4 ? now - 1 : now + 5 * DAY, last: now }));
  const qs = L.makeQuiz(ids, ALL, { n: 10, items, now, quiz: CULTURE_QUIZ, cits: CULTURE_CIT });
  assert.equal(qs.length, 10); assert.equal(new Set(qs.map((q) => q.id)).size, 10); assert.deepEqual(new Set(qs.slice(0, 4).map((q) => q.id)), new Set(ids.slice(0, 4)));
  const one = L.makeQuiz(['matrix'], ALL, { n: 10, quiz: CULTURE_QUIZ }); assert.ok(one.length >= 4 && one.every((q) => q.good !== 'Matrix')); assert.equal(new Set(one.map((q) => q.key)).size, one.length);
  assert.equal(L.makeQuiz([], ALL, { n: 10 }).length, 0);
});

test('suivi : plus on sait, plus l’œuvre revient tard ; une erreur la ramène demain', () => {
  let x = L.newCulture('a', 0), now = 0; const gaps = [];
  for (let k = 0; k < 7; k++) { x = L.gradeCulture(x, true, now); gaps.push(x.ivl); now = x.due; }
  assert.deepEqual(gaps, [2, 5, 13, 33, 83, 120, 120]);
  assert.equal(L.gradeCulture(x, true, now - DAY).ivl, 120); // pas encore due : rien ne bouge
  x = L.gradeCulture(x, false, now); assert.equal(x.ivl, 1); assert.equal(x.due <= now + DAY && x.due > now, true);
  assert.equal(L.gradeCulture(x, true, now + 60000).ivl, 1); // juste après une erreur : elle revient quand même demain
  assert.equal(L.dueCulture({ culture: [{ id: 'a', due: 5 }, { id: 'b', due: 5, deleted: true }] }, 10).length, 1);
});
