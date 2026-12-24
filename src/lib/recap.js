// Ce qu'on a fait : pendant une séance (bilan de fin) et pendant une semaine (bilan du dimanche).
import { addDays, dayKey, parseDay } from './dates.js';
import { isCard, isSuccess } from './game.js';
import { statusOf } from './srs.js';
import { mondayOf, planningEvents } from './planning.js';

/** Matière d'une tentative (exercice « maths:3:3.1 », carte « card:maths:… » ou carte perso). */
export function subjectOf(l, s) {
  if (l.exId) return l.exId.split(':')[0];
  if (l.cardId?.startsWith('card:')) return l.cardId.split(':')[1];
  return s.cards.get(l.cardId)?.subjectId || (s.kv.userCards || []).find((c) => c.id === l.cardId)?.subjectId || null;
}

export const plural = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export function weekLabel(monday) {
  const a = parseDay(monday), b = parseDay(addDays(monday, 6));
  return a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} ${MONTHS[b.getMonth()]}` : `${a.getDate()} ${MONTHS[a.getMonth()]} – ${b.getDate()} ${MONTHS[b.getMonth()]}`;
}
export const fmtMin = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`);

/** Bilan d'une séance : ce qui a bougé depuis `since`, comparé à la mémoire d'avant (`before` : Map des révisions). */
export function sessionRecap(s, { since, before, cards = false }) {
  const logs = s.logs.filter((l) => l.ts >= since && !l.deleted && isCard(l) === cards);
  const now = cards ? s.cardSrs : s.srs;
  const ids = [...new Set(logs.map((l) => l.cardId || l.exId))];
  const groups = new Map();
  for (const id of ids) {
    const it = cards ? s.cards.get(id) : s.library.exercises.get(id);
    if (!it) continue;
    const key = it.chapterKey || `s:${it.subjectId}:${it.sub || ''}`;
    const g = groups.get(key) || { key, subjectId: it.subjectId, chapterKey: it.chapterKey, sub: it.sub, fresh: 0, solid: 0, again: 0, n: 0 };
    g.n++;
    const st = now.get(id);
    if (!before.has(id)) g.fresh++;
    if (st?.lastRating === 0) g.again++; else if (statusOf(st, s.today) === 'mastered' && statusOf(before.get(id), s.today) !== 'mastered') g.solid++;
    groups.set(key, g);
  }
  const progress = [...groups.values()].sort((a, b) => b.n - a.n).slice(0, 3).map((g) => {
    const all = cards
      ? [...s.cards.values()].filter((c) => (g.chapterKey ? c.chapterKey === g.chapterKey : c.subjectId === g.subjectId && !c.chapterKey && (c.sub || '') === (g.sub || '')))
      : (s.library.chapterMap.get(g.chapterKey)?.exercises || []).filter((e) => e.statement);
    const seen = (m) => all.filter((x) => m.has(x.id)).length;
    const ch = g.chapterKey && s.library.chapterMap.get(g.chapterKey);
    const subj = s.kv.subjects.find((x) => x.id === g.subjectId);
    return { ...g, subj, total: all.length, from: seen(before), to: seen(now), name: ch?.title || ch?.label || (g.sub === 'grammar' ? 'Grammaire' : g.sub === 'vocab' ? 'Vocabulaire' : subj?.name || 'Cartes') };
  });
  const tomorrow = addDays(s.today, 1);
  const due = (m, has) => [...m].filter(([id, st]) => has(id) && st.due <= tomorrow).length;
  const events = planningEvents(s.kv, tomorrow, tomorrow).filter((e) => ['colle', 'ds', 'task'].includes(e.kind));
  return {
    n: logs.length, ok: logs.filter(isSuccess).length, sec: logs.reduce((a, l) => a + (l.durationSec || 0), 0), progress,
    next: { cards: due(s.cardSrs, (id) => s.cards.has(id)), ex: due(s.srs, (id) => s.library.exercises.has(id)), events },
  };
}

/** Bilan d'une semaine (lundi → dimanche). */
export function weekRecap(s, monday = mondayOf(dayKey())) {
  const days = Array.from({ length: 7 }, (_, i) => ({ day: addDays(monday, i), min: 0, n: 0 }));
  const end = addDays(monday, 6);
  const by = new Map();
  let ex = 0, okEx = 0, cards = 0, sec = 0;
  for (const l of s.logs) {
    if (l.deleted) continue;
    const d = s.dayOf ? s.dayOf(l) : dayKey(l.ts);
    if (d < monday || d > end) continue;
    const o = days.find((x) => x.day === d);
    o.min += (l.durationSec || 0) / 60; o.n++; sec += l.durationSec || 0;
    if (isCard(l)) cards++; else { ex++; if (isSuccess(l)) okEx++; }
    const sid = subjectOf(l, s);
    if (sid) by.set(sid, (by.get(sid) || 0) + (l.durationSec || 0) / 60);
  }
  const focus = (s.kv.focus || []).filter((f) => !f.deleted && f.day >= monday && f.day <= end).reduce((a, f) => a + f.min, 0);
  const subjects = [...by].map(([id, min]) => ({ subj: s.kv.subjects.find((x) => x.id === id) || { id, name: id }, min: Math.round(min) })).sort((a, b) => b.min - a.min).slice(0, 4);
  return { monday, end, days: days.map((d) => ({ ...d, min: Math.round(d.min) })), ex, rate: ex ? Math.round((okEx / ex) * 100) : null, cards, min: Math.round(sec / 60), focus, active: days.filter((d) => d.n).length, subjects, empty: !ex && !cards && !focus };
}
