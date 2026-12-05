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
