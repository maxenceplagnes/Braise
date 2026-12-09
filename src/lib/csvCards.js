// Import de cartes depuis un tableau : CSV (Excel, Google Sheets, Numbers), export texte d'Anki
// (« Notes en texte brut », .txt séparé par des tabulations), export de Quizlet, ou texte collé.
// Une ligne = une carte : une colonne pour le recto, une pour le verso.

export const MAX_IMPORT = 10000;

/** Texte d'un fichier : UTF-8, sinon Windows-1252 (CSV d'Excel en français). */
export function decodeText(buffer) {
  const bytes = new Uint8Array(buffer);
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { text = new TextDecoder('windows-1252').decode(bytes); }
  return text.replace(/^﻿/, '');
}

const SEP_NAMES = { tab: '\t', comma: ',', semicolon: ';', space: ' ', pipe: '|', colon: ':' };

/** En-têtes d'un export Anki (#separator:tab, #html:true, #deck column:1…), en tête du fichier. */
function ankiHeaders(text) {
  const meta = {};
  let rest = text;
  for (;;) {
    const m = /^#([a-z ]+):(.*)(?:\r?\n|$)/i.exec(rest);
    if (!m) break;
    const k = m[1].trim().toLowerCase(), v = m[2].trim();
    if (k === 'separator') meta.sep = SEP_NAMES[v.toLowerCase()] ?? (v.length === 1 ? v : undefined);
    else if (k === 'html') meta.html = v === 'true';
    else if (k === 'columns') meta.columns = v;
    else if (/ column$/.test(k)) meta[k.replace(/ column$/, '')] = parseInt(v, 10) - 1;
    rest = rest.slice(m[0].length);
    meta.anki = true;
  }
  return { meta, rest };
}

/** Découpe en lignes et cellules (guillemets à la CSV : « "" » pour un guillemet, retours à la ligne permis). */
export function splitRows(text, sep) {
  const rows = [];
  let row = [], cell = '', q = false, i = 0, quoted = false;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i += 2; continue; } q = false; i++; continue; }
      cell += c; i++; continue;
    }
    if (c === '"' && !cell.trim()) { q = true; quoted = true; cell = ''; i++; continue; }
    if (c === sep) { row.push(quoted ? cell : cell); cell = ''; quoted = false; i++; continue; }
    if (c === '\r' || c === '\n') {
      row.push(cell); rows.push(row); row = []; cell = ''; quoted = false;
      i += c === '\r' && text[i + 1] === '\n' ? 2 : 1;
      continue;
    }
    cell += c; i++;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()) && !(r.length === 1 && /^#/.test(r[0])));
}

/** Séparateur le plus probable : celui qui découpe les premières lignes de façon régulière. */
export function guessSep(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#')).slice(0, 30);
  let best = '\t', bestScore = -1;
  for (const sep of ['\t', ';', ',', '|']) {
    const counts = lines.map((l) => splitRows(l, sep)[0]?.length || 1);
    const multi = counts.filter((k) => k > 1).length;
    if (!multi) continue;
    // régulier (même nombre de colonnes) et présent sur presque toutes les lignes
    const mode = counts.sort((a, b) => counts.filter((x) => x === b).length - counts.filter((x) => x === a).length)[0];
    const score = multi / lines.length + counts.filter((k) => k === mode).length / lines.length + (sep === '\t' ? 0.3 : sep === ';' ? 0.1 : 0);
    if (score > bestScore) { best = sep; bestScore = score; }
  }
  return best;
}

const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", laquo: '«', raquo: '»', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ecirc: 'ê', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', times: '×', deg: '°', middot: '·' };
const decodeEntities = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') { const cp = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return cp ? String.fromCodePoint(cp) : m; }
  return ENT[e.toLowerCase()] ?? m;
});

/**
 * Texte d'un champ : HTML d'Anki retiré (sauts de ligne gardés), sons et images signalés,
 * formules MathJax \( \) et \[ \] converties en $ et $$.
 */
export function cleanField(s, html = true) {
  let t = String(s ?? '');
  t = t.replace(/\[sound:[^\]]*\]/g, ' 🔊 ');
  if (html && /<[a-z/!][^>]*>|&[#a-z0-9]+;/i.test(t)) {
    t = t
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<li[^>]*>/gi, '\n• ')
      .replace(/<\/(div|p|li|h\d|tr|ul|ol|blockquote)>/gi, '\n')
      .replace(/<img[^>]*>/gi, ' 🖼️ ')
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<[^>]+>/g, '');
    t = decodeEntities(t);
  }
  t = t
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => `$${m.trim()}$`)
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => `$$${m.trim()}$$`)
    .replace(/[ \t ]+\n/g, '\n').replace(/\n[ \t ]+/g, '\n')
    .replace(/[ \t ]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return t;
}

