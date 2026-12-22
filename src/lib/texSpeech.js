// Lecture à voix haute des formules : transforme du LaTeX (et les symboles usuels) en
// français parlé, comme on le dirait à l'oral : « f prime de x », « 1 sur 1 plus x au
// carré », « somme pour k égale 0 jusqu'à n de… », « 9,81 mètres par seconde carrée ».
// Analyse récursive (accolades imbriquées, fractions dans les racines, etc.).

const GREEK = {
  alpha: 'alpha', beta: 'bêta', gamma: 'gamma', Gamma: 'grand gamma', delta: 'delta', Delta: 'grand delta',
  epsilon: 'epsilon', varepsilon: 'epsilon', zeta: 'dzêta', eta: 'êta', theta: 'thêta', vartheta: 'thêta', Theta: 'grand thêta',
  iota: 'iota', kappa: 'kappa', lambda: 'lambda', Lambda: 'grand lambda', mu: 'mu', nu: 'nu', xi: 'ksi', Xi: 'grand ksi',
  pi: 'pi', Pi: 'grand pi', rho: 'rhô', varrho: 'rhô', sigma: 'sigma', Sigma: 'grand sigma', tau: 'tau', upsilon: 'upsilon',
  phi: 'phi', varphi: 'phi', Phi: 'grand phi', chi: 'khi', psi: 'psi', Psi: 'grand psi', omega: 'oméga', Omega: 'grand oméga',
};
const WORDS = {
  cdot: 'fois', times: 'fois', div: 'divisé par', pm: 'plus ou moins', mp: 'moins ou plus',
  leq: 'inférieur ou égal à', le: 'inférieur ou égal à', leqslant: 'inférieur ou égal à',
  geq: 'supérieur ou égal à', ge: 'supérieur ou égal à', geqslant: 'supérieur ou égal à',
  neq: 'différent de', ne: 'différent de', approx: 'environ égal à', simeq: 'environ égal à', sim: 'équivalent à',
  equiv: 'congru à', propto: 'proportionnel à', ll: 'très petit devant', gg: 'très grand devant', lt: 'inférieur à', gt: 'supérieur à',
  in: 'appartient à', notin: 'n’appartient pas à', ni: 'contient', subset: 'inclus dans', subseteq: 'inclus dans', subsetneq: 'strictement inclus dans',
  supset: 'contient', supseteq: 'contient', cup: 'union', cap: 'inter', setminus: 'privé de', emptyset: 'l’ensemble vide', varnothing: 'l’ensemble vide',
  forall: 'pour tout', exists: 'il existe', nexists: 'il n’existe pas', neg: 'non', lnot: 'non', land: 'et', lor: 'ou', vee: 'ou', wedge: 'vectoriel',
  Rightarrow: 'implique', implies: 'implique', Longrightarrow: 'implique', Leftarrow: 'est impliqué par', Leftrightarrow: 'équivaut à', iff: 'équivaut à', Longleftrightarrow: 'équivaut à',
  to: 'tend vers', rightarrow: 'tend vers', longrightarrow: 'tend vers', mapsto: 'associe', longmapsto: 'associe', leftarrow: 'reçoit',
  infty: 'l’infini', partial: 'd rond', nabla: 'nabla', circ: 'rond', perp: 'orthogonal à', parallel: 'parallèle à', angle: 'angle',
  ldots: 'etc.', dots: 'etc.', cdots: 'etc.', vdots: '', ddots: '', mid: 'tel que', colon: '', prime: 'prime', hbar: 'h barre', ell: 'l',
  degree: 'degrés', circledast: '', star: 'étoile', ast: 'étoile', top: 'transposée', dagger: 'adjoint', sharp: 'dièse',
  deg: 'degré de', det: 'déterminant de', ker: 'noyau de', dim: 'dimension de', gcd: 'pgcd', Re: 'partie réelle de', Im: 'partie imaginaire de', arg: 'argument de',
  cos: 'cosinus', sin: 'sinus', tan: 'tangente', cot: 'cotangente', arccos: 'arc cosinus', arcsin: 'arc sinus', arctan: 'arc tangente',
  ch: 'cosinus hyperbolique', cosh: 'cosinus hyperbolique', sh: 'sinus hyperbolique', sinh: 'sinus hyperbolique', th: 'tangente hyperbolique', tanh: 'tangente hyperbolique',
  ln: 'l n', log: 'log', exp: 'exponentielle', Pr: 'probabilité',
  '%': 'pour cent', '{': 'l’ensemble', '}': '', '|': 'norme', ',': ' ', ';': ' ', '!': '', ' ': ' ', ':': ' ', '\\': ', ', '&': ' ', '#': '', '_': '', $: 'dollar',
  quad: ' ', qquad: ' ', displaystyle: '', textstyle: '', limits: '', nolimits: '', left: '', right: '', big: '', Big: '', bigg: '', Bigg: '', bigl: '', bigr: '', Bigl: '', Bigr: '',
  lvert: '', rvert: '', lVert: '', rVert: '', langle: '', rangle: '', lbrace: 'l’ensemble', rbrace: '', vert: '', Vert: '',
  cdotp: 'fois', square: 'carré', blacksquare: '', checkmark: '', newline: ', ', cr: ', ', hline: '',
};
const FUNCS = new Set(['cos', 'sin', 'tan', 'cot', 'arccos', 'arcsin', 'arctan', 'ch', 'cosh', 'sh', 'sinh', 'th', 'tanh', 'ln', 'log', 'exp']);
const NAMED_OP = { Im: 'image de', Ker: 'noyau de', ker: 'noyau de', rg: 'rang de', rang: 'rang de', Vect: 'vect', Tr: 'trace de', tr: 'trace de', id: 'identité', Id: 'identité', Card: 'cardinal de', card: 'cardinal de', Arg: 'argument de', ch: 'cosinus hyperbolique', sh: 'sinus hyperbolique', th: 'tangente hyperbolique', argch: 'argument cosinus hyperbolique', argsh: 'argument sinus hyperbolique', argth: 'argument tangente hyperbolique', Re: 'partie réelle de', div: 'divergence de', grad: 'gradient de', rot: 'rotationnel de', sgn: 'signe de', pgcd: 'pgcd', ppcm: 'ppcm', Mat: 'matrice de', com: 'comatrice de', diag: 'diagonale', e: 'e', d: 'd' };
const BIG = { sum: 'somme', prod: 'produit', int: 'intégrale', iint: 'intégrale double', iiint: 'intégrale triple', oint: 'intégrale curviligne', lim: 'limite', max: 'maximum', min: 'minimum', sup: 'borne supérieure', inf: 'borne inférieure', bigcup: 'union', bigcap: 'intersection', limsup: 'limite supérieure', liminf: 'limite inférieure' };
const FUNC_LETTERS = /^(f|g|h|u|v|w|F|G|H|P|Q|y|z|x|φ|ψ|γ|phi|psi|gamma|varphi)$/;

