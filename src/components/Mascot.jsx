// La mascotte : une petite flamme qui grandit avec ton niveau (6 stades), prend la
// couleur de ta flamme, porte les tenues de la boutique, réagit quand on la touche
// et te parle à la fin de chaque exercice, série, gamme ou partie.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, getState, updateSettings, equipItem } from '../lib/store.js';
import { levelFor } from '../lib/game.js';
import { ITEMS, ITEM_BY_ID, equipped } from '../lib/shop.js';
import { Sheet, Confetti } from './Toasts.jsx';

export const STAGES = [
  { min: 1, name: 'Étincelle', s: 0.62, colors: ['#ffc15a', '#ff8a3d', '#fff3c4'], embers: 2, desc: 'Une toute petite flamme, curieuse de tout.' },
  { min: 3, name: 'Flammèche', s: 0.74, colors: ['#ffa64a', '#ff6a2b', '#ffe8a8'], arms: true, embers: 3, desc: 'Elle a des petits bras et adore applaudir.' },
  { min: 6, name: 'Flamme', s: 0.86, colors: ['#ff8a3d', '#f0482b', '#ffdc85'], arms: true, embers: 4, desc: 'Une vraie flamme, vive et pleine d’énergie.' },
  { min: 10, name: 'Brasier', s: 0.96, colors: ['#ff6a3a', '#d42a2a', '#ffc25e'], arms: true, sparks: true, embers: 6, desc: 'Ça crépite ! Des étincelles volent autour d’elle.' },
  { min: 15, name: 'Feu bleu', s: 1, colors: ['#7cc0ff', '#2b6fe0', '#f0f8ff'], arms: true, sparks: true, embers: 7, desc: 'La flamme la plus chaude : elle vire au bleu.' },
  { min: 22, name: 'Phénix', s: 1, colors: ['#ffd25a', '#e8613c', '#fff7d6'], arms: true, sparks: true, wings: true, embers: 8, desc: 'Le stade ultime : des ailes de feu.' },
];
export const stageFor = (level) => STAGES.reduce((b, st, i) => (level >= st.min ? i : b), 0);
export const mascotName = (settings = getState().kv.settings) => (settings.mascotName && settings.mascotName !== 'Braisou' ? settings.mascotName : 'Epsi').slice(0, 20);

// Silhouette en trois poses de même structure : on passe de l'une à l'autre pour que la flamme ondule.
const BODY = [
  'M50 92C27 92 18 77 20 62C22 51 29 45 33 37C35 31 34 25 31 19C39 21 44 27 45 33C47 24 52 14 61 8C60 17 63 24 68 30C73 36 77 41 79 49C82 58 82 66 80 72C76 85 64 92 50 92Z',
  'M50 92C27 92 18 77 20 62C22 51 28 45 32 37C34 31 32 26 27 21C37 22 43 27 45 33C47 23 50 13 56 6C58 16 62 24 68 30C73 36 78 41 80 49C82 58 82 66 80 72C76 85 64 92 50 92Z',
  'M50 92C27 92 18 77 20 62C22 51 30 45 34 37C36 31 36 24 34 18C41 21 45 27 45 33C48 25 54 15 65 10C62 18 64 24 69 30C74 36 77 41 79 49C82 58 82 66 80 72C76 85 64 92 50 92Z',
];
const CORE = [
  'M50 89C38 89 32 81 33 72C34 64 40 60 43 53C45 58 47 60 49 58C51 52 55 47 60 44C60 52 64 56 66 62C69 70 66 80 61 85C58 88 54 89 50 89Z',
  'M50 89C38 89 32 81 33 72C34 63 39 59 41 51C44 57 47 59 49 57C51 50 54 45 58 41C59 50 64 55 66 62C69 70 66 80 61 85C58 88 54 89 50 89Z',
];
const morph = (paths, dur, begin = '0s') => (
  <animate attributeName="d" dur={dur} begin={begin} repeatCount="indefinite" calcMode="spline"
    keyTimes={paths.length === 3 ? '0;.25;.5;.75;1' : '0;.5;1'} keySplines={paths.length === 3 ? '.45 0 .55 1;.45 0 .55 1;.45 0 .55 1;.45 0 .55 1' : '.45 0 .55 1;.45 0 .55 1'}
    values={paths.length === 3 ? [paths[0], paths[1], paths[0], paths[2], paths[0]].join(';') : [paths[0], paths[1], paths[0]].join(';')} />
);
/** Assombrit (f < 0) ou éclaircit (f > 0) une couleur #rrggbb. */
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, p = Math.abs(f);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round((t - v) * p + v));
  return `rgb(${c.join(',')})`;
};

