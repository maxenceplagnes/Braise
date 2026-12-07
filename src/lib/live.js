// Quiz en direct de la classe (façon Kahoot) : l'animateur choisit une source de
// questions, la classe répond en même temps sur les téléphones, podium à la fin.
import { GAMMES, GAMME_MIX, gammeStream, bankStream, toChoices, shuffle } from './gammes.js';
import { PHYS_QUIZZES, PHYS_BANKS } from '../data/physique-express.js';
import { THEMATIC_LISTS } from '../data/vocab.js';
import { GRAMMAR } from '../data/grammar.js';
import { QCM_CHAPTERS, qcmStream } from './qcm.js';

export const LIVE_DURS = [15, 20, 30];
export const LIVE_COUNTS = [5, 10, 15];

/** Sources de questions proposées à l'animateur. */
export function liveSources(state) {
  const userCards = (state.kv.userCards || []).filter((c) => !c.deleted && c.kind !== 'vocab' && c.front && c.back && c.back.length <= 140);
  const out = [
    { group: 'Gammes de calcul', items: [GAMME_MIX, ...GAMMES].map((g) => ({ id: `m:${g.id}`, name: g.name, icon: g.icon })) },
    { group: 'QCM de maths (cours)', items: QCM_CHAPTERS.map((c) => ({ id: `q:${c.id}`, name: c.short, icon: c.icon })) },
    { group: 'Physique express', items: PHYS_QUIZZES.map((p) => ({ id: `p:${p.id}`, name: p.name, icon: p.icon })) },
    { group: 'Anglais', items: [
      { id: 'v:all', name: 'Vocabulaire (tous thèmes)', icon: '🇬🇧' },
      ...THEMATIC_LISTS.map((t) => ({ id: `v:${t.id}`, name: t.name, icon: t.emoji })),
      { id: 'g:all', name: 'Grammaire et verbes irréguliers', icon: '✍️' },
    ] },
  ];
  if (userCards.length >= 4) out.push({ group: 'Mes cartes', items: [{ id: 'u:all', name: `Mes cartes perso (${userCards.length})`, icon: '🃏' }] });
  return out;
}
export function sourceLabel(id, state) {
  for (const g of liveSources(state)) { const it = g.items.find((x) => x.id === id); if (it) return it.name; }
  return 'Quiz';
}

const clip = (t, n = 90) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
function vocabBank(listId) {
  const lists = listId === 'all' ? THEMATIC_LISTS : THEMATIC_LISTS.filter((t) => t.id === listId);
  const bank = [];
  for (const t of lists) {
    for (const [en, fr] of t.words) {
      const others = t.words.filter((w) => w[1] !== fr).map((w) => w[1]);
      if (Math.random() < 0.5) bank.push({ q: `Traduire en français : « ${en} »`, a: clip(fr), w: shuffle(others).slice(0, 6).map((x) => clip(x)) });
      else bank.push({ q: `Traduire en anglais : « ${fr} »`, a: clip(en), w: shuffle(t.words.filter((w) => w[0] !== en)).slice(0, 6).map((w) => clip(w[0])) });
    }
  }
  return bank;
}
function grammarBank() {
  const bank = [];
  for (const g of GRAMMAR) {
    const backs = g.cards.map((c) => c.back).filter((b) => b && b.length <= 120);
    for (const c of g.cards) if (c.front && c.back && c.back.length <= 120) bank.push({ q: clip(c.front, 160), a: c.back, w: shuffle(backs.filter((b) => b !== c.back)).slice(0, 6) });
  }
  return bank;
}
function cardBank(state) {
  const cards = (state.kv.userCards || []).filter((c) => !c.deleted && c.kind !== 'vocab' && c.front && c.back && c.back.length <= 140);
  return cards.map((c) => {
    const same = cards.filter((x) => x.id !== c.id && x.subjectId === c.subjectId).map((x) => x.back);
    const any = cards.filter((x) => x.id !== c.id).map((x) => x.back);
    return { q: clip(c.front, 200), a: c.back, w: shuffle(same.length >= 3 ? same : any).slice(0, 6) };
  });
}

/** Fabrique n questions { q, choices[4] } et la liste des bonnes réponses (indices). */
export function buildLive(src, n, state) {
  let next;
  if (src.startsWith('m:')) next = gammeStream(src.slice(2));
  else if (src.startsWith('p:')) next = bankStream(PHYS_BANKS[src.slice(2)] || []);
  else if (src.startsWith('q:')) next = qcmStream(src.slice(2));
  else if (src.startsWith('v:')) next = bankStream(vocabBank(src.slice(2)));
  else if (src.startsWith('g:')) next = bankStream(grammarBank());
  else next = bankStream(cardBank(state));
  const questions = [], key = [], seen = new Set();
  for (let tries = 0; questions.length < n && tries < n * 6; tries++) {
    const q = next();
    if (!q || seen.has(q.q + q.a)) continue;
    seen.add(q.q + q.a);
    questions.push({ q: q.q, choices: q.choices });
    key.push(q.choices.indexOf(q.a));
  }
  return { questions, key };
}
export { toChoices };

/** Points d'une réponse : 1000 au plus, selon la rapidité (500 minimum si juste). */
export const answerPoints = (ans, good, dur) => (ans && ans.c === good ? Math.round(500 + 500 * Math.max(0, 1 - ans.t / (dur * 1000))) : 0);

/** Classement : [{ uid, name, photo, score, correct, last }] trié. `upto` : nombre de questions corrigées. */
export function liveScores(quiz, players) {
  const upto = (quiz.key || []).length;
  const survie = quiz.mode === 'survie';
  return players.map((p) => {
    let score = 0, correct = 0, last = 0, out = null;
    for (let i = 0; i < upto; i++) {
      const pts = out == null ? answerPoints(p.answers?.[i], quiz.key[i], quiz.dur) : 0;
      score += pts; if (pts) correct++;
      if (i === upto - 1) last = pts;
      // mode survie : éliminé à la première erreur (ou absence de réponse)
      if (survie && out == null && !pts) out = i;
    }
    return { ...p, score, correct, last, out };
  }).sort((a, b) => (survie ? (a.out == null ? 1e9 : a.out) - (b.out == null ? 1e9 : b.out) : 0) * -1 || b.score - a.score || (a.name || '').localeCompare(b.name || '', 'fr'));
}
