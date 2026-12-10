// Colle de français (oral type Mines-Ponts) : méthode, barème, banque de textes, lignes
// numérotées et analyse locale d'un texte collé par l'élève (sans IA). Module pur.
import { FR_TEXTS_1 } from '../data/francais-textes-1.js';
import { FR_TEXTS_2 } from '../data/francais-textes-2.js';

export const FR_TEXTS = [...FR_TEXTS_1, ...FR_TEXTS_2];

export const FR_THEMES = [
  { id: 'temps', name: 'Temps', emoji: '⏳' },
  { id: 'numerique', name: 'Numérique', emoji: '📱' },
  { id: 'travail', name: 'Travail', emoji: '🛠️' },
  { id: 'nature', name: 'Nature & vivant', emoji: '🌿' },
  { id: 'langage', name: 'Langage', emoji: '💬' },
  { id: 'histoire', name: 'Mémoire & histoire', emoji: '🏛️' },
  { id: 'art', name: 'Art & culture', emoji: '🎨' },
  { id: 'technique', name: 'Science & technique', emoji: '⚙️' },
  { id: 'science', name: 'Savoir & vérité', emoji: '🔬' },
  { id: 'societe', name: 'Société', emoji: '👥' },
  { id: 'education', name: 'École', emoji: '🎓' },
  { id: 'medias', name: 'Médias', emoji: '📰' },
  { id: 'politique', name: 'Politique', emoji: '⚖️' },
];
export const FR_THEME = Object.fromEntries(FR_THEMES.map((t) => [t.id, t]));

/** Déroulé et grille de la colle (préparation 30 min, passage 25 min). Barème indicatif, sur 20. */
export const FR_SHEET = {
  name: 'Colle de français — oral type Mines',
  prepMin: 30,
  prep: [
    { label: 'Lecture, crayon en main', min: 6, tip: 'Deux lectures : surligne la thèse, les connecteurs, les exemples, les formules fortes. Note les numéros de ligne.' },
    { label: 'Analyse : auteur, thème, thèse, plan', min: 8, tip: 'Thème en un groupe nominal ; thèse reformulée (« l’auteur soutient que… ») ; grandes étapes avec les lignes.' },
    { label: 'Arguments, procédés, ton', min: 4, tip: 'Type de chaque argument (historique, moral…), exemples, raisonnement (dialectique, analogique…), registre.' },
    { label: 'Choix du sujet et problématique', min: 4, tip: 'Une phrase du texte qui fait débat → une question culturelle (philosophique, littéraire, sociologique, artistique).' },
    { label: 'Plan du développement + exemples', min: 7, tip: 'Deux ou trois parties, chacune avec un exemple culturel précis (œuvre, auteur, date, événement).' },
    { label: 'Amorce et conclusion', min: 1, tip: 'Phrase de lien avec le texte et conclusion courte : « en conclusion, on peut dire que… ».' },
  ],
  talk: [
    { id: 'analyse', label: 'Analyse du texte', sec: 360, hint: '5 – 7 min' },
    { id: 'dev', label: 'Développement argumenté', sec: 660, hint: '10 – 12 min' },
  ],
  interviewSec: 330,
  criteria: [
    { id: 'presentation', label: 'Analyse : auteur, thème, thèse', max: 3, tips: [
      'Auteur présenté (« ce texte est écrit par… ») et thème en un groupe nominal, sans verbe.',
      'Thèse reformulée avec un verbe précis (soutient, démontre, dénonce, réfute…).',
      'Plan général : les grandes étapes, avec leurs lignes.',
    ] },
    { id: 'analyse', label: 'Analyse : arguments et procédés', max: 4, tips: [
      'Analyse du raisonnement dans l’ordre, avec des connecteurs (tout d’abord, ensuite, enfin…).',
      'Type des arguments et des exemples nommés (historique, moral, analogique…), ton et registre.',
      'Repères réguliers : lignes, paragraphes, mots clés cités.',
      'Strictement objective : aucun jugement ni ajout personnel.',
      'Durée tenue : 5 à 7 minutes.',
    ] },
    { id: 'sujet', label: 'Choix du sujet et problématique', max: 3, tips: [
      'Sujet rattaché au texte par une citation ou une ligne précise.',
      'Une vraie question culturelle qui fait débat, pas une question fermée.',
      'Problématique formulée clairement (directe ou indirecte).',
    ] },
    { id: 'plan', label: 'Développement : construction', max: 3, tips: [
      'Plan complet annoncé lentement, avant de commencer.',
      'Parties reprises avec les mêmes titres que ceux annoncés.',
      'Raisonnement progressif et nuancé, pas une tribune idéologique.',
      'Conclusion claire et rapide ; durée de 10 à 12 minutes.',
    ] },
    { id: 'exemples', label: 'Exemples culturels', max: 3, tips: [
      'Exemples précis : titre, auteur, date, situation.',
      'Variés : littérature, philosophie, histoire, arts, sciences, actualité.',
      'Exploités pour démontrer, pas juste cités.',
    ] },
    { id: 'expression', label: 'Expression et élocution', max: 2, tips: [
      'Langue correcte, vocabulaire précis, niveau soutenu.',
      'Parole audible et posée, regard vers le jury, notes peu lues.',
    ] },
    { id: 'entretien', label: 'Entretien', max: 2, tips: [
      'Réponses réactives et développées, sans se braquer.',
      'Capacité à préciser, nuancer ou étayer avec un nouvel exemple.',
    ] },
  ],
};

