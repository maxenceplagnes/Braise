// Le texte complet des fiches de culture générale : chargé à part, dès qu'on entre dans la partie.
import { useEffect, useState } from 'preact/hooks';

let full = null, wait = null;
const load = () => (wait ||= import('../data/cultureFull.js').then((m) => { full = m.CULTURE_FULL; return full; }, () => { wait = null; return {}; }));

/** Les textes, par œuvre : `null` tant qu'ils chargent, vide s'ils n'ont pas pu l'être (la fiche courte suffit alors). */
export function useFull() {
  const [f, setF] = useState(full);
  useEffect(() => { let on = true; if (!f) load().then((x) => on && setF(x)); return () => { on = false; }; }, []);
  return f;
}
