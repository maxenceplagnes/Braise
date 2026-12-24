import { Glyph } from './Icon.jsx';
import { getState } from '../lib/store.js';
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

export function Sheet({ onClose, children }) {
  return (
    <div class="overlay" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div class="sheet" role="dialog">
        <div class="grab" />
        {children}
      </div>
    </div>
  );
}
