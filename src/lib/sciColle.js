// Générateur de colles de sciences (maths, physique…) : une question de cours
// (démonstration du programme ou encadré du cours) + des exercices des chapitres
// concernés, choisis en fonction de l'historique. Entièrement local, sans IA.
import { diff5 } from './library.js';
import { statusOf } from './srs.js';
import { addDays, parseDay } from './dates.js';
import { courseQuestion } from './courseQuestion.js';

const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Tirage pondéré (poids ≥ 0). */
export function weightedPick(list, weight, rnd = Math.random) {
  const ws = list.map((x) => Math.max(0, weight(x)));
  const total = ws.reduce((a, w) => a + w, 0);
  if (!list.length || total <= 0) return list[Math.floor(rnd() * list.length)] ?? null;
  let r = rnd() * total;
  for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
}

/** Chapitres de la bibliothèque qui correspondent à un programme (mots-clés du titre). */
export function guessChapters(prog, chapters) {
  const keys = (prog.keywords?.length ? prog.keywords : norm(prog.title).split(/[^a-z]+/).filter((w) => w.length >= 6)).map(norm);
  return chapters
    .filter((ch) => ch.subjectId === (prog.subject || 'maths') && ch.title && keys.some((k) => norm(ch.title).includes(k)))
    .map((ch) => ch.key);
}

/** Historique des démonstrations : clé `${progId}:${demoId}` → résultats (0 pas sue, 1 hésitante, 2 sue), du plus ancien au plus récent. */
export function demoHistory(colles) {
  const h = new Map();
  for (const c of [...(colles || [])].filter((c) => !c.deleted && c.demo).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0))) {
    const k = `${c.demo.progId}:${c.demo.id}`;
    if (!h.has(k)) h.set(k, []);
    if (c.demo.result != null) h.get(k).push(c.demo.result);
  }
  return h;
}

export function demoLevel(results) {
  if (!results?.length) return 'new';
  const last = results[results.length - 1];
  return last === 2 ? 'mastered' : last === 1 ? 'learning' : 'due';
}

/** Démonstration à poser : jamais vue ou mal sue en priorité. */
export function pickDemo(prog, history, { exclude = [], rnd = Math.random } = {}) {
  const pool = prog.demos.filter((d) => !exclude.includes(d.id));
  return weightedPick(pool.length ? pool : prog.demos, (d) => {
    const lvl = demoLevel(history.get(`${prog.id}:${d.id}`));
    return { new: 4, due: 4, learning: 2, mastered: 0.6 }[lvl];
  }, rnd);
}

/** Poids d'un exercice : nouveaux, ratés ou à revoir d'abord. */
function exWeight(ex, srs, today) {
  const s = srs.get(ex.id);
  if (!s) return 3;
  const st = statusOf(s, today);
  if (s.lastRating === 0) return 3.5;
  return { due: 2.5, learning: 1.5, mastered: 0.5 }[st] ?? 1;
}

/**
 * Exercices de colle : un exercice abordable (★★–★★★) puis un plus costaud (★★★ et plus),
 * en évitant ceux déjà tirés.
 */
export function pickExercises(exercises, srs, { count = 2, exclude = [], today, rnd = Math.random } = {}) {
  let pool = exercises.filter((e) => e.statement && !exclude.includes(e.id));
  const out = [];
  const bands = count >= 2 ? [(d) => d == null || d <= 3, (d) => d == null || d >= 3] : [() => true];
  for (let i = 0; i < count && pool.length; i++) {
    const band = bands[Math.min(i, bands.length - 1)];
    const cand = pool.filter((e) => band(diff5(e)));
    const pick = weightedPick(cand.length ? cand : pool, (e) => exWeight(e, srs, today), rnd);
    if (!pick) break;
    out.push(pick);
    pool = pool.filter((e) => e.id !== pick.id);
  }
  return out;
}

/** Exercices de la banque intégrée (quand la fiche de TD n'est pas importée). */
export function pickBank(prog, { count = 2, exclude = [], rnd = Math.random } = {}) {
  const pool = (prog?.bank || []).filter((b) => !exclude.includes(b.id));
  const out = [];
  const copy = [...pool];
  while (out.length < count && copy.length) out.push(copy.splice(Math.floor(rnd() * copy.length), 1)[0]);
  return out;
}

/** Carte « question de cours » pour la physique : un encadré des chapitres choisis. */
export function pickCourseCard(cards, chapterKeys, cardSrs, { exclude = [], rnd = Math.random } = {}) {
  const set = new Set(chapterKeys);
  const pool = [...cards.values()].filter((c) => c.chapterKey && set.has(c.chapterKey) && !c.vocab && !c.gram && !exclude.includes(c.id));
  return weightedPick(pool, (c) => {
    const s = cardSrs.get(c.id);
    // les encadrés nommés (théorème, relation de…) donnent des questions plus nettes
    const clear = courseQuestion(c).generic ? 0.35 : 1;
    return clear * (!s ? 2 : s.lastRating === 0 ? 3 : 1);
  }, rnd);
}

/**
 * Jour de référence pour le programme de colle : dès le samedi, on bascule sur
 * la semaine suivante (les colles de la semaine sont passées, le week-end sert
 * à préparer celles du lundi).
 */
export function colleRefDay(today) {
  const dow = parseDay(today).getDay(); // 0 dimanche, 6 samedi
  return dow === 6 ? addDays(today, 2) : dow === 0 ? addDays(today, 1) : today;
}
/** Le programme courant est-il celui de la semaine qui vient (week-end) ? */
export const isNextWeek = (prog, today) => !!prog?.from && prog.from > today && prog.from <= addDays(today, 2);

/** Programme de la semaine (dès le samedi : celui de la semaine suivante), sinon le prochain, sinon le dernier. */
export function currentProgramme(progs, todayReal) {
  const today = colleRefDay(todayReal);
  const dated = progs.filter((p) => p.from && p.to);
  return dated.find((p) => p.from <= today && today <= p.to)
    || dated.filter((p) => p.from > today).sort((a, b) => a.from.localeCompare(b.from))[0]
    || [...dated].sort((a, b) => b.to.localeCompare(a.to))[0]
    || progs[0] || null;
}
