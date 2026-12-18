// Jeux de la rubrique Classe → Jeux : défi du jour (mêmes questions pour toute la
// classe), Vrai ou faux, Memory, Pluie de calculs, Plus grand ?, L’intrus, Lettres en vrac. Questions générées sur l'appareil.
import { gammeStream, bankStream, shuffle } from './gammes.js';
import { PHYS_BANKS, CONSTANTS } from '../data/physique-express.js';
import { THEMATIC_LISTS } from '../data/vocab.js';

// ------------------------------------------------------------ hasard reproductible
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Exécute fn avec Math.random remplacé par un générateur à graine. */
export function withSeed(seed, fn) {
  const orig = Math.random;
  Math.random = seeded(seed);
  try { return fn(); } finally { Math.random = orig; }
}

const clip = (t, n = 60) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
function vocabQuestion() {
  const list = THEMATIC_LISTS[Math.floor(Math.random() * THEMATIC_LISTS.length)];
  const words = list.words.filter(([en, fr]) => en.length <= 40 && fr.length <= 50);
  const [en, fr] = words[Math.floor(Math.random() * words.length)];
  const toFr = Math.random() < 0.5;
  const others = shuffle(words.filter((w) => w[0] !== en && w[1] !== fr)).slice(0, 3);
  const a = clip(toFr ? fr : en);
  return { q: toFr ? `Traduire : « ${en} »` : `Traduire en anglais : « ${fr} »`, a, choices: shuffle([a, ...others.map((w) => clip(toFr ? w[1] : w[0]))]), tag: 'Anglais' };
}

// ------------------------------------------------------------ défi du jour
export const DAILY_N = 10;
export const DAILY_SEC = 20;
/** Les 10 questions du jour : identiques pour tout le monde (5 calculs, 3 physique, 2 anglais). */
export function dailyQuestions(day) {
  return withSeed(hashStr(`braise-defi-${day}`), () => {
    const m = gammeStream('mix');
    const physBank = [...PHYS_BANKS.units, ...PHYS_BANKS.magn, ...PHYS_BANKS.consts, ...PHYS_BANKS.homog];
    const p = bankStream(physBank);
    const out = [];
    for (let i = 0; i < 5; i++) out.push({ ...m(), tag: 'Calcul' });
    for (let i = 0; i < 3; i++) out.push({ ...p(), tag: 'Physique' });
    for (let i = 0; i < 2; i++) out.push(vocabQuestion());
    // ordre mêlé, mais le même pour tous
    return shuffle(out).map((q) => ({ q: q.q, a: q.a, x: q.x, choices: q.choices, tag: q.tag }));
  });
}
export const dailyPoints = (good, ms) => (good ? 100 + Math.round(50 * Math.max(0, 1 - ms / (DAILY_SEC * 1000))) : 0);

// ------------------------------------------------------------ Vrai ou faux
/** Une affirmation : question + réponse proposée (juste une fois sur deux). */
export function vfStream() {
  const m = gammeStream('mix');
  const p = bankStream([...PHYS_BANKS.units, ...PHYS_BANKS.magn, ...PHYS_BANKS.consts]);
  return () => {
    const r = Math.random();
    const q = r < 0.6 ? m() : r < 0.85 ? p() : vocabQuestion();
    if (!q) return null;
    const truth = Math.random() < 0.5;
    const wrong = q.choices.filter((c) => c !== q.a);
    return { q: q.q, shown: truth ? q.a : wrong[Math.floor(Math.random() * wrong.length)], a: q.a, truth };
  };
}

