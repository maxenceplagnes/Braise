// QCM des chapitres importés par l'élève (ceux qui n'ont pas de QCM intégré) : questions tirées
// des encadrés de son cours (définitions à compléter, nom d'un résultat, propriété à compléter),
// de la banque de questions de physique-chimie, et, s'il l'a demandé, d'un sujet écrit par Gemini
// à partir du texte du cours. Tout est fait sur l'appareil.
import { tidy, okText, matchTopics } from './courseQuestion.js';
import { QCM_CHAPTERS, courseRaw, calcRaw } from './qcm.js';
import { shuffle, toChoices } from './gammes.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/** Texte lisible (assez long), sinon null. */
const clean = (x, max = 230) => {
  if (!x) return null;
  let t = x.trim().replace(/[\s,;:]+$/, '');
  if (t.length > max) t = `${t.slice(0, max).replace(/\s+\S*$/, '')}…`;
  return okText(t.length > 170 ? t.slice(0, 170) : t) && !LOSSY.test(t) ? t : null;
};
// signes d'une formule abîmée par l'extraction du PDF (exposant ou barre perdus : « |z|e . », « zz », « e = e »)
const LOSSY = /\b([a-z])\1\b|√\s|\be\s*[.,]|\be$|(?:^|\s)[a-z] [a-z](?=\s)|\b(\w+) = \2\b|^Alors\b|=\s*[−-]\s*(?:et|,|$)/;
const dot = (t) => (/[.…!?]$/.test(t) ? t : `${t}.`);

// Mots qui vont ensemble : les mauvaises réponses d'une propriété à compléter.
const SIBLINGS = [
  ['injective', 'surjective', 'bijective', 'constante'],
  ['injectives', 'surjectives', 'bijectives', 'constantes'],
  ['croissante', 'décroissante', 'constante', 'monotone', 'bornée'],
  ['paire', 'impaire', 'périodique', 'bornée'],
  ['continue', 'dérivable', 'bornée', 'monotone', 'intégrable'],
  ['convergente', 'divergente', 'bornée', 'monotone', 'stationnaire'],
  ['majorée', 'minorée', 'bornée', 'monotone'],
  ['finie', 'infinie', 'dénombrable', 'vide'],
  ['fini', 'infini', 'dénombrable', 'vide'],
  ['commutatif', 'associatif', 'abélien', 'cyclique', 'fini'],
  ['commutative', 'associative', 'distributive', 'idempotente'],
  ['réel', 'imaginaire pur', 'nul', 'de module 1'],
  ['vraie', 'fausse', 'indécidable', 'équivalente à sa réciproque'],
  ['unique', 'nul', 'non nul', 'inversible'],
  ['un groupe', 'un anneau', 'un corps', 'un espace vectoriel'],
  ['un sous-groupe', 'un sous-anneau', 'un sous-corps', 'un sous-espace vectoriel'],
  ['linéaire', 'affine', 'constante', 'polynomiale'],
  ['positive', 'négative', 'nulle', 'strictement positive'],
  ['stable', 'instable', 'périodique', 'divergente'],
  ['conservative', 'dissipative', 'motrice', 'nulle'],
];
const siblingsOf = (w) => SIBLINGS.find((g) => g.includes(w));

