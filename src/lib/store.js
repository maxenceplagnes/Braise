// État global de l'application + actions.
import { useEffect, useRef, useState } from 'preact/hooks';
import { db, sha256, uid } from './db.js';
import { applyAiCards, boxesOf } from './aiCards.js';
import { applyRefCards } from './refCards.js';
import { loadPdfFromBuffer, makeTrimmer, forgetPdf, pdfOps } from './pdf.js';
import { recentErrors, onStorageFull, noteError } from './errors.js';
import { parsePdf, PARSER_VERSION } from './parser.js';
import { parseSiPdf, SI_PARSER_VERSION } from './siParser.js';
import { SI_LINK_CODE, listSiFolder, downloadSiFile, groupSiFiles } from './siSource.js';
import { buildLibrary, DEFAULT_SUBJECTS, SUBJECT_PRESETS, exerciseId, diff5, chapterKey } from './library.js';
import { replay, nextInterval, statusOf, cardLevel, CARD_PARAMS } from './srs.js';
import { fairPlay } from './fair.js';
import { computeGame, freezesToApply, badgeStats, unlockedBadges, xpFor, BADGES, isCard, MAX_FREEZES } from './game.js';
import { dayKey, addDays } from './dates.js';
import * as sync from './sync.js';
import { THEMES } from '../data/vocab.js';
import { GRAMMAR } from '../data/grammar.js';
import { SI_TOPICS, siFormulaCards } from '../data/si-formules.js';
import { hxState, ITEM_BY_ID, equipped, boughtFreezeDays } from './shop.js';
import { challengeState } from './challenges.js';
import { MATHS_PROGRAMMES } from '../data/colles-maths.js';
import { guessChapters } from './sciColle.js';
import { class20 } from './resultats.js';
import { parseProgramme } from './programme.js';
import { syncReminder, setBadge } from './reminder.js';
import { parseColloscope } from './colloscope.js';
import { planningEvents } from './planning.js';
import { browserInfo, isStandalone } from './install.js';
import { APP_VERSION } from './version.js';

export const DEFAULT_SETTINGS = { dailyGoal: 3, newCardsPerDay: 10, vocabLists: {}, vocabDir: 'both', grammarOff: {}, theme: 'auto', newOrder: 'easy', activeChapters: {}, overrides: {} };

const emptyLists = () => Object.fromEntries(sync.LIST_KEYS.map((k) => [k, sync.emptyOf(k)]));

let state = {
  ready: false,
  docs: [],
  logs: [],
  kv: { settings: DEFAULT_SETTINGS, subjects: DEFAULT_SUBJECTS, frozenDays: [], deletedDocs: [], settingsUpdatedAt: 0, settingsStamps: {}, tomb: {}, myArticles: [], ...emptyLists() },
  challenges: null,
  hx: { earned: 0, spent: 0, balance: 0, rows: [], owned: new Set() },
  news: null, // articles d'actualité (news.json)
  plan: null,
  library: { chapters: [], chapterMap: new Map(), exercises: new Map(), cards: new Map() },
  cards: new Map(), // toutes les cartes actives (auto + perso), par id
  srs: new Map(),
  cardSrs: new Map(),
  game: null,
  badges: [],
  user: null,
  classroom: null, // { code, name, owner, admins, banned, members, me: { admin, owner }, error }
  sync: { status: sync.syncAvailable ? 'idle' : 'off', at: null, error: null },
  toasts: [],
  today: dayKey(),
};
const listeners = new Set();

export const getState = () => state;
/** S'abonner aux changements du store (hors composants). */
export const onStore = (f) => { listeners.add(f); return () => listeners.delete(f); };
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

export const normWord = (w) => String(w || '').toLowerCase().replace(/^(a|an|the|to)\s+/, '').replace(/\(.*?\)/g, '').replace(/[^a-z' -]/g, '').trim();
const wordSlug = (en) => normWord(en).replace(/['\s]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 48);

// ---------------- Calculs dérivés ----------------
function derive(partial = {}) {
  const s = { ...state, ...partial };
  const today = dayKey();
  const logs = [...s.logs].sort((a, b) => a.ts - b.ts);
  const library = buildLibrary(s.docs);
  // corrections manuelles (ex. nombre d'étoiles)
  for (const [id, o] of Object.entries(s.kv.settings.overrides || {})) {
    const ex = library.exercises.get(id);
    if (ex && o.stars) { ex.stars = o.stars; if (o.stars > (ex.scale || 5)) ex.scale = 5; }
  }
  const byEx = new Map(), byCard = new Map();
  for (const l of logs) {
    const m = isCard(l) ? byCard : byEx;
    const k = l.cardId || l.exId;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(l);
  }
  const srs = new Map();
  for (const [id, ls] of byEx) srs.set(id, replay(ls, diff5(library.exercises.get(id)) ?? ls[0].stars ?? 3, id));
  // cartes : automatiques (encadrés du cours) + perso, avec les retouches de l'utilisateur
  const cards = new Map();
  const edits = s.kv.cardEdits || {};
  for (const c of library.cards.values()) {
    const e = edits[c.id];
    if (e?.off) continue;
    cards.set(c.id, e?.front ? { ...c, front: e.front } : c);
  }
  // questions et réponses rédigées par Gemini (à la place de celles tirées du texte du PDF)
  applyAiCards(cards, library, s.docs, s.kv.cardsAi, edits);
  // puis la base de cours MPSI intégrée (hors ligne) : question précise et réponse propre pour les encadrés reconnus
  if (s.kv.settings.refCards !== false) applyRefCards(cards, library, edits);
  for (const u of s.kv.userCards || []) {
    if (u.deleted) continue;
    if (u.kind === 'vocab') {
      // un mot = deux cartes : anglais → français et français → anglais
      for (const dir of vocabDirs(s.kv.settings)) cards.set(`${u.id}:${dir}`, { ...u, id: `${u.id}:${dir}`, wordId: u.id, dir, vocab: true, sub: 'vocab', auto: false, chapterKey: null, order: 1e7 + u.createdAt / 1e6 + (dir === 'fe' ? 0.5 : 0) });
      continue;
    }
    const chKey = u.chapter != null && u.chapter !== '' ? chapterKey(u.subjectId, u.chapter) : null;
    cards.set(u.id, { ...u, auto: false, chapterKey: chKey, order: u.createdAt });
  }
  // anglais : listes de vocabulaire activées et chapitres de grammaire (cartes intégrées)
  if (s.kv.subjects.some((x) => x.id === 'anglais')) {
    const userWords = new Set((s.kv.userCards || []).filter((u) => u.kind === 'vocab' && !u.deleted).map((u) => normWord(u.en)));
    const lists = s.kv.settings.vocabLists || {};
    const seen = new Map(); // slug → listes actives qui contiennent le mot
    const dirs = vocabDirs(s.kv.settings);
    THEMES.forEach((t, ti) => {
      if (!lists[t.id]) return;
      t.words.forEach(([en, fr, src], wi) => {
        const n = normWord(en);
        const slug = wordSlug(en);
        if (!slug || userWords.has(n)) return;
        if (seen.has(slug)) { seen.get(slug).push(t.id); return; }
        const inLists = [t.id];
        seen.set(slug, inLists);
        for (const dir of dirs) {
          const id = `voc:${slug}:${dir}`;
          if (edits[id]?.off) continue;
          // un mot des listes mélangées garde son thème d'origine (pour l'affichage)
          cards.set(id, { id, wordId: `voc:${slug}`, dir, vocab: true, builtin: true, auto: false, en, fr, theme: src || t.id, lists: inLists, sub: 'vocab', subjectId: 'anglais', chapterKey: null, order: ti * 1000 + wi + (dir === 'fe' ? 0.5 : 0) });
        }
      });
    });
    const off = s.kv.settings.grammarOff || {};
    GRAMMAR.forEach((g, gi) => {
      if (off[g.id]) return;
      g.cards.forEach((c, i) => {
        if (edits[c.id]?.off) return;
        cards.set(c.id, { ...c, gram: true, builtin: true, auto: false, chapter: g.id, sub: 'grammar', subjectId: 'anglais', chapterKey: null, order: gi * 1000 + i });
      });
    });
  }
  // SI : formulaire intégré, thème par thème (ceux des chapitres déjà au dossier, ou choisis à la main)
  if (s.kv.subjects.some((x) => x.id === 'si')) {
    for (const t of siTopicsOn(s, library)) {
      for (const c of siFormulaCards(t.topic)) {
        if (edits[c.id]?.off) continue;
        cards.set(c.id, { ...c, builtin: true, auto: false, siFormula: true, sub: 'formules', subjectId: 'si', chapterKey: t.chKey, set: t.chKey ? undefined : `Formulaire · ${t.topic.name}`, order: 5e6 + SI_TOPICS.indexOf(t.topic) * 100 + c.order });
      }
    }
  }
  const cardSrs = new Map();
  for (const [id, ls] of byCard) cardSrs.set(id, replay(ls, 3, id, CARD_PARAMS));
  const frozen = new Set(s.kv.frozenDays);
  const game = computeGame(logs, frozen, today, boughtFreezeDays(s.kv.purchases));
  // fair-play : XP des actions trop rapides ou en double non comptée, pénalités
  const fair = fairPlay(logs, s.kv);
  game.xp = fair.xp;
  const badges = unlockedBadges(badgeStats(logs, game, library));
  const challenges = challengeState(fair.blocked.size ? logs.filter((l) => fair.blocked.get(l.id) !== 'fast') : logs, s.kv.colles, today);
  const hx = hxState({ logs, game, badges, kv: s.kv, challenges, fair });
  return { ...partial, logs, library, cards, srs, cardSrs, game, badges, today, hx, challenges, fair };
}

/** Thèmes du formulaire de SI en service : réglage de l'élève, sinon ceux qu'un chapitre du dossier évoque. */
export function siTopicsOn(s = state, library = s.library) {
  const chapters = library.chapters.filter((c) => c.subjectId === 'si');
  const pref = s.kv.settings.siFormulas || {};
  const out = [];
  for (const topic of SI_TOPICS) {
    const ch = chapters.find((c) => topic.kw.test(`${c.num} ${c.title || ''}`));
    const on = pref[topic.id] ?? !!ch;
    if (on) out.push({ topic, chKey: ch?.key || null });
  }
  return out;
}

let fastToastAt = 0;
/** Action qui ne rapporte rien car trop rapide : on le dit (au plus une fois par minute). */
function fairNotice(log) {
  if (state.fair?.blocked.get(log.id) !== 'fast' || Date.now() - fastToastAt < 60_000) return;
  fastToastAt = Date.now();
  toast({ icon: '🐢', title: 'Trop rapide : pas d’XP', text: log.cardId ? 'Prends au moins 2 secondes pour lire la carte avant de la noter.' : 'Exercice validé en quelques secondes : il ne rapporte rien. Fais-le vraiment, l’XP suivra !', duration: 4200 });
}

function recompute(partial) {
  const before = state.ready ? state.challenges : null;
  const penaltiesBefore = state.ready ? state.fair?.penalties.length || 0 : null;
  set(derive(partial));
  // pénalité fair-play qui vient de tomber
  const pen = state.fair?.penalties || [];
  if (penaltiesBefore != null && pen.length > penaltiesBefore) {
    const p = pen[pen.length - 1];
    toast({ icon: '🟨', title: `Carton jaune : −${p.xp} XP, −${p.hx} HX`, text: `Trop d’actions express aujourd’hui (${p.reasons.join(', ')}). Aucune exclusion : continue à travailler normalement, chaque vraie révision rapporte à nouveau.`, duration: 8000 });
  }
  // défi de la semaine réussi à l'instant
  const now = state.challenges;
  if (before && now && before.week === now.week) {
    for (const c of now.list) {
      if (c.done && !before.list.find((b) => b.id === c.id)?.done) toast({ icon: '🎯', title: `Défi réussi : +${c.hx} HX`, text: c.label, duration: 4200 });
    }
  }
  scheduleBadge();
}

let badgeTimer = null;
function scheduleBadge() {
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(() => {
    if (!state.ready) return;
    const plan = planStatus();
    // exercices restants + un par paquet de cartes à réviser
    const decks = state.kv.subjects.filter((x) => deckStats(x.id).todo > 0).length;
    setBadge(plan.total - plan.done + decks);
  }, 1500);
}
const reminderDone = () => (state.game?.doneToday || 0) > 0;

// ---------------- Initialisation ----------------
/**
 * Démarrage. Si le stockage de l'appareil ne répond pas (navigation privée, disque plein,
 * autre onglet qui bloque une mise à jour…), on le dit au lieu de rester sur l'écran d'accueil.
 */
export async function init() {
  onStorageFull((what) => toast({ icon: '💾', title: 'Mémoire de l’appareil presque pleine', text: what === 'db' ? 'Une donnée n’a pas pu être enregistrée. Libère un peu de place (photos, applis) puis relance Epsilon.' : 'De la place a été faite dans les caches ; si ça revient, libère de la place sur l’appareil.', duration: 9000 }));
  let timer;
  try {
    await Promise.race([initInner(), new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('le stockage de l’appareil ne répond pas')), 20_000); })]);
  } catch (e) {
    noteError(e, 'démarrage');
    if (!state.ready) set({ bootError: e.message || String(e) });
  } finally { clearTimeout(timer); }
}
async function initInner() {
  // toute liste synchronisée est relue ici : une nouvelle liste n'a qu'à être ajoutée à LIST_KEYS
  const kvKeys = ['settings', 'subjects', 'frozenDays', 'deletedDocs', 'tomb', 'settingsUpdatedAt', 'settingsStamps', 'myArticles', ...sync.LIST_KEYS];
  const [docs, logs, plan, newsCache, ...values] = await Promise.all([
    db.all('docs'), db.all('logs'), db.get('kv', 'plan'), db.get('kv', 'newsCache'), ...kvKeys.map((k) => db.get('kv', k)),
  ]);
  const got = Object.fromEntries(kvKeys.map((k, i) => [k, values[i]]));
  const { settings, settingsUpdatedAt } = got;
  const kv = {
    ...Object.fromEntries(sync.LIST_KEYS.map((k) => [k, got[k] || sync.emptyOf(k)])),
    settings: { ...DEFAULT_SETTINGS, ...(settings || {}) },
    subjects: got.subjects?.length ? got.subjects : DEFAULT_SUBJECTS,
    frozenDays: got.frozenDays || [],
    deletedDocs: got.deletedDocs || [],
    tomb: got.tomb || {},
    settingsUpdatedAt: settingsUpdatedAt || 0,
    // date de chaque réglage (fusion clé par clé entre appareils) ; un appareil d'avant cette
    // version date tous ses réglages de leur dernière modification, un appareil neuf de 0
    settingsStamps: got.settingsStamps || (settingsUpdatedAt ? Object.fromEntries(Object.keys(settings || {}).map((k) => [k, settingsUpdatedAt])) : {}),
    myArticles: got.myArticles || [],
  };
  // le paquet d'anglais (vocabulaire + grammaire) est toujours là
  if (!kv.subjects.some((x) => x.id === 'anglais')) kv.subjects = [...kv.subjects, SUBJECT_PRESETS.find((p) => p.id === 'anglais')];
  // la matière « Physique » devient « Physique-chimie »
  kv.subjects = kv.subjects.map((x) => (x.id === 'physique' && x.name === 'Physique' ? { ...x, name: 'Physique-chimie' } : x));
  recompute({ docs, logs, kv, plan: plan || null, ready: true, news: newsCache || null });
  loadNews();
  flushFeedback();
  window.addEventListener('online', flushFeedback);
  upgradeDocs();
  scheduleSiSync();
  scheduleAiCards(8000); // cours déjà importés sans cartes rédigées
  applyFreezes();
  applyTheme();
  ensurePlan();
  syncReminder(state.kv.settings, reminderDone);
  // changement de jour pendant que l'appli est ouverte
  setInterval(() => {
    if (dayKey() !== state.today) { recompute({}); applyFreezes(); ensurePlan(); }
  }, 60_000);
  if (sync.syncAvailable) {
    set({ sync: { ...state.sync, status: 'loading' } });
    let authSeq = 0;
    sync.watchAuth(async (user) => {
      const seq = ++authSeq;
      if (user) {
        // les données de l'appareil appartiennent à un autre compte : on ne mélange rien, on demande
        const owner = await dataOwner();
        if (seq !== authSeq) return;
        if (owner && owner.uid !== user.uid) {
          authUser = null;
          set({ user: null, otherAccount: { user, owner }, sync: { ...state.sync, status: 'signedout' } });
          return;
        }
        if (owner?.name !== user.name || !owner.claimed) await claimData(user);
        if (seq !== authSeq) return;
      }
      authUser = user;
      set({ user: withProfile(user), otherAccount: null, sync: { ...state.sync, status: user ? 'idle' : 'signedout' } });
      if (user) syncNow();
    });
    // retour dans l'appli : on regarde ce qui a changé ailleurs, mais pas à chaque clic de fenêtre
    const back = () => { if (state.user && Date.now() - lastSyncAt > 5 * 60_000) syncNow(); };
    window.addEventListener('focus', back);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSync(); else back(); });
    window.addEventListener('pagehide', flushSync);
    // fin de la pause du serveur : on renvoie ce qui attend et on recharge la classe
    sync.onServerPause((paused) => {
      if (paused || !state.user) return;
      syncNow();
      if (state.classroom?.error) loadClassroom({ force: true });
    });
  }
}

