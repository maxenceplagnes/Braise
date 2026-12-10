// Installation de l'appli sur l'écran d'accueil (PWA).
// Android / ordinateur (Chrome, Edge…) : le navigateur fournit une vraie invite d'installation.
// iPhone / iPad : Apple ne le permet pas, on affiche la marche à suivre dans Safari.
import { useEffect, useState } from 'preact/hooks';

let deferred = null;
const subs = new Set();
const notify = () => subs.forEach((f) => f());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    localStorage.setItem('braise-installed', '1');
    notify();
  });
}

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

export const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const isIOSSafari = () => isIOS() && !/crios|fxios|edgios|opios/i.test(navigator.userAgent);

/**
 * Appareil et navigateur, pour donner la marche à suivre exacte.
 * inApp : navigateur intégré à une appli (Instagram, Snapchat, WhatsApp…) : ni installation ni connexion Google possibles.
 */
export function browserInfo(ua = navigator.userAgent) {
  const ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1);
  const android = /Android/i.test(ua);
  const inApp = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Snapchat|\bLine\/|MicroMessenger|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Pinterest|Twitter/i.test(ua)
    || (android && /; wv\)/.test(ua)) || (ios && !/Safari\//.test(ua));
  const browser = /SamsungBrowser/.test(ua) ? 'samsung' : /MiuiBrowser|XiaoMi/i.test(ua) ? 'miui' : /EdgA|EdgiOS|Edg\//.test(ua) ? 'edge'
    : /OPR\/|OPT\/|OPiOS|Opera/.test(ua) ? 'opera' : /Firefox|FxiOS/.test(ua) ? 'firefox' : /YaBrowser/.test(ua) ? 'yandex'
      : /CriOS/.test(ua) ? 'chrome' : /Chrome\//.test(ua) ? (navigator.brave ? 'brave' : 'chrome') : /Safari\//.test(ua) ? 'safari' : 'other';
  const os = ios ? 'ios' : android ? 'android' : /Macintosh|Mac OS X/.test(ua) ? 'mac' : /Windows/.test(ua) ? 'windows' : 'linux';
  return { os, browser, inApp };
}

/**
 * Version d'iOS (0 si ce n'est pas un iPhone/iPad). Safari depuis iOS 26 annonce une version
 * d'iOS figée (18.6) : on lit alors « Version/26 ».
 */
export function iosVersion(ua = navigator.userAgent) {
  if (browserInfo(ua).os !== 'ios') return 0;
  const m = ua.match(/OS (\d+)[_.](\d+)/);
  let v = m ? Number(m[1]) + Number(m[2]) / 100 : 0;
  const sv = ua.match(/Version\/(\d+)(?:\.(\d+))?/);
  if (sv && /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) && Number(sv[1]) >= 26) v = Math.max(v, Number(sv[1]) + Number(sv[2] || 0) / 100);
  return v;
}
/** Depuis iOS 17, ce lien ouvre la page dans Safari depuis n'importe quel navigateur. */
export const safariLink = () => `x-safari-${location.origin}${location.pathname}`;

export const BROWSER_NAME = { chrome: 'Chrome', samsung: 'Samsung Internet', miui: 'Mi Browser', edge: 'Edge', opera: 'Opera', firefox: 'Firefox', yandex: 'Yandex', brave: 'Brave', safari: 'Safari', other: 'ton navigateur' };

const appUrl = () => location.origin + location.pathname;
/** Lien qui ouvre Epsilon dans Chrome depuis un autre navigateur Android (ou un navigateur intégré). */
export const chromeIntent = () =>
  `intent://${location.host}${location.pathname}#Intent;scheme=${location.protocol.replace(':', '')};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(appUrl())};end`;
/** Lien qui ouvre Epsilon dans Edge (présent sur tous les PC Windows), depuis Firefox par exemple. */
export const edgeLink = () => `microsoft-edge:${appUrl()}`;

/** Epsilon est-il déjà installé sur cet appareil ? (Chrome Android sait le dire, sinon on se souvient de l'installation.) */
export async function alreadyInstalled() {
  if (localStorage.getItem('braise-installed')) return true;
  try {
    const apps = await navigator.getInstalledRelatedApps?.();
    return !!apps?.length;
  } catch { return false; }
}

/** 'installed' | 'prompt' (bouton direct) | 'ios' | 'manual' */
export function installState() {
  if (isStandalone()) return 'installed';
  if (deferred) return 'prompt';
  if (isIOS()) return 'ios';
  return 'manual';
}

export async function promptInstall() {
  if (!deferred) return 'unavailable';
  deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null;
  notify();
  return outcome;
}

export function useInstall() {
  const [, force] = useState(0);
  useEffect(() => {
    const f = () => force((n) => n + 1);
    subs.add(f);
    return () => subs.delete(f);
  }, []);
  return installState();
}

/** Demande au navigateur de ne jamais effacer les données de l'appli (fiches, historique). */
export async function askPersistentStorage() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch { /* pas grave */ }
}
