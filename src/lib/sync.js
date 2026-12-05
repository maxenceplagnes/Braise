// Synchronisation Firebase (Auth Google + Firestore), chargée seulement si configurée.
//
// Modèle de données (tout est rangé sous users/{uid}) :
//   logs/{logId}            une tentative d'exercice (+ syncedAt, horodatage serveur)
//   meta/state              réglages, matières, jours gelés, documents supprimés
//   docs/{docId}            métadonnées d'un PDF importé
//   docs/{docId}/chunks/{i} le PDF découpé en morceaux de 700 Ko
// Les PDF sont re-découpés localement après téléchargement : seul l'historique
// voyage, le planning est recalculé à l'identique sur chaque appareil.
import { firebaseConfig } from '../firebase-config.js';

export const syncAvailable = !!(firebaseConfig && firebaseConfig.apiKey);
const CHUNK = 700 * 1024;
let fbp = null;

function load() {
  if (!fbp) {
    fbp = Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]).then(
      ([appMod, authMod, fs]) => {
        const app = appMod.initializeApp(firebaseConfig);
        return { auth: authMod.getAuth(app), authMod, db: fs.getFirestore(app), fs };
      },
    );
  }
  return fbp;
}

export async function watchAuth(cb) {
  if (!syncAvailable) return () => {};
  const f = await load();
  f.authMod.getRedirectResult(f.auth).catch(() => {});
  return f.authMod.onAuthStateChanged(f.auth, (u) =>
    cb(u ? { uid: u.uid, name: u.displayName, email: u.email, photo: u.photoURL } : null),
  );
}

export async function signIn() {
  const f = await load();
  const provider = new f.authMod.GoogleAuthProvider();
  try {
    await f.authMod.signInWithPopup(f.auth, provider);
  } catch (e) {
    if (/popup|operation-not-supported|cancelled-popup/.test(e.code || '')) {
      await f.authMod.signInWithRedirect(f.auth, provider);
    } else throw e;
  }
}

export async function signOut() {
  const f = await load();
  await f.authMod.signOut(f.auth);
}

function toChunks(buffer) {
  const bytes = new Uint8Array(buffer);
  const out = [];
  for (let i = 0; i < bytes.length; i += CHUNK) out.push(bytes.subarray(i, i + CHUNK));
  return out;
}

/**
 * Échange complet avec le cloud.
 * @param uid
 * @param local { logs, docs, kv, getBlob(id), lastPull }
 * @returns { logs: nouveaux logs distants, kv: état fusionné, docs: [{meta, buffer}], deleted: [ids], lastPull, pushedLogIds }
 */
