// Synchronisation Firebase (Auth Google + Firestore), chargée seulement si configurée.
//
// Modèle de données (tout est rangé sous users/{uid}) :
//   logs/{logId}            une tentative d'exercice (+ syncedAt, horodatage serveur)
//   meta/state              réglages, matières, jours gelés, documents supprimés
//   meta/state.docsMeta     liste des PDF importés (nom, matière, type)
// Les PDF eux-mêmes sont rangés une seule fois, quel que soit le nombre d'élèves :
//   files/{empreinte}            taille, nombre de morceaux (lisible seulement si on connaît l'empreinte)
//   files/{empreinte}/chunks/{i} le PDF découpé en morceaux de 700 Ko
//   classes/{code}                    la classe : nom, créateur (owner), admins, élèves retirés
//   classes/{code}/members/{uid}      un membre : nom et photo Google, date d'arrivée
//   classes/{code}/docs/{empreinte}   bibliothèque d'une classe (réservée aux membres)
//   classes/{code}/messages/{id}      chat de la classe (réservé aux membres)
// Les PDF sont re-découpés localement après téléchargement : seul l'historique
// voyage, le planning est recalculé à l'identique sur chaque appareil.
import { firebaseConfig, appCheckSiteKey } from '../firebase-config.js';
import { sha256 } from './db.js';

export const syncAvailable = !!(firebaseConfig && firebaseConfig.apiKey);
const CHUNK = 700 * 1024;
let fbp = null;

function load() {
  if (!fbp) {
    fbp = Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]).then(
      async ([appMod, authMod, fs]) => {
        const app = appMod.initializeApp(firebaseConfig);
        // App Check (reCAPTCHA v3) : le serveur peut alors refuser les requêtes qui ne viennent pas
        // de l'appli (scripts lancés avec la clé publique). Actif seulement si une clé est configurée.
        if (appCheckSiteKey) {
          try {
            const ac = await import('firebase/app-check');
            ac.initializeAppCheck(app, { provider: new ac.ReCaptchaV3Provider(appCheckSiteKey), isTokenAutoRefreshEnabled: true });
          } catch (e) { console.warn('App Check', e); }
        }
        const auth = authMod.getAuth(app), db = fs.getFirestore(app);
        // tests seulement (serveur de développement) : émulateurs Firebase locaux
        if (import.meta.env.DEV && localStorage.getItem('braise-emulator')) {
          fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
          authMod.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
          window.__emuSignIn = (sub) => authMod.signInWithCredential(auth, authMod.GoogleAuthProvider.credential(JSON.stringify({ sub, email: `${sub}@test.fr`, email_verified: true, name: sub })));
        }
        return { auth, authMod, db, fs };
      },
    );
  }
  return fbp;
}

// ------------------------------------------------------------ serveur saturé
// Sur l'offre gratuite de Firebase, une fois le quota du jour épuisé, Firestore répond
// « RESOURCE_EXHAUSTED » et le SDK réessaie sans fin (les lectures ne finissent jamais).
// On borne donc les attentes, et on vérifie à part si c'est le quota.
export class Slow extends Error { constructor(what) { super(`${what} : le serveur ne répond pas`); this.slow = true; } }
/** La promesse, ou une erreur Slow au bout de `ms` (l'opération continue en arrière-plan). */
export function withTimeout(p, ms, what = 'serveur') {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Slow(what)), ms); })]).finally(() => clearTimeout(t));
}
// Disjoncteur : une fois le quota épuisé constaté, toute l'appli laisse le serveur tranquille
// (synchro, présence, profil, chat) pendant 30 min, puis revérifie d'une seule petite requête.
// Gardé sur l'appareil : recharger l'appli ne relance pas une salve de requêtes vaines.
const PAUSE_KEY = 'braise-server-pause';
const PAUSE = 30 * 60_000;
let pausedUntil = 0;
try { pausedUntil = Number(localStorage.getItem(PAUSE_KEY) || 0); if (pausedUntil > Date.now() + PAUSE) pausedUntil = 0; } catch { /* rien */ }
const pauseSubs = new Set();
/** Le serveur est-il en pause (quota épuisé constaté il y a moins de 30 min) ? */
export const serverPaused = () => Date.now() < pausedUntil;
export const serverPausedUntil = () => pausedUntil;
/** Prévenu quand la pause commence ou se termine. */
export function onServerPause(cb) { pauseSubs.add(cb); return () => pauseSubs.delete(cb); }
function setPause(until) {
  const was = serverPaused();
  pausedUntil = until;
  try { if (until) localStorage.setItem(PAUSE_KEY, String(until)); else localStorage.removeItem(PAUSE_KEY); } catch { /* rien */ }
  if (was !== serverPaused()) pauseSubs.forEach((cb) => { try { cb(serverPaused()); } catch { /* rien */ } });
  if (until) setTimeout(() => { if (Date.now() >= pausedUntil) pauseSubs.forEach((cb) => { try { cb(false); } catch { /* rien */ } }); }, until - Date.now() + 500);
}