function applyFreezes() {
  if (state.kv.settings.sober) return; // mode sobre : pas de séries, donc pas de gels utilisés
  const toFreeze = freezesToApply(state.logs, new Set(state.kv.frozenDays), dayKey(), boughtFreezeDays(state.kv.purchases));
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

let kvVersion = 0; // change à chaque modification locale (pour savoir si une synchro en cours est périmée)
async function saveKv(patch) {
  // l'état est mis à jour tout de suite (deux enregistrements rapprochés ne s'écrasent pas), puis écrit
  kvVersion++;
  const kv = { ...state.kv, ...patch };
  recompute({ kv });
  await Promise.all(Object.entries(patch).map(([k, v]) => db.put('kv', v, k)));
  scheduleSync(8000);
}

export function updateSettings(patch) {
  const settings = { ...state.kv.settings, ...patch };
  const now = Date.now();
  const settingsStamps = { ...(state.kv.settingsStamps || {}) };
  for (const k of Object.keys(patch)) settingsStamps[k] = now;
  saveKv({ settings, settingsUpdatedAt: now, settingsStamps });
  if ('displayName' in patch || 'avatar' in patch) refreshUser();
  if ('theme' in patch || 'cosmetics' in patch || 'sober' in patch || 'textSize' in patch) applyTheme(settings.theme);
  if ('reminder' in patch) syncReminder(settings, reminderDone);
  if ('dailyGoal' in patch || 'dailyGoals' in patch || 'activeChapters' in patch || 'newOrder' in patch) ensurePlan(true);
}

// ------------------------------------------------------------ pseudo et photo de profil
let authUser = null; // compte Google tel quel
export const PSEUDO_MAX = 30;
/**
 * Le compte, avec le pseudo et la photo choisis dans les réglages (sinon ceux de Google).
 * settings.avatar : image (data URL), 'none' (pas de photo) ou vide (photo Google).
 */
export function withProfile(u, st = state.kv?.settings || {}) {
  if (!u) return null;
  const pseudo = String(st.displayName || '').trim().slice(0, PSEUDO_MAX);
  return {
    ...u, googleName: u.name, googlePhoto: u.photo,
    name: pseudo || u.name, photo: st.avatar === 'none' ? null : st.avatar || u.photo,
  };
}
/** Applique le pseudo et la photo au compte (après un changement ici ou sur un autre appareil). */
function refreshUser() {
  if (!authUser) return;
  const u = withProfile(authUser);
  if (u.name !== state.user?.name || u.photo !== state.user?.photo) set({ user: u });
}

// ------------------------------------------------------------ pseudo unique
const PSEUDO_OK = 'braise-pseudo-ok'; // « uid|clé » : pseudo déjà réservé pour ce compte
const cleanPseudo = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, PSEUDO_MAX);
/**
 * Change de pseudo (vide : reprendre le nom Google). Le pseudo est réservé pour le compte :
 * refusé ({ taken: true }) si un autre élève l'a déjà. Sans compte ou sans réseau, il est gardé
 * et vérifié à la prochaine synchronisation.
 */
export async function setPseudo(name) {
  const next = cleanPseudo(name);
  const prev = state.kv.settings.displayName || '';
  if (next === prev) return { ok: true, same: true };
  const u = state.user;
  if (u && sync.syncAvailable) {
    try {
      if (navigator.onLine === false) throw new Error('hors connexion');
      // sans réseau, Firestore réessaie longtemps : au-delà de 8 s, on garde le pseudo et on revérifie plus tard
      await Promise.race([sync.claimPseudo(u.uid, next, prev), new Promise((_, rej) => setTimeout(() => rej(new Error('délai dépassé')), 8000))]);
      localStorage.setItem(PSEUDO_OK, `${u.uid}|${sync.pseudoKey(next)}`);
    } catch (e) {
      if (e.code === 'pseudo/taken') return { ok: false, taken: true };
      console.warn('pseudo non vérifié', e); // hors connexion : revérifié à la prochaine synchro
      localStorage.removeItem(PSEUDO_OK);
    }
  }
  updateSettings({ displayName: next });
  return { ok: true };
}
/**
 * Variante libre d'un pseudo déjà pris : « Max » → « Max 2 », « Max 3 »… (réservée pour uid).
 * null si aucune n'est libre ; lève l'erreur réseau éventuelle (on réessaiera à la prochaine synchro).
 */
async function claimVariant(uid, name) {
  for (let n = 2; n <= 30; n++) {
    const suffix = ` ${n}`;
    const cand = cleanPseudo(`${name.slice(0, PSEUDO_MAX - suffix.length).trim()}${suffix}`);
    try { await sync.claimPseudo(uid, cand, null); return cand; }
    catch (e) { if (e.code !== 'pseudo/taken') throw e; }
  }
  return null;
}
/**
 * Vérifie (une fois par pseudo et par compte) que le pseudo choisi est bien réservé pour soi.
 * Deux élèves avaient parfois le même pseudo avant les pseudos uniques : le premier à se
 * synchroniser le garde, l'autre reçoit une variante libre (« Max 2 ») plutôt que son nom Google.
 */
let pseudoChecking = false;
async function checkPseudo() {
  const u = state.user;
  const name = cleanPseudo(state.kv.settings.displayName);
  if (!u || !name || pseudoChecking || !sync.syncAvailable) return;
  const tag = `${u.uid}|${sync.pseudoKey(name)}`;
  if (localStorage.getItem(PSEUDO_OK) === tag) return;
  pseudoChecking = true;
  try {
    await sync.claimPseudo(u.uid, name, null);
    localStorage.setItem(PSEUDO_OK, tag);
  } catch (e) {
    if (e.code !== 'pseudo/taken') return; // hors connexion, règles… : on réessaiera
    const alt = await claimVariant(u.uid, name).catch(() => undefined);
    if (alt === undefined) return; // coupure pendant la recherche : on réessaiera
    if (cleanPseudo(state.kv.settings.displayName) !== name) return; // changé entre-temps
    updateSettings({ displayName: alt || '' });
    if (alt) localStorage.setItem(PSEUDO_OK, `${u.uid}|${sync.pseudoKey(alt)}`);
    import('./social.js').then((m) => m.publishNow()).catch(() => {});
    toast({
      icon: '✏️', title: alt ? `Tu t’appelles maintenant « ${alt} »` : `Le pseudo « ${name} » est déjà pris`,
      text: `Un autre élève avait aussi le pseudo « ${name} » et l’a gardé.${alt ? ' ' : ' Tu reprends ton nom Google. '}Tu peux choisir un autre pseudo dans Réglages → Compte et classe.`,
      href: '#/settings?p=compte', duration: 10000,
    });
  } finally { pseudoChecking = false; }
}

// ------------------------------------------------------------ pseudo changé par le créateur
/**
 * Change le pseudo d'un membre (créateur de la classe, ou créateur de l'appli).
 * { ok } ou { taken } si un autre élève a déjà ce pseudo.
 */
export async function renameMember(m, name) {
  const next = cleanPseudo(name);
  const code = state.kv.settings.classCode;
  if (!next || !code || !state.user) return { ok: false };
  if (next === m.name) return { ok: true, same: true };
  try {
    await sync.renameMember(code, state.user.uid, m.uid, next);
  } catch (e) {
    if (e.code === 'pseudo/taken') return { ok: false, taken: true };
    toast({ icon: '⚠️', title: 'Pseudo non modifié', text: /permission/i.test(e.message) ? 'Tu n’as pas les droits pour ça (ou les règles Firestore ne sont pas à jour).' : e.message });
    return { ok: false };
  }
  toast({ icon: '✏️', title: `${m.name} s’appelle maintenant « ${next} »`, text: 'Le changement s’appliquera sur ses appareils à sa prochaine ouverture de l’appli.', duration: 5000 });
  await loadClassroom({ force: true });
  return { ok: true };
}
/**
 * Pseudo changé par le créateur de la classe : appliqué ici avant de s'inscrire ou de republier
 * son profil (sinon l'ancien pseudo reviendrait).
 */
let renaming = null, renameAt = 0;
export function applyRename() {
  const code = state.kv.settings.classCode, u = state.user;
  if (!code || !u || !sync.syncAvailable || sync.serverPaused()) return Promise.resolve();
  if (renaming) return renaming;
  if (Date.now() - renameAt < 45_000) return Promise.resolve(); // une lecture au plus toutes les 45 s
  renameAt = Date.now();
  renaming = (async () => {
    const r = await sync.getRename(code, u.uid);
    const name = cleanPseudo(r?.name);
    if (!r || state.user?.uid !== u.uid) return;
    if (name && name !== cleanPseudo(state.kv.settings.displayName)) {
      const prev = state.kv.settings.displayName || '';
      // le pseudo a été réservé pour nous ; on libère l'ancien
      await sync.claimPseudo(u.uid, name, prev).then(() => localStorage.setItem(PSEUDO_OK, `${u.uid}|${sync.pseudoKey(name)}`)).catch((e) => console.warn('pseudo', e));
      updateSettings({ displayName: name });
      toast({ icon: '✏️', title: `Ton pseudo est maintenant « ${name} »`, text: 'Le créateur de la classe l’a changé. Tu peux en choisir un autre dans Réglages → Compte et classe.', href: '#/settings?p=compte', duration: 10000 });
    }
    await sync.clearRename(code, u.uid);
  })().catch((e) => console.warn('renommage', e)).finally(() => { renaming = null; });
  return renaming;
}

export function toggleTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  updateSettings({ theme: dark ? 'light' : 'dark' });
}

window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
  if (state.kv.settings.theme === 'auto') applyTheme();
});

/** Taille du texte (Réglages → Apparence) : multiplie toutes les tailles de police. */
export const TEXT_SIZES = [['s', 'Petite', 0.9], ['m', 'Normale', 1], ['l', 'Grande', 1.12], ['xl', 'Très grande', 1.25]];
export const textScale = (id) => (TEXT_SIZES.find((t) => t[0] === id) || TEXT_SIZES[1])[2];

/** Mode sobre : noir et blanc, sans animations ni flammes, mascotte ou récompenses. */
export const isSober = () => !!state.kv?.settings?.sober;

export function applyTheme(theme = state.kv.settings.theme) {
  const dark = theme === 'dark' || (theme === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  const st = state.kv.settings;
  const sober = !!st.sober;
  root.dataset.sober = sober ? '1' : '';
  try { localStorage.setItem('braise-theme', theme); } catch { /* rien */ }
  try { localStorage.setItem('braise-sober', sober ? 'true' : 'false'); } catch { /* rien */ }
  const ts = textScale(st.textSize);
  root.style.setProperty('--ts', String(ts));
  try { localStorage.setItem('braise-ts', String(ts)); } catch { /* rien */ }
  // cosmétiques de la boutique (ignorés en mode sobre)
  const acc = equipped(st, 'accent');
  const vars = ['--primary', '--primary-2', '--primary-soft'];
  if (!sober && acc && acc.id !== 'accent:night') vars.forEach((v, i) => root.style.setProperty(v, acc.colors[(dark ? 3 : 0) + i]));
  else vars.forEach((v) => root.style.removeProperty(v));
  root.dataset.bg = sober ? 'sober' : equipped(st, 'bg').id.split(':')[1];
  root.dataset.card = sober ? 'sober' : equipped(st, 'card').id.split(':')[1];
  root.dataset.gold = !sober && acc.gold ? '1' : '';
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.removeAttribute('media');
    m.setAttribute('content', sober ? (dark ? '#000000' : '#fafafa') : dark ? '#071230' : '#f8f5ef');
  });
}

// ---------------- Matières & chapitres ----------------
/** Suppressions datées, pour que la synchro sache laquelle est la plus récente : supprimer ou remettre. */
function markTomb(key, del) {
  const cur = state.kv.tomb?.[key];
  return { ...(state.kv.tomb || {}), [key]: { del, updatedAt: Math.max(Date.now(), (cur?.updatedAt || 0) + 1) } };
}
/** Un PDF de nouveau là (réimporté, restauré) : il n'est plus « supprimé », ici ni sur les autres appareils. */
async function undeleteDoc(id) {
  if (!state.kv.deletedDocs.includes(id) && !state.kv.tomb?.[`doc:${id}`]?.del) return;
  await saveKv({ deletedDocs: state.kv.deletedDocs.filter((x) => x !== id), tomb: markTomb(`doc:${id}`, false) });
}

export function addSubject(subject) {
  if (state.kv.subjects.some((s) => s.id === subject.id)) return;
  const key = `sub:${subject.id}`;
  saveKv({ subjects: [...state.kv.subjects, subject], ...(state.kv.tomb?.[key] ? { tomb: markTomb(key, false) } : {}) });
}

export function removeSubject(id) {
  if (state.docs.some((d) => d.subjectId === id)) return false;
  saveKv({ subjects: state.kv.subjects.filter((s) => s.id !== id), tomb: markTomb(`sub:${id}`, true) });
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
async function parseBuffer(buffer, { name, kindHint, onProgress, aiPlan = null, si = null }) {
  const pdf = await loadPdfFromBuffer(buffer);
  try {
    // PDF du dossier de SI : découpage dédié (questions des sujets longs, parties du cours)
    if (si) return await parseSiPdf(pdf, { ...si, trimSegment: makeTrimmer(pdf) });
    return await parsePdf(pdf, { fileName: name, kindHint, trimSegment: makeTrimmer(pdf), onProgress, OPS: await pdfOps(), aiPlan });
  } finally {
    pdf.close();
  }
}

/** Le découpage automatique n'a rien trouvé d'exploitable dans ce document. */
export const parsedEmpty = (parsed) => !(parsed?.items || []).some((it) => ['statement', 'hint', 'correction', 'card'].includes(it.role));

/**
 * Découpage hybride : Gemini lit le texte du PDF (clé de l'élève) et indique où commence
 * chaque exercice ; Epsilon calcule ensuite les zones comme d'habitude. Le plan est gardé
 * avec le document (et synchronisé) : pas besoin de redemander à Gemini.
 */
/** Pages scannées envoyées à Gemini d'un coup, au plus. */
export const SCAN_MAX_PAGES = 30;
async function pageJpeg(pdf, num) {
  const { renderPage } = await import('./pdf.js');
  const c = await renderPage(pdf, num, 1100 / (window.devicePixelRatio || 1));
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Image de la page impossible'))), 'image/jpeg', 0.72));
}
export async function aiSplitDoc(docId, { onStep } = {}) {
  const doc = state.docs.find((d) => d.id === docId);
  const buffer = doc && await db.get('blobs', docId);
  if (!buffer) throw new Error('Document introuvable sur cet appareil.');
  const { planDocument, planScanned } = await import('./gemini.js');
  onStep?.('read');
  const pdf = await loadPdfFromBuffer(buffer.slice(0));
  const subjectName = state.kv.subjects.find((x) => x.id === doc.subjectId)?.name;
  let lines, images = null;
  try {
    ({ lines } = await parsePdf(pdf, { fileName: doc.name, linesOnly: true }));
    // PDF scanné (pas de texte) : on envoie les pages en image
    if (lines.length < 4) {
      if (pdf.numPages > SCAN_MAX_PAGES) throw new Error(`Document scanné de ${pdf.numPages} pages : Gemini en lit au plus ${SCAN_MAX_PAGES} d’un coup. Découpe le PDF en plusieurs fichiers.`);
      onStep?.('scan');
      images = [];
      for (let p = 1; p <= pdf.numPages; p++) images.push(await pageJpeg(pdf, p));
    }
  } finally { pdf.close(); }
  onStep?.('ai');
  const plan = images
    ? await planScanned({ images, fileName: doc.name, subjectName })
    : await planDocument({ lines, fileName: doc.name, subjectName });
  if (!plan.items.length && plan.kind !== 'cours') throw new Error('Gemini n’a trouvé aucun exercice dans ce document.');
  onStep?.('cut');
  const parsed = await parseBuffer(buffer, { name: doc.name, kindHint: null, aiPlan: plan });
  const updated = { ...doc, kind: parsed.kind, parsed, aiPlan: plan, aiAt: Date.now() };
  await db.put('docs', updated);
  recompute({ docs: state.docs.map((d) => (d.id === docId ? updated : d)) });
  ensurePlan(true);
  scheduleSync();
  const counts = { statement: 0, hint: 0, correction: 0, card: 0 };
  for (const it of parsed.items) counts[it.role]++;
  return { counts, kind: parsed.kind, chapter: parsed.chapter, chapterTitle: parsed.chapterTitle };
}

/**
 * QCM d'un chapitre importé écrit par Gemini (clé de l'élève, à sa demande) : le texte du cours
 * (sinon des TD) part chez Google ; le sujet est gardé dans le compte et synchronisé.
 */
export async function aiQcmChapter(chKey) {
  const ch = state.library.chapterMap.get(chKey);
  if (!ch) throw new Error('Chapitre introuvable.');
  const { generateQcm } = await import('./gemini.js');
  const cours = ch.docs.filter((d) => d.kind === 'cours');
  let text = '';
  for (const doc of cours.length ? cours : ch.docs) {
    const buffer = await db.get('blobs', doc.id);
    if (!buffer) continue;
    const pdf = await loadPdfFromBuffer(buffer.slice(0));
    try {
      const { lines } = await parsePdf(pdf, { fileName: doc.name, linesOnly: true });
      text += `${lines.map((l) => l.text).join('\n')}\n`;
    } finally { pdf.close(); }
    if (text.length > 120_000) break;
  }
  // PDF absent ou scanné : les encadrés du cours déjà repérés
  if (text.length < 300) text += ch.cards.filter((c) => c.snippet).map((c) => `${c.label}${c.title ? ` (${c.title})` : ''} : ${c.snippet}`).join('\n');
  if (text.trim().length < 200) throw new Error('Pas assez de texte de cours sur cet appareil pour ce chapitre.');
  const subjectName = state.kv.subjects.find((x) => x.id === ch.subjectId)?.name;
  const qs = await generateQcm({ title: ch.title || ch.label, subjectName, text: text.slice(0, 120_000) });
  const item = { id: chKey, qs, updatedAt: Date.now() };
  await saveKv({ qcmAi: [...(state.kv.qcmAi || []).filter((x) => x.id !== chKey), item] });
  return qs.length;
}

// ---------------- Cartes de cours rédigées par Gemini ----------------
// Pour chaque cours importé (hors anglais) : Gemini lit le PDF et rédige une question explicite et
// la réponse de chaque encadré. Automatique dès qu'un cours arrive, si l'élève a une clé Gemini ;
// sinon on reprend celles d'un camarade de la classe qui a le même PDF.
const AI_FAIL = 'braise-aicards-fail'; // { docId: date du dernier échec } : on réessaie le lendemain
const aiFails = () => { try { return JSON.parse(localStorage.getItem(AI_FAIL) || '{}'); } catch { return {}; } };
/** Documents qui ont du cours : classés « cours », ou dont des encadrés ont été repérés (poly cours + TD). */
export const hasCourse = (d) => d.subjectId !== 'anglais' && !!d.parsed && (d.kind === 'cours' || (d.parsed.items || []).some((it) => it.role === 'card'));
const aiCardsDocs = () => state.docs.filter(hasCourse);
export const aiCardsOf = (docId) => (state.kv.cardsAi || []).find((x) => x.id === docId && !x.deleted) || null;
const classChecked = new Set(); // copies de la classe déjà cherchées pendant cette session
let aiRunning = false, aiRetryTimer = null;

async function saveAiCards(doc, out, by) {
  const item = { id: doc.id, name: doc.name, cards: out.cards, skip: out.skip || [], model: out.model || null, by, updatedAt: Date.now() };
  await saveKv({ cardsAi: [...(state.kv.cardsAi || []).filter((x) => x.id !== doc.id), item] });
  return item;
}

/** Fait rédiger les cartes d'un cours par Gemini (et les partage avec la classe). */
export async function aiCardsForDoc(docId) {
  const doc = state.docs.find((d) => d.id === docId);
  if (!doc) throw new Error('Cours introuvable.');
  const { generateCards, getGeminiKey } = await import('./gemini.js');
  if (!getGeminiKey()) throw new Error('Pas de clé Gemini.');
  const buffer = await db.get('blobs', doc.id);
  let text = '';
  if (!buffer || buffer.byteLength > 18 * 1024 * 1024) {
    text = (doc.parsed.items || []).filter((it) => it.role === 'card' && it.snippet).map((it) => `${it.label} : ${it.snippet}`).join('\n');
    if (text.length < 200) throw new Error('PDF absent de cet appareil.');
  }
  const ch = state.library.chapters.find((x) => x.docs.some((d) => d.id === doc.id));
  const subjectName = state.kv.subjects.find((x) => x.id === doc.subjectId)?.name;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5 * 60_000);
  let out;
  try {
    out = await generateCards({ pdf: buffer && !text ? buffer : null, text, title: ch?.title || doc.parsed.chapterTitle || doc.name.replace(/\.pdf$/i, ''), subjectName, boxes: boxesOf(doc), signal: ctrl.signal });
  } finally { clearTimeout(timer); }
  const item = await saveAiCards(doc, out, 'gemini');
  const code = state.kv.settings.classCode;
  if (code && state.user && sync.syncAvailable) sync.putClassAiCards(code, state.user.uid, doc.id, item).catch((e) => console.warn('cartes classe', e));
  return item;
}

