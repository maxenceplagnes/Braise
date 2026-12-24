// Classe → Jeux : quiz en direct. Un élève anime (il voit les questions et la
// progression), les autres répondent sur leur téléphone ; podium à la fin.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import * as sync from '../lib/sync.js';
import { useStore, getState, toast } from '../lib/store.js';
import { sendMessage } from '../lib/chat.js';
import { liveSources, sourceLabel, buildLive, liveScores, answerPoints, LIVE_DURS, LIVE_COUNTS } from '../lib/live.js';
import { mathToHtml } from '../components/MathText.jsx';
import { FramedAvatar } from '../components/Profile.jsx';
import { Sheet, Confetti } from '../components/Toasts.jsx';
import { Icon, Glyph, Lab, Back } from '../components/Icon.jsx';
import { mascotSay, MascotSpeech } from '../components/Mascot.jsx';
import { GamesHub } from './Games.jsx';

// d : formules en taille « display » (fractions lisibles dans les choix)
const disp = (t) => (t.includes('$$') ? t : t.replace(/\$([^$]+)\$/g, (_, x) => `$\\displaystyle ${x}$`));
const M = ({ t, d, class: c = '' }) => <span class={`mt ${c}`} dangerouslySetInnerHTML={{ __html: mathToHtml(d ? disp(t) : t) }} />;
const SHAPES = ['▲', '◆', '●', '■'];
const KEY = (id) => `braise-quiz-key:${id}`;
const quizUrl = (id) => `#/classe?tab=games&quiz=${encodeURIComponent(id)}`;
const fail = (e) => toast({ icon: '⚠️', title: 'Quiz indisponible', text: /permission/i.test(e?.message || '') ? 'Accès refusé : les règles Firestore du quiz sont-elles à jour ?' : e?.message || 'Erreur réseau' });

function useLive(fn, deps) {
  const [v, setV] = useState(undefined);
  useEffect(() => {
    let stop = null, on = true;
    fn((x) => on && setV(x)).then((u) => { if (on) stop = u; else u?.(); }).catch((e) => { fail(e); setV(null); });
    return () => { on = false; stop?.(); };
  }, deps);
  return v;
}

