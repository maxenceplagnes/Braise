// Découpage des PDF de sciences de l'ingénieur (dossier de la classe synchronisé).
// Les sujets de SI sont de longs problèmes : une mise en situation, des figures, puis des
// questions « Q1. », « Q.2. », « Question 3 »… (la numérotation repart à 1 à chaque partie
// d'un devoir). Les corrigés reprennent les mêmes repères. Les cours sont numérotés
// « 1. », « 1.1. »… sans encadrés : chaque partie devient une carte de cours.
import { normalize, toLines, bodySize, PARSER_VERSION } from './parser.js';

export const SI_PARSER_VERSION = 1;

const Q_RE = /^\s*(?:Q\s?\.?\s?(\d{1,2})|Question\s+(\d{1,2})|Exercice\s+(\d{1,2}))\s*[.:)–-]?(?=\s|$)/i;
const NUM_EX_RE = /^\s*(\d{1,2})\s*[.)]\s+(?=[A-ZÀ-Ý])/; // « 1. Calculer… » (corrigé de TD)
const HEAD_RE = /^\s*(\d{1,2}(?:\.\d{1,2}){0,3})(\s*[.)]\s*|\s+)(\S.*)$/;
/** Intertitre numéroté : [, numéro, titre]. Sans point ni parenthèse, il faut au moins « 1.2 ». */
export function headMatch(t) {
  const m = String(t).match(HEAD_RE);
  return m && (m[2].trim() || m[1].includes('.')) ? [m[0], m[1], m[3]] : null;
}
const ROMAN_RE = /^\s*([IVX]{1,4})\s*[.–-]\s+(\S.*)$/;
const LETTER_RE = /^\s*([a-h])\s*\)\s*(\S.*)$/;
const PAGE_NUM_RE = /^\s*(page\s*)?\d{1,3}(\s*\/\s*\d{1,3})?\s*$/i;
const letters = (s) => (String(s).match(/\p{L}/gu) || []).length;
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : s);

/** « NOTION de SYSTÈMES » → « Notion de systèmes » (les sigles courts restent : SysML, SLCI). */
const ACRONYMS = /^(SLCI|FTBO|FTBF|PID|SNCF|NASA|CNES|EADS|MPSI|PCSI|SI|CI|PFD|PFS|TEC|TRD|ISO|USB|SYSML)$/;
function tidyCase(t) {
  const caps = (t.match(/\p{L}+/gu) || []).filter((w) => /^\p{Lu}{3,}$/u.test(w));
  if (caps.filter((w) => !ACRONYMS.test(w)).length < 1 || (caps.length < 2 && !/\p{Lu}{5,}/u.test(t))) return t;
  const s = t.replace(/\p{L}+/gu, (w) => (!/^\p{Lu}{2,}$/u.test(w) || ACRONYMS.test(w) ? w : w.toLowerCase()));
  return s === t ? t : s.replace(/^\s*\p{Ll}/u, (c) => c.toUpperCase());
}

/** Intertitre propre : sans numéro ni ponctuation finale. */
export function siHeading(t) {
  return tidyCase(String(t || '')).replace(/^\s*\d{1,2}(?:\.\d{1,2})*\s*[.)]?\s*/, '').replace(/\.\s*\d{1,2}\s*$/, '').replace(/\.\s+\S{1,3}\s*$/, '').replace(/\s*[:.]\s*$/, '').replace(/\s+/g, ' ').trim();
}

const lc = (s) => (s && !/^\p{Lu}{2}/u.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
/** Question d'une carte de cours tirée de l'intertitre (« Produit scalaire › Définition »). */
export function siCourseQuestion(title, parent) {
  const t = siHeading(title), p = siHeading(parent);
  const n = t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const of = p ? `${p} : ` : '';
  if (p && /^definitions?$/.test(n)) return `${of}donne ${/s$/.test(n) ? 'les définitions' : 'la définition'} du cours.`;
  if (p && /^proprietes?$/.test(n)) return `${of}quelles sont les propriétés à connaître ?`;
  if (p && /^expression analytique/.test(n)) return `${of}donne l’expression analytique (en composantes).`;
  if (p && /^(vocabulaire|notations?)$/.test(n)) return `${of}quel vocabulaire et quelles notations retenir ?`;
  if (p && /^(hypotheses?)$/.test(n)) return `${of}quelles sont les hypothèses ?`;
  if (/^definitions?$/.test(n)) return 'Donne la définition vue dans cette partie du cours.';
  return `Que faut-il retenir de « ${t} »${p && p !== t ? ` (${lc(p)})` : ''} ? Définitions, relations, schéma.`;
}

async function readPages(pdf) {
  const pages = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    const lines = toLines(normalize(tc.items));
    for (const l of lines) {
      l.base = vp.height - l.y; // ligne de base, depuis le haut
      l.top = l.base - l.size * 1.05 - 2;
      l.bot = l.base + l.size * 0.35;
    }
    lines.sort((a, b) => a.base - b.base || a.x - b.x);
    pages.push({ num: p, W: vp.width, H: vp.height, lines });
  }
  return pages;
}

