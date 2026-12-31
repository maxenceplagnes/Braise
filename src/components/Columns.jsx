// Colonnes de hauteurs équilibrées (ordinateur) : chaque bloc va dans la colonne
// la moins remplie, donc sans trou entre deux blocs. Une seule colonne sur téléphone.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { toChildArray } from 'preact';
import { share, tileCols } from '../lib/columns.js';

/** `weights` : hauteur approximative de chaque bloc ; `min` : largeur minimale d'une colonne. */
export function Columns({ children, weights, min = 440, gap = 14 }) {
  const ref = useRef(null);
  const items = toChildArray(children);
  const count = (w) => (window.innerWidth < 920 ? 1 : Math.max(1, Math.min(4, items.length, Math.floor((w + gap) / (min + gap)))));
  const [n, setN] = useState(() => count(Math.min(window.innerWidth - 330, 1700)));
  useEffect(() => {
    const on = () => ref.current && setN(count(ref.current.clientWidth));
    on();
    const ro = new ResizeObserver(on); ro.observe(ref.current);
    return () => ro.disconnect();
  }, [items.length, min]);
  return (
    <div class="cols" ref={ref} style={{ gap: `${gap}px` }}>
      {share(items.map((_, i) => weights?.[i] ?? 1), n).map((col) => <div class="col" style={{ gap: `${gap}px` }}>{col.map((i) => items[i])}</div>)}
    </div>
  );
}

/**
 * Grille de tuiles (ordinateur) : le nombre de colonnes évite une tuile seule sur la
 * dernière ligne, et cette ligne s'étire. Sur téléphone, la classe garde sa mise en page.
 */
export function Tiles({ children, class: cls = '', min = 220, style }) {
  const ref = useRef(null);
  const n = toChildArray(children).length;
  const [c, setC] = useState(0);
  useLayoutEffect(() => {
    const on = () => {
      const el = ref.current; if (!el) return;
      const gap = parseFloat(getComputedStyle(el).columnGap) || 10;
      const big = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--big')) || 1;
      setC(window.innerWidth < 920 ? 0 : tileCols(n, Math.floor((el.clientWidth + gap) / (min * big + gap))));
    };
    on();
    const ro = new ResizeObserver(on); ro.observe(ref.current);
    return () => ro.disconnect();
  }, [n, min]);
  return <div class={`${cls} ${c ? 'tiles' : ''}`} ref={ref} style={c ? { ...style, '--c': c } : style}>{children}</div>;
}
