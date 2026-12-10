// Erreurs inattendues : notées (les 15 dernières, sur l'appareil, jointes aux signalements de
// bug) au lieu de faire planter l'appli. Et stockage plein : on fait de la place dans les
// caches avant d'abandonner, sans lever d'erreur.
const KEY = 'braise-errors';
const listeners = new Set();
let lastFullWarn = 0;

/** Note une erreur (où, message) ; ne lève jamais. */
export function noteError(error, where = '') {
  try {
    const msg = String(error?.message || error || '').slice(0, 240);
    if (!msg) return;
    const list = JSON.parse(origGet.call(localStorage, KEY) || '[]').slice(-14);
    list.push({ t: Date.now(), where: String(where).slice(0, 40), msg });
    origSet.call(localStorage, KEY, JSON.stringify(list));
  } catch { /* rien : ne jamais aggraver la situation */ }
  console.warn('[Epsilon]', where, error);
}
/** Les dernières erreurs notées (pour un signalement de bug). */
export function recentErrors() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
/** Prévenu quand le stockage de l'appareil est plein (message à afficher). */
export function onStorageFull(cb) { listeners.add(cb); return () => listeners.delete(cb); }
function storageFull(what) {
  if (Date.now() - lastFullWarn < 10 * 60_000) return;
  lastFullWarn = Date.now();
  listeners.forEach((cb) => { try { cb(what); } catch { /* rien */ } });
}

// stockage de l'appareil plein (et non le quota du serveur Firebase, qui a son propre message)
const isQuota = (e) => !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || (typeof DOMException !== 'undefined' && e instanceof DOMException && e.code === 22));

// ---- localStorage : une écriture qui déborde fait d'abord de la place dans les caches
const origSet = Storage.prototype.setItem;
const origGet = Storage.prototype.getItem;
const CACHES = [/^braise-chat-cache:/, /^braise-class-cache:/, /^braise-errors$/, /^braise-qr/, /^braise-news/];
Storage.prototype.setItem = function setItem(k, v) {
  try { return origSet.call(this, k, v); } catch (e) {
    if (!isQuota(e)) throw e;
    for (let i = this.length - 1; i >= 0; i--) {
      const key = this.key(i);
      if (key && key !== k && CACHES.some((re) => re.test(key))) this.removeItem(key);
    }
    try { return origSet.call(this, k, v); } catch (e2) {
      if (!isQuota(e2)) throw e2;
      storageFull('local');
      return undefined; // on continue sans planter : la donnée sera réécrite plus tard
    }
  }
};

/** À appeler une fois au démarrage : erreurs non rattrapées notées, stockage plein signalé. */
export function installErrorNet() {
  window.addEventListener('error', (e) => {
    if (!e.error && /ResizeObserver loop/i.test(e.message || '')) return; // bruit sans gravité
    noteError(e.error || e.message, 'global');
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    if (isQuota(r)) storageFull('db');
    noteError(r, 'promesse');
  });
}
