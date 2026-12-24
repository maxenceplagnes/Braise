// Pronote → Epsilon : traduction des cours et des notes, sans rien qui dépende de l'écran ou du stockage.
import { diffDays } from './dates.js';
import { guessKind, guessSubject } from './timetable.js';

const HOUR = 3600_000;
// ------------------------------------------------------------ cours et notes : de Pronote à Epsilon
const nice = (t) => { const x = String(t).trim(); return x === x.toUpperCase() && x.length > 4 ? x[0] + x.slice(1).toLowerCase() : x; };
/** Cours d'une semaine, prêts à être rangés dans kv.pronote. */
export function toWeek(monday, lessons) {
  const ev = lessons.map((l) => {
    const sj = guessSubject(l.subject), kind = l.test ? 'devoir' : guessKind(l.subject);
    return { d: l.date, s: l.start, e: l.end, sj, k: kind, ...(sj === 'autre' ? { t: nice(l.subject || 'Cours').slice(0, 60) } : {}), ...(l.who ? { w: l.who.slice(0, 80) } : {}), ...(l.room ? { r: l.room.slice(0, 40) } : {}), ...(l.cancelled ? { x: 1 } : {}), ...(l.status ? { st: l.status.slice(0, 60) } : {}) };
  }).sort((a, b) => (a.d + a.s + a.sj + (a.t || '')).localeCompare(b.d + b.s + b.sj + (b.t || '')));
  return { id: monday, ev };
}
const gradeKind = (t) => (/\bdm\b|maison/i.test(t) ? 'dm' : /blanc/i.test(t) ? 'blanc' : /inter+o|contr[ôo]le|test|quiz/i.test(t) ? 'interro' : 'ds');
const isColle = (t) => /\b(kh?[ôo]lles?|colles?)\b/i.test(t);

/**
 * Range les notes de Pronote dans celles d'Epsilon, sans doublon et sans toucher à ce que tu as modifié.
 * Pronote change ses identifiants à chaque connexion : on reconnaît une note à sa matière, sa date et son titre.
 * @returns { list, added } ou null si rien ne change
 */
export function mergeGrades(cur, got, { periods, colles = [], now = Date.now(), uid = () => Math.random().toString(36).slice(2, 10) } = {}) {
  const list = cur.map((g) => ({ ...g })), used = new Set(), todo = [];
  let changed = false, added = 0;
  const seen = new Set();
  const items = got.filter((n) => n.date && n.value != null && n.value <= n.outOf && !n.bonus && n.coef > 0).map((n) => ({ ...n, sj: guessSubject(n.subject) }))
    .filter((n) => { const k = JSON.stringify([n.sj, n.date, n.title, n.value, n.outOf, n.coef]); if (seen.has(`${k}|${n.per}`)) return true; if ([...periods].some((p) => p !== n.per && seen.has(`${k}|${p}`))) return false; seen.add(`${k}|${n.per}`); return true; });
  const take = (n, g) => {
    used.add(g.id);
    const pn = { s: n.sj, d: n.date, t: n.title, v: n.value, o: n.outOf, c: n.coef, a: n.avg, per: n.per };
    if (JSON.stringify(pn) === JSON.stringify(g.pn)) return;
    changed = true;
    // seul ce que Pronote a corrigé est repris (une valeur changée par toi reste sinon la tienne)
    if (g.pn && !g.deleted) {
      if (g.pn.v !== pn.v || g.pn.o !== pn.o) Object.assign(g, { value: pn.v, outOf: pn.o });
      if (g.pn.c !== pn.c) g.coef = pn.c;
      if (g.pn.a !== pn.a) g.classAvg = pn.a;
      if (g.pn.d !== pn.d) g.date = pn.d;
      if (g.pn.t !== pn.t && g.title === g.pn.t) g.title = pn.t;
    } else if (!g.deleted && g.classAvg == null && pn.a != null) g.classAvg = pn.a;
    Object.assign(g, { pn, updatedAt: now });
  };
  const free = (g) => !used.has(g.id);
  for (const n of items) { // d'abord les notes déjà venues de Pronote (même supprimées : elles ne reviennent pas)
    const g = list.find((x) => free(x) && x.pn && x.pn.s === n.sj && x.pn.d === n.date && x.pn.t === n.title && x.pn.v === n.value) || list.find((x) => free(x) && x.pn && x.pn.s === n.sj && x.pn.d === n.date && x.pn.t === n.title);
    if (g) take(n, g); else todo.push(n);
  }
  for (const n of todo) {
    const g = list.find((x) => free(x) && x.pn && x.pn.s === n.sj && x.pn.d === n.date) // titre changé par le professeur
      || list.find((x) => free(x) && !x.pn && !x.deleted && x.subject === n.sj && Math.abs(diffDays(x.date, n.date)) <= 7 && Math.abs(x.value / (x.outOf || 20) - n.value / n.outOf) < 0.003); // déjà saisie à la main
    if (g) { take(n, g); continue; }
    if (isColle(n.title) && colles.some((c) => !c.deleted && c.kind === 'real' && c.subject === n.sj && Math.abs(diffDays(c.date, n.date)) <= 3)) continue; // colle déjà notée dans Colles
    const id = `pn:${uid()}`;
    used.add(id); changed = true; added++;
    list.push({ id, kind: gradeKind(n.title), subject: n.sj, date: n.date, title: n.title.slice(0, 100), value: n.value, outOf: n.outOf, coef: n.coef, classAvg: n.avg, comment: '', pn: { s: n.sj, d: n.date, t: n.title, v: n.value, o: n.outOf, c: n.coef, a: n.avg, per: n.per }, updatedAt: now });
  }
  // une note retirée de Pronote est retirée ici (jamais si la période revient vide)
  const full = new Set(items.map((n) => n.per));
  for (const g of list) if (g.pn && !g.deleted && free(g) && full.has(g.pn.per)) { g.deleted = true; g.updatedAt = now; changed = true; }
  return changed ? { list, added } : null;
}

