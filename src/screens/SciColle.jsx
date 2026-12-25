// Simulation d'une colle de sciences : question de cours (démonstration ou
// encadré du cours) puis exercices, chronométrée, et auto-évaluation à la fin.
import { useEffect, useState } from 'preact/hooks';
import { exName } from '../lib/library.js';
import { useStore, getState, programmeById, programmeChapters, programmes, saveColle, saveColleAudio, logReview, logCard } from '../lib/store.js';
import { pickDemo, pickExercises, pickBank, pickCourseCard, demoHistory } from '../lib/sciColle.js';
import { RATINGS } from '../lib/srs.js';
import { dayKey } from '../lib/dates.js';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { MathText } from '../components/MathText.jsx';
import { GeminiButton } from '../components/Gemini.jsx';
import { CourseBack } from '../components/CourseBack.jsx';
import { useCourseMask, MaskedCrop } from '../components/MaskedCourse.jsx';
import { Crop } from '../components/Crop.jsx';
import { Stars } from '../components/Stars.jsx';
import { Confetti } from '../components/Toasts.jsx';
import { Flame } from '../components/Flame.jsx';
import { DemoStatement } from './Colles.jsx';
import { progName } from '../lib/labels.js';
import { useNow, useWakeLock, useHideTimer, TimeLabel, buzz, useRecorder } from './Colle.jsx';
import { fmt, subjLabel } from './English.jsx';
import { cardTitle } from './Cards.jsx';
import { courseQuestion, courseEyebrow, matchTopics, bankProgramme } from '../lib/courseQuestion.js';

/** Début d'un énoncé (≤ 110 caractères) sans couper une formule $…$. */
function shortMath(t) {
  if (t.length <= 110) return t;
  let cut = t.slice(0, 110);
  if ((cut.match(/\$/g) || []).length % 2) cut = cut.slice(0, cut.lastIndexOf('$'));
  return cut.replace(/\s+\S*$/, '') + '…';
}

const DEMO_RATES = [
  { v: 0, label: 'Pas sue', tone: 'rose' },
  { v: 1, label: 'Hésitante', tone: 'lilac' },
  { v: 2, label: 'Sue', tone: 'mint' },
];

/** Compose la colle à partir des paramètres de l'adresse. */
function compose(query, prev = null, reroll = null) {
  const s = getState();
  const progId = query.get('prog');
  const prog = progId ? programmeById(progId) : null;
  const subject = prog?.subject || query.get('subject') || 'maths';
  const chKeys = prog ? programmeChapters(prog) : (query.get('ch') || '').split(',').filter(Boolean);
  const count = Number(query.get('n')) || 2;
  const hist = demoHistory(s.kv.colles);
  const exs = chKeys.flatMap((k) => s.library.chapterMap.get(k)?.exercises || []);
  const out = { ...(prev || {}), subject, prog, chKeys, count };
  if (!prev || reroll === 'question') {
    // question de cours : démonstration d'un programme, sinon encadré du cours
    let qProg = prog;
    if (!qProg) {
      const linked = programmes(subject).filter((p) => p.demos.length && programmeChapters(p).some((k) => chKeys.includes(k)));
      qProg = linked[0] || null;
    }
    // pas de démonstrations au programme : vraies questions de cours de la banque (physique-chimie)
    if (!qProg?.demos.length && subject !== 'maths') {
      const chapters = chKeys.map((k) => s.library.chapterMap.get(k)).filter(Boolean);
      const set = new Set(chKeys);
      const chCards = [...s.cards.values()].filter((x) => set.has(x.chapterKey));
      qProg = bankProgramme(matchTopics({ chapters, cards: chCards, prog, subject }), subject) || qProg;
    }
    out.demo = qProg?.demos.length ? { prog: qProg, demo: pickDemo(qProg, hist, { exclude: prev?.demo ? [prev.demo.demo.id] : [] }) } : null;
    out.card = !out.demo ? pickCourseCard(s.cards, chKeys, s.cardSrs, { exclude: prev?.card ? [prev.card.id] : [] }) : null;
  }
  if (!prev || typeof reroll === 'number') {
    if (exs.some((e) => e.statement)) {
      if (typeof reroll === 'number') {
        const [fresh] = pickExercises(exs, s.srs, { count: 1, exclude: prev.exercises.map((e) => e.id), today: s.today });
        out.exercises = fresh ? prev.exercises.map((e, i) => (i === reroll ? fresh : e)) : prev.exercises;
      } else out.exercises = pickExercises(exs, s.srs, { count, today: s.today });
      out.bank = [];
    } else {
      out.exercises = [];
      if (typeof reroll === 'number') {
        const [fresh] = pickBank(prog, { count: 1, exclude: prev.bank.map((b) => b.id) });
        out.bank = fresh ? prev.bank.map((b, i) => (i === reroll ? fresh : b)) : prev.bank;
      } else out.bank = pickBank(prog, { count });
    }
  }
  return out;
}

