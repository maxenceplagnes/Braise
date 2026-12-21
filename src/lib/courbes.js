// Duel de courbes : chacun son tour, on tire avec une fonction. Le tir part de son
// pion et suit la courbe (décalée verticalement pour passer par le pion) ; les
// obstacles l'arrêtent et s'y creusent ; tout pion touché sur le trajet est
// éliminé. Mode « y = f(x) » ou équation différentielle « y' = f(x, y) ».
// Tout est déterministe : une partie se rejoue à partir de la graine et des tirs.

/* ================================================================ formules */
const FUNCS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, ln: Math.log, log: Math.log,
  sqrt: Math.sqrt, abs: Math.abs, arcsin: Math.asin, asin: Math.asin, arccos: Math.acos, acos: Math.acos,
  arctan: Math.atan, atan: Math.atan, sinh: Math.sinh, sh: Math.sinh, cosh: Math.cosh, ch: Math.cosh,
  tanh: Math.tanh, th: Math.tanh, floor: Math.floor, ent: Math.floor, sgn: Math.sign, sign: Math.sign,
  cbrt: Math.cbrt, ceil: Math.ceil,
};
const CONSTS = { pi: Math.PI, e: Math.E };
const NAMES = [...Object.keys(FUNCS), ...Object.keys(CONSTS), 'x', 'y'].sort((a, b) => b.length - a.length);

export class FormulaError extends Error {}
const err = (m) => { throw new FormulaError(m); };

function tokenize(src) {
  const s = String(src || '')
    .replace(/[−–—]/g, '-').replace(/[×·∙]/g, '*').replace(/÷/g, '/').replace(/\*\*/g, '^')
    .replace(/²/g, '^2').replace(/³/g, '^3').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/′/g, "'")
    .toLowerCase();
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    if (/[0-9.]/.test(c) || (c === ',' && /[0-9]/.test(s[i - 1] || '') && /[0-9]/.test(s[i + 1] || ''))) {
      let j = i, t = '';
      while (j < s.length && (/[0-9.]/.test(s[j]) || (s[j] === ',' && /[0-9]/.test(s[j - 1] || '') && /[0-9]/.test(s[j + 1] || '')))) { t += s[j] === ',' ? '.' : s[j]; j++; }
      if (/^[0-9]*\.?[0-9]*$/.test(t) && t !== '.' && (t.match(/\./g) || []).length <= 1) {
        out.push({ t: 'num', v: Number(t) }); i = j; continue;
      }
      err(`Nombre mal écrit : « ${t} »`);
    }
    if (/[a-z]/.test(c)) {
      let j = i;
      while (j < s.length && /[a-z]/.test(s[j])) j++;
      let run = s.slice(i, j);
      const at = i;
      while (run) {
        const n = NAMES.find((nm) => run.startsWith(nm));
        if (!n) err(`« ${s.slice(at, j)} » : fonction ou variable inconnue`);
        out.push(FUNCS[n] ? { t: 'fn', v: n } : CONSTS[n] != null ? { t: 'num', v: CONSTS[n], name: n } : { t: 'var', v: n });
        run = run.slice(n.length);
      }
      i = j; continue;
    }
    if ('+-*/^()|'.includes(c)) { out.push({ t: c }); i++; continue; }
    if (c === '[') { out.push({ t: '(' }); i++; continue; }
    if (c === ']') { out.push({ t: ')' }); i++; continue; }
    err(`Symbole inattendu : « ${c} »`);
  }
  return out;
}

