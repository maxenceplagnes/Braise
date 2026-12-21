// Duel de courbes : jeu de tir avec des fonctions, contre Epsi, à plusieurs sur
// un même appareil ou en ligne avec la classe (salle de jeu = un document de quiz).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import * as sync from '../lib/sync.js';
import { useStore, getState, addGame, toast } from '../lib/store.js';
import { sendMessage } from '../lib/chat.js';
import { Duel, botShot, trace, winScore, BOT_LEVELS, OBST_LEVELS, AIDS, AIM_PART, W, H, HIT } from '../lib/courbes.js';
import { bestOf } from '../lib/games.js';
import { Icon } from '../components/Icon.jsx';
import { Confetti } from '../components/Toasts.jsx';

const PREF = 'braise-courbes';
const PREF0 = { mode: 'fx', units: 2, level: 'moyen', n: 2, names: [], timer: 0, aide: 'full', obst: 'normal' };
const loadPref = () => { try { return { ...PREF0, ...JSON.parse(localStorage.getItem(PREF) || '{}') }; } catch { return { ...PREF0 }; } };
const savePref = (p) => localStorage.setItem(PREF, JSON.stringify(p));
const ONLINE_TURN = 90;
const fr = (v) => (Math.round(v * 10) / 10).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const first = (n) => (n || 'Élève').split(' ')[0];
const END_TXT = { obstacle: 'obstacle', edge: 'sorti de la carte', undef: 'valeur non définie', jump: 'la courbe saute', long: 'trop long' };
const duelUrl = (id) => `#/jeux?game=courbes&duel=${encodeURIComponent(id)}`;
const AIDE_TXT = { full: 'visée complète', part: 'début de la visée', none: 'sans visée' };
const num = (v) => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? '0' : String(r); };
/** Début d'une trajectoire : ses `len` premières unités de longueur. */
function cutPts(pts, len) {
  const out = [pts[0]];
  let l = 0;
  for (let i = 1; i < pts.length && l < len; i++) { l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); out.push(pts[i]); }
  return out;
}

function useSessionMode() {
  useEffect(() => { document.body.classList.add('session-mode'); return () => document.body.classList.remove('session-mode'); }, []);
}

export function Courbes({ query }) {
  const id = query.get('duel');
  if (id) return <OnlineDuel id={id} key={id} />;
  return <CourbesHome />;
}

/* ================================================================ accueil */
function Seg({ value, set, items }) {
  return <div class="seg small-seg">{items.map(([v, l]) => <button class={value === v ? 'on' : ''} onClick={() => set(v)}>{l}</button>)}</div>;
}

function CourbesHome() {
  const s = useStore();
  const [pref, setPref] = useState(loadPref);
  const [cfg, setCfg] = useState(null);
  const set = (k, v) => { const p = { ...pref, [k]: v }; setPref(p); savePref(p); };
  const best = bestOf(s.kv.games, 'courbes');
  const wins = (s.kv.games || []).filter((g) => !g.deleted && g.game === 'courbes' && g.score > 0).length;
  if (cfg) return <LocalGame cfg={cfg} onExit={() => setCfg(null)} key={cfg.seed} />;
  const me = first(s.user?.name) || 'Toi';
  const base = () => ({ seed: String(Date.now()), mode: pref.mode, units: pref.units, timer: pref.timer, aide: pref.aide, obst: pref.obst });
  const vsBot = () => setCfg({ ...base(), level: pref.level, players: [{ name: s.user?.name ? me : 'Toi' }, { name: 'Epsi', bot: true }] });
  const local = () => setCfg({ ...base(), players: Array.from({ length: pref.n }, (_, i) => ({ name: (pref.names[i] || '').trim() || `Joueur ${i + 1}` })) });
  return (
    <div class="cb-page">
      <a class="btn ghost small" href="#/jeux" style={{ marginLeft: -10 }}><Icon name="back" size={18} /> Jeux</a>
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">Jeu de fonctions</div>
          <h1>Duel de courbes</h1>
        </div>
      </div>
      <div class="card cb-rules">
        <p class="small" style={{ marginTop: 0 }}>Chacun son tour, tu écris une <b>fonction</b> : ton tir part de ton pion et suit sa <b>courbe</b>. Elle est décalée verticalement pour passer par ton pion : seule sa forme compte. Contourne les <b>obstacles</b> (ils arrêtent le tir et s’y creusent un trou) et touche les pions adverses. Tout pion sur le trajet est éliminé, même un allié. Le dernier joueur qui a encore des pions gagne.</p>
        <p class="tiny muted" style={{ marginBottom: 6 }}>On écrit comme sur la calculatrice : <code>0.5x + 3sin(x/2)</code>, <code>exp(-(x-4)^2)</code>, <code>|x|</code>, <code>2x²</code>, <code>tanh(x)</code>…</p>
        <p class="tiny muted" style={{ margin: 0 }}><b>Pour débuter :</b> touche un pion adverse sur la carte puis « Viser droit » : ça écrit la droite qui va vers lui. Si un obstacle est sur le chemin, ajoute une <b>bosse</b> (touche « bosse ») et règle sa hauteur en regardant la visée en pointillés.</p>
      </div>

      <div class="card cb-opts">
        <div class="set-row"><span>Type de tir</span><Seg value={pref.mode} set={(v) => set('mode', v)} items={[['fx', 'y = f(x)'], ['ode', 'y′ = f(x, y)']]} /></div>
        {pref.mode === 'ode' && <p class="tiny muted" style={{ margin: '0 0 8px' }}>Équation différentielle : le tir suit la solution de y′ = f(x, y) qui passe par ton pion (Runge-Kutta). Avec <code>y′ = 0.3</code>, c’est une droite ; avec <code>y′ = -y/4</code>, une exponentielle qui se rapproche de l’axe.</p>}
        <div class="set-row"><span>Pions par joueur</span><Seg value={pref.units} set={(v) => set('units', v)} items={[[1, '1'], [2, '2'], [3, '3']]} /></div>
        <div class="set-row"><span>Temps par tour</span><Seg value={pref.timer} set={(v) => set('timer', v)} items={[[0, 'Libre'], [60, '1 min'], [120, '2 min']]} /></div>
        <div class="set-row"><span>Aide à la visée</span><Seg value={pref.aide} set={(v) => set('aide', v)} items={AIDS} /></div>
        <p class="tiny muted cb-aide-txt" style={{ margin: '0 0 8px' }}>{pref.aide === 'full' ? 'Tu vois toute la trajectoire en pointillés avant de tirer, et qui elle touche.' : pref.aide === 'part' ? 'Tu vois seulement le début de la trajectoire. Points ×1,25 contre Epsi.' : 'Pas de visée : un vrai duel. Points ×1,5 contre Epsi.'}</p>
        <div class="set-row"><span>Obstacles</span><Seg value={pref.obst} set={(v) => set('obst', v)} items={OBST_LEVELS} /></div>
      </div>

      <div class="section-title"><h2>Contre Epsi</h2>{best > 0 && <span class="small faint">record {best.toLocaleString('fr-FR')} · {wins} victoire{wins > 1 ? 's' : ''}</span>}</div>
      <div class="card">
        <div class="set-row"><span>Niveau</span><Seg value={pref.level} set={(v) => set('level', v)} items={BOT_LEVELS} /></div>
        <button class="btn primary big" style={{ width: '100%', marginTop: 6 }} onClick={vsBot}><Icon name="play" size={18} fill stroke={0} /> Jouer contre Epsi</button>
        <p class="tiny faint" style={{ marginBottom: 0 }}>{pref.level === 'facile' ? 'Epsi rate la plupart de ses tirs.' : pref.level === 'moyen' ? 'Epsi rate son premier tir et touche à peu près une fois sur trois ensuite.' : 'Epsi vise juste trois fois sur quatre : bon courage.'} Il affiche chaque fonction qu’il tire : de quoi voler ses idées.</p>
      </div>

      <div class="section-title"><h2>À plusieurs sur cet appareil</h2></div>
      <div class="card">
        <div class="set-row"><span>Joueurs</span><Seg value={pref.n} set={(v) => set('n', v)} items={[[2, '2'], [3, '3'], [4, '4']]} /></div>
        <div class="cb-names">
          {Array.from({ length: pref.n }, (_, i) => (
            <input class="input" maxLength={16} placeholder={`Joueur ${i + 1}`} value={pref.names[i] || ''} onInput={(e) => { const names = [...pref.names]; names[i] = e.currentTarget.value; set('names', names); }} />
          ))}
        </div>
        <button class="btn outline" style={{ width: '100%', marginTop: 10 }} onClick={local}>Lancer la partie</button>
      </div>

      <OnlineLobby pref={pref} />
    </div>
  );
}

