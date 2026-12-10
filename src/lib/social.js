// Profil et classement : ce que chaque membre publie pour sa classe (statistiques,
// personnalisation, bio, vitrine de badges), recalculé à partir de l'historique.
import { gamesPublic } from './games.js';
import { getState, onStore, enterClassNow, addSeasonResult, toast, applyRename } from './store.js';
import * as sync from './sync.js';
import { dayKey, addDays, parseDay } from './dates.js';
import { xpFor, isCard, isSuccess, levelFor } from './game.js';
import { focusByDay } from './fair.js';
import { equipped, PROFILE_CATS, focusMinutes } from './shop.js';

/** Lundi de la semaine (clé AAAA-MM-JJ). */
export function weekKey(day = dayKey()) {
  const d = parseDay(day);
  return addDays(day, -((d.getDay() + 6) % 7));
}

// ------------------------------------------------------------ saisons (un mois)
const pad = (n) => String(n).padStart(2, '0');
/** Mois de la saison (clé AAAA-MM). */
export const monthKey = (day = dayKey()) => day.slice(0, 7);
export function shiftMonth(mk, n) {
  const [y, m] = mk.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`;
}
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MONTH_EMOJI = ['❄️', '💘', '🌱', '🌸', '🌼', '☀️', '🏖️', '🌻', '🍂', '🎃', '🍁', '🎄'];
export const monthName = (mk) => MONTHS[Number(mk.slice(5, 7)) - 1];
export const seasonEmoji = (mk) => MONTH_EMOJI[Number(mk.slice(5, 7)) - 1];
/** « Saison de décembre », « Saison d'avril ». */
export const seasonName = (mk) => { const n = monthName(mk); return `Saison ${/^[aeiouyéè]/.test(n) ? 'd’' : 'de '}${n}`; };
export const monthStart = (mk) => `${mk}-01`;
/** Récompenses de fin de saison (en HX) : podium, et participation. */
export const SEASON_PODIUM_HX = [300, 200, 100];
export const SEASON_MIN_POINTS = 200;
export const SEASON_PARTICIPATION_HX = 30;

/** Points d'une période [start, end[ : 1 par point d'XP (exercices, cartes) et 1 par minute de concentration. */
function rangeStats(s, wk, end) {
  let xp = 0, ex = 0, cards = 0, ok = 0;
  const days = new Set();
  for (const l of s.logs) {
    const d = dayKey(l.ts);
    if (d < wk || d >= end) continue;
    xp += s.fair?.xpOf.get(l.id) ?? xpFor(l);
    days.add(d);
    if (isCard(l)) cards++; else { ex++; if (isSuccess(l)) ok++; }
  }
  // concentration : mêmes règles que l'XP (séances superposées comptées une fois, rendement décroissant)
  const focus = Math.floor([...focusByDay((s.kv.focus || []).filter((f) => f.day >= wk && f.day < end)).values()].reduce((a, m) => a + m, 0));
  // pénalités fair-play de la période
  const pen = (s.fair?.penalties || []).filter((p) => p.day >= wk && p.day < end).reduce((a, p) => a + p.xp, 0);
  return { xp: Math.max(0, xp - pen), ex, cards, ok, focus, days: days.size, points: Math.max(0, xp - pen) + focus };
}
const weekStats = (s, wk) => rangeStats(s, wk, addDays(wk, 7));
const monthStats = (s, mk) => rangeStats(s, monthStart(mk), monthStart(shiftMonth(mk, 1)));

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
  const profile = { bio: String(prof.bio || '').slice(0, 160), showcase: (prof.showcase || []).filter((id) => s.badges.includes(id)).slice(0, 40), cosmetics, mascot: st.mascotKind || 'flamme', hidden: !!prof.hidden };
  if (prof.hidden) return { profile, stats: null };
  const wk = weekKey(s.today);
  const w = weekStats(s, wk);
  const pw = weekStats(s, addDays(wk, -7));
  const mk = monthKey(s.today);
  const exLogs = s.logs.filter((l) => !isCard(l));
  const stats = {
    v: 1, level: levelFor(s.game.xp).level, xp: s.game.xp, streak: s.game.streak, best: s.game.best,
    hx: s.hx.balance, earned: s.hx.earned, badges: s.badges, ex: exLogs.length, ok: exLogs.filter(isSuccess).length,
    cards: s.logs.length - exLogs.length, focusMin: focusMinutes(s.kv.focus), days: s.game.active?.size || 0,
    colles: (s.kv.colles || []).filter((c) => !c.deleted).length, top: topSubject(s),
    weekKey: wk, week: w, prevKey: addDays(wk, -7), prev: { points: pw.points },
    monthKey: mk, month: monthStats(s, mk), prevMonthKey: shiftMonth(mk, -1), prevMonth: { points: monthStats(s, shiftMonth(mk, -1)).points },
    seasons: (s.kv.seasons || []).filter((x) => !x.deleted && x.rank && x.rank <= 3).map((x) => ({ m: x.month, r: x.rank })).slice(-24),
    games: gamesPublic(s.kv.games, s.today),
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

const ZERO = { xp: 0, ex: 0, cards: 0, focus: 0, days: 0, points: 0 };
/** Stats d'un membre pour la période en cours : 'week' (clé = lundi) ou 'month' (clé = AAAA-MM). */
export function periodOf(m, period, key) {
  if (period === 'week') return weekOf(m, key);
  const s = m?.stats;
  return s && s.monthKey === key && s.month ? s.month : ZERO;
}
/** Points de la période précédente. */
export function prevOf(m, period, key) {
  if (period === 'week') return prevPointsOf(m, key);
  const s = m?.stats;
  if (!s) return 0;
  const pm = shiftMonth(key, -1);
  if (s.prevMonthKey === pm) return s.prevMonth?.points || 0;
  if (s.monthKey === pm) return s.month?.points || 0;
  return 0;
}

/**
 * Fin de saison : à partir du 2 du mois, on regarde où j'ai fini la saison
 * précédente dans ma classe et j'empoche ma récompense (une seule fois,
 * même sur plusieurs appareils : l'identifiant est celui du mois).
 */
export function seasonResult(s = getState()) {
  const cls = s.classroom;
  const code = s.kv.settings.classCode;
  if (!s.user || !code || !cls?.members || cls.code !== code || s.sync?.status !== 'ok') return null;
  const pm = shiftMonth(monthKey(s.today), -1);
  if ((s.kv.seasons || []).some((x) => x.id === `season:${pm}`)) return null;
  if (Number(s.today.slice(8, 10)) < 2) return null; // on laisse aux autres le temps de publier
  const mine = myPublic(s);
  const myPts = monthStats(s, pm).points;
  if (myPts <= 0) return null;
  const banned = new Set(cls.banned || []);
  const others = cls.members.filter((m) => m.uid !== s.user.uid && !banned.has(m.uid) && m.stats && !m.profile?.hidden)
    .map((m) => prevOf(m, 'month', monthKey(s.today))).filter((p) => p > 0);
  const hidden = !mine.stats;
  const rank = hidden ? null : 1 + others.filter((p) => p > myPts).length;
  const podium = rank && rank <= 3 ? SEASON_PODIUM_HX[rank - 1] : 0;
  const part = myPts >= SEASON_MIN_POINTS ? SEASON_PARTICIPATION_HX : 0;
  return { id: `season:${pm}`, month: pm, rank, of: others.length + (hidden ? 0 : 1), points: myPts, hx: podium + part, cls: code, ts: Date.now(), updatedAt: Date.now() };
}

// ------------------------------------------------------------ publication
let timer = null, lastSent = '', lastAt = 0;
const PUB_GAP = 10 * 60_000;
async function publish(force = false) {
  if (getState().kv.settings.classCode) await applyRename(); // pseudo changé par le créateur de la classe
  const s = getState();
  const code = s.kv.settings.classCode;
  if (!code || !s.user || !sync.syncAvailable) return;
  if (sync.serverPaused()) { schedule(Math.max(60_000, sync.serverPausedUntil() - Date.now() + 5000)); return; } // serveur saturé : plus tard
  const pub = myPublic(s);
  const json = JSON.stringify(pub);
  const key = `${code}:${s.user.uid}:${s.user.name}:${s.user.photo}:${json}`;
  if (!force && key === lastSent) return;
  // le classement n'a pas besoin d'être à la minute : au plus une publication toutes les 10 min
  if (!force && Date.now() - lastAt < PUB_GAP) { schedule(PUB_GAP - (Date.now() - lastAt)); return; }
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

let started = false, prev = null, prevCls = null;
export function startSocial() {
  if (started) return;
  started = true;
  onStore((s) => {
    // fin de saison : récompense dès que la liste des membres est chargée
    if (s.classroom?.members && s.classroom !== prevCls) {
      prevCls = s.classroom;
      const r = seasonResult(s);
      if (r) setTimeout(() => {
        if ((getState().kv.seasons || []).some((x) => x.id === r.id)) return;
        addSeasonResult(r);
        const name = seasonName(r.month);
        const t = (r.rank && r.rank <= 3
          ? { icon: ['🥇', '🥈', '🥉'][r.rank - 1], title: `${name} : ${r.rank === 1 ? '1ʳᵉ place' : `${r.rank}ᵉ place`} !`, text: `+${r.hx} HX, et le cadre et le titre ${seasonEmoji(r.month)} de la saison sont à toi (boutique)`, href: '#/shop?cat=season' }
          : r.hx ? { icon: '🏅', title: `${name} terminée`, text: `${r.rank ? `${r.rank}ᵉ sur ${r.of} · ` : ''}+${r.hx} HX de participation`, href: '#/classe?tab=rank&p=month' } : null);
        if (t) toast({ ...t, duration: 6000 });
      }, 0);
    }
    // on republie quand l'historique, les achats ou le profil changent
    const sig = s.user && s.kv.settings.classCode ? `${s.user.uid}|${s.user.name}|${s.user.photo}|${s.kv.settings.classCode}|${s.logs.length}|${s.hx.balance}|${s.badges.length}|${(s.kv.focus || []).length}|${(s.kv.seasons || []).length}|${s.game?.streak}|${JSON.stringify(s.kv.settings.profile || {})}|${JSON.stringify(s.kv.settings.cosmetics || {})}|${s.kv.settings.mascotKind || ""}|${s.today}` : null;
    if (sig && sig !== prev) { prev = sig; schedule(); }
  });
}
