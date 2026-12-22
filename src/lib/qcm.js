// QCM de maths « façon DS » : 10 questions (cours + calculs générés), une seule bonne
// réponse sur quatre, barème +2 / −2/3 / 0 et corrigé commenté. Tout est généré
// sur l'appareil : les calculs changent à chaque tirage.
import { QCM_CHAPTERS, QCM_COURSE } from '../data/qcm-maths.js';
import { GAMMES, fr, shuffle, toChoices } from './gammes.js';

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const nz = (a, b) => { let v; do v = ri(a, b); while (v === 0); return v; };
const $ = (t) => `$${t}$`;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const binom = (n, k) => (k < 0 || k > n ? 0 : fact(n) / (fact(k) * fact(n - k)));
const uniq = (arr) => [...new Set(arr)];

/** Angle n·π/d en LaTeX (réduit). */
export function ang(n, d = 1) {
  if (n === 0) return '0';
  const g = gcd(n, d); n /= g; d /= g;
  if (d < 0) { n = -n; d = -d; }
  const s = n < 0 ? '-' : '', a = Math.abs(n);
  if (d === 1) return `${s}${a === 1 ? '' : a}\\pi`;
  return `${s}\\frac{${a === 1 ? '' : a}\\pi}{${d}}`;
}
const sameAngle = (n1, d1, n2, d2) => Math.abs((((n1 / d1 - n2 / d2) % 2) + 2) % 2) < 1e-9 || Math.abs((((n1 / d1 - n2 / d2) % 2) + 2) % 2 - 2) < 1e-9;

// valeurs remarquables
const EXACT = [[0, '0'], [0.5, '\\frac{1}{2}'], [Math.SQRT1_2, '\\frac{\\sqrt{2}}{2}'], [Math.sqrt(3) / 2, '\\frac{\\sqrt{3}}{2}'], [1, '1'], [Math.sqrt(3) / 3, '\\frac{\\sqrt{3}}{3}'], [Math.sqrt(3), '\\sqrt{3}']];
function exact(v) {
  const a = Math.abs(v);
  const e = EXACT.find(([x]) => Math.abs(x - a) < 1e-9);
  if (!e) return null;
  return v < -1e-9 && e[1] !== '0' ? `-${e[1]}` : e[1];
}
const neg = (t) => (t === '0' ? '0' : t.startsWith('-') ? t.slice(1) : `-${t}`);
/** Complexe a + ib à partir des LaTeX de a et b. */
function cx(re, im) {
  const r = re === '0' ? '' : re;
  if (im === '0') return r || '0';
  const ai = im.startsWith('-') ? im.slice(1) : im;
  const coef = ai === '1' ? 'i' : /^\\frac/.test(ai) ? `${ai}\\,i` : `${ai}i`;
  if (!r) return im.startsWith('-') ? `-${coef}` : coef;
  return `${r} ${im.startsWith('-') ? '-' : '+'} ${coef}`;
}
const cxInt = (a, b) => cx(String(a), String(b));
/** Terme c·s avec signe (« + 3x », « - x »), vide si c = 0. */
const term = (c, s, first = false) => {
  if (!c) return '';
  const a = Math.abs(c), body = s ? (a === 1 ? s : `${a}${s}`) : String(a);
  return first ? (c < 0 ? `-${body}` : body) : (c < 0 ? ` - ${body}` : ` + ${body}`);
};
const affine = (m, h, v = 'x') => (term(m, v, true) + term(h, '', !m)) || '0';
const expo = (k, v = 't') => (k === 0 ? '1' : `e^{${k === 1 ? '' : k === -1 ? '-' : k}${v}}`);
const set = (...xs) => `\\left\\{${xs.join(',\\ ')}\\right\\}`;

// ------------------------------------------------------------------ chapitre 1
const C1 = [
  () => { const n = ri(5, 9), k = ri(2, 3), v = binom(n, k);
    return { q: `Que vaut $\\binom{${n}}{${k}}$ ?`, a: $(v), w: uniq([binom(n, k - 1), binom(n - 1, k), n * k, fact(n) / fact(n - k), v + n]).filter((x) => x !== v).map($),
      x: `$\\binom{${n}}{${k}} = \\frac{${n}!}{${k}!\\,${n - k}!} = ${v}$.` }; },
  () => { const a = pick([2, 3]), n = ri(3, 6), S = (a ** (n + 1) - 1) / (a - 1);
    return { q: `Que vaut $\\displaystyle\\sum_{k=0}^{${n}} ${a}^k$ ?`, a: $(S), w: uniq([(a ** n - 1) / (a - 1), (a ** (n + 2) - 1) / (a - 1), a ** (n + 1), S + 1, a ** n]).filter((x) => x !== S).map($),
      x: `Somme géométrique de $${n + 1}$ termes : $\\frac{${a}^{${n + 1}} - 1}{${a} - 1} = ${S}$.` }; },
  () => { const p = ri(2, 4), c = ri(2, 9);
    const t = (k) => (k === 0 ? `${c}n` : `${c}(n ${k > 0 ? '+' : '-'} ${Math.abs(k)})`);
    return { q: `Soit $n \\geqslant ${p}$ un entier. Que vaut $\\displaystyle\\sum_{k=${p}}^{n} ${c}$ ?`, a: $(t(1 - p)), w: [t(0), t(-p), t(2 - p), t(1)].filter((x) => x !== t(1 - p)).map($),
      x: `Il y a $n - ${p} + 1 = n - ${p - 1}$ termes, tous égaux à $${c}$.` }; },
  () => { let p, n; do { p = ri(2, 4); n = ri(2, 5); } while (n ** p === p ** n);
    return { q: `Soient $E$ un ensemble à $${p}$ éléments et $F$ un ensemble à $${n}$ éléments. Combien y a-t-il d’applications de $E$ dans $F$ ?`,
      a: $(n ** p), w: uniq([p ** n, n * p, n ** (p - 1), n ** p + n]).filter((x) => x !== n ** p).map($),
      x: `Chacun des $${p}$ éléments de $E$ a $${n}$ images possibles : $${n}^{${p}} = ${n ** p}$.` }; },
  () => { const n = ri(4, 7), p = ri(2, 3), v = fact(n) / fact(n - p);
    return { q: `Soient $E$ un ensemble à $${p}$ éléments et $F$ un ensemble à $${n}$ éléments. Combien y a-t-il d’applications injectives de $E$ dans $F$ ?`,
      a: $(v), w: uniq([n ** p, binom(n, p), fact(p), v / p]).filter((x) => x !== v && Number.isInteger(x)).map($),
      x: `$${n}$ choix pour la première image, $${n - 1}$ pour la deuxième${p === 3 ? `, $${n - 2}$ pour la troisième` : ''} : $${v}$.` }; },
  () => { const N = pick([10, 20, 30, 50, 100]), v = (N * (N + 1)) / 2;
    return { q: `Que vaut $\\displaystyle\\sum_{k=1}^{${N}} k$ ?`, a: $(v), w: [(N * (N - 1)) / 2, (N * N) / 2, N * (N + 1), v + N + 1].map($), x: `$\\frac{${N}\\times ${N + 1}}{2} = ${v}$.` }; },
  () => { const n = ri(4, 6), k = ri(1, n - 1), a = pick([2, 3]), v = binom(n, k) * a ** (n - k);
    return { q: `Quel est le coefficient de $${k === 1 ? 'x' : `x^{${k}}`}$ dans le développement de $(x + ${a})^{${n}}$ ?`, a: $(v),
      w: uniq([binom(n, k), binom(n, k) * a ** k, binom(n, k) * a, a ** (n - k)]).filter((x) => x !== v).map($),
      x: `Binôme de Newton : le terme cherché est $\\binom{${n}}{${k}}${k === 1 ? 'x' : `x^{${k}}`}\\cdot ${a}^{${n - k}}$, soit $${binom(n, k)} \\times ${a ** (n - k)} = ${v}$.` }; },
];