/* ================================================================ plateau */
function palette() {
  const cs = getComputedStyle(document.body);
  const v = (n, d) => cs.getPropertyValue(n).trim() || d;
  return { bg: v('--surface', '#fff'), ink: v('--ink', '#1b2540'), ink3: v('--ink-3', '#8a93a8'), line: v('--line', '#e5e1d8'), obst: v('--ink-2', '#4a5570'), team: [v('--primary-2', '#3a63c9'), v('--rose', '#e0576b'), v('--mint', '#22a77e'), '#e39b2d'] };
}
export const teamColor = (p) => ['var(--primary-2)', 'var(--rose)', 'var(--mint)', '#e39b2d'][p % 4];

/**
 * Le plateau : dessine la partie, anime les tirs (play(res, p) → Promise), gère le toucher.
 * view.current : { anim, trails, booms, marker, sel } partagé avec le parent.
 */
function Board({ duel, apiRef, onTap, activeU }) {
  const wrap = useRef(null);
  const cv = useRef(null);
  const st = useRef({ anim: null, trails: new Map(), booms: [], marker: null, layerKey: '', layer: null });
  const pal = useMemo(palette, []);
  const reduce = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const activeRef = useRef(activeU);
  activeRef.current = activeU;

  useEffect(() => {
    apiRef.current = {
      play(res, p) {
        if (!res?.pts) return Promise.resolve();
        return new Promise((done) => {
          const dur = reduce ? 350 : Math.max(700, Math.min(3200, res.pts.length * 1.9));
          st.current.anim = { res, p, t0: performance.now(), dur, k: 0, booms: new Set(), done };
        });
      },
      mark(m) { st.current.marker = m; },
      aim(g) { st.current.aim = g; },
      reset() { st.current.trails = new Map(); st.current.booms = []; st.current.anim = null; st.current.aim = null; st.current.layerKey = ''; },
    };
  }, []);

  useEffect(() => {
    const el = cv.current;
    const size = () => {
      if (!wrap.current) return;
      const w = wrap.current.clientWidth;
      const h = Math.round((w * H) / W);
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
      el.style.height = `${h}px`;
      el._dpr = dpr; st.current.layerKey = '';
    };
    size();
    const ro = new ResizeObserver(size); ro.observe(wrap.current);
    let raf = 0;
    const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [duel]);

  function draw(now) {
    const el = cv.current; if (!el || !el.width) return;
    const S = st.current;
    const dpr = el._dpr || 1;
    const w = el.width / dpr, h = el.height / dpr;
    const s = w / (2 * W);
    const X = (x) => (x + W) * s, Y = (y) => (H - y) * s;
    const ctx = el.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, w, h);
    // quadrillage
    ctx.lineWidth = 1;
    for (let x = -W; x <= W; x++) { ctx.globalAlpha = x % 5 === 0 ? 0.8 : 0.3; ctx.strokeStyle = pal.line; ctx.beginPath(); ctx.moveTo(Math.round(X(x)) + 0.5, 0); ctx.lineTo(Math.round(X(x)) + 0.5, h); ctx.stroke(); }
    for (let y = -H; y <= H; y++) { ctx.globalAlpha = y % 5 === 0 ? 0.8 : 0.3; ctx.strokeStyle = pal.line; ctx.beginPath(); ctx.moveTo(0, Math.round(Y(y)) + 0.5); ctx.lineTo(w, Math.round(Y(y)) + 0.5); ctx.stroke(); }
    ctx.globalAlpha = 0.7; ctx.strokeStyle = pal.ink3; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(X(0), 0); ctx.lineTo(X(0), h); ctx.moveTo(0, Y(0)); ctx.lineTo(w, Y(0)); ctx.stroke();
    ctx.globalAlpha = 0.85; ctx.fillStyle = pal.ink3; ctx.font = `600 ${Math.min(12, Math.max(8, Math.round(s * 1.15)))}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let x = -20; x <= 20; x += 5) if (x) ctx.fillText(String(x).replace('-', '−'), X(x), Y(0) + 3);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (let y = -10; y <= 10; y += 5) if (y) ctx.fillText(String(y).replace('-', '−'), X(0) + 4, Y(y));
    // obstacles (calque mis en cache) ; le cratère du tir en cours n'apparaît qu'à la fin
    const a = S.anim;
    const craters = a?.res.crater ? duel.craters.filter((c) => c !== a.res.crater) : duel.craters;
    const key = `${duel.seed}:${w}:${craters.length}`;
    if (S.layerKey !== key) {
      const L = S.layer || document.createElement('canvas');
      L.width = el.width; L.height = el.height;
      const c2 = L.getContext('2d');
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
      c2.clearRect(0, 0, w, h);
      c2.globalCompositeOperation = 'source-over';
      c2.fillStyle = pal.obst;
      for (const o of duel.obstacles) { c2.beginPath(); c2.arc(X(o.x), Y(o.y), o.r * s, 0, Math.PI * 2); c2.fill(); }
      c2.globalCompositeOperation = 'destination-out';
      for (const c of craters) { c2.beginPath(); c2.arc(X(c.x), Y(c.y), c.r * s, 0, Math.PI * 2); c2.fill(); }
      c2.globalCompositeOperation = 'source-over';
      S.layer = L; S.layerKey = key;
    }
    ctx.globalAlpha = 0.82; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(S.layer, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // anciennes trajectoires
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const [p, pts] of S.trails) {
      if (a && a.p === p) continue;
      ctx.globalAlpha = 0.28; ctx.strokeStyle = pal.team[p % 4]; ctx.lineWidth = 1.5;
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.stroke();
    }
    // visée (pointillés) avant le tir
    const g = a ? null : S.aim;
    if (g && g.pts.length > 1) {
      ctx.globalAlpha = 0.8; ctx.strokeStyle = pal.team[g.p % 4]; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); g.pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.stroke();
      ctx.setLineDash([]);
      if (g.full && g.end === 'obstacle') {
        const [ex, ey] = g.pts[g.pts.length - 1]; const q = 4;
        ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(X(ex) - q, Y(ey) - q); ctx.lineTo(X(ex) + q, Y(ey) + q); ctx.moveTo(X(ex) + q, Y(ey) - q); ctx.lineTo(X(ex) - q, Y(ey) + q); ctx.stroke();
      }
    }
    // tir en cours
    let pendingHits = new Set();
    if (a) {
      const t = Math.min(1, (now - a.t0) / a.dur);
      const pts = a.res.pts;
      const k = Math.max(1, Math.floor(t * (pts.length - 1)));
      ctx.globalAlpha = 1; ctx.strokeStyle = pal.team[a.p % 4]; ctx.lineWidth = 2.6;
      ctx.shadowColor = pal.team[a.p % 4]; ctx.shadowBlur = 8;
      ctx.beginPath(); for (let i = 0; i <= k; i++) { const [x, y] = pts[i]; if (i) ctx.lineTo(X(x), Y(y)); else ctx.moveTo(X(x), Y(y)); } ctx.stroke();
      ctx.shadowBlur = 0;
      const [hx, hy] = pts[k];
      ctx.fillStyle = pal.team[a.p % 4]; ctx.beginPath(); ctx.arc(X(hx), Y(hy), 3.5, 0, Math.PI * 2); ctx.fill();
      for (const hit of a.res.hits) {
        if (hit.i > k) pendingHits.add(hit.id);
        else if (!a.booms.has(hit.id)) { a.booms.add(hit.id); const u = duel.units[hit.id]; S.booms.push({ x: u.x, y: u.y, t0: now, c: pal.team[u.p % 4] }); }
      }
      if (t >= 1) {
        if (a.res.crater) S.booms.push({ x: a.res.crater.x, y: a.res.crater.y, t0: now, c: pal.obst, small: true });
        S.trails.set(a.p, pts);
        S.anim = null; S.layerKey = '';
        a.done();
      }
    }
    // pions
    const r = Math.max(HIT * s, 6.5);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const u of duel.units) {
      const alive = u.alive || pendingHits.has(u.id);
      const col = pal.team[u.p % 4];
      ctx.globalAlpha = alive ? 1 : 0.28;
      if (alive && activeRef.current === u.id && !a) {
        const ph = (now % 1400) / 1400;
        ctx.globalAlpha = 0.45 * (1 - ph); ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(X(u.x), Y(u.y), r + 3 + ph * 9, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (alive && g?.hits?.includes(u.id)) { // la visée touche ce pion
        const own = u.p === g.p;
        ctx.globalAlpha = 1; ctx.strokeStyle = own ? pal.ink : pal.team[g.p % 4]; ctx.lineWidth = 2.5;
        if (own) ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.arc(X(u.x), Y(u.y), r + 4, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(u.x), Y(u.y), r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = pal.bg; ctx.lineWidth = 2; ctx.stroke();
      if (alive) {
        ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(r * 1.05)}px system-ui, sans-serif`;
        ctx.fillText(String((duel.players[u.p]?.name || '?')[0]).toUpperCase(), X(u.x), Y(u.y) + 0.5);
      } else {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; const q = r * 0.45;
        ctx.beginPath(); ctx.moveTo(X(u.x) - q, Y(u.y) - q); ctx.lineTo(X(u.x) + q, Y(u.y) + q); ctx.moveTo(X(u.x) + q, Y(u.y) - q); ctx.lineTo(X(u.x) - q, Y(u.y) + q); ctx.stroke();
      }
    }
    // explosions
    S.booms = S.booms.filter((b) => now - b.t0 < 700);
    for (const b of S.booms) {
      const t = (now - b.t0) / 700;
      ctx.globalAlpha = 1 - t; ctx.strokeStyle = b.c; ctx.lineWidth = b.small ? 2 : 3;
      ctx.beginPath(); ctx.arc(X(b.x), Y(b.y), (b.small ? 4 : 8) + t * (b.small ? 10 : 22), 0, Math.PI * 2); ctx.stroke();
    }
    // repère touché
    const m = S.marker;
    if (m) {
      ctx.globalAlpha = 0.9; ctx.strokeStyle = pal.ink; ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(X(m.x), 0); ctx.lineTo(X(m.x), h); ctx.moveTo(0, Y(m.y)); ctx.lineTo(w, Y(m.y)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), 4, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const tap = (e) => {
    const rect = cv.current.getBoundingClientRect();
    const s = rect.width / (2 * W);
    const x = (e.clientX - rect.left) / s - W, y = H - (e.clientY - rect.top) / s;
    onTap?.({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  };
  return <div class="cb-board" ref={wrap}><canvas ref={cv} onPointerDown={tap} aria-label="Carte du duel" /></div>;
}

/* ================================================================ partie (commun) */
const KEYS = [['x', 'x'], ['(', '('], [')', ')'], ['^', '^'], ['sin', 'sin('], ['cos', 'cos('], ['exp', 'exp('], ['ln', 'ln('], ['√', 'sqrt('], ['|x|', 'abs('], ['π', 'π']];
const minus = (c) => (c >= 0 ? `x-${num(c)}` : `x+${num(-c)}`);

/**
 * L'écran d'une partie. ctl : { canFire, waitText, onFire(shot) → message d'erreur | null, deadline, botText }.
 */
function Battle({ duel, version, apiRef, ctl, title, onQuit, aide = 'full', children }) {
  const [text, setText] = useState('');
  const [dir, setDir] = useState(0);
  const [sel, setSel] = useState(null);
  const [marker, setMarker] = useState(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const input = useRef(null);
  const cur = duel.cur;
  const shooter = (sel != null && duel.units[sel]?.alive && duel.units[sel].p === cur) ? duel.units[sel] : duel.shooter(cur);
  const d = dir || (shooter ? duel.defaultDir(shooter) : 1);
  useEffect(() => { setDir(0); setSel(null); setError(''); }, [duel.turn, duel]);
  useEffect(() => { if (!ctl.deadline) return; setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, [ctl.deadline]);
  const left = ctl.deadline ? Math.max(0, Math.ceil((ctl.deadline - now) / 1000)) : null;
  const ode = duel.mode === 'ode';
  // visée : trajectoire calculée pendant la frappe
  const [aim, setAim] = useState(null);
  useEffect(() => {
    const clear = () => { setAim(null); apiRef.current?.aim(null); };
    if (!ctl.canFire || !shooter || aide === 'none' || !text.trim()) { clear(); return; }
    const t = setTimeout(() => {
      const res = trace(duel, { f: text.trim().slice(0, 240), d, u: shooter.id }, duel.mode);
      if (res.error) { clear(); return; }
      const full = aide === 'full';
      const g = { pts: full ? res.pts : cutPts(res.pts, AIM_PART), p: cur, full, end: res.end, hits: full ? res.hits.map((h) => h.id) : [] };
      setAim(g); apiRef.current?.aim(g);
    }, 110);
    return () => clearTimeout(t);
  }, [text, d, shooter?.id, ctl.canFire, duel.turn, aide, duel]);
  const aimFoe = aim?.hits.filter((id) => duel.units[id].p !== cur).length || 0;
  const aimOwn = aim?.hits.filter((id) => duel.units[id].p === cur).length || 0;

  const tap = (pt) => {
    if (ctl.canFire) {
      const own = duel.units.find((u) => u.alive && u.p === cur && Math.hypot(u.x - pt.x, u.y - pt.y) < 1.4);
      if (own) { setSel(own.id); setDir(0); setMarker(null); apiRef.current?.mark(null); return; }
    }
    // un pion adverse touché : le repère se place pile sur lui
    const foe = duel.units.find((u) => u.alive && u.p !== cur && Math.hypot(u.x - pt.x, u.y - pt.y) < 1.4);
    if (foe) pt = { x: foe.x, y: foe.y };
    setMarker(pt); apiRef.current?.mark(pt);
  };
  // droite (ou pente constante) du pion vers le point touché
  const straight = () => {
    if (!marker || !shooter) return;
    const dx = marker.x - shooter.x;
    if (Math.abs(dx) < 0.2) { setError('Ce point est juste au-dessus de ton pion : choisis-en un plus loin sur le côté.'); return; }
    const a = num((marker.y - shooter.y) / dx);
    setText(ode ? a : `${a}x`); setDir(dx > 0 ? 1 : -1); setError('');
    requestAnimationFrame(() => input.current?.focus());
  };
  const bump = () => {
    const c = marker && shooter ? (shooter.x + marker.x) / 2 : shooter ? shooter.x + d * 6 : 0;
    insert(`${text.trim() ? ' + ' : ''}4exp(-((${minus(Math.round(c * 10) / 10)})/2)^2)`);
  };
  const insert = (t) => {
    const el = input.current; if (!el) return;
    const a = el.selectionStart ?? text.length, b = el.selectionEnd ?? text.length;
    const v = text.slice(0, a) + t + text.slice(b);
    setText(v); setError('');
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + t.length, a + t.length); });
  };
  const fire = () => {
    if (!ctl.canFire || !shooter) return;
    if (!text.trim()) { setError('Écris une fonction.'); return; }
    const shot = { f: text.trim().slice(0, 240), d, u: shooter.id };
    const e = ctl.onFire(shot);
    if (e) setError(e); else { setError(''); setMarker(null); apiRef.current?.mark(null); }
  };
  const who = duel.players[cur];
  const recent = duel.log.slice(-6).reverse();
  return (
    <div class="cb-game">
      <div class="session-top g-top cb-top">
        <button class="btn icon ghost" onClick={onQuit} aria-label="Quitter"><Icon name="close" size={22} /></button>
        <b class="small">{title}</b>
        <span class="grow" />
        {left != null && !duel.over && <span class={`cb-timer ${left <= 10 ? 'low' : ''}`}>{left} s</span>}
      </div>
      <div class="cb-players">
        {duel.players.map((pl, p) => {
          const alive = duel.aliveOf(p).length;
          return <span class={`cb-pl ${p === cur && !duel.over ? 'on' : ''} ${alive ? '' : 'out'}`} style={{ '--c': teamColor(p) }}><i />{pl.name}<b>{alive}/{duel.unitsPer}</b></span>;
        })}
      </div>
      <Board duel={duel} apiRef={apiRef} onTap={tap} activeU={duel.over ? null : shooter?.id} key={duel.seed} />
      {marker && (
        <div class="tiny cb-coords">
          Point : (<b>{fr(marker.x)}</b> ; <b>{fr(marker.y)}</b>)
          {shooter && <> · depuis {ctl.canFire ? 'ton' : 'le'} pion ({fr(shooter.x)} ; {fr(shooter.y)}) : Δx = <b>{fr(marker.x - shooter.x)}</b>, Δy = <b>{fr(marker.y - shooter.y)}</b>{Math.abs(marker.x - shooter.x) >= 0.2 && <>, pente Δy/Δx ≈ <b>{num((marker.y - shooter.y) / (marker.x - shooter.x)).replace('.', ',')}</b></>}</>}
          {ctl.canFire && shooter && <button class="btn tiny outline cb-straight" onClick={straight}>Viser droit</button>}
        </div>
      )}
      {children}
      {!duel.over && (
        <div class="card cb-panel">
          <div class="cb-turn" style={{ '--c': teamColor(cur) }}>
            <i />{ctl.canFire ? <span>À toi{duel.players.filter((x) => !x.bot && !x.remote).length > 1 ? `, ${who.name}` : ''} !{duel.unitsPer > 1 && <span class="tiny muted"> Touche un de tes pions pour changer de tireur.</span>}</span> : <span>{ctl.waitText || `Au tour de ${who.name}…`}</span>}
          </div>
          {ctl.botText ? (
            <div class="cb-input bot"><span class="cb-prefix">{ode ? 'y′ =' : 'y ='}</span><code class="grow">{ctl.botText}</code></div>
          ) : (
            <>
              <div class="cb-input">
                <span class="cb-prefix">{ode ? 'y′ =' : 'y ='}</span>
                <input ref={input} class="grow" value={text} disabled={!ctl.canFire} placeholder={ode ? 'ex. 0.4 - y/5' : 'ex. 0.3x + 4exp(-(x-2)^2)'}
                  onInput={(e) => { setText(e.currentTarget.value); setError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); fire(); } }}
                  spellcheck={false} autocapitalize="off" autocomplete="off" autocorrect="off" />
                <button class="btn icon outline cb-dir" disabled={!ctl.canFire} onClick={() => setDir(-d)} aria-label="Changer de sens" title="Sens du tir">{d > 0 ? '→' : '←'}</button>
                <button class="btn primary cb-fire" disabled={!ctl.canFire} onClick={fire}>Tirer</button>
              </div>
              {error && <div class="small cb-error">{error}</div>}
              {!error && aim?.full && (
                <div class={`small cb-aim ${aimOwn ? 'bad' : aimFoe ? 'good' : ''}`}>
                  {aimOwn ? `Attention : ce tir touche ${aimOwn > 1 ? 'tes propres pions' : 'ton propre pion'}.` : aimFoe ? `Visée : ce tir touche ${aimFoe} pion${aimFoe > 1 ? 's' : ''} adverse${aimFoe > 1 ? 's' : ''} !` : `Visée : ne touche personne (${END_TXT[aim.end] || 'raté'}).`}
                </div>
              )}
              {!error && aim && !aim.full && <div class="tiny muted cb-aim">Visée : début de la trajectoire en pointillés.</div>}
              <div class="cb-keys">
                {KEYS.map(([l, t]) => <button class="btn tiny ghost" disabled={!ctl.canFire} onClick={() => insert(t)}>{l}</button>)}
                <button class="btn tiny ghost" disabled={!ctl.canFire} onClick={bump} title="Ajoute une bosse de hauteur 4 et de largeur 2">bosse</button>
                {ode && <button class="btn tiny ghost" disabled={!ctl.canFire} onClick={() => insert('y')}>y</button>}
              </div>
            </>
          )}
        </div>
      )}
      {recent.length > 0 && (
        <div class="cb-log">
          {recent.map((l) => (
            <div class="tiny"><i style={{ background: teamColor(l.p) }} /><b>{duel.players[l.p].name}</b>{' '}
              {l.shot.quit ? 'abandonne' : l.shot.skip ? 'passe son tour' : <><code>{ode ? 'y′' : 'y'} = {l.shot.f}</code> <span class="muted">· {l.res.hits.length ? `${l.res.hits.length} pion${l.res.hits.length > 1 ? 's' : ''} touché${l.res.hits.length > 1 ? 's' : ''}` : END_TXT[l.res.end] || ''}</span></>}
            </div>
          ))}
        </div>
      )}
      <span hidden>{version}</span>
    </div>
  );
}

