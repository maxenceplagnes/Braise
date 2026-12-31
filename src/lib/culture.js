// Culture générale : suivi des œuvres apprises et fabrication des questions (fonctions pures).
// Une œuvre apprise : { id, at, ivl (jours), due (ms), n, ok, last } ; elle revient d'autant plus tard qu'elle est sue.
const DAY = 864e5;

export const learnedCulture = (kv) => (kv.culture || []).filter((x) => !x.deleted);
export const dueCulture = (kv, now = Date.now()) => learnedCulture(kv).filter((x) => (x.due || 0) <= now);
/** Bien retenue : on l'a sue après une semaine ou plus. */
export const isSolid = (x) => !!x && (x.ivl || 0) >= 13;

export const newCulture = (id, now = Date.now()) => ({ id, at: now, ivl: 0, due: now, n: 0, ok: 0 });
/** Réponse à une question sur l'œuvre. Juste : l'écart grandit, une seule fois par échéance. Faux : elle revient demain. */
export function gradeCulture(x, good, now = Date.now()) {
  const y = { ...x, n: (x.n || 0) + 1, ok: (x.ok || 0) + (good ? 1 : 0), last: now };
  if (!good) y.ivl = 1;
  else if ((x.due || 0) <= now) y.ivl = Math.min(120, x.ivl ? Math.round(x.ivl * 2.5) : 2);
  else return y;
  y.due = now + y.ivl * DAY - 3 * 36e5;
  return y;
}

