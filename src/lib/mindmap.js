// Carte mentale d'un chapitre, construite à partir du cours importé : le plan
// (parties, sous-parties) donne les branches, les encadrés (définitions,
// théorèmes, « À retenir »…) les feuilles. Mise en page « deux côtés » : le
// chapitre au centre, les parties réparties à gauche et à droite.

const ABBR = [
  [/^Définitions?/i, 'Déf.'], [/^Propositions?/i, 'Prop.'], [/^Théorèmes?/i, 'Th.'], [/^Corollaires?/i, 'Cor.'],
  [/^Lemmes?/i, 'Lemme'], [/^Méthodes?/i, 'Méthode'], [/^Propriétés?/i, 'Propr.'], [/^Remarques?/i, 'Rq'],
  [/^Notations?/i, 'Not.'], [/^(On retiendra|À retenir|A retenir)/i, '★'],
];

export const PALETTE = ['#e8743b', '#3a85cf', '#2f9e74', '#8a6bd6', '#d65f86', '#b0892b', '#1b9aaa', '#c4572e'];

const cap = (t) => {
  const s = String(t || '').trim();
  // TITRES EN MAJUSCULES → Titres en minuscules
  if (s.length > 4 && s === s.toUpperCase() && /[A-ZÀ-Ý]{3}/.test(s)) return s.charAt(0) + s.slice(1).toLowerCase();
  return s;
};

export function cardShortLabel(c) {
  const lab = String(c.label || '');
  for (const [re, ab] of ABBR) if (re.test(lab)) return ab === '★' ? '★' : lab.replace(re, ab);
  return lab;
}

/** Texte d'une feuille : titre de l'encadré, sinon le début de son texte. */
export function cardText(c, max = 70) {
  if (c.title && !/^(Admis|Admis provisoirement)$/i.test(c.title)) return c.title;
  const t = String(c.snippet || '').replace(/\s+/g, ' ').trim();
  if (!t) return c.label;
  return t.length > max ? t.slice(0, max).replace(/\s+\S*$/, '') + '…' : t;
}

/**
 * Arbre de la carte : { id, kind: 'root'|'head'|'card', label, children, card? }.
 * `cards` : les encadrés du chapitre ; `outlines` : plans des cours (un par PDF).
 */
export function buildTree(ch, cards) {
  const root = { id: 'root', kind: 'root', label: ch.title || ch.label, children: [] };
  const used = new Set();
  // le cours qui a le plus d'encadrés sert de squelette
  const ranked = [...(ch.outlines || [])].map((o) => ({ ...o, n: cards.filter((c) => c.part?.docId === o.docId).length })).sort((a, b) => b.n - a.n);
  const main = ranked[0];
  if (main) {
    const stack = [{ level: 0, node: root }];
    const heads = [];
    main.outline.forEach((o, i) => {
      while (stack.length > 1 && stack[stack.length - 1].level >= o.level) stack.pop();
      const node = { id: `h${i}`, kind: 'head', label: cap(o.text), level: o.level, at: o.at, children: [] };
      stack[stack.length - 1].node.children.push(node);
      stack.push({ level: o.level, node });
      heads.push(node);
    });
    // chaque encadré va sous le dernier titre qui le précède dans le PDF
    for (const c of cards.filter((x) => x.part?.docId === main.docId && x.at != null).sort((a, b) => a.at - b.at)) {
      const h = [...heads].reverse().find((x) => x.at < c.at);
      (h || root).children.push({ id: `c:${c.id}`, kind: 'card', label: cardText(c), tag: cardShortLabel(c), card: c, children: [] });
      used.add(c.id);
    }
  }
  // les autres encadrés (autre PDF, ancien découpage) : regroupés par leur contexte
  const rest = cards.filter((c) => !used.has(c.id));
  const byCtx = new Map();
  for (const c of rest) {
    const parts = String(c.context || 'Autres encadrés').split(' › ').map(cap);
    let parent = root;
    parts.forEach((p, i) => {
      const key = parts.slice(0, i + 1).join(' › ');
      let n = byCtx.get(key) || parent.children.find((x) => x.kind === 'head' && x.label === p);
      if (!n) { n = { id: `x:${key}`, kind: 'head', label: p, level: i + 1, children: [] }; parent.children.push(n); }
      byCtx.set(key, n);
      parent = n;
    });
    parent.children.push({ id: `c:${c.id}`, kind: 'card', label: cardText(c), tag: cardShortLabel(c), card: c, children: [] });
  }
  // nombre d'encadrés sous chaque nœud
  const count = (n) => (n.count = n.kind === 'card' ? 1 : n.children.reduce((a, x) => a + count(x), 0));
  count(root);
  // une partie sans encadré mais avec des sous-parties reste (c'est le plan) ; on enlève les doublons vides
  return root;
}

// ---------------- Mise en page ----------------
let ctx = null;
function measure(text, font) {
  if (!ctx) ctx = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  if (!ctx) return text.length * 7;
  ctx.font = font;
  return ctx.measureText(text).width;
}

const STYLE = {
  root: { font: '800 17px Nunito, system-ui, sans-serif', size: 17, max: 210, padX: 18, padY: 12, line: 21 },
  head1: { font: '800 14.5px Nunito, system-ui, sans-serif', size: 14.5, max: 190, padX: 14, padY: 9, line: 18 },
  head: { font: '700 13.5px Nunito, system-ui, sans-serif', size: 13.5, max: 180, padX: 12, padY: 7, line: 17 },
  work: { font: '800 13px Nunito, system-ui, sans-serif', size: 13, max: 215, padX: 12, padY: 7, line: 16.5 },
  card: { font: '600 12.5px Nunito, system-ui, sans-serif', size: 12.5, max: 200, padX: 10, padY: 6, line: 16 },
};

