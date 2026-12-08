// Lecture à voix haute : synthèse du téléphone, voix intégrée d'Epsilon ou voix Gemini.
import { builtinSupported, builtinAudio, playFloat, previewVoice } from './builtinVoice.js';
let voice = null;
function pickVoice() {
  const vs = window.speechSynthesis?.getVoices?.() || [];
  voice = vs.find((v) => v.lang === 'en-GB' && /google|natural|premium/i.test(v.name)) || vs.find((v) => v.lang === 'en-GB') || vs.find((v) => /^en/.test(v.lang)) || null;
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  pickVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}
export const canSpeak = () => typeof window !== 'undefined' && (!!window.speechSynthesis || builtinSupported() || hasKey());

// Pièges des téléphones :
//  - Chrome Android (et parfois l'iPhone) ignore un speak() lancé juste après cancel() :
//    on n'annule que si quelque chose parle vraiment, puis on attend un peu ;
//  - l'énoncé doit rester référencé jusqu'à la fin, sinon il peut être perdu en route ;
//  - certaines voix listées ne marchent pas (voix en ligne hors connexion…) : on réessaie
//    avec la voix par défaut de la langue ;
//  - l'iPhone ne parle qu'après un premier geste de l'utilisateur.
let keep = null;
function synthBusy() { const s = window.speechSynthesis; return s.speaking || s.pending; }
function hardStop() { try { window.speechSynthesis.cancel(); } catch { /* rien */ } }

export function speak(text, rate = 0.92) {
  if (!canSpeak() || !text) return;
  const clean = String(text).replace(/\(.*?\)/g, '').replace(/[…]/g, '').split(/\s*[\/;]\s*/)[0];
  speakParts([{ text: clean, lang: voice?.lang || 'en-GB' }], { rate });
}

/**
 * Lecture à voix haute d'un article, phrase par phrase (les longs textes d'un
 * seul tenant sont coupés par certains navigateurs). `onIndex(i)` reçoit le
 * paragraphe en cours ; renvoie une fonction d'arrêt.
 */
export function readAloud(paragraphs, { start = 0, rate = 1, onIndex, onEnd } = {}) {
  if (!canSpeak()) return () => {};
  const queue = [];
  paragraphs.forEach((p, i) => {
    if (i < start) return;
    const text = p.replace(/^##\s*/, '');
    const parts = text.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g) || [text];
    for (const s of parts) if (s.trim()) queue.push({ i, text: s.trim(), lang: voice?.lang || 'en-GB' });
  });
  const id = speakParts(queue, { rate, onEnd, onPart: (p) => onIndex?.(p.i) });
  return () => { if (id === current) stopParts(); };
}

const voiceFor = (lang) => {
  const vs = window.speechSynthesis?.getVoices?.() || [];
  const base = lang.slice(0, 2);
  const local = (v) => v.localService !== false;
  return vs.find((v) => v.lang?.replace('_', '-') === lang && local(v) && /google|natural|premium|enhanced/i.test(v.name))
    || vs.find((v) => v.lang?.replace('_', '-') === lang && local(v)) || vs.find((v) => v.lang?.replace('_', '-').startsWith(base) && local(v))
    || vs.find((v) => v.lang?.replace('_', '-').startsWith(base)) || null;
};

/**
 * Dit un texte et attend la fin (délai de secours si le navigateur ne prévient pas).
 * Résout { ok, error } : ok = le téléphone a bien commencé à parler.
 */
export function sayAsync(text, { lang = 'fr-FR', rate = 1, useVoice = true } = {}) {
  return new Promise((resolve) => {
    if (!hasSynth() || !String(text || '').trim()) return resolve({ ok: true });
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = lang;
    // Android : Chrome annonce des voix qui ne sont pas forcément installées ; en imposer une
    // peut donner un silence complet. On donne seulement la langue au moteur du téléphone.
    const v = useVoice && !isAndroid() ? voiceFor(lang) : null;
    if (v) u.voice = v;
    u.rate = rate;
    keep = u;
    let done = false, started = false;
    const t0 = Date.now();
    const end = (r) => { if (!done) { done = true; clearTimeout(t); resolve(r); } };
    const t = setTimeout(() => end({ ok: started, error: started ? null : 'silence' }), 3000 + String(text).length * 120 / rate);
    u.onstart = () => { started = true; };
    // fini sans jamais avoir commencé, et bien trop vite pour avoir parlé : le moteur n'a rien dit
    u.onend = () => end(!started && Date.now() - t0 < Math.max(250, String(text).length * 30) ? { ok: false, error: 'silence' } : { ok: true });
    u.onerror = (e) => {
      const err = e?.error || 'erreur';
      if (err === 'interrupted' || err === 'canceled') return end({ ok: true, stopped: true });
      // voix choisie en panne : on réessaie avec la voix par défaut de la langue
      if (v && !started) { done = true; clearTimeout(t); sayAsync(text, { lang, rate, useVoice: false }).then(resolve); return; }
      end({ ok: false, error: err });
    };
    if (synth.paused) synth.resume();
    synth.speak(u);
    setTimeout(() => { if (synth.paused) synth.resume(); }, 60); // Chrome Android reste parfois en pause
  });
}
export const stopSpeech = () => hardStop();

