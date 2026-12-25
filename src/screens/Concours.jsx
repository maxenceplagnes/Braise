// Concours blanc : une épreuve longue par matière, en conditions réelles (sujet
// assemblé, barème sur 20, chrono de 1 h à 4 h, pas de corrigé avant la fin),
// puis correction exercice par exercice. Les épreuves d'une même session forment
// un concours blanc complet, avec une moyenne coefficientée.
// Les notes restent à l'élève (appareil + sa synchro) : aucun classement publié.
import { answer, ask, askDelete } from '../lib/ask.js';
import { useEffect, useState } from 'preact/hooks';
import { useStore, getState, logReview, saveGrade, saveItc, saveConcours, deleteConcours, addMistake, toast, undoable } from '../lib/store.js';
import { exName } from '../lib/library.js';
import { pickExercises } from '../lib/sciColle.js';
import { dayKey, prettyDay } from '../lib/dates.js';
import { db } from '../lib/db.js';
import { MISTAKE_TYPES } from '../lib/mistakes.js';
import { bootPython, runPython, testPython, stopPython } from '../lib/python.js';
import { ITC_CHAPTERS } from '../data/itc.js';
import { PHILO_SUBJECTS, PHILO_THEMES } from '../data/philo.js';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { Crop } from '../components/Crop.jsx';
import { Stars } from '../components/Stars.jsx';
import { GeminiButton } from '../components/Gemini.jsx';
import { CopyPhotos } from '../components/CopyPhotos.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { printExam } from '../components/PrintDocs.jsx';
import { useNow, useWakeLock, useHideTimer, TimeLabel, buzz } from './Colle.jsx';
import { Md, CodeEditor, Console } from './Info.jsx';
import { ModelAnswer } from './Philo.jsx';
import { SubjIco } from '../components/Subject.jsx';

export const EPREUVES = [
  { id: 'maths', name: 'Mathématiques', ico: '📐', type: 'sci', coef: 3 },
  { id: 'physique', name: 'Physique-chimie', ico: '⚛️', type: 'sci', coef: 3 },
  { id: 'info', name: 'Informatique', ico: '💻', type: 'itc', coef: 1 },
  { id: 'francais', name: 'Français-philo', ico: '📜', type: 'philo', coef: 2 },
  { id: 'anglais', name: 'Anglais', ico: '🇬🇧', type: 'syn', coef: 2 },
];
const EP = Object.fromEntries(EPREUVES.map((e) => [e.id, e]));
// [durée en minutes, nombre d'exercices]
const DURS = { sci: [[120, 2], [180, 3], [240, 4]], itc: [[60, 3], [90, 4], [120, 5]], philo: [[180, 1], [240, 1]] };
const RUN_KEY = 'braise-concours-run';
const SESSION_DAYS = 45;

const readRun = () => { try { return JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); } catch { return null; } };
const writeRun = (r) => { try { if (r) localStorage.setItem(RUN_KEY, JSON.stringify(r)); else localStorage.removeItem(RUN_KEY); } catch { /* stockage plein */ } };

export const hms = (sec) => {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
};
export const note = (v) => (v == null ? '—' : String(Math.round(v * 2) / 2).replace('.', ','));
const durLabel = (min) => (min % 60 ? `${Math.floor(min / 60)} h ${min % 60}` : `${min / 60} h`);

/** Barème sur 20 proportionnel aux poids, au demi-point, total exact. */
export function bareme(weights) {
  const tot = weights.reduce((a, w) => a + w, 0) || 1;
  const pts = weights.map((w) => Math.max(1, Math.round((40 * w) / tot) / 2));
  const diff = 20 - pts.reduce((a, p) => a + p, 0);
  pts[pts.indexOf(Math.max(...pts))] += diff;
  return pts;
}
/** Points obtenus → note de révision espacée (0 à 3). */
export const ratingOf = (pts, max) => { const r = max ? pts / max : 0; return r < 0.3 ? 0 : r < 0.6 ? 1 : r < 0.85 ? 2 : 3; };
/** Moyenne coefficientée des épreuves notées. */
export function sessionAverage(eps) {
  let a = 0, c = 0;
  for (const e of eps) if (typeof e.note === 'number') { const k = EP[e.ep]?.coef || 1; a += e.note * k; c += k; }
  return c ? a / c : null;
}

const useConcours = () => useStore((s) => (s.kv.concours || []).filter((x) => !x.deleted));
const sessionsOf = (list) => list.filter((x) => x.type === 'session').sort((a, b) => b.start - a.start);
const episOf = (list, sid) => list.filter((x) => x.type === 'ep' && x.session === sid).sort((a, b) => a.ts - b.ts);
function openSession(list) {
  const s = sessionsOf(list)[0];
  return s && !s.closed && Date.now() - s.start < SESSION_DAYS * 864e5 ? s : null;
}
function ensureSession() {
  const list = (getState().kv.concours || []).filter((x) => !x.deleted);
  return openSession(list) || saveConcours({ type: 'session', start: Date.now(), n: sessionsOf(list).length + 1 });
}

export function Concours({ arg, sub }) {
  if (arg === 'run') return <Run />;
  if (arg === 'e' && EP[sub]) return <Setup ep={EP[sub]} key={sub} />;
  if (arg === 's') return <SessionView id={sub} />;
  return <Hub />;
}

// ------------------------------------------------------------------ accueil

