// L'identité de chaque matière : une couleur et un logo, les mêmes dans toute l'appli.
import { Icon } from './Icon.jsx';

/** Couleurs assez foncées pour un logo blanc par-dessus (contraste 3 au moins). */
export const SUBJ = {
  maths: { c: '#d9532c', ic: 'ruler', name: 'Maths' },
  physique: { c: '#2577c4', ic: 'atom', name: 'Physique' },
  chimie: { c: '#23855f', ic: 'flask', name: 'Chimie' },
  anglais: { c: '#c02f4b', ic: null, name: 'Anglais' },
  francais: { c: '#8a4b9e', ic: 'feather', name: 'Français' },
  info: { c: '#4b54c9', ic: 'code', name: 'Info' },
  si: { c: '#a86a08', ic: 'gear', name: 'SI' },
  lv2: { c: '#b0457c', ic: 'chat', name: 'LV2' },
  eps: { c: '#4d7c22', ic: 'sport', name: 'EPS' },
  tipe: { c: '#0f7f86', ic: 'search', name: 'TIPE' },
  soutien: { c: '#5f677d', ic: 'users', name: 'Soutien' },
  autre: { c: '#5f677d', ic: 'pin', name: 'Autre' },
  tout: { c: '#5f677d', ic: 'tools', name: 'Tout' },
  suivi: { c: '#5f677d', ic: 'history', name: 'Suivi' },
};
export const subjColor = (id, color) => SUBJ[id]?.c || readable(color) || '#5f677d';

/** Fonce la couleur d'une matière ajoutée à la main jusqu'à ce qu'un texte blanc s'y lise. */
function readable(hex) {
  if (/^#[0-9a-f]{3}$/i.test(hex || '')) hex = '#' + [...hex.slice(1)].map((x) => x + x).join('');
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return hex;
  let c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const f = (x) => ((x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
  while (1.05 / (.2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]) + .05) < 4.5) c = c.map((x) => Math.floor(x * .95));
  return '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Le logo d'une matière. Matière ajoutée à la main : son initiale sur sa couleur. */
export function SubjIco({ id, subj, size = 22, class: cls = '' }) {
  const k = id || subj?.id, d = SUBJ[k];
  return (
    <span class={`subj-ico ${cls}`} style={{ '--sc': subjColor(k, subj?.color), width: size, height: size, borderRadius: Math.round(size * .3), fontSize: Math.round(size * .56) }} aria-hidden="true">
      {k === 'anglais' ? <Flag /> : d ? <Icon name={d.ic} size={Math.round(size * .68)} stroke={size < 30 ? 2.4 : 2} /> : (subj?.name || k || '?')[0].toUpperCase()}
    </span>
  );
}

/** Drapeau britannique, dessiné (l'emoji s'affiche « GB » sous Windows). */
const Flag = () => (
  <svg class="subj-flag" viewBox="0 0 24 24" preserveAspectRatio="none">
    <path fill="#1f3a7a" d="M0 0h24v24H0z" />
    <path stroke="#fff" stroke-width="4.6" d="M0 0l24 24M24 0 0 24" />
    <path stroke="#c8283f" stroke-width="1.8" d="M0 0l24 24M24 0 0 24" />
    <path stroke="#fff" stroke-width="7.4" d="M12 0v24M0 12h24" />
    <path stroke="#c8283f" stroke-width="4.2" d="M12 0v24M0 12h24" />
  </svg>
);