// ------------------------------------------------------------------ chapitre 2
const ANGLES = [[1, 6], [1, 4], [1, 3], [2, 3], [3, 4], [5, 6], [7, 6], [5, 4], [4, 3], [5, 3], [7, 4], [11, 6], [-1, 6], [-1, 4], [-1, 3], [-2, 3], [-3, 4], [-5, 6]];
const POOL_CS = ['\\frac{1}{2}', '\\frac{\\sqrt{2}}{2}', '\\frac{\\sqrt{3}}{2}'];
const BASE_COS = [[1, 3, '\\frac{1}{2}'], [1, 4, '\\frac{\\sqrt{2}}{2}'], [1, 6, '\\frac{\\sqrt{3}}{2}']];
const C2 = [
  () => { const [n, d] = pick(ANGLES), f = pick(['cos', 'sin', 'tan']);
    const v = f === 'cos' ? Math.cos((n * Math.PI) / d) : f === 'sin' ? Math.sin((n * Math.PI) / d) : Math.tan((n * Math.PI) / d);
    const a = exact(v);
    const pool = f === 'tan' ? ['1', '\\sqrt{3}', '\\frac{\\sqrt{3}}{3}'] : POOL_CS;
    const w = [...pool, ...pool.map(neg)].filter((x) => x !== a);
    return { q: `Que vaut $\\${f}\\left(${ang(n, d)}\\right)$ ?`, a: $(a), w: shuffle(w).slice(0, 5).map($), x: 'On place l’angle sur le cercle trigonométrique et on se ramène à un angle de $[0, \\frac{\\pi}{2}]$.' }; },
  () => { const [n, d, c] = pick(BASE_COS), negc = Math.random() < 0.4;
    const [an, ad] = negc ? [d - n, d] : [n, d]; // α = arccos(c)
    const sol = set(ang(an, ad), ang(2 * ad - an, ad));
    return { q: `L’ensemble des solutions de l’équation $\\cos(x) = ${negc ? neg(c) : c}$, d’inconnue $x \\in [0, 2\\pi[$, est :`, a: $(sol),
      w: [set(ang(an, ad), ang(ad - an, ad)), set(ang(an, ad)), set(ang(an, ad), ang(ad + an, ad)), set(ang(ad - an, ad), ang(ad + an, ad))].filter((x) => x !== sol).map($),
      x: `$\\cos x = \\cos\\left(${ang(an, ad)}\\right) \\iff x \\equiv \\pm ${ang(an, ad)}\\ [2\\pi]$ ; dans $[0, 2\\pi[$ on garde $${ang(an, ad)}$ et $2\\pi - ${ang(an, ad)}$.` }; },
  () => { const [n0, d0] = pick([[1, 6], [1, 4], [1, 3]]), s = exact(Math.sin((n0 * Math.PI) / d0)), negs = Math.random() < 0.4;
    const sol = negs ? set(ang(d0 + n0, d0), ang(2 * d0 - n0, d0)) : set(ang(n0, d0), ang(d0 - n0, d0));
    return { q: `L’ensemble des solutions de l’équation $\\sin(x) = ${negs ? neg(s) : s}$, d’inconnue $x \\in [0, 2\\pi[$, est :`, a: $(sol),
      w: (negs ? [set(ang(d0 - n0, d0), ang(d0 + n0, d0)), set(ang(n0, d0), ang(d0 - n0, d0)), set(ang(2 * d0 - n0, d0)), set(ang(d0 + n0, d0), ang(2 * d0 + n0, d0))]
        : [set(ang(n0, d0), ang(2 * d0 - n0, d0)), set(ang(n0, d0)), set(ang(n0, d0), ang(d0 + n0, d0)), set(ang(d0 - n0, d0), ang(2 * d0 - n0, d0))]).filter((x) => x !== sol).map($),
      x: `$\\sin x = \\sin\\theta \\iff x \\equiv \\theta\\ [2\\pi]$ ou $x \\equiv \\pi - \\theta\\ [2\\pi]$, avec $\\theta = ${negs ? `-${ang(n0, d0)}` : ang(n0, d0)}$.` }; },
  () => { const a = ri(1, 6), b = ri(1, 9), negx = Math.random() < 0.6, x = `${negx ? '-' : ''}${a}{,}${b}`;
    const v = negx ? -a - 1 : a;
    if (Math.random() < 0.3) return { q: `Soit $x = ${a}{,}${b}$. Que vaut $\\lfloor x \\rfloor + \\lfloor -x \\rfloor$ ?`, a: '$-1$', w: ['$0$', '$1$', '$-2$', `$${2 * a}$`], x: `$\\lfloor x \\rfloor = ${a}$ et $\\lfloor -x \\rfloor = ${-a - 1}$ : pour $x \\notin \\mathbb{Z}$, la somme vaut toujours $-1$.` };
    return { q: `Que vaut $\\lfloor ${x} \\rfloor$ ?`, a: $(v), w: uniq([negx ? -a : a + 1, negx ? a : -a, negx ? a + 1 : a - 1, negx ? -a + 1 : -a - 1]).filter((y) => y !== v).map($),
      x: negx ? `La partie entière est le plus grand entier inférieur ou égal : $${-a - 1} \\leqslant ${x} < ${-a}$.` : `$${a} \\leqslant ${x} < ${a + 1}$.` }; },
  () => { const a = nz(-5, 5), r = ri(1, 6);
    const I = (l, h, o = '[', c = ']') => `${o}${l}, ${h}${c}`;
    const ans = I(a - r, a + r);
    return { q: `L’ensemble des réels $x$ tels que $|x ${a > 0 ? '-' : '+'} ${Math.abs(a)}| \\leqslant ${r}$ est :`, a: $(ans),
      w: uniq([I(-a - r, -a + r), I(a - r, a + r, ']', '['), I(r - a, r + a), `]-\\infty, ${a + r}]`]).filter((x) => x !== ans).map($),
      x: `$|x - (${a})| \\leqslant ${r}$ : $x$ est à distance au plus $${r}$ de $${a}$, donc $${a - r} \\leqslant x \\leqslant ${a + r}$.` }; },
  () => { const [A, B, R, n, d] = pick([['', '\\sqrt{3}', '2', 1, 3], ['\\sqrt{3}', '', '2', 1, 6], ['', '', '\\sqrt{2}', 1, 4]]);
    const lhs = `${A}\\cos(x) + ${B}\\sin(x)`;
    return { q: `Pour tout $x \\in \\mathbb{R}$, $${lhs}$ est égal à :`, a: $(`${R}\\cos\\left(x - ${ang(n, d)}\\right)`),
      w: [`${R}\\cos\\left(x + ${ang(n, d)}\\right)`, `${R}\\cos\\left(x - ${ang(1, d === 3 ? 6 : 3)}\\right)`, `${R === '2' ? '\\sqrt{2}' : '2'}\\cos\\left(x - ${ang(n, d)}\\right)`, `${R}\\sin\\left(x - ${ang(n, d)}\\right)`].map($),
      x: `On factorise par $\\sqrt{a^2 + b^2} = ${R}$ et on reconnaît $\\cos\\left(${ang(n, d)}\\right)\\cos x + \\sin\\left(${ang(n, d)}\\right)\\sin x$.` }; },
];

