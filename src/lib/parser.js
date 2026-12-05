// Découpage automatique d'une fiche PDF en exercices / indications / corrections.
//
// Principe : on lit la position de chaque morceau de texte (pdf.js), on repère
// les lignes « Exercice 3.17 » (ancres) et les titres de section (police plus
// grande), puis on découpe la page en zones rectangulaires. Les zones sont
// ensuite affichées comme des images du PDF : les formules restent parfaites.
//
// Ce module ne dépend pas du DOM : il tourne aussi sous Node pour les tests.
// Le rognage des marges blanches (au pixel près) est injecté via `trimSegment`.

const ANCHOR_RE = /^\s*Exercice\s+(\d+)(?:\s*\.\s*(\d+))?\s*\.?(?=\s|$)/i;
const STAR_RUN_RE = /^[HI]{5}$/; // police LaTeX à étoiles : H = pleine, I = vide
const STAR_UNICODE_RE = /^[★☆✩✭✮⭐]{1,5}$/u;

const median = (arr) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

function itemSize(it) {
  const [a, b] = it.transform;
  return Math.hypot(a, b) || it.height || 10;
}

function normalize(items) {
  return items
    .filter((it) => it.str && it.str.trim())
    .map((it) => ({
      str: it.str,
      x: it.transform[4],
      y: it.transform[5], // repère PDF : y vers le haut
      w: it.width,
      size: itemSize(it),
    }));
}

