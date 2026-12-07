/** Difficulté : étoiles sur 5 (maths) ou sur 3 (fiches de physique notées ●○○). */
export function Stars({ n, scale = 5, size }) {
  const max = scale || 5;
  if (n == null) return null; // difficulté inconnue : rien plutôt qu’un « — ★ » trompeur
  return (
    <span class="stars" style={size ? { fontSize: size } : null} aria-label={`${n} étoile${n > 1 ? 's' : ''} sur ${max}`}>
      {Array.from({ length: max }, (_, k) => <span class={k < n ? '' : 'off'}>★</span>)}
    </span>
  );
}
