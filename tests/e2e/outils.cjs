// v1.49 : boîte à outils par matière (#/outils), onglet Colle allégé.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const S = OUT;
const U = 'http://localhost:5173/';
const D = S + '/shots74/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
(async () => {
  require('fs').mkdirSync(D, { recursive: true });
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
  await c.route(/gstatic|firebaseio|identitytoolkit|securetoken|firestore\.googleapis|www\.google\.com|generativelanguage/, (r) => r.abort());
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) console.log('CONSOLE', m.text().slice(0, 200)); });
  await p.goto(U); await p.waitForTimeout(1200);

  // 1. onglet de la barre du bas
  const nav = p.locator('.nav a[href="#/outils"]');
  ok(await nav.count() === 1 && await nav.isVisible(), 'onglet Outils dans la barre du bas');
  const over = await p.$$eval('.nav > a', (els) => els.filter((e) => e.offsetParent).some((e) => e.getBoundingClientRect().right > innerWidth + 1));
  ok(!over, 'la barre tient sur 375 px');
  await nav.click(); await p.waitForTimeout(900);
  ok(/#\/outils/.test(p.url()), 'ouvre #/outils');
  ok(await p.locator('.nav a[href="#/outils"].on, .nav a[href="#/outils"][aria-current]').count() === 1, 'onglet Outils surligné');

  // 2. chaque matière
  const want = {
    maths: ['#/colles?s=maths', '#/exam?subject=maths', '#/concours/e/maths', '#/qcm', '#/gammes?tab=maths', '#/methodes?s=maths', '#/erreurs?s=maths'],
    physique: ['#/colles?s=physique', '#/exam?subject=physique', '#/gammes?tab=physique', '#/gammes/constantes', '#/gammes/elements', '#/methodes?s=physique'],
    anglais: ['#/colles?s=anglais', '#/synthese', '#/theme'],
    francais: ['#/colles?s=francais', '#/philo', '#/philo/cit', '#/concours/e/francais'],
    info: ['#/info', '#/info/bac', '#/info/sql', '#/concours/e/info'],
    si: ['#/si', '#/si?tab=formules'],
    tout: ['#/concours', '#/planning', '#/edt', '#/focus', '#/erreurs', '#/ressources', '#/jeux'],
  };
  for (const [s, hrefs] of Object.entries(want)) {
    await p.goto(U + '#/outils?s=' + s); await p.waitForTimeout(700);
    const got = await p.$$eval('a.ol-tile', (els) => els.map((e) => e.getAttribute('href')));
    const miss = hrefs.filter((h) => !got.includes(h));
    ok(miss.length === 0 && await p.locator('.ol-tabs button.on').count() === 1, `outils ${s} (${got.length} tuiles)${miss.length ? ' manque ' + miss.join(' ') : ''}`);
    await p.screenshot({ path: D + s + '.png', fullPage: true });
  }
  // onglet mémorisé
  await p.goto(U + '#/outils?s=anglais'); await p.waitForTimeout(500);
  await p.goto(U + '#/'); await p.waitForTimeout(400);
  await p.goto(U + '#/outils'); await p.waitForTimeout(700);
  ok(/Anglais/.test(await p.locator('.ol-tabs button.on').innerText()), 'dernière matière mémorisée');
  // clic sur un onglet de matière
  await p.locator('.ol-tabs button', { hasText: 'Physique' }).click(); await p.waitForTimeout(500);
  ok(await p.locator('a.ol-tile[href="#/gammes/constantes"]').count() === 1, 'changement de matière');
  // une tuile mène à l'outil
  await p.locator('a.ol-tile[href="#/gammes/constantes"]').click(); await p.waitForTimeout(800);
  ok(/#\/gammes\/constantes/.test(p.url()) && /constantes/i.test(await p.locator('.app').innerText()), 'tuile → outil');
  ok(await p.locator('.nav a[href="#/outils"].on, .nav a[href="#/outils"][aria-current]').count() === 1, 'Outils reste surligné dans un outil');

  // 3. onglet Colle allégé
  for (const s of ['maths', 'physique', 'anglais', 'francais']) {
    await p.goto(U + '#/colles?s=' + s); await p.waitForTimeout(900);
    const n = await p.locator('.main a.cb-entry, .main a.dc-entry, .main a[href="#/qcm"], .main a[href^="#/gammes"], .main a.th-entry, .main a.syn-entry, .main a.ph-entry').count();
    ok(n === 0, `colle ${s} : plus d’outils empilés`);
    ok(await p.locator(`.main a.ol-link[href="#/outils?s=${s}"]`).count() === 1, `colle ${s} : lien vers ses outils`);
    ok(await p.locator(`.page-head a[href="#/outils?s=${s}"]`).count() === 1, `colle ${s} : bouton Outils en haut`);
    await p.screenshot({ path: D + 'colle-' + s + '.png', fullPage: true });
  }
  ok(await p.locator('.colle-tabs button', { hasText: 'Info' }).count() === 0, 'plus d’onglet Info dans les colles');
  await p.locator('.main a.ol-link').click(); await p.waitForTimeout(700);
  ok(/#\/outils\?s=francais/.test(p.url()), 'lien → outils de la matière');
  await p.goto(U + '#/colles?s=info'); await p.waitForTimeout(900);
  ok(/#\/outils\?s=info/.test(p.url()), 'ancien lien colles?s=info redirigé');

  // 4. recherche
  await p.goto(U + '#/'); await p.waitForTimeout(500);
  
  await p.locator('.search-btn:visible, .nav-search:visible').first().click(); await p.waitForTimeout(400); const inp = p.locator('input[aria-label=Rechercher]').first();
  if (await inp.count()) { await inp.fill('outils'); await p.waitForTimeout(400); ok(/Outils par matière/.test(await p.locator('body').innerText()), 'recherche « outils »'); }
  else console.log('skip   recherche (pas de champ)');

  console.log(fails ? `ECHECS : ${fails}` : 'TOUT OK');
  await b.close();
})();