export function GamesPanel({ query }) {
  const s = useStore();
  const code = s.kv.settings.classCode;
  const id = query.get('quiz');
  const list = useLive((cb) => sync.watchQuizzes(code, cb, fail), [code]);
  const [setup, setSetup] = useState(false);
  if (id) return <QuizView id={id} />;
  const active = (list || []).filter((q) => q.state !== 'done');
  const done = (list || []).filter((q) => q.state === 'done' && q.kind !== 'courbes');
  return (
    <div style={{ marginTop: 12 }}>
    <GamesHub>
      <div class="section-title"><h2>En direct avec la classe</h2></div>
      <div class="card live-hero">
        <div class="live-hero-ic"><Glyph e="🎮" /></div>
        <div class="grow">
          <h2 style={{ margin: 0 }}>Quiz en direct</h2>
          <p class="small muted" style={{ margin: '4px 0 0' }}>Lance un quiz pour toute la classe : chacun répond sur son téléphone, les plus rapides marquent le plus de points. Parfait la veille d’une colle !</p>
        </div>
      </div>
      <button class="btn primary big" onClick={() => setSetup(true)}><Icon name="game" size={20} /> Lancer un quiz</button>
      {list === undefined && <div class="card center"><span class="spinner sm" /> </div>}
      {active.length > 0 && (
        <>
          <div class="section-title"><h2>En ce moment</h2></div>
          {active.map((q) => (q.kind === 'courbes' ? (
            <a class="card click row live-row" href={`#/jeux?game=courbes&duel=${encodeURIComponent(q.id)}`} style={{ gap: 12 }}>
              <span class="live-dot" />
              <div class="grow" style={{ minWidth: 0 }}>
                <b class="small"><Glyph e="📈" /> Duel de courbes</b>
                <div class="tiny muted">par {q.hostName} · {q.state === 'lobby' ? 'salle d’attente : rejoins vite !' : 'partie en cours'}</div>
              </div>
              <span class="btn small primary">{q.state === 'lobby' && q.host !== s.user.uid ? 'Rejoindre' : 'Voir'}</span>
            </a>
          ) : (
            <a class="card click row live-row" href={quizUrl(q.id)} style={{ gap: 12 }}>
              <span class="live-dot" />
              <div class="grow" style={{ minWidth: 0 }}>
                <b class="small">{q.mode === 'survie' && '💀 '}{q.title}</b>
                <div class="tiny muted">par {q.hostName} · {q.state === 'lobby' ? 'salle d’attente : rejoins vite !' : `question ${Math.min(q.idx + 1, q.n)} / ${q.n}`}</div>
              </div>
              <span class="btn small primary">{q.host === s.user.uid ? 'Animer' : 'Rejoindre'}</span>
            </a>
          )))}
        </>
      )}
      {done.length > 0 && (
        <>
          <div class="section-title"><h2>Terminés récemment</h2></div>
          {done.map((q) => (
            <a class="card click row live-row" href={quizUrl(q.id)} style={{ gap: 12 }}>
              <span><Glyph e="🏁" /></span>
              <div class="grow" style={{ minWidth: 0 }}><b class="small">{q.title}</b><div class="tiny muted">par {q.hostName} · voir le podium</div></div>
              <Icon name="chevron" size={16} />
            </a>
          ))}
        </>
      )}
      {list && !list.length && <p class="tiny faint center">Aucun quiz en cours. Lance le premier !</p>}
      {setup && <SetupSheet onClose={() => setSetup(false)} />}
    </GamesHub>
    </div>
  );
}