// ------------------------------------------------------------ unités (dans \mathrm{…})
const UNITS = { m: 'mètre', s: 'seconde', g: 'gramme', N: 'newton', J: 'joule', W: 'watt', Pa: 'pascal', V: 'volt', A: 'ampère', K: 'kelvin', mol: 'mole', Hz: 'hertz', C: 'coulomb', F: 'farad', T: 'tesla', H: 'henry', eV: 'électronvolt', L: 'litre', cd: 'candela', min: 'minute', h: 'heure', bar: 'bar', rad: 'radian', sr: 'stéradian', Ω: 'ohm', ohm: 'ohm', S: 'siemens', Wb: 'weber', Bq: 'becquerel', Gy: 'gray', lm: 'lumen', lx: 'lux', u: 'unité de masse atomique', dB: 'décibel', atm: 'atmosphère', ua: 'unité astronomique', al: 'année-lumière' };
const PREFIX = { k: 'kilo', M: 'méga', G: 'giga', T: 'téra', m: 'milli', c: 'centi', d: 'déci', µ: 'micro', μ: 'micro', n: 'nano', p: 'pico', f: 'femto', h: 'hecto' };
function unitName(tok) {
  if (UNITS[tok]) return UNITS[tok];
  if (tok === 'kg') return 'kilogramme';
  const p = PREFIX[tok[0]], u = UNITS[tok.slice(1)];
  return p && u ? p + u : null;
}
/** « m\cdot s^{-2} » → « mètre par seconde carrée » ; null si ce n'est pas une unité. */
function unitsToSpeech(src) {
  const s = src.replace(/\\(?:cdot|,|;|:|!|\s)/g, ' ').replace(/\\Omega/g, 'Ω').replace(/\\mu\s*/g, 'µ').replace(/·|⋅/g, ' ');
  const re = /([A-Za-zΩµμ]+)\s*(?:\^\s*\{?\s*(-?\s*\d)\s*\}?)?/g;
  const parts = [];
  let m, used = 0;
  while ((m = re.exec(s))) {
    const name = unitName(m[1]);
    if (!name) return null;
    parts.push({ name, e: m[2] ? Number(m[2].replace(/\s/g, '')) : 1 });
    used += m[0].replace(/\s/g, '').length;
  }
  if (!parts.length || used < s.replace(/\s/g, '').length) return null;
  const fem = (n) => /seconde|mole|minute|heure|candela|unité|année/.test(n);
  const pw = (p) => (Math.abs(p.e) === 2 ? (fem(p.name) ? ' carrée' : ' carré') : Math.abs(p.e) === 3 ? ' cube' : Math.abs(p.e) > 1 ? ` puissance ${Math.abs(p.e)}` : '');
  const num = parts.filter((p) => p.e > 0).map((p) => p.name + pw(p));
  const den = parts.filter((p) => p.e < 0).map((p) => p.name + pw(p));
  return [num.join(' '), ...den.map((d) => `par ${d}`)].filter(Boolean).join(' ');
}

