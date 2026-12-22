// v1.52 : écran de veille du minuteur (noir sauf le cercle et le temps) + écran maintenu allumé.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const S = OUT;
const U = 'http://localhost:5173/';
const D = S + '/shots76/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
(async () => {
  require('fs').mkdirSync(D, { recursive: true });
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');
    window.__wl = { req: 0, rel: 0 };
    const fake = { request: async () => { window.__wl.req++; const l = { released: false, release: async () => { if (!l.released) { l.released = true; window.__wl.rel++; } } }; return l; } };
    Object.defineProperty(navigator, 'wakeLock', { value: fake, configurable: true });`);
  await c.route(/gstatic|firebaseio|identitytoolkit|securetoken|firestore\.googleapis|www\.google\.com|generativelanguage/, (r) => r.abort());
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) console.log('CONSOLE', m.text().slice(0, 200)); });
  await p.clock.install();
  await p.goto(U + '#/focus'); await p.waitForTimeout(1500);
  const wl = () => p.evaluate(() => window.__wl);
  const theme = () => p.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.content).join(','));
  const theme0 = await theme();
  ok(await p.locator('.night-switch.on').count() === 1, 'option « Écran de veille » activée par défaut');
  ok((await wl()).req === 0, 'pas de verrou d’écran avant de lancer');
  await p.locator('.focus-main button:has-text("Démarrer")').click(); await p.waitForTimeout(300);
  ok((await wl()).req === 1, 'minuteur lancé : le téléphone ne se mettra pas en veille (Wake Lock)');
  await p.clock.runFor(30000); await p.waitForTimeout(200);
  ok(await p.locator('.night-clock').count() === 0, '30 s : pas encore d’écran de veille');
  await p.mouse.click(200, 120); // on touche l'écran : le délai repart
  await p.clock.runFor(40000); await p.waitForTimeout(200);
  ok(await p.locator('.night-clock').count() === 0, 'toucher l’écran repousse l’écran de veille');
  const menuFont = await p.locator('.focus-main .focus-time').evaluate((e) => { const c = getComputedStyle(e); return [c.fontFamily, c.fontWeight, e.getBoundingClientRect()]; });
  await p.clock.runFor(25000); await p.waitForTimeout(80);
  ok(await p.locator('.night-clock').count() === 1, '1 min sans toucher : écran de veille');
  const anim = await p.locator('.nc-dial').evaluate((e) => e.getAnimations().map((a) => a.effect.getKeyframes()[0].transform));
  ok(anim.length === 1 && /translate\(.*scale\(/.test(anim[0]), `transition : le cadran part de celui du menu (${anim[0]})`);
  ok(await p.locator('.focus-dial.nc-away').count() === 1, 'le cadran du menu s’efface pendant la veille (il « devient » celui de la veille)');
  await p.waitForTimeout(1500);
  const nightFont = await p.locator('.nc-time').evaluate((e) => { const c = getComputedStyle(e); return [c.fontFamily, c.fontWeight]; });
  ok(nightFont[0] === menuFont[0] && nightFont[1] === menuFont[1], `même police que le menu (${nightFont.join(' ')} / ${menuFont[0]} ${menuFont[1]})`);
  const t = await p.locator('.night-clock').innerText();
  ok(/\d{1,2}:\d{2}/.test(t) && /Concentration · \d+ %/i.test(t), `temps restant et pourcentage (${t.replace(/\n/g, ' | ')})`);
  ok(await p.locator('.night-clock svg circle').count() === 2, 'cercle de progression');
  const bg = await p.locator('.night-clock').evaluate((e) => getComputedStyle(e).backgroundColor);
  ok(bg === 'rgb(0, 0, 0)', `fond noir (${bg})`);
  const top = await p.evaluate(() => document.elementFromPoint(195, 820)?.closest('.night-clock') != null);
  ok(top, 'la barre du bas est cachée sous l’écran noir');
  ok(/#000000/.test(await theme()), 'barre d’état du téléphone en noir');
  const box = await p.locator('.nc-dial').boundingBox();
  ok(Math.abs(box.x + box.width / 2 - 195) < 12 && Math.abs(box.y + box.height / 2 - 422) < 30, `minuteur centré (${Math.round(box.x + box.width / 2)}, ${Math.round(box.y + box.height / 2)})`);
  await p.screenshot({ path: D + 'veille.png' });
  // le temps avance dans l'écran de veille
  const t1 = await p.locator('.nc-time').innerText();
  await p.clock.runFor(5000); await p.waitForTimeout(300);
  ok(await p.locator('.nc-time').innerText() !== t1, 'le temps défile');
  // toucher pour revenir
  await p.locator('.night-clock').click(); await p.waitForTimeout(80);
  const back = await p.locator('.nc-dial').evaluate((e) => e.getAnimations().map((a) => a.effect.getKeyframes()[1].transform));
  ok(await p.locator('.night-clock.nc-out').count() === 1 && back.length === 1 && /scale\(/.test(back[0]), 'réveil : le cadran revient à sa place dans le menu');
  await p.clock.runFor(800); await p.waitForTimeout(300);
  ok(await p.locator('.night-clock').count() === 0 && await p.locator('.focus-main').isVisible() && await p.locator('.focus-dial.nc-away').count() === 0, 'toucher : retour à l’écran normal');
  ok(await theme() === theme0, 'couleur de la barre d’état rétablie');
  // pause : plus d'écran de veille, verrou relâché
  await p.locator('.focus-main button:has-text("Pause")').click(); await p.waitForTimeout(200);
  ok((await wl()).rel >= 1, 'pause : le téléphone peut de nouveau se mettre en veille');
  await p.clock.runFor(70000); await p.waitForTimeout(200);
  ok(await p.locator('.night-clock').count() === 0, 'pause : pas d’écran de veille');
  await p.locator('.focus-main button:has-text("Reprendre")').click(); await p.waitForTimeout(200);
  ok((await wl()).req === 2, 'reprise : verrou repris');
  // option désactivée
  await p.locator('.night-switch').click(); await p.waitForTimeout(200);
  ok((await wl()).rel >= 2, 'option coupée : verrou relâché');
  await p.clock.runFor(70000); await p.waitForTimeout(200);
  ok(await p.locator('.night-clock').count() === 0, 'option coupée : pas d’écran de veille');
  ok(await p.evaluate(() => localStorage.getItem('braise-focus-night')) === '0', 'choix mémorisé');
  await p.locator('.night-switch').click(); await p.waitForTimeout(200);
  // la pause enchaîne : l'écran de veille reste (couleur de pause)
  await p.clock.runFor(24 * 60000); await p.waitForTimeout(1500);
  ok(await p.locator('.night-clock.break').count() === 1 && /pause/i.test(await p.locator('.night-clock').innerText()), 'pendant la pause : écran de veille couleur pause');
  await p.screenshot({ path: D + 'veille-pause.png' });
  // fin de la pause : retour à la normale, verrou relâché
  await p.clock.runFor(16 * 60000); await p.waitForTimeout(1500);
  const w = await wl();
  ok(await p.locator('.night-clock').count() === 0 && w.rel >= w.req, `fin de la pause : écran normal, veille autorisée (${JSON.stringify(w)})`);
  // quitter l'écran Concentration relâche le verrou
  await p.locator('.focus-main button:has-text("Séance suivante"), .focus-main button:has-text("Démarrer")').first().click(); await p.waitForTimeout(200);
  const w2 = await wl();
  await p.goto(U + '#/'); await p.waitForTimeout(500);
  const w3 = await wl();
  ok(w3.rel === w2.rel + 1, 'quitter l’écran Concentration : verrou relâché');
  // fichier vidéo de secours servi
  const r = await p.request.get(U + 'keepawake.mp4');
  ok(r.ok() && (await r.body()).length < 4000, 'vidéo de secours (iPhone) disponible et minuscule');
  console.log(fails ? `ECHECS : ${fails}` : 'TOUT OK');
  await b.close();
})();
