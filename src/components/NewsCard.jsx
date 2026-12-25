// Après une mise à jour : une invitation à voir ce qui a changé (une seule fois par version, jamais à un nouveau venu).
import { useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { APP_VERSION } from '../lib/version.js';
import { Icon, Glyph } from './Icon.jsx';

const KEY = 'braise-nouveautes';
export const newsSeen = () => localStorage.setItem(KEY, APP_VERSION);
export function NewsCard() {
  const isNew = useStore((s) => !s.logs.length && !s.docs.length);
  const [seen, setSeen] = useState(() => localStorage.getItem(KEY));
  if (seen === APP_VERSION) return null;
  if (isNew) { newsSeen(); return null; }
  return (
    <div class="card row" style={{ gap: 12 }}>
      <span class="tile-ic"><Glyph e="✨" /></span>
      <div class="grow" style={{ minWidth: 0 }}><b>Quoi de neuf dans la v{APP_VERSION}</b><div class="small muted">Ce qui a changé depuis ta dernière visite.</div></div>
      <a class="btn primary small" href="#/nouveautes">Voir</a>
      <button class="btn icon ghost small" aria-label="Masquer" onClick={() => { newsSeen(); setSeen(APP_VERSION); }}><Icon name="close" size={16} /></button>
    </div>
  );
}
