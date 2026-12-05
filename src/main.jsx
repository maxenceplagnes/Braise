import { render } from 'preact';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/700.css';
import './styles.css';
import { App } from './app.jsx';
import { init } from './lib/store.js';
import { askPersistentStorage } from './lib/install.js';

init();
askPersistentStorage();
render(<App />, document.getElementById('root'));

// Mode hors-ligne + installation (PWA)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
}
