// Page « Télécharger Braise » : une seule appli pour Windows, Mac, Android et
// iPhone (application web installable). On détecte l'appareil, on propose le
// bouton d'installation direct quand le navigateur le permet, sinon la marche
// à suivre exacte.
import { useState } from 'preact/hooks';
import { useInstall, promptInstall, isIOSSafari } from '../lib/install.js';
import { toast } from '../lib/store.js';
import { Icon } from '../components/Icon.jsx';

const APP_URL = 'https://maxenceplagnes.github.io/Braise/';

export function detectPlatform(ua = navigator.userAgent, touch = navigator.maxTouchPoints || 0) {
  if (/iPhone|iPod/i.test(ua)) return 'iphone';
  if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && touch > 1)) return 'iphone';
  if (/Android/i.test(ua)) return 'android';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'mac';
  if (/Windows/i.test(ua)) return 'windows';
  if (/CrOS|Linux/i.test(ua)) return 'linux';
  return 'windows';
}
const browserOf = (ua = navigator.userAgent) =>
  /Edg\//.test(ua) ? 'edge' : /OPR\//.test(ua) ? 'opera' : /Firefox\//.test(ua) ? 'firefox' : /SamsungBrowser/.test(ua) ? 'samsung'
    : /CriOS/.test(ua) ? 'chrome-ios' : /Chrome\//.test(ua) ? 'chrome' : /Safari\//.test(ua) ? 'safari' : 'other';

const OS_SVG = {
  windows: 'M3 5.5 10.5 4.4v7.1H3zM11.7 4.2 21 3v8.5h-9.3zM3 12.6h7.5v7.1L3 18.5zM11.7 12.6H21V21l-9.3-1.3z',
  mac: 'M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8s-1.9-.8-3.1-.8C6.8 7.3 5.3 8.2 4.5 9.7c-1.7 2.9-.4 7.2 1.2 9.6.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.1.8c1.3 0 2.1-1.2 2.9-2.4.9-1.3 1.3-2.6 1.3-2.7 0 0-2.6-1-2.7-4zM14.1 5.4c.6-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.4-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.3z',
  android: 'M7 9.5h10v7.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 17zM7 8.5a5 5 0 0 1 10 0zM9.5 6.2h.01M14.5 6.2h.01M8.5 4l1.2 1.6M15.5 4l-1.2 1.6M4.5 10v5M19.5 10v5M10 18.5V21M14 18.5V21',
  iphone: 'M8 2.5h8A1.5 1.5 0 0 1 17.5 4v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zM11 18.5h2',
};
const OsIcon = ({ os, size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={os === 'windows' || os === 'mac' ? 'currentColor' : 'none'} stroke={os === 'windows' || os === 'mac' ? 'none' : 'currentColor'} stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={OS_SVG[os]} /></svg>
);

const PLATFORMS = [
  { id: 'windows', name: 'Windows', sub: 'PC · Chrome ou Edge' },
  { id: 'mac', name: 'Mac', sub: 'Safari, Chrome ou Edge' },
  { id: 'android', name: 'Android', sub: 'Chrome · Xiaomi, Samsung…' },
  { id: 'iphone', name: 'iPhone / iPad', sub: 'Safari' },
];

const Steps = ({ items }) => <ol class="dl-steps">{items.map((t) => <li>{t}</li>)}</ol>;
const InstallIco = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style={{ verticalAlign: '-3px' }}><rect x="3.5" y="4" width="17" height="13" rx="2" /><path d="M12 7.5v6M9.3 11l2.7 2.7 2.7-2.7M8 20.5h8" /></svg>
);
const ShareIco = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#2f80ed" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style={{ verticalAlign: '-3px' }}><path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" /></svg>
);

