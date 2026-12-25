import { useEffect, useRef } from 'preact/hooks';
import { useSheetDrag } from '../lib/gestures.js';
import { Glyph } from './Icon.jsx';
import { getState, dropToast } from '../lib/store.js';
import { equipped } from '../lib/shop.js';
import { useStore } from '../lib/store.js';

export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  return (
    <div class="toasts">
      {toasts.map((t) => (
        <div class={`toast ${t.href ? 'click' : ''}`} key={t.id} onClick={t.href ? () => { location.hash = t.href; } : undefined} role={t.href ? 'button' : undefined}>
          <span class="ic"><Glyph e={t.icon} /></span>
          <div>
            <b>{t.title}</b>
            {t.text && <div class="small muted">{t.text}</div>}
          </div>
          {t.action && <button class="btn small outline toast-act" onClick={(e) => { e.stopPropagation(); dropToast(t.id); t.action.run(); }}>{t.action.label}</button>}
        </div>
      ))}
    </div>
  );
}

export function Confetti({ count = 60, skin }) {
  if (getState().kv?.settings?.sober) return null; // mode sobre
  const colors = ['#ff7a59', '#ffb36b', '#9b84ea', '#3fb57f', '#ec6f93', '#6cc3f0'];
  const sk = skin || equipped(getState().kv?.settings, 'confetti');
  const glyphs = sk?.emojis || sk?.symbols;
  if (glyphs) {
    return (
      <div class="confetti">
        {Array.from({ length: Math.round(count * 0.6) }, (_, i) => (
          <i class="glyph" style={{
            left: `${Math.random() * 100}%`, color: sk.symbols ? colors[i % colors.length] : undefined,
            animationDuration: `${2.2 + Math.random() * 2}s`, animationDelay: `${Math.random() * 0.5}s`, fontSize: `${16 + Math.random() * 14}px`,
          }}>{glyphs[i % glyphs.length]}</i>
        ))}
      </div>
    );
  }
  return (
    <div class="confetti">
      {Array.from({ length: count }, (_, i) => (
        <i style={{
          left: `${Math.random() * 100}%`, background: colors[i % colors.length],
          animationDuration: `${1.8 + Math.random() * 1.8}s`, animationDelay: `${Math.random() * 0.4}s`,
          transform: `rotate(${Math.random() * 360}deg)`,
        }} />
      ))}
    </div>
  );
}

const openSheets = [];
/** Fenêtre : se ferme en la tirant vers le bas, en touchant à côté, ou avec Échap. */
export function Sheet({ onClose, children }) {
  const box = useRef(null);
  const leave = useSheetDrag(box, onClose);
  const go = useRef(leave); go.current = leave;
  useEffect(() => {
    const me = {}, before = document.activeElement;
    openSheets.push(me);
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || openSheets[openSheets.length - 1] !== me) return;
      const f = document.activeElement;
      if (/^(INPUT|TEXTAREA)$/.test(f?.tagName) && f.value && box.current?.contains(f)) { f.blur(); return; } // rien de tapé ne se perd
      go.current();
    };
    window.addEventListener('keydown', onKey);
    return () => { openSheets.splice(openSheets.indexOf(me), 1); window.removeEventListener('keydown', onKey); if (/^(BUTTON|A)$/.test(before?.tagName) && before.isConnected) before.focus({ preventScroll: true }); };
  }, []);
  return (
    <div class="overlay" onClick={(e) => e.target === e.currentTarget && leave()}>
      <div class="sheet" role="dialog" aria-modal="true" ref={box}>
        <div class="grab" />
        {children}
      </div>
    </div>
  );
}