/** Formules de la méthode, à réutiliser à l'oral. */
export const FR_PHRASES = {
  intro: ['Ce texte est écrit par…', 'Le thème en est… / Il traite de… (un groupe nominal, sans verbe)'],
  these: ['L’auteur soutient / démontre / avance / pense que…', 'Il réfute / nie / dénonce / critique / discrédite la thèse selon laquelle…'],
  plan: ['Pour ce faire, il expose / compare / s’appuie sur…', 'Le texte se compose de trois parties : une introduction (l. 1 à 8), un développement en deux temps (l. 9 à 30), une conclusion (dernier paragraphe).'],
  analyse: ['L’auteur commence par… / Tout d’abord, il fait part de…', 'Il avance / propose / introduit un argument de type historique, moral, sociologique…', 'Ensuite, il enchaîne sur… / Il oppose… / Il réfute la thèse adverse…', 'Enfin, il aboutit à… / Il conclut sur… / Il en vient à…'],
  lien: ['À la lumière de ce texte, on peut se demander si…', 'La proposition avancée par l’auteur à la ligne… paraît discutable…', 'L’auteur avance que « … » ; mais qu’en est-il exactement ?', 'L’idée suivante, avancée dans le texte, est intéressante à examiner / nuancer : « … »'],
  annonce: ['Dans un premier temps…, ensuite…, et enfin…'],
  conclusion: ['En conclusion, on peut dire que…'],
};

export const FR_VOCAB = {
  raisonnement: ['inductif', 'déductif', 'analogique', 'dialectique', 'thématique', 'par l’absurde', 'syllogisme', 'concessif'],
  exemples: ['exemple argumentatif', 'exemple illustratif', 'référence', 'citation', 'statistiques', 'anecdote', 'définition', 'comparaison'],
  arguments: ['psychologique', 'sociologique', 'historique', 'politique', 'philosophique', 'moral', 'économique', 'scientifique', 'esthétique', 'ontologique'],
  tons: ['polémique', 'didactique', 'ironique', 'dramatique', 'pathétique', 'humoristique', 'lyrique', 'péremptoire', 'méprisant', 'cassant'],
};

// ---------------- Lignes numérotées ----------------
export const LINE_CHARS = 56;

/** Coupe les paragraphes en lignes de longueur fixe (comme une page imprimée) :
 * [{ n, p, text, first }] — la numérotation ne dépend donc pas de la largeur de l'écran. */
