// Lecture d'un colloscope en PDF (tableau « créneaux × semaines »).
//
// Chaque ligne du tableau est un créneau fixe (colleur de maths, jour, heure,
// salle | colleur de physique ou de langue, jour, heure, salle) et chaque
// colonne une semaine de colles ; la case donne le numéro du groupe qui a ce
// créneau cette semaine-là. On repère la ligne des numéros de semaine (avec la
// ligne des dates juste en dessous), puis toutes les lignes de groupes.
// Rien n'est envoyé nulle part : tout est lu dans le navigateur.

const DAY_RE = /^(lundi|mardi|mercredi|jeudi|vendredi|samedi)$/i;
const TIME_RE = /^(\d{1,2})\s*h\s*(\d{0,2})\s*[-–à]\s*(\d{1,2})\s*h\s*(\d{0,2})$/i;

export const DAY_INDEX = { lundi: 0, mardi: 1, mercredi: 2, jeudi: 3, vendredi: 4, samedi: 5, dimanche: 6 };

/** « 15h-16h » → { start: '15:00', end: '16:00' } (null si l'heure est inconnue). */
export function parseTime(t) {
  const m = String(t || '').replace(/\s+/g, '').match(TIME_RE);
  if (!m) return null;
  const hm = (h, mn) => `${String(h).padStart(2, '0')}:${String(mn || '0').padStart(2, '0')}`;
  return { start: hm(m[1], m[2]), end: hm(m[3], m[4]) };
}

/** Matière d'un colleur « de droite » (physique ou langue) quand on la connaît. */
export function teacherSubject(who, known = {}) {
  const key = String(who || '').split(/\s+/)[0].toUpperCase();
  if (!key) return null;
  if (/^SOUTIEN$/.test(key)) return 'soutien';
  return known[key] || null;
}

function lines(items, tol = 1.2) {
  const out = [];
  for (const it of [...items].sort((a, b) => b.y - a.y)) {
    const l = out.find((x) => Math.abs(x.y - it.y) <= tol);
    if (l) l.items.push(it); else out.push({ y: it.y, items: [it] });
  }
  for (const l of out) l.items.sort((a, b) => a.x - b.x);
  return out;
}

const isInt = (s) => /^\d{1,2}$/.test(s);

/**
 * Analyse le contenu texte d'une page de colloscope.
 * `items` : [{ s, x, y }] (coordonnées PDF, y vers le haut). `startYear` : année de la rentrée.
 */
