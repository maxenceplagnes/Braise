// Pronote dans Epsilon : relais, connexion par QR code, synchronisation de l'emploi du temps et des notes.
// La connexion (jeton, clé du relais) reste sur cet appareil ; seuls les cours et les notes rejoignent
// la synchro du compte, comme ceux qu'on saisit à la main.
import { connect, openQr, PronoteError } from './pronoteProto.js';
import { getState, savePronote, setClassLinks, toast } from './store.js';
import { addDays, dayKey, parseDay } from './dates.js';
import { classRelay, cleanRelayUrl, due, mergeGrades, parseRelayQr, relayLink, sameRelay, SHARE_ID, toWeek } from './pronoteMap.js';
import { plural } from './recap.js';

export { cleanRelayUrl, parseRelayQr };
const KEY = 'braise-pronote';
const WEEKS = 4; // cette semaine et les 3 suivantes
const mondayOf = (day) => addDays(day, -((parseDay(day).getDay() + 6) % 7));

// ------------------------------------------------------------ état sur l'appareil
/** { relay: { url, key }, acc: { base, user, token, uuid, nav, name }, edt, notes, lastOk, lastTry, fails, error } */
export function conf() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
const subs = new Set();
let busy = false;
export const isBusy = () => busy;
const tell = () => subs.forEach((f) => f());
export const watch = (f) => { subs.add(f); return () => subs.delete(f); };
export function setConf(patch) { localStorage.setItem(KEY, JSON.stringify({ ...conf(), ...patch })); tell(); }