function ExBlock({ ex, n, onHint, onCorr, used, onReroll, locked }) {
  const chapter = useStore((s) => s.library.chapterMap.get(ex.chapterKey));
  return (
    <section class="card sci-block">
      <div class="row between" style={{ gap: 8 }}>
        <div class="eyebrow">Exercice {n} · {chapter?.label}{chapter?.title ? ` · ${chapter.title}` : ''}</div>
        {onReroll && !locked && <button class="btn ghost small" onClick={onReroll} title="Un autre exercice"><Icon name="shuffle" size={15} /></button>}
      </div>
      <div class="row" style={{ gap: 10, margin: '4px 0 8px' }}><b>{exName(ex)}</b><Stars n={ex.stars} scale={ex.scale} /></div>
      {ex.statement ? <Crop part={ex.statement} /> : null}
      <div class="reveal-row">
        <button class={`btn ${used.hint ? 'toggled' : ''}`} disabled={!ex.hint} onClick={onHint}><Icon name="bulb" size={17} /> {ex.hint ? 'Indication' : 'Pas d’indication'}</button>
        {ex.correction || !ex.statement
          ? <button class={`btn ${used.corr ? 'toggled' : ''}`} disabled={!ex.correction} onClick={onCorr}><Icon name="key" size={17} /> {ex.correction ? 'Correction' : 'Pas de corrigé'}</button>
          : <GeminiButton ex={ex} label="Corrigé par Gemini" onOpen={() => !used.corr && onCorr()} />}
      </div>
      {used.hint && ex.hint && <Crop part={ex.hint} variant="hint" />}
      {used.corr && ex.correction && <Crop part={ex.correction} variant="corr" />}
    </section>
  );
}

function BankBlock({ b, n, used, onHint, onCorr, onReroll }) {
  return (
    <section class="card sci-block">
      <div class="row between"><div class="eyebrow">Exercice {n} · exercice type</div>{onReroll && <button class="btn ghost small" onClick={onReroll} title="Un autre exercice"><Icon name="shuffle" size={15} /></button>}</div>
      <MathText text={b.statement} class="demo-st" />
      <div class="reveal-row">
        <button class={`btn ${used.hint ? 'toggled' : ''}`} onClick={onHint}><Icon name="bulb" size={17} /> Indication</button>
        <button class={`btn ${used.corr ? 'toggled' : ''}`} onClick={onCorr}><Icon name="key" size={17} /> Réponse</button>
      </div>
      {used.hint && <div class="paper hint pad"><MathText text={b.hint} /></div>}
      {used.corr && <div class="paper corr pad"><MathText text={b.answer} /></div>}
    </section>
  );
}

function QuestionBlock({ c, proof, setProof, onReroll, locked }) {
  if (c.demo) {
    const { prog, demo } = c.demo;
    return (
      <section class="card sci-block q-block">
        <div class="row between"><div class="eyebrow">Question de cours · {prog.virtual ? demo.topic : progName(prog)}</div>{!locked && <button class="btn ghost small" onClick={onReroll} title={prog.virtual ? 'Une autre question' : 'Une autre démonstration'}><Icon name="shuffle" size={15} /></button>}</div>
        {prog.virtual
          ? <div class="flash-q" style={{ fontSize: 'var(--fs-lg)', margin: '8px 0 2px', lineHeight: 1.4 }}><MathText text={demo.statement} /></div>
          : <div style={{ marginTop: 6 }}><DemoStatement prog={prog} demo={demo} /></div>}
        {demo.answer && (proof
          ? <div class="card tint" style={{ marginTop: 12 }}><div class="eyebrow">Réponse attendue</div><div style={{ marginTop: 6 }}><MathText text={demo.answer} /></div></div>
          : <button class="btn outline small" style={{ marginTop: 10 }} onClick={() => setProof(true)}><Icon name="key" size={15} /> Réponse attendue (après avoir répondu)</button>)}
        {demo.proof?.length > 0 && (proof
          ? <div class="card tint proof" style={{ marginTop: 12 }}><div class="eyebrow">Plan de la preuve</div><ol>{demo.proof.map((p) => <li><MathText text={p} /></li>)}</ol></div>
          : <button class="btn outline small" style={{ marginTop: 10 }} onClick={() => setProof(true)}><Icon name="key" size={15} /> Plan de la preuve (après l’avoir faite)</button>)}
      </section>
    );
  }
  if (c.card) return <CourseCardBlock card={c.card} locked={locked} onReroll={onReroll} proof={proof} setProof={setProof} />;
  return null;
}

