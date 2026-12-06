// Points faibles : on croise les exercices (ratés, difficiles, corrigé consulté),
// les cartes oubliées et les démonstrations / questions de cours mal sues en
// colle, chapitre par chapitre, pour savoir quoi retravailler en priorité.
import { diffDays, dayKey } from './dates.js';
import { demoHistory } from './sciColle.js';
import { courseQuestion } from './courseQuestion.js';

const recency = (last, today) => {
  if (!last) return 1;
  const d = diffDays(last, today);
  return d <= 14 ? 1 : d <= 45 ? 0.75 : 0.5;
};

/** Poids de faiblesse d'un exercice et raison lisible. */
function exWeak(s, usedCorr, today) {
  if (!s) return null;
  let w = 0;
  const why = [];
  if (s.lastRating === 0) { w += 3; why.push('raté la dernière fois'); } else if (s.lastRating === 1) { w += 1.5; why.push('difficile'); }
  if (s.lapses) { w += Math.min(3, s.lapses) * 0.8; if (s.lapses > 1) why.push(`raté ${s.lapses} fois`); }
  if (usedCorr && s.lastRating != null && s.lastRating < 3) { w += Math.min(2, usedCorr) * 0.6; why.push('corrigé consulté'); }
  if (w && s.due && s.due < today) w += 0.5;
  if (!w) return null;
  return { w: w * recency(s.last, today), why: why.join(', ') };
}

function cardWeak(s, today) {
  if (!s) return null;
  let w = 0;
  if (s.lastRating === 0) w += 1.5; else if (s.lastRating === 1) w += 0.7;
  if (s.lapses) w += Math.min(3, s.lapses) * 0.4;
  if (!w) return null;
  return { w: w * recency(s.last, today), why: s.lastRating === 0 ? 'oubliée' : s.lastRating === 1 ? 'retrouvée avec peine' : `oubliée ${s.lapses} fois` };
}

/**
 * Tous les chapitres avec leur score de faiblesse, du plus faible au plus solide.
 * @param s état du store ; `programmes(subject)` et `programmeChapters(prog)` pour relier les démonstrations.
 */
