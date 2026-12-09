// Cartes « à trous » sur l'image du cours, sans IA.
// À partir des lignes positionnées d'un encadré (parser.js → `lines`), on choisit ce qu'il faut
// cacher au recto : la condition d'une définition, la conclusion d'un théorème, le mot défini,
// le résultat à retenir en physique, ou une formule dessinée. Le verso montre l'encadré entier.
// Tout se calcule sur le texte extrait, mais on ne l'affiche jamais : l'élève voit le vrai PDF
// (formules intactes) avec des caches posés dessus. Module pur, testable sous Node.

const BULLET_RE = /^\s*(?:[▶►•◦‣▸▹●○■□–—-]\s*|\(?(?:[ivx]{1,4}|[a-h1-9])\)\s+|[1-9][.)]\s+)/i;
const NORM = (s) => s.replace(/[’ʼ`]/g, "'");

const DEF_RE = /^(définitions?|notations?|vocabulaire|conventions?)\b/i;
const THM_RE = /^(théorèmes?|propositions?|propriétés?|corollaires?|lemmes?|formules?|caractérisations?|principes?|critères?)\b/i;

// conditions qui ouvrent la partie à apprendre d'une définition (ordre = préférence)
const COND_RE = /\b(?:si et seulement si|lorsqu'|lorsque|quand|dès que|dès qu'|s'il existe|s'ils existent|c'est-à-dire|tel(?:le)?s? que|tel(?:le)?s? qu'|définie?s? (?:par|comme)|vérifiant|on pose)\s*:?\s*/gi;
const NAME_RE = /\b(?:(?:est|sont) (?:appelée?s?|dite?s?|nommée?s?)|on (?:l'|les |la |le )?(?:appelle|nomme|dit qu'(?:il|elle|ils|elles) (?:est|sont))|on parle d[e']|s'appelle(?:nt)?)\s*/gi;
const VERB_RE = /\b(?:augmente|diminue|croît|décroît|est (?:d'autant plus|proportionnel|inversement)|varie)/gi;

const isLetter = (c) => /\p{L}/u.test(c);

/** Lignes → rangées de texte (les petites lignes : indices, exposants, fractions, s'y rattachent). */
function rowsOf(lines) {
  const letters = (l) => l.it.reduce((n, i) => n + (i[2].match(/\p{L}/gu) || []).length, 0);
  const sorted = [...lines].sort((a, b) => a.s - b.s || a.t - b.t);
  // hauteur habituelle d'une ligne de texte : une formule seule sur sa ligne (« uv −→ +∞ ») compte comme une rangée,
  // pas un indice ni un morceau de fraction
  const hs = sorted.filter((l) => letters(l) >= 3).map((l) => l.b - l.t).sort((a, b) => a - b);
  const hMed = hs.length ? hs[hs.length >> 1] : 12;
  const chars = (l) => l.it.reduce((n, i) => n + i[2].replace(/\s/g, '').length, 0);
  const rows = sorted.filter((l) => letters(l) >= 3 || BULLET_RE.test(l.it.map((i) => i[2]).join('')) || (chars(l) >= 4 && l.b - l.t >= hMed * 0.85))
    .map((l) => ({ s: l.s, main: l, t: l.t, b: l.b, x0: l.x, x1: l.r, extra: [] }));
  if (!rows.length) return [];
  for (const l of sorted) {
    if (rows.some((r) => r.main === l)) continue;
    const mid = (l.t + l.b) / 2;
    let best = null, bd = Infinity;
    for (const r of rows) {
      if (r.s !== l.s) continue;
      const d = Math.abs(mid - (r.main.t + r.main.b) / 2);
      if (d < bd) { bd = d; best = r; }
    }
    if (best && bd < 16) { best.extra.push(l); best.x0 = Math.min(best.x0, l.x); best.x1 = Math.max(best.x1, l.r); best.t = Math.min(best.t, l.t); best.b = Math.max(best.b, l.b); }
  }
  // on ne déborde pas sur la ligne principale des rangées voisines
  rows.forEach((r, i) => {
    const p = rows[i - 1], n = rows[i + 1];
    if (p && p.s === r.s) r.t = Math.max(r.t, p.main.b - 1);
    if (n && n.s === r.s) r.b = Math.min(r.b, n.main.t + 1);
  });
  // texte de la ligne principale + position de chaque caractère
  for (const r of rows) {
    let text = '';
    const pos = []; // [x0, x1] par caractère (espaces insérés : null)
    const bl = []; // gras, par caractère
    let prevEnd = null, prevBold = false;
    for (const [x, w, str, b] of r.main.it) {
      if (prevEnd != null && x - prevEnd > 1.2 && !/\s$/.test(text) && !/^\s/.test(str)) { text += ' '; pos.push(null); bl.push(prevBold && !!b); }
      const n = str.length || 1;
      for (let k = 0; k < str.length; k++) { text += str[k]; pos.push([x + (w * k) / n, x + (w * (k + 1)) / n]); bl.push(!!b); }
      prevEnd = x + w; prevBold = !!b;
    }
    r.text = NORM(text);
    r.pos = pos;
    r.bl = bl;
  }
  return rows;
}

/** Gras, caractère par caractère, dans le texte global (rangées séparées par un retour à la ligne). */
const boldMask = (rows) => rows.flatMap((r) => [...r.bl, false]);

const SENT_END_RE = /[.;](?=\s+[A-ZÀ-Ý▶•]|\s*$)/g;
const sentenceEnd = (text, from, to) => {
  SENT_END_RE.lastIndex = from;
  const m = SENT_END_RE.exec(text);
  return m && m.index < to ? m.index + 1 : to;
};
const firstMatch = (re, text, from, to) => {
  re.lastIndex = from;
  const m = re.exec(text);
  return m && m.index < to ? m : null;
};
const lastMatch = (re, text, from, to) => {
  re.lastIndex = from;
  let m, last = null;
  while ((m = re.exec(text)) && m.index < to) last = m;
  return last;
};
const meaningful = (text, a, b) => b - a >= 3 && /[\p{L}\p{N}=<>⩽⩾≤≥∈⊂]/u.test(text.slice(a, b));
const trimRange = (text, a, b) => {
  while (a < b && /[\s,:]/.test(text[a])) a++;
  while (b > a && /[\s]/.test(text[b - 1])) b--;
  return [a, b];
};

/** Plages en gras (mots définis), de longueur raisonnable. */
function boldRuns(bold, text, from, to) {
  const runs = [];
  for (let i = from; i < to; i++) {
    if (!bold[i] || !isLetter(text[i]) && !/[\d(]/.test(text[i])) continue;
    let j = i;
    while (j < to && (bold[j] || (text[j] === ' ' && bold[j + 1]))) j++;
    const [a, b] = trimRange(text, i, j);
    if (meaningful(text, a, b)) runs.push([a, b]);
    i = j;
  }
  return runs;
}

/** Choisit la partie cachée d'une unité (phrase ou puce) : [début, fin] ou null. */
function pickInUnit(kind, text, bold, a, b, preamble) {
  const end = (from) => trimRange(text, from, b);
  const runs = boldRuns(bold, text, a, b);
  const firstBold = runs[0];
  if (kind === 'thm') {
    const upto = (from) => trimRange(text, from, sentenceEnd(text, from, b));
    let m = lastMatch(/\b(?:alors|on a)\b\s*,?\s*:?\s*/gi, text, a, b);
    if (m && meaningful(text, ...upto(m.index + m[0].length))) return upto(m.index + m[0].length);
    m = /^\s*(?:[▶►•◦‣▸–-]\s*)?(?:si|lorsque|lorsqu'|quand|pour)\b[^,]*,\s*/i.exec(text.slice(a, b));
    if (m && meaningful(text, ...end(a + m[0].length))) return end(a + m[0].length);
    m = firstMatch(/\b(?:si et seulement si|équivaut à)\s*,?\s*:?|⇐⇒|⇔/g, text, a, b);
    if (m && meaningful(text, ...end(m.index + m[0].length))) return end(m.index + m[0].length);
    m = firstMatch(/:\s*\n/g, text, a, b);
    if (m && meaningful(text, ...end(m.index + 1))) return end(m.index + 1);
    m = firstMatch(/\s(?:est|sont)\s/g, text, a, b);
    if (m && meaningful(text, ...upto(m.index + m[0].length))) return upto(m.index + m[0].length);
    m = firstMatch(/\s(?:converge|diverge|admet|tend|possède|vérifie|existe)\b/g, text, a, b);
    if (m && meaningful(text, ...upto(m.index + 1))) return upto(m.index + 1);
    return null;
  }
  if (kind === 'def') {
    // condition après le mot défini (ou après le début si pas de gras)
    const from = firstBold ? firstBold[1] : a;
    let m = firstMatch(NAME_RE, text, a, b);
    const named = m && runs.find((r) => r[0] >= m.index + m[0].length - 1 && r[0] <= m.index + m[0].length + 3);
    // une ou plusieurs définitions dans l'encadré (« … associative lorsque : … On dit que … commutative lorsque : … »)
    const conds = [];
    for (let at = from, cond; (cond = firstMatch(COND_RE, text, at, b));) {
      const s0 = cond.index + cond[0].length;
      const r = trimRange(text, s0, sentenceEnd(text, s0, b));
      if (meaningful(text, ...r)) conds.push(r);
      at = Math.max(r[1], s0) + 1;
      if (conds.length) { const nb = runs.find((x) => x[0] >= at); if (!nb) break; at = nb[1]; } // la suivante après un autre mot défini
    }
    if (conds.length) return conds.length === 1 ? conds[0] : conds;
    if (named) return named;
    m = firstMatch(/:\s*\n/g, text, from, b);
    if (m && meaningful(text, ...end(m.index + 1))) return end(m.index + 1);
    if (firstBold) {
      m = firstMatch(/\s(?:est|sont|désigne(?:nt)?|représente(?:nt)?)\s/g, text, firstBold[1], b);
      if (m) { const s = m.index + m[0].length; const e = sentenceEnd(text, s, b); if (meaningful(text, s, e)) return trimRange(text, s, e); }
      return firstBold; // le mot lui-même
    }
    return null;
  }
  // « à retenir », physique…
  let m = firstMatch(NAME_RE, text, a, b);
  if (m) { const r = runs.find((x) => x[0] >= m.index + m[0].length - 1 && x[0] <= m.index + m[0].length + 3); if (r) return r; const s = m.index + m[0].length; const e = sentenceEnd(text, s, b); if (meaningful(text, s, e)) return trimRange(text, s, e); }
  m = firstMatch(/\b(?:lorsqu'|lorsque|quand|dès que|si|tel(?:le)?s? que|tel(?:le)?s? qu')\s*:?\s*/gi, text, a, b);
  if (m && m.index > a + 8 && meaningful(text, ...end(m.index + m[0].length))) return end(m.index + m[0].length);
  m = firstMatch(/\b(?:plus|moins)\b[^,]{3,},\s*(?:[^,]*,\s*)?(?=(?:plus|moins)\b)/gi, text, a, b);
  if (m && meaningful(text, ...end(m.index + m[0].length))) return end(m.index + m[0].length);
  m = firstMatch(VERB_RE, text, a, b);
  if (m && m.index > a + 5 && meaningful(text, ...end(m.index))) return end(m.index);
  const short = runs.filter(([x, y]) => y - x <= 45);
  if (short.length && short.length <= 3) return short.length === 1 ? short[0] : short;
  m = firstMatch(/:\s*/g, text, a, b);
  if (m && meaningful(text, ...end(m.index + 1))) return end(m.index + 1);
  m = firstMatch(/\s(?:est|sont|vaut|valent)\s|\s(?:est|sont) (?:déterminée?s?|donnée?s?|définie?s?) par\s|=/g, text, a, b);
  if (m) { const s = m.index + m[0].length; const e = sentenceEnd(text, s, b); if (meaningful(text, s, e)) return trimRange(text, s, e); }
  if (preamble != null && meaningful(text, ...end(preamble))) return end(preamble);
  return null;
}

const PROMPTS = {
  def: 'Complète la définition',
  name: 'Quel est le mot caché ?',
  thm: 'Quelle est la conclusion ?',
  retenir: 'Complète ce qu’il faut retenir',
  formula: 'Retrouve la formule',
  rest: 'Récite la suite',
};

/**
 * Calcule les caches d'une carte auto.
 * @returns {{ rects: {s,x0,y0,x1,y1}[], mode: string, prompt: string, share: number } | null}
 */
export function maskOf(card) {
  const lines = card?.lines;
  if (!Array.isArray(lines) || !lines.length || !card.segments?.length) return null;
  const label = NORM(card.label || '');
  const kind = DEF_RE.test(label) ? 'def' : THM_RE.test(label) ? 'thm' : 'retenir';
  const rows = rowsOf(lines);
  const segs = card.segments.map((g) => ({ ...g }));
  let cut = false;
  // titre de section qui déborde dans la zone (« b. Relations de … » en gras) : on s'arrête avant
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.main.it.every((x) => x[3] || !/\p{L}/u.test(x[2])) && /^\s*(?:[a-h]|[IVX]{1,4}|\d{1,2})[.)]\s+\p{L}/u.test(r.text)) {
      segs[r.s].y1 = Math.min(segs[r.s].y1, r.t - 3);
      segs.length = r.s + 1;
      cut = true;
      rows.length = i;
      break;
    }
  }

  // texte global (rangées séparées par un retour à la ligne)
  let text = '';
  const starts = [];
  for (const r of rows) { starts.push(text.length); text += r.text + '\n'; }
  const bold = boldMask(rows);
  const rowAt = (p) => { let i = 0; while (i + 1 < starts.length && starts[i + 1] <= p) i++; return i; };

  // en-tête : rangée tout en gras au début, « À retenir : », « On retiendra que », titre suivi de « : »
  let from = 0;
  if (rows.length) {
    const r0 = rows[0];
    const allBold = r0.main.it.every((i) => i[3] || !/\p{L}/u.test(i[2]));
    const t0 = r0.text.trim();
    const lab = label.toLowerCase().replace(/\s+/g, ' ');
    const head = t0.match(/^\s*(?:À|A) retenir\s*:?\s*|^\s*On retiendra(?: que| qu')?\s*:?\s*/i);
    if (allBold && rows.length > 1) from = starts[1];
    else if (head) from = starts[0] + r0.text.indexOf(head[0]) + head[0].length;
    else if (lab && t0.toLowerCase().startsWith(lab.slice(0, 18)) && /:\s*$/.test(t0)) from = starts[1] ?? text.length;
    else if (/^(?:définition|théorème|proposition|corollaire|lemme|propriété)\s+[\d.]+\.?/i.test(t0)) {
      const m = t0.match(/^(?:définition|théorème|proposition|corollaire|lemme|propriété)\s+[\d.]+\.?\s*(?:\([^)]*\))?\s*/i);
      from = starts[0] + r0.text.indexOf(m[0]) + m[0].length;
    }
  }
  const retPreamble = /^\s*On retiendra(?: que| qu')/i.test(rows[0]?.text || '') ? from : null;

  // unités : préambule puis chaque puce
  const units = [];
  let ua = from;
  rows.forEach((r, i) => {
    if (i > 0 && starts[i] > from && BULLET_RE.test(r.text)) { units.push([ua, starts[i] - 1]); ua = starts[i]; }
  });
  units.push([ua, text.length - 1]);

  let ranges = [];
  let mode = kind;
  // préambule qui annonce la suite (« lorsque : », « Alors, », « On suppose que… ») : les puces sont à apprendre
  const hasPre = units.length > 1 && !BULLET_RE.test(text.slice(units[0][0], units[0][1]));
  const pre = hasPre ? text.slice(units[0][0], units[0][1]).trim() : '';
  const open = hasPre && (/(?:lorsque|lorsqu'|si|alors|que|suivantes?|équivalentes?)\s*[:,]?$|:$/i.test(pre) || (kind === 'thm' && /\b(?:on suppose|soi(?:t|ent))\b/i.test(pre)));
  units.forEach(([a, b], k) => {
    if (b - a < 2) return;
    let got = kind === 'thm' && k === 0 && hasPre
      ? (() => { const m = lastMatch(/\b(?:alors|on a)\b\s*,?\s*:?\s*/gi, text, a, b); const r = m && trimRange(text, m.index + m[0].length, b); return r && meaningful(text, ...r) ? r : null; })()
      : pickInUnit(kind, text, bold, a, b, units.length === 1 ? retPreamble : null);
    if (!got && open && k > 0) {
      const m = BULLET_RE.exec(text.slice(a, b));
      const r = trimRange(text, a + (m ? m[0].length : 0), b);
      if (meaningful(text, ...r)) got = r;
    }
    if (!got) return;
    if (Array.isArray(got[0])) ranges.push(...got); else ranges.push(got);
  });
  // une définition dont on ne cache que des mots en gras : carte « mot caché »
  if (kind === 'def' && ranges.length && ranges.every(([x, y]) => bold.slice(x, y).filter(Boolean).length >= (y - x) * 0.6)) mode = 'name';

  const rects = [];
  const pad = 1.6;
  const addRow = (i, a, b) => {
    const r = rows[i];
    const la = a - starts[i], lb = b - starts[i];
    let x0 = null, x1 = null;
    for (let k = la; k < lb; k++) { const p = r.pos[k]; if (!p || /\s/.test(r.text[k])) continue; if (x0 == null) x0 = p[0]; x1 = p[1]; }
    if (x0 == null) return;
    const atStart = !r.text.slice(0, la).trim();
    const atEnd = !r.text.slice(lb).replace(/[.;,]/g, '').trim();
    if (atStart) x0 = Math.min(x0, r.x0);
    if (atEnd) x1 = Math.max(x1, r.x1);
    rects.push({ s: r.s, x0: x0 - pad, y0: r.t - pad, x1: x1 + pad, y1: r.b + pad, full: atStart && atEnd, row: i });
  };
  for (const [a, b] of ranges) {
    const ia = rowAt(a), ib = rowAt(Math.max(a, b - 1));
    for (let i = ia; i <= ib; i++) addRow(i, Math.max(a, starts[i]), Math.min(b, starts[i] + rows[i].text.length));
  }

  // formules dessinées (images) sous une ligne qui finit par « : » : on cache le blanc qui suit
  const gaps = [];
  rows.forEach((r, i) => {
    if (!/:\s*$/.test(r.text)) return;
    const end = starts[i] + r.text.replace(/\s+$/, '').length;
    if (ranges.length && !ranges.some(([a, b]) => a >= end - 2 && a <= end + 3 || (a < end && b >= end))) return;
    const n = rows[i + 1];
    const seg = segs[r.s];
    const y1 = n && n.s === r.s ? n.t - 2 : seg.y1 - 5;
    if (y1 - r.b > 16) gaps.push({ s: r.s, x0: seg.x0 + 6, y0: r.b + 1, x1: seg.x1 - 6, y1, full: true, row: -1 });
  });
  if (!ranges.length && gaps.length) mode = 'formula';
  rects.push(...gaps);

  // rien en texte ? une formule dessinée (image) sous le titre, ou on cache la suite
  let tail = null;
  if (!rects.length) {
    const last = rows.length ? rows[rows.length - 1] : null;
    const seg = segs[segs.length - 1];
    const lastSeg = last ? last.s : 0;
    const bottom = last && lastSeg === segs.length - 1 ? last.b : (segs[segs.length - 1].y0);
    if (seg.y1 - bottom > 22) { tail = { s: segs.length - 1, x0: seg.x0 + 6, y0: bottom + 2, x1: seg.x1 - 6, y1: seg.y1 - 5 }; mode = rows.length <= 2 ? 'formula' : 'rest'; }
    const firstContent = rowAt(from);
    if (rows.length >= 2 && rows.length - firstContent >= 2) {
      for (let i = firstContent + 1; i < rows.length; i++) addRow(i, starts[i], starts[i] + rows[i].text.length);
      mode = 'rest';
    } else if (!tail && rows.length) {
      // une seule ligne : on cache la seconde moitié (à une limite de mot)
      const i = rows.length - 1;
      const a0 = Math.max(from, starts[i]), b0 = starts[i] + rows[i].text.length;
      let cut = a0 + Math.floor((b0 - a0) * 0.45);
      while (cut < b0 && text[cut] !== ' ') cut++;
      if (b0 - cut > 4) { addRow(i, cut + 1, b0); mode = 'rest'; }
    }
  } else if (!gaps.length) {
    // la partie cachée va jusqu'au bout du texte et il reste un grand blanc (formule en image) : on le couvre aussi
    const lastRect = rects[rects.length - 1];
    const seg = segs[lastRect.s];
    if (lastRect.row === rows.length - 1 && lastRect.x1 >= rows[rows.length - 1].x1 - 3 && seg && seg.y1 - lastRect.y1 > 26 && lastRect.s === segs.length - 1) {
      tail = { s: lastRect.s, x0: seg.x0 + 6, y0: lastRect.y1, x1: seg.x1 - 6, y1: seg.y1 - 5 };
    }
  }
  if (tail) rects.push({ ...tail, full: true, row: -1 });
  if (!rects.length) return null;

  // fusion des rangées entières consécutives (un seul cache, plus lisible)
  rects.sort((p, q) => p.s - q.s || p.y0 - q.y0);
  const merged = [];
  for (const r of rects) {
    const p = merged[merged.length - 1];
    if (p && p.s === r.s && p.full && r.full && r.y0 - p.y1 < 6) { p.x0 = Math.min(p.x0, r.x0); p.x1 = Math.max(p.x1, r.x1); p.y1 = Math.max(p.y1, r.y1); continue; }
    merged.push({ ...r });
  }
  const r1 = (v) => Math.round(v * 10) / 10;
  const hidden = ranges.reduce((n, [a, b]) => n + (b - a), 0);
  const visible = Math.max(1, text.length - from);
  return {
    rects: merged.map(({ s, x0, y0, x1, y1 }) => ({ s, x0: r1(x0), y0: r1(y0), x1: r1(x1), y1: r1(y1) })),
    mode,
    prompt: PROMPTS[mode] || PROMPTS.rest,
    // zones raccourcies (titre de section suivant retiré)
    segments: cut ? segs : null,
    share: Math.min(1, hidden / visible),
    // texte caché (approximatif) : pour les tests et la recherche, jamais affiché tel quel
    hidden: ranges.map(([a, b]) => text.slice(a, b).trim()).join(' … '),
    // début visible, pour la lecture à voix haute (« On dit que u est stationnaire lorsque… »)
    lead: ranges.length ? text.slice(from, Math.min(...ranges.map((r) => r[0]))).replace(/[▶►•◦‣▸]/g, '').replace(/\s+/g, ' ').trim().slice(-260) : '',
  };
}

const memo = new WeakMap();
/** Caches d'une carte auto du cours (null si Gemini a rédigé la question ou si l'élève a écrit son recto). */
export function courseMask(card) {
  if (!card?.auto || card.front || card.aiQ || card.ai || !card.lines || !card.part?.segments?.length) return null;
  if (!memo.has(card)) {
    let m = null;
    try { m = maskOf({ ...card, segments: card.part.segments }); } catch (e) { console.warn('cardMask', e); }
    memo.set(card, m);
  }
  return memo.get(card);
}
