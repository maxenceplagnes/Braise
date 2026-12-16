import { useEffect, useMemo, useState } from 'preact/hooks';
import { useStore, getState, planStatus, planBySubject, logReview, previewIntervals, toast, addExtraToPlan, boostChapters, updateSettings } from '../lib/store.js';
import { RATINGS } from '../lib/srs.js';
import { GeminiButton } from '../components/Gemini.jsx';
import { Crop } from '../components/Crop.jsx';
import { Stars } from '../components/Stars.jsx';
import { Icon } from '../components/Icon.jsx';
import { Flame } from '../components/Flame.jsx';
import { Confetti } from '../components/Toasts.jsx';
import { flameTier } from '../lib/game.js';
import { inDays, prettyDay, dayKey, diffDays } from '../lib/dates.js';
import { mascotSay, MascotSpeech } from '../components/Mascot.jsx';
import { CopyPhotos } from '../components/CopyPhotos.jsx';
import { MistakePrompt } from './Mistakes.jsx';
import { DeclicLauncher } from '../components/DeclicLazy.jsx';
import { exName } from '../lib/library.js';
import { safeBack } from '../lib/safe.js';

function useTimer(key) {
  const [t, setT] = useState(0);
  useEffect(() => {
    setT(0);
    const start = Date.now();
    const id = setInterval(() => setT(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [key]);
  return t;
}
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
/** « Réussi » et « Facile » ne se donnent qu'après quelques secondes : pas de HX en enchaînant les clics. */
export const MIN_SUCCESS_SEC = 5;

/** « il y a 3 jours », « hier », « le 12 oct. » : quand on a fait l'exercice. */
export function agoDay(key, today = dayKey()) {
  const n = -diffDays(key, today);
  if (n <= 0) return 'aujourd’hui';
  if (n === 1) return 'hier';
  if (n < 7) return `il y a ${n} jours`;
  if (n < 35) { const w = Math.round(n / 7); return `il y a ${w} semaine${w > 1 ? 's' : ''}`; }
  return `le ${prettyDay(key, today)}`;
}
const dur = (sec) => (sec >= 60 ? `${Math.round(sec / 60)} min` : ''); // moins d'une minute : rien de parlant

/**
 * Ce qu'on avait mis la dernière fois sur cet exercice (note, aide utilisée, temps, date),
 * et les passages d'avant en pastilles. Figé à l'ouverture : noter l'exercice ne le change pas sous nos yeux.
 */
export function LastTime({ ex }) {
  const past = useMemo(() => getState().logs.filter((l) => l.exId === ex.id && !l.deleted).sort((a, b) => a.ts - b.ts), [ex.id]);
  if (!past.length) return null;
  const last = past[past.length - 1];
  const r = RATINGS[last.rating] || RATINGS[0];
  const aid = last.usedCorrection ? 'avec le corrigé' : last.usedHint ? 'avec l’indication' : '';
  const older = past.slice(-6, -1);
  return (
    <div class={`last-time ${r.tone}`} title={`Fait ${past.length} fois`}>
      <span class="lt-ico" aria-hidden="true">🕘</span>
      <span class="lt-text">La dernière fois, <b>{agoDay(dayKey(last.ts))}</b> : <span class={`lt-pill ${r.tone}`}>{r.label}</span>{[aid, dur(last.durationSec)].filter(Boolean).map((t) => <span class="lt-meta"> · {t}</span>)}</span>
      {older.length > 0 && (
        <span class="lt-hist" aria-label={`Avant : ${older.map((l) => RATINGS[l.rating]?.label).join(', ')}`}>
          {older.map((l) => <i class={RATINGS[l.rating]?.tone} title={`${RATINGS[l.rating]?.label} · ${agoDay(dayKey(l.ts))}`} />)}
        </span>
      )}
    </div>
  );
}

/** Écran d'un exercice : énoncé, indication, correction, puis auto-évaluation. */
export function ExercisePlayer({ ex, onRated, position }) {
  const [hint, setHint] = useState(false);
  const [ctx, setCtx] = useState(false);
  const [corr, setCorr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState(null); // exercice raté : on propose de noter l'erreur
  const elapsed = useTimer(ex.id);
  const srsState = useStore((s) => s.srs.get(ex.id));
  const chapter = useStore((s) => s.library.chapterMap.get(ex.chapterKey));
  const ivs = useMemo(() => previewIntervals(ex.id), [ex.id, srsState]);

  useEffect(() => { setHint(false); setCorr(false); window.scrollTo({ top: 0 }); }, [ex.id]);
  useEffect(() => { setCtx(false); }, [ex.siDoc]);

  const lockLeft = Math.max(0, MIN_SUCCESS_SEC - elapsed);
  const rate = async (rating) => {
    if (busy || (rating >= 2 && lockLeft > 0)) return;
    setBusy(true);
    const res = await logReview({ exId: ex.id, rating, usedHint: hint, usedCorrection: corr, durationSec: elapsed });
    setBusy(false);
    if (rating <= 1 && getState().kv.settings.mistakePrompt !== false) setAsked({ res, rating });
    else onRated(res);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || asked) return;
      if (['1', '2', '3', '4'].includes(e.key)) rate(Number(e.key) - 1);
      if (e.key === 'h' && ex.hint) setHint((v) => !v);
      if (e.key === 'c' && ex.correction) setCorr((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div>
      <div class="ex-head">
        <div class="row between">
          <div class="eyebrow" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{chapter?.label || `Chap. ${ex.chapter}`}{chapter?.title ? ` · ${chapter.title}` : ''}</div>
          <span class="timer"><Icon name="clock" size={14} /> {fmt(elapsed)}</span>
        </div>
        <div class="row" style={{ marginTop: 6, gap: 12 }}>
          <h1>{ex.label ? ex.label.replace(/Q(\d+)$/, 'Question $1') : exName(ex)}</h1>
          <Stars n={ex.stars} scale={ex.scale} size={17} />
        </div>
        <div class="row wrap small muted" style={{ marginTop: 6 }}>
          {srsState ? <span class="chip due">Révision · déjà fait {srsState.count}×</span> : <span class="chip new">Nouveau</span>}
          {(() => {
            const b = boostChapters().get(ex.chapterKey);
            if (!b) return null;
            return b.kind === 'prep'
              ? <span class="chip rescue prep" title={`Au programme du ${b.prep.ev.title || 'DS'}`}>📝 Révision DS</span>
              : <span class="chip rescue" title="Ce chapitre était dans un DS raté : il revient en priorité">🔁 Rattrapage DS</span>;
          })()}
          {ex.label ? ex.section && <b>{ex.section}</b> : (ex.title || ex.section) && <span>{ex.title || ex.section}</span>}
          {position && <span class="faint">· {position}</span>}
        </div>
        <LastTime ex={ex} />
      </div>

      {asked && <MistakePrompt ex={ex} rating={asked.rating} onDone={() => { const r = asked.res; setAsked(null); onRated(r); }}
        onNever={() => { updateSettings({ mistakePrompt: false }); toast({ icon: '📓', title: 'C’est noté', text: 'Tu peux toujours ajouter une erreur depuis le carnet (Stats → Points faibles).', duration: 4000 }); const r = asked.res; setAsked(null); onRated(r); }} />}
      <div class="player-cols">
      <div class="player-main">
      {(ex.context || ex.siDoc) && (
        <div class="si-ctx">
          {ex.context && <button class={`btn small ${ctx ? 'toggled' : 'outline'}`} onClick={() => setCtx(!ctx)} aria-pressed={ctx}><Icon name="doc" size={16} /> Mise en situation</button>}
          {ex.siDoc && <a class="btn small ghost" href={`#/read/${ex.siDoc}`}><Icon name="read" size={16} /> Sujet complet</a>}
        </div>
      )}
      {ctx && ex.context && <div class="rise si-ctx-crop"><Crop part={ex.context} /></div>}
      {ex.statement ? <Crop part={ex.statement} /> : <div class="card muted">Énoncé introuvable : importe la fiche de TD de ce chapitre.</div>}
      <CopyPhotos ex={ex} hasCorrection={!!ex.correction} onShowCorrection={() => setCorr(true)} />
      </div>
      <div class="player-side">
      <div class="reveal-row">
        <button class={`btn ${hint ? 'toggled' : ''}`} disabled={!ex.hint} onClick={() => setHint(!hint)} aria-pressed={hint}>
          <Icon name="bulb" size={18} /> {ex.hint ? 'Indication' : 'Pas d’indication'}
        </button>
        {ex.correction || !ex.statement ? (
          <button class={`btn ${corr ? 'toggled' : ''}`} disabled={!ex.correction} onClick={() => setCorr(!corr)} aria-pressed={corr}>
            <Icon name="key" size={18} /> {ex.correction ? 'Correction' : 'Pas de corrigé'}
          </button>
        ) : <GeminiButton ex={ex} label="Corrigé par Gemini" />}
      </div>
      <DeclicLauncher ex={ex} />

      {hint && ex.hint && (
        <div class="rise">
          <div class="part-label"><span class="tag" style={{ background: 'var(--lilac-soft)', color: 'var(--lilac)' }}><Icon name="bulb" size={16} /></span> Indication</div>
          <Crop part={ex.hint} variant="hint" />
        </div>
      )}
      {corr && ex.correction && (
        <div class="rise">
          <div class="part-label"><span class="tag" style={{ background: 'var(--mint-soft)', color: 'var(--mint)' }}><Icon name="key" size={16} /></span> Correction{ex.label ? ` — ${ex.label}` : ex.title ? ` — ${ex.title}` : ''}</div>
          <Crop part={ex.correction} variant="corr" />
        </div>
      )}

      <div class="rate-panel">
        <div class="row between">
          <b>Comment ça s’est passé ?</b>
          <span class="tiny faint">prochaine fois</span>
        </div>
        <div class="rate-grid">
          {RATINGS.map((r) => {
            const locked = r.v >= 2 && lockLeft > 0;
            return (
              <button class={`rate ${r.tone} ${locked ? 'locked' : ''}`} disabled={busy || locked} onClick={() => rate(r.v)}
                title={locked ? `Disponible dans ${lockLeft} s : prends le temps de chercher` : `${r.hint} (touche ${r.v + 1})`}>
                {r.label}
                <span class="iv">{locked ? `dans ${lockLeft} s` : inDays(ivs[r.v])}</span>
              </button>
            );
          })}
        </div>
      </div>
      </div>
      </div>
    </div>
  );
}

/** La mascotte réagit à l'exercice qu'on vient de noter. */
function mascotReact(res) {
  const r = res.log?.rating ?? 2, hard = (res.log?.stars || 0) >= 4;
  mascotSay(r >= 2 && hard ? 'ex-hard' : r === 3 ? 'ex-easy' : r === 2 ? 'ex-good' : r === 1 ? 'ex-help' : 'ex-fail', { ms: 2800 });
}

function rewardToasts(res, last = false) {
  if (!last) mascotReact(res);
    if (res.freezeEarned) toast({ icon: '❄️', title: 'Gel de série gagné !', text: res.log.stars === 5 ? 'Exercice le plus difficile réussi, chapeau.' : 'Une semaine complète, bravo.' });
  for (const b of res.newBadges) toast({ icon: b.icon, title: `Badge : ${b.name}`, text: b.desc });
  if (res.streakUp) toast({ icon: '🔥', title: `${res.streak} jour${res.streak > 1 ? 's' : ''} d’affilée !`, text: flameTier(res.streak).name });
}

/** Séance du jour. */
export function Session({ query }) {
  useStore((s) => s.plan);
  const sid = query?.get('s') || null;
  const pending = (id = sid) => planStatus(id).items.filter((x) => !x.done).map((x) => x.ex.id);
  const [queue, setQueue] = useState(() => pending());
  const [summary, setSummary] = useState({ count: 0, xp: 0, rewards: [] });
  const total = useMemo(() => planStatus(sid).total, [queue.length === 0, queue.length > 0 && queue[queue.length - 1]]);
  const exercises = useStore((s) => s.library.exercises);
  const game = useStore((s) => s.game);

  useEffect(() => {
    document.body.classList.add('session-mode');
    return () => document.body.classList.remove('session-mode');
  }, []);

  const current = queue[0] && exercises.get(queue[0]);
  const doneCount = planStatus(sid).done;
  const subjName = (id) => getState().kv.subjects.find((x) => x.id === id)?.name || id;
  const more = (n) => { const had = new Set(queue); if (addExtraToPlan(n, sid)) { const add = pending().filter((id) => !had.has(id)); setQueue((q) => [...q, ...add]); toast({ icon: '➕', title: `${add.length} exercice${add.length > 1 ? 's' : ''} en plus`, duration: 1600 }); } else toast({ icon: '📭', title: 'Plus rien en réserve', text: 'Active d’autres chapitres ou importe de nouvelles fiches.' }); };
  const others = sid ? planBySubject().filter((x) => x.subj.id !== sid && x.done < x.total) : [];

  const onRated = (res) => {
    rewardToasts(res, queue.length <= 1);
    setSummary((s) => ({
      count: s.count + 1, xp: s.xp + res.xp,
      rewards: [...s.rewards, ...(res.freezeEarned ? [{ ic: '❄️', t: 'Gel de série gagné' }] : []), ...res.newBadges.map((b) => ({ ic: b.icon, t: `Badge « ${b.name} »` }))],
    }));
    setQueue((q) => q.slice(1));
  };
  const skip = () => setQueue((q) => (q.length > 1 ? [...q.slice(1), q[0]] : q));

  if (!current) {
    return (
      <div class="celebrate">
        {summary.count > 0 && <Confetti />}
        {summary.count > 0 ? <MascotSpeech kind={summary.count >= 6 ? 'series-big' : 'series-done'} /> : <div class="pop"><Flame streak={game.streak} size={110} /></div>}
        <h1>{summary.count ? 'Séance terminée !' : 'Rien à faire pour l’instant'}</h1>
        <p class="muted">{summary.count ? `${summary.count} exercice${summary.count > 1 ? 's' : ''} ${getState().kv.settings.sober ? '' : ` · +${summary.xp} XP · ${game.streak} jour${game.streak > 1 ? 's' : ''} d’affilée`}` : 'Ta séance du jour est déjà faite. Tu peux en faire autant que tu veux en plus : l’objectif n’est pas une limite.'}</p>
        <div class="reward-list">
          {summary.rewards.map((r, i) => (
            <div class="reward rise" style={{ animationDelay: `${i * 0.12}s` }}><span class="ic">{r.ic}</span><b>{r.t}</b></div>
          ))}
        </div>
        <div class="stack" style={{ maxWidth: 360, margin: '0 auto' }}>
          <a class="btn primary big" href="#/">Retour à l’accueil</a>
          {others.map((o) => (
            <a class="btn outline" href={`#/session?s=${encodeURIComponent(o.subj.id)}`}><Icon name="play" size={15} fill stroke={0} /> Continuer en {o.subj.name} ({o.total - o.done})</a>
          ))}
          <div class="row" style={{ gap: 8 }}>
            <button class="btn outline grow" onClick={() => more(1)}><Icon name="plus" size={16} /> Encore un{sid ? ` (${subjName(sid)})` : ''}</button>
            <button class="btn outline grow" onClick={() => more(3)}><Icon name="plus" size={16} /> 3 de plus</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div class="session-top">
        <a class="btn icon ghost" href="#/" aria-label="Quitter la séance"><Icon name="close" /></a>
        <div class="progress"><div style={{ width: `${(doneCount / Math.max(1, total)) * 100}%` }} /></div>
        <button class="btn small ghost" onClick={() => more(1)} title="Ajouter un exercice à la séance (en plus de l’objectif)" aria-label="Un exercice de plus"><Icon name="plus" size={16} /></button>
        <button class="btn small ghost" onClick={skip} disabled={queue.length < 2} title="Le garder pour la fin">
          Plus tard <Icon name="skip" size={14} />
        </button>
      </div>
      <ExercisePlayer ex={current} onRated={onRated} position={`${doneCount + 1} / ${total}`} />
    </div>
  );
}

/** Entraînement libre sur un exercice choisi dans la bibliothèque. */
export function Practice({ id }) {
  const ex = useStore((s) => s.library.exercises.get(id));
  const [result, setResult] = useState(null);
  useEffect(() => {
    document.body.classList.add('session-mode');
    return () => document.body.classList.remove('session-mode');
  }, []);
  if (!ex) return <p class="muted">Exercice introuvable.</p>;
  const back = `#/chapter/${encodeURIComponent(ex.chapterKey)}`;
  return (
    <div>
      <div class="session-top">
        <a class="btn icon ghost" href={back} aria-label="Retour"><Icon name="back" /></a>
        <div class="grow small muted">Entraînement libre</div>
      </div>
      {result ? (
        <div class="celebrate">
          <MascotSpeech kind={result.log.rating >= 2 && result.log.stars >= 4 ? 'ex-hard' : ['ex-fail', 'ex-help', 'ex-good', 'ex-easy'][result.log.rating] || 'ex-good'} size={100} />
          <h1>C’est noté !</h1>
          <p class="muted">Epsilon te le reproposera {prettyDay(result.next.due)} ({inDays(result.next.interval)}).</p>
          <div class="stack" style={{ maxWidth: 360, margin: '20px auto 0' }}>
            <a class="btn primary big" href={back}>Retour au chapitre</a>
            <button class="btn outline" onClick={() => setResult(null)}>Revoir l’exercice</button>
          </div>
        </div>
      ) : (
        <ExercisePlayer ex={ex} onRated={(res) => { rewardToasts(res, true); setResult(res); }} />
      )}
    </div>
  );
}

/** Séance ciblée sur une liste d'exercices (points faibles) : #/drill?ids=a,b&t=Titre */
export function Drill({ query }) {
  const ids = (query.get('ids') || '').split(',').filter(Boolean);
  const title = query.get('t') || 'Séance ciblée';
  const back = safeBack(query.get('back'), '#/stats?tab=weak');
  const exercises = useStore((s) => s.library.exercises);
  const game = useStore((s) => s.game);
  const [queue, setQueue] = useState(() => ids.filter((id) => exercises.has(id)));
  const [total] = useState(queue.length);
  const [summary, setSummary] = useState({ count: 0, xp: 0, ok: 0 });
  useEffect(() => {
    document.body.classList.add('session-mode');
    return () => document.body.classList.remove('session-mode');
  }, []);
  const current = queue[0] && exercises.get(queue[0]);
  if (!current) {
    return (
      <div class="celebrate">
        {summary.count > 0 && <Confetti />}
        {summary.count > 0 ? <MascotSpeech kind="series-done" /> : <div class="pop"><Flame streak={game.streak} size={100} /></div>}
        <h1>{summary.count ? 'Point faible attaqué !' : 'Rien à retravailler ici'}</h1>
        <p class="muted">{summary.count ? `${summary.count} exercice${summary.count > 1 ? 's' : ''} · ${summary.ok} réussi${summary.ok > 1 ? 's' : ''} · +${summary.xp} XP. Epsilon les reproposera au bon moment.` : 'Ces exercices ne sont plus dans ta bibliothèque.'}</p>
        <div class="stack" style={{ maxWidth: 360, margin: '20px auto 0' }}>
          <a class="btn primary big" href={back}>Retour aux points faibles</a>
          <a class="btn outline" href="#/">Accueil</a>
        </div>
      </div>
    );
  }
  const onRated = (res) => {
    rewardToasts(res, queue.length <= 1);
    setSummary((x) => ({ count: x.count + 1, xp: x.xp + res.xp, ok: x.ok + (res.log?.rating >= 2 ? 1 : 0) }));
    setQueue((q) => q.slice(1));
  };
  return (
    <div>
      <div class="session-top">
        <a class="btn icon ghost" href={back} aria-label="Quitter"><Icon name="close" /></a>
        <div class="progress"><div style={{ width: `${(summary.count / Math.max(1, total)) * 100}%` }} /></div>
        <span class="small muted" style={{ whiteSpace: 'nowrap', maxWidth: '40vw', overflow: 'hidden', textOverflow: 'ellipsis' }}>🎯 {title}</span>
      </div>
      <ExercisePlayer ex={current} onRated={onRated} position={`${summary.count + 1} / ${total}`} />
    </div>
  );
}
