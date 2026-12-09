// La mascotte : une flamme, une goutte, un hibou, une pousse ou une étoile (au choix), qui grandit
// avec ton niveau (10 stades jusqu'au niveau 100), prend la couleur de ta flamme (flamme), porte les tenues de la boutique, réagit quand on la touche
// et te parle à la fin de chaque exercice, série, gamme ou partie.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, getState, updateSettings, equipItem } from '../lib/store.js';
import { levelFor } from '../lib/game.js';
import { ITEMS, ITEM_BY_ID, equipped } from '../lib/shop.js';
import { Sheet, Confetti } from './Toasts.jsx';
import { SPECIES_LIST, speciesOf, stageIndex, STAGE_LEVELS, STAGE_SCALE, STAGE_PARTICLES, STAR, shade } from './mascots.jsx';

/** Stades d'une espèce : niveau minimal, nom, phrase, couleurs, taille et effets. */
export function stagesOf(kind) {
  const sp = speciesOf(kind);
  return sp.stages.map((st, i) => ({ ...st, min: STAGE_LEVELS[i], s: STAGE_SCALE[i], arms: i >= 1, embers: STAGE_PARTICLES[i], sparks: i >= 3 }));
}
/** Espèce choisie (flamme par défaut). */
export const mascotKind = (settings = getState().kv.settings) => speciesOf(settings.mascotKind).id;
export const STAGES = stagesOf('flamme');
export const stageFor = (level) => stageIndex(level);
const DEFAULT_NAMES = new Set(['', 'Braisou', ...SPECIES_LIST.map((x) => x.defName)]);
/** Nom de la mascotte : celui qu'on lui a donné, sinon celui de son espèce (Epsi, Ploc, Hulu…). */
export const mascotName = (settings = getState().kv.settings) => {
  const n = String(settings.mascotName || '').trim();
  return (DEFAULT_NAMES.has(n) ? speciesOf(settings.mascotKind).defName : n).slice(0, 20);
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
function Face({ mood, look, mouthDy = 0 }) {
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
      {mouthDy ? <g transform={`translate(0 ${mouthDy})`}>{mouth}</g> : mouth}
      {mood === 'sad' && <path d="M36.5 68c-1.4 2.4-1.8 3.6-1.8 4.4a1.8 1.8 0 0 0 3.6 0c0-.8-.4-2-1.8-4.4z" fill="#8fd3ff" class="m-tear" />}
    </g>
  );
}

const HEART = 'M0 2.2c-1.6-3.2-6-2-5 1.6L0 8.4l5-4.6C6 .2 1.6-1 0 2.2z';
const MOOD_ACT = { proud: 'jump', love: 'jump', cheer: 'dance', wow: 'spin', sad: 'droop', think: 'tilt', sleepy: 'breathe', dizzy: 'wobble' };
const TAPS = [['love', 'wiggle'], ['cheer', 'jump'], ['wow', 'spin'], ['happy', 'wiggle'], ['proud', 'jump']];

/**
 * La mascotte. `level` : niveau (sinon le tien), `hat`/`acc` : identifiants d'objets,
 * `act` : animation (jump, spin, dance, wave, droop, tilt…), `track` : suit le doigt / la souris des yeux,
 * `interactive` : réagit quand on la touche (onTap reçoit l'humeur choisie).
 */
