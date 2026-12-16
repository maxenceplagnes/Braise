// Compréhension orale : phrases à lire, idées retrouvées dans une restitution, correction de dictée.

/** Phrases du document, dans l'ordre, avec la voix (langue) de leur locuteur. */
export function sentencesOf(doc) {
  const out = [];
  doc.lines.forEach(([sp, text], line) => {
    const speaker = doc.speakers[sp] || doc.speakers[0];
    const parts = text.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g) || [text];
    for (const p of parts) {
      const t = p.trim();
      if (t) out.push({ i: out.length, line, speaker: sp, text: t, lang: speaker.lang || 'en-GB' });
    }
  });
  return out;
}

const norm = (s) => ` ${String(s || '').toLowerCase()
  .replace(/[’‘`]/g, "'").replace(/[“”]/g, '"')
  .replace(/[^a-z0-9'%,.\- ]+/g, ' ')
  .replace(/\s+/g, ' ')} `;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Le mot-clé figure-t-il dans le texte ? (début de mot : « collision » trouve « collisions »). */
export function hasKeyword(text, kw, normalized = false) {
  const t = normalized ? text : norm(text);
  const k = norm(kw).trim();
  if (!k) return false;
  // nombres et mots courts (« ai », « net », « law ») : mot entier, sinon « ai » trouverait « aim »
  const tail = /\d$/.test(k) ? '(?![0-9])' : k.length <= 3 ? 's?(?![a-z0-9])' : '';
  return new RegExp(`(^|[^a-z0-9])${esc(k)}${tail}`).test(t);
}

/** Idées clés retrouvées : une idée l'est si chacun de ses groupes a au moins un mot-clé présent. */
export function findIdeas(doc, text) {
  const t = norm(text);
  return doc.ideas.map((idea) => idea.k.every((group) => group.some((kw) => hasKeyword(t, kw, true))));
}

export const countWords = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;

// ---- dictée
const CONTRACTIONS = [[/\bwon't\b/g, 'will not'], [/\bcan't\b/g, 'cannot'], [/\bshan't\b/g, 'shall not'], [/n't\b/g, ' not'], [/\bcan not\b/g, 'cannot'], [/'re\b/g, ' are'], [/'ll\b/g, ' will'], [/'ve\b/g, ' have'], [/\bi'm\b/g, 'i am']];
/** Mots comparables : minuscules, sans ponctuation, contractions développées. */
export function dictWords(s) {
  let t = String(s || '').toLowerCase().replace(/[’‘`]/g, "'");
  for (const [re, by] of CONTRACTIONS) t = t.replace(re, by);
  return t.replace(/[^a-z0-9' -]+/g, ' ').replace(/(^|\s)'|'(\s|$)/g, ' ').replace(/-/g, ' ').split(/\s+/).filter(Boolean);
}

/**
 * Compare une dictée à la phrase de référence (plus longue sous-suite commune, mot à mot).
 * Renvoie { ref: [{ w, ok }], extra: [mots en trop], acc: 0..1 }.
 */
export function diffDictation(reference, answer) {
  const a = dictWords(reference), b = dictWords(answer);
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ref = [], extra = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { ref.push({ w: a[i], ok: true }); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) { ref.push({ w: a[i], ok: false }); i++; }
    else { extra.push(b[j]); j++; }
  }
  while (i < n) ref.push({ w: a[i++], ok: false });
  while (j < m) extra.push(b[j++]);
  const good = ref.filter((x) => x.ok).length;
  return { ref, extra, acc: n ? good / n : 1 };
}

/** Phrases retenues pour la dictée : ni trop courtes ni trop longues. */
export const dictationSentences = (doc) => sentencesOf(doc).filter((s) => { const w = dictWords(s.text).length; return w >= 5 && w <= 28; });
