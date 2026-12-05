// Lecture d'un PDF de « programme de colle » : numéro, titre, semaine, points du
// programme et questions de cours (démonstrations), avec la zone de chaque
// démonstration dans le PDF (affichée telle quelle : les formules restent nettes).
// Sans DOM : tourne aussi sous Node pour les tests.

const BULLET_RE = /^[▶►▸•■□◆◇➤➢✓—–\-◦∗*]$/u;
const BULLET_START_RE = /^\s*[▶►▸•■□◆◇➤➢—–◦]\s*/u;
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

const clean = (t) => t
  .replace(/7→/g, '↦')
  .replace(/\s+([,.;:)])/g, '$1')
  .replace(/\(\s+/g, '(')
  .replace(/\s+/g, ' ')
  .trim();

function items(tc, H) {
  return tc.items
    .filter((it) => it.str && it.str.trim())
    .map((it) => {
      const size = Math.hypot(it.transform[0], it.transform[1]) || it.height || 10;
      const y = it.transform[5];
      return { str: it.str, x: it.transform[4], w: it.width, size, y, top: H - y - size * 0.85, bottom: H - y + size * 0.3 };
    });
}

/** Regroupe en lignes (même ligne de base, à ±1/4 de hauteur près ; indices et exposants rattachés). */
function lines(its) {
  const sorted = [...its].sort((a, b) => a.top - b.top || a.x - b.x);
  const out = [];
  for (const it of sorted) {
    const l = out.find((L) => Math.abs(L.y - it.y) <= Math.max(2, it.size * 0.3));
    if (l) l.items.push(it); else out.push({ y: it.y, items: [it] });
  }
  for (const l of out) {
    l.items.sort((a, b) => a.x - b.x);
    l.x = l.items[0].x;
    l.top = Math.min(...l.items.map((i) => i.top));
    l.bottom = Math.max(...l.items.map((i) => i.bottom));
    l.right = Math.max(...l.items.map((i) => i.x + i.w));
    l.size = Math.max(...l.items.map((i) => i.size));
    let text = '', prev = null;
    for (const i of l.items) {
      if (prev && i.x - (prev.x + prev.w) > i.size * 0.15 && !/\s$/.test(text)) text += ' ';
      text += i.str;
      prev = i;
    }
    l.text = clean(text);
  }
  return out.sort((a, b) => a.top - b.top);
}

/** « Semaine du 30 novembre au 6 décembre » → dates (année scolaire de `today`). */
export function parseWeek(text, today = new Date()) {
  const m = text.match(/du\s+(\d{1,2})(?:er)?\s*([a-zéû]+)?\s+au\s+(\d{1,2})(?:er)?\s+([a-zéû]+)/i);
  if (!m) return null;
  const mTo = MONTHS.indexOf(m[4].toLowerCase());
  const mFrom = m[2] ? MONTHS.indexOf(m[2].toLowerCase()) : mTo;
  if (mTo < 0 || mFrom < 0) return null;
  const y0 = today.getMonth() >= 7 ? today.getFullYear() : today.getFullYear() - 1;
  const yearOf = (mo) => (mo >= 7 ? y0 : y0 + 1);
  const key = (y, mo, d) => `${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return { from: key(yearOf(mFrom), mFrom, +m[1]), to: key(yearOf(mTo), mTo, +m[3]) };
}

/** Titre lisible d'une démonstration lue dans le PDF (les formules y sont souvent en désordre). */
export function demoTitle(st) {
  // « Lois de Morgan. Soit… » → « Lois de Morgan »
  const label = st.match(/^([A-ZÉÈÀ][^.:=∈∀∃()]{3,60})\.\s/);
  if (label && label[1].split(/\s+/).length <= 7) return label[1];
  let t = st;
  // au premier amas de symboles isolés (formule éclatée), on coupe
  const junk = t.search(/(?:(?:^|\s)\S(?=\s)){3,}/);
  if (junk > 25) t = t.slice(0, junk).trim();
  const end = t.search(/[.?!](\s|$)/);
  if (end > 25 && end < 110) t = t.slice(0, end);
  if (t.length > 90) t = `${t.slice(0, 90).replace(/\s\S*$/, '')}…`;
  else if (t !== st && !/[.?!]$/.test(t)) t = `${t}…`;
  return t;
}

/**
 * @param pdf document pdf.js
 * @returns {{num, title, subject, from, to, programme: string[], demos: {id, title, statement, segments}[]}}
 */
export async function parseProgramme(pdf, { today = new Date() } = {}) {
  const pages = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const its = items(await page.getTextContent(), vp.height);
    pages.push({ num: p, W: vp.width, H: vp.height, its, lines: lines(its) });
  }
  const first = pages[0];
  const allText = pages.flatMap((p) => p.lines.map((l) => l.text)).join('\n');

  // ---- en-tête ----
  const num = Number(allText.match(/Colle\s*n?[°o]?\s*(\d+)/i)?.[1]) || null;
  const subject = /physique|chimie/i.test(allText.slice(0, 300)) ? 'physique' : /\bSI\b|ingénieur/i.test(allText.slice(0, 300)) ? 'si' : 'maths';
  const weekLine = first.lines.find((l) => /semaine\s+du/i.test(l.text));
  const week = weekLine ? parseWeek(weekLine.text, today) : null;
  const qIdx = (pg) => pg.lines.findIndex((l) => /^questions?\s+de\s+cours/i.test(l.text));
  const headLimit = weekLine ? weekLine.top : (first.lines[0]?.top || 0) + 120;
  const headLines = first.lines.filter((l) => l.top <= headLimit && !/semaine|^colle|MPSI|PCSI|mathématiques$/i.test(l.text) && l.text.length > 3);
  const maxSize = Math.max(0, ...headLines.map((l) => l.size));
  const title = headLines.filter((l) => l.size >= maxSize - 0.5).map((l) => l.text).join(', ') || `Colle ${num ?? ''}`.trim();

  // ---- programme (avant « Questions de cours ») ----
  const programme = [];
  const progSegments = [];
  const qPage = pages.find((pg) => qIdx(pg) >= 0) || null;
  const progPages = qPage ? pages.slice(0, pages.indexOf(qPage) + 1) : pages;
  for (const pg of progPages) {
    const stop = pg === qPage ? pg.lines[qIdx(pg)].top : Infinity;
    const start = pg === first ? (weekLine?.bottom ?? headLimit) : 0;
    let its = pg.its.filter((i) => i.top > start && i.top < stop - 2);
    // deux colonnes ?
    const mid = pg.W / 2;
    const rb = its.filter((i) => i.x > mid - 30 && /^•/.test(i.str));
    const cut = rb.length >= 2 ? Math.min(...rb.map((i) => i.x)) - 4 : null;
    const cols = cut ? [its.filter((i) => i.x < cut), its.filter((i) => i.x >= cut)] : [its];
    if (its.length) progSegments.push({ page: pg.num, x0: Math.max(0, Math.min(...its.map((i) => i.x)) - 6), x1: Math.min(pg.W, Math.max(...its.map((i) => i.x + i.w)) + 6), y0: Math.max(0, Math.min(...its.map((i) => i.top)) - 4), y1: Math.min(pg.H, Math.max(...its.map((i) => i.bottom)) + 4) });
    for (const col of cols) {
      const ls = lines(col);
      const body = ls.length ? ls.map((l) => l.size).sort((a, b) => a - b)[Math.floor(ls.length / 2)] : 10;
      for (const l of ls) {
        if (l.size > body + 1 && !BULLET_START_RE.test(l.text) && l.text.length < 80) programme.push(`# ${l.text}`);
        else if (BULLET_START_RE.test(l.text) || !programme.length || programme[programme.length - 1].startsWith('#')) programme.push(l.text.replace(BULLET_START_RE, ''));
        else programme[programme.length - 1] = clean(`${programme[programme.length - 1].replace(/-$/, '')}${/-$/.test(programme[programme.length - 1]) ? '' : ' '}${l.text}`);
      }
    }
  }

  // ---- questions de cours ----
  const demos = [];
  if (qPage) {
    let started = false;
    for (const pg of pages.slice(pages.indexOf(qPage))) {
      const qi = pg === qPage ? qIdx(pg) : -1;
      const from = qi >= 0 ? pg.lines[qi].bottom : 0;
      const ls = pg.lines.filter((l) => l.top > from && !/^énoncés?\s+(et\s+)?démonstrations?/i.test(l.text) && !/^\d{1,3}$/.test(l.text));
      if (!ls.length) continue;
      // repère des puces : symbole seul en début de ligne, ou texte commençant par une puce
      const isStart = (l) => BULLET_RE.test(l.items[0].str.trim()) || BULLET_START_RE.test(l.text);
      let starts = ls.filter(isStart);
      const left = starts.length ? Math.min(...starts.map((l) => l.x)) : 0;
      starts = starts.filter((l) => l.x <= left + 12);
      if (!starts.length && !started) {
        // pas de puces : une démonstration par paragraphe numéroté
        starts = ls.filter((l) => /^\d+[.)]\s/.test(l.text));
      }
      const xs = ls.map((l) => l.x), rs = ls.map((l) => l.right);
      const x0 = Math.max(0, Math.min(...xs) - 6), x1 = Math.min(pg.W, Math.max(...rs) + 6);
      const pushTo = (demo, group) => {
        if (!group.length) return;
        const top = Math.max(0, Math.min(...group.map((l) => l.top)) - 4);
        const bottom = Math.min(pg.H, Math.max(...group.map((l) => l.bottom)) + 5);
        demo.segments.push({ page: pg.num, x0, x1, y0: top, y1: bottom });
        demo.text = clean(`${demo.text} ${group.map((l) => l.text).join(' ')}`);
      };
      // lignes avant la première puce : suite de la démonstration précédente (saut de page)
      const firstStart = starts.length ? ls.indexOf(starts[0]) : ls.length;
      if (demos.length && firstStart > 0) pushTo(demos[demos.length - 1], ls.slice(0, firstStart).filter((l) => !(starts[0] && l.bottom > starts[0].top - 1)));
      // une ligne qui touche la puce suivante (numérateur d'une fraction) lui appartient
      const owner = new Map();
      ls.forEach((l, i) => {
        let k = -1;
        starts.forEach((st, j) => { if (ls.indexOf(st) <= i) k = j; });
        const next = starts[k + 1];
        if (next && !starts.includes(l) && l.bottom > next.top - 1) k += 1;
        owner.set(l, k);
      });
      starts.forEach((st, k) => {
        const d = { id: `d${demos.length + 1}`, text: '', segments: [] };
        demos.push(d);
        const group = ls.filter((l) => owner.get(l) === k);
        pushTo(d, [st, ...group.filter((l) => l !== st && l.top >= st.top - 2), ...group.filter((l) => l !== st && l.top < st.top - 2)]);
      });
      if (starts.length) started = true;
    }
  }
  for (const d of demos) {
    d.statement = d.text.replace(BULLET_START_RE, '').replace(/^[▶►•—–]\s*/, '');
    d.title = demoTitle(d.statement);
    delete d.text;
  }
  return { num, title, subject, from: week?.from || null, to: week?.to || null, programme, progSegments, demos };
}
