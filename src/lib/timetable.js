// Emploi du temps : des créneaux hebdomadaires (avec semaines A / B) qui deviennent
// des cours dans le planning, sauf pendant les vacances et les jours fériés.
import { addDays, parseDay } from './dates.js';
import { SCHOOL_YEAR, VACATIONS, HOLIDAYS } from '../data/planning.js';

export const TT_SUBJECTS = [
  { id: 'maths', label: 'Maths', emoji: '📐' },
  { id: 'physique', label: 'Physique-chimie', short: 'Physique', emoji: '⚛️' },
  { id: 'si', label: 'SI', emoji: '⚙️' },
  { id: 'info', label: 'Informatique', short: 'Info', emoji: '💻' },
  { id: 'anglais', label: 'Anglais', emoji: '🇬🇧' },
  { id: 'francais', label: 'Français', short: 'Franç.', emoji: '📖' },
  { id: 'lv2', label: 'LV2', emoji: '🗣️' },
  { id: 'eps', label: 'EPS', emoji: '🏃' },
  { id: 'tipe', label: 'TIPE', emoji: '🔬' },
  { id: 'autre', label: 'Autre', emoji: '📌' },
];
export const TT_KINDS = [
  { id: 'cours', label: 'Cours' },
  { id: 'td', label: 'TD' },
  { id: 'tp', label: 'TP' },
  { id: 'devoir', label: 'Devoir' },
  { id: 'autre', label: 'Autre' },
];
export const TT_DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
export const subjectOf = (id) => TT_SUBJECTS.find((x) => x.id === id) || TT_SUBJECTS.at(-1);
export const kindOf = (id) => TT_KINDS.find((x) => x.id === id) || TT_KINDS[0];

/** Intitulé d'un créneau : « Maths », « TD de physique-chimie », ou le titre choisi. */
export function slotTitle(sl) {
  if (sl.title) return sl.title;
  const sj = subjectOf(sl.subject);
  if (!sl.kind || sl.kind === 'cours') return sj.label;
  const k = kindOf(sl.kind).label;
  return `${k} ${/^[aeiouyéèh]/i.test(sj.label) ? 'd’' : 'de '}${sj.id === 'autre' ? '' : sj.label.replace(/^./, (c) => (sj.id === 'si' || sj.id === 'lv2' || sj.id === 'tipe' || sj.id === 'eps' ? c : c.toLowerCase()))}`.trim();
}

const mondayOf = (day) => addDays(day, -((parseDay(day).getDay() + 6) % 7));
const fullVacationWeek = (monday) => VACATIONS.some((v) => v.from <= monday && v.to >= addDays(monday, 4));

/** Lundi de référence d'une semaine A (par défaut, la semaine de la rentrée). */
export const refMondayA = (kv) => kv.settings?.ttRefA || mondayOf(SCHOOL_YEAR.from);

/** « A » ou « B » pour la semaine de ce lundi. Les semaines de vacances ne comptent pas (réglable). */
export function weekLetter(kv, monday) {
  const ref = refMondayA(kv);
  const skip = kv.settings?.ttCountVacations !== true;
  let n = 0;
  if (monday >= ref) { for (let d = ref; d < monday; d = addDays(d, 7)) if (!(skip && fullVacationWeek(d))) n++; }
  else { for (let d = monday; d < ref; d = addDays(d, 7)) if (!(skip && fullVacationWeek(d))) n--; }
  return Math.abs(n) % 2 === 0 ? 'A' : 'B';
}
export const hasAB = (kv) => (kv.timetable || []).some((s) => !s.deleted && (s.weeks === 'A' || s.weeks === 'B'));
export const activeSlots = (kv) => (kv.timetable || []).filter((s) => !s.deleted);

const holiday = new Set(HOLIDAYS.map(([d]) => d));
const onVacation = (d) => VACATIONS.some((v) => v.from <= d && v.to >= d);

/** Semaines reçues de Pronote (lundi → cours). Une semaine vide n'est pas encore publiée : l'emploi du temps habituel sert. */
const pronoteWeeks = (kv) => new Map((kv.pronote || []).filter((w) => !w.deleted && w.ev?.length).map((w) => [w.id, w.ev]));
const pronoteEvent = (e) => ({
  id: `pn:${e.d}|${e.s}|${e.sj}${e.t ? `|${e.t}` : ''}`, source: 'pronote', kind: 'course', subject: e.sj, courseKind: e.k, date: e.d, start: e.s, end: e.e,
  title: slotTitle({ title: e.t, subject: e.sj, kind: e.k }), who: e.w || '', room: e.r || '', note: '', weekLetter: null,
  ...(e.x ? { cancelled: true } : {}), status: e.st || (e.x ? 'Cours annulé' : ''),
});

