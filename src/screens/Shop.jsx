// Boutique : dépenser ses HW en éléments cosmétiques.
import { useState } from 'preact/hooks';
import { useStore, buyItem, equipItem, toast } from '../lib/store.js';
import { CATEGORIES, ITEMS, equipped } from '../lib/shop.js';
import { Icon } from '../components/Icon.jsx';
import { Flame } from '../components/Flame.jsx';
import { Sheet, Confetti } from '../components/Toasts.jsx';

export function Coin({ size = 18 }) {
  return <img class="coin" src="./hw-coin.png" alt="HW" width={size} height={size} />;
}

export function HwPill() {
  const balance = useStore((s) => s.hw.balance);
  return <a class="hw-pill" href="#/shop" title="Boutique"><Coin size={20} /> {balance}</a>;
}

function Preview({ item, big = false }) {
  const s = useStore();
  const dark = s.kv.settings.theme === 'dark' || document.documentElement.dataset.theme === 'dark';
  switch (item.cat) {
    case 'accent': {
      const c = item.colors.slice(dark ? 3 : 0, dark ? 6 : 3);
      return <div class="pv pv-accent"><span style={{ background: c[0] }} /><span style={{ background: c[1] }} /><span style={{ background: c[2] }} /></div>;
    }
    case 'flame':
      return <div class="pv pv-flame"><Flame streak={item.id === 'flame:default' ? Math.max(1, s.game.streak) : 30} size={big ? 64 : 34} animate={big} skin={item.colors ? item : { id: 'x' }} /></div>;
    case 'bg':
      return <div class={`pv pv-bg bgp-${item.id.split(':')[1]}`} />;
    case 'card':
      return <div class={`pv pv-card cardp-${item.id.split(':')[1]}`}><span>to tackle</span></div>;
    case 'confetti':
      return <div class="pv pv-conf">{(item.emojis || item.symbols || ['🎊']).slice(0, 3).join(' ')}</div>;
    case 'title':
      return <div class="pv pv-title">{item.price ? item.name : '—'}</div>;
    default: return null;
  }
}

export function Shop() {
  const s = useStore();
  const [open, setOpen] = useState(null);
  const [how, setHow] = useState(false);
  const [party, setParty] = useState(null);
  const { balance, owned } = s.hw;
  const item = open && ITEMS.find((i) => i.id === open);

  const buy = (it) => {
    if (buyItem(it.id)) {
      equipItem(it.id);
      setParty(it.cat === 'confetti' ? it : { id: 'p' + Date.now() });
      setTimeout(() => setParty(null), 3500);
      toast({ icon: '🛍️', title: `${it.name} débloqué !`, text: 'Déjà équipé. Tu peux en changer à tout moment.' });
      setOpen(null);
    }
  };

  return (
    <div>
      {party && <Confetti skin={party.cat === 'confetti' ? party : undefined} key={party.id} />}
      <div class="page-head">
        <div>
          <div class="eyebrow">Boutique</div>
          <h1>Dépense tes HW</h1>
        </div>
      </div>
      <div class="card hw-hero">
        <Coin size={56} />
        <div class="grow">
          <div class="hw-bal">{balance} <span>HW</span></div>
          <div class="small muted">{s.hw.earned} gagnés · {s.hw.spent} dépensés</div>
        </div>
        <button class="btn small outline" onClick={() => setHow(true)}>Comment gagner ?</button>
      </div>
      {CATEGORIES.map((cat) => {
        const eq = equipped(s.kv.settings, cat.id);
        return (
          <div>
            <div class="section-title"><h2>{cat.name}</h2></div>
            <p class="tiny faint" style={{ margin: '-6px 2px 10px' }}>{cat.desc}</p>
            <div class="shop-grid">
              {ITEMS.filter((i) => i.cat === cat.id).map((it) => {
                const has = owned.has(it.id);
                const on = eq.id === it.id;
                return (
                  <button class={`shop-item ${on ? 'on' : ''} ${!has && it.price > balance ? 'locked' : ''}`} onClick={() => setOpen(it.id)}>
                    <Preview item={it} />
                    <span class="si-name">{it.name}</span>
                    <span class="si-price">{on ? '✓ Équipé' : has ? 'Possédé' : <><Coin size={14} /> {it.price}</>}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {item && (
        <Sheet onClose={() => setOpen(null)}>
          <div class="center"><Preview item={item} big /></div>
          <h2 class="center" style={{ marginTop: 10 }}>{item.name}</h2>
          <p class="small muted center">{item.desc || CATEGORIES.find((c) => c.id === item.cat).desc}</p>
          <div class="stack" style={{ marginTop: 14 }}>
            {owned.has(item.id) ? (
              equipped(s.kv.settings, item.cat).id === item.id
                ? <button class="btn outline big" disabled>✓ Équipé</button>
                : <button class="btn primary big" onClick={() => { equipItem(item.id); setOpen(null); }}>Équiper</button>
            ) : (
              <button class="btn primary big" disabled={balance < item.price} onClick={() => buy(item)}>
                {balance < item.price ? <>Encore {item.price - balance} HW à gagner</> : <>Acheter pour <Coin size={18} /> {item.price}</>}
              </button>
            )}
            <button class="btn ghost" onClick={() => setOpen(null)}>Fermer</button>
          </div>
        </Sheet>
      )}
      {how && (
        <Sheet onClose={() => setHow(false)}>
          <h2>Gagner des HW</h2>
          <p class="small muted">Les HW se gagnent automatiquement en travaillant. Ils sont recalculés à partir de ton historique, donc identiques sur tous tes appareils.</p>
          <div class="list">
            {s.hw.rows.map((r) => <div class="list-item"><span class="grow small">{r.label}</span><b class="small"><Coin size={14} /> {r.hw}</b></div>)}
            <div class="list-item"><b class="grow">Total gagné</b><b><Coin size={16} /> {s.hw.earned}</b></div>
          </div>
          <button class="btn primary big" style={{ marginTop: 14 }} onClick={() => setHow(false)}>Compris</button>
        </Sheet>
      )}
    </div>
  );
}
