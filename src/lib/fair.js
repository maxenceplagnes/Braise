// Fair-play : empêche de « farmer » l'XP et les HX en enchaînant des actions trop vite.
// Personne n'est banni : une action trop rapide ou en double ne rapporte simplement rien,
// et une journée nettement suspecte vaut une pénalité (XP et HX retirés), de plus en plus
// lourde si elle se répète. Tout est recalculé à partir des données synchronisées
// (historique, colles, concentration) : chaque appareil et le classement de la classe
// arrivent au même résultat, et ça ne dépend pas d'un compteur qu'on pourrait effacer.
import { dayKey } from './dates.js';
import { xpFor, isCard, isSuccess } from './game.js';

/** Les règles s'appliquent à partir de ce jour (l'historique d'avant reste tel quel). */
export const FAIR_SINCE = '2026-12-08';
/** Une carte notée en moins de 2 s n'a pas été lue. */
export const CARD_MIN_SEC = 2;
/** Un exercice validé en moins de 20 s : fait sur papier avant, ou cliqué au hasard. */
export const EX_MIN_SEC = 20;
/** Exercices « express » (moins de 20 s) qui rapportent quand même, par jour (on a pu les faire sur papier). */
export const FAST_EX_PER_DAY = 8;
/** Cartes qui rapportent de l'XP, par jour. */
export const CARDS_PER_DAY = 500;
/** Minutes de concentration qui comptent, par jour. */
export const FOCUS_MAX_DAY = 600;
/** Colles et épreuves qui rapportent des HX, par jour. */
export const COLLES_PER_DAY = { practice: 4, real: 2, exam: 3 };
/** Actions trop rapides dans une journée à partir desquelles elle est jugée suspecte. */
export const SUSPECT_DAY = 15;
/** Pénalités successives (sur 30 jours glissants) : la 1re, la 2e, puis toutes les suivantes. */
export const PENALTIES = [{ xp: 50, hx: 10 }, { xp: 100, hx: 25 }, { xp: 200, hx: 50 }];

const REASONS = {
  card: 'cartes notées en moins de 2 secondes',
  ex: 'exercices validés en quelques secondes',
  colle: 'colles ajoutées en série',
};

/**
 * @param logs historique trié par date
 * @returns xpOf (XP retenue par tentative), xp (total après pénalités), cardsOk / exHx (pour les HX),
 *          blocked (Map id → raison), penalties [{ day, xp, hx, reasons }]
 */
export function fairPlay(logs, kv = {}) {
  const xpOf = new Map();
  const blocked = new Map();
  const suspect = new Map(); // jour → { n, why: Set }
  const flag = (day, why) => {
    const x = suspect.get(day) || { n: 0, why: new Set() };
    x.n++; x.why.add(why); suspect.set(day, x);
  };
  const credited = new Map(); // `${jour}|${exercice ou carte}` → XP déjà donnée
  const fastEx = new Map(), cardsDay = new Map();
  let xp = 0, cardsOk = 0, exHx = 0;
  for (const l of logs) {
    const day = dayKey(l.ts);
    const sec = typeof l.durationSec === 'number' ? l.durationSec : null;
    let gain = xpFor(l);
    if (day < FAIR_SINCE) {
      xpOf.set(l.id, gain); xp += gain;
      if (isCard(l)) cardsOk++; else exHx += isSuccess(l) ? ((l.stars || 0) >= 4 ? 3 : 2) : 1;
      continue;
    }
    if (isCard(l)) {
      const k = `${day}|${l.cardId}`;
      if (sec != null && sec < CARD_MIN_SEC) { gain = 0; blocked.set(l.id, 'fast'); flag(day, 'card'); }
      else if (credited.has(k)) { gain = 0; blocked.set(l.id, 'again'); } // revue de la même carte le même jour
      else if ((cardsDay.get(day) || 0) >= CARDS_PER_DAY) { gain = 0; blocked.set(l.id, 'cap'); }
      if (gain > 0) { credited.set(k, gain); cardsDay.set(day, (cardsDay.get(day) || 0) + 1); cardsOk++; }
    } else {
      const k = `${day}|${l.exId}`;
      if (isSuccess(l) && sec != null && sec < EX_MIN_SEC) {
        const n = (fastEx.get(day) || 0) + 1;
        fastEx.set(day, n);
        if (n > FAST_EX_PER_DAY) { gain = 0; blocked.set(l.id, 'fast'); flag(day, 'ex'); }
      }
      // le même exercice plusieurs fois dans la journée : seule la meilleure tentative compte
      const before = credited.get(k) || 0;
      if (gain > 0) {
        const add = Math.max(0, gain - before);
        if (!add && !blocked.has(l.id)) blocked.set(l.id, 'again');
        if (add) exHx += isSuccess(l) ? ((l.stars || 0) >= 4 ? 3 : 2) : (before ? 0 : 1);
        credited.set(k, Math.max(before, gain));
        gain = add;
      }
    }
    xpOf.set(l.id, gain);
    xp += gain;
  }
  // colles ajoutées en série (une colle notée se déclare en un clic)
  const colleDay = new Map();
  let colleHx = 0, examHx = 0;
  for (const c of [...(kv.colles || [])].filter((c) => !c.deleted && c.kind !== 'demo').sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))) {
    const day = c.createdAt ? dayKey(c.createdAt) : c.date || '';
    const kind = c.kind === 'real' || c.kind === 'exam' ? c.kind : 'practice';
    const k = `${day}|${kind}`;
    const n = (colleDay.get(k) || 0) + 1;
    colleDay.set(k, n);
    if (n > COLLES_PER_DAY[kind] && day >= FAIR_SINCE) { blocked.set(c.id, 'cap'); if (kind === 'real' && n > COLLES_PER_DAY.real + 2) flag(day, 'colle'); continue; }
    if (kind === 'exam') examHx += 10; else colleHx += kind === 'real' ? 5 : 10;
  }
  // concentration : au plus 10 h par jour
  const focusDay = new Map();
  for (const f of kv.focus || []) if (!f.deleted) focusDay.set(f.day, (focusDay.get(f.day) || 0) + (f.min || 0));
  let focusMin = 0;
  for (const [d, m] of focusDay) focusMin += d < FAIR_SINCE ? m : Math.min(FOCUS_MAX_DAY, m);
  // journées suspectes → pénalités, plus lourdes si elles se répètent sur 30 jours
  const penalties = [];
  const days = [...suspect.entries()].filter(([, x]) => x.n >= SUSPECT_DAY).sort((a, b) => a[0].localeCompare(b[0]));
  for (const [day, x] of days) {
    const recent = penalties.filter((p) => (Date.parse(day) - Date.parse(p.day)) / 86400000 < 30).length;
    const p = PENALTIES[Math.min(recent, PENALTIES.length - 1)];
    penalties.push({ day, xp: p.xp, hx: p.hx, n: x.n, reasons: [...x.why].map((w) => REASONS[w]) });
  }
  const xpPenalty = penalties.reduce((a, p) => a + p.xp, 0);
  return {
    xpOf, blocked, penalties, cardsOk, exHx, colleHx, examHx, focusMin,
    xpGross: xp, xpPenalty, xp: Math.max(0, xp - xpPenalty),
    hxPenalty: penalties.reduce((a, p) => a + p.hx, 0),
  };
}