const SUB_FONT = '600 11.5px Nunito, system-ui, sans-serif';
/** Une ligne, coupée si elle dépasse `max`. */
function cut(text, max) {
  if (measure(text, SUB_FONT) <= max) return text;
  let t = text;
  while (t.length > 4 && measure(`${t}…`, SUB_FONT) > max) t = t.slice(0, -1);
  return `${t.trim()}…`;
}

function wrap(text, st, reserve = 0) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (measure(t, st.font) + (lines.length ? 0 : reserve) > st.max && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  if (lines.length > 3) { lines.length = 3; lines[2] = lines[2].replace(/\s*\S*$/, '') + '…'; }
  return lines;
}

/**
 * Positions des nœuds visibles. `open` : ensemble des ids dépliés.
 * Renvoie { nodes: [{...node, x, y, w, h, lines, side, depth, color}], links, box }.
 */
export function layout(root, open) {
  const H_GAP = 46, V_GAP = 10;
  const prep = (n, depth, color) => {
    const st = n.kind === 'root' ? STYLE.root : n.kind === 'card' ? STYLE.card : n.kind === 'work' || n.kind === 'more' ? STYLE.work : depth === 1 ? STYLE.head1 : STYLE.head;
    const reserve = n.kind === 'card' ? measure(n.tag + ' ', '800 12.5px Nunito, system-ui, sans-serif') + 14 : 0;
    const lines = wrap(n.label, st, reserve);
    const dot = n.kind === 'work' ? 12 : 0, subs = (n.subs || []).map((x) => cut(x, 240));
    const w = Math.max(...lines.map((l, i) => measure(l, st.font) + (i === 0 ? reserve : 0) + dot), ...subs.map((x) => measure(x, SUB_FONT) + dot)) + st.padX * 2 + (n.kind === 'head' && n.children.length && !open.has(n.id) ? 34 : 0);
    const h = lines.length * st.line + subs.length * 14.5 + st.padY * 2;
    const kids = n.kind === 'root' || open.has(n.id) ? n.children : [];
    const out = { ...n, st, lines, subs, reserve, w: Math.ceil(w), h, depth, color, kids: [] };
    out.kids = kids.map((k, i) => prep(k, depth + 1, depth === 0 ? k.color || PALETTE[i % PALETTE.length] : color));
    out.span = Math.max(h, out.kids.reduce((a, k) => a + k.span, 0) + V_GAP * Math.max(0, out.kids.length - 1));
    return out;
  };
  const r = prep(root, 0, '#1d2b4f');
  // répartition gauche / droite équilibrée (en hauteur)
  const right = [], left = [];
  let hr = 0, hl = 0;
  // `side` imposé (1 droite, -1 gauche) : une branche ne change pas de côté quand on en ouvre une autre
  r.kids.forEach((k) => { if (k.side ? k.side > 0 : hr <= hl) { right.push(k); hr += k.span + V_GAP; } else { left.push(k); hl += k.span + V_GAP; } });
  const nodes = [], links = [];
  const place = (n, x, yTop, side) => {
    n.x = x; n.y = yTop + n.span / 2; n.side = side;
    nodes.push(n);
    let y = yTop + (n.span - (n.kids.reduce((a, k) => a + k.span, 0) + V_GAP * Math.max(0, n.kids.length - 1))) / 2;
    for (const k of n.kids) {
      const kx = x + side * (n.w / 2 + H_GAP + k.w / 2);
      place(k, kx, y, side);
      links.push({ from: n, to: k });
      y += k.span + V_GAP;
    }
  };
  r.x = 0; r.y = 0; r.side = 0;
  nodes.push(r);
  for (const [list, side, total] of [[right, 1, hr - V_GAP], [left, -1, hl - V_GAP]]) {
    let y = -total / 2;
    for (const k of list) {
      place(k, side * (r.w / 2 + H_GAP + 10 + k.w / 2), y, side);
      links.push({ from: r, to: k });
      y += k.span + V_GAP;
    }
  }
  const box = {
    x0: Math.min(...nodes.map((n) => n.x - n.w / 2)) - 30, x1: Math.max(...nodes.map((n) => n.x + n.w / 2)) + 30,
    y0: Math.min(...nodes.map((n) => n.y - n.h / 2)) - 30, y1: Math.max(...nodes.map((n) => n.y + n.h / 2)) + 30,
  };
  return { nodes, links, box };
}

/** Ids dépliés par défaut : tout si la carte est petite, sinon les parties seulement. */
export function defaultOpen(root) {
  const open = new Set();
  const total = root.count || 0;
  const walk = (n, depth) => {
    if (n.kind !== 'head') { n.children.forEach((k) => walk(k, depth + 1)); return; }
    if (total <= 30 || depth <= 1) open.add(n.id);
    n.children.forEach((k) => walk(k, depth + 1));
  };
  walk(root, 0);
  return open;
}

export function allHeads(root) {
  const out = [];
  const walk = (n) => { if (n.kind === 'head' && n.children.length) out.push(n.id); n.children.forEach(walk); };
  walk(root);
  return out;
}
