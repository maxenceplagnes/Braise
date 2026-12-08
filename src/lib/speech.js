// Prononciation avec la synthèse vocale du téléphone (aucun service en ligne).
let voice = null;
function pickVoice() {
  const vs = window.speechSynthesis?.getVoices?.() || [];
  voice = vs.find((v) => v.lang === 'en-GB' && /google|natural|premium/i.test(v.name)) || vs.find((v) => v.lang === 'en-GB') || vs.find((v) => /^en/.test(v.lang)) || null;
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  pickVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}
export const canSpeak = () => typeof window !== 'undefined' && !!window.speechSynthesis;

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
    if (!canSpeak() || !String(text || '').trim()) return resolve({ ok: true });
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = lang;
    const v = useVoice ? voiceFor(lang) : null;
    if (v) u.voice = v;
    u.rate = rate;
    keep = u;
    let done = false, started = false;
    const end = (r) => { if (!done) { done = true; clearTimeout(t); resolve(r); } };
    const t = setTimeout(() => end({ ok: started, error: started ? null : 'silence' }), 3000 + String(text).length * 120 / rate);
    u.onstart = () => { started = true; };
    u.onend = () => end({ ok: true });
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

// ---- état de lecture partagé (bouton « Lire » allumé sur la bonne carte)
let current = 0, playingKey = null;
const listeners = new Set();
const setPlaying = (k) => { playingKey = k; listeners.forEach((f) => f(k)); };
export const speakingKey = () => playingKey;
export function onSpeaking(fn) { listeners.add(fn); return () => listeners.delete(fn); }
let troubleCb = null;
/** Appelé quand le téléphone n'arrive pas à parler (message à afficher). */
export function onSpeechTrouble(fn) { troubleCb = fn; }

/** Lit des morceaux [{ text, lang }] à la suite ; un nouvel appel (ou stopParts) interrompt. */
export function speakParts(parts, { rate = 1, onEnd, onPart, key = null } = {}) {
  const id = ++current;
  if (!canSpeak()) return id;
  const busy = synthBusy();
  if (busy) hardStop();
  setPlaying(key);
  const run = async () => {
    for (const p of parts) {
      if (id !== current) return;
      onPart?.(p);
      const r = await sayAsync(p.text, { lang: p.lang, rate });
      if (id !== current || r.stopped) return;
      if (!r.ok) { troubleCb?.(troubleMessage(r.error)); break; }
    }
    if (id === current) { setPlaying(null); onEnd?.(); }
  };
  // après une annulation, un temps de pause, sinon la nouvelle phrase est avalée
  if (busy) setTimeout(run, 150); else run();
  return id;
}
export const stopParts = () => { current++; setPlaying(null); hardStop(); };

const isIOS = () => typeof navigator !== 'undefined' && /iP(hone|ad|od)/.test(navigator.userAgent);
export function troubleMessage(err) {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  if (err === 'not-allowed') return 'Le téléphone a bloqué la lecture : touche « Lire » pour l’autoriser.';
  if (!voices.length || /unavailable|synthesis-failed/.test(err || '')) {
    return isIOS() ? 'Aucune voix disponible : Réglages → Accessibilité → Contenu énoncé → Voix.'
      : 'Aucune voix n’est installée : Paramètres du téléphone → Synthèse vocale (moteur Google) → installer les voix français et anglais.';
  }
  return isIOS() ? 'Rien ne sort ? Monte le volume et désactive le mode silencieux (bouton sur le côté de l’iPhone).'
    : 'Rien ne sort ? Monte le volume « Multimédia » du téléphone (pas celui de la sonnerie).';
}

/**
 * iPhone : la synthèse vocale ne parle qu'après un premier geste. Pour la lecture
 * automatique, on la « réveille » au premier toucher (phrase muette).
 */
let primed = false;
export function primeSpeech() {
  if (primed || !canSpeak() || typeof window === 'undefined') return;
  primed = true;
  const wake = () => {
    window.removeEventListener('pointerdown', wake, true); window.removeEventListener('keydown', wake, true);
    if (synthBusy()) return;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; keep = u; window.speechSynthesis.speak(u); } catch { /* rien */ }
  };
  window.addEventListener('pointerdown', wake, true); window.addEventListener('keydown', wake, true);
}

// Formules : voir texSpeech.js
export { mathToSpeech } from './texSpeech.js';
