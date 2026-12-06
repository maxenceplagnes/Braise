import { useEffect, useState } from 'preact/hooks';
import { useStore } from './lib/store.js';
import { Icon } from './components/Icon.jsx';
import { Flame } from './components/Flame.jsx';
import { Toasts } from './components/Toasts.jsx';
import { Home } from './screens/Home.jsx';
import { Session, Practice } from './screens/Session.jsx';
import { Library } from './screens/Library.jsx';
import { Chapter } from './screens/Chapter.jsx';
import { Stats } from './screens/Stats.jsx';
import { Cards, Deck, Review } from './screens/Cards.jsx';
import { Settings } from './screens/Settings.jsx';
import { Reader } from './screens/Reader.jsx';
import { English } from './screens/English.jsx';
import { Colle } from './screens/Colle.jsx';
import { EnglishDeck } from './screens/EnglishDeck.jsx';
import { Shop } from './screens/Shop.jsx';
import { Colles, ProgrammePage } from './screens/Colles.jsx';
import { SciColle } from './screens/SciColle.jsx';
import { Exam } from './screens/Exam.jsx';
import { Planning } from './screens/Planning.jsx';
import { Welcome, Join } from './screens/Account.jsx';
import { MindMap } from './screens/MindMap.jsx';
import { Download } from './screens/Download.jsx';

function useRoute() {
  const read = () => {
    const [path, qs] = (location.hash.slice(1) || '/').split('?');
    return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(qs || '') };
  };
  const [r, setR] = useState(read);
  useEffect(() => {
    const on = () => { setR(read()); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}

const TABS = [
  ['', 'home', 'Aujourd’hui'],
  ['library', 'book', 'Fiches'],
  ['cards', 'cards', 'Cartes'],
  ['colles', 'mic', 'Colle'],
  ['stats', 'chart', 'Stats'],
  ['planning', 'calendar', 'Planning', 'desk-only'],
  ['settings', 'gear', 'Réglages', 'desk-only'],
];

export function App() {
  const ready = useStore((s) => s.ready);
  const streak = useStore((s) => s.game?.streak ?? 0);
  const { parts, query } = useRoute();
  const [top, arg] = parts;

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

  if (!ready) {
    return <div style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh' }}><img class="splash-logo" src="./logo-mark.png" alt="Braise" width="88" height="88" /></div>;
  }

  let screen, wide = false;
  switch (top) {
    case 'session': screen = <Session />; break;
    case 'ex': screen = <Practice id={arg} />; break;
    case 'library': screen = <Library query={query} />; break;
    case 'chapter': screen = <Chapter chapterKey={arg} />; break;
    case 'progress':
    case 'stats': screen = <Stats query={query} />; wide = true; break;
    case 'cards': screen = <Cards />; break;
    case 'deck': screen = arg === 'anglais' ? <EnglishDeck query={query} /> : <Deck subjectId={arg} />; break;
    case 'review': screen = <Review subjectId={arg} query={query} key={location.hash} />; break;
    case 'settings': screen = <Settings />; break;
    case 'shop': screen = <Shop />; break;
    case 'english': screen = <English query={query} />; break;
    case 'colles': screen = <Colles query={query} />; break;
    case 'prog': screen = <ProgrammePage id={arg} key={arg} />; break;
    case 'sci': screen = <SciColle query={query} key={location.hash} />; break;
    case 'exam': screen = <Exam query={query} />; break;
    case 'mindmap': screen = <MindMap chapterKey={arg} key={arg} />; wide = true; break;
    case 'join': screen = <Join query={query} />; break;
    case 'install':
    case 'download':
    case 'telecharger': screen = <Download />; wide = true; break;
    case 'planning': screen = <Planning query={query} key={query.get('d') || ''} />; wide = true; break;
    case 'colle': screen = <Colle articleId={arg} query={query} key={arg} />; break;
    case 'read': screen = <Reader docId={arg} />; break;
    default: screen = <Home />; wide = true;
  }
  const activeTab = ['chapter', 'read', 'mindmap'].includes(top) ? 'library' : ['deck', 'review'].includes(top) ? 'cards' : ['colle', 'prog', 'sci', 'exam', 'english'].includes(top) ? 'colles' : top === 'progress' ? 'stats' : top || '';

  return (
    <div class="app">
      <nav class="nav">
        <div class="brand"><img src="./logo-mark.png" alt="" width="30" height="30" /> Braise <Flame streak={Math.max(1, streak)} size={20} animate={false} /></div>
        {TABS.map(([path, icon, label, cls = '']) => (
          <a href={`#/${path}`} class={`${cls} ${activeTab === path ? 'on' : ''}`} title={`${label} (Alt+${TABS.findIndex((t) => t[0] === path) + 1})`}>
            <Icon name={icon} size={23} stroke={activeTab === path ? 2.4 : 2} />
            {label}
          </a>
        ))}
        <a class="kbd-hint desk-only" href="#/telecharger" title="Installer Braise sur ce PC ou un autre appareil"><Icon name="download" size={16} /> Installer l’appli</a>
      </nav>
      <main class={`main ${wide ? 'wide' : ''}`}>{screen}</main>
      <Toasts />
      {!['telecharger', 'install', 'download'].includes(top) && <Welcome />}
    </div>
  );
}