/** Regroupe les morceaux de texte (normalisés) en lignes (même ligne de base). */
function toLines(items) {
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
function bodySize(lines) {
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

function parseStars(line, anchorItemIdx) {
  for (const it of line.items.slice(anchorItemIdx + 1, anchorItemIdx + 3)) {
    const s = it.str.trim();
    if (STAR_RUN_RE.test(s)) return (s.match(/H/g) || []).length;
    if (STAR_UNICODE_RE.test(s)) return (s.match(/[★✭✮⭐]/gu) || []).length;
  }
  const m = line.text.match(/[★☆]{3,5}/u);
  if (m) return (m[0].match(/★/g) || []).length;
  return null;
}

/** Détecte le type du document à partir du texte de la première page. */
export function detectKind(firstPageText, fileName = '') {
  const t = `${firstPageText} ${fileName}`.toLowerCase();
  if (/corrig|correction|solutions?\b/.test(t)) return 'correction';
  if (/^\s*indications?\b/.test(firstPageText.toLowerCase())) return 'hints';
  return 'td';
}

/**
 * Analyse un document pdf.js déjà ouvert.
 * @returns {Promise<{kind, chapter, chapterTitle, pages, items: Array}>}
 *   items : { role: 'statement'|'hint'|'correction', chapter, num, stars,
 *             section, title, order, segments: [{page,x0,y0,x1,y1}] }
 *   (coordonnées en points PDF, origine en haut à gauche)
 */
export async function parsePdf(pdf, { fileName = '', kindHint = null, trimSegment = null, onProgress = null } = {}) {
  const pages = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    const items = normalize(tc.items);
    pages.push({ num: p, W: vp.width, H: vp.height, items, lines: toLines(items) });
    onProgress?.({ phase: 'read', page: p, total: pdf.numPages });
  }
  const docBody = bodySize(pages.flatMap((pg) => pg.lines));

  // ---- Métadonnées : type, chapitre, titre ----
  const first = pages[0];
  const firstText = first.lines.map((l) => l.text).join('\n');
  const kind = kindHint || detectKind(firstText, fileName);
  const chapMatch = firstText.match(/Chapitre\s+(\d+)/i) || fileName.match(/chap(?:itre)?[\s_-]*(\d+)/i);
  let chapter = chapMatch ? Number(chapMatch[1]) : null;
  const titleLine = [...first.lines]
    .filter((l) => letters(l.text) >= 3 && !/chapitre|corrig|mpsi|mp2i|pcsi|lyc[ée]e/i.test(l.text))
    .sort((a, b) => b.size - a.size)[0];
  const chapterTitle = titleLine && titleLine.size > docBody * 1.3 ? titleLine.text : null;

  // ---- En-têtes et pieds de page (lignes pleine largeur) ----
  for (const pg of pages) {
    const ls = pg.lines;
    pg.top = 0;
    pg.bottom = pg.H;
    const drop = new Set();
    if (ls.length >= 2) {
      const [h, next] = ls;
      const gap = h.y - (next.y + next.size);
      if (h.y > pg.H * 0.88 && gap > 8 && h.size <= docBody * 1.05) {
        pg.top = pg.H - (h.y - gap / 2); // on coupe au milieu de l'espace (sous le filet)
        h.items.forEach((i) => drop.add(i));
      }
      const f = ls[ls.length - 1], prev = ls[ls.length - 2];
      const gapF = prev.y - prev.size * 0.3 - (f.y + f.size);
      if (f.y < pg.H * 0.1 && gapF > 8 && f.size <= docBody * 1.05) {
        pg.bottom = pg.H - (f.y + f.size + gapF / 2);
        f.items.forEach((i) => drop.add(i));
      }
    }
    pg.contentItems = pg.items.filter((i) => !drop.has(i));
    pg.body = bodySize(toLines(pg.contentItems)) || docBody;
  }

  // Marges horizontales du texte (sur tout le document)
  const allItems = pages.flatMap((pg) => pg.contentItems);
  const left = Math.max(0, Math.min(...allItems.map((i) => i.x)) - 8);
  const right = Math.min(first.W, Math.max(...allItems.map((i) => i.x + i.w)) + 8);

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
    } else {
      pg.content = toLines(pg.contentItems).map((l) => Object.assign(l, { col: 0 }));
    }
  }

  // ---- Repères : ancres « Exercice » et titres de section ----
  const marks = [];
  for (const pg of pages) {
    for (const l of pg.content) {
      const y = pg.H - (l.y + l.size * 1.05) - 2;
      const m = l.text.match(ANCHOR_RE);
      if (m) {
        const a = m[1], b = m[2];
        const num = b != null ? `${a}.${b}` : a;
        const rest = l.text.slice(m[0].length).trim();
        const idx = l.items.findIndex((it) => /Exercice/i.test(it.str));
        const stars = parseStars(l, Math.max(0, idx) + (/\d/.test(l.items[Math.max(0, idx)].str) ? 0 : 1));
        marks.push({
          type: 'anchor', page: pg.num, col: l.col, x: l.x, y,
          num, chapter: b != null ? Number(a) : null, stars,
          rest: stars == null ? rest : rest.replace(/^[HI★☆\s]+/u, '').trim(),
        });
      } else if (
        l.minSize >= pg.body * 1.08 && letters(l.text) >= 4 && l.text.length < 90 &&
        !/^[\d\s.,]+$/.test(l.text)
      ) {
        marks.push({
          type: 'heading', page: pg.num, col: l.col, x: l.x, y,
          fullWidth: !!pg.split && (l.fullWidth || l.right > pg.split + 4 || l.y > Math.max(...pg.content.filter((c) => c.col === 1).map((c) => c.y), -1)),
          text: l.text.replace(/^\d+(\.\d+)*\s+/, ''),
        });
      }
    }
  }
  // Ordre de lecture : page, (titres pleine largeur au-dessus), colonne, haut → bas
  const rank = (m) => (m.fullWidth ? -1 : m.col);
  marks.sort((p, q) => p.page - q.page || rank(p) - rank(q) || p.y - q.y);

  // ---- Découpage en zones ----
  const items = [];
  let section = null;
  let zone = kind === 'correction' ? 'correction' : kind === 'hints' ? 'hint' : 'statement';
  let order = 0;
  for (let i = 0; i < marks.length; i++) {
    const m = marks[i];
    if (m.type === 'heading') {
      if (/^indications?\b/i.test(m.text)) { zone = 'hint'; continue; }
      if (/^(corrig|solutions?\b|correction)/i.test(m.text)) { zone = 'correction'; continue; }
      if (/^(feuille|exercices?$|td\b)/i.test(m.text)) continue;
      if (zone === 'statement' || zone === 'correction') section = m.text;
      continue;
    }
    const next = marks[i + 1] || null;
    const segments = [];
    // on avance colonne par colonne jusqu'au prochain repère
    let p = m.page, c = m.col, y0 = m.y;
    while (p <= pages.length && segments.length < 8) {
      const pg = pages[p - 1];
      const ci = Math.min(c, pg.cols.length - 1);
      const [x0, x1] = pg.cols[ci];
      let y1 = pg.bottom, stop = false;
      if (next && next.page === p && (next.fullWidth || next.col === ci) && next.y >= y0) {
        y1 = next.y;
        stop = true;
      }
      if (y1 - y0 > 4) segments.push({ page: p, x0, y0: Math.max(y0, pg.top), x1, y1 });
      if (stop) break;
      if (ci + 1 < pg.cols.length) c = ci + 1;
      else { p += 1; c = 0; }
      if (p > pages.length) break;
      y0 = pages[p - 1].top;
    }
    items.push({
      role: zone,
      chapter: m.chapter ?? chapter,
      num: m.num,
      stars: zone === 'statement' ? m.stars : null,
      section: zone === 'hint' ? null : section,
      title: zone === 'correction' && m.rest && letters(m.rest) >= 3 ? m.rest : null,
      order: order++,
      segments,
    });
  }

  // Chapitre déduit des numéros d'exercices si absent du titre
  if (chapter == null) {
    const c = median(items.map((it) => it.chapter).filter((x) => x != null));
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

  return { kind, chapter, chapterTitle, pages: pages.length, items };
}
