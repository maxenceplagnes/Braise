// Navigation : on revient exactement où on était, et le passage d'un écran à l'autre se voit.
// - chaque page de l'historique garde son défilement (retour du téléphone, du navigateur ou bouton « Retour ») ;
// - la carte touchée s'agrandit pour devenir la page ; en revenant, la page glisse dans l'autre sens.
// Les transitions utilisent « View Transitions » quand le navigateur l'a ; sinon le changement est direct.

const KEY = 'braise-nav';
let stack = []; // adresses de l'historique, dans l'ordre
let pos = {}; // défilement de chaque entrée
const byHash = new Map(); // dernier défilement connu d'une page (retour par un lien « Retour »)
let cur = 0, dir = null, card = null, replacing = false, cancelRestore = null;

const norm = (h) => { const x = String(h || '').replace(/^.*?#/, '#'); return !x || x === '#' ? '#/' : x; };
const pathOf = (h) => norm(h).split('?')[0];
const page = (h) => pathOf(h).split('/').slice(0, 2).join('/'); // « #/outils »
const mark = (i) => { try { history.replaceState({ ...(history.state || {}), ei: i }, ''); } catch { /* */ } };

/** Remplace l'adresse actuelle (redirection) sans ajouter de page à l'historique. */
export function navReplace(hash) { replacing = true; location.replace(hash); }

/** Change d'onglet ; `anim()` est appelé juste avant d'afficher la nouvelle page, à la place du fondu. */
let tabAnim = null;
export function goTab(hash, anim) { dir = 'tab'; tabAnim = anim; location.hash = hash; }

const calm = () => document.documentElement.dataset.sober === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Remet le défilement à `y`, en attendant que la page soit assez haute ; s'arrête dès qu'on touche l'écran. */
function restore(y) {
  cancelRestore?.();
  if (!(y > 0)) return;
  const t0 = performance.now();
  let live = true;
  const stop = () => { live = false; ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((e) => removeEventListener(e, stop, true)); };
  cancelRestore = stop;
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((e) => addEventListener(e, stop, { capture: true, passive: true }));
  const step = () => {
    if (!live) return;
    if (Math.abs(scrollY - y) > 1) scrollTo(0, y);
    const dt = performance.now() - t0;
    if (dt > 1200 || (dt > 200 && Math.abs(scrollY - y) <= 1)) return stop();
    requestAnimationFrame(step);
  };
  scrollTo(0, y);
  requestAnimationFrame(step);
}

function onClick(e) {
  const el = e.target.closest?.('a, button');
  if (!el || e.button) return;
  // la carte touchée : assez grande pour devenir une page, et pas un simple bouton
  const r = el.getBoundingClientRect();
  card = !el.matches('.btn, .tab, .back-link, .chip-btn') && !el.closest('.nav, .overlay') && r.width >= 130 && r.height >= 48 && r.height < innerHeight * .75 ? { el, at: e.timeStamp } : null;
  const a = el.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || a.target) return;
  if (a.closest('.app > .nav')) {
    // toucher l'onglet déjà ouvert : on remonte en haut
    if (norm(a.hash) === norm(location.hash)) { scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); return; }
    dir = 'tab';
  } else if (a.matches('.back-link, .session-top a, .celebrate a, .end-actions a')) {
    if (cur > 0 && stack[cur - 1] === norm(a.hash)) { e.preventDefault(); history.back(); return; }
    if (byHash.has(norm(a.hash))) dir = 'back';
  }
}

const tick = () => new Promise((r) => setTimeout(r, 0));

/** À appeler une fois : `paint()` affiche la page de l'adresse actuelle. Renvoie de quoi tout débrancher. */
export function startNav(paint) {
  try { history.scrollRestoration = 'manual'; } catch { /* */ }
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } })();
  const at = history.state?.ei;
  if (at != null && saved?.stack?.[at] === norm(location.hash)) { cur = at; stack = saved.stack; pos = saved.pos || {}; setTimeout(() => restore(pos[cur]), 60); } // rechargement
  else { cur = 0; stack = [norm(location.hash)]; pos = {}; mark(0); }

  const onHash = (e) => {
    const from = norm(e.oldURL && e.oldURL.includes('#') ? e.oldURL : '#/'), to = norm(location.hash);
    stack[cur] = from; pos[cur] = scrollY; byHash.set(from, scrollY);
    const ei = history.state?.ei;
    let way = dir, y = 0;
    dir = null;
    if (ei != null && ei !== cur) { way = ei < cur ? 'back' : 'push'; cur = ei; y = pos[cur] ?? byHash.get(to) ?? 0; }
    else if (replacing) { stack[cur] = to; mark(cur); way = 'none'; }
    else { cur += 1; stack.length = cur; stack[cur] = to; mark(cur); if (way === 'back') y = byHash.get(to) || 0; }
    replacing = false;
    const hero = card && performance.now() - card.at < 700 && card.el.isConnected ? card.el : null;
    card = null;
    const show = async () => { paint(); await tick(); cancelRestore?.(); if (y > 0) restore(y); else scrollTo(0, 0); };
    // entre les onglets du bas : la barre ne bouge pas et l'icône change tout de suite, seule la page apparaît en fondu
    if (way === 'tab') {
      document.documentElement._vt?.skipTransition();
      const anim = tabAnim; tabAnim = null;
      anim?.();
      paint(); cancelRestore?.(); scrollTo(0, 0);
      if (!anim && !calm()) requestAnimationFrame(() => document.querySelector('.app > .main')?.animate?.([{ opacity: .35 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' }));
      return;
    }
    // même page (onglet, filtre) : pas de transition d'écran
    if (way === 'none' || page(from) === page(to) || !document.startViewTransition || document.hidden || calm()) { paint(); cancelRestore?.(); if (y > 0) setTimeout(() => restore(y), 0); else scrollTo(0, 0); return; }
    const root = document.documentElement, grow = way !== 'back' && hero;
    root.dataset.vt = way === 'back' ? 'back' : grow ? 'grow' : 'push';
    root.classList.add('vt', 'vt-old');
    if (grow) hero.style.viewTransitionName = 'pg-new';
    const done = () => { if (root._vt === t) { root._vt = null; root.classList.remove('vt', 'vt-old'); delete root.dataset.vt; } };
    const t = document.startViewTransition(() => { root.classList.remove('vt-old'); if (grow) hero.style.viewTransitionName = ''; return show(); });
    root._vt = t;
    t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {}); t.finished.then(done, done);
  };
  const keep = () => { pos[cur] = scrollY; stack[cur] = norm(location.hash); try { sessionStorage.setItem(KEY, JSON.stringify({ stack, pos })); } catch { /* */ } };
  addEventListener('hashchange', onHash);
  document.addEventListener('click', onClick);
  addEventListener('pagehide', keep);
  return () => { removeEventListener('hashchange', onHash); document.removeEventListener('click', onClick); removeEventListener('pagehide', keep); };
}