/** Tenues : dessinées dans le repère du corps (visage autour de y = 64). */
const HATS = {
  beret: <g><ellipse cx="47" cy="40" rx="20" ry="7" fill="#2c3550" /><path d="M29 40c2-9 12-14 20-14s17 4 19 12c-8 4-30 6-39 2z" fill="#36405f" /><circle cx="50" cy="25.5" r="2.4" fill="#36405f" /></g>,
  grad: <g><path d="M33 40c0-6 7-9 17-9s17 3 17 9v3H33z" fill="#1d2433" /><path d="M24 31 50 22l26 9-26 9z" fill="#2a3346" /><path d="M50 31l14 4v9" stroke="#f3c94f" stroke-width="1.6" fill="none" /><circle cx="64" cy="45" r="2.2" fill="#f3c94f" /></g>,
  wizard: <g><path d="M30 42 52 6l16 36z" fill="#4b3aa8" /><ellipse cx="49" cy="42" rx="23" ry="5" fill="#3a2c8a" /><path d="M45 24l1.5 3 3 .4-2.2 2 .6 3-2.9-1.5-2.8 1.5.5-3-2.2-2 3.1-.4z" fill="#ffe08a" /><circle cx="58" cy="33" r="1.4" fill="#ffe08a" /></g>,
  crown: <g><path d="M33 42l-2-15 9 7 10-12 10 12 9-7-2 15z" fill="#f3c94f" stroke="#c99a1e" stroke-width="1.2" stroke-linejoin="round" /><circle cx="50" cy="35" r="2.6" fill="#e8613c" /><circle cx="40" cy="38" r="1.7" fill="#3a85cf" /><circle cx="60" cy="38" r="1.7" fill="#2f9e74" /></g>,
  cap: <g><path d="M31 42c0-10 8-16 19-16s19 6 19 16z" fill="#e8613c" /><path d="M50 42h28c0 3-3 5-8 5H50z" fill="#c4472a" /><circle cx="50" cy="26.5" r="2" fill="#c4472a" /></g>,
  santa: <g><path d="M31 41c2-15 14-23 27-21 8 1 14 8 15 17-5-4-9-5-13-4z" fill="#d93a3a" /><ellipse cx="50" cy="42" rx="21" ry="5.5" fill="#fff" /><circle cx="73" cy="38" r="4.5" fill="#fff" /></g>,
  chef: <g><rect x="35" y="33" width="30" height="10" rx="2" fill="#fff" stroke="#dfe3ea" /><path d="M34 34c-6-2-6-12 2-12 1-6 9-8 13-4 4-5 12-3 13 3 8-1 9 10 3 13z" fill="#fff" stroke="#dfe3ea" /></g>,
  flower: <g>{[0, 72, 144, 216, 288].map((a) => <ellipse cx="62" cy="34" rx="3.2" ry="5.4" fill="#ff9ec4" transform={`rotate(${a} 62 39)`} />)}<circle cx="62" cy="39" r="3" fill="#ffd25a" /></g>,
};
const ACCS = {
  glasses: <g fill="none" stroke="#1d2433" stroke-width="2"><circle cx="41" cy="64" r="6.5" /><circle cx="59" cy="64" r="6.5" /><path d="M47.5 63.5c1.5-1.2 3.5-1.2 5 0M34.5 62.5l-6-2M65.5 62.5l6-2" /></g>,
  goggles: <g><rect x="31" y="57" width="38" height="14" rx="7" fill="#9fd8ff" fill-opacity=".45" stroke="#2b6fe0" stroke-width="2.2" /><path d="M50 58v12" stroke="#2b6fe0" stroke-width="2" /><path d="M24 62h7M69 62h7" stroke="#2b6fe0" stroke-width="3" stroke-linecap="round" /></g>,
  bow: <g><path d="M50 84l-10-6v12zM50 84l10-6v12z" fill="#d93a6a" /><circle cx="50" cy="84" r="2.6" fill="#b52a55" /></g>,
  scarf: <g><path d="M27 79c12 7 34 7 46 0l1 6c-13 7-35 7-48 0z" fill="#3a85cf" /><path d="M62 84l3 10 6-2-3-9z" fill="#2f6fb0" /><path d="M30 81l1 4M38 84l.5 4M46 85v4M54 85v4" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" /></g>,
  headphones: <g><path d="M24 64c0-18 11-28 26-28s26 10 26 28" fill="none" stroke="#2c3550" stroke-width="3.4" /><rect x="19" y="58" width="9" height="15" rx="4" fill="#e8613c" /><rect x="72" y="58" width="9" height="15" rx="4" fill="#e8613c" /></g>,
  mustache: <g><path d="M50 71c-3-3-9-4-12-1 2 0 3 2 5 3 3 1 6 0 7-2zM50 71c3-3 9-4 12-1-2 0-3 2-5 3-3 1-6 0-7-2z" fill="#4a2c1a" /></g>,
  medal: <g><path d="M45 76l5 8 5-8" fill="none" stroke="#3a85cf" stroke-width="3" /><circle cx="50" cy="87" r="4.5" fill="#f3c94f" stroke="#c99a1e" /></g>,
};

