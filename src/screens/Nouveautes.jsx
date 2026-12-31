// « Quoi de neuf » : les dernières nouveautés, version par version.
import { useEffect } from 'preact/hooks';
import { NEWS } from '../data/nouveautes.js';
import { APP_VERSION } from '../lib/version.js';
import { parseDay } from '../lib/dates.js';
import { newsSeen } from '../components/NewsPop.jsx';
import { Columns } from '../components/Columns.jsx';
import { Back, Icon } from '../components/Icon.jsx';

export function Nouveautes() {
  useEffect(newsSeen, []);
  return (
    <div class="stack">
      <div class="page-head"><div><Back href="#/">Accueil</Back><div class="eyebrow">Tu as la v{APP_VERSION}</div><h1>Quoi de neuf</h1></div></div>
      <Columns weights={NEWS.map((n) => 95 + n.items.length * 68)}>{NEWS.map((n) => (
        <section class="card news-v">
          <div class="tiny faint">v{n.v} · {parseDay(n.d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</div>
          <h2>{n.t}</h2>
          <div class="list">
            {n.items.map(([ic, t, text, href]) => {
              const body = <><span class="tile-ic"><Icon name={ic} size={20} /></span><span class="grow"><b class="small">{t}</b><span class="small muted news-d">{text}</span></span>{href && <Icon name="chevron" size={16} />}</>;
              return href ? <a class="list-item news-i" href={href}>{body}</a> : <div class="list-item news-i">{body}</div>;
            })}
          </div>
        </section>
      ))}</Columns>
    </div>
  );
}
