// Gammes de calcul : des questions générées à l'infini (QCM à 4 choix), vérifiées
// par Epsilon, sans IA. Chaque générateur rend { q, a, w: [mauvaises réponses], x? }
// où q, a, w et x (explication) sont du texte avec des formules $…$ (KaTeX).

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const nz = (a, b) => { let v; do v = ri(a, b); while (v === 0); return v; };
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Fraction réduite en LaTeX. */
export function fr(n, d = 1) {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1; n /= g; d /= g;
  if (d === 1) return String(n);
  return `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;
}
/** Coefficient devant un symbole : 1·x → x, −1·x → −x. */
const co = (c, s) => (c === 1 ? s : c === -1 ? `-${s}` : `${c}${s}`);
/** ax+b */
const lin = (a, b, v = 'x') => `${co(a, v)}${b > 0 ? `+${b}` : b < 0 ? b : ''}`;
/** Polynôme / DL : termes [num, den, puissance], o(x^n) facultatif. */
function poly(terms, o, v = 'x') {
  let out = '';
  for (const [n0, d0, p] of terms) {
    if (!n0) continue;
    let n = n0, d = d0;
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d) || 1; n /= g; d /= g;
    const neg = n < 0, an = Math.abs(n);
    const x = p === 0 ? '' : p === 1 ? v : `${v}^{${p}}`;
    let c;
    if (d === 1) c = p > 0 && an === 1 ? x : `${an}${x}`;
    else c = p > 0 && an === 1 ? `\\frac{${x}}{${d}}` : `\\frac{${an}}{${d}}${x}`;
    out += out ? (neg ? ` - ${c}` : ` + ${c}`) : (neg ? `-${c}` : c);
  }
  if (!out) out = '0';
  if (o != null) out += ` + o(${o === 1 ? v : `${v}^{${o}}`})`;
  return out;
}
const $ = (t) => `$${t}$`;
const pw = (p) => (p === 1 ? 'x' : `x^{${p}}`);
const pm = (m) => `\\begin{pmatrix}${m.map((r) => r.join(' & ')).join(' \\\\ ')}\\end{pmatrix}`;

// ------------------------------------------------------------------ dérivées
const DERIV = [
  () => { const n = ri(2, 3), a = pick([-2, -1, 2, 3]);
    const e = `e^{${co(a, 'x')}}`;
    const xn = pw(n - 1);
    return { q: `Dérivée de $f(x)=x^{${n}}${e}$`, a: $(`${xn}(${n}${a > 0 ? '+' : '-'}${co(Math.abs(a), 'x')})${e}`),
      w: [$(`${n * a}${xn}${e}`), $(`${xn}(${n}${a > 0 ? '-' : '+'}${co(Math.abs(a), 'x')})${e}`), $(`x^{${n}}(${n}${a > 0 ? '+' : '-'}${co(Math.abs(a), 'x')})${e}`)],
      x: 'Produit : $(uv)\' = u\'v + uv\'$, puis on factorise.' }; },
  () => { const a = ri(2, 5), b = ri(1, 7);
    return { q: `Dérivée de $f(x)=\\ln(${lin(a, b)})$`, a: $(`\\frac{${a}}{${lin(a, b)}}`), w: [$(`\\frac{1}{${lin(a, b)}}`), $(`\\frac{${a}}{(${lin(a, b)})^2}`), $(`\\frac{1}{${a}(${lin(a, b)})}`)], x: '$(\\ln u)\' = u\'/u$.' }; },
  () => { const a = ri(2, 5), b = ri(1, 9), u = `\\sqrt{${lin(a, b)}}`;
    const ans = a % 2 ? `\\frac{${a}}{2${u}}` : `\\frac{${a / 2}}{${u}}`;
    return { q: `Dérivée de $f(x)=${u}$`, a: $(ans), w: [$(`\\frac{1}{2${u}}`), $(a % 2 ? `\\frac{${a}}{${u}}` : `\\frac{${a * 2}}{${u}}`), $(`${a}${u}`), $(`\\frac{${a}}{2(${lin(a, b)})}`)], x: '$(\\sqrt u)\' = \\dfrac{u\'}{2\\sqrt u}$.' }; },
  () => { const a = ri(2, 5);
    return { q: `Dérivée de $f(x)=\\arctan(${a}x)$`, a: $(`\\frac{${a}}{1+${a * a}x^2}`), w: [$(`\\frac{1}{1+${a * a}x^2}`), $(`\\frac{${a}}{1+${a}x^2}`), $(`\\frac{${a}}{\\sqrt{1-${a * a}x^2}}`)], x: '$(\\arctan u)\' = \\dfrac{u\'}{1+u^2}$.' }; },
  () => { const a = ri(1, 6);
    return { q: `Dérivée de $f(x)=\\dfrac{1}{x^2+${a}}$`, a: $(`-\\frac{2x}{(x^2+${a})^2}`), w: [$(`\\frac{2x}{(x^2+${a})^2}`), $(`-\\frac{1}{(x^2+${a})^2}`), $(`-\\frac{2x}{x^2+${a}}`)], x: '$(1/u)\' = -u\'/u^2$.' }; },
  () => ({ q: 'Dérivée de $f(x)=x\\ln x$', a: '$\\ln x + 1$', w: ['$\\ln x$', '$\\frac{1}{x}$', '$\\ln x - 1$'], x: 'Produit : $1\\cdot\\ln x + x\\cdot\\frac1x$.' }),
  () => { const a = ri(2, 4), b = nz(-5, 5), n = ri(3, 6);
    return { q: `Dérivée de $f(x)=(${lin(a, b)})^{${n}}$`, a: $(`${n * a}(${lin(a, b)})^{${n - 1}}`), w: [$(`${n}(${lin(a, b)})^{${n - 1}}`), $(`${n * a}(${lin(a, b)})^{${n}}`), $(`${a}(${lin(a, b)})^{${n - 1}}`)], x: '$(u^n)\' = n u\' u^{n-1}$.' }; },
  () => ({ q: 'Dérivée de $f(x)=\\tan x$', a: '$1+\\tan^2 x$', w: ['$-\\frac{1}{\\cos^2 x}$', '$\\frac{1}{\\sin^2 x}$', '$1-\\tan^2 x$'], x: '$\\tan\' = 1+\\tan^2 = \\frac{1}{\\cos^2}$.' }),
  () => { let a, b, c, d; do { a = nz(-4, 4); b = ri(-5, 5); c = ri(1, 4); d = nz(-5, 5); } while (a * d - b * c === 0);
    const k = a * d - b * c, den = `(${lin(c, d)})^2`, F = (n, dd) => `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${dd}}`;
    return { q: `Dérivée de $f(x)=\\dfrac{${lin(a, b)}}{${lin(c, d)}}$`, a: $(F(k, den)), w: [$(F(-k, den)), $(F(a * d + b * c, den)), $(F(k, lin(c, d)))], x: 'Homographique : $f\'(x)=\\dfrac{ad-bc}{(cx+d)^2}$.' }; },
  () => ({ q: 'Dérivée de $f(x)=\\arcsin x$ sur $]-1,1[$', a: '$\\frac{1}{\\sqrt{1-x^2}}$', w: ['$-\\frac{1}{\\sqrt{1-x^2}}$', '$\\frac{1}{1+x^2}$', '$\\frac{1}{\\sqrt{1+x^2}}$'] }),
  () => ({ q: 'Dérivée de $f(x)=x^x$ sur $\\mathbb{R}_+^*$', a: '$(\\ln x + 1)\\,x^x$', w: ['$x\\cdot x^{x-1}$', '$x^x\\ln x$', '$(\\ln x - 1)\\,x^x$'], x: '$x^x = e^{x\\ln x}$ puis $(e^u)\' = u\'e^u$.' }),
  () => { const a = ri(2, 4), xa = `x^{${a}}`, xd = pw(a - 1);
    return { q: `Dérivée de $f(x)=\\cos(${xa})$`, a: $(`-${a}${xd}\\sin(${xa})`), w: [$(`${a}${xd}\\sin(${xa})`), $(`-\\sin(${xa})`), $(`-\\sin(${a}${xd})`)] }; },
  () => { const a = ri(2, 5);
    return { q: `Dérivée de $f(x)=\\mathrm{ch}(${a}x)$`, a: $(`${a}\\,\\mathrm{sh}(${a}x)`), w: [$(`-${a}\\,\\mathrm{sh}(${a}x)`), $(`\\mathrm{sh}(${a}x)`), $(`${a}\\,\\mathrm{ch}(${a}x)`)] }; },
  () => { const a = ri(2, 5), e = `e^{-x^2/${a}}`, c = a === 2 ? 'x' : a === 4 ? '\\frac{x}{2}' : `\\frac{2x}{${a}}`;
    return { q: `Dérivée de $f(x)=${e}$`, a: $(`-${c}${e}`), w: [$(e), $(`${c}${e}`), $(`-\\frac{x^2}{${a}}${e}`)] }; },
];

// ---------------------------------------------------------------- primitives
const PRIM = [
  () => { const a = pick([-3, -2, 2, 3, 4, 5]);
    return { q: `Une primitive de $e^{${co(a, 'x')}}$`, a: $(`${a < 0 ? '-' : ''}\\frac{1}{${Math.abs(a)}}e^{${co(a, 'x')}}`), w: [$(`${a}e^{${co(a, 'x')}}`), $(`e^{${co(a, 'x')}}`), $(`\\frac{e^{${co(a, 'x')}+1}}{${co(a, 'x')}+1}`)], x: 'On divise par le coefficient de $x$.' }; },
  () => { const a = ri(2, 5), b = nz(-6, 6);
    return { q: `Une primitive de $\\dfrac{1}{${lin(a, b)}}$`, a: $(`\\frac{1}{${a}}\\ln|${lin(a, b)}|`), w: [$(`\\ln|${lin(a, b)}|`), $(`${a}\\ln|${lin(a, b)}|`), $(`-\\frac{1}{${a}(${lin(a, b)})^2}`)], x: '$\\int \\frac{u\'}{u} = \\ln|u|$.' }; },
  () => { const a = ri(2, 6), s = pick(['cos', 'sin']);
    const r = s === 'cos' ? `\\frac{1}{${a}}\\sin(${a}x)` : `-\\frac{1}{${a}}\\cos(${a}x)`;
    const w = s === 'cos' ? [`-\\frac{1}{${a}}\\sin(${a}x)`, `${a}\\sin(${a}x)`, `\\sin(${a}x)`] : [`\\frac{1}{${a}}\\cos(${a}x)`, `-${a}\\cos(${a}x)`, `-\\cos(${a}x)`];
    return { q: `Une primitive de $\\${s}(${a}x)$`, a: $(r), w: w.map($) }; },
  () => ({ q: 'Une primitive de $x\\,e^{x^2}$', a: '$\\frac{1}{2}e^{x^2}$', w: ['$e^{x^2}$', '$2e^{x^2}$', '$\\frac{x^2}{2}e^{x^2}$'], x: 'Forme $u\'e^u$ à un facteur près : $u=x^2$, $u\'=2x$.' }),
  () => { const a = ri(2, 5);
    return { q: `Une primitive de $\\dfrac{1}{${a * a}+x^2}$`, a: $(`\\frac{1}{${a}}\\arctan\\frac{x}{${a}}`), w: [$(`\\arctan\\frac{x}{${a}}`), $(`\\frac{1}{${a * a}}\\arctan\\frac{x}{${a}}`), $(`\\frac{1}{${a}}\\arctan(${a}x)`)], x: 'On écrit $\\dfrac{1}{a^2}\\cdot\\dfrac{1}{1+(x/a)^2}$.' }; },
  () => ({ q: 'Une primitive de $\\dfrac{1}{\\sqrt{1-x^2}}$', a: '$\\arcsin x$', w: ['$\\arccos x$', '$\\arctan x$', '$-\\sqrt{1-x^2}$'] }),
  () => ({ q: 'Une primitive de $\\ln x$', a: '$x\\ln x - x$', w: ['$\\frac{1}{x}$', '$x\\ln x$', '$\\frac{(\\ln x)^2}{2}$'], x: 'Intégration par parties avec $u=\\ln x$, $v\'=1$.' }),
  () => ({ q: 'Une primitive de $\\tan x$ sur $]-\\frac{\\pi}{2},\\frac{\\pi}{2}[$', a: '$-\\ln(\\cos x)$', w: ['$\\ln(\\cos x)$', '$1+\\tan^2 x$', '$\\ln(\\sin x)$'], x: '$\\tan = \\dfrac{\\sin}{\\cos} = -\\dfrac{u\'}{u}$ avec $u=\\cos$.' }),
  () => { const a = ri(1, 9);
    return { q: `Une primitive de $\\dfrac{x}{x^2+${a}}$`, a: $(`\\frac{1}{2}\\ln(x^2+${a})`), w: [$(`\\ln(x^2+${a})`), $(`2\\ln(x^2+${a})`), $(`\\arctan\\frac{x}{${a}}`)] }; },
  () => { const n = ri(2, 5);
    return { q: `Une primitive de $\\sin x\\cos^{${n}} x$`, a: $(`-\\frac{\\cos^{${n + 1}} x}{${n + 1}}`), w: [$(`\\frac{\\cos^{${n + 1}} x}{${n + 1}}`), $(`\\frac{\\sin^{${n + 1}} x}{${n + 1}}`), $(`-\\frac{\\cos^{${n - 1}} x}{${n - 1}}`)], x: 'Forme $-u\'u^n$ avec $u=\\cos x$.' }; },
  () => ({ q: 'Une primitive de $\\dfrac{1}{\\sqrt{x}}$', a: '$2\\sqrt{x}$', w: ['$\\frac{1}{2}\\sqrt{x}$', '$-\\frac{1}{2x\\sqrt x}$', '$\\sqrt{x}$'] }),
  () => ({ q: 'Une primitive de $x\\,e^{x}$', a: '$(x-1)e^x$', w: ['$(x+1)e^x$', '$\\frac{x^2}{2}e^x$', '$x e^x$'], x: 'Par parties : $u=x$, $v\'=e^x$.' }),
  () => { const n = ri(2, 6), k = n - 1, d = `${k === 1 ? '' : k}${pw(k)}`;
    return { q: `Une primitive de $\\dfrac{1}{x^{${n}}}$`, a: $(`-\\frac{1}{${d}}`), w: [$(`\\frac{1}{${d}}`), $(`-\\frac{${n}}{x^{${n + 1}}}`), $(`\\frac{1}{${n + 1}x^{${n + 1}}}`)] }; },
  () => { const a = ri(2, 5);
    return { q: `Une primitive de $\\mathrm{sh}(${a}x)$`, a: $(`\\frac{1}{${a}}\\mathrm{ch}(${a}x)`), w: [$(`-\\frac{1}{${a}}\\mathrm{ch}(${a}x)`), $(`${a}\\,\\mathrm{ch}(${a}x)`), $(`\\frac{1}{${a}}\\mathrm{sh}(${a}x)`)] }; },
  () => ({ q: 'Une primitive de $\\cos^2 x$', a: '$\\frac{x}{2}+\\frac{\\sin 2x}{4}$', w: ['$\\frac{\\cos^3 x}{3}$', '$\\frac{x}{2}-\\frac{\\sin 2x}{4}$', '$\\frac{\\sin^2 x}{2}$'], x: 'Linéarisation : $\\cos^2 x = \\frac{1+\\cos 2x}{2}$.' }),
];

// ------------------------------------------------------------------- limites
function ratioLimit(q, a, b, x) {
  return { q, a: $(fr(a, b)), w: [$(fr(b, a)), $(fr(a * a, b)), $(fr(-a, b)), '$1$', '$0$', '$+\\infty$'], x };
}
const LIM = [
  () => { const a = ri(1, 7), b = ri(2, 7); return ratioLimit(`$\\displaystyle\\lim_{x\\to 0}\\frac{\\sin(${a === 1 ? '' : a}x)}{${b}x}$`, a, b, '$\\sin u \\sim u$ en $0$.'); },
  () => { const a = ri(1, 7), b = ri(2, 7); return ratioLimit(`$\\displaystyle\\lim_{x\\to 0}\\frac{e^{${a === 1 ? '' : a}x}-1}{${b}x}$`, a, b, '$e^u - 1 \\sim u$ en $0$.'); },
  () => { const a = ri(1, 7), b = ri(2, 7); return ratioLimit(`$\\displaystyle\\lim_{x\\to 0}\\frac{\\ln(1+${a === 1 ? '' : a}x)}{${b}x}$`, a, b, '$\\ln(1+u) \\sim u$ en $0$.'); },
  () => { const a = ri(1, 6), b = ri(2, 7); return ratioLimit(`$\\displaystyle\\lim_{x\\to 0}\\frac{\\tan(${a === 1 ? '' : a}x)}{\\sin(${b}x)}$`, a, b); },
  () => { const a = ri(1, 5);
    return { q: `$\\displaystyle\\lim_{x\\to 0}\\frac{1-\\cos(${a === 1 ? '' : a}x)}{x^2}$`, a: $(fr(a * a, 2)), w: [$(fr(a, 2)), $(String(a * a)), $(fr(-a * a, 2)), '$0$'], x: '$1-\\cos u \\sim \\frac{u^2}{2}$.' }; },
  () => { const a = nz(-4, 4);
    return { q: `$\\displaystyle\\lim_{x\\to +\\infty}\\left(1${a > 0 ? '+' : '-'}\\frac{${Math.abs(a)}}{x}\\right)^{x}$`, a: $(a === 1 ? 'e' : `e^{${a}}`), w: ['$1$', '$+\\infty$', $(`e^{${-a}}`), $(a === 1 ? 'e^{2}' : 'e')].filter((t) => t !== $(a === 1 ? 'e' : `e^{${a}}`)), x: '$x\\ln(1+\\frac{a}{x}) \\to a$.' }; },
  () => { const a = ri(1, 6), b = ri(2, 6), c = nz(-5, 5);
    return ratioLimit(`$\\displaystyle\\lim_{x\\to +\\infty}\\frac{${a === 1 ? '' : a}x^2${c > 0 ? '+' : ''}${c}x}{${b}x^2+1}$`, a, b, 'Rapport des termes de plus haut degré.'); },
  () => { const a = pick([2, 4, 6, -2, 3, 1]);
    return { q: `$\\displaystyle\\lim_{x\\to +\\infty}\\sqrt{x^2${a > 0 ? '+' : ''}${a === 1 ? '' : a}x}-x$`, a: $(fr(a, 2)), w: [$(String(a)), '$0$', '$+\\infty$', $(fr(-a, 2))], x: 'Quantité conjuguée : $\\frac{ax}{\\sqrt{x^2+ax}+x}$.' }; },
  () => { const t = pick([
      ['\\lim_{x\\to 0^+} x\\ln x', '0'], ['\\lim_{x\\to +\\infty} \\frac{\\ln x}{\\sqrt x}', '0'], ['\\lim_{x\\to +\\infty} \\frac{e^x}{x^5}', '+\\infty'],
      ['\\lim_{x\\to -\\infty} x^3 e^{x}', '0'], ['\\lim_{x\\to 0^+} \\frac{e^{-1/x}}{x}', '0'], ['\\lim_{x\\to +\\infty} \\frac{x^{10}}{2^x}', '0'], ['\\lim_{x\\to 0^+} x^x', '1'],
      ['\\lim_{x\\to 0^+} \\frac{\\ln x}{x}', '-\\infty'],
    ]);
    return { q: `$\\displaystyle ${t[0]}$`, a: $(t[1]), w: ['$0$', '$1$', '$+\\infty$', '$-\\infty$'].filter((x) => x !== $(t[1])), x: 'Croissances comparées.' }; },
  () => { const a = ri(1, 6);
    return { q: `$\\displaystyle\\lim_{n\\to +\\infty} n\\sin\\frac{${a}}{n}$`, a: $(String(a)), w: ['$0$', '$1$', $(fr(1, a === 1 ? 2 : a)), '$+\\infty$'].filter((x) => x !== $(String(a))) }; },
  () => { const a = pick([2, 3, 4, 5]);
    return { q: `$\\displaystyle\\lim_{x\\to 0}\\frac{(1+x)^{${a}}-1}{x}$`, a: $(String(a)), w: ['$1$', '$0$', $(String(a - 1)), $(String(a * a))] }; },
  () => ({ q: '$\\displaystyle\\lim_{x\\to 1}\\frac{\\ln x}{x-1}$', a: '$1$', w: ['$0$', '$-1$', '$+\\infty$'] }),
  () => ({ q: '$\\displaystyle\\lim_{x\\to 0}\\frac{\\sin x - x}{x^3}$', a: '$-\\frac{1}{6}$', w: ['$\\frac{1}{6}$', '$0$', '$-\\frac{1}{3}$'], x: '$\\sin x = x - \\frac{x^3}{6} + o(x^3)$.' }),
  () => ({ q: '$\\displaystyle\\lim_{x\\to 0}\\frac{e^x - 1 - x}{x^2}$', a: '$\\frac{1}{2}$', w: ['$1$', '$0$', '$2$'], x: '$e^x = 1 + x + \\frac{x^2}{2} + o(x^2)$.' }),
];

// ----------------------------------------------------------------- DL en 0
const DL = [
  () => { const a = pick([-3, -2, 2, 3]);
    return { q: `DL à l'ordre 2 en $0$ de $e^{${a}x}$`, a: $(poly([[1, 1, 0], [a, 1, 1], [a * a, 2, 2]], 2)), w: [$(poly([[1, 1, 0], [a, 1, 1], [a * a, 1, 2]], 2)), $(poly([[1, 1, 0], [a, 1, 1], [a, 2, 2]], 2)), $(poly([[1, 1, 0], [a, 1, 1], [-a * a, 2, 2]], 2))] }; },
  () => { const a = pick([2, 3, -2, 1]);
    return { q: `DL à l'ordre 2 en $0$ de $\\ln(1${a > 0 ? '+' : '-'}${Math.abs(a) === 1 ? '' : Math.abs(a)}x)$`, a: $(poly([[a, 1, 1], [-a * a, 2, 2]], 2)), w: [$(poly([[a, 1, 1], [a * a, 2, 2]], 2)), $(poly([[a, 1, 1], [-a * a, 1, 2]], 2)), $(poly([[1, 1, 0], [a, 1, 1], [-a * a, 2, 2]], 2))] }; },
  () => { const a = ri(1, 4);
    return { q: `DL à l'ordre 3 en $0$ de $\\cos(${a === 1 ? '' : a}x)$`, a: $(poly([[1, 1, 0], [-a * a, 2, 2]], 3)), w: [$(poly([[1, 1, 0], [a * a, 2, 2]], 3)), $(poly([[1, 1, 0], [-a, 2, 2]], 3)), $(poly([[1, 1, 0], [-a * a, 1, 2]], 3))], x: '$\\cos u = 1 - \\frac{u^2}{2} + o(u^3)$ (fonction paire).' }; },
  () => { const a = ri(1, 3);
    return { q: `DL à l'ordre 3 en $0$ de $\\sin(${a === 1 ? '' : a}x)$`, a: $(poly([[a, 1, 1], [-(a ** 3), 6, 3]], 3)), w: [$(poly([[a, 1, 1], [a ** 3, 6, 3]], 3)), $(poly([[a, 1, 1], [-a, 6, 3]], 3)), $(poly([[a, 1, 1], [-(a ** 3), 3, 3]], 3))] }; },
  () => { const a = pick([-3, -2, -1, 2, 3]);
    return { q: `DL à l'ordre 2 en $0$ de $\\dfrac{1}{1${a > 0 ? '-' : '+'}${Math.abs(a) === 1 ? '' : Math.abs(a)}x}$`, a: $(poly([[1, 1, 0], [a, 1, 1], [a * a, 1, 2]], 2)), w: [$(poly([[1, 1, 0], [-a, 1, 1], [a * a, 1, 2]], 2)), $(poly([[1, 1, 0], [a, 1, 1], [a * a, 2, 2]], 2)), $(poly([[1, 1, 0], [a, 1, 1], [a, 1, 2]], 2))] }; },
  () => ({ q: 'DL à l\'ordre 2 en $0$ de $\\sqrt{1+x}$', a: $(poly([[1, 1, 0], [1, 2, 1], [-1, 8, 2]], 2)), w: [$(poly([[1, 1, 0], [1, 2, 1], [1, 8, 2]], 2)), $(poly([[1, 1, 0], [1, 2, 1], [-1, 4, 2]], 2)), $(poly([[1, 1, 0], [-1, 2, 1], [-1, 8, 2]], 2))], x: '$(1+x)^\\alpha = 1+\\alpha x+\\frac{\\alpha(\\alpha-1)}{2}x^2+o(x^2)$.' }),
  () => { const al = pick([-2, -3, 3, 4]);
    return { q: `DL à l'ordre 2 en $0$ de $(1+x)^{${al}}$`, a: $(poly([[1, 1, 0], [al, 1, 1], [al * (al - 1), 2, 2]], 2)), w: [$(poly([[1, 1, 0], [al, 1, 1], [al * (al + 1), 2, 2]], 2)), $(poly([[1, 1, 0], [al, 1, 1], [al * (al - 1), 1, 2]], 2)), $(poly([[1, 1, 0], [-al, 1, 1], [al * (al - 1), 2, 2]], 2))] }; },
  () => ({ q: 'DL à l\'ordre 3 en $0$ de $\\tan x$', a: $(poly([[1, 1, 1], [1, 3, 3]], 3)), w: [$(poly([[1, 1, 1], [-1, 3, 3]], 3)), $(poly([[1, 1, 1], [1, 6, 3]], 3)), $(poly([[1, 1, 1], [1, 2, 3]], 3))] }),
  () => ({ q: 'DL à l\'ordre 3 en $0$ de $e^x\\sin x$', a: $(poly([[1, 1, 1], [1, 1, 2], [1, 3, 3]], 3)), w: [$(poly([[1, 1, 1], [1, 1, 2], [1, 6, 3]], 3)), $(poly([[1, 1, 1], [1, 1, 2], [-1, 3, 3]], 3)), $(poly([[1, 1, 1], [-1, 1, 2], [1, 3, 3]], 3))], x: 'Produit des DL : $(1+x+\\frac{x^2}{2})(x-\\frac{x^3}{6})$.' }),
  () => ({ q: 'DL à l\'ordre 3 en $0$ de $\\arctan x$', a: $(poly([[1, 1, 1], [-1, 3, 3]], 3)), w: [$(poly([[1, 1, 1], [1, 3, 3]], 3)), $(poly([[1, 1, 1], [-1, 6, 3]], 3)), $(poly([[1, 1, 1], [1, 6, 3]], 3))] }),
  () => ({ q: 'DL à l\'ordre 4 en $0$ de $\\dfrac{1}{1+x^2}$', a: $(poly([[1, 1, 0], [-1, 1, 2], [1, 1, 4]], 4)), w: [$(poly([[1, 1, 0], [1, 1, 2], [1, 1, 4]], 4)), $(poly([[1, 1, 0], [-1, 1, 2], [-1, 1, 4]], 4)), $(poly([[1, 1, 0], [-1, 2, 2], [1, 4, 4]], 4))] }),
  () => ({ q: 'DL à l\'ordre 3 en $0$ de $\\mathrm{sh}\\,x$', a: $(poly([[1, 1, 1], [1, 6, 3]], 3)), w: [$(poly([[1, 1, 1], [-1, 6, 3]], 3)), $(poly([[1, 1, 1], [1, 3, 3]], 3)), $(poly([[1, 1, 0], [1, 2, 2]], 3))] }),
  () => ({ q: 'DL à l\'ordre 2 en $0$ de $\\ln(1+x)\\,e^{x}$', a: $(poly([[1, 1, 1], [1, 2, 2]], 2)), w: [$(poly([[1, 1, 1], [-1, 2, 2]], 2)), $(poly([[1, 1, 1], [3, 2, 2]], 2)), $(poly([[1, 1, 0], [1, 1, 1], [1, 2, 2]], 2))], x: '$(x-\\frac{x^2}{2})(1+x) = x + \\frac{x^2}{2} + o(x^2)$.' }),
  () => ({ q: 'Équivalent en $0$ de $\\cos x - 1$', a: '$-\\frac{x^2}{2}$', w: ['$\\frac{x^2}{2}$', '$-x$', '$-x^2$'] }),
];