// ------------------------------------------------------------ genres
export const KINDS = [['idees', 'Idées'], ['recit', 'Récits'], ['theatre', 'Théâtre et poésie'], ['ecran', 'Films et séries'], ['art', 'Art et musique']];
export function kindOf(w) {
  const g = w.g.toLowerCase();
  if (/film|série/.test(g)) return 'ecran';
  if (/peinture|sculpture|estampe|\bdessin\b|art urbain|musique|chanson/.test(g)) return 'art';
  if (/roman|nouvelle|récit|conte|témoignage/.test(g) && !/^récit, essai/.test(g)) return 'recit';
  if (/théâtre|tragédie|poésie|poème|fable/.test(g)) return 'theatre';
  return 'idees';
}
export function authorAsk(w) {
  const k = kindOf(w);
  if (k === 'ecran') return 'Qui a réalisé';
  if (/peinture/i.test(w.g)) return 'Qui a peint';
  if (/chanson/i.test(w.g)) return 'Qui a chanté';
  if (/musique/i.test(w.g)) return 'Qui a composé';
  return k === 'art' ? 'Qui a créé' : 'Qui a écrit';
}
export const author = (w) => w.a.replace(/\s*\(.*$/, '');
export const quoted = (w) => (/^«/.test(w.t) ? w.t : `«\u00a0${w.t}\u00a0»`);

// ------------------------------------------------------------ époques
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
export function era(y) {
  if (y >= 1900) return `Années ${Math.floor(y / 10) * 10}`;
  const c = Math.ceil(Math.abs(y) / 100);
  return `${ROMAN[c]}${c === 1 ? 'er' : 'e'} siècle${y < 0 ? ' av. J.-C.' : ''}`;
}
/** Époque sans ambiguïté : ni œuvre étalée sur deux périodes, ni date incertaine près d'un changement de siècle. */
export function clearEra(w) {
  if (/\(/.test(w.d)) return false;
  if (/^v\./.test(w.d) && era(w.y - 6) !== era(w.y + 6)) return false;
  const m = w.d.match(/^(\d{4})-(\d{4})$/);
  return !m || era(+m[1]) === era(+m[2]);
}

// ------------------------------------------------------------ textes sans la réponse dedans
export const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').toLowerCase();
const COMMON = new Set(['dans', 'avec', 'pour', 'sans', 'entre', 'peut', 'elles', 'nouveau', 'autre', 'aussi']);
/** Cache dans un texte le nom de l'auteur et les mots du titre. */
export function hide(text, w) {
  const bad = new Set(norm(`${w.t} ${w.a}`).split(/[^a-z0-9]+/).filter((x) => x.length >= 4 && !COMMON.has(x)));
  const hit = (x) => { const n = norm(x); return bad.has(n) || bad.has(n.replace(/s$/, '')) || bad.has(`${n}s`); };
  return text.replace(/[\p{L}\p{N}]+/gu, (x) => (hit(x) ? '…' : x)).replace(/…(?:[\s’'-]+…)+/g, '…');
}

// ------------------------------------------------------------ questions
const pickN = (list, n, rng) => { const a = [...list], out = []; while (a.length && out.length < n) out.push(a.splice(Math.floor(rng() * a.length), 1)[0]); return out; };
export const shuffle = (list, rng = Math.random) => pickN(list, list.length, rng);
const surname = (w) => norm(author(w)).split(/[^a-z]+/).filter((x) => x.length > 3);
const sameHand = (a, b) => surname(a).some((x) => surname(b).includes(x));
const near = (list, w, n) => [...list].sort((a, b) => Math.abs(a.y - w.y) - Math.abs(b.y - w.y)).slice(0, n);

/** Toutes les questions possibles sur une œuvre : { key, id, kind, q, text?, good, opts }. */
export function questionsOn(w, all, { quiz = {}, cits = [], rng = Math.random } = {}) {
  const others = all.filter((x) => x.id !== w.id && !sameHand(x, w));
  const k = kindOf(w), alike = others.filter((x) => kindOf(x) === k && authorAsk(x) === authorAsk(w));
  const out = [];
  const add = (kind, i, q, good, wrong, text) => { const o = [...new Set(wrong)].filter((x) => x !== good).slice(0, 3); if (o.length === 3) out.push({ key: `${w.id}/${kind}/${i}`, id: w.id, kind, q, text, good, opts: shuffle([good, ...o], rng) }); };
  const names = [...new Set(near(alike.length >= 6 ? alike : others, w, 14).map(author))].filter((x) => x !== author(w));
  add('auteur', 0, `${authorAsk(w)} ${quoted(w)}\u00a0?`, author(w), pickN(names, 3, rng));
  if (clearEra(w)) {
    const eras = [...new Set(near(others, w, others.length).map((x) => era(x.y)))].filter((x) => x !== era(w.y)).slice(0, 6);
    add('epoque', 0, `De quand date ${quoted(w)}\u00a0?`, era(w.y), pickN(eras, 3, rng));
  }
  // un voisin de thème et deux du même genre : il faut vraiment connaître l'œuvre
  const titles = (theme) => { const t = theme ? pickN(others.filter((x) => x.th === w.th), 1, rng) : []; return [...t, ...pickN(near((alike.length >= 6 ? alike : others).filter((x) => !t.includes(x)), w, 16), 4, rng)].map((x) => x.t); };
  add('oeuvre', 0, 'De quelle œuvre s’agit-il\u00a0?', w.t, titles(true), hide(w.u || w.o, w));
  if (!w.u) {
    add('scene', 0, 'Dans quelle œuvre trouve-t-on ceci\u00a0?', w.t, titles(true), hide(w.c, w));
    add('idee', 0, 'Quelle œuvre défend ou illustre cette idée\u00a0?', w.t, titles(false), hide(w.i, w));
  }
  // l'inverse : reconnaître la phrase, l'idée ou le passage de l'œuvre parmi ceux d'autres œuvres
  const pickLine = (kind, i, q, get) => {
    const pool = others.filter((x) => x.th !== w.th && !!x.u === !!w.u && hide(get(x), x) === get(x));
    if (hide(get(w), w) !== get(w)) return; // un nom masqué trahirait la bonne réponse
    add(kind, i, q, get(w), pickN(near(pool.filter((x) => kindOf(x) === k).length >= 6 ? pool.filter((x) => kindOf(x) === k) : pool, w, 14), 3, rng).map(get));
  };
  if (w.u) pickLine('resume', 0, `Quelle phrase résume ${quoted(w)}\u00a0?`, (x) => x.u);
  else {
    pickLine('resume', 0, `Quelle idée retenir de ${quoted(w)}\u00a0?`, (x) => x.i);
    pickLine('resume', 1, `Quel passage vient de ${quoted(w)}\u00a0?`, (x) => x.c);
  }
  (quiz[w.id] || []).forEach(([q, good, ...wrong], i) => add('contenu', i, q, good, wrong));
  cits.forEach(([id, , c], i) => { if (id === w.id) add('citation', i, 'De qui est cette citation\u00a0?', author(w), pickN(names, 3, rng), c); });
  return out;
}

const WEIGHT = { contenu: 5, auteur: 4, scene: 3, oeuvre: 3, citation: 3, idee: 2, epoque: 1, resume: 1 };
/** Sur une seule œuvre, ces questions donneraient la réponse : on ne garde que les autres. */
const GUESS = ['oeuvre', 'scene', 'idee'];
/**
 * Une série de `n` questions sur les œuvres `ids`. Les œuvres à revoir passent d'abord ;
 * chacune a une question avant qu'une autre en ait deux, avec des types variés.
 */
export function makeQuiz(ids, all, { n = 10, items = [], now = Date.now(), quiz, cits, rng = Math.random } = {}) {
  const st = new Map(items.map((x) => [x.id, x]));
  const works = shuffle(all.filter((w) => ids.includes(w.id)), rng)
    .sort((a, b) => ((st.get(a.id)?.due ?? 0) > now) - ((st.get(b.id)?.due ?? 0) > now) || (st.get(a.id)?.last || 0) - (st.get(b.id)?.last || 0));
  const pools = works.map((w) => questionsOn(w, all, { quiz, cits, rng }).filter((q) => works.length > 1 || !GUESS.includes(q.kind)));
  const out = [], used = {};
  while (out.length < n && pools.some((p) => p.length)) {
    for (const p of pools) {
      if (!p.length || out.length >= n) continue;
      const w = p.map((q) => WEIGHT[q.kind] / (1 + (used[q.kind] || 0)));
      let r = rng() * w.reduce((a, b) => a + b, 0), i = 0;
      while (i < p.length - 1 && (r -= w[i]) > 0) i++;
      const [q] = p.splice(i, 1);
      used[q.kind] = (used[q.kind] || 0) + 1; out.push(q);
    }
  }
  return out;
}

// ------------------------------------------------------------ carte des thèmes
export const tagsOf = (w) => w.s.split(/, (?![^«]*»)/);
/**
 * Relie les œuvres aux sujets de la carte : par les mots de « Sert pour » et les ajouts à la main.
 * Dans chaque sujet, les plus parlantes d'abord : celles du même grand thème, détaillées, dont c'est le premier mot.
 */
export function linkSubjects(works, subjects) {
  const of = new Map(works.map((w) => [w.id, []]));
  const list = subjects.map(([id, th, name, ask, words, extra]) => {
    const ks = new Set(words.split(', ')), ex = new Set((extra || '').split(', '));
    const hits = works.map((w) => {
      const at = tagsOf(w).findIndex((t) => ks.has(t.toLowerCase()));
      if (at < 0 && !ex.has(w.id)) return null;
      return { w, score: (at < 0 ? 1.5 : at * 0.6) + (ex.has(w.id) ? -0.8 : 0) + (w.th === th ? -2 : 0) + (w.u ? -0.7 : 0) + (w.x ? 10 : 0) };
    }).filter(Boolean).sort((a, b) => a.score - b.score);
    const s = { id, th, name, ask, works: hits.map((h) => h.w) };
    s.works.forEach((w) => of.get(w.id).push(s));
    return s;
  });
  return { subjects: list, of };
}
/** L'arbre de la carte : thèmes → sujets → œuvres. `more` : sujets dont on montre toutes les œuvres ; `oneSide` : tout à droite (téléphone) ; `must` : l'œuvre d'où l'on vient, toujours visible. */
export function cultureTree(themes, { subjects, of }, { keep = () => true, more = new Set(), max = 10, oneSide = false, must = null } = {}) {
  const root = { id: 'root', kind: 'root', label: 'Culture générale', children: [] };
  root.children = themes.map(([name], i) => {
    const kids = subjects.filter((s) => s.th === i + 1).map((s) => {
      const works = s.works.filter((w) => w.id === must || keep(w)), shown = more.has(s.id) || works.length <= max + 2 ? works : works.filter((w, k) => k < max || w.id === must);
      const children = shown.map((w) => {
        const also = of.get(w.id).filter((x) => x !== s).map((x) => x.name);
        const two = also.length > 1 && (also[0] + also[1]).length <= 32 ? 2 : 1; // des noms entiers, jamais coupés
        return { id: `${s.id}/${w.id}`, kind: 'work', label: w.t, work: w, subject: s, subs: [author(w), ...(also.length ? [`aussi : ${also.slice(0, two).join(', ')}${also.length > two ? ` +${also.length - two}` : ''}`] : [])], children: [] };
      });
      if (shown.length < works.length) children.push({ id: `${s.id}/+`, kind: 'more', label: `${works.length - shown.length} autres œuvres`, subject: s, children: [] });
      return { id: `s:${s.id}`, kind: 'head', label: s.name, subject: s, count: works.length, children };
    }).filter((s) => s.children.length);
    return { id: `t:${i + 1}`, kind: 'head', label: name, count: kids.length, children: kids, color: THEME_COLORS[i], side: oneSide || i < themes.length / 2 ? 1 : -1 };
  }).filter((t) => t.children.length);
  return root;
}
export const THEME_COLORS = ['#b4532a', '#2b6cb0', '#23785a', '#8a6414', '#6a4fc0', '#b03a62', '#0f7482', '#a8481f', '#54606f', '#a83a8f', '#3f6f2a', '#3a5bc7'];
