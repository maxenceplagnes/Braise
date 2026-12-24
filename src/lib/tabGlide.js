// Barre du bas : la bulle de verre qui glisse d'un onglet à l'autre, et le glissement du doigt pour changer d'onglet.
import { goTab } from './nav.js';
import { feel } from './feel.js';

const calm = () => document.documentElement.dataset.sober === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => !matchMedia('(min-width: 920px)').matches;

/* ---------- la bulle ---------- */
// Deux bords, deux ressorts : celui de devant part plus vite, l'autre rattrape. La bulle s'étire puis se reforme, comme une goutte.
const FRONT = [560, 38], BACK = [270, 27];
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
// un champ en cours de saisie, un curseur ou une carte à glisser gardent le doigt pour eux
const NO_SWIPE = 'input[type=range], input:focus, textarea:focus, canvas, [contenteditable], [data-nodrag], .overlay, .vf-card';
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent);
let drag = null, slide = null;

const links = () => [...document.querySelectorAll('.app > .nav > a')].filter((a) => a.offsetWidth);
const path = (h) => (h || '#/').split('?')[0].replace(/\/+$/, '') || '#';
/** Un bloc sous le doigt peut-il encore défiler dans ce sens ? Il garde alors le geste (rangée de matières, tableau, formule). */
function sideScroll(e, dx) {
  for (; e && e !== document.body; e = e.parentElement) {
    const max = e.scrollWidth - e.clientWidth;
    if (max > 2 && (dx < 0 ? e.scrollLeft < max - 2 : e.scrollLeft > 2) && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true;
  }
  return false;
}

function start(e) {
  drag = null;
  if (e.touches.length !== 1 || !phone() || document.body.classList.contains('live-mode') || (window.visualViewport?.scale || 1) > 1.05) return;
  const t = e.touches[0], el = e.target, main = document.querySelector('.app > .main');
  // la page, mais aussi l'espace vide sous une page courte
  if (!main || !(main.contains(el) || el === document.documentElement || el === document.body || el.matches?.('.app, #app')) || el.closest(NO_SWIPE) || document.querySelector('.overlay')) return;
  if (IOS && t.clientX < 16) return; // bord gauche : geste « retour » de l'iPhone (Android intercepte les siens tout seul)
  const tabs = links();
  let i = tabs.findIndex((a) => path(a.hash) === path(location.hash));
  if (i < 0 && document.documentElement.classList.contains('tab-root')) i = tabs.findIndex((a) => a.classList.contains('on'));
  if (i < 0) return;
  drag = { main, tabs, i, el, x: t.clientX, y: t.clientY, x0: t.clientX, t0: e.timeStamp, on: false, dx: 0, pts: [[e.timeStamp, t.clientX]] };
}

/** Le geste part-il de côté ? true : oui, false : non (la page défile), null : trop tôt pour le dire. */
function sideways(d, dx, dy) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (ax >= 6 && ax > ay * (ax < 11 ? 1.4 : .9)) return !sideScroll(d.el, dx);
  return ay > 16 && ay > ax * 1.1 ? false : null;
}

function move(e) {
  const d = drag;
  if (!d) return;
  if (e.touches.length !== 1) { cancel(); return; }
  const t = e.touches[0];
  if (!d.on) {
    const dx = t.clientX - d.x, go = sideways(d, dx, t.clientY - d.y);
    if (go === false) drag = null;
    if (!go) return;
    slide?.(); d.on = true; d.x += Math.sign(dx) * 6; d.calm = calm();
    if (!d.calm) { document.documentElement.classList.add('tab-slide'); d.peek = document.createElement('div'); d.peek.className = 'tab-peek'; d.peek.setAttribute('aria-hidden', 'true'); d.main.parentElement.append(d.peek); }
  }
  if (e.cancelable) e.preventDefault();
  d.pts.push([e.timeStamp, t.clientX]); while (d.pts.length > 2 && e.timeStamp - d.pts[0][0] > 100) d.pts.shift(); // les 100 dernières millisecondes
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
  const a = d.main.animate([{ transform: `translate3d(${d.dx}px, 0, 0)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2, 1.1, .3, 1)' });
  slide = () => { slide = null; a.cancel(); document.documentElement.classList.remove('tab-slide'); };
  const mine = slide; a.finished.then(() => slide === mine && slide(), () => {});
}
function end(e) {
  const d = drag, p = e.changedTouches?.[0];
  if (!d) return;
  const x = p ? p.clientX : d.pts[d.pts.length - 1][1], all = x - d.x0, time = Math.max(1, e.timeStamp - d.t0);
  if (!d.on) {
    // geste si rapide que le téléphone n'a presque rien envoyé avant le lâcher
    if (!p || time > 350 || Math.abs(all) < 24 || !sideways(d, all, p.clientY - d.y)) { drag = null; return; }
    d.calm = calm(); d.dx = 0; d.side = all < 0 ? 1 : -1; d.next = d.tabs[d.i + d.side]; d.on = true;
  }
  const [t0, x0] = d.pts[0], v = (x - x0) / Math.max(8, e.timeStamp - t0); // vitesse à la fin du geste (px/ms)
  const back = v * all < 0 && Math.abs(v) > .15; // il est reparti dans l'autre sens : on annule
  // assez loin, ou assez vif (à la fin, ou en moyenne : un pouce ralentit souvent avant de se lever)
  const far = Math.abs(all) > Math.min(76, innerWidth * .19), quick = Math.abs(all) > 18 && (Math.abs(v) > .25 || Math.abs(all) / time > .22);
  const down = p && Math.abs(p.clientY - d.y) > Math.abs(all) * 1.3; // finalement un défilement
  if (!d.next || back || down || d.side !== (all < 0 ? 1 : -1) || !(far || quick)) return cancel();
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
  const opt = { duration: Math.round(150 + 110 * (1 - Math.abs(dx) / W)), easing: 'cubic-bezier(.22, .9, .3, 1)', fill: 'both' };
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
