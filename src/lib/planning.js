// Planning : calcule les événements d'une période à partir du colloscope (et de
// ton numéro de groupe), du calendrier des DS, des vacances et de tes propres
// événements. Tout est recalculé à la volée, rien n'est figé.
import { addDays, diffDays, parseDay } from './dates.js';
import { DAY_INDEX, parseTime, teacherSubject } from './colloscope.js';
import { timetableEvents } from './timetable.js';
import { COLLOSCOPE_S1, TEACHER_SUBJECTS, ECOLLE_WEEKS, VACATIONS, HOLIDAYS, DS_LIST, SCHOOL_DAYS, WEEK_NOTES, SCHOOL_YEAR } from '../data/planning.js';

export const SUBJECT_INFO = {
  maths: { label: 'Maths', colle: 'Colle de maths', ds: 'DS de maths', emoji: '📐' },
  physique: { label: 'Physique-chimie', colle: 'Colle de physique', ds: 'DS de physique', emoji: '⚛️' },
  anglais: { label: 'Anglais', colle: 'Colle d’anglais', ds: 'DS d’anglais', emoji: '🇬🇧' },
  francais: { label: 'Français', colle: 'Colle de français', ds: 'DS de français', emoji: '📖' },
  si: { label: 'SI', colle: 'Colle de SI', ds: 'DS de SI', emoji: '⚙️' },
  soutien: { label: 'Soutien', colle: 'Soutien', ds: 'Soutien', emoji: '🤝' },
  autre: { label: 'Autre', colle: 'Colle', ds: 'DS', emoji: '📌' },
};

/** Types proposés quand on ajoute un événement (la colle de français d'abord : elle n'est pas sur le colloscope). */
export const QUICK_TYPES = [
  { id: 'francais', label: 'Colle de français', kind: 'colle', subject: 'francais', min: 60 },
  { id: 'anglais', label: 'Colle d’anglais', kind: 'colle', subject: 'anglais', min: 60 },
  { id: 'maths', label: 'Colle de maths', kind: 'colle', subject: 'maths', min: 60 },
  { id: 'physique', label: 'Colle de physique', kind: 'colle', subject: 'physique', min: 60 },
  { id: 'ds', label: 'DS', kind: 'ds', subject: 'autre', min: 240 },
  { id: 'dm', label: 'DM à rendre', kind: 'task', subject: 'autre', allDay: true },
  { id: 'tp', label: 'TP / TIPE', kind: 'event', subject: 'autre', min: 120 },
  { id: 'autre', label: 'Autre', kind: 'event', subject: 'autre', min: 60 },
];

/** Colloscope compact (données intégrées) → même forme que celui lu dans un PDF. */
export function expandColloscope(c) {
  if (!c) return null;
  if (c.rows?.[0] && !Array.isArray(c.rows[0])) return c;
  const nums = c.weeks.map(([n]) => n);
  const slot = (x) => (x ? { who: x[0], day: x[1], time: x[2], ...parseTime(x[2]), room: x[3] } : null);
  return {
    ...c,
    weeks: c.weeks.map(([num, monday]) => ({ num, monday })),
    rows: c.rows.map(([m, o, cells]) => ({ maths: slot(m), other: slot(o), cells: Object.fromEntries(nums.map((n, i) => [n, cells[i]]).filter(([, g]) => g)) })),
    groups: Math.max(...c.rows.flatMap((r) => r[2])),
  };
}

const BUILTIN = expandColloscope(COLLOSCOPE_S1);

/** Colloscopes actifs : celui intégré (sauf s'il est masqué) puis ceux importés. */
export function colloscopes(kv) {
  const st = kv.settings || {};
  const list = [];
  if (!st.hideBuiltinColloscope) list.push(BUILTIN);
  for (const c of (kv.colloscopes || []).filter((x) => !x.deleted).sort((a, b) => (a.importedAt || 0) - (b.importedAt || 0))) list.push(c);
  return list;
}

export const builtinColloscope = () => BUILTIN;

/** Lundi d'une semaine. */
export const mondayOf = (day) => addDays(day, -((parseDay(day).getDay() + 6) % 7));