const EYE_Y = 64;
const DARK = '#2a1608';
function Face({ mood, look }) {
  const closed = mood === 'proud' || mood === 'love' || mood === 'cheer';
  const eye = (x) => {
    if (closed) return <path d={`M${x - 4.6} ${EYE_Y + 1.8}q4.6-6.4 9.2 0`} fill="none" stroke={DARK} stroke-width="2.7" stroke-linecap="round" />;
    if (mood === 'sleepy') return <path d={`M${x - 4.2} ${EYE_Y + 1}q4.2 3 8.4 0`} fill="none" stroke={DARK} stroke-width="2.4" stroke-linecap="round" />;
    if (mood === 'dizzy') return <g class="m-spiral" style={{ transformOrigin: `${x}px ${EYE_Y}px` }}><path d={`M${x} ${EYE_Y}m-1 0a1 1 0 1 1 2 0a2 2 0 1 1-4 0a3 3 0 1 1 6 0a4 4 0 1 1-8 0`} fill="none" stroke={DARK} stroke-width="1.6" stroke-linecap="round" /></g>;
    const r = mood === 'wow' ? 5.2 : 4.4;
    return (
      <g class="m-eye">
        <g class="m-look" style={look ? { transform: `translate(${look[0]}px, ${look[1]}px)`, animation: 'none' } : null}>
          <ellipse cx={x} cy={EYE_Y} rx={r * 0.86} ry={r * 1.12} fill={DARK} />
          {mood === 'wow'
            ? <path d={`M${x + 1.6} ${EYE_Y - 3.6}l.9 1.9 1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9z`} fill="#fff" />
            : <circle cx={x + 1.5} cy={EYE_Y - 1.9} r={1.7} fill="#fff" />}
          <circle cx={x - 1.3} cy={EYE_Y + 1.9} r={0.8} fill="#fff" opacity=".8" />
        </g>
      </g>
    );
  };
  const mouth = {
    happy: <path d="M44 72.5q6 6.5 12 0" fill="none" stroke={DARK} stroke-width="2.5" stroke-linecap="round" />,
    proud: <g><path d="M42.5 71.5q7.5 10 15 0z" fill="#7a2a12" stroke={DARK} stroke-width="2" stroke-linejoin="round" /><path d="M46 76.2q4 2.4 8 0q-4-2.6-8 0z" fill="#ff8a7a" /></g>,
    cheer: <g><path d="M42 71q8 12 16 0z" fill="#7a2a12" stroke={DARK} stroke-width="2" stroke-linejoin="round" /><path d="M45.5 76.4q4.5 3 9 0q-4.5-3-9 0z" fill="#ff8a7a" /></g>,
    love: <path d="M43.5 72q6.5 7.5 13 0" fill="none" stroke={DARK} stroke-width="2.5" stroke-linecap="round" />,
    wow: <ellipse cx="50" cy="75.5" rx="3.6" ry="4.4" fill="#7a2a12" stroke={DARK} stroke-width="1.8" />,
    sad: <path d="M45 77q5-4.2 10 0" fill="none" stroke={DARK} stroke-width="2.4" stroke-linecap="round" />,
    think: <path d="M45 75q3 1.5 5 0t5-.5" fill="none" stroke={DARK} stroke-width="2.3" stroke-linecap="round" />,
    sleepy: <ellipse cx="50" cy="75" rx="2.2" ry="1.7" fill="#7a2a12" />,
    dizzy: <path d="M43.5 75.5q2.2-2.4 4.4 0t4.4 0t4.4 0" fill="none" stroke={DARK} stroke-width="2.2" stroke-linecap="round" />,
  }[mood] || null;
  const blush = mood === 'love' || mood === 'cheer' ? 0.6 : 0.38;
  return (
    <g class="m-face">
      {mood === 'sad' && <path d="M35.5 58.5l7-2.5M64.5 58.5l-7-2.5" stroke={DARK} stroke-width="2" stroke-linecap="round" />}
      {mood === 'think' && <path d="M55 56q4-2.8 8 0" fill="none" stroke={DARK} stroke-width="2" stroke-linecap="round" />}
      {mood === 'wow' && <path d="M35.5 55.5q5-3.4 10 0M54.5 55.5q5-3.4 10 0" fill="none" stroke={DARK} stroke-width="2" stroke-linecap="round" />}
      {eye(41)}{eye(59)}
      <ellipse cx="34.5" cy="71" rx="4.2" ry="2.5" fill="#ff5f6d" opacity={blush} class="m-blush" />
      <ellipse cx="65.5" cy="71" rx="4.2" ry="2.5" fill="#ff5f6d" opacity={blush} class="m-blush" />
      {mouth}
      {mood === 'sad' && <path d="M36.5 68c-1.4 2.4-1.8 3.6-1.8 4.4a1.8 1.8 0 0 0 3.6 0c0-.8-.4-2-1.8-4.4z" fill="#8fd3ff" class="m-tear" />}
    </g>
  );
}