function SetupSheet({ onClose }) {
  const s = useStore();
  const groups = liveSources(s);
  const [src, setSrc] = useState(() => localStorage.getItem('braise-live-src') || 'm:mix');
  const [n, setN] = useState(10);
  const [dur, setDur] = useState(20);
  const [mode, setMode] = useState(() => localStorage.getItem('braise-live-mode') || 'classic');
  const [plays, setPlays] = useState(() => localStorage.getItem('braise-live-plays') !== '0');
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    localStorage.setItem('braise-live-src', src);
    localStorage.setItem('braise-live-mode', mode);
    localStorage.setItem('braise-live-plays', plays ? '1' : '0');
    try {
      const { questions, key } = buildLive(src, n, getState());
      if (questions.length < 3) { toast({ icon: '📭', title: 'Pas assez de questions dans cette source' }); setBusy(false); return; }
      const title = sourceLabel(src, s);
      const id = await sync.createQuiz(s.kv.settings.classCode, { host: s.user.uid, hostName: (s.user.name || 'Élève').split(' ')[0], title, src, questions, n: questions.length, dur, mode, hostPlays: plays, state: 'lobby', idx: -1, key: [] });
      localStorage.setItem(KEY(id), JSON.stringify(key));
      sendMessage({ text: `${mode === 'survie' ? '💀 Quiz survie' : '🎮 Je lance un quiz en direct'} : « ${title} » (${questions.length} questions). ${mode === 'survie' ? 'Une erreur et tu es éliminé·e. ' : ''}Rejoins-moi dans Classe → Jeux !` });
      onClose();
      location.hash = quizUrl(id);
    } catch (e) { fail(e); setBusy(false); }
  };
  return (
    <Sheet onClose={onClose}>
      <h2>Nouveau quiz</h2>
      <p class="small muted" style={{ marginTop: 2 }}>Tu animes : les questions s’affichent chez toi (projette ton écran ou lis-les à voix haute), la classe répond sur les téléphones.</p>
      <label class="row live-plays" style={{ gap: 10, marginTop: 8 }}>
        <input type="checkbox" checked={plays} onChange={(e) => setPlays(e.currentTarget.checked)} />
        <span class="small"><b>Je joue aussi</b><span class="tiny muted"> : tu réponds depuis ton écran et tu es au classement</span></span>
      </label>
      <div class="seg wide-seg" style={{ marginTop: 10 }}>
        <button class={mode === 'classic' ? 'on' : ''} onClick={() => setMode('classic')}><Glyph e="🎮" /> Classique</button>
        <button class={mode === 'survie' ? 'on' : ''} onClick={() => setMode('survie')}>💀 Survie</button>
      </div>
      <p class="tiny muted" style={{ margin: '6px 2px 0' }}>{mode === 'survie' ? 'Une mauvaise réponse (ou pas de réponse) et c’est l’élimination. Le dernier debout gagne !' : 'Tout le monde joue jusqu’au bout, les plus rapides marquent le plus.'}</p>
      <div class="live-src">
        {groups.map((g) => (
          <div>
            <div class="tiny faint" style={{ margin: '10px 2px 6px', fontWeight: 800 }}>{g.group}</div>
            <div class="row wrap" style={{ gap: 6 }}>
              {g.items.map((it) => <button class={`chip-btn ${src === it.id ? 'on' : ''}`} onClick={() => setSrc(it.id)}><span><Glyph e={it.icon} /></span> {it.name}</button>)}
            </div>
          </div>
        ))}
      </div>
      <div class="row between wrap" style={{ gap: 8, marginTop: 14 }}>
        <b class="small">Questions</b>
        <div class="seg small-seg">{LIVE_COUNTS.map((x) => <button class={n === x ? 'on' : ''} onClick={() => setN(x)}>{x}</button>)}</div>
      </div>
      <div class="row between wrap" style={{ gap: 8, marginTop: 8 }}>
        <b class="small">Temps par question</b>
        <div class="seg small-seg">{LIVE_DURS.map((x) => <button class={dur === x ? 'on' : ''} onClick={() => setDur(x)}>{x} s</button>)}</div>
      </div>
      <button class="btn primary big" style={{ marginTop: 16, width: '100%' }} disabled={busy} onClick={create}>{busy ? 'Création…' : 'Ouvrir la salle'}</button>
    </Sheet>
  );
}

