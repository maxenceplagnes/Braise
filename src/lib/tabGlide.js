// Barre du bas : la bulle de verre qui glisse d'un onglet à l'autre, et le glissement du doigt pour changer d'onglet.
import { goTab } from './nav.js';
import { feel } from './feel.js';

const calm = () => document.documentElement.dataset.sober === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => !matchMedia('(min-width: 920px)').matches;

/* ---------- la bulle ---------- */
// Deux bords, deux ressorts : celui de devant part plus vite, l'autre rattrape. La bulle s'étire puis se reforme, comme une goutte.
const FRONT = [380, 31], BACK = [170, 21];
let nav = null, el = null, raf = 0, last = 0;
let cur = null, goal = null; // { a, b : bords dans le sens du mouvement ; c, d : l'autre axe }
let va = 0, vb = 0;

function rectOf(link) {
  if (!link?.offsetWidth) return null;
  const n = nav.getBoundingClientRect(), r = link.getBoundingClientRect();
  const x = r.left - n.left, y = r.top - n.top + nav.scrollTop;
  if (!phone()) return { a: y, b: y + r.height, c: x, d: r.width };
  const w = Math.min(r.width - 4, 96), mid = x + r.width / 2;
  return { a: mid - w / 2, b: mid + w / 2, c: y, d: r.height };
}
const active = () => [...nav.querySelectorAll('a.on')].find((x) => x.offsetWidth);

function draw() {
  const len = cur.b - cur.a, base = goal.b - goal.a;
  const squash = Math.max(.8, Math.min(1.05, 1 - (len / base - 1) * .2)); // même « volume » : plus longue, donc plus fine
  if (phone()) { el.style.width = `${len}px`; el.style.height = `${cur.d}px`; el.style.transform = `translate(${cur.a}px, ${cur.c}px) scaleY(${squash})`; }
  else { el.style.width = `${cur.d}px`; el.style.height = `${len}px`; el.style.transform = `translate(${cur.c}px, ${cur.a}px)`; }
}
function step(now) {
  const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
  const fwd = goal.a + goal.b >= cur.a + cur.b;
  const [ka, ca] = fwd ? BACK : FRONT, [kb, cb] = fwd ? FRONT : BACK;
  for (let i = 0; i < 4; i++) {
    const h = dt / 4;
    va += ((goal.a - cur.a) * ka - va * ca) * h; cur.a += va * h;
    vb += ((goal.b - cur.b) * kb - vb * cb) * h; cur.b += vb * h;
  }
  cur.c = goal.c; cur.d = goal.d;
  const still = Math.abs(goal.a - cur.a) + Math.abs(goal.b - cur.b) < .4 && Math.abs(va) + Math.abs(vb) < 6;
  if (still) { cur = { ...goal }; va = vb = 0; raf = 0; if (!drag) el.classList.remove('moving'); } else raf = requestAnimationFrame(step);
  draw();
}
function aim(to, jump) {
  if (!el) return;
  if (!to) { el.classList.remove('on'); cur = null; cancelAnimationFrame(raf); raf = 0; return; } // écran sans onglet
  goal = to;
  if (!cur || jump || calm()) { cancelAnimationFrame(raf); raf = 0; cur = { ...to }; va = vb = 0; el.classList.remove('moving'); draw(); } else if (!raf) {
    el.classList.add('moving'); last = performance.now(); raf = requestAnimationFrame(step);
  }
  el.classList.add('on');
}
/** Pose la bulle sur l'onglet ouvert. */
export function settle(jump = false) { if (nav && !drag) aim(rectOf(active()), jump); }

export function startBubble(node) {
  el = node; nav = node.closest('.nav'); cur = null;
  const ro = new ResizeObserver(() => settle(true));
  ro.observe(nav);
  document.fonts?.ready?.then(() => settle(true));
  return () => { ro.disconnect(); cancelAnimationFrame(raf); raf = 0; el = nav = cur = null; };
}

/* ---------- glisser d'un onglet à l'autre ---------- */
const NO_SWIPE = 'input, textarea, select, canvas, [contenteditable], [data-nodrag], .overlay, .vf-card';
let drag = null, slide = null;

