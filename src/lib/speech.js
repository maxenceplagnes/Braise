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
export function speak(text, rate = 0.92) {
  if (!canSpeak() || !text) return;
  const clean = String(text).replace(/\(.*?\)/g, '').replace(/[…]/g, '').split(/\s*[\/;]\s*/)[0];
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = voice?.lang || 'en-GB';
  if (voice) u.voice = voice;
  u.rate = rate;
  window.speechSynthesis.speak(u);
}

/**
 * Lecture à voix haute d'un article, phrase par phrase (les longs textes d'un
 * seul tenant sont coupés par certains navigateurs). `onIndex(i)` reçoit le
 * paragraphe en cours ; renvoie une fonction d'arrêt.
 */
export function readAloud(paragraphs, { start = 0, rate = 1, onIndex, onEnd } = {}) {
  if (!canSpeak()) return () => {};
  const synth = window.speechSynthesis;
  synth.cancel();
  const queue = [];
  paragraphs.forEach((p, i) => {
    if (i < start) return;
    const text = p.replace(/^##\s*/, '');
    const parts = text.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g) || [text];
    for (const s of parts) if (s.trim()) queue.push({ i, s: s.trim() });
  });
  let stopped = false, k = 0;
  const next = () => {
    if (stopped) return;
    if (k >= queue.length) { onEnd?.(); return; }
    const { i, s } = queue[k++];
    onIndex?.(i);
    const u = new SpeechSynthesisUtterance(s);
    u.lang = voice?.lang || 'en-GB';
    if (voice) u.voice = voice;
    u.rate = rate;
    u.onend = next;
    u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') next(); };
    synth.speak(u);
  };
  next();
  return () => { stopped = true; synth.cancel(); };
}

// ------------------------------------------------------------ mode audio des cartes
const voiceFor = (lang) => {
  const vs = window.speechSynthesis?.getVoices?.() || [];
  const base = lang.slice(0, 2);
  return vs.find((v) => v.lang?.replace('_', '-') === lang && /google|natural|premium|enhanced/i.test(v.name))
    || vs.find((v) => v.lang?.replace('_', '-') === lang) || vs.find((v) => v.lang?.startsWith(base)) || null;
};

/** Dit un texte et attend la fin (avec un délai de secours si le navigateur ne prévient pas). */
export function sayAsync(text, { lang = 'fr-FR', rate = 1 } = {}) {
  return new Promise((resolve) => {
    if (!canSpeak() || !String(text || '').trim()) return resolve();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = lang;
    const v = voiceFor(lang);
    if (v) u.voice = v;
    u.rate = rate;
    let done = false;
    const end = () => { if (!done) { done = true; clearTimeout(t); resolve(); } };
    const t = setTimeout(end, 2500 + String(text).length * 110 / rate);
    u.onend = end;
    u.onerror = end;
    window.speechSynthesis.speak(u);
  });
}
export const stopSpeech = () => { try { window.speechSynthesis?.cancel(); } catch { /* rien */ } };

let current = 0;
/** Lit des morceaux [{ text, lang }] à la suite ; un nouvel appel (ou stopSpeech) interrompt. */
export async function speakParts(parts, { rate = 1, onEnd } = {}) {
  const id = ++current;
  stopSpeech();
  for (const p of parts) {
    if (id !== current) return;
    await sayAsync(p.text, { lang: p.lang, rate });
  }
  if (id === current) onEnd?.();
}
export const stopParts = () => { current++; stopSpeech(); };

// Formules : voir texSpeech.js
export { mathToSpeech } from './texSpeech.js';
