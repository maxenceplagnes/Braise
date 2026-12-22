// Dossier de sciences de l'ingénieur de la classe, partagé par lien public pCloud (sans compte).
// L'appli lit la liste des fichiers avec l'API publique de pCloud (CORS ouvert) et télécharge
// chaque PDF nouveau ou modifié sous forme d'archive zip (getpubzip : seule route de
// téléchargement autorisée depuis une page web), qu'elle décompresse elle-même.
// Rien ne passe par un serveur à nous : chaque appareil va chercher les fichiers directement.

/** Lien public du dossier de SI de la classe (MPSI 2026-2027). */
export const SI_LINK_CODE = 'kZvKkRJZNoK0gKIWam4sG3ayWXBJluClAvvy';
export const siLinkUrl = (code = SI_LINK_CODE) => `https://u.pcloud.link/publink/show?code=${encodeURIComponent(code)}`;
const HOSTS = ['https://api.pcloud.com', 'https://eapi.pcloud.com'];

/** Code d'un lien public pCloud collé tel quel (adresse complète ou code seul). */
export function linkCode(input) {
  const t = String(input || '').trim();
  const m = t.match(/[?&]code=([A-Za-z0-9]+)/);
  if (m) return m[1];
  return /^[A-Za-z0-9]{20,64}$/.test(t) ? t : null;
}

async function api(method, params, { as = 'json', signal } = {}) {
  const qs = new URLSearchParams(params).toString();
  let lastErr = null;
  for (const host of HOSTS) {
    try {
      const r = await fetch(`${host}/${method}?${qs}`, { signal, cache: 'no-store' });
      if (!r.ok) throw new Error(`pCloud ${r.status}`);
      if (as === 'json') {
        const j = await r.json();
        // 0 : ok ; 7xxx / 2xxx : mauvais lien ou mauvaise région (on essaie l'autre serveur)
        if (j.result !== 0) { lastErr = Object.assign(new Error(j.error || `pCloud ${j.result}`), { code: j.result }); continue; }
        return j;
      }
      const type = r.headers.get('content-type') || '';
      if (type.includes('json')) { const j = await r.json(); lastErr = Object.assign(new Error(j.error || `pCloud ${j.result}`), { code: j.result }); continue; }
      return await r.arrayBuffer();
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      lastErr = e;
    }
  }
  throw lastErr || new Error('pCloud injoignable');
}

/** Fichiers du dossier partagé, à plat : { fileid, name, folder (1er niveau), path, size, hash, modified }. */
export async function listSiFolder(code = SI_LINK_CODE, opts) {
  const j = await api('showpublink', { code }, opts);
  const root = j.metadata || {};
  const out = [];
  const walk = (node, path) => {
    for (const c of node.contents || []) {
      if (c.isfolder) walk(c, [...path, c.name]);
      else out.push({ fileid: c.fileid, name: c.name, folder: path[0] || null, path: path.join('/'), size: c.size || 0, hash: String(c.hash ?? `${c.size}-${c.modified}`), modified: Date.parse(c.modified) || 0 });
    }
  };
  walk(root, []);
  return { name: root.name || 'Dossier de SI', files: out };
}

/** Télécharge un fichier du lien public (archive zip d'un seul fichier, décompressée ici). */
export async function downloadSiFile(code, fileid, opts) {
  const zip = await api('getpubzip', { code, fileids: String(fileid) }, { ...opts, as: 'buffer' });
  const entries = await unzip(zip);
  const pdf = entries.find((e) => /\.pdf$/i.test(e.name)) || entries[0];
  if (!pdf) throw new Error('archive vide');
  return pdf.data;
}

