// Transforme un encadré du cours (« On retiendra », « Théorème 3.3 »,
// « Relation de conjugaison de Descartes »…) en une question précise, et
// choisit des questions de cours dans la banque intégrée (physique-chimie).
import { SCI_TOPICS } from '../data/questions-sci.js';

export const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ');
const lowerFirst = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
/** « Racines et factorisation » → « les racines et la factorisation »… à défaut, « la partie « … » ». */
const lowerTopic = (t) => (/^(l[ea]s?|l['’]|un|une|des|du)\b/i.test(t) ? lowerFirst(t) : `la partie « ${t} »`);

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
// titres d'encadré qui ne nomment pas le résultat
const NOT_A_NAME = /^(admis|a savoir|important|hors programme|exemple|remarque|rappel|cas particulier|provisoirement)/;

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

// relations, de la plus « forte » à la plus faible : on coupe à la relation principale de la phrase
const RELS = [
  [' ⇔ ', 3], [' si et seulement si ', 3], [' si et seulement s’il ', 3], [" si et seulement s'il ", 3], [' si et seulement s’ils ', 3], [' ⇒ ', 2],
  [' est ', 1], [' sont ', 1], [' admet ', 1], [' admettent ', 1], [' vérifie ', 1], [' existe ', 1], [' tel que ', 1], [' telle que ', 1], [' tels que ', 1], [' est égal à ', 1],
  [' = ', 0], [' ⩽ ', 0], [' ⩾ ', 0], [' < ', 0], [' > ', 0], [' ≠ ', 0],
];
const mathy = (x) => x.trim().length >= 2 && !/\s/.test(x.trim()) && /[A-Za-zθλ]/.test(x) && balanced(x);
// « e = e », « z = z » : exposants ou barres perdus à l'extraction, la formule ne veut plus rien dire
const LOST = /(?:^|[\s,(])(\S{1,4}) = \1(?=[\s,).]|$)/;
/**
 * « A = B » → « A = … » : coupe à la relation principale (on ne coupe pas à un « = » si la suite
 * contient un « si et seulement si » ou un « est » : la réponse serait une phrase entière).
 */
export function cloze(sentence) {
  const x = sentence.replace(/^(?:[▶•▷◮-]\s*)+/, '').replace(/^(?:on a|on a :|:)\s*/i, '').replace(/^qu(?:e\s+|['’]\s*)/i, '').trim();
  // « Si ∆ ≠ 0, … » : la condition est la question
  const si = x.match(/^(Si|Lorsque|Quand) ([^,]{2,80}),\s*(.{3,})$/);
  if (si && okText(si[2])) return `${si[1]} ${si[2]}, …`;
  let best = null;
  for (const [r, rank] of RELS) {
    const i = x.indexOf(r);
    if (i < 0) continue;
    const left = x.slice(0, i).trim(), right = x.slice(i + r.length);
    if (RELS.some(([r2, k2]) => k2 > rank && right.includes(r2))) continue;
    // « il existe … tel que » : on garde l'objet qui existe, on coupe au « tel que »
    if (r === ' existe ' && /\stel(?:le)?s? que\s/.test(right)) continue;
    if (/^(?:est|sont) $/.test(r.trimStart()) && /^tel(?:le)?s? que\b/.test(right)) continue;
    if (LOST.test(left) || (rank === 0 && right.split(/[;,.]|\s(?:et|si)\s/)[0].trim() === left.split(/[\s,]/).pop())) continue;
    if (!(left.length >= 3 && okText(left)) && !mathy(left)) continue;
    if (best == null || i < best.i) best = { i, out: `${left}${r.trimEnd()} …` };
  }
  return best?.out || null;
}

/** Les points d'un encadré (▶, •, « 1. ») */
const points = (t) => t.split(/\s*(?:[▶•]|(?<=[;.:]\s)\d\.\s)\s*/).map((x) => x.replace(/\s*[;.]\s*$/, '').trim()).filter((x) => x.replace(/[:\s]/g, '').length > 2);
/** Liste de points à compléter, un par ligne (« Re(z + w) = … »). */
function clozeList(rest, max = 5) {
  const pts = points(rest);
  if (pts.length < 2) return null;
  const cs = pts.slice(0, max).map((p) => cloze(p.split(/(?<!\b(?:resp|i\.e|cf|ex|etc))\.\s/)[0]));
  const good = cs.filter(Boolean);
  if (good.length < Math.min(2, pts.length) || good.length < cs.length / 2) return null;
  return `${good.map((c) => `• ${c}`).join('\n')}${pts.length > max || good.length < pts.length ? '\n• (et les autres points de l’encadré)' : ''}`;
}
const lowerStart = (c) => c.replace(/^([A-ZÀ-Ý])(?=[a-zà-ÿ]{2,}[\s,]|['’]|[a-z]?\s)/, (x) => x.toLowerCase());

/**
 * Proposition, théorème : ce qu'elle nomme (« les lois de Morgan »), ou ses formules à compléter,
 * toujours avec ses hypothèses (pour pouvoir répondre sans le cours sous les yeux).
 * `name` : le titre de l'encadré (« Distributivité »), s'il y en a un.
 */
export function statementFromText(snippet, name = '') {
  const t = tidy(snippet);
  const bullets = (t.match(/[▶•]/g) || []).length;
  const Name = name ? name[0].toUpperCase() + name.slice(1) : '';
  // points nommés : « • les lois de Morgan : … », « ▶ Formules d’Euler : … »
  const named = [...t.matchAll(/[▶•]\s*((?:(?:le|la|les|l['’])\s?)?[A-Za-zÀ-ÿ’'][A-Za-zÀ-ÿ’' -]{3,48}?)\s*:/g)].map((m) => m[1].trim()).filter((n) => okText(n) && !/^(on a|alors)$/i.test(n));
  if (named.length) {
    const names = [...new Set(named)].slice(0, 3).map((n) => art(n[0].toLowerCase() + n.slice(1)));
    const more = bullets > named.length ? ' (et les autres points de l’encadré)' : '';
    return `Énonce ${names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}` : names[0]}${more}.`;
  }
  const hm = t.match(HYP);
  const hyp = hm && okText(hm[1]) ? hm[1] : '';
  const rest0 = (hyp ? t.slice(hm[0].length) : t).replace(/^Alors\s*[,:]?\s*(?:on a\s*:?\s*)?/i, '');
  const rest = rest0.replace(/^[▶•]\s*/, '');
  const head = `${Name ? `${Name}. ` : ''}${hyp ? `${hyp} ` : ''}`;
  // plusieurs points : une ligne à compléter par point (l'introduction « … tel que : » sert d'énoncé)
  if (bullets >= 2) {
    const k = rest0.search(/[▶•]/);
    const intro = k > 0 && /:\s*$/.test(rest0.slice(0, k)) ? rest0.slice(0, k).trim() : '';
    const list = clozeList(intro ? rest0.slice(k) : rest0);
    if (list && (!intro || (okText(intro) && intro.length <= 170))) return `${head}${intro ? `${intro}\n` : ''}Complète :\n${list}`;
  }
  const first = rest.split(/\s*(?:;|(?<!\b(?:resp|i\.e|cf|ex|etc))\.\s|[▶•])\s*/).filter((x) => x.replace(/[▶•:\s]/g, '').length > 2)[0] || '';
  let c = cloze(first);
  if (c) {
    if (hyp) c = lowerStart(c);
    const more = bullets >= 2 ? ` (${bullets} points)` : '';
    return `${head}Complète : « ${hyp && !/^(Si|Lorsque|Quand|Pour tout)\b/.test(c) ? 'Alors, ' : ''}${c} »${more}`;
  }
  return null;
}

/**
 * Encadré « À retenir » d'un cours de physique : une vraie question tirée de la phrase
 * (« Plus D est grand, plus l'exposition est grande » → « Comment varie l'exposition quand D augmente ? »).
 */
export function retainFromText(snippet) {
  const t = tidy(snippet).replace(/^qu(?:e\s+|['’]\s*)/i, '').replace(/\s*[.…]\s*$/, '');
  if (/…|\.{3,}/.test(t) || t.length < 20) return null; // poly à trous : la réponse n'est pas dans le texte
  const sent = t.split(/(?<!\b(?:resp|i\.e|cf|ex|etc))\.\s/)[0];
  let ctx = '';
  let x = sent.replace(/^((?:Les autres paramètres étant fixés|À [^,]{3,40} constante?s?|Pour [^,]{3,50}),)\s*/i, (_, c) => { ctx = c.replace(/,$/, ''); return ''; });
  const cap = (q) => (ctx ? `${ctx}, ${q[0].toLowerCase()}${q.slice(1)}` : q);
  // « Plus X est grand, (…) plus Y est grand(e) »
  let m = x.match(/^Plus (.{2,60}?) est (grand|petit|élevé|faible|important)e?s?,\s*(?:(.{3,60}?),\s*)?plus (.{2,60}?) (?:est|sont) /i);
  if (m && okText(m[1]) && okText(m[4])) {
    const extra = m[3] ? ` (${m[3]})` : '';
    return cap(`Comment varie ${m[4]} quand ${m[1]} ${/petit|faible/.test(m[2]) ? 'diminue' : 'augmente'}${extra} ?`);
  }
  // « X augmente / diminue lorsque Y augmente », « X augmente avec Y »
  m = x.match(/^((?:[Ll][ae]s?|[Ll]['’]|[Uu]ne?)\s?.{2,60}?) (?:augmente|diminue|croît|décroît|est proportionnel(?:le)? à|varie)\s+(lorsque|quand|si|avec)\s+(.{2,70}?)(?:,|$)/);
  if (m && okText(m[1]) && okText(m[3])) {
    const sub = lowerFirst(m[1]);
    return cap(m[2] === 'avec' ? `Comment varie ${sub} avec ${m[3]} ?` : `Comment varie ${sub} ${m[2]} ${m[3]} ?`);
  }
  // « X est déterminé(e) par Y »
  m = x.match(/^((?:L[ae]s?|L['’])\s?.{2,60}?) (?:est|sont) déterminée?s? par /);
  if (m && okText(m[1])) return cap(`Par quoi ${/^les/i.test(m[1]) ? 'sont déterminées' : 'est déterminée'} ${lowerFirst(m[1])}${/à [^,]{3,30} constante?$/.test(x) ? ` (${x.match(/à [^,]{3,30} constante?$/)[0]})` : ''} ?`);
  // sinon : la phrase à compléter
  const c = cloze(x);
  if (c && c.length >= 14) return `Complète : « ${c} »`;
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
    const name = title && !NOT_A_NAME.test(norm(title)) ? title : '';
    if (/^\S+\s+(de|du|des|d['’])\s/i.test(label)) return { q: `Énonce ${art.split(' ')[0]} ${lowerFirst(label)}.`, hint: topic ? `Partie « ${topic} »` : hint, generic: false };
    const fromText = statementFromText(card.snippet, name);
    if (fromText) return { q: fromText, hint: null, generic: false, math: true };
    if (name) {
      const w = norm(name.split(' ')[0]);
      const det = /^(formules|lois|relations|inegalites|identites|regles|proprietes)$/.test(w) ? 'les ' : /^(formule|loi|relation|inegalite|identite|regle|propriete|caracterisation|methode|definition)$/.test(w) ? 'la ' : /^(theoreme|principe|lemme|critere|corollaire)$/.test(w) ? 'le ' : null;
      const what = det ? `${det}${lowerFirst(name)}` : `le résultat « ${name} »`;
      return { q: `Énonce ${what}${topic ? ` (${lowerFirst(topic)})` : ''}.`, hint: null, generic: false };
    }
    const hm = tidy(card.snippet).match(HYP);
    const hyp = hm && okText(hm[1]) ? `${hm[1]} ` : '';
    if (hyp && topic) return { q: `${hyp}Que dit ${art} du cours sur ${lowerTopic(topic)} ? Énonce la conclusion.`, hint: null, generic: false, math: true };
    return { q: topic ? `Énonce ${art} du cours sur ${lowerTopic(topic)}${hint ? `, qui commence par « ${hint} »` : ''}.` : `Énonce ${art} ${label.replace(/^\S+\s*/, '')} du cours.`, hint: null, generic: !hint };
  }
  // loi, relation, formule nommée : « Relation de conjugaison de Descartes »
  const named = l.match(/^(lois?|relations?|formules?|principe|theoreme de|modele)\b/);
  if (named && label.split(/\s+/).length >= 3) {
    const plural = /s$/.test(named[1]);
    let q = `Énonce ${plural ? 'les' : /^(principe|modele|theoreme)/.test(named[1]) ? 'le' : 'la'} ${lowerFirst(label)}`;
    if (title) q += ` et ${/^(relations|lois|formules)/.test(norm(title)) ? 'les' : 'la'} ${lowerFirst(title)}`;
    return { q: `${q}, en précisant les notations et les conventions (schéma si besoin).`, hint: null, generic: false };
  }
  // encadré générique (« On retiendra », « À retenir »…) : question tirée de la phrase, sinon la
  // question de la banque la plus proche
  const own = retainFromText(card.snippet);
  if (own) return { q: own, hint: null, generic: false, math: true };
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
