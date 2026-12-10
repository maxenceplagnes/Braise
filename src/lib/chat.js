// Chat de la classe : écoute en temps réel des derniers messages, messages non lus,
// notifications, et actions (envoyer, répondre, réagir, modifier, supprimer, épingler).
import { useEffect, useState } from 'preact/hooks';
import * as sync from './sync.js';
import { getState, onStore, enterClassNow, toast, scheduleSyncSoon, loadClassroom } from './store.js';

const LIVE = 30; // messages écoutés en direct (chacun coûte une lecture à chaque ouverture)
const READ = (code) => `braise-chat-read:${code}`;
export const REACTIONS = ['👍', '❤️', '😂', '😮', '🎉', '🙏'];

let ch = blank(null);
function blank(code) { return { code, live: [], older: [], ready: false, error: null, cached: false, hasMore: true, loadingOlder: false, lastRead: code ? Number(localStorage.getItem(READ(code)) || 0) : 0 }; }
// derniers messages gardés sur l'appareil : affichés tout de suite, et si le serveur ne répond pas
const CACHE = (code) => `braise-chat-cache:${code}`;
function cachedMsgs(code) { try { return JSON.parse(localStorage.getItem(CACHE(code)) || '[]'); } catch { return []; } }
let cacheTimer = null;
function saveCache(code, msgs) {
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(() => {
    try { localStorage.setItem(CACHE(code), JSON.stringify(msgs.filter((m) => !m.pending).slice(0, LIVE))); } catch { /* stockage plein */ }
  }, 1500);
}
const subs = new Set();
const emit = (patch) => { ch = { ...ch, ...patch }; subs.forEach((f) => f()); };
let stop = null, watching = null, seen = null;

/** Lance / arrête l'écoute selon la classe et le compte. Appelée à chaque changement du store. */
async function ensure() {
  const s = getState();
  const code = s.user && s.kv.settings.classCode && sync.syncAvailable ? s.kv.settings.classCode : null;
  const key = code ? `${code}:${s.user.uid}` : null;
  if (key === watching) return;
  watching = key;
  stop?.(); stop = null; seen = null;
  emit(blank(code));
  if (!code) return;
  const old = cachedMsgs(code);
  if (old.length) { seen = new Set(old.map((m) => m.id)); emit({ live: old, ready: true, cached: true, hasMore: false }); }
  if (sync.serverPaused()) { emit({ error: 'quota', ready: true }); return; } // reprise : voir startChat
  // pas de réponse du serveur au bout de 12 s : on explique au lieu de charger sans fin
  let got = false;
  const slow = setTimeout(async () => {
    if (got || watching !== key) return;
    const quota = await sync.quotaExceeded();
    if (!got && watching === key) emit({ error: quota ? 'quota' : 'lent', ready: true });
  }, 12_000);
  const r = await enterClassNow(); // il faut être membre pour lire le chat
  if (watching !== key) { clearTimeout(slow); return; }
  if (!r || r.status !== 'ok') {
    if (r === null) { clearTimeout(slow); const e = getState().classroom?.error; emit({ error: e === 'quota' || e === 'lent' ? e : 'indisponible', ready: true }); }
    return;
  }
  try {
    const unsub = await sync.watchMessages(code, LIVE, (msgs) => {
      if (watching !== key) return;
      got = true; clearTimeout(slow);
      notifyNew(msgs);
      saveCache(code, msgs);
      emit({ live: msgs, ready: true, error: null, cached: false, hasMore: ch.older.length ? ch.hasMore : msgs.length >= LIVE });
    }, (e) => { console.warn('chat', e); clearTimeout(slow); emit({ error: e.message, ready: true }); });
    if (watching !== key) unsub(); else stop = unsub;
  } catch (e) { clearTimeout(slow); emit({ error: e.message, ready: true }); }
}

/** Nouveaux messages des autres : petite notification si on n'est pas sur le chat. */
function notifyNew(msgs) {
  const me = getState().user?.uid;
  const ids = new Set(msgs.map((m) => m.id));
  if (seen) {
    const fresh = msgs.filter((m) => !seen.has(m.id) && m.by !== me && !m.deleted && !m.pending).reverse();
    const onChat = isChatPage() && document.visibilityState === 'visible';
    if (fresh.length && !onChat && getState().kv.settings.chatNotify !== false) {
      const m = fresh[fresh.length - 1];
      const mention = fresh.some((x) => mentionsMe(x));
      const text = `${m.poll ? '📊 ' : ''}${m.text ? m.text.slice(0, 90) : m.doc ? `📎 ${m.doc.name}` : ''}${fresh.length > 1 ? ` (+${fresh.length - 1})` : ''}`;
      if (document.visibilityState === 'visible') toast({ icon: mention ? '📣' : '💬', title: m.name, text, duration: 4500, href: '#/classe' });
      else if ('Notification' in window && Notification.permission === 'granted') {
        try {
          const n = new Notification(`${mention ? '📣 ' : ''}${m.name} · ${getState().kv.settings.className || 'Classe'}`, { body: text, tag: 'braise-chat', icon: './braise-icon-192.png' });
          n.onclick = () => { window.focus(); location.hash = '#/classe'; n.close(); };
        } catch { /* pas de notification possible */ }
      }
    }
  }
  seen = ids;
}

/** Est-on en train de regarder la discussion ? */
export const isChatPage = () => location.hash.startsWith('#/chat') || (location.hash.startsWith('#/classe') && !/tab=(rank|members)/.test(location.hash));

export function mentionsMe(m) {
  const s = getState();
  return !!(m.mentions && s.user && m.mentions.includes(s.user.uid));
}