// ------------------------------------------------------------------ chapitre 3
const EXPF = [['1+i', '\\sqrt{2}', 1, 4], ['1-i', '\\sqrt{2}', -1, 4], ['-1+i', '\\sqrt{2}', 3, 4], ['-1-i', '\\sqrt{2}', -3, 4], ['\\sqrt{3}+i', '2', 1, 6], ['1+i\\sqrt{3}', '2', 1, 3],
  ['-1+i\\sqrt{3}', '2', 2, 3], ['\\sqrt{3}-i', '2', -1, 6], ['-\\sqrt{3}-i', '2', -5, 6], ['1-i\\sqrt{3}', '2', -1, 3], ['-2i', '2', -1, 2], ['3i', '3', 1, 2], ['-5', '5', 1, 1], ['2+2i', '2\\sqrt{2}', 1, 4], ['-3+3i', '3\\sqrt{2}', 3, 4]];
const WRONG_MOD = { '\\sqrt{2}': '2', 2: '4', 3: '9', 5: '25', '2\\sqrt{2}': '8', '3\\sqrt{2}': '18' };
const C3 = [
  () => { const n = ri(2, 8), s = pick([1, -1]); let re = 1, im = 0;
    for (let k = 0; k < n; k++) [re, im] = [re - s * im, im + s * re];
    const a = cxInt(re, im);
    return { q: `Que vaut $(1 ${s > 0 ? '+' : '-'} i)^{${n}}$ ?`, a: $(a), w: uniq([cxInt(re, -im), cxInt(-re, -im), cxInt(im, re), cxInt(re * 2, im * 2), cxInt(-re, im)]).filter((x) => x !== a).map($),
      x: `$1 ${s > 0 ? '+' : '-'} i = \\sqrt{2}\\,e^{${s > 0 ? '' : '-'}i\\pi/4}$, donc $(1 ${s > 0 ? '+' : '-'} i)^{${n}} = 2^{${n}/2}e^{${s > 0 ? '' : '-'}${n}i\\pi/4} = ${a}$.` }; },
  () => { const a = ri(1, 4), b = nz(-4, 4), N = a * a + b * b;
    const z = cxInt(a, b), ans = cx(fr(a, N), fr(-b, N));
    return { q: `Quelle est la forme algébrique de $\\dfrac{1}{${z}}$ ?`, a: $(ans), w: uniq([cx(fr(a, N), fr(b, N)), cx(fr(1, a), fr(-1, b)), cx(fr(a, a + b === 0 ? 1 : a + b), fr(-b, a + b === 0 ? 1 : a + b)), cx(fr(-a, N), fr(b, N))]).filter((x) => x !== ans).map($),
      x: `On multiplie par la quantité conjuguée : $\\frac{${cxInt(a, -b)}}{${a}^2 + ${Math.abs(b)}^2} = ${ans}$.` }; },
  () => { const T = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 15, 17], [0, 2, 2], [1, 0, 1]];
    let p, r; do { p = pick(T); r = pick(T); } while (p === r);
    const s1 = pick([1, -1]), z1 = cxInt(p[0], s1 * p[1]), z2 = cxInt(r[0], -s1 * r[1]);
    const a = fr(p[2], r[2]);
    return { q: `Que vaut le module de $\\dfrac{${z1}}{${z2}}$ ?`, a: $(a), w: uniq([fr(r[2], p[2]), String(p[2] * r[2]), fr(p[2] * p[2], r[2] * r[2]), fr(p[0] + p[1], r[0] + r[1] || 1)]).filter((x) => x !== a).map($),
      x: `Le module d’un quotient est le quotient des modules : $\\frac{${p[2]}}{${r[2]}}$.` }; },
  () => { const [z, m, n, d] = pick(EXPF);
    const cand = [[-n, d], [d - n, d], [n + d, d]].filter(([a, b]) => !sameAngle(a, b, n, d));
    const E = (mm, a, b) => `${mm === '1' ? '' : mm}\\,e^{i${ang(a, b)}}`.replace('e^{i-', 'e^{-i');
    return { q: `Quelle est la forme exponentielle de $${z}$ ?`, a: $(E(m, n, d)), w: uniq([...cand.map(([a, b]) => E(m, a, b)), E(WRONG_MOD[m], n, d)]).map($),
      x: `Module $${m}$ ; on factorise par le module et on reconnaît le cosinus et le sinus d’un angle remarquable.` }; },
  () => { const p = nz(-4, 4), q = ri(1, 4), b = -2 * p, c = p * p + q * q;
    const R = (re, im) => set(cxInt(re, -im), cxInt(re, im));
    return { q: `L’ensemble des racines complexes de $z^2${term(b, 'z')} + ${c}$ est :`, a: $(R(p, q)),
      w: uniq([R(-p, q), set(String(p - q), String(p + q)), R(q, p), R(p, 2 * q)]).filter((x) => x !== R(p, q)).map($),
      x: `$\\Delta = ${b * b} - ${4 * c} = ${b * b - 4 * c} = (${2 * q}i)^2$, d’où $z = \\frac{${-b} \\pm ${2 * q}i}{2}$.` }; },
  () => { const d = pick([2, 3, 4, 6]), m = ri(2, 2 * d - 1);
    const th = (m * Math.PI) / d, re = exact(Math.cos(th)), im = exact(Math.sin(th));
    if (re == null || im == null) return null;
    const a = cx(re, im);
    return { q: `Quelle est la forme algébrique de $\\left(e^{i\\pi/${d}}\\right)^{${m}}$ ?`, a: $(a), w: uniq([cx(re, neg(im)), cx(neg(re), neg(im)), cx(im, re), cx(neg(re), im)]).filter((x) => x !== a).map($),
      x: `$\\left(e^{i\\pi/${d}}\\right)^{${m}} = e^{i${ang(m, d)}} = \\cos\\left(${ang(m, d)}\\right) + i\\sin\\left(${ang(m, d)}\\right)$.` }; },
  () => { const a = ri(1, 3), b = nz(-7, 7), c = nz(-6, 6);
    const S = fr(-b, a), P = fr(c, a), F = (s, p) => `z_1 + z_2 = ${s} \\text{ et } z_1z_2 = ${p}`;
    const ans = F(S, P);
    return { q: `Soient $z_1, z_2$ les racines (éventuellement égales) de $${a === 1 ? '' : a}z^2${term(b, 'z')}${term(c, '')}$. Quelle affirmation est vraie ?`, a: $(ans),
      w: uniq([F(fr(b, a), P), F(S, fr(-c, a)), F(P, S), F(fr(-a, b), fr(a, c))]).filter((x) => x !== ans).map($),
      x: `Relations coefficients-racines : $z_1 + z_2 = -\\frac{b}{a}$ et $z_1z_2 = \\frac{c}{a}$.` }; },
];