export async function syncNow(uid, local) {
  const { db, fs } = await load();
  const base = fs.doc(db, 'users', uid);
  const logsCol = fs.collection(base, 'logs');

  // 1. Envoyer les logs pas encore synchronisés
  const toPush = local.logs.filter((l) => !l.synced);
  for (let i = 0; i < toPush.length; i += 400) {
    const batch = fs.writeBatch(db);
    for (const l of toPush.slice(i, i + 400)) {
      const { synced, ...data } = l;
      batch.set(fs.doc(logsCol, l.id), { ...data, syncedAt: fs.serverTimestamp() });
    }
    await batch.commit();
  }

  // 2. Récupérer les logs arrivés depuis la dernière fois
  const q = fs.query(logsCol, fs.where('syncedAt', '>', fs.Timestamp.fromMillis(local.lastPull || 0)));
  const snap = await fs.getDocs(q);
  let lastPull = local.lastPull || 0;
  const remoteLogs = [];
  snap.forEach((d) => {
    const { syncedAt, ...data } = d.data();
    if (syncedAt) lastPull = Math.max(lastPull, syncedAt.toMillis());
    remoteLogs.push({ ...data, synced: true });
  });

  // 3. État (réglages, matières, jours gelés) : fusion
  const metaRef = fs.doc(base, 'meta', 'state');
  const metaSnap = await fs.getDoc(metaRef);
  const remote = metaSnap.exists() ? metaSnap.data() : {};
  const kv = mergeKv(local.kv, remote);
  await fs.setDoc(metaRef, { ...kv, updatedAt: fs.serverTimestamp() });

  // 4. Documents PDF
  const docsCol = fs.collection(base, 'docs');
  const remoteDocs = await fs.getDocs(docsCol);
  const remoteIds = new Set();
  const downloaded = [];
  const deleted = new Set(kv.deletedDocs || []);
  for (const d of remoteDocs.docs) {
    remoteIds.add(d.id);
    const meta = d.data();
    if (deleted.has(d.id) || local.docs.some((x) => x.id === d.id)) continue;
    const chunks = await fs.getDocs(fs.collection(d.ref, 'chunks'));
    const parts = chunks.docs.sort((a, b) => Number(a.id) - Number(b.id)).map((c) => c.data().data.toUint8Array());
    const size = parts.reduce((s, p) => s + p.length, 0);
    const buf = new Uint8Array(size);
    let off = 0;
    for (const p of parts) { buf.set(p, off); off += p.length; }
    downloaded.push({ meta: { id: d.id, ...meta }, buffer: buf.buffer });
  }
  for (const doc of local.docs) {
    if (remoteIds.has(doc.id) || deleted.has(doc.id)) continue;
    const buffer = await local.getBlob(doc.id);
    if (!buffer) continue;
    const parts = toChunks(buffer);
    const ref = fs.doc(docsCol, doc.id);
    for (let i = 0; i < parts.length; i++) {
      await fs.setDoc(fs.doc(fs.collection(ref, 'chunks'), String(i)), { data: fs.Bytes.fromUint8Array(parts[i]) });
    }
    await fs.setDoc(ref, { name: doc.name, kind: doc.kind, subjectId: doc.subjectId, size: doc.size, addedAt: doc.addedAt, chunks: parts.length });
  }
  for (const id of deleted) if (remoteIds.has(id)) await fs.deleteDoc(fs.doc(docsCol, id)).catch(() => {});

  return { logs: remoteLogs, kv, docs: downloaded, deleted: [...deleted], lastPull, pushedLogIds: toPush.map((l) => l.id) };
}

export function mergeKv(a = {}, b = {}) {
  const union = (x = [], y = []) => [...new Set([...x, ...y])];
  const subjects = [...(a.subjects || [])];
  for (const s of b.subjects || []) if (!subjects.some((x) => x.id === s.id)) subjects.push(s);
  const newer = (a.settingsUpdatedAt || 0) >= (b.settingsUpdatedAt || 0) ? a : b;
  return {
    settings: newer.settings || a.settings || b.settings || {},
    settingsUpdatedAt: Math.max(a.settingsUpdatedAt || 0, b.settingsUpdatedAt || 0),
    subjects,
    frozenDays: union(a.frozenDays, b.frozenDays).sort(),
    deletedDocs: union(a.deletedDocs, b.deletedDocs),
    userCards: mergeById(a.userCards, b.userCards),
    cardEdits: mergeMap(a.cardEdits, b.cardEdits),
    colles: mergeById(a.colles, b.colles),
    purchases: mergeById(a.purchases, b.purchases),
    programmes: mergeById(a.programmes, b.programmes),
    events: mergeById(a.events, b.events),
    planningEdits: mergeById(a.planningEdits, b.planningEdits),
    colloscopes: mergeById(a.colloscopes, b.colloscopes),
  };
}

/** Fusion « le plus récent gagne » d'une liste d'objets { id, updatedAt } (suppressions comprises). */
function mergeById(x = [], y = []) {
  const m = new Map();
  for (const c of [...x, ...y]) {
    const cur = m.get(c.id);
    if (!cur || (c.updatedAt || 0) > (cur.updatedAt || 0)) m.set(c.id, c);
  }
  return [...m.values()];
}

function mergeMap(x = {}, y = {}) {
  const out = { ...x };
  for (const [k, v] of Object.entries(y)) if (!out[k] || (v.updatedAt || 0) > (out[k].updatedAt || 0)) out[k] = v;
  return out;
}