// ------------------------------------------------------------------ complexes
const cx = (re, im) => {
  if (!im) return String(re);
  const i = im === 1 ? 'i' : im === -1 ? '-i' : `${im}i`;
  if (!re) return i;
  return `${re}${im > 0 ? '+' : ''}${i}`;
};
const TRIPLES = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10], [8, 15, 17], [1, 1, null], [1, 2, null], [2, 3, null], [1, 3, null]];
const ARGS = [['1+i', '\\frac{\\pi}{4}'], ['1-i', '-\\frac{\\pi}{4}'], ['-1+i\\sqrt{3}', '\\frac{2\\pi}{3}'], ['\\sqrt{3}+i', '\\frac{\\pi}{6}'], ['-2', '\\pi'], ['-3i', '-\\frac{\\pi}{2}'], ['1+i\\sqrt{3}', '\\frac{\\pi}{3}'], ['-\\sqrt{3}-i', '-\\frac{5\\pi}{6}'], ['-1-i', '-\\frac{3\\pi}{4}'], ['5i', '\\frac{\\pi}{2}'], ['\\sqrt{3}-i', '-\\frac{\\pi}{6}']];
const CPLX = [
  () => { const [a0, b0, c] = pick(TRIPLES), a = a0 * pick([1, -1]), b = b0 * pick([1, -1]);
    const m = c ? String(c) : `\\sqrt{${a * a + b * b}}`;
    return { q: `Module de $z=${cx(a, b)}$`, a: $(m), w: [$(String(Math.abs(a) + Math.abs(b))), $(String(a * a + b * b)), $(`\\sqrt{${Math.abs(a * a - b * b) || 2}}`), $(`${a * a + b * b}`)] }; },
  () => { const a = nz(-4, 4), b = nz(-4, 4), c = nz(-4, 4), d = nz(-4, 4);
    return { q: `$(${cx(a, b)})(${cx(c, d)}) =$`, a: $(cx(a * c - b * d, a * d + b * c)), w: [$(cx(a * c + b * d, a * d + b * c)), $(cx(a * c - b * d, a * d - b * c)), $(cx(a * c, b * d))], x: '$i^2=-1$ : $(a+ib)(c+id) = (ac-bd)+i(ad+bc)$.' }; },
  () => { const [a, b] = pick([[1, 1], [1, 2], [2, 1], [1, -1], [3, 1], [1, 3], [2, -1]]), n = a * a + b * b;
    return { q: `$\\dfrac{1}{${cx(a, b)}} =$`, a: $(`\\frac{${cx(a, -b)}}{${n}}`), w: [$(`\\frac{${cx(a, b)}}{${n}}`), $(`${cx(a, -b)}`), $(`\\frac{${cx(a, -b)}}{${Math.abs(a * a - b * b) || 3}}`)], x: 'On multiplie par le conjugué.' }; },
  () => { const n = pick([2, 3, 4, 6, 8]);
    const vals = { 2: '2i', 3: '-2+2i', 4: '-4', 6: '-8i', 8: '16' };
    return { q: `$(1+i)^{${n}} =$`, a: $(vals[n]), w: Object.values(vals).filter((v) => v !== vals[n]).map($), x: '$1+i = \\sqrt2\\,e^{i\\pi/4}$.' }; },
  () => { const [z, t] = pick(ARGS);
    return { q: `Un argument de $${z}$`, a: $(t), w: shuffle(ARGS.filter((x) => x[1] !== t)).slice(0, 5).map((x) => $(x[1])) }; },
  () => { let p, q; do { p = nz(-3, 3); q = nz(-3, 3); } while (p < 0);
    const re = p * p - q * q, im = 2 * p * q;
    // ±(a+ib) et ±(−a−ib) sont la même réponse : un piège égal à la bonne au signe près est écarté
    const seen = new Set([`${p},${q}`, `${-p},${-q}`]);
    const w = [[q, p], [p, -q], [Math.abs(q), p], [p + 1, q], [p + 1, -q], [p + 2, q]].filter(([a, b]) => {
      if (seen.has(`${a},${b}`)) return false;
      seen.add(`${a},${b}`); seen.add(`${-a},${-b}`); return true;
    }).slice(0, 4).map(([a, b]) => $(`\\pm(${cx(a, b)})`));
    return { q: `Racines carrées de $${cx(re, im)}$`, a: $(`\\pm(${cx(p, q)})`), w, x: 'On résout $(a+ib)^2 = z$ en identifiant parties réelle, imaginaire, et module.' }; },
  () => { const t = pick([['\\frac{\\pi}{3}', '\\frac{1}{2}+i\\frac{\\sqrt3}{2}'], ['\\frac{\\pi}{6}', '\\frac{\\sqrt3}{2}+\\frac{i}{2}'], ['\\frac{2\\pi}{3}', '-\\frac{1}{2}+i\\frac{\\sqrt3}{2}'], ['\\frac{\\pi}{4}', '\\frac{\\sqrt2}{2}(1+i)'], ['-\\frac{\\pi}{2}', '-i'], ['\\pi', '-1']]);
    const all = ['\\frac{1}{2}+i\\frac{\\sqrt3}{2}', '\\frac{\\sqrt3}{2}+\\frac{i}{2}', '-\\frac{1}{2}+i\\frac{\\sqrt3}{2}', '\\frac{\\sqrt2}{2}(1+i)', '-i', '-1', '\\frac{1}{2}-i\\frac{\\sqrt3}{2}'];
    return { q: `$e^{i${t[0]}} =$`, a: $(t[1]), w: all.filter((v) => v !== t[1]).map($) }; },
  () => { const n = ri(3, 9);
    return { q: `Somme des racines ${n}-ièmes de l'unité`, a: '$0$', w: ['$1$', $(String(n)), '$-1$', $(`e^{2i\\pi/${n}}`)], x: 'Somme géométrique de raison $\\omega\\neq1$ avec $\\omega^n=1$.' }; },
  () => { const a = nz(-5, 5), b = nz(-5, 5);
    return { q: `$|z|^2$ pour $z=${cx(a, b)}$`, a: $(String(a * a + b * b)), w: [$(String(a * a - b * b)), $(String((a + b) ** 2)), $(`\\sqrt{${a * a + b * b}}`)].filter((x) => x !== $(String(a * a + b * b))), x: '$|z|^2 = z\\bar z = a^2+b^2$.' }; },
];

