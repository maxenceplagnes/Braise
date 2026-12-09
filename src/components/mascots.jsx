// Les espèces de mascotte : flamme (Epsi), goutte, hibou, pousse et étoile. Chacune a 10 stades,
// du niveau 1 au niveau 100, et se dessine dans le même repère (visage autour de y = 64, pied à
// y = 92) : les chapeaux, accessoires, humeurs et animations communes marchent pour toutes.

/** Niveaux où la mascotte change de stade (communs à toutes les espèces). */
export const STAGE_LEVELS = [1, 3, 6, 10, 15, 22, 35, 50, 70, 100];
/** Taille, nombre de particules : la mascotte grandit puis gagne en éclat. */
export const STAGE_SCALE = [0.62, 0.74, 0.86, 0.96, 1, 1, 1, 1, 1, 1];
export const STAGE_PARTICLES = [2, 3, 4, 6, 7, 8, 9, 10, 11, 12];

export const morph = (paths, dur, begin = '0s') => (
  <animate attributeName="d" dur={dur} begin={begin} repeatCount="indefinite" calcMode="spline"
    keyTimes={paths.length === 3 ? '0;.25;.5;.75;1' : '0;.5;1'} keySplines={paths.length === 3 ? '.45 0 .55 1;.45 0 .55 1;.45 0 .55 1;.45 0 .55 1' : '.45 0 .55 1;.45 0 .55 1'}
    values={paths.length === 3 ? [paths[0], paths[1], paths[0], paths[2], paths[0]].join(';') : [paths[0], paths[1], paths[0]].join(';')} />
);
/** Assombrit (f < 0) ou éclaircit (f > 0) une couleur #rrggbb. */
export const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, p = Math.abs(f);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round((t - v) * p + v));
  return `rgb(${c.join(',')})`;
};
export const STAR = 'M0-4l1.1 2.9L4 0 1.1 1.1 0 4-1.1 1.1-4 0-1.1-1.1z';
const LEAF = 'M0 0C3-6 11-8 16-5C12 0 6 2 0 0Z';

/** Petits bras en trait (flamme, goutte, pousse). */
function StickArms({ color, up, wave }) {
  return (
    <g stroke={color} stroke-width="6.2" stroke-linecap="round" fill="none">
      <path class="m-arm-l" d={up ? 'M24 70q-8-6-9-16' : 'M24 72q-7 3-8 10'} />
      <path class={`m-arm-r ${wave ? 'waving' : ''}`} d={up || wave ? 'M76 70q8-6 9-16' : 'M76 72q7 3 8 10'} />
    </g>
  );
}
/** Ailes de feu ou de plumes, derrière le corps. */
function Wings({ fill, stroke }) {
  return (
    <g class="m-wings">
      <path class="m-wing-l" d="M25 66C9 62 1 47 4 31c5 7 10 9 15 9-3 3-3 6 1 8-4 2-3 6 1 8-1 3 0 6 4 10z" fill={fill} stroke={stroke} stroke-width="1.4" stroke-linejoin="round" />
      <path class="m-wing-r" d="M75 66c16-4 24-19 21-35-5 7-10 9-15 9 3 3 3 6-1 8 4 2 3 6-1 8 1 3 0 6-4 10z" fill={fill} stroke={stroke} stroke-width="1.4" stroke-linejoin="round" />
    </g>
  );
}
const gloss = <><path d="M28.5 66C27 57 31 50 35.5 44.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3.2" stroke-linecap="round" /><circle cx="37.5" cy="40.5" r="1.6" fill="#fff" opacity=".55" /></>;