// ------------------------------------------------------------ Memory
const DERIV_PAIRS = [
  ['\\sin x', '\\cos x'], ['\\cos x', '-\\sin x'], ['\\ln x', '\\frac{1}{x}'], ['\\tan x', '1+\\tan^2 x'],
  ['\\sqrt{x}', '\\frac{1}{2\\sqrt{x}}'], ['\\arctan x', '\\frac{1}{1+x^2}'], ['\\arcsin x', '\\frac{1}{\\sqrt{1-x^2}}'],
  ['e^{2x}', '2e^{2x}'], ['x^3', '3x^2'], ['\\frac{1}{x}', '-\\frac{1}{x^2}'], ['\\operatorname{ch} x', '\\operatorname{sh} x'],
  ['x\\ln x', '\\ln x + 1'], ['e^{x^2}', '2x\\,e^{x^2}'], ['\\ln(1+x^2)', '\\frac{2x}{1+x^2}'], ['\\frac{1}{1-x}', '\\frac{1}{(1-x)^2}'],
  ['\\cos(3x)', '-3\\sin(3x)'], ['x e^{x}', '(x+1)e^{x}'], ['\\sin^2 x', '\\sin(2x)'],
];
export const MEMORY_THEMES = [
  { id: 'deriv', name: 'Dérivées', icon: '∂', a: 'f', b: 'f′' },
  { id: 'const', name: 'Constantes', icon: 'ℏ', a: 'symbole', b: 'valeur' },
  { id: 'vocab', name: 'Vocabulaire', icon: '🇬🇧', a: 'EN', b: 'FR' },
];
/** 6 paires sans doublon d'expressions : [{ id, pair, side, text }] mélangées. */
export function memoryDeck(theme, n = 6) {
  let pairs;
  if (theme === 'const') {
    pairs = shuffle(CONSTANTS.filter((c) => c.must && c.unit && !c.unit.includes('sans'))).slice(0, n)
      .map((c) => [`$${c.sym}$`, `$${c.approx || c.v}$`]);
  } else if (theme === 'vocab') {
    const list = THEMATIC_LISTS[Math.floor(Math.random() * THEMATIC_LISTS.length)];
    pairs = shuffle(list.words.filter(([en, fr]) => en.length <= 22 && fr.length <= 26)).slice(0, n);
  } else {
    pairs = [];
    const used = new Set();
    for (const [f, d] of shuffle(DERIV_PAIRS)) {
      if (used.has(f) || used.has(d)) continue;
      used.add(f); used.add(d);
      pairs.push([`$${f}$`, `$${d}$`]);
      if (pairs.length === n) break;
    }
  }
  return shuffle(pairs.flatMap(([a, b], i) => [{ id: `${i}a`, pair: i, side: 'a', text: a }, { id: `${i}b`, pair: i, side: 'b', text: b }]));
}
export const memoryScore = (sec, moves, n = 6) => Math.max(100, Math.round(1500 - 12 * sec - 40 * Math.max(0, moves - n)));

// ------------------------------------------------------------ Pluie de calculs
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
/** Un calcul mental dont la réponse est un entier positif (plus dur avec le niveau). */
export function rainCalc(level) {
  const kinds = level < 2 ? ['add', 'mul'] : level < 4 ? ['add', 'sub', 'mul', 'sq'] : ['add', 'sub', 'mul', 'sq', 'pow', 'div', 'mul2'];
  const k = kinds[Math.floor(Math.random() * kinds.length)];
  switch (k) {
    case 'add': { const a = ri(6, 30 + level * 12), b = ri(5, 25 + level * 10); return { t: `${a} + ${b}`, a: a + b }; }
    case 'sub': { const a = ri(20, 60 + level * 15), b = ri(4, a - 4); return { t: `${a} − ${b}`, a: a - b }; }
    case 'mul': { const a = ri(2, level < 2 ? 9 : 12), b = ri(3, level < 2 ? 9 : 12); return { t: `${a} × ${b}`, a: a * b }; }
    case 'sq': { const a = ri(4, level < 4 ? 15 : 25); return { t: `${a}²`, a: a * a }; }
    case 'pow': { const n = ri(3, 12); return { t: `2^${n}`, a: 2 ** n }; }
    case 'div': { const b = ri(3, 12), q = ri(3, 15); return { t: `${b * q} ÷ ${b}`, a: q }; }
    default: { const a = ri(11, 25), b = ri(3, 9); return { t: `${a} × ${b}`, a: a * b }; }
  }
}