/** Temps écoulé dans la question en cours (ms), robuste aux horloges décalées. */
function useQuestionClock(quiz) {
  const seen = useRef({});
  const [now, setNow] = useState(Date.now());
  const k = quiz && quiz.state === 'question' ? `${quiz.id}:${quiz.idx}` : null;
  if (k && !seen.current[k]) {
    const fromServer = quiz.qStart && Math.abs(Date.now() - quiz.qStart) < quiz.dur * 1000 + 3000 ? quiz.qStart : null;
    seen.current[k] = fromServer && fromServer < Date.now() ? fromServer : Date.now();
  }
  useEffect(() => {
    if (!k) return undefined;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [k]);
  return k ? { start: seen.current[k], elapsed: now - seen.current[k] } : { start: 0, elapsed: 0 };
}

function QuizView({ id }) {
  const s = useStore();
  const code = s.kv.settings.classCode;
  const me = s.user.uid;
  const quiz = useLive((cb) => sync.watchQuiz(code, id, cb, fail), [code, id]);
  const players = useLive((cb) => sync.watchPlayers(code, id, cb, fail), [code, id]) || [];
  const host = quiz?.host === me;
  const meP = players.find((p) => p.uid === me);
  const clock = useQuestionClock(quiz);
  const joining = useRef(false);
  useEffect(() => {
    if (!quiz || (host && quiz.hostPlays === false) || meP || joining.current || quiz.state === 'done') return;
    joining.current = true;
    const mine = s.classroom?.members?.find((m) => m.uid === me);
    sync.joinQuiz(code, id, me, { name: (s.user.name || 'Élève').slice(0, 40), photo: s.user.photo || null, joinedAt: Date.now(), frame: s.kv.settings.cosmetics?.frame || mine?.profile?.cosmetics?.frame || null, answers: {} }).catch(fail);
  }, [quiz?.id, host, !!meP]);
  useEffect(() => {
    document.body.classList.add('live-mode');
    return () => document.body.classList.remove('live-mode');
  }, []);

  if (quiz === undefined) return <div class="card center" style={{ marginTop: 16 }}><span class="spinner sm" /> Connexion au quiz…</div>;
  if (!quiz) return <div class="card" style={{ marginTop: 16 }}>Ce quiz n’existe plus. <a href="#/classe?tab=games">Retour aux jeux</a></div>;
  const back = <Back href="#/classe?tab=games">Jeux</Back>;
  return (
    <div class="live">
      <div class="row between" style={{ marginTop: 8 }}>
        {back}
        <span class="tiny faint">{quiz.title} · {quiz.state === 'lobby' ? 'salle d’attente' : quiz.state === 'done' ? 'terminé' : `${quiz.idx + 1} / ${quiz.n}`}</span>
      </div>
      {host ? <HostView quiz={quiz} players={players} me={meP} clock={clock} code={code} /> : <PlayerView quiz={quiz} players={players} me={meP} clock={clock} code={code} />}
    </div>
  );
}

const Avatars = ({ players }) => (
  <div class="live-players">
    {players.map((p) => <span class="live-player rise"><FramedAvatar m={{ uid: p.uid, name: p.name, photo: p.photo, profile: { cosmetics: { frame: p.frame } } }} size={34} /><span class="tiny">{(p.name || '').split(' ')[0]}</span></span>)}
  </div>
);

function Board({ scores, me, max = 5 }) {
  return (
    <div class="live-board">
      {scores.slice(0, max).map((p, i) => (
        <div class={`lb-row ${p.uid === me ? 'me' : ''} ${p.out != null ? 'out' : ''}`}>
          <span class="lb-rank">{p.out != null ? '💀' : i + 1}</span>
          <span class="grow small">{p.name}</span>
          {p.last > 0 && <span class="tiny lb-gain">+{p.last}</span>}
          <b class="small">{p.score}</b>
        </div>
      ))}
    </div>
  );
}

function Podium({ scores, me }) {
  const top = scores.slice(0, 3);
  const order = [top[1], top[0], top[2]];
  return (
    <div class="podium">
      {order.map((p, i) => p ? (
        <div class={`pod pod-${[2, 1, 3][i]} ${p.uid === me ? 'me' : ''}`}>
          <FramedAvatar m={{ uid: p.uid, name: p.name, photo: p.photo, profile: { cosmetics: { frame: p.frame } } }} size={[48, 60, 44][i]} />
          <b class="small">{(p.name || '').split(' ')[0]}</b>
          <span class="tiny">{p.score} pts</span>
          <div class="pod-bar">{['🥈', '🥇', '🥉'][i]}</div>
        </div>
      ) : <div class="pod empty" />)}
    </div>
  );
}

function Question({ quiz, clock }) {
  const q = quiz.questions[quiz.idx];
  const left = Math.max(0, quiz.dur - clock.elapsed / 1000);
  return (
    <>
      <div class="live-timer"><div style={{ width: `${(left / quiz.dur) * 100}%` }} /></div>
      <div class="card live-q"><M t={q.q} /></div>
      <div class="live-left">{Math.ceil(left)}</div>
    </>
  );
}

/** Réponse du joueur à la question en cours (animateur compris). */
function useAnswer(quiz, me, clock, code) {
  const s = useStore();
  const [sent, setSent] = useState({});
  const mine = me?.answers?.[quiz.idx] ?? sent[quiz.idx];
  const answer = (c) => {
    if (!me || mine != null || quiz.state !== 'question' || clock.elapsed > quiz.dur * 1000) return;
    const ans = { c, t: Math.max(0, Math.round(clock.elapsed)) };
    setSent((x) => ({ ...x, [quiz.idx]: ans }));
    if (navigator.vibrate) navigator.vibrate(30);
    sync.answerQuiz(code, quiz.id, s.user.uid, quiz.idx, ans).catch(fail);
  };
  return { mine, answer };
}

function HostView({ quiz, players, me, clock, code }) {
  const { mine, answer } = useAnswer(quiz, me, clock, code);
  const key = useMemo(() => { try { return JSON.parse(localStorage.getItem(KEY(quiz.id)) || 'null'); } catch { return null; } }, [quiz.id]);
  const busy = useRef(false);
  const up = async (patch) => { if (busy.current) return; busy.current = true; try { await sync.updateQuiz(code, quiz.id, patch); } catch (e) { fail(e); } finally { busy.current = false; } };
  const answered = players.filter((p) => p.answers?.[quiz.idx] != null).length;
  // fin de la question : temps écoulé ou tout le monde a répondu
  useEffect(() => {
    if (quiz.state !== 'question' || !key) return;
    if (clock.elapsed >= quiz.dur * 1000 + 600 || (players.length > 0 && answered >= players.length)) up({ state: 'reveal', key: key.slice(0, quiz.idx + 1) });
  }, [quiz.state, quiz.idx, Math.floor(clock.elapsed / 500), answered, players.length]);
  const scores = liveScores(quiz, players);
  const myScore = me && scores.find((p) => p.uid === me.uid);
  const others = players.filter((p) => p.uid !== quiz.host).length;
  if (!key) return <div class="card">Ce quiz a été créé sur un autre appareil : il ne peut être animé que depuis celui-ci. <button class="btn small ghost" onClick={() => up({ state: 'done' })}>Le terminer</button></div>;
  const survie = quiz.mode === 'survie';
  const alive = scores.filter((p) => p.out == null).length;
  const over = survie && quiz.state === 'reveal' && players.length > 0 && (alive === 0 || (alive === 1 && players.length > 1));
  const nextQ = () => (quiz.idx + 1 >= quiz.n || over ? up({ state: 'done' }) : up({ state: 'question', idx: quiz.idx + 1, qStart: 'now' }));

  if (quiz.state === 'lobby') {
    return (
      <div class="stack center">
        <h1 class="live-title">{quiz.title}</h1>
        <p class="muted small">{quiz.mode === 'survie' ? '💀 Mode survie · ' : ''}{quiz.n} questions · {quiz.dur} s par question</p>
        <div class="card"><b>{players.length} joueur{players.length > 1 ? 's' : ''} dans la salle{me ? ' (toi compris)' : ''}</b>{players.length ? <Avatars players={players} /> : null}{!others && <p class="small muted">En attente… Tes camarades ont reçu le message dans le chat.</p>}</div>
        <button class="btn primary big" disabled={!players.length} onClick={() => up({ state: 'question', idx: 0, qStart: 'now' })}>Lancer le quiz</button>
        <button class="btn ghost small" onClick={() => up({ state: 'done' })}>Annuler</button>
      </div>
    );
  }
  if (quiz.state === 'question') {
    const q = quiz.questions[quiz.idx];
    const canPlay = me && mine == null && clock.elapsed <= quiz.dur * 1000 && !(survie && myScore?.out != null);
    return (
      <div class="stack">
        <Question quiz={quiz} clock={clock} />
        <div class={`live-choices host ${me ? 'plays' : ''}`}>{q.choices.map((c, i) => (
          <button class={`lc lc-${i} ${mine?.c === i ? 'picked' : ''} ${mine != null && mine.c !== i ? 'dim' : ''}`} disabled={!canPlay} onClick={() => answer(i)}><span class="lc-s">{SHAPES[i]}</span><M t={c} d /></button>
        ))}</div>
        {me && <p class="tiny muted center" style={{ margin: 0 }}>{survie && myScore?.out != null ? '💀 Tu es éliminé·e, tu continues d’animer.' : mine != null ? '✓ Ta réponse est envoyée.' : 'Tu joues aussi : touche ta réponse.'}</p>}
        <div class="row between"><span class="small muted">{answered} / {players.length} réponse{answered > 1 ? 's' : ''}{survie ? ` · ${alive} en vie` : ''}</span><button class="btn small outline" onClick={() => up({ state: 'reveal', key: key.slice(0, quiz.idx + 1) })}>Arrêter le temps</button></div>
      </div>
    );
  }
  if (quiz.state === 'reveal') {
    const q = quiz.questions[quiz.idx], good = quiz.key[quiz.idx];
    const counts = q.choices.map((_, i) => players.filter((p) => p.answers?.[quiz.idx]?.c === i).length);
    const mx = Math.max(1, ...counts);
    return (
      <div class="stack">
        <div class="card live-q small-q"><M t={q.q} /></div>
        <div class="live-dist">
          {q.choices.map((c, i) => (
            <div class={`ld lc-${i} ${i === good ? 'good' : 'dim'}`}>
              <div class="ld-bar"><i style={{ height: `${(counts[i] / mx) * 100}%` }} /><b>{counts[i]}</b></div>
              <div class="ld-lbl"><span class="lc-s">{SHAPES[i]}</span>{i === good && ' ✓'}</div>
            </div>
          ))}
        </div>
        <div class="card small"><b>Réponse : </b><M t={q.choices[good]} d /></div>
        {me && <div class={`card small center live-mine ${answerPoints(mine, good, quiz.dur) ? 'ok' : 'ko'}`}>{answerPoints(mine, good, quiz.dur) ? `🎉 Bonne réponse ! +${answerPoints(mine, good, quiz.dur)}` : mine ? '😬 Raté pour toi' : '⏱ Tu n’as pas répondu'} · {myScore?.score ?? 0} pts</div>}
        {survie && <div class="card small center live-alive"><b>{alive}</b> survivant{alive > 1 ? 's' : ''} sur {players.length}{over && (alive ? ' : on a un gagnant !' : ' : tout le monde est tombé !')}</div>}
        <Board scores={scores} me={me?.uid} />
        <button class="btn primary big" onClick={nextQ}>{quiz.idx + 1 >= quiz.n || over ? 'Voir le podium 🏆' : 'Question suivante'}</button>
      </div>
    );
  }
  return <Results quiz={quiz} scores={scores} host={!me} />;
}

function PlayerView({ quiz, players, me, clock, code }) {
  const s = useStore();
  const { mine, answer } = useAnswer(quiz, me, clock, code);
  const scores = liveScores(quiz, players);
  const rank = scores.findIndex((p) => p.uid === s.user.uid);
  if (!me) return <div class="card center" style={{ marginTop: 16 }}>{quiz.state === 'done' ? <Results quiz={quiz} scores={scores} /> : <><span class="spinner sm" /> On t’ajoute à la salle…</>}</div>;
  if (quiz.state === 'lobby') {
    return (
      <div class="stack center">
        <h1 class="live-title">{quiz.title}</h1>
        <div class="card"><b>Tu es dans la salle ✓</b><p class="small muted" style={{ margin: '4px 0 0' }}>{quiz.hostName} va lancer le quiz. Garde l’écran allumé !</p><Avatars players={players} /></div>
      </div>
    );
  }
  const myScore = scores.find((p) => p.uid === s.user.uid);
  if (quiz.state === 'question' && quiz.mode === 'survie' && myScore?.out != null) {
    return (
      <div class="stack">
        <Question quiz={quiz} clock={clock} />
        <div class="card center live-wait live-out"><div class="live-big">💀</div><b>Éliminé·e à la question {myScore.out + 1}</b><p class="small muted">Regarde les survivants se battre… et retente ta chance au prochain quiz !</p></div>
      </div>
    );
  }
  if (quiz.state === 'question') {
    const q = quiz.questions[quiz.idx];
    const late = clock.elapsed > quiz.dur * 1000;
    return (
      <div class="stack">
        <Question quiz={quiz} clock={clock} />
        {mine != null || late ? (
          <div class="card center live-wait">{mine != null ? <><div class="live-big">✓</div><b>Réponse envoyée</b><p class="small muted">On attend les autres…</p></> : <><div class="live-big"><Glyph e="⏱" /></div><b>Temps écoulé</b></>}</div>
        ) : (
          <div class="live-choices">{q.choices.map((c, i) => <button class={`lc lc-${i}`} onClick={() => answer(i)}><span class="lc-s">{SHAPES[i]}</span><M t={c} d /></button>)}</div>
        )}
      </div>
    );
  }
  if (quiz.state === 'reveal') {
    const good = quiz.key[quiz.idx];
    const pts = answerPoints(mine, good, quiz.dur);
    return (
      <div class="stack">
        <div class={`card center live-res ${pts ? 'ok' : 'ko'}`}>
          <div class="live-big">{pts ? '🎉' : mine ? '😬' : '⏱'}</div>
          <h2 style={{ margin: 0 }}>{pts ? `Bonne réponse ! +${pts}` : mine ? 'Raté !' : 'Pas de réponse'}</h2>
          <p class="small" style={{ margin: '8px 0 0' }}>Réponse : <M t={quiz.questions[quiz.idx].choices[good]} d /></p>
          {quiz.mode === 'survie' && myScore && <p class="small" style={{ margin: '6px 0 0' }}><b>{myScore.out == null ? `Toujours en vie 💪 (${scores.filter((p) => p.out == null).length} survivant${scores.filter((p) => p.out == null).length > 1 ? 's' : ''})` : myScore.out === quiz.idx ? 'Éliminé·e 💀' : `Éliminé·e à la question ${myScore.out + 1}`}</b></p>}
          {rank >= 0 && <p class="small muted" style={{ margin: '6px 0 0' }}>Tu es {rank === 0 ? '1ᵉʳ·e 👑' : `${rank + 1}ᵉ`} sur {scores.length} · {scores[rank].score} pts</p>}
        </div>
        <Board scores={scores} me={s.user.uid} />
      </div>
    );
  }
  return <Results quiz={quiz} scores={scores} />;
}

function Results({ quiz, scores, host = false }) {
  const s = useStore();
  const me = s.user.uid;
  const rank = scores.findIndex((p) => p.uid === me);
  const said = useRef(false);
  useEffect(() => {
    if (said.current || host || rank < 0) return;
    said.current = true;
    if (rank === 0) mascotSay('quiz-win');
  }, [rank]);
  return (
    <div class="stack center">
      {scores.length > 0 && <Confetti />}
      <h1 class="live-title"><Lab t={quiz.mode === 'survie' ? '💀 Fin de la survie' : '🏁 Podium'} /></h1>
      {quiz.mode === 'survie' && scores[0] && <p class="small muted">{scores[0].out == null ? `${(scores[0].name || '').split(' ')[0]} a survécu jusqu’au bout !` : `Dernier debout : ${(scores[0].name || '').split(' ')[0]}`}</p>}
      {scores.length ? <Podium scores={scores} me={me} /> : <p class="muted">Personne n’a joué.</p>}
      {rank >= 0 && <MascotSpeech kind={rank === 0 ? 'quiz-win' : 'quiz-done'} size={90} text={rank === 0 ? undefined : `${rank + 1}ᵉ sur ${scores.length}, avec ${scores[rank].correct} bonne${scores[rank].correct > 1 ? 's' : ''} réponse${scores[rank].correct > 1 ? 's' : ''} sur ${quiz.n}. Bien joué !`} />}
      {scores.length > 3 && <Board scores={scores} me={me} max={20} />}
      <a class="btn primary" href="#/classe?tab=games">Retour aux jeux</a>
    </div>
  );
}
