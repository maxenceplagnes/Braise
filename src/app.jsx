import { startPresence } from './lib/presence.js';
const Resources = lazyScreen(() => import('./screens/Resources.jsx'), 'Resources');
import { useEffect, useState } from 'preact/hooks';
import { useStore } from './lib/store.js';
import { startNav } from './lib/nav.js';
import { Icon } from './components/Icon.jsx';
import { NavBubble } from './components/NavBubble.jsx';
import { Flame } from './components/Flame.jsx';
import { levelFor } from './lib/game.js';
import { isStandalone } from './lib/install.js';
import { Toasts } from './components/Toasts.jsx';
import { AskHost } from './components/Ask.jsx';
import { NewsPop } from './components/NewsPop.jsx';
import { Home } from './screens/Home.jsx';
import { Session, Practice, Drill } from './screens/Session.jsx';
import { Library } from './screens/Library.jsx';
import { Chapter } from './screens/Chapter.jsx';
const Stats = lazyScreen(() => import('./screens/Stats.jsx'), 'Stats');
import { Deck, Review } from './screens/Cards.jsx';
const Settings = lazyScreen(() => import('./screens/Settings.jsx'), 'Settings');
const Feedback = lazyScreen(() => import('./screens/Feedback.jsx'), 'Feedback');
const Reader = lazyScreen(() => import('./screens/Reader.jsx'), 'Reader');
const English = lazyScreen(() => import('./screens/English.jsx'), 'English');
const Colle = lazyScreen(() => import('./screens/Colle.jsx'), 'Colle');
const EnglishDeck = lazyScreen(() => import('./screens/EnglishDeck.jsx'), 'EnglishDeck');
const Shop = lazyScreen(() => import('./screens/Shop.jsx'), 'Shop');
const Colles = lazyScreen(() => import('./screens/Colles.jsx'), 'Colles', true);
const ProgrammePage = lazyScreen(() => import('./screens/Colles.jsx'), 'ProgrammePage');
const FrenchText = lazyScreen(() => import('./screens/Francais.jsx'), 'FrenchText');
const SciColle = lazyScreen(() => import('./screens/SciColle.jsx'), 'SciColle');
const SI = lazyScreen(() => import('./screens/SI.jsx'), 'SI');
const Exam = lazyScreen(() => import('./screens/Exam.jsx'), 'Exam');
const Planning = lazyScreen(() => import('./screens/Planning.jsx'), 'Planning');
import { Welcome, Join } from './screens/Account.jsx';
const MindMap = lazyScreen(() => import('./screens/MindMap.jsx'), 'MindMap');
const Download = lazyScreen(() => import('./screens/Download.jsx'), 'Download');
import { Focus, FocusRunner, FocusNav, FocusPill } from './screens/Focus.jsx';
import { SearchPalette, openSearch } from './components/Search.jsx';
import { DropZone } from './components/DropZone.jsx';
import { Tour } from './components/Tour.jsx';
const Classe = lazyScreen(() => import('./screens/Classe.jsx'), 'Classe', true);
import { ProfileHost, openProfile } from './components/Profile.jsx';
import { startSocial } from './lib/social.js';
import { startChat, useChat, unreadCount } from './lib/chat.js';
const Gammes = lazyScreen(() => import('./screens/Gammes.jsx'), 'Gammes');
const Games = lazyScreen(() => import('./screens/Games.jsx'), 'Games');
const Qcm = lazyScreen(() => import('./screens/Qcm.jsx'), 'Qcm');
const Mistakes = lazyScreen(() => import('./screens/Mistakes.jsx'), 'Mistakes');
const Timetable = lazyScreen(() => import('./screens/Timetable.jsx'), 'Timetable');
const Theme = lazyScreen(() => import('./screens/Theme.jsx'), 'Theme');
const Info = lazyScreen(() => import('./screens/Info.jsx'), 'Info');
const Philo = lazyScreen(() => import('./screens/Philo.jsx'), 'Philo');
const Synthese = lazyScreen(() => import('./screens/Synthese.jsx'), 'Synthese');
const Ecoute = lazyScreen(() => import('./screens/Ecoute.jsx'), 'Ecoute');
const Culture = lazyScreen(() => import('./screens/Culture.jsx'), 'Culture');
const Tournures = lazyScreen(() => import('./screens/Tournures.jsx'), 'Tournures');
const Concours = lazyScreen(() => import('./screens/Concours.jsx'), 'Concours');
const Outils = lazyScreen(() => import('./screens/Outils.jsx'), 'Outils', true);
const Ecolle = lazyScreen(() => import('./screens/Ecolle.jsx'), 'Ecolle');
const Resultats = lazyScreen(() => import('./screens/Resultats.jsx'), 'Resultats');
const Nouveautes = lazyScreen(() => import('./screens/Nouveautes.jsx'), 'Nouveautes');
const Pronote = lazyScreen(() => import('./screens/Pronote.jsx'), 'Pronote');
const Bilan = lazyScreen(() => import('./screens/Bilan.jsx'), 'Bilan');
const Methodes = lazyScreen(() => import('./screens/Methodes.jsx'), 'Methodes');
import { MascotHost } from './components/Mascot.jsx';
import { Ambience } from './lib/ambience.js';
import { safeImg } from './lib/safe.js';
import { Guard } from './components/Guard.jsx';
import { OtherAccount } from './components/AccountGuard.jsx';
import { lazyScreen, preloadScreens } from './components/Lazy.jsx';
import { startFeel } from './lib/feel.js';
import { Skeleton } from './components/Skeleton.jsx';

