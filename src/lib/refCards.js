// Cartes de la base de cours intégrée (src/data/cours-*.js), sans IA.
// Chaque encadré du PDF (définition, théorème…) est relié à la notion du programme qui lui
// correspond grâce à des mots-clés cherchés dans son titre, ses mots en gras (le mot défini) et
// son texte : la carte prend alors la question précise et la réponse propre de la base, et garde
// l'encadré du prof au verso. Les notions du programme qui n'ont pas d'encadré s'ajoutent au
// paquet du chapitre. Module pur (testable sous Node).
import { REF_MATHS_1 } from '../data/cours-maths-1.js';
import { REF_MATHS_2 } from '../data/cours-maths-2.js';
import { REF_MATHS_3 } from '../data/cours-maths-3.js';
import { REF_MATHS_4 } from '../data/cours-maths-4.js';
import { REF_MATHS_5 } from '../data/cours-maths-5.js';
import { REF_PHYSIQUE_1 } from '../data/cours-physique-1.js';
import { REF_PHYSIQUE_2 } from '../data/cours-physique-2.js';
import { REF_CHIMIE } from '../data/cours-chimie.js';

const PC = [...REF_PHYSIQUE_1, ...REF_PHYSIQUE_2, ...REF_CHIMIE];
export const REF_TOPICS = {
  maths: [...REF_MATHS_1, ...REF_MATHS_2, ...REF_MATHS_3, ...REF_MATHS_4, ...REF_MATHS_5],
  physique: PC,
  chimie: PC,
};
const SCI_BASES = ['maths', 'physique'];

