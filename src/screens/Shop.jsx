// Boutique : dépenser ses HX en éléments cosmétiques.
import { useEffect, useState } from 'preact/hooks';
import { useStore, buyItem, equipItem, toast } from '../lib/store.js';
import { CATEGORIES, ITEMS, equipped, FREEZE_ITEM } from '../lib/shop.js';
import { MAX_FREEZES } from '../lib/game.js';
import { Flame } from '../components/Flame.jsx';
import { Sheet, Confetti } from '../components/Toasts.jsx';
import { FramedAvatar, Name } from '../components/Profile.jsx';

export function Coin({ size = 18 }) {
  return <img class="coin" src="./hx-coin.png" alt="HX" width={size} height={size} />;
}

export function HxPill() {
  const balance = useStore((s) => s.hx.balance);
  return <a class="hx-pill" href="#/shop" title="Boutique"><Coin size={20} /> {balance}</a>;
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
      return <div class={`pv pv-title ${item.gold ? 'gold-text' : ''}`}>{item.price ? item.name : '—'}</div>;
    case 'pbg':
      return <div class={`pv pv-pbg pbg-${item.id.split(':')[1]}`} />;
    case 'frame':
      return <div class="pv pv-frame"><FramedAvatar m={{ uid: s.user?.uid || 'moi', name: s.user?.name || 'Toi', photo: s.user?.photo, profile: { cosmetics: { frame: item.id } } }} size={big ? 72 : 44} /></div>;
    case 'namefx':
      return <div class="pv pv-name"><Name m={{ name: (s.user?.name || 'Ton nom').split(' ')[0], profile: { cosmetics: { namefx: item.id } } }} /></div>;
    case 'showcase':
      return <div class="pv pv-show">{item.slots >= 99 ? '🏅🏆⭐🔮' : '🏅'.repeat(Math.min(item.slots, 6))}</div>;
    case 'freeze':
      return <div class="pv pv-freeze">❄️</div>;
    default: return null;
  }
}

export function Shop() {
  const s = useStore();
  const [open, setOpen] = useState(null);
  const [how, setHow] = useState(false);
  const [party, setParty] = useState(null);
  const { balance, owned } = s.hx;
  const item = open && [...ITEMS, FREEZE_ITEM].find((i) => i.id === open);
  const freezes = s.game.freezes;
  useEffect(() => { if (location.hash.includes('cat=profile')) setTimeout(() => document.getElementById('shop-profile')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 100); }, []);
  useEffect(() => { if (location.hash.includes('freeze=1')) setTimeout(() => document.querySelector('.freeze-card')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 100); }, []);
  const gold = ITEMS.filter((i) => i.gold);
  const buyFreeze = () => {
    if (buyItem('freeze')) toast({ icon: '❄️', title: 'Gel de série acheté', text: `Tu en as maintenant ${freezes + 1}. Il servira tout seul si tu rates un jour.` });
  };
  const tile = (it) => {
    const has = owned.has(it.id);
    const on = equipped(s.kv.settings, it.cat).id === it.id;
    return (
      <button class={`shop-item ${it.gold ? 'gold' : ''} ${on ? 'on' : ''} ${!has && it.price > balance ? 'locked' : ''}`} onClick={() => setOpen(it.id)}>
        <Preview item={it} />
        <span class="si-name">{it.name}</span>
        <span class="si-price">{on ? '✓ Équipé' : has ? 'Possédé' : <><Coin size={14} /> {it.price.toLocaleString('fr-FR')}</>}</span>
      </button>
    );
  };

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
          <h1>Dépense tes HX</h1>
        </div>
      </div>
      <div class="card hx-hero">
        <Coin size={56} />
        <div class="grow">
          <div class="hx-bal">{balance} <span>HX</span></div>
          <div class="small muted">{s.hx.earned} gagnés · {s.hx.spent} dépensés</div>
        </div>
        <button class="btn small outline" onClick={() => setHow(true)}>Comment gagner ?</button>
      </div>
      <div class="card freeze-card row" style={{ gap: 14 }}>
        <span class="freeze-big">❄️</span>
        <div class="grow">
          <h3>Gels de série</h3>
          <div class="small muted">Tu en as <b>{freezes}</b> sur {MAX_FREEZES}. Un gel protège ta flamme un jour où tu ne peux pas travailler.</div>
        </div>
        <button class="btn primary small" disabled={freezes >= MAX_FREEZES || balance < FREEZE_ITEM.price} onClick={buyFreeze}>
          {freezes >= MAX_FREEZES ? 'Au maximum' : <><Coin size={15} /> {FREEZE_ITEM.price}</>}
        </button>
      </div>

      <div class="gold-section">
        <div class="section-title"><h2 class="gold-text">Collection Or ✨</h2><span class="tiny faint">pour les plus assidus</span></div>
        <p class="tiny faint" style={{ margin: '-6px 2px 10px' }}>Des objets dorés, très chers : il faut des semaines de travail régulier pour se les offrir.</p>
        <div class="shop-grid">{gold.map(tile)}</div>
      </div>

      {CATEGORIES.map((cat, ci) => (
        <div>
          {cat.profile && !CATEGORIES[ci - 1]?.profile && (
            <div class="shop-profile-head" id="shop-profile">
              <h2>👤 Personnalise ton profil</h2>
              <p class="small muted">Ce que tes camarades voient en ouvrant ton profil, dans le chat et dans le classement.</p>
            </div>
          )}
          <div class="section-title"><h2>{cat.name}</h2></div>
          <p class="tiny faint" style={{ margin: '-6px 2px 10px' }}>{cat.desc}</p>
          <div class="shop-grid">{ITEMS.filter((i) => i.cat === cat.id && !i.gold).map(tile)}</div>
        </div>
      ))}
      {item && (
        <Sheet onClose={() => setOpen(null)}>
          <div class="center"><Preview item={item} big /></div>
          <h2 class="center" style={{ marginTop: 10 }}>{item.name}</h2>
          <p class="small muted center">{item.desc || CATEGORIES.find((c) => c.id === item.cat)?.desc}</p>
          <div class="stack" style={{ marginTop: 14 }}>
            {owned.has(item.id) ? (
              equipped(s.kv.settings, item.cat).id === item.id
                ? <button class="btn outline big" disabled>✓ Équipé</button>
                : <button class="btn primary big" onClick={() => { equipItem(item.id); setOpen(null); }}>Équiper</button>
            ) : (
              <button class="btn primary big" disabled={balance < item.price} onClick={() => buy(item)}>
                {balance < item.price ? <>Encore {(item.price - balance).toLocaleString('fr-FR')} HX à gagner</> : <>Acheter pour <Coin size={18} /> {item.price.toLocaleString('fr-FR')}</>}
              </button>
            )}
            <button class="btn ghost" onClick={() => setOpen(null)}>Fermer</button>
          </div>
        </Sheet>
      )}
      {how && (
        <Sheet onClose={() => setHow(false)}>
          <h2>Gagner des HX</h2>
          <p class="small muted">Les HX se gagnent automatiquement en travaillant. Ils sont recalculés à partir de ton historique, donc identiques sur tous tes appareils.</p>
          <div class="list">
            {s.hx.rows.map((r) => <div class="list-item"><span class="grow small">{r.label}</span><b class="small"><Coin size={14} /> {r.hx}</b></div>)}
            <div class="list-item"><b class="grow">Total gagné</b><b><Coin size={16} /> {s.hx.earned}</b></div>
          </div>
          <button class="btn primary big" style={{ marginTop: 14 }} onClick={() => setHow(false)}>Compris</button>
        </Sheet>
      )}
    </div>
  );
}
