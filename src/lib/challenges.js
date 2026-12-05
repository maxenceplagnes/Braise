// Défis de la semaine : trois défis par semaine (lundi → dimanche), les mêmes sur
// tous les appareils (tirés à partir du numéro de semaine), qui rapportent des HX.
// La progression est recalculée à partir de l'historique, comme le reste.
import { addDays, dayKey, parseDay } from './dates.js';
import { isCard, isSuccess, activityByDay } from './game.js';

const POOL = [
  // exercices
  { id: 'ex10', g: 0, icon: '📝', label: 'Fais 10 exercices', goal: 10, hx: 40, m: 'ex' },
  { id: 'ex20', g: 0, icon: '📚', label: 'Fais 20 exercices', goal: 20, hx: 75, m: 'ex' },
  { id: 'solo5', g: 0, icon: '🧠', label: 'Réussis 5 exercices sans indication ni corrigé', goal: 5, hx: 50, m: 'solo' },
  { id: 'hard3', g: 0, icon: '⭐', label: 'Réussis 3 exercices ★★★★ ou plus', goal: 3, hx: 60, m: 'hard' },
  { id: 'chap3', g: 0, icon: '🧭', label: 'Travaille 3 chapitres différents', goal: 3, hx: 40, m: 'chapters' },
  // cartes
  { id: 'cards100', g: 1, icon: '🃏', label: 'Révise 100 cartes', goal: 100, hx: 40, m: 'cards' },
  { id: 'cards250', g: 1, icon: '🐘', label: 'Révise 250 cartes', goal: 250, hx: 80, m: 'cards' },
  { id: 'english60', g: 1, icon: '🇬🇧', label: 'Révise 60 cartes d’anglais', goal: 60, hx: 45, m: 'english' },
  // régularité et colles
  { id: 'days5', g: 2, icon: '🔥', label: 'Sois actif 5 jours cette semaine', goal: 5, hx: 50, m: 'days' },
  { id: 'days7', g: 2, icon: '🌋', label: 'Les 7 jours de la semaine', goal: 7, hx: 90, m: 'days' },
  { id: 'colle1', g: 2, icon: '🎤', label: 'Fais une simulation de colle', goal: 1, hx: 40, m: 'colles' },
  { id: 'colle3', g: 2, icon: '🏅', label: 'Fais 3 simulations de colle', goal: 3, hx: 85, m: 'colles' },
  { id: 'demo3', g: 2, icon: '✍️', label: 'Récite 3 démonstrations de cours', goal: 3, hx: 50, m: 'demos' },
  { id: 'exam1', g: 2, icon: '⏱️', label: 'Termine une épreuve chronométrée', goal: 1, hx: 50, m: 'exams' },
];

/** Lundi de la semaine d'un jour. */
export const weekStart = (day) => addDays(day, -((parseDay(day).getDay() + 6) % 7));

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Les trois défis d'une semaine : un d'exercices, un de cartes, un de régularité / colle. */
export function challengesFor(week) {
  const h = hash(`braise:${week}`);
  return [0, 1, 2].map((g, i) => {
    const pool = POOL.filter((c) => c.g === g);
    return pool[(h >>> (i * 8)) % pool.length];
  });
}

const isEnglishCard = (id) => /^(voc|gram):/.test(id) || /:(ef|fe)$/.test(id);

function measures(logs, colles, from, to) {
  const m = { ex: 0, solo: 0, hard: 0, chapters: 0, cards: 0, english: 0, days: 0, colles: 0, demos: 0, exams: 0 };
  const chapters = new Set();
  const inWeek = logs.filter((l) => { const d = dayKey(l.ts); return d >= from && d <= to; });
  for (const l of inWeek) {
    if (isCard(l)) { m.cards++; if (isEnglishCard(l.cardId)) m.english++; continue; }
    m.ex++;
    chapters.add(l.exId.split(':').slice(0, 2).join(':'));
    if (isSuccess(l) && !l.usedHint && !l.usedCorrection) m.solo++;
    if (isSuccess(l) && (l.stars || 0) >= 4) m.hard++;
  }
  m.chapters = chapters.size;
  m.days = activityByDay(inWeek).active.size;
  for (const c of colles || []) {
    if (c.deleted || !c.date || c.date < from || c.date > to) continue;
    if (c.kind === 'exam') m.exams++;
    else if (c.kind !== 'real' && c.kind !== 'demo') m.colles++;
    if (c.demo && c.demo.result != null) m.demos++;
  }
  return m;
}

/** État des défis de la semaine en cours + total des HX gagnés par les défis depuis le début. */
export function challengeState(logs, colles, today = dayKey()) {
  const cur = weekStart(today);
  let earned = 0, completed = 0;
  const first = logs.length ? weekStart(dayKey(Math.min(...logs.map((l) => l.ts)))) : cur;
  let current = null;
  for (let w = first; w <= cur; w = addDays(w, 7)) {
    const m = measures(logs, colles, w, addDays(w, 6));
    const list = challengesFor(w).map((c) => ({ ...c, value: Math.min(c.goal, m[c.m]), done: m[c.m] >= c.goal }));
    for (const c of list) if (c.done) { earned += c.hx; completed++; }
    if (w === cur) current = list;
  }
  return { week: cur, ends: addDays(cur, 6), list: current, earned, completed };
}