export const normRef = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[’'`ʼ|∣]/g, ' ').replace(/[−–]/g, '−').replace(/◦/g, '∘').replace(/\s+/g, ' ')
  // « sin ( x ) » (texte extrait du PDF) et « sin(x) » (mot-clé) s'écrivent pareil
  .replace(/\s*\(\s*/g, '(').replace(/\s*\)/g, ')').trim();

const DEF_LABEL = /^(definition|notation|vocabulaire|convention)/;
const THM_LABEL = /^(theoreme|proposition|propriete|corollaire|lemme|formule|caracterisation|regle)/;
// physique-chimie : « À retenir », « Loi de… », « Relation de… » → notion de n'importe quel genre
const ANY_LABEL = /^(a retenir|on retiendra|retenir|loi|lois|relation|relations|principe|important|resultat|methode|expression|bilan|modele)/;

// « a+b|c+-d » : groupes séparés par « + » (un « + » collé, pas « 1 + x », « n+1 » ni « +∞ »).
// « !mot » : mot distinctif (nom de théorème…), qui suffit où qu'il soit dans l'encadré ou sa section.
const parseKeys = (keys) => keys.replace(/\+(?![ \d∞])/g, (m, i) => (keys[i - 1] === ' ' ? m : '\u0001')).split('\u0001').map((g) => {
  const neg = g.startsWith('-') && g.length > 1;
  const alts = (neg ? g.slice(1) : g).split('|').map((a) => {
    const k = normRef(a.replace(/^!/, ''));
    // une formule assez longue (« cos(θ) + i sin », « n(n+1) ») est distinctive d'office
    return { k, strong: a.startsWith('!') || (k.length >= 7 && /[^a-z ]/.test(k)) };
  }).filter((a) => a.k.length >= 2 || /[^a-z0-9]/.test(a.k));
  return { neg, alts };
}).filter((g) => g.alts.length);

let index = null;
function notesIndex() {
  if (index) return index;
  index = {};
  for (const [subject, topics] of Object.entries(REF_TOPICS)) {
    index[subject] = topics.flatMap((t) => t.notes.map(([id, kind, keys, q, a]) => ({
      id: `${t.id}:${id}`, topic: t, kind, groups: parseKeys(keys), q, a,
    })));
  }
  return index;
}

const esc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const reCache = new Map();
/** Variante présente dans le texte (début de mot pour les mots, mot entier s'ils sont très courts,
 * sous-chaîne pour les symboles). */
function has(text, alt) {
  if (!text) return false;
  if (!/^[a-z]/.test(alt)) return text.includes(alt);
  let re = reCache.get(alt);
  if (!re) { re = new RegExp(`(^|[^a-z])${esc(alt)}${alt.length <= 3 ? '(?![a-z])' : ''}`); reCache.set(alt, re); }
  return re.test(text);
}

/** Mots en gras d'un encadré (lignes positionnées du parseur). */
export function boldTerms(lines) {
  const out = [];
  for (const l of lines || []) {
    let cur = '';
    for (const it of l.it) {
      if (it[3]) cur += it[2];
      else { if (cur.trim()) out.push(cur.trim()); cur = ''; }
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}

/** Textes d'un encadré, du plus fort au plus faible indice. */
function sourcesOf(card, chapterTitle = '', withLabel = false) {
  const bold = boldTerms(card.lines).filter((b) => !/^(definition|proposition|theoreme|corollaire|lemme|propriete)\b/i.test(normRef(b)));
  const body = card.lines ? card.lines.map((l) => l.it.map((i) => i[2]).join(' ')).join(' ') : card.snippet || '';
  return {
    // physique : « Relation de conjugaison de Descartes » est dans l'étiquette de l'encadré
    title: normRef(`${card.title || ''} ${withLabel ? card.label : ''}`),
    bold: normRef(bold.join(' · ')),
    body: normRef(`${body} ${card.snippet || ''}`),
    sect: normRef(card.context),
    ctx: normRef(chapterTitle),
  };
}

/**
 * Notion de la base qui correspond à un encadré.
 * @returns {{ note, score } | null}
 */
export function refFor(card, { subject = card?.subjectId, chapterTitle = '' } = {}) {
  const notes = notesIndex()[subject];
  if (!notes || !card?.label) return null;
  const lab = normRef(card.label);
  const kind = DEF_LABEL.test(lab) ? 'd' : THM_LABEL.test(lab) ? 't' : ANY_LABEL.test(lab) ? '*' : null;
  if (!kind) return null;
  const src = sourcesOf(card, chapterTitle, kind === '*' && !/^(a retenir|on retiendra|retenir|important)/.test(lab));
  let best = null;
  for (const n of notes) {
    if (n.kind && kind !== '*' && n.kind !== kind) continue;
    let score = 0, inBox = 0, strong = 0, ok = true; // strong : groupes trouvés dans le titre ou le gras
    for (const g of n.groups) {
      if (g.neg) { if (g.alts.some(({ k }) => has(src.title, k) || has(src.bold, k) || has(src.body, k))) { ok = false; break; } continue; }
      let s = 0, box = false, tb = false;
      for (const { k, strong: st } of g.alts) {
        let w = has(src.title, k) ? 4 : has(src.bold, k) ? 3 : has(src.body, k) ? (st ? 3 : 1.5) : 0;
        if (w >= 3 && (has(src.title, k) || has(src.bold, k))) tb = true;
        if (!w && st && has(src.sect, k)) w = 3;
        if (w) box = true;
        const v = Math.max(w, has(src.sect, k) ? 1.5 : has(src.ctx, k) ? 1 : 0);
        if (v > s) s = v;
      }
      if (!s) { ok = false; break; }
      if (box) inBox++;
      if (tb) strong++;
      score += s;
    }
    if (!ok || !inBox || score < 3) continue;
    // à égalité : la notion appuyée par le titre ou le gras, puis la plus précise
    if (!best || score > best.score || (score === best.score && (strong > best.strong
      || (strong === best.strong && n.groups.length > best.note.groups.length)))) best = { note: n, score, strong };
  }
  return best;
}

/**
 * Applique la base de cours aux cartes du cours (après les cartes Gemini, qui restent prioritaires).
 * @param {Map} cards cartes déjà construites (modifiée)
 * @param {{ chapters: Array, chapterMap: Map }} library
 * @param {object} edits kv.cardEdits
 * @param {{ extras?: boolean }} opts extras : ajouter les notions du programme sans encadré
 */
export function applyRefCards(cards, library, edits = {}, { extras = true } = {}) {
  const byChapter = new Map(); // chapterKey → [{ card, ref, refs }]
  const chapterTitle = (key) => library?.chapterMap?.get(key)?.title || '';
  for (const c of cards.values()) {
    if (!c.auto || c.ai || c.vocab || c.gram || !c.part || !REF_TOPICS[c.subjectId]) continue;
    // maths ou physique-chimie : on essaie les deux bases (un cours rangé dans la mauvaise matière)
    const bases = SCI_BASES.includes(c.subjectId) ? SCI_BASES : [c.subjectId];
    const refs = Object.fromEntries(bases.map((b) => [b, refFor(c, { subject: b, chapterTitle: chapterTitle(c.chapterKey) })]));
    if (!byChapter.has(c.chapterKey)) byChapter.set(c.chapterKey, []);
    byChapter.get(c.chapterKey).push({ card: c, refs, ref: null });
  }
  // Base de chaque chapitre : celle de sa matière, sauf si l'autre colle nettement mieux à son contenu
  // (cours d'optique importé en maths, par exemple).
  const baseOf = new Map();
  for (const [key, list] of byChapter) {
    const own = list[0].card.subjectId === 'chimie' ? 'physique' : list[0].card.subjectId;
    let base = own;
    if (SCI_BASES.includes(own)) {
      const title = normRef(chapterTitle(key));
      const fit = (b) => list.reduce((a, x) => a + (x.refs[b]?.score || 0), 0)
        + 6 * REF_TOPICS[b].filter((t) => (t.kw || []).some((k) => has(title, normRef(k)))).length;
      const other = SCI_BASES.find((b) => b !== own);
      if (fit(other) >= 8 && fit(other) > 1.5 * fit(own)) base = other;
    }
    baseOf.set(key, base);
    for (const x of list) x.ref = x.refs[base] || null;
  }
  // chapitres où Gemini a déjà ajouté ses propres cartes : pas de doublons
  const geminiCh = new Set([...cards.values()].filter((c) => c.ai && !c.ref).map((c) => c.chapterKey));
  const used = new Set();
  const topicsOf = new Map(); // chapterKey → Map(topicId → nombre d'encadrés reliés)
  for (const [key, list] of byChapter) {
    // une notion par chapitre : l'encadré qui lui correspond le mieux
    const bestFor = new Map();
    for (const x of list) if (x.ref && (!bestFor.has(x.ref.note.id) || x.ref.score > bestFor.get(x.ref.note.id).ref.score)) bestFor.set(x.ref.note.id, x);
    const tops = new Map();
    for (const x of bestFor.values()) {
      const { note } = x.ref;
      used.add(note.id);
      tops.set(note.topic.id, (tops.get(note.topic.id) || 0) + 1);
      const c = cards.get(x.card.id);
      if (!c || c.aiQ) continue; // Gemini a déjà rédigé cette carte
      cards.set(c.id, { ...c, aiQ: note.q, aiA: note.a, aiNotion: note.topic.name, aiBy: 'ref', refId: note.id });
    }
    topicsOf.set(key, tops);
  }
  if (!extras) return;
  // Notions du programme sans encadré (thèmes « en réserve ») : un thème ne s'active que dans le
  // chapitre importé qui le traite vraiment, repéré par ses encadrés reliés, le titre du chapitre et
  // les titres de ses sections ; un seul chapitre par thème.
  const home = new Map(); // topicId → { key, w }
  for (const [key, tops] of topicsOf) {
    const total = [...tops.values()].reduce((a, b) => a + b, 0);
    const list = byChapter.get(key);
    const subject = baseOf.get(key);
    const title = normRef(chapterTitle(key));
    const sects = list.map((x) => normRef(x.card.context));
    for (const topic of REF_TOPICS[subject]) {
      const n = tops.get(topic.id) || 0;
      const kws = (topic.kw || []).map(normRef);
      const inTitle = kws.some((k) => has(title, k));
      const inSects = sects.filter((t) => kws.some((k) => has(t, k))).length;
      const r = n / Math.max(1, total);
      const active = n >= 6 || (n >= 3 && r >= 0.15) || (n >= 2 && r >= 0.5) || (n >= 1 && (inTitle || inSects >= 2));
      if (!active) continue;
      const w = n + (inTitle ? 3 : 0) + Math.min(inSects, 3);
      if (!home.has(topic.id) || w > home.get(topic.id).w) home.set(topic.id, { key, w });
    }
  }
  for (const [tid, { key }] of home) {
    if (geminiCh.has(key)) continue;
    const sample = byChapter.get(key)?.[0]?.card;
    if (!sample) continue;
    const topic = REF_TOPICS[baseOf.get(key)].find((t) => t.id === tid);
    let order = Math.max(0, ...byChapter.get(key).map((x) => x.card.order || 0)) + 1;
    for (const [nid, , , q, a] of topic.notes) {
      const id = `ref:${tid}:${nid}`;
      if (used.has(`${tid}:${nid}`) || cards.has(id) || edits[id]?.off) continue;
      cards.set(id, {
        id, auto: true, ai: true, ref: true, subjectId: sample.subjectId, chapterKey: key, chapter: sample.chapter,
        label: topic.name, title: null, context: null, snippet: null, at: null, part: null, order: order++,
        aiQ: q, aiA: a, aiNotion: topic.name, aiBy: 'ref', refId: `${tid}:${nid}`,
        ...(edits[id]?.front ? { front: edits[id].front } : {}),
      });
    }
  }
}
