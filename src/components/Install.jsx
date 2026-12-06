import { useState } from 'preact/hooks';
import { useInstall, promptInstall, isIOSSafari } from '../lib/install.js';
import { Icon } from './Icon.jsx';
import { Sheet } from './Toasts.jsx';
import { Flame } from './Flame.jsx';

const ShareIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style={{ verticalAlign: '-4px', color: '#2f80ed' }}>
    <path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
  </svg>
);

export function InstallSteps({ state }) {
  if (state === 'ios') {
    return (
      <div class="steps">
        {!isIOSSafari() && <div><b>!</b><span>Ouvre d’abord cette page dans <strong>Safari</strong> (c’est le plus fiable sur iPhone).</span></div>}
        <div><b>1</b><span>Touche le bouton <strong>Partager</strong> <ShareIcon /> en bas de l’écran (ou en haut sur iPad).</span></div>
        <div><b>2</b><span>Fais défiler et choisis <strong>« Sur l’écran d’accueil »</strong>.</span></div>
        <div><b>3</b><span>Touche <strong>Ajouter</strong> : l’icône Braise 🔥 apparaît avec tes autres applis.</span></div>
        <div><b>💡</b><span>Importe tes fiches <em>depuis l’appli installée</em> : sur iPhone, Safari et l’appli ne partagent pas leurs données.</span></div>
      </div>
    );
  }
  return (
    <div class="steps">
      <div><b>1</b><span>Ouvre le menu du navigateur (<strong>⋮</strong> en haut à droite sur Chrome).</span></div>
      <div><b>2</b><span>Choisis <strong>« Installer l’application »</strong> ou <strong>« Ajouter à l’écran d’accueil »</strong>.</span></div>
      <div><b>3</b><span>Confirme : Braise s’ouvre ensuite en plein écran, même sans internet.</span></div>
    </div>
  );
}

/** Bouton / carte d'installation. variant = 'card' (accueil) ou 'row' (réglages). */
export function InstallPrompt({ variant = 'card', onDismiss }) {
  const state = useInstall();
  const [help, setHelp] = useState(false);
  if (state === 'installed') {
    return variant === 'row' ? <div class="small muted">✅ Braise est installée sur cet appareil.</div> : null;
  }
  const act = async () => {
    if (state === 'prompt') await promptInstall();
    else if (state === 'manual' && !/Android/i.test(navigator.userAgent)) location.hash = '#/telecharger';
    else setHelp(true);
  };
  return (
    <>
      {variant === 'card' ? (
        <div class="card install-card rise">
          <img src="braise-icon-192.png" alt="" width="52" height="52" style={{ borderRadius: 14 }} />
          <div class="grow">
            <b>Installe Braise sur ton {/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'téléphone' : 'ordinateur'}</b>
            <div class="small muted">Une icône sur l’écran d’accueil, en plein écran, même hors-ligne.</div>
            <div class="row" style={{ marginTop: 10 }}>
              <button class="btn primary small" onClick={act}><Icon name="download" size={16} /> Installer</button>
              <a class="btn ghost small" href="#/telecharger">Autres appareils</a>
              {onDismiss && <button class="btn ghost small" onClick={onDismiss}>Plus tard</button>}
            </div>
          </div>
        </div>
      ) : (
        <div class="stack">
          <div class="small muted">Ajoute Braise à ton écran d’accueil pour l’ouvrir comme une vraie appli, en plein écran et même sans connexion.</div>
          <button class="btn primary" style={{ alignSelf: 'flex-start' }} onClick={act}><Icon name="download" size={18} /> Installer l’appli</button>
        </div>
      )}
      {help && (
        <Sheet onClose={() => setHelp(false)}>
          <div class="center"><Flame streak={1} size={44} /></div>
          <h2 class="center" style={{ marginTop: 8 }}>Ajouter à l’écran d’accueil</h2>
          <InstallSteps state={state} />
          <button class="btn primary big" onClick={() => setHelp(false)}>Compris</button>
        </Sheet>
      )}
    </>
  );
}
