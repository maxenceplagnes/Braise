// Tournures C1 : repérage dans un texte, défi de la semaine, maîtrise.
import { dayKey, addDays } from './dates.js';

const CONTRACTIONS = [
  [/\bwon't\b/g, 'will not'], [/\bcan't\b/g, 'cannot'], [/\bshan't\b/g, 'shall not'], [/n't\b/g, ' not'],
  [/\bcan not\b/g, 'cannot'], [/'re\b/g, ' are'], [/'ll\b/g, ' will'], [/'ve\b/g, ' have'], [/\bi'm\b/g, 'i am'],
  [/\b(it|that|what|there|here|he|she|who)'s\b/g, '$1 is'],
];
const LEAD = /^(?:(?:and|but|yet|or) |(?:however|indeed|moreover|furthermore|besides|admittedly|in fact|of course|ultimately|finally|thus|therefore|consequently|hence|still|yet|so|first|firstly|first of all|secondly|thirdly|lastly|then|in short|in other words|after all|today|nowadays|in my opinion|in my view|to my mind|personally|for instance|for example|in addition|as a result|on the other hand|on the contrary|in contrast|similarly|likewise|surprisingly|interestingly|ironically|unfortunately|fortunately|clearly|obviously|in conclusion|to conclude|to sum up|all in all|overall|above all|in the end|at the same time|what is more|in this respect|in this context|in theory|in practice|true|granted|sadly|paradoxically|tellingly|crucially|undeniably), )+/;

/** Phrase prête à être testée : minuscules, apostrophes droites, contractions développées, connecteur de tête retiré. */
export function normSentence(raw) {
  let s = String(raw || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”«»"]/g, '').replace(/\s+/g, ' ').trim();
  for (const [re, by] of CONTRACTIONS) s = s.replace(re, by);
  s = s.replace(/^[('\s]+/, '');
  for (let i = 0; i < 3; i++) { const t = s.replace(LEAD, ''); if (t === s) break; s = t; }
  return s;
}

/** Découpe un texte en phrases (on garde la ponctuation finale). */
export function splitSentences(text) {
  return String(text || '')
    .replace(/\s*\n+\s*/g, '\n')
    .replace(/([.!?…])\s+(?=["“'‘(]?[A-Z0-9])/g, '$1\n')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
}

/** Repère chaque tournure dans le texte : { [id]: index de la première phrase qui la contient, ou -1 }. */
export function detectTournures(text, list) {
  const sents = splitSentences(text);
  const normed = sents.map(normSentence);
  const out = {};
  for (const t of list) {
    out[t.id] = -1;
    for (let i = 0; i < sents.length; i++) {
      try { if (t.test(normed[i], sents[i])) { out[t.id] = i; break; } } catch { /* détecteur fautif : ignoré */ }
    }
  }
  return { sents, at: out };
}

/** Réponse normalisée pour comparer deux phrases de transformation. */
export function normAnswer(s) {
  let t = String(s || '').toLowerCase().replace(/[’‘`]/g, "'");
  for (const [re, by] of CONTRACTIONS) t = t.replace(re, by);
  t = t.replace(/[^a-z0-9%' ]+/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();
  return t
    .replace(/\bpractis/g, 'practic')
    .replace(/([a-z]{3})is(e|es|ed|ing)\b/g, '$1iz$2')
    .replace(/\blearnt\b/g, 'learned')
    .replace(/\bid\b/g, 'i would');
}

export function checkTransfo(item, answer) {
  const a = normAnswer(answer);
  return !!a && item.a.some((x) => normAnswer(x) === a);
}

/* --------------------------------------------------------- défi de la semaine */
/** Le lundi de la semaine en cours (clé de jour). */
export function weekId(d = new Date()) {
  const k = dayKey(d);
  return addDays(k, -((d.getDay() + 6) % 7));
}

function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1e6) / 1e6; };
}

/** Trois tournures de trois familles différentes + un sujet, tirés au sort à partir d'une graine. */
export function drawChallenge(seed, tournures, nSujets, prefer = []) {
  const r = rng(seed);
  // mélange de Fisher-Yates : même tirage sur tous les navigateurs (un tri au hasard dépend du leur)
  const pool = [...tournures];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const picked = [];
  const fams = new Set();
  for (const id of prefer) { const t = tournures.find((x) => x.id === id); if (t && !picked.includes(t)) { picked.push(t); fams.add(t.fam); } }
  for (const t of pool) {
    if (picked.length >= 3) break;
    if (!fams.has(t.fam)) { picked.push(t); fams.add(t.fam); }
  }
  return { ids: picked.slice(0, 3).map((t) => t.id), sujet: Math.floor(r() * nSujets) };
}

/* --------------------------------------------------------- maîtrise */
const BAD = new Set(['incorrecte', 'absente']);
/** Pour chaque tournure : paragraphes où elle est bien employée, transformations réussies / tentées. */
export function mastery(history) {
  const m = {};
  const get = (id) => (m[id] ||= { uses: 0, tOk: 0, tN: 0 });
  for (const x of history || []) {
    if (x.deleted) continue;
    if (x.mode === 'transfo') {
      for (const r of x.res || []) { const g = get(r.sid); g.tN++; if (r.ok) g.tOk++; }
      continue;
    }
    (x.ids || []).forEach((id, k) => {
      const gs = x.gem?.tournures?.find((g) => g.numero === k + 1)?.statut;
      if (x.found?.[id] && !BAD.has(gs)) get(id).uses++;
    });
  }
  return m;
}
export const isAcquired = (g) => !!g && g.uses >= 3;