// ------------------------------------------------------------ Plus grand ?
// Deux nombres écrits différemment : lequel est le plus grand ? (ordres de grandeur, pièges classiques)
const DUEL_FIXED = [
  ['e^{\\pi}', Math.exp(Math.PI), '\\pi^{e}', Math.PI ** Math.E],
  ['2^{10}', 1024, '10^{3}', 1000], ['2^{20}', 2 ** 20, '10^{6}', 1e6], ['3^{5}', 243, '5^{3}', 125],
  ['\\pi^{2}', Math.PI ** 2, '10', 10], ['e^{2}', Math.E ** 2, '7{,}4', 7.4], ['e^{3}', Math.E ** 3, '20', 20],
  ['\\sqrt{2}', Math.SQRT2, '1{,}41', 1.41], ['\\sqrt{3}', Math.sqrt(3), '1{,}73', 1.73], ['\\sqrt{10}', Math.sqrt(10), '\\pi', Math.PI],
  ['\\ln 2', Math.LN2, '0{,}7', 0.7], ['\\ln 10', Math.LN10, '2{,}3', 2.3], ['\\ln 3', Math.log(3), '1{,}1', 1.1],
  ['\\log_{10} 2', Math.log10(2), '0{,}3', 0.3], ['\\tfrac{1}{e}', 1 / Math.E, '0{,}37', 0.37], ['\\tfrac{\\pi}{4}', Math.PI / 4, '0{,}8', 0.8],
  ['\\sin 1', Math.sin(1), '\\cos 1', Math.cos(1)], ['\\tan 1', Math.tan(1), '1{,}5', 1.5], ['\\sin 3', Math.sin(3), '0{,}15', 0.15],
  ['\\arctan 1', Math.PI / 4, '\\tfrac{3}{4}', 0.75], ['\\cos\\tfrac{\\pi}{5}', Math.cos(Math.PI / 5), '0{,}8', 0.8],
  ['17 \\times 19', 323, '18^{2}', 324], ['99^{2}', 9801, '98 \\times 100', 9800], ['\\tfrac{22}{7}', 22 / 7, '\\pi', Math.PI],
  ['\\tfrac{355}{113}', 355 / 113, '\\pi', Math.PI], ['e', Math.E, '\\tfrac{19}{7}', 19 / 7], ['\\sqrt{e}', Math.sqrt(Math.E), '1{,}65', 1.65],
  ['\\ln(1{,}1)', Math.log(1.1), '0{,}1', 0.1], ['e^{0{,}1}', Math.exp(0.1), '1{,}1', 1.1], ['2^{1/3}', 2 ** (1 / 3), '1{,}25', 1.25],
  ['\\binom{10}{3}', 120, '\\binom{10}{4}', 210], ['5!', 120, '2^{7}', 128], ['10!', 3628800, '3 \\cdot 10^{6}', 3e6],
  ['\\mathrm{ch}\\,1', Math.cosh(1), '1{,}5', 1.5], ['\\mathrm{sh}\\,1', Math.sinh(1), '1{,}2', 1.2], ['\\sqrt{2}+\\sqrt{3}', Math.SQRT2 + Math.sqrt(3), '\\pi', Math.PI],
  ['1{,}01^{100}', 1.01 ** 100, 'e', Math.E], ['0{,}99^{100}', 0.99 ** 100, '\\tfrac{1}{e}', 1 / Math.E], ['\\sum_{k=1}^{4} \\tfrac{1}{k}', 25 / 12, '2', 2],
  // physique : ordres de grandeur
  ['c \\ (\\mathrm{m\\cdot s^{-1}})', 299792458, '10^{9}', 1e9], ['N_A', 6.022e23, '10^{24}', 1e24], ['g \\ (\\mathrm{m\\cdot s^{-2}})', 9.81, '\\pi^{2}', Math.PI ** 2],
  ['e \\ (\\mathrm{C})', 1.602e-19, '10^{-18}', 1e-18], ['m_e \\ (\\mathrm{kg})', 9.109e-31, '10^{-30}', 1e-30], ['R \\ (\\mathrm{J\\cdot K^{-1}\\cdot mol^{-1}})', 8.314, '\\tfrac{25}{3}', 25 / 3],
];
const frac = () => { const b = ri(3, 13), a = ri(1, b - 1); return [a, b]; };
function duelRandom() {
  const r = Math.random();
  if (r < 0.4) {
    for (;;) {
      const [a, b] = frac(), [c, d] = frac();
      if (a * d !== b * c && Math.abs(a / b - c / d) < 0.12) return [`\\tfrac{${a}}{${b}}`, a / b, `\\tfrac{${c}}{${d}}`, c / d];
    }
  }
  if (r < 0.7) { // produit contre carré : (n−k)(n+k) < n²
    const n = ri(12, 40), k = ri(1, 3), sw = Math.random() < 0.5;
    const L = [`${n - k} \\times ${n + k}`, (n - k) * (n + k)], R = [`${n}^{2}`, n * n];
    return sw ? [...L, ...R] : [...R, ...L];
  }
  const a = ri(2, 9), b = ri(2, 9), c = ri(2, 9), d = ri(2, 9); // puissances
  if (a ** b === c ** d) return duelRandom();
  return [`${a}^{${b}}`, a ** b, `${c}^{${d}}`, c ** d];
}
/** Paire { l, r, left (true si le plus grand est à gauche) }, sans égalité. */
export function duelStream() {
  const fixed = shuffle([...DUEL_FIXED]);
  let i = 0;
  return () => {
    let d = Math.random() < 0.55 && i < fixed.length ? fixed[i++] : duelRandom();
    if (Math.random() < 0.5) d = [d[2], d[3], d[0], d[1]];
    return { l: `$${d[0]}$`, r: `$${d[2]}$`, left: d[1] > d[3], lv: d[1], rv: d[3] };
  };
}
export const DUEL_SEC = 60;
/** Valeur approchée lisible pour la correction. */
export const approx = (x) => (Math.abs(x) >= 1e5 || (Math.abs(x) < 1e-3 && x !== 0) ? x.toExponential(3).replace('.', ',') : String(Math.round(x * 10000) / 10000).replace('.', ','));