/** Le stockage de l'appareil ne répond pas : on l'explique, avec de quoi s'en sortir. */
function BootError({ message }) {
  return (
    <div class="boot-error">
      <img src="./logo-mark.png" alt="Epsilon" width="72" height="72" />
      <h1>Epsilon n’arrive pas à ouvrir tes données</h1>
      <p class="muted">Raison : {message}.</p>
      <ul class="small muted">
        <li>Ferme les autres onglets ou fenêtres d’Epsilon, puis recharge.</li>
        <li>En navigation privée, certains navigateurs bloquent le stockage : ouvre Epsilon normalement.</li>
        <li>Si l’appareil est plein, libère un peu de place.</li>
      </ul>
      <p class="small muted">Rien n’est effacé : tes révisions sont toujours là (et sur ton compte si tu es connecté).</p>
      <button class="btn primary" onClick={() => location.reload()}>Recharger</button>
    </div>
  );
}

// un « % » mal formé dans l'adresse (lien tronqué) ne doit pas empêcher l'appli de s'ouvrir
const decodePart = (p) => { try { return decodeURIComponent(p); } catch { return p; } };

function useRoute() {
  const read = () => {
    const [path, qs] = (location.hash.slice(1) || '/').split('?');
    return { parts: path.split('/').filter(Boolean).map(decodePart), query: new URLSearchParams(qs || '') };
  };
  const [r, setR] = useState(read);
  useEffect(() => startNav(() => setR(read())), []);
  useEffect(startFeel, []);
  return r;
}

const TABS = [
  ['', 'home', 'Aujourd’hui'],
  ['library', 'book', 'Fiches'],
  ['outils', 'tools', 'Outils'],
  ['colles', 'mic', 'Colle'],
  ['stats', 'chart', 'Stats', 'desk-only'],
  ['planning', 'calendar', 'Planning', 'desk-only'],
  ['ressources', 'folder', 'Ressources', 'desk-only'],
  ['shop', 'bag', 'Boutique', 'desk-only'],
  ['settings', 'gear', 'Réglages', 'desk-only'],
];

