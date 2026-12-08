// Fair-play : empêche de « farmer » l'XP et les HX.
//
// Deux niveaux, bien séparés :
//  1. Ce qui ne rapporte pas (ou moins) : actions trop rapides, en double, en parallèle (plusieurs
//     onglets), ou au-delà d'un volume par jour (rendement décroissant). Ce n'est jamais une
//     punition : rien n'est retiré, l'action ne compte simplement pas, ou à moitié.
//  2. La pénalité (carton jaune) : seulement pour des actions IMPOSSIBLES avec l'appli, parce que
//     l'écran l'empêche (exercice validé avant la fin du délai de 5 s, carte notée moins de 0,35 s
//     après avoir affiché la réponse), seulement sur les actions enregistrées par une version de
//     l'appli qui applique ces délais (fp), et seulement si elles sont nombreuses ET forment une
//     bonne part de la journée. Aller vite, réviser beaucoup, saisir d'anciennes colles, utiliser
//     deux appareils ou une vieille version de l'appli ne peut jamais en déclencher.
// Personne n'est banni. Tout est recalculé à partir des données synchronisées : chaque appareil
// et le classement de la classe arrivent au même résultat.
import { dayKey } from './dates.js';
import { xpFor, isCard, isSuccess } from './game.js';

/** Les règles s'appliquent à partir de ce jour (l'historique d'avant reste tel quel). */
export const FAIR_SINCE = '2026-12-08';
/** Une carte notée en moins de 1,2 s (2 s pour « À revoir ») ne rapporte pas : elle n'a pas été lue. */
export const CARD_MIN_SEC = 1.2;
export const CARD_AGAIN_MIN_SEC = 2;
/** En dessous, une carte n'a pas pu être notée depuis l'écran (afficher la réponse, puis 0,35 s). */
const CARD_IMPOSSIBLE_SEC = 0.3;
/** En dessous, un exercice n'a pas pu être validé depuis l'écran (bouton bloqué 5 s). */
const EX_IMPOSSIBLE_SEC = 4;
/** Temps de référence d'un exercice : 30 s par étoile (au moins 30 s). En dessous, XP au prorata. */
export const EX_SEC_PER_STAR = 30;
/** Exercices « express » (faits sur papier avant) qui rapportent quand même tout, par jour. */
export const FAST_EX_PER_DAY = 5;
/** Rendement décroissant par jour : [plein tarif jusqu'à, moitié jusqu'à]. */
export const CARDS_DAY = [200, 400];
export const EX_DAY = [25, 50];
export const FOCUS_DAY = [240, 480]; // minutes
/** Colles et épreuves qui rapportent des HX, par jour, et durée minimale (s). */
export const COLLES_PER_DAY = { practice: 4, real: 2, exam: 3 };
/** Vraies colles : 2 par date de colle, et au plus 10 saisies le même jour (rattrapage compris). */
export const REAL_COLLES_ENTRY_DAY = 10;
export const COLLE_MIN_SEC = { practice: 300, exam: 600 };
/** Carton jaune : au moins 25 actions impossibles dans la journée, et au moins 30 % de ses actions. */
export const SUSPECT_DAY = 25;
export const SUSPECT_SHARE = 0.3;
/** Pénalités successives (sur 30 jours glissants) : la 1re, la 2e, puis toutes les suivantes. */
export const PENALTIES = [{ xp: 50, hx: 10 }, { xp: 100, hx: 25 }, { xp: 200, hx: 50 }];
/** Compatibilité (ancien nom) */
export const FOCUS_MAX_DAY = FOCUS_DAY[1];
export const CARDS_PER_DAY = CARDS_DAY[1];
export const EX_MIN_SEC = EX_SEC_PER_STAR;

const REASONS = {
  card: 'cartes notées plus vite que ne le permet l’appli',
  ex: 'exercices validés avant de pouvoir l’être',
};

/** Rendement décroissant : n-ième action de la journée (1, 2…) → coefficient 1, ½ ou 0. */
const taper = (n, [full, half]) => (n <= full ? 1 : n <= half ? 0.5 : 0);

/**
 * Temps vraiment disponible pour chaque tentative : jamais plus que le temps écoulé depuis
 * l'action précédente (plusieurs onglets ou plusieurs exercices ouverts en même temps ne
 * comptent qu'une fois). Les tentatives enregistrées ensemble (épreuve, simulation de colle)
 * se partagent le temps de la séance.
 */