// ------------------------------------------------------------------ flamme (Epsi)
const F_BODY = [
  'M50 92C27 92 18 77 20 62C22 51 29 45 33 37C35 31 34 25 31 19C39 21 44 27 45 33C47 24 52 14 61 8C60 17 63 24 68 30C73 36 77 41 79 49C82 58 82 66 80 72C76 85 64 92 50 92Z',
  'M50 92C27 92 18 77 20 62C22 51 28 45 32 37C34 31 32 26 27 21C37 22 43 27 45 33C47 23 50 13 56 6C58 16 62 24 68 30C73 36 78 41 80 49C82 58 82 66 80 72C76 85 64 92 50 92Z',
  'M50 92C27 92 18 77 20 62C22 51 30 45 34 37C36 31 36 24 34 18C41 21 45 27 45 33C48 25 54 15 65 10C62 18 64 24 69 30C74 36 77 41 79 49C82 58 82 66 80 72C76 85 64 92 50 92Z',
];
const F_CORE = [
  'M50 89C38 89 32 81 33 72C34 64 40 60 43 53C45 58 47 60 49 58C51 52 55 47 60 44C60 52 64 56 66 62C69 70 66 80 61 85C58 88 54 89 50 89Z',
  'M50 89C38 89 32 81 33 72C34 63 39 59 41 51C44 57 47 59 49 57C51 50 54 45 58 41C59 50 64 55 66 62C69 70 66 80 61 85C58 88 54 89 50 89Z',
];
function flameBody({ si, colors, uid, animate, arms, up, wave }) {
  const outline = shade(colors[1], -0.38);
  return {
    behind: si >= 5 && <Wings fill={si === 5 ? `url(#${uid}w)` : `url(#${uid}x)`} stroke={si === 5 ? '#e8613c' : shade(colors[1], -0.2)} />,
    body: <>
      <path d={F_BODY[1]} fill={colors[1]} opacity=".55" transform="translate(50 92) scale(1.07 1.05) translate(-50 -92)">{animate && morph([F_BODY[2], F_BODY[0], F_BODY[1]], '2.9s', '-1.1s')}</path>
      {arms && <StickArms color={shade(colors[1], -0.08)} up={up} wave={wave} />}
      <path d={F_BODY[0]} fill={`url(#${uid}b)`} stroke={outline} stroke-opacity=".45" stroke-width="1.3" class="m-body">{animate && morph(F_BODY, '2.4s')}</path>
      <path d={F_CORE[0]} fill={`url(#${uid}c)`} opacity=".6" class="m-core">{animate && morph(F_CORE, '1.7s')}</path>
      {gloss}
    </>,
  };
}

// ------------------------------------------------------------------ goutte (Ploc)
const W_BODY = [
  'M50 16C55 30 80 46 80 66C80 82 67 92 50 92C33 92 20 82 20 66C20 46 45 30 50 16Z',
  'M47 18C54 31 81 47 81 67C81 82 67 92 50 92C33 92 19 82 19 67C19 47 42 31 47 18Z',
  'M53 17C57 30 79 46 79 66C79 82 67 92 50 92C33 92 21 82 21 66C21 46 48 30 53 17Z',
];
const W_CORE = [
  'M50 87C40 87 33 81 33 72C33 64 41 59 50 59C59 59 67 64 67 72C67 81 60 87 50 87Z',
  'M50 87C39 87 32 80 32 72C32 65 40 61 50 61C60 61 68 65 68 72C68 80 61 87 50 87Z',
];
function waterBody({ si, colors, uid, animate, arms, up, wave }) {
  const outline = shade(colors[1], -0.35);
  return {
    behind: <>
      {si >= 5 && (
        <g class="m-wings">
          <path class="m-wing-l" d="M23 70C9 68 3 56 6 45c4 6 9 9 13 9-2 3-1 6 2 7-2 3 0 6 2 9z" fill={colors[0]} stroke={outline} stroke-opacity=".5" stroke-width="1.3" />
          <path class="m-wing-r" d="M77 70c14-2 20-14 17-25-4 6-9 9-13 9 2 3 1 6-2 7 2 3 0 6-2 9z" fill={colors[0]} stroke={outline} stroke-opacity=".5" stroke-width="1.3" />
        </g>
      )}
      {si >= 7 && <g class="m-waves" fill="none" stroke={colors[2]} stroke-width="1.6" stroke-linecap="round" opacity=".8">
        <ellipse cx="50" cy="93" rx="30" ry="4" /><ellipse cx="50" cy="93" rx="30" ry="4" style={{ animationDelay: '-1.2s' }} />
      </g>}
    </>,
    body: <>
      {arms && <StickArms color={shade(colors[1], -0.05)} up={up} wave={wave} />}
      <path d={W_BODY[0]} fill={`url(#${uid}b)`} stroke={outline} stroke-opacity=".45" stroke-width="1.3" class="m-body">{animate && morph(W_BODY, '3.2s')}</path>
      <path d={W_CORE[0]} fill={`url(#${uid}c)`} opacity=".5" class="m-core">{animate && morph(W_CORE, '2.2s')}</path>
      <path d="M29 64C29 54 35 44 42 36" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3.4" stroke-linecap="round" />
      <ellipse cx="62" cy="44" rx="2.2" ry="3.2" fill="#fff" opacity=".55" transform="rotate(30 62 44)" />
      {si === 4 && <path class="m-sway" d="M52 20c6-6 16-6 20 1-5-2-9 0-10 4 4-1 7 1 7 4-6 1-12-1-17-9z" fill={colors[2]} stroke={outline} stroke-opacity=".5" stroke-width="1.1" />}
      {si === 5 && <g fill="#eaf8ff" stroke="#7fb9e6" stroke-width="1" stroke-linejoin="round"><path d="M41 36l3-11 4 9z" /><path d="M47 30l3-14 3 14z" /><path d="M53 34l4-9 2 11z" /></g>}
      {si === 6 && <g class="m-spout" fill={colors[2]}>{[0, 1, 2, 3, 4].map((i) => <circle cx={50 + (i - 2) * 3} cy="14" r={1.6 + (i % 2) * 0.6} style={{ animationDelay: `${i * 0.18}s` }} />)}</g>}
      {si === 8 && <path class="m-bolt" d="M70 20l-7 12h6l-5 11 11-15h-6l5-8z" fill="#ffe76a" stroke="#c9a400" stroke-width=".8" />}
      {si === 9 && <g class="m-glowdots" fill="#9fffe8">{[[36, 52], [64, 50], [30, 78], [70, 80], [50, 46]].map(([x, y], i) => <circle cx={x} cy={y} r="1.8" style={{ animationDelay: `${i * 0.4}s` }} />)}</g>}
    </>,
  };
}