/** Compile une formule en fonction (x, y) → nombre. Lève FormulaError (message en français). */
export function compile(src, { allowY = false } = {}) {
  if (String(src || '').length > 240) err('Formule trop longue (240 caractères au plus).');
  const toks = tokenize(src);
  if (!toks.length) err('Écris une fonction de x.');
  let p = 0;
  const peek = () => toks[p];
  const startsPrimary = (t) => t && (t.t === 'num' || t.t === 'var' || t.t === 'fn' || t.t === '(' || (t.t === '|' && !inAbs));
  let inAbs = 0;
  const expect = (t, m) => { if (peek()?.t !== t) err(m); p++; };

  function expr() {
    let a = term();
    while (peek() && (peek().t === '+' || peek().t === '-')) {
      const op = toks[p++].t; const b = term(); const l = a;
      a = op === '+' ? (x, y) => l(x, y) + b(x, y) : (x, y) => l(x, y) - b(x, y);
    }
    return a;
  }
  function term() {
    let a = unary();
    for (;;) {
      const t = peek();
      if (t && (t.t === '*' || t.t === '/')) {
        p++; const b = unary(); const l = a;
        a = t.t === '*' ? (x, y) => l(x, y) * b(x, y) : (x, y) => l(x, y) / b(x, y);
      } else if (startsPrimary(t)) {
        const b = power(); const l = a; a = (x, y) => l(x, y) * b(x, y);
      } else break;
    }
    return a;
  }
  function unary() {
    const t = peek();
    if (t && t.t === '-') { p++; const a = unary(); return (x, y) => -a(x, y); }
    if (t && t.t === '+') { p++; return unary(); }
    return power();
  }
  function power() {
    const base = primary();
    if (peek()?.t === '^') { p++; const ex = unary(); return (x, y) => Math.pow(base(x, y), ex(x, y)); }
    return base;
  }
  // argument d'une fonction écrite sans parenthèses : « sin 2x » = sin(2x), « sin x^2 » = sin(x^2)
  function bareArg() {
    let a = power();
    while (startsPrimary(peek()) && peek().t !== 'fn') { const b = power(); const l = a; a = (x, y) => l(x, y) * b(x, y); }
    return a;
  }
  function primary() {
    const t = toks[p++];
    if (!t) err('La formule s’arrête trop tôt.');
    if (t.t === 'num') { const v = t.v; return () => v; }
    if (t.t === 'var') {
      if (t.v === 'y' && !allowY) err('y n’est utilisable qu’en mode équation différentielle (y′ = f(x, y)).');
      return t.v === 'x' ? (x) => x : (x, y) => y;
    }
    if (t.t === 'fn') {
      const f = FUNCS[t.v];
      let a;
      if (peek()?.t === '(') { p++; a = expr(); expect(')', 'Parenthèse fermante manquante.'); }
      else if (peek()?.t === '^') { // sin^2 x = (sin x)^2
        p++; const ex = unary(); const arg = bareArg();
        return (x, y) => Math.pow(f(arg(x, y)), ex(x, y));
      } else if (startsPrimary(peek())) a = bareArg();
      else err(`Il manque l’argument de ${t.v}.`);
      return (x, y) => f(a(x, y));
    }
    if (t.t === '(') { const a = expr(); expect(')', 'Parenthèse fermante manquante.'); return a; }
    if (t.t === '|') { inAbs++; const a = expr(); inAbs--; expect('|', 'Barre de valeur absolue non fermée.'); return (x, y) => Math.abs(a(x, y)); }
    err(`Symbole inattendu : « ${t.t === 'fn' ? t.v : t.t} »`);
  }
  const f = expr();
  if (p < toks.length) err(toks[p].t === ')' ? 'Parenthèse fermante en trop.' : `Symbole inattendu : « ${toks[p].v ?? toks[p].t} »`);
  return f;
}

/* ================================================================ carte */
export const W = 25; // x ∈ [-W, W]
export const H = 15; // y ∈ [-H, H]
export const HIT = 0.95; // rayon d'un pion
export const CRATER = 1.0;
/** Densité des obstacles : nombre (min, max) et rayon (min, étendue). */
export const OBSTACLES = {
  peu: { n: [4, 6], r: [1.2, 2.2] },
  normal: { n: [6, 9], r: [1.3, 2.6] },
  beaucoup: { n: [9, 14], r: [1.4, 3.8] },
};
export const OBST_LEVELS = [['peu', 'Peu'], ['normal', 'Normal'], ['beaucoup', 'Beaucoup']];
/** Aide à la visée : la trajectoire en entier, son début (AIM_PART unités de longueur) ou rien. */
export const AIDS = [['full', 'Complète'], ['part', 'Début'], ['none', 'Aucune']];
export const AIM_PART = 9;

