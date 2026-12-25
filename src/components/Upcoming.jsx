// Planning, version légère : dates en toutes lettres, « À venir » et choix du groupe de colle (accueil).
import { useMemo, useState } from 'preact/hooks';
import { useStore, updateSettings, toast } from '../lib/store.js';
import { mondayOf, groupsOf, colleEvents, upcoming } from '../lib/planning.js';
import { activeSlots } from '../lib/timetable.js';
import { addDays, diffDays, parseDay } from '../lib/dates.js';
import { Icon, Glyph } from './Icon.jsx';
import { Sheet } from './Toasts.jsx';
import { SubjIco } from './Subject.jsx';

export const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const dowOf = (d) => (parseDay(d).getDay() + 6) % 7;
export const longDate = (d) => `${DAYS[dowOf(d)]} ${parseDay(d).getDate()} ${MONTHS[parseDay(d).getMonth()]}`;
export const hhmm = (t) => (t ? t.replace(/^0/, '').replace(':00', 'h').replace(':', 'h') : '');
export const timeRange = (e) => (e.allDay || !e.start ? 'Journée' : e.end ? `${hhmm(e.start)} – ${hhmm(e.end)}` : hhmm(e.start));
/** Couleur d'un événement (classe CSS). */
export const evTone = (e) => (e.kind === 'holiday' || e.kind === 'info' ? 'info' : e.kind === 'ds' ? 'ds' : `s-${e.subject || 'autre'}`);


export function GroupSheet({ onClose, monday }) {
  const s = useStore();
  const groups = groupsOf(s.kv);
  const [g, setG] = useState(s.kv.settings.colleGroup || null);
  const preview = g ? colleEvents(s.kv, g, monday, addDays(monday, 6)) : [];
  return (
    <Sheet onClose={onClose}>
      <h2>Ton groupe de colle</h2>
      <p class="small muted">Ton numéro est en bas du colloscope, à côté de ton nom. Il ne quitte pas ton téléphone.</p>
      <div class="group-grid">
        {groups.map((n) => <button class={`gbtn ${g === n ? 'on' : ''}`} onClick={() => setG(n)}>{n}</button>)}
      </div>
      {g && (
        <div class="card tint" style={{ marginTop: 12 }}>
          <div class="eyebrow">Cette semaine, groupe {g}</div>
          {preview.length ? preview.map((e) => <div class="small" style={{ marginTop: 6 }}><b>{longDate(e.date).replace(/^./, (c) => c.toUpperCase())}, {timeRange(e)}</b> · {e.title} · {e.who}{e.room ? ` · ${e.room}` : ''}</div>)
            : <p class="small muted" style={{ margin: '6px 0 0' }}>Pas de colle cette semaine (vacances ou colloscope à venir).</p>}
        </div>
      )}
      <div class="row" style={{ gap: 8, marginTop: 16 }}>
        {s.kv.settings.colleGroup && <button class="btn outline" onClick={() => { updateSettings({ colleGroup: null }); onClose(); }}>Aucun</button>}
        <button class="btn primary grow" disabled={!g} onClick={() => { updateSettings({ colleGroup: g }); toast({ icon: '📅', title: `Groupe ${g} enregistré`, text: 'Tes colles sont dans le planning.' }); onClose(); }}>Valider</button>
      </div>
    </Sheet>
  );
}

/** Petite carte « À venir » pour l'accueil. */
export function UpcomingCard() {
  const s = useStore();
  const { kv, today } = s;
  const evs = useMemo(() => upcoming(kv, today, { days: 7, limit: 6 }).filter((e) => e.kind !== 'info' && e.kind !== 'holiday'), [kv, today]);
  if (!kv.settings.colleGroup && !(kv.events || []).some((e) => !e.deleted)) return null;
  const shown = evs.slice(0, 3);
  return (
    <a class="card click upcoming" href="#/planning">
      <div class="row between"><h3>À venir</h3><span class="tiny faint">7 jours</span></div>
      {shown.length ? shown.map((e) => {
        const n = diffDays(e.date, today);
        return (
          <div class={`up-row ${evTone(e)}`}>
            <span class="up-when"><b>{n === 0 ? 'Auj.' : n === 1 ? 'Demain' : DAYS[dowOf(e.date)].slice(0, 3) + '.'}</b><span>{e.allDay || !e.start ? '' : hhmm(e.start)}</span></span>
            <SubjIco id={e.subject || 'autre'} size={26} />
            <span class="grow small"><b>{e.title}</b>{e.who ? <span class="faint"> · {e.who}</span> : ''}{e.room ? <span class="faint"> · {e.room}</span> : ''}</span>
          </div>
        );
      }) : <p class="small muted" style={{ margin: '6px 0 0' }}>Rien de prévu cette semaine.</p>}
      {evs.length > 3 && <div class="tiny faint" style={{ marginTop: 6 }}>+ {evs.length - 3} autre{evs.length > 4 ? 's' : ''}</div>}
    </a>
  );
}

/**
 * Accueil, pour les nouveaux : « Complète ton planning ». Groupe de colle (obligatoire, la carte
 * disparaît une fois choisi) et emploi du temps (facultatif).
 */
export function PlanningSetupCard() {
  const s = useStore();
  const { kv, today } = s;
  const [sheet, setSheet] = useState(false);
  if (kv.settings.colleGroup || !groupsOf(kv).length) return null;
  const tt = activeSlots(kv).length > 0;
  return (
    <div class="card setup-card">
      <div class="row" style={{ alignItems: 'flex-start', gap: 12 }}>
        <span class="tile-ic"><Glyph e="📅" /></span>
        <div class="grow" style={{ minWidth: 0 }}>
          <b>Complète ton planning</b>
          <div class="small muted">Tes colles s’ajoutent toutes seules (colleur, heure, salle) dès que tu as choisi ton groupe.</div>
        </div>
      </div>
      <div class="prep-todo">
        <button class="prep-row" onClick={() => setSheet(true)}>
          <span class="prep-ck" />
          <span class="grow">Choisir mon groupe de colle</span>
          <Icon name="chevron" size={16} />
        </button>
        <a class={`prep-row ${tt ? 'ok' : ''}`} href="#/edt">
          <span class="prep-ck">{tt ? '✓' : ''}</span>
          <span class="grow">Ajouter mon emploi du temps <span class="faint">· {tt ? 'fait' : 'une photo suffit'}</span></span>
          <Icon name="chevron" size={16} />
        </a>
        <a class="prep-row ok" href="#/planning">
          <span class="prep-ck">✓</span>
          <span class="grow">DS et vacances <span class="faint">· déjà dans le planning</span></span>
          <Icon name="chevron" size={16} />
        </a>
      </div>
      {sheet && <GroupSheet monday={mondayOf(today)} onClose={() => setSheet(false)} />}
    </div>
  );
}