// ------------------------------------------------------------------ hibou (Hulu)
const O_BODY = [
  'M50 92C29 92 21 79 21 64C21 52 25 44 30 39L27 26L39 33C43 31.5 57 31.5 61 33L73 26L70 39C75 44 79 52 79 64C79 79 71 92 50 92Z',
  'M50 92C29 92 21 79 21 64C21 52 25 44 30 39L25 28L39 33C43 31.5 57 31.5 61 33L75 28L70 39C75 44 79 52 79 64C79 79 71 92 50 92Z',
];
const O_BIG = [ // grand-duc : grandes aigrettes
  'M50 92C29 92 21 79 21 64C21 52 25 44 30 39L22 18L39 33C43 31.5 57 31.5 61 33L78 18L70 39C75 44 79 52 79 64C79 79 71 92 50 92Z',
  'M50 92C29 92 21 79 21 64C21 52 25 44 30 39L20 21L39 33C43 31.5 57 31.5 61 33L80 21L70 39C75 44 79 52 79 64C79 79 71 92 50 92Z',
];
const EGG = 'M50 92C33 92 24 81 24 66C24 48 36 32 50 32C64 32 76 48 76 66C76 81 67 92 50 92Z';
function owlBody({ si, colors, uid, animate, up, wave }) {
  const outline = shade(colors[1], -0.3);
  if (si === 0) {
    return {
      body: <>
        <path d={EGG} fill={`url(#${uid}b)`} stroke={outline} stroke-opacity=".5" stroke-width="1.3" class="m-body" />
        {[[34, 50, 3], [63, 46, 2.4], [68, 76, 2.8], [32, 80, 2]].map(([x, y, r]) => <circle cx={x} cy={y} r={r} fill={colors[1]} opacity=".45" />)}
        <path d="M27 56l6-4 5 5 6-5 6 4 6-5 6 5 5-4 6 4" fill="none" stroke={outline} stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" class="m-crack" />
        <path d="M31 70C30 60 34 51 40 45" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round" />
      </>,
    };
  }
  const shape = si === 5 ? O_BIG : O_BODY;
  const wing = (side) => {
    const l = side === 'l';
    const d = up || (!l && wave)
      ? (l ? 'M25 66C15 63 9 57 8 49C15 51 22 56 28 61Z' : 'M75 66C85 63 91 57 92 49C85 51 78 56 72 61Z')
      : (l ? 'M24 62C15 66 12 76 16 86C21 82 26 77 28 70Z' : 'M76 62C85 66 88 76 84 86C79 82 74 77 72 70Z');
    return <path class={`m-arm-${side} ${!l && wave ? 'waving' : ''}`} d={d} fill={shade(colors[0], -0.12)} stroke={outline} stroke-opacity=".5" stroke-width="1.2" />;
  };
  return {
    behind: si === 5 && <Wings fill={shade(colors[0], -0.05)} stroke={outline} />,
    body: <>
      {wing('l')}{wing('r')}
      <path d={shape[0]} fill={`url(#${uid}b)`} stroke={outline} stroke-opacity=".5" stroke-width="1.3" class="m-body">{animate && morph(shape, '3.6s')}</path>
      <ellipse cx="50" cy="80" rx="17" ry="10.5" fill={colors[2]} opacity=".9" />
      <path d="M43 78l3 2.4 3-2.4M51 78l3 2.4 3-2.4M47 83.5l3 2.4 3-2.4" fill="none" stroke={shade(colors[2], -0.25)} stroke-width="1.1" stroke-linecap="round" />
      {si === 6 && <g fill={colors[1]} opacity=".6">{[[33, 48], [67, 46], [28, 72], [72, 70], [38, 86], [62, 88]].map(([x, y]) => <path d={`M${x - 2} ${y}l2 1.4 2-1.4`} stroke={colors[1]} stroke-width="1.2" fill="none" />)}</g>}
      {si >= 7 && <g fill="#fff">{[[33, 47], [66, 45], [29, 74], [71, 72]].map(([x, y], i) => <path d={STAR} transform={`translate(${x} ${y}) scale(.5)`} class="m-twinkle" style={{ animationDelay: `${i * 0.5}s` }} />)}</g>}
      <circle cx="41" cy="64" r="8.6" fill="#fffaf0" stroke={outline} stroke-opacity=".35" stroke-width="1" />
      <circle cx="59" cy="64" r="8.6" fill="#fffaf0" stroke={outline} stroke-opacity=".35" stroke-width="1" />
      <path d="M35 42C36 39 39 37 42 36" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.6" stroke-linecap="round" />
    </>,
    front: <path d="M50 67.4l-3 1.4 3 4.4 3-4.4z" fill="#f4a13a" stroke="#b86f12" stroke-width=".8" stroke-linejoin="round" />,
    mouthDy: 4,
  };
}

