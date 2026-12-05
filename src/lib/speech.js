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