export function weakPoints(s, { programmes, programmeChapters } = {}) {
  const today = s.today;
  const corr = new Map();
  for (const l of s.logs) if (l.usedCorrection && diffDays(dayKey(l.ts), today) <= 60) corr.set(l.exId, (corr.get(l.exId) || 0) + 1);
  const rows = new Map();
  const row = (ch) => {
    if (!rows.has(ch.key)) rows.set(ch.key, { key: ch.key, chapter: ch, subjectId: ch.subjectId, score: 0, ex: [], cards: [], demos: [], seen: 0, total: 0, solid: 0 });
    return rows.get(ch.key);
  };
  for (const ch of s.library.chapters) {
    const r = row(ch);
    for (const ex of ch.exercises) {
      if (!ex.statement) continue;
      r.total++;
      const st = s.srs.get(ex.id);
      if (st) { r.seen++; if (st.lastRating >= 2) r.solid++; }
      const k = exWeak(st, corr.get(ex.id), today);
      if (k) { r.score += k.w; r.ex.push({ ex, w: k.w, why: k.why }); }
    }
  }
  for (const c of s.cards.values()) {
    if (!c.chapterKey || c.vocab || c.gram) continue;
    const ch = s.library.chapterMap.get(c.chapterKey);
    if (!ch) continue;
    const r = row(ch);
    const st = s.cardSrs.get(c.id);
    r.total++;
    if (st) { r.seen++; if (st.lastRating >= 2) r.solid++; }
    const k = cardWeak(st, today);
    if (k) { r.score += k.w; r.cards.push({ card: c, w: k.w, why: k.why }); }
  }
  // démonstrations / questions de colle : dernier résultat
  const loose = [];
  if (programmes) {
    const hist = demoHistory(s.kv.colles);
    const subjects = [...new Set(['maths', ...s.kv.subjects.map((x) => x.id)])];
    for (const subj of subjects) {
      for (const prog of programmes(subj)) {
        const chKeys = programmeChapters ? programmeChapters(prog) : [];
        for (const d of prog.demos || []) {
          const res = hist.get(`${prog.id}:${d.id}`);
          if (!res?.length) continue;
          const last = res[res.length - 1];
          if (last === 2) continue;
          const w = last === 0 ? 3 : 1.5;
          const item = { prog, demo: d, w, why: last === 0 ? 'pas sue en colle' : 'hésitante en colle' };
          const ch = chKeys.map((k) => s.library.chapterMap.get(k)).find(Boolean);
          if (ch) { const r = row(ch); r.score += w; r.demos.push(item); } else loose.push(item);
        }
      }
    }
    // questions de la banque (physique-chimie) posées en colle
    for (const [k, res] of hist) {
      if (!k.startsWith('qbank:') || !res.length || res[res.length - 1] === 2) continue;
      const c = [...(s.kv.colles || [])].reverse().find((x) => !x.deleted && x.demo && `${x.demo.progId}:${x.demo.id}` === k);
      if (!c) continue;
      const w = res[res.length - 1] === 0 ? 2.5 : 1.2;
      const item = { prog: { id: c.demo.progId, title: 'Questions de cours', virtual: true }, demo: { id: c.demo.id, title: c.demo.title }, w, why: res[res.length - 1] === 0 ? 'pas sue en colle' : 'hésitante en colle' };
      const ch = (c.chapters || []).map((x) => s.library.chapterMap.get(x)).find(Boolean);
      if (ch) { const r = row(ch); r.score += w; r.demos.push(item); } else loose.push(item);
    }
  }
  // démonstrations non reliées à un chapitre : une ligne par programme
  const byProg = new Map();
  for (const it of loose) {
    if (!byProg.has(it.prog.id)) byProg.set(it.prog.id, { key: `prog:${it.prog.id}`, chapter: null, prog: it.prog, subjectId: it.prog.subject || 'maths', score: 0, ex: [], cards: [], demos: [], seen: 0, total: 0, solid: 0 });
    const r = byProg.get(it.prog.id);
    r.score += it.w; r.demos.push(it); r.seen++;
  }
  const list = [...rows.values(), ...byProg.values()];
  for (const r of list) {
    r.ex.sort((a, b) => b.w - a.w);
    r.cards.sort((a, b) => b.w - a.w);
    r.demos.sort((a, b) => b.w - a.w);
    r.level = r.score >= 8 ? 'high' : r.score >= 3.5 ? 'mid' : r.score > 0 ? 'low' : r.seen ? 'ok' : 'new';
    r.mastery = r.seen ? r.solid / Math.max(1, r.total) : 0;
  }
  list.sort((a, b) => b.score - a.score || a.mastery - b.mastery);
  return { list, top: list.filter((r) => r.score > 0).slice(0, 5) };
}


/** Libellé court d'une carte (question précise). */
export const cardLabel = (card) => (card.auto ? courseQuestion(card).q : (card.front || '').replace(/\$/g, '')).slice(0, 120);

/** Phrase de synthèse : « 3 exercices ratés · 2 cartes oubliées · 1 démo pas sue ». */
export function summary(r) {
  const p = [];
  const fail = r.ex.filter((x) => /raté/.test(x.why)).length, hard = r.ex.length - fail;
  if (fail) p.push(`${fail} exercice${fail > 1 ? 's' : ''} raté${fail > 1 ? 's' : ''}`);
  if (hard) p.push(`${hard} exercice${hard > 1 ? 's' : ''} difficile${hard > 1 ? 's' : ''}`);
  if (r.cards.length) p.push(`${r.cards.length} carte${r.cards.length > 1 ? 's' : ''} à revoir`);
  if (r.demos.length) p.push(`${r.demos.length} question${r.demos.length > 1 ? 's' : ''} de colle mal sue${r.demos.length > 1 ? 's' : ''}`);
  return p.join(' · ');
}