/** Bandeaux répétés (en-tête, pied de page, numéro de page) : exclus des découpes. */
function frame(pages) {
  const sig = (t) => t.replace(/[\d\s./–-]+/g, '').toLowerCase();
  const count = new Map();
  for (const pg of pages) for (const l of pg.lines) if (l.base < pg.H * 0.09 || l.base > pg.H * 0.93) count.set(sig(l.text), (count.get(sig(l.text)) || 0) + 1);
  for (const pg of pages) {
    const isFrame = (l) => PAGE_NUM_RE.test(l.text) || (pages.length > 1 && sig(l.text).length >= 2 && count.get(sig(l.text)) >= 2);
    const head = pg.lines.filter((l) => l.base < pg.H * 0.09 && isFrame(l));
    const foot = pg.lines.filter((l) => l.base > pg.H * 0.93 && isFrame(l));
    pg.top = head.length ? Math.max(...head.map((l) => l.bot)) + 3 : 16;
    pg.bottom = foot.length ? Math.min(...foot.map((l) => l.top)) - 3 : pg.H - 16;
    pg.body = pg.lines.filter((l) => l.base > pg.top && l.top < pg.bottom && !head.includes(l) && !foot.includes(l));
  }
}

/** Marge de gauche du texte courant. */
function leftMargin(pages, body) {
  const xs = pages.flatMap((pg) => pg.body.filter((l) => Math.abs(l.size - body) < 1.5 && letters(l.text) > 12).map((l) => l.x)).sort((a, b) => a - b);
  return xs.length ? xs[Math.floor(xs.length * 0.1)] : 50;
}

/** Zones entre deux repères (page, y) : une par page traversée. */
function span(pages, from, to, maxSeg = 6) {
  const segs = [];
  for (let p = from.page; p <= (to ? to.page : pages.length) && segs.length < maxSeg; p++) {
    const pg = pages[p - 1];
    const y0 = p === from.page ? Math.max(pg.top, from.y) : pg.top;
    const y1 = to && p === to.page ? Math.min(pg.bottom, to.y) : pg.bottom;
    if (y1 - y0 > 6) segs.push({ page: p, x0: 0, y0, x1: pg.W, y1 });
  }
  return segs;
}

/** Lignes de texte entre deux repères. */
function linesBetween(pages, from, to) {
  const out = [];
  for (let p = from.page; p <= (to ? to.page : pages.length); p++) {
    for (const l of pages[p - 1].body) {
      if (p === from.page && l.top < from.y - 1) continue;
      if (to && p === to.page && l.top >= to.y - 1) continue;
      out.push(l);
    }
  }
  return out;
}

/** Fin du paragraphe qui commence à la ligne `i` de la page (lignes rapprochées). */
function paraEnd(pg, i, isMark) {
  let last = pg.body[i];
  // la question suivante (et ses flèches de vecteurs, un peu au-dessus de sa ligne) arrête le paragraphe
  const nextMark = pg.body.slice(i + 1).find(isMark);
  const stopAt = nextMark ? nextMark.top : Infinity;
  for (let j = i + 1; j < pg.body.length; j++) {
    const l = pg.body[j];
    if (isMark(l) || l.base > stopAt) break;
    if (l.base - last.base > Math.max(1.8 * Math.max(last.size, 9), 17)) break;
    if (l.base > last.base) last = l;
  }
  return { page: pg.num, y: Math.min(pg.bottom, last.bot + 2, stopAt) };
}

