import { useStore } from '../lib/store.js';

export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  return (
    <div class="toasts">
      {toasts.map((t) => (
        <div class="toast" key={t.id}>
          <span class="ic">{t.icon}</span>
          <div>
            <b>{t.title}</b>
            {t.text && <div class="small muted">{t.text}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Confetti({ count = 60 }) {
  const colors = ['#ff7a59', '#ffb36b', '#9b84ea', '#3fb57f', '#ec6f93', '#6cc3f0'];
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