function Hub() {
  const list = useConcours();
  const cur = openSession(list);
  const run = readRun();
  const past = sessionsOf(list).filter((x) => x !== cur);
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/outils?s=tout">Outils</Back>
          <div class="eyebrow">Conditions réelles</div>
          <h1>Concours blanc</h1>
        </div>
      </div>
      <p class="small muted" style={{ marginTop: -6 }}>Une vraie épreuve par matière : sujet complet, barème sur 20, chrono de 1 h à 4 h, et le corrigé seulement à la fin. Passe les cinq épreuves dans la même période pour obtenir ta moyenne de concours blanc.</p>
      {run && (
        <a class="card cb-resume row" style={{ gap: 12 }} href="#/concours/run">
          <SubjIco id={run.ep} size={40} />
          <div class="grow"><b>{run.step === 'corr' ? 'Correction à terminer' : 'Épreuve en cours'}</b><div class="tiny muted">{EP[run.ep]?.name} · {durLabel(run.dur)}</div></div>
          <span class="btn primary small">Reprendre</span>
        </a>
      )}
      {cur ? <SessionCard s={cur} eps={episOf(list, cur.id)} live /> : (
        <div class="card">
          <h3 style={{ marginTop: 0 }}>Lancer un concours blanc</h3>
          <p class="small muted">Choisis une première épreuve : la session s’ouvre pour {SESSION_DAYS} jours, le temps de passer les autres.</p>
          <EpList eps={[]} />
        </div>
      )}
      {past.length > 0 && (
        <div class="card">
          <h3 style={{ marginTop: 0 }}>Concours blancs précédents</h3>
          <div class="list">
            {past.map((s) => {
              const eps = episOf(list, s.id);
              const avg = sessionAverage(eps);
              return (
                <a class="list-item" href={`#/concours/s/${s.id}`}>
                  <div class="grow"><b class="small">Concours blanc n°{s.n}</b><div class="tiny faint">{prettyDay(dayKey(s.start))} · {eps.length} épreuve{eps.length > 1 ? 's' : ''}</div></div>
                  {avg != null && <span class="chip done">{note(avg)}/20</span>}
                  <Icon name="chevron" size={16} />
                </a>
              );
            })}
          </div>
        </div>
      )}
      <p class="tiny faint center"><Glyph e="🔒" /> Tes notes restent à toi : elles ne sont jamais publiées, et il n’y a pas de classement de classe.</p>
    </div>
  );
}

function EpList({ eps, live = true }) {
  const last = (id) => eps.filter((e) => e.ep === id).slice(-1)[0];
  return (
    <div class="list cb-eps">
      {EPREUVES.map((ep) => {
        const done = last(ep.id);
        const href = ep.type === 'syn' && !done ? '#/concours/e/anglais' : `#/concours/e/${ep.id}`;
        return (
          <a class="list-item" href={live ? href : undefined}>
            <SubjIco id={ep.id} size={40} />
            <div class="grow">
              <b class="small">{ep.name}</b>
              <div class="tiny faint">coef {ep.coef}{done ? ` · ${prettyDay(dayKey(done.ts))}` : ''}</div>
            </div>
            {done ? <span class="chip done">{note(done.note)}/20</span> : live ? <span class="btn outline small">Passer</span> : <span class="tiny faint">non passée</span>}
          </a>
        );
      })}
    </div>
  );
}

function SessionCard({ s, eps, live = false }) {
  const avg = sessionAverage(eps);
  const n = new Set(eps.filter((e) => typeof e.note === 'number').map((e) => e.ep)).size;
  const close = () => { ask('Clore ce concours blanc ? Les prochaines épreuves ouvriront un nouveau concours blanc.', { yes: 'Clore' }, () => saveConcours({ ...s, closed: true })); };
  return (
    <div class="card">
      <div class="row between" style={{ gap: 10 }}>
        <div>
          <h3 style={{ margin: 0 }}>Concours blanc n°{s.n}</h3>
          <div class="tiny faint">Commencé {prettyDay(dayKey(s.start))}{live ? ` · ouvert jusqu’au ${prettyDay(dayKey(s.start + SESSION_DAYS * 864e5))}` : ''}</div>
        </div>
        {avg != null && <div class="cb-avg"><b>{note(avg)}</b><small>/20</small></div>}
      </div>
      <p class="tiny muted" style={{ margin: '6px 0 8px' }}>{n}/{EPREUVES.length} épreuves notées · moyenne avec des coefficients indicatifs (maths et physique 3, français et anglais 2, info 1).</p>
      <EpList eps={eps} live={live} />
      {eps.length > 0 && (
        <details class="cb-details">
          <summary class="small">Détail des épreuves</summary>
          {eps.map((e) => <EpDetail e={e} />)}
        </details>
      )}
      {live && eps.length > 0 && <button class="btn ghost small" style={{ marginTop: 8 }} onClick={close}>Clore ce concours blanc</button>}
    </div>
  );
}

