// Mode concentration : grand minuteur, choix du rythme, séances du jour ;
// plus le petit minuteur de la barre latérale et la pastille flottante.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useStore, logFocus, toast } from '../lib/store.js';
import {
  useFocus, remaining, mmss, startWork, pause, resume, stop, tick, resetCycle,
  PRESETS, focusPrefs, setFocusPreset, setCustomDurations, WORK_RANGE, BREAK_RANGE, focusSound, setFocusSound, LONG_EVERY, notify, chime, ambiencePrefs, setAmbience,
} from '../lib/focus.js';
import { SOUNDS, MUSICS, previewSound, stopSound, nowPlaying, prepareSound } from '../lib/ambience.js';
import { addDays } from '../lib/dates.js';
import { Tiles } from '../components/Columns.jsx';
import { Icon, Glyph, Back } from '../components/Icon.jsx';

const PHASE = { work: 'Concentration', break: 'Pause', idle: 'Prêt' };

/** Fait avancer le minuteur où que l'on soit dans l'appli (et dans le titre de l'onglet). */
export function FocusRunner() {
  const st = useFocus();
  useEffect(() => {
    const run = () => tick(logFocus, (ended, next) => {
      chime();
      if (ended === 'work') {
        const long = next.long;
        notify('Séance terminée 🍅', long ? 'Grande pause bien méritée.' : 'Pause de quelques minutes : lève-toi, bois un verre d’eau.');
        toast({ icon: '☕', title: long ? 'Grande pause !' : 'Pause !', text: 'Le minuteur de pause est lancé.', duration: 4000 });
      } else {
        notify('Pause terminée', 'On reprend ? Lance la séance suivante.');
        toast({ icon: '🔥', title: 'Pause terminée', text: 'Lance la séance suivante quand tu es prêt·e.', duration: 5000 });
      }
    });
    run();
    const id = setInterval(run, 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const base = 'Epsilon';
    document.title = st.phase === 'idle' ? base : `${st.paused ? '⏸' : st.phase === 'work' ? '🍅' : '☕'} ${mmss(remaining(st))} · ${base}`;
  });
  return null;
}

// ---------------- Écran de veille du minuteur ----------------
// Après une minute sans toucher l'écran (minuteur lancé, écran Concentration ouvert) : tout devient
// noir sauf le cercle et le temps restant, et le téléphone ne se met pas en veille.
const DIM_AFTER = 60000;
const NIGHT_KEY = 'braise-focus-night';
const nightOn = () => { try { return localStorage.getItem(NIGHT_KEY) !== '0'; } catch { return true; } };
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Empêche la mise en veille de l'écran tant que `on` (API Wake Lock ; sur iPhone, en plus, une
 *  vidéo noire muette de 1,6 Ko en boucle, car l'API n'y suffit pas toujours dans l'appli installée). */
function useKeepAwake(on) {
  useEffect(() => {
    if (!on) return undefined;
    let lock = null, video = null, dead = false;
    const playVideo = () => {
      if (!video) {
        video = document.createElement('video');
        video.setAttribute('playsinline', ''); video.setAttribute('muted', ''); video.setAttribute('aria-hidden', 'true');
        video.muted = true; video.loop = true; video.src = './keepawake.mp4';
        video.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0.01;pointer-events:none;z-index:-1';
        document.body.appendChild(video);
      }
      video.play().catch(() => {});
    };
    const get = async () => {
      if (dead || document.visibilityState !== 'visible') return;
      let ok = false;
      if ('wakeLock' in navigator && !(lock && !lock.released)) {
        try { lock = await navigator.wakeLock.request('screen'); ok = true; if (dead) lock.release().catch(() => {}); } catch { /* refusé (mode économie d'énergie…) */ }
      } else if (lock && !lock.released) ok = true;
      if (!ok || isIOS()) playVideo();
    };
    get();
    const vis = () => { if (document.visibilityState === 'visible') get(); };
    document.addEventListener('visibilitychange', vis);
    return () => {
      dead = true;
      document.removeEventListener('visibilitychange', vis);
      lock?.release?.().catch(() => {});
      if (video) { video.pause(); video.removeAttribute('src'); video.load(); video.remove(); }
    };
  }, [on]);
}

const reducedMotion = () => matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const NC_EASE = 'cubic-bezier(.22,.8,.24,1)';

/**
 * Écran noir : seulement le cercle qui avance et le temps restant. Toucher pour revenir.
 * Le cadran du menu glisse jusqu'au centre pendant que l'écran s'éteint, et y retourne au réveil
 * (même police, mêmes proportions : c'est le même minuteur, en veille).
 */
function NightClock({ st, left, total, from, onWake }) {
  const pct = Math.max(0, Math.min(1, 1 - left / total));
  const brk = st.phase === 'break';
  // petit décalage chaque minute : rien ne reste figé au même pixel (écrans OLED)
  const m = Math.floor(Date.now() / 60000);
  const dx = ((m % 5) - 2) * 4, dy = ((Math.floor(m / 5) % 5) - 2) * 4;
  const root = useRef(null), dial = useRef(null), center = useRef(null), timeEl = useRef(null), labelEl = useRef(null);
  const leaving = useRef(false);
  const [lit, setLit] = useState(true); // couleurs du menu au début de l'entrée et à la fin de la sortie
  const [phase, setPhase] = useState('in');

  // transform qui pose le cadran de veille exactement sur celui du menu
  // (et le décalage du texte : dans le menu, le temps est un peu plus haut, au-dessus des HX)
  const flip = () => {
    const a = from.current?.getBoundingClientRect(), b = dial.current?.getBoundingClientRect();
    if (!a?.width || !b?.width) return null;
    const s = a.width / b.width;
    const cax = a.left + a.width / 2, cay = a.top + a.height / 2, cbx = b.left + b.width / 2, cby = b.top + b.height / 2;
    let text = 'none';
    const ta = from.current.querySelector('.focus-time')?.getBoundingClientRect(), tb = timeEl.current?.getBoundingClientRect();
    if (ta && tb) {
      const ox = ta.left + ta.width / 2 - (cax + s * (tb.left + tb.width / 2 - cbx));
      const oy = ta.top + ta.height / 2 - (cay + s * (tb.top + tb.height / 2 - cby));
      text = `translate(${ox / s}px, ${oy / s}px)`;
    }
    return { dial: `translate(${cax - cbx}px, ${cay - cby}px) scale(${s})`, text };
  };

  useEffect(() => {
    const metas = [...document.querySelectorAll('meta[name="theme-color"]')];
    const old = metas.map((x) => x.content);
    metas.forEach((x) => { x.content = '#000000'; });
    return () => metas.forEach((x, i) => { x.content = old[i]; });
  }, []);

  useLayoutEffect(() => {
    // textes à la taille de ceux du menu, à l'échelle du grand cadran
    const a = from.current, b = dial.current;
    if (a && b) {
      const k = b.getBoundingClientRect().width / (a.getBoundingClientRect().width || 1);
      const t = a.querySelector('.focus-time'), e = a.querySelector('.eyebrow');
      if (t && timeEl.current) timeEl.current.style.fontSize = `${parseFloat(getComputedStyle(t).fontSize) * k}px`;
      if (e && labelEl.current) labelEl.current.style.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * k}px`;
    }
    if (reducedMotion()) { setLit(false); setPhase('on'); return; }
    const t = flip();
    root.current.animate([{ backgroundColor: 'rgba(0,0,0,0)' }, { backgroundColor: '#000' }], { duration: 1000, easing: 'ease-in-out' });
    if (t) {
      dial.current.animate([{ transform: t.dial }, { transform: 'none' }], { duration: 900, easing: NC_EASE });
      center.current.animate([{ transform: t.text }, { transform: 'none' }], { duration: 900, easing: NC_EASE });
    }
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setLit(false)));
    const done = setTimeout(() => setPhase('on'), 900);
    return () => { cancelAnimationFrame(r); clearTimeout(done); };
  }, []);

  const wake = () => {
    if (leaving.current) return;
    leaving.current = true;
    if (reducedMotion()) { onWake(); return; }
    const t = flip();
    setLit(true);
    setPhase('out');
    root.current.animate([{ backgroundColor: '#000' }, { backgroundColor: 'rgba(0,0,0,0)' }], { duration: 700, easing: 'ease-in-out', fill: 'forwards' });
    if (t) {
      dial.current.animate([{ transform: 'none' }, { transform: t.dial }], { duration: 700, easing: NC_EASE, fill: 'forwards' });
      center.current.animate([{ transform: 'none' }, { transform: t.text }], { duration: 700, easing: NC_EASE, fill: 'forwards' });
    }
    setTimeout(onWake, 700);
  };

  const color = lit ? (brk ? 'var(--mint)' : 'var(--primary-2)') : (brk ? '#3f9e7d' : '#4a6fd1');
  return (
    <div ref={root} class={`night-clock ${brk ? 'break' : ''} ${lit ? 'lit' : ''} nc-${phase}`} role="button" tabIndex={0} aria-label="Minuteur. Touche pour revenir." onClick={wake} onKeyDown={wake}>
      <div class="nc-shift" style={{ transform: `translate(${dx}px, ${dy}px)` }}>
        <div class="nc-dial" ref={dial}>
          <Ring value={pct} size={300} stroke={10} color={color} track={lit ? 'var(--surface-2)' : '#151821'} />
          <div class="nc-center" ref={center}>
            <div class="nc-label eyebrow" ref={labelEl}>{brk ? (st.long ? 'Grande pause' : 'Pause') : 'Concentration'}<span class="nc-pct"> · {Math.round(pct * 100)} %</span></div>
            <div class="nc-time focus-time" ref={timeEl}>{mmss(left)}</div>
          </div>
        </div>
      </div>
      <div class="nc-hint">Touche l’écran pour revenir</div>
    </div>
  );
}

function Ring({ value, size = 260, stroke = 14, color, track = 'var(--surface-2)' }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} class="focus-ring">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke-width={stroke} style={{ stroke: track, transition: 'stroke .9s ease' }} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke-width={stroke} stroke-linecap="round"
        stroke-dasharray={c} stroke-dashoffset={c * (1 - value)} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ stroke: color, transition: 'stroke-dashoffset 1s linear, stroke .9s ease' }} />
    </svg>
  );
}

export function Controls({ st, compact = false }) {
  const sm = compact ? 'small' : '';
  if (st.phase === 'idle') {
    return <button class={`btn primary ${sm}`} onClick={startWork}><Icon name="play" size={compact ? 14 : 18} fill stroke={0} /> {st.ready ? 'Séance suivante' : 'Démarrer'}</button>;
  }
  return (
    <div class="row" style={{ gap: 8, justifyContent: 'center' }}>
      {st.paused
        ? <button class={`btn primary ${sm}`} onClick={resume}><Icon name="play" size={compact ? 14 : 18} fill stroke={0} /> Reprendre</button>
        : <button class={`btn outline ${sm}`} onClick={pause}><Glyph e="⏸" /> Pause</button>}
      {st.phase === 'break'
        ? <button class={`btn ghost ${sm}`} onClick={startWork} title="Passer la pause">Passer ⏭</button>
        : <button class={`btn ghost ${sm}`} onClick={() => stop(logFocus)} title="Arrêter (le temps déjà fait compte)"><Icon name="stop" size={compact ? 14 : 16} /> {compact ? '' : 'Arrêter'}</button>}
    </div>
  );
}

/** Durée en minutes, réglable avec − / + (appui : ±step) ou en tapant le nombre. */
function MinStepper({ label, value, range, step, onChange }) {
  const [txt, setTxt] = useState(String(value));
  useEffect(() => { setTxt(String(value)); }, [value]);
  const bump = (d) => {
    // − / + : multiples du pas (27 → 30 avec +5, → 25 avec −5), jamais hors des bornes
    const next = d > 0 ? Math.floor(value / step) * step + step : Math.ceil(value / step) * step - step;
    onChange(Math.min(range[1], Math.max(range[0], next)));
  };
  const commit = () => { const n = parseInt(txt, 10); if (Number.isFinite(n)) onChange(n); else setTxt(String(value)); };
  return (
    <div class="min-stepper">
      <span class="small">{label}</span>
      <div class="row" style={{ gap: 6 }}>
        <button class="btn icon outline" onClick={() => bump(-1)} disabled={value <= range[0]} aria-label={`${label} : moins`}>−</button>
        <label class="ms-val"><input type="number" inputMode="numeric" min={range[0]} max={range[1]} value={txt} aria-label={`${label} (minutes)`}
          onInput={(e) => setTxt(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /> min</label>
        <button class="btn icon outline" onClick={() => bump(1)} disabled={value >= range[1]} aria-label={`${label} : plus`}>+</button>
      </div>
    </div>
  );
}

export function Focus() {
  const st = useFocus();
  const focus = useStore((s) => s.kv.focus || []);
  const today = useStore((s) => s.today);
  const prefs = focusPrefs();
  const left = remaining(st);
  const total = st.total || prefs.work * 60000;
  const color = st.phase === 'break' ? 'var(--mint)' : 'var(--primary-2)';
  const todays = focus.filter((f) => !f.deleted && f.day === today);
  const minToday = todays.reduce((a, f) => a + f.min, 0);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const minWeek = focus.filter((f) => !f.deleted && f.day >= week[0]).reduce((a, f) => a + f.min, 0);
  const perDay = week.map((d) => focus.filter((f) => !f.deleted && f.day === d).reduce((a, f) => a + f.min, 0));
  const maxDay = Math.max(30, ...perDay);
  const DAYS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  // écran de veille et écran toujours allumé pendant que le minuteur tourne
  const [night, setNight] = useState(nightOn);
  const [dim, setDim] = useState(false);
  const dialRef = useRef(null);
  const running = st.phase !== 'idle' && !st.paused;
  useKeepAwake(running && night);
  useEffect(() => {
    if (!running || !night) { setDim(false); return undefined; }
    let t;
    const arm = () => { clearTimeout(t); t = setTimeout(() => setDim(true), DIM_AFTER); };
    const evs = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    arm();
    evs.forEach((e) => addEventListener(e, arm, { passive: true, capture: true }));
    return () => { clearTimeout(t); evs.forEach((e) => removeEventListener(e, arm, { capture: true })); };
  }, [running, night]);
  const toggleNight = () => { const v = !night; setNight(v); try { localStorage.setItem(NIGHT_KEY, v ? '1' : '0'); } catch { /* */ } };

  return (
    <div class="focus-page">
      {dim && running && <NightClock st={st} left={left} total={total} from={dialRef} onWake={() => setDim(false)} />}
      <div class="page-head">
        <div>
          <Back href="#/" mobile>Aujourd’hui</Back>
          <div class="eyebrow">Mode concentration</div>
          <h1>Une chose à la fois</h1>
        </div>
      </div>
      <div class="focus-grid">
        <div class="focus-left">
        <section class={`card focus-main ${st.phase}`}>
          <div class={`focus-dial ${dim && running ? 'nc-away' : ''}`} ref={dialRef}>
            <Ring value={st.phase === 'idle' ? 0 : 1 - left / total} color={color} />
            <div class="focus-center">
              <div class="eyebrow">{st.phase === 'break' ? (st.long ? 'Grande pause' : 'Pause') : PHASE[st.phase]}{st.paused ? ' · en pause' : ''}</div>
              <div class="focus-time">{mmss(st.phase === 'idle' ? prefs.work * 60000 : left)}</div>
              {st.phase === 'work' && <div class="focus-hx" title="1 HX toutes les 5 minutes">🪙 +{Math.floor((total - left) / 60000 / 5)} HX</div>}
              <div class="focus-dots" title={`Grande pause après ${LONG_EVERY} séances`}>
                {Array.from({ length: LONG_EVERY }, (_, i) => <i class={i < (st.cycle || 0) % LONG_EVERY || (st.phase === 'break' && st.long) ? 'on' : ''} />)}
              </div>
            </div>
          </div>
          <Controls st={st} />
          {st.phase === 'work' && <div class="small muted center" style={{ marginTop: 12 }}>Téléphone retourné, une seule tâche. Tu peux naviguer dans Epsilon, le minuteur continue.</div>}
          {st.phase === 'break' && <div class="small muted center" style={{ marginTop: 12 }}>Lève-toi, étire-toi, bois un verre d’eau. Pas d’écran si tu peux 🙂</div>}
          {st.phase === 'idle' && (
            <div class="stack" style={{ gap: 10, marginTop: 18, alignItems: 'center' }}>
              <div class="seg focus-presets">
                {PRESETS.map((p) => <button class={prefs.id === p.id ? 'on' : ''} onClick={() => setFocusPreset(p.id)}>{p.label}</button>)}
                <button class={prefs.id === 'perso' ? 'on' : ''} onClick={() => setFocusPreset('perso')}>Perso</button>
              </div>
              {prefs.id === 'perso' && (
                <div class="focus-custom">
                  <MinStepper label="Concentration" value={prefs.work} range={WORK_RANGE} step={5} onChange={(v) => setCustomDurations({ work: v })} />
                  <MinStepper label="Pause" value={prefs.brk} range={BREAK_RANGE} step={1} onChange={(v) => setCustomDurations({ brk: v })} />
                </div>
              )}
              <div class="tiny faint">{prefs.id === 'perso' ? 'Règle les minutes avec − / + ou tape la durée' : 'minutes de travail / de pause'} · grande pause de {prefs.long} min toutes les {LONG_EVERY} séances</div>
            </div>
          )}
        </section>
        <AmbienceCard st={st} />
        </div>

        <aside class="stack focus-side">
          <div class="stats focus-stats">
            <div class="stat"><span>Aujourd’hui</span><b>{minToday} min</b><em>{todays.filter((f) => f.full).length} séance{todays.filter((f) => f.full).length > 1 ? 's' : ''} 🍅</em></div>
            <div class="stat"><span>7 derniers jours</span><b>{Math.floor(minWeek / 60)} h {String(minWeek % 60).padStart(2, '0')}</b><em>de concentration</em></div>
          </div>
          <div class="card">
            <b class="small">Ta semaine</b>
            <div class="focus-week">
              {week.map((d, i) => (
                <div class={d === today ? 'today' : ''} title={`${perDay[i]} min`}>
                  <span class="fw-bar"><i style={{ height: `${(perDay[i] / maxDay) * 100}%` }} /></span>
                  <span class="tiny">{DAYS[new Date(d + 'T12:00').getDay()]}</span>
                </div>
              ))}
            </div>
          </div>
          <div class="card">
            <b class="small">Pendant la séance</b>
            <div class="stack" style={{ gap: 8, marginTop: 10 }}>
              <a class="btn outline small" href="#/session"><Icon name="play" size={14} fill stroke={0} /> Exercices du jour</a>
              <a class="btn outline small" href="#/cards"><Icon name="cards" size={15} /> Réviser des cartes</a>
              <a class="btn outline small" href="#/colles"><Icon name="mic" size={15} /> Préparer une colle</a>
            </div>
          </div>
          <div class="card set-row" style={{ padding: '12px 16px' }}>
            <div><b class="small">Son à la fin</b><div class="tiny muted">+ notification si Epsilon est en arrière-plan</div></div>
            <button class={`switch ${focusSound() ? 'on' : ''}`} onClick={() => setFocusSound(!focusSound())} aria-label="Son" />
          </div>
          <div class="card set-row" style={{ padding: '12px 16px' }}>
            <div><b class="small">Écran de veille</b><div class="tiny muted">Après 1 min sans toucher : écran noir avec seulement le minuteur, et le téléphone ne se met pas en veille</div></div>
            <button class={`switch night-switch ${night ? 'on' : ''}`} onClick={toggleNight} aria-label="Écran de veille" />
          </div>
          {(st.cycle || 0) > 0 && st.phase === 'idle' && <button class="btn ghost small" onClick={resetCycle}>Remettre le compteur de séances à zéro</button>}
          <p class="tiny faint">1 HX toutes les 5 minutes de concentration 🪙, même si tu arrêtes en cours de route (les minutes s’additionnent d’une séance à l’autre).</p>
        </aside>
      </div>
    </div>
  );
}

/** Choix de l'ambiance sonore (silence par défaut) et du volume. */
function AmbienceCard({ st }) {
  const a = ambiencePrefs();
  const running = st.phase === 'work' && !st.paused;
  // calcul de l'ambiance choisie à l'avance : elle part dès le lancement du minuteur
  useEffect(() => { if (a.ambience !== 'none' && !a.ambience.startsWith('m:')) prepareSound(a.ambience); }, [a.ambience]);
  const choose = (id) => {
    setAmbience({ ambience: id });
    if (id === 'none') stopSound();
    else if (!running) previewSound(id, a.ambVol);
  };
  return (
    <div class="card amb-card">
      <div class="row between"><b class="small">Musique chill</b>{a.ambience !== 'none' && <span class="tiny faint">{running ? '♪ en cours' : 'pendant les séances'}</span>}</div>
      <Tiles class="amb-grid music" min={150}>
        {MUSICS.map((x) => (
          <button class={`amb-chip amb-music ${a.ambience === x.id ? 'on' : ''}`} onClick={() => choose(x.id)} aria-pressed={a.ambience === x.id} title={x.desc}>
            <span>{x.icon}</span><span class="amb-txt"><span>{x.name}</span><em>{x.desc}</em></span>
          </button>
        ))}
      </Tiles>
      <b class="small" style={{ display: 'block', marginTop: 12 }}>Ambiance sonore</b>
      <Tiles class="amb-grid" min={110}>
        {SOUNDS.map((x) => (
          <button class={`amb-chip ${a.ambience === x.id ? 'on' : ''}`} onClick={() => choose(x.id)} aria-pressed={a.ambience === x.id}>
            <span>{x.icon}</span>{x.name}
          </button>
        ))}
      </Tiles>
      {a.ambience !== 'none' && (
        <label class="amb-vol">
          <span aria-hidden="true"><Glyph e="🔈" /></span>
          <input type="range" min="0.05" max="1" step="0.05" value={a.ambVol} onInput={(e) => setAmbience({ ambVol: Number(e.target.value) })} aria-label="Volume de l’ambiance" />
          <span aria-hidden="true"><Glyph e="🔊" /></span>
        </label>
      )}
      <div class="tiny faint" style={{ marginTop: 6 }}>{a.ambience === 'none' ? 'Choisis une musique ou un fond sonore si ça t’aide à te concentrer : il se lance avec le minuteur et se coupe pendant les pauses.' : `${a.ambience.startsWith('m:') ? 'Composée en direct, elle ne se répète jamais. ' : ''}Se lance avec le minuteur et se coupe pendant les pauses.${!running && nowPlaying() ? ` (aperçu de ${a.ambience.startsWith('m:') ? 15 : 7} secondes)` : ''}`}</div>
    </div>
  );
}

/** Barre latérale (ordinateur). */
export function FocusNav({ active }) {
  const st = useFocus();
  const running = st.phase !== 'idle';
  return (
    <div class={`focus-nav ${running ? 'running' : ''} ${st.phase} ${active ? 'on' : ''}`}>
      <a href="#/focus" title="Mode concentration (Pomodoro)">
        <Icon name="clock" size={21} />
        {running
          ? <span class="grow fn-run"><b>{mmss(remaining(st))}</b><small>{st.paused ? 'en pause' : st.phase === 'work' ? 'concentration' : 'pause'}</small></span>
          : <span class="grow">Concentration</span>}
      </a>
      {running && (
        <button class="focus-nav-btn" onClick={st.paused ? resume : pause} aria-label={st.paused ? 'Reprendre' : 'Pause'}>{st.paused ? '▶' : '⏸'}</button>
      )}
    </div>
  );
}

/** Pastille flottante (téléphone) pendant une séance. */
export function FocusPill({ hidden }) {
  const st = useFocus();
  if (hidden || st.phase === 'idle') return null;
  return (
    <a class={`focus-pill ${st.phase}`} href="#/focus">
      {st.phase === 'work' ? '🍅' : '☕'} {mmss(remaining(st))}{st.paused ? ' ⏸' : ''}
    </a>
  );
}
