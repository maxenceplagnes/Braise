// Chrono des écrits d'entraînement (synthèse, philo) : il ne compte que le temps passé sur l'épreuve.
// Il part quand on commence à écrire (ou avec le bouton), s'arrête quand on quitte la page ou qu'on
// le met en pause, et se remet à zéro. Le temps déjà passé est rangé dans le brouillon.
import { useEffect, useRef, useState } from 'preact/hooks';

/** Temps déjà passé d'après un brouillon (les anciens ne gardaient que l'heure d'ouverture : on repart de 0). */
export const savedSecs = (draft) => (Number.isFinite(draft?.secs) && draft.secs > 0 ? draft.secs : 0);

export function useEssayTimer(draft) {
  const base = useRef(savedSecs(draft));
  const since = useRef(null);
  const [on, setOn] = useState(false);
  const [, tick] = useState(0);
  const secs = () => Math.round(base.current + (since.current ? (Date.now() - since.current) / 1000 : 0));
  const start = () => { if (since.current) return; since.current = Date.now(); setOn(true); };
  const pause = () => { base.current = secs(); since.current = null; setOn(false); };
  const reset = () => { base.current = 0; since.current = null; setOn(false); tick((n) => n + 1); };
  useEffect(() => { if (!on) return undefined; const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, [on]);
  return { on, secs, start, pause, reset };
}

/**
 * Enregistre le brouillon 400 ms après chaque changement, toutes les 15 s (temps passé) et en quittant
 * la page. write(brouillon), make() → brouillon. Renvoie save() ; save.stop() : épreuve rendue.
 */
export function useDraftSaver(write, make, deps) {
  const cur = useRef(); cur.current = { write, make };
  const st = useRef({ dirty: false, stopped: false }).current;
  const save = useRef(null);
  if (!save.current) {
    save.current = () => { if (!st.stopped) { st.dirty = true; cur.current.write(cur.current.make()); } };
    save.current.stop = () => { st.stopped = true; };
  }
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return undefined; } // simple ouverture : aucun brouillon
    st.dirty = true;
    const t = setTimeout(save.current, 400);
    return () => clearTimeout(t);
  }, deps);
  useEffect(() => {
    const flush = () => { if (st.dirty) save.current(); };
    const t = setInterval(flush, 15_000);
    const hide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', flush);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', flush); flush(); };
  }, []);
  return save.current;
}