/** Onglet « Classe », toujours là : la classe (chat, messages non lus) ou, sans classe, la rejoindre. */
function ChatNav({ active }) {
  const s = useStore();
  const c = useChat();
  useEffect(() => { startChat(); startSocial(); startPresence(); preloadScreens(); if (localStorage.getItem('braise-pronote')) import('./lib/pronote.js').then((m) => m.startPronote()).catch(() => {}); if (localStorage.getItem('braise-ecolle')) import('./lib/ecolle.js').then((m) => m.startEcolle()).catch(() => {}); }, []);
  const { n, mentions } = active || !s.kv.settings.classCode ? { n: 0, mentions: 0 } : unreadCount(c);
  return (
    <a href="#/classe" class={`nav-chat ${active ? 'on' : ''}`} title={s.kv.settings.classCode ? 'Ta classe : discussion, classement, membres' : 'Rejoindre ta classe (code ou QR code)'}>
      <span class="nav-ic"><Icon name="chat" size={23} stroke={active ? 2.4 : 2} />{n > 0 && <span class={`nav-badge ${mentions ? 'ment' : ''}`}>{mentions ? '@' : n > 99 ? '99+' : n}</span>}</span>
      Classe
    </a>
  );
}

/** Bas de la barre latérale (ordinateur) : profil, série, niveau, HX. */
function NavFoot() {
  const user = useStore((s) => s.user);
  const game = useStore((s) => s.game);
  const hx = useStore((s) => s.hx.balance);
  const lv = levelFor(game?.xp || 0);
  const installed = isStandalone();
  const sober = useStore((s) => !!s.kv.settings.sober);
  return (
    <div class="nav-foot">
      <a class="nav-me" href="#/stats?tab=trophies" title={user ? 'Mon profil' : 'Ta progression'} onClick={user ? (e) => { e.preventDefault(); openProfile(user.uid); } : undefined}>
        {safeImg(user?.photo) ? <img src={safeImg(user.photo)} alt="" width="38" height="38" referrerpolicy="no-referrer" /> : <span class="nav-av">{sober ? (user?.name || 'T')[0].toUpperCase() : <Flame streak={Math.max(1, game?.streak || 0)} size={24} animate={false} />}</span>}
        <span class="grow" style={{ minWidth: 0 }}>
          <b>{user?.name?.split(' ')[0] || 'Toi'}</b>
          <small>{sober ? 'Ma progression' : <>Niveau {lv.level} · {game?.streak || 0} j 🔥 · {hx} HX</>}</small>
          {!sober && <span class="nav-lv"><i style={{ width: `${Math.round(lv.progress * 100)}%` }} /></span>}
        </span>
      </a>
      {!installed && <a class="kbd-hint" href="#/telecharger" title="Installer Epsilon sur ce PC ou un autre appareil"><Icon name="download" size={16} /> Installer l’appli</a>}
    </div>
  );
}

// Pages d'accueil d'un outil : toute la largeur sur ordinateur. Dès qu'on lit,
// qu'on répond ou qu'on rédige, la page redevient une colonne centrée.
const HUBS = new Set(['deck', 'resultats', 'nouveautes', 'ecolle', 'pronote', 'erreurs', 'theme', 'philo', 'synthese', 'tournures', 'culture', 'ecoute', 'methodes', 'concours', 'info', 'si', 'jeux', 'qcm', 'gammes']);
const isHub = (top, arg, query) => HUBS.has(top) && (!arg || top === 'deck' || (top === 'gammes' && arg === 'elements') || (top === 'culture' && ['test', 'o'].includes(arg))) && !(top === 'jeux' && query.get('game') && query.get('game') !== 'courbes');

