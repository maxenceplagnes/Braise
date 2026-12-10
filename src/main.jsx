import { render } from 'preact';
import { installErrorNet } from './lib/errors.js';
import './lib/px.js';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/700.css';
import './styles.css';
import { App } from './app.jsx';
import { init } from './lib/store.js';
import { askPersistentStorage } from './lib/install.js';

// taille du texte appliquée avant le premier affichage (pas de saut à l'ouverture)
try { const ts = Number(localStorage.getItem('braise-ts')); if (ts > 0.5 && ts < 2) document.documentElement.style.setProperty('--ts', String(ts)); } catch { /* rien */ }
installErrorNet();
init();
askPersistentStorage();
render(<App />, document.getElementById('root'));

// Mode hors-ligne + installation (PWA)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({
    immediate: true,
    // une appli installée reste souvent ouverte en arrière-plan : on vérifie
    // s'il existe une nouvelle version à chaque retour dessus, et toutes les heures
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const check = () => { if (navigator.onLine) reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      setInterval(check, 60 * 60 * 1000);
    },
  }));
}