// ------------------------------------------------------------ zip (lecture seule, sans bibliothèque)
/** Entrées d'une archive zip : [{ name, data: ArrayBuffer }]. Méthodes « stockée » et « deflate ». */
/** Taille maximale d'un fichier décompressé (les PDF de cours font quelques Mo). */
const MAX_UNZIPPED = 150 * 1024 * 1024;
export async function unzip(buffer) {
  const v = new DataView(buffer);
  const u8 = new Uint8Array(buffer);
  // fin du répertoire central (EOCD), en partant de la fin
  let eocd = -1;
  for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i--) {
    if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  const dec = new TextDecoder();
  const out = [];
  const entry = async (method, compSize, local, nameFromCd) => {
    const nameLen = v.getUint16(local + 26, true), extraLen = v.getUint16(local + 28, true);
    const name = nameFromCd ?? dec.decode(u8.subarray(local + 30, local + 30 + nameLen));
    const start = local + 30 + nameLen + extraLen;
    const raw = buffer.slice(start, start + compSize);
    if (method === 0) return { name, data: raw };
    if (method === 8) {
      // lu morceau par morceau, avec un plafond : une archive piégée (« bombe zip ») ne doit pas
      // remplir la mémoire du téléphone
      const reader = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const parts = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_UNZIPPED) { reader.cancel().catch(() => {}); throw new Error('fichier trop gros une fois décompressé'); }
        parts.push(value);
      }
      const data = new Uint8Array(size);
      let off = 0;
      for (const part of parts) { data.set(part, off); off += part.byteLength; }
      return { name, data: data.buffer };
    }
    throw new Error(`compression ${method} non gérée`);
  };
  if (eocd >= 0) {
    let n = v.getUint16(eocd + 10, true);
    let cd = v.getUint32(eocd + 16, true);
    // zip64 : tailles et position dans l'enregistrement zip64
    if (cd === 0xffffffff || n === 0xffff) {
      const loc = eocd - 20;
      if (loc >= 0 && v.getUint32(loc, true) === 0x07064b50) {
        const z = Number(v.getBigUint64(loc + 8, true));
        n = Number(v.getBigUint64(z + 32, true));
        cd = Number(v.getBigUint64(z + 48, true));
      }
    }
    for (let k = 0, p = cd; k < n && v.getUint32(p, true) === 0x02014b50; k++) {
      const method = v.getUint16(p + 10, true);
      let comp = v.getUint32(p + 20, true);
      let local = v.getUint32(p + 42, true);
      const nameLen = v.getUint16(p + 28, true), extraLen = v.getUint16(p + 30, true), commentLen = v.getUint16(p + 32, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nameLen));
      if (comp === 0xffffffff || local === 0xffffffff) {
        // champ « extra » zip64 : taille réelle, taille compressée, position locale
        let e = p + 46 + nameLen;
        const end = e + extraLen;
        while (e + 4 <= end) {
          const id = v.getUint16(e, true), size = v.getUint16(e + 2, true);
          if (id === 0x0001) {
            let q = e + 4;
            if (v.getUint32(p + 24, true) === 0xffffffff) q += 8;
            if (comp === 0xffffffff) { comp = Number(v.getBigUint64(q, true)); q += 8; }
            if (local === 0xffffffff) local = Number(v.getBigUint64(q, true));
          }
          e += 4 + size;
        }
      }
      if (!name.endsWith('/')) out.push(await entry(method, comp, local, name));
      p += 46 + nameLen + extraLen + commentLen;
    }
    return out;
  }
  // pas de répertoire central lisible : en-têtes locaux à la suite
  for (let p = 0; p + 30 <= buffer.byteLength && v.getUint32(p, true) === 0x04034b50;) {
    const method = v.getUint16(p + 8, true), comp = v.getUint32(p + 18, true);
    const nameLen = v.getUint16(p + 26, true), extraLen = v.getUint16(p + 28, true);
    const e = await entry(method, comp, p);
    if (!e.name.endsWith('/')) out.push(e);
    p += 30 + nameLen + extraLen + comp;
  }
  return out;
}

// ------------------------------------------------------------ classement des fichiers
const fold = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const CORR_RE = /^(corrig[eé]s?|correction|solutions?)$/iu;
const SUJET_RE = /^(sujet|[eé]nonc[eé])$/iu;
export const isCorrigeName = (name) => (String(name).match(/\p{L}+/gu) || []).some((w) => CORR_RE.test(w));
/** Retire le premier mot entier reconnu, avec ses tirets et parenthèses (« - corrigé », « (sujet) »). */
function cutWord(name, re) {
  let done = false;
  return name.replace(/([\s_–-]*\(?)(\p{L}+)(\)?)/gu, (m, _, w) => (!done && re.test(w) ? ((done = true), ' ') : m));
}
/** Nom du sujet sans « - corrigé » ni « - sujet » : « Robot Spirit-corrigé.pdf » → « Robot Spirit ». */
export function baseTitle(name) {
  return cutWord(cutWord(String(name).replace(/\.pdf$/i, ''), CORR_RE), SUJET_RE).replace(/[\s_–-]+$/, '').replace(/^[\s_–-]+/, '').replace(/\s{2,}/g, ' ').trim();
}
export const groupKey = (name) => fold(baseTitle(name)).replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Regroupe les PDF par chapitre (dossier de 1er niveau) puis par sujet (sujet + corrigé).
 * `known` : numéros déjà attribués { [chapitre]: { [clé]: k } }, gardés d'une synchro à l'autre.
 * Les nouveaux sujets prennent les numéros suivants, dans l'ordre d'arrivée sur pCloud
 * (identifiant de fichier croissant) : le même numéro sur tous les appareils.
 */
export function groupSiFiles(files, known = {}) {
  const pdfs = files.filter((f) => /\.pdf$/i.test(f.name));
  const chapters = new Map();
  for (const f of pdfs) {
    const ch = (f.folder || 'Divers').trim();
    if (!chapters.has(ch)) chapters.set(ch, new Map());
    const groups = chapters.get(ch);
    const key = groupKey(f.name) || fold(f.name);
    if (!groups.has(key)) groups.set(key, { key, chapter: ch, sujets: [], corriges: [], first: Infinity });
    const g = groups.get(key);
    (isCorrigeName(f.name) ? g.corriges : g.sujets).push(f);
    g.first = Math.min(g.first, Number(f.fileid) || 0);
  }
  const numbers = {};
  const out = [];
  for (const [ch, groups] of chapters) {
    const map = { ...(known[ch] || {}) };
    let next = Math.max(0, ...Object.values(map)) + 1;
    const list = [...groups.values()].sort((a, b) => a.first - b.first || a.key.localeCompare(b.key));
    for (const g of list) {
      if (!map[g.key]) map[g.key] = next++;
      g.k = map[g.key];
      const ref = g.sujets[0] || g.corriges[0];
      g.title = baseTitle(ref.name) || ref.name.replace(/\.pdf$/i, '');
      out.push(g);
    }
    numbers[ch] = map;
  }
  return { groups: out, numbers };
}