// ------------------------------------------------------------------ chapitre 4
const C4 = [
  () => { let k, b; do { k = ri(1, 4); b = ri(1, 2); } while (k === 1 && b === 1);
    const c = b ** 3 + k * b, d = 3 * b * b + k;
    return { q: `La fonction $f : x \\mapsto x^3 + ${k === 1 ? '' : k}x$ est une bijection de $\\mathbb{R}$ sur $\\mathbb{R}$, dérivable, de réciproque $g$ dérivable. Que vaut $g\'(${c})$ ?`,
      a: $(fr(1, d)), w: uniq([String(d), fr(1, 3 * c * c + k), fr(1, c), fr(1, 3 * b * b)]).filter((x) => x !== fr(1, d)).map($),
      x: `$f(${b}) = ${c}$, donc $g\'(${c}) = \\frac{1}{f\'(g(${c}))} = \\frac{1}{f\'(${b})} = ${fr(1, d)}$.` }; },
  () => { const p = nz(-4, 4), q = ri(-5, 5), a = nz(-3, 3), m = 2 * a + p, fa = a * a + p * a + q;
    const ans = `y = ${affine(m, q - a * a)}`;
    return { q: `Quelle est l’équation de la tangente au graphe de $f : x \\mapsto x^2${term(p, 'x')}${term(q, '')}$ au point d’abscisse $${a}$ ?`, a: $(ans),
      w: uniq([`y = ${affine(m, fa)}`, `y = ${affine(2 * a, q - a * a)}`, `y = ${affine(fa, m)}`, `y = ${affine(m, q + a * a)}`]).filter((x) => x !== ans).map($),
      x: `$f(${a}) = ${fa}$ et $f\'(${a}) = ${m}$ : $y = ${m}(x ${a > 0 ? '-' : '+'} ${Math.abs(a)}) ${fa < 0 ? '-' : '+'} ${Math.abs(fa)}$.` }; },
  () => { const a = ri(1, 5), t = ri(0, 3);
    if (t === 0) return { q: `Quel est l’ensemble de définition de $f : x \\mapsto \\ln(${a * a} - x^2)$ ?`, a: `$]-${a}, ${a}[$`, w: [`$]-\\infty, -${a}[ \\cup ]${a}, +\\infty[$`, `$[-${a}, ${a}]$`, `$]${a}, +\\infty[$`], x: `Il faut $${a * a} - x^2 > 0$, soit $|x| < ${a}$.` };
    if (t === 1) return { q: `Quel est l’ensemble de définition de $f : x \\mapsto \\sqrt{x^2 - ${a * a}}$ ?`, a: `$]-\\infty, -${a}] \\cup [${a}, +\\infty[$`, w: [`$]-\\infty, -${a}[ \\cup ]${a}, +\\infty[$`, `$[-${a}, ${a}]$`, `$[${a}, +\\infty[$`], x: `Il faut $x^2 \\geqslant ${a * a}$, soit $|x| \\geqslant ${a}$.` };
    if (t === 2) return { q: `Quel est l’ensemble de définition de $f : x \\mapsto \\ln\\left(\\dfrac{x - ${a}}{x + ${a}}\\right)$ ?`, a: `$]-\\infty, -${a}[ \\cup ]${a}, +\\infty[$`, w: [`$]-${a}, ${a}[$`, `$]${a}, +\\infty[$`, `$\\mathbb{R} \\setminus \\{-${a}\\}$`], x: `Le quotient doit être strictement positif : numérateur et dénominateur de même signe, c’est-à-dire $|x| > ${a}$.` };
    return { q: 'Quel est l’ensemble de définition de $f : x \\mapsto \\dfrac{1}{\\ln(x)}$ ?', a: '$]0, 1[ \\cup ]1, +\\infty[$', w: ['$]0, +\\infty[$', '$]1, +\\infty[$', '$\\mathbb{R} \\setminus \\{1\\}$'], x: 'Il faut $x > 0$ pour le logarithme et $\\ln(x) \\neq 0$, soit $x \\neq 1$.' }; },
  () => { const p = nz(-3, 3), c = ri(-5, 5);
    return { q: `Sur quel intervalle la fonction $f : x \\mapsto x^3${term(-3 * p, 'x^2')}${term(c, '')}$ est-elle convexe ?`, a: `$[${p}, +\\infty[$`,
      w: uniq([`$]-\\infty, ${p}]$`, `$[${-p}, +\\infty[$`, `$[${3 * p}, +\\infty[$`, `$]-\\infty, ${-p}]$`]).filter((x) => x !== `$[${p}, +\\infty[$`),
      x: `$f\'\'(x) = 6x ${p > 0 ? '-' : '+'} ${6 * Math.abs(p)} \\geqslant 0 \\iff x \\geqslant ${p}$.` }; },
  () => { const a = nz(-4, 4), c = ri(-6, 8), m = c - a * a;
    return { q: `Quel est le minimum sur $\\mathbb{R}$ de $f : x \\mapsto x^2${term(-2 * a, 'x')}${term(c, '')}$ ?`, a: $(m), w: uniq([c, c + a * a, -a * a, m - 1, a]).filter((x) => x !== m).map($),
      x: `Forme canonique : $f(x) = (x ${a > 0 ? '-' : '+'} ${Math.abs(a)})^2 ${m < 0 ? '-' : '+'} ${Math.abs(m)}$, minimum atteint en $${a}$.` }; },
  () => { const a = ri(0, 4), b = ri(a + 1, 7), ans = fr(a + b, 2);
    return { q: `On applique le théorème des accroissements finis à $f : x \\mapsto x^2$ sur $[${a}, ${b}]$. Le réel $c \\in\\ ]${a}, ${b}[$ obtenu vérifie :`, a: $(`c = ${ans}`),
      w: uniq([`c = ${a + b}`, `c = ${fr(b - a, 2)}`, `c = ${fr(b * b - a * a, 2)}`, `c = ${fr(a + b, 3)}`]).filter((x) => x !== `c = ${ans}`).map($),
      x: `$f(${b}) - f(${a}) = ${b * b - a * a} = 2c(${b} - ${a})$, d’où $c = ${ans}$.` }; },
];

