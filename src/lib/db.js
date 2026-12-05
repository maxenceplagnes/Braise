// Stockage local (IndexedDB) : tout fonctionne hors-ligne, sans compte.
import { openDB } from 'idb';

const dbp = openDB('braise', 1, {
  upgrade(db) {
    db.createObjectStore('blobs'); // id -> ArrayBuffer du PDF
    db.createObjectStore('docs', { keyPath: 'id' }); // métadonnées + découpage
    const logs = db.createObjectStore('logs', { keyPath: 'id' });
    logs.createIndex('ts', 'ts');
    db.createObjectStore('kv'); // réglages, matières, jours gelés…
  },
});

export const db = {
  async all(store) { return (await dbp).getAll(store); },
  async get(store, key) { return (await dbp).get(store, key); },
  async put(store, value, key) { return (await dbp).put(store, value, key); },
  async del(store, key) { return (await dbp).delete(store, key); },
  async clear() {
    const d = await dbp;
    await Promise.all(['blobs', 'docs', 'logs', 'kv'].map((s) => d.clear(s)));
  },
  async putMany(store, values) {
    const d = await dbp;
    const tx = d.transaction(store, 'readwrite');
    await Promise.all([...values.map((v) => tx.store.put(v)), tx.done]);
  },
};

export async function sha256(buffer) {
  const h = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