function EndPanel({ duel, children, me }) {
  const w = duel.winner;
  const win = me != null && w === me;
  return (
    <div class="card cb-end">
      {win && <Confetti />}
      <div class="cb-end-ic">{w == null ? '🤝' : duel.players[w].bot ? '🤖' : '🏆'}</div>
      <h2>{w == null ? 'Match nul' : win ? 'Tu as gagné !' : `${duel.players[w].name} gagne !`}</h2>
      {children}
    </div>
  );
}

/* ================================================================ partie locale */
function LocalGame({ cfg, onExit }) {
  useSessionMode();
  const [seed, setSeed] = useState(cfg.seed);
  const duel = useMemo(() => new Duel({ seed, players: cfg.players, unitsPer: cfg.units, mode: cfg.mode, obst: cfg.obst }), [seed]);
  if (import.meta.env.DEV) window.__courbes = duel;
  const [, setV] = useState(0);
  const bump = () => setV((v) => v + 1);
  const api = useRef(null);
  const [busy, setBusy] = useState(false);
  const [botText, setBotText] = useState('');
  const [deadline, setDeadline] = useState(null);
  const [score, setScore] = useState(null);
  const vsBot = cfg.players.some((p) => p.bot);
  const level = cfg.level || 'moyen';
  const isBot = !duel.over && duel.players[duel.cur].bot;
  const recorded = useRef(false);

  const play = async (shot) => {
    const res = duel.apply(shot);
    if (res.error) return res.error;
    const p = duel.log[duel.log.length - 1].p;
    setBusy(true); bump();
    await api.current?.play(res, p);
    setBusy(false); setBotText(''); bump();
    return null;
  };
  // fin de partie contre Epsi : enregistrée une fois
  useEffect(() => {
    if (!duel.over || busy || !vsBot || recorded.current) return;
    recorded.current = true;
    const shots = duel.log.filter((l) => l.p === 0 && !l.shot.skip).length;
    const won = duel.winner === 0;
    const sc = won ? winScore(level, shots, duel.aliveOf(0).length, cfg.aide) : 0;
    const prev = bestOf(getState().kv.games, 'courbes');
    addGame({ game: 'courbes', score: sc, level, mode: cfg.mode, aide: cfg.aide || 'full', shots, won });
    setScore({ sc, record: sc > prev && sc > 0 });
  });
  // tour d'Epsi
  useEffect(() => {
    if (!isBot || busy) return;
    let on = true;
    const t = setTimeout(() => {
      const shot = botShot(duel, level);
      if (!on) return;
      setBotText(shot.f || '');
      setTimeout(() => { if (on) play(shot.f ? shot : { skip: true }); }, shot.f ? 1100 : 300);
    }, 700);
    return () => { on = false; clearTimeout(t); };
  }, [duel.turn, busy, isBot, duel]);
  // chrono
  useEffect(() => { setDeadline(cfg.timer && !duel.over && !isBot ? Date.now() + cfg.timer * 1000 : null); }, [duel.turn, duel]);
  useEffect(() => {
    if (!deadline || busy) return;
    const t = setTimeout(() => { if (!duel.over && !busy) { toast({ icon: '⏱️', title: 'Temps écoulé', text: `${duel.players[duel.cur].name} passe son tour.`, duration: 2500 }); play({ skip: true }); } }, Math.max(0, deadline - Date.now()));
    return () => clearTimeout(t);
  }, [deadline, busy]);

  const again = () => { recorded.current = false; setScore(null); setBotText(''); api.current?.reset(); setSeed(String(Date.now())); };
  const ctl = {
    canFire: !busy && !duel.over && !isBot,
    waitText: isBot ? 'Epsi réfléchit…' : null,
    botText: isBot || (busy && duel.players[duel.log[duel.log.length - 1]?.p]?.bot) ? botText : '',
    deadline,
    onFire: (shot) => { const r = trace(duel, shot, duel.mode); if (r.error) return r.error; play(shot); return null; },
  };
  return (
    <Battle duel={duel} version={duel.turn} apiRef={api} ctl={ctl} aide={cfg.aide} title={vsBot ? `Contre Epsi · ${BOT_LEVELS.find((l) => l[0] === level)?.[1]}` : 'Duel de courbes'} onQuit={onExit}>
      {duel.over && !busy && (
        <EndPanel duel={duel} me={vsBot ? 0 : null}>
          {vsBot && score?.sc > 0 && <p class="muted">{score.sc.toLocaleString('fr-FR')} points{score.record ? ' · nouveau record !' : ''}</p>}
          {vsBot && duel.winner !== 0 && <p class="small muted">Regarde les fonctions d’Epsi dans l’historique : elles sont toutes de la forme pente × x + bosses.{level !== 'facile' ? ' Tu peux aussi essayer le niveau Facile.' : ''}</p>}
          <div class="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
            <button class="btn primary" onClick={again}>Rejouer</button>
            <button class="btn outline" onClick={onExit}>Menu</button>
          </div>
        </EndPanel>
      )}
    </Battle>
  );
}