// ------------------------------------------------------------------- matrices
const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
function rank(rows) {
  const m = rows.map((r) => [...r]); let rk = 0;
  for (let c = 0; c < m[0].length && rk < m.length; c++) {
    const p = m.findIndex((r, i) => i >= rk && Math.abs(r[c]) > 1e-9);
    if (p < 0) continue;
    [m[rk], m[p]] = [m[p], m[rk]];
    for (let i = 0; i < m.length; i++) if (i !== rk) { const f = m[i][c] / m[rk][c]; m[i] = m[i].map((v, j) => v - f * m[rk][j]); }
    rk++;
  }
  return rk;
}
const mul = (A, B) => A.map((r, i) => B[0].map((_, j) => r.reduce((s, _, k) => s + A[i][k] * B[k][j], 0)));
const MAT = [
  () => { const [a, b, c, d] = [ri(-5, 6), ri(-5, 6), ri(-5, 6), ri(-5, 6)], k = a * d - b * c;
    return { q: `$\\det ${pm([[a, b], [c, d]])} =$`, a: $(String(k)), w: [a * d + b * c, b * c - a * d, a * b - c * d, k + 1, k - 2].filter((v) => v !== k).map((v) => $(String(v))), x: '$ad-bc$.' }; },
  () => { const m = [[ri(-2, 3), ri(-2, 3), ri(-1, 3)], [ri(-2, 3), ri(-1, 3), ri(-2, 3)], [ri(-1, 3), ri(-2, 3), ri(-2, 3)]], k = det3(m);
    return { q: `$\\det ${pm(m)} =$`, a: $(String(k)), w: [-k || 3, k + 2, k - 3, k + 6, k - 1].filter((v) => v !== k).map((v) => $(String(v))), x: 'Règle de Sarrus, ou développement selon une ligne contenant des zéros.' }; },
  () => { let A, B; do { A = [[ri(-2, 3), ri(-2, 3)], [ri(-2, 3), ri(-2, 3)]]; B = [[ri(-2, 3), ri(-2, 3)], [ri(-2, 3), ri(-2, 3)]]; } while (JSON.stringify(mul(A, B)) === JSON.stringify(mul(B, A)));
    const had = A.map((r, i) => r.map((v, j) => v * B[i][j]));
    const tA = [[A[0][0], A[1][0]], [A[0][1], A[1][1]]];
    return { q: `$${pm(A)}${pm(B)} =$`, a: $(pm(mul(A, B))), w: [$(pm(mul(B, A))), $(pm(had)), $(pm(mul(tA, B)))], x: 'Coefficient $(i,j)$ : ligne $i$ de $A$ × colonne $j$ de $B$.' }; },
  () => { let a, b, c, d, k; do { a = ri(-3, 4); b = ri(-3, 4); c = ri(-3, 4); d = ri(-3, 4); k = a * d - b * c; } while (![1, -1, 2].includes(k));
    const f = k === 1 ? '' : k === -1 ? '-' : '\\frac{1}{2}';
    return { q: `$${pm([[a, b], [c, d]])}^{-1} =$`, a: $(`${f}${pm([[d, -b], [-c, a]])}`), w: [$(`${f}${pm([[a, -b], [-c, d]])}`), $(`${f}${pm([[d, b], [c, a]])}`), $(`${f}${pm([[-d, b], [c, -a]])}`)].filter((x) => x !== $(`${f}${pm([[d, -b], [-c, a]])}`)), x: '$\\frac{1}{ad-bc}\\begin{pmatrix} d & -b \\\\ -c & a\\end{pmatrix}$.' }; },
  () => { const r = ri(1, 3); const u = [ri(1, 3), ri(-2, 2), ri(-1, 3)], v = [ri(-2, 2), ri(1, 3), ri(0, 2)], w = [1, 0, 0];
    let rows;
    if (r === 1) { const k1 = nz(-2, 2), k2 = nz(-2, 3); rows = [u, u.map((x) => x * k1), u.map((x) => x * k2)]; }
    else if (r === 2) { const k = nz(-2, 2); rows = [u, v, u.map((x, i) => x + k * v[i])]; }
    else rows = [[1, ri(-2, 2), ri(-2, 2)], [0, nz(-2, 2), ri(-2, 2)], [0, 0, nz(-3, 3)]].map((x) => x);
    if (r === 3) { const k = nz(-2, 2); rows = [rows[0], rows[1].map((x, i) => x + k * rows[0][i]), rows[2].map((x, i) => x + rows[1][i])]; }
    void w;
    const rk = rank(rows);
    return { q: `Rang de $${pm(shuffle(rows))}$`, a: $(String(rk)), w: ['$0$', '$1$', '$2$', '$3$'].filter((x) => x !== $(String(rk))), x: 'Pivot de Gauss, ou relations entre les lignes.' }; },
  () => { const a = ri(-3, 3), b = ri(-3, 3), c = ri(-3, 3), d = ri(-3, 3);
    const A = [[a, b], [c, d]], A2 = mul(A, A);
    return { q: `$${pm(A)}^2 =$`, a: $(pm(A2)), w: [$(pm([[a * a, b * b], [c * c, d * d]])), $(pm([[a * a + b * b, a * c + b * d], [a * c + b * d, c * c + d * d]])), $(pm([[2 * a, 2 * b], [2 * c, 2 * d]]))].filter((x) => x !== $(pm(A2))) }; },
  () => { const n = ri(2, 5), k = nz(-3, 4);
    return { q: `$\\det(${k}\\,A)$ pour $A\\in\\mathcal{M}_{${n}}(\\mathbb{R})$ avec $\\det A = 2$`, a: $(String(2 * k ** n)), w: [2 * k, 2 * k * n, k ** n, 2 * k ** (n - 1)].filter((v) => v !== 2 * k ** n).map((v) => $(String(v))), x: '$\\det(\\lambda A) = \\lambda^n\\det A$.' }; },
];