const HEART = 'M0 2.2c-1.6-3.2-6-2-5 1.6L0 8.4l5-4.6C6 .2 1.6-1 0 2.2z';
const STAR = 'M0-4l1.1 2.9L4 0 1.1 1.1 0 4-1.1 1.1-4 0-1.1-1.1z';
const MOOD_ACT = { proud: 'jump', love: 'jump', cheer: 'dance', wow: 'spin', sad: 'droop', think: 'tilt', sleepy: 'breathe', dizzy: 'wobble' };
const TAPS = [['love', 'wiggle'], ['cheer', 'jump'], ['wow', 'spin'], ['happy', 'wiggle'], ['proud', 'jump']];

/**
 * La mascotte. `level` : niveau (sinon le tien), `hat`/`acc` : identifiants d'objets,
 * `act` : animation (jump, spin, dance, wave, droop, tilt…), `track` : suit le doigt / la souris des yeux,
 * `interactive` : réagit quand on la touche (onTap reçoit l'humeur choisie).
 */
export function Mascot({ size = 96, mood = 'happy', level, hat, acc, skin, animate = true, dim = false, stage: forceStage, act, track = false, interactive = false, onTap }) {
  const s = useStore();
  const lv = level ?? levelFor(s.game?.xp || 0).level;
  const si = forceStage ?? stageFor(lv);
  const st = STAGES[si];
  const set = s.kv.settings;
  const flame = skin !== undefined ? skin : equipped(set, 'flame');
  const colors = flame?.colors && si < 4 ? flame.colors : st.colors;
  const hatId = (hat ?? equipped(set, 'mhat')?.id ?? '').split(':')[1];
  const accId = (acc ?? equipped(set, 'macc')?.id ?? '').split(':')[1];
  const uid = `m${si}${colors[0].slice(1)}${colors[1].slice(1)}`;
  const svg = useRef(null);
  const [look, setLook] = useState(null);
  const [tap, setTap] = useState(null); // { mood, act, n }
  const taps = useRef([]);
  const [bits, setBits] = useState([]);

  useEffect(() => {
    if (!track || !animate) return;
    const f = (e) => {
      const r = svg.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.6);
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
      setLook([(dx / d) * 1.8 * k, (dy / d) * 1.6 * k]);
    };
    window.addEventListener('pointermove', f);
    return () => window.removeEventListener('pointermove', f);
  }, [track, animate]);
  useEffect(() => {
    if (!tap) return;
    const t = setTimeout(() => setTap(null), tap.mood === 'dizzy' ? 2400 : 1300);
    return () => clearTimeout(t);
  }, [tap]);

  const onClick = interactive ? (e) => {
    e.stopPropagation();
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2000), now];
    const [m, a] = taps.current.length >= 6 ? ['dizzy', 'wobble'] : TAPS[Math.floor(Math.random() * TAPS.length)];
    if (m === 'dizzy') taps.current = [];
    setTap({ mood: m, act: a, n: now });
    const id = now;
    setBits((b) => [...b.slice(-6), { id, kind: m === 'dizzy' ? 'star' : Math.random() < 0.6 ? 'heart' : 'star', x: 30 + Math.random() * 40 }]);
    setTimeout(() => setBits((b) => b.filter((x) => x.id !== id)), 1200);
    try { navigator.vibrate?.(12); } catch { /* */ }
    onTap?.(m);
  } : undefined;

  const curMood = dim ? 'sleepy' : tap?.mood || mood;
  const curAct = animate ? (tap?.act || act || MOOD_ACT[curMood] || '') : '';
  const arms = st.arms;
  const up = ['proud', 'love', 'cheer', 'wow'].includes(curMood) || curAct === 'dance';
  const wave = curAct === 'wave';
  const outline = shade(colors[1], -0.38);
  const armCol = shade(colors[1], -0.08);
  return (
    <svg ref={svg} class={`mascot ${animate ? 'anim' : ''} ${dim ? 'dim' : ''} ${interactive ? 'tappable' : ''} st-${si} ${curAct ? `act-${curAct}` : ''}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" onClick={onClick}>
      <defs>
        <radialGradient id={`${uid}b`} cx="48%" cy="74%" r="72%">
          <stop offset="0" stop-color={colors[2]} />
          <stop offset=".42" stop-color={colors[0]} />
          <stop offset="1" stop-color={colors[1]} />
        </radialGradient>
        <linearGradient id={`${uid}c`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="#fff" stop-opacity=".95" />
          <stop offset="1" stop-color={colors[2]} stop-opacity=".1" />
        </linearGradient>
        <radialGradient id={`${uid}g`} cx="50%" cy="60%" r="50%">
          <stop offset="0" stop-color={colors[0]} stop-opacity=".5" />
          <stop offset="1" stop-color={colors[0]} stop-opacity="0" />
        </radialGradient>
        {st.wings && (
          <linearGradient id={`${uid}w`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#fff1b0" />
            <stop offset=".5" stop-color="#ffb347" />
            <stop offset="1" stop-color="#e8613c" />
          </linearGradient>
        )}
      </defs>
      {animate && <circle cx="50" cy={92 - 34 * st.s} r={46 * st.s} fill={`url(#${uid}g)`} class="m-glow" />}
      <ellipse cx="50" cy="95" rx={26 * st.s} ry="3" fill="#000" opacity=".12" class="m-shadow" />
      <g class="m-bob">
        <g class="m-act" key={tap?.n || curAct}>
          <g transform={`translate(50 92) scale(${st.s}) translate(-50 -92)`}>
            {st.wings && (
              <g class="m-wings">
                <path class="m-wing-l" d="M25 66C9 62 1 47 4 31c5 7 10 9 15 9-3 3-3 6 1 8-4 2-3 6 1 8-1 3 0 6 4 10z" fill={`url(#${uid}w)`} stroke="#e8613c" stroke-width="1.4" stroke-linejoin="round" />
                <path class="m-wing-r" d="M75 66c16-4 24-19 21-35-5 7-10 9-15 9 3 3 3 6-1 8 4 2 3 6-1 8 1 3 0 6-4 10z" fill={`url(#${uid}w)`} stroke="#e8613c" stroke-width="1.4" stroke-linejoin="round" />
              </g>
            )}
            {/* flamme arrière, plus sombre : donne du volume */}
            <path d={BODY[1]} fill={colors[1]} opacity=".55" transform="translate(50 92) scale(1.07 1.05) translate(-50 -92)">{animate && morph([BODY[2], BODY[0], BODY[1]], '2.9s', '-1.1s')}</path>
            {arms && (
              <g stroke={armCol} stroke-width="6.2" stroke-linecap="round" fill="none">
                <path class="m-arm-l" d={up ? 'M24 70q-8-6-9-16' : 'M24 72q-7 3-8 10'} />
                <path class={`m-arm-r ${wave ? 'waving' : ''}`} d={up || wave ? 'M76 70q8-6 9-16' : 'M76 72q7 3 8 10'} />
              </g>
            )}
            <path d={BODY[0]} fill={`url(#${uid}b)`} stroke={outline} stroke-opacity=".45" stroke-width="1.3" class="m-body">{animate && morph(BODY, '2.4s')}</path>
            <path d={CORE[0]} fill={`url(#${uid}c)`} opacity=".6" class="m-core">{animate && morph(CORE, '1.7s')}</path>
            <path d="M28.5 66C27 57 31 50 35.5 44.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3.2" stroke-linecap="round" />
            <circle cx="37.5" cy="40.5" r="1.6" fill="#fff" opacity=".55" />
            {accId === 'scarf' || accId === 'bow' || accId === 'medal' ? ACCS[accId] : null}
            <Face mood={curMood} look={track ? look : null} />
            {accId && !['scarf', 'bow', 'medal'].includes(accId) ? ACCS[accId] : null}
            {hatId && HATS[hatId]}
          </g>
        </g>
        {animate && (
          <g class="m-embers">
            {Array.from({ length: st.embers }, (_, i) => (
              <circle cx={50 + ((i * 37) % 30) - 15} cy={92 - 70 * st.s + ((i * 13) % 12)} r={0.9 + ((i * 7) % 5) / 6} fill={i % 2 ? colors[2] : colors[0]} style={{ animationDelay: `${(i * 0.53) % 2.6}s`, animationDuration: `${2.2 + ((i * 0.37) % 1.2)}s` }} />
            ))}
          </g>
        )}
        {st.sparks && animate && <g class="m-sparks">{[[16, 30], [86, 26], [82, 62], [12, 60]].map(([x, y], i) => <path d={STAR} transform={`translate(${x} ${y}) scale(${0.8 + (i % 2) * 0.3})`} fill={i % 2 ? '#fff6c8' : colors[0]} style={{ animationDelay: `${i * 0.55}s` }} />)}</g>}
        {curMood === 'love' && animate && <g class="m-hearts">{[[70, 44], [28, 40], [76, 30]].map(([x, y], i) => <path d={HEART} transform={`translate(${x} ${y}) scale(${0.7 + i * 0.12})`} fill="#ff5f8a" style={{ animationDelay: `${i * 0.35}s` }} />)}</g>}
        {curMood === 'think' && animate && <g class="m-dots">{[0, 1, 2].map((i) => <circle cx={74 + i * 5} cy={34 - i * 4} r={1.2 + i * 0.5} fill="var(--ink-3)" style={{ animationDelay: `${i * 0.25}s` }} />)}</g>}
        {(dim || curMood === 'sleepy') && <g class="m-zz"><text x="70" y="34" font-size="11" font-weight="900" fill="var(--ink-3)">z</text><text x="78" y="24" font-size="8" font-weight="900" fill="var(--ink-3)">z</text></g>}
        {curMood === 'dizzy' && <g class="m-orbit">{[0, 1, 2].map((i) => <path d={STAR} transform={`translate(${50 + 16 * Math.cos(i * 2.1)} ${30 + 4 * Math.sin(i * 2.1)}) scale(.8)`} fill="#ffd25a" />)}</g>}
      </g>
      {bits.map((b) => <path class="m-bit" d={b.kind === 'heart' ? HEART : STAR} transform={`translate(${b.x} 30)`} fill={b.kind === 'heart' ? '#ff5f8a' : '#ffd25a'} />)}
    </svg>
  );
}

/** Texte qui s'écrit lettre par lettre (comme si la mascotte parlait). */
export function Typed({ text, speed = 18 }) {
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [n, setN] = useState(reduce ? text.length : 0);
  useEffect(() => {
    if (reduce) { setN(text.length); return; }
    setN(0);
    let i = 0;
    const id = setInterval(() => { i += 1 + (text[i] === ' ' ? 1 : 0); setN(i); if (i >= text.length) clearInterval(id); }, speed);
    return () => clearInterval(id);
  }, [text]);
  return <span class="typed"><span>{text.slice(0, n)}</span><span class="typed-rest" aria-hidden="true">{text.slice(n)}</span></span>;
}

export const TAP_LINES = {
  love: ['Hihi, ça chatouille !', 'Moi aussi je t’aime bien 🧡', 'Encore une caresse ?'],
  cheer: ['Youpi !', 'On travaille un peu ? Allez !', 'Je suis tout chaud !'],
  wow: ['Oh ! Tu m’as surpris.', 'Hop, une pirouette !', 'Tu as vu ça ?'],
  happy: ['Coucou !', 'Je veille sur ta flamme.', 'Tu me fais rire.'],
  proud: ['Regarde comme je saute haut !', 'Je suis en forme aujourd’hui.'],
  dizzy: ['Oh là là… la tête me tourne 😵', 'Doucement ! Je vois des étoiles…'],
};

// ------------------------------------------------------------------ messages
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const LINES = {
  'ex-easy': [['proud', 'Facile ! Tu l’as plié en deux temps trois mouvements.'], ['proud', 'Trop simple pour toi, celui-là 😎'], ['love', 'Propre. Le colleur n’aurait rien eu à redire.']],
  'ex-good': [['happy', 'Réussi ! Ça rentre, je le sens.'], ['proud', 'Bien joué, ma flamme grandit 🔥'], ['happy', 'Un de plus dans la poche.'], ['happy', 'Joli. On enchaîne ?']],
  'ex-help': [['think', 'Avec un coup de pouce, c’est déjà bien. Je te le ressors bientôt.'], ['happy', 'L’indication, c’est fait pour ça. La prochaine fois, sans !'], ['think', 'Relis la méthode du corrigé : c’est elle qu’il faut retenir.']],
  'ex-fail': [['sad', 'Pas grave : c’est en ratant qu’on apprend. Je te le repropose demain.'], ['think', 'Bloquer, ça arrive à tout le monde. Note l’idée clé du corrigé.'], ['happy', 'On le retentera à tête reposée 💪']],
  'ex-hard': [['wow', 'Un exercice ★★★★ réussi ?! Respect.'], ['proud', 'Les plus durs, c’est là que tout se joue. Bravo !']],
  'series-done': [['proud', 'Séance terminée ! Je me sens grandir 🔥'], ['love', 'Voilà ce que j’appelle une séance. Fier·e de toi !'], ['proud', 'Objectif du jour : rempli. Repose-toi bien.']],
  'series-big': [['wow', 'Quelle séance ! Tu ne t’arrêtes plus.'], ['love', 'Tu m’as nourri pour la semaine 😄']],
  record: [['wow', 'Nouveau record ! Tu calcules plus vite que ton ombre.'], ['proud', 'Record battu. La calculatrice peut prendre sa retraite.']],
  great: [['proud', 'Presque sans faute, impressionnant !'], ['love', 'Des réflexes de concours, ça.']],
  ok: [['happy', 'Pas mal ! Refais une série demain, tu iras plus vite.'], ['think', 'Regarde bien les erreurs : ce sont toujours les mêmes pièges.']],
  tough: [['think', 'Dur aujourd’hui. Revois les « À revoir », puis retente.'], ['sad', 'Ça viendra : c’est à force de gammes qu’on devient virtuose.']],
  'cards-done': [['happy', 'Cartes révisées, ta mémoire te remercie.'], ['proud', 'Toutes les cartes du jour : check ✓']],
  'quiz-win': [['love', 'Victoire ! Toute la classe s’en souviendra.'], ['proud', 'Premier du quiz, rien que ça 👑']],
  'quiz-done': [['happy', 'Bien joué ! La prochaine, c’est la tienne.']],
  levelup: [['wow', 'Je change d’apparence ! Regarde-moi ça ✨']],
};
const subs = new Set();
/** Fait parler la mascotte (bulle en bas de l'écran). */
export function mascotSay(kind, ctx = {}) {
  const set = getState().kv.settings;
  if (set.mascot === false || set.sober) return;
  const [mood, text] = ctx.text ? [ctx.mood || 'happy', ctx.text] : pickOne(LINES[kind] || LINES['ex-good']);
  subs.forEach((f) => f({ id: Date.now(), mood, text: text.replace('{n}', mascotName(set)), ms: ctx.ms || Math.max(3600, 1600 + text.length * 45) }));
}
export const mascotLine = (kind) => pickOne(LINES[kind] || LINES['ex-good']);

/** Bulle de la mascotte (globale) + animation d'évolution quand elle change de stade. */
export function MascotHost() {
  const [msg, setMsg] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const s = useStore();
  const si = stageFor(levelFor(s.game?.xp || 0).level);
  const seen = s.kv.settings.mascotStage;
  const [evolve, setEvolve] = useState(null);
  useEffect(() => {
    let t, t2;
    const f = (m) => {
      setMsg(m); setLeaving(false); clearTimeout(t); clearTimeout(t2);
      t = setTimeout(() => setLeaving(true), m.ms);
      t2 = setTimeout(() => setMsg(null), m.ms + 260);
    };
    subs.add(f);
    return () => { subs.delete(f); clearTimeout(t); clearTimeout(t2); };
  }, []);
  useEffect(() => {
    if (!s.ready || !s.game) return;
    if (seen == null || (s.kv.settings.sober && si > seen)) updateSettings({ mascotStage: si }); // mode sobre : pas d'animation d'évolution
    else if (si > seen && !evolve) setEvolve({ from: Math.max(0, Math.min(seen, si)), to: si });
  }, [s.ready, si, seen]);
  return (
    <>
      {msg && (
        <div class={`mascot-pop ${leaving ? 'out' : ''}`} key={msg.id} onClick={() => setLeaving(true) || setTimeout(() => setMsg(null), 250)} role="status">
          <Mascot size={62} mood={msg.mood} />
          <div class="mascot-bubble"><Typed text={msg.text} /></div>
        </div>
      )}
      {evolve && <Evolution from={evolve.from} to={evolve.to} onDone={() => { updateSettings({ mascotStage: evolve.to }); setEvolve(null); }} />}
    </>
  );
}

/** Écran d'évolution : l'ancienne forme brille, flash, la nouvelle apparaît. */
function Evolution({ from, to, onDone }) {
  const [phase, setPhase] = useState(0); // 0 : charge, 1 : flash, 2 : nouvelle forme
  useEffect(() => {
    const a = setTimeout(() => setPhase(1), 1900);
    const b = setTimeout(() => setPhase(2), 2300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  const name = mascotName();
  return (
    <div class={`m-evolve ph-${phase}`} role="dialog" aria-label={`${name} évolue`}>
      {phase === 2 && <Confetti count={70} />}
      <div class="m-ev-rays" />
      <div class="m-ev-stage">
        {phase < 2 ? <div class="m-ev-old"><Mascot size={170} stage={from} level={STAGES[from].min} mood="wow" act="" /></div>
          : <div class="m-ev-new"><Mascot size={190} stage={to} level={STAGES[to].min} mood="cheer" act="dance" /></div>}
      </div>
      <div class="m-ev-text">
        {phase < 2 ? <h2>Quoi ? {name} évolue…</h2> : <>
          <div class="eyebrow">Nouveau stade</div>
          <h2>{name} devient {STAGES[to].name} !</h2>
          <p>{STAGES[to].desc}</p>
          <button class="btn primary big" onClick={onDone}>Trop bien !</button>
        </>}
      </div>
    </div>
  );
}

/** Grande mascotte avec bulle (écrans de fin). */
export function MascotSpeech({ kind, mood, text, size = 120 }) {
  if (getState().kv.settings.sober) return text ? <p class="small muted center sober-note">{text}</p> : null;
  const [line] = useState(() => (text ? [mood || 'happy', text] : mascotLine(kind)));
  const [extra, setExtra] = useState(null);
  const on = useStore((st) => st.kv.settings.mascot !== false);
  if (!on) return null;
  return (
    <div class="mascot-speech pop">
      <Mascot size={size} mood={line[0]} interactive onTap={(m) => setExtra(pickOne(TAP_LINES[m] || TAP_LINES.happy))} />
      <div class="mascot-bubble big"><Typed text={extra || line[1]} /></div>
    </div>
  );
}

/** Message du jour sur l'accueil, selon ce qui t'attend. */
export function dailyLine(s) {
  const g = s.game;
  const h = new Date().getHours();
  if (!g) return ['happy', 'Salut !'];
  if (g.doneToday > 0 && g.doneToday >= (s.kv.settings.dailyGoal || 3)) return pickOne([['proud', 'Objectif du jour atteint. Le reste, c’est du bonus !'], ['love', 'Journée validée. Tu peux être fier·e.']]);
  if (g.doneToday > 0) return ['happy', `Bien parti ! Encore un peu et ma flamme sera au top.`];
  if (g.streak > 0) return h >= 20 ? ['sad', `Ne me laisse pas m’éteindre ce soir : ${g.streak} jour${g.streak > 1 ? 's' : ''} d’affilée en jeu !`] : ['think', `${g.streak} jour${g.streak > 1 ? 's' : ''} d’affilée. Un exercice pour continuer ?`];
  if (h < 12) return ['happy', 'Bonjour ! Une petite gamme de calcul pour se réveiller ?'];
  if (h >= 23 || h < 5) return ['sleepy', 'Il est tard… Une dernière carte et au lit ?'];
  return ['happy', 'On allume la flamme ? Un exercice suffit pour commencer.'];
}

const PLAY = [['jump', 'proud', 'Saute'], ['dance', 'cheer', 'Danse'], ['spin', 'wow', 'Pirouette'], ['wave', 'happy', 'Coucou']];

/** Fiche de la mascotte : nom, stades, tenues. */
export function MascotSheet({ onClose }) {
  const s = useStore();
  const lv = levelFor(s.game?.xp || 0);
  const si = stageFor(lv.level);
  const [name, setName] = useState(mascotName(s.kv.settings));
  const [play, setPlay] = useState(null); // [act, mood, n]
  const [said, setSaid] = useState(null);
  const owned = s.hx.owned;
  const next = STAGES[si + 1];
  const pct = next ? Math.max(0, Math.min(1, (lv.level - STAGES[si].min) / (next.min - STAGES[si].min))) : 1;
  const saveName = () => { const n = name.trim().slice(0, 20); updateSettings({ mascotName: n || 'Epsi' }); };
  useEffect(() => { if (!play) return; const t = setTimeout(() => setPlay(null), 2200); return () => clearTimeout(t); }, [play]);
  const row = (cat) => ITEMS.filter((i) => i.cat === cat).map((it) => {
    const has = owned.has(it.id), on = equipped(s.kv.settings, cat).id === it.id;
    return (
      <button class={`m-outfit ${on ? 'on' : ''} ${has ? '' : 'locked'}`} onClick={() => { if (!has) { location.hash = '#/shop?cat=mascot'; return; } equipItem(it.id); setPlay(['jump', 'proud', Date.now()]); }} title={it.name}>
        <Mascot size={52} animate={false} hat={cat === 'mhat' ? it.id : undefined} acc={cat === 'macc' ? it.id : undefined} />
        <span class="tiny">{has ? it.name : `🔒 ${it.price} HX`}</span>
      </button>
    );
  });
  return (
    <Sheet onClose={onClose}>
      <div class="m-hero">
        <div class="m-hero-bg" />
        <Mascot size={150} mood={play ? play[1] : 'happy'} act={play ? play[0] : 'wave'} key={play ? play[2] : 'idle'} track interactive onTap={(m) => setSaid(pickOne(TAP_LINES[m] || TAP_LINES.happy))} />
        <div class="mascot-bubble big m-hero-say"><Typed text={said || `Salut, c’est ${mascotName(s.kv.settings)} ! Touche-moi pour voir.`} /></div>
      </div>
      <div class="m-play">{PLAY.map(([a, m, l]) => <button class="chip-btn" onClick={() => setPlay([a, m, Date.now()])}>{l}</button>)}</div>
      <label class="field" style={{ marginTop: 10 }}><span>Son nom</span>
        <input value={name} maxLength={20} onInput={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} aria-label="Nom de ta mascotte" />
      </label>
      <div class="m-level">
        <div class="row between"><b class="small">{STAGES[si].name} · niveau {lv.level}</b><span class="tiny faint">{next ? `${next.name} au niveau ${next.min}` : 'stade ultime !'}</span></div>
        <div class="progress"><div style={{ width: `${pct * 100}%` }} /></div>
        <p class="tiny muted" style={{ margin: '6px 0 0' }}>{STAGES[si].desc} Elle grandit quand tu gagnes de l’XP : exercices, cartes, colles, gammes.</p>
      </div>
      <div class="m-stages">
        {STAGES.map((st, i) => (
          <div class={`m-stage ${i <= si ? 'got' : ''} ${i === si ? 'cur' : ''}`}>
            <Mascot size={46} stage={i} level={st.min} animate={false} mood={i <= si ? 'happy' : 'sleepy'} skin={null} hat="" acc="" />
            <span class="tiny">{i <= si ? st.name : `niv. ${st.min}`}</span>
          </div>
        ))}
      </div>
      <div class="section-title"><h2>Chapeaux</h2><a class="small" href="#/shop?cat=mascot" onClick={onClose}>Boutique</a></div>
      <div class="m-outfits">{row('mhat')}</div>
      <div class="section-title"><h2>Accessoires</h2></div>
      <div class="m-outfits">{row('macc')}</div>
      <div class="set-row" style={{ marginTop: 14 }}>
        <div><b class="small">Messages de {mascotName(s.kv.settings)}</b><div class="tiny muted">Félicitations et remarques après les exercices</div></div>
        <button class={`switch ${s.kv.settings.mascot !== false ? 'on' : ''}`} onClick={() => updateSettings({ mascot: s.kv.settings.mascot === false })} aria-label="Messages de la mascotte" />
      </div>
      <button class="btn primary big" style={{ marginTop: 14, width: '100%' }} onClick={onClose}>Fermer</button>
    </Sheet>
  );
}

export const mascotItem = (id) => ITEM_BY_ID[id];