/* ================================================================ en ligne */
function useLive(fn, deps) {
  const [v, setV] = useState(undefined);
  useEffect(() => {
    let stop = null, on = true;
    fn((x) => on && setV(x)).then((u) => { if (on) stop = u; else u?.(); }).catch((e) => { toast({ icon: '⚠️', title: 'Partie en ligne indisponible', text: e?.message || 'Erreur réseau' }); setV(null); });
    return () => { on = false; stop?.(); };
  }, deps);
  return v;
}
const failOnline = (e) => toast({ icon: '⚠️', title: 'Partie en ligne', text: /permission/i.test(e?.message || '') ? 'Accès refusé par le serveur.' : e?.message || 'Erreur réseau' });

function OnlineLobby({ pref }) {
  const s = useStore();
  const code = s.kv.settings.classCode;
  const uid = s.user?.uid;
  const [busy, setBusy] = useState(false);
  const [maxP, setMaxP] = useState(2);
  const [tell, setTell] = useState(true);
  if (!code || !uid) {
    return (
      <>
        <div class="section-title"><h2>En ligne avec la classe</h2></div>
        <div class="card"><p class="small muted" style={{ margin: 0 }}>Connecte-toi et rejoins ta classe (onglet Classe) pour défier tes camarades, chacun sur son téléphone.</p></div>
      </>
    );
  }
  return <OnlineLobbyIn code={code} uid={uid} pref={pref} busy={busy} setBusy={setBusy} maxP={maxP} setMaxP={setMaxP} tell={tell} setTell={setTell} />;
}

