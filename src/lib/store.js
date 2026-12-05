// État global de l'application + actions.
import { useEffect, useRef, useState } from 'preact/hooks';
import { db, sha256, uid } from './db.js';
import { loadPdfFromBuffer, makeTrimmer, forgetPdf } from './pdf.js';
import { parsePdf } from './parser.js';
import { buildLibrary, DEFAULT_SUBJECTS, exerciseId } from './library.js';
import { replay, nextInterval, statusOf } from './srs.js';
import { computeGame, freezesToApply, badgeStats, unlockedBadges, xpFor, BADGES } from './game.js';
import { dayKey } from './dates.js';
import * as sync from './sync.js';

export const DEFAULT_SETTINGS = { dailyGoal: 3, theme: 'auto', newOrder: 'easy', activeChapters: {}, overrides: {} };

let state = {
  ready: false,
  docs: [],
  logs: [],
  kv: { settings: DEFAULT_SETTINGS, subjects: DEFAULT_SUBJECTS, frozenDays: [], deletedDocs: [], settingsUpdatedAt: 0 },
  plan: null,
  library: { chapters: [], chapterMap: new Map(), exercises: new Map() },
  srs: new Map(),
  game: null,
  badges: [],
  user: null,
  sync: { status: sync.syncAvailable ? 'idle' : 'off', at: null, error: null },
  toasts: [],
  today: dayKey(),
};
const listeners = new Set();

export const getState = () => state;
function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
}

export function useStore(selector = (s) => s) {
  const [, force] = useState(0);
  const seen = useRef(state);
  seen.current = state;
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    // l'état a pu changer entre le rendu et l'abonnement (ex. fin du chargement) : on rattrape
    if (seen.current !== state) l();
    return () => listeners.delete(l);
  }, []);
  return selector(state);
}

// ---------------- Calculs dérivés ----------------
function derive(partial = {}) {
  const s = { ...state, ...partial };
  const today = dayKey();
  const logs = [...s.logs].sort((a, b) => a.ts - b.ts);
  const library = buildLibrary(s.docs);
  // corrections manuelles (ex. nombre d'étoiles)
  for (const [id, o] of Object.entries(s.kv.settings.overrides || {})) {
    const ex = library.exercises.get(id);
    if (ex && o.stars) ex.stars = o.stars;
  }
  const byEx = new Map();
  for (const l of logs) {
    if (!byEx.has(l.exId)) byEx.set(l.exId, []);
    byEx.get(l.exId).push(l);
  }
  const srs = new Map();
  for (const [id, ls] of byEx) srs.set(id, replay(ls, library.exercises.get(id)?.stars ?? ls[0].stars ?? 3, id));
  const frozen = new Set(s.kv.frozenDays);
  const game = computeGame(logs, frozen, today);
  const badges = unlockedBadges(badgeStats(logs, game, library));
  return { ...partial, logs, library, srs, game, badges, today };
}

function recompute(partial) {
  set(derive(partial));
}

// ---------------- Initialisation ----------------
export async function init() {
  const [docs, logs, settings, subjects, frozenDays, deletedDocs, settingsUpdatedAt, plan] = await Promise.all([
    db.all('docs'),
    db.all('logs'),
    db.get('kv', 'settings'),
    db.get('kv', 'subjects'),
    db.get('kv', 'frozenDays'),
    db.get('kv', 'deletedDocs'),
    db.get('kv', 'settingsUpdatedAt'),
    db.get('kv', 'plan'),
  ]);
  const kv = {
    settings: { ...DEFAULT_SETTINGS, ...(settings || {}) },
    subjects: subjects?.length ? subjects : DEFAULT_SUBJECTS,
    frozenDays: frozenDays || [],
    deletedDocs: deletedDocs || [],
    settingsUpdatedAt: settingsUpdatedAt || 0,
  };
  recompute({ docs, logs, kv, plan: plan || null, ready: true });
  applyFreezes();
  applyTheme();
  ensurePlan();
  // changement de jour pendant que l'appli est ouverte
  setInterval(() => {
    if (dayKey() !== state.today) { recompute({}); applyFreezes(); ensurePlan(); }
  }, 60_000);
  if (sync.syncAvailable) {
    set({ sync: { ...state.sync, status: 'loading' } });
    sync.watchAuth((user) => {
      set({ user, sync: { ...state.sync, status: user ? 'idle' : 'signedout' } });
      if (user) syncNow();
    });
    window.addEventListener('focus', () => state.user && syncNow());
  }
}