// ------------------------------------------------------------------ pousse (Brindille)
const P_BODY = [
  'M50 92C30 92 21 80 21 66C21 52 33 42 50 42C67 42 79 52 79 66C79 80 70 92 50 92Z',
  'M50 92C29 92 20 81 20 67C20 53 33 43.5 50 43.5C67 43.5 80 53 80 67C80 81 71 92 50 92Z',
];
const leaf = (x, y, a, s, fill, stroke) => <path d={LEAF} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} fill={fill} stroke={stroke} stroke-width={1 / s} stroke-linejoin="round" />;
function plantTop(si, colors) {
  const g = '#5fbf5a', gd = '#3a8a3a';
  const stem = (h) => <path d={`M50 43C50 ${43 - h * 0.5} 51 ${43 - h * 0.8} 52 ${43 - h}`} fill="none" stroke={gd} stroke-width="2.4" stroke-linecap="round" />;
  const flower = (x, y, petal, r = 1) => (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      {[0, 72, 144, 216, 288].map((a) => <ellipse cx="0" cy="-5" rx="3.4" ry="5" fill={petal} transform={`rotate(${a})`} stroke={shade(petal.startsWith('#') ? petal : '#ff9ec4', -0.2)} stroke-width=".6" />)}
      <circle r="2.8" fill="#ffd25a" />
    </g>
  );
  const canopy = (fill, fruits, fruitCol) => (
    <g>
      <path d="M50 44V30" stroke="#8a5a32" stroke-width="4" stroke-linecap="round" />
      {[[36, 30, 11], [64, 30, 11], [50, 22, 13], [42, 36, 9], [58, 36, 9]].map(([x, y, r]) => <circle cx={x} cy={y} r={r} fill={fill} stroke={shade(fill.startsWith('#') ? fill : '#4caf50', -0.25)} stroke-width="1" />)}
      <circle cx="44" cy="20" r="3.4" fill="#fff" opacity=".35" />
      {fruits && [[40, 26], [58, 22], [63, 34], [47, 33]].map(([x, y], i) => <circle cx={x} cy={y} r="2.3" fill={fruitCol} class={si >= 8 ? 'm-twinkle' : ''} style={{ animationDelay: `${i * 0.4}s` }} />)}
    </g>
  );
  switch (si) {
    case 0: return <g>{stem(8)}{leaf(52, 35, -30, 0.6, g, gd)}</g>;
    case 1: return <g>{stem(10)}{leaf(52, 34, -35, 0.8, g, gd)}{leaf(51, 36, 200, 0.7, g, gd)}</g>;
    case 2: return <g>{stem(14)}{leaf(51, 36, -30, 0.85, g, gd)}{leaf(51, 38, 205, 0.8, g, gd)}<ellipse cx="52" cy="26" rx="3.6" ry="5" fill="#ff8fb4" stroke="#c24f7a" stroke-width=".8" /><path d="M49 29q3 3 6 0" fill={g} /></g>;
    case 3: return <g>{stem(14)}{leaf(51, 37, -30, 0.85, g, gd)}{leaf(51, 39, 205, 0.8, g, gd)}{flower(52, 25, '#ff9ec4')}</g>;
    case 4: return <g>{stem(16)}{leaf(51, 38, -20, 0.9, g, gd)}{leaf(51, 40, 200, 0.9, g, gd)}{leaf(51, 32, -60, 0.8, g, gd)}{leaf(51, 33, 240, 0.8, g, gd)}{flower(52, 24, '#ffd0e4', 0.8)}</g>;
    case 5: return canopy('#58b45a');
    case 6: return canopy('#ffb3cf', true, '#ff6b9d');
    case 7: return canopy('#f2994a', true, '#c0392b');
    case 8: return canopy('#2f9e74', true, '#ffd25a');
    default: return canopy(colors[0], true, '#fff3a0');
  }
}
function plantBody({ si, colors, uid, animate, arms, up, wave }) {
  const outline = shade(colors[1], -0.3);
  return {
    body: <>
      {arms && <StickArms color={shade(colors[1], -0.1)} up={up} wave={wave} />}
      <g class="m-sway">{plantTop(si, colors)}</g>
      <path d={P_BODY[0]} fill={`url(#${uid}b)`} stroke={outline} stroke-opacity=".45" stroke-width="1.3" class="m-body">{animate && morph(P_BODY, '3s')}</path>
      <path d="M50 86C40 86 34 80 34 73C34 67 41 64 50 64C59 64 66 67 66 73C66 80 60 86 50 86Z" fill={`url(#${uid}c)`} opacity=".45" />
      <path d="M28 70C27 61 31 53 38 48" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3.2" stroke-linecap="round" />
    </>,
  };
}