function OnlineLobbyIn({ code, uid, pref, busy, setBusy, maxP, setMaxP, tell, setTell }) {
  const s = useStore();
  const list = useLive((cb) => sync.watchQuizzes(code, cb, failOnline), [code]);
  const duels = (list || []).filter((q) => q.kind === 'courbes' && q.state !== 'done');
  const create = async () => {
    setBusy(true);
    try {
      const name = first(s.user?.name);
      const id = await sync.createQuiz(code, { kind: 'courbes', host: uid, hostName: name, title: 'Duel de courbes', questions: [], n: 0, mode: pref.mode, units: pref.units, aide: pref.aide, obst: pref.obst, maxP, seed: String(Date.now()), state: 'lobby', idx: -1, key: [] });
      await sync.joinQuiz(code, id, uid, { name, photo: s.user?.photo || null, joinedAt: Date.now(), answers: {} });
      if (tell) sendMessage({ text: `📈 Je lance un duel de courbes (${pref.mode === 'ode' ? 'y′ = f(x, y)' : 'y = f(x)'}, ${maxP} joueurs) : rejoins-moi dans Jeux → Duel de courbes !` }).catch(() => {});
      location.hash = duelUrl(id);
    } catch (e) { failOnline(e); setBusy(false); }
  };
  return (
    <>
      <div class="section-title"><h2>En ligne avec la classe</h2></div>
      <div class="card">
        <div class="set-row"><span>Joueurs</span><Seg value={maxP} set={setMaxP} items={[[2, '2'], [3, '3'], [4, '4']]} /></div>
        <label class="row" style={{ gap: 8, margin: '4px 0 10px' }}><input type="checkbox" checked={tell} onChange={(e) => setTell(e.currentTarget.checked)} /><span class="small">Prévenir la classe dans le chat</span></label>
        <button class="btn primary" style={{ width: '100%' }} disabled={busy} onClick={create}>{busy ? 'Création…' : 'Créer une partie'}</button>
        <p class="tiny faint" style={{ marginBottom: 0 }}>Avec les réglages ci-dessus (type de tir, pions, aide à la visée, obstacles). {ONLINE_TURN} secondes par tour.</p>
      </div>
      {list === undefined && <div class="card center"><span class="spinner sm" /></div>}
      {duels.map((q) => (
        <a class="card click row live-row cb-duel-row" href={duelUrl(q.id)} style={{ gap: 12, marginTop: 8 }}>
          <span class="live-dot" />
          <div class="grow" style={{ minWidth: 0 }}>
            <b class="small">Duel de {q.hostName}</b>
            <div class="tiny muted">{q.mode === 'ode' ? 'y′ = f(x, y)' : 'y = f(x)'} · {q.units} pion{q.units > 1 ? 's' : ''} · {AIDE_TXT[q.aide || 'full']} · {q.state === 'lobby' ? `salle d’attente (${q.maxP} joueurs)` : 'en cours'}</div>
          </div>
          <span class="btn small primary">{q.state === 'lobby' && q.host !== uid ? 'Rejoindre' : 'Voir'}</span>
        </a>
      ))}
    </>
  );
}

