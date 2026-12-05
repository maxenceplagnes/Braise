// Flammes (série de jours), gels de série, XP et badges.
// Tout est déduit de l'historique (logs) + la liste des jours « gelés ».
import { addDays, dayKey, diffDays } from './dates.js';

export const MAX_FREEZES = 5;

export const FLAME_TIERS = [
  { min: 0, key: 'ash', name: 'Braise éteinte', colors: ['#d9d2cc', '#b9aea6', '#efe9e4'] },
  { min: 1, key: 'ember', name: 'Flamme vive', colors: ['#ff9a5a', '#ff6f61', '#ffd27a'] },
  { min: 7, key: 'rose', name: 'Flamme rose', colors: ['#ff8fb1', '#e8578a', '#ffd0dc'], unlock: '1 semaine' },
  { min: 30, key: 'amethyst', name: 'Flamme améthyste', colors: ['#b79cff', '#7d5cf0', '#e3d8ff'], unlock: '1 mois' },
  { min: 100, key: 'sapphire', name: 'Flamme saphir', colors: ['#7cc8ff', '#3b82f6', '#d6efff'], unlock: '100 jours' },
  { min: 365, key: 'gold', name: 'Flamme dorée', colors: ['#ffd76a', '#f59e0b', '#fff3c4'], unlock: '1 an' },
];

export function flameTier(streak) {
  let t = FLAME_TIERS[0];
  for (const tier of FLAME_TIERS) if (streak >= tier.min) t = tier;
  return t;
}

export const isSuccess = (l) => l.rating >= 2;

/** XP gagnée pour une tentative. */
export function xpFor(log) {
  const mult = [0.2, 0.6, 1, 1.25][log.rating] ?? 0;
  return Math.round((log.stars || 2) * 10 * mult);
}

export function levelFor(xp) {
  // niveau n atteint à 60·n·(n−1)/2 XP : 0, 60, 180, 360, 600…
  let n = 1;
  while (60 * (n * (n + 1)) / 2 <= xp) n++;
  const base = (60 * (n * (n - 1))) / 2, next = (60 * (n * (n + 1))) / 2;
  return { level: n, progress: (xp - base) / (next - base), toNext: next - xp };
}

/** Le log donne-t-il un gel de série ? (5★ réussi, au plus 1 fois par exercice et par semaine) */
function freezeEarnings(logs) {
  const lastEarn = new Map();
  const earns = [];
  for (const l of logs) {
    if (l.stars === 5 && isSuccess(l)) {
      const d = dayKey(l.ts);
      const prev = lastEarn.get(l.exId);
      if (!prev || diffDays(d, prev) >= 7) {
        lastEarn.set(l.exId, d);
        earns.push({ day: d, logId: l.id, reason: '5star' });
      }
    }
  }
  return earns;
}

/**
 * Simulation jour par jour : série, record, gels disponibles.
 * @param logs triés par date
 * @param frozen Set de jours gelés
 */
export function computeGame(logs, frozen, today = dayKey()) {
  const active = new Map();
  for (const l of logs) {
    const d = dayKey(l.ts);
    active.set(d, (active.get(d) || 0) + 1);
  }
  const earns = freezeEarnings(logs);
  const earnByDay = new Map();
  for (const e of earns) earnByDay.set(e.day, (earnByDay.get(e.day) || 0) + 1);

  const days = [...active.keys(), ...frozen].sort();
  let streak = 0, best = 0, freezes = 0, milestones = 0;
  const events = []; // pour l'historique des récompenses
  if (days.length) {
    for (let d = days[0]; d <= today; d = addDays(d, 1)) {
      if (frozen.has(d) && !active.has(d)) {
        freezes = Math.max(0, freezes - 1);
      } else if (active.has(d)) {
        streak += 1;
        if (streak % 7 === 0) { freezes = Math.min(MAX_FREEZES, freezes + 1); milestones++; events.push({ day: d, type: 'milestone', streak }); }
      } else if (d !== today) {
        streak = 0;
      }
      const e = earnByDay.get(d) || 0;
      freezes = Math.min(MAX_FREEZES, freezes + e);
      best = Math.max(best, streak);
    }
  }
  const doneToday = active.get(today) || 0;
  const xp = logs.reduce((s, l) => s + xpFor(l), 0);
  return { streak, best, freezes, doneToday, active, xp, earns, milestones, events };
}