const links = () => [...document.querySelectorAll('.app > .nav > a')].filter((a) => a.offsetWidth);
const path = (h) => (h || '#/').split('?')[0].replace(/\/+$/, '') || '#';
/** Un bloc qui défile de côté (onglets, tableau, formule) garde le geste pour lui. */
function sideScroll(e) {
  for (; e && e !== document.body; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true;
  return false;
}

function start(e) {
  drag = null;
  if (e.touches.length !== 1 || !phone() || document.body.classList.contains('live-mode')) return;
  const t = e.touches[0], main = e.target.closest?.('.app > .main');
  // les bords restent au geste « retour » du téléphone
  if (!main || t.clientX < 24 || t.clientX > innerWidth - 24 || e.target.closest(NO_SWIPE) || document.querySelector('.overlay')) return;
  const tabs = links(), i = tabs.findIndex((a) => path(a.hash) === path(location.hash));
  if (i < 0 || sideScroll(e.target) || String(getSelection?.() || '')) return;
  drag = { main, tabs, i, x: t.clientX, y: t.clientY, on: false, dx: 0, pts: [] };
}

function move(e) {
  const d = drag;
  if (!d) return;
  if (e.touches.length !== 1) { cancel(); return; }
  const t = e.touches[0], dx = t.clientX - d.x, dy = t.clientY - d.y;
  if (!d.on) {
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
    if (Math.abs(dy) > Math.abs(dx) * .7 || !e.cancelable) { drag = null; return; }
    slide?.(); d.on = true; d.x += Math.sign(dx) * 10; d.calm = calm();
    if (!d.calm) { document.documentElement.classList.add('tab-slide'); d.peek = document.createElement('div'); d.peek.className = 'tab-peek'; d.peek.setAttribute('aria-hidden', 'true'); d.main.parentElement.append(d.peek); }
  }
  e.preventDefault();
  d.pts.push([e.timeStamp, t.clientX]); if (d.pts.length > 5) d.pts.shift();
  const raw = t.clientX - d.x, side = raw < 0 ? 1 : -1, next = d.tabs[d.i + side];
  d.dx = next ? raw : raw * .22; d.next = next; d.side = side; // pas d'onglet de ce côté : ça résiste
  if (d.calm) return;
  d.main.style.transform = `translate3d(${d.dx}px, 0, 0)`;
  if (next && d.shown !== next) { d.shown = next; d.peek.replaceChildren(next.querySelector('svg').cloneNode(true), Object.assign(document.createElement('b'), { textContent: next.lastChild.textContent.trim() })); }
  const p = Math.min(1, Math.abs(d.dx) / innerWidth);
  d.peek.style.cssText = next ? `${side > 0 ? 'right' : 'left'}: ${Math.abs(d.dx) / 2}px; --side: ${side > 0 ? 1 : -1}; opacity: ${Math.min(1, Math.max(0, Math.abs(d.dx) - 36) / 60)}; scale: ${.7 + Math.min(.3, p)}` : 'opacity: 0';
  // la bulle suit le doigt
  const from = nav && rectOf(d.tabs[d.i]), to = next && rectOf(next), k = Math.min(1, p * 1.5);
  if (from) aim(to ? { ...from, a: from.a + (to.a - from.a) * k, b: from.b + (to.b - from.b) * k } : { ...from, a: from.a + side * p * 60, b: from.b + side * p * 60 });
}

const clean = (d) => { d.main.style.transform = ''; d.peek?.remove(); };
function cancel() {
  const d = drag; drag = null;
  if (!d?.on) return;
  clean(d); settle();
  if (d.calm) return;
  const a = d.main.animate([{ transform: `translate3d(${d.dx}px, 0, 0)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2, 1.1, .3, 1)' });
  slide = () => { slide = null; a.cancel(); document.documentElement.classList.remove('tab-slide'); };
  const mine = slide; a.finished.then(() => slide === mine && slide(), () => {});
}
function end(e) {
  const d = drag;
  if (!d?.on) { drag = null; return; }
  const [t0, x0] = d.pts[0], [t1, x1] = d.pts[d.pts.length - 1];
  const v = e.timeStamp - t1 > 90 ? 0 : (x1 - x0) / Math.max(1, t1 - t0); // vitesse au moment de lâcher (px/ms)
  const back = v * d.dx < 0 && Math.abs(v) > .25; // il est reparti dans l'autre sens : on annule
  if (!d.next || back || !(Math.abs(d.dx) > innerWidth * .27 || (Math.abs(v) > .32 && Math.abs(d.dx) > 24))) return cancel();
  drag = null;
  feel('tap', { mute: true });
  if (!d.calm) aim(rectOf(d.next));
  goTab(d.next.hash, d.calm ? () => {} : () => glide(d));
}

/** Au lâcher : l'ancienne page (une copie) sort, la nouvelle arrive collée derrière elle. Appelé juste avant d'afficher la nouvelle page. */
function glide(d) {
  slide?.();
  const { main, dx, side } = d, W = innerWidth, r = main.getBoundingClientRect();
  const ghost = document.createElement('div'), old = main.cloneNode(true);
  ghost.className = 'tab-ghost'; ghost.inert = true; ghost.setAttribute('aria-hidden', 'true');
  old.style.cssText = `position: absolute; margin: 0; transform: none; left: ${r.left - dx}px; top: ${r.top}px; width: ${r.width}px; height: ${r.height}px`;
  ghost.append(old); main.parentElement.append(ghost); clean(d);
  document.documentElement.classList.add('tab-slide');
  const opt = { duration: Math.round(180 + 160 * (1 - Math.abs(dx) / W)), easing: 'cubic-bezier(.22, .9, .3, 1)', fill: 'both' };
  const a = ghost.animate([{ transform: `translate3d(${dx}px, 0, 0)` }, { transform: `translate3d(${-side * W}px, 0, 0)` }], opt);
  const b = main.animate([{ transform: `translate3d(${dx + side * W}px, 0, 0)` }, { transform: 'translate3d(0, 0, 0)' }], opt);
  slide = () => { slide = null; ghost.remove(); a.cancel(); b.cancel(); document.documentElement.classList.remove('tab-slide'); };
  const mine = slide; b.finished.then(() => slide === mine && slide(), () => {});
}

export function startTabSwipe() {
  document.addEventListener('touchstart', start, { passive: true });
  document.addEventListener('touchmove', move, { passive: false });
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', cancel);
  return () => { document.removeEventListener('touchstart', start); document.removeEventListener('touchmove', move); document.removeEventListener('touchend', end); document.removeEventListener('touchcancel', cancel); };
}
