// Rappel quotidien, exécuté par le service worker (synchronisation périodique).
// Lit directement la base locale de l'appli : réglages et historique du jour.
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('braise');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
const get = (db, store, key) => new Promise((resolve) => {
  const r = db.transaction(store).objectStore(store).get(key);
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => resolve(undefined);
});
const put = (db, store, value, key) => new Promise((resolve) => {
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).put(value, key);
  tx.oncomplete = tx.onerror = () => resolve();
});
const todayLogs = (db) => new Promise((resolve) => {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const r = db.transaction('logs').objectStore('logs').index('ts').getAll(IDBKeyRange.lowerBound(start.getTime()));
  r.onsuccess = () => resolve(r.result || []);
  r.onerror = () => resolve([]);
});

async function maybeRemind() {
  const db = await openDb();
  const settings = await get(db, 'kv', 'settings');
  const r = settings && settings.reminder;
  if (!r || !r.on) return;
  if (new Date().getHours() < (r.hour ?? 19)) return;
  const today = dayKey();
  if ((await get(db, 'kv', 'reminderShown')) === today) return;
  const logs = await todayLogs(db);
  const cards = logs.filter((l) => l.cardId).length;
  if (logs.length - cards >= 1 || cards >= 5) return; // la journée compte déjà
  const sober = !!settings.sober;
  await self.registration.showNotification(sober ? 'Ta séance du jour' : 'Ta flamme t’attend 🔥', {
    body: sober ? 'Un exercice ou cinq cartes, quand tu as un moment.' : 'Un exercice ou cinq cartes suffisent pour la garder allumée.',
    icon: './braise-icon-192.png',
    badge: './favicon-64.png',
    tag: 'braise-reminder',
    data: { url: './#/' },
  });
  await put(db, 'kv', today, 'reminderShown');
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'braise-reminder') event.waitUntil(maybeRemind().catch(() => {}));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || './', self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if ('focus' in c) { c.navigate?.(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