// ------------------------------------------------------------------ chapitre 5
const C5 = [
  () => { const p = pick([2, 3]), eb = pick([1, 2, 3, -1, -2]), en = nz(-4, 6);
    if (eb === en) return null;
    const base = eb > 0 ? String(p ** eb) : `\\frac{1}{${p ** -eb}}`, N = en > 0 ? String(p ** en) : `\\frac{1}{${p ** -en}}`;
    const a = fr(en, eb);
    return { q: `Que vaut $\\log_{${base}}\\left(${N}\\right)$ ?`, a: $(a), w: uniq([fr(eb, en), fr(-en, eb), String(en * eb), fr(en, eb + (eb > 0 ? 1 : -1))]).filter((x) => x !== a).map($),
      x: `$${base} = ${p}^{${eb}}$ et $${N} = ${p}^{${en}}$, donc $\\log_{${base}}(${N}) = \\frac{${en}\\ln ${p}}{${eb}\\ln ${p}} = ${a}$.` }; },
  () => { const f = pick(['sin', 'cos', 'tan']), d = pick([3, 4, 5, 6, 7, 8]);
    const lo = f === 'cos' ? 0 : -d / 2, hi = f === 'cos' ? d : d / 2;
    let n; do n = ri(-2 * d, 2 * d); while ((n >= lo && n <= hi) || (f === 'tan' && 2 * n % d === 0 && (2 * n / d) % 2 !== 0) || n % d === 0);
    const th = (n * Math.PI) / d, v = f === 'sin' ? Math.asin(Math.sin(th)) : f === 'cos' ? Math.acos(Math.cos(th)) : Math.atan(Math.tan(th));
    const k = Math.round((v / Math.PI) * d);
    const ans = ang(k, d);
    return { q: `Que vaut $\\arc${f}\\left(\\${f}\\left(${ang(n, d)}\\right)\\right)$ ?`, a: $(ans), w: uniq([ang(n, d), ang(-k, d), ang(d - k, d), ang(k + d, d)]).filter((x) => x !== ans).map($),
      x: `$\\arc${f}$ est à valeurs dans $${f === 'cos' ? '[0, \\pi]' : f === 'sin' ? '[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]' : ']-\\frac{\\pi}{2}, \\frac{\\pi}{2}['}$ : on cherche l’angle de cet intervalle qui a ${f === 'cos' ? 'le même cosinus' : f === 'sin' ? 'le même sinus' : 'la même tangente'} que $${ang(n, d)}$, soit $${ans}$.` }; },
  () => { const [k, m, kt] = pick([[2, 3, '2'], [3, 2, '3'], [-1, 4, '-'], [-2, 3, '-2'], [2, 5, '2'], [-1, 7, '-']]);
    const v = k > 0 ? String(m ** k) : `\\frac{1}{${m ** -k}}`;
    return { q: `Que vaut $e^{${kt}\\ln ${m}}$ ?`, a: $(v), w: uniq([String(k * m), k > 0 ? `\\frac{1}{${m ** k}}` : String(m ** -k), String(k + m), String(m ** Math.abs(k) + 1)]).filter((x) => x !== v).map($),
      x: `$e^{${kt}\\ln ${m}} = e^{\\ln(${m}^{${k}})} = ${m}^{${k}}$.` }; },
  () => { const a = ri(2, 5), f = pick(['ch', 'sh']);
    const v = f === 'ch' ? fr(a * a + 1, 2 * a) : fr(a * a - 1, 2 * a);
    return { q: `Que vaut $\\mathrm{${f}}(\\ln ${a})$ ?`, a: $(v), w: uniq([f === 'ch' ? fr(a * a - 1, 2 * a) : fr(a * a + 1, 2 * a), fr(a + 1, 2), fr(a, 2), fr(a * a + 1, a)]).filter((x) => x !== v).map($),
      x: `$\\mathrm{${f}}(\\ln ${a}) = \\frac{e^{\\ln ${a}} ${f === 'ch' ? '+' : '-'} e^{-\\ln ${a}}}{2} = \\frac{${a} ${f === 'ch' ? '+' : '-'} \\frac{1}{${a}}}{2} = ${v}$.` }; },
  () => { let p, q; do { p = ri(2, 6); q = ri(2, 6); } while (p >= q);
    const ans = set(`\\ln ${p}`, `\\ln ${q}`);
    return { q: `L’ensemble des solutions réelles de $e^{2x} - ${p + q}e^{x} + ${p * q} = 0$ est :`, a: $(ans), w: [set(String(p), String(q)), set(`\\ln ${p + q}`), set(`-\\ln ${p}`, `-\\ln ${q}`), set(`\\ln ${q}`)].map($),
      x: `En posant $X = e^x > 0$ : $X^2 - ${p + q}X + ${p * q} = (X - ${p})(X - ${q}) = 0$, donc $e^x = ${p}$ ou $e^x = ${q}$.` }; },
  () => { const r = ri(1, 5), a = ri(1, 4), b = r * (r + a);
    return { q: `L’ensemble des solutions de $\\ln(x) + \\ln(x + ${a}) = \\ln(${b})$, d’inconnue $x \\in \\mathbb{R}$, est :`, a: $(set(String(r))), w: [set(String(-r - a), String(r)), set(String(-r - a)), set(fr(b, a + 1)), set(String(b - a))].filter((x) => x !== set(String(r))).map($),
      x: `Il faut $x > 0$. L’équation devient $x(x + ${a}) = ${b}$, de racines $${r}$ et $${-r - a}$ ; seule $${r}$ est admissible.` }; },
];

