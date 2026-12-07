import { flameTier } from '../lib/game.js';
import { getState } from '../lib/store.js';
import { equipped } from '../lib/shop.js';

let n = 0;
/** Flamme vectorielle dont la couleur dépend de la série. */
export function Flame({ streak = 0, size = 64, tier, animate = true, dim = false, skin, keep = false }) {
  // mode sobre : pas de flammes (sauf aperçus de la boutique)
  if (!keep && getState().kv?.settings?.sober) return null;
  const base = tier || flameTier(streak);
  const sk = skin || (tier ? null : equipped(getState().kv?.settings, 'flame'));
  const t = sk?.colors && base.key !== 'ash' ? { ...base, colors: sk.colors } : base;
  const id = `fl${++n}`;
  const [c0, c1, c2] = t.colors;
  return (
    <span class={`flame ${animate && t.key !== 'ash' ? 'anim' : ''} ${sk?.rainbow && t.key !== 'ash' ? 'rainbow' : ''} ${sk?.sparkle && t.key !== 'ash' ? 'sparkle' : ''}`} style={{ '--flame-glow': `${c1}66`, opacity: dim ? 0.45 : 1 }}>
      <svg width={size} height={size * 1.2} viewBox="0 0 64 77" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}a`} x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stop-color={c0} />
            <stop offset="1" stop-color={c1} />
          </linearGradient>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color={c2} />
            <stop offset="1" stop-color="#fffaf3" />
          </linearGradient>
        </defs>
        <path class="outer" fill={`url(#${id}a)`} d="M33 3c2 12 10 18 15 26 5 7 7 13 7 20 0 15-10 25-23 25S9 64 9 50c0-9 4-16 9-21 0 6 2 10 6 12-1-14 3-27 9-38z" />
        <path class="inner" fill={`url(#${id}b)`} opacity="0.92" d="M32 33c4 8 12 13 12 23 0 9-5 15-12 15s-12-5-12-13c0-6 3-10 7-13 0 4 2 6 4 7-1-7-1-13 1-19z" />
      </svg>
    </span>
  );
}