// ------------------------------------------------------------ L'intrus
const INTRUS_SETS = [
  { name: 'parité des fonctions', a: { label: 'paires', items: ['$\\cos x$', '$x^2$', '$|x|$', '$\\operatorname{ch} x$', '$e^{-x^2}$', '$\\ln(1+x^2)$', '$x\\sin x$', '$\\frac{1}{1+x^2}$'] }, b: { label: 'impaires', items: ['$\\sin x$', '$x^3$', '$\\tan x$', '$\\operatorname{sh} x$', '$\\arctan x$', '$x\\cos x$', '$\\frac{x}{1+x^2}$', '$\\arcsin x$'] } },
  { name: 'fonctions bornées sur ℝ', a: { label: 'bornées', items: ['$\\sin x$', '$\\cos x$', '$\\arctan x$', '$\\operatorname{th} x$', '$\\frac{1}{1+x^2}$', '$\\frac{x}{1+x^2}$', '$e^{-x^2}$'] }, b: { label: 'non bornées', items: ['$x^2$', '$e^x$', '$\\operatorname{sh} x$', '$\\ln(1+x^2)$', '$x\\sin x$', '$\\operatorname{ch} x$', '$\\sqrt{|x|}$'] } },
  { name: 'nombres premiers', a: { label: 'premiers', items: ['$2$', '$13$', '$29$', '$37$', '$41$', '$53$', '$61$', '$73$', '$89$', '$97$', '$101$', '$113$'] }, b: { label: 'non premiers', items: ['$51$', '$57$', '$87$', '$91$', '$119$', '$133$', '$143$', '$161$', '$187$', '$221$', '$1$', '$49$'] } },
  { name: 'rationnels ou non', a: { label: 'irrationnels', items: ['$\\sqrt 2$', '$\\pi$', '$e$', '$\\ln 2$', '$\\sqrt 3$', '$\\sqrt 2+1$', '$\\log_{10} 2$'] }, b: { label: 'rationnels', items: ['$\\sqrt 9$', '$\\frac{22}{7}$', '$0{,}75$', '$\\ln 1$', '$\\sqrt{\\frac{4}{9}}$', '$1{,}\\overline{3}$', '$\\cos\\frac{\\pi}{3}$'] } },
  { name: 'unités du Système international', a: { label: 'unités de base', items: ['mètre', 'kilogramme', 'seconde', 'ampère', 'kelvin', 'mole', 'candela'] }, b: { label: 'unités dérivées', items: ['newton', 'joule', 'watt', 'pascal', 'volt', 'ohm', 'hertz', 'coulomb', 'tesla', 'farad'] } },
  { name: 'grandeurs vectorielles ou scalaires', a: { label: 'vectorielles', items: ['vitesse', 'force', 'accélération', 'quantité de mouvement', 'champ électrique', 'poids', 'moment cinétique'] }, b: { label: 'scalaires', items: ['énergie', 'masse', 'température', 'puissance', 'travail', 'charge électrique', 'pression', 'durée'] } },
  { name: 'limites en +∞', a: { label: 'tendent vers 0', items: ['$\\frac{\\ln x}{x}$', '$x e^{-x}$', '$\\frac{x^{10}}{e^x}$', '$\\frac{\\sin x}{x}$', '$\\frac{1}{\\ln x}$', '$\\sqrt{x+1}-\\sqrt x$'] }, b: { label: 'tendent vers +∞', items: ['$\\frac{e^x}{x^3}$', '$\\frac{x}{\\ln x}$', '$\\sqrt x$', '$x\\ln x$', '$\\ln(\\ln x)$', '$\\frac{x^2}{x+1}$'] } },
  { name: 'sens de variation sur ]0, +∞[', a: { label: 'croissantes', items: ['$\\ln x$', '$\\arctan x$', '$x^3$', '$\\sqrt x$', '$\\operatorname{sh} x$', '$-\\frac{1}{x}$', '$e^{x}$'] }, b: { label: 'décroissantes sur ]0, +∞[', items: ['$\\frac{1}{x}$', '$e^{-x}$', '$-\\ln x$', '$\\frac{1}{1+x^2}$', '$-x^3$', '$\\frac{1}{\\sqrt x}$'] } },
];
const INTRUS_VOCAB = ['environment', 'energy', 'technology', 'health', 'politics', 'economy', 'media', 'education'];
const clean = (t) => t.replace(/\s*\(.*?\)\s*/g, ' ').trim();
function vocabIntrus() {
  const lists = shuffle(THEMATIC_LISTS.filter((t) => INTRUS_VOCAB.includes(t.id))).slice(0, 2);
  const pick = (l, n) => shuffle(l.words.map((w) => clean(w[0])).filter((w) => w.length <= 24)).slice(0, n);
  const same = pick(lists[0], 3), odd = pick(lists[1], 1)[0];
  return { name: 'thème du vocabulaire', same, odd, sameLabel: `${lists[0].emoji} ${lists[0].name}`, oddLabel: `${lists[1].emoji} ${lists[1].name}` };
}
/** Une manche : 4 propositions dont un intrus { items, odd (indice), name, why }. */
export function intrusRound() {
  let r;
  if (Math.random() < 0.25) r = vocabIntrus();
  else {
    const set = INTRUS_SETS[Math.floor(Math.random() * INTRUS_SETS.length)];
    const [g, o] = Math.random() < 0.5 ? [set.a, set.b] : [set.b, set.a];
    r = { name: set.name, same: shuffle([...g.items]).slice(0, 3), odd: o.items[Math.floor(Math.random() * o.items.length)], sameLabel: g.label, oddLabel: o.label };
  }
  const items = shuffle([...r.same, r.odd]);
  return { items, odd: items.indexOf(r.odd), name: r.name, why: `Les trois autres : ${r.sameLabel} ; l’intrus : ${r.oddLabel}.` };
}
export const INTRUS_N = 12;
export const INTRUS_SEC = 12;
export const intrusPoints = (good, ms) => (good ? 100 + Math.round(60 * Math.max(0, 1 - ms / (INTRUS_SEC * 1000))) : 0);

