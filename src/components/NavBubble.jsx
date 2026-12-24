import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { settle, startBubble, startTabSwipe } from '../lib/tabGlide.js';

/** Bulle de verre derrière l'onglet ouvert. Elle glisse à chaque changement d'onglet et suit le doigt. */
export function NavBubble({ active }) {
  const ref = useRef(null);
  useLayoutEffect(() => startBubble(ref.current), []);
  useLayoutEffect(() => settle(), [active]);
  useEffect(startTabSwipe, []);
  return <i class="nav-bub" ref={ref} aria-hidden="true" />;
}
