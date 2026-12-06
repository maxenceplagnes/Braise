// Profil et classement : ce que chaque membre publie pour sa classe (statistiques,
// personnalisation, bio, vitrine de badges), recalculé à partir de l'historique.
import { getState, onStore, enterClassNow } from './store.js';
import * as sync from './sync.js';
import { dayKey, addDays, parseDay } from './dates.js';
import { xpFor, isCard, isSuccess, levelFor } from './game.js';
import { equipped, PROFILE_CATS, focusMinutes } from './shop.js';

/** Lundi de la semaine (clé AAAA-MM-JJ). */
export function weekKey(day = dayKey()) {
  const d = parseDay(day);
  return addDays(day, -((d.getDay() + 6) % 7));
}

/** Points de la semaine : 1 par point d'XP (exercices, cartes) et 1 par minute de concentration. */
function weekStats(s, wk) {
  const end = addDays(wk, 7);
  let xp = 0, ex = 0, cards = 0, ok = 0;
  const days = new Set();
  for (const l of s.logs) {
    const d = dayKey(l.ts);
    if (d < wk || d >= end) continue;
    xp += xpFor(l);
    days.add(d);
    if (isCard(l)) cards++; else { ex++; if (isSuccess(l)) ok++; }
  }
  const focus = (s.kv.focus || []).filter((f) => !f.deleted && f.day >= wk && f.day < end).reduce((a, f) => a + (f.min || 0), 0);
  return { xp, ex, cards, ok, focus, days: days.size, points: xp + focus };
}

/** Matière la plus travaillée (exercices + cartes). */
function topSubject(s) {
  const n = new Map();
  for (const l of s.logs) {
    const subj = l.cardId ? s.cards.get(l.cardId)?.subjectId : s.library.exercises.get(l.exId)?.subjectId || String(l.exId || '').split(':')[0];
    if (subj) n.set(subj, (n.get(subj) || 0) + 1);
  }
  const [id] = [...n].sort((a, b) => b[1] - a[1])[0] || [];
  const sb = s.kv.subjects.find((x) => x.id === id);
  return sb ? { id: sb.id, name: sb.name, color: sb.color } : null;
}

/** Ce que je montre à la classe. */
export function myPublic(s = getState()) {
  const st = s.kv.settings;
  const prof = st.profile || {};
  const cosmetics = Object.fromEntries(PROFILE_CATS.map((c) => [c, equipped(st, c).id]));
  const profile = { bio: String(prof.bio || '').slice(0, 160), showcase: (prof.showcase || []).filter((id) => s.badges.includes(id)).slice(0, 40), cosmetics, hidden: !!prof.hidden };
  if (prof.hidden) return { profile, stats: null };
  const wk = weekKey(s.today);
  const w = weekStats(s, wk);
  const pw = weekStats(s, addDays(wk, -7));
  const exLogs = s.logs.filter((l) => !isCard(l));
  const stats = {
    v: 1, level: levelFor(s.game.xp).level, xp: s.game.xp, streak: s.game.streak, best: s.game.best,
    hx: s.hx.balance, earned: s.hx.earned, badges: s.badges, ex: exLogs.length, ok: exLogs.filter(isSuccess).length,
    cards: s.logs.length - exLogs.length, focusMin: focusMinutes(s.kv.focus), days: s.game.active?.size || 0,
    colles: (s.kv.colles || []).filter((c) => !c.deleted).length, top: topSubject(s),
    weekKey: wk, week: w, prevKey: addDays(wk, -7), prev: { points: pw.points },
  };
  return { profile, stats };
}

/** Stats d'un membre pour la semaine en cours (0 si rien publié cette semaine). */
export function weekOf(m, wk = weekKey()) {
  const s = m?.stats;
  if (!s || s.weekKey !== wk) return { xp: 0, ex: 0, cards: 0, focus: 0, days: 0, points: 0 };
  return s.week;
}
export function prevPointsOf(m, wk = weekKey()) {
  const s = m?.stats;
  if (!s) return 0;
  if (s.prevKey === addDays(wk, -7)) return s.prev?.points || 0;
  if (s.weekKey === addDays(wk, -7)) return s.week?.points || 0; // pas encore revenu cette semaine
  return 0;
}

// ------------------------------------------------------------ publication
let timer = null, lastSent = '', lastAt = 0;
async function publish(force = false) {
  const s = getState();
  const code = s.kv.settings.classCode;
  if (!code || !s.user || !sync.syncAvailable) return;
  const pub = myPublic(s);
  const json = JSON.stringify(pub);
  const key = `${code}:${s.user.uid}:${json}`;
  if (!force && key === lastSent) return;
  if (!force && Date.now() - lastAt < 60_000) { schedule(60_000 - (Date.now() - lastAt)); return; }
  const r = await enterClassNow();
  if (!r || r.status !== 'ok') return;
  try {
    await sync.publishMember(code, s.user, pub);
    lastSent = key; lastAt = Date.now();
  } catch (e) { console.warn('profil', e); }
}
function schedule(ms = 8000) { clearTimeout(timer); timer = setTimeout(() => publish(), ms); }
/** Publier tout de suite (après une modification du profil). */
export const publishNow = () => publish(true);

let started = false, prev = null;
export function startSocial() {
  if (started) return;
  started = true;
  onStore((s) => {
    // on republie quand l'historique, les achats ou le profil changent
    const sig = s.user && s.kv.settings.classCode ? `${s.user.uid}|${s.kv.settings.classCode}|${s.logs.length}|${s.hx.balance}|${s.badges.length}|${(s.kv.focus || []).length}|${s.game?.streak}|${JSON.stringify(s.kv.settings.profile || {})}|${JSON.stringify(s.kv.settings.cosmetics || {})}|${s.today}` : null;
    if (sig && sig !== prev) { prev = sig; schedule(); }
  });
}
