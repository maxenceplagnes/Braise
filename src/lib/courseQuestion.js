// Transforme un encadré du cours (« On retiendra », « Théorème 3.3 »,
// « Relation de conjugaison de Descartes »…) en une question précise, et
// choisit des questions de cours dans la banque intégrée (physique-chimie).
import { SCI_TOPICS } from '../data/questions-sci.js';

export const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ');
const lowerFirst = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);

/** Intertitre lisible : sans numérotation (« b. », « II. », « 2) »), sans majuscules criardes. */
export function cleanHeading(t) {
  let s = String(t || '').replace(/^\s*(?:[IVX]{1,4}|\d{1,2}(?:\.\d+)*|[a-hA-H])\s*[.)/-]\s*/, '').replace(/\s+/g, ' ').trim();
  const letters = s.replace(/[^A-Za-zÀ-ÿ]/g, '');
  if (letters.length > 3 && letters === letters.toUpperCase()) s = s[0] + s.slice(1).toLowerCase();
  return s;
}

/** Intertitre le plus précis d'une carte (dernier niveau du fil « A › B › C »). */
const topicOf = (card) => cleanHeading((card.context || '').split(' › ').pop());

/** Début de l'encadré, en indice (seulement si le texte est propre). */
function startOf(snippet) {
  const t = String(snippet || '').replace(/\s+/g, ' ').replace(/^(que|qu['’])\s*/i, '').trim();
  if (t.length < 25 || /[…]{1}|\.{4,}|[\u{1D400}-\u{1D7FF}]/u.test(t) || /\s-?\d\s-?\d\b/.test(t)) return null;
  const words = t.split(' ').slice(0, 9).join(' ');
  return `${words}…`;
}

const GENERIC = /^(on retiendra|a retenir|retenir|remarque|rq|methode|exemple)/;

/**
 * Question précise pour une carte du cours.
 * @returns {{ q: string, hint: string|null, generic: boolean }}
 */
export function courseQuestion(card) {
  if (!card.auto || card.front) return { q: card.front || '', hint: null, generic: false, math: true };
  const label = String(card.label || '').trim();
  const l = norm(label);
  const title = card.title ? String(card.title).trim() : '';
  const topic = topicOf(card);
  const about = topic ? ` (partie « ${topic} »)` : '';
  const hint = startOf(card.snippet);

  if (/^definitions?\b/.test(l)) {
    return title
      ? { q: `Donne la définition : ${lowerFirst(title)}.`, hint: topic ? `Partie « ${topic} »` : hint, generic: false }
      : { q: topic ? `Donne la définition vue dans la partie « ${topic} » (${label}).` : `Donne la ${lowerFirst(label)} du cours.`, hint, generic: false };
  }
  const kind = l.match(/^(theoreme|proposition|propriete|corollaire|lemme)/);
  if (kind) {
    const art = { theoreme: 'le théorème', proposition: 'la proposition', propriete: 'la propriété', corollaire: 'le corollaire', lemme: 'le lemme' }[kind[1]];
    if (title && !/^admis/i.test(title)) return { q: `Énonce ${art} : ${lowerFirst(title)}.`, hint: topic ? `Partie « ${topic} »` : hint, generic: false };
    if (/^\S+\s+(de|du|des|d['’])\s/i.test(label)) return { q: `Énonce ${art.split(' ')[0]} ${lowerFirst(label)}.`, hint: topic ? `Partie « ${topic} »` : hint, generic: false };
    return { q: topic ? `Énonce ${art} du cours sur ${lowerFirst(topic)} (${label}).` : `Énonce ${art} ${label.replace(/^\S+\s*/, '')} du cours.`, hint, generic: false };
  }
  // loi, relation, formule nommée : « Relation de conjugaison de Descartes »
  const named = l.match(/^(lois?|relations?|formules?|principe|theoreme de|modele)\b/);
  if (named && label.split(/\s+/).length >= 3) {
    const plural = /s$/.test(named[1]);
    let q = `Énonce ${plural ? 'les' : /^(principe|modele|theoreme)/.test(named[1]) ? 'le' : 'la'} ${lowerFirst(label)}`;
    if (title) q += ` et ${/^(relations|lois|formules)/.test(norm(title)) ? 'les' : 'la'} ${lowerFirst(title)}`;
    return { q: `${q}, en précisant les notations et les conventions (schéma si besoin).`, hint: null, generic: false };
  }
  // encadré générique (« On retiendra », « À retenir »…) : question de la banque la plus proche
  const fromBank = card.subjectId !== 'maths' ? closestBankQuestion(topic, card.snippet) : null;
  if (fromBank) return { q: fromBank.q, hint: null, generic: false, answer: fromBank.a, math: true };
  if (topic) {
    if (topic.includes('?')) {
      const [question, rest] = topic.split('?');
      return { q: `${question.trim()} ?${rest?.trim() ? ` Définis aussi : ${lowerFirst(rest.trim())}.` : ''}`, hint, generic: true };
    }
    const hasNum = /[=≈]|\d/.test(card.snippet || '');
    return {
      q: hasNum
        ? `${topic} : donne le résultat du cours à retenir, avec la relation et l'ordre de grandeur.`
        : `${topic} : quel est le résultat du cours à retenir ? Énonce-le précisément.`,
      hint, generic: true,
    };
  }
  return { q: `${label}${about} : énonce le résultat encadré du cours.`, hint, generic: true };
}

// ------------------------------------------------------- banque intégrée
const esc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Mot-clé présent en début de mot (et mot entier pour les sigles courts : « ph », « pile »). */
const hasWord = (text, k) => new RegExp(`(^|[^a-z])${esc(k)}${k.length <= 4 ? '(?![a-z])' : ''}`).test(text);
/** Thèmes de la banque qui correspondent à un ensemble de chapitres (titres, intertitres) et à un programme. */
export function matchTopics({ chapters = [], cards = [], prog = null, subject = 'physique' }) {
  // titres (chapitres, programme) : indice fort ; intertitres des encadrés : indice faible
  const strong = ` ${norm([...chapters.map((ch) => ch.title || ''), prog?.title || '', ...(prog?.programme || [])].join(' \n '))} `;
  const weak = ` ${norm(cards.map((c) => `${c.context || ''} ${c.label || ''}`).join(' \n '))} `;
  if (subject === 'maths' || !(strong + weak).trim()) return [];
  const pts = (k) => (k.includes(' ') ? 2 : 1);
  return SCI_TOPICS
    .map((t) => ({ t, score: t.kw.reduce((a, k) => a + (hasWord(strong, norm(k)) ? 2 * pts(k) : hasWord(weak, norm(k)) ? pts(k) : 0), 0) }))
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.t);
}

/** « Programme » virtuel regroupant les questions des thèmes trouvés (pour le suivi des questions sues). */
export function bankProgramme(topics, subject = 'physique') {
  if (!topics.length) return null;
  return {
    id: `qbank:${subject}`, subject, title: topics.map((t) => t.name).join(' · '), virtual: true,
    demos: topics.flatMap((t) => t.qs.map(([q, a], i) => ({ id: `${t.id}:${i + 1}`, title: q, statement: q, answer: a, topic: t.name }))),
  };
}

// ------------------------------------------- question de la banque la plus proche
const STOP = new Set('dans pour avec sans cette celle celui ceux sont etre avoir plus moins entre leur leurs quel quelle quels quelles donne definis enonce explique comment pourquoi quand dont tout tous toute toutes alors ainsi elle elles lors sous suivant partie cours cas retenir retiendra'.split(' '));
const words = (t) => norm(t).replace(/[^a-z0-9\s-]/g, ' ').split(/[\s-]+/).filter((w) => w.length >= 4 && !STOP.has(w)).map((w) => w.replace(/(es|s|x)$/, ''));
let bankIndex = null;
function closestBankQuestion(topic, snippet) {
  if (!topic && !snippet) return null;
  if (!bankIndex) bankIndex = SCI_TOPICS.flatMap((t) => t.qs.map(([q, a]) => ({ q, a, wq: new Set(words(q)), wa: new Set(words(a)) })));
  const wt = [...new Set(words(topic))], ws = [...new Set(words(String(snippet || '').slice(0, 300)))];
  let best = null, bestScore = 0;
  for (const it of bankIndex) {
    let sc = 0, headHit = 0;
    for (const w of wt) { if (it.wq.has(w)) { sc += 3; headHit++; } else if (it.wa.has(w)) sc += 1; }
    for (const w of ws) { if (it.wq.has(w)) sc += 1; else if (it.wa.has(w)) sc += 0.5; }
    if (headHit && sc > bestScore) { bestScore = sc; best = it; }
  }
  return bestScore >= 5 ? best : null;
}