function applyFreezes() {
  const toFreeze = freezesToApply(state.logs, new Set(state.kv.frozenDays), dayKey());
  if (toFreeze.length) {
    const frozenDays = [...new Set([...state.kv.frozenDays, ...toFreeze])].sort();
    saveKv({ frozenDays });
    toast({
      icon: '❄️',
      title: toFreeze.length > 1 ? `${toFreeze.length} gels de série utilisés` : 'Gel de série utilisé',
      text: 'Ta flamme est restée allumée pendant ton absence.',
    });
  }
}

async function saveKv(patch) {
  const kv = { ...state.kv, ...patch };
  await Promise.all(Object.entries(patch).map(([k, v]) => db.put('kv', v, k)));
  recompute({ kv });
  scheduleSync();
}

export function updateSettings(patch) {
  const settings = { ...state.kv.settings, ...patch };
  saveKv({ settings, settingsUpdatedAt: Date.now() });
  if ('theme' in patch) applyTheme(settings.theme);
  if ('dailyGoal' in patch || 'activeChapters' in patch || 'newOrder' in patch) ensurePlan(true);
}

export function toggleTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  updateSettings({ theme: dark ? 'light' : 'dark' });
}

window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
  if (state.kv.settings.theme === 'auto') applyTheme();
});

export function applyTheme(theme = state.kv.settings.theme) {
  const dark = theme === 'dark' || (theme === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.removeAttribute('media');
    m.setAttribute('content', dark ? '#1b1820' : '#fff8f1');
  });
}

// ---------------- Matières & chapitres ----------------
export function addSubject(subject) {
  if (state.kv.subjects.some((s) => s.id === subject.id)) return;
  saveKv({ subjects: [...state.kv.subjects, subject] });
}

export function removeSubject(id) {
  if (state.docs.some((d) => d.subjectId === id)) return false;
  saveKv({ subjects: state.kv.subjects.filter((s) => s.id !== id) });
  return true;
}

export function isChapterActive(key) {
  return state.kv.settings.activeChapters?.[key] !== false;
}

export function setChapterActive(key, on) {
  updateSettings({ activeChapters: { ...state.kv.settings.activeChapters, [key]: on } });
}

export function setStarsOverride(exId, stars) {
  updateSettings({ overrides: { ...state.kv.settings.overrides, [exId]: { ...(state.kv.settings.overrides?.[exId] || {}), stars } } });
}

// ---------------- Import de PDF ----------------
async function parseBuffer(buffer, { name, kindHint, onProgress }) {
  const pdf = await loadPdfFromBuffer(buffer);
  try {
    return await parsePdf(pdf, { fileName: name, kindHint, trimSegment: makeTrimmer(pdf), onProgress });
  } finally {
    pdf.close();
  }
}

/** Importe une liste de fichiers. Retourne un rapport par fichier. */
export async function importFiles(files, { subjectId = 'maths', kindHint = null, onProgress } = {}) {
  const reports = [];
  let i = 0;
  for (const file of files) {
    i++;
    const report = { name: file.name };
    try {
      const buffer = await file.arrayBuffer();
      const id = await sha256(buffer);
      if (state.docs.some((d) => d.id === id)) {
        reports.push({ ...report, status: 'duplicate' });
        continue;
      }
      const parsed = await parseBuffer(buffer, {
        name: file.name,
        kindHint,
        onProgress: (p) => onProgress?.({ file: file.name, index: i, count: files.length, ...p }),
      });
      const doc = { id, name: file.name, subjectId, kind: parsed.kind, size: buffer.byteLength, addedAt: Date.now(), parsed };
      await db.put('blobs', buffer, id);
      await db.put('docs', doc);
      const deletedDocs = state.kv.deletedDocs.filter((x) => x !== id);
      if (deletedDocs.length !== state.kv.deletedDocs.length) await saveKv({ deletedDocs });
      recompute({ docs: [...state.docs, doc] });
      const counts = { statement: 0, hint: 0, correction: 0 };
      for (const it of parsed.items) counts[it.role]++;
      reports.push({ ...report, status: 'ok', kind: parsed.kind, chapter: parsed.chapter, chapterTitle: parsed.chapterTitle, counts, pages: parsed.pages });
    } catch (e) {
      console.error(e);
      reports.push({ ...report, status: 'error', error: e.message });
    }
  }
  ensurePlan(true);
  scheduleSync();
  return reports;
}

export async function reparseDoc(docId, kindHint) {
  const doc = state.docs.find((d) => d.id === docId);
  const buffer = await db.get('blobs', docId);
  const parsed = await parseBuffer(buffer, { name: doc.name, kindHint });
  const updated = { ...doc, kind: parsed.kind, parsed };
  await db.put('docs', updated);
  recompute({ docs: state.docs.map((d) => (d.id === docId ? updated : d)) });
  ensurePlan(true);
}