export function rng(seed) {
  let h = 2166136261 >>> 0;
  for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const r1 = (v) => Math.round(v * 10) / 10;

/** Carte : pions de chaque joueur dans sa bande verticale, obstacles circulaires. */
export function makeMap(seed, nPlayers, unitsPer, obst = 'normal') {
  const r = rng(`map:${seed}`);
  const units = [];
  const span = 2 * W - 2;
  for (let pl = 0; pl < nPlayers; pl++) {
    const zw = span / nPlayers;
    const c = -W + 1 + (pl + 0.5) * zw;
    const half = Math.max(1.5, zw / 2 - (nPlayers > 2 ? 1.5 : 4));
    for (let k = 0; k < unitsPer; k++) {
      let x = 0, y = 0;
      for (let tries = 0; tries < 200; tries++) {
        x = r1(c + (r() * 2 - 1) * half); y = r1((r() * 2 - 1) * (H - 3));
        if (units.every((u) => Math.hypot(u.x - x, u.y - y) > 3.2)) break;
      }
      units.push({ id: units.length, p: pl, k, x, y, alive: true });
    }
  }
  const obstacles = [];
  const O = OBSTACLES[obst] || OBSTACLES.normal;
  const n = O.n[0] + Math.floor(r() * (O.n[1] - O.n[0] + 1));
  for (let tries = 0; obstacles.length < n && tries < 600; tries++) {
    const rad = r1(O.r[0] + Math.pow(r(), 1.6) * O.r[1]);
    const x = r1((r() * 2 - 1) * (W - 2)), y = r1((r() * 2 - 1) * (H - 1));
    if (units.some((u) => Math.hypot(u.x - x, u.y - y) < rad + HIT + 1.6)) continue;
    obstacles.push({ x, y, r: rad });
  }
  return { units, obstacles };
}

/* ================================================================ tir */
const inside = (c, x, y) => (x - c.x) ** 2 + (y - c.y) ** 2 < c.r * c.r;
export const solidAt = (world, x, y) => world.obstacles.some((o) => inside(o, x, y)) && !world.craters.some((c) => inside(c, x, y));

/**
 * Trajet d'un tir, sans rien modifier. shot = { f (texte), d (±1), u (id du pion) }.
 * → { pts: [[x, y]…], hits: [{ id, i }], crater: { x, y, r } | null, end }  ou  { error }
 * end : 'obstacle' | 'edge' | 'undef' (valeur non définie) | 'jump' (discontinuité) | 'long'
 */
export function trace(world, shot, mode) {
  const u = world.units.find((v) => v.id === shot.u);
  if (!u || !u.alive) return { error: 'Ce pion ne peut pas tirer.' };
  let f;
  try { f = compile(shot.f, { allowY: mode === 'ode' }); } catch (e) { return { error: e.message }; }
  const d = shot.d < 0 ? -1 : 1;
  const x0 = u.x, y0 = u.y;
  let f0 = 0;
  if (mode !== 'ode') {
    f0 = f(x0, 0);
    if (!Number.isFinite(f0)) return { error: `Ta fonction n’est pas définie en x = ${String(x0).replace('.', ',')} (là où est ton pion).` };
  } else if (!Number.isFinite(f(x0, y0))) return { error: `y′ n’est pas définie au point de départ (${String(x0).replace('.', ',')} ; ${String(y0).replace('.', ',')}).` };
  const pts = [[x0, y0]];
  const hits = [];
  const hitSet = new Set();
  let x = x0, y = y0, len = 0, end = 'long', crater = null;
  let h = 0.02;
  const MAXDS = 0.06;
  for (let steps = 0; steps < 40000 && len < 700; steps++) {
    let nx, ny, ds;
    if (mode === 'ode') {
      const k1 = f(x, y);
      if (!Number.isFinite(k1)) { end = 'undef'; break; }
      let hh = Math.min(0.04, MAXDS / Math.max(1e-9, Math.abs(k1)));
      if (hh < 2e-5) { end = 'jump'; break; }
      const s = d * hh;
      const k2 = f(x + s / 2, y + (s / 2) * k1), k3 = f(x + s / 2, y + (s / 2) * k2), k4 = f(x + s, y + s * k3);
      nx = x + s; ny = y + (s / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
      if (!Number.isFinite(ny)) { end = 'undef'; break; }
      ds = Math.hypot(s, ny - y);
    } else {
      let hh = h;
      for (;;) {
        nx = x + d * hh; ny = f(nx, 0) - f0 + y0;
        if (!Number.isFinite(ny)) break;
        ds = Math.hypot(hh, ny - y);
        if (ds <= MAXDS || hh < 2e-5) break;
        hh /= 2;
      }
      if (!Number.isFinite(ny)) { end = 'undef'; break; }
      if (ds > 0.5) { end = 'jump'; break; } // saut de la courbe (discontinuité, asymptote)
      h = Math.min(0.05, hh * 1.7);
    }
    x = nx; y = ny; len += ds;
    if (Math.abs(x) > W || Math.abs(y) > H) {
      pts.push([Math.max(-W, Math.min(W, x)), Math.max(-H, Math.min(H, y))]);
      end = 'edge'; break;
    }
    pts.push([x, y]);
    for (const v of world.units) {
      if (!v.alive || hitSet.has(v.id)) continue;
      if (v.id === u.id && len < HIT * 2.2) continue;
      if ((v.x - x) ** 2 + (v.y - y) ** 2 < HIT * HIT) { hitSet.add(v.id); hits.push({ id: v.id, i: pts.length - 1 }); }
    }
    if (solidAt(world, x, y)) { end = 'obstacle'; crater = { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, r: CRATER }; break; }
  }
  return { pts, hits, crater, end };
}

/* ================================================================ partie */
/**
 * Une partie : joueurs [{ name, bot? }], pions par joueur, mode 'fx' | 'ode'.
 * Les tirs s'appliquent dans l'ordre : { f, d, u } ou { skip: true } ou { quit: true }.
 */
export class Duel {
  constructor({ seed, players, unitsPer = 2, mode = 'fx', obst = 'normal' }) {
    this.seed = seed; this.players = players; this.unitsPer = unitsPer; this.mode = mode; this.obst = obst;
    const m = makeMap(seed, players.length, unitsPer, obst);
    this.units = m.units; this.obstacles = m.obstacles; this.craters = [];
    this.cur = 0; this.turn = 0;
    this.next = players.map(() => 0); // prochain pion de chaque joueur (rotation)
    this.quit = players.map(() => false);
    this.log = [];
    this.over = false; this.winner = null;
  }
  get world() { return this; }
  aliveOf(p) { return this.quit[p] ? [] : this.units.filter((u) => u.p === p && u.alive); }
  /** Le pion qui tire pour le joueur p (rotation, en sautant les pions éliminés). */
  shooter(p = this.cur) {
    const mine = this.units.filter((u) => u.p === p);
    for (let k = 0; k < mine.length; k++) { const u = mine[(this.next[p] + k) % mine.length]; if (u.alive) return u; }
    return null;
  }
  /** Direction par défaut : vers le centre de gravité des adversaires. */
  defaultDir(u) {
    const foes = this.units.filter((v) => v.alive && v.p !== u.p && !this.quit[v.p]);
    if (!foes.length) return u.x < 0 ? 1 : -1;
    const mx = foes.reduce((a, v) => a + v.x, 0) / foes.length;
    return mx >= u.x ? 1 : -1;
  }
  /** Applique un tir du joueur courant. Renvoie le trajet (ou { error } sans rien changer). */
  apply(shot) {
    if (this.over) return { error: 'La partie est finie.' };
    const p = this.cur;
    let res;
    if (shot.quit) { this.quit[p] = true; res = { quit: true }; }
    else if (shot.skip) res = { skip: true };
    else {
      const u = shot.u != null ? this.units.find((v) => v.id === shot.u && v.p === p && v.alive) : this.shooter(p);
      if (!u) return { error: 'Ce pion ne peut pas tirer.' };
      res = trace(this, { ...shot, u: u.id }, this.mode);
      if (res.error) return res;
      for (const hit of res.hits) this.units[hit.id].alive = false;
      if (res.crater) this.craters.push(res.crater);
      const mine = this.units.filter((v) => v.p === p);
      this.next[p] = (mine.indexOf(u) + 1) % mine.length;
      res.u = u.id;
    }
    this.log.push({ p, turn: this.turn, shot, res: { hits: res.hits?.map((h) => h.id) || [], end: res.end, u: res.u } });
    this.turn++;
    this.advance();
    return res;
  }
  /** Un joueur quitte la partie hors de son tour (en ligne). */
  forfeit(p) { if (this.over || this.quit[p]) return; this.quit[p] = true; if (this.cur === p) this.advance(true); else this.check(); }
  check() {
    const alive = this.players.map((_, p) => this.aliveOf(p).length > 0);
    const left = alive.filter(Boolean).length;
    if (left <= 1) { this.over = true; this.winner = left === 1 ? alive.indexOf(true) : null; }
    return alive;
  }
  advance(fromCur = false) {
    const alive = this.check();
    if (this.over) return;
    const n = this.players.length;
    for (let k = fromCur ? 0 : 1; k <= n; k++) { const q = (this.cur + k) % n; if (alive[q]) { this.cur = q; return; } }
  }
}

/* ================================================================ Epsi (ordinateur) */
const fm = (v) => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? '0' : String(r); };
const sh = (c) => (c >= 0 ? `x - ${fm(c)}` : `x + ${fm(-c)}`); // « x - c »
const plus = (s) => (s.startsWith('-') ? ` - ${s.slice(1)}` : ` + ${s}`);

/** Construit (expression de f, expression de f') pour une famille de courbes. */
function family(kind, P) {
  const parts = [], dparts = [];
  let a = P.a;
  if (kind === 'bump' || kind === 'bump2') {
    for (const b of P.bumps) {
      const g = `exp(-((${sh(b.c)})/${fm(b.w)})^2)`;
      parts.push(`${fm(b.h)}*${g}`);
      dparts.push(`${fm((-2 * b.h) / (b.w * b.w))}*(${sh(b.c)})*${g}`);
    }
  }
  if (kind === 'step') {
    parts.push(`${fm(P.h)}*tanh((${sh(P.c)})/${fm(P.s)})`);
    dparts.push(`${fm(P.h / P.s)}*(1 - tanh((${sh(P.c)})/${fm(P.s)})^2)`);
  }
  if (kind === 'para') {
    parts.push(`${fm(P.q)}*(${sh(P.x0)})*(${sh(P.x1)})`);
    dparts.push(`${fm(P.q)}*(2*x - ${fm(P.x0 + P.x1)})`.replace('- -', '+ '));
  }
  const lin = `${fm(a)}*x`;
  const f = [lin, ...parts].reduce((acc, s, i) => (i ? acc + plus(s) : s), '');
  const df = [fm(a), ...dparts].reduce((acc, s, i) => (i ? acc + plus(s) : s), '');
  return { f, df };
}
/** Valeur de la partie non linéaire (pour viser) : G(x). */
function extra(kind, P, x) {
  if (kind === 'bump' || kind === 'bump2') return P.bumps.reduce((s, b) => s + b.h * Math.exp(-(((x - b.c) / b.w) ** 2)), 0);
  if (kind === 'step') return P.h * Math.tanh((x - P.c) / P.s);
  if (kind === 'para') return P.q * (x - P.x0) * (x - P.x1);
  return 0;
}

export const BOT_LEVELS = [['facile', 'Facile'], ['moyen', 'Moyen'], ['expert', 'Expert']];
/** Chance qu'a Epsi de viser juste à un tour donné (quand il a trouvé un tir qui touche). */
export const BOT_ACC = { facile: 0.2, moyen: 0.4, expert: 0.75 };

/**
 * Le tir d'Epsi : cherche au hasard une courbe qui touche un adversaire sans toucher ses alliés,
 * puis, selon son niveau, la garde ou la fausse exprès (il passe à côté, comme un humain).
 * En facile et moyen, son premier tir de la partie sert toujours de réglage.
 * opts.acc remplace la précision du niveau (1 : toujours juste).
 */
export function botShot(duel, level = 'moyen', seed = `${duel.seed}:${duel.turn}`, opts = {}) {
  const r = rng(`bot:${seed}`);
  const u = duel.shooter();
  if (!u) return { skip: true };
  const foes = duel.units.filter((v) => v.alive && v.p !== u.p && !duel.quit[v.p]).sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x));
  if (!foes.length) return { skip: true };
  const between = (a, b) => a + (b - a) * (0.2 + 0.6 * r());
  const out = (kind, P, d) => { const { f, df } = family(kind, P); return { f: duel.mode === 'ode' ? df : f, d, u: u.id }; };
  const count = (res) => ({ foe: res.hits.filter((h) => duel.units[h.id].p !== u.p).length, own: res.hits.filter((h) => duel.units[h.id].p === u.p).length });
  let best = null;
  const budget = level === 'facile' ? 140 : level === 'moyen' ? 320 : 700;
  const t0 = Date.now();
  for (let it = 0; it < budget && Date.now() - t0 < 900; it++) {
    const tg = foes[Math.floor(Math.pow(r(), 1.8) * foes.length)];
    if (Math.abs(tg.x - u.x) < 0.5) continue;
    const d = tg.x > u.x ? 1 : -1;
    const kinds = ['line', 'bump', 'bump', 'bump2', 'step', 'para'];
    const kind = it < 4 ? 'line' : kinds[Math.floor(r() * kinds.length)];
    const P = {};
    if (kind === 'bump' || kind === 'bump2') {
      P.bumps = Array.from({ length: kind === 'bump' ? 1 : 2 }, () => ({ c: Math.round(between(u.x, tg.x) * 10) / 10, w: Math.round((0.8 + r() * 3.5) * 10) / 10, h: Math.round(((r() < 0.5 ? -1 : 1) * (1.5 + r() * 11)) * 10) / 10 }));
    } else if (kind === 'step') {
      P.c = Math.round(between(u.x, tg.x) * 10) / 10; P.s = Math.round((0.3 + r() * 2) * 10) / 10; P.h = Math.round(((r() < 0.5 ? -1 : 1) * (1 + r() * 8)) * 10) / 10;
    } else if (kind === 'para') {
      P.x0 = u.x; P.x1 = tg.x; P.q = Math.round(((r() * 2 - 1) * 0.6) * 100) / 100;
    }
    const ex = extra(kind, P, tg.x) - extra(kind, P, u.x);
    P.a = (tg.y - u.y - ex) / (tg.x - u.x);
    if (Math.abs(P.a) > 12) continue;
    const shot = out(kind, P, d);
    const res = trace(duel, shot, duel.mode);
    if (res.error) continue;
    const c = count(res);
    const score = c.foe * 10 - c.own * 15 - (kind === 'line' ? 0 : 0.5) - shot.f.length / 200;
    if (c.foe && !c.own && (!best || score > best.score)) best = { shot, score, kind, P, tg };
    if (best && level !== 'expert' && best.score >= 9) break;
    if (best && best.score >= 19) break;
  }
  if (!best) {
    // rien de sûr : tir droit vers un adversaire (il creusera l'obstacle), sans toucher un allié
    for (const tg of foes) {
      const shot = out('line', { a: (tg.y - u.y) / (tg.x - u.x || 1) }, tg.x >= u.x ? 1 : -1);
      const res = trace(duel, shot, duel.mode);
      if (!res.error && !count(res).own) return shot;
    }
    return { skip: true };
  }
  const myShots = duel.log.filter((l) => l.p === u.p && !l.shot.skip && !l.shot.quit).length;
  const acc = opts.acc ?? ((level !== 'expert' && myShots === 0) ? 0 : BOT_ACC[level] ?? BOT_ACC.moyen);
  if (r() < acc) return best.shot;
  // Epsi se trompe : la pente dévie assez pour passer à côté (sans toucher personne)
  let fallback = null;
  for (let k = 0; k < 40; k++) {
    const amp = 0.08 + r() * 0.3 + k * 0.01;
    const P = { ...best.P, a: best.P.a * (1 + (r() < 0.5 ? -1 : 1) * amp) + (r() < 0.5 ? -1 : 1) * (0.05 + r() * 0.15) };
    const shot = out(best.kind, P, best.shot.d);
    const res = trace(duel, shot, duel.mode);
    if (res.error) continue;
    const c = count(res);
    if (!c.foe && !c.own) return shot;
    if (!c.own && !fallback) fallback = shot;
  }
  return fallback || best.shot;
}

/** Points d'une victoire contre Epsi : moins d'aide à la visée, plus de points. */
export const AID_BONUS = { full: 1, part: 1.25, none: 1.5 };
export function winScore(level, shots, survivors, aide = 'full') {
  const base = { facile: 100, moyen: 200, expert: 350 }[level] || 100;
  return Math.round((base + Math.max(0, 12 - shots) * 10 + survivors * 25) * (AID_BONUS[aide] || 1));
}