/**
 * File d'attente : les cours sans cartes rédigées, un par un. force : réessayer aussi ceux
 * qui ont échoué (bouton « Rédiger »). Renvoie le nombre de cours traités.
 */
export async function runAiCards({ force = false, only = null } = {}) {
  if (aiRunning) return 0;
  aiRunning = true;
  let done = 0;
  try {
    const { getGeminiKey } = await import('./gemini.js');
    const fails = aiFails();
    const todo = aiCardsDocs().filter((d) => (!only || only.includes(d.id)) && (force || !aiCardsOf(d.id))
      && (force || !fails[d.id] || Date.now() - fails[d.id] > 20 * 3600_000));
    const code = state.kv.settings.classCode;
    for (const doc of todo) {
      // 1. un camarade de la classe a déjà les cartes de ce PDF
      if (!force && code && state.user && sync.syncAvailable && !sync.serverPaused() && !classChecked.has(doc.id)) {
        classChecked.add(doc.id);
        const shared = await sync.getClassAiCards(code, doc.id).catch(() => null);
        if (shared?.cards?.length) { await saveAiCards(doc, shared, 'classe'); done++; continue; }
      }
      // 2. sinon Gemini, avec la clé de l'élève
      if (!getGeminiKey() || (!force && state.kv.settings.aiCards === false)) continue; // coupé : seulement à la demande
      set({ aiCards: { busy: doc.id, name: doc.name, left: todo.length - done } });
      try {
        await aiCardsForDoc(doc.id);
        done++;
        const f = aiFails(); delete f[doc.id]; localStorage.setItem(AI_FAIL, JSON.stringify(f));
      } catch (e) {
        console.warn('cartes Gemini', doc.name, e);
        if (e.status === 429) { // quota gratuit : on reprend dans une minute
          clearTimeout(aiRetryTimer);
          aiRetryTimer = setTimeout(() => runAiCards({ only }), 70_000);
          set({ aiCards: { error: e.message } });
          break;
        }
        const f = aiFails(); f[doc.id] = Date.now(); localStorage.setItem(AI_FAIL, JSON.stringify(f));
        set({ aiCards: { error: `${doc.name} : ${e.message}` } });
        if (/clé/i.test(e.message)) break;
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
  } finally {
    aiRunning = false;
    if (state.aiCards?.busy) set({ aiCards: null });
  }
  return done;
}
let aiTimer = null;
/** Lance la file un peu plus tard (après un import, une synchro, au démarrage). */
export function scheduleAiCards(ms = 4000) {
  clearTimeout(aiTimer);
  aiTimer = setTimeout(() => runAiCards().catch((e) => console.warn(e)), ms);
}
/** Revenir aux questions automatiques pour un cours. */
export function dropAiCards(docId) {
  return saveKv({ cardsAi: (state.kv.cardsAi || []).map((x) => (x.id === docId ? { id: x.id, cards: [], deleted: true, updatedAt: Date.now() } : x)) });
}

/** Oublier le sujet Gemini d'un chapitre (retour aux questions tirées du cours). */
export function dropAiQcm(chKey) {
  return saveKv({ qcmAi: (state.kv.qcmAi || []).map((x) => (x.id === chKey ? { id: x.id, qs: [], deleted: true, updatedAt: Date.now() } : x)) });
}

/** Revenir au découpage automatique (sans Gemini). */
export async function dropAiSplit(docId) {
  const doc = state.docs.find((d) => d.id === docId);
  if (!doc) return;
  const buffer = await db.get('blobs', docId);
  const parsed = await parseBuffer(buffer, { name: doc.name, kindHint: null });
  const { aiPlan, ...rest } = doc;
  const updated = { ...rest, kind: parsed.kind, parsed, aiAt: Date.now() };
  await db.put('docs', updated);
  recompute({ docs: state.docs.map((d) => (d.id === docId ? updated : d)) });
  ensurePlan(true);
  scheduleSync();
}

/** Importe une liste de fichiers. Retourne un rapport par fichier. */
export async function importFiles(files, { subjectId = 'maths', kindHint = null, kindSet, onProgress } = {}) {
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
      // kindSet : true = type choisi à la main, false = verdict du découpage, absent = type venu d'ailleurs (à vérifier)
      const doc = { id, name: file.name, subjectId, kind: parsed.kind, size: buffer.byteLength, addedAt: Date.now(), parsed, ...(kindHint ? (kindSet != null ? { kindSet } : {}) : { kindSet: false }) };
      await db.put('blobs', buffer, id);
      await db.put('docs', doc);
      await undeleteDoc(id);
      recompute({ docs: [...state.docs, doc] });
      const counts = { statement: 0, hint: 0, correction: 0, card: 0 };
      for (const it of parsed.items) counts[it.role]++;
      reports.push({ ...report, id, status: 'ok', kind: parsed.kind, chapter: parsed.chapter, chapterTitle: parsed.chapterTitle, counts, pages: parsed.pages });
    } catch (e) {
      console.error(e);
      reports.push({ ...report, status: 'error', error: e.message });
    }
  }
  ensurePlan(true);
  scheduleSync();
  if (reports.some((r) => r.status === 'ok' && (r.kind === 'cours' || r.counts?.card > 0))) scheduleAiCards(1500);
  if (kindHint && kindSet == null && reports.some((r) => r.status === 'ok')) upgradeDocs();
  return reports;
}

const docChapters = (d) => new Set((d.parsed?.items || []).map((it) => it.chapter ?? d.parsed.chapter ?? 0).concat(d.parsed?.items?.length ? [] : [d.parsed?.chapter ?? 0]));

/**
 * Type à garder quand on relit une fiche. Un type choisi à la main est respecté ; le verdict du
 * découpage peut changer avec lui. Une ancienne fiche « corrigé » ou « indications » (type venu
 * d'une vieille version, ou d'un camarade qui l'avait partagée ainsi) dont le chapitre n'a aucun
 * énoncé ailleurs était presque toujours une fiche de TD mal reconnue : ses exercices restaient
 * « Énoncé manquant », impossibles à ouvrir. On laisse alors le découpage actuel trancher.
 */
export function kindToKeep(d, docs = state.docs) {
  if (d.kindSet) return d.kind;
  if (d.kindSet === false) return null;
  if (d.kind !== 'correction' && d.kind !== 'hints') return d.kind;
  const chs = docChapters(d);
  const elsewhere = docs.some((o) => o.id !== d.id && o.subjectId === d.subjectId
    && (o.parsed?.items || []).some((it) => it.role === 'statement' && chs.has(it.chapter ?? o.parsed.chapter ?? 0)));
  return elsewhere ? d.kind : null;
}

/** Les fiches importées avec une ancienne version du découpage, ou d'un type douteux, sont relues (en arrière-plan). */
let upgrading = null, upgradeAgain = false;
function upgradeDocs() {
  if (upgrading) { upgradeAgain = true; return upgrading; }
  upgrading = (async () => {
    do {
      upgradeAgain = false;
      const old = state.docs.filter((d) => (d.si ? (d.parsed?.siVersion || 0) < SI_PARSER_VERSION
        : (d.parsed?.version || 1) < PARSER_VERSION || (d.kindSet === undefined && !d.aiPlan && kindToKeep(d) === null)));
      for (const d of old) {
        try { await reparseDoc(d.id, d.si ? undefined : kindToKeep(d)); } catch (e) { console.warn('Relecture impossible', d.name, e); }
      }
    } while (upgradeAgain);
  })().finally(() => { upgrading = null; });
  return upgrading;
}
export const upgradeDocsNow = () => upgradeDocs();

export async function reparseDoc(docId, kindHint, { manual = false } = {}) {
  const doc = state.docs.find((d) => d.id === docId);
  const buffer = await db.get('blobs', docId);
  if (!buffer) return;
  if (doc.si) {
    const parsed = await parseBuffer(buffer, { name: doc.name, si: doc.si });
    const updated = { ...doc, kind: parsed.kind, parsed };
    await db.put('docs', updated);
    recompute({ docs: state.docs.map((d) => (d.id === docId ? updated : d)) });
    ensurePlan(true);
    return;
  }
  // un document découpé par Gemini garde son plan, sauf si on change son type à la main
  const keepAi = doc.aiPlan && (!kindHint || kindHint === doc.kind);
  const parsed = await parseBuffer(buffer, { name: doc.name, kindHint: keepAi ? null : kindHint, aiPlan: keepAi ? doc.aiPlan : null });
  const kindSet = manual ? true : kindHint ? doc.kindSet : false;
  const flag = kindSet === undefined ? {} : { kindSet };
  const updated = keepAi ? { ...doc, kind: parsed.kind, parsed, ...flag } : (({ aiPlan, ...d }) => ({ ...d, kind: parsed.kind, parsed, ...flag }))(doc);
  await db.put('docs', updated);
  recompute({ docs: state.docs.map((d) => (d.id === docId ? updated : d)) });
  ensurePlan(true);
}

export async function deleteDoc(docId) {
  await db.del('docs', docId);
  await db.del('blobs', docId);
  forgetPdf(docId);
  recompute({ docs: state.docs.filter((d) => d.id !== docId) });
  await saveKv({ deletedDocs: [...new Set([...state.kv.deletedDocs, docId])], tomb: markTomb(`doc:${docId}`, true) });
  ensurePlan(true);
}

// ---------------- Dossier de SI de la classe (pCloud), synchronisé tout seul ----------------
const SI_KEY = 'braise-si-sync';
const siMem = () => { try { return JSON.parse(localStorage.getItem(SI_KEY) || '{}'); } catch { return {}; } };
const saveSiMem = (m) => localStorage.setItem(SI_KEY, JSON.stringify(m));
/** Pas de téléchargement automatique sous un navigateur piloté (tests), sauf demande explicite. */
const siAutoAllowed = () => !navigator.webdriver || localStorage.getItem('braise-si-test') === '1';
export const siLinkCode = () => state.kv?.settings?.siLink || SI_LINK_CODE;
function setSi(patch) { set({ siSync: { ...(state.siSync || {}), ...patch } }); }
export const siLastSync = () => siMem().lastOk || 0;

let siRunning = null;
/** Met l'appli à jour avec le dossier de SI : nouveaux PDF, PDF modifiés, corrigés arrivés. */
export function syncSi({ manual = false } = {}) {
  if (!siRunning) siRunning = runSiSync({ manual }).catch((e) => { console.warn('SI', e); setSi({ status: 'error', error: e.message || String(e) }); }).finally(() => { siRunning = null; });
  return siRunning;
}

async function putSiDoc(buffer, job, mem) {
  const { f, g, role, hasSujet } = job;
  const id = await sha256(buffer);
  if (state.kv.deletedDocs.includes(id) && !job.force) return { id, skipped: true };
  const si = { fileid: f.fileid, hash: f.hash, chapter: g.chapter, key: g.key, k: g.k, role, hasSujet: !!hasSujet, title: g.title, path: f.path };
  const existing = state.docs.find((d) => d.id === id);
  if (existing && existing.subjectId !== 'si') return { id, skipped: true }; // déjà rangé ailleurs à la main
  const parsed = await parseBuffer(buffer, { name: f.name, si });
  const doc = { id, name: f.name, subjectId: 'si', kind: parsed.kind, size: buffer.byteLength, addedAt: existing?.addedAt || Date.now(), parsed, si };
  await db.put('blobs', buffer, id);
  await db.put('docs', doc);
  if (job.force) await undeleteDoc(id);
  // nouvelle version d'un fichier déjà synchronisé : l'ancienne disparaît (l'historique reste, les numéros aussi)
  const prev = mem.files?.[f.fileid]?.docId;
  if (prev && prev !== id && state.docs.some((d) => d.id === prev && d.si)) {
    await db.del('docs', prev);
    await db.del('blobs', prev);
    forgetPdf(prev);
  }
  recompute({ docs: [...state.docs.filter((d) => d.id !== id && !(prev && prev !== id && d.id === prev && d.si)), doc] });
  return { id, doc };
}

async function runSiSync({ manual }) {
  const st = state.kv.settings;
  if (st.siAuto === false && !manual) return;
  if (!manual && !siAutoAllowed()) return;
  if (!navigator.onLine) { setSi({ status: 'offline' }); return; }
  const code = siLinkCode();
  setSi({ status: 'checking', error: null });
  const mem = siMem();
  if (mem.code !== code) { mem.code = code; mem.numbers = {}; mem.files = {}; }
  mem.files = mem.files || {};
  const listing = await listSiFolder(code);
  const { groups, numbers } = groupSiFiles(listing.files, mem.numbers || {});
  mem.numbers = numbers;
  mem.folder = listing.name;
  if (groups.length && !state.kv.subjects.some((x) => x.id === 'si')) addSubject(SUBJECT_PRESETS.find((p) => p.id === 'si'));
  const jobs = [];
  for (const g of groups) {
    for (const f of g.sujets) jobs.push({ f, g, role: g.corriges.length ? 'sujet' : 'auto' });
    for (const f of g.corriges) jobs.push({ f, g, role: 'corrige', hasSujet: g.sujets.length > 0 });
  }
  const docOf = (j) => { const m = mem.files[j.f.fileid]; return m && state.docs.find((d) => d.id === m.docId); };
  const fresh = (j) => { const m = mem.files[j.f.fileid]; return m && m.hash === j.f.hash && (m.skipped || docOf(j) || state.kv.deletedDocs.includes(m.docId)); };
  const todo = jobs.filter((j) => !fresh(j));
  // un corrigé arrivé, un sujet renommé… : on redécoupe ce qu'on a déjà, sans le retélécharger
  const restale = jobs.filter((j) => fresh(j) && docOf(j)?.si && (() => { const s = docOf(j).si; return s.role !== j.role || s.k !== j.g.k || s.hasSujet !== !!j.hasSujet || s.chapter !== j.g.chapter || s.title !== j.g.title; })());
  const saveData = !manual && navigator.connection?.saveData;
  if (saveData && todo.length) { saveSiMem(mem); setSi({ status: 'pending', pending: todo.length, lastOk: mem.lastOk || 0 }); return; }
  const first = !mem.lastOk;
  const added = [];
  let failed = 0;
  setSi({ status: todo.length ? 'downloading' : 'checking', done: 0, total: todo.length });
  for (const [i, j] of todo.entries()) {
    setSi({ current: j.f.name, done: i });
    try {
      const buffer = await downloadSiFile(code, j.f.fileid);
      const r = await putSiDoc(buffer, j, mem);
      mem.files[j.f.fileid] = { hash: j.f.hash, docId: r.id, ...(r.skipped ? { skipped: true } : {}) };
      saveSiMem(mem);
      if (r.doc) added.push(r.doc);
    } catch (e) {
      console.warn('SI : téléchargement impossible', j.f.name, e);
      failed++;
    }
  }
  for (const j of restale) {
    const d = docOf(j);
    const si = { ...d.si, role: j.role, k: j.g.k, hasSujet: !!j.hasSujet, chapter: j.g.chapter, title: j.g.title, key: j.g.key };
    const updated = { ...d, si };
    await db.put('docs', updated);
    recompute({ docs: state.docs.map((x) => (x.id === d.id ? updated : x)) });
    try { await reparseDoc(d.id); } catch (e) { console.warn('SI : relecture', d.name, e); }
  }
  mem.lastOk = Date.now();
  saveSiMem(mem);
  if (added.length || restale.length) ensurePlan(true);
  const total = state.docs.filter((d) => d.si).length;
  setSi({ status: failed ? 'partial' : 'idle', current: null, done: todo.length, total: todo.length, lastOk: mem.lastOk, failed, docs: total });
  if (added.length) {
    const qs = added.reduce((a, d) => a + (d.parsed?.items || []).filter((it) => it.role === 'statement').length, 0);
    const names = added.map((d) => d.si?.title || d.name).filter((x, i, a) => a.indexOf(x) === i);
    toast(first
      ? { icon: '⚙️', title: 'Sciences de l’ingénieur : dossier récupéré', text: `${added.length} documents de la classe (cours, sujets, corrigés)${qs ? `, ${qs} questions de sujets à travailler` : ''}. Ils se mettent à jour tout seuls.`, duration: 7000 }
      : { icon: '⚙️', title: `SI : ${added.length} nouveau${added.length > 1 ? 'x' : ''} document${added.length > 1 ? 's' : ''}`, text: names.slice(0, 3).join(', ') + (names.length > 3 ? '…' : ''), duration: 6000 });
  } else if (manual) {
    toast({ icon: '✅', title: 'Dossier de SI à jour', text: failed ? `${failed} fichier${failed > 1 ? 's' : ''} n’a pas pu être téléchargé : on réessaiera.` : 'Rien de nouveau pour l’instant.' });
  }
}