// ---------------------------------------------------------------- trigonométrie
const ANG = [ // angle (latex), cos, sin
  ['0', '1', '0'], ['\\frac{\\pi}{6}', '\\frac{\\sqrt3}{2}', '\\frac12'], ['\\frac{\\pi}{4}', '\\frac{\\sqrt2}{2}', '\\frac{\\sqrt2}{2}'], ['\\frac{\\pi}{3}', '\\frac12', '\\frac{\\sqrt3}{2}'],
  ['\\frac{\\pi}{2}', '0', '1'], ['\\frac{2\\pi}{3}', '-\\frac12', '\\frac{\\sqrt3}{2}'], ['\\frac{3\\pi}{4}', '-\\frac{\\sqrt2}{2}', '\\frac{\\sqrt2}{2}'], ['\\frac{5\\pi}{6}', '-\\frac{\\sqrt3}{2}', '\\frac12'],
  ['\\pi', '-1', '0'], ['-\\frac{\\pi}{3}', '\\frac12', '-\\frac{\\sqrt3}{2}'], ['\\frac{7\\pi}{6}', '-\\frac{\\sqrt3}{2}', '-\\frac12'], ['-\\frac{\\pi}{4}', '\\frac{\\sqrt2}{2}', '-\\frac{\\sqrt2}{2}'],
];
const TVALS = ['0', '1', '-1', '\\frac12', '-\\frac12', '\\frac{\\sqrt2}{2}', '-\\frac{\\sqrt2}{2}', '\\frac{\\sqrt3}{2}', '-\\frac{\\sqrt3}{2}'];
const FORMULAS = [
  ['\\cos(a+b)', '\\cos a\\cos b - \\sin a\\sin b', ['\\cos a\\cos b + \\sin a\\sin b', '\\sin a\\cos b + \\cos a\\sin b', '\\cos a + \\cos b']],
  ['\\sin(a-b)', '\\sin a\\cos b - \\cos a\\sin b', ['\\sin a\\cos b + \\cos a\\sin b', '\\cos a\\cos b - \\sin a\\sin b', '\\sin a\\sin b - \\cos a\\cos b']],
  ['\\cos(2a)', '1-2\\sin^2 a', ['2\\sin^2 a - 1', '1-2\\cos^2 a', '2\\sin a\\cos a']],
  ['\\sin(2a)', '2\\sin a\\cos a', ['\\cos^2 a - \\sin^2 a', '2\\sin a', '\\sin^2 a\\cos^2 a']],
  ['\\cos^2 a', '\\frac{1+\\cos 2a}{2}', ['\\frac{1-\\cos 2a}{2}', '1+\\sin^2 a', '\\frac{\\cos 2a}{2}']],
  ['\\sin^2 a', '\\frac{1-\\cos 2a}{2}', ['\\frac{1+\\cos 2a}{2}', '\\cos^2 a - 1', '\\frac{\\sin 2a}{2}']],
  ['\\tan(a+b)', '\\frac{\\tan a+\\tan b}{1-\\tan a\\tan b}', ['\\frac{\\tan a+\\tan b}{1+\\tan a\\tan b}', '\\tan a + \\tan b', '\\frac{\\tan a-\\tan b}{1+\\tan a\\tan b}']],
  ['\\cos p+\\cos q', '2\\cos\\frac{p+q}{2}\\cos\\frac{p-q}{2}', ['2\\sin\\frac{p+q}{2}\\cos\\frac{p-q}{2}', '-2\\sin\\frac{p+q}{2}\\sin\\frac{p-q}{2}', '\\cos(p+q)']],
  ['\\sin a\\sin b', '\\frac{1}{2}\\left[\\cos(a-b)-\\cos(a+b)\\right]', ['\\frac{1}{2}\\left[\\cos(a+b)-\\cos(a-b)\\right]', '\\frac{1}{2}\\left[\\cos(a-b)+\\cos(a+b)\\right]', '\\sin(ab)']],
  ['1+\\tan^2 a', '\\frac{1}{\\cos^2 a}', ['\\frac{1}{\\sin^2 a}', '\\tan^2 a', '\\frac{1}{1-\\tan^2 a}']],
  ['\\cos(\\pi - a)', '-\\cos a', ['\\cos a', '\\sin a', '-\\sin a']],
  ['\\sin(\\frac{\\pi}{2} + a)', '\\cos a', ['-\\cos a', '\\sin a', '-\\sin a']],
];
const EQS = [
  ['\\cos x = \\frac12', 'x \\equiv \\pm\\frac{\\pi}{3}\\ [2\\pi]', ['x \\equiv \\frac{\\pi}{3}\\ [2\\pi]', 'x \\equiv \\pm\\frac{\\pi}{6}\\ [2\\pi]', 'x \\equiv \\frac{\\pi}{3}\\ [\\pi]']],
  ['\\sin x = \\frac12', 'x \\equiv \\frac{\\pi}{6}\\ \\text{ou}\\ \\frac{5\\pi}{6}\\ [2\\pi]', ['x \\equiv \\pm\\frac{\\pi}{6}\\ [2\\pi]', 'x \\equiv \\frac{\\pi}{6}\\ [\\pi]', 'x \\equiv \\frac{\\pi}{3}\\ \\text{ou}\\ \\frac{2\\pi}{3}\\ [2\\pi]']],
  ['\\tan x = 1', 'x \\equiv \\frac{\\pi}{4}\\ [\\pi]', ['x \\equiv \\frac{\\pi}{4}\\ [2\\pi]', 'x \\equiv \\pm\\frac{\\pi}{4}\\ [2\\pi]', 'x \\equiv \\frac{\\pi}{4}\\ [\\frac{\\pi}{2}]']],
  ['\\cos x = 0', 'x \\equiv \\frac{\\pi}{2}\\ [\\pi]', ['x \\equiv \\frac{\\pi}{2}\\ [2\\pi]', 'x \\equiv 0\\ [\\pi]', 'x \\equiv \\pm\\frac{\\pi}{2}\\ [4\\pi]']],
  ['\\cos(2x) = 1', 'x \\equiv 0\\ [\\pi]', ['x \\equiv 0\\ [2\\pi]', 'x \\equiv 0\\ [4\\pi]', 'x \\equiv \\frac{\\pi}{2}\\ [\\pi]']],
];
const TRIG = [
  () => { const [t, c] = pick(ANG); return { q: `$\\cos\\left(${t}\\right) =$`, a: $(c), w: TVALS.filter((v) => v !== c).map($) }; },
  () => { const [t, , s] = pick(ANG); return { q: `$\\sin\\left(${t}\\right) =$`, a: $(s), w: TVALS.filter((v) => v !== s).map($) }; },
  () => { const [t, a] = pick([['\\frac{\\pi}{6}', '\\frac{\\sqrt3}{3}'], ['\\frac{\\pi}{4}', '1'], ['\\frac{\\pi}{3}', '\\sqrt3'], ['\\frac{3\\pi}{4}', '-1'], ['\\frac{2\\pi}{3}', '-\\sqrt3'], ['-\\frac{\\pi}{6}', '-\\frac{\\sqrt3}{3}']]);
    return { q: `$\\tan\\left(${t}\\right) =$`, a: $(a), w: ['\\frac{\\sqrt3}{3}', '1', '\\sqrt3', '-1', '-\\sqrt3', '\\frac{\\sqrt3}{2}'].filter((v) => v !== a).map($) }; },
  () => { const [l, a, w] = pick(FORMULAS); return { q: `$${l} =$`, a: $(a), w: w.map($) }; },
  () => { const [l, a, w] = pick(EQS); return { q: `Solutions de $${l}$`, a: $(a), w: w.map($) }; },
];