/**
 * Jours manqués à couvrir par des gels (si on en a assez). Retourne la liste
 * des jours à geler, ou [] si rien à faire / pas assez de gels.
 */
export function freezesToApply(logs, frozen, today = dayKey()) {
  const active = new Set(logs.map((l) => dayKey(l.ts)));
  const yesterday = addDays(today, -1);
  if (active.has(yesterday) || frozen.has(yesterday)) return [];
  // dernier jour actif ou gelé avant aujourd'hui
  const past = [...active, ...frozen].filter((d) => d < today).sort();
  if (!past.length) return [];
  const last = past[past.length - 1];
  const missing = [];
  for (let d = addDays(last, 1); d < today; d = addDays(d, 1)) missing.push(d);
  const g = computeGame(logs, frozen, last);
  if (g.streak === 0 || missing.length > g.freezes) return [];
  return missing;
}

// ---------------- Badges ----------------
export const BADGES = [
  { id: 'first', icon: '🔥', name: 'Première braise', desc: 'Termine ton premier exercice.', test: (s) => s.total >= 1 },
  { id: 'ten', icon: '📚', name: 'Dix de der', desc: '10 exercices faits.', test: (s) => s.total >= 10 },
  { id: 'fifty', icon: '🏔️', name: 'Cinquantaine', desc: '50 exercices faits.', test: (s) => s.total >= 50 },
  { id: 'hundred', icon: '💯', name: 'Centurion', desc: '100 exercices faits.', test: (s) => s.total >= 100 },
  { id: 'week', icon: '🌸', name: 'Semaine de feu', desc: '7 jours d’affilée.', test: (s) => s.best >= 7 },
  { id: 'month', icon: '🔮', name: 'Mois ardent', desc: '30 jours d’affilée.', test: (s) => s.best >= 30 },
  { id: 'five', icon: '⭐', name: 'Cinq étoiles', desc: 'Réussis un exercice ★★★★★.', test: (s) => s.fiveStar >= 1 },
  { id: 'comeback', icon: '🌱', name: 'Revanche', desc: 'Réussis un exercice que tu avais raté.', test: (s) => s.comebacks >= 1 },
  { id: 'solo', icon: '🧠', name: 'Sans filet', desc: '10 réussites sans indication ni corrigé.', test: (s) => s.solo >= 10 },
  { id: 'chapter', icon: '🏆', name: 'Chapitre maîtrisé', desc: 'Réussis tous les exercices d’un chapitre.', test: (s) => s.chaptersDone >= 1 },
];

export function badgeStats(logs, game, library) {
  const byEx = new Map();
  let fiveStar = 0, solo = 0, comebacks = 0;
  for (const l of logs) {
    const prev = byEx.get(l.exId);
    if (isSuccess(l) && l.stars === 5) fiveStar++;
    if (isSuccess(l) && !l.usedHint && !l.usedCorrection) solo++;
    if (isSuccess(l) && prev && prev.some((p) => p.rating === 0)) comebacks++;
    byEx.set(l.exId, [...(prev || []), l]);
  }
  let chaptersDone = 0;
  if (library) {
    for (const ch of library.chapters) {
      const exs = ch.exercises.filter((e) => e.statement);
      if (exs.length >= 5 && exs.every((e) => (byEx.get(e.id) || []).some(isSuccess))) chaptersDone++;
    }
  }
  return { total: logs.length, best: game.best, fiveStar, solo, comebacks, chaptersDone };
}

export function unlockedBadges(stats) {
  return BADGES.filter((b) => b.test(stats)).map((b) => b.id);
}