// ------------------------------------------------------------------ étoile (Stella)
const starPath = (R, r, cx = 50, cy = 60) => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (-90 + i * 36) * Math.PI / 180, rr = i % 2 ? r : R;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
};
const S_BODY = [starPath(35, 20), starPath(36.5, 19), starPath(34, 21)];
function starBody({ si, colors, uid, animate }) {
  const outline = shade(colors[1], -0.3);
  return {
    behind: <>
      {si === 1 && <g class="m-trail" fill="none" stroke-linecap="round">
        <path d="M32 72C20 78 10 86 0 98" stroke={`url(#${uid}t)`} stroke-width="9" />
        <path d="M40 80C30 86 22 92 14 100" stroke={`url(#${uid}t)`} stroke-width="5" />
        <path d="M27 63C15 66 6 71-2 78" stroke={`url(#${uid}t)`} stroke-width="4" />
      </g>}
      {si === 5 && <g class="m-beams" style={{ transformOrigin: '50px 60px' }}><path d="M50 60L43 0h14zM50 60l-7 60h14z" fill={colors[1]} opacity=".28" /><path d="M50 60L47 4h6zM50 60l-3 56h6z" fill={colors[0]} opacity=".55" /></g>}
      {(si === 6 || si === 7) && <g fill="none" stroke={colors[2]} stroke-width="1.6" class="m-shock"><circle cx="50" cy="60" r="34" /><circle cx="50" cy="60" r="34" style={{ animationDelay: '-1s' }} /></g>}
      {si === 8 && <g class="m-nebula" style={{ transformOrigin: '50px 60px' }}>{[[30, 48, '#b38cff'], [70, 50, '#5fd0d8'], [50, 82, '#ff8fc8'], [50, 34, '#8fb6ff']].map(([x, y, c]) => <ellipse cx={x} cy={y} rx="18" ry="11" fill={c} opacity=".35" />)}</g>}
      {si === 9 && <g class="m-galaxy" style={{ transformOrigin: '50px 60px' }} fill="none" stroke-linecap="round">
        {[0, 90, 180, 270].map((r, i) => (
          <path d="M50 26C72 22 92 36 94 58" transform={`rotate(${r} 50 60)`} stroke={i % 2 ? colors[0] : colors[2]} stroke-width={i % 2 ? 2.2 : 3.4} stroke-dasharray={i % 2 ? '1 5' : 'none'} opacity=".7" />
        ))}
        {[[92, 40], [12, 82], [30, 18], [72, 100]].map(([x, y]) => <circle cx={x} cy={y} r="1.6" fill="#fff" />)}
      </g>}
    </>,
    body: <>
      <path d={S_BODY[0]} fill={`url(#${uid}b)`} stroke={`url(#${uid}b)`} stroke-width="9" stroke-linejoin="round" class="m-body">{animate && morph(S_BODY, '2.6s')}</path>
      <path d={S_BODY[0]} fill="none" stroke={outline} stroke-opacity=".35" stroke-width="1.2" stroke-linejoin="round" transform="translate(50 60) scale(1.13) translate(-50 -60)">{animate && morph(S_BODY, '2.6s')}</path>
      <circle cx="50" cy="66" r="15" fill={`url(#${uid}c)`} opacity=".45" />
      <path d="M33 52C35 46 39 41 44 38" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round" />
    </>,
  };
}