// ------------------------------------------------------------ relais et rythme
export function cleanRelayUrl(text) {
  let t = String(text || '').trim();
  if (t && !/^https?:\/\//i.test(t)) t = `https://${t}`;
  try { const u = new URL(t); return u.protocol === 'https:' && u.hostname.includes('.') && !u.username ? u.origin : null; } catch { return null; }
}
export function parseRelayQr(text) {
  const m = String(text || '').match(/^EPSILON-RELAIS (\S+) ([0-9a-f]{48})$/);
  const url = m && cleanRelayUrl(m[1]);
  return url ? { url, key: m[2] } : null;
}

/** Au lancement et au retour dans l'appli : au plus une fois par heure, et moins souvent après des échecs. */
export function due(c, now = Date.now()) {
  if (!c.acc || !c.relay || (c.edt === false && c.notes === false)) return false;
  if (['refus', 'secu', 'pin2', 'cle', 'hote', 'acces', 'partage'].includes(c.errorCode)) return false; // il faut faire quelque chose d'abord
  const wait = c.errorCode === 'ip' ? 12 : c.fails >= 3 ? 6 : 1;
  return now - (c.lastTry || 0) > wait * HOUR;
}

/** Lien qui passe un relais à d'autres (la clé est après le « # » : elle n'est envoyée à aucun serveur). */
export const relayLink = (base, relay, by = '') => `${base}#/pronote?r=${new URL(relay.url).host}~${relay.key}${by ? `&p=${encodeURIComponent(by.slice(0, 30))}` : ''}`;
export function parseRelayLink(u) {
  const q = new URLSearchParams(String(u || '').split('?').slice(1).join('?')), m = (q.get('r') || '').match(/^([a-z0-9.-]+)~([0-9a-f]{48})$/i);
  const url = m && cleanRelayUrl(m[1]);
  return url ? { url, key: m[2], by: (q.get('p') || '').slice(0, 30) } : null;
}
/** Le relais partagé par la classe : un lien de la classe comme les autres, reconnu à son identifiant. */
export const SHARE_ID = 'pronote';
export const classRelay = (classroom) => parseRelayLink((classroom?.links || []).find((l) => l.id === SHARE_ID)?.u);
export const sameRelay = (a, b) => !!a && !!b && a.url === b.url && a.key === b.key;
