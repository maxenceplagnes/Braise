import { useEffect, useMemo, useState } from 'preact/hooks';
import { useStore, getState, planStatus, logReview, previewIntervals, toast, addExtraToPlan } from '../lib/store.js';
import { RATINGS } from '../lib/srs.js';
import { GeminiButton } from '../components/Gemini.jsx';
import { Crop } from '../components/Crop.jsx';
import { Stars } from '../components/Stars.jsx';
import { Icon } from '../components/Icon.jsx';
import { Flame } from '../components/Flame.jsx';
import { Confetti } from '../components/Toasts.jsx';
import { flameTier } from '../lib/game.js';
import { inDays, prettyDay } from '../lib/dates.js';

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

/** Écran d'un exercice : énoncé, indication, correction, puis auto-évaluation. */
function ExercisePlayer({ ex, onRated, position }) {
  const [hint, setHint] = useState(false);
  const [corr, setCorr] = useState(false);
  const [busy, setBusy] = useState(false);
  const elapsed = useTimer(ex.id);
  const srsState = useStore((s) => s.srs.get(ex.id));
  const chapter = useStore((s) => s.library.chapterMap.get(ex.chapterKey));
  const ivs = useMemo(() => previewIntervals(ex.id), [ex.id, srsState]);

  useEffect(() => { setHint(false); setCorr(false); window.scrollTo({ top: 0 }); }, [ex.id]);

  const rate = async (rating) => {
    if (busy) return;
    setBusy(true);
    const res = await logReview({ exId: ex.id, rating, usedHint: hint, usedCorrection: corr, durationSec: elapsed });
    setBusy(false);
    onRated(res);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return;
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
          <h1>Exercice {ex.num}</h1>
          <Stars n={ex.stars} scale={ex.scale} size={17} />
        </div>
        <div class="row wrap small muted" style={{ marginTop: 6 }}>
          {srsState ? <span class="chip due">Révision · déjà fait {srsState.count}×</span> : <span class="chip new">Nouveau</span>}
          {(ex.title || ex.section) && <span>{ex.title || ex.section}</span>}
          {position && <span class="faint">· {position}</span>}
        </div>
      </div>

      {ex.statement ? <Crop part={ex.statement} /> : <div class="card muted">Énoncé introuvable : importe la fiche de TD de ce chapitre.</div>}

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

      {hint && ex.hint && (
        <div class="rise">
          <div class="part-label"><span class="tag" style={{ background: 'var(--lilac-soft)', color: 'var(--lilac)' }}><Icon name="bulb" size={16} /></span> Indication</div>
          <Crop part={ex.hint} variant="hint" />
        </div>
      )}
      {corr && ex.correction && (
        <div class="rise">
          <div class="part-label"><span class="tag" style={{ background: 'var(--mint-soft)', color: 'var(--mint)' }}><Icon name="key" size={16} /></span> Correction{ex.title ? ` — ${ex.title}` : ''}</div>
          <Crop part={ex.correction} variant="corr" />
        </div>
      )}

      <div class="rate-panel">
        <div class="row between">
          <b>Comment ça s’est passé ?</b>
          <span class="tiny faint">prochaine fois</span>
        </div>
        <div class="rate-grid">
          {RATINGS.map((r) => (
            <button class={`rate ${r.tone}`} disabled={busy} onClick={() => rate(r.v)} title={`${r.hint} (touche ${r.v + 1})`}>
              {r.label}
              <span class="iv">{inDays(ivs[r.v])}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function rewardToasts(res) {
    if (res.freezeEarned) toast({ icon: '❄️', title: 'Gel de série gagné !', text: res.log.stars === 5 ? 'Exercice le plus difficile réussi, chapeau.' : 'Une semaine complète, bravo.' });
  for (const b of res.newBadges) toast({ icon: b.icon, title: `Badge : ${b.name}`, text: b.desc });
  if (res.streakUp) toast({ icon: '🔥', title: `${res.streak} jour${res.streak > 1 ? 's' : ''} d’affilée !`, text: flameTier(res.streak).name });
}

/** Séance du jour. */
export function Session() {
  useStore((s) => s.plan);
  const [queue, setQueue] = useState(() => planStatus().items.filter((x) => !x.done).map((x) => x.ex.id));
  const [summary, setSummary] = useState({ count: 0, xp: 0, rewards: [] });
  const total = useMemo(() => planStatus().total, [queue.length === 0]);
  const exercises = useStore((s) => s.library.exercises);
  const game = useStore((s) => s.game);

  useEffect(() => {
    document.body.classList.add('session-mode');
    return () => document.body.classList.remove('session-mode');
  }, []);

  const current = queue[0] && exercises.get(queue[0]);
  const doneCount = planStatus().done;

  const onRated = (res) => {
    rewardToasts(res);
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
        <div class="pop"><Flame streak={game.streak} size={110} /></div>
        <h1>{summary.count ? 'Séance terminée !' : 'Rien à faire pour l’instant'}</h1>
        <p class="muted">{summary.count ? `${summary.count} exercice${summary.count > 1 ? 's' : ''} · +${summary.xp} XP · ${game.streak} jour${game.streak > 1 ? 's' : ''} d’affilée` : 'Ta séance du jour est déjà faite. Reviens demain, ou ajoute un exercice bonus.'}</p>
        <div class="reward-list">
          {summary.rewards.map((r, i) => (
            <div class="reward rise" style={{ animationDelay: `${i * 0.12}s` }}><span class="ic">{r.ic}</span><b>{r.t}</b></div>
          ))}
        </div>
        <div class="stack" style={{ maxWidth: 360, margin: '0 auto' }}>
          <a class="btn primary big" href="#/">Retour à l’accueil</a>
          <button class="btn outline" onClick={() => { if (addExtraToPlan(1)) setQueue(planStatus().items.filter((x) => !x.done).map((x) => x.ex.id)); else toast({ icon: '📭', title: 'Plus rien en réserve', text: 'Active d’autres chapitres ou importe de nouvelles fiches.' }); }}>
            <Icon name="plus" size={16} /> Un exercice bonus
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div class="session-top">
        <a class="btn icon ghost" href="#/" aria-label="Quitter la séance"><Icon name="close" /></a>
        <div class="progress"><div style={{ width: `${(doneCount / Math.max(1, total)) * 100}%` }} /></div>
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
          <div class="pop"><Flame streak={getState().game.streak} size={90} /></div>
          <h1>C’est noté !</h1>
          <p class="muted">Braise te le reproposera {prettyDay(result.next.due)} ({inDays(result.next.interval)}).</p>
          <div class="stack" style={{ maxWidth: 360, margin: '20px auto 0' }}>
            <a class="btn primary big" href={back}>Retour au chapitre</a>
            <button class="btn outline" onClick={() => setResult(null)}>Revoir l’exercice</button>
          </div>
        </div>
      ) : (
        <ExercisePlayer ex={ex} onRated={(res) => { rewardToasts(res); setResult(res); }} />
      )}
    </div>
  );
}
