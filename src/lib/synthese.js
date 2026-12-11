// Synthèse de documents en anglais : vérifications automatiques (longueur, titre, neutralité,
// recopiage des documents, confrontation des documents, liens logiques). Tout est calculé sur
// l'appareil ; ce sont des repères, la note vient de l'élève (grille) ou de Gemini.
import { REPORTING_VERBS, LINKERS } from '../data/syntheses.js';

export const countWords = (t) => (String(t).match(/[A-Za-z0-9’'-]+/g) || []).filter((w) => /[A-Za-z0-9]/.test(w)).length;
const norm = (t) => String(t).toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Passages d'au moins `n` mots recopiés d'un document. */
export function copiedChunks(text, docs, n = 7) {
  const w = norm(text).split(' ');
  const grams = new Set();
  for (const d of docs) {
    const dw = norm(d.text || '').split(' ');
    for (let i = 0; i + n <= dw.length; i++) grams.add(dw.slice(i, i + n).join(' '));
  }
  const hits = [];
  let i = 0;
  while (i + n <= w.length) {
    if (grams.has(w.slice(i, i + n).join(' '))) {
      let j = i + n;
      while (j < w.length && grams.has(w.slice(j - n + 1, j + 1).join(' '))) j++;
      hits.push(w.slice(i, j).join(' '));
      i = j;
    } else i++;
  }
  return hits;
}

const FIRST_PERSON = /\b(in my opinion|in my view|personally|we should|we must|our society)\b/i;
const I_WORD = /\bI\b(?!\.)/g;

export function checkSynthese({ title, text, dossier, format }) {
  const n = countWords(text);
  const lo = Math.round(format.words * (1 - format.tol)), hi = Math.round(format.words * (1 + format.tol));
  const lower = ` ${norm(text)} `;
  const docsCited = dossier.docs.map((d, i) => {
    const k = i + 1;
    // nom du journal ou de l'auteur fictif : « Op-ed, The Northern Chronicle (fictional…) »
    const m = d.source.match(/,\s*([^,(]+?)\s*\(fictional/);
    const src = m ? norm(m[1]).split(' ').filter((x) => x.length > 3 && x !== 'the') : [];
    const byNum = new RegExp(`\\b(doc(ument)?s?\\.? ?${k}\\b|documents? (\\d, )*${k}\\b|documents? \\d (and|&) ${k}\\b)`).test(lower);
    const bySrc = src.some((x) => lower.includes(` ${x} `));
    return byNum || bySrc;
  });
  const fp = [...(String(text).match(new RegExp(FIRST_PERSON.source, 'gi')) || []), ...(String(text).match(I_WORD) || [])];
  const linkers = LINKERS.filter((l) => lower.includes(` ${l} `));
  const verbs = REPORTING_VERBS.filter((v) => { const [a, b] = v.split(' '); return new RegExp(`\\b${a.replace(/e$/, '')}(e|es|ed|ing|s)?${b ? `\\s+${b}` : ''}\\b`).test(lower); });
  const paragraphs = String(text).split(/\n\s*\n|\n/).filter((p) => p.trim().length > 40).length;
  const copied = copiedChunks(text, dossier.docs);
  return {
    words: n, lo, hi,
    length: n >= lo && n <= hi,
    title: !format.title || String(title || '').trim().length >= 3,
    neutral: fp.length === 0, firstPerson: [...new Set(fp.map((x) => x.toLowerCase()))],
    allDocs: docsCited.every(Boolean), docsCited,
    paragraphs, structured: paragraphs >= 4,
    linkers, reportingVerbs: verbs, varied: linkers.length >= 4 && verbs.length >= 3,
    copied, noCopy: copied.length === 0,
    question: /\?/.test(text),
  };
}

export const SYN_GRID = [
  ['comprehension', 'Compréhension du dossier', 'Les idées des documents sont rendues fidèlement, sans contresens ni oubli majeur.'],
  ['confrontation', 'Confrontation des documents', 'Chaque partie fait dialoguer plusieurs documents ; pas de résumé document par document.'],
  ['structure', 'Problématique et plan', 'Introduction avec présentation des documents et problématique, plan clair, conclusion qui répond.'],
  ['langue', 'Langue', 'Correction grammaticale, vocabulaire précis, reformulation (pas de recopiage).'],
];
