// Jeux : défi du jour (mêmes questions pour toute la classe, classement du jour) et
// jeux solo (Duel de courbes, Vrai ou faux, Memory, Pluie de calculs, Plus grand ?, L’intrus, Lettres en vrac), avec records personnels et de la classe.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, getState, addGame } from '../lib/store.js';
import { publishNow } from '../lib/social.js';
import { dailyQuestions, dailyPoints, dailyOf, DAILY_N, DAILY_SEC, vfStream, memoryDeck, memoryScore, MEMORY_THEMES, rainCalc, SOLO_GAMES, bestOf, duelStream, DUEL_SEC, approx, intrusRound, INTRUS_N, INTRUS_SEC, intrusPoints, anagramStream, ANAGRAM_SEC, anagramPoints } from '../lib/games.js';
import { mathToHtml } from '../components/MathText.jsx';
import { Tiles } from '../components/Columns.jsx';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { Confetti } from '../components/Toasts.jsx';
import { Mascot, mascotSay, MascotSpeech } from '../components/Mascot.jsx';
import { Courbes } from './Courbes.jsx';

const disp = (t) => (t.includes('$$') ? t : t.replace(/\$([^$]+)\$/g, (_, x) => `$\\displaystyle ${x}$`));
const M = ({ t, d, class: c = '' }) => <span class={`mt ${c}`} dangerouslySetInnerHTML={{ __html: mathToHtml(d ? disp(t) : t) }} />;
const fmt = (n) => Number(n || 0).toLocaleString('fr-FR');
const first = (name) => (name || 'Élève').split(' ')[0];

function useSessionMode() {
  useEffect(() => {
    document.body.classList.add('session-mode');
    return () => document.body.classList.remove('session-mode');
  }, []);
}

// ------------------------------------------------------------------ classements
/** Joueurs de la classe (moi compris, avec mes données locales les plus fraîches). */
function classPlayers(s) {
  const me = s.user?.uid;
  const members = (s.classroom?.members || []).filter((m) => m.stats?.games && m.uid !== me && !m.profile?.hidden);
  const mine = { uid: me || 'me', name: s.user?.name || 'Moi', photo: s.user?.photo, games: { day: s.today, daily: dailyOf(s.kv.games, s.today), best: Object.fromEntries(SOLO_GAMES.map((g) => [g.id, bestOf(s.kv.games, g.id)])) }, me: true };
  return [mine, ...members.map((m) => ({ uid: m.uid, name: m.name, photo: m.photo, games: m.stats.games }))];
}
export function dailyBoard(s) {
  return classPlayers(s).filter((p) => p.games?.day === s.today && p.games.daily).map((p) => ({ ...p, score: p.games.daily.score, ok: p.games.daily.ok })).sort((a, b) => b.score - a.score);
}
function classBest(s, id) {
  const list = classPlayers(s).filter((p) => !p.me && (p.games?.best?.[id] || 0) > 0).sort((a, b) => b.games.best[id] - a.games.best[id]);
  return list[0] ? { name: first(list[0].name), score: list[0].games.best[id] } : null;
}