/** Vérifie le dossier de SI au lancement, puis toutes les 3 h tant que l'appli est ouverte. */
function scheduleSiSync() {
  const stale = (h) => Date.now() - (siMem().lastOk || 0) > h * 3600_000;
  setSi({ status: 'idle', lastOk: siMem().lastOk || 0, docs: state.docs.filter((d) => d.si).length });
  setTimeout(() => { if (stale(0.25)) syncSi(); }, 4000);
  setInterval(() => { if (stale(3)) syncSi(); }, 20 * 60_000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && stale(1)) syncSi(); });
  window.addEventListener('online', () => { if (stale(1)) syncSi(); });
}

// ---------------- Planning du jour ----------------
/** Les `count` prochains exercices conseillés : d'abord les révisions dues, puis des nouveaux. */
// ------------------------------------------------------------ rattrapage après un DS
/** Pendant combien de jours les chapitres d'un DS raté remontent dans les révisions. */
export const RESCUE_DAYS = 21;
const gradeOn20 = (g) => (g.outOf ? (g.value / g.outOf) * 20 : g.value);
/**
 * Rattrapage d'une note : un DS sous 10/20 (ou nettement sous la moyenne de la classe) fait
 * remonter ses chapitres dans la séance du jour et les cartes pendant 3 semaines.
 * g.rescue : 'on' (forcé), 'off' (arrêté) ou rien (automatique).
 * @returns {{ chapters, until, v20, w, auto }} ou null
 */
export function gradeRescue(g, s = state) {
  if (!g || g.deleted || g.value == null || g.rescue === 'off') return null;
  const v20 = gradeOn20(g);
  const cls = class20(g), auto = v20 < 10 || (cls != null && v20 < cls - 1.5);
  if (!auto && g.rescue !== 'on') return null;
  const today = s.today || dayKey();
  const until = addDays(g.date, RESCUE_DAYS);
  if (!g.date || g.date > today || until < today) return null;
  const guessed = !g.chapters;
  const chapters = (g.chapters || gradeChapters(g, s)).filter((k) => s.library.chapterMap.has(k));
  // matière sans fiches dans Epsilon (anglais, français…), ou colle dont on ne connaît pas le chapitre : rien à faire remonter
  if (!chapters.length && (g.kind === 'colle' || !s.library.chapters.some((c) => c.subjectId === g.subject))) return null;
  return { chapters, guessed: guessed && chapters.length > 0, until, v20, w: v20 < 8 ? 2 : 1, auto };
}
/** Chapitres d'une note d'après son intitulé (« DS 4 : intégration »), ou le programme de colle de maths de la semaine. */
function gradeChapters(g, s) {
  const nums = [...(g.title || '').matchAll(/chap(?:itre)?s?\.?\s*(\d+)/gi)].map((m) => `${g.subject}:${m[1]}`).filter((k) => s.library.chapterMap.has(k));
  if (nums.length) return nums;
  const words = (g.title || '').replace(/math[ée]matiques?|physique|chimie|interrogation|surveill[ée]|devoir|contr[ôo]le|programme|semaine|exercices?/gi, ' ');
  const got = guessChapters({ title: words, subject: g.subject }, s.library.chapters);
  if (got.length || g.kind !== 'colle' || g.subject !== 'maths') return got.slice(0, 3);
  const p = programmes('maths').find((x) => x.from && x.to && x.from <= g.date && g.date <= x.to);
  return p ? guessChapters(p, s.library.chapters).slice(0, 3) : [];
}
/** Notes de DS et de colles sous la même forme. */
const allNotes = (s) => [...(s.kv.grades || []), ...(s.kv.colles || []).filter((c) => !c.deleted && c.kind === 'real' && c.score20 != null).map((c) => ({ id: c.id, subject: c.subject, date: c.date, title: c.title, chapters: c.chapters, rescue: c.rescue, value: c.score20, outOf: 20, kind: 'colle' }))];
/** Rattrapages en cours, le plus récent d'abord : [{ g, r }]. */
export const rescues = (s = state) => allNotes(s).map((g) => ({ g, r: gradeRescue(g, s) })).filter((x) => x.r).sort((a, b) => (a.g.date < b.g.date ? 1 : -1));
/** De quoi reprendre des chapitres : 3 exercices et 10 cartes, les ratés et les à revoir d'abord, jamais les maîtrisés. */
export function rescuePack(chapters, s = state) {
  const rank = { due: 0, learning: 1, new: 2 }, keys = new Set(chapters);
  const pick = (list, srs, n) => list.map((x) => [x, rank[statusOf(srs.get(x.id), s.today)]]).filter((x) => x[1] != null).sort((a, b) => a[1] - b[1] || (a[0].stars || 0) - (b[0].stars || 0)).slice(0, n).map((x) => x[0].id);
  return {
    ex: pick(chapters.flatMap((k) => (s.library.chapterMap.get(k)?.exercises || []).filter((e) => e.statement)), s.srs, 3),
    cards: pick([...s.cards.values()].filter((c) => keys.has(c.chapterKey)), s.cardSrs, 10),
  };
}
/** Chapitres en rattrapage : chapterKey → { w, grade, until }. */
export function rescueChapters(s = state) {
  const map = new Map();
  for (const { g, r } of rescues(s)) {
    for (const k of r.chapters) if (!map.has(k) || map.get(k).w < r.w) map.set(k, { w: r.w, grade: g, until: r.until });
  }
  return map;
}
/** Arrête (ou relance) le rattrapage d'une note. */
export function setGradeRescue(id, mode) {
  const g = (state.kv.grades || []).find((x) => x.id === id);
  if (g) saveGrade({ ...g, rescue: mode });
  else if ((state.kv.colles || []).some((x) => x.id === id)) saveColle({ id, rescue: mode });
  else return;
  ensurePlan(true);
}

// ------------------------------------------------------------ veille de DS
/** Combien de jours avant un DS la séance du jour se met en mode révision. */
export const DS_PREP_DAYS = 5;
const diffD = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** Chapitres probables d'un DS : ceux travaillés ou importés depuis le DS précédent de la matière. */
export function guessDsChapters(ev, s = state) {
  const chs = s.library.chapters.filter((c) => c.subjectId === ev.subject && c.exercises.some((e) => e.statement));
  if (!chs.length) return [];
  const prev = planningEvents(s.kv, addDays(ev.date, -150), addDays(ev.date, -1))
    .filter((e) => e.kind === 'ds' && e.subject === ev.subject).map((e) => e.date).sort().pop();
  const since = prev ? addDays(prev, 1) : addDays(ev.date, -42);
  const sinceMs = Date.parse(since);
  const keys = new Set();
  for (const l of s.logs) {
    if (l.cardId || l.ts < sinceMs) continue;
    const k = s.library.exercises.get(l.exId)?.chapterKey;
    if (k) keys.add(k);
  }
  for (const d of s.docs) {
    if ((d.addedAt || 0) >= sinceMs && d.subjectId === ev.subject && d.parsed?.chapter != null) keys.add(chapterKey(d.subjectId, d.parsed.chapter));
  }
  const picked = chs.filter((c) => keys.has(c.key)).map((c) => c.key);
  return picked.length ? picked : chs.map((c) => c.key);
}

/**
 * DS à préparer : ceux des 5 prochains jours (pas le jour même), dans une matière qui a des fiches.
 * Chaque DS a ses chapitres (devinés, modifiables), répartis sur les jours de révision ;
 * la veille sert à tout relire (carnet d'erreurs, cartes) plutôt qu'à attaquer du nouveau.
 * @returns [{ ev, chapters, days: [{ date, chapters, eve }], today, left, eve }]
 */
let prepCache = null;
export function dsPreps(s = state) {
  const today = s.today || dayKey();
  const sig = [today, s.kv, s.library, s.logs.length, s.docs.length];
  if (prepCache && prepCache.sig.every((x, i) => x === sig[i])) return prepCache.val;
  const val = computeDsPreps(s, today);
  prepCache = { sig, val };
  return val;
}
function computeDsPreps(s, today) {
  const conf = s.kv.settings.dsPrep || {};
  if (s.kv.settings.dsPrepOff) return [];
  const evs = planningEvents(s.kv, addDays(today, 1), addDays(today, DS_PREP_DAYS)).filter((e) => e.kind === 'ds');
  const out = [];
  const seen = new Set();
  for (const ev of evs) {
    const key = `${ev.date}:${ev.subject}`;
    if (seen.has(key) || conf[key]?.off) continue;
    seen.add(key);
    const valid = new Set(s.library.chapters.filter((c) => c.subjectId === ev.subject).map((c) => c.key));
    const chapters = (conf[key]?.chapters || guessDsChapters(ev, s)).filter((k) => valid.has(k));
    if (!chapters.length) continue;
    // jours de révision : de J-5 à J-2, la veille (J-1) à part
    const start = addDays(ev.date, -DS_PREP_DAYS), eveDay = addDays(ev.date, -1);
    const work = [];
    for (let d = start; d < eveDay; d = addDays(d, 1)) work.push(d);
    // chapitre j → jour j mod (nombre de jours) ; s'il y a moins de chapitres que de jours, on tourne
    const days = work.map((date, i) => ({
      date, eve: false,
      chapters: chapters.length >= work.length ? chapters.filter((_, j) => j % work.length === i) : [chapters[i % chapters.length]],
    }));
    days.push({ date: eveDay, chapters, eve: true });
    const todayPlan = days.find((d) => d.date === today) || null;
    out.push({ key, ev, chapters, days, today: todayPlan, left: diffD(today, ev.date), eve: todayPlan?.eve || false, auto: !conf[key]?.chapters });
  }
  return out.sort((a, b) => a.ev.date.localeCompare(b.ev.date));
}
/** Règle la préparation d'un DS : { chapters } ou { off: true }. */
export function setDsPrep(key, patch) {
  const all = { ...(state.kv.settings.dsPrep || {}) };
  all[key] = { ...(all[key] || {}), ...patch };
  // on oublie les DS passés
  const today = dayKey();
  for (const k of Object.keys(all)) if (k.slice(0, 10) < today) delete all[k];
  updateSettings({ dsPrep: all });
  ensurePlan(true);
}

/**
 * Chapitres mis en avant dans la séance et les cartes : veille de DS (poids 3, 4 pour ceux du
 * jour) et rattrapage après un DS raté (poids 1 ou 2).
 * @returns Map chapterKey → { w, kind: 'prep'|'rescue', until, prep?, grade? }
 */
export function boostChapters(s = state) {
  const map = new Map();
  for (const [k, r] of rescueChapters(s)) map.set(k, { ...r, kind: 'rescue' });
  for (const p of dsPreps(s)) {
    const focus = new Set(p.today?.chapters || []);
    for (const k of p.chapters) {
      const w = focus.has(k) && !p.eve ? 4 : 3;
      if (!map.has(k) || map.get(k).w < w) map.set(k, { w, kind: 'prep', until: p.ev.date, prep: p });
    }
  }
  return map;
}

function nextExercises(count, exclude = new Set(), subjectId = null) {
  const today = dayKey();
  const all = [...state.library.exercises.values()].filter((e) => e.statement && !exclude.has(e.id) && (!subjectId || e.subjectId === subjectId));
  const rescue = boostChapters();
  const boosted = (e) => rescue.has(e.chapterKey);
  const prepFor = (e) => (rescue.get(e.chapterKey)?.kind === 'prep' ? rescue.get(e.chapterKey) : null);
  const dueAll = all
    .filter((e) => { const s = state.srs.get(e.id); return s && s.due <= today; })
    // d'abord ce qui n'est pas réussi, puis le plus en retard
    .sort((a, b) => { const x = state.srs.get(a.id), y = state.srs.get(b.id); return (x.lastRating >= 2) - (y.lastRating >= 2) || x.due.localeCompare(y.due) || (diff5(a) || 3) - (diff5(b) || 3); });
  // rattrapage DS : les exercices déjà faits mais mal réussis de ces chapitres reviennent en avance
  const rescueEx = rescue.size ? all
    // veille de DS : aussi ceux dont la révision tomberait avant le DS
    .filter((e) => { const s = state.srs.get(e.id); return boosted(e) && s && s.due > today && s.last !== today && (s.lastRating == null || s.lastRating < 3 || s.lapses || (prepFor(e) && s.due <= prepFor(e).until)); })
    .sort((a, b) => (rescue.get(b.chapterKey).w - rescue.get(a.chapterKey).w) || (state.srs.get(a.id).lastRating ?? 0) - (state.srs.get(b.id).lastRating ?? 0) || (state.srs.get(b.id).lapses || 0) - (state.srs.get(a.id).lapses || 0))
    : [];
  const prepping = all.some(prepFor);
  const eve = prepping && dsPreps().some((p) => p.eve && (!subjectId || p.ev.subject === subjectId));
  const dueAllSorted = [...dueAll.filter(boosted)].sort((a, b) => rescue.get(b.chapterKey).w - rescue.get(a.chapterKey).w);
  const urgent = [...dueAllSorted, ...rescueEx.slice(0, prepping ? count : Math.max(1, Math.floor(count / 2)))];
  const others = dueAll.filter((e) => !boosted(e));
  // nouveaux exercices : chapitres actifs (et chapitres en rattrapage d'abord), difficulté croissante, chapitres alternés
  const byChapter = new Map();
  for (const e of all) {
    if (state.srs.has(e.id) || !(isChapterActive(e.chapterKey) || boosted(e))) continue;
    if (!byChapter.has(e.chapterKey)) byChapter.set(e.chapterKey, []);
    byChapter.get(e.chapterKey).push(e);
  }
  const bySheet = state.kv.settings.newOrder === 'sheet';
  for (const list of byChapter.values()) list.sort((a, b) => (bySheet ? 0 : (diff5(a) || 3) - (diff5(b) || 3)) || a.order - b.order);
  const fresh = [];
  const wOf = (q) => rescue.get(q[0].chapterKey)?.w || 0;
  const qs = [...byChapter.values()];
  for (const queues of [qs.filter((q) => wOf(q) >= 4), qs.filter((q) => wOf(q) > 0 && wOf(q) < 4), qs.filter((q) => !boosted(q[0]))]) {
    while (queues.some((q) => q.length)) for (const q of queues) if (q.length) fresh.push(q.shift());
  }
  // la veille d'un DS : pas d'exercice nouveau et difficile, on consolide
  const freshOk = eve ? fresh.filter((e) => !prepFor(e) || (diff5(e) || 3) <= 3) : fresh;
  // les révisions ne prennent jamais toute la place : au plus la moitié de la journée (arrondie au-dessus) tant qu'il reste du nouveau
  const planned = [...exclude].filter((id) => !subjectId || state.library.exercises.get(id)?.subjectId === subjectId);
  const redone = planned.filter((id) => { const s = state.srs.get(id); return s && s.first !== today; }).length;
  const room = Math.max(0, Math.ceil((planned.length + count) / 2) - redone - urgent.length);
  return [...urgent, ...others.slice(0, room), ...freshOk, ...others.slice(room)].slice(0, count).map((e) => e.id);
}

/** Matières qui ont des exercices (maths, physique-chimie, SI…), dans l'ordre de la bibliothèque. */
export function exerciseSubjects() {
  const has = new Set([...state.library.exercises.values()].filter((e) => e.statement).map((e) => e.subjectId));
  return state.kv.subjects.filter((x) => has.has(x.id));
}
/** Objectif quotidien d'une matière (réglable matière par matière). */
export const subjectGoal = (sid) => state.kv.settings.dailyGoals?.[sid] ?? (state.kv.settings.dailyGoal || 3);
/** Objectif du jour : +2 exercices les jours de révision d'un DS de la matière (pas la veille). */
export const DS_PREP_EXTRA = 2;
export function dayGoal(sid) {
  const g = subjectGoal(sid);
  const p = dsPreps().find((x) => x.ev.subject === sid && x.today);
  return p && !p.eve && g > 0 ? Math.min(12, g + DS_PREP_EXTRA) : g;
}
export function setSubjectGoal(sid, n) {
  updateSettings({ dailyGoals: { ...(state.kv.settings.dailyGoals || {}), [sid]: Math.max(0, Math.min(12, n)) } });
}

const doneTodaySet = () => new Set(state.logs.filter((l) => !l.cardId && dayKey(l.ts) === dayKey()).map((l) => l.exId));