/** Question de cours tirée d'un encadré : à trous sur le PDF si possible, sinon question écrite. */
function CourseCardBlock({ card, locked, onReroll, proof, setProof }) {
  const { mask, pending } = useCourseMask(card);
  const cq = courseQuestion(card);
  return (
    <section class="card sci-block q-block">
      <div class="row between"><div class="eyebrow">Question de cours · {courseEyebrow(card) || 'encadré du cours'}</div>{!locked && <button class="btn ghost small" onClick={onReroll} title="Une autre question"><Icon name="shuffle" size={15} /></button>}</div>
      {pending ? <div class="skeleton" style={{ height: 100, marginTop: 8 }} /> : mask ? (
        <div class="masked-front" style={{ marginTop: 6 }}>
          <div class="mask-prompt">{proof ? 'Les caches sont levés : compare' : mask.prompt}</div>
          <MaskedCrop card={card} mask={mask} revealed={proof} />
        </div>
      ) : (
        <>
          <div class="flash-q" style={{ fontSize: 'var(--fs-lg)', margin: '8px 0 2px', lineHeight: 1.4 }}><MathText text={cq.q} /></div>
          {cq.hint && <div class="small muted">{cq.hint}</div>}
        </>
      )}
      <div class="tiny faint" style={{ marginTop: 4 }}>Réponds à voix haute, comme au tableau.</div>
      {proof
        ? (mask ? null : <div style={{ marginTop: 10 }}>{card.auto ? <CourseBack card={card} /> : <div class="paper pad"><MathText text={card.back || ''} /></div>}</div>)
        : <button class="btn outline small" style={{ marginTop: 10 }} onClick={() => setProof(true)}><Icon name="key" size={15} /> Voir la réponse</button>}
    </section>
  );
}

