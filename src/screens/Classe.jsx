// Onglet « Classe » : discussion, classement de la semaine et membres.
import { useEffect, useState } from 'preact/hooks';
import { useStore, loadClassroom } from '../lib/store.js';
import { useChat, unreadCount } from '../lib/chat.js';
import { weekKey, monthKey, shiftMonth, monthStart, seasonName, seasonEmoji, periodOf, prevOf, SEASON_PODIUM_HX, SEASON_PARTICIPATION_HX, SEASON_MIN_POINTS } from '../lib/social.js';
import { addDays, diffDays, dayKey } from '../lib/dates.js';
import { ChatRoom, ClassGate, NotifyToggle } from './Chat.jsx';
import { MembersPanel, ClassInfoSheet } from './Account.jsx';
import { FramedAvatar, Name, openProfile, memberData } from '../components/Profile.jsx';
import { usePresence, onlineCount } from '../lib/presence.js';
import { Icon, Glyph } from '../components/Icon.jsx';
import { GamesPanel } from './Live.jsx';
import { navReplace } from '../lib/nav.js';

const TABS = [['chat', 'Discussion', 'chat'], ['rank', 'Classement', 'trophy'], ['games', 'Jeux', 'game'], ['members', 'Membres', 'gear']];

export function Classe({ query }) {
  const s = useStore();
  const c = useChat();
  const gate = ClassGate();
  const [info, setInfo] = useState(!!query.get('info'));
  const wantInfo = query.get('info');
  useEffect(() => { if (wantInfo) setInfo(true); }, [wantInfo]);
  const tab = TABS.some((t) => t[0] === query.get('tab')) ? query.get('tab') : 'chat';
  useEffect(() => { if (s.user && s.kv.settings.classCode) loadClassroom(); }, [s.user?.uid, s.kv.settings.classCode]);
  if (gate) return gate;
  const cls = s.classroom || {};
  const members = cls.members?.filter((m) => !(cls.banned || []).includes(m.uid)) || [];
  const unread = tab === 'chat' ? 0 : unreadCount(c).n;
  const presence = usePresence();
  const wide = useWide(1250);
  const nOn = onlineCount(members.map((m) => m.uid));
  return (
    <div class={`classe ${tab === 'chat' ? 'full' : ''}`}>
      <header class="chat-head">
        <button class="class-title-btn grow" onClick={() => setInfo(true)} aria-haspopup="dialog" title="Infos de la classe, invitation, code">
          <span class="chat-ic"><Glyph e="🎒" /></span>
          <span class="grow" style={{ minWidth: 0 }}>
            <span class="chat-title">{cls.name || s.kv.settings.className || 'Ma classe'} <Icon name="back" size={15} class="title-chev" /></span>
            <span class="chat-sub tiny">{members.length ? `${members.length} membre${members.length > 1 ? 's' : ''}` : 'Classe'}{nOn > 0 && <> · <span class="pres pres-on inline" style={{ '--pd': '8px' }} /> {nOn} en ligne</>}{cls.me?.owner ? ' · tu es le créateur' : cls.me?.admin ? ' · admin' : ''} · infos et invitation</span>
          </span>
        </button>
        <button class="me-chip" onClick={() => openProfile(s.user.uid)} title="Mon profil">
          <FramedAvatar m={memberData(s.user.uid, s)} size={34} status={presence(s.user.uid).st} />
        </button>
        {tab === 'chat' && <NotifyToggle />}
      </header>
      <div class="subtabs classe-tabs">
        {TABS.map(([id, label, icon]) => (
          <button class={tab === id ? 'on' : ''} onClick={() => { location.hash = id === 'chat' ? '#/classe' : `#/classe?tab=${id}`; }}>
            <Icon name={icon} size={16} /> {label}{id === 'chat' && unread > 0 && <span class="tab-badge">{unread > 99 ? '99+' : unread}</span>}
          </button>
        ))}
      </div>
      {tab === 'chat' && <div class="classe-body"><ChatRoom c={c} />{wide && <ClassAside members={members} presence={presence} />}</div>}
      {tab === 'rank' && <Ranking query={query} />}
      {tab === 'games' && <GamesPanel query={query} />}
      {tab === 'members' && <div class="card" style={{ marginTop: 12 }}><MembersPanel /></div>}
      {info && <ClassInfoSheet onClose={() => { setInfo(false); if (wantInfo) navReplace(tab === 'chat' ? '#/classe' : `#/classe?tab=${tab}`); }} />}
    </div>
  );
}

