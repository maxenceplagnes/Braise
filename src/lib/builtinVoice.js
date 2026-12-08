// Côté page de la voix intégrée (voir voiceWorker.js) : envoie les phrases au Worker,
// garde quelques sons d'avance (réponse de la carte) et signale le téléchargement.
let worker = null, seq = 0;
const pending = new Map();
const progressFns = new Set();
let lastProgress = null;
const READY_KEY = 'braise-voice-builtin-ok';

export const builtinSupported = () => typeof window !== 'undefined' && typeof Worker !== 'undefined'
  && typeof WebAssembly === 'object' && typeof DecompressionStream !== 'undefined' && typeof BigInt64Array !== 'undefined'
  && !!(window.AudioContext || window.webkitAudioContext);

/** La voix a déjà parlé sur cet appareil (fichiers présents) : pas de téléchargement à annoncer. */
export const builtinDownloaded = () => { try { return localStorage.getItem(READY_KEY) === '1'; } catch { return false; } };

/** Suivi du téléchargement : fn({ loaded, total, done }). */
export function onVoiceProgress(fn) { progressFns.add(fn); if (lastProgress && !lastProgress.done) fn(lastProgress); return () => progressFns.delete(fn); }

function w() {
  if (worker) return worker;
  worker = new Worker(new URL('./voiceWorker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data: m }) => {
    if (m.type === 'progress') { lastProgress = m; progressFns.forEach((f) => f(m)); return; }
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    if (m.type === 'error') { if (m.stack) console.debug('voix intégrée :', m.stack); p.reject(new Error(m.message)); }
    else p.resolve(m);
  };
  worker.onerror = (e) => {
    const err = new Error(e?.message || 'voix intégrée indisponible');
    for (const p of pending.values()) p.reject(err);
    pending.clear(); worker = null;
  };
  return worker;
}
function ask(msg) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    w().postMessage({ ...msg, id, base: new URL('voix/', document.baseURI).href });
  });
}

const sounds = new Map(); // quelques sons d'avance (clé : langue|vitesse|texte)
const keyOf = (text, lang, rate) => `${lang}|${rate}|${text}`;
/** Son d'une phrase : Promise<{ pcm: Float32Array, rate }>. */
export function builtinAudio(text, lang = 'fr-FR', rate = 1) {
  const k = keyOf(text, lang, rate);
  if (sounds.has(k)) return sounds.get(k);
  const job = ask({ type: 'say', text, lang, rate }).then((m) => {
    try { localStorage.setItem(READY_KEY, '1'); } catch { /* rien */ }
    return { pcm: m.pcm, rate: m.rate };
  });
  job.catch(() => sounds.delete(k));
  sounds.set(k, job);
  while (sounds.size > 24) sounds.delete(sounds.keys().next().value);
  return job;
}
/** Télécharge et prépare la voix d'une langue sans rien dire. */
export const prepareBuiltin = (lang = 'fr-FR') => ask({ type: 'prepare', lang });

/** Joue un son Float32 ; renvoie { done, stop }. */
export function playFloat(ctx, { pcm, rate }) {
  const buf = ctx.createBuffer(1, Math.max(1, pcm.length), rate);
  buf.getChannelData(0).set(pcm);
  const src = ctx.createBufferSource();
  src.buffer = buf; src.connect(ctx.destination);
  let finish;
  const done = new Promise((res) => { finish = res; });
  src.onended = () => finish();
  src.start();
  return { done, stop: () => { try { src.stop(); } catch { /* déjà fini */ } finish(); } };
}