/** Les questions qu'on peut tirer d'un chapitre importé. */
export function autoBank(ch, lib, extra = []) {
  const cards = (ch.cards || []).filter((c) => c.auto && c.snippet);
  const out = [];
  // -------- 1. définitions : « On dit que f est … lorsque … », « On appelle … le … »
  const defs = [];
  for (const c of cards) {
    if (!/^d[ée]finition/i.test(c.label || '')) continue;
    const t = tidy(c.snippet);
    const hyp = (t.match(/^((?:Soit|Soient|On suppose)[^.]{2,120}\.)\s/) || [])[1] || '';
    let m = t.match(/On dit que (.{1,50}?) (est|sont) ((?:un |une |des )?[^,;:]{2,45}?)(?: \(ou [^)]*\)| ou (?:un|une|des) [^,;:]{2,30}?)?,? (lorsque|si|quand|lorsqu['’]il|lorsqu['’]elle)\b\s*:?\s*(.*)$/);
    if (m) {
      const body = clean(m[5], 200);
      const term = m[3].replace(/\s+et (?:on )?(?:le |la )?not.*$/, '').trim();
      if (body && okText(m[1]) && okText(term)) defs.push({ c, term, q: `${hyp ? `${hyp} ` : ''}On dit que ${m[1]} ${m[2]} … ${m[4]} ${body}` });
      continue;
    }
    m = t.match(/On appelle (.{2,50}?) ((?:le|la|les|l['’]|un|une|tout|toute) .*)$/);
    if (m) {
      const body = clean(m[2].split(/\s*[;]|\.\s/)[0], 160);
      if (body && okText(m[1])) defs.push({ c, term: m[1].trim(), q: `${hyp ? `${hyp} ` : ''}On appelle … ${dot(body)}` });
    }
  }
  const termPool = (self) => defs.map((d) => d.term).filter((x) => norm(x) !== norm(self));
  for (const d of defs) {
    const sib = siblingsOf(d.term) || [];
    const w = [...new Set([...shuffle(termPool(d.term)), ...sib, ...extra.filter((x) => x.kind === 'term').map((x) => x.text)])].filter((x) => norm(x) !== norm(d.term) && !norm(d.q).includes(norm(x)));
    if (w.length < 3) continue;
    out.push({ q: `Quel mot complète la définition ? « ${d.q} »`, a: d.term, w: w.slice(0, 6), x: `Définition du cours : c’est la définition de « ${d.term} »${d.c.context ? ` (partie « ${d.c.context.split(' › ').pop()} »)` : ''}.`, kind: 'cours', src: d.c.id });
  }
  // -------- 2. résultats nommés : « Comment s'appelle ce résultat ? »
  const named = cards.filter((c) => /^(th[ée]or[èe]me|proposition|propri[ée]t[ée]|corollaire|lemme|loi|relation|formule|principe)/i.test(c.label || '') && c.title && !/^(admis|à savoir|a savoir|exemple|remarque|rappel|méthode|exercice)/i.test(c.title.trim()));
  const titles = [...new Set([...named.map((c) => c.title.trim()), ...extra.filter((x) => x.kind === 'title').map((x) => x.text)])];
  for (const c of named) {
    const key = norm(c.title).split(/[^a-z]+/).filter((w) => w.length >= 5).map((w) => w.slice(0, 6));
    // on retire les phrases qui donnent le nom
    const sents = tidy(c.snippet).replace(/\.\s+/g, '.\n').split('\n').filter((s) => !key.some((k) => norm(s).includes(k)));
    const st = clean(sents.join(' '), 220);
    const w = titles.filter((x) => norm(x) !== norm(c.title));
    if (!st || st.length < 25 || w.length < 3) continue;
    out.push({ q: `Comment s’appelle ce résultat du cours ? « ${st} »`, a: c.title.trim(), w: shuffle(w).slice(0, 6), x: `C’est ${/^[aeiouyéè]/i.test(c.title) ? 'l’' : ''}« ${c.title.trim()} » (${c.label}).`, kind: 'cours', src: c.id });
  }
  // -------- 3. propriété à compléter : « Alors, g ◦ f est … »
  for (const c of cards) {
    if (/^d[ée]finition/i.test(c.label || '')) continue;
    const t = tidy(c.snippet);
    const m = t.match(/^(.{12,180}?\b(?:est|sont|soit|reste)) ((?:un |une )?[a-zàâçéèêëîïôûùüÿ-]+(?: pur)?)(?=[\s.,;]|$)(.*)$/);
    if (!m) continue;
    const ans = m[2].trim(), sib = siblingsOf(ans);
    const pre = clean(m[1], 200);
    if (!sib || !pre) continue;
    // la fin de la phrase précise ce qu'on demande (« f est … si et seulement si… »)
    const rest = clean((m[3].match(/^[^.;▶]*/) || [''])[0], 140) || '';
    out.push({ q: `Complète : « ${pre} …${rest ? ` ${rest}` : ''} »`, a: ans, w: sib.filter((x) => x !== ans), x: `D’après le cours (${c.label}) : « ${pre} ${ans}${rest ? ` ${rest}` : ''} ».`, kind: 'cours', src: c.id });
  }
  // -------- 4. physique-chimie : banque de questions des thèmes du chapitre
  if (ch.subjectId !== 'maths') {
    for (const topic of matchTopics({ chapters: [ch], cards, subject: ch.subjectId })) {
      const answers = topic.qs.map(([, a]) => a);
      for (const [q, a] of topic.qs) {
        const w = answers.filter((x) => x !== a && x.length < 260);
        if (a.length > 260 || w.length < 3) continue;
        out.push({ q, a, w: shuffle(w).slice(0, 5), x: '', kind: 'cours', bank: true });
      }
    }
  }
  return out;
}

/** Sujet écrit par Gemini pour ce chapitre (gardé et synchronisé), au format [q, a, w, x]. */
const aiRaws = (key, kv) => ((kv.qcmAi || []).find((x) => x.id === key && !x.deleted)?.qs || []).map((q) => ({ ...q, kind: 'cours', ai: true }));

/**
 * Chapitres importés sans QCM intégré, avec assez de questions pour un sujet. Les chapitres
 * de maths 1 à 7 ont déjà le QCM intégré.
 */
export function autoQcmChapters(s, onlyKey = null) {
  const lib = s.library;
  const builtin = new Set(QCM_CHAPTERS.map((c) => c.n));
  const out = [];
  for (const ch of onlyKey ? [lib.chapterMap.get(onlyKey)].filter(Boolean) : lib.chapters) {
    if (ch.num == null || ch.num === 0 || ch.num === '0' || !['maths', 'physique', 'chimie', 'si', 'info'].includes(ch.subjectId)) continue;
    if (ch.subjectId === 'maths' && builtin.has(Number(ch.num))) continue;
    if (!ch.docs.length && !(s.kv.qcmAi || []).some((x) => x.id === ch.key && !x.deleted)) continue;
    const local = autoBank(ch, lib).length, ai = aiRaws(ch.key, s.kv).length;
    const subj = s.kv.subjects.find((x) => x.id === ch.subjectId);
    out.push({
      id: `a:${ch.key}`, key: ch.key, n: ch.num, subjectId: ch.subjectId, auto: true,
      label: ch.label, title: ch.title, name: ch.title || ch.label, short: ch.title ? (ch.title.length > 24 ? `${ch.title.slice(0, 22)}…` : ch.title) : ch.label,
      icon: ch.subjectId === 'maths' ? '✎' : '⚛', subject: subj?.name || ch.subjectId, count: local + ai, local, ai,
    });
  }
  return out;
}

export const MIN_AUTO = 4;

/** Sujet de QCM pour un chapitre importé : ses questions, puis des rappels des chapitres intégrés (maths). */
export function buildAutoQcm(chKey, s, { n = 10, rappels = true } = {}) {
  const ch = s.library.chapterMap.get(chKey);
  if (!ch) return [];
  // mauvaises réponses de secours : termes et noms des autres chapitres de la matière
  const extra = [];
  for (const o of s.library.chapters) {
    if (o.subjectId !== ch.subjectId || o.key === ch.key) continue;
    for (const d of autoBank(o, s.library)) if (/^Quel mot/.test(d.q)) extra.push({ kind: 'term', text: d.a }); else if (/^Comment s’appelle/.test(d.q)) extra.push({ kind: 'title', text: d.a });
  }
  const pool = shuffle([...aiRaws(chKey, s.kv), ...autoBank(ch, s.library, extra)]);
  // Gemini d'abord (questions plus variées), puis le reste ; une question par encadré au plus
  pool.sort((a, b) => (b.ai ? 1 : 0) - (a.ai ? 1 : 0));
  const prev = ch.subjectId === 'maths' ? QCM_CHAPTERS.filter((c) => c.n < Number(ch.num)).map((c) => c.id) : [];
  const nr = rappels && prev.length ? Math.round(n * 0.3) : 0;
  const out = [], seenQ = new Set(), seenSrc = new Set();
  for (const raw of pool) {
    if (out.length >= n - nr) break;
    if (raw.src && seenSrc.has(raw.src)) continue;
    const q = toChoices(raw);
    if (!q || seenQ.has(q.q)) continue;
    seenQ.add(q.q); if (raw.src) seenSrc.add(raw.src);
    out.push({ ...q, ch: `a:${chKey}`, kind: 'cours' });
  }
  for (let i = 0; i < nr; i++) {
    const c = pick(prev);
    for (let t = 0; t < 20; t++) {
      const raw = Math.random() < 0.5 ? courseRaw(c) : calcRaw(c);
      const q = raw && toChoices(raw);
      if (!q || seenQ.has(q.q) || q.choices.some((x) => !x || /undefined|NaN/.test(x))) continue;
      seenQ.add(q.q); out.push({ ...q, ch: c, kind: raw.kind }); break;
    }
  }
  return out;
}

/** Le chapitre importé d'un identifiant « a:<clé> », ou null. */
export const autoQcmChapter = (id, s) => (typeof id === 'string' && id.startsWith('a:') ? autoQcmChapters(s, id.slice(2))[0] || null : null);
