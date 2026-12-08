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

// ---- timbres proposés (voir voiceWorker.js) ; le premier de chaque langue est servi par le site
export const VOICES = {
  fr: [
    { id: 'fr-siwis-low', name: 'Siwis', desc: 'Femme · légère (≈30 Mo)' },
    { id: 'fr-siwis-medium', name: 'Siwis HD', desc: 'Femme · plus naturelle (≈60 Mo)' },
    { id: 'fr-upmc-jessica', name: 'Jessica', desc: 'Femme · posée (≈75 Mo)' },
    { id: 'fr-tom-medium', name: 'Tom', desc: 'Homme (≈60 Mo)' },
    { id: 'fr-upmc-pierre', name: 'Pierre', desc: 'Homme · posé (≈75 Mo)' },
  ],
  en: [
    { id: 'en-alba-medium', name: 'Alba', desc: 'Femme · accent écossais léger (≈60 Mo)' },
    { id: 'en-alan-medium', name: 'Alan', desc: 'Homme · anglais britannique (≈60 Mo)' },
  ],
};
const VOICE_KEY = { fr: 'braise-voice-fr', en: 'braise-voice-en' };
const langOf = (lang) => (/^en/i.test(lang || '') ? 'en' : 'fr');
/** Timbre choisi pour une langue. */
export function chosenVoice(lang) {
  const l = langOf(lang);
  let v = null;
  try { v = localStorage.getItem(VOICE_KEY[l]); } catch { /* rien */ }
  return VOICES[l].some((x) => x.id === v) ? v : VOICES[l][0].id;
}
/** Change de timbre ; les voix téléchargées qui ne servent plus sont effacées de l'appareil. */
export function setChosenVoice(lang, id) {
  const l = langOf(lang);
  try { if (id === VOICES[l][0].id) localStorage.removeItem(VOICE_KEY[l]); else localStorage.setItem(VOICE_KEY[l], id); } catch { /* rien */ }
  sounds.clear();
  ask({ type: 'prune', keep: [chosenVoice('fr'), chosenVoice('en')] }).catch(() => {});
}
/** Télécharge (si besoin) puis fait entendre un timbre : Promise qui se résout à la fin. */
export async function previewVoice(ctx, id) {
  const lang = id.startsWith('en') ? 'en-GB' : 'fr-FR';
  await ask({ type: 'prepare', voice: id });
  const text = lang === 'en-GB' ? 'Hello! This is the voice that will read your English cards.' : 'Bonjour ! C’est cette voix qui lira tes cartes.';
  const m = await ask({ type: 'say', text, lang, rate: 1, voice: id, wait: true });
  if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
  return playFloat(ctx, { pcm: m.pcm, rate: m.rate });
}

const sounds = new Map(); // quelques sons d'avance (clé : voix|vitesse|texte)
const keyOf = (text, lang, rate) => `${chosenVoice(lang)}|${rate}|${text}`;
/** Son d'une phrase : Promise<{ pcm: Float32Array, rate }>. */
export function builtinAudio(text, lang = 'fr-FR', rate = 1) {
  const k = keyOf(text, lang, rate);
  if (sounds.has(k)) return sounds.get(k);
  const job = ask({ type: 'say', text, lang, rate, voice: chosenVoice(lang) }).then((m) => {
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
