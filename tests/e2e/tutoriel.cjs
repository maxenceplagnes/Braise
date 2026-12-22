// Tutoriel : lancé au premier lancement de l'appli installée, jamais sur le site dans le navigateur.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
const S = OUT;
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const standalone = () => {
  const mm = window.matchMedia.bind(window);
  window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));
};
(async () => {
  const b = await chromium.launch();
  const mk = async (opts, app, init = {}) => {
    const c = await b.newContext(opts);
    await c.addInitScript((kv) => { for (const [k, v] of Object.entries(kv)) if (!sessionStorage.getItem('seeded-' + k)) { localStorage.setItem(k, v); sessionStorage.setItem('seeded-' + k, '1'); } }, { 'braise-welcome': '1', ...init });
    if (app) await c.addInitScript(standalone);
    const p = await c.newPage();
    p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
    return p;
  };
  const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
  const desk = { viewport: { width: 1366, height: 860 } };

  // 1. site dans le navigateur : pas de tutoriel
  let p = await mk(mobile, false);
  await p.goto(U); await p.waitForTimeout(4500);
  ok(await p.locator('.tour').count() === 0, 'site (navigateur) : pas de tutoriel automatique');
  await p.goto(U + '#/telecharger'); await p.waitForTimeout(3000);
  ok(await p.locator('.tour').count() === 0, 'page de téléchargement : pas de tutoriel');
  await p.context().close();

  // 2. appli installée, sur la page de téléchargement : pas de tutoriel tant qu'on y est
  p = await mk(mobile, true);
  await p.goto(U + '#/telecharger'); await p.waitForTimeout(3000);
  ok(await p.locator('.tour').count() === 0, 'appli sur #/telecharger : attend');
  await p.goto(U + '#/'); await p.waitForSelector('.tour-card.in', { timeout: 8000 }).catch(() => {});
  ok(await p.locator('.tour-card.in').count() === 1, 'appli : se lance en revenant à l’accueil');
  await p.context().close();

  // 3. premier lancement de l'appli (mobile), même si le tuto a déjà été vu sur le site
  for (const [name, opts] of [['mobile', mobile], ['ordi', desk]]) {
    p = await mk(opts, true, { 'braise-tour': '2026-01-01T00:00:00Z' });
    await p.goto(U); await p.waitForSelector('.tour-card.in', { timeout: 8000 }).catch(() => {});
    ok(await p.locator('.tour-card.in').count() === 1, `${name} : tutoriel lancé au premier lancement de l’appli`);
    const titles = [], nospot = [];
    for (let k = 0; k < 40; k++) {
      await p.waitForTimeout(650);
      const t = await p.locator('.tour-title h3').innerText();
      titles.push(t);
      if (!(await p.locator('.tour-spot').count())) nospot.push(t);
      const btn = p.locator('.tour-card button.primary');
      // la bulle doit rester dans l'écran
      const bb = await p.locator('.tour-card').boundingBox();
      const vp = p.viewportSize();
      if (bb.x < 0 || bb.y < 0 || bb.x + bb.width > vp.width + 1 || bb.y + bb.height > vp.height + 1) { console.log('  bulle hors écran :', t, JSON.stringify(bb)); fails++; }
      if (k === 2 || k === 8 || k === 13) await p.screenshot({ path: `${S}/shots18/tour-${name}-${k}.png` });
      const label = await btn.innerText();
      await btn.click();
      if (/Terminer/.test(label)) break;
    }
    console.log(`  ${titles.length} étapes : ${titles.join(' · ')}`);
    console.log(`  sans élément mis en lumière : ${nospot.join(' · ')}`);
    ok(titles.length >= 20 && titles.includes('QCM de cours') && titles.includes('Les jeux') && titles.includes('Ton emploi du temps'), `${name} : tutoriel complet`);
    ok(!titles.includes('Installe Epsilon'), `${name} : pas d’étape « installe » dans l’appli`);
    ok(await p.locator('.tour').count() === 0, `${name} : tutoriel fermé`);
    ok(await p.evaluate(() => !!localStorage.getItem('braise-tour-app')), `${name} : mémorisé`);
    await p.reload(); await p.waitForTimeout(3500);
    ok(await p.locator('.tour').count() === 0, `${name} : pas relancé ensuite`);
    // relançable depuis les réglages
    await p.goto(U + '#/settings'); await p.waitForTimeout(600);
    await p.locator('text=Revoir le tutoriel').click();
    await p.waitForSelector('.tour-card.in', { timeout: 5000 }).catch(() => {});
    ok(await p.locator('.tour-card.in').count() === 1, `${name} : relançable depuis les réglages`);
    await p.locator('text=Passer le tutoriel').click(); await p.waitForTimeout(300);
    ok(await p.locator('.tour').count() === 0, `${name} : « Passer » ferme`);
    await p.context().close();
  }
  // 4. dans le navigateur, le tutoriel se lance quand même à la main
  p = await mk(desk, false);
  await p.goto(U + '#/settings'); await p.waitForTimeout(800);
  await p.locator('text=Revoir le tutoriel').click();
  await p.waitForSelector('.tour-card.in', { timeout: 5000 }).catch(() => {});
  const all = [];
  for (let k = 0; k < 40; k++) { await p.waitForTimeout(400); const t = await p.locator('.tour-title h3').innerText(); all.push(t); const btn = p.locator('.tour-card button.primary'); const l = await btn.innerText(); await btn.click(); if (/Terminer/.test(l)) break; }
  ok(all.includes('Installe Epsilon'), 'navigateur : étape « installe » présente');
  ok(await p.evaluate(() => !localStorage.getItem('braise-tour-app')), 'navigateur : ne compte pas comme le lancement de l’appli');
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'TOUT OK');
})();
