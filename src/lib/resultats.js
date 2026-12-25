// « Mes résultats » : synthèse des notes par matière (fonctions pures, testées).
const mean = (l) => { const w = l.reduce((a, g) => a + (g.coef || 1), 0); return w ? l.reduce((a, g) => a + g.v20 * (g.coef || 1), 0) / w : null; };

/** Évolution d'une série de notes triées : les dernières (3 au plus) comparées aux 3 d'avant. null s'il y en a trop peu. */
function move(l) {
  if (l.length < 2) return null;
  const k = Math.min(3, Math.floor(l.length / 2));
  return mean(l.slice(-k)) - mean(l.slice(0, -k).slice(-3));
}
/** DS et colles sont comparés à part, car on n'y a pas les mêmes notes : passer d'un DS à une colle n'est pas un progrès. */
export function trend(list) {
  const parts = [list.filter((g) => g.kind === 'colle'), list.filter((g) => g.kind !== 'colle')].map((l) => [move(l), l.length]).filter((x) => x[0] != null);
  const n = parts.reduce((a, x) => a + x[1], 0);
  return n ? parts.reduce((a, x) => a + x[0] * x[1], 0) / n : null;
}
/** Moyenne de la classe sur 20 (Pronote la donne sur le barème de la note ; saisie à la main, elle est déjà sur 20). */
export const class20 = (g) => (g.classAvg == null ? null : g.pn && g.classAvg === g.pn.a && g.outOf > 0 ? (g.classAvg / g.outOf) * 20 : g.classAvg);
export const way = (t) => (t == null ? '' : t >= 0.75 ? 'up' : t <= -0.75 ? 'down' : 'flat');

/** Une ligne par matière notée. `all` : notes sur 20 triées par date ; `ec` : bilan e-colle [{ subject, avg, cls, rank }]. */
export function bySubject(subjects, all, ec = []) {
  return subjects.map((x) => {
    const list = all.filter((g) => g.subject === x.id), e = ec.find((r) => r.subject === x.id) || null;
    const ds = list.filter((g) => g.kind !== 'colle'), colles = list.filter((g) => g.kind === 'colle');
    const same = ds.filter((g) => class20(g) != null);
    const t = trend(list), ranked = [...ds].reverse().find((g) => g.rank);
    return {
      ...x, list, avg: mean(list), ds: mean(ds), colles: mean(colles), nDs: ds.length, nColles: colles.length, trend: t, way: way(t),
      gap: same.length ? mean(same) - mean(same.map((g) => ({ v20: class20(g), coef: g.coef }))) : null, // écart à la classe, sur les mêmes DS
      rank: ranked ? { r: ranked.rank, of: ranked.of || null } : null, ec: e,
    };
  }).filter((x) => x.list.length || x.ec);
}