/** Les espèces. stages[i] : nom, phrase, couleurs [principale, sombre, claire]. */
export const SPECIES = {
  flamme: {
    id: 'flamme', label: 'Flamme', defName: 'Epsi', emoji: '🔥', particle: 'ember', render: flameBody, hatDy: 0,
    blurb: 'Une petite flamme vive qui finit en flamme éternelle.',
    stages: [
      { name: 'Étincelle', colors: ['#ffc15a', '#ff8a3d', '#fff3c4'], desc: 'Une toute petite flamme, curieuse de tout.' },
      { name: 'Flammèche', colors: ['#ffa64a', '#ff6a2b', '#ffe8a8'], desc: 'Elle a des petits bras et adore applaudir.' },
      { name: 'Flamme', colors: ['#ff8a3d', '#f0482b', '#ffdc85'], desc: 'Une vraie flamme, vive et pleine d’énergie.' },
      { name: 'Brasier', colors: ['#ff6a3a', '#d42a2a', '#ffc25e'], desc: 'Ça crépite ! Des étincelles volent autour d’elle.' },
      { name: 'Feu bleu', colors: ['#7cc0ff', '#2b6fe0', '#f0f8ff'], desc: 'La flamme la plus chaude : elle vire au bleu.' },
      { name: 'Phénix', colors: ['#ffd25a', '#e8613c', '#fff7d6'], desc: 'Des ailes de feu lui poussent.' },
      { name: 'Flamme d’argent', colors: ['#dfe7f7', '#8d9bc0', '#ffffff'], desc: 'Une flamme blanche comme le métal en fusion, entourée d’une aura.' },
      { name: 'Soleil', colors: ['#ffe066', '#ff9f1c', '#fffbe0'], desc: 'Elle brille comme un petit soleil ; des astres tournent autour d’elle.' },
      { name: 'Comète', colors: ['#d68cff', '#7b3fe4', '#fbeaff'], desc: 'Une flamme violette qui file entre les étoiles, rayons de lumière derrière elle.' },
      { name: 'Flamme éternelle', colors: ['#ff8ad8', '#5b6cff', '#fff6ff'], desc: 'Le stade ultime, niveau 100 : une flamme aux mille couleurs, couronnée.' },
    ],
  },
  goutte: {
    id: 'goutte', label: 'Goutte', defName: 'Ploc', emoji: '💧', particle: 'bubble', render: waterBody, hatDy: 5,
    blurb: 'Une goutte gélatineuse qui devient océan.',
    stages: [
      { name: 'Rosée', colors: ['#bfeaff', '#7cc6ec', '#f4fcff'], desc: 'Une goutte de rosée toute fraîche.' },
      { name: 'Goutte', colors: ['#8fd3ff', '#3a9ae0', '#e8f7ff'], desc: 'Elle a des petits bras et fait des bulles.' },
      { name: 'Source', colors: ['#6cc4f5', '#2384cf', '#dff4ff'], desc: 'Une eau claire qui jaillit, pleine d’énergie.' },
      { name: 'Ruisseau', colors: ['#4fb3e8', '#1b6fb8', '#d6f0ff'], desc: 'Ça clapote ! Des éclats brillent autour d’elle.' },
      { name: 'Vague', colors: ['#3aa7d8', '#135f9e', '#c8ecff'], desc: 'Une crête de vague sur la tête, prête à surfer.' },
      { name: 'Glacier', colors: ['#c4ecff', '#5aa0d6', '#ffffff'], desc: 'Elle se cristallise : nageoires et couronne de glace.' },
      { name: 'Geyser', colors: ['#5ad1e6', '#1b8aa6', '#e0fbff'], desc: 'Un jet d’eau jaillit de sa tête, entouré d’une aura.' },
      { name: 'Océan', colors: ['#2b7fd8', '#0f3f8c', '#9fd6ff'], desc: 'Profonde comme l’océan ; des vagues tournent à ses pieds.' },
      { name: 'Tempête', colors: ['#5c6f99', '#263254', '#c9d6f5'], desc: 'Une goutte d’orage qui fait gronder l’éclair.' },
      { name: 'Abysse', colors: ['#36d6c3', '#3b2a8f', '#e5fffb'], desc: 'Le stade ultime, niveau 100 : une créature des abysses, lumineuse et couronnée.' },
    ],
  },
  hibou: {
    id: 'hibou', label: 'Hibou', defName: 'Hulu', emoji: '🦉', particle: 'feather', render: owlBody, hatDy: -3,
    blurb: 'Il sort de son œuf et devient gardien du savoir.',
    stages: [
      { name: 'Œuf', colors: ['#fbf1de', '#d9c39a', '#fffaf0'], desc: 'Un œuf qui commence à se fendiller… deux yeux t’observent.' },
      { name: 'Poussin', colors: ['#ffd76a', '#e8a93a', '#fff3c4'], desc: 'Tout duveteux, il bat déjà des ailes.' },
      { name: 'Chouette', colors: ['#c8956a', '#8a5a3a', '#f1dcc0'], desc: 'Une petite chouette, ronde et attentive.' },
      { name: 'Hibou', colors: ['#a8774f', '#6b4428', '#ead2b2'], desc: 'Il hulule ! Des éclats brillent autour de lui.' },
      { name: 'Hibou savant', colors: ['#8a6a8f', '#5a3f63', '#e6d5ea'], desc: 'Il a lu tous tes cours, deux fois.' },
      { name: 'Grand-duc', colors: ['#8a5d3a', '#45291a', '#ecd0a6'], desc: 'Grandes aigrettes et ailes déployées.' },
      { name: 'Harfang', colors: ['#f4f6fa', '#9aa6bd', '#ffffff'], desc: 'Blanc comme la neige, entouré d’une aura.' },
      { name: 'Hibou astral', colors: ['#4a5fb0', '#1e2a5c', '#c3d0ff'], desc: 'Ses plumes brillent d’étoiles ; des astres tournent autour de lui.' },
      { name: 'Gardien du savoir', colors: ['#7b4fc4', '#3d1f70', '#e8d8ff'], desc: 'Il veille sur les formules ; des rayons de lumière l’entourent.' },
      { name: 'Hibou cosmique', colors: ['#3b2f8a', '#120c33', '#a6e3ff'], desc: 'Le stade ultime, niveau 100 : un hibou fait de galaxies, couronné.' },
    ],
  },
  pousse: {
    id: 'pousse', label: 'Pousse', defName: 'Brindille', emoji: '🌱', particle: 'spore', render: plantBody, hatDy: 1,
    blurb: 'Une graine qui grandit jusqu’à l’arbre de vie.',
    stages: [
      { name: 'Graine', colors: ['#d3a56d', '#8a6236', '#f4dfbf'], desc: 'Une petite graine avec une toute première feuille.' },
      { name: 'Pousse', colors: ['#9fd87a', '#4f9a3c', '#e6f7d6'], desc: 'Deux feuilles et deux petits bras.' },
      { name: 'Bourgeon', colors: ['#8ccf6a', '#3f8a33', '#e0f5cf'], desc: 'Un bouton de fleur se prépare.' },
      { name: 'Fleur', colors: ['#7fc75e', '#367d2e', '#dcf3c8'], desc: 'Elle fleurit ! Du pollen vole autour d’elle.' },
      { name: 'Arbuste', colors: ['#6fbb55', '#2f6f28', '#d4efc0'], desc: 'Des feuilles partout et une fleur au sommet.' },
      { name: 'Arbre', colors: ['#7a5a3a', '#4a3220', '#c9a77f'], desc: 'Un vrai petit arbre, avec un feuillage touffu.' },
      { name: 'Cerisier', colors: ['#8a5a4a', '#4e2f26', '#e3b9a8'], desc: 'En fleurs, entouré d’une aura et de pétales.' },
      { name: 'Arbre ancien', colors: ['#6e4a2e', '#3c2614', '#d8b48a'], desc: 'Un feuillage d’automne ; des astres tournent autour de lui.' },
      { name: 'Arbre-monde', colors: ['#4e6e5a', '#22382a', '#b8dcc3'], desc: 'Ses fruits brillent ; des rayons de lumière l’entourent.' },
      { name: 'Arbre de vie', colors: ['#3fd68f', '#1d6b4f', '#eafff4'], desc: 'Le stade ultime, niveau 100 : l’arbre de vie aux fruits d’or, couronné.' },
    ],
  },
  etoile: {
    id: 'etoile', label: 'Étoile', defName: 'Stella', emoji: '⭐', particle: 'sparkle', render: starBody, hatDy: -4,
    blurb: 'Une poussière d’étoile qui devient galaxie.',
    stages: [
      { name: 'Poussière d’étoile', colors: ['#fff2b8', '#e6c25a', '#fffdf0'], desc: 'Une minuscule poussière qui scintille.' },
      { name: 'Étoile filante', colors: ['#ffe680', '#e0a92e', '#fffbe0'], desc: 'Elle file, une traînée de lumière derrière elle.' },
      { name: 'Étoile', colors: ['#ffd84a', '#e39a14', '#fff6c8'], desc: 'Une vraie étoile, toute pétillante.' },
      { name: 'Géante rouge', colors: ['#ff9a5a', '#d4452a', '#ffe0b8'], desc: 'Elle enfle et rougeoie ; des éclats volent autour d’elle.' },
      { name: 'Étoile bleue', colors: ['#9fd0ff', '#3a78e0', '#f2f9ff'], desc: 'La plus chaude des étoiles : elle vire au bleu.' },
      { name: 'Pulsar', colors: ['#b8c8ff', '#5a5fd8', '#ffffff'], desc: 'Elle tourne sur elle-même et balaie le ciel de ses faisceaux.' },
      { name: 'Nova', colors: ['#ffc1e3', '#e0569a', '#fff4fa'], desc: 'Elle explose de lumière, entourée d’une aura.' },
      { name: 'Supernova', colors: ['#ffb347', '#d6336c', '#fff1c8'], desc: 'Une onde de choc ; des astres tournent autour d’elle.' },
      { name: 'Nébuleuse', colors: ['#c79bff', '#6a3fc4', '#f4ebff'], desc: 'Des nuages colorés l’entourent, et des rayons de lumière.' },
      { name: 'Galaxie', colors: ['#9fe8ff', '#5a3fd0', '#ffffff'], desc: 'Le stade ultime, niveau 100 : une galaxie entière, couronnée.' },
    ],
  },
};
export const SPECIES_LIST = Object.values(SPECIES);
export const speciesOf = (id) => SPECIES[id] || SPECIES.flamme;
export const stageIndex = (level) => STAGE_LEVELS.reduce((b, m, i) => (level >= m ? i : b), 0);