function Guide({ id }) {
  if (id === 'windows' || id === 'linux') {
    return (
      <div class="stack" style={{ gap: 12 }}>
        <div>
          <b>Avec Google Chrome</b>
          <Steps items={[
            <>Ouvre <b>maxenceplagnes.github.io/Braise</b> dans Chrome.</>,
            <>Clique sur l’icône <InstallIco /> <b>Installer</b> à droite de la barre d’adresse (ou menu <b>⋮</b> → <i>Caster, enregistrer et partager</i> → <i>Installer la page en tant qu’appli</i>).</>,
            <>Confirme : Braise s’ouvre dans sa propre fenêtre et apparaît dans le <b>menu Démarrer</b>. Clic droit sur l’icône de la barre des tâches → <i>Épingler</i>.</>,
          ]} />
        </div>
        <div>
          <b>Avec Microsoft Edge</b>
          <Steps items={[
            <>Ouvre le site dans Edge, puis menu <b>⋯</b> → <i>Applications</i> → <i>Installer ce site en tant qu’application</i>.</>,
            <>Coche « Épingler à la barre des tâches » si tu veux l’avoir sous la main.</>,
          ]} />
        </div>
        <p class="tiny faint">Firefox ne sait pas installer d’applis web : utilise Chrome ou Edge (déjà présent sur Windows).</p>
      </div>
    );
  }
  if (id === 'mac') {
    return (
      <div class="stack" style={{ gap: 12 }}>
        <div>
          <b>Avec Safari (macOS Sonoma ou plus récent)</b>
          <Steps items={[
            <>Ouvre <b>maxenceplagnes.github.io/Braise</b> dans Safari.</>,
            <>Menu <b>Fichier</b> → <i>Ajouter au Dock…</i> (ou bouton Partager <ShareIco /> → <i>Ajouter au Dock</i>).</>,
            <>Braise apparaît dans le Dock et le Launchpad, dans sa propre fenêtre.</>,
          ]} />
        </div>
        <div>
          <b>Avec Chrome ou Edge</b>
          <Steps items={[<>Clique sur l’icône <InstallIco /> <b>Installer</b> dans la barre d’adresse, puis confirme. L’appli arrive dans le dossier Applications.</>]} />
        </div>
      </div>
    );
  }
  if (id === 'android') {
    return (
      <div class="stack" style={{ gap: 12 }}>
        <Steps items={[
          <>Ouvre <b>maxenceplagnes.github.io/Braise</b> dans <b>Chrome</b>.</>,
          <>Touche <b>Installer</b> dans le bandeau qui apparaît, ou menu <b>⋮</b> → <i>Installer l’application</i> / <i>Ajouter à l’écran d’accueil</i> → <i>Installer</i>.</>,
          <>L’icône Braise 🔥 arrive avec tes autres applis (et dans le tiroir d’applis).</>,
        ]} />
        <p class="tiny faint">Xiaomi / Redmi / POCO : si l’icône n’apparaît pas, autorise Chrome à créer des raccourcis : Paramètres → Applications → Chrome → Autorisations → <i>Raccourcis sur l’écran d’accueil</i>.</p>
      </div>
    );
  }
  return (
    <div class="stack" style={{ gap: 12 }}>
      <Steps items={[
        <>Ouvre <b>maxenceplagnes.github.io/Braise</b> dans <b>Safari</b>{!isIOSSafari() && browserOf() !== 'other' ? ' (sur iOS récent, Chrome marche aussi)' : ''}.</>,
        <>Touche le bouton <b>Partager</b> <ShareIco /> (en bas sur iPhone, en haut sur iPad).</>,
        <>Fais défiler et choisis <b>« Sur l’écran d’accueil »</b>, puis <b>Ajouter</b>.</>,
      ]} />
      <p class="tiny faint">Ouvre ensuite Braise <b>depuis l’icône</b> et connecte-toi avec Google : sur iPhone, Safari et l’appli installée ne partagent pas leurs données.</p>
    </div>
  );
}