let quotaAt = 0, quotaP = null;
/** true si le quota gratuit du jour est épuisé (petite requête directe, sans le SDK). */
export function quotaExceeded({ fresh = false } = {}) {
  if (!syncAvailable) return Promise.resolve(false);
  if (!fresh && Date.now() - quotaAt < 120_000 && quotaP) return quotaP;
  quotaAt = Date.now();
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/quota/probe?key=${firebaseConfig.apiKey}`;
  quotaP = fetch(url, { cache: 'no-store' }).then((r) => {
    const over = r.status === 429;
    if (over) setPause(Date.now() + Math.min(PAUSE, msUntilReset() + 60_000));
    else if (pausedUntil) setPause(0);
    return over;
  }, () => false);
  return quotaP;
}
/** Millisecondes avant minuit, heure du Pacifique (remise à zéro des quotas Firebase). */
function msUntilReset(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(now).map((p) => [p.type, p.value]));
  return (1440 - ((Number(parts.hour) % 24) * 60 + Number(parts.minute))) * 60_000;
}
/** Heure locale de remise à zéro du quota (minuit, heure du Pacifique), ex. « 09:00 ». */
export function quotaResetTime(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(now).map((p) => [p.type, p.value]));
  const left = 1440 - ((Number(parts.hour) % 24) * 60 + Number(parts.minute));
  return new Date(now.getTime() + left * 60_000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

// précharge Firebase : au clic sur « Continuer avec Google », la fenêtre s'ouvre tout de suite
// (sinon certains navigateurs la bloquent, faute de geste de l'utilisateur assez récent)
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
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await f.authMod.signInWithPopup(f.auth, provider);
  } catch (e) {
    // La connexion par redirection passe par un autre domaine (firebaseapp.com) que les navigateurs
    // récents bloquent : elle recharge la page sans connecter. On ne la tente que dans l'appli
    // installée sur iPhone, où la fenêtre de connexion ne peut pas s'ouvrir.
    const iosApp = /iphone|ipad|ipod/i.test(navigator.userAgent) && navigator.standalone === true;
    if (iosApp && /popup|operation-not-supported/.test(e.code || '')) await f.authMod.signInWithRedirect(f.auth, provider);
    else throw e;
  }
}

export async function signOut() {
  const f = await load();
  await f.authMod.signOut(f.auth);
}

/** Envoie un PDF dans files/{empreinte} s'il n'y est pas déjà (un autre élève a pu l'envoyer). */
// Nouvelles règles : la fiche du fichier est créée d'abord (done: false, avec son jeton et sa taille
// comptée dans le plafond du jour), puis les morceaux (seulement par celui qui l'a créée, jamais
// réécrits), puis done: true. Anciennes règles : morceaux d'abord, fiche à la fin.
// @returns true si le fichier est complet sur le serveur
async function uploadFile(sha, buffer, uid) {
  const { db, fs } = await load();
  const ref = fs.doc(db, 'files', sha);
  const snap = await fs.getDoc(ref);
  const parts = toChunks(buffer);
  const sendChunks = async () => {
    for (let i = 0; i < parts.length; i++) {
      const cref = fs.doc(db, 'files', sha, 'chunks', String(i));
      // reprise après une coupure : les morceaux déjà envoyés ne peuvent pas être réécrits
      if ((await fs.getDoc(cref)).exists()) continue;
      await fs.setDoc(cref, { data: fs.Bytes.fromUint8Array(parts[i]) });
    }
  };
  if (snap.exists()) {
    const d = snap.data();
    if (d.done !== false) return true; // complet
    if (d.by !== uid) return false; // un autre élève est en train de l'envoyer
    await sendChunks();
    await fs.updateDoc(ref, { done: true });
    return true;
  }
  if ((await tokenRules()) === 'off') {
    await sendChunks();
    // le document principal est écrit en dernier : il signale un fichier complet
    await fs.setDoc(ref, { size: buffer.byteLength, chunks: parts.length, by: uid, at: fs.serverTimestamp() });
    return true;
  }
  await guarded(ref, (b) => b.set(ref, { size: buffer.byteLength, chunks: parts.length, by: uid, at: fs.serverTimestamp(), done: false }),
    { mb: Math.max(1, Math.ceil(buffer.byteLength / 1048576)) });
  await sendChunks();
  await fs.updateDoc(ref, { done: true });
  return true;
}

/** Télécharge un PDF et vérifie qu'il correspond bien à son empreinte. */
export async function downloadFile(sha) {
  const { db, fs } = await load();
  const snap = await fs.getDoc(fs.doc(db, 'files', sha));
  if (!snap.exists()) throw new Error('fichier absent du cloud');
  const { chunks, size, done } = snap.data();
  if (done === false) throw new Error('fichier pas encore entièrement envoyé');
  const buf = new Uint8Array(size);
  let off = 0;
  for (let i = 0; i < chunks; i++) {
    const c = await fs.getDoc(fs.doc(db, 'files', sha, 'chunks', String(i)));
    const part = c.data().data.toUint8Array();
    buf.set(part, off);
    off += part.length;
  }
  if ((await sha256(buf.buffer)) !== sha) throw new Error('fichier corrompu');
  return buf.buffer;
}

async function shareDoc(code, doc, uid) {
  const { db, fs } = await load();
  const ref = fs.doc(db, 'classes', code, 'docs', doc.id);
  if ((await fs.getDoc(ref)).exists()) return;
  const p = doc.parsed || {};
  await guarded(ref, (b) => b.set(ref, {
    name: String(doc.name || '').slice(0, 300), kind: doc.kind, subjectId: doc.subjectId, size: doc.size, addedAt: doc.addedAt || Date.now(),
    chapter: p.chapter || null, chapterTitle: p.chapterTitle || null, by: uid,
  }));
}


// ------------------------------------------------------------ jetons d'écriture (anti-surcharge)
// Pour qu'une seule personne ne puisse pas épuiser le quota gratuit de toute l'appli, chaque
// écriture partagée est accompagnée, dans le même envoi groupé, d'un « jeton » : le compteur
// limits/{uid} avance de 1, avec la date du serveur et l'adresse du document écrit. Les règles
// Firestore refusent toute écriture sans son jeton, et plafonnent les jetons par jour et par compte.
// Tant que les nouvelles règles ne sont pas publiées, on écrit comme avant (détection automatique).
export const TOKENS_PER_DAY = 1500;
export const MB_PER_DAY = 500;
export class LimitError extends Error {
  constructor(msg) { super(msg); this.code = 'limit'; this.limit = true; }
}
const utcDay = (ms = Date.now()) => Math.floor(ms / 86400000);
let rulesProbe = null;
/** 'on' si les règles avec jetons sont en place, 'off' sinon (null : on ne sait pas encore). */
async function tokenRules() {
  const { auth, db, fs } = await load();
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  if (!rulesProbe) {
    rulesProbe = withTimeout(fs.getDoc(fs.doc(db, 'limits', uid)), 12000, 'jetons')
      .then(() => 'on', (e) => (e?.code === 'permission-denied' ? 'off' : (rulesProbe = null)));
  }
  return rulesProbe;
}
const burst = [];
/**
 * Écrit (write(lot) remplit un lot, ou une transaction si tx) en y joignant le jeton du jour.
 * mb : mégaoctets comptés en plus (envoi de PDF). key : adresse liée au jeton (par défaut ref.path).
 */
async function guarded(ref, write, { mb = 0, tx = false, key = null } = {}) {
  const { auth, db, fs } = await load();
  const uid = auth.currentUser?.uid;
  // garde-fou local : jamais plus de 120 écritures par minute depuis cet appareil (boucle, bug…)
  const now = Date.now();
  while (burst.length && now - burst[0] > 60_000) burst.shift();
  if (burst.length >= 120) throw new LimitError('Trop d’envois d’un coup : patiente une minute.');
  burst.push(now);
  const run = async (stamp) => {
    if (tx) return fs.runTransaction(db, async (t) => { const r = await write(t); stamp(t); return r; });
    const b = fs.writeBatch(db);
    const r = write(b);
    stamp(b);
    await b.commit();
    return r;
  };
  let mode = uid ? await tokenRules() : 'off';
  if (mode === 'off') {
    try { return await run(() => {}); } catch (e) {
      // les nouvelles règles viennent peut-être d'être publiées : on revérifie une fois
      if (e?.code !== 'permission-denied' || !uid) throw e;
      rulesProbe = null;
      mode = await tokenRules();
      if (mode !== 'on') throw e;
    }
  }
  const lref = fs.doc(db, 'limits', uid);
  const dayKey = `braise-tok:${uid}`;
  const fresh = Number(localStorage.getItem(dayKey) || 0) !== utcDay();
  // nouveau jour : le compteur repart de 1 (si un autre appareil l'a déjà fait, on incrémente)
  const plans = mode === 'on' ? [fresh, !fresh] : [fresh, !fresh, null];
  let err;
  for (const reset of plans) {
    try {
      const out = await run((w) => {
        if (reset === null) return;
        w.set(lref, { n: reset ? 1 : fs.increment(1), mb: reset ? mb : fs.increment(mb), t: fs.serverTimestamp(), last: key || ref.path }, { merge: true });
      });
      if (reset !== null) { try { localStorage.setItem(dayKey, String(utcDay())); } catch { /* rien */ } }
      return out;
    } catch (e) {
      err = e;
      if (e?.code !== 'permission-denied') throw e;
    }
  }
  // tout est refusé : est-ce le plafond du jour ?
  try {
    const d = (await fs.getDoc(lref)).data();
    if (d?.t && utcDay(d.t.toMillis()) === utcDay() && (d.n >= TOKENS_PER_DAY || (mb && (d.mb || 0) + mb > MB_PER_DAY))) {
      throw new LimitError(d.n >= TOKENS_PER_DAY
        ? 'Limite d’envois du jour atteinte pour ton compte (protection du serveur). Ça repart demain.'
        : 'Limite de PDF envoyés aujourd’hui atteinte (500 Mo). L’envoi reprendra demain.');
    }
  } catch (e) { if (e?.limit) throw e; }
  throw err;
}

// ------------------------------------------------------------ classe
/** La classe (null si elle n'a pas encore de fiche : ancienne classe ou code inconnu). */
export async function getClass(code) {
  const { db, fs } = await load();
  const snap = await fs.getDoc(fs.doc(db, 'classes', code));
  return snap.exists() ? { code, ...snap.data() } : null;
}

const memberData = (user, fs, first) => ({
  name: user.name || 'Élève', photo: user.photo || null, lastSeen: fs.serverTimestamp(),
  ...(first ? { joinedAt: fs.serverTimestamp() } : {}),
});

/**
 * S'inscrit comme membre de la classe. Si la classe n'a pas encore de fiche,
 * on la crée et on en devient le créateur (admin).
 * @returns {{ cls, status: 'ok'|'banned' }}
 */
export async function enterClass(code, user, name) {
  const { db, fs } = await load();
  let cls = await getClass(code);
  if (!cls) {
    const data = { name: (name || 'Ma classe').slice(0, 60), owner: user.uid, admins: [user.uid], banned: [], createdAt: fs.serverTimestamp() };
    try {
      const cref = fs.doc(db, 'classes', code);
      await guarded(cref, (b) => b.set(cref, data));
      cls = { code, ...data };
    } catch (e) {
      // quelqu'un l'a créée en même temps
      cls = await getClass(code);
      if (!cls) throw e;
    }
  }
  if ((cls.banned || []).includes(user.uid)) return { cls, status: 'banned' };
  const ref = fs.doc(db, 'classes', code, 'members', user.uid);
  const snap = await fs.getDoc(ref).catch(() => null);
  await guarded(ref, (b) => b.set(ref, memberData(user, fs, !snap?.exists()), { merge: true }));
  return { cls, status: 'ok' };
}

/** Publie son profil et ses statistiques pour la classe. */
export async function publishMember(code, user, { profile, stats }) {
  const { db, fs } = await load();
  const ref = fs.doc(db, 'classes', code, 'members', user.uid);
  await guarded(ref, (b) => b.set(ref, {
    name: user.name || 'Élève', photo: user.photo || null, profile, stats: stats ? { ...stats, at: fs.serverTimestamp() } : null,
  }, { merge: true }));
}

/** Membres de la classe (réservé aux membres). */
export async function listMembers(code) {
  const { db, fs } = await load();
  const snap = await fs.getDocs(fs.query(fs.collection(db, 'classes', code, 'members'), fs.limit(300)));
  return snap.docs.map((d) => {
    const x = d.data();
    return { uid: d.id, name: x.name, photo: x.photo, joinedAt: x.joinedAt?.toMillis?.() || null, lastSeen: x.lastSeen?.toMillis?.() || null, stats: x.stats || null, profile: x.profile || null };
  });
}

/** Modifie la classe (admins) : nom, admins, élèves retirés. */
export async function updateClass(code, patch) {
  const { db, fs } = await load();
  const up = {};
  if (patch.name != null) up.name = String(patch.name).slice(0, 60);
  if (patch.addAdmin) up.admins = fs.arrayUnion(patch.addAdmin);
  if (patch.removeAdmin) up.admins = fs.arrayRemove(patch.removeAdmin);
  if (patch.ban) up.banned = fs.arrayUnion(patch.ban);
  if (patch.unban) up.banned = fs.arrayRemove(patch.unban);
  if (patch.owner) up.owner = patch.owner;
  if ('pinned' in patch) up.pinned = patch.pinned || fs.deleteField();
  if ('links' in patch) up.links = patch.links?.length ? patch.links : fs.deleteField();
  const ref = fs.doc(db, 'classes', code);
  await guarded(ref, (b) => b.update(ref, up));
}

// ------------------------------------------------------------ présence (en ligne / absent)
// Un seul document par classe, { uid: { s, t } } : chacun ne met à jour que sa clé.
// Lu à la demande (pas d'écoute en direct) pour ménager le quota gratuit.
export async function beatPresence(code, uid, s) {
  const { db, fs } = await load();
  const ref = fs.doc(db, 'classes', code, 'presence', 'all');
  await guarded(ref, (b) => b.set(ref, { [uid]: { s, t: fs.serverTimestamp() } }, { merge: true }));
}
export async function getPresence(code) {
  const { db, fs } = await load();
  const snap = await fs.getDoc(fs.doc(db, 'classes', code, 'presence', 'all'));
  const out = {};
  if (snap.exists()) for (const [uid, v] of Object.entries(snap.data({ serverTimestamps: 'estimate' }) || {})) out[uid] = { s: v?.s, t: v?.t?.toMillis?.() || 0 };
  return out;
}

/** Quitter la classe : on retire sa fiche de membre. */
export async function exitClass(code, uid) {
  const { db, fs } = await load();
  await fs.deleteDoc(fs.doc(db, 'classes', code, 'members', uid));
}

/** Retire une fiche de la bibliothèque de la classe (celui qui l'a partagée ou un admin). */
export async function unshareDoc(code, id) {
  const { db, fs } = await load();
  await fs.deleteDoc(fs.doc(db, 'classes', code, 'docs', id));
}

// ------------------------------------------------------------ chat
const toMsg = (d) => {
  const x = d.data({ serverTimestamps: 'estimate' });
  return { ...x, id: d.id, at: x.at?.toMillis?.() || Date.now(), editedAt: x.editedAt?.toMillis?.() || null, pending: d.metadata.hasPendingWrites };
};
/** Écoute les derniers messages (du plus récent au plus ancien). Renvoie la fonction d'arrêt. */
export async function watchMessages(code, n, cb, onErr) {
  const { db, fs } = await load();
  const q = fs.query(fs.collection(db, 'classes', code, 'messages'), fs.orderBy('at', 'desc'), fs.limit(n));
  return fs.onSnapshot(q, { includeMetadataChanges: true }, (snap) => cb(snap.docs.map(toMsg)), onErr);
}
/** Messages plus anciens qu'une date. */
export async function olderMessages(code, beforeMs, n = 50) {
  const { db, fs } = await load();
  const q = fs.query(fs.collection(db, 'classes', code, 'messages'), fs.orderBy('at', 'desc'), fs.where('at', '<', fs.Timestamp.fromMillis(beforeMs)), fs.limit(n));
  return (await fs.getDocs(q)).docs.map(toMsg);
}
export async function postMessage(code, msg) {
  const { db, fs } = await load();
  const clean = Object.fromEntries(Object.entries(msg).filter(([, v]) => v != null));
  const ref = fs.doc(fs.collection(db, 'classes', code, 'messages'));
  await guarded(ref, (b) => b.set(ref, { ...clean, at: fs.serverTimestamp() }));
}
/** Modifier / supprimer un message (texte, deleted…) ou basculer une réaction. */
export async function patchMessage(code, id, patch) {
  const { db, fs } = await load();
  const ref = fs.doc(db, 'classes', code, 'messages', id);
  if (patch.votes) {
    const { uid, changes } = patch.votes;
    const args = changes.flatMap(([i, on]) => [new fs.FieldPath('votes', String(i)), on ? fs.arrayUnion(uid) : fs.arrayRemove(uid)]);
    await guarded(ref, (b) => b.update(ref, ...args));
    return;
  }
  if (patch.react) {
    const { emoji, uid, on } = patch.react;
    await guarded(ref, (b) => b.update(ref, new fs.FieldPath('reactions', emoji), on ? fs.arrayUnion(uid) : fs.arrayRemove(uid)));
    return;
  }
  const up = { ...patch };
  if (up.text != null && !up.deleted) up.editedAt = fs.serverTimestamp();
  if (up.deleted) { up.text = ''; up.replyTo = fs.deleteField(); up.doc = fs.deleteField(); up.poll = fs.deleteField(); }
  await guarded(ref, (b) => b.update(ref, up));
}

// ------------------------------------------------------------ quiz en direct
const ms = (t) => t?.toMillis?.() ?? (typeof t === 'number' ? t : null);
const toQuiz = (d) => { const x = d.data({ serverTimestamps: 'estimate' }); return { ...x, id: d.id, createdAt: ms(x.createdAt) || Date.now(), qStart: ms(x.qStart) }; };
/** Quiz récents de la classe (moins de 3 h). */
export async function watchQuizzes(code, cb, onErr) {
  const { db, fs } = await load();
  const q = fs.query(fs.collection(db, 'classes', code, 'quiz'), fs.where('createdAt', '>', fs.Timestamp.fromMillis(Date.now() - 3 * 3600e3)), fs.orderBy('createdAt', 'desc'), fs.limit(10));
  return fs.onSnapshot(q, (snap) => cb(snap.docs.map(toQuiz)), onErr);
}
export async function watchQuiz(code, id, cb, onErr) {
  const { db, fs } = await load();
  return fs.onSnapshot(fs.doc(db, 'classes', code, 'quiz', id), (d) => cb(d.exists() ? toQuiz(d) : null), onErr);
}
export async function watchPlayers(code, id, cb, onErr) {
  const { db, fs } = await load();
  return fs.onSnapshot(fs.query(fs.collection(db, 'classes', code, 'quiz', id, 'players'), fs.limit(100)), (snap) => cb(snap.docs.map((d) => ({ ...d.data(), uid: d.id }))), onErr);
}
export async function createQuiz(code, data) {
  const { db, fs } = await load();
  const ref = fs.doc(fs.collection(db, 'classes', code, 'quiz'));
  await guarded(ref, (b) => b.set(ref, { ...data, createdAt: fs.serverTimestamp() }));
  return ref.id;
}
/** `qStart: 'now'` devient l'heure du serveur. */
export async function updateQuiz(code, id, patch) {
  const { db, fs } = await load();
  const up = { ...patch };
  if (up.qStart === 'now') up.qStart = fs.serverTimestamp();
  const ref = fs.doc(db, 'classes', code, 'quiz', id);
  await guarded(ref, (b) => b.update(ref, up));
}
export async function deleteQuiz(code, id) {
  const { db, fs } = await load();
  await fs.deleteDoc(fs.doc(db, 'classes', code, 'quiz', id));
}
export async function joinQuiz(code, id, uid, player) {
  const { db, fs } = await load();
  const ref = fs.doc(db, 'classes', code, 'quiz', id, 'players', uid);
  await guarded(ref, (b) => b.set(ref, player, { merge: true }));
}
export async function answerQuiz(code, id, uid, i, ans) {
  const { db, fs } = await load();
  const ref = fs.doc(db, 'classes', code, 'quiz', id, 'players', uid);
  await guarded(ref, (b) => b.update(ref, new fs.FieldPath('answers', String(i)), ans));
}

/** Fiches partagées par la classe. */
export async function listClassDocs(code) {
  const { db, fs } = await load();
  const snap = await fs.getDocs(fs.query(fs.collection(db, 'classes', code, 'docs'), fs.limit(800)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

function toChunks(buffer) {
  const bytes = new Uint8Array(buffer);
  const out = [];
  for (let i = 0; i < bytes.length; i += CHUNK) out.push(bytes.subarray(i, i + CHUNK));
  return out;
}

// ------------------------------------------------------------ synchro du compte
// meta/state ne garde que le petit état (réglages, matières, jours gelés, fiches supprimées) ;
// chaque liste (cartes perso, colles, notes, carnet d'erreurs, emploi du temps…) a son propre
// document users/{uid}/kv/{clé}, découpé si besoin : un document Firestore ne dépasse pas 1 Mio,
// et un gros carnet d'erreurs ne doit pas bloquer toute la synchro. Les données sont rangées en
// texte JSON (Firestore refuse les tableaux imbriqués et les valeurs « undefined »).
// meta/state.kvHash donne l'empreinte de chaque liste : on ne relit que ce qui a changé.
export const LIST_KEYS = ['userCards', 'cardEdits', 'colles', 'purchases', 'programmes', 'events', 'planningEdits', 'colloscopes', 'focus', 'seasons', 'gammes', 'grades', 'mistakes', 'timetable', 'games', 'docsMeta', 'qcmAi', 'cardsAi', 'themes', 'itc', 'philo', 'citations', 'syntheses', 'concours', 'declics', 'ecoutes', 'tournures', 'elements', 'pronote', 'culture'];
/** Parmi elles, celles qui sont des objets { clé: { …, updatedAt } } et non des tableaux. */
export const MAP_KEYS = ['cardEdits', 'elements'];
export const emptyOf = (key) => (MAP_KEYS.includes(key) ? {} : []);
const SMALL_KEYS = ['settings', 'settingsStamps', 'settingsUpdatedAt', 'subjects', 'frozenDays', 'deletedDocs', 'tomb'];
const PART = 700_000; // caractères JSON par document

/** Empreinte courte d'un texte (FNV-1a). */
export function hashStr(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${(h >>> 0).toString(36)}.${str.length.toString(36)}`;
}
const byId = (a, b) => (String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0);
/** Forme canonique (même contenu → même texte, quel que soit l'ordre de fusion). */
export function canonJson(key, v) {
  if (Array.isArray(v)) return JSON.stringify(key === 'games' ? v : [...v].sort(byId));
  if (v && typeof v === 'object') return JSON.stringify(Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])));
  return JSON.stringify(v ?? null);
}
const kvHashKey = (uid) => `braise-kvhash:${uid}`;
const readJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };

/**
 * Une liste du compte, ou null si elle n'existe pas. Lève une erreur si on n'a pas pu la lire en
 * entier : l'appelant ne doit alors surtout pas réécrire la liste (elle effacerait celle du serveur).
 * Une liste en plusieurs morceaux n'est pas écrite d'un seul coup : l'empreinte dit si les morceaux
 * vont ensemble. Si elle reste abîmée plus de 10 min (appareil coupé en plein envoi), on la
 * considère comme perdue et on renvoie null : la prochaine écriture la répare.
 */
async function readList(fs, kvCol, key, badKey) {
  const head = await fs.getDoc(fs.doc(kvCol, key));
  if (!head.exists()) return null;
  const h = head.data();
  let json = h.json || '';
  for (let i = 1; i < (h.parts || 1); i++) json += (await fs.getDoc(fs.doc(kvCol, `${key}~${i}`))).data()?.json || '';
  let list, broken = !!h.hash && hashStr(json) !== h.hash;
  if (!broken) { try { list = JSON.parse(json); } catch { broken = true; } }
  const bad = readJson(badKey, {});
  if (!broken) {
    if (bad[key]) { delete bad[key]; localStorage.setItem(badKey, JSON.stringify(bad)); }
    return list;
  }
  if (bad[key]?.h !== h.hash) { bad[key] = { h: h.hash, t: Date.now() }; localStorage.setItem(badKey, JSON.stringify(bad)); }
  if (Date.now() - bad[key].t > 10 * 60_000) return null;
  throw new Error('liste incomplète sur le serveur');
}

