// Dates « jour local » au format AAAA-MM-JJ (indépendant du fuseau horaire).
const pad = (n) => String(n).padStart(2, '0');

export function dayKey(d = new Date()) {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

export function parseDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(key, n) {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

export function diffDays(a, b) {
  return Math.round((parseDay(a) - parseDay(b)) / 86400000);
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

export function prettyDay(key, today = dayKey()) {
  const n = diffDays(key, today);
  if (n === 0) return "aujourd'hui";
  if (n === 1) return 'demain';
  if (n === -1) return 'hier';
  if (n > 1 && n < 7) return DAYS[parseDay(key).getDay()];
  const d = parseDay(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function longToday(d = new Date()) {
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].replace('.', '')}`;
}

export function inDays(n) {
  if (n <= 0) return "aujourd'hui";
  if (n === 1) return 'demain';
  if (n < 14) return `dans ${n} j`;
  if (n < 60) return `dans ${Math.round(n / 7)} sem.`;
  return `dans ${Math.round(n / 30)} mois`;
}

/** « il y a 3 jours », « hier », « le 12 oct. » : quand on a fait quelque chose. */
export function agoDay(key, today = dayKey()) {
  const n = -diffDays(key, today);
  if (n <= 0) return 'aujourd’hui';
  if (n === 1) return 'hier';
  if (n < 7) return `il y a ${n} jours`;
  if (n < 35) { const w = Math.round(n / 7); return `il y a ${w} semaine${w > 1 ? 's' : ''}`; }
  return `le ${prettyDay(key, today)}`;
}
