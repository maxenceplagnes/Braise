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

export const BROWSER_NAME = { chrome: 'Chrome', samsung: 'Samsung Internet', miui: 'Mi Browser', edge: 'Edge', opera: 'Opera', firefox: 'Firefox', yandex: 'Yandex', brave: 'Brave', safari: 'Safari', other: 'ton navigateur' };

const appUrl = () => location.origin + location.pathname;
/** Lien qui ouvre Braise dans Chrome depuis un autre navigateur Android (ou un navigateur intégré). */
export const chromeIntent = () =>
  `intent://${location.host}${location.pathname}#Intent;scheme=${location.protocol.replace(':', '')};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(appUrl())};end`;
/** Lien qui ouvre Braise dans Edge (présent sur tous les PC Windows), depuis Firefox par exemple. */
export const edgeLink = () => `microsoft-edge:${appUrl()}`;

/** Braise est-elle déjà installée sur cet appareil ? (Chrome Android sait le dire, sinon on se souvient de l'installation.) */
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