export function Mascot({ size = 96, mood = 'happy', level, hat, acc, skin, animate = true, dim = false, stage: forceStage, act, track = false, interactive = false, onTap, kind }) {
  const s = useStore();
  const set = s.kv.settings;
  const sp = speciesOf(kind ?? set.mascotKind);
  const lv = level ?? levelFor(s.game?.xp || 0).level;
  const si = Math.max(0, Math.min(9, forceStage ?? stageIndex(lv)));
  const st = sp.stages[si];
  const flame = skin !== undefined ? skin : equipped(set, 'flame');
  const colors = sp.id === 'flamme' && flame?.colors && si < 4 ? flame.colors : st.colors;
  const scale = STAGE_SCALE[si];
  const hatId = (hat ?? equipped(set, 'mhat')?.id ?? '').split(':')[1];
  const accId = (acc ?? equipped(set, 'macc')?.id ?? '').split(':')[1];
  const uid = `m${sp.id.slice(0, 2)}${si}${colors[0].slice(1)}${colors[1].slice(1)}`;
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
  const up = ['proud', 'love', 'cheer', 'wow'].includes(curMood) || curAct === 'dance';
  const wave = curAct === 'wave';
  const parts = sp.render({ si, colors, uid, animate, arms: si >= 1, up, wave });
  const nPart = STAGE_PARTICLES[si];
  const falling = sp.particle === 'feather' || (sp.particle === 'spore' && si === 6);
  const particle = (i) => {
    const x = 50 + ((i * 37) % 30) - 15, y = 92 - 70 * scale + ((i * 13) % 12);
    const fx = ((i * 29) % 70) + 15, fy = 24 + ((i * 11) % 14);
    const style = { animationDelay: `${(i * 0.53) % 2.6}s`, animationDuration: `${(falling ? 3.4 : 2.2) + ((i * 0.37) % 1.2)}s` };
    switch (sp.particle) {
      case 'bubble': return <circle cx={x} cy={y + 6} r={1.2 + ((i * 7) % 5) / 4} fill={colors[2]} fill-opacity=".35" stroke="#fff" stroke-width=".7" style={style} />;
      case 'feather': return <ellipse cx={fx} cy={fy} rx=".9" ry="2.4" fill={i % 2 ? colors[2] : colors[0]} stroke={shade(colors[1], -0.1)} stroke-width=".3" style={style} />;
      case 'spore': return si === 6
        ? <ellipse cx={fx} cy={fy} rx="1.7" ry="1.1" fill="#ffb3cf" style={style} />
        : <circle cx={x} cy={y} r={0.8 + ((i * 7) % 5) / 6} fill={i % 2 ? '#fff6a8' : '#c8f59a'} style={style} />;
      case 'sparkle': return <path d={STAR} transform={`translate(${x} ${y}) scale(${0.35 + ((i * 7) % 5) / 14})`} fill={i % 2 ? '#fff' : colors[0]} style={style} />;
      default: return <circle cx={x} cy={y} r={0.9 + ((i * 7) % 5) / 6} fill={i % 2 ? colors[2] : colors[0]} style={style} />;
    }
  };
  const rays = si >= 8 && animate && (
    <g class="m-rays" style={{ transformOrigin: '50px 60px' }} opacity=".3">
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180, a1 = a - 0.07, a2 = a + 0.07;
        return <path d={`M50 60L${(50 + 52 * Math.cos(a1)).toFixed(1)} ${(60 + 52 * Math.sin(a1)).toFixed(1)}L${(50 + 52 * Math.cos(a2)).toFixed(1)} ${(60 + 52 * Math.sin(a2)).toFixed(1)}Z`} fill={i % 2 ? colors[2] : colors[0]} />;
      })}
    </g>
  );
  return (
    <svg ref={svg} class={`mascot sp-${sp.id} ${animate ? 'anim' : ''} ${dim ? 'dim' : ''} ${interactive ? 'tappable' : ''} st-${si} ${curAct ? `act-${curAct}` : ''}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" onClick={onClick}>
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
        <linearGradient id={`${uid}w`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff1b0" />
          <stop offset=".5" stop-color="#ffb347" />
          <stop offset="1" stop-color="#e8613c" />
        </linearGradient>
        <linearGradient id={`${uid}x`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color={colors[2]} />
          <stop offset=".55" stop-color={colors[0]} />
          <stop offset="1" stop-color={colors[1]} />
        </linearGradient>
        <linearGradient id={`${uid}t`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={colors[0]} stop-opacity=".9" />
          <stop offset="1" stop-color={colors[2]} stop-opacity="0" />
        </linearGradient>
      </defs>
      {rays}
      {animate && <circle cx="50" cy={92 - 34 * scale} r={46 * scale} fill={`url(#${uid}g)`} class="m-glow" />}
      {si >= 6 && animate && <g class="m-aura" fill="none" stroke={colors[0]} stroke-width="1.6"><circle cx="50" cy="60" r="36" /><circle cx="50" cy="60" r="36" style={{ animationDelay: '-1.4s' }} /></g>}
      <ellipse cx="50" cy="95" rx={26 * scale} ry="3" fill="#000" opacity=".12" class="m-shadow" />
      <g class="m-bob">
        <g class="m-act" key={tap?.n || curAct}>
          <g transform={`translate(50 92) scale(${scale}) translate(-50 -92)`}>
            {parts.behind}
            <g class={si === 9 && animate ? 'm-prism' : ''}>{parts.body}</g>
            {accId === 'scarf' || accId === 'bow' || accId === 'medal' ? ACCS[accId] : null}
            <Face mood={curMood} look={track ? look : null} mouthDy={parts.mouthDy} />
            {parts.front}
            {accId && !['scarf', 'bow', 'medal'].includes(accId) ? ACCS[accId] : null}
            {hatId && HATS[hatId] && <g transform={`translate(0 ${sp.hatDy})`}>{HATS[hatId]}</g>}
            {si === 9 && !hatId && <g transform={`translate(0 ${sp.hatDy - 5})`}><g class="m-crown">{HATS.crown}</g></g>}
          </g>
        </g>
        {animate && <g class={`m-embers ${falling ? 'fall' : ''}`}>{Array.from({ length: nPart }, (_, i) => particle(i))}</g>}
        {si >= 3 && animate && <g class="m-sparks">{[[16, 30], [86, 26], [82, 62], [12, 60]].map(([x, y], i) => <path d={STAR} transform={`translate(${x} ${y}) scale(${0.8 + (i % 2) * 0.3})`} fill={i % 2 ? '#fff6c8' : colors[0]} style={{ animationDelay: `${i * 0.55}s` }} />)}</g>}
        {si >= 7 && animate && <g class="m-orbs">{[0, 1, 2].map((i) => (
          <circle r={2.4 - i * 0.3} fill={i === 1 ? colors[0] : colors[2]} stroke={shade(colors[1], -0.1)} stroke-width=".6">
            <animateMotion dur="4.5s" begin={`${-i * 1.5}s`} repeatCount="indefinite" path="M90 64a40 12 0 1 1-80 0a40 12 0 1 1 80 0" />
          </circle>
        ))}</g>}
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
  const STAGES = stagesOf(mascotKind());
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

/** Fiche de la mascotte : choix de l'espèce, nom, 10 stades (aperçu), tenues. */
export function MascotSheet({ onClose }) {
  const s = useStore();
  const lv = levelFor(s.game?.xp || 0);
  const si = stageFor(lv.level);
  const kind = mascotKind(s.kv.settings);
  const STAGES = stagesOf(kind);
  const [name, setName] = useState(mascotName(s.kv.settings));
  const [play, setPlay] = useState(null); // [act, mood, n]
  const [said, setSaid] = useState(null);
  const [peek, setPeek] = useState(null); // stade montré en aperçu
  const owned = s.hx.owned;
  const next = STAGES[si + 1];
  const pct = next ? Math.max(0, Math.min(1, (lv.level - STAGES[si].min + lv.progress) / (next.min - STAGES[si].min))) : 1;
  useEffect(() => { setName(mascotName(s.kv.settings)); setPeek(null); }, [kind]);
  const saveName = () => { const n = name.trim().slice(0, 20); updateSettings({ mascotName: n }); if (!n) setName(mascotName({ ...s.kv.settings, mascotName: '' })); };
  useEffect(() => { if (!play) return; const t = setTimeout(() => setPlay(null), 2200); return () => clearTimeout(t); }, [play]);
  const choose = (id) => {
    if (id === kind) return;
    updateSettings({ mascotKind: id });
    setPlay(['jump', 'cheer', Date.now()]);
    const sp = SPECIES_LIST.find((x) => x.id === id);
    setSaid(`${DEFAULT_NAMES.has(String(s.kv.settings.mascotName || '').trim()) ? `Salut, moi c’est ${sp.defName} !` : 'Nouvelle apparence !'} ${sp.blurb}`);
  };
  const row = (cat) => ITEMS.filter((i) => i.cat === cat).map((it) => {
    const has = owned.has(it.id), on = equipped(s.kv.settings, cat).id === it.id;
    return (
      <button class={`m-outfit ${on ? 'on' : ''} ${has ? '' : 'locked'}`} onClick={() => { if (!has) { location.hash = '#/shop?cat=mascot'; return; } equipItem(it.id); setPlay(['jump', 'proud', Date.now()]); }} title={it.name}>
        <Mascot size={52} animate={false} hat={cat === 'mhat' ? it.id : undefined} acc={cat === 'macc' ? it.id : undefined} />
        <span class="tiny">{has ? it.name : `🔒 ${it.price} HX`}</span>
      </button>
    );
  });
  const shown = peek ?? si;
  return (
    <Sheet onClose={onClose}>
      <div class="m-hero">
        <div class="m-hero-bg" />
        <Mascot size={150} stage={peek ?? undefined} mood={play ? play[1] : 'happy'} act={play ? play[0] : 'wave'} key={`${kind}-${peek}-${play ? play[2] : 'idle'}`} track interactive onTap={(m) => setSaid(pickOne(TAP_LINES[m] || TAP_LINES.happy))} />
        <div class="mascot-bubble big m-hero-say"><Typed text={peek != null ? `Au niveau ${STAGES[peek].min}, je deviendrai ${STAGES[peek].name} ! ${STAGES[peek].desc}` : said || `Salut, c’est ${mascotName(s.kv.settings)} ! Touche-moi pour voir.`} /></div>
      </div>
      <div class="m-play">{PLAY.map(([a, m, l]) => <button class="chip-btn" onClick={() => { setPeek(null); setPlay([a, m, Date.now()]); }}>{l}</button>)}</div>

      <div class="section-title" style={{ marginTop: 14 }}><h2>Ta mascotte</h2><span class="tiny faint">change quand tu veux</span></div>
      <div class="m-species" role="radiogroup" aria-label="Choisir ta mascotte">
        {SPECIES_LIST.map((sp) => (
          <button role="radio" aria-checked={sp.id === kind} class={`m-sp ${sp.id === kind ? 'on' : ''}`} data-kind={sp.id} onClick={() => choose(sp.id)}>
            {/* agrandie selon le stade, pour que les petites formes restent lisibles */}
            <span class="m-sp-pic" style={{ '--k': 1 / STAGE_SCALE[si] }}><Mascot kind={sp.id} size={58} animate={sp.id === kind} hat="" acc="" /></span>
            <b class="small">{sp.label}</b>
            <span class="tiny faint">{sp.stages[si].name}</span>
          </button>
        ))}
      </div>

      <label class="field" style={{ marginTop: 12 }}><span>Son nom</span>
        <input value={name} maxLength={20} placeholder={speciesOf(kind).defName} onInput={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} aria-label="Nom de ta mascotte" />
      </label>
      <div class="m-level">
        <div class="row between"><b class="small">{STAGES[si].name} · niveau {lv.level}{lv.max ? ' (max)' : ''}</b><span class="tiny faint">{next ? `${next.name} au niveau ${next.min}` : 'stade ultime !'}</span></div>
        <div class="progress"><div style={{ width: `${pct * 100}%` }} /></div>
        <p class="tiny muted" style={{ margin: '6px 0 0' }}>{STAGES[si].desc} Elle grandit quand tu gagnes de l’XP (exercices, cartes, colles, gammes), jusqu’au niveau 100. Change d’espèce quand tu veux : elle garde ton niveau.</p>
      </div>
      <div class="m-stages" aria-label="Les 10 stades (touche pour voir)">
        {STAGES.map((st, i) => (
          <button class={`m-stage ${i <= si ? 'got' : ''} ${i === si ? 'cur' : ''} ${i === shown && peek != null ? 'peek' : ''}`} onClick={() => { setPlay(null); setPeek(i === si ? null : i); }} title={`${st.name} · niveau ${st.min}`}>
            <Mascot size={46} stage={i} level={st.min} animate={false} mood={i <= si ? 'happy' : 'sleepy'} skin={null} hat="" acc="" />
            <span class="tiny">{i <= si ? st.name : `niv. ${st.min}`}</span>
          </button>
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