/** Repères de questions, avec leur partie (la numérotation repart à 1). */
function findQuestions(pages, margin, { numbered = false } = {}) {
  const marks = [];
  for (const pg of pages) {
    pg.body.forEach((l, i) => {
      if (l.x > margin + 18) return;
      const m = l.text.match(Q_RE);
      const n = m ? Number(m[1] || m[2] || m[3]) : numbered && NUM_EX_RE.test(l.text) ? Number(l.text.match(NUM_EX_RE)[1]) : null;
      if (!n) return;
      marks.push({ page: pg.num, i, line: l, n, y: l.top, text: l.text.replace(m ? Q_RE : NUM_EX_RE, '').trim() });
    });
  }
  let part = 1, prev = 0;
  const seen = new Set(), out = [];
  for (const m of marks) {
    if (prev && m.n <= prev && m.n <= 2) part++;
    else if (prev && m.n <= prev) continue; // repère répété (document réponse…)
    const key = `${part}.${m.n}`;
    if (seen.has(key)) continue;
    seen.add(key);
    m.part = part;
    prev = m.n;
    out.push(m);
  }
  return out;
}

/**
 * @param pdf document pdf.js
 * @param opts { role: 'sujet'|'corrige'|'cours'|'auto', k: numéro du sujet dans le chapitre,
 *   chapter, title, hasSujet (corrigé dont le sujet existe), trimSegment }
 */
