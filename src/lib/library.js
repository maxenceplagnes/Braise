// Assemble les documents importés en chapitres et exercices.
// Un exercice = énoncé (TD) + indication (TD ou fiche à part) + correction (corrigé),
// reliés par leur numéro (ex. « 3.17 ») à l'intérieur d'une matière.

export const DEFAULT_SUBJECTS = [
  { id: 'maths', name: 'Mathématiques', short: 'Maths', color: '#ff8a65' },
];

export const SUBJECT_PRESETS = [
  { id: 'physique', name: 'Physique-chimie', short: 'Physique', color: '#7cc8ff' },
  { id: 'chimie', name: 'Chimie', short: 'Chimie', color: '#8fd6b4' },
  { id: 'anglais', name: 'Anglais', short: 'Anglais', color: '#ff8fb1' },
  { id: 'info', name: 'Informatique', short: 'Info', color: '#b79cff' },
  { id: 'si', name: 'Sciences de l’ingénieur', short: 'SI', color: '#ffc46b' },
  { id: 'francais', name: 'Français – philo', short: 'Français', color: '#f4a3a3' },
];

export const chapterKey = (subjectId, num) => `${subjectId}:${num}`;
export const exerciseId = (subjectId, chapter, num) => `${subjectId}:${chapter}:${num}`;

/** Difficulté ramenée sur 5 (les fiches de physique notent sur 3 : ●○○). */
export function diff5(ex) {
  if (!ex || ex.stars == null) return null;
  const scale = ex.scale || 5;
  return scale === 5 ? ex.stars : Math.max(1, Math.min(5, Math.round((ex.stars * 5) / scale)));
}

/** « Chapitre 3 » ou « E1 » selon la façon dont la fiche numérote ses chapitres. */
export function chapterLabel(num, short = false) {
  if (num == null || num === 0) return short ? '?' : 'Chapitre ?';
  if (typeof num === 'number' || /^\d+$/.test(num)) return short ? String(num) : `Chapitre ${num}`;
  return String(num);
}

/** Tri naturel des chapitres : 1 < 2 < 10, E1 < E2 < E10 < O1. */
export function cmpChapter(a, b) {
  const sa = String(a), sb = String(b);
  const na = /^\d+$/.test(sa), nb = /^\d+$/.test(sb);
  if (na !== nb) return na ? -1 : 1;
  return sa.localeCompare(sb, 'fr', { numeric: true });
}

export const cardId = (subjectId, chapter, num) => `card:${subjectId}:${chapter}:${num}`;

function cmpNum(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? -1) - (pb[i] ?? -1);
    if (d) return d;
  }
  return 0;
}

export function buildLibrary(docs) {
  const chapters = new Map();
  const exercises = new Map();
  const cards = new Map();
  const getChapter = (subjectId, num) => {
    const key = chapterKey(subjectId, num);
    if (!chapters.has(key)) chapters.set(key, { key, subjectId, num, title: null, docs: [], exercises: [], cards: [], outlines: [] });
    return chapters.get(key);
  };
  for (const doc of [...docs].sort((a, b) => a.addedAt - b.addedAt)) {
    if (!doc.parsed) continue;
    const { items, chapter, chapterTitle } = doc.parsed;
    const chapNums = new Set(items.map((i) => i.chapter ?? chapter ?? 0));
    if (!chapNums.size) chapNums.add(chapter ?? 0);
    for (const n of chapNums) {
      const ch = getChapter(doc.subjectId, n);
      if (!ch.docs.includes(doc)) ch.docs.push(doc);
      if (doc.parsed.outline?.length && !ch.outlines.some((o) => o.docId === doc.id)) ch.outlines.push({ docId: doc.id, outline: doc.parsed.outline });
      if (chapterTitle && (!ch.title || doc.kind === 'td' || (doc.kind === 'cours' && !ch.docs.some((d) => d.kind === 'td')))) ch.title = chapterTitle;
    }
    for (const it of items) {
      if (it.role === 'card') {
        const chNum = it.chapter ?? chapter ?? 0;
        const id = cardId(doc.subjectId, chNum, it.num);
        if (cards.has(id)) continue;
        const card = {
          id, auto: true, subjectId: doc.subjectId, chapterKey: chapterKey(doc.subjectId, chNum), chapter: chNum,
          label: it.label, title: it.title, context: it.context, snippet: it.snippet || null, lines: it.lines || null, at: it.at ?? null, part: { docId: doc.id, segments: it.segments }, order: it.order,
        };
        cards.set(id, card);
        getChapter(doc.subjectId, chNum).cards.push(card);
        continue;
      }
      const chNum = it.chapter ?? chapter ?? 0;
      const id = exerciseId(doc.subjectId, chNum, it.num);
      let ex = exercises.get(id);
      if (!ex) {
        ex = { id, subjectId: doc.subjectId, chapterKey: chapterKey(doc.subjectId, chNum), chapter: chNum, num: it.num, stars: null, section: null, title: null, statement: null, hint: null, correction: null, order: 0 };
        exercises.set(id, ex);
        getChapter(doc.subjectId, chNum).exercises.push(ex);
      }
      const part = { docId: doc.id, segments: it.segments };
      if (it.role === 'statement') {
        ex.statement = part;
        ex.stars = it.stars ?? ex.stars;
        ex.scale = it.scale ?? ex.scale ?? (ex.stars != null ? 5 : null);
        ex.title = it.title ?? ex.title;
        ex.section = it.section ?? ex.section;
        ex.order = it.order;
      } else if (it.role === 'hint') ex.hint = part;
      else if (it.role === 'correction') {
        ex.correction = part;
        ex.title = it.title ?? ex.title;
        if (!ex.section) ex.section = it.section;
      }
    }
  }
  for (const ch of chapters.values()) {
    ch.exercises.sort((a, b) => cmpNum(a.num, b.num));
    ch.cards.sort((a, b) => a.order - b.order);
    ch.label = chapterLabel(ch.num);
    ch.short = chapterLabel(ch.num, true);
  }
  const list = [...chapters.values()].sort((a, b) => a.subjectId.localeCompare(b.subjectId) || cmpChapter(a.num, b.num));
  return { chapters: list, chapterMap: chapters, exercises, cards };
}
