// Jeux de la rubrique Classe → Jeux : défi du jour (mêmes questions pour toute la
// classe), Vrai ou faux, Memory, Pluie de calculs. Questions générées sur l'appareil.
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

// ------------------------------------------------------------ records, publication, HX
export const SOLO_GAMES = [
  { id: 'vf', name: 'Vrai ou faux', icon: '⚖️', desc: '60 secondes : enchaîne les bonnes réponses pour faire monter le combo.' },
  { id: 'memory', name: 'Memory', icon: '🃏', desc: 'Retrouve les paires : fonctions et dérivées, constantes, vocabulaire.' },
  { id: 'rain', name: 'Pluie de calculs', icon: '🌧️', desc: 'Calcule de tête avant que les gouttes ne touchent le sol.' },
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