function savePlan(plan) {
  db.put('kv', plan, 'plan');
  set({ plan });
  return plan;
}

const PLAN_V = 3; // v2 : un objectif par matière ; v3 : écarts plus longs, place gardée aux nouveaux
export function ensurePlan(force = false) {
  const today = dayKey();
  const p = state.plan;
  if (!force && p && p.day === today && p.v === PLAN_V && p.ids.length) return p;
  // on garde ce qui a déjà été fait aujourd'hui (et les exercices en plus demandés)
  const done = doneTodaySet();
  const keep = p && p.day === today ? p.ids.filter((id) => done.has(id)) : [];
  const ids = [...keep];
  for (const subj of exerciseSubjects()) {
    const mine = keep.filter((id) => state.library.exercises.get(id)?.subjectId === subj.id).length;
    ids.push(...nextExercises(Math.max(0, dayGoal(subj.id) - mine), new Set([...ids, ...done]), subj.id));
  }
  return savePlan({ day: today, v: PLAN_V, ids });
}

/** Exercices en plus de l'objectif (autant qu'on veut). Renvoie le nombre ajouté. */
export function addExtraToPlan(n = 1, subjectId = null) {
  const p = ensurePlan();
  const extra = nextExercises(n, new Set([...p.ids, ...doneTodaySet()]), subjectId);
  savePlan({ ...p, ids: [...p.ids, ...extra] });
  return extra.length;
}

export function planStatus(subjectId = null) {
  const today = dayKey();
  const plan = state.plan && state.plan.day === today ? state.plan : { ids: [] };
  const doneToday = doneTodaySet();
  let items = plan.ids.map((id) => ({ ex: state.library.exercises.get(id), done: doneToday.has(id), state: state.srs.get(id) })).filter((x) => x.ex);
  if (subjectId) items = items.filter((x) => x.ex.subjectId === subjectId);
  // exercices faits hors séance (bibliothèque) : comptent aussi pour la journée
  const extraDone = [...doneToday].filter((id) => !plan.ids.includes(id) && (!subjectId || state.library.exercises.get(id)?.subjectId === subjectId)).length;
  return { items, done: items.filter((x) => x.done).length, total: items.length, extraDone };
}

/** Avancement de la journée, matière par matière. */
export function planBySubject() {
  return exerciseSubjects().map((subj) => {
    const st = planStatus(subj.id);
    return { subj, ...st, goal: dayGoal(subj.id) };
  });
}

// ---------------- Mode concentration ----------------
/** Enregistre une séance de concentration (minutes travaillées). */
export function logFocus({ min, full }) {
  const item = { id: uid(), ts: Date.now(), day: dayKey(), min, full: !!full, updatedAt: Date.now() };
  const before = state.hx.earned;
  saveKv({ focus: [...(state.kv.focus || []), item] });
  const gain = state.hx.earned - before;
  const hx = gain > 0 ? `+${gain} HX` : '';
  if (full) toast({ icon: '🍅', title: `${min} min de concentration`, text: `${hx ? `${hx} · ` : ''}Fais une vraie pause !` });
  else if (gain > 0) toast({ icon: '🪙', title: `${min} min de concentration`, text: hx });
}
/** Résultat de fin de saison (classement du mois) : récompense en HX gardée et synchronisée. */
export function addSeasonResult(r) {
  if ((state.kv.seasons || []).some((x) => x.id === r.id)) return;
  saveKv({ seasons: [...(state.kv.seasons || []), r] });
}

/** Gammes de calcul et quiz express : un résultat par série. */
/** Tableau périodique : réussite par élément (3 bonnes réponses d'affilée = maîtrisé). */
export function recordElement(sym, good) {
  const cur = (state.kv.elements || {})[sym] || { n: 0, ok: 0, s: 0 };
  const next = { n: cur.n + 1, ok: cur.ok + (good ? 1 : 0), s: good ? (cur.s || 0) + 1 : 0, updatedAt: Date.now() };
  saveKv({ elements: { ...(state.kv.elements || {}), [sym]: next } });
}
export function addGammeResult(r) {
  const item = { id: `g:${uid()}`, ts: Date.now(), day: dayKey(), updatedAt: Date.now(), ...r };
  saveKv({ gammes: [...(state.kv.gammes || []), item] });
  return item;
}
/** Notes de DS (et autres notes) : ajout, modification, suppression (douce). */
export function saveGrade(g) {
  const item = { ...g, id: g.id || `ds:${uid()}`, updatedAt: Date.now() };
  saveKv({ grades: [...(state.kv.grades || []).filter((x) => x.id !== item.id), item] });
  return item;
}
/** Pronote : semaines de cours reçues, et liste complète des notes après rapprochement (lib/pronote.js). */
export function savePronote({ weeks, grades }) {
  const patch = {};
  if (weeks?.length) { const ids = new Set(weeks.map((w) => w.id)); patch.pronote = [...(state.kv.pronote || []).filter((w) => !ids.has(w.id)), ...weeks]; }
  if (grades) patch.grades = grades;
  if (Object.keys(patch).length) saveKv(patch);
}
/** Colles venues d'e-colle, déjà fusionnées avec les tiennes (src/lib/ecolleMap.js). */
export const saveColles = (colles) => saveKv({ colles });
/** Carnet d'erreurs : ajout, modification, suppression (douce). */
export function addMistake(m) {
  const item = { ts: Date.now(), ...m, id: `er:${uid()}`, text: String(m.text || '').trim().slice(0, 400), updatedAt: Date.now() };
  saveKv({ mistakes: [...(state.kv.mistakes || []), item] });
  return item;
}
export function updateMistake(id, patch) {
  saveKv({ mistakes: (state.kv.mistakes || []).map((x) => (x.id === id ? { ...x, ...patch, updatedAt: Date.now() } : x)) });
}
export const deleteMistake = (id) => updateMistake(id, { deleted: true });

/** Thème anglais : une tentative corrigée (texte, phrases, texte libre), 80 gardées. */
export function saveThemeAttempt(a) {
  const item = { ts: Date.now(), ...a, id: a.id || `th:${uid()}`, text: String(a.text || '').slice(0, 3000), updatedAt: Date.now() };
  const list = [...(state.kv.themes || []).filter((x) => x.id !== item.id), item].sort((p, q) => (p.ts || 0) - (q.ts || 0));
  saveKv({ themes: list.filter((x) => !x.deleted).slice(-80).concat(list.filter((x) => x.deleted).slice(-40)) });
  return item;
}
/** Informatique (ITC) : où en est chaque exercice (réussi, essais, dernier code). */
export function saveItc(id, patch) {
  const cur = (state.kv.itc || []).find((x) => x.id === id) || { id, ok: false, tries: 0 };
  const item = { ...cur, ...patch, id, ts: Date.now(), updatedAt: Date.now() };
  if (typeof item.code === 'string') item.code = item.code.slice(0, 4000);
  saveKv({ itc: [...(state.kv.itc || []).filter((x) => x.id !== id), item] });
  return item;
}
/** Français-philo : un essai (problématique, introduction, plan), 100 gardés. */
export function savePhiloAttempt(a) {
  const item = { ts: Date.now(), ...a, id: a.id || `ph:${uid()}`, text: String(a.text || '').slice(0, 8000), updatedAt: Date.now() };
  const list = [...(state.kv.philo || []).filter((x) => x.id !== item.id), item].sort((p, q) => (p.ts || 0) - (q.ts || 0));
  saveKv({ philo: list.filter((x) => !x.deleted).slice(-100).concat(list.filter((x) => x.deleted).slice(-40)) });
  return item;
}
export const deletePhiloAttempt = (id) => saveKv({ philo: (state.kv.philo || []).map((x) => (x.id === id ? { id: x.id, ts: x.ts, deleted: true, updatedAt: Date.now() } : x)) });
/** Carnet de citations (français-philo), avec révision espacée (due, ivl en jours). */
export function saveCitation(c) {
  const cur = (state.kv.citations || []).find((x) => x.id === c.id);
  const clip = (v, n) => String(v || '').trim().slice(0, n);
  const item = { due: Date.now(), ivl: 0, reps: 0, ts: Date.now(), ...cur, ...c, id: c.id || `ci:${uid()}`, text: clip(c.text, 600), passage: clip(c.passage, 120), page: clip(c.page, 12), comment: clip(c.comment, 400), updatedAt: Date.now() };
  saveKv({ citations: [...(state.kv.citations || []).filter((x) => x.id !== item.id), item].slice(-600) });
  return item;
}
export const deleteCitation = (id) => saveKv({ citations: (state.kv.citations || []).map((x) => (x.id === id ? { id: x.id, deleted: true, updatedAt: Date.now() } : x)) });
/** Synthèse de documents en anglais : une copie et sa correction, 60 gardées. */
export function saveSynthese(a) {
  const item = { ts: Date.now(), ...a, id: a.id || `sy:${uid()}`, text: String(a.text || '').slice(0, 9000), updatedAt: Date.now() };
  const list = [...(state.kv.syntheses || []).filter((x) => x.id !== item.id), item].sort((p, q) => (p.ts || 0) - (q.ts || 0));
  saveKv({ syntheses: list.filter((x) => !x.deleted).slice(-60).concat(list.filter((x) => x.deleted).slice(-40)) });
  return item;
}
export const deleteSynthese = (id) => saveKv({ syntheses: (state.kv.syntheses || []).map((x) => (x.id === id ? { id: x.id, ts: x.ts, deleted: true, updatedAt: Date.now() } : x)) });
/** Concours blanc : sessions et épreuves (notes privées, jamais publiées). */
export function saveConcours(c) {
  const item = { ts: Date.now(), ...c, id: c.id || `cb:${uid()}`, updatedAt: Date.now() };
  if (typeof item.title === 'string') item.title = item.title.slice(0, 120);
  if (Array.isArray(item.items)) item.items = item.items.slice(0, 8);
  const list = [...(state.kv.concours || []).filter((x) => x.id !== item.id), item];
  saveKv({ concours: list.filter((x) => !x.deleted).slice(-120).concat(list.filter((x) => x.deleted).slice(-60)) });
  return item;
}
export const deleteConcours = (id) => saveKv({ concours: (state.kv.concours || []).map((x) => (x.id === id ? { id: x.id, ts: x.ts, deleted: true, updatedAt: Date.now() } : x)) });
/** Méthodes « déclic » suivies (banque : ref) ou notées par l'élève, en révision espacée. */
export function saveDeclic(d) {
  const cur = (state.kv.declics || []).find((x) => x.id === d.id);
  const clip = (v, n) => (v == null ? v : String(v).trim().slice(0, n));
  const item = { due: Date.now(), ivl: 0, reps: 0, ts: Date.now(), ...cur, ...d, id: d.id || `dc:${uid()}`, updatedAt: Date.now() };
  item.quand = clip(item.quand, 300); item.declic = clip(item.declic, 400);
  const list = [...(state.kv.declics || []).filter((x) => x.id !== item.id), item];
  saveKv({ declics: list.filter((x) => !x.deleted).slice(-500).concat(list.filter((x) => x.deleted).slice(-100)) });
  return item;
}
/** Compréhension orale : une écoute corrigée (restitution ou dictée), 300 gardées. */
export function saveEcoute(e) {
  const cur = (state.kv.ecoutes || []).find((x) => x.id === e.id);
  const item = { ts: Date.now(), ...cur, ...e, id: e.id || `ec:${uid()}`, updatedAt: Date.now() };
  item.text = String(item.text || '').slice(0, 4000);
  item.notes = String(item.notes || '').slice(0, 3000);
  const list = [...(state.kv.ecoutes || []).filter((x) => x.id !== item.id), item];
  saveKv({ ecoutes: list.filter((x) => !x.deleted).slice(-300).concat(list.filter((x) => x.deleted).slice(-100)) });
  return item;
}
/** Tournures C1 : paragraphes (défi, tirage libre) et séries de transformations, 300 gardés. */
export function saveTournure(e) {
  const cur = (state.kv.tournures || []).find((x) => x.id === e.id);
  const item = { ts: Date.now(), ...cur, ...e, id: e.id || `tn:${uid()}`, updatedAt: Date.now() };
  item.text = String(item.text || '').slice(0, 4000);
  const list = [...(state.kv.tournures || []).filter((x) => x.id !== item.id), item];
  saveKv({ tournures: list.filter((x) => !x.deleted).slice(-300).concat(list.filter((x) => x.deleted).slice(-100)) });
  return item;
}
export const deleteTournure = (id) => saveKv({ tournures: (state.kv.tournures || []).map((x) => (x.id === id ? { id: x.id, ts: x.ts, deleted: true, updatedAt: Date.now() } : x)) });
export const deleteEcoute = (id) => saveKv({ ecoutes: (state.kv.ecoutes || []).map((x) => (x.id === id ? { id: x.id, ts: x.ts, deleted: true, updatedAt: Date.now() } : x)) });
export const deleteDeclic = (id) => saveKv({ declics: (state.kv.declics || []).map((x) => (x.id === id ? { id: x.id, ts: x.ts, deleted: true, updatedAt: Date.now() } : x)) });
export const deleteThemeAttempt = (id) => saveKv({ themes: (state.kv.themes || []).map((x) => (x.id === id ? { id: x.id, ts: x.ts, deleted: true, updatedAt: Date.now() } : x)) });

/** Emploi du temps : créneaux hebdomadaires. */
export function saveSlot(sl) {
  const item = { ...sl, id: sl.id || `tt:${uid()}`, updatedAt: Date.now() };
  saveKv({ timetable: [...(state.kv.timetable || []).filter((x) => x.id !== item.id), item] });
  return item;
}
export const deleteSlot = (id) => saveKv({ timetable: (state.kv.timetable || []).map((x) => (x.id === id ? { ...x, deleted: true, updatedAt: Date.now() } : x)) });
/** Ajoute des créneaux (import) ; `replace` efface d'abord l'emploi du temps actuel. */
export function addSlots(slots, { replace = false } = {}) {
  const now = Date.now();
  const cur = (state.kv.timetable || []).map((x) => (replace && !x.deleted ? { ...x, deleted: true, updatedAt: now } : x));
  saveKv({ timetable: [...cur, ...slots.map((sl) => ({ ...sl, id: `tt:${uid()}`, updatedAt: now }))] });
}
/** Parties des jeux (défi du jour, jeux solo) : on garde les 300 dernières. */
export function addGame(g) {
  const item = { ...g, id: `gm:${uid()}`, ts: Date.now(), day: dayKey(), updatedAt: Date.now() };
  saveKv({ games: [...(state.kv.games || []), item].slice(-300) });
  return item;
}
export const deleteGrade = (id) => saveKv({ grades: (state.kv.grades || []).map((x) => (x.id === id ? { ...x, deleted: true, updatedAt: Date.now() } : x)) });

export const focusOfDay = (day = dayKey()) => (state.kv.focus || []).filter((f) => !f.deleted && f.day === day);