const UNREAD = '?'; // empreinte d'une liste qu'on n'a pas pu lire

/**
 * Échange avec le cloud : historique (logs), état du compte, envoi des PDF.
 * Les PDF à récupérer ne sont pas téléchargés ici (fetchDoc, un par un, avec progression).
 * @param local { logs, docs, kv, getBlob(id), lastPull, fresh }  fresh : premier échange de cet appareil avec ce compte
 * @returns { logs, kv, toFetch: [meta], deleted: [ids], lastPull, pushedLogIds, problems: [], unread, commit }
 *   unread : listes que l'on n'a pas pu lire (à réessayer) ; commit() : à appeler une fois le résultat
 *   enregistré sur l'appareil (retient ce qu'on a déjà lu ; trop tôt, une fermeture en plein milieu
 *   ferait croire que l'appareil possède des données qu'il n'a pas)
 */
export async function syncNow(uid, local) {
  const { db, fs } = await load();
  const base = fs.doc(db, 'users', uid);
  const logsCol = fs.collection(base, 'logs');
  const problems = [];

  // 1. Envoyer les logs pas encore synchronisés
  //    Règles avec jetons : en paquets (logpacks, jusqu'à 1 500 révisions par document : une écriture
  //    au lieu d'une par révision). Anciennes règles : un document par révision, comme avant.
  const toPush = local.logs.filter((l) => !l.synced);
  const packed = toPush.length && (await tokenRules()) !== 'off';
  const strip = ({ synced, ...data }) => JSON.parse(JSON.stringify(data)); // Firestore refuse « undefined »
  if (packed) {
    const packs = fs.collection(base, 'logpacks');
    for (let i = 0; i < toPush.length;) {
      const part = [];
      let size = 0;
      while (i < toPush.length && part.length < 1500) {
        const one = strip(toPush[i]);
        const len = JSON.stringify(one).length;
        if (part.length && size + len > 800_000) break;
        part.push(one); size += len; i++;
      }
      const ref = fs.doc(packs);
      await guarded(ref, (b) => b.set(ref, { logs: JSON.stringify(part), n: part.length, syncedAt: fs.serverTimestamp() }));
    }
  } else {
    for (let i = 0; i < toPush.length; i += 400) {
      const batch = fs.writeBatch(db);
      for (const l of toPush.slice(i, i + 400)) batch.set(fs.doc(logsCol, l.id), { ...strip(l), syncedAt: fs.serverTimestamp() });
      await batch.commit();
    }
  }

  // 2. Récupérer les révisions arrivées depuis la dernière fois (paquets + anciens documents isolés)
  const since = fs.Timestamp.fromMillis(local.lastPull || 0);
  const [snap, psnap] = await Promise.all([
    fs.getDocs(fs.query(logsCol, fs.where('syncedAt', '>', since))),
    fs.getDocs(fs.query(fs.collection(base, 'logpacks'), fs.where('syncedAt', '>', since))).catch(() => null),
  ]);
  let lastPull = local.lastPull || 0;
  const remoteLogs = [];
  snap.forEach((d) => {
    const { syncedAt, ...data } = d.data();
    if (syncedAt) lastPull = Math.max(lastPull, syncedAt.toMillis());
    remoteLogs.push({ ...data, synced: true });
  });
  psnap?.forEach((d) => {
    const { syncedAt, logs } = d.data();
    if (syncedAt) lastPull = Math.max(lastPull, syncedAt.toMillis());
    try { for (const l of JSON.parse(logs || '[]')) if (l && l.id) remoteLogs.push({ ...l, synced: true }); } catch { problems.push('lecture d’un paquet de révisions'); }
  });

  // 3. État du compte : petit état + une liste par document
  const metaRef = fs.doc(base, 'meta', 'state');
  const metaSnap = await fs.getDoc(metaRef);
  const raw = metaSnap.exists() ? metaSnap.data() : {};
  const remote = raw.json ? JSON.parse(raw.json) : Object.fromEntries(Object.entries(raw).filter(([k]) => k !== 'updatedAt'));
  const remoteHash = raw.kvHash || null;
  const seenHash = local.fresh ? {} : readJson(kvHashKey(uid), {});
  const isEmpty = (v) => !v || !Object.keys(v).length;
  const unread = new Set();
  const kvCol = fs.collection(base, 'kv');
  for (const key of LIST_KEYS) {
    // relire la liste si elle a changé ailleurs (ou si l'état a été réécrit par une ancienne version)
    if (remoteHash?.[key] && remoteHash[key] === seenHash[key]) continue;
    // sans empreinte, la liste n'existe normalement pas ; mais avant d'en écrire une (ou au premier
    // échange) on vérifie, car un envoi raté pouvait laisser une liste sans empreinte
    if (remoteHash && !remoteHash[key] && !local.fresh && isEmpty(local.kv[key]) && seenHash[key] !== UNREAD) continue;
    try {
      const list = await readList(fs, kvCol, key, `braise-kvbad:${uid}`);
      if (list) remote[key] = MAP_KEYS.includes(key) ? mergeMap(remote[key], list) : mergeById(remote[key], list);
    } catch (e) { console.warn('synchro', key, e); problems.push(`lecture ${key}`); unread.add(key); }
  }
  // les PDF du dossier de SI ne voyagent pas : chaque appareil les reprend directement sur pCloud
  const docsMeta = local.docs.filter((d) => !d.si).map((d) => ({ id: d.id, name: d.name, kind: d.kind, ...(d.kindSet != null ? { kindSet: d.kindSet } : {}), subjectId: d.subjectId, size: d.size, addedAt: d.addedAt, updatedAt: Math.max(d.addedAt || 0, d.aiAt || 0), ...(d.aiAt ? { aiAt: d.aiAt, aiPlan: d.aiPlan || null } : {}) }));
  const kv = mergeKv({ ...local.kv, docsMeta }, remote, { preferB: local.fresh });

  // 4. Écrire ce qui a changé : d'abord les listes, puis l'état (qui porte leurs empreintes)
  const kvHash = {}, seen = {};
  // la liste du serveur reste telle quelle : on garde son empreinte
  const keep = (key, mark) => { if (remoteHash?.[key]) kvHash[key] = remoteHash[key]; else delete kvHash[key]; if (mark) seen[key] = mark; };
  for (const key of LIST_KEYS) {
    // pas lue : on ne sait pas ce qu'elle contient, donc on n'y touche pas (et on la relira)
    if (unread.has(key)) { keep(key, UNREAD); continue; }
    const json = canonJson(key, kv[key] ?? emptyOf(key));
    kvHash[key] = hashStr(json);
    seen[key] = kvHash[key];
    if (remoteHash && remoteHash[key] === kvHash[key]) continue;
    // liste vide qui n'a jamais existé sur le serveur : rien à écrire
    if (!remoteHash?.[key] && (json === '[]' || json === '{}')) continue;
    try {
      const parts = Math.max(1, Math.ceil(json.length / PART));
      for (let i = parts - 1; i >= 0; i--) {
        const chunk = json.slice(i * PART, (i + 1) * PART);
        const ref = fs.doc(kvCol, i ? `${key}~${i}` : key);
        await guarded(ref, (b) => b.set(ref, i ? { json: chunk } : { json: chunk, parts, hash: kvHash[key], at: fs.serverTimestamp() }));
      }
    } catch (e) { console.warn('synchro', key, e); problems.push(`envoi ${key}`); keep(key, remoteHash?.[key]); }
  }
  const small = Object.fromEntries(SMALL_KEYS.map((k) => [k, kv[k] ?? null]));
  // rien de neuf par rapport au serveur : pas d'écriture (le quota gratuit est compté)
  const smallJson = JSON.stringify(small);
  const rh = raw.kvHash || {};
  const same = raw.v === 2 && raw.json === smallJson && Object.keys(rh).length === Object.keys(kvHash).length && LIST_KEYS.every((k) => rh[k] === kvHash[k]);
  if (!same) await guarded(metaRef, (b) => b.set(metaRef, { v: 2, json: smallJson, kvHash, updatedAt: fs.serverTimestamp() }));
  const commit = () => { try { localStorage.setItem(kvHashKey(uid), JSON.stringify(seen)); } catch { /* stockage plein : on relira */ } };

  // 5. Documents PDF : la liste voyage dans docsMeta, le contenu est rangé une seule fois
  //    par fichier dans files/{empreinte}, partagé entre comptes. Une erreur sur un fichier
  //    n'arrête pas le reste : on réessaiera à la prochaine synchro.
  const deleted = new Set(kv.deletedDocs || []);
  const localIds = new Set(local.docs.map((d) => d.id));
  const toFetch = (kv.docsMeta || []).filter((m) => !deleted.has(m.id) && !localIds.has(m.id));
  const upKey = `braise-uploaded:${uid}`;
  const uploaded = new Set(readJson(upKey, []));
  for (const doc of local.docs) {
    if (doc.si || uploaded.has(doc.id) || deleted.has(doc.id)) continue;
    try {
      const buffer = await local.getBlob(doc.id);
      if (!buffer) continue;
      if (!(await uploadFile(doc.id, buffer, uid))) continue;
      uploaded.add(doc.id);
      localStorage.setItem(upKey, JSON.stringify([...uploaded]));
    } catch (e) { console.warn('envoi du PDF', doc.name, e); problems.push(`envoi de « ${doc.name} »`); }
  }
  // bibliothèque de la classe : on y publie ses fiches (une seule fois chacune)
  const code = kv.settings?.classCode;
  if (code && kv.settings?.shareDocs !== false) {
    const shKey = `braise-shared:${code}`;
    const shared = new Set(readJson(shKey, []));
    for (const doc of local.docs) {
      if (doc.si || shared.has(doc.id) || deleted.has(doc.id) || !uploaded.has(doc.id)) continue;
      const ok = await shareDoc(code, doc, uid).then(() => true, (e) => { console.warn('partage', e); return false; });
      if (!ok) break; // pas (encore) membre : on réessaiera à la prochaine synchro
      shared.add(doc.id);
      localStorage.setItem(shKey, JSON.stringify([...shared]));
    }
  }

  return { logs: remoteLogs, kv, toFetch, deleted: [...deleted], lastPull, pushedLogIds: toPush.map((l) => l.id), problems, unread: [...unread], commit };
}

