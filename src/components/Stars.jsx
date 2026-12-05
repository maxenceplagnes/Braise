export function Stars({ n, size }) {
  if (n == null) return <span class="faint tiny">— ★</span>;
  return (
    <span class="stars" style={size ? { fontSize: size } : null} aria-label={`${n} étoile${n > 1 ? 's' : ''} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => <span class={i <= n ? '' : 'off'}>★</span>)}
    </span>
  );
}
