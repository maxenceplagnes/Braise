// Gammes de calcul (maths) et physique express (unités, homogénéité, ordres de
// grandeur, constantes) : des séries courtes en QCM, corrigées tout de suite.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, getState, addGammeResult, recordElement } from '../lib/store.js';
import { elementStream, modeName } from '../lib/elements.js';
import { Elements, PlaceQuiz } from './Elements.jsx';
import { GAMMES, GAMME_MIX, gammeStream, bankStream } from '../lib/gammes.js';
import { PHYS_QUIZZES, PHYS_BANKS, CONSTANTS, CONST_CATS } from '../data/physique-express.js';
import { SI_BANKS, SI_TOPIC } from '../data/si-formules.js';
import { gammesHx } from '../lib/shop.js';
import { mathToHtml } from '../components/MathText.jsx';
import { Tiles } from '../components/Columns.jsx';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { Confetti } from '../components/Toasts.jsx';
import { mascotSay } from '../components/Mascot.jsx';
import { printNode } from '../lib/print.jsx';
import { dayKey, addDays } from '../lib/dates.js';
import { SubjIco } from '../components/Subject.jsx';
import { feel } from '../lib/feel.js';

// d : formules en taille « display » (fractions lisibles dans les choix)
const disp = (t) => (t.includes('$$') ? t : t.replace(/\$([^$]+)\$/g, (_, x) => `$\\displaystyle ${x}$`));
const M = ({ t, d, class: c = '' }) => <span class={`mt ${c}`} dangerouslySetInnerHTML={{ __html: mathToHtml(d ? disp(t) : t) }} />;
const DURS = [[120, '2 min'], [300, '5 min'], [600, '10 min']];
const COUNTS = [10, 20];

export const sourceName = (src) => (src.startsWith('s:') ? `Formules de SI · ${src === 's:mix' ? 'mélange' : SI_TOPIC[src.slice(2)]?.name || ''}` : src.startsWith('e:') ? `Tableau périodique · ${modeName(src.split(':')[1])}` : src.startsWith('p:') ? PHYS_QUIZZES.find((p) => p.id === src.slice(2))?.name : [...GAMMES, GAMME_MIX].find((g) => g.id === src.slice(2))?.name) || 'Quiz';

/** Meilleur score (bonnes réponses) pour une source et un format donnés. */
function best(list, src, mode) {
  return (list || []).filter((g) => !g.deleted && g.src === src && g.mode === mode).reduce((m, g) => Math.max(m, g.ok || 0), 0);
}

export function Gammes({ arg, query }) {
  if (arg === 'run') return <Runner query={query} key={location.hash} />;
  if (arg === 'constantes') return <ConstSheet />;
  if (arg === 'elements') return <Elements />;
  if (arg === 'placer') return <PlaceQuiz query={query} key={location.hash} />;
  return <Hub key={query.get('tab') || ''} query={query} />;
}

