// Moyennes de colles d'après e-colle : la tienne, celle de la classe, ton rang (sur cet appareil seulement).
import { ecolleConf } from '../lib/ecolleMap.js';
import { Icon, Glyph } from './Icon.jsx';

const f = (v) => (v == null ? '—' : (Math.round(v * 10) / 10).toString().replace('.', ','));
export function EcolleTable({ res }) {
  return (
    <div class="list ec-list">
      {res.map((r) => (
        <div class="list-item">
          <span class="grow" style={{ minWidth: 0 }}><b class="small">{r.name}</b><span class="tiny faint">{[r.n ? `${r.n} note${r.n > 1 ? 's' : ''}` : '', r.min != null && r.n > 1 ? `de ${f(r.min)} à ${f(r.max)}` : '', r.cls != null ? `classe ${f(r.cls)}` : ''].filter(Boolean).join(' · ')}</span></span>
          {r.rank > 0 && <span class="chip"><span>{r.rank}<sup>{r.rank === 1 ? 'er' : 'e'}</sup> de la classe</span></span>}
          <b class="ec-avg">{f(r.avg)}</b>
        </div>
      ))}
    </div>
  );
}
/** Dans le suivi des colles : tes moyennes si e-colle est relié, sinon l'invitation à le relier. */
export function EcolleCard() {
  const c = ecolleConf();
  if (c.acc && c.res?.length) return (
    <div class="card">
      <div class="row between"><h3>Mes moyennes</h3><a class="btn ghost small" href="#/ecolle">e-colle <Icon name="chevron" size={15} /></a></div>
      <EcolleTable res={c.res} />
    </div>
  );
  return <a class="card click row pn-link" href="#/ecolle"><span class="ti-ic"><Glyph e="🎤" /></span><span class="grow"><b>{c.acc ? 'e-colle' : 'Relier e-colle'}</b><span class="small muted" style={{ display: 'block' }}>{c.error || (c.acc ? 'Aucune note pour l’instant' : 'Tes notes de colles arrivent toutes seules')}</span></span><Icon name="chevron" size={18} /></a>;
}