// ------------------------------------------------------------------ chapitre 6
const C6 = [
  () => { const n = ri(1, 4), a = ri(1, 3), v = fr(a ** (n + 1), n + 1);
    return { q: `Que vaut $\\displaystyle\\int_0^{${a}} x^{${n}}\\,dx$ ?`.replace('x^{1}', 'x'), a: $(v), w: uniq([fr(a ** n, n), fr(a ** (n + 1), n), String(n * a ** (n - 1)), String(a ** (n + 1))]).filter((x) => x !== v).map($),
      x: `Une primitive est $x \\mapsto \\frac{x^{${n + 1}}}{${n + 1}}$ : on obtient $\\frac{${a}^{${n + 1}}}{${n + 1}} = ${v}$.` }; },
  () => { const m = ri(1, 3), f = pick(['sin', 'cos']), t = pick([2, 1, 6]);
    if (f === 'sin' && t === 6) return null;
    const b = ang(1, t * m), mx = m === 1 ? 'x' : `${m}x`;
    const v = f === 'sin' ? fr(t === 2 ? 1 : 2, m) : t === 2 ? fr(1, m) : t === 1 ? '0' : fr(1, 2 * m);
    return { q: `Que vaut $\\displaystyle\\int_0^{${b}} \\${f}(${mx})\\,dx$ ?`, a: $(v), w: uniq([fr(-1, m), String(m), fr(2, m), fr(1, 2 * m), '0', fr(1, m)]).filter((x) => x !== v).map($),
      x: `Une primitive est $x \\mapsto ${f === 'sin' ? '-' : ''}\\frac{\\${f === 'sin' ? 'cos' : 'sin'}(${mx})}{${m}}$.`.replace('\\frac{\\cos(x)}{1}', '\\cos(x)').replace('\\frac{\\sin(x)}{1}', '\\sin(x)') }; },
  () => { const a = pick([2, 3, -1, -2]);
    const v = a > 0 ? `\\frac{e^{${a}} - 1}{${a}}` : `${a === -1 ? '1 - e^{-1}' : `\\frac{1 - e^{${a}}}{${-a}}`}`;
    return { q: `Que vaut $\\displaystyle\\int_0^{1} e^{${a === -1 ? '-' : a}x}\\,dx$ ?`, a: $(v),
      w: [a > 0 ? `e^{${a}} - 1` : `e^{${a}} - 1`, a === -1 ? 'e^{-1} + 1' : `${a}(e^{${a}} - 1)`, a === -1 ? '-e^{-1}' : `\\frac{e^{${a}}}{${Math.abs(a)}}`, `e^{${a}}`].map($),
      x: a === -1 ? 'Une primitive est $x \\mapsto -e^{-x}$ : on obtient $-e^{-1} + 1$.' : `Une primitive est $x \\mapsto \\frac{e^{${a}x}}{${a}}$ : on obtient $\\frac{e^{${a}} - 1}{${a}}$.` }; },
  () => { const a = ri(1, 3), m = ri(2, 4), b = a * m;
    return { q: `Que vaut $\\displaystyle\\int_{${a}}^{${b}} \\frac{dx}{x}$ ?`, a: $(`\\ln ${m}`), w: uniq([fr(b - a, a * b), `\\frac{1}{${m}}`, `\\ln ${b + a}`, String(m)]).map($),
      x: `$[\\ln x]_{${a}}^{${b}} = \\ln ${b} - \\ln ${a} = \\ln\\frac{${b}}{${a}} = \\ln ${m}$.` }; },
  () => { const [f, c, n, d] = pick([['atan', '1', 1, 4], ['atan', '\\sqrt{3}', 1, 3], ['atan', '\\frac{\\sqrt{3}}{3}', 1, 6], ['asin', '\\frac{1}{2}', 1, 6], ['asin', '\\frac{\\sqrt{2}}{2}', 1, 4], ['asin', '\\frac{\\sqrt{3}}{2}', 1, 3]]);
    const integrand = f === 'atan' ? '\\frac{dx}{1 + x^2}' : '\\frac{dx}{\\sqrt{1 - x^2}}';
    return { q: `Que vaut $\\displaystyle\\int_0^{${c}} ${integrand}$ ?`, a: $(ang(n, d)), w: [[1, 6], [1, 4], [1, 3], [1, 2]].filter(([a, b]) => b !== d).map(([a, b]) => $(ang(a, b))).concat(['$\\ln 2$']),
      x: `Une primitive est $\\arc${f === 'atan' ? 'tan' : 'sin'}$, et $\\arc${f === 'atan' ? 'tan' : 'sin'}\\left(${c}\\right) = ${ang(n, d)}$.` }; },
  () => { const a = ri(1, 3), k = ri(1, 5);
    return { q: `Que vaut $\\displaystyle\\int_{-${a}}^{${a}} (x^3 - ${k}x)\\,dx$ ?`, a: '$0$', w: uniq([fr(2 * a ** 4 - 4 * k * a * a, 4), fr(a ** 4, 2), fr(a ** 4, 4), String(-k * a * a), String(2 * k * a)]).filter((x) => x !== '0').map($),
      x: 'La fonction intégrée est impaire et l’intervalle est symétrique par rapport à $0$ : l’intégrale est nulle.' }; },
  () => pick([
    { q: 'Que vaut $\\displaystyle\\int_1^{e} \\ln(x)\\,dx$ ?', a: '$1$', w: ['$e - 1$', '$e$', '$\\frac{1}{e}$', '$0$'], x: 'Par parties avec $u = \\ln$, $v\' = 1$ : $[x\\ln x]_1^e - \\int_1^e 1\\,dx = e - (e - 1) = 1$.' },
    { q: 'Que vaut $\\displaystyle\\int_0^{\\pi} x\\sin(x)\\,dx$ ?', a: '$\\pi$', w: ['$0$', '$2$', '$-\\pi$', '$\\frac{\\pi}{2}$'], x: 'Par parties : $[-x\\cos x]_0^\\pi + \\int_0^\\pi \\cos x\\,dx = \\pi + 0$.' },
    { q: 'Que vaut $\\displaystyle\\int_0^{\\pi/2} x\\cos(x)\\,dx$ ?', a: '$\\frac{\\pi}{2} - 1$', w: ['$\\frac{\\pi}{2}$', '$1 - \\frac{\\pi}{2}$', '$\\frac{\\pi}{2} + 1$', '$0$'], x: 'Par parties : $[x\\sin x]_0^{\\pi/2} - \\int_0^{\\pi/2}\\sin x\\,dx = \\frac{\\pi}{2} - 1$.' },
    { q: 'Que vaut $\\displaystyle\\int_1^{e} x\\ln(x)\\,dx$ ?', a: '$\\frac{e^2 + 1}{4}$', w: ['$\\frac{e^2 - 1}{4}$', '$\\frac{e^2}{2}$', '$\\frac{e^2 + 1}{2}$', '$1$'], x: 'Par parties avec $u = \\ln x$, $v\' = x$ : $\\left[\\frac{x^2}{2}\\ln x\\right]_1^e - \\int_1^e \\frac{x}{2}\\,dx = \\frac{e^2}{2} - \\frac{e^2 - 1}{4}$.' },
    { q: 'Que vaut $\\displaystyle\\int_0^{1} \\frac{x}{1 + x^2}\\,dx$ ?', a: '$\\frac{\\ln 2}{2}$', w: ['$\\ln 2$', '$\\frac{\\pi}{4}$', '$\\frac{1}{2}$', '$2\\ln 2$'], x: 'Forme $\\frac{1}{2}\\frac{u\'}{u}$ avec $u = 1 + x^2$ : $\\frac{1}{2}[\\ln(1 + x^2)]_0^1$.' },
  ]),
];

