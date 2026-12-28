// Répétition espacée adaptée aux exercices (inspirée de SM-2).
// L'état d'un exercice est entièrement recalculé à partir de l'historique :
// deux appareils qui ont le même historique ont donc exactement le même planning.
import { addDays, dayKey, diffDays } from './dates.js';

export const RATINGS = [
  { v: 0, key: 'fail', label: 'Pas trouvé', hint: 'Je bloque', tone: 'rose' },
  { v: 1, key: 'help', label: "Avec de l'aide", hint: 'Indication ou corrigé', tone: 'lilac' },
  { v: 2, key: 'good', label: 'Réussi', hint: 'Avec un peu d’effort', tone: 'mint' },
  { v: 3, key: 'easy', label: 'Facile', hint: 'Sans hésiter', tone: 'sky' },
];

// Exercices : un exercice coûte 10 minutes ou plus et il y en a des centaines, bien plus qu'une carte de 5 secondes.
// Pas réussi : il revient tout de suite. Réussi : ~2 semaines, 6 semaines, 4 mois ; facile : ~6 semaines, puis 6 mois.
// `first` : première fois ; `again` : réussi après un échec ou avec de l'aide ; `stars` : plus long s'il est facile (★).
export const EX_PARAMS = { first: [1, 2, 14, 45], again: [1, 2, 7, 21], stars: [1, 1.4, 1.2, 1, 0.85, 0.7], max: 180, ease: 3, minEase: 2, maxEase: 3.6 };
// Cartes : on revient plus vite au début, puis on espace davantage
export const CARD_PARAMS = { first: [1, 1, 3, 5], max: 365, ease: 2.5, minEase: 1.3, maxEase: 3.2, card: true };

export const CARD_RATINGS = [
  { v: 0, label: 'À revoir', hint: 'Je ne savais pas', tone: 'rose' },
  { v: 1, label: 'Difficile', hint: 'Retrouvé avec peine', tone: 'lilac' },
  { v: 2, label: 'Bien', hint: 'Je savais', tone: 'mint' },
  { v: 3, label: 'Facile', hint: 'Évident', tone: 'sky' },
];

export function initialState(stars = 3, P = EX_PARAMS) {
  return { reps: 0, lapses: 0, interval: 0, ease: P.ease - 0.1 * ((stars || 3) - 3), due: null, last: null, lastRating: null, count: 0 };
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/** Exercices : l'écart part du temps vraiment écoulé (réussi avec un mois de retard = su depuis plus longtemps que prévu). */
function exInterval(s, rating, stars, day, P) {
  if (rating === 0) return s.lastRating === 0 ? 2 : 1;
  if (rating === 1) return s.lastRating === 1 ? Math.min(5, s.interval + 2) : 2;
  if (s.lastRating == null) return P.first[rating] * (P.stars[stars] || 1);
  if (s.lastRating < 2) return P.again[rating];
  return gone(s, day) * s.ease * (rating === 3 ? 1.5 : 1);
}
/** Jours écoulés depuis la dernière révision qui a compté pour l'échéance (`from`). */
const gone = (s, day) => Math.max(0, diffDays(day, s.from || s.last));

/**
 * Prochain passage : { iv } en jours, et `keep` si l'échéance déjà prévue ne bouge pas.
 * Revu en avance (à volonté, veille de DS…) : seul le temps écoulé compte. Trop tôt pour prouver quoi que ce
 * soit, l'échéance reste la même : ni repoussée de plusieurs mois en une soirée, ni rapprochée.
 */
function plan(s, rating, stars, salt, P, day) {
  const early = s.due && day < s.due && (P.card ? s.reps > 0 && rating >= 1 : s.lastRating >= 2 && rating >= 2);
  let iv;
  if (!P.card) iv = Math.round(exInterval(s, rating, stars || 3, day, P));
  else if (rating === 0) iv = 1;
  else if (early) iv = rating === 1 ? 0 : Math.round(gone(s, day) * s.ease * (rating === 3 ? 1.3 : 1));
  else if (s.reps === 0) iv = P.first[rating];
  else if (rating === 1) iv = Math.max(2, Math.round(s.interval * 1.2));
  else if (rating === 2) iv = Math.round(s.interval * s.ease);
  else iv = Math.round(s.interval * s.ease * 1.3);
  if (P.card && !early && rating >= 2 && s.reps > 0) iv = Math.max(iv, s.interval + 1);
  if (iv >= 5) iv = Math.round(iv * (0.92 + 0.16 * hash(salt + s.count))); // léger flou pour étaler
  iv = Math.min(P.max, Math.max(1, iv));
  const left = early ? diffDays(s.due, day) : 0;
  return iv <= left ? { iv: left, keep: true } : { iv, keep: false };
}

/** Calcule le prochain intervalle (en jours) sans modifier l'état. */
export function nextInterval(state, rating, stars = 3, salt = '', P = EX_PARAMS, day = dayKey()) {
  return plan(state || initialState(stars, P), rating, stars, salt, P, day).iv;
}

export function step(state, rating, day, stars = 3, salt = '', P = EX_PARAMS) {
  const s = { ...(state || initialState(stars, P)) };
  const { iv, keep } = plan(s, rating, stars, salt, P, day);
  if (!keep) {
    if (rating === 0) {
      s.lapses += 1;
      s.reps = 0;
      s.ease = Math.max(P.minEase, s.ease - 0.2);
    } else {
      s.reps += 1;
      if (rating === 3) s.ease = Math.min(P.maxEase, s.ease + 0.15);
    }
    s.interval = iv;
    s.from = day;
    s.due = addDays(day, iv);
  }
  if (rating === 1) s.ease = Math.max(P.minEase, s.ease - 0.15);
  s.last = day;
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
  // réussi une seule fois ne suffit pas, sauf « Facile »
  if (state.interval >= 21 && state.lastRating >= 2 && (state.reps >= 2 || state.lastRating === 3)) return 'mastered';
  return 'learning';
}

/** Cartes : sue = dernière réponse « Bien » ou « Facile », même si elle est à revoir aujourd'hui (compteurs, barres). */
export const cardLevel = (st) => (!st ? 'new' : st.lastRating >= 2 ? 'mastered' : 'learning');
/** Pastille d'une carte : « à revoir » passe devant. */
export const cardStatus = (st, today) => (st && st.due <= today ? 'due' : cardLevel(st));