// ------------------------------------------------------------ Lettres en vrac
/** Mot anglais (4 à 10 lettres) à reconstituer à partir de sa traduction. */
export function anagramStream() {
  const pool = [];
  for (const t of THEMATIC_LISTS) {
    if (t.mix || t.id === 'colle') continue;
    for (const [en, fr] of t.words) {
      const w = en.toLowerCase().replace(/^(to|a|an|the) /, '');
      const f = clean(fr);
      const plain = f.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      // pas de mot transparent (« opposition », « million ») : la traduction donnerait la réponse
      if (/^[a-z]{4,10}$/.test(w) && !plain.includes(w.slice(0, Math.max(4, w.length - 2)))) pool.push({ word: w, fr: f, theme: t.name });
    }
  }
  const seen = new Set();
  const list = shuffle(pool).filter((x) => !seen.has(x.word) && seen.add(x.word));
  let i = 0;
  return () => {
    const x = list[i++ % list.length];
    let letters;
    do letters = shuffle(x.word.split('')); while (letters.join('') === x.word && new Set(letters).size > 1);
    return { ...x, letters };
  };
}
export const ANAGRAM_SEC = 90;
export const anagramPoints = (len, hints) => Math.max(5, 10 * len - 15 * hints);

// ------------------------------------------------------------ records, publication, HX
export const SOLO_GAMES = [
  { id: 'courbes', name: 'Duel de courbes', icon: '📈', desc: 'Tire avec des fonctions pour toucher l’adversaire derrière les obstacles : contre Epsi, à plusieurs ou en ligne.' },
  { id: 'vf', name: 'Vrai ou faux', icon: '⚖️', desc: '60 secondes : enchaîne les bonnes réponses pour faire monter le combo.' },
  { id: 'memory', name: 'Memory', icon: '🃏', desc: 'Retrouve les paires : fonctions et dérivées, constantes, vocabulaire.' },
  { id: 'rain', name: 'Pluie de calculs', icon: '🌧️', desc: 'Calcule de tête avant que les gouttes ne touchent le sol.' },
  { id: 'duel', name: 'Plus grand ?', icon: '⚔️', desc: 'Deux nombres, un seul plus grand : ordres de grandeur et pièges classiques.' },
  { id: 'intrus', name: 'L’intrus', icon: '🕵️', desc: 'Trois vont ensemble, un ne colle pas : parité, limites, unités, vocabulaire…' },
  { id: 'anagram', name: 'Lettres en vrac', icon: '🔤', desc: 'Remets les lettres dans l’ordre pour retrouver le mot anglais.' },
];
export const bestOf = (games, id) => Math.max(0, ...(games || []).filter((g) => !g.deleted && g.game === id).map((g) => g.score || 0));
export const dailyOf = (games, day) => (games || []).find((g) => !g.deleted && g.game === 'daily' && g.day === day && g.official) || null;

/** Ce qui est publié pour la classe (classement du jour, records). */
export function gamesPublic(games, today) {
  const d = dailyOf(games, today);
  return { day: today, daily: d ? { score: d.score, ok: d.ok } : null, best: Object.fromEntries(SOLO_GAMES.map((g) => [g.id, bestOf(games, g.id)])) };
}

export const GAMES_HX_DAY = 15;
/** HX des jeux : défi du jour 5 (+5 si 8/10 ou plus), 1 par partie solo, 15 au plus par jour. */
export function gamesHx(games) {
  const perDay = new Map();
  for (const g of games || []) {
    if (g.deleted) continue;
    let x = 0;
    if (g.game === 'daily' && g.official) x = 5 + (g.ok >= 8 ? 5 : 0);
    else if (g.game !== 'daily' && g.score > 0) x = 1;
    perDay.set(g.day, (perDay.get(g.day) || 0) + x);
  }
  let hx = 0;
  for (const v of perDay.values()) hx += Math.min(GAMES_HX_DAY, v);
  return hx;
}
