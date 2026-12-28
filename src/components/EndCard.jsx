import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, getState } from '../lib/store.js';
import { sessionRecap, plural, fmtMin } from '../lib/recap.js';
import { eventTitle } from '../lib/planning.js';
import { feel } from '../lib/feel.js';
import { Icon } from './Icon.jsx';
import { SubjIco, subjColor } from './Subject.jsx';

const calm = () => document.documentElement.dataset.sober === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Un nombre qui monte jusqu'à sa valeur. */
export function CountUp({ to, ms = 800, suffix = '' }) {
  const [v, setV] = useState(calm() ? to : 0);
  useEffect(() => {
    if (calm()) { setV(to); return; }
    let id; const t0 = performance.now();
    const f = (t) => { const k = Math.min(1, (t - t0) / ms); setV(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }, [to]);
  return <span aria-label={`${to}${suffix}`}>{v}{suffix}</span>;
}

/** À appeler au début d'une séance : retient l'heure et l'état des révisions, pour dire ensuite ce qui a changé. */
export function useSessionStart(cards = false) {
  const snap = () => ({ since: Date.now(), before: cards ? getState().cardSrs : getState().srs, cards });
  const ref = useRef(null);
  if (!ref.current) ref.current = snap();
  return { start: ref.current, reset: () => { ref.current = snap(); } };
}

/** Bilan de fin de séance : le score, ce qui progresse, et demain. */
export function EndCard({ start, xp = 0, unit = ['exercice', 'exercices'], children }) {
  const s = useStore();
  const r = useMemo(() => sessionRecap(getState(), start), []);
  const [on, setOn] = useState(calm());
  useEffect(() => { feel('done'); const t = setTimeout(() => setOn(true), 60); return () => clearTimeout(t); }, []);
  const rate = r.n ? Math.round((r.ok / r.n) * 100) : 0;
  const min = Math.max(1, Math.round(r.sec / 60));
  const C = 2 * Math.PI * 42;
  const next = [r.next.ex && `${plural(r.next.ex, 'exercice')}`, r.next.cards && `${plural(r.next.cards, 'carte')}`].filter(Boolean).join(' et ');
  return (
    <div class="end">
      <div class="card end-top">
        <div class="end-ring" role="img" aria-label={`${rate} % de réussite`}>
          <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" /><circle class="v" cx="50" cy="50" r="42" stroke-dasharray={C} stroke-dashoffset={on ? C * (1 - rate / 100) : C} /></svg>
          <b><CountUp to={rate} suffix=" %" /></b><small>{start.cards ? 'sues' : 'réussis'}</small>
        </div>
        <div class="end-stats">
          <div><b><CountUp to={r.n} /></b><span>{r.n > 1 ? unit[1] : unit[0]}</span></div>
          <div><b>{fmtMin(min)}</b><span>de travail</span></div>
          {!s.kv.settings.sober && <div><b>+<CountUp to={xp} /></b><span>XP</span></div>}
        </div>
      </div>
      {children}
      {r.progress.length > 0 && (
        <div class="card end-prog">
          <h3>Ce qui avance</h3>
          {r.progress.map((g, i) => (
            <div class="end-row" style={{ '--sc': subjColor(g.subj?.id, g.subj?.color), animationDelay: `${.25 + i * .12}s` }}>
              <SubjIco subj={g.subj} size={34} />
              <div class="grow">
                <div class="row between"><b class="small ellipsis">{g.name}</b><span class="tiny muted end-n">{g.to} vu{start.cards ? 'e' : ''}{g.to > 1 ? 's' : ''} sur {g.total}</span></div>
                <div class="end-bar"><i class="old" style={{ width: `${(g.from / Math.max(1, g.total)) * 100}%` }} /><i style={{ width: `${((on ? g.to : g.from) / Math.max(1, g.total)) * 100}%` }} /></div>
                <div class="tiny muted">{[g.fresh && plural(g.fresh, start.cards ? 'découverte' : 'découvert'), g.solid && plural(g.solid, start.cards ? 'maîtrisée' : 'maîtrisé'), g.n - g.fresh - g.solid - g.again > 0 && plural(g.n - g.fresh - g.solid - g.again, start.cards ? 'consolidée' : 'consolidé'), g.again && `${g.again} à retravailler`].filter(Boolean).join(' · ')}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div class="card end-next">
        <span class="deck-ic"><Icon name="calendar" size={20} /></span>
        <div class="grow">
          <b>Demain</b>
          <div class="small muted">{next ? `${next} à revoir` : 'Rien à revoir : tu pourras avancer sur du nouveau'}</div>
          {r.next.events.slice(0, 2).map((e) => <div class="small end-ev"><SubjIco id={e.subject || 'autre'} size={20} /> {eventTitle(e)}{e.start ? ` à ${e.start.replace(':', 'h').replace(/^0/, '').replace(/h00$/, 'h')}` : ''}</div>)}
        </div>
      </div>
    </div>
  );
}