// ------------------------------------------------------------------ chapitre 7
const eq1 = (a) => `y\'${term(a, 'y')}`;
const C7 = [
  () => { const a = nz(-3, 3), c = nz(-4, 4);
    const S = (k, e) => `${c === 1 ? '' : c === -1 ? '-' : c}${expo(e)}`.replace(/^(-?)1$/, '$1');
    return { q: `Soit $y$ la solution sur $\\mathbb{R}$ de $${eq1(a)} = 0$ telle que $y(0) = ${c}$. Pour tout $t \\in \\mathbb{R}$, $y(t)$ vaut :`, a: $(S(c, -a)),
      w: uniq([S(c, a), `${expo(-a)}${term(c - 1, '')}`, c !== 1 ? expo(-a) : `2${expo(-a)}`, `${c}${term(-a, 't')}`]).filter((x) => x && x !== S(c, -a)).map($),
      x: `Les solutions sont $t \\mapsto Ce^{${-a}t}$ ; la condition $y(0) = ${c}$ donne $C = ${c}$.` }; },
  () => { const a = nz(-4, 4), b = nz(-6, 6), v = fr(-b, a);
    return { q: `Quelle est la solution constante de $y\' = ${a === 1 ? '' : a === -1 ? '-' : a}y${term(b, '')}$ ?`, a: $(`t \\mapsto ${v}`), w: uniq([fr(b, a), fr(-a, b), String(b), fr(a, b)]).filter((x) => x !== v).map((x) => $(`t \\mapsto ${x}`)),
      x: `Une constante $K$ vérifie $0 = ${a}K ${b > 0 ? '+' : '-'} ${Math.abs(b)}$, soit $K = ${v}$.` }; },
  () => { const w = ri(2, 4), A = nz(-3, 3), B = nz(-4, 4) * (Math.random() < 0.5 ? w : 1);
    const cos = `\\cos(${w}t)`, sin = `\\sin(${w}t)`;
    const T = (ca, cb, f1 = cos, f2 = sin) => { const t1 = ca === '0' ? '' : `${ca === '1' ? '' : ca === '-1' ? '-' : ca}${f1}`; const sb = cb.startsWith('-'); const ab = sb ? cb.slice(1) : cb; return `${t1}${t1 ? (sb ? ' - ' : ' + ') : (sb ? '-' : '')}${ab === '1' ? '' : ab}${f2}`; };
    const ans = T(String(A), fr(B, w));
    return { q: `Soit $y$ la solution sur $\\mathbb{R}$ de $y\'\' + ${w * w}y = 0$ telle que $y(0) = ${A}$ et $y\'(0) = ${B}$. Alors $y(t) =$`, a: $(ans),
      w: uniq([T(String(A), String(B)), T(String(A), String(B * w)), T(fr(B, w), String(A)), T(String(-A), fr(B, w))]).filter((x) => x !== ans).map($),
      x: `$y(t) = A\\cos(${w}t) + B\\sin(${w}t)$ avec $y(0) = A = ${A}$ et $y\'(0) = ${w}B = ${B}$.` }; },
  () => { let r1, r2; do { r1 = nz(-3, 3); r2 = nz(-3, 3); } while (r1 >= r2);
    const p = -(r1 + r2), q = r1 * r2;
    const E = (a, b) => `t \\mapsto A${expo(a)} + B${expo(b)}`;
    return { q: `Les solutions réelles de $y\'\'${term(p, "y'")}${term(q, 'y')} = 0$ sont les fonctions suivantes, où $(A, B)$ décrit $\\mathbb{R}^2$ :`, a: $(E(r1, r2)),
      w: [...(r1 === -r2 ? [] : [E(-r1, -r2)]), `t \\mapsto (A + Bt)${expo(r1)}`, `t \\mapsto A\\cos(${Math.abs(r1) === 1 ? '' : Math.abs(r1)}t) + B\\sin(${Math.abs(r2) === 1 ? '' : Math.abs(r2)}t)`, E(r1, -r2)].filter((x) => x !== E(r1, r2)).map($),
      x: `Équation caractéristique $r^2${term(p, 'r')}${term(q, '')} = (r ${r1 > 0 ? '-' : '+'} ${Math.abs(r1)})(r ${r2 > 0 ? '-' : '+'} ${Math.abs(r2)}) = 0$ : deux racines réelles distinctes $${r1}$ et $${r2}$.` }; },
  () => { const r = nz(-3, 3), p = -2 * r, q = r * r;
    return { q: `Les solutions réelles de $y\'\'${term(p, "y'")}${term(q, 'y')} = 0$ sont les fonctions suivantes, où $(A, B)$ décrit $\\mathbb{R}^2$ :`, a: $(`t \\mapsto (A + Bt)${expo(r)}`),
      w: [`t \\mapsto (A + Bt)${expo(-r)}`, `t \\mapsto A${expo(r)} + B${expo(-r)}`, `t \\mapsto A${expo(r)}`, `t \\mapsto (A + Bt^2)${expo(r)}`].map($),
      x: `Le polynôme caractéristique est $(r ${r > 0 ? '-' : '+'} ${Math.abs(r)})^2$ : racine double $${r}$.` }; },
  () => { const al = nz(-2, 2), be = ri(1, 3), p = -2 * al, q = al * al + be * be;
    const B = be === 1 ? 't' : `${be}t`, Al = al === 1 ? 't' : al === -1 ? '-t' : `${al}t`;
    const ans = `t \\mapsto e^{${Al}}\\big(A\\cos(${B}) + B\\sin(${B})\\big)`;
    return { q: `Les solutions réelles de $y\'\'${term(p, "y'")}${term(q, 'y')} = 0$ sont les fonctions suivantes, où $(A, B)$ décrit $\\mathbb{R}^2$ :`, a: $(ans),
      w: [`t \\mapsto e^{${be === 1 ? '' : be}t}\\big(A\\cos(${Math.abs(al) === 1 ? '' : Math.abs(al)}t) + B\\sin(${Math.abs(al) === 1 ? '' : Math.abs(al)}t)\\big)`, `t \\mapsto e^{${al === 1 ? '-t' : al === -1 ? 't' : `${-al}t`}}\\big(A\\cos(${B}) + B\\sin(${B})\\big)`, `t \\mapsto A${al + be ? expo(al + be) : ''} + B${al - be ? expo(al - be) : ''}`, `t \\mapsto A\\cos(${B}) + B\\sin(${B})`].map($),
      x: `Racines $${al} \\pm ${be === 1 ? '' : be}i$ : partie réelle dans l’exponentielle, partie imaginaire dans le cosinus et le sinus.` }; },
  () => { let a, b; do { a = nz(-3, 3); b = nz(-3, 3); } while (a + b === 0 || a - b === 0);
    const C = (k) => { const f = fr(1, k); return `${f === '1' ? '' : f === '-1' ? '-' : f}${expo(b)}`; };
    return { q: `Quelle fonction est une solution particulière sur $\\mathbb{R}$ de $${eq1(a)} = ${expo(b)}$ ?`, a: $(`t \\mapsto ${C(a + b)}`),
      w: uniq([C(a - b), C(b), `${a + b === 1 ? '' : a + b === -1 ? '-' : a + b}${expo(b)}`, `${expo(b)}`]).filter((x) => x !== C(a + b)).map((x) => $(`t \\mapsto ${x}`)),
      x: `On cherche $y = K${expo(b)}$ : $K(${b} ${a > 0 ? '+' : '-'} ${Math.abs(a)})${expo(b)} = ${expo(b)}$, d’où $K = ${fr(1, a + b)}$.` }; },
];

