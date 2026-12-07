// Installation d’Epsilon depuis le site : un bouton quand le navigateur le permet,
// sinon la marche à suivre exacte pour CE navigateur (Chrome, Samsung Internet,
// Firefox, Edge, Opera, Mi Browser, Safari…), y compris depuis un navigateur intégré
// (Instagram, Snapchat…) où il faut d'abord ouvrir le vrai navigateur.
import { useEffect, useState } from 'preact/hooks';
import { useInstall, promptInstall, browserInfo, BROWSER_NAME, chromeIntent, edgeLink, alreadyInstalled } from '../lib/install.js';
import { toast } from '../lib/store.js';
import { Icon } from './Icon.jsx';
import { Sheet } from './Toasts.jsx';
import { Flame } from './Flame.jsx';

export const Steps = ({ items }) => <ol class="dl-steps">{items.map((t) => <li>{t}</li>)}</ol>;
export const InstallIco = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style={{ verticalAlign: '-3px' }}><rect x="3.5" y="4" width="17" height="13" rx="2" /><path d="M12 7.5v6M9.3 11l2.7 2.7 2.7-2.7M8 20.5h8" /></svg>
);
export const ShareIco = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#2f80ed" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style={{ verticalAlign: '-3px' }}><path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" /></svg>
);

export async function copyAppLink() {
  const url = location.origin + location.pathname;
  try { await navigator.clipboard.writeText(url); toast({ icon: '🔗', title: 'Lien copié', text: 'Colle-le dans la barre d’adresse de ton navigateur.' }); }
  catch { toast({ icon: '🔗', title: url.replace(/^https?:\/\//, ''), text: 'Recopie cette adresse dans ton navigateur.', duration: 6000 }); }
}

const CopyBtn = () => <button class="btn outline small" onClick={copyAppLink}><Icon name="link" size={15} /> Copier le lien</button>;
const ChromeBtn = ({ label = 'Ouvrir dans Chrome' }) => <a class="btn outline small" href={chromeIntent()}>{label}</a>;

/** La marche à suivre pour installer Epsilon avec le navigateur utilisé en ce moment. */
export function HereSteps() {
  const { os, browser, inApp } = browserInfo();
  const name = BROWSER_NAME[browser];
  let items, after = null;
  if (inApp) {
    items = os === 'ios' ? [
      <>Tu es dans le navigateur d’une autre appli : il ne peut pas installer Epsilon (ni te connecter à Google).</>,
      <>Touche <b>⋯</b> ou l’icône <b>boussole</b> → <b>« Ouvrir dans Safari »</b> (ou copie le lien et colle-le dans Safari).</>,
      <>Dans Safari : bouton <b>Partager</b> <ShareIco /> → <b>« Sur l’écran d’accueil »</b> → <b>Ajouter</b>.</>,
    ] : [
      <>Tu es dans le navigateur d’une autre appli : il ne peut pas installer Epsilon (ni te connecter à Google).</>,
      <>Touche le bouton ci-dessous, ou menu <b>⋮</b> → <b>« Ouvrir dans le navigateur »</b>.</>,
      <>Une fois dans ton navigateur, touche <b>Installer</b> (cette page s’affichera de nouveau).</>,
    ];
    after = <div class="row wrap install-alt">{os === 'android' && <ChromeBtn />}<CopyBtn /></div>;
  } else if (os === 'ios') {
    items = browser === 'safari' ? [
      <>Touche le bouton <b>Partager</b> <ShareIco /> (en bas sur iPhone, en haut sur iPad).</>,
      <>Fais défiler et choisis <b>« Sur l’écran d’accueil »</b>.</>,
      <>Touche <b>Ajouter</b> : l’icône Epsilon arrive avec tes autres applis.</>,
    ] : browser === 'chrome' ? [
      <>Touche le bouton <b>Partager</b> <ShareIco /> à droite de la barre d’adresse.</>,
      <>Choisis <b>« Sur l’écran d’accueil »</b> (fais défiler si besoin), puis <b>Ajouter</b>.</>,
    ] : [
      <>Ouvre le menu de {name} (<b>☰</b> ou <b>⋯</b>) → <b>Partager</b> <ShareIco />.</>,
      <>Choisis <b>« Sur l’écran d’accueil »</b>, puis <b>Ajouter</b>.</>,
    ];
    if (browser !== 'safari') after = <p class="tiny faint">Rien de tel dans le menu ? Ton iPhone est peut-être trop ancien (iOS 16.4 minimum hors Safari) : ouvre le lien dans <b>Safari</b>. <button class="linkish" onClick={copyAppLink}>Copier le lien</button></p>;
  } else if (os === 'android') {
    items = {
      chrome: [<>Touche le menu <b>⋮</b> en haut à droite.</>, <>Choisis <b>« Installer l’application »</b> (ou <b>« Ajouter à l’écran d’accueil »</b> → <b>Installer</b>).</>],
      brave: [<>Touche le menu <b>⋮</b>.</>, <>Choisis <b>« Installer l’application »</b> (ou <b>« Ajouter à l’écran d’accueil »</b>).</>],
      samsung: [<>Touche l’icône <InstallIco /> dans la barre d’adresse s’il y en a une.</>, <>Sinon : menu <b>☰</b> (en bas à droite) → <b>« Ajouter la page à »</b> → <b>« Écran d’accueil »</b>.</>],
      firefox: [<>Touche le menu <b>⋮</b>.</>, <>Choisis <b>« Ajouter à l’écran d’accueil »</b> (ou <b>« Installer »</b>), puis <b>Ajouter</b>.</>],
      edge: [<>Touche le menu <b>⋯</b> en bas de l’écran.</>, <>Choisis <b>« Ajouter au téléphone »</b> (ou <b>« Ajouter à l’écran d’accueil »</b>).</>],
      opera: [<>Touche le menu <b>⋮</b>.</>, <>Choisis <b>« Ajouter à… »</b> → <b>« Écran d’accueil »</b> (ou <b>« Installer »</b>).</>],
      miui: [<>Touche le menu <b>☰</b> en bas de l’écran.</>, <>Choisis <b>« Ajouter à l’écran d’accueil »</b> (parfois dans <b>Outils</b> ou <b>Partager</b>).</>],
    }[browser] || [<>Ouvre le menu de ton navigateur (<b>⋮</b>, <b>☰</b> ou <b>⋯</b>).</>, <>Choisis <b>« Installer l’application »</b> ou <b>« Ajouter à l’écran d’accueil »</b>.</>];
    items = [...items, <>L’icône Epsilon arrive avec tes autres applis.</>];
    after = (
      <>
        <p class="tiny faint">Xiaomi, Redmi, POCO : si l’icône n’apparaît pas, autorise les raccourcis : Paramètres → Applications → {browser === 'other' ? 'ton navigateur' : name} → Autorisations → <i>Raccourcis sur l’écran d’accueil</i>.</p>
        {!['chrome', 'brave'].includes(browser) && <p class="tiny faint">Ça ne marche pas avec {name} ? <a href={chromeIntent()}>Ouvre Epsilon dans Chrome</a>.</p>}
      </>
    );
  } else if (browser === 'firefox' || (browser === 'opera' && os !== 'android')) {
    // navigateurs d'ordinateur qui ne savent pas installer d'applis web
    items = os === 'windows' ? [
      <>{name} ne sait pas installer d’applis web, mais <b>Edge</b>, déjà présent sur tous les PC Windows, oui.</>,
      <>Ouvre Epsilon dans Edge (bouton ci-dessous), puis clique sur l’icône <InstallIco /> <b>Installer</b> de la barre d’adresse.</>,
    ] : [
      <>{name} ne sait pas installer d’applis web.</>,
      <>Copie le lien et ouvre-le dans {os === 'mac' ? <><b>Safari</b> (menu Fichier → <i>Ajouter au Dock</i>) ou <b>Chrome</b></> : <><b>Chrome</b> ou <b>Edge</b></>}.</>,
    ];
    after = (
      <>
        <div class="row wrap install-alt">{os === 'windows' && <a class="btn outline small" href={edgeLink()}>Ouvrir dans Edge</a>}<CopyBtn /></div>
        <p class="tiny faint">Ou garde {name} : glisse le cadenas 🔒 de la barre d’adresse sur ton bureau pour créer un raccourci.</p>
      </>
    );
  } else if (browser === 'safari') {
    items = [
      <>Menu <b>Fichier</b> → <b>« Ajouter au Dock… »</b> (ou bouton Partager <ShareIco /> → <i>Ajouter au Dock</i>).</>,
      <>Epsilon arrive dans le Dock et le Launchpad, dans sa propre fenêtre.</>,
    ];
    after = <p class="tiny faint">Option absente ? Elle demande macOS Sonoma (14) ou plus récent ; sinon ouvre le lien dans Chrome ou Edge.</p>;
  } else {
    items = [
      <>Clique sur l’icône <InstallIco /> <b>Installer</b> à droite de la barre d’adresse.</>,
      <>Ou menu <b>{browser === 'edge' ? '⋯' : '⋮'}</b> → {browser === 'edge' ? <><i>Applications</i> → <i>Installer ce site en tant qu’application</i></> : <><i>Caster, enregistrer et partager</i> → <i>Installer la page en tant qu’appli</i></>}.</>,
      <>Epsilon s’ouvre dans sa propre fenêtre et rejoint le menu Démarrer / le dossier Applications.</>,
    ];
  }
  return <div class="stack here-steps" style={{ gap: 8 }}><Steps items={items} />{after}</div>;
}

/** Compatibilité : l'ancienne fiche d'aide. */
export const InstallSteps = () => <HereSteps />;

/**
 * Premier passage sur le site dans le navigateur : on propose d'abord d'installer l'appli
 * (sans compte), la connexion Google viendra dans l'appli installée.
 */
export function InstallWelcome({ onContinue }) {
  const state = useInstall();
  const [done, setDone] = useState(false);
  const [already, setAlready] = useState(false);
  const { os, browser, inApp } = browserInfo();
  useEffect(() => { alreadyInstalled().then(setAlready); }, []);
  useEffect(() => {
    const f = () => setDone(true);
    window.addEventListener('appinstalled', f);
    return () => window.removeEventListener('appinstalled', f);
  }, []);
  const install = async () => { if ((await promptInstall()) === 'accepted') setDone(true); };
  const where = os === 'ios' || os === 'android' ? 'téléphone' : 'ordinateur';
  return (
    <div class="welcome-screen install-welcome">
      <div class="welcome-inner">
        <img src="./logo-mark.png" alt="" width="84" height="84" />
        <h1>{done || already ? 'Epsilon est installé' : 'Installe Epsilon'}</h1>
        {done || already ? (
          <div class="card tint">
            <b>✅ {done ? 'C’est fait !' : 'Elle est déjà sur ce ' + where + '.'}</b>
            <div class="small" style={{ marginTop: 4 }}>Ouvre Epsilon depuis {os === 'ios' || os === 'android' ? 'l’icône 🔥 de ton écran d’accueil (ou du tiroir d’applis)' : 'le menu Démarrer, le Dock ou le dossier Applications'} : c’est là que tu te connecteras avec Google.</div>
          </div>
        ) : (
          <>
            <p class="muted">Une icône sur ton {where}, en plein écran et même sans internet. Gratuit, 3 Mo, <b>sans compte</b> : tu pourras te connecter avec Google ensuite, dans l’appli.</p>
            {state === 'prompt' && !inApp ? (
              <button class="btn primary big" onClick={install}><Icon name="download" size={19} /> Installer Epsilon</button>
            ) : (
              <div class="card here-card">
                <b>{inApp ? 'Ouvre d’abord Epsilon dans ton navigateur' : `Avec ${BROWSER_NAME[browser]} :`}</b>
                <HereSteps />
              </div>
            )}
          </>
        )}
        <button class="btn ghost" onClick={onContinue}>{done || already ? 'Continuer ici quand même' : 'Continuer dans le navigateur'}</button>
        <a class="tiny" href="#/telecharger" onClick={onContinue} style={{ color: 'inherit', fontWeight: 700 }}>Installer sur un autre appareil →</a>
      </div>
    </div>
  );
}

/** Bouton / carte d'installation. variant = 'card' (accueil) ou 'row' (réglages). */
export function InstallPrompt({ variant = 'card', onDismiss }) {
  const state = useInstall();
  const [help, setHelp] = useState(false);
  // déjà installée sur cet appareil (on est dans le navigateur) : pas de carte sur l'accueil
  if (variant === 'card' && localStorage.getItem('braise-installed')) return null;
  if (state === 'installed') {
    return variant === 'row' ? <div class="small muted">✅ Epsilon est installé sur cet appareil.</div> : null;
  }
  const act = async () => {
    if (state === 'prompt' && !browserInfo().inApp) await promptInstall();
    else setHelp(true);
  };
  return (
    <>
      {variant === 'card' ? (
        <div class="card install-card rise">
          <img src="braise-icon-192.png" alt="" width="52" height="52" style={{ borderRadius: 14 }} />
          <div class="grow">
            <b>Installe Epsilon sur ton {/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'téléphone' : 'ordinateur'}</b>
            <div class="small muted">Une icône sur l’écran d’accueil, en plein écran, même hors-ligne.</div>
            <div class="row wrap install-btns">
              <button class="btn primary small" onClick={act}><Icon name="download" size={16} /> Installer</button>
              <a class="btn ghost small" href="#/telecharger">Autres appareils</a>
              {onDismiss && <button class="btn ghost small" onClick={onDismiss}>Plus tard</button>}
            </div>
          </div>
        </div>
      ) : (
        <div class="stack">
          <div class="small muted">Ajoute Epsilon à ton écran d’accueil pour l’ouvrir comme une vraie appli, en plein écran et même sans connexion.</div>
          <button class="btn primary" style={{ alignSelf: 'flex-start' }} onClick={act}><Icon name="download" size={18} /> Installer l’appli</button>
        </div>
      )}
      {help && (
        <Sheet onClose={() => setHelp(false)}>
          <div class="center"><Flame streak={1} size={44} /></div>
          <h2 class="center" style={{ marginTop: 8 }}>Installer Epsilon</h2>
          <HereSteps />
          <a class="tiny center" href="#/telecharger" onClick={() => setHelp(false)} style={{ color: 'inherit' }}>Sur un autre appareil →</a>
          <button class="btn primary big" onClick={() => setHelp(false)}>Compris</button>
        </Sheet>
      )}
    </>
  );
}