// ------------------------------------------------------------- sommes et binômes
const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
const SUMS = [
  () => { const n = pick([10, 20, 30, 40, 50, 100, 12, 15, 25]); const v = (n * (n + 1)) / 2;
    return { q: `$\\displaystyle\\sum_{k=1}^{${n}} k =$`, a: $(String(v)), w: [n * n, (n * (n - 1)) / 2, v + n, n * (n + 1)].filter((x) => x !== v).map((x) => $(String(x))), x: '$\\frac{n(n+1)}{2}$.' }; },
  () => { const n = ri(4, 10); const v = (n * (n + 1) * (2 * n + 1)) / 6;
    return { q: `$\\displaystyle\\sum_{k=1}^{${n}} k^2 =$`, a: $(String(v)), w: [((n * (n + 1)) / 2) ** 2, (n * (n + 1) * (2 * n + 1)) / 3, v - n * n, v + (n + 1) ** 2].filter((x) => x !== v).map((x) => $(String(x))), x: '$\\frac{n(n+1)(2n+1)}{6}$.' }; },
  () => { const n = ri(4, 10);
    return { q: `$\\displaystyle\\sum_{k=0}^{${n}} 2^k =$`, a: $(String(2 ** (n + 1) - 1)), w: [2 ** n - 1, 2 ** (n + 1), 2 ** n, 2 ** (n + 1) + 1].map((x) => $(String(x))), x: '$\\frac{q^{n+1}-1}{q-1}$.' }; },
  () => ({ q: '$\\displaystyle\\sum_{k=0}^{n} q^k =$ (pour $q\\neq1$)', a: '$\\frac{1-q^{n+1}}{1-q}$', w: ['$\\frac{1-q^{n}}{1-q}$', '$\\frac{q^{n+1}-1}{1-q}$', '$\\frac{1}{1-q}$'] }),
  () => { const n = ri(5, 10), k = ri(2, Math.min(4, n - 2)); const v = binom(n, k);
    return { q: `$\\dbinom{${n}}{${k}} =$`, a: $(String(v)), w: [binom(n, k - 1), binom(n - 1, k), n * k, binom(n, k + 1) === v ? v + n : binom(n, k + 1)].filter((x) => x !== v).map((x) => $(String(x))), x: '$\\frac{n!}{k!(n-k)!}$.' }; },
  () => { const n = ri(3, 9);
    return { q: `$\\displaystyle\\sum_{k=0}^{${n}} \\binom{${n}}{k} =$`, a: $(String(2 ** n)), w: [2 ** n - 1, n * n, 2 ** (n + 1), String(n + 1)].map((x) => $(String(x))), x: 'Binôme de Newton avec $a=b=1$.' }; },
  () => ({ q: '$\\displaystyle\\sum_{k=0}^{n} (-1)^k\\binom{n}{k} =$ (pour $n\\ge1$)', a: '$0$', w: ['$1$', '$(-1)^n$', '$2^n$'] }),
  () => { const n = ri(3, 20);
    return { q: `$\\displaystyle\\sum_{k=1}^{${n}} \\frac{1}{k(k+1)} =$`, a: $(fr(n, n + 1)), w: [fr(1, n + 1), fr(n + 1, n), fr(n - 1, n), '1'].map($), x: 'Télescopage : $\\frac{1}{k}-\\frac{1}{k+1}$.' }; },
  () => { const n = ri(3, 9);
    return { q: `$\\displaystyle\\sum_{k=1}^{${n}} (2k-1) =$`, a: $(String(n * n)), w: [n * (n + 1), n * n - 1, 2 * n * n - n, (n + 1) ** 2].map((x) => $(String(x))), x: 'Somme des $n$ premiers impairs : $n^2$.' }; },
  () => { const n = ri(3, 7); let f = 1; for (let i = 2; i <= n; i++) f *= i;
    return { q: `$${n}! =$`, a: $(String(f)), w: [f / n, f * (n + 1), f + n, f - n].map((x) => $(String(x))) }; },
];

