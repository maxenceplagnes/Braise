// Choix des exercices de la séance du jour (fonction pure : tout arrive en argument).
// Deux façons de mélanger les chapitres (Réglages → Révisions) :
//   'varied' (par défaut) : on tourne sur tous les chapitres. DS qui approche : la moitié de la journée au plus ;
//                            chapitre à rattraper après une mauvaise note : un tiers au plus.
//   'recent' : DS et rattrapages d'abord, sans limite, puis surtout les deux derniers chapitres.
// Dans les deux cas, les révisions prennent au plus la moitié de la journée tant qu'il reste du nouveau.

/**
 * @param {{ id, ch, diff, order }[]} list exercices possibles (ceux d'aujourd'hui déjà retirés)
 * @param {number} count combien en choisir
 * @param {object} o
 *   srs      Map id → état de révision ; today : jour
 *   boost    Map chapitre → { w, kind: 'prep'|'rescue', until }
 *   active   (chapitre) → au programme ?
 *   planned  { id, ch }[] déjà faits ou prévus aujourd'hui
 *   used     Map chapitre → nombre d'exercices faits ces deux dernières semaines
 *   recent   chapitres, du plus récent au plus ancien
 *   mode, bySheet (ordre de la fiche), eve (veille de DS)
 */
export function pickExercises(list, count, { srs, today, boost = new Map(), active = () => true, planned = [], used = new Map(), recent = [], mode = 'varied', bySheet = false, eve = false }) {
  if (count <= 0) return [];
  const varied = mode !== 'recent';
  const st = (e) => srs.get(e.id), diff = (e) => e.diff || 3;
  const w = (e) => boost.get(e.ch)?.w || 0, prep = (e) => boost.get(e.ch)?.kind === 'prep';
  const byDiff = (a, b) => (bySheet ? 0 : diff(a) - diff(b)) || a.order - b.order;

  // --- révisions arrivées à échéance : pas réussies d'abord, puis les plus en retard
  const due = list.filter((e) => st(e)?.due <= today)
    .sort((a, b) => (st(a).lastRating >= 2) - (st(b).lastRating >= 2) || st(a).due.localeCompare(st(b).due) || diff(a) - diff(b));
  // --- chapitres mis en avant : ce qui est mal su revient en avance (et, avant un DS, ce qui reviendrait avant lui)
  const early = list.filter((e) => { const s = st(e); return w(e) && s && s.due > today && s.last !== today && (s.lastRating == null || s.lastRating < 3 || s.lapses || (prep(e) && s.due <= boost.get(e.ch).until)); })
    .sort((a, b) => w(b) - w(a) || (st(a).lastRating ?? 0) - (st(b).lastRating ?? 0) || (st(b).lapses || 0) - (st(a).lapses || 0));
  // --- nouveaux ; la veille d'un DS, rien de nouveau et difficile dans ses chapitres
  const fresh = list.filter((e) => !st(e) && (active(e.ch) || w(e)) && !(eve && prep(e) && diff(e) > 3)).sort(byDiff);

  const out = [], taken = new Set();
  const today_ = new Map(); // chapitre → combien aujourd'hui
  const bump = (ch) => today_.set(ch, (today_.get(ch) || 0) + 1);
  planned.forEach((x) => bump(x.ch));
  const add = (e) => { if (out.length < count && !taken.has(e.id)) { taken.add(e.id); out.push(e); bump(e.ch); return true; } return false; };
  /** Prend jusqu'à n exercices, à chaque fois dans le chapitre le moins vu aujourd'hui ; à égalité : raté d'abord, puis le moins vu ces deux semaines. */
  const rotate = (pool, n, rank = () => 0) => {
    for (let k = 0; k < n && out.length < count; k++) {
      let best = null, key = null;
      for (const e of pool) {
        if (taken.has(e.id)) continue;
        const x = [rank(e), today_.get(e.ch) || 0, st(e)?.lastRating >= 2 ? 1 : 0, used.get(e.ch) || 0];
        const d = key ? x[0] - key[0] || x[1] - key[1] || x[2] - key[2] || x[3] - key[3] : -1;
        if (d < 0) { best = e; key = x; }
      }
      if (!best) return;
      add(best);
    }
  };

  const total = planned.length + count, half = Math.ceil(total / 2);
  const isReview = (id) => { const s = srs.get(id); return s && s.first !== today; };
  const prepping = list.some(prep);

  if (boost.size) {
    const pool = [...due.filter(w), ...early.slice(0, prepping ? count : Math.max(1, Math.floor(count / 2)))];
    if (varied) {
      const max = (prepping ? half : Math.max(1, Math.floor(total / 3))) - planned.filter((x) => boost.has(x.ch)).length;
      // à revoir d'abord, mais jamais que ça s'il y a aussi du nouveau dans ces chapitres
      const news = fresh.filter(w);
      rotate(pool, news.length ? Math.ceil(max / 2) : max, (e) => -w(e));
      rotate(news, max - out.length, (e) => -w(e));
      rotate(pool, max - out.length, (e) => -w(e));
    } else {
      pool.sort((a, b) => w(b) - w(a)).forEach(add);
    }
  }
  const room = () => half - planned.filter((x) => isReview(x.id)).length - out.filter((e) => isReview(e.id)).length;
  const others = due.filter((e) => !w(e));
  if (varied) {
    rotate(others, room());
    rotate(fresh.filter((e) => !w(e)), count);
    rotate(others, count);
    rotate([...due, ...early, ...fresh], count); // plus rien ailleurs : les chapitres mis en avant complètent
  } else {
    others.slice(0, Math.max(0, room())).forEach(add);
    rotate(fresh.filter((e) => w(e) >= 4), count);
    rotate(fresh.filter(w), count);
    // deux exercices des derniers chapitres pour un des autres
    const last = new Set(recent.filter((ch) => fresh.some((e) => e.ch === ch && !w(e))).slice(0, 2));
    const a = fresh.filter((e) => !w(e) && last.has(e.ch)), b = fresh.filter((e) => !w(e) && !last.has(e.ch));
    let olds = planned.filter((x) => !isReview(x.id) && !last.has(x.ch)).length, news = planned.filter((x) => !isReview(x.id) && last.has(x.ch)).length;
    while (out.length < count && (a.some((e) => !taken.has(e.id)) || b.some((e) => !taken.has(e.id)))) {
      const n = out.length;
      if (news >= 2 * (olds + 1)) { rotate(b, 1); olds++; } else { rotate(a, 1); news++; }
      if (out.length === n) rotate([...a, ...b], 1);
    }
    others.forEach(add); early.forEach(add);
  }
  return out.map((e) => e.id);
}