function effectiveTimes(logs) {
  const eff = new Map();
  let i = 0, prevTs = -Infinity;
  while (i < logs.length) {
    let j = i;
    while (j + 1 < logs.length && logs[j + 1].ts - logs[j].ts < 1500) j++;
    const batch = logs.slice(i, j + 1);
    const avail = (batch[0].ts - prevTs) / 1000 + (batch[batch.length - 1].ts - batch[0].ts) / 1000;
    const declared = batch.map((l) => (typeof l.durationSec === 'number' ? l.durationSec : null));
    const sum = declared.reduce((a, d) => a + (d || 0), 0);
    const k = sum > avail && sum > 0 ? avail / sum : 1;
    batch.forEach((l, n) => eff.set(l.id, declared[n] == null ? null : declared[n] * k));
    prevTs = batch[batch.length - 1].ts;
    i = j + 1;
  }
  return eff;
}

/** Minutes de concentration d'une journée, sans compter deux fois les séances qui se chevauchent. */
function focusUnion(list) {
  const iv = list.map((f) => [(f.ts || 0) - (f.min || 0) * 60000, f.ts || 0]).sort((a, b) => a[0] - b[0]);
  if (iv.some(([, e]) => !e)) return list.reduce((a, f) => a + (f.min || 0), 0); // anciennes séances sans heure
  let total = 0, cur = null;
  for (const [s, e] of iv) {
    if (!cur || s > cur[1]) { if (cur) total += cur[1] - cur[0]; cur = [s, e]; } else cur[1] = Math.max(cur[1], e);
  }
  if (cur) total += cur[1] - cur[0];
  return total / 60000;
}
/** Minutes qui comptent (rendement décroissant au-delà de 4 h). */
export const focusWeighted = (m) => Math.min(m, FOCUS_DAY[0]) + 0.5 * Math.max(0, Math.min(m, FOCUS_DAY[1]) - FOCUS_DAY[0]);

/** Minutes de concentration qui comptent, par jour (Map jour → minutes). */
export function focusByDay(focus = []) {
  const per = new Map();
  for (const f of focus) if (!f.deleted) { const l = per.get(f.day) || []; l.push(f); per.set(f.day, l); }
  const out = new Map();
  for (const [d, l] of per) {
    const raw = l.reduce((a, f) => a + (f.min || 0), 0);
    out.set(d, d < FAIR_SINCE ? raw : focusWeighted(focusUnion(l)));
  }
  return out;
}

/**
 * @param logs historique trié par date
 * @returns xpOf (XP retenue par tentative), xp (total après pénalités), cardsOk / exHx (pour les HX),
 *          blocked (Map id → raison : fast, again, cap, half, impossible), penalties [{ day, xp, hx, reasons }]
 */