function Hub({ query }) {
  const s = useStore();
  const [tab, setTab] = useState(query.get('tab') === 'physique' ? 'physique' : 'maths');
  useEffect(() => { if (query.get('tab') === 'physique') setTab('physique'); }, [query.get('tab')]);
  const [dur, setDur] = useState(() => Number(localStorage.getItem('braise-gamme-dur')) || 300);
  const [count, setCount] = useState(() => Number(localStorage.getItem('braise-quiz-n')) || 10);
  const list = s.kv.gammes || [];
  const today = dayKey();
  const week = list.filter((g) => !g.deleted && g.day >= addDays(today, -6));
  const okWeek = week.reduce((a, g) => a + (g.ok || 0), 0);
  const todayOk = list.filter((g) => !g.deleted && g.day === today).reduce((a, g) => a + (g.ok || 0), 0);
  const hxToday = Math.min(20, Math.floor(todayOk / 5));
  const go = (t) => { setTab(t); history.replaceState(history.state, '', `#/gammes?tab=${t}`); };
  const setD = (d) => { setDur(d); localStorage.setItem('braise-gamme-dur', String(d)); };
  const setN = (n) => { setCount(n); localStorage.setItem('braise-quiz-n', String(n)); };
  const tile = (g, src, mode, href, sub) => {
    const b = best(list, src, mode);
    return (
      <a class={`gm-tile ${g.id === 'mix' ? 'mix' : ''}`} href={href}>
        <span class="gm-ic"><Glyph e={g.icon} /></span>
        <b>{g.name}</b>
        <span class="tiny faint">{b ? `record : ${b}` : sub || 'pas encore joué'}</span>
      </a>
    );
  };
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href={`#/outils?s=${tab === 'physique' ? 'physique' : 'maths'}`}>Outils</Back>
          <div class="eyebrow">Entraînement express</div>
          <h1>Gammes</h1>
        </div>
      </div>
      <div class="seg wide-seg">
        <button class={tab === 'maths' ? 'on' : ''} onClick={() => go('maths')}><SubjIco id="maths" />Calcul</button>
        <button class={tab === 'physique' ? 'on' : ''} onClick={() => go('physique')}><SubjIco id="physique" />Physique</button>
      </div>
      <div class="card tint gm-sum row" style={{ gap: 12 }}>
        <span class="gm-sum-ic"><Glyph e="⚡" /></span>
        <div class="grow small">
          <b>{week.length ? `${week.length} série${week.length > 1 ? 's' : ''} cette semaine · ${okWeek} bonnes réponses` : 'Quelques minutes par jour suffisent'}</b>
          <div class="tiny muted">1 HX pour 5 bonnes réponses ({hxToday}/20 aujourd’hui)</div>
        </div>
      </div>
      {tab === 'maths' ? (
        <>
          <p class="small muted" style={{ margin: 0 }}>Des calculs générés à l’infini, à faire de tête ou au brouillon. Réponds le plus vite possible : le chrono tourne.</p>
          <div class="row between wrap" style={{ gap: 8 }}>
            <b class="small">Durée d’une série</b>
            <div class="seg small-seg">{DURS.map(([d, l]) => <button class={dur === d ? 'on' : ''} onClick={() => setD(d)}>{l}</button>)}</div>
          </div>
          <Tiles class="gm-grid" min={240}>
            {[GAMME_MIX, ...GAMMES].map((g) => tile(g, `m:${g.id}`, `t${dur}`, `#/gammes/run?src=m:${g.id}&d=${dur}`, g.id === 'mix' ? 'un peu de tout' : null))}
          </Tiles>
        </>
      ) : (
        <>
          <p class="small muted" style={{ margin: 0 }}>Les réflexes qu’attendent les colleurs : unités, dimensions, ordres de grandeur et constantes.</p>
          <div class="row between wrap" style={{ gap: 8 }}>
            <b class="small">Questions par série</b>
            <div class="seg small-seg">{COUNTS.map((n) => <button class={count === n ? 'on' : ''} onClick={() => setN(n)}>{n}</button>)}</div>
          </div>
          <Tiles class="gm-grid" min={240}>
            {PHYS_QUIZZES.map((p) => tile(p, `p:${p.id}`, `n${count}`, `#/gammes/run?src=p:${p.id}&n=${count}`, p.desc))}
          </Tiles>
          <a class="card click row el-link" href="#/gammes/elements" style={{ gap: 12 }}>
            <span class="tile-ic"><Glyph e="⚛️" /></span>
            <div class="grow">
              <b>Tableau périodique</b>
              <div class="tiny muted">Apprendre les éléments : tableau interactif, symboles, familles, configurations, placer les éléments</div>
            </div>
            <Icon name="chevron" size={18} />
          </a>
          <a class="card click row" href="#/gammes/constantes" style={{ gap: 12 }}>
            <span class="tile-ic"><Glyph e="📋" /></span>
            <div class="grow">
              <b>Fiche des constantes</b>
              <div class="tiny muted">{CONSTANTS.length} constantes à connaître, avec leurs unités · mode « cache » pour s’interroger</div>
            </div>
            <Icon name="chevron" size={18} />
          </a>
        </>
      )}
    </div>
  );
}

