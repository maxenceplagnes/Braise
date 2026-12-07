// Rappel quotidien et pastille sur l'icône de l'appli.
//
// Une PWA n'a pas de serveur pour envoyer des notifications à heure fixe. On
// combine donc :
//  - la synchronisation périodique en arrière-plan (Chrome Android, appli
//    installée) : le navigateur réveille le service worker de temps en temps
//    (en général une à deux fois par jour, à un moment qu'il choisit) ; le
//    worker regarde si tu as travaillé aujourd'hui et, sinon, te le rappelle ;
//  - un minuteur quand l'appli est ouverte (ou en arrière-plan récent).
// La pastille de l'icône (Badging API) affiche ce qu'il reste à faire.
import { dayKey } from './dates.js';

let timer = null;

export const reminderSupport = () => ({
  notifications: typeof Notification !== 'undefined',
  periodic: typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof window !== 'undefined' && 'PeriodicSyncManager' in window,
  badge: typeof navigator !== 'undefined' && 'setAppBadge' in navigator,
});

export async function askPermission() {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

async function registration() {
  if (!('serviceWorker' in navigator)) return null;
  return navigator.serviceWorker.getRegistration();
}

export async function showReminder({ title, body } = {}) {
  const sober = (() => { try { return !!JSON.parse(localStorage.getItem('braise-sober') || 'false'); } catch { return false; } })();
  title ||= sober ? 'Ta séance du jour' : 'Ta flamme t’attend 🔥';
  body ||= sober ? 'Un exercice ou cinq cartes, quand tu as un moment.' : 'Un exercice ou cinq cartes suffisent pour la garder allumée.';
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  const reg = await registration();
  const opts = { body, icon: './braise-icon-192.png', badge: './favicon-64.png', tag: 'braise-reminder', data: { url: './#/' } };
  if (reg?.showNotification) await reg.showNotification(title, opts);
  else new Notification(title, opts);
  localStorage.setItem('braise-reminded', dayKey());
  return true;
}

/** Met en place (ou retire) le rappel selon les réglages. `isDone` dit si la journée compte déjà. */
export async function syncReminder(settings, isDone = () => false) {
  clearTimeout(timer);
  const r = settings?.reminder;
  const reg = await registration().catch(() => null);
  if (!r?.on || typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    try { await reg?.periodicSync?.unregister('braise-reminder'); } catch { /* rien */ }
    return;
  }
  try {
    const st = await navigator.permissions?.query({ name: 'periodic-background-sync' });
    if (!st || st.state === 'granted') await reg?.periodicSync?.register('braise-reminder', { minInterval: 6 * 3600 * 1000 });
  } catch { /* non pris en charge : le minuteur ci-dessous prend le relais */ }
  // minuteur tant que l'appli est ouverte
  const now = new Date();
  const at = new Date(now); at.setHours(r.hour ?? 19, 0, 0, 0);
  if (at <= now) at.setDate(at.getDate() + 1);
  timer = setTimeout(() => {
    if (!isDone() && localStorage.getItem('braise-reminded') !== dayKey()) showReminder();
    syncReminder(settings, isDone);
  }, Math.min(at - now, 2 ** 31 - 1));
}

/** Pastille de l'icône : nombre de choses à faire aujourd'hui (0 = pas de pastille). */
export function setBadge(n) {
  if (typeof navigator === 'undefined' || !('setAppBadge' in navigator)) return;
  (n > 0 ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}