export async function deleteDoc(docId) {
  await db.del('docs', docId);
  await db.del('blobs', docId);
  forgetPdf(docId);
  recompute({ docs: state.docs.filter((d) => d.id !== docId) });
  await saveKv({ deletedDocs: [...new Set([...state.kv.deletedDocs, docId])] });
  ensurePlan(true);
}

// ---------------- Planning du jour ----------------
/** Les `count` prochains exercices conseillés : d'abord les révisions dues, puis des nouveaux. */
function nextExercises(count, exclude = new Set()) {
  const today = dayKey();
  const all = [...state.library.exercises.values()].filter((e) => e.statement && !exclude.has(e.id));
  const due = all
    .filter((e) => { const s = state.srs.get(e.id); return s && s.due <= today; })
    .sort((a, b) => state.srs.get(a.id).due.localeCompare(state.srs.get(b.id).due) || (a.stars || 3) - (b.stars || 3));
  // nouveaux exercices : chapitres actifs, difficulté croissante, chapitres alternés
  const byChapter = new Map();
  for (const e of all) {
    if (state.srs.has(e.id) || !isChapterActive(e.chapterKey)) continue;
    if (!byChapter.has(e.chapterKey)) byChapter.set(e.chapterKey, []);
    byChapter.get(e.chapterKey).push(e);
  }
  const bySheet = state.kv.settings.newOrder === 'sheet';
  for (const list of byChapter.values()) list.sort((a, b) => (bySheet ? 0 : (a.stars || 3) - (b.stars || 3)) || a.order - b.order);
  const fresh = [];
  const queues = [...byChapter.values()];
  while (queues.some((q) => q.length)) for (const q of queues) if (q.length) fresh.push(q.shift());
  return [...due, ...fresh].slice(0, count).map((e) => e.id);
}

const doneTodaySet = () => new Set(state.logs.filter((l) => dayKey(l.ts) === dayKey()).map((l) => l.exId));

function savePlan(plan) {
  db.put('kv', plan, 'plan');
  set({ plan });
  return plan;
}

export function ensurePlan(force = false) {
  const today = dayKey();
  const p = state.plan;
  if (!force && p && p.day === today && p.ids.length) return p;
  // on garde ce qui a déjà été fait aujourd'hui
  const done = doneTodaySet();
  const keep = p && p.day === today ? p.ids.filter((id) => done.has(id)) : [];
  const goal = state.kv.settings.dailyGoal || 3;
  const ids = [...keep, ...nextExercises(Math.max(0, goal - keep.length), new Set([...keep, ...done]))];
  return savePlan({ day: today, ids });
}

export function addExtraToPlan(n = 1) {
  const p = ensurePlan();
  const extra = nextExercises(n, new Set([...p.ids, ...doneTodaySet()]));
  savePlan({ ...p, ids: [...p.ids, ...extra] });
  return extra.length > 0;
}

export function planStatus() {
  const today = dayKey();
  const plan = state.plan && state.plan.day === today ? state.plan : { ids: [] };
  const doneToday = new Set(state.logs.filter((l) => dayKey(l.ts) === today).map((l) => l.exId));
  const items = plan.ids.map((id) => ({ ex: state.library.exercises.get(id), done: doneToday.has(id), state: state.srs.get(id) })).filter((x) => x.ex);
  return { items, done: items.filter((x) => x.done).length, total: items.length };
}

// ---------------- Enregistrer une tentative ----------------
export async function logReview({ exId, rating, usedHint, usedCorrection, durationSec }) {
  const ex = state.library.exercises.get(exId);
  const before = { game: state.game, badges: state.badges };
  const log = {
    id: uid(), exId, ts: Date.now(), rating, stars: ex?.stars ?? null,
    usedHint: !!usedHint, usedCorrection: !!usedCorrection, durationSec: Math.round(durationSec || 0),
  };
  await db.put('logs', log);
  recompute({ logs: [...state.logs, log] });
  scheduleSync();
  const g = state.game;
  return {
    log,
    xp: xpFor(log),
    streakUp: g.streak > before.game.streak,
    streak: g.streak,
    freezeEarned: g.freezes > before.game.freezes,
    freezes: g.freezes,
    newBadges: state.badges.filter((b) => !before.badges.includes(b)).map((id) => BADGES.find((x) => x.id === id)),
    next: state.srs.get(exId),
  };
}

export function previewIntervals(exId) {
  const ex = state.library.exercises.get(exId);
  const s = state.srs.get(exId);
  return [0, 1, 2, 3].map((r) => nextInterval(s, r, ex?.stars ?? 3, exId));
}

