// Entraînement au tableau périodique : questions générées (QCM à 4 choix) qui
// reviennent plus souvent sur les éléments pas encore maîtrisés.
import { ELEMENTS, FAMILIES, FAMILY, BY_Z, electronConfig, scopeOf } from '../data/elements.js';
import { shuffle } from './gammes.js';

export const ELEMENT_MODES = [
  { id: 'nom', name: 'Symbole → nom', icon: 'Fe', desc: 'Quel élément se cache derrière le symbole ?' },
  { id: 'sym', name: 'Nom → symbole', icon: '?', desc: 'Retrouver le symbole à partir du nom' },
  { id: 'z', name: 'Numéro atomique', icon: 'Z', desc: 'Quel élément pour ce Z ?' },
  { id: 'fam', name: 'Familles', icon: '🎨', desc: 'Alcalins, halogènes, gaz nobles…' },
  { id: 'conf', name: 'Configuration', icon: '1s²', desc: 'Configuration électronique (Z ≤ 36)' },
  { id: 'pos', name: 'Placer dans le tableau', icon: '📍', desc: 'Touche la bonne case' },
];
export const modeName = (id) => ELEMENT_MODES.find((m) => m.id === id)?.name || 'Tableau périodique';

/** Maîtrise d'un élément : 3 bonnes réponses d'affilée. */
export const MASTER_STREAK = 3;
export const isMastered = (m) => (m?.s || 0) >= MASTER_STREAK;

/** Tirage pondéré : les éléments pas encore maîtrisés sortent bien plus souvent. */
export function pickElements(list, mastery = {}, n = 1, avoid = new Set()) {
  const pool = list.filter((e) => !avoid.has(e.sym));
  const w = pool.map((e) => { const m = mastery[e.sym]; return isMastered(m) ? 1 : m?.n ? 5 : 4; });
  const out = [];
  for (let k = 0; k < n && pool.length; k++) {
    let r = Math.random() * w.reduce((a, x) => a + x, 0), i = 0;
    while (i < pool.length - 1 && (r -= w[i]) > 0) i++;
    out.push(pool[i]); pool.splice(i, 1); w.splice(i, 1);
  }
  return out;
}

const near = (e, list, f) => shuffle(list.filter((x) => x !== e)).sort((a, b) => f(a) - f(b));
/** 3 distracteurs proches (voisins dans le tableau, symboles qui se ressemblent). */
function distract(e, list, key) {
  const look = (x) => (x.sym[0] === e.sym[0] ? 0 : 1) + (x.name[0] === e.name[0] ? 0 : 1) + Math.min(3, Math.abs(x.z - e.z) / 4);
  const seen = new Set([key(e)]), out = [];
  for (const x of near(e, list.length >= 8 ? list : ELEMENTS, look)) {
    const k = key(x);
    if (seen.has(k)) continue;
    seen.add(k); out.push(k);
    if (out.length === 3) break;
  }
  return out;
}

/** Une question { q, a, choices, x, el } pour un mode donné. */
export function elementQuestion(mode, e, list) {
  const cf = (x) => electronConfig(x.z);
  if (mode === 'nom') return { q: `Quel élément a pour symbole «\u00a0${e.sym}\u00a0» ?`, a: e.name, w: distract(e, list, (x) => x.name), x: `${e.sym} : ${e.name} (Z = ${e.z})` };
  if (mode === 'sym') return { q: `Symbole de l’élément «\u00a0${e.name}\u00a0» ?`, a: e.sym, w: distract(e, list, (x) => x.sym), x: `${e.name} : ${e.sym} (Z = ${e.z})` };
  if (mode === 'z') {
    const lab = (x) => `${x.sym} (${x.name.toLowerCase()})`;
    const w = [e.z - 1, e.z + 1, e.z - 2, e.z + 2, e.z + 8, e.z - 8].map((z) => BY_Z[z]).filter(Boolean).map(lab);
    return { q: `Quel élément a pour numéro atomique Z = ${e.z} ?`, a: lab(e), w: shuffle(w).slice(0, 3), x: `Z = ${e.z} : ${e.name}, période ${e.period}, colonne ${e.group}` };
  }
  if (mode === 'fam') {
    const fams = FAMILIES.filter((f) => f.id !== e.fam && list.some((x) => x.fam === f.id));
    const pool = fams.length >= 3 ? fams : FAMILIES.filter((f) => f.id !== e.fam);
    return { q: `À quelle famille appartient «\u00a0${e.name}\u00a0» (${e.sym}) ?`, a: FAMILY[e.fam].name, w: shuffle(pool).slice(0, 3).map((f) => f.name), x: `${e.name} : ${FAMILY[e.fam].name.toLowerCase()} (colonne ${e.group})` };
  }
  if (mode === 'conf') {
    const c = cf(e);
    const wrong = new Set();
    for (const d of shuffle([-1, 1, -2, 2])) { const o = BY_Z[e.z + d]; if (o && o.z <= 36) wrong.add(cf(o).full); }
    if (c.klech) wrong.add(c.klech.replace(/^\[(\w+)\] /, (_, g) => `${electronConfig(ELEMENTS.find((x) => x.sym === g).z).full} `));
    return { q: `Configuration électronique de «\u00a0${e.name}\u00a0» (Z = ${e.z}) dans l’état fondamental ?`, a: c.full, w: [...wrong].filter((x) => x !== c.full), x: `${e.sym} : ${c.short}${c.exception ? ' (exception à la règle de Klechkowski)' : ''}${c.valence != null ? ` · ${c.valence} électron${c.valence > 1 ? 's' : ''} de valence` : ''}` };
  }
  return null;
}

/** Flux de questions pour une série (src « e:mode:portée »). */
export function elementStream(mode, scopeId, mastery = {}) {
  let list = ELEMENTS.filter(scopeOf(scopeId).test);
  if (mode === 'conf') list = list.filter((e) => e.z <= 36);
  const recent = [];
  return () => {
    for (let tries = 0; tries < 30; tries++) {
      const [e] = pickElements(list, mastery, 1, new Set(recent));
      if (!e) return null;
      const raw = elementQuestion(mode, e, list);
      if (!raw) return null;
      const seen = new Set([raw.a]);
      const wrong = raw.w.filter((x) => x && !seen.has(x) && seen.add(x)).slice(0, 3);
      if (wrong.length < 3) continue;
      recent.push(e.sym); if (recent.length > Math.min(6, list.length - 4)) recent.shift();
      return { q: raw.q, a: raw.a, x: raw.x, el: e.sym, choices: shuffle([raw.a, ...wrong]) };
    }
    return null;
  };
}

/** Bilan d'une portée : { total, mastered, seen }. */
export function masteryOf(scopeId, mastery = {}) {
  const list = ELEMENTS.filter(scopeOf(scopeId).test);
  return { total: list.length, mastered: list.filter((e) => isMastered(mastery[e.sym])).length, seen: list.filter((e) => mastery[e.sym]?.n).length };
}