// ---- état de lecture partagé (bouton « Lire » allumé sur la bonne carte)
let current = 0, playingKey = null;
const listeners = new Set();
const setPlaying = (k) => { playingKey = k; listeners.forEach((f) => f(k)); };
export const speakingKey = () => playingKey;
export function onSpeaking(fn) { listeners.add(fn); return () => listeners.delete(fn); }
let troubleCb = null;
/** Appelé quand le téléphone n'arrive pas à parler (message à afficher). */
export function onSpeechTrouble(fn) { troubleCb = fn; }

// ---- choix de la voix
//  - device  : synthèse du téléphone (speechSynthesis) ;
//  - builtin : voix intégrée d'Epsilon (Piper, calculée sur l'appareil, jouée en Web Audio
//              comme les musiques) : marche même quand le moteur du téléphone reste muet ;
//  - gemini  : voix Gemini, pour qui a mis sa clé.
// « Automatique » : voix intégrée sur Android (les moteurs des fabricants peuvent se taire
// sans aucune erreur), voix du téléphone ailleurs avec passage à la voix intégrée si rien ne sort.
const ENGINE_KEY = 'braise-voice-engine'; // auto | device | builtin | gemini
const DEVICE_BAD = 'braise-voice-device-bad';
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* rien */ } };
export const voiceEngine = () => lsGet(ENGINE_KEY) || 'auto';
export function setVoiceEngine(e) { lsSet(ENGINE_KEY, e === 'auto' ? null : e); }
/** Le son du téléphone ne sort pas (constaté). */
export const deviceVoiceBad = () => lsGet(DEVICE_BAD) === '1';
export function setDeviceVoiceBad(bad) { lsSet(DEVICE_BAD, bad ? '1' : null); }
const hasKey = () => !!lsGet('braise-gemini-key');
/** Vitesse de lecture choisie (Réglages) : 0,85 / 1 / 1,15. */
export const voiceRate = () => { const r = Number(lsGet('braise-voice-rate')); return r >= 0.5 && r <= 2 ? r : 1; };
export function setVoiceRate(r) { lsSet('braise-voice-rate', r === 1 ? null : String(r)); }
const hasSynth = () => typeof window !== 'undefined' && !!window.speechSynthesis;

/** Voix qui lira la prochaine phrase. */
export function activeEngine() {
  const e = voiceEngine();
  if (e === 'gemini' && hasKey()) return 'gemini';
  if (e === 'device' && hasSynth()) return 'device';
  if (e === 'builtin' && builtinSupported()) return 'builtin';
  if (hasSynth() && !isAndroid() && !deviceVoiceBad()) return 'device';
  if (builtinSupported()) return 'builtin';
  return hasKey() ? 'gemini' : 'device';
}
export const usingGemini = () => activeEngine() === 'gemini';
/** Voix de secours, dans l'ordre, quand la voix choisie n'a rien dit (mode automatique). */
function fallbacks(tried) {
  if (voiceEngine() !== 'auto') return [];
  return ['builtin', 'gemini', 'device'].filter((e) => !tried.includes(e)
    && (e === 'builtin' ? builtinSupported() : e === 'gemini' ? hasKey() : hasSynth()));
}

let audioCtx = null;
function ttsCtx() {
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}
let playback = null, abort = null;
async function sayGemini(text, lang) {
  const ctx = ttsCtx();
  if (!ctx) return { ok: false, error: 'gemini', message: 'Ce navigateur ne peut pas jouer de son.' };
  const m = await import('./geminiTts.js');
  abort = new AbortController();
  try {
    const audio = await m.geminiAudio(text, lang, abort.signal);
    playback = m.playPcm(ctx, audio);
    await playback.done;
    return { ok: true };
  } catch (e) {
    if (e?.name === 'AbortError') return { ok: true, stopped: true };
    return { ok: false, error: 'gemini', message: e?.message || String(e) };
  } finally { playback = null; abort = null; }
}
async function sayBuiltin(text, lang, rate, id) {
  const ctx = ttsCtx();
  if (!ctx) return { ok: false, error: 'builtin', message: 'Ce navigateur ne peut pas jouer de son.' };
  try {
    const audio = await builtinAudio(text, lang, rate);
    if (id !== current) return { ok: true, stopped: true };
    if (!audio.pcm.length) return { ok: true };
    if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
    playback = playFloat(ctx, audio);
    await playback.done;
    return { ok: true };
  } catch (e) {
    return { ok: false, error: 'builtin', message: `Voix intégrée : ${e?.message || e}` };
  } finally { playback = null; }
}
function stopAudio() { try { abort?.abort(); } catch { /* rien */ } playback?.stop(); playback = null; }
const sayWith = (engine, p, rate, id) => (engine === 'gemini' ? sayGemini(p.text, p.lang)
  : engine === 'builtin' ? sayBuiltin(p.text, p.lang, rate, id) : sayAsync(p.text, { lang: p.lang, rate }));

