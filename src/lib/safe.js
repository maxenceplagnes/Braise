// Garde-fous pour les adresses venues de l'extérieur (adresse de la page, Firestore, fichiers
// téléchargés) : un lien « javascript: » glissé dans un paramètre ou une fiche de classe
// s'exécuterait dans l'appli (clé Gemini, compte Google…). On n'accepte que ce qui est attendu.

/** Lien interne de l'appli (« #/… »), sinon `fallback`. */
export function safeBack(v, fallback) {
  return typeof v === 'string' && /^#\/[^\s<>"'`\\]*$/.test(v) && v.length <= 600 ? v : fallback;
}

/** Lien web http(s) ou lien interne « #/… » ; sinon `fallback` (par défaut : pas de lien). */
export function safeHref(v, fallback = undefined) {
  if (typeof v !== 'string') return fallback;
  const s = v.trim();
  if (/^#\//.test(s)) return safeBack(s, fallback);
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : fallback;
  } catch { return fallback; }
}

/** Image : https, data:image/… (photo importée) ou blob: ; sinon `fallback`. */
export function safeImg(v, fallback = undefined) {
  if (typeof v !== 'string' || !v) return fallback;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(v.slice(0, 200_000))) return v;
  if (/^blob:/.test(v)) return v;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' ? u.href : fallback;
  } catch { return fallback; }
}