/** Tous les messages chargés, du plus ancien au plus récent (sans doublons). */
export function allMessages(c = ch) {
  const map = new Map();
  for (const m of [...c.older, ...c.live]) map.set(m.id, m);
  return [...map.values()].sort((a, b) => a.at - b.at);
}

export function unreadCount(c = ch) {
  const me = getState().user?.uid;
  let n = 0, mentions = 0;
  for (const m of c.live) if (m.at > c.lastRead && m.by !== me && !m.deleted) { n++; if (mentionsMe(m)) mentions++; }
  return { n, mentions };
}

export function markRead() {
  if (!ch.code) return;
  const last = ch.live.reduce((a, m) => Math.max(a, m.at), 0);
  if (last > ch.lastRead) { localStorage.setItem(READ(ch.code), String(last)); emit({ lastRead: last }); }
}

export async function loadOlder() {
  if (!ch.code || ch.loadingOlder || !ch.hasMore) return;
  const first = allMessages()[0];
  if (!first) return;
  emit({ loadingOlder: true });
  try {
    const more = await sync.olderMessages(ch.code, first.at, 50);
    emit({ older: [...more, ...ch.older], hasMore: more.length >= 50, loadingOlder: false });
  } catch (e) { emit({ loadingOlder: false }); toast({ icon: '⚠️', title: 'Chargement impossible', text: e.message }); }
}

const fail = (e) => toast({ icon: '⚠️', title: 'Message non envoyé', text: /permission/i.test(e.message || '') ? 'Tu n’as pas les droits pour ça (es-tu toujours dans la classe ?).' : e.message });

let lastSend = 0;
export async function sendMessage({ text, replyTo, doc, poll }) {
  const s = getState();
  const t = String(text || '').trim().slice(0, 2000);
  if (!ch.code || !s.user || (!t && !doc)) return false;
  if (Date.now() - lastSend < 700) return false; // anti double-envoi
  lastSend = Date.now();
  const members = s.classroom?.members || [];
  const mentions = [...new Set(members.filter((m) => m.uid !== s.user.uid && m.name && t.toLowerCase().includes(`@${firstName(m.name).toLowerCase()}`)).map((m) => m.uid))];
  const msg = {
    by: s.user.uid, name: (s.user.name || 'Élève').slice(0, 80), photo: /^https?:/.test(s.user.photo || '') ? s.user.photo : null, text: t, // une photo importée n'est pas recopiée dans chaque message
    replyTo: replyTo ? { id: replyTo.id, name: replyTo.name, text: (replyTo.text || (replyTo.doc ? `📎 ${replyTo.doc.name}` : '')).slice(0, 140) } : null,
    doc: doc ? { id: doc.id, name: doc.name, kind: doc.kind || null, subjectId: doc.subjectId || null, chapter: doc.parsed?.chapter || doc.chapter || null } : null,
    mentions: mentions.length ? mentions : null,
    poll: poll ? { options: poll.options.map((o) => String(o).slice(0, 80)).slice(0, 6), multi: !!poll.multi } : null,
  };
  try {
    await sync.postMessage(ch.code, msg);
    if (doc) scheduleSyncSoon(); // s'assure que le PDF partagé est bien dans le cloud
    return true;
  } catch (e) { fail(e); return false; }
}

export async function editMessage(m, text) {
  const t = String(text || '').trim().slice(0, 2000);
  if (!t || t === m.text) return;
  try { await sync.patchMessage(ch.code, m.id, { text: t }); } catch (e) { fail(e); }
}
export async function deleteMessage(m) {
  const me = getState().user?.uid;
  try { await sync.patchMessage(ch.code, m.id, { deleted: true, ...(m.by !== me ? { deletedBy: me } : {}) }); } catch (e) { fail(e); }
}
export async function react(m, emoji) {
  const me = getState().user?.uid;
  const on = !(m.reactions?.[emoji] || []).includes(me);
  try { await sync.patchMessage(ch.code, m.id, { react: { emoji, uid: me, on } }); } catch (e) { fail(e); }
}
/** Voter (ou retirer son vote) dans un sondage. Choix unique : on retire les autres votes. */
export async function vote(m, i) {
  const me = getState().user?.uid;
  if (!m.poll || m.closed) return;
  const has = (m.votes?.[i] || []).includes(me);
  const changes = [[i, !has]];
  if (!m.poll.multi && !has) m.poll.options.forEach((_, j) => { if (j !== i && (m.votes?.[j] || []).includes(me)) changes.push([j, false]); });
  try { await sync.patchMessage(ch.code, m.id, { votes: { uid: me, changes } }); } catch (e) { fail(e); }
}
export async function closePoll(m) {
  try { await sync.patchMessage(ch.code, m.id, { closed: true }); toast({ icon: '📊', title: 'Sondage clôturé' }); } catch (e) { fail(e); }
}

export async function pinMessage(m) {
  try {
    await sync.updateClass(ch.code, { pinned: m ? { id: m.id, name: m.name, text: (m.text || (m.doc ? `📎 ${m.doc.name}` : '')).slice(0, 200), by: getState().user.uid } : null });
    toast({ icon: '📌', title: m ? 'Message épinglé' : 'Message désépinglé' });
  } catch (e) { fail(e); }
  await loadClassroom({ force: true });
}

export const firstName = (name) => String(name || '').trim().split(/\s+/)[0];

export function useChat() {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force((n) => n + 1); subs.add(f); return () => subs.delete(f); }, []);
  return ch;
}

// démarrage : on suit les changements de compte et de classe
let started = false;
export function startChat() {
  if (started) return;
  started = true;
  onStore(() => ensure());
  // fin de la pause du serveur : on rebranche l'écoute du chat
  sync.onServerPause((paused) => { if (!paused && ch.error === 'quota') { watching = null; ensure(); } });
  ensure();
}
