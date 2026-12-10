// Découpage automatique d'une fiche PDF en exercices / indications / corrections.
//
// Principe : on lit la position de chaque morceau de texte (pdf.js), on repère
// les lignes « Exercice 3.17 » (ancres) et les titres de section (police plus
// grande), puis on découpe la page en zones rectangulaires. Les zones sont
// ensuite affichées comme des images du PDF : les formules restent parfaites.
//
// Ce module ne dépend pas du DOM : il tourne aussi sous Node pour les tests.
// Le rognage des marges blanches (au pixel près) est injecté via `trimSegment`.

export const PARSER_VERSION = 7;
const ANCHOR_RE = /^\s*Exercice\s+(\d+)(?:\s*\.\s*(\d+))?\s*\.?(?=\s|$)/i;
const STAR_RUN_RE = /^[HI]{5}$/; // police LaTeX à étoiles : H = pleine, I = vide
const STAR_UNICODE_RE = /^[★☆✩✭✮⭐]{1,5}$/u;
const DOTS_RE = /\(?\s*([●○◯⚫⚪]{2,5})\s*\)?/u; // difficulté « (●●○) » des fiches de physique
// Titres de section des fiches (même s'ils ne sont pas écrits plus gros)
const SECTION_RE = /^(les\s+)?exercices?\s+(d['’]\s?application|incontournables?|avec|d['’]\s?entra[iî]nement|de\s+base|classiques?|pour\s|d['’]\s?approfondissement|compl[ée]mentaires?)|^pour\s+aller\s+plus\s+loin|^approfondissements?$|^entra[iî]nements?$|^pour\s+s['’]\s?entra[iî]ner|^(niveau|partie)\s+\d/i;
// Encadrés de cours qui deviennent des cartes de révision
const CARD_MATH_RE = /^(Définitions?|Théorèmes?|Propositions?|Propriétés?|Corollaires?|Lemmes?|Formules?)\s*(\d+(?:\.\d+)*)?\s*\.?\s*(?:\((.{2,80})\))?\s*\.?$/i;
const CARD_PHYS_RE = /^(?:À|A)\s+retenir\b|^On\s+retiendra\b|^Retenir\s*:|^(?:Lois?|Relations?|Formules?)\s+(?:de|du|des|d['’])\s*\S+.*:\s*$/i;
const STOP_RE = /^(Remarques?|Rq|Exemples?|Applications?|Attention|Démonstration|Preuve|Notations?|Méthode|Indice|Exercice)\b/i;
const COURSE_HEAD_RE = /^(?:[IVX]{1,4}|[A-H])[.)]\s+[\p{Lu}\p{Ll}]|^\d{1,2}[.)]\s+\p{Lu}|^[a-h][.)/]\s+\p{L}/u;
const CODE_RE = /^([A-Z]{1,2})\s?(\d{1,2})$/; // code de chapitre : E1, O3, M12…
const lead = (t) => t.replace(/^[^\p{L}\p{N}(]+/u, '');

const median = (arr) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

function itemSize(it) {
  const [a, b] = it.transform;
  return Math.hypot(a, b) || it.height || 10;
}

export function normalize(items) {
  return items
    .filter((it) => it.str && it.str.trim())
    .map((it) => ({
      str: it.str,
      x: it.transform[4],
      y: it.transform[5], // repère PDF : y vers le haut
      w: it.width,
      size: itemSize(it),
      font: it.fontName || '',
    }));
}

/** Regroupe les morceaux de texte (normalisés) en lignes (même ligne de base). */
export function toLines(items) {
  const sorted = [...items].sort((p, q) => q.y - p.y || p.x - q.x);
  const lines = [];
  for (const it of sorted) {
    const line = lines.find((l) => Math.abs(l.y - it.y) <= Math.max(1.5, it.size * 0.2));
    if (line) line.items.push(it);
    else lines.push({ y: it.y, items: [it] });
  }
  for (const l of lines) {
    l.items.sort((p, q) => p.x - q.x);
    l.x = l.items[0].x;
    l.right = Math.max(...l.items.map((i) => i.x + i.w));
    l.size = Math.max(...l.items.map((i) => i.size));
    l.minSize = Math.min(...l.items.map((i) => i.size));
    let text = '', prev = null;
    for (const i of l.items) {
      if (prev && i.x - (prev.x + prev.w) > i.size * 0.12 && !/\s$/.test(text)) text += ' ';
      text += i.str;
      prev = i;
    }
    l.text = text.replace(/\s+/g, ' ').trim();
  }
  return lines.sort((p, q) => q.y - p.y);
}

/** Taille de police dominante (pondérée par la longueur du texte). */
export function bodySize(lines) {
  const count = new Map();
  for (const l of lines)
    for (const it of l.items) {
      const k = Math.round(it.size * 2) / 2;
      count.set(k, (count.get(k) || 0) + it.str.length);
    }
  let best = 10, n = -1;
  for (const [k, v] of count) if (v > n) { best = k; n = v; }
  return best;
}

function letters(s) {
  return (s.match(/\p{L}/gu) || []).length;
}

/**
 * Difficulté écrite après « Exercice n » : police LaTeX à étoiles (« HHIII »), étoiles
 * Unicode (★★☆☆☆), éventuellement après le titre ou découpées en plusieurs morceaux.
 */
function parseStars(line, anchorItemIdx) {
  const after = line.items.slice(anchorItemIdx + 1);
  const anchorFont = line.items[anchorItemIdx]?.font;
  // suites de morceaux consécutifs faits uniquement de H / I (ou d'étoiles Unicode)
  let run = '', runFont = null;
  const flush = () => {
    const s = run; run = ''; runFont = null;
    if (/^[HI]{3,5}$/.test(s) && (s.length === 5 || s.includes('I'))) return (s.match(/H/g) || []).length;
    if (/^[★☆✩✭✮⭐]{1,5}$/u.test(s)) return (s.match(/[★✭✮⭐]/gu) || []).length;
    return null;
  };
  for (const it of after) {
    const s = it.str.replace(/\s+/g, '');
    const starish = /^[HI]+$/.test(s) ? 'HI' : /^[★☆✩✭✮⭐]+$/u.test(s) ? 'U' : null;
    // « HI » isolé dans la police du texte : sans doute un mot (« I »), pas des étoiles
    const ok = starish && (starish === 'U' || s.length >= 3 || (it.font && it.font !== anchorFont));
    if (ok && (runFont == null || runFont === starish)) { run += s; runFont = starish; continue; }
    if (run) { const n = flush(); if (n != null) return n; }
    if (ok) { run = s; runFont = starish; }
  }
  if (run) { const n = flush(); if (n != null) return n; }
  const m = line.text.match(/[★☆]{3,5}/u);
  if (m) return (m[0].match(/★/g) || []).length;
  return null;
}
/** Étoiles posées un peu plus haut ou plus bas que « Exercice n » (autre ligne de base). */
function nearbyStars(pg, l) {
  for (const o of pg.content) {
    if (o === l || o.col !== l.col || Math.abs(o.y - l.y) > l.size * 0.8 || o.x < l.x) continue;
    const t = o.text.replace(/\s+/g, '');
    if (/^[HI]{5}$/.test(t)) return (t.match(/H/g) || []).length;
    if (/^[★☆✩✭✮⭐]{3,5}$/u.test(t)) return (t.match(/[★✭✮⭐]/gu) || []).length;
  }
  return null;
}

/**
 * Étoiles dessinées (TikZ) au bout de la ligne « Exercice n » : une rangée de 3 à 10
 * petites formes identiques, régulièrement espacées ; pleine = remplie, vide = contour.
 * Renvoie les rangées en coordonnées PDF (origine en bas à gauche).
 */
export async function vectorStarRows(page, OPS) {
  const ol = await page.getOperatorList();
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const FILL = new Set([OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
  const STROKE = new Set([OPS.stroke, OPS.closeStroke]);
  const white = (c) => c != null && (/^#f[a-f0-9]f[a-f0-9]f[a-f0-9]$/i.test(String(c)) || c === 1 || (Array.isArray(c) && c.every((v) => v >= 0.94)));
  let ctm = [1, 0, 0, 1, 0, 0], fill = null;
  const stack = [], shapes = [];
  for (let i = 0; i < ol.fnArray.length; i++) {
    const f = ol.fnArray[i], a = ol.argsArray[i];
    if (f === OPS.save) stack.push([ctm, fill]);
    else if (f === OPS.restore) [ctm, fill] = stack.pop() || [[1, 0, 0, 1, 0, 0], null];
    else if (f === OPS.transform) ctm = mul(ctm, a);
    else if (f === OPS.paintFormXObjectBegin) { stack.push([ctm, fill]); if (a?.[0]) ctm = mul(ctm, Array.from(a[0])); }
    else if (f === OPS.paintFormXObjectEnd) [ctm, fill] = stack.pop() || [[1, 0, 0, 1, 0, 0], null];
    else if (f === OPS.setFillRGBColor || f === OPS.setFillGray || f === OPS.setFillColor) fill = f === OPS.setFillRGBColor ? a?.[0] ?? a : Array.from(a || []);
    else if (f === OPS.constructPath) {
      const op = a[0], mm = a[2];
      if (!mm || !(FILL.has(op) || STROKE.has(op))) continue;
      const xs = [ctm[0] * mm[0] + ctm[2] * mm[1] + ctm[4], ctm[0] * mm[2] + ctm[2] * mm[3] + ctm[4]];
      const ys = [ctm[1] * mm[0] + ctm[3] * mm[1] + ctm[5], ctm[1] * mm[2] + ctm[3] * mm[3] + ctm[5]];
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const w = x1 - x0, h = y1 - y0;
      if (w < 3 || h < 3 || w > 16 || h > 16 || Math.abs(w - h) > Math.max(w, h) * 0.35) continue;
      shapes.push({ x0, x1, y0, y1, w, h, filled: FILL.has(op) && !white(fill) });
    }
  }
  // une même étoile peut être remplie puis contournée : on fusionne par position
  const uniq = [];
  for (const s of shapes) {
    const d = uniq.find((u) => Math.abs(u.x0 - s.x0) < 1 && Math.abs(u.y0 - s.y0) < 1 && Math.abs(u.w - s.w) < 1.5);
    if (d) d.filled ||= s.filled; else uniq.push({ ...s });
  }
  uniq.sort((p, q) => q.y0 - p.y0 || p.x0 - q.x0);
  const rows = [];
  for (const s of uniq) {
    const r = rows.find((r) => Math.abs(r.y0 - s.y0) < 1 && Math.abs(r.w - s.w) < 1.5 && s.x0 - r.x1 >= -0.5 && s.x0 - r.x1 < r.w * 1.2);
    if (r) { r.items.push(s); r.x1 = s.x1; } else rows.push({ y0: s.y0, y1: s.y1, x0: s.x0, x1: s.x1, w: s.w, items: [s] });
  }
  return rows
    .filter((r) => r.items.length >= 3 && r.items.length <= 10 && r.items.some((s) => s.filled))
    .map((r) => ({ y0: r.y0, y1: r.y1, x0: r.x0, x1: r.x1, total: r.items.length, filled: r.items.filter((s) => s.filled).length }));
}

/** Détecte le type du document à partir du texte de la première page. */
export function detectKind(firstPageText, fileName = '') {
  // « solutions » revient souvent dans un cours (« l'ensemble des solutions ») : on ne
  // regarde que le nom du fichier et l'en-tête de la première page.
  const head = firstPageText.split('\n').slice(0, 8).join('\n');
  if (/corrig|correction|solutions?\b/i.test(fileName) || /corrig|correction/i.test(head) || /^\s*solutions?\s*(?:des|du|de|d['’]|aux|:|$)/im.test(head)) return 'correction';
  const t = `${firstPageText} ${fileName}`.toLowerCase();
  if (/^\s*indications?\b/.test(firstPageText.toLowerCase())) return 'hints';
  if (/(^|[^a-z])(cours|poly(copi[ée])?)([^a-z]|$)/.test(fileName.toLowerCase())) return 'cours';
  return 'td';
}

/** Chapitre : « Chapitre 3 » → 3 ; code « E1 » en gros en haut de la 1re page → 'E1'. */
function detectChapter(first, docBody, fileName) {
  const text = first.lines.map((l) => l.text).join('\n');
  let m = text.match(/Chapitre\s+(\d+)/i);
  if (m) return Number(m[1]);
  for (const l of first.lines) {
    if (l.y < first.H * 0.72) break;
    for (const it of l.items) {
      const c = it.str.trim().match(CODE_RE);
      if (c && it.size >= docBody * 1.2) return c[1] + c[2];
    }
  }
  const base = fileName.replace(/\.pdf$/i, '');
  m = base.match(/chap(?:itre)?[\s_-]*(\d+)/i);
  if (m) return Number(m[1]);
  m = base.match(/(?:^|[^A-Za-z0-9])([A-Z]{1,2})(\d{1,2})(?=[^A-Za-z0-9]|$)/);
  if (m && !/^(TD|TP|DS|DM)$/.test(m[1])) return m[1] + m[2];
  return null;
}

/**
 * Rectangles dessinés (encadrés) d'une page, en coordonnées « haut-gauche ».
 * On suit la matrice courante et on retient : les grands aplats (tcolorbox) et
 * les cadres formés d'un filet horizontal + filets verticaux (tableaux Word).
 */
export async function pageBoxes(page, OPS, H) {
  const ol = await page.getOperatorList();
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const rects = [];
  for (let i = 0; i < ol.fnArray.length; i++) {
    const f = ol.fnArray[i], a = ol.argsArray[i];
    if (f === OPS.save) stack.push(ctm);
    else if (f === OPS.restore) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
    else if (f === OPS.transform) ctm = mul(ctm, a);
    else if (f === OPS.paintFormXObjectBegin) { stack.push(ctm); if (a?.[0]) ctm = mul(ctm, Array.from(a[0])); }
    else if (f === OPS.paintFormXObjectEnd) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
    else if (f === OPS.constructPath) {
      const op = a[0], mm = a[2];
      if (!mm || op === OPS.endPath) continue;
      if (![OPS.fill, OPS.eoFill, OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].includes(op)) continue;
      const pts = [[mm[0], mm[1]], [mm[2], mm[3]], [mm[0], mm[3]], [mm[2], mm[1]]].map(([x, y]) => [ctm[0] * x + ctm[2] * y + ctm[4], ctm[1] * x + ctm[3] * y + ctm[5]]);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      rects.push({ x0: Math.min(...xs), x1: Math.max(...xs), y0: H - Math.max(...ys), y1: H - Math.min(...ys) });
    }
  }
  const boxes = [];
  for (const r of rects) {
    const w = r.x1 - r.x0, h = r.y1 - r.y0;
    if (w > 120 && h > 14 && h < H * 0.9) boxes.push(r);
  }
  // cadres en filets : un filet horizontal en haut, puis une chaîne de filets verticaux à gauche
  const hor = rects.filter((r) => r.x1 - r.x0 > 120 && r.y1 - r.y0 < 2.5);
  const ver = rects.filter((r) => r.x1 - r.x0 < 2.5 && r.y1 - r.y0 > 1.5);
  for (const t of hor) {
    let bottom = t.y1, grew = true;
    while (grew) {
      grew = false;
      for (const v of ver) {
        if (Math.abs(v.x0 - t.x0) < 2.5 && v.y0 <= bottom + 1.5 && v.y1 > bottom + 0.5) { bottom = v.y1; grew = true; }
      }
    }
    if (bottom - t.y0 > 12) boxes.push({ x0: t.x0, x1: t.x1, y0: t.y0, y1: bottom });
  }
  return boxes;
}

/**
 * Analyse un document pdf.js déjà ouvert.
 * @returns {Promise<{kind, chapter, chapterTitle, pages, items: Array}>}
 *   items : { role: 'statement'|'hint'|'correction', chapter, num, stars,
 *             section, title, order, segments: [{page,x0,y0,x1,y1}] }
 *   (coordonnées en points PDF, origine en haut à gauche)
 */
/**
 * Découpe un PDF. Deux options pour le découpage hybride (algorithme, puis Gemini) :
 *  - linesOnly : renvoie seulement les lignes de texte numérotées « page.indice » (pour Gemini) ;
 *  - aiPlan : plan renvoyé par Gemini ({ kind, chapter, chapterTitle, items: [{ role, num, start }], stops })
 *    utilisé à la place des repères « Exercice n » ; les zones sont calculées comme d'habitude.
 */
export async function parsePdf(pdf, { fileName = '', kindHint = null, trimSegment = null, onProgress = null, OPS = null, linesOnly = false, aiPlan = null } = {}) {
  const pages = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    const items = normalize(tc.items);
    pages.push({ num: p, W: vp.width, H: vp.height, items, lines: toLines(items), page });
    onProgress?.({ phase: 'read', page: p, total: pdf.numPages });
  }
  const docBody = bodySize(pages.flatMap((pg) => pg.lines));

  // ---- Métadonnées : type, chapitre, titre ----
  const first = pages[0];
  const firstText = first.lines.map((l) => l.text).join('\n');
  let kind = kindHint || detectKind(firstText, fileName);
  let chapter = detectChapter(first, docBody, fileName);
  const titleCands = first.lines.filter((l) =>
    letters(l.text) >= 3 && l.size > docBody * 1.2 &&
    !/chapitre|corrig|mpsi|mp2i|pcsi|psi\b|lyc[ée]e|^\s*(td|tp)\b/i.test(l.text) && !CODE_RE.test(l.text) && !ANCHOR_RE.test(l.text));
  let chapterTitle = null;
  if (titleCands.length) {
    const big = Math.max(...titleCands.map((l) => l.size));
    const parts = [];
    let last = null;
    for (const l of titleCands) {
      if (Math.abs(l.size - big) > 0.6) continue;
      if (last && last.y - l.y > l.size * 2.2) break;
      parts.push(l.text);
      last = l;
    }
    chapterTitle = parts.join(' — ').replace(/\s+-\s+/g, '-').replace(/^[A-Z]{1,2}\d{1,2}\s+/, '').slice(0, 140);
  }

  // ---- En-têtes et pieds de page (lignes pleine largeur) ----
  const sig = (t) => t.replace(/[\d\s.]+/g, '').toLowerCase();
  const topSigs = pages.map((pg) => sig(pg.lines[0]?.text || ''));
  const headerRepeats = (t) => sig(t).length >= 3 && topSigs.filter((x) => x === sig(t)).length >= 2;
  for (const pg of pages) {
    const ls = pg.lines;
    pg.top = 0;
    pg.bottom = pg.H;
    const drop = new Set();
    if (ls.length >= 2) {
      const [h, next] = ls;
      const gap = h.y - (next.y + next.size);
      const structural = (t) => ANCHOR_RE.test(t) || SECTION_RE.test(t) || COURSE_HEAD_RE.test(t) || STOP_RE.test(lead(t)) || CARD_MATH_RE.test(t) || CARD_PHYS_RE.test(lead(t));
      const spread = h.items.some((a, k) => k > 0 && a.x - (h.items[k - 1].x + h.items[k - 1].w) > 40) && h.right - h.x > pg.W * 0.45;
      const strong = !ANCHOR_RE.test(h.text) && !SECTION_RE.test(h.text) && (spread || headerRepeats(h.text));
      if (h.y > pg.H * 0.88 && gap > 8 && h.size <= docBody * 1.05 && (strong || (h.y > pg.H * 0.945 && !structural(h.text)))) {
        pg.top = pg.H - (h.y - gap / 2); // on coupe au milieu de l'espace (sous le filet)
        h.items.forEach((i) => drop.add(i));
      }
      const f = ls[ls.length - 1], prev = ls[ls.length - 2];
      const gapF = prev.y - prev.size * 0.3 - (f.y + f.size);
      if (f.y < pg.H * 0.1 && gapF > 8 && (f.size <= docBody * 1.05 || /^\s*(page\s*)?\d{1,3}(\s*\/\s*\d{1,3})?\s*$/i.test(f.text))) {
        pg.bottom = pg.H - (f.y + f.size + gapF / 2);
        f.items.forEach((i) => drop.add(i));
      }
    }
    pg.contentItems = pg.items.filter((i) => !drop.has(i));
    pg.body = bodySize(toLines(pg.contentItems)) || docBody;
  }

  // Marges horizontales du texte (sur tout le document)
  const allItems = pages.flatMap((pg) => pg.contentItems);
  // (PDF scanné : aucun texte, on prend toute la largeur)
  const left = allItems.length ? Math.max(0, Math.min(...allItems.map((i) => i.x)) - 8) : 0;
  const right = allItems.length ? Math.min(first.W, Math.max(...allItems.map((i) => i.x + i.w)) + 8) : first.W;

  // ---- Colonnes ----
  // Une page est en deux colonnes si un « Exercice » commence dans sa moitié droite.
  let prevTwoCol = false;
  for (const pg of pages) {
    const rightStarts = pg.contentItems.filter((i) => i.x > pg.W * 0.4 && /^\s*Exercice\s*(\d|$)/i.test(i.str));
    const anyStart = pg.contentItems.some((i) => /^\s*Exercice\s*(\d|$)/i.test(i.str));
    if (rightStarts.length) {
      pg.split = Math.min(...rightStarts.map((i) => i.x)) - 5;
      prevTwoCol = true;
    } else if (prevTwoCol && !anyStart) {
      pg.split = pg.W / 2; // page de continuation d'une section en colonnes
    } else {
      prevTwoCol = false;
      pg.split = null;
    }
    pg.cols = pg.split ? [[left, pg.split], [pg.split, right]] : [[left, right]];
    // lignes par colonne ; une ligne de gauche qui déborde à droite reste « pleine largeur »
    if (pg.split) {
      const full = toLines(pg.contentItems);
      const colLines = [];
      for (const l of full) {
        const crosses = l.items.some((i) => i.x < pg.split - 2 && i.x + i.w > pg.split + 4);
        if (crosses) { l.col = 0; l.fullWidth = true; colLines.push(l); continue; }
        const a = l.items.filter((i) => i.x < pg.split), b = l.items.filter((i) => i.x >= pg.split);
        if (a.length) colLines.push(...toLines(a).map((x) => Object.assign(x, { col: 0 })));
        if (b.length) colLines.push(...toLines(b).map((x) => Object.assign(x, { col: 1 })));
      }
      pg.content = colLines;
      // Page « mixte » : quelques encadrés côte à côte au milieu d'une page pleine largeur
      // (beaucoup de lignes traversent la séparation). Seule la bande des encadrés est en
      // deux colonnes ; au-dessus et en dessous, on garde toute la largeur.
      const crossing = colLines.filter((l) => l.fullWidth);
      if (rightStarts.length && crossing.length >= 4 && crossing.length >= colLines.length * 0.08) {
        const top = Math.min(...rightStarts.map((i) => pg.H - (i.y + i.size * 1.05) - 2)) - 4;
        // bas de la bande : bas des encadrés dessinés qui commencent à sa hauteur…
        const boxes = OPS ? await pageBoxes(pg.page, OPS, pg.H).catch(() => []) : [];
        const side = boxes.filter((b) => b.x1 - b.x0 < pg.W * 0.6 && Math.abs(b.y0 - top) < 30);
        let bot = side.length ? Math.max(...side.map((b) => b.y1)) + 3 : null;
        // … sinon, la première ligne pleine largeur sous les exercices côte à côte
        if (bot == null) {
          const below = crossing.map((l) => pg.H - (l.y + l.size * 1.05) - 2).filter((y) => y > top + 20);
          bot = below.length ? Math.min(...below) : pg.bottom;
        }
        pg.band = { top, bot };
        prevTwoCol = false;
      }
    } else {
      pg.content = toLines(pg.contentItems).map((l) => Object.assign(l, { col: 0 }));
    }
  }

  // ---- Lignes numérotées pour Gemini (ordre de lecture : pleine largeur, colonne, haut → bas) ----
  if (linesOnly) {
    const lines = [];
    for (const pg of pages) {
      const order = pg.content.map((l, i) => ({ l, i })).sort((p, q) => (p.l.fullWidth ? -1 : p.l.col) - (q.l.fullWidth ? -1 : q.l.col) || q.l.y - p.l.y);
      for (const { l, i } of order) if (l.text.trim()) lines.push({ id: `${pg.num}.${i}`, text: l.text.trim().slice(0, 300), big: l.size > docBody * 1.15 });
    }
    return { lines, pages: pages.length, kind, chapter, chapterTitle };
  }

  // ---- Repères : ancres « Exercice », titres de section, encadrés de cours ----
  const marks = [];
  for (const pg of pages) {
    const colMaxY1 = Math.max(...pg.content.filter((c) => c.col === 1).map((c) => c.y), -1);
    for (const l of pg.content) {
      const y = pg.H - (l.y + l.size * 1.05) - 2;
      const base = { page: pg.num, col: l.col, x: l.x, y, lineY: l.y };
      const t = lead(l.text);
      const m = l.text.match(ANCHOR_RE);
      if (m) {
        const a = m[1], b = m[2];
        const num = b != null ? `${a}.${b}` : a;
        let rest = l.text.slice(m[0].length).trim();
        // encadré coupé par un saut de page (« Exercice 4.7. (suite) ») : même exercice, on continue
        if (/\(\s*suite\s*\)\s*$/i.test(rest) && marks.some((o) => o.type === 'anchor' && o.num === num)) continue;
        const idx = l.items.findIndex((it) => /Exercice/i.test(it.str));
        let stars = parseStars(l, Math.max(0, idx) + (/\d/.test(l.items[Math.max(0, idx)].str) ? 0 : 1));
        if (stars == null) stars = nearbyStars(pg, l);
        let scale = stars == null ? null : 5, title = null;
        if (stars == null && OPS) {
          // étoiles dessinées sur la ligne de « Exercice n », à sa droite
          pg.starRows ??= await vectorStarRows(pg.page, OPS).catch(() => []);
          const mid = l.y + l.size * 0.35;
          // la plus proche à droite (deux encadrés côte à côte : chacun a sa rangée)
          const row = pg.starRows.filter((r) => r.x0 > l.x && Math.abs((r.y0 + r.y1) / 2 - mid) < Math.max(l.size, 6)).sort((p, q) => p.x0 - q.x0)[0];
          if (row) { stars = row.filled; scale = row.total; }
        }
        const dots = rest.match(DOTS_RE);
        if (stars == null && dots) {
          stars = (dots[1].match(/[●⚫]/gu) || []).length;
          scale = dots[1].length;
          title = rest.replace(DOTS_RE, '').replace(/[()\s]+$/, '').trim() || null;
          rest = title || '';
        } else if (stars != null) rest = rest.replace(/^[HI★☆\s]+(?=\s|\(|$)/u, '').replace(/\s*[HI★☆]{3,5}\s*$/u, '').trim();
        if (!title) {
          const paren = rest.match(/^\(([^)]{3,70})\)\.?$/);
          if (paren) title = paren[1];
          else if (/^[A-ZÀ-Ý]{2,}[\wÀ-ÿ\s'’-]{0,40}$/.test(rest)) title = rest; // « QCM »
        }
        marks.push({ ...base, type: 'anchor', num, chapter: b != null ? Number(a) : null, stars, scale, rest, title });
        continue;
      }
      const isSection = SECTION_RE.test(t) && t.length < 90;
      if (
        isSection || (l.minSize >= pg.body * 1.08 && letters(l.text) >= 4 && l.text.length < 90 && !/^[\d\s.,]+$/.test(l.text))
      ) {
        marks.push({
          ...base, type: 'heading', section: isSection,
          big: pg.num === 1 && l.size > docBody * 1.3,
          fullWidth: !!pg.split && (l.fullWidth || l.right > pg.split + 4 || l.y > colMaxY1),
          text: l.text.replace(/^\d+(\.\d+)*\s+/, ''), raw: l.text, size: l.minSize,
        });
        continue;
      }
      const cm = l.text.match(CARD_MATH_RE);
      if (cm || CARD_PHYS_RE.test(t)) {
        marks.push({ ...base, type: 'card', label: cm ? `${cm[1]}${cm[2] ? ' ' + cm[2] : ''}` : /retiendra/i.test(t) ? 'On retiendra' : /^(À|A)\s+retenir/i.test(t) ? 'À retenir' : t.replace(/\s*:\s*$/, ''), title: cm?.[3] || null });
        continue;
      }
      if (STOP_RE.test(t) && (t.length < 40 || /^\S+(\s+\S+){0,3}\s*:/.test(t))) { marks.push({ ...base, type: 'stop', text: t }); continue; }
      if (COURSE_HEAD_RE.test(t) && t.length < 75 && !/[.;,:=]\s*$/.test(t) && l.size >= pg.body * 0.95) marks.push({ ...base, type: 'chead', text: t, size: l.size });
    }
    // grands blancs (fin probable d'un encadré sans bordure)
    if (!pg.split) {
      const body = pg.content.filter((l) => l.size >= pg.body * 0.85);
      const gaps = body.slice(1).map((l, k) => body[k].y - l.y);
      const pitch = median(gaps.filter((g) => g > 4)) || pg.body * 1.2;
      body.slice(1).forEach((l, k) => {
        const prev = body[k];
        if (prev.y - l.y > Math.max(2.6 * pitch, 34)) marks.push({ page: pg.num, col: 0, x: 0, y: pg.H - (prev.y - prev.size * 0.35) + 3, type: 'gap' });
      });
    }
  }
  // Ordre de lecture : page, (titres pleine largeur au-dessus), colonne, haut → bas
  // (page mixte : au-dessus de la bande, colonne de gauche, colonne de droite, en dessous)
  const rank = (m) => {
    const b = pages[m.page - 1]?.band;
    if (!b) return m.fullWidth ? -1 : m.col;
    return m.y < b.top ? 0 : m.y >= b.bot ? 3 : 1 + (m.col || 0);
  };
  marks.sort((p, q) => p.page - q.page || rank(p) - rank(q) || p.y - q.y);
  const slotsOf = (pg) => pg.band
    ? [[left, right, pg.top, pg.band.top], [...pg.cols[0], pg.band.top, pg.band.bot], [...pg.cols[1], pg.band.top, pg.band.bot], [left, right, pg.band.bot, pg.bottom]]
    : pg.cols.map(([x0, x1]) => [x0, x1, pg.top, pg.bottom]);

  // Avance colonne par colonne depuis un repère jusqu'au suivant
  const walk = (m, next, maxSeg = 8) => {
    const segments = [];
    let p = m.page, c = pages[m.page - 1]?.band ? rank(m) : m.col, y0 = m.y;
    while (p <= pages.length && segments.length < maxSeg) {
      const pg = pages[p - 1];
      const slots = slotsOf(pg);
      const ci = Math.min(c, slots.length - 1);
      const [x0, x1, , sy1] = slots[ci];
      let y1 = sy1, stop = false;
      const sameSlot = next && next.page === p && (pg.band ? rank(next) === ci : (next.fullWidth || next.col === ci));
      if (sameSlot && next.y >= y0) {
        y1 = next.y;
        stop = true;
      }
      if (y1 - y0 > 4) segments.push({ page: p, x0, y0: Math.max(y0, pg.top), x1, y1 });
      if (stop) break;
      if (ci + 1 < slots.length) c = ci + 1;
      else { p += 1; c = 0; }
      if (p > pages.length) break;
      y0 = slotsOf(pages[p - 1])[c][2];
    }
    return segments;
  };

  // ---- Découpage en exercices ----
  const items = [];
  if (aiPlan) {
    // plan de Gemini : chaque élément commence à une ligne repérée par son identifiant
    const lineMark = (id) => {
      const [p, i] = String(id || '').split('.').map(Number);
      const pg = pages[p - 1], l = pg?.content[i];
      if (!l) return null;
      return { page: pg.num, col: l.col, x: l.x, y: Math.max(pg.top, pg.H - (l.y + l.size * 1.05) - 2), lineY: l.y, fullWidth: !!l.fullWidth };
    };
    // PDF scanné : position donnée en millièmes de la hauteur de la page
    const posMark = (p) => {
      const pg = pages[Number(p?.page) - 1];
      const y = Number(p?.y);
      if (!pg || !(y >= 0 && y <= 1000)) return null;
      return { page: pg.num, col: 0, x: 0, y: Math.min(pg.H - 10, Math.max(0, (y / 1000) * pg.H - 6)), fullWidth: true };
    };
    const markOf = (x) => (x && typeof x === 'object' ? posMark(x) : lineMark(x));
    const am = [];
    for (const it of aiPlan.items || []) { const m = it.start != null ? lineMark(it.start) : posMark(it); if (m) am.push({ ...m, type: 'anchor', it }); }
    for (const id of aiPlan.stops || []) { const m = markOf(id); if (m) am.push({ ...m, type: 'stop' }); }
    am.sort((p, q) => p.page - q.page || rank(p) - rank(q) || p.y - q.y);
    const ROLES = { statement: 'statement', hint: 'hint', correction: 'correction' };
    let n = 0;
    am.forEach((m, i) => {
      if (m.type !== 'anchor') return;
      const it = m.it;
      const stars = Number.isInteger(it.stars) && it.stars > 0 && it.stars <= 5 ? it.stars : null;
      const ch = Number.isFinite(Number(it.chapter)) && it.chapter != null ? Number(it.chapter) : null;
      items.push({
        role: ROLES[it.role] || 'statement',
        chapter: ch ?? (aiPlan.chapter != null ? Number(aiPlan.chapter) : chapter),
        num: String(it.num || ++n).replace(/^(exercice|ex\.?)\s*/i, '').trim().slice(0, 12) || String(++n),
        stars, scale: stars ? 5 : null,
        section: it.section ? String(it.section).slice(0, 90) : null,
        title: it.title ? String(it.title).slice(0, 90) : null,
        order: items.length,
        segments: walk(m, am[i + 1] || null),
      });
    });
    if (['td', 'cours', 'correction', 'hints'].includes(aiPlan.kind)) kind = aiPlan.kind;
    if (aiPlan.chapter != null && Number.isFinite(Number(aiPlan.chapter))) chapter = Number(aiPlan.chapter);
    if (aiPlan.chapterTitle) chapterTitle = String(aiPlan.chapterTitle).slice(0, 140);
  }
  let section = null;
  let zone = kind === 'correction' ? 'correction' : kind === 'hints' ? 'hint' : 'statement';
  let order = 0;
  const exMarks = marks.filter((m) => m.type === 'anchor' || m.type === 'heading');
  let seenAnchor = false;
  for (let i = 0; i < (aiPlan ? 0 : exMarks.length); i++) {
    const m = exMarks[i];
    if (m.type === 'heading') {
      if (/^indications?\b/i.test(m.text)) { zone = 'hint'; continue; }
      if (/^(corrig|solutions?\b|correction)/i.test(m.text)) { zone = 'correction'; continue; }
      if (/^(feuille|exercices?$|td\b)/i.test(m.text)) continue;
      if (m.big && !seenAnchor) continue; // titre du chapitre
      if (zone === 'statement' || zone === 'correction') section = m.text;
      continue;
    }
    seenAnchor = true;
    items.push({
      role: zone,
      chapter: m.chapter ?? chapter,
      num: m.num,
      stars: zone === 'statement' ? m.stars : null,
      scale: zone === 'statement' ? m.scale : null,
      section: zone === 'hint' ? null : section,
      title: zone === 'correction' ? (m.rest && letters(m.rest) >= 3 ? m.rest : null) : zone === 'statement' ? m.title : null,
      order: order++,
      segments: walk(m, exMarks[i + 1] || null),
    });
  }

  // ---- Cartes de révision (encadrés du cours) ----
  let outline = null;
  // texte d'un encadré (sans son étiquette), pour les cartes mentales
  const boxText = (segments, m) => {
    const out = [];
    for (const sg of segments) {
      const pg = pages[sg.page - 1];
      for (const l of pg.content) {
        const top = pg.H - l.y - l.size;
        if (top < sg.y0 - 2 || top > sg.y1 || l.x < sg.x0 - 4 || l.x > sg.x1) continue;
        out.push(l.text);
      }
    }
    let t = out.join(' ').replace(/\s+/g, ' ').trim();
    const at = t.toLowerCase().indexOf(m.label.toLowerCase().slice(0, 12));
    if (at >= 0 && at < 40) t = t.slice(at + m.label.length);
    if (m.title) t = t.replace(m.title, '');
    t = t.replace(/^[\s()–—:.\-]+/, '').trim();
    return t.length > 700 ? t.slice(0, 700).replace(/\s+\S*$/, '') + '…' : t || null;
  };
  // lignes d'un encadré avec leur position (repère de la page, y vers le bas) : pour cacher la
  // fin d'une définition ou la conclusion d'un théorème au recto de la carte
  // (un 4e champ à 1 marque le texte en gras : en général le mot défini)
  const boldCache = new Map();
  const isBold = (pg, font) => {
    const k = pg.num + '|' + font;
    if (!boldCache.has(k)) {
      let b = false;
      try { const f = font && pg.page.commonObjs.has(font) ? pg.page.commonObjs.get(font) : null; b = !!(f && (f.bold || f.black || /bold|black/i.test(f.name || ''))); } catch { /* police pas encore chargée */ }
      boldCache.set(k, b);
    }
    return boldCache.get(k);
  };
  const boxLines = async (segments) => {
    const out = [];
    const r1 = (v) => Math.round(v * 10) / 10;
    for (let s = 0; s < segments.length; s++) {
      const sg = segments[s];
      const pg = pages[sg.page - 1];
      if (OPS) await pg.page.getOperatorList().catch(() => {}); // charge les polices de la page (en cache dans pdf.js)
      for (const l of pg.content) {
        const top = pg.H - l.y - l.size;
        if (top < sg.y0 - 2 || top > sg.y1 || l.x < sg.x0 - 4 || l.x > sg.x1) continue;
        out.push({ s, t: r1(top), b: r1(pg.H - l.y + l.size * 0.28), x: r1(l.x), r: r1(l.right),
          it: l.items.map((i) => isBold(pg, i.font) ? [r1(i.x), r1(i.w), i.str, 1] : [r1(i.x), r1(i.w), i.str]) });
      }
    }
    return out.length && out.length <= 80 ? out : null;
  };
  if ((kind === 'td' || kind === 'cours') && !aiPlan) {
    const boxCache = new Map();
    const boxesOf = async (pg) => {
      if (!OPS) return [];
      if (!boxCache.has(pg.num)) boxCache.set(pg.num, await pageBoxes(pg.page, OPS, pg.H).catch(() => []));
      return boxCache.get(pg.num);
    };
    let inExercise = false, inExample = false;
    let head = null, sub = null; // contexte : titre de partie, sous-titre
    const labelCount = new Map();
    for (let i = 0; i < marks.length; i++) {
      const m = marks[i];
      if (m.type === 'anchor') { inExercise = true; continue; }
      if (m.type === 'heading') { inExercise = false; inExample = false; if (!m.big && !m.section) { head = m.text; sub = null; } continue; }
      if (m.type === 'stop') { inExample = /^(Exemples?|Applications?|Exercice|Démonstration|Preuve)/i.test(m.text); continue; }
      if (m.type === 'chead') {
        if (!inExample || /^([IVX]{1,4}|[A-H]|[a-h])[.)/]/.test(m.text)) {
          inExample = false;
          if (/^[IVX]{1,4}[.)]/.test(m.text)) { head = m.text; sub = null; } else sub = m.text;
        }
        continue;
      }
      if (m.type !== 'card' || inExercise) continue;
      inExample = false;
      const pg = pages[m.page - 1];
      const boxes = await boxesOf(pg);
      const lineTop = pg.H - m.lineY - 6, lineBot = pg.H - m.lineY + 1;
      const inside = boxes.filter((b) => b.y0 <= lineTop + 8 && b.y1 >= lineBot && b.x0 <= m.x + 4 && b.x1 >= m.x + 20);
      let segments;
      if (inside.length) {
        const main = inside.sort((p, q) => (q.y1 - q.y0) - (p.y1 - p.y0))[0];
        // l'onglet de titre (tcolorbox) dépasse souvent du cadre principal : on l'inclut
        const b = { ...main, y0: Math.min(...inside.map((x) => x.y0)), x0: Math.min(...inside.map((x) => x.x0)), x1: Math.max(...inside.map((x) => x.x1)) };
        segments = [{ page: pg.num, x0: Math.max(0, b.x0 - 3), y0: Math.max(pg.top, b.y0 - 3), x1: Math.min(pg.W, b.x1 + 3), y1: Math.min(pg.bottom, b.y1 + 3) }];
        // encadré coupé par la page : on prend aussi le début de la page suivante
        if (b.y1 > pg.bottom - 30 && m.page < pages.length) {
          const np = pages[m.page];
          const nb = (await boxesOf(np)).filter((x) => x.y0 < np.top + 40 && Math.abs(x.x0 - b.x0) < 6).sort((p, q) => q.y1 - p.y1)[0];
          // … sauf si ce cadre est un nouvel encadré (son titre « Définition … » est dedans ou juste au-dessus)
          const fresh = nb && marks.some((x) => x.type !== 'chead' && x.lineY != null && x.page === np.num && np.H - x.lineY > nb.y0 - 25 && np.H - x.lineY < nb.y0 + 40);
          if (nb && !fresh) segments.push({ page: np.num, x0: Math.max(0, nb.x0 - 3), y0: Math.max(np.top, nb.y0 - 3), x1: Math.min(np.W, nb.x1 + 3), y1: Math.min(np.bottom, nb.y1 + 3) });
        }
      } else {
        const next = marks.slice(i + 1).find((x) => x.type !== 'chead' || /^([IVX]{1,4}|[A-H]|\d{1,2}|[a-h])[.)/]/.test(x.text)) || null;
        segments = walk(m, next, 2);
        // pas plus d'un tiers de page sans cadre
        let room = pg.H * 0.36;
        segments = segments.filter((s) => room > 0 && ((s.y1 = Math.min(s.y1, s.y0 + room)), (room -= s.y1 - s.y0), true));
      }
      const prevCard = items[items.length - 1];
      if (prevCard?.role === 'card' && JSON.stringify(prevCard.segments) === JSON.stringify(segments)) {
        prevCard.title = [prevCard.title, m.label].filter(Boolean).join(' · ');
        continue;
      }
      m.label = m.label.charAt(0).toUpperCase() + m.label.slice(1);
      const n = (labelCount.get(m.label) || 0) + 1;
      labelCount.set(m.label, n);
      const slug = m.label.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.]+/g, '-');
      items.push({
        role: 'card', chapter, num: `${slug}#${n}`, label: m.label, title: m.title,
        context: [head, sub].filter(Boolean).join(' › ') || null,
        snippet: boxText(segments, m), lines: await boxLines(segments).catch(() => null), at: i,
        order: order++, segments,
      });
    }
    if (kind === 'td' && !items.some((it) => it.role === 'statement') && items.some((it) => it.role === 'card')) kind = 'cours';
    if (items.some((it) => it.role === 'card')) outline = courseOutline(marks);
  }
  for (const pg of pages) delete pg.page;

  // Chapitre déduit des numéros d'exercices si absent du titre
  if (chapter == null) {
    const c = median(items.map((it) => it.chapter).filter((x) => typeof x === 'number'));
    chapter = c || null;
    for (const it of items) if (it.chapter == null) it.chapter = chapter;
  }

  // ---- Rognage des marges blanches (au pixel, côté navigateur) ----
  if (trimSegment) {
    const byPage = new Map();
    for (const it of items) for (const s of it.segments) {
      if (!byPage.has(s.page)) byPage.set(s.page, []);
      byPage.get(s.page).push(s);
    }
    let done = 0;
    for (const [page, segs] of byPage) {
      await trimSegment(page, segs);
      onProgress?.({ phase: 'trim', page: ++done, total: byPage.size });
    }
    for (const it of items) {
      it.segments = it.segments.filter((s) => !s.empty);
      if (it.role === 'card') { for (const s of it.segments) { delete s.ix0; delete s.ix1; } continue; }
      // largeur commune à toutes les zones d'une même partie, resserrée sur le texte
      const xs = it.segments.filter((s) => s.ix0 != null);
      if (xs.length) {
        const x0 = Math.min(...xs.map((s) => s.ix0)) - 6, x1 = Math.max(...xs.map((s) => s.ix1)) + 6;
        for (const s of it.segments) {
          s.x0 = Math.max(s.x0, x0);
          s.x1 = Math.min(s.x1, x1);
          delete s.ix0; delete s.ix1;
        }
      }
    }
  }

  return { version: PARSER_VERSION, kind, chapter, chapterTitle, pages: pages.length, items, outline, ...(aiPlan ? { ai: true } : {}) };
}

/** Plan du cours (titres de parties et sous-parties) pour les cartes mentales. */
function courseOutline(marks) {
  const heads = marks.map((m, at) => ({ m, at })).filter(({ m }) => (m.type === 'heading' && !m.big && !m.section) || m.type === 'chead');
  const sizes = [...new Set(heads.filter(({ m }) => m.type === 'heading').map(({ m }) => Math.round(m.size || 0)))].sort((a, b) => b - a);
  const roman = heads.some(({ m }) => /^[IVX]{1,4}[.)]\s/.test(m.raw || m.text));
  const NUM_RE = /^([IVX]{1,4}[.)]|[A-Ha-h][.)]|\d{1,2}(\.\d+)*[.)]?)\s+\S/;
  // si le cours numérote ses titres, les lignes non numérotées sont du bruit (questions, formules)
  const numbered = heads.filter(({ m }) => NUM_RE.test(m.raw || m.text)).length >= 3;
  // titres numérotés en gros caractères (« 1.2 Implication ») : les autres lignes numérotées sont des listes
  const strong = heads.filter(({ m }) => m.type === 'heading' && /^\d+\.\d+\s/.test(m.raw || m.text)).length >= 2;
  const out = [];
  for (const { m, at } of heads) {
    const raw = m.raw || m.text;
    // la fiche de TD qui suit le cours dans le même PDF
    if (/^(\d+\.?\s+)?(Feuille de TD|Exercices|Indications|Travaux dirigés|Corrigés?)\b/i.test(raw)) break;
    if (numbered && !NUM_RE.test(raw)) continue;
    if (strong && m.type === 'chead') continue;
    // questions posées aux élèves dans le cours (« Comment appelle-t-on… ? »)
    if (/\?\s*$/.test(raw) && !/^([IVX]{1,4}|[A-Ha-h]|\d{1,2}(\.\d+)*)[.)]?\s/.test(raw)) continue;
    let level, text = m.text;
    const num = raw.match(/^(\d+(?:\.\d+)*)\.?\s+\S/);
    if (/^[IVX]{1,4}[.)]\s*/.test(raw)) level = 1;
    else if (num && roman && !num[1].includes('.')) level = 2; // « I. … » puis « 1. … »
    else if (num) level = num[1].split('.').length;
    else if (/^[A-H][.)]\s*/.test(raw) || /^\d{1,2}[.)]\s*/.test(raw)) level = 2;
    else if (/^[a-h][.)]\s*/.test(raw)) level = 3;
    else level = m.type === 'heading' ? Math.min(3, sizes.indexOf(Math.round(m.size || 0)) + 1) || 1 : 2;
    text = text.replace(/^([IVX]{1,4}|[A-Ha-h]|\d{1,2})[.)]\s*/, '').trim();
    if (!text || text.length < 3) continue;
    // même titre repéré deux fois (police plus grosse + numérotation)
    if (out.length && out[out.length - 1].text === text) continue;
    out.push({ level, text, at });
  }
  return out;
}