function OnlineDuel({ id }) {
  const s = useStore();
  const code = s.kv.settings.classCode;
  const uid = s.user?.uid;
  if (!code || !uid) return <div class="cb-page"><a class="btn ghost small" href="#/jeux?game=courbes"><Icon name="back" size={18} /> Duel de courbes</a><p class="muted">Connecte-toi et rejoins ta classe pour jouer en ligne.</p></div>;
  return <OnlineDuelIn id={id} code={code} uid={uid} />;
}

function OnlineDuelIn({ id, code, uid }) {
  const s = useStore();
  const doc = useLive((cb) => sync.watchQuiz(code, id, cb, failOnline), [code, id]);
  const players = useLive((cb) => sync.watchPlayers(code, id, cb, failOnline), [code, id]) || [];
  const back = () => { location.hash = '#/jeux?game=courbes'; };
  if (doc === undefined) return <div class="cb-page center" style={{ paddingTop: 60 }}><span class="spinner" /></div>;
  if (!doc || doc.kind !== 'courbes') return <div class="cb-page"><a class="btn ghost small" href="#/jeux?game=courbes"><Icon name="back" size={18} /> Duel de courbes</a><p class="muted">Cette partie n’existe plus.</p></div>;
  if (doc.state === 'lobby') return <DuelLobby doc={doc} players={players} code={code} uid={uid} onBack={back} />;
  return <DuelGame doc={doc} players={players} code={code} uid={uid} onBack={back} key={`${doc.id}:${doc.idx}`} />;
}