// ------------------------------------------------------------ pseudos uniques
// Collection « pseudos » : un document par pseudo réservé, nommé d'après sa forme simplifiée
// (sans accents, espaces ni ponctuation, en minuscules : « Max P. » et « maxp » sont le même).
// Créé dans une transaction : deux élèves ne peuvent pas prendre le même pseudo.
export function pseudoKey(name) {
  const base = String(name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const k = base.replace(/[^a-z0-9]/g, '');
  return (k || encodeURIComponent(base.replace(/\s+/g, '')).replace(/[./]/g, '_')).slice(0, 60) || null;
}
/** Uid de l'élève qui a réservé ce pseudo (null s'il est libre). */
export async function pseudoOwner(name) {
  const key = pseudoKey(name);
  if (!key) return null;
  const { db, fs } = await load();
  const snap = await fs.getDoc(fs.doc(db, 'pseudos', key));
  return snap.exists() ? snap.data().uid : null;
}
/**
 * Réserve « name » pour uid et libère l'ancien pseudo (prev). Lève une erreur de code
 * 'pseudo/taken' si un autre élève l'a déjà.
 */
export async function claimPseudo(uid, name, prev) {
  const { db, fs } = await load();
  const key = pseudoKey(name);
  const old = prev ? pseudoKey(prev) : null;
  // pas de nouveau pseudo : on libère seulement l'ancien (une suppression n'a pas besoin de jeton)
  if (!key) {
    if (!old) return;
    const oref = fs.doc(db, 'pseudos', old);
    await fs.runTransaction(db, async (tx) => { const o = await tx.get(oref); if (o.exists() && o.data().uid === uid) tx.delete(oref); });
    return;
  }
  const pref = fs.doc(db, 'pseudos', key);
  await guarded(pref, async (tx) => {
    // toutes les lectures avant les écritures
    const ref = key && fs.doc(db, 'pseudos', key);
    const oref = old && old !== key ? fs.doc(db, 'pseudos', old) : null;
    const snap = ref ? await tx.get(ref) : null;
    const osnap = oref ? await tx.get(oref) : null;
    if (snap?.exists() && snap.data().uid !== uid) { const e = new Error('Ce pseudo est déjà pris.'); e.code = 'pseudo/taken'; throw e; }
    if (ref && (!snap.exists() || snap.data().name !== name)) tx.set(ref, { uid, name, at: fs.serverTimestamp() });
    if (osnap?.exists() && osnap.data().uid === uid) tx.delete(oref);
  }, { tx: true });
}

/**
 * Le créateur de la classe (ou de l'appli) change le pseudo d'un membre, en une transaction :
 * le pseudo est réservé pour l'élève, affiché tout de suite dans la classe, et une note
 * (classes/{code}/renames/{uid}) le fait appliquer sur les appareils de l'élève.
 */
export async function renameMember(code, by, uid, name) {
  const { db, fs } = await load();
  const key = pseudoKey(name);
  if (!key) throw new Error('Pseudo vide.');
  const ref = fs.doc(db, 'pseudos', key);
  // un seul jeton pour les trois écritures, lié au couple classe + élève
  await guarded(ref, async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists() && snap.data().uid !== uid) { const e = new Error('Ce pseudo est déjà pris.'); e.code = 'pseudo/taken'; throw e; }
    if (!snap.exists() || snap.data().name !== name) tx.set(ref, { uid, name, at: fs.serverTimestamp(), by, code });
    tx.update(fs.doc(db, 'classes', code, 'members', uid), { name });
    tx.set(fs.doc(db, 'classes', code, 'renames', uid), { name, by, at: fs.serverTimestamp() });
  }, { tx: true, key: `rename/${code}/${uid}` });
}
/** Pseudo donné par le créateur de la classe, pas encore appliqué (null sinon). */
export async function getRename(code, uid) {
  const { db, fs } = await load();
  const snap = await fs.getDoc(fs.doc(db, 'classes', code, 'renames', uid));
  return snap.exists() ? snap.data() : null;
}
export async function clearRename(code, uid) {
  const { db, fs } = await load();
  await fs.deleteDoc(fs.doc(db, 'classes', code, 'renames', uid));
}

