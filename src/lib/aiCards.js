// Cartes de cours rédigées par Gemini (ou par un camarade de la classe) : elles remplacent la
// question tirée automatiquement du texte du PDF, souvent abîmé (formules, indices), et ajoutent
// la réponse rédigée. Les cartes gardent leur identifiant : l'historique de révision est conservé.

const strip = (s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Clé d'un encadré : « Définition 10.1 », « Def. 10.1 » et « définition 10.1 » se valent. */
export function labelKey(label) {
  const l = strip(label).replace(/[^a-z0-9.,\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const num = (l.match(/\d+(?:[.,]\d+)*/) || [''])[0].replace(',', '.');
  const w = l.replace(/\d+(?:[.,]\d+)*/g, '').trim().split(' ')[0] || '';
  const kind = /^def/.test(w) ? 'def' : /^th/.test(w) ? 'th' : /^propri/.test(w) ? 'pte' : /^prop/.test(w) ? 'prop' : /^cor/.test(w) ? 'cor' : /^lem/.test(w) ? 'lem' : w.slice(0, 5);
  return num ? `${kind}|${num}` : l;
}

/** Encadrés d'un document, pour la consigne envoyée à Gemini. */
export function boxesOf(doc) {
  const seen = new Set();
  const out = [];
  for (const it of doc?.parsed?.items || []) {
    if (it.role !== 'card' || !it.label || seen.has(it.label)) continue;
    seen.add(it.label);
    const start = String(it.snippet || '').replace(/\s+/g, ' ').trim().slice(0, 70);
    out.push({ label: it.label, title: it.title || null, page: it.segments?.[0]?.page || null, start: start ? `${start}…` : '' });
  }
  return out;
}

/**
 * Applique les cartes rédigées (kv.cardsAi) aux cartes du cours.
 * @param {Map} cards cartes déjà construites (modifiée)
 * @param {{ chapters: Array }} library
 * @param {Array} docs documents importés
 * @param {Array} list kv.cardsAi : [{ id: docId, cards: [{ l, n, q, a }], skip: [labels] }]
 * @param {object} edits kv.cardEdits
 */
export function applyAiCards(cards, library, docs, list, edits = {}) {
  const byDoc = new Map((list || []).filter((x) => !x.deleted && x.cards?.length).map((x) => [x.id, x]));
  if (!byDoc.size) return;
  const autoByDoc = new Map();
  for (const c of cards.values()) {
    if (!c.auto || !c.part?.docId || !byDoc.has(c.part.docId)) continue;
    if (!autoByDoc.has(c.part.docId)) autoByDoc.set(c.part.docId, []);
    autoByDoc.get(c.part.docId).push(c);
  }
  for (const doc of docs) {
    const entry = byDoc.get(doc.id);
    if (!entry) continue;
    const autos = autoByDoc.get(doc.id) || [];
    const byKey = new Map(autos.map((c) => [labelKey(c.label), c]));
    const skip = new Set((entry.skip || []).map(labelKey));
    for (const c of autos) if (skip.has(labelKey(c.label)) && !edits[c.id]?.front) cards.delete(c.id);
    // chapitre du document : celui de ses encadrés, sinon celui où il est rangé
    const ch = autos[0] ? { key: autos[0].chapterKey, num: autos[0].chapter } : (() => {
      const found = library.chapters.find((x) => x.docs.some((d) => d.id === doc.id));
      return found ? { key: found.key, num: found.num } : null;
    })();
    let order = Math.max(0, ...autos.map((c) => c.order || 0)) + 1;
    entry.cards.forEach((ai, i) => {
      const k = ai.l ? labelKey(ai.l) : null;
      const c = k && byKey.get(k);
      if (c) {
        byKey.delete(k);
        if (cards.has(c.id)) cards.set(c.id, { ...cards.get(c.id), aiQ: ai.q, aiA: ai.a, aiNotion: ai.n || null, aiBy: entry.by || 'gemini' });
        return;
      }
      if (!ch) return;
      const id = `ai:${doc.id.slice(0, 16)}:${i}`;
      if (edits[id]?.off) return;
      cards.set(id, {
        id, auto: true, ai: true, subjectId: doc.subjectId, chapterKey: ch.key, chapter: ch.num,
        label: ai.n || ai.l || 'À retenir', title: null, context: null, snippet: null, at: null, part: null,
        order: order++, aiQ: ai.q, aiA: ai.a, aiNotion: ai.n || null, aiBy: entry.by || 'gemini',
        ...(edits[id]?.front ? { front: edits[id].front } : {}),
      });
    });
  }
}
