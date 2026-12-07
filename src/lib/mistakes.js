// Carnet d'erreurs : chaque erreur notée (après un exercice raté, une relecture de copie
// par Gemini, ou à la main) avec son type, rangée par chapitre, à relire avant un DS.

export const MISTAKE_TYPES = [
  { id: 'calcul', ico: '🧮', label: 'Calcul', hint: 'signe, factorisation, dérivée, fraction…' },
  { id: 'cours', ico: '📘', label: 'Cours pas su', hint: 'définition, théorème, formule' },
  { id: 'methode', ico: '🧭', label: 'Méthode', hint: 'pas vu comment démarrer' },
  { id: 'justif', ico: '⚖️', label: 'Justification', hint: 'hypothèse oubliée, cas non traité' },
  { id: 'raisonnement', ico: '🧠', label: 'Raisonnement', hint: 'implication fausse, récurrence mal posée' },
  { id: 'enonce', ico: '👀', label: 'Énoncé mal lu', hint: 'question ou donnée mal lue' },
  { id: 'redaction', ico: '✍️', label: 'Rédaction', hint: 'pas clair, notations' },
  { id: 'autre', ico: '📝', label: 'Autre', hint: '' },
];
export const MISTAKE = Object.fromEntries(MISTAKE_TYPES.map((t) => [t.id, t]));
export const mistakeType = (id) => MISTAKE[id] || MISTAKE.autre;

/** Erreurs encore à retenir (non supprimées, non réglées), filtrées par matière. */
export function openMistakes(kv, subjectId = null) {
  return (kv.mistakes || []).filter((m) => !m.deleted && !m.solved && (!subjectId || m.subjectId === subjectId));
}

/** Types d'erreurs les plus fréquents : [{ type, n }] du plus au moins fréquent. */
export function frequentTypes(list) {
  const n = new Map();
  for (const m of list) n.set(m.type || 'autre', (n.get(m.type || 'autre') || 0) + 1);
  return [...n].map(([type, k]) => ({ type, n: k })).sort((a, b) => b.n - a.n);
}

/** Regroupe par chapitre (les erreurs sans chapitre à la fin), chapitres dans l'ordre. */
export function byChapter(list) {
  const g = new Map();
  for (const m of list) {
    const k = m.chapterKey || '';
    if (!g.has(k)) g.set(k, []);
    g.get(k).push(m);
  }
  for (const l of g.values()) l.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  return [...g].sort(([a], [b]) => (!a) - (!b) || a.localeCompare(b, 'fr', { numeric: true }));
}