function Runner({ query }) {
  const src = query.get('src') || 'm:mix';
  const dur = Number(query.get('d')) || 0;
  const n = Number(query.get('n')) || 0;
  const mode = dur ? `t${dur}` : `n${n || 10}`;
  const next = useMemo(() => (src.startsWith('e:') ? elementStream(src.split(':')[1], src.split(':')[2], getState().kv.elements || {}) : src.startsWith('p:') ? bankStream(PHYS_BANKS[src.slice(2)] || []) : src.startsWith('s:') ? bankStream(SI_BANKS[src.slice(2)] || []) : gammeStream(src.slice(2))), [src]);
  const [q, setQ] = useState(() => next());
  const [picked, setPicked] = useState(null);
  const [stats, setStats] = useState({ ok: 0, total: 0, mistakes: [] });
  const [now, setNow] = useState(Date.now());
  const [ended, setEnded] = useState(null);
  const start = useRef(Date.now());
  const prevBest = useMemo(() => best(getState().kv.gammes, src, mode), []);
  const left = dur ? Math.max(0, dur - Math.floor((now - start.current) / 1000)) : null;
  const back = src.startsWith('e:') ? '#/gammes/elements' : src.startsWith('s:') ? (src === 's:mix' ? '#/si?tab=formules' : `#/si/fiche/${src.slice(2)}`) : `#/gammes?tab=${src.startsWith('p:') ? 'physique' : 'maths'}`;

  useEffect(() => {
    document.body.classList.add('session-mode');
    return () => document.body.classList.remove('session-mode');
  }, []);
  useEffect(() => {
    if (ended) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [ended]);

  const finish = (st = stats) => {
    if (ended) return;
    const sec = Math.round((Date.now() - start.current) / 1000);
    const before = gammesHx(getState().kv.gammes);
    if (st.total > 0) addGammeResult({ src, mode, ok: st.ok, total: st.total, sec });
    const gain = gammesHx(getState().kv.gammes) - before;
    const record = st.ok > prevBest && prevBest > 0;
    setEnded({ ...st, sec, gain, record });
    if (st.total > 0) {
      const rate = st.ok / st.total;
      mascotSay(record ? 'record' : rate >= 0.85 ? 'great' : rate >= 0.5 ? 'ok' : 'tough', { ok: st.ok, total: st.total, kind: 'gamme' });
    }
  };
  useEffect(() => { if (dur && left === 0 && !ended) finish(); }, [left]);

  const advance = (st) => {
    if (!dur && st.total >= (n || 10)) { finish(st); return; }
    setQ(next()); setPicked(null);
  };
  const choose = (i) => {
    if (picked != null || ended || !q) return;
    const good = q.choices[i] === q.a;
    const st = { ok: stats.ok + (good ? 1 : 0), total: stats.total + 1, mistakes: good ? stats.mistakes : [...stats.mistakes, { q: q.q, a: q.a, pick: q.choices[i], x: q.x }] };
    feel(good ? 'good' : 'bad');
    setStats(st); setPicked(i);
    if (q.el) recordElement(q.el, good);
    if (good) setTimeout(() => advance(st), 420);
  };
  useEffect(() => {
    const on = (e) => {
      if (ended) return;
      if (['1', '2', '3', '4'].includes(e.key)) choose(Number(e.key) - 1);
      if (e.key === 'Enter' && picked != null && q.choices[picked] !== q.a) advance(stats);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  if (ended) return <EndScreen r={ended} src={src} mode={mode} prevBest={prevBest} back={back} />;
  if (!q) return <p class="muted">Aucune question disponible.</p>;
  const wrong = picked != null && q.choices[picked] !== q.a;
  const pct = dur ? (left / dur) * 100 : (stats.total / (n || 10)) * 100;
  return (
    <div class="quiz">
      <div class="session-top">
        <a class="btn icon ghost" href={back} aria-label="Quitter"><Icon name="close" /></a>
        <div class={`progress ${dur && left <= 10 ? 'hurry' : ''}`}><div style={{ width: `${pct}%` }} /></div>
        <span class="quiz-meta">{dur ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : `${Math.min(stats.total + 1, n || 10)}/${n || 10}`}</span>
      </div>
      <div class="row between" style={{ marginBottom: 10 }}>
        <span class="eyebrow">{sourceName(src)}</span>
        <span class="quiz-score">✓ {stats.ok}{stats.total > stats.ok ? <span class="faint"> · ✗ {stats.total - stats.ok}</span> : null}</span>
      </div>
      <div class="card quiz-q" key={q.q + stats.total}><M t={q.q} /></div>
      <div class="quiz-choices">
        {q.choices.map((c, i) => (
          <button class={`quiz-choice ${picked != null && c === q.a ? 'ok' : ''} ${picked === i && c !== q.a ? 'bad' : ''}`} disabled={picked != null && picked !== i && c !== q.a} onClick={() => choose(i)}>
            <span class="qc-k">{i + 1}</span><M t={c} d />
          </button>
        ))}
      </div>
      {wrong && (
        <div class="card quiz-fb rise">
          <div class="small"><b>Réponse : </b><M t={q.a} d /></div>
          {q.x && <div class="small muted" style={{ marginTop: 6 }}><M t={q.x} /></div>}
          <button class="btn primary" style={{ marginTop: 12, width: '100%' }} onClick={() => advance(stats)}>Suivant <Icon name="chevron" size={16} /></button>
        </div>
      )}
      {!dur || stats.total === 0 ? null : <button class="btn ghost small" style={{ margin: '16px auto 0', display: 'flex' }} onClick={() => finish()}>Terminer maintenant</button>}
    </div>
  );
}

function EndScreen({ r, src, mode, prevBest, back }) {
  const rate = r.total ? Math.round((r.ok / r.total) * 100) : 0;
  const again = `#/gammes/run?src=${src}&${mode[0] === 't' ? `d=${mode.slice(1)}` : `n=${mode.slice(1)}`}&r=${Date.now()}`;
  return (
    <div class="celebrate">
      {(r.record || rate >= 90) && r.total >= 5 && <Confetti />}
      <div class="pop gm-big">{r.record ? '🏆' : rate >= 85 ? '⚡' : rate >= 50 ? '👍' : '💪'}</div>
      <h1>{r.record ? 'Nouveau record !' : r.total ? `${r.ok} bonne${r.ok > 1 ? 's' : ''} réponse${r.ok > 1 ? 's' : ''}` : 'Série vide'}</h1>
      <p class="muted">{sourceName(src)} · {r.total} question{r.total > 1 ? 's' : ''} · {rate}% de réussite · {Math.floor(r.sec / 60)} min {String(r.sec % 60).padStart(2, '0')}{r.gain > 0 ? ` · +${r.gain} HX` : ''}</p>
      {prevBest > 0 && !r.record && <p class="small faint">Ton record : {prevBest}</p>}
      {r.mistakes.length > 0 && (
        <div class="gm-mistakes">
          <div class="section-title"><h2>À revoir</h2><span class="small faint">{r.mistakes.length}</span></div>
          {r.mistakes.map((m) => (
            <div class="card gm-mis">
              <div class="small"><M t={m.q} /></div>
              <div class="small gm-mis-a"><span class="bad">✗ <M t={m.pick} d /></span><span class="ok">✓ <M t={m.a} d /></span></div>
              {m.x && <div class="tiny muted"><M t={m.x} /></div>}
            </div>
          ))}
        </div>
      )}
      <div class="stack" style={{ maxWidth: 360, margin: '20px auto 0' }}>
        <a class="btn primary big" href={again}>Rejouer</a>
        <a class="btn outline" href={back}>Autres gammes</a>
      </div>
    </div>
  );
}

function ConstSheet() {
  const [hide, setHide] = useState(false);
  const [mustOnly, setMustOnly] = useState(false);
  const [shown, setShown] = useState(() => new Set());
  const reveal = (id) => setShown((x) => { const n = new Set(x); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const list = CONSTANTS.filter((c) => !mustOnly || c.must);
  const print = () => printNode(<ConstPrint list={list} />, 'Constantes à connaître');
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/gammes?tab=physique">Physique express</Back>
          <h1>Constantes à connaître</h1>
        </div>
      </div>
      <div class="row wrap" style={{ gap: 8 }}>
        <button class={`chip-btn ${hide ? 'on' : ''}`} onClick={() => { setHide(!hide); setShown(new Set()); }}><Glyph e="🙈" /> Cacher les valeurs</button>
        <button class={`chip-btn ${mustOnly ? 'on' : ''}`} onClick={() => setMustOnly(!mustOnly)}>★ Par cœur seulement</button>
        <span class="grow" />
        <button class="btn ghost small" onClick={print}><Icon name="print" size={16} /> Imprimer</button>
        <a class="btn primary small" href="#/gammes/run?src=p:consts&n=10">Me tester</a>
      </div>
      {hide && <p class="tiny faint" style={{ margin: 0 }}>Touche une ligne pour voir la valeur.</p>}
      {CONST_CATS.map((cat) => {
        const items = list.filter((c) => c.cat === cat);
        if (!items.length) return null;
        return (
          <div>
            <div class="section-title"><h2>{cat}</h2></div>
            <div class="card const-list">
              {items.map((c) => {
                const vis = !hide || shown.has(c.id);
                return (
                  <button class={`const-row ${vis ? '' : 'masked'}`} onClick={() => hide && reveal(c.id)}>
                    <span class="const-sym"><M t={`$${c.sym}$`} /></span>
                    <span class="grow const-main">
                      <span class="small const-name">{c.must && <span class="const-star" title="À connaître par cœur">★</span>}{c.name}</span>
                      <span class="const-val">{vis ? <M t={`$${c.v}\\ ${c.unit}$`} /> : <span class="faint">• • •</span>}</span>
                      {vis && c.note && <span class="tiny faint"><M t={c.note} /></span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ConstPrint({ list }) {
  return (
    <div class="pr-doc">
      <h1>Constantes à connaître</h1>
      <p class="pr-sub">Physique-chimie · MPSI · ★ : à savoir par cœur</p>
      {CONST_CATS.map((cat) => {
        const items = list.filter((c) => c.cat === cat);
        if (!items.length) return null;
        return (
          <section>
            <h2>{cat}</h2>
            <table class="pr-table">
              <tbody>
                {items.map((c) => (
                  <tr>
                    <td class="pr-sym"><M t={`$${c.sym}$`} /></td>
                    <td>{c.must ? '★ ' : ''}{c.name}</td>
                    <td class="pr-val"><M t={`$${c.v}\\ ${c.unit}$`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );
      })}
    </div>
  );
}
