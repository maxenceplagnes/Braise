// Planning de la semaine : colles (d'après le colloscope et ton numéro de groupe),
// DS, vacances, et tes propres événements (colles de français, DM…).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, updateSettings, saveEvent, deleteEvent, editPlanningEvent, importColloscopePdf, deleteColloscope, programmes, toast } from '../lib/store.js';
import { planningEvents, weekInfo, mondayOf, groupsOf, colleEvents, colloscopes, builtinColloscope, upcoming, SUBJECT_INFO, QUICK_TYPES, addMinutes, durationMin, vacationOn } from '../lib/planning.js';
import { SCHOOL_YEAR } from '../data/planning.js';
import { activeSlots, hasAB, weekLetter } from '../lib/timetable.js';
import { addDays, dayKey, diffDays, parseDay, inDays } from '../lib/dates.js';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { progName } from './Colles.jsx';
import { CalendarExportSheet, AddEventToCalendar } from '../components/CalendarExport.jsx';
import { SubjIco } from '../components/Subject.jsx';

const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dowOf = (d) => (parseDay(d).getDay() + 6) % 7;
export const longDate = (d) => `${DAYS[dowOf(d)]} ${parseDay(d).getDate()} ${MONTHS[parseDay(d).getMonth()]}`;
export const hhmm = (t) => (t ? t.replace(/^0/, '').replace(':00', 'h').replace(':', 'h') : '');
export const timeRange = (e) => (e.allDay || !e.start ? 'Journée' : e.end ? `${hhmm(e.start)} – ${hhmm(e.end)}` : hhmm(e.start));
const fmtDur = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`);
const KIND_LABEL = { course: 'Cours', colle: 'Colle', ds: 'DS', event: 'Événement', task: 'À faire', info: 'Repère', holiday: 'Férié' };

function weekTitle(monday) {
  const sun = addDays(monday, 6);
  const a = parseDay(monday), b = parseDay(sun);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} – ${b.getDate()} ${MONTHS[b.getMonth()]}`
    : `${a.getDate()} ${SHORT[a.getMonth()]} – ${b.getDate()} ${SHORT[b.getMonth()]}`;
}

/** Couleur d'un événement (classe CSS). */
export const evTone = (e) => (e.kind === 'holiday' || e.kind === 'info' ? 'info' : e.kind === 'ds' ? 'ds' : `s-${e.subject || 'autre'}`);

export function EventRow({ e, today, onClick }) {
  const past = e.date < today || (e.date === today && e.end && e.end < new Date().toTimeString().slice(0, 5));
  return (
    <button class={`ev ${evTone(e)} ${past ? 'past' : ''} ${e.kind === 'course' ? 'course' : ''} ${e.cancelled ? 'off' : ''}`} onClick={onClick}>
      <span class="ev-time">{e.allDay || !e.start ? <span class="tiny">Journée</span> : <><b>{hhmm(e.start)}</b>{e.end && <span>{hhmm(e.end)}</span>}</>}</span>
      <span class="ev-bar" />
      <SubjIco id={e.subject || (e.kind === 'ds' ? 'autre' : null)} size={26} class="ev-ico" />
      <span class="ev-body">
        <span class="ev-title">{e.kind === 'ds' && <><Glyph e="📝" /> </>}{e.title}{e.weekLetter && <span class="ev-ab">sem. {e.weekLetter}</span>}</span>
        {(e.who || e.room) && <span class="ev-sub">{[e.who, e.room && `salle ${e.room}`].filter(Boolean).join(' · ')}</span>}
        {(e.check || e.edited || e.repeat?.every || e.status) && (
          <span class="ev-tags">
            {e.status && <span class={`chip ${e.cancelled ? 'due' : 'learning'}`}>{e.status.toLowerCase()}</span>}
            {e.check && !e.edited && <span class="chip due">date à vérifier</span>}
            {e.edited && <span class="chip learning">modifié</span>}
            {e.repeat?.every ? <span class="chip new">{e.repeat.every === 1 ? 'chaque semaine' : 'toutes les 2 sem.'}</span> : null}
          </span>
        )}
      </span>
    </button>
  );
}

