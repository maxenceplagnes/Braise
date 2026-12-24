// Gestes au doigt : glisser une fenêtre vers le bas, glisser une carte de côté.
import { useEffect, useRef } from 'preact/hooks';

const calm = () => document.documentElement.dataset.sober === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const NO_DRAG = 'input, textarea, select, canvas, [contenteditable], [data-nodrag]';

/** Un parent (jusqu'à `root`) défile-t-il dans cet axe ? On lui laisse alors le geste. */
function scrolls(el, root, axis) {
  for (let e = el; e && e !== root.parentElement; e = e.parentElement) {
    if (axis === 'y' ? e.scrollTop > 0 : e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true;
  }
  return false;
}

/** Fenêtre : la tirer vers le bas la ferme. `leave()` joue la sortie puis ferme. */
export function useSheetDrag(box, onClose) {
  const close = useRef(onClose); close.current = onClose;
  const leaving = useRef(false);
  const leave = (from = 0) => {
    const el = box.current;
    if (!close.current || leaving.current) return;
    if (!el || calm()) { close.current(); return; }
    leaving.current = true;
    const ov = el.parentElement;
    ov.classList.add('leaving');
    el.style.transition = 'transform .2s cubic-bezier(.4, 0, 1, 1)';
    el.style.transform = matchMedia('(min-width: 920px)').matches && !from ? 'translateY(24px) scale(.97)' : 'translateY(105%)';
    setTimeout(() => {
      leaving.current = false;
      close.current?.();
      // la fenêtre a refusé de se fermer (envoi en cours…) : on la remet en place
      setTimeout(() => { if (el.isConnected) { ov.classList.remove('leaving'); el.style.transform = ''; } }, 30);
    }, 170);
  };
  useEffect(() => {
    const el = box.current;
    let s = null;
    const start = (e) => { s = e.touches.length === 1 && !e.target.closest(NO_DRAG) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp, el: e.target, on: false, dy: 0 } : null; };
    const move = (e) => {
      if (!s) return;
      const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
      if (!s.on) {
        if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
        if (dy <= 0 || Math.abs(dx) > dy || scrolls(s.el, el, 'y')) { s = null; return; }
        s.on = true; s.y += 7; el.style.transition = 'none';
      }
      if (e.cancelable) e.preventDefault();
      s.dy = Math.max(0, e.touches[0].clientY - s.y); s.v = s.dy / Math.max(1, e.timeStamp - s.t);
      el.style.transform = `translateY(${close.current ? s.dy : Math.sqrt(s.dy) * 3}px)`;
      el.parentElement.style.setProperty('--dim', String(Math.max(0, 1 - s.dy / el.offsetHeight)));
    };
    const end = () => {
      if (!s?.on) { s = null; return; }
      const go = close.current && (s.dy > Math.min(140, el.offsetHeight * .3) || (s.v > .55 && s.dy > 40)); s = null;
      el.parentElement.style.removeProperty('--dim');
      if (go) return leave(1);
      el.style.transition = 'transform .28s cubic-bezier(.2, 1.1, .3, 1)'; el.style.transform = '';
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end); };
  }, []);
  return leave;
}

/** Carte : `onSwipe(1)` à droite, `onSwipe(-1)` à gauche (renvoyer false pour la remettre en place). */
export function useSwipe(ref, { on, onSwipe, key }) {
  const f = useRef(onSwipe); f.current = onSwipe;
  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    let s = null;
    const paint = (dx) => { el.style.transform = dx ? `translateX(${dx}px) rotate(${dx / 38}deg)` : ''; el.style.setProperty('--sw-r', String(Math.min(1, Math.max(0, dx - 20) / 70))); el.style.setProperty('--sw-l', String(Math.min(1, Math.max(0, -dx - 20) / 70))); };
    const start = (e) => {
      const t = e.touches[0];
      // les bords de l'écran restent au geste « retour » du téléphone
      s = e.touches.length === 1 && t.clientX > 26 && t.clientX < innerWidth - 26 && !e.target.closest(NO_DRAG) && !scrolls(e.target, el, 'x') ? { x: t.clientX, y: t.clientY, t: e.timeStamp, on: false, dx: 0 } : null;
    };
    const move = (e) => {
      if (!s) return;
      const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
      if (!s.on) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dy) > Math.abs(dx) * .8) { s = null; return; }
        s.on = true; el.style.transition = 'none';
      }
      if (e.cancelable) e.preventDefault();
      s.dx = dx; s.v = Math.abs(dx) / Math.max(1, e.timeStamp - s.t); paint(dx);
    };
    const back = () => { el.style.transition = 'transform .28s cubic-bezier(.2, 1.2, .3, 1)'; paint(0); };
    const end = () => {
      if (!s?.on) { s = null; return; }
      const { dx, v } = s; s = null;
      if (Math.abs(dx) < 92 && !(v > .5 && Math.abs(dx) > 45)) return back();
      const dir = dx > 0 ? 1 : -1;
      if (f.current(dir, true) === false) return back(); // pas encore possible
      el.style.transition = 'transform .18s ease-in, opacity .18s'; el.style.opacity = '0'; el.style.transform = `translateX(${dir * innerWidth}px) rotate(${dir * 12}deg)`;
      setTimeout(() => f.current(dir), calm() ? 0 : 150);
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', () => { if (s?.on) back(); s = null; });
    return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); };
  }, [on, key]);
}