export function Download() {
  const detected = detectPlatform();
  const [os, setOs] = useState(detected === 'linux' ? 'windows' : detected);
  const state = useInstall();
  const here = os === detected || (detected === 'linux' && os === 'windows');
  const shareLink = async () => {
    const data = { title: 'Braise', text: 'Braise — l’appli pour réviser la prépa (gratuite, hors-ligne)', url: APP_URL };
    try {
      if (navigator.share) { await navigator.share(data); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(APP_URL); toast({ icon: '🔗', title: 'Lien copié', text: 'Envoie-le toi (mail, WhatsApp…) et ouvre-le sur l’autre appareil.' }); } catch { /* rien */ }
  };

  return (
    <div class="dl-page">
      <header class="dl-hero">
        <img src="./braise-icon-192.png" alt="" width="84" height="84" />
        <div>
          <div class="eyebrow">Télécharger</div>
          <h1>Braise sur tous tes appareils</h1>
          <p class="muted">Gratuit, sans pub, fonctionne hors-ligne. Connecte-toi avec Google et ta progression te suit du téléphone à l’ordinateur.</p>
        </div>
      </header>

      <div class="dl-os">
        {PLATFORMS.map((p) => (
          <button class={`dl-os-btn ${os === p.id ? 'on' : ''}`} onClick={() => setOs(p.id)} aria-pressed={os === p.id}>
            <OsIcon os={p.id} />
            <span><b>{p.name}</b><small>{p.sub}</small></span>
            {p.id === detected && <em>ton appareil</em>}
          </button>
        ))}
      </div>

      <section class="card dl-card">
        <div class="row" style={{ gap: 12, marginBottom: 10 }}>
          <span class="dl-os-ico"><OsIcon os={os} size={28} /></span>
          <div class="grow">
            <h2 style={{ margin: 0 }}>Braise pour {PLATFORMS.find((p) => p.id === os).name}</h2>
            <div class="small muted">{state === 'installed' && here ? 'Déjà installée ici ✅' : 'Installation en 30 secondes, environ 3 Mo.'}</div>
          </div>
        </div>
        {here && state === 'prompt' && (
          <button class="btn primary big block" style={{ marginBottom: 14 }} onClick={promptInstall}><Icon name="download" size={19} /> Installer Braise</button>
        )}
        {here && state === 'installed' ? (
          <a class="btn primary block" href="#/">Ouvrir Braise</a>
        ) : (
          <>
            {here && state === 'prompt' && <div class="tiny faint" style={{ marginBottom: 6 }}>Ou à la main :</div>}
            <Guide id={os} />
          </>
        )}
        {!here && (
          <div class="dl-other">
            <span class="small">Tu n’es pas sur cet appareil ? Envoie-toi le lien et ouvre-le là-bas.</span>
            <button class="btn outline small" onClick={shareLink}><Icon name="share" size={15} /> Envoyer le lien</button>
          </div>
        )}
      </section>

      <section class="dl-faq">
        <h2>Questions</h2>
        <details class="help"><summary>Pourquoi pas sur le Play Store ou l’App Store ?</summary>
          <p class="small muted">Braise est une <b>application web installable</b> (PWA) : la même appli sur Windows, Mac, Android et iPhone, installée directement depuis ton navigateur. Pas de compte développeur à 99 €/an, pas de validation, et les mises à jour arrivent toutes seules à l’ouverture.</p>
        </details>
        <details class="help"><summary>Elle marche sans internet ?</summary>
          <p class="small muted">Oui : tes fiches, cartes et ton planning restent sur l’appareil. Internet ne sert qu’à synchroniser ton compte, à la bibliothèque de classe et à Gemini.</p>
        </details>
        <details class="help"><summary>Je retrouve ma progression sur l’ordinateur ?</summary>
          <p class="small muted">Connecte-toi avec le même compte Google sur chaque appareil (Réglages → Compte). Les PDF importés sont aussi récupérés.</p>
        </details>
        <details class="help"><summary>Comment la désinstaller ?</summary>
          <p class="small muted">Comme une appli normale : appui long sur l’icône → Désinstaller (téléphone), ou dans la fenêtre Braise : menu ⋮ → Désinstaller (ordinateur).</p>
        </details>
      </section>

      <div class="row wrap" style={{ gap: 10, justifyContent: 'center', marginTop: 18 }}>
        <button class="btn outline" onClick={shareLink}><Icon name="share" size={16} /> Partager Braise à la classe</button>
        <a class="btn ghost" href="#/">Continuer dans le navigateur</a>
      </div>
    </div>
  );
}