function Board({ rows, unit = 'pts', limit = 10 }) {
  if (!rows.length) return null;
  return (
    <div class="g-board">
      {rows.slice(0, limit).map((p, i) => (
        <div class={`g-brow ${p.me ? 'me' : ''}`}>
          <span class="g-rank">{['🥇', '🥈', '🥉'][i] || i + 1}</span>
          <span class="grow small">{p.me ? 'Toi' : first(p.name)}</span>
          {p.ok != null && <span class="tiny faint">{p.ok}/{DAILY_N}</span>}
          <b class="small">{fmt(p.score)} {unit}</b>
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ hub
/** Carte du défi du jour + tuiles des jeux solo (utilisé dans Classe → Jeux et #/jeux). */
export function GamesHub({ children }) {
  const s = useStore();
  const done = dailyOf(s.kv.games, s.today);
  const board = dailyBoard(s);
  const inClass = !!s.kv.settings.classCode;
  return (
    <div class="stack fit">
      <a class="card g-daily half" href="#/jeux?game=daily">
        <div class="g-daily-top">
          <div>
            <div class="eyebrow">Défi du jour · {new Date(`${s.today}T12:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
            <h2>10 questions, les mêmes pour toute la classe</h2>
            <p class="small">{done ? `Ton score : ${fmt(done.score)} pts · ${done.ok}/${DAILY_N}` : 'Calcul, physique et anglais. Une seule tentative compte : à toi de jouer !'}</p>
          </div>
          <Mascot size={70} mood={done ? 'proud' : 'cheer'} animate={false} />
        </div>
        {inClass && board.length > 0 && (
          <div class="g-daily-board">
            {board.slice(0, 3).map((p, i) => <span class={p.me ? 'me' : ''}>{['🥇', '🥈', '🥉'][i]} {p.me ? 'Toi' : first(p.name)} <b>{fmt(p.score)}</b></span>)}
            {board.length > 3 && <span class="faint">+{board.length - 3}</span>}
          </div>
        )}
        <span class="btn primary g-daily-btn">{done ? 'Voir le classement' : 'Relever le défi'}</span>
      </a>
      {children}
      <div class="section-title"><h2>Jeux solo</h2><span class="small faint">records de la classe</span></div>
      <Tiles class="g-tiles" min={240}>
        {SOLO_GAMES.map((g) => {
          const mine = bestOf(s.kv.games, g.id);
          const cb = inClass ? classBest(s, g.id) : null;
          return (
            <a class={`card click g-tile g-${g.id}`} href={`#/jeux?game=${g.id}`}>
              <span class="g-ic"><Glyph e={g.icon} /></span>
              <span class="grow" style={{ minWidth: 0 }}>
                <b>{g.name}</b>
                <span class="tiny muted g-desc">{g.desc}</span>
                <span class="tiny g-recs">{mine ? <span><Glyph e="🏅" /> Toi : <b>{fmt(mine)}</b></span> : <span class="faint">Pas encore joué</span>}{cb && <span> · <Glyph e="👑" /> {cb.name} : <b>{fmt(cb.score)}</b></span>}</span>
              </span>
              <Icon name="chevron" size={18} />
            </a>
          );
        })}
      </Tiles>
    </div>
  );
}

/** Écran #/jeux : le hub (hors classe aussi) ou un jeu. */
export function Games({ query }) {
  const game = query.get('game');
  if (game === 'courbes') return <Courbes query={query} key={query.get('duel') || 'cb'} />;
  if (game === 'daily') return <Daily key={query.get('r') || 'd'} />;
  if (game === 'vf') return <VraiFaux key={query.get('r') || 'v'} />;
  if (game === 'memory') return <Memory key={query.get('r') || 'm'} />;
  if (game === 'rain') return <Rain key={query.get('r') || 'p'} />;
  if (game === 'duel') return <Duel key={query.get('r') || 'du'} />;
  if (game === 'intrus') return <Intrus key={query.get('r') || 'in'} />;
  if (game === 'anagram') return <Anagram key={query.get('r') || 'an'} />;
  return (
    <div class="stack">
      <div class="page-head"><div><Back href="#/outils?s=tout">Outils</Back><div class="eyebrow">Entraînement ludique</div><h1>Jeux</h1></div></div>
      <GamesHub>
        <a class="card click row g-live-link half" href="#/classe?tab=games" style={{ gap: 12 }}>
          <span class="g-ic"><Glyph e="🎮" /></span>
          <span class="grow"><b>Quiz en direct</b><br /><span class="tiny muted">Avec toute la classe, chacun sur son téléphone</span></span>
          <Icon name="chevron" size={18} />
        </a>
      </GamesHub>
    </div>
  );
}

const back = () => (history.length > 1 ? history.back() : (location.hash = '#/jeux'));
const again = (id) => { location.hash = `#/jeux?game=${id}&r=${Date.now()}`; };

function GameTop({ title, children, onQuit }) {
  return (
    <div class="session-top g-top">
      <button class="btn icon ghost" onClick={onQuit || back} aria-label="Quitter"><Icon name="close" size={22} /></button>
      <b class="small">{title}</b>
      <span class="grow" />
      {children}
    </div>
  );
}

function EndCard({ icon, title, sub, record, children, game }) {
  return (
    <div class="celebrate g-end">
      {record && <Confetti />}
      <div class="pop gm-big">{icon}</div>
      <h1>{title}</h1>
      {sub && <p class="muted">{sub}</p>}
      {children}
      <div class="stack" style={{ maxWidth: 360, margin: '18px auto 0' }}>
        {game && <button class="btn primary big" onClick={() => again(game)}>Rejouer</button>}
        <a class="btn outline" href="#/jeux">Autres jeux</a>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ défi du jour
function Daily() {
  useSessionMode();
  const s = useStore();
  const today = s.today;
  const qs = useMemo(() => dailyQuestions(today), [today]);
  const official = useMemo(() => dailyOf(getState().kv.games, today), []);
  const [phase, setPhase] = useState(official ? 'result' : 'intro');
  const [i, setI] = useState(0);
  const [ans, setAns] = useState([]);
  const [picked, setPicked] = useState(null);
  const [now, setNow] = useState(Date.now());
  const t0 = useRef(0);
  const [result, setResult] = useState(official ? { score: official.score, ok: official.ok, answers: official.answers || null, official: true } : null);
  const q = qs[i];
  const left = phase === 'play' && picked == null ? Math.max(0, DAILY_SEC - (now - t0.current) / 1000) : null;

  useEffect(() => { if (phase !== 'play') return; const id = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(id); }, [phase]);
  useEffect(() => { if (left === 0 && picked == null) choose(-1); }, [left]);
  const start = () => { setPhase('play'); setI(0); setAns([]); setPicked(null); t0.current = Date.now(); setNow(Date.now()); };
  const choose = (c) => {
    if (picked != null || phase !== 'play') return;
    const ms = Math.min(DAILY_SEC * 1000, Date.now() - t0.current);
    const good = c >= 0 && q.choices[c] === q.a;
    const a = [...ans, { c, ms, pts: dailyPoints(good, ms), good }];
    setAns(a); setPicked(c);
    setTimeout(() => {
      if (i + 1 >= qs.length) return finish(a);
      setI(i + 1); setPicked(null); t0.current = Date.now(); setNow(Date.now());
    }, good ? 700 : 1500);
  };
  const finish = (a) => {
    const score = a.reduce((x, y) => x + y.pts, 0), ok = a.filter((x) => x.good).length;
    const isOfficial = !dailyOf(getState().kv.games, today);
    addGame({ game: 'daily', score, ok, total: qs.length, official: isOfficial, answers: a.map((x) => x.c) });
    setResult({ score, ok, answers: a.map((x) => x.c), official: isOfficial });
    setPhase('result');
    if (isOfficial) publishNow().catch(() => {});
    mascotSay(null, ok >= 9 ? { mood: 'cheer', text: `${ok}/10 au défi du jour ! Le reste de la classe va transpirer.` } : ok >= 6 ? { mood: 'proud', text: `${ok}/10, joli ! Reviens demain pour un nouveau défi.` } : { mood: 'think', text: `${ok}/10 aujourd’hui. Regarde les corrections : demain, ça ira mieux.` });
  };
  useEffect(() => {
    const on = (e) => { if (phase === 'play' && ['1', '2', '3', '4'].includes(e.key)) choose(Number(e.key) - 1); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  if (phase === 'intro') {
    return (
      <div class="g-wrap">
        <GameTop title="Défi du jour" />
        <div class="g-intro">
          <MascotSpeech mood="cheer" text="10 questions, 20 secondes chacune. Plus tu réponds vite, plus tu marques. Seule ta première partie compte pour le classement !" />
          <div class="g-rules">
            <span>🧮 5 calculs</span><span><Glyph e="⚛️" /> 3 de physique</span><span><Glyph e="🇬🇧" /> 2 d’anglais</span>
          </div>
          <button class="btn primary big" onClick={start}>C’est parti !</button>
        </div>
      </div>
    );
  }
  if (phase === 'result') {
    const board = dailyBoard(s);
    const rank = board.findIndex((p) => p.me);
    return (
      <div class="g-wrap">
        <GameTop title="Défi du jour" />
        <EndCard icon={result.ok >= 8 ? '🏆' : result.ok >= 5 ? '⚡' : '💪'} title={`${fmt(result.score)} points`} sub={`${result.ok}/${DAILY_N} bonnes réponses${result.official ? '' : ' · partie pour le fun (ta première partie compte)'}`} record={result.ok >= 9 && result.official}>
          {s.kv.settings.classCode && (
            <div class="card g-card">
              <div class="row between"><b>Classement du jour</b>{rank >= 0 && <span class="tiny faint">{rank + 1}ᵉ sur {board.length}</span>}</div>
              {board.length > 1 ? <Board rows={board} /> : <p class="small muted" style={{ margin: '6px 0 0' }}>Tu es le premier ou la première à jouer aujourd’hui. Les scores de tes camarades s’afficheront ici.</p>}
            </div>
          )}
          {result.answers && (
            <div class="gm-mistakes">
              <div class="section-title"><h2>Les questions</h2></div>
              {qs.map((x, k) => {
                const c = result.answers[k];
                const good = c >= 0 && x.choices[c] === x.a;
                return (
                  <div class={`card gm-mis ${good ? 'g-good' : ''}`}>
                    <div class="tiny faint">{x.tag}</div>
                    <div class="small"><M t={x.q} /></div>
                    <div class="small gm-mis-a">{good ? <span class="ok">✓ <M t={x.a} d /></span> : <><span class="bad">✗ {c >= 0 ? <M t={x.choices[c]} d /> : 'pas de réponse'}</span><span class="ok">✓ <M t={x.a} d /></span></>}</div>
                  </div>
                );
              })}
            </div>
          )}
        </EndCard>
        <button class="btn ghost small" style={{ margin: '10px auto 24px', display: 'flex' }} onClick={start}>Rejouer pour le fun (ne compte pas)</button>
      </div>
    );
  }
  const a = ans[i];
  return (
    <div class="g-wrap">
      <GameTop title="Défi du jour"><span class="quiz-meta">{i + 1}/{qs.length}</span></GameTop>
      <div class="quiz">
        <div class={`progress ${left != null && left <= 5 ? 'hurry' : ''}`}><div style={{ width: `${left == null ? 0 : (left / DAILY_SEC) * 100}%`, transition: 'width .1s linear' }} /></div>
        <div class="row between"><span class="eyebrow">{q.tag}</span><span class="quiz-score">{fmt(ans.reduce((x, y) => x + y.pts, 0))} pts</span></div>
        <div class="card quiz-q" key={i}><M t={q.q} /></div>
        <div class="quiz-choices">
          {q.choices.map((c, k) => (
            <button class={`quiz-choice ${picked != null && c === q.a ? 'ok' : ''} ${picked === k && c !== q.a ? 'bad' : ''}`} disabled={picked != null && picked !== k && c !== q.a} onClick={() => choose(k)}>
              <span class="qc-k">{k + 1}</span><M t={c} d />
            </button>
          ))}
        </div>
        {a && <div class={`g-flash ${a.good ? 'ok' : 'ko'}`}>{a.good ? `+${a.pts}` : picked === -1 ? 'Temps écoulé' : 'Raté'}</div>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Vrai ou faux
const VF_SEC = 60;
function VraiFaux() {
  useSessionMode();
  const s = useStore();
  const next = useMemo(() => vfStream(), []);
  const [phase, setPhase] = useState('intro');
  const [item, setItem] = useState(null);
  const [st, setSt] = useState({ score: 0, ok: 0, total: 0, streak: 0, bestStreak: 0, mistakes: [] });
  const [flash, setFlash] = useState(null);
  const [now, setNow] = useState(Date.now());
  const t0 = useRef(0);
  const drag = useRef(null);
  const [dx, setDx] = useState(0);
  const [result, setResult] = useState(null);
  const prevBest = useMemo(() => bestOf(getState().kv.games, 'vf'), []);
  const left = phase === 'play' ? Math.max(0, VF_SEC - (now - t0.current) / 1000) : VF_SEC;
  const mult = Math.min(5, 1 + Math.floor(st.streak / 3));

  useEffect(() => { if (phase !== 'play') return; const id = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(id); }, [phase]);
  useEffect(() => { if (phase === 'play' && left <= 0) end(); }, [left]);
  const start = () => { setItem(next()); setSt({ score: 0, ok: 0, total: 0, streak: 0, bestStreak: 0, mistakes: [] }); t0.current = Date.now(); setNow(Date.now()); setPhase('play'); };
  const answer = (v) => {
    if (phase !== 'play' || !item) return;
    const good = v === item.truth;
    setSt((x) => {
      const streak = good ? x.streak + 1 : 0;
      const m = Math.min(5, 1 + Math.floor(x.streak / 3));
      return { score: x.score + (good ? 10 * m : 0), ok: x.ok + (good ? 1 : 0), total: x.total + 1, streak, bestStreak: Math.max(x.bestStreak, streak), mistakes: good ? x.mistakes : [...x.mistakes, item].slice(-12) };
    });
    if (!good) t0.current -= 3000; // pénalité : 3 secondes
    setFlash({ good, k: Date.now(), v });
    setDx(0);
    setItem(next());
  };
  const end = () => {
    setPhase('end');
    const r = { ...st, record: st.score > prevBest && st.score > 0 };
    setResult(r);
    if (st.total > 0) {
      addGame({ game: 'vf', score: st.score, ok: st.ok, total: st.total, streak: st.bestStreak });
      publishNow().catch(() => {});
      mascotSay(null, r.record ? { mood: 'wow', text: `Nouveau record : ${fmt(st.score)} points ! Combo max ×${Math.min(5, 1 + Math.floor(st.bestStreak / 3))}.` } : { mood: st.ok / st.total >= 0.8 ? 'proud' : 'think', text: st.ok / st.total >= 0.8 ? 'Quel œil ! Presque aucune erreur.' : 'Méfie-toi des signes et des facteurs : les pièges sont souvent là.' });
    }
  };
  useEffect(() => {
    const on = (e) => { if (e.key === 'ArrowLeft') answer(false); if (e.key === 'ArrowRight') answer(true); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  const pd = (e) => { drag.current = { x: e.clientX, id: e.pointerId }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const pm = (e) => { if (drag.current) setDx(e.clientX - drag.current.x); };
  const pu = () => { if (!drag.current) return; drag.current = null; if (dx > 70) answer(true); else if (dx < -70) answer(false); else setDx(0); };

  if (phase === 'intro') {
    return (
      <div class="g-wrap">
        <GameTop title="Vrai ou faux" />
        <div class="g-intro">
          <MascotSpeech mood="cheer" text="Une affirmation s’affiche : vraie ou fausse ? Tu as 60 secondes. 3 bonnes réponses d’affilée font monter le combo (jusqu’à ×5). Une erreur coûte 3 secondes !" />
          <div class="g-rules"><span>👈 Faux</span><span>Vrai 👉</span><span>⌨️ ← →</span></div>
          {prevBest > 0 && <p class="small faint center">Ton record : {fmt(prevBest)}</p>}
          <button class="btn primary big" onClick={start}>C’est parti !</button>
        </div>
      </div>
    );
  }
  if (phase === 'end') {
    return (
      <div class="g-wrap">
        <GameTop title="Vrai ou faux" />
        <EndCard game="vf" icon={result.record ? '🏆' : '⚖️'} title={result.record ? 'Nouveau record !' : `${fmt(result.score)} points`} sub={`${result.ok}/${result.total} justes · meilleure série : ${result.bestStreak}`} record={result.record}>
          {prevBest > 0 && !result.record && <p class="small faint">Ton record : {fmt(prevBest)}</p>}
          {result.mistakes.length > 0 && (
            <div class="gm-mistakes">
              <div class="section-title"><h2>Les pièges</h2><span class="small faint">{result.mistakes.length}</span></div>
              {result.mistakes.map((m) => (
                <div class="card gm-mis">
                  <div class="small"><M t={m.q} /></div>
                  <div class="small gm-mis-a">{m.truth ? <span class="bad">C’était vrai : <M t={m.a} d /></span> : <><span class="bad">✗ <M t={m.shown} d /></span><span class="ok">✓ <M t={m.a} d /></span></>}</div>
                </div>
              ))}
            </div>
          )}
        </EndCard>
      </div>
    );
  }
  return (
    <div class="g-wrap">
      <GameTop title="Vrai ou faux"><span class={`quiz-meta ${left <= 10 ? 'g-hurry' : ''}`}>{Math.ceil(left)} s</span></GameTop>
      <div class="vf">
        <div class="row between"><span class="quiz-score">{fmt(st.score)} pts</span><span class={`vf-combo m${mult}`} key={mult}>{mult > 1 ? `Combo ×${mult}` : `Série : ${st.streak}`}</span></div>
        <div class="progress"><div style={{ width: `${(left / VF_SEC) * 100}%`, transition: 'width .1s linear' }} /></div>
        <div class="vf-stage">
          {flash && <div class={`vf-flash ${flash.good ? 'ok' : 'ko'}`} key={flash.k}>{flash.good ? `+${10 * Math.min(5, 1 + Math.floor((st.streak - 1) / 3))}` : '−3 s'}</div>}
          {item && (
            <div class="card vf-card" key={item.q + item.shown} style={{ transform: `translateX(${dx}px) rotate(${dx / 14}deg)` }} onPointerDown={pd} onPointerMove={pm} onPointerUp={pu} onPointerCancel={pu}>
              <div class="vf-q"><M t={item.q} /></div>
              <div class="vf-eq">=</div>
              <div class="vf-a"><M t={item.shown} d /></div>
              <span class="vf-hint l" style={{ opacity: Math.max(0, -dx / 90) }}>FAUX</span>
              <span class="vf-hint r" style={{ opacity: Math.max(0, dx / 90) }}>VRAI</span>
            </div>
          )}
        </div>
        <div class="vf-btns">
          <button class="vf-btn no" onClick={() => answer(false)}><Icon name="close" size={26} stroke={3} /> Faux</button>
          <button class="vf-btn yes" onClick={() => answer(true)}><Icon name="check" size={26} stroke={3} /> Vrai</button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Memory
function Memory() {
  useSessionMode();
  const [theme, setTheme] = useState(() => localStorage.getItem('braise-mem-theme') || 'deriv');
  const [deck, setDeck] = useState(null);
  const [open, setOpen] = useState([]);
  const [found, setFound] = useState(() => new Set());
  const [moves, setMoves] = useState(0);
  const [wrong, setWrong] = useState(null);
  const [now, setNow] = useState(Date.now());
  const t0 = useRef(0);
  const [result, setResult] = useState(null);
  const prevBest = useMemo(() => bestOf(getState().kv.games, 'memory'), []);
  const th = MEMORY_THEMES.find((x) => x.id === theme);
  useEffect(() => { if (!deck || result) return; const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, [deck, result]);
  const start = () => { localStorage.setItem('braise-mem-theme', theme); setDeck(memoryDeck(theme)); setOpen([]); setFound(new Set()); setMoves(0); setResult(null); t0.current = Date.now(); setNow(Date.now()); };
  const flip = (c) => {
    if (wrong || found.has(c.pair) || open.some((o) => o.id === c.id) || open.length >= 2) return;
    const o = [...open, c];
    setOpen(o);
    if (o.length < 2) return;
    setMoves((m) => m + 1);
    if (o[0].pair === o[1].pair) {
      const f = new Set(found); f.add(c.pair);
      setTimeout(() => { setFound(f); setOpen([]); if (f.size === deck.length / 2) done(moves + 1); }, 380);
    } else {
      setWrong(o.map((x) => x.id));
      setTimeout(() => { setOpen([]); setWrong(null); }, 950);
    }
  };
  const done = (mv) => {
    const sec = Math.round((Date.now() - t0.current) / 1000);
    const score = memoryScore(sec, mv);
    const record = score > prevBest;
    setResult({ sec, moves: mv, score, record });
    addGame({ game: 'memory', score, theme, sec, moves: mv });
    publishNow().catch(() => {});
    mascotSay(null, record ? { mood: 'wow', text: `Record au Memory : ${fmt(score)} points en ${sec} s !` } : mv <= 8 ? { mood: 'proud', text: 'Quelle mémoire ! Presque aucun coup pour rien.' } : { mood: 'happy', text: 'Toutes les paires trouvées ! Rejoue pour faire mieux.' });
  };
  if (!deck) {
    return (
      <div class="g-wrap">
        <GameTop title="Memory" />
        <div class="g-intro">
          <MascotSpeech mood="think" text="Retourne les cartes deux par deux et retrouve les paires. Moins de coups et moins de temps = plus de points." />
          <div class="seg wide-seg">{MEMORY_THEMES.map((x) => <button class={theme === x.id ? 'on' : ''} onClick={() => setTheme(x.id)}><Glyph e={x.icon} /> {x.name}</button>)}</div>
          {prevBest > 0 && <p class="small faint center">Ton record : {fmt(prevBest)}</p>}
          <button class="btn primary big" onClick={start}>Distribuer les cartes</button>
        </div>
      </div>
    );
  }
  if (result) {
    return (
      <div class="g-wrap">
        <GameTop title="Memory" />
        <EndCard game="memory" icon={result.record ? '🏆' : '🃏'} title={result.record ? 'Nouveau record !' : `${fmt(result.score)} points`} sub={`${th.name} · ${result.moves} coups · ${result.sec} s`} record={result.record}>
          {prevBest > 0 && !result.record && <p class="small faint">Ton record : {fmt(prevBest)}</p>}
        </EndCard>
      </div>
    );
  }
  const sec = Math.round((now - t0.current) / 1000);
  return (
    <div class="g-wrap">
      <GameTop title={`Memory · ${th.name}`}><span class="quiz-meta">{sec} s · {moves} coups</span></GameTop>
      <div class="mem-grid">
        {deck.map((c) => {
          const up = found.has(c.pair) || open.some((o) => o.id === c.id);
          return (
            <button class={`mem-card ${up ? 'up' : ''} ${found.has(c.pair) ? 'found' : ''} ${wrong?.includes(c.id) ? 'wrong' : ''}`} onClick={() => flip(c)} aria-label={up ? 'Carte retournée' : 'Carte cachée'}>
              <span class="mem-in">
                <span class="mem-back"><span>🔥</span></span>
                <span class="mem-front"><span class="mem-side">{c.side === 'a' ? th.a : th.b}</span><M t={c.text} d={theme !== 'vocab'} /></span>
              </span>
            </button>
          );
        })}
      </div>
      <p class="tiny faint center">{found.size}/{deck.length / 2} paires · une paire = {th.a} et {th.b} qui vont ensemble</p>
    </div>
  );
}

// ------------------------------------------------------------------ Pluie de calculs
function Rain() {
  useSessionMode();
  const [phase, setPhase] = useState('intro');
  const [, setTick] = useState(0);
  const g = useRef(null);
  const [input, setInput] = useState('');
  const [shake, setShake] = useState(0);
  const [hit, setHit] = useState(0);
  const [result, setResult] = useState(null);
  const prevBest = useMemo(() => bestOf(getState().kv.games, 'rain'), []);
  const inputRef = useRef('');

  const start = () => {
    g.current = { drops: [], lives: 3, score: 0, popped: 0, level: 0, last: performance.now(), spawnIn: 300, id: 0, pops: [] };
    inputRef.current = ''; setInput('');
    setPhase('play');
  };
  useEffect(() => {
    if (phase !== 'play') return;
    let raf;
    const loop = (t) => {
      const G = g.current;
      const dt = Math.min(100, t - G.last); G.last = t;
      if (!document.hidden) {
        const fall = Math.max(4200, 9500 - G.level * 750);
        G.spawnIn -= dt;
        if (G.spawnIn <= 0 && G.drops.length < 6) {
          const c = rainCalc(G.level);
          G.drops.push({ id: ++G.id, ...c, x: 8 + Math.random() * 64, y: 0, fall });
          G.spawnIn = Math.max(1100, 2700 - G.level * 230) * (0.8 + Math.random() * 0.4);
        }
        for (const d of G.drops) d.y += dt / d.fall;
        const lost = G.drops.filter((d) => d.y >= 1);
        if (lost.length) {
          G.drops = G.drops.filter((d) => d.y < 1);
          G.lives -= lost.length;
          setHit(Date.now());
          try { navigator.vibrate?.(60); } catch { /* */ }
          if (G.lives <= 0) { over(); return; }
        }
        G.pops = G.pops.filter((p) => t - p.t < 600);
      }
      setTick((k) => k + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase]);
  const over = () => {
    const G = g.current;
    const record = G.score > prevBest && G.score > 0;
    setResult({ score: G.score, popped: G.popped, level: G.level + 1, record });
    setPhase('end');
    addGame({ game: 'rain', score: G.score, popped: G.popped, level: G.level + 1 });
    publishNow().catch(() => {});
    mascotSay(null, record ? { mood: 'wow', text: `Record : ${G.popped} gouttes éclatées ! Tu calcules comme une machine.` } : { mood: G.popped >= 15 ? 'proud' : 'happy', text: G.popped >= 15 ? 'Belle averse ! Le calcul mental, ça sert en colle.' : 'Les tables et les carrés, ça s’entretient. Retente !' });
  };
  const pop = (d) => {
    const G = g.current;
    G.drops = G.drops.filter((x) => x.id !== d.id);
    G.popped++; G.score += 10 + G.level * 3;
    G.level = Math.floor(G.popped / 8);
    G.pops.push({ x: d.x, y: d.y, t: performance.now(), pts: 10 + G.level * 3 });
    inputRef.current = ''; setInput('');
  };
  const check = (v, enter = false) => {
    const G = g.current;
    if (!G || phase !== 'play') return;
    const m = G.drops.filter((d) => String(d.a) === v).sort((a, b) => b.y - a.y);
    const longer = G.drops.some((d) => String(d.a) !== v && String(d.a).startsWith(v));
    if (m.length && (!longer || enter)) return pop(m[0]);
    if (enter || !G.drops.some((d) => String(d.a).startsWith(v))) { setShake(Date.now()); if (enter || v.length >= 4) { inputRef.current = ''; setInput(''); } }
  };
  const type = (k) => {
    if (phase !== 'play') return;
    if (k === '⌫') { inputRef.current = inputRef.current.slice(0, -1); setInput(inputRef.current); return; }
    if (k === 'ok') { check(inputRef.current, true); return; }
    if (inputRef.current.length >= 5) return;
    inputRef.current += k; setInput(inputRef.current);
    check(inputRef.current);
  };
  useEffect(() => {
    const on = (e) => { if (/^[0-9]$/.test(e.key)) type(e.key); else if (e.key === 'Backspace') type('⌫'); else if (e.key === 'Enter') type('ok'); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  if (phase === 'intro') {
    return (
      <div class="g-wrap">
        <GameTop title="Pluie de calculs" />
        <div class="g-intro">
          <MascotSpeech mood="cheer" text="Des calculs tombent du ciel ! Tape le résultat pour éclater la goutte avant qu’elle touche le sol. 3 vies, et ça accélère…" />
          <div class="g-rules"><span><Glyph e="➕" /> ✖️ ²</span><span>❤️❤️❤️</span><span>⌨️ chiffres</span></div>
          {prevBest > 0 && <p class="small faint center">Ton record : {fmt(prevBest)}</p>}
          <button class="btn primary big" onClick={start}>C’est parti !</button>
        </div>
      </div>
    );
  }
  if (phase === 'end') {
    return (
      <div class="g-wrap">
        <GameTop title="Pluie de calculs" />
        <EndCard game="rain" icon={result.record ? '🏆' : '🌧️'} title={result.record ? 'Nouveau record !' : `${fmt(result.score)} points`} sub={`${result.popped} gouttes éclatées · niveau ${result.level}`} record={result.record}>
          {prevBest > 0 && !result.record && <p class="small faint">Ton record : {fmt(prevBest)}</p>}
        </EndCard>
      </div>
    );
  }
  const G = g.current;
  return (
    <div class="g-wrap rain-wrap">
      <GameTop title="Pluie de calculs"><span class="rain-lives">{'❤️'.repeat(Math.max(0, G.lives))}{'🤍'.repeat(Math.max(0, 3 - G.lives))}</span></GameTop>
      <div class="row between"><span class="quiz-score">{fmt(G.score)} pts</span><span class="tiny faint">niveau {G.level + 1}</span></div>
      <div class={`rain-sky ${hit && Date.now() - hit < 400 ? 'hit' : ''}`}>
        {G.drops.map((d) => <div class="rain-drop" style={{ left: `${d.x}%`, top: `${d.y * 100}%` }}><span>{d.t}</span></div>)}
        {G.pops.map((p) => <div class="rain-pop" style={{ left: `${p.x}%`, top: `${p.y * 100}%` }}>+{p.pts}</div>)}
        <div class="rain-ground" />
      </div>
      <div class={`rain-input ${shake && Date.now() - shake < 350 ? 'shake' : ''}`}>{input || <span class="faint">?</span>}</div>
      <div class="rain-pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'ok'].map((k) => <button class={`rp ${k === 'ok' ? 'ok' : ''}`} onPointerDown={(e) => { e.preventDefault(); type(k); }}>{k === 'ok' ? '✓' : k}</button>)}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Plus grand ?
function Duel() {
  useSessionMode();
  const next = useMemo(() => duelStream(), []);
  const [phase, setPhase] = useState('intro');
  const [item, setItem] = useState(null);
  const [st, setSt] = useState({ score: 0, ok: 0, total: 0, streak: 0, bestStreak: 0, mistakes: [] });
  const [flash, setFlash] = useState(null);
  const [now, setNow] = useState(Date.now());
  const t0 = useRef(0);
  const [result, setResult] = useState(null);
  const prevBest = useMemo(() => bestOf(getState().kv.games, 'duel'), []);
  const left = phase === 'play' ? Math.max(0, DUEL_SEC - (now - t0.current) / 1000) : DUEL_SEC;
  const mult = Math.min(5, 1 + Math.floor(st.streak / 3));
  useEffect(() => { if (phase !== 'play') return; const id = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(id); }, [phase]);
  useEffect(() => { if (phase === 'play' && left <= 0) end(); }, [left]);
  const start = () => { setItem(next()); setSt({ score: 0, ok: 0, total: 0, streak: 0, bestStreak: 0, mistakes: [] }); t0.current = Date.now(); setNow(Date.now()); setPhase('play'); };
  const answer = (leftSide) => {
    if (phase !== 'play' || !item) return;
    const good = leftSide === item.left;
    setSt((x) => {
      const streak = good ? x.streak + 1 : 0;
      const m = Math.min(5, 1 + Math.floor(x.streak / 3));
      return { score: x.score + (good ? 10 * m : 0), ok: x.ok + (good ? 1 : 0), total: x.total + 1, streak, bestStreak: Math.max(x.bestStreak, streak), mistakes: good ? x.mistakes : [...x.mistakes, item].slice(-12) };
    });
    if (!good) t0.current -= 3000;
    setFlash({ good, k: Date.now(), side: leftSide ? 'l' : 'r' });
    setItem(next());
  };
  const end = () => {
    setPhase('end');
    const record = st.score > prevBest && st.score > 0;
    setResult({ ...st, record });
    if (st.total > 0) {
      addGame({ game: 'duel', score: st.score, ok: st.ok, total: st.total, streak: st.bestStreak });
      publishNow().catch(() => {});
      mascotSay(null, record ? { mood: 'wow', text: `Record : ${fmt(st.score)} points ! Ton sens des ordres de grandeur est redoutable.` } : { mood: st.ok / st.total >= 0.8 ? 'proud' : 'think', text: st.ok / st.total >= 0.8 ? 'Bien vu ! Les estimations rapides, ça sert en physique.' : 'Retiens quelques valeurs : ln 2 ≈ 0,693, √3 ≈ 1,732, π² ≈ 9,87…' });
    }
  };
  useEffect(() => {
    const on = (e) => { if (e.key === 'ArrowLeft') answer(true); if (e.key === 'ArrowRight') answer(false); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  if (phase === 'intro') {
    return (
      <div class="g-wrap">
        <GameTop title="Plus grand ?" />
        <div class="g-intro">
          <MascotSpeech mood="cheer" text="Deux nombres s’affichent : touche le plus grand ! 60 secondes, combo jusqu’à ×5, et une erreur coûte 3 secondes. Attention aux pièges : π² ou 10 ? ln 2 ou 0,7 ?" />
          <div class="g-rules"><span>👈 gauche</span><span>droite 👉</span><span>⌨️ ← →</span></div>
          {prevBest > 0 && <p class="small faint center">Ton record : {fmt(prevBest)}</p>}
          <button class="btn primary big" onClick={start}>C’est parti !</button>
        </div>
      </div>
    );
  }
  if (phase === 'end') {
    return (
      <div class="g-wrap">
        <GameTop title="Plus grand ?" />
        <EndCard game="duel" icon={result.record ? '🏆' : '⚔️'} title={result.record ? 'Nouveau record !' : `${fmt(result.score)} points`} sub={`${result.ok}/${result.total} justes · meilleure série : ${result.bestStreak}`} record={result.record}>
          {prevBest > 0 && !result.record && <p class="small faint">Ton record : {fmt(prevBest)}</p>}
          {result.mistakes.length > 0 && (
            <div class="gm-mistakes">
              <div class="section-title"><h2>Les pièges</h2><span class="small faint">{result.mistakes.length}</span></div>
              {result.mistakes.map((m) => (
                <div class="card gm-mis duel-mis">
                  <span class={m.left ? 'ok' : ''}><M t={m.l} d /> <span class="tiny faint">≈ {approx(m.lv)}</span></span>
                  <b>{m.left ? '>' : '<'}</b>
                  <span class={m.left ? '' : 'ok'}><M t={m.r} d /> <span class="tiny faint">≈ {approx(m.rv)}</span></span>
                </div>
              ))}
            </div>
          )}
        </EndCard>
      </div>
    );
  }
  return (
    <div class="g-wrap">
      <GameTop title="Plus grand ?"><span class={`quiz-meta ${left <= 10 ? 'g-hurry' : ''}`}>{Math.ceil(left)} s</span></GameTop>
      <div class="vf">
        <div class="row between"><span class="quiz-score">{fmt(st.score)} pts</span><span class={`vf-combo m${mult}`} key={mult}>{mult > 1 ? `Combo ×${mult}` : `Série : ${st.streak}`}</span></div>
        <div class="progress"><div style={{ width: `${(left / DUEL_SEC) * 100}%`, transition: 'width .1s linear' }} /></div>
        <p class="small muted center" style={{ margin: '6px 0 0' }}>Lequel est le plus grand ?</p>
        <div class="duel" key={item.l + item.r}>
          {flash && <div class={`vf-flash ${flash.good ? 'ok' : 'ko'}`} key={flash.k}>{flash.good ? `+${10 * Math.min(5, 1 + Math.floor((st.streak - 1) / 3))}` : '−3 s'}</div>}
          <button class="card duel-side l" onClick={() => answer(true)}><M t={item.l} d /></button>
          <span class="duel-vs">ou</span>
          <button class="card duel-side r" onClick={() => answer(false)}><M t={item.r} d /></button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ L'intrus
function Intrus() {
  useSessionMode();
  const [phase, setPhase] = useState('intro');
  const [rounds, setRounds] = useState([]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [st, setSt] = useState({ score: 0, ok: 0, log: [] });
  const [now, setNow] = useState(Date.now());
  const t0 = useRef(0);
  const [result, setResult] = useState(null);
  const prevBest = useMemo(() => bestOf(getState().kv.games, 'intrus'), []);
  const r = rounds[i];
  const ms = now - t0.current;
  const left = Math.max(0, INTRUS_SEC - ms / 1000);
  useEffect(() => { if (phase !== 'play' || pick != null) return; const id = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(id); }, [phase, i, pick]);
  useEffect(() => { if (phase === 'play' && pick == null && left <= 0) choose(-1); }, [left]);
  const start = () => { setRounds(Array.from({ length: INTRUS_N }, () => intrusRound())); setI(0); setPick(null); setSt({ score: 0, ok: 0, log: [] }); t0.current = Date.now(); setNow(Date.now()); setPhase('play'); };
  const choose = (k) => {
    if (pick != null || !r) return;
    const good = k === r.odd;
    const pts = intrusPoints(good, Date.now() - t0.current);
    setPick(k);
    const nst = { score: st.score + pts, ok: st.ok + (good ? 1 : 0), log: [...st.log, { ...r, k, good }] };
    setSt(nst);
    setTimeout(() => {
      if (i + 1 >= rounds.length) return finish(nst);
      setI(i + 1); setPick(null); t0.current = Date.now(); setNow(Date.now());
    }, good ? 1100 : 2600);
  };
  const finish = (x) => {
    const record = x.score > prevBest && x.score > 0;
    setResult({ ...x, record });
    setPhase('end');
    addGame({ game: 'intrus', score: x.score, ok: x.ok, total: INTRUS_N });
    publishNow().catch(() => {});
    mascotSay(null, record ? { mood: 'wow', text: `Record : ${fmt(x.score)} points ! Aucun intrus ne t’échappe.` } : { mood: x.ok >= 9 ? 'proud' : 'think', text: x.ok >= 9 ? 'Œil de lynx ! Tu as débusqué presque tous les intrus.' : 'Relis les explications : elles résument des propriétés à connaître.' });
  };
  useEffect(() => {
    const on = (e) => { if (phase === 'play' && /^[1-4]$/.test(e.key)) choose(Number(e.key) - 1); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  if (phase === 'intro') {
    return (
      <div class="g-wrap">
        <GameTop title="L’intrus" />
        <div class="g-intro">
          <MascotSpeech mood="think" text={`${INTRUS_N} manches : quatre propositions, trois partagent une propriété, la quatrième est l’intrus. Trouve-la en moins de ${INTRUS_SEC} secondes, plus tu es rapide, plus tu marques.`} />
          <div class="g-rules"><span><Glyph e="🕵️" /> 4 choix</span><span><Glyph e="⏱" /> {INTRUS_SEC} s</span><span>⌨️ 1-4</span></div>
          {prevBest > 0 && <p class="small faint center">Ton record : {fmt(prevBest)}</p>}
          <button class="btn primary big" onClick={start}>C’est parti !</button>
        </div>
      </div>
    );
  }
  if (phase === 'end') {
    const miss = result.log.filter((x) => !x.good);
    return (
      <div class="g-wrap">
        <GameTop title="L’intrus" />
        <EndCard game="intrus" icon={result.record ? '🏆' : '🕵️'} title={result.record ? 'Nouveau record !' : `${fmt(result.score)} points`} sub={`${result.ok}/${INTRUS_N} intrus démasqués`} record={result.record}>
          {prevBest > 0 && !result.record && <p class="small faint">Ton record : {fmt(prevBest)}</p>}
          {miss.length > 0 && (
            <div class="gm-mistakes">
              <div class="section-title"><h2>À retenir</h2><span class="small faint">{miss.length}</span></div>
              {miss.map((m) => (
                <div class="card gm-mis">
                  <div class="small"><b>{m.name}</b> · intrus : <M t={m.items[m.odd]} d /></div>
                  <div class="tiny muted">{m.why}</div>
                </div>
              ))}
            </div>
          )}
        </EndCard>
      </div>
    );
  }
  return (
    <div class="g-wrap">
      <GameTop title="L’intrus"><span class="quiz-meta">{i + 1}/{INTRUS_N}</span></GameTop>
      <div class="row between"><span class="quiz-score">{fmt(st.score)} pts</span><span class={`tiny ${left <= 4 && pick == null ? 'g-hurry' : 'faint'}`}>{pick == null ? `${Math.ceil(left)} s` : ''}</span></div>
      <div class="progress"><div style={{ width: `${(pick == null ? left / INTRUS_SEC : 0) * 100}%`, transition: 'width .1s linear' }} /></div>
      <p class="small muted center" style={{ margin: '10px 0 2px' }}>Critère : <b>{r.name}</b></p>
      <div class="intrus-grid" key={i}>
        {r.items.map((it, k) => (
          <button class={`card intrus-it ${pick != null ? (k === r.odd ? 'good' : k === pick ? 'bad' : 'dim') : ''}`} onClick={() => choose(k)}>
            <span class="intrus-n">{k + 1}</span><M t={it} d />
          </button>
        ))}
      </div>
      {pick != null && <div class={`card small center intrus-why ${pick === r.odd ? 'ok' : 'ko'}`}>{pick === r.odd ? '✓ Bien vu ! ' : pick < 0 ? '⏱ Temps écoulé. ' : '✗ Raté. '}{r.why}</div>}
    </div>
  );
}

// ------------------------------------------------------------------ Lettres en vrac
function Anagram() {
  useSessionMode();
  const next = useMemo(() => anagramStream(), []);
  const [phase, setPhase] = useState('intro');
  const [item, setItem] = useState(null);
  const [used, setUsed] = useState([]); // indices des lettres posées, dans l'ordre
  const [hints, setHints] = useState(0);
  const [st, setSt] = useState({ score: 0, words: 0, skipped: [], found: [] });
  const [shake, setShake] = useState(0);
  const [win, setWin] = useState(null);
  const [now, setNow] = useState(Date.now());
  const t0 = useRef(0);
  const [result, setResult] = useState(null);
  const prevBest = useMemo(() => bestOf(getState().kv.games, 'anagram'), []);
  const left = phase === 'play' ? Math.max(0, ANAGRAM_SEC - (now - t0.current) / 1000) : ANAGRAM_SEC;
  useEffect(() => { if (phase !== 'play') return; const id = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(id); }, [phase]);
  useEffect(() => { if (phase === 'play' && left <= 0) end(); }, [left]);
  const newWord = () => { setItem(next()); setUsed([]); setHints(0); };
  const start = () => { newWord(); setSt({ score: 0, words: 0, skipped: [], found: [] }); t0.current = Date.now(); setNow(Date.now()); setPhase('play'); };
  const typed = item ? used.map((k) => item.letters[k]).join('') : '';
  const place = (k) => {
    if (phase !== 'play' || win || used.includes(k)) return;
    const u = [...used, k];
    setUsed(u);
    if (u.length < item.word.length) return;
    const w = u.map((j) => item.letters[j]).join('');
    if (w === item.word) {
      const pts = anagramPoints(item.word.length, hints);
      setSt((x) => ({ ...x, score: x.score + pts, words: x.words + 1, found: [...x.found, item] }));
      setWin({ pts, k: Date.now() });
      setTimeout(() => { setWin(null); newWord(); }, 700);
    } else { setShake(Date.now()); setTimeout(() => setUsed([]), 350); }
  };
  const unplace = (pos) => { if (!win) setUsed(used.slice(0, pos)); };
  const hint = () => {
    if (!item || win) return;
    // garde le début juste, puis pose la lettre suivante
    let ok = 0;
    while (ok < used.length && item.letters[used[ok]] === item.word[ok]) ok++;
    const keep = used.slice(0, ok);
    const need = item.word[ok];
    const k = item.letters.findIndex((c, j) => c === need && !keep.includes(j));
    setHints((h) => h + 1);
    setUsed(keep);
    if (k >= 0) setTimeout(() => placeRef.current(k), 0);
  };
  const skip = () => { if (win) return; setSt((x) => ({ ...x, skipped: [...x.skipped, item].slice(-10) })); t0.current -= 5000; newWord(); };
  // place() lit `used` : après un indice, on pose la lettre une fois l'état à jour
  const placeRef = useRef(place); placeRef.current = place;
  const end = () => {
    setPhase('end');
    const record = st.score > prevBest && st.score > 0;
    setResult({ ...st, record, missed: item && !win ? [...st.skipped, item] : st.skipped });
    if (st.words > 0 || st.skipped.length) {
      addGame({ game: 'anagram', score: st.score, words: st.words });
      publishNow().catch(() => {});
      mascotSay(null, record ? { mood: 'wow', text: `Record : ${st.words} mots retrouvés ! Your vocabulary is impressive.` } : { mood: st.words >= 6 ? 'proud' : 'happy', text: st.words >= 6 ? 'Well done! Ces mots-là, tu les replaceras en colle.' : 'Chaque mot retrouvé est un mot qui reste. Retente !' });
    }
  };
  useEffect(() => {
    const on = (e) => {
      if (phase !== 'play' || !item) return;
      if (e.key === 'Backspace') { unplace(Math.max(0, used.length - 1)); return; }
      const c = e.key.toLowerCase();
      if (!/^[a-z]$/.test(c)) return;
      const k = item.letters.findIndex((x, j) => x === c && !used.includes(j));
      if (k >= 0) placeRef.current(k);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  if (phase === 'intro') {
    return (
      <div class="g-wrap">
        <GameTop title="Lettres en vrac" />
        <div class="g-intro">
          <MascotSpeech mood="cheer" text="Un mot anglais a perdu l’ordre de ses lettres ! Tu as sa traduction : remets les lettres dans l’ordre. 90 secondes, plus le mot est long, plus il rapporte. Un indice coûte quelques points, passer coûte 5 secondes." />
          <div class="g-rules"><span><Glyph e="🔤" /> lettres</span><span><Glyph e="💡" /> indice</span><span>⌨️ clavier</span></div>
          {prevBest > 0 && <p class="small faint center">Ton record : {fmt(prevBest)}</p>}
          <button class="btn primary big" onClick={start}>C’est parti !</button>
        </div>
      </div>
    );
  }
  if (phase === 'end') {
    return (
      <div class="g-wrap">
        <GameTop title="Lettres en vrac" />
        <EndCard game="anagram" icon={result.record ? '🏆' : '🔤'} title={result.record ? 'Nouveau record !' : `${fmt(result.score)} points`} sub={`${result.words} mot${result.words > 1 ? 's' : ''} retrouvé${result.words > 1 ? 's' : ''}`} record={result.record}>
          {prevBest > 0 && !result.record && <p class="small faint">Ton record : {fmt(prevBest)}</p>}
          {result.missed.length > 0 && (
            <div class="gm-mistakes">
              <div class="section-title"><h2>Les mots à revoir</h2><span class="small faint">{result.missed.length}</span></div>
              {result.missed.map((m) => <div class="card gm-mis small"><b>{m.word}</b> · {m.fr}</div>)}
            </div>
          )}
        </EndCard>
      </div>
    );
  }
  return (
    <div class="g-wrap">
      <GameTop title="Lettres en vrac"><span class={`quiz-meta ${left <= 10 ? 'g-hurry' : ''}`}>{Math.ceil(left)} s</span></GameTop>
      <div class="row between"><span class="quiz-score">{fmt(st.score)} pts</span><span class="tiny faint">{st.words} mot{st.words > 1 ? 's' : ''}</span></div>
      <div class="progress"><div style={{ width: `${(left / ANAGRAM_SEC) * 100}%`, transition: 'width .2s linear' }} /></div>
      <div class="card ana-clue">
        <span class="tiny faint">{item.theme}</span>
        <b>« {item.fr} »</b>
      </div>
      <div class={`ana-slots ${shake && Date.now() - shake < 350 ? 'shake' : ''} ${win ? 'win' : ''}`}>
        {item.word.split('').map((_, k) => <button class={`ana-slot ${typed[k] ? 'on' : ''}`} onClick={() => unplace(k)}>{typed[k] || ''}</button>)}
        {win && <span class="ana-pts" key={win.k}>+{win.pts}</span>}
      </div>
      <div class="ana-tiles">
        {item.letters.map((c, k) => <button class={`ana-tile ${used.includes(k) ? 'used' : ''}`} disabled={used.includes(k)} onClick={() => place(k)}>{c}</button>)}
      </div>
      <div class="row center" style={{ gap: 8, marginTop: 6 }}>
        <button class="btn small outline" onClick={hint}><Glyph e="💡" /> Indice</button>
        <button class="btn small ghost" onClick={() => setUsed([])}>Effacer</button>
        <button class="btn small ghost" onClick={skip}>Passer (−5 s)</button>
      </div>
    </div>
  );
}