// ---------------- Enregistrer une tentative ----------------
export async function logReview({ exId, rating, usedHint, usedCorrection, durationSec, via }) {
  const ex = state.library.exercises.get(exId);
  const before = { game: state.game, badges: state.badges };
  const log = {
    id: uid(), exId, ts: Date.now(), rating, stars: diff5(ex),
    usedHint: !!usedHint, usedCorrection: !!usedCorrection, durationSec: Math.round(durationSec || 0),
    fp: 1, ...(via ? { via } : {}), // fp : enregistré par une appli qui applique les délais du fair-play
  };
  await db.put('logs', log);
  recompute({ logs: [...state.logs, log] });
  scheduleSync(LOG_SYNC);
  fairNotice(log);
  const g = state.game;
  return {
    log,
    xp: state.fair.xpOf.get(log.id) ?? xpFor(log),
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
  return [0, 1, 2, 3].map((r) => nextInterval(s, r, diff5(ex) ?? 3, exId));
}

// ---------------- Cartes de révision ----------------
/** Cartes d'une matière (paquet), éventuellement d'un seul chapitre. */
export const subOf = (c) => c.sub || (c.subjectId === 'anglais' ? 'vocab' : null);
export function deckCards(subjectId, chKey = null, { sub = null, list = null } = {}) {
  return [...state.cards.values()].filter((c) => c.subjectId === subjectId && (!chKey || c.chapterKey === chKey)
    && (!sub || subOf(c) === sub) && (!list || c.theme === list || c.chapter === list || c.lists?.includes(list)));
}

/** Sens de révision du vocabulaire : les deux (par défaut), anglais → français ou français → anglais. */
export function vocabDirs(settings = state.kv.settings) {
  const d = settings?.vocabDir;
  return d === 'ef' ? ['ef'] : d === 'fe' ? ['fe'] : ['ef', 'fe'];
}
/** Le sens 🇫🇷 → 🇬🇧 d'un mot arrive une fois le sens 🇬🇧 → 🇫🇷 vu (dès la même séance). */
function siblingReady(c) {
  if (!c.vocab || c.dir !== 'fe' || state.kv.settings.vocabDir === 'fe') return true;
  return state.cardSrs.has(`${c.wordId}:ef`) || state.cards.get(`${c.wordId}:ef`) == null;
}

const cardChapterActive = (c) => !c.chapterKey || isChapterActive(c.chapterKey);

/** Combien de nouvelles cartes ont déjà été vues aujourd'hui dans ce paquet. */
function newCardsSeenToday(subjectId, sub = null) {
  const today = dayKey();
  let n = 0;
  for (const [id, s] of state.cardSrs) {
    const c = state.cards.get(id);
    if (s.first === today && c?.subjectId === subjectId && (!sub || subOf(c) === sub)) n++;
  }
  return n;
}

export function deckStats(subjectId, chKey = null, opts = {}) {
  if (subjectId === 'anglais' && !opts.sub && !chKey) {
    // total du paquet d'anglais = vocabulaire + grammaire (chacun son quota de nouvelles cartes)
    const a = deckStats('anglais', null, { sub: 'vocab' }), b = deckStats('anglais', null, { sub: 'grammar' });
    const out = {};
    for (const k of Object.keys(a)) out[k] = a[k] + b[k];
    return { ...out, vocab: a, grammar: b };
  }
  const today = dayKey();
  const list = deckCards(subjectId, chKey, opts);
  const c = { total: list.length, due: 0, new: 0, learning: 0, mastered: 0, newAvail: 0, known: 0 }; // known : dernière réponse « Bien » ou « Facile »
  // les cartes avancées par le rattrapage DS comptent comme « à revoir »
  const early = new Set(rescueCards(list, today).map((x) => x.id));
  c.rescue = early.size;
  for (const card of list) {
    const st = early.has(card.id) ? 'due' : statusOf(state.cardSrs.get(card.id), today);
    c[st]++;
    if (cardLevel(state.cardSrs.get(card.id)) === 'mastered') c.known++;
  }
  const rescueSet = boostChapters();
  const newOk = list.filter((x) => !state.cardSrs.has(x.id) && (cardChapterActive(x) || rescueSet.has(x.chapterKey)) && siblingReady(x)).length;
  const budget = chKey || opts.list ? Infinity : Math.max(0, (state.kv.settings.newCardsPerDay ?? 10) - newCardsSeenToday(subjectId, opts.sub));
  c.newAvail = Math.min(newOk, budget);
  c.todo = c.due + c.newAvail;
  return c;
}

/** Rattrapage DS : cartes (déjà vues) des chapitres du DS dont la révision tombe dans les 7 jours. */
function rescueCards(list, today = dayKey()) {
  const rescue = boostChapters();
  if (!rescue.size) return [];
  const week = addDays(today, 7);
  // veille de DS : toutes les cartes vues des chapitres du DS qui reviendraient avant le DS
  const limit = (k) => (rescue.get(k).kind === 'prep' ? rescue.get(k).until : week);
  return list.filter((c) => { const s = state.cardSrs.get(c.id); return rescue.has(c.chapterKey) && s && s.due > today && s.due <= limit(c.chapterKey) && s.last !== today; })
    .sort((a, b) => state.cardSrs.get(a.id).due.localeCompare(state.cardSrs.get(b.id).due))
    .slice(0, 20);
}

/** File de révision : cartes dues (les plus en retard d'abord), puis nouvelles cartes du jour. */
export function cardQueue(subjectId, { chKey = null, sub = null, list: listId = null } = {}) {
  const today = dayKey();
  if (subjectId === 'anglais' && !sub) sub = 'vocab';
  const opts = { sub, list: listId };
  const list = deckCards(subjectId, chKey, opts);
  const rescue = boostChapters();
  const boosted = (c) => rescue.has(c.chapterKey);
  const due = list.filter((c) => { const s = state.cardSrs.get(c.id); return s && s.due <= today; })
    .sort((a, b) => boosted(b) - boosted(a) || state.cardSrs.get(a.id).due.localeCompare(state.cardSrs.get(b.id).due));
  // rattrapage DS : cartes des chapitres du DS qui seraient revenues dans la semaine
  const early = rescueCards(list, today);
  const fresh = freshCards(list, chKey);
  const { newAvail } = deckStats(subjectId, chKey, opts);
  return [...due, ...early, ...fresh.slice(0, newAvail)].map((c) => c.id);
}

const openCard = (c, chKey, rescue) => chKey || cardChapterActive(c) || rescue.has(c.chapterKey);
/** Cartes jamais vues, dans l'ordre où on les découvre. */
function freshCards(list, chKey = null) {
  const rescue = boostChapters(), boosted = (c) => rescue.has(c.chapterKey);
  return list.filter((c) => !state.cardSrs.has(c.id) && openCard(c, chKey, rescue) && siblingReady(c))
    .sort((a, b) => boosted(b) - boosted(a) || (a.chapterKey || '').localeCompare(b.chapterKey || '', 'fr', { numeric: true }) || (b.dir === 'fe') - (a.dir === 'fe') || a.order - b.order);
}
const freeSub = (subjectId, sub) => sub || (subjectId === 'anglais' ? 'vocab' : null);
/** Ce qu'il reste à faire « à volonté » : cartes jamais vues, cartes déjà vues. */
export function freeStats(subjectId, { chKey = null, sub = null, list = null } = {}) {
  const all = deckCards(subjectId, chKey, { sub: freeSub(subjectId, sub), list }), rescue = boostChapters();
  return { fresh: all.filter((c) => !state.cardSrs.has(c.id) && openCard(c, chKey, rescue)).length, seen: all.filter((c) => state.cardSrs.has(c.id)).length };
}
/**
 * Révision à volonté : les `n` cartes suivantes, sans limite du jour. mode : 'new' (jamais vues), 'seen'
 * (déjà vues : pas sues d'abord, puis les plus proches de leur échéance, celles du jour en dernier) ou 'mix'.
 */
export function freeCards(subjectId, { chKey = null, sub = null, list = null, mode = 'mix', skip = new Set(), n = 10 } = {}) {
  const today = dayKey();
  const all = deckCards(subjectId, chKey, { sub: freeSub(subjectId, sub), list }).filter((c) => !skip.has(c.id));
  const st = (c) => state.cardSrs.get(c.id);
  const fresh = mode === 'seen' ? [] : freshCards(all, chKey);
  const seen = mode === 'new' ? [] : all.filter(st).sort((a, b) => (st(a).last === today) - (st(b).last === today) || (st(a).lastRating >= 2) - (st(b).lastRating >= 2) || st(a).due.localeCompare(st(b).due));
  const out = [];
  for (let i = 0; out.length < n && (i < fresh.length || i < seen.length); i++) for (const l of [seen, fresh]) if (i < l.length && out.length < n) out.push(l[i].id);
  return out;
}

export async function logCard({ cardId, rating, durationSec, via }) {
  const before = { game: state.game, badges: state.badges };
  const log = { id: uid(), kind: 'card', cardId, ts: Date.now(), rating, durationSec: Math.round((durationSec || 0) * 10) / 10, fp: 1, ...(via ? { via } : {}) };
  await db.put('logs', log);
  recompute({ logs: [...state.logs, log] });
  scheduleSync(LOG_SYNC);
  fairNotice(log);
  const g = state.game;
  return {
    log, xp: state.fair.xpOf.get(log.id) ?? xpFor(log), streakUp: g.streak > before.game.streak, streak: g.streak,
    newBadges: state.badges.filter((b) => !before.badges.includes(b)).map((id) => BADGES.find((x) => x.id === id)),
    next: state.cardSrs.get(cardId),
  };
}

export function previewCardIntervals(cardId) {
  const s = state.cardSrs.get(cardId);
  return [0, 1, 2, 3].map((r) => nextInterval(s, r, 3, cardId, CARD_PARAMS));
}

export function saveUserCard(card) {
  const now = Date.now();
  const list = [...(state.kv.userCards || [])];
  const i = list.findIndex((c) => c.id === card.id);
  const value = { ...(i >= 0 ? list[i] : { id: `ucard:${uid()}`, createdAt: now }), ...card, updatedAt: now };
  if (i >= 0) list[i] = value; else list.push(value);
  saveKv({ userCards: list });
  return value;
}

/**
 * Importe des cartes ({ front, back, deck? }) dans le paquet d'une matière (fichier CSV, export
 * Anki ou Quizlet). « set » : nom du lot (paquet Anki, nom du fichier) pour les regrouper.
 * Les cartes déjà présentes (même recto et verso) sont ignorées.
 */
export function importUserCards(items, { subjectId, chapter = null, set = '' }) {
  const now = Date.now();
  const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const known = new Set((state.kv.userCards || []).filter((c) => !c.deleted && c.subjectId === subjectId && c.kind !== 'vocab').map((c) => `${norm(c.front)}\u0000${norm(c.back)}`));
  const fresh = [];
  for (const it of items) {
    const front = String(it.front || '').trim(), back = String(it.back || '').trim();
    const k = `${norm(front)}\u0000${norm(back)}`;
    if (!front || !back || known.has(k)) continue;
    known.add(k);
    const lot = String(it.deck || set || '').trim().slice(0, 60);
    fresh.push({ id: `ucard:${uid()}`, subjectId, chapter, front, back, ...(lot ? { set: lot } : {}), imported: true, createdAt: now + fresh.length, updatedAt: now });
  }
  if (fresh.length) saveKv({ userCards: [...(state.kv.userCards || []), ...fresh] });
  return { added: fresh.length, dup: items.length - fresh.length };
}

export function deleteUserCard(id) {
  saveKv({ userCards: (state.kv.userCards || []).map((c) => (c.id === id ? { id, deleted: true, updatedAt: Date.now() } : c)) });
}

/** Retouche d'une carte automatique : { off: true } pour la masquer, { front } pour changer la question. */
export function editAutoCard(id, patch) {
  const cur = state.kv.cardEdits?.[id] || {};
  saveKv({ cardEdits: { ...state.kv.cardEdits, [id]: { ...cur, ...patch, updatedAt: Date.now() } } });
}

// ---------------- Anglais : vocabulaire ----------------

function ensureEnglish(kvPatch = {}) {
  if (state.kv.subjects.some((x) => x.id === 'anglais')) return kvPatch;
  return { ...kvPatch, subjects: [...state.kv.subjects, SUBJECT_PRESETS.find((p) => p.id === 'anglais')] };
}

export function setVocabList(id, on) {
  updateSettings({ vocabLists: { ...(state.kv.settings.vocabLists || {}), [id]: on } });
}
export function setGrammarChapter(id, on) {
  updateSettings({ grammarOff: { ...(state.kv.settings.grammarOff || {}), [id]: !on } });
}
/** « Je connais déjà » : masque les deux sens d'un mot intégré (ou les réaffiche). */
export function hideBuiltinWord(wordId, off = true) {
  const now = Date.now();
  const e = { ...state.kv.cardEdits };
  for (const dir of ['ef', 'fe']) e[`${wordId}:${dir}`] = { ...(e[`${wordId}:${dir}`] || {}), off, updatedAt: now };
  saveKv({ cardEdits: e });
}
export const builtinWordId = (en) => `voc:${wordSlug(en)}`;

export function vocabWords() {
  return (state.kv.userCards || []).filter((c) => c.kind === 'vocab' && !c.deleted);
}

export function hasWord(en) {
  const n = normWord(en);
  return state.cards.has(`voc:${wordSlug(en)}:ef`) || vocabWords().some((w) => normWord(w.en) === n);
}

/** Ajoute des mots ({ en, fr, example?, theme? }) ; les doublons sont ignorés. Renvoie le nombre ajouté. */
export function addVocab(items) {
  const now = Date.now();
  const known = new Set(vocabWords().map((w) => normWord(w.en)));
  const fresh = [];
  for (const it of items) {
    const en = String(it.en || '').trim(), fr = String(it.fr || '').trim();
    if (!en || !fr || known.has(normWord(en))) continue;
    known.add(normWord(en));
    fresh.push({ id: `ucard:${uid()}`, kind: 'vocab', subjectId: 'anglais', en, fr, example: it.example?.trim() || '', theme: it.theme || null, source: it.source || null, createdAt: now + fresh.length, updatedAt: now });
  }
  if (fresh.length) saveKv(ensureEnglish({ userCards: [...(state.kv.userCards || []), ...fresh] }));
  return fresh.length;
}

export function updateVocab(id, patch) {
  saveKv({ userCards: (state.kv.userCards || []).map((c) => (c.id === id ? { ...c, ...patch, updatedAt: Date.now() } : c)) });
}

// ---------------- Anglais : actualité et colles ----------------
export async function loadNews() {
  try {
    const res = await fetch('./news.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(res.status);
    const news = await res.json();
    if (!news?.articles?.length) return;
    db.put('kv', news, 'newsCache');
    set({ news });
  } catch { /* hors ligne : on garde la copie locale */ }
}

export function saveMyArticle(article) {
  const now = Date.now();
  const list = state.kv.myArticles || [];
  const value = { id: article.id || `mine:${uid()}`, source: 'Article collé', ...article, mine: true, addedAt: article.addedAt || now };
  saveKv({ myArticles: [value, ...list.filter((a) => a.id !== value.id)].slice(0, 40) });
  return value;
}

export function deleteMyArticle(id) {
  saveKv({ myArticles: (state.kv.myArticles || []).filter((a) => a.id !== id) });
}

export function findArticle(id) {
  return (state.kv.myArticles || []).find((a) => a.id === id) || state.news?.articles?.find((a) => a.id === id) || null;
}

export function saveColle(colle) {
  const now = Date.now();
  const list = [...(state.kv.colles || [])];
  const i = list.findIndex((c) => c.id === colle.id);
  const value = { ...(i >= 0 ? list[i] : { id: `colle:${uid()}`, createdAt: now }), ...colle, updatedAt: now };
  if (i >= 0) list[i] = value; else list.push(value);
  saveKv({ colles: list });
  return value;
}

/** Enregistrement audio d'une colle (gardé sur cet appareil seulement, pas synchronisé). */
export async function saveColleAudio(colleId, blob) {
  if (!blob) return;
  await db.put('blobs', { type: blob.type, data: await blob.arrayBuffer() }, `audio:${colleId}`);
  const c = (state.kv.colles || []).find((x) => x.id === colleId);
  if (c) saveColle({ ...c, audio: true });
}
export async function loadColleAudio(colleId) {
  const v = await db.get('blobs', `audio:${colleId}`);
  if (!v) return null;
  return v instanceof Blob ? v : new Blob([v.data], { type: v.type || 'audio/webm' });
}
export function deleteColleAudio(colleId) {
  db.del('blobs', `audio:${colleId}`);
  const c = (state.kv.colles || []).find((x) => x.id === colleId);
  if (c) saveColle({ ...c, audio: false });
}

export function deleteColle(id) {
  db.del('blobs', `audio:${id}`);
  saveKv({ colles: (state.kv.colles || []).map((c) => (c.id === id ? { id, deleted: true, updatedAt: Date.now() } : c)) });
}

export function exerciseStatus(exId) {
  return statusOf(state.srs.get(exId), dayKey());
}

// ---------------- Programmes de colle ----------------
/** Programmes d'une matière : ceux fournis avec l'appli + ceux importés, par semaine. */
export function programmes(subject = 'maths') {
  const mine = (state.kv.programmes || []).filter((p) => !p.deleted && (p.subject || 'maths') === subject);
  const hidden = state.kv.settings.hiddenProgrammes || {};
  const builtin = subject === 'maths' ? MATHS_PROGRAMMES.filter((p) => !hidden[p.id]) : [];
  return [...builtin, ...mine].sort((a, b) => (a.from || '9').localeCompare(b.from || '9') || (a.num || 0) - (b.num || 0));
}
export function programmeById(id) {
  return MATHS_PROGRAMMES.find((p) => p.id === id) || (state.kv.programmes || []).find((p) => p.id === id && !p.deleted) || null;
}
/** Chapitres de la bibliothèque liés à un programme (choix de l'utilisateur, sinon deviné). */
export function programmeChapters(prog) {
  const links = state.kv.settings.colleLinks || {};
  if (links[prog.id]) return links[prog.id].filter((k) => state.library.chapterMap.has(k));
  return guessChapters(prog, state.library.chapters);
}
export function setProgrammeChapters(progId, keys) {
  updateSettings({ colleLinks: { ...(state.kv.settings.colleLinks || {}), [progId]: keys } });
}
export function saveProgramme(prog) {
  const now = Date.now();
  const list = [...(state.kv.programmes || [])];
  const i = list.findIndex((p) => p.id === prog.id);
  const value = { ...(i >= 0 ? list[i] : { id: `prog:${uid()}`, createdAt: now, subject: 'maths' }), ...prog, updatedAt: now };
  if (i >= 0) list[i] = value; else list.push(value);
  saveKv({ programmes: list });
  return value;
}
export function deleteProgramme(id) {
  if (MATHS_PROGRAMMES.some((p) => p.id === id)) {
    updateSettings({ hiddenProgrammes: { ...(state.kv.settings.hiddenProgrammes || {}), [id]: true } });
    return;
  }
  db.del('blobs', id);
  saveKv({ programmes: (state.kv.programmes || []).map((p) => (p.id === id ? { id, deleted: true, updatedAt: Date.now() } : p)) });
}
/** Importe le PDF d'un programme de colle (gardé sur l'appareil pour afficher les démonstrations telles quelles). */
export async function importProgrammePdf(file, subject = null) {
  const buffer = await file.arrayBuffer();
  const pdf = await loadPdfFromBuffer(buffer);
  try {
    const parsed = await parseProgramme(pdf);
    const id = `prog:${uid()}`;
    await db.put('blobs', buffer, id);
    return saveProgramme({ ...parsed, id, subject: subject || parsed.subject, pdf: true, fileName: file.name });
  } finally {
    pdf.close();
  }
}

// ---------------- Planning ----------------
const upsert = (key, value) => {
  const list = [...(state.kv[key] || [])];
  const i = list.findIndex((x) => x.id === value.id);
  if (i >= 0) list[i] = value; else list.push(value);
  saveKv({ [key]: list });
  return value;
};

/** Ajoute ou modifie un événement perso. */
export function saveEvent(ev) {
  const cur = (state.kv.events || []).find((e) => e.id === ev.id);
  return upsert('events', { ...(cur || { id: `ev:${uid()}`, createdAt: Date.now() }), ...ev, updatedAt: Date.now() });
}

/** Supprime un événement perso (toute la série, ou seulement l'occurrence d'un jour). */
export function deleteEvent(id, onlyDate = null) {
  const cur = (state.kv.events || []).find((e) => e.id === id);
  if (!cur) return;
  if (onlyDate && cur.repeat?.every) upsert('events', { ...cur, exdates: [...new Set([...(cur.exdates || []), onlyDate])], updatedAt: Date.now() });
  else upsert('events', { id, deleted: true, updatedAt: Date.now() });
}

/** Retouche un événement du colloscope ou du planning des DS (patch vide = annuler les retouches). */
export function editPlanningEvent(id, patch) {
  if (!patch) return upsert('planningEdits', { id, updatedAt: Date.now() });
  const cur = (state.kv.planningEdits || []).find((e) => e.id === id) || { id };
  return upsert('planningEdits', { ...cur, ...patch, updatedAt: Date.now() });
}

/** Importe un colloscope en PDF (2e semestre…). */
export async function importColloscopePdf(file) {
  const buffer = await file.arrayBuffer();
  const pdf = await loadPdfFromBuffer(buffer);
  try {
    const now = new Date();
    const startYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
    const parsed = await parseColloscope(pdf, { startYear });
    const first = parsed.weeks[0], last = parsed.weeks[parsed.weeks.length - 1];
    const label = `Colloscope · semaines ${first.num} à ${last.num}`;
    return upsert('colloscopes', { id: `coll:${uid()}`, label, fileName: file.name, importedAt: Date.now(), ...parsed, updatedAt: Date.now() });
  } finally {
    pdf.close();
  }
}

export function deleteColloscope(id) {
  upsert('colloscopes', { id, deleted: true, updatedAt: Date.now() });
}

// ---------------- Boutique ----------------
export function buyItem(itemId) {
  const item = ITEM_BY_ID[itemId];
  if (!item || item.season || item.price == null || state.hx.balance < item.price) return false;
  if (item.cat === 'freeze' ? state.game.freezes >= MAX_FREEZES : state.hx.owned.has(itemId)) return false;
  saveKv({ purchases: [...(state.kv.purchases || []), { id: `buy:${uid()}`, item: itemId, price: item.price, ts: Date.now(), day: dayKey(), updatedAt: Date.now() }] });
  return true;
}
export function equipItem(itemId) {
  const item = ITEM_BY_ID[itemId];
  if (!item || !state.hx.owned.has(itemId)) return;
  updateSettings({ cosmetics: { ...(state.kv.settings.cosmetics || {}), [item.cat]: itemId } });
}

// ---------------- Notifications in-app ----------------
// en mode sobre, pas de notifications « récompense » (HX, niveaux, défis, badges, records)
const FUN_TOAST = /\bHX\b|niveau|défi réussi|badge|trophée|record|palier|série|affilée|flamme/i;
export function toast(t) {
  if (isSober() && (t.fun || FUN_TOAST.test(`${t.title || ''}`))) return;
  const item = { id: uid(), ...t };
  set({ toasts: [...state.toasts, item] });
  setTimeout(() => set({ toasts: state.toasts.filter((x) => x.id !== item.id) }), t.duration || 3200);
}

/** Suppression annulable : fait `job()` tout de suite, puis propose « Annuler » pendant 5 s.
 * Seuls les éléments que `job` a changés sont remis (une synchro arrivée entre-temps n'est pas perdue). */
export async function undoable(title, job, { blobs = [] } = {}) {
  const kept = [];
  for (const k of blobs) { const v = await db.get('blobs', k).catch(() => null); if (v != null) kept.push([k, v]); }
  const before = state.kv; job(); const after = state.kv;
  const undo = async () => {
    for (const [k, v] of kept) await db.put('blobs', v, k).catch(() => {});
    const now = Date.now(), patch = {};
    for (const key of Object.keys(before)) {
      const a = before[key], b = after[key];
      if (a === b || !Array.isArray(a) || !Array.isArray(b)) continue;
      const lost = a.map((x, i) => [x, i]).filter(([x]) => x?.id && b.find((y) => y.id === x.id) !== x);
      if (!lost.length) continue;
      const list = [...state.kv[key]];
      for (const [x, i] of lost) { const v = { ...x, updatedAt: now }, j = list.findIndex((y) => y.id === x.id); if (j >= 0) list[j] = v; else list.splice(i, 0, v); }
      patch[key] = list;
    }
    if (Object.keys(patch).length) saveKv(patch);
    const st = Object.fromEntries(Object.keys(after.settings).filter((k) => after.settings[k] !== before.settings[k]).map((k) => [k, before.settings[k]]));
    if (Object.keys(st).length) updateSettings(st);
  };
  toast({ icon: '🗑️', title, duration: 5000, action: { label: 'Annuler', run: undo } });
}
export const dropToast = (id) => set({ toasts: state.toasts.filter((x) => x.id !== id) });

// ---------------- Synchronisation ----------------
let syncTimer = null, syncDue = 0, lastSyncAt = 0;
export const scheduleSyncSoon = () => scheduleSync();
let againMs = Infinity; // synchro à relancer à la fin de celle en cours (dans combien de temps)
// Le quota gratuit de Firebase est limité (≈ 20 000 écritures et 50 000 lectures par jour pour
// toute l'appli) : une révision n'est pas envoyée tout de suite, on les regroupe.
const LOG_SYNC = 90_000;
/** Prévoit une synchro dans `ms` (si une est déjà prévue plus tôt, on la garde). */
function scheduleSync(ms = 2500) {
  if (!state.user) return;
  if (syncing) { againMs = Math.min(againMs, ms); return; } // relancée à la fin de la synchro en cours
  const due = Date.now() + ms;
  if (syncTimer && syncDue <= due) return;
  clearTimeout(syncTimer);
  syncDue = due;
  syncTimer = setTimeout(() => { syncTimer = null; syncNow(); }, ms);
}
/** En quittant l'appli : envoyer tout de suite ce qui attend. */
function flushSync() {
  if (!syncTimer || !state.user) return;
  clearTimeout(syncTimer); syncTimer = null;
  syncNow();
}

let syncing = false;
const UNREAD_RETRY = [30_000, 120_000, 600_000];
let unreadTries = 0;
const lastPullKey = (uid) => `lastPull:${uid}`;
export async function syncNow() {
  if (!state.user) return;
  // serveur en pause (quota du jour épuisé) : rien n'est perdu, tout part à la reprise
  if (sync.serverPaused()) {
    if (state.sync.status !== 'error' || !state.sync.quota) set({ sync: { ...state.sync, status: 'error', quota: true, error: syncDownText(true) } });
    return;
  }
  // plafond d'envois du jour atteint (protection du serveur) : on n'insiste pas avant demain
  if (Date.now() < limitedUntil) {
    if (state.sync.status !== 'error') set({ sync: { ...state.sync, status: 'error', quota: false, error: limitText } });
    return;
  }
  if (syncing) { againMs = Math.min(againMs, 2500); return; }
  syncing = true;
  againMs = Infinity;
  clearTimeout(syncTimer); syncTimer = null;
  lastSyncAt = Date.now();
  const version = kvVersion;
  const uid = state.user.uid;
  set({ sync: { ...state.sync, status: 'syncing', error: null } });
  // serveur muet (quota gratuit épuisé…) : on le dit au lieu de tourner sans fin ; la synchro
  // continue en arrière-plan et finira quand le serveur répondra de nouveau
  const watchdog = setTimeout(async () => {
    const quota = await sync.quotaExceeded();
    if (syncing && state.sync.status === 'syncing') set({ sync: { ...state.sync, status: 'error', quota, error: syncDownText(quota) } });
  }, 40_000);
  try {
    // dernier relevé de l'historique, par compte (changer de compte sur un appareil = tout relire) ;
    // l'ancien relevé commun vaut pour le compte qui l'a fait
    let lastPull = await db.get('kv', lastPullKey(uid));
    if (lastPull == null) {
      const lastUid = await db.get('kv', 'lastUid');
      lastPull = !lastUid || lastUid === uid ? (await db.get('kv', 'lastPull')) || 0 : 0;
    }
    const fresh = !lastPull && !(await db.get('kv', `synced:${uid}`)); // premier échange de cet appareil avec ce compte
    await enterClassNow(); // il faut être membre pour partager ses fiches avec la classe
    const res = await sync.syncNow(uid, {
      logs: state.logs, docs: state.docs, kv: state.kv, lastPull, fresh,
      getBlob: (id) => db.get('blobs', id),
    });
    if (state.user?.uid !== uid) return; // déconnecté entre-temps
    // Le résultat est fondu dans l'état ACTUEL, d'un seul tenant (aucun « await » avant recompute) :
    // une révision ou un réglage enregistré pendant la synchro n'est donc jamais écrasé.
    const known = new Set(state.logs.map((l) => l.id));
    const pushed = new Set(res.pushedLogIds);
    const fresher = [], touched = [];
    const logs = state.logs.map((l) => { if (!pushed.has(l.id)) return l; const x = { ...l, synced: true }; touched.push(x); return x; });
    for (const l of res.logs) if (!known.has(l.id)) { known.add(l.id); logs.push(l); fresher.push(l); touched.push(l); }
    if (kvVersion !== version) { res.kv = sync.mergeKv(state.kv, res.kv); againMs = Math.min(againMs, 2500); }
    const classBefore = state.kv.settings.classCode;
    const kvKeys = Object.keys(res.kv);
    res.kv = { ...state.kv, ...res.kv }; // les clés non synchronisées (articles collés) restent
    // documents supprimés ailleurs
    const gone = new Set(res.kv.deletedDocs);
    const dropped = state.docs.filter((d) => gone.has(d.id));
    recompute({ logs, kv: res.kv, docs: state.docs.filter((d) => !gone.has(d.id)) });
    // une matière qui a encore des fiches ici ne disparaît pas
    for (const id of new Set(state.docs.map((d) => d.subjectId))) ensureSubject(id);
    // puis sur le disque, en relisant l'état à chaque écriture (il a pu changer entre-temps)
    await db.putMany('logs', touched);
    for (const d of dropped) { await db.del('docs', d.id); await db.del('blobs', d.id); }
    for (const k of kvKeys) await db.put('kv', state.kv[k], k);
    await db.put('kv', res.lastPull, lastPullKey(uid));
    await db.put('kv', uid, 'lastUid');
    await db.put('kv', Date.now(), `synced:${uid}`);
    res.commit?.();
    // une liste illisible sur le serveur : on réessaie tout seul, de moins en moins souvent
    if (res.unread?.length) { const wait = UNREAD_RETRY[unreadTries++]; if (wait) againMs = Math.min(againMs, wait); } else unreadTries = 0;
    if (fresh && fresher.length) {
      toast({ icon: '☁️', title: 'Progression récupérée', text: `${fresher.length} révision${fresher.length > 1 ? 's' : ''} et ton niveau${res.toFetch.length ? ` ; tes ${res.toFetch.length} fiche${res.toFetch.length > 1 ? 's' : ''} arrivent` : ''}.`, duration: 5000 });
    }
    if (res.kv.settings.classCode && res.kv.settings.classCode !== classBefore) enterClassNow(true);
    // découpage refait par Gemini (ou annulé) sur un autre appareil
    for (const meta of res.kv.docsMeta || []) {
      const d = state.docs.find((x) => x.id === meta.id);
      if (!d || (meta.aiAt || 0) <= (d.aiAt || 0)) continue;
      const buffer = await db.get('blobs', d.id);
      if (!buffer) continue;
      const parsed = await parseBuffer(buffer, { name: d.name, kindHint: meta.aiPlan ? null : meta.kind, aiPlan: meta.aiPlan || null });
      const { aiPlan, ...rest } = d;
      const updated = { ...rest, kind: parsed.kind, parsed, aiAt: meta.aiAt, ...(meta.aiPlan ? { aiPlan: meta.aiPlan } : {}) };
      await db.put('docs', updated);
      recompute({ docs: state.docs.map((x) => (x.id === d.id ? updated : x)) });
    }
    applyTheme();
    refreshUser();
    ensurePlan(false);
    set({ sync: { status: 'ok', at: Date.now(), error: null, problems: res.problems || [] } });
    checkPseudo();
    scheduleAiCards(6000); // cours arrivés d'un autre appareil, cartes d'un camarade
    // les fiches du compte (importées sur un autre appareil) : une par une, chacune utilisable dès
    // qu'elle arrive, sans bloquer le reste de l'appli
    await fetchAccountDocs(res.toFetch);
  } catch (e) {
    console.error(e);
    if (e?.limit) {
      // le lendemain (minuit UTC), le compteur du serveur repart à zéro
      limitedUntil = (Math.floor(Date.now() / 86400000) + 1) * 86400000 + 60_000;
      limitText = `${e.message} Ta progression reste sur l’appareil.`;
      set({ sync: { ...state.sync, status: 'error', quota: false, error: limitText } });
      return;
    }
    const server = /quota|exhausted|offline|unavailable|deadline/i.test(e.message || '');
    const quota = server && (await sync.quotaExceeded());
    set({ sync: { ...state.sync, status: 'error', quota, error: server ? syncDownText(quota) : e.message } });
  } finally {
    clearTimeout(watchdog);
    syncing = false;
    if (againMs < Infinity) { const ms = againMs; againMs = Infinity; scheduleSync(ms); }
  }
}

let limitedUntil = 0, limitText = '';
const syncDownText = (quota) => (quota
  ? `Serveur saturé pour aujourd’hui (quota gratuit atteint) : ta progression reste sur l’appareil et partira vers ${sync.quotaResetTime()}.`
  : 'Le serveur ne répond pas : ta progression reste sur l’appareil, on réessaie tout seul.');

const missingKey = (uid) => `braise-missing:${uid}`;
/** Télécharge et découpe les PDF du compte qui ne sont pas encore sur cet appareil. */
async function fetchAccountDocs(metas) {
  const uid = state.user?.uid;
  const list = (metas || []).filter((m) => !state.docs.some((d) => d.id === m.id));
  if (!uid || !list.length) { set({ sync: { ...state.sync, files: null } }); return; }
  const missing = [];
  let done = 0;
  for (const meta of list) {
    set({ sync: { ...state.sync, files: { done, total: list.length, name: meta.name } } });
    try {
      const buffer = await sync.downloadFile(meta.id);
      if (state.user?.uid !== uid) return;
      if (state.docs.some((d) => d.id === meta.id)) { done++; continue; }
      ensureSubject(meta.subjectId);
      const parsed = await parseBuffer(buffer, { name: meta.name, kindHint: meta.kindSet === false ? null : meta.kind, aiPlan: meta.aiPlan || null });
      const doc = { id: meta.id, name: meta.name, subjectId: meta.subjectId, kind: parsed.kind, size: buffer.byteLength, addedAt: meta.addedAt || Date.now(), parsed, ...(meta.kindSet != null ? { kindSet: meta.kindSet } : {}), ...(meta.aiPlan ? { aiPlan: meta.aiPlan, aiAt: meta.aiAt } : {}) };
      await db.put('blobs', buffer, doc.id);
      await db.put('docs', doc);
      recompute({ docs: [...state.docs, doc] });
    } catch (e) {
      console.warn('PDF indisponible', meta.name, e);
      missing.push(meta.name);
    }
    done++;
  }
  localStorage.setItem(missingKey(uid), JSON.stringify(missing));
  set({ sync: { ...state.sync, files: null, missing } });
  if (done > missing.length) { ensurePlan(true); upgradeDocs(); }
}

// ---------------- Classe (bibliothèque partagée) ----------------
export function ensureSubject(id) {
  if (!id || state.kv.subjects.some((x) => x.id === id)) return;
  const preset = SUBJECT_PRESETS.find((p) => p.id === id);
  addSubject(preset || { id, name: id[0].toUpperCase() + id.slice(1), color: '#7c68d4' });
}

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const prettyCode = (c) => normCode(c).replace(/(.{4})(?=.)/g, '$1-');

/** Crée une classe : un code aléatoire à partager (il sert de clé d'accès à la bibliothèque). */
export function createClass(name = 'Ma classe') {
  const rnd = crypto.getRandomValues(new Uint8Array(10));
  const code = [...rnd].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
  updateSettings({ classCode: code, className: name.trim() || 'Ma classe', classAt: Date.now() });
  resetClass();
  enterClassNow(); // la fiche de la classe est créée tout de suite : on en est le créateur
  scheduleSync();
  return code;
}
export function joinClass(code, name) {
  const c = normCode(code);
  if (c.length < 8) return false;
  const already = state.kv.settings.classCode === c;
  updateSettings({ classCode: c, className: (name || '').trim() || state.kv.settings.className || 'Ma classe', classAt: Date.now() });
  if (!already) localStorage.removeItem(`braise-class-docs-seen:${c}`); // proposer ses fiches sur l'accueil
  resetClass();
  enterClassNow();
  scheduleSync();
  return true;
}
export function leaveClass() {
  const code = state.kv.settings.classCode;
  if (code && state.user) sync.exitClass(code, state.user.uid).catch((e) => console.warn('quitter la classe', e));
  updateSettings({ classCode: null, className: null, classAt: Date.now() });
  resetClass();
}
function resetClass() { classCache = null; entered = null; membersAt = 0; set({ classroom: null }); }

// --- membres et admins ---
let entered = null; // { code, uid, at, p } : inscription comme membre (une fois par session et par jour)
/** S'inscrit dans la classe (crée sa fiche si besoin) ; détecte si on en a été retiré. */
export function enterClassNow(force = false) {
  const code = state.kv.settings.classCode;
  const user = state.user;
  if (!code || !user || !sync.syncAvailable) return Promise.resolve(null);
  if (!force && entered && entered.code === code && entered.uid === user.uid && Date.now() - entered.at < 6 * 3600_000) return entered.p;
  if (sync.serverPaused()) { hydrateClassroom(); set({ classroom: { ...(state.classroom?.code === code ? state.classroom : {}), code, error: 'quota' } }); return Promise.resolve(null); }
  // pseudo changé par le créateur : appliqué d'abord, pour s'inscrire sous le bon nom
  const p = sync.withTimeout(applyRename().then(() => sync.enterClass(code, state.user || user, state.kv.settings.className)), 15_000, 'classe').then((r) => {
    if (state.kv.settings.classCode !== code) return r;
    if (r.status === 'banned') {
      const name = r.cls.name || state.kv.settings.className || 'la classe';
      updateSettings({ classCode: null, className: null, classAt: Date.now() });
      resetClass();
      toast({ icon: '🚪', title: `Tu as été retiré de ${name}`, text: 'Tes fiches restent dans ta bibliothèque.', duration: 6000 });
      return r;
    }
    if (r.cls.name && r.cls.name !== state.kv.settings.className) updateSettings({ className: r.cls.name });
    setClassroom(r.cls);
    return r;
  }).catch(async (e) => {
    console.warn('classe', e);
    entered = null;
    await classTrouble(code, e);
    return null;
  });
  entered = { code, uid: user.uid, at: Date.now(), p };
  return p;
}

// Dernière classe connue (fiche + membres), gardée sur l'appareil : l'onglet Classe s'affiche
// tout de suite, et reste utilisable si le serveur ne répond pas.
const CLASS_CACHE = (code) => `braise-class-cache:${code}`;
const toPlain = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x && typeof x.toMillis === 'function' ? x.toMillis() : x)));
function cachedClass(code) {
  try { return JSON.parse(localStorage.getItem(CLASS_CACHE(code)) || 'null'); } catch { return null; }
}
/** Si la classe n'est pas encore chargée : on montre la dernière version connue. */
export function hydrateClassroom() {
  const code = state.kv.settings.classCode;
  if (!code || state.classroom?.code === code) return;
  const c = cachedClass(code);
  if (c?.cls) setClassroom(c.cls, c.members, { cached: true });
}
/** Le serveur ne répond pas ou refuse : on garde ce qu'on a, avec la raison. */
async function classTrouble(code, e) {
  const msg = e?.message || '';
  const server = e?.slow || /quota|exhausted|offline|unavailable|deadline/i.test(msg);
  const quota = server ? await sync.quotaExceeded() : false;
  hydrateClassroom();
  const error = quota ? 'quota' : server ? 'lent' : msg || 'erreur';
  set({ classroom: { ...(state.classroom?.code === code ? state.classroom : {}), code, error } });
  // on réessaie tout seul de temps en temps (le serveur revient sans prévenir)
  if (server) { clearTimeout(classRetry); classRetry = setTimeout(() => { if (state.kv.settings.classCode === code && state.classroom?.error) loadClassroom(); }, quota ? 15 * 60_000 : 2 * 60_000); }
}
let classRetry = null;
/** Explication lisible d'une erreur de classe (« quota », « lent » ou message brut). */
export function classErrorText(error) {
  if (error === 'quota') return `Le serveur gratuit de la classe a atteint sa limite pour aujourd’hui : la discussion et la liste des membres reviennent toutes seules vers ${sync.quotaResetTime()}. Ta progression est gardée sur ton appareil et sera envoyée à ce moment-là.`;
  if (error === 'lent') return navigator.onLine ? 'Le serveur de la classe ne répond pas pour le moment : on réessaie tout seul.' : 'Pas de connexion internet : la classe revient dès que tu es reconnecté.';
  return error;
}