/** Cours de l'emploi du temps entre deux dates (incluses). Les semaines reçues de Pronote remplacent les créneaux habituels. */
export function timetableEvents(kv, from, to) {
  const slots = activeSlots(kv), real = pronoteWeeks(kv);
  if ((!slots.length && !real.size) || kv.settings?.ttShow === false) return [];
  const start = from < SCHOOL_YEAR.from ? SCHOOL_YEAR.from : from;
  const end = to > SCHOOL_YEAR.to ? SCHOOL_YEAR.to : to;
  const out = [];
  const letters = new Map();
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const dow = (parseDay(d).getDay() + 6) % 7;
    if (real.has(addDays(d, -dow))) { out.push(...real.get(addDays(d, -dow)).filter((e) => e.d === d).map(pronoteEvent)); continue; }
    if (dow > 5 || holiday.has(d) || onVacation(d)) continue;
    const mon = mondayOf(d);
    if (!letters.has(mon)) letters.set(mon, weekLetter(kv, mon));
    const L = letters.get(mon);
    for (const sl of slots) {
      if (sl.day !== dow || (sl.weeks && sl.weeks !== 'all' && sl.weeks !== L)) continue;
      out.push({
        id: `tt:${sl.id}@${d}`, slotId: sl.id, source: 'timetable', kind: 'course', subject: sl.subject || 'autre', courseKind: sl.kind || 'cours',
        date: d, start: sl.start, end: sl.end, title: slotTitle(sl), who: sl.who || '', room: sl.room || '', note: sl.note || '', weekLetter: sl.weeks && sl.weeks !== 'all' ? L : null,
      });
    }
  }
  return out;
}

// ------------------------------------------------------- import (texte ou JSON de Gemini)
const DAY_WORDS = { lun: 0, mon: 0, mar: 1, tue: 1, mer: 2, wed: 2, jeu: 3, thu: 3, ven: 4, fri: 4, sam: 5, sat: 5 };
const normTime = (t) => {
  const m = String(t || '').trim().match(/^(\d{1,2})\s*[h:.]\s*(\d{0,2})/i);
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2] || 0);
  if (h > 23 || mi > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
};
const strip = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function guessSubject(text) {
  const t = strip(text);
  if (/\beps\b|sport|education phys/.test(t)) return 'eps'; // avant « phys »
  if (/math/.test(t)) return 'maths';
  if (/phys|chim|pc\b/.test(t)) return 'physique';
  if (/\bsi\b|\bs2i\b|sciences? (de l.)?ing|s\.i\.|industri/.test(t)) return 'si';
  if (/info|ipt|python|algo/.test(t)) return 'info';
  if (/angl|english|\blv1\b/.test(t)) return 'anglais';
  if (/fran|lettres|\bfr\b|culture g/.test(t)) return 'francais';
  if (/\blv2\b|allem|espag|ital|chinois|arabe|russe|portug/.test(t)) return 'lv2';
  if (/eps/.test(t)) return 'eps';
  if (/tipe|initiative perso/.test(t)) return 'tipe';
  return 'autre';
}
export function guessKind(text) {
  const t = strip(text);
  if (/\btp\b|travaux pratiques/.test(t)) return 'tp';
  if (/\btd\b|travaux diriges/.test(t)) return 'td';
  if (/\bds\b|devoir|\bdm\b/.test(t)) return 'devoir';
  return 'cours';
}

/** Lit la réponse de Gemini (JSON, éventuellement entouré de texte) → créneaux. */
export function parseSlotsJson(text) {
  const m = String(text).match(/\[[\s\S]*\]/);
  if (!m) throw new Error('Je ne trouve pas de liste de cours dans ce texte.');
  let arr;
  try { arr = JSON.parse(m[0]); } catch { throw new Error('La réponse n’est pas du JSON valide. Recopie-la en entier.'); }
  const out = [];
  for (const x of arr) {
    const dayRaw = strip(x.day ?? x.jour ?? '');
    const day = typeof x.day === 'number' ? x.day : DAY_WORDS[dayRaw.slice(0, 3)];
    const start = normTime(x.start ?? x.debut), end = normTime(x.end ?? x.fin);
    if (day == null || day > 5 || !start || !end || end <= start) continue;
    const label = `${x.subject ?? x.matiere ?? ''} ${x.title ?? ''}`;
    const subject = TT_SUBJECTS.some((s) => s.id === x.subject) ? x.subject : guessSubject(label);
    const kind = TT_KINDS.some((k) => k.id === x.kind) ? x.kind : guessKind(`${x.kind ?? ''} ${label}`);
    const w = String(x.weeks ?? x.semaines ?? 'all').toUpperCase();
    out.push({ day, start, end, subject, kind, room: String(x.room ?? x.salle ?? '').slice(0, 20), who: String(x.who ?? x.teacher ?? x.prof ?? '').slice(0, 40), weeks: w === 'A' || w === 'B' ? w : 'all', title: subject === 'autre' ? String(x.title || x.subject || '').slice(0, 40) : '' });
  }
  if (!out.length) throw new Error('Aucun cours reconnu dans la réponse.');
  return out;
}

export const GEMINI_TT_PROMPT = `Voici mon emploi du temps de classe préparatoire. Lis-le attentivement et renvoie UNIQUEMENT un tableau JSON, sans aucun texte autour, avec un objet par créneau de cours :
[{"day":"lundi","start":"08:00","end":"10:00","subject":"maths","kind":"cours","room":"B12","who":"M. Martin","weeks":"all"}]
Règles :
- "day" : lundi, mardi, mercredi, jeudi, vendredi ou samedi.
- "start" et "end" au format HH:MM (24 h).
- "subject" parmi : maths, physique, si, info, anglais, francais, lv2, eps, tipe, autre (si "autre", ajoute "title" avec le nom exact).
- "kind" parmi : cours, td, tp, devoir, autre.
- "weeks" : "all" si le cours a lieu toutes les semaines, "A" ou "B" s'il n'a lieu qu'une semaine sur deux (semaine A / semaine B, semaine paire / impaire, groupe 1 / groupe 2 en alternance…).
- "room" (salle) et "who" (professeur) : chaîne vide si absent.
- N'invente rien : ignore les cases vides, les colles et les créneaux illisibles.`;
