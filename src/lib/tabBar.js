import { useEffect, useRef } from 'preact/hooks';

/**
 * Barre d'onglets plus large que l'écran : l'onglet actif reste visible, et le bord où il reste
 * des onglets s'estompe (au lieu de couper un mot net). `active` : l'onglet choisi.
 */
export function useTabBar(active) {
  const ref = useRef(null);
  const mark = () => {
    const el = ref.current;
    if (!el) return;
    el.classList.toggle('more-l', el.scrollLeft > 4);
    el.classList.toggle('more-r', el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };
  useEffect(() => {
    const el = ref.current, on = el?.querySelector('button.on');
    if (el && on && el.scrollWidth > el.clientWidth) el.scrollLeft = on.offsetLeft - el.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
    mark();
  }, [active]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    el.addEventListener('scroll', mark, { passive: true });
    window.addEventListener('resize', mark);
    document.fonts?.ready?.then(mark);
    return () => { el.removeEventListener('scroll', mark); window.removeEventListener('resize', mark); };
  }, []);
  return ref;
}