export function exerciseStatus(exId) {
  return statusOf(state.srs.get(exId), dayKey());
}

// ---------------- Notifications in-app ----------------
export function toast(t) {
  const item = { id: uid(), ...t };
  set({ toasts: [...state.toasts, item] });
  setTimeout(() => set({ toasts: state.toasts.filter((x) => x.id !== item.id) }), t.duration || 3200);
}

// ---------------- Synchronisation ----------------
let syncTimer = null;
function scheduleSync() {
  if (!state.user) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, 2500);
}

let syncing = false;
export async function syncNow() {
  if (!state.user || syncing) return;
  syncing = true;
  set({ sync: { ...state.sync, status: 'syncing', error: null } });
  try {
    const lastPull = (await db.get('kv', 'lastPull')) || 0;
    const res = await sync.syncNow(state.user.uid, {
      logs: state.logs, docs: state.docs, kv: state.kv, lastPull,
      getBlob: (id) => db.get('blobs', id),
    });
    // logs
    const known = new Set(state.logs.map((l) => l.id));
    const pushed = new Set(res.pushedLogIds);
    const logs = state.logs.map((l) => (pushed.has(l.id) ? { ...l, synced: true } : l));
    for (const l of res.logs) if (!known.has(l.id)) logs.push(l);
    await db.putMany('logs', logs.filter((l) => pushed.has(l.id) || !known.has(l.id)));
    await db.put('kv', res.lastPull, 'lastPull');
    // kv
    for (const [k, v] of Object.entries(res.kv)) await db.put('kv', v, k);
    // documents supprimés ailleurs
    let docs = state.docs.filter((d) => !res.deleted.includes(d.id));
    for (const d of state.docs) if (res.deleted.includes(d.id)) { await db.del('docs', d.id); await db.del('blobs', d.id); }
    recompute({ logs, kv: res.kv, docs });
    // nouveaux documents : on les découpe localement
    for (const { meta, buffer } of res.docs) {
      const parsed = await parseBuffer(buffer, { name: meta.name, kindHint: meta.kind });
      const doc = { id: meta.id, name: meta.name, subjectId: meta.subjectId, kind: parsed.kind, size: buffer.byteLength, addedAt: meta.addedAt || Date.now(), parsed };
      await db.put('blobs', buffer, doc.id);
      await db.put('docs', doc);
      docs = [...docs, doc];
      recompute({ docs });
    }
    applyTheme();
    ensurePlan(res.docs.length > 0);
    set({ sync: { status: 'ok', at: Date.now(), error: null } });
  } catch (e) {
    console.error(e);
    set({ sync: { status: 'error', at: state.sync.at, error: e.message } });
  } finally {
    syncing = false;
  }
}

export const signIn = () => sync.signIn().catch((e) => toast({ icon: '⚠️', title: 'Connexion impossible', text: e.message }));
export const signOut = () => sync.signOut();

// ---------------- Sauvegarde ----------------
export async function exportBackup() {
  const docs = [];
  for (const d of state.docs) {
    const buf = await db.get('blobs', d.id);
    let bin = '';
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    docs.push({ meta: { id: d.id, name: d.name, subjectId: d.subjectId, kind: d.kind, addedAt: d.addedAt }, data: btoa(bin) });
  }
  const payload = { app: 'braise', version: 1, exportedAt: new Date().toISOString(), logs: state.logs, kv: state.kv, docs };
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `braise-sauvegarde-${dayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function importBackup(file) {
  const data = JSON.parse(await file.text());
  if (data.app !== 'braise') throw new Error('Ce fichier n’est pas une sauvegarde Braise');
  const known = new Set(state.logs.map((l) => l.id));
  const logs = [...state.logs, ...data.logs.filter((l) => !known.has(l.id)).map((l) => ({ ...l, synced: false }))];
  await db.putMany('logs', logs);
  const kv = sync.mergeKv(state.kv, data.kv);
  for (const [k, v] of Object.entries(kv)) await db.put('kv', v, k);
  let docs = state.docs;
  for (const { meta, data: b64 } of data.docs) {
    if (docs.some((d) => d.id === meta.id)) continue;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = await parseBuffer(bytes.buffer, { name: meta.name, kindHint: meta.kind });
    const doc = { ...meta, kind: parsed.kind, size: bytes.length, parsed };
    await db.put('blobs', bytes.buffer, meta.id);
    await db.put('docs', doc);
    docs = [...docs, doc];
  }
  recompute({ logs, kv, docs });
  applyTheme();
  ensurePlan(true);
  scheduleSync();
}

export async function resetAll() {
  await db.clear();
  location.reload();
}

export { exerciseId };
