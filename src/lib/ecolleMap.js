// e-colle → Epsilon : fonctions pures (lecture des réponses, fusion avec les colles déjà notées, rythme).
import { diffDays } from './dates.js';
import { guessSubject } from './timetable.js';

const KEY = 'braise-ecolle', HOUR = 3600_000;
/** Sur cet appareil seulement : { acc: { user, name, className, temoins }, res, resAt, lastOk, lastTry, fails, error, errorCode } */
export function ecolleConf() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
export const setEcolleConf = (patch) => localStorage.setItem(KEY, JSON.stringify({ ...ecolleConf(), ...patch }));
export const clearEcolleConf = () => localStorage.removeItem(KEY);

const fold = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
const text = (t, n) => String(t ?? '').replace(/\r\n?/g, '\n').trim().slice(0, n);
/** Note d'e-colle : 0 à 20 ; 21 ou « n.n » = non notée ; 22 ou « Abs » = absent. */
export function ecolleNote(v) {
  const t = String(v ?? '').trim().replace(',', '.'), n = t === '' ? NaN : Number(t);
  if (n === 22 || /^abs/i.test(t)) return { abs: true, v: null };
  return { abs: false, v: Number.isFinite(n) && n >= 0 && n <= 20 ? n : null };
}
const MONTHS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
/** « lundi 5 octobre » (sans année) → la dernière date passée qui correspond. */
export function pastDate(t, today) {
  const m = fold(t).match(/(\d{1,2})-([a-z]+)$/), k = m ? MONTHS.indexOf(m[2]) : -1;
  if (k < 0) return null;
  const at = (y) => `${y}-${String(k + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`, y = Number(today.slice(0, 4));
  return at(y) <= today ? at(y) : at(y - 1);
}
/** Réponse de l'accès « applis » d'e-colle → colles. */
export const fromApp = (list) => (Array.isArray(list) ? list : []).filter((x) => x && Number.isFinite(x.date)).map((x) => ({
  subject: text(x.subject, 60), date: new Date(x.date * 1000).toISOString().slice(0, 10), who: text(x.colleur, 60).replace(/^None NONE$/i, ''),
  title: text(x.title, 120), ...ecolleNote(x.grade), comment: text(x.comment, 2000),
}));
const num = (v) => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
export const fromResults = (list) => (Array.isArray(list) ? list : []).filter((x) => x?.matiere__nom).map((x) => ({
  name: text(x.matiere__nom, 60), rank: num(x.rang) || null, avg: num(x.note__avg), cls: num(x.noteclasse__avg), min: num(x.note__min), max: num(x.note__max), n: num(x.note__count),
}));

/**
 * Range les colles d'e-colle avec celles d'Epsilon, sans doublon et sans toucher à ce que tu as écrit.
 * L'identifiant vient de la date, de la matière et du colleur : deux appareils connectés tombent sur le même.
 * @returns { list, added } ou null si rien ne change
 */
export function mergeColles(cur, got, { now = Date.now() } = {}) {
  const list = cur.map((c) => ({ ...c })), used = new Set(), seen = new Map();
  let changed = false, added = 0;
  const items = got.filter((n) => n.date && !n.abs && (n.v != null || n.comment)).map((n) => {
    const subject = guessSubject(n.subject), base = `ec:${n.date}|${subject}${subject === 'autre' ? `-${fold(n.subject)}` : ''}|${fold(n.who)}`, i = (seen.get(base) || 0) + 1;
    seen.set(base, i);
    return { subject, ec: { k: i > 1 ? `${base}|${i}` : base, v: n.v, c: n.comment, t: n.title }, n };
  });
  const free = (c) => !used.has(c.id);
  const take = (c, x) => {
    used.add(c.id);
    if (JSON.stringify(c.ec) === JSON.stringify(x.ec)) return;
    changed = true;
    if (!c.deleted) {
      const was = c.ec; // seul ce que le colleur a changé est repris
      if (was ? was.v !== x.ec.v : c.score20 == null) c.score20 = x.ec.v;
      if (x.ec.c && (!c.advice || c.advice === was?.c)) c.advice = x.ec.c;
      if (was && x.ec.t && x.ec.t !== was.t && c.title === was.t) c.title = x.ec.t;
      if (!c.who) c.who = x.n.who;
    }
    Object.assign(c, { ec: x.ec, updatedAt: now });
  };
  const todo = [];
  for (const x of items) { const c = list.find((y) => free(y) && y.ec?.k === x.ec.k) || list.find((y) => free(y) && y.id === x.ec.k); if (c) take(c, x); else todo.push(x); }
  for (const x of todo) {
    const c = list.find((y) => free(y) && !y.ec && !y.deleted && y.kind === 'real' && (y.subject || 'anglais') === x.subject && Math.abs(diffDays(y.date, x.n.date)) <= 3 && (y.score20 == null || x.ec.v == null || y.score20 === x.ec.v)); // déjà notée à la main
    if (c) { take(c, x); continue; }
    used.add(x.ec.k); changed = true;
    list.push({ id: x.ec.k, kind: 'real', subject: x.subject, date: x.n.date, title: x.n.title || `Colle de ${x.n.subject.toLowerCase()}`, score20: x.ec.v, advice: x.ec.c, problem: '', who: x.n.who, ec: x.ec, createdAt: now + added++, updatedAt: now });
  }
  // une colle retirée d'e-colle est retirée ici (jamais si la liste revient vide, ni celles que tu as notées toi-même)
  if (items.length) for (const c of list) if (c.ec && !c.deleted && free(c) && String(c.id).startsWith('ec:')) { c.deleted = true; c.updatedAt = now; changed = true; }
  return changed ? { list, added } : null;
}

/** Au lancement : au plus toutes les 3 heures, et moins souvent après des échecs. */
export function dueEcolle(c, now = Date.now()) {
  if (!c.acc || ['session', 'cle', 'maj', 'partage', 'relais0'].includes(c.errorCode)) return false;
  return now - (c.lastTry || 0) > (c.fails >= 3 ? 12 : 3) * HOUR;
}