// Les générateurs des Gammes n'ont pas toujours d'explication : on en ajoute une, pour le corrigé commenté.
const HINT = {
  sum: 'Formule classique (somme géométrique, binôme de Newton, factorielles)',
  trig: 'Valeur remarquable ou formule de trigonométrie, à retrouver sur le cercle trigonométrique',
  cplx: 'Calcul direct dans $\\mathbb{C}$ (quantité conjuguée ou forme exponentielle)',
  deriv: 'Règles de dérivation (somme, produit, quotient, composée)',
  lim: 'Limites usuelles, croissances comparées ou équivalents',
  prim: 'Primitive usuelle, que l’on vérifie en dérivant',
};
const GAMME = (id) => (GAMMES.find((g) => g.id === id)?.gens || []).map((g) => () => {
  const r = g();
  return r && (r.x ? r : { ...r, x: `${HINT[id] || 'Calcul direct'}. La bonne réponse est ${r.a}.` });
});
const GENS = {
  c1: [...C1, ...GAMME('sum')],
  c2: [...C2, ...C2.slice(0, 3), ...GAMME('trig')],
  c3: [...C3, ...GAMME('cplx')],
  c4: [...C4, ...GAMME('deriv').slice(0, 6), ...GAMME('lim').slice(0, 4)],
  c5: [...C5, ...C5.slice(0, 2), ...GAMME('lim').slice(4)],
  c6: [...C6, ...GAMME('prim')],
  c7: [...C7, ...C7],
};

/** Une question de cours (raw) d'un chapitre. */
export function courseRaw(ch) {
  const [q, a, w, x] = pick(QCM_COURSE[ch]);
  return { q, a, w, x, kind: 'cours' };
}
export function calcRaw(ch) {
  const gens = GENS[ch];
  for (let i = 0; i < 20; i++) {
    const r = pick(gens)();
    if (r) return { ...r, kind: 'calcul' };
  }
  return null;
}

export const QCM_BILAN = { id: 'bilan', n: 0, name: 'Bilan de tous les chapitres', short: 'Bilan', icon: '🎯' };
export const qcmChapter = (id) => (id === 'bilan' ? QCM_BILAN : QCM_CHAPTERS.find((c) => c.id === id));

/**
 * Compose un QCM de `n` questions : pour un chapitre, 70 % du chapitre (moitié cours,
 * moitié calculs) et 30 % de rappels des chapitres précédents ; pour un bilan, tous
 * les chapitres jusqu'à `upto`.
 */
export function buildQcm(chId, { n = 10, rappels = true, upto = 'c7' } = {}) {
  const idx = QCM_CHAPTERS.findIndex((c) => c.id === chId);
  const prev = QCM_CHAPTERS.slice(0, Math.max(0, idx)).map((c) => c.id);
  const all = QCM_CHAPTERS.slice(0, QCM_CHAPTERS.findIndex((c) => c.id === upto) + 1).map((c) => c.id);
  const plan = [];
  if (chId === 'bilan') {
    const order = shuffle(all);
    for (let i = 0; i < n; i++) plan.push([order[i % order.length], i % 2 ? 'calcul' : 'cours']);
  } else {
    const nr = rappels && prev.length ? Math.round(n * 0.3) : 0, nc = n - nr;
    for (let i = 0; i < nc; i++) plan.push([chId, i < Math.ceil(nc / 2) ? 'cours' : 'calcul']);
    for (let i = 0; i < nr; i++) plan.push([pick(prev), Math.random() < 0.5 ? 'cours' : 'calcul']);
  }
  const out = [], seen = new Set();
  for (const [ch, kind] of plan) {
    for (let tries = 0; tries < 25; tries++) {
      const raw = kind === 'cours' && tries < 20 ? courseRaw(ch) : calcRaw(ch);
      const q = raw && toChoices(raw);
      if (!q || seen.has(q.q) || q.choices.some((c) => !c || c.includes('undefined') || c.includes('NaN'))) continue;
      seen.add(q.q);
      out.push({ ...q, ch, kind: raw.kind });
      break;
    }
  }
  // cours d'abord, puis calculs, rappels mêlés (comme sur les sujets)
  return chId === 'bilan' ? shuffle(out) : [...shuffle(out.filter((q) => q.ch === chId)), ...shuffle(out.filter((q) => q.ch !== chId))];
}

/** Banque infinie (quiz en direct, défis) pour un chapitre. */
export function qcmStream(chId) {
  return () => {
    const ch = chId === 'bilan' ? pick(QCM_CHAPTERS).id : chId;
    for (let i = 0; i < 20; i++) {
      const raw = Math.random() < 0.5 ? courseRaw(ch) : calcRaw(ch);
      const q = raw && toChoices(raw);
      if (q && !q.choices.some((c) => c.includes('undefined') || c.includes('NaN'))) return q;
    }
    return null;
  };
}

/** Note sur 20 au barème du prof : +2 juste, −2/3 faux, 0 blanc (pour 10 questions), arrondie au demi-point. */
export function qcmNote(answers, questions) {
  const n = questions.length || 1, pt = 20 / n;
  let ok = 0, ko = 0, blank = 0;
  questions.forEach((q, i) => { const c = answers[i]; if (c == null) blank++; else if (q.choices[c] === q.a) ok++; else ko++; });
  const raw = ok * pt - ko * (pt / 3);
  const note = Math.max(0, Math.round(raw * 2) / 2);
  return { ok, ko, blank, raw, note };
}

export { QCM_CHAPTERS };