// ------------------------------------------------------------ analyse
function tokenize(src) {
  const t = [];
  for (let i = 0; i < src.length;) {
    const c = src[i];
    if (c === '\\') {
      const m = /^\\([A-Za-z]+)\s*/.exec(src.slice(i));
      if (m) { t.push({ cmd: m[1] }); i += m[0].length; } else { t.push({ cmd: src[i + 1] || '' }); i += 2; }
    } else if (/\s/.test(c)) i++;
    else if (/\d/.test(c)) {
      const m = /^\d+(?:(?:[.,]|\{,\})\d+)*/.exec(src.slice(i));
      t.push({ ch: m[0].replace(/\{,\}|\./g, ','), num: true }); i += m[0].length;
    } else { t.push({ ch: c }); i++; }
  }
  return t;
}

const node = (s, o = {}) => ({ s: String(s).trim(), simple: o.simple ?? false, ...o });
const join = (list) => list.map((n) => (typeof n === 'string' ? n : n.s)).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();

class P {
  constructor(src) { this.t = tokenize(src); this.i = 0; }
  peek() { return this.t[this.i]; }
  next() { return this.t[this.i++]; }
  done() { return this.i >= this.t.length; }
  /** Argument d'une commande : {…} ou un seul élément. */
  arg() {
    const k = this.peek();
    if (!k) return node('');
    if (k.ch === '{') { this.next(); return this.seq('}'); }
    if (k.ch === '[') { this.next(); return this.seq(']'); }
    return this.atom() || node('');
  }
  /** Lit le texte brut jusqu'à l'accolade fermante (pour \text et les unités). */
  rawGroup() {
    const k = this.peek();
    if (!k || k.ch !== '{') { const a = this.next(); return a ? (a.cmd != null ? `\\${a.cmd}` : a.ch) : ''; }
    this.next();
    let depth = 1, out = '';
    while (!this.done()) {
      const a = this.next();
      if (a.ch === '{') depth++;
      if (a.ch === '}' && !--depth) break;
      out += a.cmd != null ? `\\${a.cmd} ` : a.ch;
    }
    return out;
  }
  seq(stop) {
    const out = [];
    while (!this.done()) {
      const k = this.peek();
      if (stop && (k.ch === stop || (stop === 'right' && k.cmd === 'right'))) { this.next(); break; }
      if (k.ch === '}' && stop !== '}') { this.next(); continue; }
      if (k.ch === '^' || k.ch === '_') { this.next(); this.attach(out, k.ch, this.arg()); continue; }
      if (k.ch === "'") {
        let n = 0; while (this.peek()?.ch === "'") { this.next(); n++; }
        const b = out.pop() || node('');
        out.push(node(`${b.s} ${n === 1 ? 'prime' : n === 2 ? 'seconde' : 'tierce'}`, { fn: true }));
        continue;
      }
      const a = this.atom(out);
      if (a) out.push(a);
    }
    return this.finish(out);
  }
  attach(out, kind, e) {
    const b = out.pop() || node('');
    if (b.big) { b[kind === '^' ? 'sup' : 'sub'] = e.s; out.push(b); return; }
    const base = b.paren ? `${b.s}, le tout` : b.s;
    if (kind === '_') {
      out.push(node(b.simple && e.simple ? `${base} ${e.s}` : `${base} indice ${e.s},`, { simple: false, fn: b.fn || FUNC_LETTERS.test(b.s) }));
      return;
    }
    const raw = e.raw ?? e.s;
    let s;
    if (raw === '2') s = `${base} au carré`;
    else if (raw === '3') s = `${base} au cube`;
    else if (/^\(\s*(\w+)\s*\)$/.test(raw) || e.paren) s = `${base} dérivée ${e.s.replace(/[()]/g, '').trim()}-ième`;
    else if (raw === 'étoile' || raw === '*') s = `${base} étoile`;
    else if (raw === 'transposée') s = `${base} transposée`;
    else if (raw === '+') s = `${base} plus`;
    else if (raw === 'moins' || raw === '-') s = `${base} moins`;
    else if (raw === 'prime') s = `${base} prime`;
    else s = `${base} puissance ${e.s}${e.simple ? '' : ','}`;
    out.push(node(s, { fn: b.fn }));
  }
  /** Assemble une suite : application de fonctions « f(x) » → « f de x », opérateurs ∑ ∫ lim. */
  finish(out) {
    const res = [];
    for (let k = 0; k < out.length; k++) {
      const n = out[k];
      const nx = out[k + 1];
      if (n.big) {
        const name = BIG[n.big];
        let s = name;
        if (n.big === 'int' || n.big === 'iint' || n.big === 'oint') s += `${n.sub ? ` de ${n.sub}` : ''}${n.sup ? ` à ${n.sup}` : ''}${n.sub || n.sup ? ',' : ''}`;
        else if (n.big === 'lim' || n.big === 'limsup' || n.big === 'liminf') s += n.sub ? ` quand ${n.sub},` : '';
        else s += `${n.sub ? ` pour ${n.sub}` : ''}${n.sup ? ` jusqu’à ${n.sup}` : ''}${n.sub || n.sup ? ',' : ''}`;
        if (nx && !nx.rel) s += ' de';
        res.push(node(s));
        continue;
      }
      if ((n.s === 'o' || n.s === 'O') && nx?.paren) { res.push(node(`${n.s === 'o' ? 'petit o' : 'grand O'} de ${nx.s}`)); k++; continue; }
      if ((n.fn || n.func) && nx?.paren) { res.push(node(`${n.s} de ${nx.s}`, { simple: false })); k++; continue; }
      if (n.func && nx && !nx.rel) { res.push(node(`${n.s} de ${nx.s}`, { simple: false })); k++; continue; }
      if (n.paren && k > 0 && !out[k - 1].rel && !out[k - 1].big) { res.push(node(`, ${n.s},`)); continue; }
      res.push(n);
    }
    const s = join(res);
    return node(s, { simple: out.length === 1 && out[0].simple, raw: out.length === 1 ? out[0].raw ?? out[0].s : s, paren: out.length === 1 && out[0].paren });
  }
  atom(prev = []) {
    const k = this.next();
    if (!k) return null;
    if (k.num) return node(k.ch, { simple: true });
    if (k.ch != null) {
      const c = k.ch;
      if (c === '{') return this.seq('}');
      if (c === '(' || c === '[') { const g = this.seq(c === '(' ? ')' : ']'); return node(g.s, { paren: true }); }
      if (c === ')' || c === ']') return null;
      if (c === '|') {
        if (this.peek()?.ch === '|') { this.next(); const g = this.seqUntil('||'); return node(`norme de ${g.s},`); }
        const g = this.seqUntil('|');
        return node(`valeur absolue de ${g.s}`, { simple: false });
      }
      if (c === '=') return node('égale', { rel: true, raw: '=' });
      if (c === '+') return node('plus', { rel: true, raw: '+' });
      if (c === '-' || c === '−') return node('moins', { rel: true, raw: '-' });
      if (c === '<') return node('inférieur à', { rel: true });
      if (c === '>') return node('supérieur à', { rel: true });
      if (c === '/') return node('sur', { rel: true });
      if (c === '*') return node('étoile', { raw: '*' });
      if (c === '!') return node('factorielle');
      if (c === ',') return node(',', { rel: true });
      if (c === ';' || c === '&') return node(',', { rel: true });
      if (c === ':') return node('', { rel: true });
      if (c === '~') return node('');
      if (c === '.') return node('');
      return node(c, { simple: true, fn: FUNC_LETTERS.test(c) });
    }
    const cmd = k.cmd;
    if (/^[dt]?frac$|^cfrac$/.test(cmd)) {
      const a = this.arg(), b = this.arg();
      return node(`${a.s}${a.simple ? '' : ','} sur ${b.s}${b.simple ? '' : ','}`);
    }
    if (cmd === 'sqrt') {
      let n = null;
      if (this.peek()?.ch === '[') { this.next(); n = this.seq(']'); }
      const a = this.arg();
      const r = !n ? 'racine de' : n.s === '3' ? 'racine cubique de' : `racine ${n.s}-ième de`;
      return node(`${r} ${a.s}${a.simple ? '' : ','}`);
    }
    if (cmd === 'binom' || cmd === 'dbinom' || cmd === 'tbinom') { const a = this.arg(), b = this.arg(); return node(`${b.s} parmi ${a.s}`); }
    if (cmd === 'vec' || cmd === 'overrightarrow') return node(`vecteur ${this.arg().s}`);
    if (cmd === 'overline' || cmd === 'bar') return node(`${this.arg().s} barre`);
    if (cmd === 'hat' || cmd === 'widehat') return node(`${this.arg().s} chapeau`);
    if (cmd === 'tilde' || cmd === 'widetilde') return node(`${this.arg().s} tilde`);
    if (cmd === 'dot') return node(`${this.arg().s} point`, { fn: true });
    if (cmd === 'ddot') return node(`${this.arg().s} point point`, { fn: true });
    if (cmd === 'underline' || cmd === 'boldsymbol' || cmd === 'mathbf' || cmd === 'mathit' || cmd === 'mathsf' || cmd === 'bm') return this.arg();
    if (cmd === 'mathbb' || cmd === 'mathcal' || cmd === 'mathscr' || cmd === 'mathfrak') { const a = this.arg(); return node(a.s, { simple: true }); }
    if (cmd === 'text' || cmd === 'textrm' || cmd === 'textit' || cmd === 'textbf' || cmd === 'mbox') return node(this.rawGroup().replace(/\\/g, ' '), { simple: false, rel: true });
    if (cmd === 'mathrm' || cmd === 'operatorname' || cmd === 'rm') {
      const raw = this.rawGroup().trim();
      const unit = cmd === 'mathrm' ? unitsToSpeech(raw) : null;
      if (unit) return node(unit, { simple: false, rel: true });
      if (NAMED_OP[raw]) return node(NAMED_OP[raw], { func: /de$/.test(NAMED_OP[raw]) ? false : FUNCS.has(raw), simple: raw.length === 1 });
      return node(new P(raw).seq().s, { simple: raw.length === 1, fn: raw.length === 1 && FUNC_LETTERS.test(raw) });
    }
    if (cmd === '|' || cmd === 'Vert' || cmd === 'lVert') { const g = this.seqUntilCmd(['|', 'Vert', 'rVert']); return node(`norme de ${g.s}`); }
    if (cmd === 'lvert') { const g = this.seqUntilCmd(['rvert']); return node(`valeur absolue de ${g.s}`); }
    if (cmd === 'langle') { const g = this.seqUntilCmd(['rangle']); return node(`produit scalaire de ${g.s.replace(/\s*,\s*/, ' et ')}`); }
    if (cmd === 'begin' || cmd === 'end') { const env = this.rawGroup(); return node(cmd === 'begin' && /matrix/.test(env) ? 'la matrice' : ''); }
    if (cmd === 'not') { const a = this.atom(); return node(`non ${a?.s || ''}`); }
    if (cmd === 'left' || cmd === 'right' || /^[bB]igg?[lr]?$/.test(cmd)) {
      const d = this.peek();
      if (d && (d.ch === '.' )) this.next();
      return null;
    }
    if (BIG[cmd]) return node(BIG[cmd], { big: cmd });
    if (GREEK[cmd]) return node(GREEK[cmd], { simple: true, fn: /^(varphi|phi|psi|gamma)$/.test(cmd) });
    if (FUNCS.has(cmd)) return node(WORDS[cmd], { func: true });
    if (cmd in WORDS) { const w = WORDS[cmd]; return w ? node(w, { rel: /à$|de$|par$|fois|plus|moins|tend vers|implique|équivaut|union|inter|associe|tel que|vectoriel|ou|et/.test(w), raw: w }) : null; }
    return node(cmd.length === 1 ? cmd : cmd.replace(/([a-z])([A-Z])/g, '$1 $2'), { simple: cmd.length === 1 });
  }
  /** Suite jusqu'à une commande fermante (\|, \rangle…). */
  seqUntilCmd(ends) {
    let j = this.i;
    while (j < this.t.length && !ends.includes(this.t[j].cmd)) j++;
    const sub = new P('');
    sub.t = this.t.slice(this.i, j).filter((x) => x.cmd !== 'right' && x.cmd !== 'left');
    this.i = Math.min(this.t.length, j + 1);
    return sub.seq();
  }
  /** Suite jusqu'à un délimiteur | ou || (valeurs absolues, normes). */
  seqUntil(stop) {
    const start = this.i;
    let j = this.i;
    while (j < this.t.length) {
      if (stop === '||' ? (this.t[j].ch === '|' && this.t[j + 1]?.ch === '|') : this.t[j].ch === '|' || this.t[j].cmd === 'right') break;
      j++;
    }
    const sub = new P('');
    sub.t = this.t.slice(start, j);
    this.i = Math.min(this.t.length, j + (stop === '||' ? 2 : 1));
    if (this.t[j]?.cmd === 'right') this.i = j + 2;
    return sub.seq();
  }
}