const timeDiff = (a, b) => { const [h1, m1] = a.split(':').map(Number), [h2, m2] = b.split(':').map(Number); return h2 * 60 + m2 - h1 * 60 - m1; };
export const addMinutes = (t, n) => { const [h, m] = t.split(':').map(Number); const x = Math.max(0, Math.min(23 * 60 + 59, h * 60 + m + n)); return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
export const durationMin = (ev) => (ev.start && ev.end ? timeDiff(ev.start, ev.end) : null);

/** Colles d'un groupe entre deux dates (incluses). */
export function colleEvents(kv, group, from, to) {
  if (!group) return [];
  const known = { ...TEACHER_SUBJECTS, ...(kv.settings?.teacherSubjects || {}) };
  // pour chaque semaine, le dernier colloscope qui la couvre l'emporte (un import remplace l'intégré)
  const byMonday = new Map();
  for (const c of colloscopes(kv)) for (const w of c.weeks) if (w.monday <= to && addDays(w.monday, 6) >= from) byMonday.set(w.monday, { c, w });
  const out = [];
  for (const { c, w } of byMonday.values()) {
    c.rows.forEach((r, ri) => {
      if (r.cells[w.num] !== group) return;
      for (const [side, s] of [['maths', r.maths], ['other', r.other]]) {
        if (!s) continue;
        const subject = side === 'maths' ? 'maths' : teacherSubject(s.who, known) || 'autre';
        const date = addDays(w.monday, DAY_INDEX[s.day] ?? 0);
        if (date < from || date > to) continue;
        const info = SUBJECT_INFO[subject];
        out.push({
          id: `coll:${c.id}:${w.num}:${ri}:${side}`, source: 'colloscope', kind: subject === 'soutien' ? 'event' : 'colle',
          subject, date, start: s.start || null, end: s.end || null, allDay: !s.start,
          title: subject === 'soutien' ? 'Soutien' : info.colle, who: subject === 'soutien' ? '' : s.who, room: s.room || '',
          week: w.num, colloscope: c.label, teacherKey: String(s.who).split(/\s+/)[0].toUpperCase(),
          note: s.time === '?' ? 'Horaire non précisé sur le colloscope.' : '',
        });
      }
    });
  }
  return out;
}

export function dsEvents(from, to) {
  const out = [];
  for (const d of DS_LIST) {
    if (d.date < from || d.date > to) continue;
    out.push({ id: `ds:${d.date}:${d.subject}`, source: 'ds', kind: 'ds', subject: d.subject, date: d.date, start: d.start, end: d.end, title: SUBJECT_INFO[d.subject].ds, room: '', who: '', check: d.check, note: d.check || '' });
  }
  for (const [date, title] of SCHOOL_DAYS) if (date >= from && date <= to) out.push({ id: `day:${date}:${title}`, source: 'ds', kind: 'info', subject: 'autre', date, allDay: true, title });
  for (const [date, title] of HOLIDAYS) if (date >= from && date <= to) out.push({ id: `hol:${date}`, source: 'calendar', kind: 'holiday', subject: 'autre', date, allDay: true, title });
  return out;
}

/** Occurrences des événements perso (répétitions comprises). */
export function userEvents(kv, from, to) {
  const out = [];
  for (const ev of (kv.events || []).filter((e) => !e.deleted)) {
    const every = ev.repeat?.every || 0;
    const until = ev.repeat?.until || SCHOOL_YEAR.to;
    const ex = new Set(ev.exdates || []);
    const push = (date, i) => {
      if (date < from || date > to || ex.has(date)) return;
      // une série (colle de français…) s'arrête pendant les vacances
      if (every && ev.repeat?.vacations !== true && vacationOn(date)) return;
      out.push({ ...ev, id: `${ev.id}@${date}`, baseId: ev.id, date, source: 'user', occurrence: i });
    };
    if (!every) { push(ev.date, 0); continue; }
    // première occurrence utile, sans tout parcourir depuis le début
    const stepDays = 7 * every;
    let k = Math.max(0, Math.floor(diffDays(from, ev.date) / stepDays));
    for (let d = addDays(ev.date, k * stepDays); d <= to && d <= until; d = addDays(d, stepDays), k++) push(d, k);
  }
  return out;
}

/** Applique les retouches faites sur les événements générés (DS déplacé, salle changée, masqué…). */
function applyEdits(events, kv, { withHidden = false } = {}) {
  const edits = new Map((kv.planningEdits || []).map((e) => [e.id, e]));
  return events.flatMap((ev) => {
    const e = edits.get(ev.id);
    if (!e) return [ev];
    if (e.hidden && !withHidden) return [];
    const { id, updatedAt, ...patch } = e;
    return [{ ...ev, ...patch, edited: true }];
  });
}

const sortEvents = (a, b) => a.date.localeCompare(b.date) || (!!a.allDay === !!b.allDay ? 0 : a.allDay ? -1 : 1) || (a.start || '').localeCompare(b.start || '');

/** Tous les événements entre deux dates (incluses), triés. */
export function planningEvents(kv, from, to, opts = {}) {
  const st = kv.settings || {};
  const gen = [
    ...colleEvents(kv, st.colleGroup, addDays(from, -7), addDays(to, 7)),
    ...(st.planningDs === false ? [] : dsEvents(addDays(from, -7), addDays(to, 7))),
    ...timetableEvents(kv, from, to),
  ];
  // une retouche peut déplacer un événement d'une semaine à l'autre : on filtre après
  const all = [...applyEdits(gen, kv, opts), ...userEvents(kv, from, to)].filter((e) => e.date >= from && e.date <= to);
  // un DS remplace les cours sur le même créneau
  const ds = all.filter((e) => e.kind === 'ds' && e.start && e.end);
  // et une colle du colloscope n'est pas répétée si Pronote l'affiche aussi comme un cours
  const colles = all.filter((e) => e.kind === 'colle' && e.start);
  const clash = (c) => ds.some((d) => d.date === c.date && d.start < c.end && c.start < d.end) || (c.source === 'pronote' && colles.some((d) => d.date === c.date && d.start === c.start));
  return all.filter((e) => e.kind !== 'course' || !clash(e)).sort(sortEvents);
}

/** Infos d'une semaine : numéro de colle, vacances, remarques. */
export function weekInfo(kv, monday) {
  const sunday = addDays(monday, 6);
  const wk = ECOLLE_WEEKS.find(([, m]) => m === monday);
  const vac = VACATIONS.find((v) => v.from <= sunday && v.to >= monday);
  const fullVac = vac && vac.from <= addDays(monday, 0) && vac.to >= addDays(monday, 4) ? vac : null;
  const covered = colloscopes(kv).some((c) => c.weeks.some((w) => w.monday === monday));
  return { monday, sunday, ecolle: wk ? wk[0] : null, vacation: vac || null, fullVacation: fullVac, note: WEEK_NOTES[monday] || null, covered };
}

export const vacationOn = (date) => VACATIONS.find((v) => v.from <= date && v.to >= date) || null;

/** Prochains événements à partir d'aujourd'hui (DS, colles…). */
export function upcoming(kv, today, { days = 21, kinds = null, limit = 10, now = new Date() } = {}) {
  const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const over = (e) => e.date === today && !e.allDay && (e.end || e.start) && (e.end || e.start) < hm;
  return planningEvents(kv, today, addDays(today, days)).filter((e) => (kinds ? kinds.includes(e.kind) : e.kind !== 'course') && !over(e)).slice(0, limit);
}

/** Groupe qui a ce créneau cette semaine (pour vérifier qu'on a choisi le bon). */
export function groupsOf(kv) {
  const max = Math.max(0, ...colloscopes(kv).map((c) => c.groups || 0));
  const ghost = new Set(colloscopes(kv).flatMap((c) => c.ghost || []));
  return Array.from({ length: max }, (_, i) => i + 1).filter((g) => !ghost.has(g));
}

// ---------------- Export vers l'agenda (Google Agenda, iPhone, Outlook…) ----------------
const icsEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const icsDate = (d) => d.replace(/-/g, '');
const icsDT = (d, t) => `${icsDate(d)}T${t.replace(':', '')}00`;
const enc = new TextEncoder();
/** Coupe les lignes à 75 octets (norme iCalendar), sans couper un caractère. */
function fold(line) {
  if (enc.encode(line).length <= 75) return line;
  const out = [];
  let cur = '', n = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; }
    cur += ch; n += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}