/** Prépare le son à l'avance (réponse de la carte), sans le jouer. */
export function prefetchParts(parts, rate = 1) {
  rate *= voiceRate();
  const e = activeEngine();
  if (e === 'gemini') import('./geminiTts.js').then((m) => { for (const p of parts) if (p.text?.trim()) m.geminiAudio(p.text, p.lang).catch(() => {}); });
  else if (e === 'builtin') for (const p of parts) if (p.text?.trim()) builtinAudio(p.text, p.lang, rate).catch(() => {});
}

/** Lit des morceaux [{ text, lang }] à la suite ; un nouvel appel (ou stopParts) interrompt. */
export function speakParts(parts, { rate = 1, onEnd, onPart, onError, key = null } = {}) {
  const id = ++current;
  rate *= voiceRate();
  const engine0 = activeEngine();
  if (!canSpeak()) return id;
  if (engine0 !== 'device') ttsCtx(); // dans le geste : le navigateur autorise le son
  const busy = hasSynth() && synthBusy();
  if (busy) hardStop();
  stopAudio();
  setPlaying(key);
  const run = async () => {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (id !== current) return;
      onPart?.(p);
      const engine = activeEngine();
      // la phrase suivante se prépare pendant que celle-ci est dite
      if (engine === 'builtin' && parts[i + 1]?.text?.trim()) builtinAudio(parts[i + 1].text, parts[i + 1].lang, rate).catch(() => {});
      const tried = [engine];
      let r = await sayWith(engine, p, rate, id);
      if (id !== current || r.stopped) return;
      // rien n'est sorti : voix de secours (et on retient que le téléphone ne parle pas)
      while (!r.ok) {
        const next = fallbacks(tried)[0];
        if (!next) break;
        if (engine === 'device' && tried.length === 1) setDeviceVoiceBad(true);
        if (next !== 'device') ttsCtx();
        tried.push(next);
        r = await sayWith(next, p, rate, id);
        if (id !== current || r.stopped) return;
      }
      if (!r.ok) { (onError || troubleCb)?.(r.message || troubleMessage(r.error)); break; }
    }
    if (id === current) { setPlaying(null); onEnd?.(); }
  };
  // après une annulation, un temps de pause, sinon la nouvelle phrase est avalée
  if (busy) setTimeout(run, 150); else run();
  return id;
}
export const stopParts = () => { current++; setPlaying(null); stopAudio(); if (hasSynth()) hardStop(); };

/** Essai de la voix choisie (Réglages) : { ok, message }. */
export function testVoice() {
  return new Promise((resolve) => {
    let err = null;
    speakParts([{ text: 'Bonjour ! C’est cette voix qui lira tes cartes.', lang: 'fr-FR' }], {
      onError: (m) => { err = m; },
      onEnd: () => resolve(err ? { ok: false, message: err } : { ok: true }),
    });
  });
}
/** Fait entendre un timbre de la voix intégrée (Réglages), en le téléchargeant si besoin. */
export async function previewBuiltin(id) {
  stopParts();
  const ctx = ttsCtx();
  if (!ctx) return { ok: false, message: 'Ce navigateur ne peut pas jouer de son.' };
  try { playback = await previewVoice(ctx, id); await playback.done; return { ok: true }; } catch (e) { return { ok: false, message: e?.message || String(e) }; } finally { playback = null; }
}
/** Test de la voix Gemini. */
export const testGeminiVoice = () => { ttsCtx(); return sayGemini('Bonjour ! Voici la voix Gemini.', 'fr-FR'); };

export const isAndroid = () => typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
const isIOS = () => typeof navigator !== 'undefined' && /iP(hone|ad|od)/.test(navigator.userAgent);
export function troubleMessage(err) {
  if (err === 'not-allowed') return 'Le téléphone a bloqué la lecture : touche « Lire » pour l’autoriser.';
  return isIOS() ? 'Le téléphone n’a pas lu la carte (vérifie le volume et le mode silencieux).' : 'Le téléphone n’a pas réussi à lire la carte.';
}

/**
 * iPhone : la synthèse vocale ne parle qu'après un premier geste. Pour la lecture
 * automatique, on la « réveille » au premier toucher (phrase muette).
 */
let primed = false;
export function primeSpeech() {
  if (primed || typeof window === 'undefined') return;
  primed = true;
  const wake = () => {
    window.removeEventListener('pointerdown', wake, true); window.removeEventListener('keydown', wake, true);
    if (activeEngine() !== 'device') { ttsCtx(); return; } // son joué en Web Audio : on l'autorise
    if (!hasSynth() || synthBusy()) return;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; keep = u; window.speechSynthesis.speak(u); } catch { /* rien */ }
  };
  window.addEventListener('pointerdown', wake, true); window.addEventListener('keydown', wake, true);
}

// Formules : voir texSpeech.js
export { mathToSpeech } from './texSpeech.js';