function EpDetail({ e }) {
  const ep = EP[e.ep];
  return (
    <div class="cb-detail">
      <div class="row between" style={{ gap: 8 }}>
        <b class="small"><SubjIco id={ep?.id} size={20} /> {ep?.name}{e.title ? ` · ${e.title}` : ''}</b>
        <span class="row" style={{ gap: 6 }}>
          <span class="chip">{note(e.note)}/20</span>
          <button class="btn icon ghost small" aria-label="Supprimer cette épreuve" onClick={() => { undoable('Épreuve supprimée', () => deleteConcours(e.id)); }}><Icon name="trash" size={14} /></button>
        </span>
      </div>
      <div class="tiny faint">{prettyDay(dayKey(e.ts))}{e.spent ? ` · ${hms(e.spent)} sur ${durLabel(e.dur)}` : ''}{e.manual ? ' · note saisie' : ''}</div>
      {e.items?.length > 0 && (
        <div class="cb-bars">
          {e.items.map((it) => (
            <div class="cb-bar">
              <span class="tiny grow">{it.label}</span>
              <span class="cb-track"><span style={{ width: `${Math.round((100 * it.pts) / (it.max || 1))}%` }} /></span>
              <span class="tiny">{note(it.pts)}/{note(it.max)}{it.sec ? ` · ${hms(it.sec)}` : ''}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SessionView({ id }) {
  const list = useConcours();
  const s = list.find((x) => x.id === id && x.type === 'session');
  if (!s) return <div class="stack"><Back href="#/concours">Concours blanc</Back><div class="card small">Ce concours blanc n’existe plus.</div></div>;
  return (
    <div class="stack">
      <div class="page-head"><div><Back href="#/concours">Concours blanc</Back><h1>Concours blanc n°{s.n}</h1></div></div>
      <SessionCard s={s} eps={episOf(list, s.id)} live={openSession(list)?.id === s.id} />
      <button class="btn ghost small" onClick={() => { askDelete('Supprimer ce concours blanc et ses épreuves ? Les notes ajoutées à l’onglet Notes restent.', () => { episOf(list, s.id).forEach((e) => deleteConcours(e.id)); deleteConcours(s.id); location.hash = '#/concours'; }); }}><Icon name="trash" size={15} /> Supprimer ce concours blanc</button>
    </div>
  );
}

// ------------------------------------------------------------------ préparation

function Setup({ ep }) {
  const s = useStore();
  const [dur, setDur] = useState(() => (DURS[ep.type] ? DURS[ep.type][1]?.[0] || DURS[ep.type][0][0] : 0));
  const chapters = ep.type === 'sci' ? s.library.chapters.filter((c) => c.subjectId === ep.id && c.exercises.some((e) => e.statement)) : [];
  const storeKey = `braise-concours-ch-${ep.id}`;
  const [sel, setSel] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem(storeKey) || '[]')); } catch { return new Set(); } });
  const [theme, setTheme] = useState(() => localStorage.getItem('braise-philo-theme') || 'creation');
  const syn = (s.kv.syntheses || []).filter((x) => !x.deleted && typeof x.note20 === 'number');
  const session = openSession((s.kv.concours || []).filter((x) => !x.deleted));
  const recentSyn = syn.filter((x) => !session || x.ts >= session.start).sort((a, b) => b.ts - a.ts)[0];
  const [manual, setManual] = useState(false);
  const running = readRun();

  const start = async () => {
    if (running && !await ask('Abandonner l’épreuve en cours ? Tu en as déjà commencé une autre : elle sera perdue.', { yes: 'Abandonner', danger: true })) return;
    const n = (DURS[ep.type].find((d) => d[0] === dur) || DURS[ep.type][0])[1];
    let items = [], extra = {};
    if (ep.type === 'sci') {
      try { localStorage.setItem(storeKey, JSON.stringify([...sel])); } catch { /* */ }
      const chosen = chapters.filter((c) => sel.has(c.key));
      const pool = (chosen.length ? chosen : chapters).flatMap((c) => c.exercises).filter((e) => e.statement);
      const strong = pool.filter((e) => e.stars == null || e.stars >= 2);
      const exs = pickExercises(strong.length >= n ? strong : pool, getState().srs, { count: n, today: getState().today });
      if (!exs.length) return;
      const pts = bareme(exs.map((e) => e.stars || 2));
      items = exs.map((e, i) => ({ id: e.id, max: pts[i] }));
    } else if (ep.type === 'itc') {
      const done = new Map((s.kv.itc || []).map((x) => [x.id, x]));
      const chs = ITC_CHAPTERS.filter((c) => c.year === 1 && c.exercises.length);
      const order = [...chs].sort(() => Math.random() - 0.5).slice(0, n);
      while (order.length < n) order.push(chs[order.length % chs.length]);
      const used = new Set();
      const exs = order.map((c) => {
        const free = c.exercises.filter((e) => !used.has(e.id));
        const fresh = free.filter((e) => !done.get(e.id)?.ok);
        const pool = fresh.length ? fresh : free;
        const e = pool[Math.floor(Math.random() * pool.length)];
        used.add(e.id);
        return e;
      });
      const pts = bareme(exs.map(() => 1));
      items = exs.map((e, i) => ({ id: e.id, max: pts[i] }));
      extra = { code: Object.fromEntries(exs.map((e, i) => [i, e.start])) };
    } else if (ep.type === 'philo') {
      try { localStorage.setItem('braise-philo-theme', theme); } catch { /* */ }
      const tried = new Set((s.kv.philo || []).map((a) => a.sujetId));
      const subjects = PHILO_SUBJECTS.filter((x) => x.theme === theme);
      const fresh = subjects.filter((x) => !tried.has(x.id));
      const pool = fresh.length ? fresh : subjects;
      extra = { sujetId: pool[Math.floor(Math.random() * pool.length)].id, notes: '' };
      items = [{ id: 'dissertation', max: 20 }];
    }
    const sess = ensureSession();
    writeRun({ ep: ep.id, session: sess.id, dur, t0: Date.now(), step: 'run', cur: 0, last: Date.now(), times: {}, items, pts: {}, ...extra });
    location.hash = '#/concours/run';
  };

  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/concours">Concours blanc</Back>
          <div class="eyebrow"><SubjIco id={ep.id} size={20} /> Épreuve · coef {ep.coef}</div>
          <h1>{ep.name}</h1>
        </div>
      </div>
      {ep.type === 'sci' && (chapters.length ? (
        <>
          <p class="small muted" style={{ marginTop: -6 }}>Un sujet complet tiré de tes fiches de TD, plutôt des exercices consistants, avec un barème sur 20 selon leur difficulté. Compose sur papier : le corrigé n’apparaît qu’une fois la copie rendue.</p>
          <div class="card">
            <h3>Programme du sujet</h3>
            <p class="tiny faint">Aucun chapitre coché = tous les chapitres.</p>
            <div class="list">
              {chapters.map((c) => (
                <button class="list-item as-btn" onClick={() => setSel((x) => { const n = new Set(x); if (n.has(c.key)) n.delete(c.key); else n.add(c.key); return n; })}>
                  <span class={`checkbox ${sel.has(c.key) ? 'on' : ''}`}>{sel.has(c.key) && <Icon name="check" size={14} stroke={3} />}</span>
                  <div class="grow small" style={{ fontWeight: 800 }}>{c.label}{c.title ? ` · ${c.title}` : ''}</div>
                  <span class="tiny faint">{c.exercises.filter((e) => e.statement).length}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : <div class="card tint small">Aucun exercice importé en {ep.name.toLowerCase()} pour l’instant. <a href="#/library?import=1">Importer une fiche de TD</a></div>)}
      {ep.type === 'itc' && <p class="small muted" style={{ marginTop: -6 }}>Des exercices de Python tirés des chapitres de première année, en priorité ceux que tu n’as pas encore réussis. Comme sur copie, tu peux exécuter ton code mais pas lancer les tests : ils tournent tous à la fin et donnent tes points.</p>}
      {ep.type === 'philo' && (
        <>
          <p class="small muted" style={{ marginTop: -6 }}>Un sujet de dissertation sur le thème, à composer sur papier (ou à l’ordinateur) en temps réel. À la fin : les pistes de corrigé, ta grille, puis ta note (autoévaluée ou celle de ton prof).</p>
          <div class="card">
            <h3>Thème</h3>
            <div class="seg small-seg ph-seg">{PHILO_THEMES.map((t) => <button class={theme === t.id ? 'on' : ''} onClick={() => setTheme(t.id)}>{t.icon} {t.name}</button>)}</div>
          </div>
        </>
      )}
      {ep.type === 'syn' && (
        <>
          <p class="small muted" style={{ marginTop: -6 }}>L’épreuve d’anglais se passe dans l’atelier de synthèse : choisis le format de ton concours (durée et nombre de mots), compose, puis note ta synthèse. Ta note revient ici.</p>
          {recentSyn && (
            <div class="card row" style={{ gap: 10 }}>
              <div class="grow small">Ta synthèse du {prettyDay(dayKey(recentSyn.ts))} : <b>{note(recentSyn.note20)}/20</b></div>
              <button class="btn primary small" onClick={() => { const sess = ensureSession(); saveConcours({ type: 'ep', session: sess.id, ep: 'anglais', ts: Date.now(), date: dayKey(), note: recentSyn.note20, ref: recentSyn.id, title: 'Synthèse de documents', dur: 0 }); toast({ icon: '🇬🇧', title: 'Note ajoutée au concours blanc' }); location.hash = '#/concours'; }}>La compter</button>
            </div>
          )}
          <a class="btn primary big" href="#/synthese"><Icon name="clock" size={18} /> Composer une synthèse</a>
        </>
      )}
      {DURS[ep.type] && (ep.type !== 'sci' || chapters.length > 0) && (
        <>
          <div class="card">
            <h3>Durée</h3>
            <div class="tabs wrap" style={{ marginTop: 6 }}>
              {DURS[ep.type].map(([d, n]) => <button class={`tab ${dur === d ? 'on' : ''}`} onClick={() => setDur(d)}>{durLabel(d)}{ep.type !== 'philo' ? ` · ${n} ex.` : ''}</button>)}
            </div>
            {ep.type === 'philo' && <p class="tiny faint" style={{ margin: '8px 0 0' }}>3 h comme aux Mines-Ponts, 4 h comme à X-ENS, Centrale ou CCINP (avec le résumé en plus).</p>}
          </div>
          <button class="btn primary big" onClick={start}><Icon name="clock" size={18} /> Commencer l’épreuve</button>
          <p class="tiny faint center" style={{ margin: 0 }}>Prévois le temps d’un seul tenant. Tu peux fermer l’appli : le chrono continue et tu reprends où tu en étais.</p>
        </>
      )}
      <button class="btn ghost small" onClick={() => setManual(true)}>Déjà passée ailleurs ? Saisir une note</button>
      {manual && <ManualSheet ep={ep} onClose={() => setManual(false)} />}
    </div>
  );
}

function ManualSheet({ ep, onClose }) {
  const [v, setV] = useState('');
  const [grade, setGrade] = useState(true);
  const val = parseFloat(String(v).replace(',', '.'));
  const ok = Number.isFinite(val) && val >= 0 && val <= 20;
  const save = () => {
    const sess = ensureSession();
    saveConcours({ type: 'ep', session: sess.id, ep: ep.id, ts: Date.now(), date: dayKey(), note: val, manual: true, dur: 0 });
    if (grade) saveGrade({ kind: 'blanc', subject: ep.id, date: dayKey(), title: `Concours blanc · ${ep.name}`, value: val, outOf: 20, coef: 1, chapters: [] });
    toast({ icon: ep.ico, title: 'Note enregistrée', text: `${note(val)}/20 en ${ep.name.toLowerCase()}` });
    onClose();
    location.hash = '#/concours';
  };
  return (
    <Sheet onClose={onClose}>
      <h3 style={{ marginTop: 0 }}><SubjIco id={ep.id} size={26} /> Note de {ep.name.toLowerCase()}</h3>
      <p class="small muted">Pour une épreuve passée sur papier ou au lycée : elle compte dans la moyenne de ton concours blanc.</p>
      <label class="small">Note sur 20<input class="input" inputMode="decimal" value={v} onInput={(e) => setV(e.target.value)} placeholder="12,5" /></label>
      <label class="row small" style={{ gap: 8, margin: '10px 0' }}><input type="checkbox" checked={grade} onChange={(e) => setGrade(e.target.checked)} /> L’ajouter aussi à mes notes</label>
      <button class="btn primary block" disabled={!ok} onClick={save}>Enregistrer</button>
    </Sheet>
  );
}

// ------------------------------------------------------------------ épreuve

function useRun() {
  const [run, set] = useState(readRun);
  const update = (patch) => set((r) => { const n = typeof patch === 'function' ? patch(r) : { ...r, ...patch }; writeRun(n); return n; });
  return [run, update];
}

function Run() {
  const s = useStore();
  const [run, update] = useRun();
  const now = useNow(run?.step === 'run');
  const [hideT, toggleT] = useHideTimer();
  useWakeLock(run?.step === 'run');
  useEffect(() => { document.body.classList.add('session-mode'); return () => document.body.classList.remove('session-mode'); }, []);
  const left = run ? run.dur * 60 - Math.floor((now - run.t0) / 1000) : 0;
  const hand = (auto = false) => update((r) => {
    if (!r || r.step !== 'run') return r;
    const t = Date.now();
    const times = { ...r.times, [r.cur]: (r.times[r.cur] || 0) + Math.max(0, (Math.min(t, r.t0 + r.dur * 60e3) - r.last) / 1000) };
    if (auto) { answer(false); buzz([300, 120, 300]); }
    window.scrollTo({ top: 0 });
    return { ...r, step: 'corr', times, spent: Math.min(r.dur * 60, Math.floor((t - r.t0) / 1000)) };
  });
  useEffect(() => { if (run?.step === 'run' && left <= 0) hand(true); }, [run?.step === 'run' && left <= 0]);
  if (!run) return <div class="stack"><Back href="#/concours">Concours blanc</Back><div class="card small">Aucune épreuve en cours.</div></div>;
  const ep = EP[run.ep];
  const go = (i) => update((r) => { const t = Date.now(); return { ...r, cur: i, last: t, times: { ...r.times, [r.cur]: (r.times[r.cur] || 0) + (t - r.last) / 1000 } }; });
  const quit = (e) => { e.preventDefault(); ask(run.step === 'run' ? 'Abandonner l’épreuve ? Rien ne sera enregistré.' : 'Quitter sans enregistrer la correction ?', { yes: run.step === 'run' ? 'Abandonner' : 'Quitter', no: 'Continuer', danger: true }, () => { if (run.ep === 'info') stopPython(); writeRun(null); location.hash = '#/concours'; }); };
  const exs = ep.type === 'sci' ? (() => { const all = new Map(s.library.chapters.flatMap((c) => c.exercises).map((e) => [e.id, e])); return run.items.map((it) => all.get(it.id)).filter(Boolean); })() : [];
  return (
    <div class="stack">
      <div class="session-top">
        <a class="btn icon ghost" href="#/concours" aria-label="Quitter" onClick={quit}><Icon name="close" /></a>
        <div class="grow small muted"><SubjIco id={ep.id} size={20} /> {ep.name} · {run.step === 'run' ? 'épreuve en cours' : 'correction'}</div>
        {run.step === 'run' && <TimeLabel hide={hideT} onToggle={toggleT} over={left < 600}>{hms(left)}</TimeLabel>}
      </div>
      {run.step === 'run' && run.items.length > 1 && (
        <div class="tabs wrap cb-tabs">
          {run.items.map((it, i) => <button class={`tab ${run.cur === i ? 'on' : ''}`} onClick={() => go(i)}>Ex. {i + 1} <span class="faint">· {note(it.max)} pts</span></button>)}
        </div>
      )}
      {ep.type === 'sci' && (exs.length === run.items.length ? (run.step === 'run' ? <SciRun run={run} exs={exs} /> : <SciCorr run={run} exs={exs} update={update} />) : <div class="card small">Certains exercices de ce sujet ont été supprimés de ta bibliothèque. <button class="btn small outline" onClick={() => { writeRun(null); location.hash = '#/concours'; }}>Abandonner</button></div>)}
      {ep.type === 'itc' && (run.step === 'run' ? <ItcRun run={run} update={update} /> : <ItcCorr run={run} update={update} />)}
      {ep.type === 'philo' && (run.step === 'run' ? <PhiloRun run={run} update={update} /> : <PhiloCorr run={run} update={update} />)}
      {run.step === 'run' && <button class="btn primary big" onClick={() => { ask('Rendre ta copie maintenant ?', { yes: 'Rendre', no: 'Continuer' }, hand); }}><Icon name="check" size={18} /> Rendre ma copie</button>}
    </div>
  );
}

const itcEx = (id) => ITC_CHAPTERS.flatMap((c) => c.exercises).find((e) => e.id === id);

function SciRun({ run, exs }) {
  const s = useStore();
  const ex = exs[run.cur] || exs[0];
  const ch = s.library.chapterMap.get(ex.chapterKey);
  const subject = EP[run.ep].name;
  return (
    <>
      <section class="card sci-block">
        <div class="eyebrow">Exercice {run.cur + 1} / {exs.length} · {note(run.items[run.cur].max)} points{ch?.title ? ` · ${ch.title}` : ''}</div>
        <div class="row" style={{ gap: 10, margin: '4px 0 8px' }}><b>{exName(ex)}</b><Stars n={ex.stars} scale={ex.scale} /></div>
        <Crop part={ex.statement} />
      </section>
      <div class="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
        {run.cur < exs.length - 1 && <span class="tiny faint">Le temps passé sur chaque exercice est compté quand tu changes d’onglet.</span>}
        <button class="btn ghost small" onClick={() => printExam(exs, { dur: run.dur, subject })}><Icon name="print" size={16} /> Imprimer le sujet</button>
      </div>
    </>
  );
}

function PointsPicker({ max, value, onChange }) {
  const steps = [0, 0.25, 0.5, 0.75, 1].map((k) => Math.round(max * k * 2) / 2);
  return (
    <div class="cb-pts">
      <div class="row wrap" style={{ gap: 6 }}>
        {[...new Set(steps)].map((p) => <button class={`btn small ${value === p ? 'toggled' : 'outline'}`} onClick={() => onChange(p)}>{note(p)}</button>)}
        <input class="input cb-pts-in" type="number" min="0" max={max} step="0.5" value={value ?? ''} onInput={(e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) onChange(Math.max(0, Math.min(max, v))); }} aria-label="Points" />
        <span class="small muted">/ {note(max)}</span>
      </div>
    </div>
  );
}

function QuickMistake({ subjectId, chapterKey, exId, label }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState('calcul');
  const [text, setText] = useState('');
  if (!open) return <button class="btn ghost small" onClick={() => setOpen(true)}><Glyph e="📓" /> Noter une erreur</button>;
  return (
    <div class="cb-mk">
      <div class="row wrap" style={{ gap: 6 }}>{MISTAKE_TYPES.map((t) => <button class={`btn small ${type === t.id ? 'toggled' : 'ghost'}`} onClick={() => setType(t.id)}><Glyph e={t.ico} /> {t.label}</button>)}</div>
      <textarea class="input" rows="2" maxLength={400} value={text} onInput={(e) => setText(e.target.value)} placeholder="Ce qui s’est passé, et ce qu’il fallait faire" />
      <div class="row" style={{ gap: 8 }}>
        <button class="btn primary small" disabled={!text.trim()} onClick={() => { addMistake({ subjectId, chapterKey, exId, type, text: `${label} : ${text.trim()}`, src: 'concours' }); toast({ icon: '📓', title: 'Ajoutée au carnet d’erreurs', duration: 1800 }); setText(''); setOpen(false); }}>Ajouter au carnet</button>
        <button class="btn ghost small" onClick={() => setOpen(false)}>Annuler</button>
      </div>
    </div>
  );
}

function SciCorr({ run, exs, update }) {
  const s = useStore();
  const setPts = (i, p) => update((r) => ({ ...r, pts: { ...r.pts, [i]: p } }));
  const fromGemini = async (i, ex) => {
    const c = await db.get('kv', `copycheck:${ex.id}`);
    if (!c || c.note == null || (c.ts || 0) < run.t0) { toast({ icon: '✨', title: 'Pas encore de correction Gemini', text: 'Photographie ta copie ci-dessus, puis « Corriger ma copie avec Gemini ».' }); return; }
    setPts(i, Math.round(((c.note / 20) * run.items[i].max) * 2) / 2);
  };
  return (
    <>
      <div class="card tint small">Temps passé : <b>{hms(run.spent)}</b> sur {durLabel(run.dur)}. Pour chaque exercice, compare ta copie au corrigé (ou fais-la corriger par Gemini), puis donne-toi tes points comme le ferait un correcteur.</div>
      {exs.map((ex, i) => {
        const ch = s.library.chapterMap.get(ex.chapterKey);
        const it = run.items[i];
        return (
          <section class="card sci-block">
            <div class="row between" style={{ gap: 8 }}>
              <div class="eyebrow">Exercice {i + 1} · {note(it.max)} points{run.times[i] ? ` · ${hms(run.times[i])}` : ''}</div>
              {run.pts[i] != null && <span class="chip done">{note(run.pts[i])}/{note(it.max)}</span>}
            </div>
            <div class="row" style={{ gap: 10, margin: '4px 0 8px' }}><b>{exName(ex)}</b>{ch?.title && <span class="tiny faint">{ch.title}</span>}</div>
            <details><summary class="small">Énoncé</summary><Crop part={ex.statement} /></details>
            {ex.correction ? <><div class="part-label" style={{ marginTop: 12 }}><Icon name="key" size={16} /> Correction</div><Crop part={ex.correction} variant="corr" /></> : <div class="row wrap" style={{ gap: 10, marginTop: 10 }}><span class="tiny faint grow">Pas de corrigé importé pour cet exercice.</span><GeminiButton ex={ex} class="small" /></div>}
            <CopyPhotos ex={ex} hasCorrection={!!ex.correction} />
            <div class="row between wrap" style={{ gap: 8, marginTop: 10 }}>
              <b class="small">Tes points</b>
              <button class="btn ghost small" onClick={() => fromGemini(i, ex)}><Glyph e="✨" /> Reprendre la note de Gemini</button>
            </div>
            <PointsPicker max={it.max} value={run.pts[i]} onChange={(p) => setPts(i, p)} />
            <QuickMistake subjectId={ex.subjectId} chapterKey={ex.chapterKey} exId={ex.id} label={`Concours blanc, ex. ${ex.num}`} />
          </section>
        );
      })}
      <Finish run={run} ready={run.items.every((_, i) => run.pts[i] != null)} labels={exs.map((e) => exName(e))}
        onSave={async (total) => {
          for (let i = 0; i < exs.length; i++) await logReview({ exId: exs[i].id, rating: ratingOf(run.pts[i], run.items[i].max), usedHint: false, usedCorrection: false, durationSec: run.times[i] || run.spent / exs.length, via: 'exam' });
          const weak = exs.filter((e, i) => run.pts[i] / run.items[i].max < 0.5).map((e) => e.chapterKey);
          return { chapters: [...new Set(weak.length || total >= 10 ? weak : exs.map((e) => e.chapterKey))] };
        }} />
    </>
  );
}

function ItcRun({ run, update }) {
  const ex = itcEx(run.items[run.cur]?.id);
  const [out, setOut] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { bootPython().catch(() => {}); }, []);
  useEffect(() => setOut(null), [run.cur]);
  if (!ex) return null;
  const code = run.code?.[run.cur] ?? ex.start;
  const exec = async () => {
    setBusy(true); setOut(null);
    try { const r = await runPython(code, 10); setOut({ text: r.stdout, err: r.res.error }); }
    catch (e) { setOut({ err: e?.stopped ? 'Programme arrêté.' : String(e?.message || e) }); }
    finally { setBusy(false); }
  };
  return (
    <>
      <div class="card">
        <div class="eyebrow">Exercice {run.cur + 1} / {run.items.length} · {note(run.items[run.cur].max)} points</div>
        <b>{ex.title}</b>
        <Md text={ex.stmt} tag="p" />
        {(ex.forbid?.length > 0 || ex.rec) && <p class="tiny muted" style={{ margin: 0 }}>{ex.rec && <>Fonction <code class="itc-code">{ex.rec}</code> récursive exigée. </>}{ex.forbid?.length > 0 && <>Interdit : {ex.forbid.join(', ')}.</>}</p>}
      </div>
      <CodeEditor value={code} onInput={(v) => update((r) => ({ ...r, code: { ...r.code, [r.cur]: v } }))} onRun={exec} />
      <div class="row" style={{ gap: 8 }}>
        {busy ? <button class="btn outline" onClick={() => { stopPython(); setBusy(false); }}><Icon name="stop" size={16} /> Arrêter</button> : <button class="btn outline" onClick={exec}><Icon name="play" size={15} fill stroke={0} /> Exécuter</button>}
        <span class="tiny faint grow">Les tests tournent à la fin de l’épreuve.</span>
      </div>
      {out && (out.text || out.err ? <Console text={out.text} err={out.err} /> : <p class="tiny muted">Rien d’affiché : ajoute un print(…) pour voir un résultat.</p>)}
    </>
  );
}

function ItcCorr({ run, update }) {
  const [busy, setBusy] = useState(!run.results);
  useEffect(() => {
    if (run.results) return;
    let on = true;
    (async () => {
      const results = {}, pts = {};
      try { await bootPython(); } catch { /* chaque test le dira */ }
      for (let i = 0; i < run.items.length; i++) {
        const ex = itcEx(run.items[i].id);
        const code = run.code?.[i] ?? ex.start;
        let r;
        if (!code.trim() || code.trim() === ex.start.trim()) r = { ok: 0, n: ex.cases.length, blank: true };
        else try {
          const d = (await testPython({ code, cases: ex.cases, forbid: ex.forbid || [], rec: ex.rec || '' }, 10)).res;
          r = { ok: d.error ? 0 : d.cases.filter((c) => c.ok).length, n: d.cases.length, error: d.error || null, forbidden: d.forbidden || [], norec: !!d.norec };
        } catch (e) { r = { ok: 0, n: ex.cases.length, error: e?.stopped ? 'Programme arrêté (trop long ?).' : String(e?.message || e) }; }
        const penal = r.forbidden?.length || r.norec ? 0.5 : 1;
        results[i] = r;
        pts[i] = Math.round(((run.items[i].max * r.ok) / (r.n || 1)) * penal * 2) / 2;
      }
      if (on) { update((x) => ({ ...x, results, pts })); setBusy(false); }
    })();
    return () => { on = false; };
  }, []);
  if (busy) return <div class="card row small" style={{ gap: 10 }}><span class="spinner" /> Correction automatique : les tests tournent sur ton code…</div>;
  const labels = run.items.map((it) => itcEx(it.id)?.title || it.id);
  return (
    <>
      <div class="card tint small">Temps passé : <b>{hms(run.spent)}</b> sur {durLabel(run.dur)}. Tes points viennent des tests (moitié des points si une consigne n’est pas respectée). Tu peux les ajuster si un test échoue pour un détail.</div>
      {run.items.map((it, i) => {
        const ex = itcEx(it.id);
        const r = run.results[i];
        return (
          <section class="card">
            <div class="row between" style={{ gap: 8 }}>
              <div class="eyebrow">Exercice {i + 1} · {ex.title}</div>
              <span class={`chip ${!r.error && !r.blank && r.n > 0 && r.ok === r.n && !r.forbidden?.length && !r.norec ? 'done' : ''}`}>{note(run.pts[i])}/{note(it.max)}</span>
            </div>
            <p class="small" style={{ margin: '6px 0' }}>{r.blank ? <>Pas traité : le code de départ n’a pas été modifié.</> : r.error ? <>Ton programme ne se lance pas : <code class="itc-code">{String(r.error).split('\n').slice(-1)[0]}</code></> : <>Tests réussis : {r.ok}/{r.n}</>}</p>
            {r.forbidden?.length > 0 && <p class="warn small">Tu utilises {r.forbidden.map((f) => `« ${f} »`).join(', ')}, interdit dans cet exercice.</p>}
            {r.norec && <p class="warn small">La fonction <code class="itc-code">{ex.rec}</code> devait être récursive.</p>}
            <details><summary class="small">Ton code et un corrigé</summary><pre class="itc-sol">{run.code?.[i] ?? ex.start}</pre><div class="tiny faint">Un corrigé possible :</div><pre class="itc-sol">{ex.sol}</pre></details>
            <PointsPicker max={it.max} value={run.pts[i]} onChange={(p) => update((x) => ({ ...x, pts: { ...x.pts, [i]: p } }))} />
          </section>
        );
      })}
      <Finish run={run} ready labels={labels}
        onSave={async () => {
          run.items.forEach((it, i) => { const r = run.results[i]; if (r.ok === r.n && !r.error) saveItc(it.id, { ok: true, code: run.code?.[i] }); });
          return { chapters: [] };
        }} />
    </>
  );
}

const PHILO_GRID = [
  ['intro', 'Introduction complète : sujet cité, termes analysés, problématique, œuvres, plan annoncé'],
  ['probl', 'Une vraie problématique, reprise dans la conclusion'],
  ['oeuvres', 'Les trois œuvres confrontées dans chaque partie'],
  ['exemples', 'Des exemples précis (épisodes, citations brèves commentées)'],
  ['progression', 'Un plan qui progresse, avec des transitions'],
  ['langue', 'Une langue correcte et relue'],
];

function PhiloRun({ run, update }) {
  const sj = PHILO_SUBJECTS.find((x) => x.id === run.sujetId);
  return (
    <>
      <div class="card ph-sujet">
        <div class="eyebrow">Sujet · {durLabel(run.dur)}</div>
        <p style={{ fontSize: '1.08em', fontWeight: 700, margin: '6px 0 0' }}>{sj?.sujet}</p>
      </div>
      <div class="card">
        <b class="small">Brouillon (facultatif)</b>
        <p class="tiny faint" style={{ margin: '2px 0 6px' }}>Rédige ta copie sur papier comme le jour J ; note ici ton analyse ou ton plan si tu veux les garder.</p>
        <textarea class="input" rows="10" maxLength={8000} value={run.notes || ''} onInput={(e) => update({ notes: e.target.value })} placeholder="Mots du sujet, problématique, plan…" />
      </div>
    </>
  );
}

function PhiloCorr({ run, update }) {
  const sj = PHILO_SUBJECTS.find((x) => x.id === run.sujetId);
  const grid = run.grid || {};
  const [v, setV] = useState(run.pts[0] != null ? String(run.pts[0]).replace('.', ',') : '');
  const set = (txt) => { setV(txt); const n = parseFloat(String(txt).replace(',', '.')); update((r) => ({ ...r, pts: Number.isFinite(n) && n >= 0 && n <= 20 ? { 0: n } : {} })); };
  return (
    <>
      <div class="card tint small">Temps passé : <b>{hms(run.spent)}</b> sur {durLabel(run.dur)}. Relis ta copie avec les pistes ci-dessous et la grille, puis note-la (ou attends la note de ton prof et saisis-la).</div>
      <div class="card"><div class="eyebrow">Sujet</div><p class="small" style={{ margin: '4px 0 0' }}><b>{sj?.sujet}</b></p></div>
      {run.notes && <details class="card"><summary class="small">Ton brouillon</summary><p class="small" style={{ whiteSpace: 'pre-wrap' }}>{run.notes}</p></details>}
      {sj && <ModelAnswer s={sj} />}
      <div class="card">
        <h3 style={{ marginTop: 0 }}>Ta grille</h3>
        <div class="list">
          {PHILO_GRID.map(([k, l]) => (
            <button class="list-item as-btn" onClick={() => update((r) => ({ ...r, grid: { ...r.grid, [k]: !grid[k] } }))}>
              <span class={`checkbox ${grid[k] ? 'on' : ''}`}>{grid[k] && <Icon name="check" size={14} stroke={3} />}</span>
              <span class="small grow">{l}</span>
            </button>
          ))}
        </div>
        <p class="tiny faint" style={{ margin: '8px 0 0' }}>Repère : {Object.values(grid).filter(Boolean).length}/{PHILO_GRID.length} critères ≈ {note(4 + (Object.values(grid).filter(Boolean).length * 12) / PHILO_GRID.length)}/20 si la langue et le fond suivent.</p>
      </div>
      <div class="card">
        <label class="small"><b>Ta note sur 20</b><input class="input" inputMode="decimal" value={v} onInput={(e) => set(e.target.value)} placeholder="ex. 11,5" /></label>
      </div>
      <Finish run={run} ready={run.pts[0] != null} labels={['Dissertation']} title={sj ? sj.sujet.slice(0, 70) + (sj.sujet.length > 70 ? '…' : '') : ''} onSave={async () => ({ chapters: [] })} />
    </>
  );
}

function Finish({ run, ready, labels, title, onSave }) {
  const ep = EP[run.ep];
  const [grade, setGrade] = useState(true);
  const [busy, setBusy] = useState(false);
  const total = run.items.reduce((a, it, i) => a + (run.pts[i] || 0), 0);
  const save = async () => {
    setBusy(true);
    try {
      const extra = await onSave(total);
      const items = run.items.map((it, i) => ({ id: it.id, label: `Ex. ${i + 1} · ${labels[i] || ''}`.slice(0, 80), max: it.max, pts: run.pts[i] || 0, sec: Math.round(run.times?.[i] || 0) }));
      saveConcours({ type: 'ep', session: run.session, ep: run.ep, ts: Date.now(), date: dayKey(), note: total, dur: run.dur, spent: run.spent, items: run.ep === 'francais' ? [] : items, title: title || '', sujetId: run.sujetId });
      if (grade) saveGrade({ kind: 'blanc', subject: run.ep, date: dayKey(), title: `Concours blanc · ${ep.name}`, value: total, outOf: 20, coef: 1, chapters: extra?.chapters || [] });
      writeRun(null);
      toast({ icon: '🏁', title: `${ep.name} : ${note(total)}/20`, text: grade && total < 10 && run.ep !== 'info' && run.ep !== 'francais' ? 'Les chapitres ratés remontent dans ta séance du jour pendant 3 semaines.' : 'Épreuve ajoutée à ton concours blanc.', duration: 5000 });
      location.hash = '#/concours';
    } catch (e) {
      console.error(e);
      toast({ icon: '⚠️', title: 'Enregistrement impossible', text: String(e?.message || e) });
      setBusy(false);
    }
  };
  return (
    <div class="card cb-finish">
      <div class="row between" style={{ gap: 10 }}>
        <b>Total</b>
        <div class="cb-avg"><b>{note(total)}</b><small>/20</small></div>
      </div>
      <label class="row small" style={{ gap: 8, margin: '8px 0' }}><input type="checkbox" checked={grade} onChange={(e) => setGrade(e.target.checked)} /> L’ajouter à mes notes{run.ep === 'maths' || run.ep === 'physique' ? ' (sous 10, les chapitres ratés passent en rattrapage)' : ''}</label>
      <button class="btn primary big block" disabled={!ready || busy} onClick={save}>{busy ? 'Enregistrement…' : ready ? 'Enregistrer l’épreuve' : 'Note chaque exercice pour terminer'}</button>
    </div>
  );
}