function DuelLobby({ doc, players, code, uid, onBack }) {
  const s = useStore();
  const host = doc.host === uid;
  const joined = players.some((p) => p.uid === uid);
  const list = [...players].sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  const full = list.length >= (doc.maxP || 2);
  const join = () => sync.joinQuiz(code, doc.id, uid, { name: first(s.user?.name), photo: s.user?.photo || null, joinedAt: Date.now(), answers: {} }).catch(failOnline);
  const start = () => {
    const order = [doc.host, ...list.map((p) => p.uid).filter((u) => u !== doc.host)].slice(0, doc.maxP || 2);
    sync.updateQuiz(code, doc.id, { state: 'play', idx: 0, key: order, qStart: 'now' }).catch(failOnline);
  };
  const cancel = async () => { try { await sync.deleteQuiz(code, doc.id); } catch (e) { failOnline(e); } onBack(); };
  return (
    <div class="cb-page">
      <a class="btn ghost small" href="#/jeux?game=courbes" style={{ marginLeft: -10 }}><Icon name="back" size={18} /> Duel de courbes</a>
      <div class="page-head" style={{ marginTop: 4 }}><div><div class="eyebrow">Salle d’attente</div><h1>Duel de {doc.hostName}</h1></div></div>
      <div class="card">
        <div class="small muted">{doc.mode === 'ode' ? 'y′ = f(x, y)' : 'y = f(x)'} · {doc.units} pion{doc.units > 1 ? 's' : ''} par joueur · {AIDE_TXT[doc.aide || 'full']} · obstacles : {(OBST_LEVELS.find((o) => o[0] === (doc.obst || 'normal')) || OBST_LEVELS[1])[1].toLowerCase()} · {ONLINE_TURN} s par tour</div>
        <div class="cb-lobby">
          {list.map((p, i) => <span class="cb-pl on" style={{ '--c': teamColor(i) }}><i />{p.name}{p.uid === doc.host && <b>hôte</b>}</span>)}
          {Array.from({ length: Math.max(0, (doc.maxP || 2) - list.length) }, () => <span class="cb-pl empty">…</span>)}
        </div>
        {!joined && !full && <button class="btn primary" style={{ width: '100%' }} onClick={join}>Rejoindre la partie</button>}
        {!joined && full && <p class="small muted">La partie est complète.</p>}
        {host && <button class="btn primary" style={{ width: '100%' }} disabled={list.length < 2} onClick={start}>{list.length < 2 ? 'En attente d’un adversaire…' : 'Commencer'}</button>}
        {joined && !host && <p class="small muted" style={{ marginBottom: 0 }}>En attente de {doc.hostName} pour commencer…</p>}
        {host && <button class="btn ghost small" style={{ marginTop: 8 }} onClick={cancel}>Annuler la partie</button>}
      </div>
    </div>
  );
}