// ------------------------------------------------------------ relais
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
/** Le code à coller chez Cloudflare. Il contient l'empreinte de la clé, jamais la clé elle-même. */
export async function relayCode(source, sameKey = false) {
  const key = (sameKey && conf().relay?.key) || conf().draftKey || conf().relay?.key || hex(crypto.getRandomValues(new Uint8Array(24)));
  if (!sameKey) setConf({ draftKey: key });
  const sum = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
  return source.replace('__EMPREINTE__', sum).replace('__ORIGINE__', location.origin);
}
export async function viaRelay(relay, body) {
  let r, d = null;
  try {
    r = await fetch(relay.url, { method: 'POST', headers: { Authorization: `Bearer ${relay.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000), credentials: 'omit', referrerPolicy: 'no-referrer' });
  } catch {
    throw new PronoteError('relais', navigator.onLine === false ? 'Tu es hors ligne.' : 'Ton relais ne répond pas. Vérifie son adresse, et que tu as bien cliqué sur « Deploy » après avoir collé le code.');
  }
  try { d = await r.json(); } catch { /* pas notre relais */ }
  if (r.status === 401 && d?.erreur === 'cle') throw new PronoteError('cle', 'Ce relais a été créé avec un autre code. Recopie le code affiché ici, remplace celui de Cloudflare, puis clique sur « Deploy ».');
  if (d?.erreur === 'hote') throw new PronoteError('hote', 'Le Pronote de ton lycée n’est pas hébergé chez Index Éducation : ce relais ne sait pas le joindre.');
  if (d?.erreur === 'pronote' || d?.erreur === 'ecolle') throw new PronoteError('indispo', 'Pronote ne répond pas. Réessaie plus tard.');
  if (!d || r.status !== 200) throw new PronoteError('relais', 'Cette adresse n’est pas celle de ton relais, ou son code n’a pas été remplacé par celui d’Epsilon.');
  return d;
}
export async function testRelay(url) {
  const relay = { url, key: conf().draftKey };
  const d = await viaRelay(relay, { test: 1 });
  if (d.relais !== 'epsilon') throw new PronoteError('relais', 'Cette adresse n’est pas celle de ton relais Epsilon.');
  setConf({ relay, draftKey: undefined, error: null });
}
/** Partager son relais avec la classe (admins), ou arrêter. Les liens de la classe suffisent : rien de plus sur le serveur. */
export function shareRelay(on) {
  const s = getState(), { relay } = conf(), rest = (s.classroom?.links || []).filter((l) => l.id !== SHARE_ID);
  const link = on && { id: SHARE_ID, t: 'Connecter mon Pronote', u: relayLink(location.origin + location.pathname, relay, s.user?.name || '') };
  return setClassLinks(on ? [link, ...rest] : rest, on ? { icon: '🏫', title: 'Relais partagé avec ta classe', text: 'Tes camarades le trouvent dans Réglages → Pronote.', duration: 5000 } : { icon: '🏫', title: 'Relais retiré de la classe' });
}
/** Relais de la classe retiré ou remplacé depuis : on n'en change pas sans demander, une autre personne peut l'avoir installé. */
export function checkShared(relay) {
  if (!relay?.shared) return;
  const s = getState(), cl = s.classroom;
  if (s.kv.settings.classCode && (!cl || cl.cached || cl.error)) return; // pas encore à jour : on ne sait pas
  if (!sameRelay(classRelay(cl), relay)) throw new PronoteError('partage', 'Ta classe ne partage plus ce relais. Choisis-en un autre pour continuer.');
}
/** Passer le relais de l'ordinateur au téléphone, par QR code. */
export const relayQr = () => { const { relay } = conf(); return relay ? `EPSILON-RELAIS ${relay.url} ${relay.key}` : null; };
// ------------------------------------------------------------ synchronisation
async function pull(s, { first }) {
  const c = conf(), out = { added: 0, cancelled: [], problems: [] }, patch = {};
  const me = await s.profile();
  setConf({ acc: { ...conf().acc, name: me.name, className: me.className } });
  const st = getState(), now = Date.now();
  if (c.edt !== false) {
    try {
      const old = new Map((st.kv.pronote || []).map((w) => [w.id, w])), today = dayKey(), weeks = [];
      for (let i = 0; i < WEEKS; i++) {
        const m = addDays(mondayOf(today), 7 * i);
        if (s.monday && m < s.monday) continue;
        if (s.last && m > s.last) break;
        const w = toWeek(m, await s.week(m)), was = old.get(m);
        if (was && !was.deleted && JSON.stringify(was.ev) === JSON.stringify(w.ev)) continue;
        if (was && !was.deleted) for (const e of w.ev) if (e.x && e.d >= today && was.ev.some((o) => o.d === e.d && o.s === e.s && o.sj === e.sj && !o.x)) out.cancelled.push(e);
        weeks.push({ ...w, updatedAt: now });
      }
      if (weeks.length) patch.weeks = weeks;
    } catch (e) { if (['ip', 'relais', 'indispo', 'expire'].includes(e.code)) throw e; out.problems.push(`Emploi du temps : ${e.message}`); }
  }
  if (c.notes !== false) {
    try {
      const today = dayKey(), open = s.gradePeriods.filter((p) => !p.from || p.from <= today);
      const per = first || !s.gradeDefault ? open : [s.gradeDefault];
      const got = [];
      for (const p of per) got.push(...(await s.grades(p)).map((n) => ({ ...n, per: p.L })));
      const kv = getState().kv;
      const r = mergeGrades(kv.grades || [], got, { periods: per.map((p) => p.L), colles: kv.colles || [] });
      if (r) { patch.grades = r.list; out.added = r.added; }
    } catch (e) { if (['ip', 'relais', 'indispo', 'expire'].includes(e.code)) throw e; out.problems.push(`Notes : ${e.message}`); }
  }
  savePronote(patch);
  return out;
}

/** Une seule synchronisation à la fois, même avec deux fenêtres ouvertes : le jeton ne sert qu'une fois. */
async function alone(job) {
  if (busy) return null;
  busy = true; tell();
  const run = async (lock) => (lock === null ? null : job());
  try { return navigator.locks ? await navigator.locks.request(KEY, { ifAvailable: true }, run) : await run(); } finally { busy = false; tell(); }
}
const failed = (e) => {
  const err = e instanceof PronoteError ? e : new PronoteError('bug', `Erreur inattendue : ${e.message}`);
  if (!(e instanceof PronoteError)) console.error(e);
  if (err.at && !err.told && ['refus', 'format', 'acces', 'indispo', 'pronote', 'expire'].includes(err.code)) { err.told = true; err.message += ` (étape : ${err.at})`; }
  return err;
};

async function finish(s, first) {
  const r = await pull(s, { first });
  setConf({ lastOk: Date.now(), lastTry: Date.now(), fails: 0, error: r.problems.join(' ') || null, errorCode: null });
  return r;
}

/** Connexion avec le QR code. Peut lever « pin2 » (compte protégé) : appeler alors e.resume(pin). */
export function connectQr(qr, pin) {
  return alone(async () => {
    const c = conf(), uuid = c.uuid || crypto.randomUUID();
    if (qr.space !== 'eleve') throw new PronoteError('espace', 'Ce QR code vient d’un compte parent ou professeur. Affiche celui de ton compte élève.');
    const who = await openQr(qr, pin);
    const keep = ({ user, token, nav }) => setConf({ uuid, acc: { base: qr.base, user, token, uuid, nav }, error: null, errorCode: null, fails: 0 });
    try {
      const s = await connect({ base: qr.base, ...who, uuid, qr: true, device: `Epsilon ${uuid.slice(0, 4)}` }, (d) => viaRelay(c.relay, d), keep);
      return await finish(s, true);
    } catch (e) {
      const err = failed(e);
      if (e.resume) err.resume = (code) => alone(async () => { try { return await finish(await e.resume(code), true); } catch (x) { throw failed(x); } });
      throw err;
    }
  });
}

/** Met à jour l'emploi du temps et les notes. manual : lancé par un appui (dit aussi quand rien n'a changé). Une erreur s'affiche dans l'écran Pronote. */
export async function syncPronote({ manual = false } = {}) {
  if (!conf().acc) return null;
  return alone(async () => {
    const c = conf(); // relu une fois seul : un autre onglet a pu changer le jeton
    if (!manual && Date.now() - (c.lastTry || 0) < 60_000) return null;
    setConf({ lastTry: Date.now() });
    try {
      checkShared(c.relay);
      const keep = ({ user, token, nav }) => setConf({ acc: { ...conf().acc, user, token, nav } });
      const s = await connect(c.acc, (d) => viaRelay(c.relay, d), keep);
      const r = await finish(s, false);
      if (r.added) toast({ icon: '📝', title: `${plural(r.added, 'nouvelle note', 'nouvelles notes')} sur Pronote`, text: 'À retrouver dans tes notes de DS.', duration: 5000 });
      if (r.cancelled.length) { const e = r.cancelled[0]; toast({ icon: '🗓️', title: r.cancelled.length > 1 ? `${r.cancelled.length} cours annulés` : 'Un cours annulé', text: `${parseDay(e.d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${e.s.replace(':', 'h')}${r.cancelled.length > 1 ? ' et d’autres' : ''} : regarde ton planning.`, duration: 6000 }); }
      if (manual && !r.added && !r.cancelled.length) toast(r.problems.length ? { icon: '⚠️', title: 'Pronote : mise à jour incomplète', text: r.problems.join(' '), duration: 6000 } : { icon: '✅', title: 'Pronote est à jour', duration: 2400 });
      return r;
    } catch (e) {
      const err = failed(e);
      setConf({ fails: (c.fails || 0) + 1, error: err.message, errorCode: err.code });
      return null;
    }
  });
}

/** Déconnexion : le jeton est effacé d'ici, les cours venus de Pronote quittent le planning, les notes restent. */
export function disconnect({ relay = false } = {}) {
  const c = conf(), now = Date.now();
  localStorage.setItem(KEY, JSON.stringify({ ...(relay ? {} : { relay: c.relay }), uuid: c.uuid, edt: c.edt, notes: c.notes }));
  savePronote({ weeks: (getState().kv.pronote || []).filter((w) => !w.deleted).map((w) => ({ id: w.id, ev: [], deleted: true, updatedAt: now })) });
  tell();
}

export function startPronote() {
  const go = () => { if (document.visibilityState === 'visible' && navigator.onLine !== false && due(conf())) syncPronote(); };
  setTimeout(go, 3000);
  document.addEventListener('visibilitychange', go);
  window.addEventListener('online', go);
}