function setClassroom(cls, members, { cached = false } = {}) {
  const uid = state.user?.uid;
  const prev = state.classroom?.code === cls.code ? state.classroom : null;
  const next = {
    ...(prev || {}), links: null, pinned: null, ...cls, error: null, cached, // un champ effacé sur le serveur l'est aussi ici
    members: members || prev?.members || null,
    me: { admin: (cls.admins || []).includes(uid), owner: cls.owner === uid },
  };
  set({ classroom: next });
  if (!cached) {
    try { localStorage.setItem(CLASS_CACHE(cls.code), JSON.stringify(toPlain({ cls, members: next.members, at: Date.now() }))); } catch { /* stockage plein */ }
  }
}

let membersAt = 0, membersCode = null;
/** Recharge la classe et la liste des membres (au plus toutes les 5 min, sauf `force`). */
export async function loadClassroom({ force = false } = {}) {
  const code = state.kv.settings.classCode;
  if (!code || !state.user) return;
  hydrateClassroom();
  if (!force && membersCode === code && Date.now() - membersAt < 5 * 60_000 && state.classroom?.members && !state.classroom.error) return;
  try {
    const r = await enterClassNow();
    if (!r || r.status !== 'ok') return;
    const [cls, members] = await sync.withTimeout(Promise.all([sync.getClass(code), sync.listMembers(code)]), 15_000, 'membres');
    if (cls && state.kv.settings.classCode === code) { setClassroom(cls, members); membersAt = Date.now(); membersCode = code; }
  } catch (e) {
    console.warn('membres', e);
    await classTrouble(code, e);
  }
}