export function SciColle({ query }) {
  const s = useStore();
  const [c, setC] = useState(() => compose(query));
  const [step, setStep] = useState('ready');
  const [t0, setT0] = useState(0);
  const [total, setTotal] = useState(0);
  const [proof, setProof] = useState(false);
  const [used, setUsed] = useState({});
  const [demoRes, setDemoRes] = useState(null);
  const [rates, setRates] = useState({});
  const [note, setNote] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(null);
  const [record, setRecord] = useState(() => localStorage.getItem('braise-sci-rec') === '1');
  const rec = useRecorder();
  const now = useNow(step === 'run');
  const [hideT, toggleT] = useHideTimer();
  useWakeLock(step === 'run');
  useEffect(() => { document.body.classList.add('session-mode'); return () => document.body.classList.remove('session-mode'); }, []);
  const target = (s.kv.settings.colleMin || 20) * 60;
  const el = step === 'run' ? Math.floor((now - t0) / 1000) : total;
  useEffect(() => { if (step === 'run' && el === target) buzz(); }, [el >= target]);

  const subject = c.subject;
  const back = c.prog ? `#/prog/${encodeURIComponent(c.prog.id)}` : `#/colles?s=${subject === 'maths' ? 'maths' : 'physique'}`;
  const items = [...c.exercises.map((ex) => ({ ex })), ...c.bank.map((b) => ({ b }))];
  const title = c.prog ? `${progName(c.prog)} · ${c.prog.title}` : `Colle de ${subjLabel(subject, s).toLowerCase()} · ${c.chKeys.map((k) => s.library.chapterMap.get(k)?.short || k.split(':')[1]).join(', ')}`;
  const toggle = (k, f) => setUsed((u) => ({ ...u, [k]: { ...(u[k] || {}), [f]: !u[k]?.[f] } }));
  const hasQ = !!(c.demo || c.card);

  if (!items.length && !hasQ) {
    return (
      <div>
        <Back href={back}>Retour</Back>
        <div class="card tint" style={{ marginTop: 12 }}>Rien à proposer : aucun exercice ni question de cours dans les chapitres choisis. Relie un chapitre de ta bibliothèque au programme, ou importe la fiche de TD.</div>
      </div>
    );
  }

  const finish = async () => {
    setBusy(true);
    const exList = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i], r = rates[i];
      if (it.ex) {
        exList.push({ id: it.ex.id, label: `Exercice ${it.ex.num}${it.ex.title ? ` · ${it.ex.title}` : ''}`, rating: r ?? null });
        if (r != null) await logReview({ exId: it.ex.id, rating: r, usedHint: !!used[i]?.hint, usedCorrection: !!used[i]?.corr, durationSec: total / Math.max(1, items.length), via: 'colle' });
      } else exList.push({ id: it.b.id, bank: true, label: shortMath(it.b.statement), rating: r ?? null });
    }
    if (c.card && demoRes != null) await logCard({ cardId: c.card.id, rating: demoRes === 2 ? 2 : demoRes, durationSec: 60, via: 'colle' });
    const n = parseFloat(String(note).replace(',', '.'));
    const value = saveColle({
      kind: 'practice', subject, date: dayKey(), title, progId: c.prog?.id || null, chapters: c.chKeys,
      demo: c.demo ? { progId: c.demo.prog.id, id: c.demo.demo.id, title: c.demo.demo.title, result: demoRes } : null,
      card: c.card ? { id: c.card.id, title: cardTitle(c.card), result: demoRes } : null,
      problem: c.demo ? null : c.card ? cardTitle(c.card) : null,
      exercises: exList, score20: isNaN(n) ? null : Math.max(0, Math.min(20, n)), notes: notes.trim(), durations: { total },
    });
    if (rec.blob) await saveColleAudio(value.id, rec.blob);
    setBusy(false);
    setSaved(value);
    window.scrollTo({ top: 0 });
  };

  if (saved) {
    return (
      <div class="celebrate">
        <Confetti />
        <div class="pop"><Flame streak={getState().game.streak} size={96} /></div>
        <h1>Colle terminée !</h1>
        <p class="muted">{fmt(total)} au tableau · +10 HX{demoRes === 2 ? ' · démonstration sue 💪' : demoRes === 0 ? ' · la démo reviendra vite' : ''}</p>
        {rec.url && <p class="tiny faint"><Glyph e="🎧" /> Enregistrement gardé dans ton suivi (sur ce téléphone).</p>}
        <div class="stack" style={{ maxWidth: 360, margin: '18px auto 0' }}>
          <button class="btn primary big" onClick={() => { rec.reset(); setC(compose(query)); setStep('ready'); setSaved(null); setUsed({}); setRates({}); setDemoRes(null); setProof(false); setNote(''); setNotes(''); }}><Icon name="shuffle" size={18} /> Une autre colle</button>
          <a class="btn outline" href="#/colles?s=suivi">Voir mon suivi</a>
          <a class="btn ghost" href={back}>Retour</a>
        </div>
      </div>
    );
  }

  return (
    <div class="stack">
      <div class="session-top">
        <a class="btn icon ghost" href={back} aria-label="Quitter" onClick={() => rec.stop()}><Icon name="close" /></a>
        <div class="grow small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</div>
        {rec.on && <span class="rec-dot" title="Enregistrement en cours">● REC</span>}
        {step === 'run' && <TimeLabel hide={hideT} onToggle={toggleT} over={el > target}>{fmt(el)}</TimeLabel>}
      </div>

      {rec.error && <p class="small" style={{ color: 'var(--st-due)', margin: 0 }}>{rec.error}</p>}
      {step === 'ready' && (
        <div class="card hero-en">
          <div class="eyebrow">{subjLabel(subject, s)} · simulation</div>
          <h2 style={{ marginTop: 4 }}>Ta colle est prête</h2>
          <ul class="m-list small" style={{ marginTop: 8 }}>
            {hasQ && <li><b>Question de cours</b> : {c.demo ? (c.demo.prog.virtual ? 'une question précise sur le cours' : 'une démonstration du programme') : 'un résultat encadré du cours'}, à faire au tableau sans notes.</li>}
            {items.length > 0 && <li><b>{items.length} exercice{items.length > 1 ? 's' : ''}</b>{c.bank.length ? ' type' + (items.length > 1 ? 's' : '') : ' de ta fiche'}, à chercher en expliquant à voix haute.</li>}
            <li>Environ <b>{s.kv.settings.colleMin || 20} min</b>, comme au tableau. L’indication compte comme une « perche » du colleur.</li>
          </ul>
          <p class="tiny faint" style={{ marginTop: 8 }}>Conseil : énonce clairement ce que tu montres, annonce ton plan, écris les hypothèses quand tu les utilises.</p>
          <label class="check"><input type="checkbox" checked={record} onChange={(e) => { setRecord(e.target.checked); localStorage.setItem('braise-sci-rec', e.target.checked ? '1' : '0'); }} /> M’enregistrer au tableau pour me réécouter (l’audio reste sur le téléphone)</label>
          <button class="btn primary big" style={{ marginTop: 14, width: '100%' }} onClick={() => { setT0(Date.now()); setStep('run'); if (record) rec.start(); }}><Icon name="play" size={18} fill stroke={0} /> C’est parti</button>
        </div>
      )}

      {(step === 'run' || step === 'eval') && (
        <>
          <QuestionBlock c={c} proof={proof} setProof={setProof} locked={step !== 'run'} onReroll={() => { setC((x) => compose(query, x, 'question')); setProof(false); }} />
          {items.map((it, i) => (it.ex
            ? <ExBlock ex={it.ex} n={i + 1} used={used[i] || {}} onHint={() => toggle(i, 'hint')} onCorr={() => toggle(i, 'corr')} locked={step !== 'run'} onReroll={() => { setC((x) => compose(query, x, i)); setUsed((u) => ({ ...u, [i]: {} })); }} />
            : <BankBlock b={it.b} n={i + 1} used={used[i] || {}} onHint={() => toggle(i, 'hint')} onCorr={() => toggle(i, 'corr')} onReroll={step === 'run' ? () => { setC((x) => compose(query, x, i)); setUsed((u) => ({ ...u, [i]: {} })); } : null} />))}
        </>
      )}

      {step === 'run' && (
        <button class="btn primary big" onClick={() => { rec.stop(); setTotal(Math.floor((Date.now() - t0) / 1000)); setStep('eval'); setTimeout(() => document.querySelector('.eval-card')?.scrollIntoView({ behavior: 'smooth' }), 50); }}>
          <Icon name="check" size={18} /> J’ai fini, je m’évalue
        </button>
      )}

      {step === 'eval' && (
        <div class="card eval-card">
          <h2>Auto-évaluation</h2>
          <p class="small muted">Sois honnête : Epsilon s’en sert pour reposer en priorité ce qui n’est pas encore acquis.</p>
          {rec.url && (
            <div class="card tint" style={{ marginTop: 10 }}>
              <b class="small"><Glyph e="🎧" /> Réécoute-toi</b>
              <p class="tiny faint" style={{ margin: '2px 0 6px' }}>Clarté, hésitations, ce que tu annonces avant d’écrire : écoute un passage avant de te noter.</p>
              <audio controls src={rec.url} style={{ width: '100%' }} />
            </div>
          )}

          {hasQ && (
            <>
              <h3 class="m-h">Question de cours</h3>
              <div class="rate-grid three">
                {DEMO_RATES.map((r) => <button class={`rate ${r.tone} ${demoRes === r.v ? 'picked' : ''}`} onClick={() => setDemoRes(r.v)}>{r.label}</button>)}
              </div>
            </>
          )}
          {items.map((it, i) => (
            <>
              <h3 class="m-h">Exercice {i + 1}{it.ex ? ` · n° ${it.ex.num}` : ''}</h3>
              <div class="rate-grid">
                {RATINGS.map((r) => <button class={`rate ${r.tone} ${rates[i] === r.v ? 'picked' : ''}`} onClick={() => setRates((x) => ({ ...x, [i]: r.v }))}>{r.label}</button>)}
              </div>
            </>
          ))}
          <div class="row" style={{ gap: 10, marginTop: 14 }}>
            <label class="field" style={{ maxWidth: 120 }}><span>Note /20 (facultatif)</span><input inputMode="decimal" value={note} onInput={(e) => setNote(e.target.value)} placeholder="15" /></label>
            <label class="field grow"><span>Ce que je retiens</span><input value={notes} onInput={(e) => setNotes(e.target.value)} placeholder="Ex. : penser à justifier la continuité" /></label>
          </div>
          <button class="btn primary big" style={{ marginTop: 14, width: '100%' }} disabled={busy || (hasQ && demoRes == null)} onClick={finish}>{busy ? 'Enregistrement…' : 'Enregistrer la colle'}</button>
          {hasQ && demoRes == null && <p class="tiny faint center" style={{ marginTop: 6 }}>Indique au moins comment s’est passée la question de cours.</p>}
        </div>
      )}
    </div>
  );
}
