import { useEffect, useState } from 'preact/hooks';
import { useStore } from './lib/store.js';
import { Icon } from './components/Icon.jsx';
import { Flame } from './components/Flame.jsx';
import { Toasts } from './components/Toasts.jsx';
import { Home } from './screens/Home.jsx';
import { Session, Practice } from './screens/Session.jsx';
import { Library } from './screens/Library.jsx';
import { Chapter } from './screens/Chapter.jsx';
import { Progress } from './screens/Progress.jsx';
import { Settings } from './screens/Settings.jsx';
import { Reader } from './screens/Reader.jsx';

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
  ['library', 'book', 'Bibliothèque'],
  ['progress', 'chart', 'Progrès'],
  ['settings', 'gear', 'Réglages'],
];

export function App() {
  const ready = useStore((s) => s.ready);
  const streak = useStore((s) => s.game?.streak ?? 0);
  const { parts, query } = useRoute();
  const [top, arg] = parts;

  if (!ready) {
    return <div style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh' }}><Flame streak={1} size={64} /></div>;
  }

  let screen, wide = false;
  switch (top) {
    case 'session': screen = <Session />; break;
    case 'ex': screen = <Practice id={arg} />; break;
    case 'library': screen = <Library query={query} />; break;
    case 'chapter': screen = <Chapter chapterKey={arg} />; break;
    case 'progress': screen = <Progress />; wide = true; break;
    case 'settings': screen = <Settings />; break;
    case 'read': screen = <Reader docId={arg} />; break;
    default: screen = <Home />;
  }
  const activeTab = ['chapter', 'read'].includes(top) ? 'library' : top || '';

  return (
    <div class="app">
      <nav class="nav">
        <div class="brand"><Flame streak={Math.max(1, streak)} size={26} animate={false} /> Braise</div>
        {TABS.map(([path, icon, label]) => (
          <a href={`#/${path}`} class={activeTab === path ? 'on' : ''}>
            <Icon name={icon} size={23} stroke={activeTab === path ? 2.4 : 2} />
            {label}
          </a>
        ))}
      </nav>
      <main class={`main ${wide ? 'wide' : ''}`}>{screen}</main>
      <Toasts />
    </div>
  );
}
