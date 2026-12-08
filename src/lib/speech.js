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

const TEX = [
  [/\\lim\s*_\s*\{([^{}]*)\}/g, ' limite quand $1, '],
  [/\\(?:d|t)?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, ' $1 sur $2 '],
  [/\\sqrt\s*\{([^{}]*)\}/g, ' racine de $1 '],
  [/\^\s*\{?\s*2\s*\}?/g, ' au carré '], [/\^\s*\{?\s*3\s*\}?/g, ' au cube '],
  [/\^\s*\{\s*-\s*1\s*\}/g, ' puissance moins un '],
  [/\^\s*\{([^{}]*)\}/g, ' puissance $1 '], [/\^\s*(\w)/g, ' puissance $1 '],
  [/_\s*\{([^{}]*)\}/g, ' indice $1 '], [/_\s*(\w)/g, ' indice $1 '],
  [/\\mathbb\s*\{?\s*([NZQRC])\s*\}?/g, ' $1 '],
  [/\\(?:leq|leqslant|le)\b/g, ' inférieur ou égal à '], [/\\(?:geq|geqslant|ge)\b/g, ' supérieur ou égal à '],
  [/\\(?:neq|ne)\b/g, ' différent de '], [/\\in\b/g, ' appartient à '], [/\\notin\b/g, " n'appartient pas à "],
  [/\\subset(?:eq)?\b/g, ' inclus dans '], [/\\cup\b/g, ' union '], [/\\cap\b/g, ' inter '],
  [/\\forall\b/g, ' pour tout '], [/\\exists\b/g, ' il existe '],
  [/\\(?:Rightarrow|implies)\b/g, ' implique '], [/\\(?:Leftrightarrow|iff)\b/g, ' équivaut à '],
  [/\\(?:to|rightarrow|longrightarrow)\b/g, ' tend vers '], [/\\mapsto\b/g, ' donne '],
  [/\\infty\b/g, " l’infini "], [/\\lim\b/g, ' limite '], [/\\sum\b/g, ' somme '], [/\\prod\b/g, ' produit '],
  [/\\int\b/g, ' intégrale '], [/\\(?:cdot|times)\b/g, ' fois '], [/\\pm\b/g, ' plus ou moins '],
  [/\\ln\b/g, ' l n '], [/\\(?:exp|cos|sin|tan|arctan|arcsin|arccos|ch|sh|th|det|ker)\b/g, (m) => ` ${m.slice(1)} `],
  [/\\(alpha|beta|gamma|delta|epsilon|varepsilon|lambda|mu|theta|pi|sigma|omega|phi|varphi|rho|tau|Delta|Omega)\b/g, ' $1 '],
  [/\\(?:left|right|big|Big|,|;|!|quad|qquad|displaystyle|mathrm|text|operatorname)\b/g, ' '],
  [/≤/g, ' inférieur ou égal à '], [/≥/g, ' supérieur ou égal à '], [/≠/g, ' différent de '], [/∈/g, ' appartient à '],
  [/→/g, ' tend vers '], [/⇒/g, ' implique '], [/⇔/g, ' équivaut à '], [/∀/g, ' pour tout '], [/∃/g, ' il existe '], [/∞/g, " l’infini "],
];
/** Transforme une formule (LaTeX ou symboles) en phrase lisible par la synthèse vocale. */
export function mathToSpeech(text) {
  let t = String(text || '');
  t = t.replace(/\$\$?([^$]+)\$\$?/g, (_, m) => {
    let x = m.replace(/'/g, ' prime ');
    for (let k = 0; k < 3; k++) for (const [re, rep] of TEX) x = x.replace(re, rep);
    return ` ${x.replace(/[{}\\]/g, ' ').replace(/=/g, ' égale ').replace(/\+/g, ' plus ').replace(/(\s|^)-(\s|\w)/g, '$1 moins $2').replace(/</g, ' inférieur à ').replace(/>/g, ' supérieur à ')} `;
  });
  for (const [re, rep] of TEX.slice(-12)) t = t.replace(re, rep);
  return t.replace(/\*\*|__|#+\s/g, '').replace(/\s+/g, ' ').trim();
}
