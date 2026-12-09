// Mode concentration (Pomodoro) : 25 min de travail, 5 min de pause, une
// grande pause toutes les 4 séances. Le minuteur vit sur l'appareil
// (localStorage, il survit à un rechargement) ; chaque séance terminée est
// enregistrée dans la progression (synchronisée) et rapporte des HX.
import { useEffect, useState } from 'preact/hooks';

const KEY = 'braise-focus';
const PREFS = 'braise-focus-prefs';
export const PRESETS = [
  { id: '25', work: 25, brk: 5, long: 15, label: '25 / 5' },
  { id: '45', work: 45, brk: 10, long: 20, label: '45 / 10' },
  { id: '50', work: 50, brk: 10, long: 20, label: '50 / 10' },
];
export const LONG_EVERY = 4;

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
let st = read(KEY, { phase: 'idle', cycle: 0 });
const subs = new Set();
const save = () => { localStorage.setItem(KEY, JSON.stringify(st)); subs.forEach((f) => f()); window.dispatchEvent(new Event('braise-focus')); };

/** Durées choisies à la main (préréglage « Perso ») : travail 1 à 240 min, pause 1 à 60 min. */
export const WORK_RANGE = [1, 240];
export const BREAK_RANGE = [1, 60];
const clampMin = (v, [a, b], d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
export const customDurations = () => { const c = read(PREFS, {}).custom || {}; return { work: clampMin(c.work, WORK_RANGE, 30), brk: clampMin(c.brk, BREAK_RANGE, 5) }; };
export function setCustomDurations(patch) {
  const c = { ...customDurations(), ...patch };
  const custom = { work: clampMin(c.work, WORK_RANGE, 30), brk: clampMin(c.brk, BREAK_RANGE, 5) };
  localStorage.setItem(PREFS, JSON.stringify({ ...read(PREFS, {}), custom, preset: 'perso' }));
  subs.forEach((f) => f());
}
export const focusPrefs = () => {
  const id = read(PREFS, {}).preset;
  if (id === 'perso') {
    const { work, brk } = customDurations();
    return { id: 'perso', work, brk, long: Math.min(60, Math.max(brk, brk * 3)), label: 'Perso' };
  }
  return PRESETS.find((p) => p.id === id) || PRESETS[0];
};
export function setFocusPreset(id) { localStorage.setItem(PREFS, JSON.stringify({ ...read(PREFS, {}), preset: id })); subs.forEach((f) => f()); }
/** Ambiance sonore pendant les séances (choix de l'élève, silence par défaut). */
export const ambiencePrefs = () => { const p = read(PREFS, {}); return { ambience: p.ambience || 'none', ambVol: p.ambVol ?? 0.5 }; };
export function setAmbience(patch) { localStorage.setItem(PREFS, JSON.stringify({ ...read(PREFS, {}), ...patch })); subs.forEach((f) => f()); }
export const focusSound = () => read(PREFS, {}).sound !== false;
export function setFocusSound(on) { localStorage.setItem(PREFS, JSON.stringify({ ...read(PREFS, {}), sound: on })); subs.forEach((f) => f()); }

/** Ce qu'il reste (ms) dans la phase en cours. */
export const remaining = (s = st) => (s.phase === 'idle' ? 0 : s.paused ? s.left : Math.max(0, s.endsAt - Date.now()));
export const focusState = () => st;

export function startWork() {
  const p = focusPrefs();
  st = { phase: 'work', cycle: st.cycle || 0, total: p.work * 60000, endsAt: Date.now() + p.work * 60000, startedAt: Date.now(), paused: false };
  save();
  askNotify();
}
export function startBreak() {
  const p = focusPrefs();
  const long = st.cycle > 0 && st.cycle % LONG_EVERY === 0;
  const min = long ? p.long : p.brk;
  st = { phase: 'break', long, cycle: st.cycle, total: min * 60000, endsAt: Date.now() + min * 60000, paused: false };
  save();
}
export function pause() { if (st.phase === 'idle' || st.paused) return; st = { ...st, paused: true, left: remaining() }; save(); }
export function resume() { if (!st.paused) return; st = { ...st, paused: false, endsAt: Date.now() + st.left }; save(); }
/** Arrêter : le temps déjà travaillé compte (à partir d'une minute). */
export function stop(onLog) {
  if (st.phase === 'work') {
    const worked = Math.floor((st.total - remaining()) / 60000);
    if (worked >= 1) onLog?.({ min: worked, full: false });
  }
  st = { phase: 'idle', cycle: st.phase === 'work' ? st.cycle : st.cycle };
  save();
}
export function resetCycle() { st = { phase: 'idle', cycle: 0 }; save(); }

/** À appeler régulièrement : passe à la phase suivante quand le temps est écoulé. */
export function tick(onLog, onPhaseEnd) {
  if (st.phase === 'idle' || st.paused || Date.now() < st.endsAt) return;
  if (st.phase === 'work') {
    onLog?.({ min: Math.round(st.total / 60000), full: true });
    st = { ...st, cycle: (st.cycle || 0) + 1 };
    startBreak();
    onPhaseEnd?.('work', st);
  } else {
    const wasLong = st.long;
    st = { phase: 'idle', cycle: wasLong ? 0 : st.cycle, ready: true };
    save();
    onPhaseEnd?.('break', st);
  }
}

export function useFocus() {
  const [, force] = useState(0);
  useEffect(() => {
    const f = () => force((n) => n + 1);
    subs.add(f);
    // mise à jour chaque seconde pendant une phase
    const id = setInterval(() => { if (st.phase !== 'idle' && !st.paused) f(); }, 1000);
    const onStorage = (e) => { if (e.key === KEY) { st = read(KEY, st); f(); } };
    window.addEventListener('storage', onStorage);
    return () => { subs.delete(f); clearInterval(id); window.removeEventListener('storage', onStorage); };
  }, []);
  return st;
}

export const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------------- Signal de fin ----------------
function askNotify() {
  try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch { /* rien */ }
}
export async function notify(title, body) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted' || document.visibilityState === 'visible') return;
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) reg.showNotification(title, { body, icon: './braise-icon-192.png', badge: './favicon-64.png', tag: 'braise-focus' });
    else new Notification(title, { body, icon: './braise-icon-192.png' });
  } catch { /* rien */ }
}
export function chime() {
  if (!focusSound()) return;
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [659, 784, 1047].forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t = ac.currentTime + i * 0.18;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.55);
    });
    setTimeout(() => ac.close(), 1500);
  } catch { /* rien */ }
}
