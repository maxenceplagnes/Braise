// Boutique : dépenser ses HX en éléments cosmétiques.
import { Glyph, Back } from '../components/Icon.jsx';
import { useEffect, useState } from 'preact/hooks';
import { useStore, buyItem, equipItem, toast } from '../lib/store.js';
import { CATEGORIES, ITEMS, equipped, FREEZE_ITEM, SEASON_COSMETICS } from '../lib/shop.js';
import { Mascot } from '../components/Mascot.jsx';
import { monthKey, monthName, seasonEmoji } from '../lib/social.js';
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
      return <div class="pv pv-flame"><Flame keep streak={item.id === 'flame:default' ? Math.max(1, s.game.streak) : 30} size={big ? 64 : 34} animate={big} skin={item.colors ? item : { id: 'x' }} /></div>;
    case 'bg':
      return <div class={`pv pv-bg bgp-${item.id.split(':')[1]}`} />;
    case 'card':
      return <div class={`pv pv-card cardp-${item.id.split(':')[1]}`}><span>to tackle</span></div>;
    case 'confetti':
      return <div class="pv pv-conf">{(item.emojis || item.symbols || ['🎊']).slice(0, 3).join(' ')}</div>;
    case 'title':
      return <div class={`pv pv-title ${item.gold ? 'gold-text' : ''} ${item.season ? 'season-text' : ''}`}>{item.price || item.season ? item.name : '—'}</div>;
    case 'mhat':
    case 'macc':
      return <div class="pv pv-mascot"><Mascot size={big ? 110 : 58} animate={big} hat={item.cat === 'mhat' ? item.id : undefined} acc={item.cat === 'macc' ? item.id : undefined} /></div>;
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
  useEffect(() => { if (location.hash.includes('cat=mascot')) setTimeout(() => document.getElementById('shop-mascot')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 100); }, []);
  useEffect(() => { if (location.hash.includes('cat=season')) setTimeout(() => document.getElementById('shop-season')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 100); }, []);
  useEffect(() => { if (location.hash.includes('freeze=1')) setTimeout(() => document.querySelector('.freeze-card')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 100); }, []);
  const gold = ITEMS.filter((i) => i.gold);
  const buyFreeze = () => {
    if (buyItem('freeze')) toast({ icon: '❄️', title: 'Gel de série acheté', text: `Tu en as maintenant ${freezes + 1}. Il servira tout seul si tu rates un jour.` });
  };
  const tile = (it) => {
    const has = owned.has(it.id);
    const on = equipped(s.kv.settings, it.cat).id === it.id;
    return (
      <button class={`shop-item ${it.gold ? 'gold' : ''} ${it.season ? 'season' : ''} ${on ? 'on' : ''} ${!has && (it.season || it.price > balance) ? 'locked' : ''}`} onClick={() => setOpen(it.id)}>
        <Preview item={it} />
        <span class="si-name">{it.name}</span>
        <span class="si-price">{on ? '✓ Équipé' : has ? 'Possédé' : it.season ? <><Glyph e="🔒" /> Podium</> : <><Coin size={14} /> {it.price.toLocaleString('fr-FR')}</>}</span>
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
          <Back href="#/" mobile>Aujourd’hui</Back>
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

      <SeasonCollection tile={tile} />

      {CATEGORIES.map((cat, ci) => (
        <div>
          {cat.mascot && !CATEGORIES[ci - 1]?.mascot && (
            <div class="shop-profile-head shop-mascot-head" id="shop-mascot">
              <Mascot size={64} mood="love" />
              <div>
                <h2>Habille ta mascotte</h2>
                <p class="small muted">Elle grandit avec ton niveau et t’encourage après chaque séance. Touche-la sur l’accueil pour changer sa tenue ou son nom.</p>
              </div>
            </div>
          )}
          {cat.profile && !CATEGORIES[ci - 1]?.profile && (
            <div class="shop-profile-head" id="shop-profile">
              <h2><Glyph e="👤" /> Personnalise ton profil</h2>
              <p class="small muted">Ce que tes camarades voient en ouvrant ton profil, dans le chat et dans le classement.</p>
            </div>
          )}
          <div class="section-title"><h2>{cat.name}</h2></div>
          <p class="tiny faint" style={{ margin: '-6px 2px 10px' }}>{cat.desc}</p>
          <div class="shop-grid">{ITEMS.filter((i) => i.cat === cat.id && !i.gold && !i.season).map(tile)}</div>
        </div>
      ))}
      {item && (
        <Sheet onClose={() => setOpen(null)}>
          <div class="center"><Preview item={item} big /></div>
          <h2 class="center" style={{ marginTop: 10 }}>{item.name}</h2>
          <p class="small muted center">{item.season ? `Réservé au podium (top 3) de la saison ${seasonOf(item.season)} de ta classe. Une fois gagné, il est à toi pour toujours.` : item.desc || CATEGORIES.find((c) => c.id === item.cat)?.desc}</p>
          <div class="stack" style={{ marginTop: 14 }}>
            {owned.has(item.id) ? (
              equipped(s.kv.settings, item.cat).id === item.id
                ? <button class="btn outline big" disabled>✓ Équipé</button>
                : <button class="btn primary big" onClick={() => { equipItem(item.id); setOpen(null); }}>Équiper</button>
            ) : item.season ? (
              <button class="btn outline big" disabled><Glyph e="🔒" /> Finis sur le podium de la saison</button>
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
            {s.hx.rows.map((r) => <div class={`list-item ${r.penalty ? 'fair-row' : ''}`}><span class="grow small">{r.label}</span><b class="small"><Coin size={14} /> {r.hx}</b></div>)}
            <div class="list-item"><b class="grow">Total gagné</b><b><Coin size={16} /> {s.hx.earned}</b></div>
          </div>
          <button class="btn primary big" style={{ marginTop: 14 }} onClick={() => setHow(false)}>Compris</button>
        </Sheet>
      )}
    </div>
  );
}

const seasonOf = (m) => { const n = monthName(`2000-${String(m).padStart(2, '0')}`); return /^[aeiouyéè]/.test(n) ? `d’${n}` : `de ${n}`; };

/** Les 12 saisons : un cadre et un titre exclusifs chacune. */
function SeasonCollection({ tile }) {
  const s = useStore();
  const cur = Number(monthKey().slice(5, 7));
  const won = SEASON_COSMETICS.filter((c) => s.hx.owned.has(`frame:s${String(c.m).padStart(2, '0')}`)).length;
  const order = [...SEASON_COSMETICS.slice(cur - 1), ...SEASON_COSMETICS.slice(0, cur - 1)];
  return (
    <div class="season-section" id="shop-season">
      <div class="section-title"><h2>🏆 Collection des saisons</h2><span class="tiny faint">{won}/12 gagnées</span></div>
      <p class="tiny faint" style={{ margin: '-6px 2px 10px' }}>Chaque mois a son cadre et son titre, impossibles à acheter : il faut finir sur le podium de la saison de ta classe. {s.kv.settings.classCode ? '' : 'Rejoins une classe pour participer.'}</p>
      <div class="season-months">
        {order.map((c) => {
          const id = String(c.m).padStart(2, '0');
          const fr = ITEMS.find((i) => i.id === `frame:s${id}`), ti = ITEMS.find((i) => i.id === `title:s${id}`);
          return (
            <div class={`season-month ${c.m === cur ? 'now' : ''}`}>
              <div class="sm-head"><span>{seasonEmoji(`2000-${id}`)}</span><b class="small">{monthName(`2000-${id}`)}</b>{c.m === cur && <span class="chip new">en cours</span>}</div>
              <div class="sm-items">{tile(fr)}{tile(ti)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