/** Fenêtre d'au moins `w` pixels de large (suit le redimensionnement). */
function useWide(w) {
  const [on, setOn] = useState(() => window.innerWidth >= w);
  useEffect(() => { const f = () => setOn(window.innerWidth >= w); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, [w]);
  return on;
}

/** Grand écran : à côté de la discussion, le classement de la semaine et la classe (en ligne d'abord). */
function ClassAside({ members, presence }) {
  const s = useStore();
  const me = s.user.uid, key = weekKey(s.today);
  const all = [{ ...memberData(me, s), uid: me }, ...members.filter((m) => m.uid !== me)];
  const top = all.filter((m) => m.stats && (m.uid === me || !m.profile?.hidden)).map((m) => ({ m, v: periodOf(m, 'week', key).points || 0 })).filter((r) => r.v > 0).sort((a, b) => b.v - a.v).slice(0, 5);
  const on = (m) => presence(m.uid).st === 'on' ? 0 : 1;
  const list = all.sort((a, b) => on(a) - on(b) || String(a.name).localeCompare(String(b.name), 'fr'));
  const row = (m, end, n) => (
    <button class={`ca-row ${m.uid === me ? 'me' : ''}`} onClick={() => openProfile(m.uid)}>
      {n && <span class="rank-n">{n}</span>}
      <FramedAvatar m={m} size={30} status={presence(m.uid).st} />
      <span class="grow rank-name"><Name m={m} /></span>{end}
    </button>
  );
  return (
    <aside class="classe-aside">
      <section class="card">
        <div class="row between"><b class="small">Cette semaine</b><a class="tiny ca-more" href="#/classe?tab=rank">Classement</a></div>
        {top.length ? top.map((r, i) => row(r.m, <b class="small">{r.v.toLocaleString('fr-FR')} pts</b>, i + 1)) : <p class="tiny faint" style={{ margin: '8px 0 0' }}>Personne n’a encore marqué de points. La place est à prendre !</p>}
      </section>
      <section class="card">
        <div class="row between"><b class="small">Membres</b><span class="tiny faint">{list.length}</span></div>
        {list.map((m) => row(m))}
      </section>
    </aside>
  );
}

const CATS = [
  { id: 'points', label: 'Points', unit: 'pts', get: (w) => w.points, icon: 'trophy' },
  { id: 'ex', label: 'Exercices', unit: 'exos', get: (w) => w.ex, icon: 'note' },
  { id: 'cards', label: 'Cartes', unit: 'cartes', get: (w) => w.cards, icon: '🃏' },
  { id: 'focus', label: 'Concentration', unit: 'min', get: (w) => w.focus, icon: 'clock' },
  { id: 'flame', label: 'Flamme', unit: 'j', get: (w, m) => m.stats?.streak || 0, icon: 'flame' },
];

function Ranking({ query }) {
  const s = useStore();
  const [cat, setCat] = useState('points');
  const [period, setPeriod] = useState(query.get('p') === 'month' ? 'month' : 'week');
  const [busy, setBusy] = useState(false);
  const cls = s.classroom || {};
  const me = s.user.uid;
  const month = period === 'month';
  const key = month ? monthKey(s.today) : weekKey(s.today);
  const C = CATS.find((x) => x.id === cat);
  // moi : statistiques calculées en direct ; les autres : ce qu'ils ont publié
  const mine = memberData(me, s);
  const others = (cls.members || []).filter((m) => m.uid !== me && !(cls.banned || []).includes(m.uid));
  const people = [{ ...mine, uid: me }, ...others];
  const visible = people.filter((m) => m.stats && (m.uid === me || !m.profile?.hidden));
  const rows = visible.map((m) => ({ m, v: C.get(periodOf(m, period, key), m) })).sort((a, b) => b.v - a.v || String(a.m.name).localeCompare(String(b.m.name), 'fr'));
  const ranked = rows.filter((r) => r.v > 0);
  const zero = rows.filter((r) => r.v <= 0);
  const myIdx = ranked.findIndex((r) => r.m.uid === me);
  const end = month ? monthStart(shiftMonth(key, 1)) : addDays(key, 7);
  const start = month ? monthStart(key) : key;
  const left = diffDays(end, dayKey());
  const progress = Math.min(1, Math.max(0, diffDays(dayKey(), start) + 1) / diffDays(end, start));
  const champ = visible.map((m) => ({ m, p: m.uid === me ? (month ? mine.stats?.prevMonth?.points : mine.stats?.prev?.points) || 0 : prevOf(m, period, key) })).sort((a, b) => b.p - a.p)[0];
  const last = month ? (s.kv.seasons || []).find((x) => x.id === `season:${shiftMonth(key, -1)}`) : null;
  const refresh = async () => { setBusy(true); await loadClassroom({ force: true }); setBusy(false); };
  const val = (v) => `${Number(v).toLocaleString('fr-FR')} ${C.unit}`;
  const podium = ranked.slice(0, 3);
  const switchTo = (p) => { setPeriod(p); history.replaceState(history.state, '', p === 'month' ? '#/classe?tab=rank&p=month' : '#/classe?tab=rank'); };
  return (
    <div class="rank">
      <div class="seg period-seg" role="tablist">
        <button role="tab" aria-selected={!month} class={!month ? 'on' : ''} onClick={() => switchTo('week')}>Cette semaine</button>
        <button role="tab" aria-selected={month} class={month ? 'on' : ''} onClick={() => switchTo('month')}>{seasonEmoji(monthKey(s.today))} Saison du mois</button>
      </div>
      <div class="rank-top">
        <div class="grow" style={{ minWidth: 0 }}>
          <h2 style={{ margin: 0 }}>{month ? seasonName(key) : 'Classement de la semaine'}</h2>
          <div class="tiny faint">{month ? 'Remise à zéro le 1er du mois' : 'Remis à zéro chaque lundi'} · {left <= 1 ? 'dernier jour !' : `encore ${left} jours`}</div>
        </div>
        <button class="btn ghost small" onClick={refresh} disabled={busy} aria-label="Actualiser"><Icon name="refresh" size={15} /> <span class="hide-xs">{busy ? '…' : 'Actualiser'}</span></button>
      </div>
      <div class="period-bar" aria-hidden="true"><span style={{ width: `${Math.round(progress * 100)}%` }} /></div>
      {month && (
        <div class="season-prizes">
          <span><b>🥇 {SEASON_PODIUM_HX[0]}</b> HX</span><span><b>🥈 {SEASON_PODIUM_HX[1]}</b></span><span><b>🥉 {SEASON_PODIUM_HX[2]}</b></span>
          <span class="tiny">+{SEASON_PARTICIPATION_HX} HX pour tous dès {SEASON_MIN_POINTS} pts</span>
        </div>
      )}
      <div class="seg rank-cats">{CATS.filter((x) => !(s.kv.settings.sober && x.id === 'flame')).map((x) => <button class={cat === x.id ? 'on' : ''} onClick={() => setCat(x.id)}><Icon name={x.icon} size={15} /> {x.label}</button>)}</div>
      {cat === 'points' && <p class="tiny faint rank-note">1 point par point d’XP (exercices et cartes) et par minute de concentration.{month ? ' Les récompenses de la saison se jouent sur les points.' : ''}</p>}
      {cat === 'flame' && <p class="tiny faint rank-note">Série de jours de travail en cours.</p>}
      {last && cat === 'points' && (
        <div class="season-last">
          <span class="season-last-ic">{last.rank && last.rank <= 3 ? ['🥇', '🥈', '🥉'][last.rank - 1] : '🏅'}</span>
          <span class="grow small">{seasonName(last.month)} : {last.rank ? <b>{last.rank === 1 ? '1ʳᵉ' : `${last.rank}ᵉ`} sur {last.of}</b> : 'terminée'} avec {last.points.toLocaleString('fr-FR')} pts</span>
          {last.hx > 0 && <b class="small hx-gain">+{last.hx} HX</b>}
        </div>
      )}
      {champ && champ.p > 0 && cat === 'points' && (
        <button class="champ" onClick={() => openProfile(champ.m.uid)}>
          <span><Glyph e="👑" /></span><span class="grow">{month ? `Champion·ne de la ${seasonName(shiftMonth(key, -1)).toLowerCase()}` : 'Champion·ne de la semaine dernière'} : <b><Name m={champ.m} /></b></span><b class="small">{champ.p.toLocaleString('fr-FR')} pts</b>
        </button>
      )}
      {!ranked.length ? (
        <div class="card tint small center" style={{ marginTop: 14 }}>Personne n’a encore marqué de points {month ? 'cette saison' : 'cette semaine'}. Fais ta séance du jour pour prendre la tête !</div>
      ) : (
        <>
          <div class="podium">
            {[1, 0, 2].map((i) => podium[i] && (
              <button class={`pod pod-${i + 1} ${podium[i].m.uid === me ? 'me' : ''}`} onClick={() => openProfile(podium[i].m.uid)}>
                <span class="pod-medal">{['🥇', '🥈', '🥉'][i]}</span>
                <FramedAvatar m={podium[i].m} size={i === 0 ? 64 : 50} />
                <b class="pod-name"><Name m={podium[i].m} /></b>
                <span class="pod-val">{val(podium[i].v)}</span>
                <span class="pod-step">{i + 1}</span>
              </button>
            ))}
          </div>
          {(ranked.length > 3 || zero.length > 0) && (
            <div class="card rank-list">
              {ranked.slice(3).map((r, i) => <RankRow r={r} n={i + 4} me={me} val={val} />)}
              {zero.map((r) => <RankRow r={r} n={null} me={me} val={val} />)}
            </div>
          )}
          {myIdx > 0 && <p class="small center rank-gap">Tu es <b>{myIdx + 1}ᵉ</b> sur {ranked.length}. Encore <b>{val(ranked[myIdx - 1].v - ranked[myIdx].v + 1)}</b> pour passer devant {String(ranked[myIdx - 1].m.name).split(' ')[0]} !</p>}
          {myIdx === 0 && ranked.length > 1 && <p class="small center rank-gap">Tu mènes {month ? 'la saison' : 'la semaine'} avec <b>{val(ranked[0].v - ranked[1].v)}</b> d’avance 🔥</p>}
        </>
      )}
      {s.kv.settings.profile?.hidden && <p class="tiny faint center" style={{ marginTop: 10 }}><Glyph e="🔒" /> Ton profil est privé : les autres ne te voient pas dans le classement{month ? ' (et tu ne peux pas gagner le podium de la saison)' : ''}.</p>}
      <p class="tiny faint center" style={{ marginTop: 12 }}>Touche un camarade pour voir son profil. Les chiffres des autres se mettent à jour quand ils ouvrent Epsilon.</p>
    </div>
  );
}

function RankRow({ r, n, me, val }) {
  return (
    <button class={`rank-row ${r.m.uid === me ? 'me' : ''} ${n == null ? 'zero' : ''}`} onClick={() => openProfile(r.m.uid)}>
      <span class="rank-n">{n ?? '–'}</span>
      <FramedAvatar m={r.m} size={34} />
      <span class="grow rank-name"><Name m={r.m} />{r.m.uid === me && <span class="faint"> (toi)</span>}</span>
      <b class="rank-v">{n == null ? '—' : val(r.v)}</b>
    </button>
  );
}