/** Formule LaTeX (sans les dollars) → français parlé. */
export function texToSpeech(src) {
  try {
    return tidy(new P(String(src || '').replace(/\\left\s*\\\{/g, '\\{').replace(/\\right\s*\\\}/g, '\\}')).seq().s);
  } catch {
    return String(src || '').replace(/[\\{}^_$]/g, ' ');
  }
}

const UNI = [
  [/≤|⩽/g, ' inférieur ou égal à '], [/≥|⩾/g, ' supérieur ou égal à '], [/≠/g, ' différent de '], [/∈/g, ' appartient à '], [/∉/g, ' n’appartient pas à '],
  [/⟶|→/g, ' tend vers '], [/⟹|⇒/g, ' implique '], [/⟺|⇔/g, ' équivaut à '], [/∀/g, ' pour tout '], [/∃/g, ' il existe '], [/∞/g, ' l’infini '],
  [/×/g, ' fois '], [/[·⋅]/g, ' fois '], [/≈/g, ' environ égal à '], [/∼/g, ' équivalent à '], [/∂/g, ' d rond '], [/∩/g, ' inter '], [/∪/g, ' union '],
  [/⊂|⊆/g, ' inclus dans '], [/∅/g, ' l’ensemble vide '], [/√/g, ' racine de '], [/∑/g, ' somme '], [/∫/g, ' intégrale '], [/±/g, ' plus ou moins '],
  [/ℝ/g, ' R '], [/ℕ/g, ' N '], [/ℤ/g, ' Z '], [/ℚ/g, ' Q '], [/ℂ/g, ' C '], [/∘/g, ' rond '], [/⊥/g, ' orthogonal à '], [/∥/g, ' parallèle à '],
  [/⁻¹/g, ' puissance moins un '], [/²/g, ' au carré '], [/³/g, ' au cube '], [/ⁿ/g, ' puissance n '], [/⁻²/g, ' puissance moins deux '],
  [/α/g, ' alpha '], [/β/g, ' bêta '], [/γ/g, ' gamma '], [/δ/g, ' delta '], [/Δ/g, ' grand delta '], [/ε/g, ' epsilon '], [/θ/g, ' thêta '], [/λ/g, ' lambda '],
  [/μ|µ/g, ' mu '], [/π/g, ' pi '], [/ρ/g, ' rhô '], [/σ/g, ' sigma '], [/τ/g, ' tau '], [/φ|ϕ/g, ' phi '], [/ω/g, ' oméga '], [/Ω/g, ' grand oméga '], [/ψ/g, ' psi '], [/χ/g, ' khi '], [/ξ/g, ' ksi '],
];
const tidy = (s) => s.replace(/\s+([,.;:])/g, '$1').replace(/([,.;:])\1+/g, '$1').replace(/,\s*,/g, ',').replace(/^\s*,\s*|\s*,\s*$/g, '').replace(/\s+/g, ' ').trim();

/**
 * Texte d'une carte (français, formules entre $…$ ou $$…$$, symboles) → texte à dire.
 * Les listes et retours à la ligne deviennent des pauses.
 */
export function mathToSpeech(text) {
  let t = String(text || '');
  t = t.replace(/\$\$([\s\S]+?)\$\$|\$([^$]+)\$|\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g, (_, a, b, c, d) => ` ${texToSpeech(a ?? b ?? c ?? d)} `);
  for (const [re, rep] of UNI) t = t.replace(re, rep);
  t = t.replace(/\|([^|\n]{1,30})\|/g, ' valeur absolue de $1 ').replace(/\s*\+\s*/g, ' plus ').replace(/\s=\s/g, ' égale ').replace(/(\w)=(?=\w)/g, '$1 égale ');
  t = t.replace(/\*\*|__|`/g, '').replace(/^#+\s*/gm, '').replace(/^\s*(?:[-•*]|\d+[.)])\s+/gm, '').replace(/\s*\n+\s*/g, '. ').replace(/\.\s*\./g, '.')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s+\/\s+/g, ' ou ');
  return tidy(t);
}