async function classAction(patch, ok) {
  const code = state.kv.settings.classCode;
  try {
    await sync.updateClass(code, patch);
    if (ok) toast(ok);
  } catch (e) {
    toast({ icon: '⚠️', title: 'Action impossible', text: /permission/i.test(e.message) ? 'Tu n’as pas les droits pour ça.' : e.message });
  }
  await loadClassroom({ force: true });
}
export const makeAdmin = (m) => classAction({ addAdmin: m.uid }, { icon: '⭐', title: `${m.name} est maintenant admin` });
export const removeAdmin = (m) => classAction({ removeAdmin: m.uid }, { icon: '👤', title: `${m.name} n’est plus admin` });
/** Retire un élève : il perd l'accès aux fiches de la classe et ne peut plus revenir avec le code. */
export const removeMember = (m) => classAction({ ban: m.uid, ...(state.classroom?.admins?.includes(m.uid) ? { removeAdmin: m.uid } : {}) }, { icon: '🚪', title: `${m.name} a été retiré de la classe` });
/** Transmet le rôle de créateur à un admin (on reste admin). */
export const transferOwner = (m) => classAction({ owner: m.uid }, { icon: '👑', title: `${m.name} est maintenant le créateur de la classe` });
export const readmitMember = (m) => classAction({ unban: m.uid }, { icon: '✅', title: `${m.name} peut revenir dans la classe` });
/** Liens de la classe (site de la classe…) : [{ id, t, u }], modifiables par les admins. */
export const setClassLinks = (links, ok) => classAction({ links: links.slice(0, 12).map((l) => ({ id: l.id, t: String(l.t || '').slice(0, 60), u: String(l.u).slice(0, 500) })) }, ok);
/** Liens personnels (gardés dans les réglages, synchronisés). */
export function setMyLinks(links) { updateSettings({ links: links.slice(0, 30) }); }
export async function renameClass(name) {
  const n = String(name || '').trim();
  if (!n) return;
  await classAction({ name: n }, { icon: '✏️', title: 'Classe renommée' });
  updateSettings({ className: n });
}
/** Retire une fiche de la bibliothèque de la classe (admins, ou celui qui l'a partagée). */
export async function unshareClassDoc(meta) {
  const code = state.kv.settings.classCode;
  try {
    await sync.unshareDoc(code, meta.id);
    if (classCache) classCache = { ...classCache, list: classCache.list.filter((d) => d.id !== meta.id) };
    toast({ icon: '🗑️', title: 'Fiche retirée de la classe' });
  } catch (e) {
    toast({ icon: '⚠️', title: 'Suppression impossible', text: e.message });
  }
}
export const inviteLink = () => {
  const st = state.kv.settings;
  return `${location.origin}${location.pathname}#/join?c=${st.classCode}&n=${encodeURIComponent(st.className || '')}`;
};

let classCache = null;
/** Fiches de la classe (mises en cache quelques minutes pour économiser le quota). */
export async function classDocs(force = false) {
  const code = state.kv.settings.classCode;
  if (!code || !state.user) return [];
  if (!force && classCache && classCache.code === code && Date.now() - classCache.at < 5 * 60_000) return classCache.list;
  if (sync.serverPaused()) return classCache?.code === code ? classCache.list : []; // serveur saturé : ce qu'on a déjà
  await enterClassNow(); // la bibliothèque est réservée aux membres
  if (state.kv.settings.classCode !== code) return [];
  let list;
  try {
    list = await sync.listClassDocs(code);
  } catch (e) {
    // accès refusé : on a peut-être été retiré de la classe
    if (/permission/i.test(e.message || '')) { await enterClassNow(true); if (state.kv.settings.classCode !== code) return []; }
    throw e;
  }
  classCache = { code, at: Date.now(), list };
  return list;
}
/** Ajoute à sa bibliothèque une fiche partagée par la classe. */
export async function addClassDoc(meta) {
  const buffer = await sync.downloadFile(meta.id);
  ensureSubject(meta.subjectId);
  const code = state.kv.settings.classCode;
  if (code) {
    const k = `braise-shared:${code}`;
    localStorage.setItem(k, JSON.stringify([...new Set([...JSON.parse(localStorage.getItem(k) || '[]'), meta.id])]));
  }
  if (state.user) {
    const k = `braise-uploaded:${state.user.uid}`;
    localStorage.setItem(k, JSON.stringify([...new Set([...JSON.parse(localStorage.getItem(k) || '[]'), meta.id])]));
  }
  const [r] = await importFiles([new File([buffer], meta.name, { type: 'application/pdf' })], { subjectId: meta.subjectId, kindHint: meta.kind || null });
  return r;
}

// ---------------- Avis et signalements (envoyés au créateur de l'appli) ----------------
const FB_QUEUE = 'braise-feedback-queue';
const readQueue = () => { try { return JSON.parse(localStorage.getItem(FB_QUEUE) || '[]'); } catch { return []; } };
function deviceLabel() {
  const b = browserInfo();
  return `${b.os} · ${b.browser}${b.inApp ? ' (intégré)' : ''} · ${isStandalone() ? 'appli' : 'site'} · ${innerWidth}×${innerHeight}`.slice(0, 120);
}
/** Envoie un avis. 'sent', ou 'queued' (pas de connexion : il partira tout seul plus tard). */
export async function sendFeedback({ type, text, rating = null, withName = false }) {
  const u = state.user;
  // signalement de bug : on joint les dernières erreurs notées sur l'appareil (sans données perso)
  let body = String(text).trim();
  if (type === 'bug') {
    const errs = recentErrors().slice(-5).map((x) => `${new Date(x.t).toISOString().slice(5, 16)} ${x.where}: ${x.msg}`).join('\n');
    if (errs) body = `${body.slice(0, 2400)}\n\n— erreurs récentes —\n${errs}`;
  }
  const fb = {
    type, text: body.slice(0, 3000), rating: type === 'avis' && rating ? rating : null,
    version: APP_VERSION, device: deviceLabel(),
    uid: withName && u ? u.uid : null, name: withName && u ? (u.name || '').slice(0, 80) || null : null,
  };
  try {
    if (!sync.syncAvailable) throw new Error('hors ligne');
    await sync.sendFeedback(fb);
    return 'sent';
  } catch (e) {
    console.warn('avis', e);
    localStorage.setItem(FB_QUEUE, JSON.stringify([...readQueue(), fb].slice(-20)));
    return 'queued';
  }
}
let flushing = false;
export async function flushFeedback() {
  const q = readQueue();
  if (!q.length || flushing || !sync.syncAvailable || !navigator.onLine || sync.serverPaused()) return;
  flushing = true;
  const rest = [];
  for (const fb of q) {
    // l'identité n'est jointe que si c'est bien le compte connecté (règles Firestore)
    const item = fb.uid && fb.uid !== state.user?.uid ? { ...fb, uid: null } : fb;
    try { await sync.sendFeedback(item); } catch { rest.push(fb); }
  }
  localStorage.setItem(FB_QUEUE, JSON.stringify(rest));
  flushing = false;
}

const SIGNIN_ERR = [
  [/popup-closed-by-user|cancelled-popup-request|user-cancelled/, null],
  [/popup-blocked/, 'Ton navigateur a bloqué la fenêtre de connexion : autorise les fenêtres pop-up pour ce site, puis réessaie.'],
  [/network-request-failed/, 'Pas de connexion internet. Tu peux continuer sans compte et te connecter plus tard (Réglages).'],
  [/web-storage-unsupported|operation-not-supported|disallowed|unauthorized/, 'Ce navigateur ne permet pas la connexion Google. Ouvre Epsilon dans Chrome, Safari ou Edge, ou continue sans compte.'],
  [/too-many-requests/, 'Trop de tentatives : réessaie dans quelques minutes.'],
];
export const signIn = () => sync.signIn().catch((e) => {
  const hit = SIGNIN_ERR.find(([re]) => re.test(e.code || e.message || ''));
  if (hit && !hit[1]) return; // fenêtre fermée par l'utilisateur
  toast({ icon: '⚠️', title: 'Connexion impossible', text: hit ? hit[1] : 'Réessaie, ou continue sans compte : tu pourras te connecter plus tard dans les Réglages.', duration: 6000 });
});
export const signOut = () => sync.signOut();

// ---------------- À qui sont les données de l'appareil ? ----------------
// Un appareil ne garde les données que d'un compte à la fois. Sans cette vérification, se connecter
// avec un second compte Google enverrait les notes et l'historique du premier dans le cloud du second.
async function dataOwner() {
  const o = await db.get('kv', 'owner');
  if (o?.uid) return { ...o, claimed: true, syncedAt: (await db.get('kv', `synced:${o.uid}`)) || null };
  const uid = await db.get('kv', 'lastUid'); // appareils d'avant cette version
  return uid ? { uid, name: null, syncedAt: (await db.get('kv', `synced:${uid}`)) || null } : null;
}
const claimData = (user) => db.put('kv', { uid: user.uid, name: user.name || null }, 'owner');

/** Efface tout de cet appareil (données, brouillons, clé Gemini), sans toucher au cloud, puis recharge. */
export async function wipeDevice() {
  authUser = null;
  set({ user: null, otherAccount: null });
  await db.clear();
  const keep = ['braise-installed', 'braise-install-later', 'braise-server-pause', 'braise-emulator'];
  for (const k of Object.keys(localStorage)) if (k.startsWith('braise-') && !keep.includes(k)) localStorage.removeItem(k);
  location.reload();
}
/** Second compte sur l'appareil : 'switch' (effacer et passer au nouveau), 'merge' (tout réunir), 'cancel'. */
export async function resolveOtherAccount(choice) {
  const o = state.otherAccount;
  if (!o) return;
  if (choice === 'switch') return wipeDevice(); // au rechargement, le nouveau compte récupère ses données
  if (choice === 'merge') { await claimData(o.user); location.reload(); return; }
  set({ otherAccount: null });
  await sync.signOut();
}
/**
 * Avant d'effacer l'appareil : dernière synchro, puis ce qui n'est pas encore dans le cloud
 * (textes à afficher ; liste vide si tout y est).
 */
export async function pendingBeforeWipe() {
  const u = state.user;
  if (!u) return [];
  const done = (async () => {
    while (syncing) await new Promise((ok) => setTimeout(ok, 200));
    await syncNow();
  })();
  await Promise.race([done, new Promise((ok) => setTimeout(ok, 45_000))]);
  const out = [];
  if (state.sync.status !== 'ok' || state.sync.problems?.length) out.push('la dernière synchronisation n’a pas abouti');
  const n = state.logs.filter((l) => !l.synced).length;
  if (n) out.push(`${n} révision${n > 1 ? 's' : ''} pas encore envoyée${n > 1 ? 's' : ''}`);
  let up = [];
  try { up = JSON.parse(localStorage.getItem(`braise-uploaded:${u.uid}`) || '[]'); } catch { /* rien */ }
  const d = state.docs.filter((x) => !x.si && !up.includes(x.id)).length;
  if (d) out.push(`${d} PDF pas encore envoyé${d > 1 ? 's' : ''}`);
  return out;
}

// ---------------- Sauvegarde ----------------
export async function exportBackup() {
  const docs = [];
  for (const d of state.docs) {
    const buf = await db.get('blobs', d.id);
    let bin = '';
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    docs.push({ meta: { id: d.id, name: d.name, subjectId: d.subjectId, kind: d.kind, addedAt: d.addedAt, ...(d.kindSet != null ? { kindSet: d.kindSet } : {}), ...(d.aiPlan ? { aiPlan: d.aiPlan, aiAt: d.aiAt } : {}) }, data: btoa(bin) });
  }
  const payload = { app: 'braise', version: 1, exportedAt: new Date().toISOString(), logs: state.logs, kv: state.kv, docs };
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `epsilon-sauvegarde-${dayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function importBackup(file) {
  const data = JSON.parse(await file.text());
  if (data.app !== 'braise') throw new Error('Ce fichier n’est pas une sauvegarde Epsilon');
  const known = new Set(state.logs.map((l) => l.id));
  const logs = [...state.logs, ...data.logs.filter((l) => !known.has(l.id)).map((l) => ({ ...l, synced: false }))];
  await db.putMany('logs', logs);
  const kv = { ...state.kv, ...sync.mergeKv(state.kv, data.kv) };
  for (const [k, v] of Object.entries(kv)) await db.put('kv', v, k);
  let docs = state.docs;
  for (const { meta, data: b64 } of data.docs) {
    if (docs.some((d) => d.id === meta.id)) continue;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = await parseBuffer(bytes.buffer, { name: meta.name, kindHint: meta.kindSet === false ? null : meta.kind, aiPlan: meta.aiPlan || null });
    const doc = { ...meta, kind: parsed.kind, size: bytes.length, parsed };
    await db.put('blobs', bytes.buffer, meta.id);
    await db.put('docs', doc);
    docs = [...docs, doc];
  }
  recompute({ logs, kv, docs });
  // une fiche restaurée n'est plus « supprimée » (sinon la prochaine synchro l'effacerait)
  for (const { meta } of data.docs) if (state.docs.some((d) => d.id === meta.id)) await undeleteDoc(meta.id);
  for (const id of new Set(state.docs.map((d) => d.subjectId))) ensureSubject(id);
  upgradeDocs();
  applyTheme();
  ensurePlan(true);
  scheduleSync();
}

export async function resetAll() {
  await db.clear();
  localStorage.removeItem('braise-ecolle');
  localStorage.removeItem('braise-pronote'); // la connexion à Pronote est effacée avec le reste
  location.reload();
}

export { exerciseId };