export function frLines(paragraphs, width = LINE_CHARS) {
  const out = [];
  paragraphs.forEach((para, p) => {
    const words = String(para).trim().split(/\s+/).filter(Boolean);
    let cur = '';
    let first = true;
    const push = () => { out.push({ n: out.length + 1, p, text: cur, first }); first = false; cur = ''; };
    for (const w of words) {
      if (cur && cur.length + 1 + w.length > width) push();
      cur = cur ? `${cur} ${w}` : w;
    }
    if (cur) push();
  });
  return out;
}

const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '\'').replace(/[«»“”"]/g, '').replace(/\s+/g, ' ').trim();

/** Ligne (1-based) où commence un extrait du texte, ou null. */
export function lineOf(lines, snippet) {
  if (!snippet) return null;
  const want = fold(snippet).slice(0, 40);
  // on cherche dans le texte continu, en retenant la ligne de départ de chaque caractère
  let flat = '';
  const at = [];
  for (const l of lines) {
    const t = fold(l.text) + ' ';
    flat += t;
    for (let i = 0; i < t.length; i++) at.push(l.n);
  }
  const i = flat.indexOf(want);
  return i < 0 ? null : at[i];
}

/** « l. 3 » ou « l. 3-12 » pour des paragraphes [from, to]. */
export function parLines(lines, from, to = from) {
  const a = lines.find((l) => l.p === from)?.n;
  const b = [...lines].reverse().find((l) => l.p === to)?.n;
  if (a == null) return '';
  return b && b !== a ? `l. ${a}-${b}` : `l. ${a}`;
}

export const wordCount = (paragraphs) => paragraphs.join(' ').split(/\s+/).filter(Boolean).length;

// ---------------- Texte collé : repérage automatique ----------------
const CONNECTORS = [
  { re: /\b(mais|pourtant|cependant|toutefois|neanmoins|en revanche|or)\b/, role: 'opposition / concession' },
  { re: /\b(donc|ainsi|des lors|par consequent|c'est pourquoi|aussi faut-il)\b/, role: 'conséquence / conclusion' },
  { re: /\b(car|en effet|puisque|parce que)\b/, role: 'justification' },
  { re: /\b(certes|sans doute|il est vrai que|on objectera|on dira|on pourrait objecter)\b/, role: 'concession / objection' },
  { re: /\b(d'abord|tout d'abord|ensuite|enfin|en outre|de plus|par ailleurs)\b/, role: 'progression' },
  { re: /\b(par exemple|ainsi|comme le montre|c'est le cas)\b/, role: 'exemple' },
];

const uniq = (list, key) => { const seen = new Set(); return list.filter((x) => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true; }); };

/** Repères d'analyse d'un texte quelconque, sans IA : paragraphes, connecteurs, phrases fortes,
 * questions, références (noms propres, dates), indices de ton. */
export function frAutoFiche(paragraphs) {
  const lines = frLines(paragraphs);
  const text = paragraphs.map((x) => String(x).trim()).join('\n');
  const sentences = paragraphs.flatMap((para, p) => (para.match(/[^.!?…]+[.!?…]+["»”)]*|[^.!?…]+$/g) || []).map((s) => ({ s: s.trim(), p }))).filter((x) => x.s.split(/\s+/).length >= 5);
  const withLine = (x) => ({ ...x, line: lineOf(lines, x.s) });

  const marks = [];
  for (const x of sentences) {
    const f = ` ${fold(x.s)} `;
    for (const c of CONNECTORS) {
      const m = f.match(c.re);
      if (m && f.indexOf(m[0]) < 40) { marks.push(withLine({ ...x, word: m[0].trim(), role: c.role })); break; }
    }
  }
  // phrases candidates à la thèse : jugement, modalisation, « il faut »…
  const THESIS = /\b(il faut|il faudrait|doit|devrait|ne .{1,30} pas seulement|n'est pas|est peut-etre|en realite|au fond|la vraie question|la question n'est|il ne s'agit pas|c'est la que)\b/;
  const thesis = sentences
    .map((x, i) => ({ ...x, i, sc: (THESIS.test(fold(x.s)) ? 3 : 0) + (x.p === 0 || x.p === paragraphs.length - 1 ? 1 : 0) + (x.s.length > 60 && x.s.length < 260 ? 1 : 0) }))
    .filter((x) => x.sc >= 3).sort((a, b) => b.sc - a.sc || a.i - b.i).slice(0, 3).map(withLine);
  const questions = sentences.filter((x) => /\?\s*["»”)]*$/.test(x.s)).slice(0, 4).map(withLine);
  const refs = [...new Set([...text.matchAll(/(?:[^.!?\n]\s)([A-ZÉÈÀÂ][a-zéèêëàâîïôûüç]+(?:\s[A-ZÉ][a-zéèêàç]+)?)/g)].map((m) => m[1]).filter((w) => !/^(Il|Elle|Ils|Elles|On|Nous|Le|La|Les|Un|Une|Ce|Cette|Mais|Car|Or|Et|Ou|Si|Dans|En|Pour|Par|De|Du|Des|Au|Aux|Je|Tu|Vous|Peut|Faut|Comme|Ainsi|Donc|Certes|Pourtant|Cependant|Enfin|Ensuite|Bref|Toutefois|Car|Puis|Voici|Voilà|Cela|Ceci|Chacun|Personne|Rien|Tout|Tous)$/.test(w)))].slice(0, 10);
  const dates = [...new Set(text.match(/\b(1[5-9]\d\d|20\d\d)\b|\b[XVI]+e siècle\b/g) || [])].slice(0, 6);
  const f = fold(text);
  const count = (re) => (f.match(re) || []).length;
  const tone = [];
  if (count(/\bnous\b|\bnotre\b|\bnos\b/g) >= 5) tone.push('« nous » fréquent : l’auteur implique le lecteur dans une réflexion collective.');
  if (count(/\bje\b|\bj'|\bmoi\b/g) >= 3) tone.push('Première personne : engagement personnel, témoignage.');
  if (questions.length >= 2) tone.push(`${questions.length} questions : questions rhétoriques ou progression par interrogations.`);
  if (count(/!/g) >= 2) tone.push('Exclamations : registre polémique ou lyrique.');
  if (count(/\bon objectera|\bcertes\b|\bon dira|\bil est vrai que/g)) tone.push('Concession explicite : raisonnement dialectique.');
  if (count(/\bpar exemple|\bainsi\b|\bc'est le cas/g) >= 2) tone.push('Nombreux exemples : démarche plutôt inductive ou illustrative.');
  if (!tone.length) tone.push('Ton plutôt didactique : repère toi-même le registre (polémique, ironique…).');
  return {
    lines,
    words: wordCount(paragraphs),
    plan: paragraphs.map((para, p) => ({ p, range: parLines(lines, p), start: para.split(/\s+/).slice(0, 12).join(' ') })),
    marks: uniq(marks, (m) => `${m.line}:${m.word}`).slice(0, 14), thesis: uniq(thesis, (x) => x.s), questions: uniq(questions, (x) => x.s), refs, dates, tone,
  };
}

// questions d'entretien génériques, valables pour tout texte
export const FR_FOLLOW_UPS = [
  'Pouvez-vous reformuler la thèse de l’auteur en une phrase ?',
  'Quel est, selon vous, l’argument le plus fort du texte ? Le plus faible ?',
  'Pourquoi avoir choisi ce sujet de développement plutôt qu’un autre ?',
  'Pouvez-vous donner un autre exemple, tiré d’un domaine différent ?',
  'Vous avez dit que… : pouvez-vous nuancer cette affirmation ?',
  'Quel est le ton du texte ? Justifiez par un passage précis.',
  'Que pensez-vous de la conclusion de l’auteur ?',
  'Quel mot du texte vous paraît le plus important ? Pourquoi ?',
  'Votre troisième partie ne contredit-elle pas la première ?',
  'Connaissez-vous un auteur qui défendrait la thèse inverse ?',
];

export function frPick(list, n, seed = 1) {
  let a = (seed >>> 0) || 1;
  const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  const c = [...list];
  for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
  return c.slice(0, n);
}
