// Présence dans la classe, façon Discord : pastille verte (dans l'appli), lune (appli en
// arrière-plan ou quittée depuis peu), rouge (en séance de concentration), grise (hors ligne).
// Chacun envoie un « battement » toutes les 4 minutes tant que l'appli est à l'écran ;
// les autres lisent le document de présence de la classe quand ils regardent les membres.
import { useEffect, useState } from 'preact/hooks';
import * as sync from './sync.js';
import { getState, onStore } from './store.js';
import { focusState } from './focus.js';

const BEAT = 4 * 60_000; // battement
const FRESH = 6.5 * 60_000; // au-delà, on n'est plus « en ligne »
const AWAY = 30 * 60_000; // au-delà, « hors ligne »
const POLL = 90_000;

export const PRESENCE = {
  on: { label: 'En ligne', hint: 'dans l’appli en ce moment' },
  focus: { label: 'En concentration', hint: 'séance de travail en cours : ne pas déranger' },
  away: { label: 'Absent', hint: 'appli en arrière-plan ou quittée il y a peu' },
  off: { label: 'Hors ligne', hint: '' },
};

const showOnline = (s = getState()) => s.kv.settings.showOnline !== false;
const ctx = (s = getState()) => (s.user && s.kv.settings.classCode && sync.syncAvailable ? { code: s.kv.settings.classCode, uid: s.user.uid } : null);

// ------------------------------------------------------------ envoi
let timer = null, last = null, denied = false, started = false;
const mine = () => (document.visibilityState === 'hidden' ? 'away' : focusState().phase === 'work' && !focusState().paused ? 'focus' : 'on');

async function beat(s, force = false) {
  const c = ctx();
  if (!c || denied || sync.serverPaused()) return;
  if (!showOnline() && s !== 'off') return;
  const key = `${c.code}|${c.uid}|${s}`;
  if (!force && last && last.key === key && Date.now() - last.at < BEAT - 5000) return;
  last = { key, at: Date.now() };
  local[c.uid] = { s, t: Date.now() };
  emit();
  try { await sync.beatPresence(c.code, c.uid, s); } catch (e) {
    // règles Firestore pas encore publiées : on se tait
    if (/permission/i.test(e.message || '')) denied = true;
    else last = null;
  }
}

/** Démarre l'envoi de sa présence (une fois). */
export function startPresence() {
  if (started) return;
  started = true;
  const tick = () => beat(mine());
  document.addEventListener('visibilitychange', () => beat(mine(), true));
  window.addEventListener('pagehide', () => beat('off', true));
  timer = setInterval(() => { if (document.visibilityState === 'visible') tick(); }, BEAT);
  let prevKey = '', prevShow = showOnline();
  onStore((s) => {
    const k = ctx(s) ? `${ctx(s).code}|${ctx(s).uid}` : '';
    const sh = showOnline(s);
    if (k !== prevKey) { prevKey = k; denied = false; last = null; if (k) tick(); }
    if (sh !== prevShow) { prevShow = sh; beat(sh ? mine() : 'off', true); }
  });
  window.addEventListener('braise-focus', () => beat(mine(), true));
  tick();
}

// ------------------------------------------------------------ lecture
let local = {}; // { uid: { s, t } }
let fetchedAt = 0, fetchCode = null, inflight = null;
const subs = new Set();
const emit = () => subs.forEach((f) => f());

async function refresh(force = false) {
  const c = ctx();
  if (!c || sync.serverPaused()) return;
  if (!force && fetchCode === c.code && Date.now() - fetchedAt < POLL - 2000) return;
  if (inflight) return inflight;
  inflight = sync.getPresence(c.code).then((m) => {
    const me = local[c.uid];
    local = { ...m };
    if (me && (!local[c.uid] || local[c.uid].t < me.t)) local[c.uid] = me;
    fetchedAt = Date.now(); fetchCode = c.code;
    emit();
  }).catch(() => {}).finally(() => { inflight = null; });
  return inflight;
}

/** Statut d'un membre : 'on' | 'focus' | 'away' | 'off', et depuis quand on l'a vu. */
export function presenceOf(uid, now = Date.now(), map = local) {
  const s = getState();
  if (uid === s.user?.uid && !showOnline(s)) return { st: 'off', t: 0, hidden: true };
  const e = map[uid];
  if (!e || !e.t) return { st: 'off', t: 0 };
  const age = now - e.t;
  if (e.s === 'off' || age > AWAY) return { st: 'off', t: e.t };
  if ((e.s === 'on' || e.s === 'focus') && age < FRESH) return { st: e.s, t: e.t };
  return { st: 'away', t: e.t };
}

/** Abonne un écran à la présence : relue toutes les 90 s tant qu'il est affiché. */
export function usePresence() {
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN((n) => n + 1);
    subs.add(f);
    refresh();
    const t = setInterval(() => { if (document.visibilityState === 'visible') refresh(); else f(); }, POLL);
    const onVis = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { subs.delete(f); clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  return presenceOf;
}

/** Nombre de membres en ligne (comme sur Discord : absents compris, hors ligne exclus). */
export const onlineCount = (uids) => uids.filter((u) => presenceOf(u).st !== 'off').length;

/** Pour les tests. */
export const _presence = { set: (m) => { local = m; emit(); }, refresh };

/** « il y a 12 min », « hier à 21 h 04 »… */
export function ago(ts, now = Date.now()) {
  const m = Math.round((now - ts) / 60000);
  if (m < 1) return 'à l’instant';
  if (m < 60) return `il y a ${m} min`;
  const d = new Date(ts), n = new Date(now);
  const hm = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
  if (d.toDateString() === n.toDateString()) return `aujourd’hui à ${hm}`;
  const y = new Date(now - 86400000);
  if (d.toDateString() === y.toDateString()) return `hier à ${hm}`;
  const days = Math.round((now - ts) / 86400000);
  return days < 30 ? `il y a ${days} j` : 'il y a longtemps';
}

/** Libellé d'un statut, avec « vu il y a … » pour les absents et hors ligne. */
export function presenceText(p, lastSeen = 0) {
  if (p.hidden) return 'Invisible (tu caches ta présence)';
  if (p.st === 'on') return 'En ligne';
  if (p.st === 'focus') return 'En concentration · ne pas déranger';
  const t = Math.max(p.t || 0, lastSeen || 0);
  if (p.st === 'away') return `Absent · appli en arrière-plan${p.t ? ` (${ago(p.t)})` : ''}`;
  return t ? `Hors ligne · vu ${ago(t)}` : 'Hors ligne';
}
