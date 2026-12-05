// Assemble les documents importés en chapitres et exercices.
// Un exercice = énoncé (TD) + indication (TD ou fiche à part) + correction (corrigé),
// reliés par leur numéro (ex. « 3.17 ») à l'intérieur d'une matière.

export const DEFAULT_SUBJECTS = [
  { id: 'maths', name: 'Mathématiques', short: 'Maths', color: '#ff8a65' },
];

export const SUBJECT_PRESETS = [
  { id: 'physique', name: 'Physique', short: 'Physique', color: '#7cc8ff' },
  { id: 'chimie', name: 'Chimie', short: 'Chimie', color: '#8fd6b4' },
  { id: 'anglais', name: 'Anglais', short: 'Anglais', color: '#ff8fb1' },
  { id: 'info', name: 'Informatique', short: 'Info', color: '#b79cff' },
  { id: 'si', name: 'Sciences de l’ingénieur', short: 'SI', color: '#ffc46b' },
  { id: 'francais', name: 'Français – philo', short: 'Français', color: '#f4a3a3' },
];

export const chapterKey = (subjectId, num) => `${subjectId}:${num}`;
export const exerciseId = (subjectId, chapter, num) => `${subjectId}:${chapter}:${num}`;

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
  const getChapter = (subjectId, num) => {
    const key = chapterKey(subjectId, num);
    if (!chapters.has(key)) chapters.set(key, { key, subjectId, num, title: null, docs: [], exercises: [] });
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
      if (chapterTitle && (!ch.title || doc.kind === 'td')) ch.title = chapterTitle;
    }
    for (const it of items) {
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
  for (const ch of chapters.values()) ch.exercises.sort((a, b) => cmpNum(a.num, b.num));
  const list = [...chapters.values()].sort((a, b) => a.subjectId.localeCompare(b.subjectId) || a.num - b.num);
  return { chapters: list, chapterMap: chapters, exercises };
}