function DuelGame({ doc, players, code, uid, onBack }) {
  useSessionMode();
  const order = doc.key || [];
  const byUid = Object.fromEntries(players.map((p) => [p.uid, p]));
  const me = order.indexOf(uid);
  const R = doc.idx || 0;
  const duelRef = useRef(null);
  if (!duelRef.current) duelRef.current = new Duel({ seed: `${doc.seed}:${R}`, players: order.map((u, i) => ({ name: byUid[u]?.name || `Joueur ${i + 1}`, uid: u, remote: u !== uid })), unitsPer: doc.units || 2, mode: doc.mode || 'fx', obst: doc.obst || 'normal' });
  const duel = duelRef.current;
  if (import.meta.env.DEV) window.__courbes = duel;
  duel.players.forEach((pl, i) => { if (byUid[order[i]]?.name) pl.name = byUid[order[i]].name; });
  const api = useRef(null);
  const [, setV] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [turnStart, setTurnStart] = useState(Date.now());
  const queue = useRef([]);
  const initial = useRef(true);
  const busyRef = useRef(false);

  // Rejoue les tirs reçus (dans l'ordre des tours) ; les nouveaux sont animés.
  useEffect(() => {
    const quits = order.map((u) => byUid[u]?.answers?.[`${R}:quit`]);
    const applyQuits = () => quits.forEach((q, p) => { if (q && q.t <= duel.turn) duel.forfeit(p); });
    let added = false;
    const before = `${duel.over}:${duel.quit.join()}`;
    for (let guard = 0; guard < 500; guard++) {
      applyQuits();
      if (duel.over) break;
      const ans = byUid[order[duel.cur]]?.answers?.[`${R}:${duel.turn}`];
      if (!ans) break;
      const shot = ans.skip ? { skip: true } : { f: String(ans.f || ''), d: ans.d, u: ans.u };
      const p = duel.cur;
      let res = duel.apply(shot);
      if (res.error) res = duel.apply({ skip: true });
      if (!initial.current) queue.current.push({ res, p });
      added = true;
    }
    initial.current = false;
    if (added) { setSending(false); setTurnStart(Date.now()); setV((v) => v + 1); pump(); }
    else if (before !== `${duel.over}:${duel.quit.join()}`) setV((v) => v + 1); // un abandon
  }, [players]);
  async function pump() {
    if (busyRef.current || !queue.current.length) return;
    busyRef.current = true; setBusy(true);
    while (queue.current.length) { const { res, p } = queue.current.shift(); await api.current?.play(res, p); }
    busyRef.current = false; setBusy(false); setV((v) => v + 1);
  }
  // fin : l'hôte ferme la salle
  useEffect(() => { if (duel.over && doc.host === uid && doc.state !== 'done') sync.updateQuiz(code, doc.id, { state: 'done' }).catch(() => {}); }, [duel.over]);
  const myTurn = me >= 0 && !duel.over && duel.cur === me;
  const deadline = duel.over ? null : turnStart + ONLINE_TURN * 1000;
  // temps écoulé : c'est l'appareil du joueur concerné qui passe son tour
  useEffect(() => {
    if (!myTurn || busy) return;
    const t = setTimeout(() => send({ skip: true }), Math.max(0, deadline - Date.now()));
    return () => clearTimeout(t);
  }, [myTurn, busy, deadline]);
  const send = (shot) => {
    if (sending) return;
    setSending(true);
    sync.answerQuiz(code, doc.id, uid, `${R}:${duel.turn}`, { ...shot, at: Date.now() }).catch((e) => { setSending(false); failOnline(e); });
  };
  const quit = () => {
    if (me >= 0 && !duel.over && !duel.quit[me] && !confirm('Abandonner la partie ?')) return;
    if (me >= 0 && !duel.over && !duel.quit[me]) sync.answerQuiz(code, doc.id, uid, `${R}:quit`, { t: duel.turn, at: Date.now() }).catch(() => {});
    onBack();
  };
  const rematch = () => sync.updateQuiz(code, doc.id, { state: 'play', idx: R + 1 }).catch(failOnline);
  const stale = !duel.over && !myTurn && Date.now() > deadline + 60e3;
  const ctl = {
    canFire: myTurn && !busy && !sending,
    waitText: me < 0 ? `Tu regardes la partie · au tour de ${duel.players[duel.cur]?.name}` : sending ? 'Tir envoyé…' : `Au tour de ${duel.players[duel.cur]?.name}…`,
    deadline,
    onFire: (shot) => { const r = trace(duel, shot, duel.mode); if (r.error) return r.error; send(shot); return null; },
  };
  return (
    <Battle duel={duel} version={duel.turn} apiRef={api} ctl={ctl} aide={doc.aide || 'full'} title={`Duel en ligne · manche ${R + 1}`} onQuit={quit}>
      {stale && doc.host === uid && <div class="card small cb-stale">{duel.players[duel.cur]?.name} ne répond plus. <button class="btn tiny ghost" onClick={() => { sync.updateQuiz(code, doc.id, { state: 'done' }).catch(() => {}); onBack(); }}>Arrêter la partie</button></div>}
      {duel.over && !busy && (
        <EndPanel duel={duel} me={me}>
          <div class="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
            {doc.host === uid ? <button class="btn primary" onClick={rematch}>Revanche</button> : <span class="small muted">L’hôte peut lancer une revanche.</span>}
            <button class="btn outline" onClick={onBack}>Menu</button>
          </div>
        </EndPanel>
      )}
    </Battle>
  );
}
