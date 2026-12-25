// Épreuve chronométrée : exercices tirés au hasard dans les chapitres choisis,
// temps limité, ni indication ni corrigé avant d'avoir rendu sa copie.
import { answer, ask } from '../lib/ask.js';
import { useEffect, useState } from 'preact/hooks';
import { exName } from '../lib/library.js';
import { useStore, getState, logReview, saveColle } from '../lib/store.js';
import { pickExercises } from '../lib/sciColle.js';
import { RATINGS } from '../lib/srs.js';
import { dayKey } from '../lib/dates.js';
import { Icon, Back } from '../components/Icon.jsx';
import { GeminiButton } from '../components/Gemini.jsx';
import { Crop } from '../components/Crop.jsx';
import { Stars } from '../components/Stars.jsx';
import { Confetti } from '../components/Toasts.jsx';
import { useNow, useWakeLock, useHideTimer, TimeLabel, buzz } from './Colle.jsx';
import { fmt, subjLabel } from './English.jsx';
import { printExam } from '../components/PrintDocs.jsx';

const DURATIONS = [20, 30, 45, 60, 90];

export function Exam({ query }) {
  const s = useStore();
  const subjects = [...new Set(s.library.chapters.filter((c) => c.exercises.some((e) => e.statement)).map((c) => c.subjectId))];
  const [subject, setSubject] = useState(() => query.get('subject') || subjects[0] || 'maths');
  const chapters = s.library.chapters.filter((c) => c.subjectId === subject && c.exercises.some((e) => e.statement));
  const storeKey = `braise-exam-${subject}`;
  const [sel, setSel] = useState(() => new Set(JSON.parse(localStorage.getItem(storeKey) || '[]')));
  const [dur, setDur] = useState(() => Number(localStorage.getItem('braise-exam-dur')) || 30);
  const [count, setCount] = useState(() => Number(localStorage.getItem('braise-exam-n')) || 1);
  const [exs, setExs] = useState([]);
  const [step, setStep] = useState('setup');
  const [t0, setT0] = useState(0);
  const [spent, setSpent] = useState(0);
  const [rates, setRates] = useState({});
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const now = useNow(step === 'run');
  const [hideT, toggleT] = useHideTimer();
  useWakeLock(step === 'run');
  useEffect(() => { document.body.classList.add('session-mode'); return () => document.body.classList.remove('session-mode'); }, []);
  useEffect(() => { setSel(new Set(JSON.parse(localStorage.getItem(`braise-exam-${subject}`) || '[]'))); }, [subject]);

  const chosen = chapters.filter((c) => sel.has(c.key));
  const pool = (chosen.length ? chosen : chapters).flatMap((c) => c.exercises);
  const left = dur * 60 - Math.floor((now - t0) / 1000);
  const back = `#/colles?s=${subject === 'maths' ? 'maths' : 'physique'}`;

  const hand = (auto = false) => {
    setSpent(Math.min(dur * 60, Math.floor((Date.now() - t0) / 1000)));
    setStep('corr');
    if (auto) { answer(false); buzz([300, 120, 300]); }
    window.scrollTo({ top: 0 });
  };
  useEffect(() => { if (step === 'run' && left <= 0) hand(true); }, [step === 'run' && left <= 0]);

  const start = () => {
    localStorage.setItem(storeKey, JSON.stringify([...sel]));
    localStorage.setItem('braise-exam-dur', String(dur));
    localStorage.setItem('braise-exam-n', String(count));
    // en épreuve, on vise plutôt les exercices consistants
    const strong = pool.filter((e) => e.statement && (e.stars == null || e.stars >= 2));
    setExs(pickExercises(strong.length >= count ? strong : pool, getState().srs, { count, today: getState().today }));
    setT0(Date.now());
    setStep('run');
  };

  const printSubject = (withCorr) => {
    const strong = pool.filter((e) => e.statement && (e.stars == null || e.stars >= 2));
    const picked = pickExercises(strong.length >= count ? strong : pool.filter((e) => e.statement), getState().srs, { count, today: getState().today });
    printExam(picked, { dur, subject: subjLabel(subject, s), withCorr });
  };

  const save = async () => {
    setBusy(true);
    for (let i = 0; i < exs.length; i++) {
      if (rates[i] != null) await logReview({ exId: exs[i].id, rating: rates[i], usedHint: false, usedCorrection: false, durationSec: spent / exs.length, via: 'exam' });
    }
    saveColle({
      kind: 'exam', subject, date: dayKey(), title: `Épreuve de ${dur} min · ${exs.length} exercice${exs.length > 1 ? 's' : ''}`,
      exercises: exs.map((e, i) => ({ id: e.id, label: `Exercice ${e.num}${e.title ? ` · ${e.title}` : ''}`, rating: rates[i] ?? null })),
      durations: { total: spent, limit: dur * 60 },
    });
    setBusy(false);
    setDone(true);
    window.scrollTo({ top: 0 });
  };

  if (done) {
    const ok = exs.filter((_, i) => rates[i] >= 2).length;
    return (
      <div class="celebrate">
        <Confetti />
        <h1>Copie rendue !</h1>
        <p class="muted">{ok}/{exs.length} réussi{ok > 1 ? 's' : ''} · {fmt(spent)} sur {dur} min · +10 HX</p>
        <div class="stack" style={{ maxWidth: 360, margin: '18px auto 0' }}>
          <button class="btn primary big" onClick={() => { setDone(false); setStep('setup'); setRates({}); }}>Une autre épreuve</button>
          <a class="btn outline" href={back}>Retour aux colles</a>
        </div>
      </div>
    );
  }

  if (step === 'setup') {
    const toggle = (k) => setSel((x) => { const n = new Set(x); if (n.has(k)) n.delete(k); else n.add(k); return n; });
    return (
      <div class="stack">
        <div>
          <Back href={back}>Retour</Back>
          <h1>Épreuve chronométrée</h1>
          <p class="small muted">Comme en DS : tu as un temps limité, pas d’indication, et le corrigé n’apparaît qu’une fois la copie rendue.</p>
        </div>
        {subjects.length > 1 && <div class="tabs">{subjects.map((id) => <button class={`tab ${subject === id ? 'on' : ''}`} onClick={() => setSubject(id)}>{subjLabel(id, s)}</button>)}</div>}
        {chapters.length ? (
          <>
            <div class="card">
              <h3>Chapitres</h3>
              <p class="tiny faint">Aucun coché = tous les chapitres.</p>
              <div class="list">
                {chapters.map((c) => (
                  <button class="list-item as-btn" onClick={() => toggle(c.key)}>
                    <span class={`checkbox ${sel.has(c.key) ? 'on' : ''}`}>{sel.has(c.key) && <Icon name="check" size={14} stroke={3} />}</span>
                    <div class="grow small" style={{ fontWeight: 800 }}>{c.label}{c.title ? ` · ${c.title}` : ''}</div>
                    <span class="tiny faint">{c.exercises.filter((e) => e.statement).length}</span>
                  </button>
                ))}
              </div>
            </div>
            <div class="card">
              <h3>Durée</h3>
              <div class="tabs wrap" style={{ marginTop: 6 }}>{DURATIONS.map((d) => <button class={`tab ${dur === d ? 'on' : ''}`} onClick={() => setDur(d)}>{d} min</button>)}</div>
              <h3 style={{ marginTop: 10 }}>Nombre d’exercices</h3>
              <div class="tabs wrap" style={{ marginTop: 6 }}>{[1, 2, 3].map((n) => <button class={`tab ${count === n ? 'on' : ''}`} onClick={() => setCount(n)}>{n}</button>)}</div>
            </div>
            <button class="btn primary big" disabled={!pool.some((e) => e.statement)} onClick={start}><Icon name="clock" size={18} /> Commencer l’épreuve</button>
            <div class="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
              <button class="btn ghost small" disabled={!pool.some((e) => e.statement)} onClick={() => printSubject(false)}><Icon name="print" size={16} /> Imprimer un sujet</button>
              <button class="btn ghost small" disabled={!pool.some((e) => e.statement)} onClick={() => printSubject(true)}><Icon name="print" size={16} /> Sujet + corrigé</button>
            </div>
            <p class="tiny faint center" style={{ margin: 0 }}>Pour composer sur papier, en conditions réelles (format A4).</p>
          </>
        ) : <div class="card tint small">Aucun exercice importé pour cette matière. <a href="#/library?import=1">Importer une fiche de TD</a></div>}
      </div>
    );
  }

  return (
    <div class="stack">
      <div class="session-top">
        <a class="btn icon ghost" href={back} aria-label="Abandonner" onClick={(e) => { if (step === 'run') { e.preventDefault(); ask('Abandonner l’épreuve ? Rien ne sera enregistré.', { yes: 'Abandonner', no: 'Continuer', danger: true }, () => { location.hash = back; }); } }}><Icon name="close" /></a>
        <div class="grow small muted">{step === 'run' ? 'Épreuve en cours' : 'Correction'}</div>
        {step === 'run' && <TimeLabel hide={hideT} onToggle={toggleT} over={left < 300}>{fmt(Math.max(0, left))}</TimeLabel>}
      </div>
      {step === 'corr' && <div class="card tint small">Temps passé : <b>{fmt(spent)}</b> sur {dur} min. Compare avec le corrigé, puis évalue chaque exercice.</div>}
      {exs.map((ex, i) => {
        const ch = s.library.chapterMap.get(ex.chapterKey);
        return (
          <section class="card sci-block">
            <div class="eyebrow">Exercice {i + 1} / {exs.length} · {ch?.label}{ch?.title ? ` · ${ch.title}` : ''}</div>
            <div class="row" style={{ gap: 10, margin: '4px 0 8px' }}><b>{exName(ex)}</b><Stars n={ex.stars} scale={ex.scale} /></div>
            <Crop part={ex.statement} />
            {step === 'corr' && (
              <>
                {ex.correction ? <><div class="part-label" style={{ marginTop: 12 }}><Icon name="key" size={16} /> Correction</div><Crop part={ex.correction} variant="corr" /></> : <div class="row wrap" style={{ gap: 10, marginTop: 10 }}><span class="tiny faint grow">Pas de corrigé importé pour cet exercice.</span><GeminiButton ex={ex} class="small" /></div>}
                <div class="rate-grid" style={{ marginTop: 10 }}>
                  {RATINGS.map((r) => <button class={`rate ${r.tone} ${rates[i] === r.v ? 'picked' : ''}`} onClick={() => setRates((x) => ({ ...x, [i]: r.v }))}>{r.label}</button>)}
                </div>
              </>
            )}
          </section>
        );
      })}
      {step === 'run'
        ? <button class="btn primary big" onClick={() => { ask('Rendre ta copie maintenant ?', { yes: 'Rendre', no: 'Continuer' }, hand); }}><Icon name="check" size={18} /> Rendre ma copie</button>
        : <button class="btn primary big" disabled={busy || exs.some((_, i) => rates[i] == null)} onClick={save}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>}
    </div>
  );
}
