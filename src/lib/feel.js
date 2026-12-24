// Vibrations et petits sons : les mêmes gestes donnent toujours la même sensation, dans toute l'appli.
// Se coupent dans Réglages → Son et voix ; toujours coupés en mode sobre.
import { getState } from './store.js';

const VIB = { tap: 8, flip: 12, good: 18, bad: [28, 50, 28], done: [22, 60, 22, 60, 45], badge: [18, 50, 36] };
// notes : [fréquence, départ (s), durée (s), volume]
const SOUND = {
  flip: [[520, 0, .07, .035]],
  good: [[660, 0, .12, .05], [880, .07, .2, .05]],
  bad: [[247, 0, .2, .05]],
  done: [[523, 0, .22, .05], [659, .1, .22, .05], [784, .2, .24, .05], [1047, .32, .5, .055]],
  badge: [[784, 0, .16, .05], [1175, .1, .4, .05]],
};
const settings = () => getState().kv?.settings || {};
export const canVibrate = () => typeof navigator !== 'undefined' && !!navigator.vibrate && matchMedia('(pointer: coarse)').matches;

let ac = null;
function play(notes) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = ac && ac.state !== 'closed' ? ac : new AC();
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  for (const [f, at, len, vol] of notes) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at + .005;
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02);
  }
}

/** `feel('good')` : vibre et sonne. `mute` : sans le son (une voix est déjà en train de lire). */
export function feel(kind, { mute = false } = {}) {
  const st = settings();
  if (st.sober) return;
  try { if (st.haptics !== false && canVibrate()) navigator.vibrate(VIB[kind] ?? 8); } catch { /* rien */ }
  try { if (st.sounds !== false && !mute && SOUND[kind]) play(SOUND[kind]); } catch { /* rien */ }
}

/** Onglets, interrupteurs, choix : une vibration très légère, partout. */
export function startFeel() {
  const on = (e) => { if (e.target.closest?.('.nav a, .switch, .seg button, .subtabs button, .tab')) feel('tap'); };
  document.addEventListener('click', on, { passive: true });
  return () => document.removeEventListener('click', on);
}