export function parseColloscopeItems(items, { startYear }) {
  // « 16/11 23/11 30/11 » ou « 8 9 10 » dans un seul morceau de texte : on le découpe
  const split = [];
  for (const it of items) {
    const parts = it.s.trim().split(/\s+/);
    if (parts.length > 1 && parts.every((p) => /^[\d/]+$/.test(p))) {
      const len = it.s.length || 1;
      let pos = 0;
      for (const p of parts) {
        const at = it.s.indexOf(p, pos);
        split.push({ ...it, s: p, x: it.x + ((it.w || 0) * at) / len, w: ((it.w || 0) * p.length) / len });
        pos = at + p.length;
      }
    } else split.push(it);
  }
  const ls = lines(split.filter((i) => i.s.trim()).map((i) => ({ ...i, s: i.s.trim() })));
  // 1. ligne des semaines : des entiers croissants, avec une ligne de dates « j/m » juste dessous
  let header = null;
  for (let k = 0; k < ls.length; k++) {
    const nums = ls[k].items.filter((i) => isInt(i.s));
    if (nums.length < 4) continue;
    let run = [nums[0]];
    let best = run;
    for (let j = 1; j < nums.length; j++) {
      if (+nums[j].s === +run[run.length - 1].s + 1) run.push(nums[j]); else run = [nums[j]];
      if (run.length > best.length) best = run;
    }
    if (best.length < 4) continue;
    const below = ls.slice(k + 1, k + 4).find((l) => l.y > ls[k].y - 30 && l.items.filter((i) => /^\d{1,2}\/\d{1,2}$/.test(i.s)).length >= best.length / 2);
    if (!below) continue;
    if (!header || best.length > header.cols.length) header = { k, cols: best, dates: below };
  }
  if (!header) throw new Error('Tableau du colloscope introuvable (ligne des semaines et des dates).');
  const dateItems = header.dates.items.filter((i) => /^\d{1,2}\/\d{1,2}$/.test(i.s));
  const mid = (i) => i.x + (i.w || 0) / 2;
  const zip = dateItems.length === header.cols.length;
  const weeks = header.cols.map((c, k) => {
    const d = zip ? dateItems[k] : dateItems.reduce((b, i) => (!b || Math.abs(mid(i) - mid(c)) < Math.abs(mid(b) - mid(c)) ? i : b), null);
    const [dd, mm] = d.s.split('/').map(Number);
    const y = mm >= 8 ? startYear : startYear + 1;
    return { num: +c.s, x: c.x, monday: `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}` };
  });
  const step = (weeks[weeks.length - 1].x - weeks[0].x) / Math.max(1, weeks.length - 1);
  const x0 = weeks[0].x - step * 0.6, x1 = weeks[weeks.length - 1].x + step * 0.9;
  const colOf = (x) => weeks.reduce((b, w) => (Math.abs(w.x + step * 0.15 - x) < Math.abs(b.x + step * 0.15 - x) ? w : b));

  // 2. lignes de groupes, sous la ligne des dates
  const raw = [];
  for (const l of ls.slice(ls.indexOf(header.dates) + 1)) {
    const cells = l.items.filter((i) => i.x >= x0 && i.x <= x1 && isInt(i.s));
    if (cells.length < 3) continue;
    const left = l.items.filter((i) => i.x < x0);
    const byWeek = {};
    for (const c of cells) byWeek[colOf(c.x).num] = +c.s;
    raw.push({ left, cells: byWeek });
  }
  if (!raw.length) throw new Error('Aucune ligne de groupes trouvée dans le colloscope.');

  // 3. découpage de la partie gauche : colleur, jour, heure, salle (une ou deux fois)
  const days = raw.flatMap((r) => r.left.filter((i) => DAY_RE.test(i.s)));
  const fullRows = raw.filter((r) => r.left.filter((i) => DAY_RE.test(i.s)).length >= 2);
  const firstDayX = fullRows.length ? fullRows.map((r) => r.left.find((i) => DAY_RE.test(i.s)).x).sort((a, b) => a - b)[Math.floor(fullRows.length / 2)] : (days[0]?.x ?? 0);
  const slot = (toks) => {
    const di = toks.findIndex((i) => DAY_RE.test(i.s));
    if (di < 0) return null;
    const who = toks.slice(0, di).map((i) => i.s).join(' ').trim();
    const rest = toks.slice(di + 1);
    const ti = rest.findIndex((i) => parseTime(i.s) || i.s === '?');
    const time = ti >= 0 ? rest[ti].s : '';
    const after = ti >= 0 ? rest.slice(ti + 1) : rest;
    return { who, day: toks[di].s.toLowerCase(), time, ...parseTime(time), room: '', after };
  };
  const rows = raw.map((r) => {
    const toks = r.left;
    const dIdx = toks.map((t, i) => (DAY_RE.test(t.s) ? i : -1)).filter((i) => i >= 0);
    let maths = null, other = null;
    if (dIdx.length >= 2) {
      const a = slot(toks);
      // ce qui suit l'heure du 1er créneau : salle puis colleur du 2e créneau
      const tail = a.after;
      const d2 = tail.findIndex((i) => DAY_RE.test(i.s));
      const pre = tail.slice(0, d2);
      a.room = pre.length >= 2 ? pre[0].s : '';
      const b = slot(pre.length >= 2 ? tail.slice(1) : tail);
      b.room = b.after.map((i) => i.s).join(' ');
      maths = a; other = b;
    } else if (dIdx.length === 1) {
      const a = slot(toks);
      a.room = a.after.map((i) => i.s).join(' ');
      if (toks[dIdx[0]].x > firstDayX + 40) other = a; else maths = a;
    }
    for (const x of [maths, other]) if (x) delete x.after;
    return { maths, other, cells: r.cells };
  });
  const groups = Math.max(...rows.flatMap((r) => Object.values(r.cells)));
  return { weeks: weeks.map(({ num, monday }) => ({ num, monday })), rows, groups };
}

/** Lit un colloscope à partir d'un document pdf.js (première page contenant le tableau). */
export async function parseColloscope(pdf, { startYear }) {
  let lastErr = null;
  for (let p = 1; p <= Math.min(pdf.numPages, 4); p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const items = tc.items.map((i) => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width }));
    try { return parseColloscopeItems(items, { startYear }); } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('Colloscope illisible.');
}
