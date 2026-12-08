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
  return okText(words) ? `${words}…` : null;
}

const GENERIC = /^(on retiendra|a retenir|retenir|remarque|rq|methode|exemple)/;

// ------------------------------------------- question tirée du contenu de l'encadré
// Les élèves ne connaissent pas les numéros (« Définition 3.12 ») : on lit l'encadré
// pour poser une vraie question (« Quand dit-on que (G, ⋆) est un groupe ? »).
const SUP = { 2: '²', 3: '³', 4: '⁴', n: 'ⁿ' };
/** Texte de l'encadré, débarrassé des défauts d'extraction les plus courants. */
export function tidy(snippet) {
  let t = String(snippet || '').replace(/\s+/g, ' ').trim()
    .replace(/⇐⇒/g, '⇔').replace(/=⇒/g, '⇒').replace(/⇐=/g, '⇐').replace(/7−→|7→/g, '↦').replace(/−→/g, '→').replace(/\b6=/g, '≠').replace(/ 6= /g, ' ≠ ')
    .replace(/([A-Z]) \[X\]/g, '$1[X]').replace(/(?:^|(?<=[\s:]))([a-zθ]{1,3}) e :=/g, 'e^($1) :=');
  // exposant détaché en tête (« 2 Soit (z, w) ∈ C » ← « (z, w) ∈ C² »)
  const lead = t.match(/^([234n])\s+(?=(Soi|On |Pour |Si |L|U|Il ))/);
  if (lead) { t = t.slice(2); t = t.replace(/∈ ([A-Z])(?=[\s,.;])/, `∈ $1${SUP[lead[1]]}`); }
  // débris en tête : exposants, flèches de vecteurs (« ∗ 2 Soit… », « −→ −→ Soient… », « 1 z 1 Supposons… »)
  t = t.replace(/^∗\s+/, '').replace(/^(?:(?:[a-zθ0-9+−∗′*]{1,4}|ème|→)\s+){1,5}(?=[A-ZÀ-Ý▶•]|L['’])/, '');
  // parenthèse ouvrante perdue (« Un, ×) est un groupe » ← « (Un, ×) »)
  const c = t.indexOf(')'), o = t.indexOf('(');
  if (c >= 0 && (o < 0 || c < o) && c < 20) t = `(${t}`;
  return t;
}
const balanced = (x) => (x.match(/\(/g) || []).length === (x.match(/\)/g) || []).length && (x.match(/\[/g) || []).length === (x.match(/\]/g) || []).length;
/** Morceau de texte présentable (pas de débris de formules mal extraites). */
export const okText = (x) => !!x && x.length >= 3 && x.length <= 170 && balanced(x)
  && !/[′∣∑∏∫\u0300-\u036f]|\)\s[|(]|\s\d\s\d\b|[\u{1D400}-\u{1D7FF}]|^\W*[=⩽⩾<>⇔⇒]|(?:^|\s)[a-z] [A-Z](?=[\s,])|(?:^|\s)(\S{1,2}) \1(?:\s|$)/u.test(x) && /[A-Za-zÀ-ÿ]/.test(x);
// hypothèses en tête de l'encadré (une ou plusieurs phrases : « Soit… On suppose que… »)
const HYP1 = /^((?:Soit|Soient|On suppose|Supposons|On considère|Considérons)\b[^.]{2,150}?\.)\s*/;
const HYP = { [Symbol.match]: (t) => {
  let m = t.match(HYP1);
  if (!m) return null;
  let all = m[1], used = m[0];
  while ((m = t.slice(used.length).match(HYP1)) && all.length + m[1].length < 220) { all += ` ${m[1]}`; used += m[0]; }
  const out = [used, all.replace(/\s+\./g, '.')];
  return out;
} };
const art = (term) => {
  const t = term.trim();
  if (/^(l[ea]s?|l['’]|un|une|des|du)\s?/i.test(t)) return t;
  return /^[aeiouyhéèêâ]/i.test(t) ? `l’${t}` : /s$/.test(t.split(' ')[0]) ? `les ${t}` : `la ${t}`;
};

/** Définition : « Quand dit-on que… ? », « Qu’appelle-t-on… ? », « Qu’est-ce qu’une… ? ». */
export function definitionFromText(snippet) {
  const t = tidy(snippet);
  const hm = t.match(HYP);
  const hyp = hm && okText(hm[1]) ? `${hm[1]} ` : '';
  const said = [...t.matchAll(/On dit que (.{2,90}?)\s*(?:,\s*)?(?:lorsque|lorsqu['’]|si |quand |s['’]il|s['’]ils)/g)].map((m) => m[1].trim()).filter(okText);
  if (said.length) {
    const subj = [...new Set(said.map((x) => x.replace(/\s+et (?:on )?(?:le |la |les |l['’])?not.*$/, '')))].slice(0, 3);
    return `${hyp}Quand dit-on que ${subj.join(' ; que ')}${said.length > 3 ? '…' : ''} ?`;
  }
  let m = t.match(/On appelle (.{2,60}?)\s+(?:le|la|les|l['’]|un|une|tout|toute|tous)\b/);
  if (m && okText(m[1])) return `${hyp}Qu’appelle-t-on ${m[1]} ?`;
  m = t.match(/On l['’]appelle (.{3,50}?)(?:\s+et\b|[.,;]|$)/);
  if (m && okText(m[1])) return `Qu’appelle-t-on ${m[1]} ?`;
  m = t.match(/(?:on pose|On pose|On note)\s*:?\s*(\S(?:.{0,14}?\S)?)\s*:=/);
  if (m && (okText(m[1]) || m[1].length <= 2 || /^e\^\(/.test(m[1]))) {
    const pre = t.slice(0, m.index).replace(/[\s,]+$/, '');
    return `${pre && okText(pre) ? `${pre}, c` : hyp ? `${hyp}C` : 'C'}omment définit-on ${m[1]} ?`;
  }
  m = t.match(/On définit (l[ea]s? |l['’]|un |une )(.{2,60}?)\s+(?:comme|par|en)\b/);
  if (m && okText(m[2])) return `${hyp}Comment définit-on ${m[1]}${m[2]} ?`;
  m = t.match(/^(Un|Une) (.{3,60}?) (?:est|sont) (?:un|une|le|la|l['’]|des)\b/);
  if (m && okText(m[2])) return `${hyp}Qu’est-ce ${m[1] === 'Une' ? 'qu’une' : 'qu’un'} ${m[2]} ?`;
  m = t.match(/^(L['’]|Le |La |Les )(.{3,70}?) (?:est|sont) noté(?:e|s|es)? /);
  if (m && okText(m[2])) return `${hyp}Comment note-t-on (et appelle-t-on) ${m[1].toLowerCase()}${m[2]} ?`;
  return null;
}

const RELS = [' ⇔ ', ' ⇒ ', ' si et seulement si ', ' = ', ' ⩽ ', ' ⩾ ', ' < ', ' > ', ' ≠ ', ' est ', ' sont ', ' tel que ', ' telle que ', ' tels que ', ' admet ', ' vérifie ', ' existe '];
/** « A = B » → « A = … » : coupe à la première relation qui laisse un début lisible. */
function cloze(sentence) {
  const x = sentence.replace(/^(?:[▶•▷◮-]\s*)+/, '').replace(/^(?:on a|on a :|:)\s*/i, '').trim();
  let best = null;
  for (const r of RELS) {
    const i = x.indexOf(r);
    if (i < 0) continue;
    const left = x.slice(0, i).trim();
    if (left.length >= 3 && okText(left) && (best == null || i < best.i)) best = { i, out: `${left}${r.trimEnd()} …` };
  }
  return best?.out || null;
}

/** Proposition, théorème : ce qu'elle nomme (« les lois de Morgan »), ou son début à compléter. */
export function statementFromText(snippet) {
  const t = tidy(snippet);
  const bullets = (t.match(/[▶•]/g) || []).length;
  // points nommés : « • les lois de Morgan : … », « ▶ Formules d’Euler : … »
  const named = [...t.matchAll(/[▶•]\s*((?:(?:le|la|les|l['’])\s?)?[A-Za-zÀ-ÿ’'][A-Za-zÀ-ÿ’' -]{3,48}?)\s*:/g)].map((m) => m[1].trim()).filter((n) => okText(n) && !/^(on a|alors)$/i.test(n));
  if (named.length) {
    const names = [...new Set(named)].slice(0, 3).map((n) => art(n[0].toLowerCase() + n.slice(1)));
    const more = bullets > named.length ? ' (et les autres points de l’encadré)' : '';
    return `Énonce ${names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}` : names[0]}${more}.`;
  }
  const more = bullets >= 2 ? ` (${bullets} points)` : '';
  const hm = t.match(HYP);
  if (hm && okText(hm[1])) {
    const rest = t.slice(hm[0].length).replace(/^Alors\s*[,:]?\s*/i, '');
    const first = rest.split(/\s*(?:;|(?<!\b(?:resp|i\.e|cf|ex|etc))\.\s|[▶•])\s*/).filter((x) => x.replace(/[▶•:\s]/g, '').length > 2)[0] || '';
    let c = cloze(first);
    if (c) c = c.replace(/^([A-ZÀ-Ý])(?=[a-zà-ÿ]{2,}[\s,]|['’])/, (x) => x.toLowerCase());
    return `Complète : « ${hm[1]} Alors${c ? `, ${c}` : ' …'} »${more}`;
  }
  const first = t.replace(/^[▶•]\s*/, '').split(/(?<!\b(?:resp|i\.e|cf|ex|etc))\.\s|;\s|\s[▶•]\s/)[0];
  const c = cloze(first);
  if (c) return `Complète : « ${c} »${more}`;
  return null;
}

/** Petit titre de la carte, sans numéro (« Définition · Groupes ») : personne ne connaît les numéros par cœur. */
export function courseEyebrow(card) {
  const topic = topicOf(card);
  const label = String(card.label || '').trim();
  if (/retiendra|retenir/i.test(label)) return topic || label;
  const kind = label.replace(/\s*\d+(?:[.,]\d+)*\s*$/, '');
  return topic && kind !== label ? `${kind} · ${topic}` : label;
}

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
    const fromText = card.subjectId === 'maths' || !topic ? definitionFromText(card.snippet) : null;
    if (fromText) return { q: fromText, hint: null, generic: false, math: true };
    return title
      ? { q: `Donne la définition : ${lowerFirst(title)}.`, hint: topic ? `Partie « ${topic} »` : hint, generic: false }
      : { q: topic ? `Donne la définition vue dans la partie « ${topic} »${hint ? ` qui commence par « ${hint} »` : ''}.` : `Donne la ${lowerFirst(label)} du cours.`, hint: null, generic: !hint };
  }
  const kind = l.match(/^(theoreme|proposition|propriete|corollaire|lemme)/);
  if (kind) {
    const art = { theoreme: 'le théorème', proposition: 'la proposition', propriete: 'la propriété', corollaire: 'le corollaire', lemme: 'le lemme' }[kind[1]];
    if (title && !/^admis/i.test(title)) return { q: `Énonce ${art} : ${lowerFirst(title)}.`, hint: topic ? `Partie « ${topic} »` : hint, generic: false };
    if (/^\S+\s+(de|du|des|d['’])\s/i.test(label)) return { q: `Énonce ${art.split(' ')[0]} ${lowerFirst(label)}.`, hint: topic ? `Partie « ${topic} »` : hint, generic: false };
    const fromText = statementFromText(card.snippet);
    if (fromText) return { q: fromText, hint: null, generic: false, math: true };
    return { q: topic ? `Énonce ${art} de la partie « ${topic} »${hint ? ` qui commence par « ${hint} »` : ''}.` : `Énonce ${art} ${label.replace(/^\S+\s*/, '')} du cours.`, hint: null, generic: !hint };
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