export function App() {
  const ready = useStore((s) => s.ready);
  const bootError = useStore((s) => s.bootError);
  const streak = useStore((s) => s.game?.streak ?? 0);
  const sober = useStore((s) => !!s.kv.settings.sober);
  const { parts, query } = useRoute();
  const [top, arg, sub] = parts;

  // ordinateur : Alt+1…7 pour changer d'onglet
  useEffect(() => {
    const on = (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
      const n = parseInt(e.code?.replace('Digit', '') || e.key, 10);
      if (n >= 1 && n <= TABS.length) { e.preventDefault(); location.hash = `#/${TABS[n - 1][0]}`; }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  // les cinq pages principales : on y change d'onglet en glissant de côté
  useEffect(() => { document.documentElement.classList.toggle('tab-root', ['', 'library', 'outils', 'cards', 'colles', 'classe', 'chat'].includes(top || '')); }, [top]);

  if (!ready && bootError) return <BootError message={bootError} />;
  if (!ready) {
    return <div class="app"><main class="main"><Skeleton /></main></div>;
  }

  let screen, wide = false, narrow = false;
  switch (top) {
    case 'session': screen = <Session query={query} key={query.get('s') || ''} />; break;
    case 'ex': screen = <Practice id={arg} />; break;
    case 'drill': screen = <Drill query={query} key={location.hash} />; break;
    case 'library': screen = <Library query={query} />; break;
    case 'chapter': screen = <Chapter chapterKey={arg} />; break;
    case 'bilan': screen = <Bilan query={query} key={query.get('w') || ''} />; narrow = true; break;
    case 'progress':
    case 'stats': screen = <Stats query={query} />; wide = true; break;
    case 'cards': screen = <Outils query={query} cards key={`cards${query.get('t') || query.get('import') || ''}`} />; break;
    case 'deck': screen = arg === 'anglais' ? <EnglishDeck query={query} /> : <Deck subjectId={arg} />; narrow = true; break;
    case 'review': screen = <Review subjectId={arg} query={query} key={location.hash} />; narrow = true; break;
    case 'settings': screen = <Settings query={query} />; break;
    case 'resultats': screen = <Resultats />; narrow = true; break;
    case 'nouveautes': screen = <Nouveautes />; narrow = true; break;
    case 'ecolle': screen = <Ecolle />; narrow = true; break;
    case 'pronote': screen = <Pronote query={query} />; narrow = true; break;
    case 'avis': screen = <Feedback />; narrow = true; break;
    case 'ressources': screen = <Resources query={query} key={location.hash} />; break;
    case 'erreurs': screen = <Mistakes query={query} key={location.hash} />; narrow = true; break;
    case 'shop': screen = <Shop />; break;
    case 'english': screen = <English query={query} />; narrow = true; break;
    case 'colles': screen = <Colles query={query} />; break;
    case 'theme': screen = <Theme arg={arg} sub={sub} key={`${arg || ''}/${sub || ''}`} />; narrow = true; break;
    case 'philo': screen = <Philo arg={arg} sub={sub} key={`${arg || ''}/${sub || ''}`} />; narrow = true; break;
    case 'synthese': screen = <Synthese arg={arg} sub={sub} key={`${arg || ''}/${sub || ''}`} />; narrow = true; break;
    case 'tournures': screen = <Tournures arg={arg} sub={sub} key={`${arg || ''}/${sub || ''}`} />; narrow = true; break;
    case 'culture': screen = <Culture arg={arg} sub={sub} query={query} key={arg === 'carte' ? 'carte' : `${arg || ''}/${sub || ''}`} />; if (arg === 'carte') wide = true; else narrow = true; break;
    case 'ecoute': screen = <Ecoute arg={arg} sub={sub} key={`${arg || ''}/${sub || ''}`} />; narrow = true; break;
    case 'outils': screen = <Outils query={query} key="outils" />; break;
    case 'methodes': screen = <Methodes arg={arg} query={query} key={`${arg || ''}/${query.get('s') || ''}`} />; narrow = true; break;
    case 'concours': screen = <Concours arg={arg} sub={sub} key={`${arg || ''}/${sub || ''}`} />; narrow = true; break;
    case 'info': screen = <Info arg={arg} sub={sub} key={`${arg || ''}/${sub || ''}`} />; narrow = true; break;
    case 'prog': screen = <ProgrammePage id={arg} key={arg} />; narrow = true; break;
    case 'si': screen = <SI arg={arg} sub={sub} query={query} key={`${arg || ''}/${sub || ''}`} />; narrow = true; break;
    case 'sci': screen = <SciColle query={query} key={location.hash} />; narrow = true; break;
    case 'exam': screen = <Exam query={query} />; narrow = true; break;
    case 'mindmap': screen = <MindMap chapterKey={arg} key={arg} />; wide = true; break;
    case 'join': screen = <Join query={query} />; narrow = true; break;
    case 'focus': screen = <Focus />; wide = true; break;
    case 'edt': screen = <Timetable query={query} />; wide = true; break;
    case 'jeux': screen = <Games query={query} />; narrow = query.get('game') !== 'courbes'; break;
    case 'qcm': screen = <Qcm query={query} />; narrow = true; break;
    case 'gammes': screen = <Gammes arg={arg} query={query} key={arg || 'hub'} />; narrow = true; break;
    case 'chat': case 'classe': screen = <Classe query={top === 'chat' ? new URLSearchParams('tab=chat') : query} />; break;
    case 'install':
    case 'download':
    case 'telecharger': screen = <Download />; wide = true; break;
    case 'planning': screen = <Planning query={query} key={query.get('d') || ''} />; wide = true; break;
    case 'colle': screen = <Colle articleId={arg} query={query} key={arg} />; narrow = true; break;
    case 'fr': screen = <FrenchText textId={arg} query={query} key={arg} />; narrow = true; break;
    case 'read': screen = <Reader docId={arg} />; break;
    default: screen = <Home />; wide = true;
  }
  const hub = isHub(top, arg, query);
  const activeTab = ['chapter', 'read', 'mindmap', 'si'].includes(top) ? 'library' :  ['colle', 'fr', 'prog', 'sci', 'english'].includes(top) ? 'colles' : ['outils', 'cards', 'deck', 'review', 'exam', 'gammes', 'theme', 'info', 'philo', 'synthese', 'ecoute', 'tournures', 'culture', 'concours', 'methodes', 'qcm', 'jeux'].includes(top) ? 'outils' : top === 'progress' || top === 'erreurs' || top === 'bilan' ? 'stats' : top === 'avis' ? 'settings' : top || '';

  return (
    <div class="app">
      <div class="titlebar" aria-hidden="true" />
      <nav class="nav">
        <NavBubble active={activeTab} />
        <div class="brand"><img src="./logo-mark.png" alt="" width="30" height="30" /> Epsilon <Flame streak={Math.max(1, streak)} size={20} animate={false} /></div>
        <button class="nav-search" onClick={openSearch} title="Rechercher partout (Ctrl+K)">
          <Icon name="search" size={18} /><span class="grow">Rechercher</span><kbd>Ctrl K</kbd>
        </button>
        {TABS.filter((t) => !(sober && t[0] === 'shop')).map(([path, icon, label, cls = '']) => (
          <a href={`#/${path}`} class={`${cls} ${activeTab === path ? 'on' : ''}`} title={`${label} (Alt+${TABS.findIndex((t) => t[0] === path) + 1})`}>
            <Icon name={icon} size={23} stroke={activeTab === path ? 2.4 : 2} />
            {label}
          </a>
        ))}
        <ChatNav active={top === 'chat' || top === 'classe'} />
        <FocusNav active={top === 'focus'} />
        <NavFoot />
      </nav>
      <main class={`main ${wide ? 'wide' : ''} ${hub ? 'hub' : narrow ? 'narrow' : ''} page-${top || 'home'}`}><Guard name={top || 'accueil'} key={top || 'home'} reset={location.hash}>{screen}</Guard></main>
      <Guard quiet name="concentration"><FocusRunner /><FocusPill hidden={top === 'focus'} /></Guard>
      <Guard quiet name="recherche"><SearchPalette /></Guard>
      <Guard quiet name="dépôt"><DropZone /></Guard>
      <Guard quiet name="visite"><Tour /></Guard>
      <Guard quiet name="profil"><ProfileHost /></Guard>
      <Guard quiet name="mascotte"><MascotHost /></Guard>
      <Guard quiet name="ambiance"><Ambience /></Guard>
      <Guard quiet name="autre compte"><OtherAccount /></Guard>
      <Toasts />
      <Guard quiet name="nouveautés"><NewsPop /></Guard>
      <AskHost />
      {!['telecharger', 'install', 'download'].includes(top) && <Guard quiet name="accueil-compte"><Welcome route={top} /></Guard>}
    </div>
  );
}
