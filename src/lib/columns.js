/** Répartit des blocs (leurs hauteurs) en `n` colonnes : chacun va dans la moins remplie. Renvoie les indices. */
export function share(weights, n) {
  const cols = Array.from({ length: Math.max(1, n) }, () => ({ h: 0, list: [] }));
  weights.forEach((w, i) => {
    const c = cols.reduce((a, b) => (b.h < a.h - 1e-9 ? b : a));
    c.list.push(i); c.h += w;
  });
  return cols.map((c) => c.list);
}

/**
 * Nombre de colonnes pour `n` tuiles, `max` au plus : on accepte des tuiles un peu
 * plus larges si cela évite une dernière ligne presque vide.
 */
export function tileCols(n, max) {
  if (max < 2 || n < 2) return 1;
  if (n <= max) return n;
  let best = max, score = Infinity;
  for (let c = max; c >= 2; c--) {
    const r = n % c, s = (r ? 1 - r / c : 0) + (1 - c / max);
    if (s < score - 1e-9) { best = c; score = s; }
  }
  return best;
}