// ------------------------------------------------------------ cartes de cours rédigées par Gemini
// Partagées dans la classe (classes/{code}/aicards/{empreinte du PDF}) : un seul élève avec une
// clé Gemini suffit, ses camarades qui ont le même cours récupèrent les cartes.
export async function getClassAiCards(code, docId) {
  const { db, fs } = await load();
  const snap = await fs.getDoc(fs.doc(db, 'classes', code, 'aicards', docId));
  if (!snap.exists()) return null;
  const x = snap.data();
  try { return { ...JSON.parse(x.cards), model: x.model || null, by: x.by }; } catch { return null; }
}
export async function putClassAiCards(code, uid, docId, { cards, skip, model }) {
  const { db, fs } = await load();
  const json = JSON.stringify({ cards, skip: skip || [] });
  if (json.length > 800_000) return;
  const ref = fs.doc(db, 'classes', code, 'aicards', docId);
  await guarded(ref, (b) => b.set(ref, { by: uid, at: fs.serverTimestamp(), model: String(model || '').slice(0, 60), n: cards.length, cards: json }));
}

// ------------------------------------------------------------ avis et signalements
// Collection « feedback » : tout le monde peut écrire (même sans compte), seul le créateur de
// l'appli peut lire (son identifiant est dans « admins », rempli à la main dans la console Firebase).
export async function sendFeedback(fb) {
  const { auth, db, fs } = await load();
  const data = { ...fb, status: 'new', createdAt: fs.serverTimestamp() };
  if (auth.currentUser) {
    const ref = fs.doc(fs.collection(db, 'feedback'));
    await guarded(ref, (b) => b.set(ref, data));
    return;
  }
  // sans compte : 100 places par jour pour toute l'appli (feedback/anon_{jour}_{n}), une place
  // prise ne peut pas être réécrite. Un robot ne peut donc pas inonder la collection.
  let err;
  for (let k = 0; k < 4; k++) {
    try { await fs.setDoc(fs.doc(db, 'feedback', `anon_${utcDay()}_${Math.floor(Math.random() * 100)}`), { ...data, uid: null }); return; } catch (e) { err = e; }
  }
  throw err;
}
export async function isAppAdmin(uid) {
  const { db, fs } = await load();
  try { return (await fs.getDoc(fs.doc(db, 'admins', uid))).exists(); } catch { return false; }
}
export async function listFeedback(n = 300) {
  const { db, fs } = await load();
  const snap = await fs.getDocs(fs.query(fs.collection(db, 'feedback'), fs.orderBy('createdAt', 'desc'), fs.limit(n)));
  return snap.docs.map((d) => { const x = d.data(); return { ...x, id: d.id, createdAt: x.createdAt?.toMillis?.() || null }; });
}
export async function setFeedbackStatus(id, status) {
  const { db, fs } = await load();
  await fs.updateDoc(fs.doc(db, 'feedback', id), { status });
}
export async function deleteFeedback(id) {
  const { db, fs } = await load();
  await fs.deleteDoc(fs.doc(db, 'feedback', id));
}