export function Planning({ query }) {
  const s = useStore();
  const { kv, today } = s;
  const st = kv.settings;
  const [monday, setMonday] = useState(() => mondayOf(query.get('d') || today));
  const [open, setOpen] = useState(null); // événement affiché
  const [editing, setEditing] = useState(() => (query.get('add') ? { new: true, date: today } : null));
  const [groupSheet, setGroupSheet] = useState(false);
  const [calSheet, setCalSheet] = useState(() => query.get('agenda') === '1');
  useEffect(() => { if (query.get('agenda') === '1') setCalSheet(true); }, [query.get('agenda')]);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const touch = useRef(null);
  const info = weekInfo(kv, monday);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const events = useMemo(() => planningEvents(kv, monday, addDays(monday, 6)), [kv, monday]);
  const byDay = Object.fromEntries(days.map((d) => [d, events.filter((e) => e.date === d)]));
  const nextDs = useMemo(() => upcoming(kv, today, { days: 60, kinds: ['ds'], limit: 1 })[0], [kv, today]);
  const group = st.colleGroup || null;

  useEffect(() => {
    const d = query.get('d');
    if (d) setTimeout(() => document.getElementById(`day-${d}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }, []);

  const go = (n) => setMonday((m) => addDays(m, 7 * n));
  const onTouchStart = (e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; };
  const onTouchEnd = (e) => {
    if (!touch.current) return;
    const t = e.changedTouches[0], dx = t.clientX - touch.current.x, dy = t.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1);
  };

  const importColl = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const c = await importColloscopePdf(file);
      toast({ icon: '📅', title: 'Colloscope importé', text: `${c.weeks.length} semaines (n° ${c.weeks[0].num} à ${c.weeks.at(-1).num}).` });
      setMonday(mondayOf(c.weeks.find((w) => w.monday >= mondayOf(today))?.monday || c.weeks[0].monday));
    } catch (e) {
      console.error(e);
      toast({ icon: '⚠️', title: 'Colloscope illisible', text: e.message, duration: 6000 });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };


  return (
    <div class="stack planning planning-wide">
      <div class="page-head" style={{ marginBottom: 6 }}>
        <div>
          <Back href="#/" mobile>Aujourd’hui</Back>
          <div class="eyebrow">Planning{info.ecolle ? ` · semaine de colle ${info.ecolle}` : ''}</div>
          <h1>{weekTitle(monday)}</h1>
        </div>
        <div class="row" style={{ gap: 8 }}>
          <button class="btn icon theme-btn" onClick={() => go(-1)} aria-label="Semaine précédente"><Icon name="back" size={19} /></button>
          <button class="btn icon theme-btn" onClick={() => go(1)} aria-label="Semaine suivante"><Icon name="back" size={19} style={{ transform: 'scaleX(-1)' }} /></button>
        </div>
      </div>

      <div class="week-strip card" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {days.map((d) => {
          const evs = byDay[d].filter((e) => e.kind !== 'info' && e.kind !== 'course');
          const vac = vacationOn(d);
          return (
            <a class={`ws-day ${d === today ? 'today' : ''} ${vac ? 'vac' : ''}`} href={`#/planning?d=${d}`} onClick={(e) => { e.preventDefault(); document.getElementById(`day-${d}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
              <span class="ws-l">{DAYS[dowOf(d)].slice(0, 3)}</span>
              <span class="ws-n">{parseDay(d).getDate()}</span>
              <span class="ws-dots">{evs.slice(0, 4).map((e) => <i class={evTone(e)} />)}</span>
            </a>
          );
        })}
      </div>
      <div class="row between plan-chips" style={{ gap: 8, marginTop: -4 }}>
        <button class="chip-btn on" onClick={() => setEditing({ new: true, date: days.includes(today) ? today : monday })} aria-label="Ajouter un événement"><Icon name="plus" size={15} stroke={2.6} /> Ajouter</button>
        <button class="chip-btn" onClick={() => setGroupSheet(true)}>
          <Icon name="mic" size={14} /> {group ? `Groupe ${group}` : 'Mon groupe de colle'}
        </button>
        <button class="chip-btn" onClick={() => setCalSheet(true)}><Icon name="calendar" size={14} /> Vers mon agenda</button>
        <span class="grow" />
        {monday !== mondayOf(today) && <button class="chip-btn" onClick={() => setMonday(mondayOf(today))}>Aujourd’hui</button>}
        <a class="chip-btn" href="#/edt"><Icon name="calendar" size={14} /> {activeSlots(kv).length ? `Emploi du temps${hasAB(kv) ? ` · sem. ${weekLetter(kv, monday)}` : ''}` : 'Emploi du temps'}</a>
      </div>

      {!activeSlots(kv).length && !st.ttHint && (
        <div class="card tint tt-hint">
          <span style={{ fontSize: 'var(--fs-xl)' }}><Glyph e="🗓️" /></span>
          <div class="grow"><b>Ajoute ton emploi du temps</b><div class="small muted">Tes cours s’afficheront chaque semaine ici. Une photo suffit.</div></div>
          <a class="btn primary small" href="#/edt">Ajouter</a>
          <button class="btn ghost small icon" onClick={() => updateSettings({ ttHint: true })} aria-label="Masquer"><Icon name="close" size={15} /></button>
        </div>
      )}
      {!group && (
        <div class="card tint">
          <b>Entre ton numéro de groupe de colle</b>
          <p class="small muted" style={{ margin: '4px 0 10px' }}>Tes colles de maths, de physique et d’anglais s’ajoutent toutes seules, avec le colleur, l’heure et la salle, d’après le colloscope.</p>
          <button class="btn primary" onClick={() => setGroupSheet(true)}>Choisir mon groupe</button>
        </div>
      )}

      {info.vacation && (
        <div class="vac-banner">
          <span style={{ fontSize: 'var(--fs-xl)' }}>{info.vacation.emoji}</span>
          <div><b>{info.vacation.name}</b><div class="tiny">du {longDate(info.vacation.from)} au {longDate(info.vacation.to)}</div></div>
        </div>
      )}
      {info.note && <div class="card tint small"><Glyph e="📌" /> {info.note}</div>}
      {group && !info.covered && !info.fullVacation && monday >= '2027-01-31' && monday <= SCHOOL_YEAR.to && (
        <div class="card tint small">Le colloscope de cette semaine n’est pas encore là. Quand tu as celui du 2e semestre, <button class="link" onClick={() => fileRef.current?.click()}>importe le PDF</button> : tes colles se rempliront toutes seules.</div>
      )}
      {nextDs && mondayOf(nextDs.date) !== monday && (
        <button class="card next-ds" onClick={() => setOpen(nextDs)}>
          <span class="nd-num"><b>{diffDays(nextDs.date, today)}</b><span>j</span></span>
          <span class="grow" style={{ textAlign: 'left' }}><span class="eyebrow">Prochain DS</span><br /><b>{nextDs.title.replace(/^DS /, '').replace(/^d[e’']\s?/, '').replace(/^./, (c) => c.toUpperCase())}</b> <span class="small muted">· {longDate(nextDs.date)}</span></span>
          <Icon name="back" size={16} style={{ transform: 'scaleX(-1)' }} />
        </button>
      )}

      <div class="days" style={{ '--cols': days.filter((d) => dowOf(d) < 5 || byDay[d].length).length }} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {days.map((d) => {
          const evs = byDay[d];
          const weekend = dowOf(d) >= 5;
          if (weekend && !evs.length) return null;
          return (
            <section class={`day ${d === today ? 'today' : ''}`} id={`day-${d}`}>
              <div class="day-head">
                <span class="day-name">{DAYS[dowOf(d)]} <b>{parseDay(d).getDate()}</b></span>
                {d === today && <span class="chip done">aujourd’hui</span>}
                <span class="grow" />
                <button class="btn ghost small add-day" onClick={() => setEditing({ new: true, date: d })} aria-label={`Ajouter le ${longDate(d)}`}><Icon name="plus" size={16} /></button>
              </div>
              {evs.length ? evs.map((e) => <EventRow e={e} today={today} onClick={() => setOpen(e)} />) : <div class="day-empty tiny faint">{vacationOn(d) ? 'Vacances' : 'Rien de prévu'}</div>}
            </section>
          );
        })}
      </div>

      <PlanningSettings onGroup={() => setGroupSheet(true)} onImport={() => fileRef.current?.click()} onExport={() => setCalSheet(true)} busy={busy} />
      <input ref={fileRef} type="file" accept="application/pdf" hidden onChange={(e) => importColl(e.target.files[0])} />


      {open && <EventSheet e={open} onClose={() => setOpen(null)} onEdit={() => { setEditing({ e: open }); setOpen(null); }} />}
      {editing && <EventEditor init={editing} onClose={() => setEditing(null)} />}
      {calSheet && <CalendarExportSheet onClose={() => setCalSheet(false)} />}
      {groupSheet && <GroupSheet onClose={() => setGroupSheet(false)} monday={monday} />}
    </div>
  );
}

function PlanningSettings({ onGroup, onImport, onExport, busy }) {
  const s = useStore();
  const { kv } = s;
  const st = kv.settings;
  const imported = (kv.colloscopes || []).filter((c) => !c.deleted);
  const hidden = (kv.planningEdits || []).filter((e) => e.hidden);
  const b = builtinColloscope();
  return (
    <div class="card" style={{ marginTop: 8 }}>
      <h3>Réglages du planning</h3>
      <div class="list">
        <div class="list-item">
          <span class="grow small"><b>Emploi du temps</b><br /><span class="tiny faint">{activeSlots(kv).length ? `${activeSlots(kv).length} créneaux · affichés dans le planning` : 'Tes cours de la semaine, ajoutés au planning'}</span></span>
          <a class="btn outline small" href="#/edt">{activeSlots(kv).length ? 'Modifier' : 'Ajouter'}</a>
        </div>
        <div class="list-item">
          <span class="grow small"><b>Groupe de colle</b><br /><span class="tiny faint">Ton numéro sur le colloscope</span></span>
          <button class="btn outline small" onClick={onGroup}>{st.colleGroup ? `Groupe ${st.colleGroup}` : 'Choisir'}</button>
        </div>
        <div class="list-item">
          <span class="grow small"><b>{b.label}</b><br /><span class="tiny faint">Semaines {b.weeks[0].num} à {b.weeks.at(-1).num} · intégré à l’appli</span></span>
          <button class={`switch ${!st.hideBuiltinColloscope ? 'on' : ''}`} onClick={() => updateSettings({ hideBuiltinColloscope: !st.hideBuiltinColloscope })} aria-label="Colloscope intégré" />
        </div>
        {imported.map((c) => (
          <div class="list-item">
            <span class="grow small"><b>{c.label}</b><br /><span class="tiny faint">{c.fileName} · {c.rows.length} créneaux</span></span>
            <button class="btn ghost small" onClick={() => confirm('Retirer ce colloscope ?') && deleteColloscope(c.id)} aria-label="Retirer"><Icon name="trash" size={16} /></button>
          </div>
        ))}
        <div class="list-item">
          <span class="grow small"><b>Importer un colloscope (PDF)</b><br /><span class="tiny faint">Celui du 2e semestre par exemple : il remplace l’intégré sur ses semaines</span></span>
          <button class="btn outline small" disabled={busy} onClick={onImport}><Icon name="upload" size={15} /> {busy ? '…' : 'PDF'}</button>
        </div>
        <div class="list-item">
          <span class="grow small"><b>Planning des DS {SCHOOL_YEAR.label}</b><br /><span class="tiny faint">Samedis matin, vacances et repères de l’année</span></span>
          <button class={`switch ${st.planningDs !== false ? 'on' : ''}`} onClick={() => updateSettings({ planningDs: st.planningDs === false })} aria-label="Planning des DS" />
        </div>
        <div class="list-item">
          <span class="grow small"><b>Ajouter à mon agenda</b><br /><span class="tiny faint">Google Agenda, Calendrier de l’iPhone, Outlook, Samsung…</span></span>
          <button class="btn outline small" onClick={onExport}><Icon name="calendar" size={15} /> Ajouter</button>
        </div>
        {hidden.length > 0 && (
          <div class="list-item">
            <span class="grow small"><b>{hidden.length} événement{hidden.length > 1 ? 's' : ''} masqué{hidden.length > 1 ? 's' : ''}</b></span>
            <button class="btn ghost small" onClick={() => hidden.forEach((e) => editPlanningEvent(e.id, { hidden: false }))}>Tout réafficher</button>
          </div>
        )}
      </div>
    </div>
  );
}

function GroupSheet({ onClose, monday }) {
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

/** Liens pour préparer un événement (programme de colle, simulation, épreuve…). */
function prepLinks(e) {
  const out = [];
  if (e.kind === 'colle' && e.subject === 'maths') {
    const p = programmes('maths').find((x) => x.from && x.from <= e.date && e.date <= x.to);
    if (p) {
      out.push({ href: `#/prog/${encodeURIComponent(p.id)}`, icon: 'doc', label: `${progName(p)} · ${p.title}` });
      out.push({ href: `#/sci?prog=${encodeURIComponent(p.id)}`, icon: 'play', label: 'Simuler cette colle', primary: true });
    } else out.push({ href: '#/colles?s=maths', icon: 'mic', label: 'Préparer ma colle de maths', primary: true });
  }
  if (e.kind === 'colle' && e.subject === 'physique') out.push({ href: '#/colles?s=physique', icon: 'play', label: 'Simuler une colle de physique', primary: true });
  if (e.kind === 'colle' && e.subject === 'anglais') out.push({ href: '#/colles?s=anglais', icon: 'play', label: 'S’entraîner sur un article', primary: true });
  if (e.kind === 'ds' && (e.subject === 'maths' || e.subject === 'physique')) out.push({ href: `#/exam?subject=${e.subject}`, icon: 'clock', label: 'Épreuve chronométrée', primary: true });
  if (e.kind === 'ds' && e.subject === 'anglais') out.push({ href: '#/deck/anglais', icon: 'cards', label: 'Réviser le vocabulaire et la grammaire', primary: true });
  if (e.kind === 'ds' && e.date <= dayKey()) { out.forEach((o) => { o.primary = false; }); out.unshift({ href: `#/stats?tab=grades&add=${encodeURIComponent(`${e.subject}|${e.date}|${e.title}`)}`, icon: 'note', label: 'Saisir ma note', primary: true }); }
  return out;
}

function EventSheet({ e, onClose, onEdit }) {
  const s = useStore();
  const user = e.source === 'user';
  const info = SUBJECT_INFO[e.subject] || SUBJECT_INFO.autre;
  const links = prepLinks(e);
  const n = diffDays(e.date, s.today);
  const unknownTeacher = e.source === 'colloscope' && e.subject === 'autre';
  const [del, setDel] = useState(false); // événement répété : ce jour-là ou toute la série ?
  const setTeacher = (subject) => updateSettings({ teacherSubjects: { ...(s.kv.settings.teacherSubjects || {}), [e.teacherKey]: subject } });
  if (del) {
    const drop = (date) => { deleteEvent(e.baseId, date); onClose(); };
    return (
      <Sheet onClose={onClose}>
        <h2>Supprimer « {e.title} »</h2>
        <p class="small muted">Cet événement se répète.</p>
        <div class="stack" style={{ gap: 8 }}>
          <button class="btn outline danger" onClick={() => drop(e.date)}>Seulement le {longDate(e.date)}</button>
          <button class="btn outline danger" onClick={() => drop(null)}>Toute la série</button>
          <button class="btn ghost" onClick={() => setDel(false)}>Annuler</button>
        </div>
      </Sheet>
    );
  }
  return (
    <Sheet onClose={onClose}>
      <div class="eyebrow"><SubjIco id={e.subject || 'autre'} size={22} /> {KIND_LABEL[e.kind] || 'Événement'} · {n === 0 ? 'aujourd’hui' : n > 0 ? inDays(n) : `il y a ${-n} j`}</div>
      <h2 style={{ marginTop: 4 }}>{e.title}</h2>
      <div class="ev-facts">
        <div><Icon name="clock" size={16} /> {longDate(e.date).replace(/^./, (c) => c.toUpperCase())}{e.allDay || !e.start ? '' : `, ${timeRange(e)}`}{durationMin(e) ? <span class="faint"> ({fmtDur(durationMin(e))})</span> : null}</div>
        {e.who && <div><Icon name="mic" size={16} /> {e.who}</div>}
        {e.room && <div><Icon name="home" size={16} /> Salle {e.room}</div>}
        {e.status && <div><Icon name="calendar" size={16} /> <b>{e.status}</b></div>}
        {e.source === 'pronote' && <div class="tiny faint">D’après Pronote</div>}
        {e.week && <div class="tiny faint">Semaine de colle n° {e.week} · {e.colloscope}</div>}
      </div>
      {e.note && <div class={`card ${e.check ? 'warn-card' : 'tint'} small`} style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>{e.note}</div>}
      {unknownTeacher && (
        <div class="card tint small" style={{ marginTop: 10 }}>
          Je ne sais pas en quelle matière colle {e.who}. C’est :
          <div class="row" style={{ gap: 6, marginTop: 8 }}>
            {['physique', 'anglais', 'si'].map((x) => <button class="btn outline small" onClick={() => { setTeacher(x); onClose(); }}>{SUBJECT_INFO[x].label}</button>)}
          </div>
        </div>
      )}
      {e.kind === 'course' && (
        <a class="btn outline" style={{ marginTop: 12, width: '100%' }} href="#/edt"><Icon name="calendar" size={16} /> Voir l’emploi du temps</a>
      )}
      {links.length > 0 && (
        <div class="stack" style={{ marginTop: 14, gap: 8 }}>
          {links.map((l) => <a class={`btn ${l.primary ? 'primary' : 'outline'}`} href={l.href}><Icon name={l.icon} size={17} /> {l.label}</a>)}
        </div>
      )}
      {e.kind !== 'holiday' && <AddEventToCalendar e={e} />}
      <div class="row" style={{ marginTop: 16, gap: 8, flexWrap: 'wrap' }}>
        {user ? (
          <button class="btn outline danger" onClick={() => {
            if (e.repeat?.every) { setDel(true); return; }
            if (confirm('Supprimer cet événement ?')) deleteEvent(e.baseId);
            else return;
            onClose();
          }} aria-label="Supprimer"><Icon name="trash" size={16} /></button>
        ) : e.kind !== 'holiday' && (
          <button class="btn outline" onClick={() => { editPlanningEvent(e.id, { hidden: true }); toast({ icon: '🙈', title: e.kind === 'course' ? 'Cours masqué ce jour-là' : 'Événement masqué', text: 'Tu peux le réafficher dans les réglages du planning.' }); onClose(); }} title="Masquer"><Icon name="eyeoff" size={16} /></button>
        )}
        {!user && e.edited && <button class="btn outline" onClick={() => { editPlanningEvent(e.id, null); onClose(); }}>Annuler mes retouches</button>}
        {e.kind !== 'holiday' && <button class="btn outline grow" onClick={onEdit}><Icon name="edit" size={16} /> Modifier</button>}
        <button class="btn primary grow" onClick={onClose}>Fermer</button>
      </div>
    </Sheet>
  );
}

function EventEditor({ init, onClose }) {
  const src = init.e || null; // événement existant (perso ou généré)
  const user = !src || src.source === 'user';
  const stored = useStore((s) => (src?.source === 'user' ? (s.kv.events || []).find((x) => x.id === src.baseId) : null));
  const base = stored || src;
  const [type, setType] = useState(src ? null : 'francais');
  const [f, setF] = useState(() => ({
    title: base?.title || 'Colle de français',
    date: src?.source === 'user' ? base.date : src?.date || init.date,
    allDay: !!base?.allDay,
    start: base?.start || '17:00',
    end: base?.end || '18:00',
    room: base?.room || '',
    who: base?.who || '',
    note: base?.note || '',
    every: base?.repeat?.every || 0,
    until: base?.repeat?.until || SCHOOL_YEAR.to,
    kind: base?.kind || 'colle',
    subject: base?.subject || 'francais',
  }));
  const up = (patch) => setF((x) => ({ ...x, ...patch }));
  const pick = (t) => {
    setType(t.id);
    up({ title: t.label, kind: t.kind, subject: t.subject, allDay: !!t.allDay, ...(t.min ? { end: addMinutes(f.start, t.min) } : {}) });
  };
  const valid = f.title.trim() && f.date && (f.allDay || (f.start && (!f.end || f.end > f.start)));
  const save = () => {
    const common = { title: f.title.trim(), date: f.date, allDay: f.allDay, start: f.allDay ? null : f.start, end: f.allDay ? null : f.end || null, room: f.room.trim(), who: f.who.trim(), note: f.note.trim() };
    if (user) {
      saveEvent({ ...(src ? { id: src.baseId } : {}), ...common, kind: f.kind, subject: f.subject, repeat: f.every ? { every: f.every, until: f.until } : null });
      toast({ icon: '📅', title: src ? 'Événement modifié' : 'Ajouté au planning', text: `${common.title} · ${longDate(f.date)}` });
    } else {
      editPlanningEvent(src.id, common);
      toast({ icon: '✏️', title: 'Retouche enregistrée' });
    }
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <h2>{src ? 'Modifier' : 'Ajouter au planning'}</h2>
      {!src && (
        <div class="quick-types">
          {QUICK_TYPES.map((t) => <button class={`tab ${type === t.id ? 'on' : ''}`} onClick={() => pick(t)}>{t.label}</button>)}
        </div>
      )}
      <label class="field"><span>Titre</span><input value={f.title} onInput={(e) => up({ title: e.target.value })} /></label>
      <div class="row" style={{ gap: 10, alignItems: 'flex-end' }}>
        <label class="field grow"><span>Date</span><input type="date" value={f.date} onInput={(e) => up({ date: e.target.value })} /></label>
        <label class="check" style={{ marginBottom: 12 }}><input type="checkbox" checked={f.allDay} onChange={(e) => up({ allDay: e.target.checked })} /> Journée</label>
      </div>
      {!f.allDay && (
        <div class="row" style={{ gap: 10 }}>
          <label class="field grow"><span>Début</span><input type="time" value={f.start} onInput={(e) => { const d = durationMin(f) || 60; up({ start: e.target.value, end: e.target.value ? addMinutes(e.target.value, d) : f.end }); }} /></label>
          <label class="field grow"><span>Fin</span><input type="time" value={f.end} onInput={(e) => up({ end: e.target.value })} /></label>
        </div>
      )}
      <div class="row" style={{ gap: 10 }}>
        <label class="field grow"><span>{f.kind === 'colle' ? 'Colleur' : 'Avec'}</span><input value={f.who} onInput={(e) => up({ who: e.target.value })} placeholder={f.kind === 'colle' ? 'Nom du colleur' : ''} /></label>
        <label class="field" style={{ width: 110 }}><span>Salle</span><input value={f.room} onInput={(e) => up({ room: e.target.value })} placeholder="P16" /></label>
      </div>
      {user && (
        <>
          <div class="field"><span>Répétition</span>
            <div class="seg">
              {[[0, 'Une fois'], [1, 'Chaque semaine'], [2, 'Toutes les 2 sem.']].map(([v, l]) => <button class={f.every === v ? 'on' : ''} onClick={() => up({ every: v })}>{l}</button>)}
            </div>
          </div>
          {f.every > 0 && <label class="field"><span>Jusqu’au</span><input type="date" value={f.until} onInput={(e) => up({ until: e.target.value })} /></label>}
          {f.every > 0 && <p class="tiny faint" style={{ margin: '4px 0 0' }}>Rien n’est ajouté pendant les vacances. Une semaine sans colle ? Supprime juste ce jour-là.</p>}
        </>
      )}
      <label class="field"><span>Notes</span><textarea rows={2} value={f.note} onInput={(e) => up({ note: e.target.value })} placeholder={f.kind === 'colle' ? 'Ex. : thème, texte à préparer…' : ''} /></label>
      <div class="row" style={{ gap: 8, marginTop: 16 }}>
        <button class="btn outline" onClick={onClose}>Annuler</button>
        <button class="btn primary grow" disabled={!valid} onClick={save}>{src ? 'Enregistrer' : 'Ajouter'}</button>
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