export async function parseSiPdf(pdf, { role = 'auto', k = 1, chapter = 'SI', title = '', hasSujet = true, trimSegment = null } = {}) {
  const pages = await readPages(pdf);
  frame(pages);
  const all = pages.flatMap((pg) => pg.body);
  const body = bodySize(all.length ? all : [{ items: [{ size: 10, str: 'x' }] }]);
  const margin = leftMargin(pages, body);
  const items = [];
  const parts = [];
  let qs = role === 'cours' ? [] : findQuestions(pages, margin);
  if (!qs.length && role === 'corrige') qs = findQuestions(pages, margin, { numbered: true });
  const kind = role === 'corrige' ? 'correction' : role === 'cours' || (role === 'auto' && qs.length < 2) ? 'cours' : 'td';

  if (kind !== 'cours') {
    const markSet = new Set(qs.map((q) => q.line));
    const isMark = (l) => markSet.has(l);
    const nParts = Math.max(1, ...qs.map((q) => q.part));
    const label = (q) => (nParts > 1 ? `Partie ${q.part} · Q${q.n}` : `Q${q.n}`);
    const ends = qs.map((q) => paraEnd(pages[q.page - 1], q.i, isMark));
    qs.forEach((q, j) => {
      const num = `${k}.${q.part}.${q.n}`;
      const qTitle = q.text && letters(q.text) >= 8 ? clip(q.text, 110) : null;
      const base = { num, label: label(q), section: title || null, part: q.part };
      if (kind === 'td') {
        const prev = qs[j - 1];
        const samePart = prev && prev.part === q.part;
        // l'énoncé commence après la question précédente : les données ajoutées entre deux
        // questions (texte, figure) vont avec la question qui suit
        const pe = samePart ? ends[j - 1] : null;
        const from = pe && q.page - pe.page <= 1 && !(pe.page === q.page && pe.y > q.y) ? pe : { page: q.page, y: q.y };
        items.push({ ...base, role: 'statement', title: qTitle, ctx: q.part - 1, segments: span(pages, from, ends[j], 3), order: j });
      } else {
        const next = qs[j + 1];
        const segs = span(pages, { page: q.page, y: q.y }, next ? { page: next.page, y: next.y } : null, 5);
        items.push({ ...base, role: 'correction', title: hasSujet ? undefined : qTitle, segments: segs, order: j });
        // corrigé sans sujet : l'intitulé de la question (repris dans le corrigé) sert d'énoncé
        if (!hasSujet && qTitle) items.push({ ...base, role: 'statement', title: qTitle, segments: span(pages, { page: q.page, y: q.y }, ends[j], 2), order: j });
      }
    });
    // mise en situation de chaque partie (tout ce qui précède sa première question)
    if (kind === 'td') {
      for (let p = 1; p <= nParts; p++) {
        const first = qs.find((q) => q.part === p);
        if (!first) { parts.push({ context: [] }); continue; }
        const lastPrev = [...qs.keys()].filter((j) => qs[j].part === p - 1).pop();
        const from = lastPrev != null ? ends[lastPrev] : { page: 1, y: 0 };
        parts.push({ context: span(pages, from, { page: first.page, y: first.y }, 6) });
      }
    }
  } else {
    // cours : intertitres numérotés à la marge (plus gros ou dans une autre police que le texte)
    const fontCount = new Map();
    for (const l of all) for (const it of l.items) fontCount.set(it.font, (fontCount.get(it.font) || 0) + it.str.length);
    const bodyFont = [...fontCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const heads = [];
    for (const pg of pages) {
      for (const l of pg.body) {
        // titre de partie : gros, centré, non numéroté (« Étude temporelle des systèmes du premier ordre »)
        if (l.size >= body * 1.15 && !headMatch(l.text) && letters(l.text) >= 8 && l.x > margin + 30 && l.base < pg.H * 0.3 && l.text.length < 110) {
          heads.push({ page: pg.num, y: l.top, level: 0, text: siHeading(l.text) });
          continue;
        }
        let m = headMatch(l.text), level = m ? m[1].split('.').length : 0;
        if (!m && (m = l.text.match(ROMAN_RE))) level = 1;
        if (!m && l.size >= body * 1.1 && (m = l.text.match(LETTER_RE))) level = 2;
        if (!m || l.x > margin + 16 || letters(m[2]) < 3 || l.text.length > 120) continue;
        if (!(l.size >= body * 1.06 || l.items[0].font !== bodyFont)) continue;
        if (/^[\d\s.,=+−-]+$/.test(m[2])) continue;
        heads.push({ page: pg.num, y: l.top, num: m[1], level, text: siHeading(m[2]) });
      }
    }
    // fil d'Ariane : dernier intertitre de chaque niveau
    const trail = [];
    let partTitle = '', order = 0;
    heads.forEach((h, j) => {
      const next = heads[j + 1];
      if (h.level === 0) { partTitle = h.text; trail.length = 0; return; }
      trail[h.level - 1] = h.text;
      trail.length = h.level;
      if (next && next.level > h.level && next.page === h.page && next.y - h.y < 40) return; // titre aussitôt suivi d'un sous-titre
      const segs = span(pages, { page: h.page, y: h.y }, next ? { page: next.page, y: next.y } : null, 3);
      if (!segs.length) return;
      const parent = h.level > 1 ? trail[h.level - 2] : partTitle && partTitle !== title ? partTitle : '';
      const text = linesBetween(pages, { page: h.page, y: h.y }, next ? { page: next.page, y: next.y } : null).slice(1).map((l) => l.text).join(' ');
      items.push({
        role: 'card', num: `c${k}.${++order}`, label: 'Cours', title: h.text,
        context: [title, partTitle !== parent && partTitle !== title ? partTitle : '', parent, h.text].filter(Boolean).join(' › '),
        siQ: siCourseQuestion(h.text, parent), siEyebrow: [title, parent].filter(Boolean).join(' · ') || title,
        snippet: clip(text.replace(/\s+/g, ' '), 400), segments: segs, order,
      });
    });
  }

  // rognage des marges blanches, page par page
  if (trimSegment) {
    const byPage = new Map();
    const allSegs = [...items.flatMap((it) => it.segments), ...parts.flatMap((p) => p.context)];
    for (const s of allSegs) {
      if (!byPage.has(s.page)) byPage.set(s.page, []);
      byPage.get(s.page).push(s);
    }
    for (const [p, segs] of byPage) {
      try { await trimSegment(p, segs); } catch (e) { console.warn('rognage SI', e); }
    }
    // on resserre à l'encre (même largeur pour toutes les zones d'un même élément : même échelle)
    const keep = (segs) => {
      const ok = segs.filter((s) => !s.empty);
      const inked = ok.filter((s) => s.ix1 > s.ix0);
      if (inked.length) {
        const a = Math.max(0, Math.min(...inked.map((s) => s.ix0)) - 8), b = Math.min(...ok.map((s) => s.x1), Math.max(...inked.map((s) => s.ix1)) + 8);
        if (b - a > 60) for (const s of ok) { s.x0 = a; s.x1 = b; }
      }
      return ok.map(({ empty, ix0, ix1, ...s }) => s);
    };
    for (const it of items) it.segments = keep(it.segments);
    for (const p of parts) p.context = keep(p.context);
  }
  return {
    version: PARSER_VERSION, siVersion: SI_PARSER_VERSION, kind, chapter, chapterTitle: null,
    pages: pages.length, items: items.filter((it) => it.segments.length),
    si: { title, role: kind === 'cours' ? 'cours' : kind === 'td' ? 'sujet' : 'corrige', parts, questions: qs.length },
  };
}