export const GAMMES = [
  { id: 'deriv', name: 'Dérivées', icon: '∂', gens: DERIV },
  { id: 'prim', name: 'Primitives', icon: '∫', gens: PRIM },
  { id: 'lim', name: 'Limites', icon: '→', gens: LIM },
  { id: 'dl', name: 'DL en 0', icon: 'o', gens: DL },
  { id: 'cplx', name: 'Complexes', icon: 'i', gens: CPLX },
  { id: 'mat', name: 'Matrices', icon: '▦', gens: MAT },
  { id: 'trig', name: 'Trigo', icon: 'π', gens: TRIG },
  { id: 'sum', name: 'Sommes et binômes', icon: 'Σ', gens: SUMS },
];
export const GAMME_MIX = { id: 'mix', name: 'Tout mélangé', icon: '🎲' };

const clean = (t) => String(t).replace(/\s+/g, '');

/** Transforme une question brute en question à 4 choix (bonne réponse au hasard). */
export function toChoices(raw, extra = []) {
  const a = raw.a, seen = new Set([clean(a)]);
  const wrong = [];
  for (const w of shuffle([...raw.w, ...extra])) {
    const k = clean(w);
    if (!w || seen.has(k)) continue;
    seen.add(k); wrong.push(w);
    if (wrong.length === 3) break;
  }
  if (wrong.length < 3) return null;
  return { q: raw.q, a, x: raw.x, choices: shuffle([a, ...wrong]) };
}

/** Générateur infini pour un thème de gammes (ou un mélange). */
export function gammeStream(themeId) {
  const gens = themeId === 'mix' ? GAMMES.flatMap((g) => g.gens) : (GAMMES.find((g) => g.id === themeId)?.gens || []);
  let last = [];
  return () => {
    for (let tries = 0; tries < 30; tries++) {
      const i = Math.floor(Math.random() * gens.length);
      if (last.includes(i) && gens.length > 3) continue;
      const q = toChoices(gens[i]());
      if (!q) continue;
      last = [...last.slice(-2), i];
      return q;
    }
    return toChoices(gens[0]());
  };
}

/** Tirage sans remise dans une banque fixe de questions (quiz de physique, de cartes…). */
export function bankStream(bank) {
  let pool = [];
  return () => {
    for (let tries = 0; tries < 20; tries++) {
      if (!pool.length) pool = shuffle(bank.map((_, i) => i));
      const raw = bank[pool.pop()];
      const q = toChoices(typeof raw === 'function' ? raw() : raw);
      if (q) return q;
    }
    return null;
  };
}