const PARIS = ['BEGIN:VTIMEZONE', 'TZID:Europe/Paris',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE'];
export const eventTitle = (e) => (e.kind === 'colle' && e.who && !e.title.includes(e.who) ? `${e.title} · ${e.who}` : e.title);
const eventDetails = (e) => [e.note, e.week ? `Semaine de colle n° ${e.week}` : '', 'Ajouté depuis Epsilon'].filter(Boolean).join('\n');
const CAT = { course: 'Cours', colle: 'Colle', ds: 'DS', info: 'Repère', task: 'À faire', event: 'Événement' };

/**
 * Fichier .ics : à l'heure de Paris, identifiants stables (réimporter met à jour au lieu de doubler
 * dans la plupart des agendas), rappel facultatif : 'none' | '30m' | '1d'.
 */
export function toICS(events, { name = 'Epsilon · planning', alarm = 'none' } = {}) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Braise//Planning//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEsc(name)}`, 'X-WR-TIMEZONE:Europe/Paris', ...PARIS];
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${icsEsc(String(e.id).replace(/[^\w@.:-]/g, '-'))}@braise`, `DTSTAMP:${stamp}`);
    const timed = !(e.allDay || !e.start);
    if (!timed) lines.push(`DTSTART;VALUE=DATE:${icsDate(e.date)}`, `DTEND;VALUE=DATE:${icsDate(addDays(e.date, 1))}`);
    else lines.push(`DTSTART;TZID=Europe/Paris:${icsDT(e.date, e.start)}`, `DTEND;TZID=Europe/Paris:${icsDT(e.date, e.end || addMinutes(e.start, 60))}`);
    lines.push(`SUMMARY:${icsEsc(eventTitle(e))}`);
    if (e.room) lines.push(`LOCATION:${icsEsc(`Salle ${e.room}`)}`);
    lines.push(`DESCRIPTION:${icsEsc(eventDetails(e))}`);
    if (CAT[e.kind]) lines.push(`CATEGORIES:${CAT[e.kind]}`);
    if (alarm !== 'none' && timed && e.kind !== 'course') {
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(eventTitle(e))}`, `TRIGGER:${alarm === '1d' ? '-P1D' : '-PT30M'}`, 'END:VALARM');
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Lien « ajouter à Google Agenda » pour un événement (marche sur ordinateur et téléphone). */
export function googleCalendarUrl(e) {
  const timed = !(e.allDay || !e.start);
  const dates = timed ? `${icsDT(e.date, e.start)}/${icsDT(e.date, e.end || addMinutes(e.start, 60))}` : `${icsDate(e.date)}/${icsDate(addDays(e.date, 1))}`;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: eventTitle(e), dates, details: eventDetails(e) });
  if (timed) q.set('ctz', 'Europe/Paris');
  if (e.room) q.set('location', `Salle ${e.room}`);
  return `https://calendar.google.com/calendar/render?${q}`;
}

/** Ce qu'on peut exporter, rangé par catégorie. */
export const EXPORT_GROUPS = [
  { id: 'colle', label: 'Colles', icon: '🎤', test: (e) => e.kind === 'colle' },
  { id: 'ds', label: 'DS et repères', icon: '📝', test: (e) => e.kind === 'ds' || e.kind === 'info' },
  { id: 'user', label: 'Mes événements', icon: '📌', test: (e) => e.source === 'user' },
  { id: 'course', label: 'Cours', icon: '📚', test: (e) => e.kind === 'course' && e.source !== 'user' },
];
export function exportableEvents(kv, from, to, groups) {
  return planningEvents(kv, from, to).filter((e) => e.kind !== 'holiday' && !e.cancelled && EXPORT_GROUPS.some((g) => groups.includes(g.id) && g.test(e)));
}