/**
 * Fusion de deux états. Réglages : clé par clé, le plus récent gagne (settingsStamps) ; un état
 * sans dates par clé (ancienne version) compte pour sa date globale. preferB : premier échange
 * de cet appareil avec ce compte, le compte gagne à égalité (les réglages par défaut d'un appareil
 * neuf n'écrasent pas ceux du compte).
 */
export function mergeKv(a = {}, b = {}, { preferB = false } = {}) {
  const union = (x = [], y = []) => [...new Set([...x, ...y])];
  const stampOf = (side, k) => (side.settingsStamps ? side.settingsStamps[k] || 0 : side.settingsUpdatedAt || 0);
  const settings = {}, settingsStamps = {};
  const sa = a.settings || {}, sb = b.settings || {};
  for (const k of new Set([...Object.keys(sa), ...Object.keys(sb)])) {
    const ta = k in sa ? stampOf(a, k) : -1, tb = k in sb ? stampOf(b, k) : -1;
    const useB = tb > ta || (tb === ta && (preferB || !(k in sa)));
    settings[k] = useB ? sb[k] : sa[k];
    settingsStamps[k] = Math.max(ta, tb, 0);
  }
  // la classe a sa propre date : changer un réglage sur un autre appareil ne doit pas faire quitter la classe
  const ca = a.settings?.classAt || 0, cb = b.settings?.classAt || 0;
  if (ca || cb) {
    const src = ca >= cb ? a.settings : b.settings;
    Object.assign(settings, { classCode: src.classCode ?? null, className: src.className ?? null, classAt: Math.max(ca, cb) });
  }
  const lists = Object.fromEntries(LIST_KEYS.map((k) => [k, (MAP_KEYS.includes(k) ? mergeMap : mergeById)(a[k], b[k])]));
  lists.games = lists.games.sort((p, q) => (p.ts || 0) - (q.ts || 0)).slice(-300);
  // Suppressions datées (tomb) : sans date, l'union des deux côtés ferait revenir une matière
  // retirée, ou disparaître à nouveau un PDF supprimé puis réimporté.
  const tomb = mergeMap(a.tomb, b.tomb);
  const deletedDocs = union(union(a.deletedDocs, b.deletedDocs), Object.keys(tomb).filter((k) => k.startsWith('doc:') && tomb[k].del).map((k) => k.slice(4)))
    .filter((id) => tomb[`doc:${id}`]?.del !== false);
  const gone = new Set(deletedDocs);
  const used = new Set(lists.docsMeta.filter((d) => !d.deleted && !gone.has(d.id)).map((d) => d.subjectId));
  const subjects = [];
  for (const s of [...(a.subjects || []), ...(b.subjects || [])]) {
    if (subjects.some((x) => x.id === s.id) || (tomb[`sub:${s.id}`]?.del && !used.has(s.id))) continue;
    subjects.push(s);
  }
  return {
    settings,
    settingsStamps,
    settingsUpdatedAt: Math.max(a.settingsUpdatedAt || 0, b.settingsUpdatedAt || 0),
    subjects,
    frozenDays: union(a.frozenDays, b.frozenDays).sort(),
    deletedDocs,
    tomb,
    ...lists,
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