export function fairPlay(logs, kv = {}) {
  const xpOf = new Map();
  const blocked = new Map();
  const eff = effectiveTimes(logs);
  const day = new Map(); // jour → compteurs
  const D = (d) => { if (!day.has(d)) day.set(d, { cards: 0, ex: 0, fastEx: 0, actions: 0, imp: 0, why: new Set() }); return day.get(d); };
  const credited = new Map(); // `${jour}|${exercice ou carte}` → XP déjà donnée
  let xp = 0, cardsOk = 0, exHx = 0;
  for (const l of logs) {
    const d = dayKey(l.ts);
    let gain = xpFor(l);
    if (d < FAIR_SINCE) {
      xpOf.set(l.id, gain); xp += gain;
      if (isCard(l)) cardsOk++; else exHx += isSuccess(l) ? ((l.stars || 0) >= 4 ? 3 : 2) : 1;
      continue;
    }
    const c = D(d);
    c.actions++;
    const sec = typeof l.durationSec === 'number' ? l.durationSec : null; // ce que l'appli a mesuré
    const e = eff.get(l.id); // ce qui reste une fois retiré le temps passé ailleurs
    // seules les actions venues de l'écran normal d'une appli à jour (pas d'une épreuve ni d'une
    // simulation de colle, qui enregistrent tout d'un coup) peuvent être « impossibles »
    const checkable = l.fp >= 1 && !l.via && sec != null;
    if (isCard(l)) {
      const k = `${d}|${l.cardId}`;
      if (checkable && sec < CARD_IMPOSSIBLE_SEC) { c.imp++; c.why.add('card'); }
      if (e != null && e < (l.rating === 0 ? CARD_AGAIN_MIN_SEC : CARD_MIN_SEC)) { gain = 0; blocked.set(l.id, 'fast'); }
      else if (credited.has(k)) { gain = 0; blocked.set(l.id, 'again'); } // la même carte, le même jour
      else {
        c.cards++;
        const t = taper(c.cards, CARDS_DAY);
        if (!t) { gain = 0; blocked.set(l.id, 'cap'); } else if (t < 1) { gain = Math.round(gain * t * 2) / 2; blocked.set(l.id, 'half'); }
      }
      if (gain > 0) { credited.set(k, gain); cardsOk++; }
    } else {
      const k = `${d}|${l.exId}`;
      if (checkable && isSuccess(l) && sec < EX_IMPOSSIBLE_SEC) { c.imp++; c.why.add('ex'); }
      // temps de référence : 30 s par étoile ; plus vite, c'est fait sur papier (5 par jour) ou au prorata
      const ref = Math.max(EX_SEC_PER_STAR, (l.stars || 2) * EX_SEC_PER_STAR);
      if (e != null && e < ref) {
        c.fastEx++;
        if (c.fastEx > FAST_EX_PER_DAY) { gain = Math.round(gain * Math.max(0, e) / ref); blocked.set(l.id, 'fast'); }
      }
      // le même exercice plusieurs fois dans la journée : seule la meilleure tentative compte
      const before = credited.get(k) || 0;
      const add = Math.max(0, gain - before);
      if (!add && !blocked.has(l.id)) blocked.set(l.id, 'again');
      if (add) {
        c.ex++;
        const t = taper(c.ex, EX_DAY);
        const got = Math.round(add * t);
        if (t < 1 && !blocked.has(l.id)) blocked.set(l.id, t ? 'half' : 'cap');
        if (got) exHx += isSuccess(l) ? ((l.stars || 0) >= 4 ? 3 : 2) : (before ? 0 : 1);
        credited.set(k, Math.max(before, gain));
        gain = got;
      } else gain = 0;
    }
    xpOf.set(l.id, gain);
    xp += gain;
  }
  // colles : nombre par jour, et une simulation expédiée en quelques secondes ne compte pas.
  // Jamais de pénalité ici : saisir d'un coup ses anciennes colles est normal.
  const colleDay = new Map();
  const today = dayKey(Date.now());
  let colleHx = 0, examHx = 0;
  for (const c of [...(kv.colles || [])].filter((x) => !x.deleted && x.kind !== 'demo').sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))) {
    const d = c.createdAt ? dayKey(c.createdAt) : c.date || '';
    const kind = c.kind === 'real' || c.kind === 'exam' ? c.kind : 'practice';
    if (d >= FAIR_SINCE) {
      const bump = (k) => { const n = (colleDay.get(k) || 0) + 1; colleDay.set(k, n); return n; };
      let over;
      if (kind === 'real') {
        const on = c.date || d; // une vraie colle compte pour la date où elle a eu lieu
        const nDate = bump(`date|${on}`), nEntry = bump(`entry|${d}`);
        over = on > today || nDate > COLLES_PER_DAY.real || nEntry > REAL_COLLES_ENTRY_DAY;
      } else over = bump(`${d}|${kind}`) > COLLES_PER_DAY[kind];
      if (over) { blocked.set(c.id, 'cap'); continue; }
      const du = c.durations ? (c.durations.total ?? ((c.durations.prep || 0) + (c.durations.talk || 0))) : null;
      if (du != null && COLLE_MIN_SEC[kind] && du < Math.min(COLLE_MIN_SEC[kind], (c.durations.limit || Infinity) * 0.25)) { blocked.set(c.id, 'fast'); continue; }
    }
    if (kind === 'exam') examHx += 10; else colleHx += kind === 'real' ? 5 : 10;
  }
  // concentration : séances qui se chevauchent comptées une fois, rendement décroissant après 4 h
  let focusMin = 0;
  for (const m of focusByDay(kv.focus).values()) focusMin += m;
  // journées avec beaucoup d'actions impossibles → pénalités, plus lourdes si elles se répètent sur 30 jours
  const penalties = [];
  const bad = [...day.entries()].filter(([, x]) => x.imp >= SUSPECT_DAY && x.imp >= SUSPECT_SHARE * x.actions).sort((a, b) => a[0].localeCompare(b[0]));
  for (const [d, x] of bad) {
    const recent = penalties.filter((p) => (Date.parse(d) - Date.parse(p.day)) / 86400000 < 30).length;
    const p = PENALTIES[Math.min(recent, PENALTIES.length - 1)];
    penalties.push({ day: d, xp: p.xp, hx: p.hx, n: x.imp, reasons: [...x.why].map((w) => REASONS[w]) });
  }
  const xpPenalty = penalties.reduce((a, p) => a + p.xp, 0);
  return {
    xpOf, blocked, penalties, cardsOk, exHx, colleHx, examHx, focusMin: Math.floor(focusMin),
    xpGross: xp, xpPenalty, xp: Math.max(0, xp - xpPenalty),
    hxPenalty: penalties.reduce((a, p) => a + p.hx, 0),
  };
}
