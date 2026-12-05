// Répétition espacée adaptée aux exercices (inspirée de SM-2).
// L'état d'un exercice est entièrement recalculé à partir de l'historique :
// deux appareils qui ont le même historique ont donc exactement le même planning.
import { addDays, dayKey } from './dates.js';

export const RATINGS = [
  { v: 0, key: 'fail', label: 'Pas trouvé', hint: 'Je bloque', tone: 'rose' },
  { v: 1, key: 'help', label: "Avec de l'aide", hint: 'Indication ou corrigé', tone: 'lilac' },
  { v: 2, key: 'good', label: 'Réussi', hint: 'Avec un peu d’effort', tone: 'mint' },
  { v: 3, key: 'easy', label: 'Facile', hint: 'Sans hésiter', tone: 'sky' },
];

// Exercices : premiers intervalles selon la note, plafond d'une année de prépa
export const EX_PARAMS = { first: [1, 2, 4, 7], max: 120 };
// Cartes : on revient plus vite au début, puis on espace davantage
export const CARD_PARAMS = { first: [1, 1, 3, 5], max: 365, card: true };

export const CARD_RATINGS = [
  { v: 0, label: 'À revoir', hint: 'Je ne savais pas', tone: 'rose' },
  { v: 1, label: 'Difficile', hint: 'Retrouvé avec peine', tone: 'lilac' },
  { v: 2, label: 'Bien', hint: 'Je savais', tone: 'mint' },
  { v: 3, label: 'Facile', hint: 'Évident', tone: 'sky' },
];

export function initialState(stars = 3) {
  return { reps: 0, lapses: 0, interval: 0, ease: 2.5 - 0.1 * ((stars || 3) - 3), due: null, last: null, lastRating: null, count: 0 };
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/** Calcule le prochain intervalle (en jours) sans modifier l'état. */
export function nextInterval(state, rating, stars = 3, salt = '', P = EX_PARAMS) {
  const s = state || initialState(stars);
  let iv;
  if (rating === 0) iv = 1;
  else if (s.reps === 0) iv = P.first[rating] + (!P.card && rating >= 2 && stars <= 2 ? 1 : 0);
  else if (rating === 1) iv = Math.max(2, Math.round(s.interval * 1.2));
  else if (rating === 2) iv = Math.round(s.interval * s.ease);
  else iv = Math.round(s.interval * s.ease * 1.3);
  if (rating >= 2 && s.reps > 0) iv = Math.max(iv, s.interval + 1);
  if (iv >= 5) iv = Math.round(iv * (0.92 + 0.16 * hash(salt + s.count))); // léger flou pour étaler
  return Math.min(P.max, Math.max(1, iv));
}

export function step(state, rating, day, stars = 3, salt = '', P = EX_PARAMS) {
  const s = { ...(state || initialState(stars)) };
  const iv = nextInterval(s, rating, stars, salt, P);
  if (rating === 0) {
    s.lapses += 1;
    s.reps = 0;
    s.ease = Math.max(1.3, s.ease - 0.2);
  } else {
    s.reps += 1;
    if (rating === 1) s.ease = Math.max(1.3, s.ease - 0.15);
    if (rating === 3) s.ease = Math.min(3.2, s.ease + 0.15);
  }
  s.interval = iv;
  s.last = day;
  s.due = addDays(day, iv);
  s.lastRating = rating;
  s.count += 1;
  return s;
}

/** Rejoue l'historique (logs triés) d'un exercice. */
export function replay(logs, stars = 3, salt = '', P = EX_PARAMS) {
  let s = null;
  for (const l of logs) s = step(s, l.rating, dayKey(l.ts), stars, salt, P);
  if (s) s.first = dayKey(logs[0].ts);
  return s;
}

/** Statut lisible d'un exercice. */
export function statusOf(state, today) {
  if (!state) return 'new';
  if (state.due <= today) return 'due';
  if (state.interval >= 21 && state.lastRating >= 2) return 'mastered';
  return 'learning';
}
