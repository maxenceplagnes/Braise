// Ajouter le planning à son agenda : Calendrier de l'iPhone / du Mac, Google Agenda, Outlook,
// Samsung Agenda… Le fichier .ics est livré de la façon que comprend l'appareil, et chaque
// événement peut aussi être ajouté un par un à Google Agenda (seul moyen depuis l'appli Android).
import { useMemo, useState } from 'preact/hooks';
import { useStore, toast } from '../lib/store.js';
import { toICS, googleCalendarUrl, exportableEvents, eventTitle, EXPORT_GROUPS } from '../lib/planning.js';
import { SCHOOL_YEAR } from '../data/planning.js';
import { browserInfo, isStandalone } from '../lib/install.js';
import { addDays, parseDay } from '../lib/dates.js';
import { Icon, Glyph } from './Icon.jsx';
import { Sheet } from './Toasts.jsx';

const platform = () => {
  const { os } = browserInfo();
  return os === 'ios' ? 'ios' : os === 'android' ? 'android' : os === 'mac' ? 'mac' : 'desktop';
};
const icsFile = (text, filename) => new File([text], filename, { type: 'text/calendar' });

/** Télécharge le fichier .ics. */
function download(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Envoie le fichier à une autre appli (feuille de partage du téléphone). false si impossible. */
async function share(text, filename) {
  const file = icsFile(text, filename);
  if (!navigator.canShare?.({ files: [file] })) return false;
  try { await navigator.share({ files: [file], title: 'Planning Epsilon' }); return true; }
  catch (e) { return e.name === 'AbortError'; }
}

/**
 * Ajoute au Calendrier de l'iPhone : Safari ouvre directement un fichier agenda et propose
 * « Ajouter tout ». Dans l'appli installée, on passe par la feuille de partage.
 */
async function openOnIOS(text, filename) {
  if (isStandalone() && (await share(text, filename))) return;
  const a = document.createElement('a');
  a.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(text)}`;
  a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
}

const fmtDay = (d) => parseDay(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

/** Fenêtre « Ajouter à mon agenda » du planning. */
export function CalendarExportSheet({ onClose }) {
  const s = useStore();
  const { kv, today } = s;
  const [groups, setGroups] = useState(['colle', 'ds', 'user']);
  const [range, setRange] = useState('4w');
  const [alarm, setAlarm] = useState('30m');
  const [oneByOne, setOneByOne] = useState(false);
  const pf = platform();
  const to = range === '4w' ? addDays(today, 27) : SCHOOL_YEAR.to;
  const all = useMemo(() => exportableEvents(kv, today, to, EXPORT_GROUPS.map((g) => g.id)), [kv, today, to]);
  const events = all.filter((e) => EXPORT_GROUPS.some((g) => groups.includes(g.id) && g.test(e)));
  const count = (g) => all.filter(g.test).length;
  const text = () => toICS(events, { alarm });
  const filename = `epsilon-planning-${today}.ics`;
  const done = (title, msg) => toast({ icon: '📅', title, text: msg, duration: 6000 });

  const addIOS = async () => { await openOnIOS(text(), filename); done(`${events.length} événements prêts`, 'Touche « Ajouter tout » puis choisis l’agenda.'); };
  const addAndroid = async () => {
    if (await share(text(), filename)) return;
    download(text(), filename);
    done('Fichier agenda téléchargé', 'Ouvre-le depuis la notification de téléchargement avec ton appli Agenda.');
  };
  const addFile = () => { download(text(), filename); done('Fichier agenda téléchargé', 'Ouvre-le : ton agenda (Calendrier, Outlook…) propose de tout ajouter.'); };
  const addGoogleDesktop = () => {
    download(text(), filename);
    window.open('https://calendar.google.com/calendar/r/settings/export', '_blank', 'noopener');
    done('Dernière étape dans Google Agenda', '« Importer » → choisis le fichier téléchargé → Importer.');
  };
  const toggle = (id) => setGroups((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));

  return (
    <Sheet onClose={onClose}>
      <h2>Ajouter à mon agenda</h2>
      <p class="small muted" style={{ marginTop: 4 }}>Retrouve tes colles, DS et événements dans l’agenda de ton téléphone ou de ton ordinateur : Google Agenda, Calendrier de l’iPhone, Outlook, Samsung…</p>

      <div class="eyebrow" style={{ marginTop: 14 }}>Quoi</div>
      <div class="row wrap cal-groups">
        {EXPORT_GROUPS.map((g) => (
          <button class={`chip-btn ${groups.includes(g.id) ? 'on' : ''}`} aria-pressed={groups.includes(g.id)} onClick={() => toggle(g.id)}>
            <Glyph e={g.icon} /> {g.label} · {count(g)}
          </button>
        ))}
      </div>
      <div class="row wrap" style={{ gap: 14, marginTop: 12 }}>
        <div>
          <div class="eyebrow">Jusqu’à</div>
          <div class="seg" style={{ marginTop: 6 }}>
            <button class={range === '4w' ? 'on' : ''} onClick={() => setRange('4w')}>4 semaines</button>
            <button class={range === 'year' ? 'on' : ''} onClick={() => setRange('year')}>Fin d’année</button>
          </div>
        </div>
        <div>
          <div class="eyebrow">Rappel</div>
          <div class="seg" style={{ marginTop: 6 }}>
            {[['none', 'Aucun'], ['30m', '30 min avant'], ['1d', 'La veille']].map(([k, l]) => <button class={alarm === k ? 'on' : ''} onClick={() => setAlarm(k)}>{l}</button>)}
          </div>
        </div>
      </div>

      <div class="cal-actions">
        <b class="small">{events.length ? `${events.length} événement${events.length > 1 ? 's' : ''}` : 'Rien à ajouter : choisis au moins une catégorie.'}</b>
        {pf === 'ios' && <>
          <button class="btn primary big" disabled={!events.length} onClick={addIOS}><Icon name="calendar" size={18} /> Ajouter au Calendrier de l’iPhone</button>
          <p class="tiny faint">Safari affiche les événements : touche <b>« Ajouter tout »</b>. Si ton Calendrier est relié à Google, ils arrivent aussi dans Google Agenda.</p>
        </>}
        {pf === 'android' && <>
          <button class="btn primary big" disabled={!events.length} onClick={addAndroid}><Icon name="calendar" size={18} /> Ajouter à mon appli Agenda</button>
          <p class="tiny faint">Choisis ton agenda (Samsung Agenda, Outlook, Xiaomi…). L’appli <b>Google Agenda</b> ne sait pas importer de fichier : utilise le bouton Google de chaque événement ci-dessous, ou importe le fichier une fois depuis un ordinateur.</p>
        </>}
        {(pf === 'desktop' || pf === 'mac') && <>
          <button class="btn primary big" disabled={!events.length} onClick={addGoogleDesktop}><GoogleG /> Importer dans Google Agenda</button>
          <button class="btn outline" disabled={!events.length} onClick={addFile}><Icon name="download" size={17} /> {pf === 'mac' ? 'Ajouter au Calendrier (fichier .ics)' : 'Fichier pour Outlook ou un autre agenda (.ics)'}</button>
          <p class="tiny faint">Google Agenda s’ouvre sur la page d’import : <b>Importer</b> → choisis le fichier <i>{filename}</i> → <b>Importer</b>. Il apparaîtra aussi sur ton téléphone.</p>
        </>}
      </div>

      <details class="help" open={pf === 'android' || oneByOne} onToggle={(e) => setOneByOne(e.currentTarget.open)}>
        <summary>Un par un dans Google Agenda</summary>
        <div class="cal-list">
          {events.slice(0, 60).map((e) => (
            <div class="list-item">
              <span class="grow small" style={{ minWidth: 0 }}>
                <b class="cal-ev-title">{eventTitle(e)}</b><br />
                <span class="tiny faint">{fmtDay(e.date)}{e.start && !e.allDay ? ` · ${e.start.replace(':', 'h')}` : ''}{e.room ? ` · salle ${e.room}` : ''}</span>
              </span>
              <a class="btn outline small" href={googleCalendarUrl(e)} target="_blank" rel="noopener"><GoogleG size={14} /> Ajouter</a>
            </div>
          ))}
          {events.length > 60 && <p class="tiny faint">… et {events.length - 60} autres : utilise plutôt le fichier.</p>}
        </div>
      </details>
    </Sheet>
  );
}

/** Boutons « ajouter à mon agenda » pour un seul événement. */
export function AddEventToCalendar({ e }) {
  const pf = platform();
  const one = () => {
    const text = toICS([e], { alarm: e.kind === 'course' ? 'none' : '30m' });
    const name = `epsilon-${e.date}.ics`;
    if (pf === 'ios') openOnIOS(text, name);
    else if (pf === 'android') share(text, name).then((ok) => ok || download(text, name));
    else download(text, name);
  };
  return (
    <div class="cal-one">
      <span class="tiny faint">Ajouter à mon agenda :</span>
      <a class="btn outline small" href={googleCalendarUrl(e)} target="_blank" rel="noopener"><GoogleG size={14} /> Google</a>
      <button class="btn outline small" onClick={one}><Icon name="calendar" size={14} /> {pf === 'ios' || pf === 'mac' ? 'Calendrier' : 'Autre agenda'}</button>
    </div>
  );
}

function GoogleG({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ verticalAlign: '-3px' }}>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
