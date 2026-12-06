// Onglet « Classe » : discussion, classement de la semaine et membres.
import { useEffect, useState } from 'preact/hooks';
import { useStore, loadClassroom } from '../lib/store.js';
import { useChat, unreadCount } from '../lib/chat.js';
import { weekKey, weekOf, prevPointsOf } from '../lib/social.js';
import { addDays, diffDays, dayKey } from '../lib/dates.js';
import { ChatRoom, ClassGate, NotifyToggle } from './Chat.jsx';
import { MembersPanel } from './Account.jsx';
import { FramedAvatar, Name, openProfile, memberData } from '../components/Profile.jsx';
import { Icon } from '../components/Icon.jsx';

const TABS = [['chat', 'Discussion', 'chat'], ['rank', 'Classement', 'trophy'], ['members', 'Membres', 'gear']];

export function Classe({ query }) {
  const s = useStore();
  const c = useChat();
  const gate = ClassGate();
  const tab = TABS.some((t) => t[0] === query.get('tab')) ? query.get('tab') : 'chat';
  useEffect(() => { if (s.user && s.kv.settings.classCode) loadClassroom(); }, [s.user?.uid, s.kv.settings.classCode]);
  if (gate) return gate;
  const cls = s.classroom || {};
  const members = cls.members?.filter((m) => !(cls.banned || []).includes(m.uid)) || [];
  const unread = tab === 'chat' ? 0 : unreadCount(c).n;
  return (
    <div class={`classe ${tab === 'chat' ? 'full' : ''}`}>
      <header class="chat-head">
        <span class="chat-ic">🎒</span>
        <div class="grow" style={{ minWidth: 0 }}>
          <h1 class="chat-title">{cls.name || s.kv.settings.className || 'Ma classe'}</h1>
          <span class="chat-sub tiny">{members.length ? `${members.length} membre${members.length > 1 ? 's' : ''}` : 'Classe'}{cls.me?.owner ? ' · tu es le créateur' : cls.me?.admin ? ' · admin' : ''}</span>
        </div>
        <button class="me-chip" onClick={() => openProfile(s.user.uid)} title="Mon profil">
          <FramedAvatar m={memberData(s.user.uid, s)} size={34} />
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
      {tab === 'chat' && <ChatRoom c={c} />}
      {tab === 'rank' && <Ranking />}
      {tab === 'members' && <div class="card" style={{ marginTop: 12 }}><MembersPanel compact /></div>}
    </div>
  );
}

const CATS = [
  { id: 'points', label: 'Points', unit: 'pts', get: (w) => w.points, icon: '🏆' },
  { id: 'ex', label: 'Exercices', unit: 'exos', get: (w) => w.ex, icon: '📝' },
  { id: 'cards', label: 'Cartes', unit: 'cartes', get: (w) => w.cards, icon: '🃏' },
  { id: 'focus', label: 'Concentration', unit: 'min', get: (w) => w.focus, icon: '🍅' },
  { id: 'flame', label: 'Flamme', unit: 'j', get: (w, m) => m.stats?.streak || 0, icon: '🔥' },
];

function Ranking() {
  const s = useStore();
  const [cat, setCat] = useState('points');
  const [busy, setBusy] = useState(false);
  const cls = s.classroom || {};
  const me = s.user.uid;
  const wk = weekKey(s.today);
  const C = CATS.find((x) => x.id === cat);
  // moi : statistiques calculées en direct ; les autres : ce qu'ils ont publié
  const mine = memberData(me, s);
  const others = (cls.members || []).filter((m) => m.uid !== me && !(cls.banned || []).includes(m.uid));
  const people = [{ ...mine, uid: me, hiddenMe: !!s.kv.settings.profile?.hidden }, ...others];
  const visible = people.filter((m) => m.stats && (m.uid === me || !m.profile?.hidden));
  const rows = visible.map((m) => ({ m, v: C.get(weekOf(m, wk), m) })).sort((a, b) => b.v - a.v || String(a.m.name).localeCompare(String(b.m.name), 'fr'));
  const ranked = rows.filter((r) => r.v > 0);
  const zero = rows.filter((r) => r.v <= 0);
  const myIdx = ranked.findIndex((r) => r.m.uid === me);
  const left = diffDays(addDays(wk, 7), dayKey());
  const champ = people.filter((m) => m.stats && (m.uid === me || !m.profile?.hidden)).map((m) => ({ m, p: m.uid === me ? (mine.stats?.prev?.points || 0) : prevPointsOf(m, wk) })).sort((a, b) => b.p - a.p)[0];
  const refresh = async () => { setBusy(true); await loadClassroom(); setBusy(false); };
  const val = (v) => `${Number(v).toLocaleString('fr-FR')} ${C.unit}`;
  const podium = ranked.slice(0, 3);
  return (
    <div class="rank">
      <div class="rank-top">
        <div>
          <h2 style={{ margin: 0 }}>Classement de la semaine</h2>
          <div class="tiny faint">Remis à zéro chaque lundi · {left <= 1 ? 'dernier jour !' : `encore ${left} jours`}</div>
        </div>
        <button class="btn ghost small" onClick={refresh} disabled={busy}><Icon name="refresh" size={15} /> {busy ? '…' : 'Actualiser'}</button>
      </div>
      <div class="seg rank-cats">{CATS.map((x) => <button class={cat === x.id ? 'on' : ''} onClick={() => setCat(x.id)}>{x.icon} {x.label}</button>)}</div>
      {cat === 'points' && <p class="tiny faint" style={{ margin: '8px 2px 0' }}>1 point par point d’XP (exercices et cartes) et par minute de concentration.</p>}
      {cat === 'flame' && <p class="tiny faint" style={{ margin: '8px 2px 0' }}>Série de jours de travail en cours.</p>}
      {champ && champ.p > 0 && cat === 'points' && (
        <button class="champ" onClick={() => openProfile(champ.m.uid)}>
          <span>👑</span><span class="grow">Champion·ne de la semaine dernière : <b><Name m={champ.m} /></b></span><b class="small">{champ.p.toLocaleString('fr-FR')} pts</b>
        </button>
      )}
      {!ranked.length ? (
        <div class="card tint small center" style={{ marginTop: 14 }}>Personne n’a encore marqué de points cette semaine. Fais ta séance du jour pour prendre la tête !</div>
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
          <div class="card rank-list">
            {ranked.slice(3).map((r, i) => <RankRow r={r} n={i + 4} me={me} val={val} />)}
            {ranked.length <= 3 && !zero.length && <p class="tiny faint center" style={{ margin: 4 }}>Que {ranked.length} sur le podium cette semaine.</p>}
            {zero.map((r) => <RankRow r={r} n={null} me={me} val={val} />)}
          </div>
          {myIdx > 2 && <p class="small center" style={{ marginTop: 10 }}>Tu es <b>{myIdx + 1}ᵉ</b> sur {ranked.length}. Encore <b>{val(ranked[myIdx - 1].v - ranked[myIdx].v + 1)}</b> pour passer devant {ranked[myIdx - 1].m.name.split(' ')[0]} !</p>}
        </>
      )}
      {s.kv.settings.profile?.hidden && <p class="tiny faint center" style={{ marginTop: 10 }}>🔒 Ton profil est privé : les autres ne te voient pas dans le classement.</p>}
      <p class="tiny faint center" style={{ marginTop: 12 }}>Touche un camarade pour voir son profil. Les chiffres des autres se mettent à jour quand ils ouvrent Braise.</p>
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