const CLOZE = /\{\{c\d+::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;
/** Texte à trous d'Anki ({{c1::réponse::indice}}) : recto avec les trous, verso complet. */
export function cloze(text) {
  if (!/\{\{c\d+::/.test(text)) return null;
  return {
    front: text.replace(CLOZE, (_, a, hint) => `[${hint ? hint.trim() : '…'}]`),
    back: text.replace(CLOZE, (_, a) => a),
  };
}

const FRONT_WORDS = /^(front|recto|question|q|terme|term|mot|word|avant|notion|concept|anglais|english|en)$/i;
const BACK_WORDS = /^(back|verso|r[ée]ponse|answer|a|r|d[ée]finition|definition|sens|traduction|translation|arri[èe]re|fran[çc]ais|french|fr|explication)$/i;
const plain = (s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').trim();

/**
 * Analyse un fichier ou un texte collé.
 * @returns {{ rows: string[][], header: string[]|null, fields: number[], front: number, back: number,
 *   deckCol: number|null, html: boolean, anki: boolean, sep: string, cols: number }}
 */
export function parseTable(text) {
  const { meta, rest } = ankiHeaders(String(text || '').replace(/^﻿/, ''));
  const sep = meta.sep ?? guessSep(rest);
  let rows = splitRows(rest, sep);
  const cols = rows.reduce((m, r) => Math.max(m, r.length), 0);
  // colonnes techniques d'Anki (identifiant, type de note, paquet, étiquettes)
  const skip = new Set([meta.guid, meta.notetype, meta.tags, meta.deck].filter((x) => Number.isInteger(x) && x >= 0));
  let header = null;
  if (meta.columns) header = meta.columns.split(sep).map((x) => x.trim());
  else if (rows.length > 1 && rows[0].some((c) => FRONT_WORDS.test(plain(c)) || BACK_WORDS.test(plain(c)))) header = rows.shift().map((x) => x.trim());
  const fields = [...Array(cols).keys()].filter((i) => !skip.has(i) && rows.some((r) => (r[i] || '').trim()));
  let front = fields[0] ?? 0, back = fields[1] ?? fields[0] ?? 0;
  if (header) {
    const f = fields.find((i) => FRONT_WORDS.test(plain(header[i]))), b = fields.find((i) => BACK_WORDS.test(plain(header[i])));
    if (f != null) front = f;
    if (b != null && b !== front) back = b;
    else if (f != null) back = fields.find((i) => i !== front) ?? back;
  }
  return { rows, header, fields, front, back, deckCol: Number.isInteger(meta.deck) ? meta.deck : null, html: meta.html ?? true, anki: !!meta.anki, sep, cols };
}

/** Nom court d'un paquet Anki (« Prépa::Maths::Analyse » → « Analyse »). */
export const deckLabel = (d) => String(d || '').split('::').map((x) => x.trim()).filter(Boolean).pop() || '';

/**
 * Cartes { front, back, deck } d'un tableau analysé, avec les colonnes choisies.
 * Les autres colonnes (champs en plus d'Anki : exemple, remarque…) vont à la fin du verso.
 */
export function buildCards(t, { front = t.front, back = t.back, swap = false, extras = true } = {}) {
  const out = [];
  for (const r of t.rows) {
    let f = cleanField(r[front], t.html), b = cleanField(r[back], t.html);
    const cz = cloze(f);
    if (cz) { b = [cz.back, front !== back ? b : ''].filter(Boolean).join('\n\n'); f = cz.front; }
    else if (extras) {
      const more = t.fields.filter((i) => i !== front && i !== back).map((i) => cleanField(r[i], t.html)).filter(Boolean);
      if (more.length) b = [b, ...more].filter(Boolean).join('\n\n');
    }
    if (front === back && !cz) continue;
    if (swap && !cz) [f, b] = [b, f];
    if (!f || !b) continue;
    out.push({ front: f.slice(0, 4000), back: b.slice(0, 6000), deck: t.deckCol != null ? deckLabel(r[t.deckCol]) : '' });
    if (out.length >= MAX_IMPORT) break;
  }
  return out;
}
