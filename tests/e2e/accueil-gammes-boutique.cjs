const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const D = OUT + '/shots17/';
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await c.addInitScript(() => { localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|news|Failed to load resource/.test(m.text())) console.log('CONSOLE', m.text()); });
  await p.goto(U); await p.waitForTimeout(1200);

  // accueil : mascotte
  ok(await p.locator('.mascot-card').count() === 1, 'accueil : carte mascotte');
  await p.locator('.mascot-card').scrollIntoViewIfNeeded();
  await p.screenshot({ path: D + 'home.png' });
  await p.locator('.mascot-card').click(); await p.waitForTimeout(400);
  ok(await p.locator('.m-stage').count() === 10 && await p.locator('.m-outfit').count() >= 10, 'fiche mascotte : 10 stades, tenues');
  await p.screenshot({ path: D + 'mascot-sheet.png' });
  await p.keyboard.press('Escape'); await p.goto(U + '#/'); await p.waitForTimeout(300);

  // gammes
  await p.goto(U + '#/gammes'); await p.waitForTimeout(600);
  ok(await p.locator('.gm-tile').count() === 9, 'gammes : 9 tuiles (8 thèmes + mélange)');
  await p.screenshot({ path: D + 'gammes.png' });
  await p.goto(U + '#/gammes/run?src=m:deriv&n=10'); await p.waitForTimeout(600);
  ok(await p.locator('.quiz-choice').count() === 4 && await p.locator('.quiz-q .katex').count() > 0, 'série : 4 choix et énoncé KaTeX');
  await p.screenshot({ path: D + 'gamme-run.png' });
  let wrongShot = false;
  for (let i = 0; i < 10; i++) {
    await p.locator('.quiz-choice').first().click(); await p.waitForTimeout(550);
    if (await p.locator('.quiz-fb').count()) {
      if (!wrongShot) { await p.screenshot({ path: D + 'gamme-wrong.png' }); wrongShot = true; }
      await p.getByRole('button', { name: /Suivant/ }).click(); await p.waitForTimeout(200);
    }
  }
  await p.waitForTimeout(500);
  ok(await p.locator('.celebrate h1').count() === 1, 'fin de série : ' + (await p.locator('.celebrate h1').innerText().catch(() => '?')));
  ok(await p.locator('.mascot-pop').count() === 1, 'la mascotte commente la série');
  await p.screenshot({ path: D + 'gamme-end.png' });
  await p.evaluate(() => localStorage.setItem('braise-gamme-dur', '120'));
  await p.goto(U + '#/gammes/run?src=m:deriv&d=120'); await p.waitForTimeout(400);
  for (let i = 0; i < 14; i++) { await p.locator('.quiz-choice').first().click(); await p.waitForTimeout(550); if (await p.locator('.quiz-fb').count()) await p.getByRole('button', { name: /Suivant/ }).click(); }
  await p.getByRole('button', { name: /Terminer maintenant/ }).click(); await p.waitForTimeout(300);
  await p.goto(U + '#/gammes'); await p.waitForTimeout(500);
  ok(/record : \d/.test(await p.locator('.gm-tile', { hasText: 'Dérivées' }).innerText()), 'record (2 min) affiché sur la tuile : ' + (await p.locator('.gm-tile', { hasText: 'Dérivées' }).innerText()).replace(/\n/g, ' '));

  // physique express + constantes
  await p.goto(U + '#/gammes?tab=physique'); await p.waitForTimeout(500);
  ok(await p.locator('.gm-tile').count() === 4, 'physique express : 4 quiz');
  await p.screenshot({ path: D + 'physique.png' });
  await p.goto(U + '#/gammes/run?src=p:magn&n=10'); await p.waitForTimeout(500);
  ok(await p.locator('.quiz-choice').count() === 4, 'ordres de grandeur : 4 choix');
  await p.goto(U + '#/gammes/constantes'); await p.waitForTimeout(500);
  const nConst = await p.locator('.const-row').count();
  ok(nConst > 25, `constantes : ${nConst} lignes`);
  await p.screenshot({ path: D + 'constantes.png' });
  await p.getByRole('button', { name: /Cacher les valeurs/ }).click(); await p.waitForTimeout(200);
  ok(await p.locator('.const-row.masked').count() === nConst, 'mode cache : toutes masquées');
  await p.locator('.const-row').first().click(); await p.waitForTimeout(200);
  ok(await p.locator('.const-row.masked').count() === nConst - 1, 'toucher une ligne révèle sa valeur');
  await p.getByRole('button', { name: /Par cœur/ }).click(); await p.waitForTimeout(200);
  ok(await p.locator('.const-row').count() < nConst, 'filtre « par cœur »');
  await p.getByRole('button', { name: /Imprimer/ }).click(); await p.waitForTimeout(800);
  ok(await p.evaluate(() => window.__printed) === 1 && await p.locator('#print-root .pr-table tr').count() > 5, 'impression des constantes (A4)');
  await p.emulateMedia({ media: 'print' }); await p.screenshot({ path: D + 'print-const.png', fullPage: true }); await p.emulateMedia({ media: 'screen' });
  await p.evaluate(() => window.dispatchEvent(new Event('afterprint')));

  // notes de DS
  await p.goto(U + '#/stats?tab=grades'); await p.waitForTimeout(600);
  for (const [v, d] of [['12,5', '2026-10-10'], ['15', '2026-11-14']]) {
    await p.getByRole('button', { name: /Ajouter une note/ }).click(); await p.waitForTimeout(300);
    await p.locator('.sheet input[type=date]').fill(d);
    await p.locator('.sheet label', { hasText: 'Note' }).locator('input').fill(v);
    await p.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(500);
  }
  ok(await p.locator('.grade-row').count() === 2, 'notes : 2 notes enregistrées');
  ok(/13,8/.test(await p.locator('.stat-big').innerText()), 'moyenne : ' + (await p.locator('.stat-big').innerText()).replace(/\n/g, ' '));
  ok(await p.locator('.grade-chart').count() === 1, 'graphique des notes');
  await p.screenshot({ path: D + 'grades.png', fullPage: true });

  // boutique : mascotte + saisons
  await p.goto(U + '#/shop?cat=season'); await p.waitForTimeout(800);
  ok(await p.locator('.season-month').count() === 12, 'boutique : 12 mois de cosmétiques de saison');
  ok(await p.locator('.season-month.now').count() === 1, 'mois en cours mis en avant');
  await p.locator('#shop-season').scrollIntoViewIfNeeded();
  await p.screenshot({ path: D + 'shop-season.png' });
  await p.locator('.season-month.now .shop-item').first().click(); await p.waitForTimeout(300);
  ok(/podium/i.test(await p.locator('.sheet').innerText()), 'objet de saison : réservé au podium');
  await p.screenshot({ path: D + 'shop-season-sheet.png' });
  await p.keyboard.press('Escape');
  await p.goto(U + '#/shop?cat=mascot'); await p.waitForTimeout(800);
  ok(await p.locator('.pv-mascot').count() >= 15, 'boutique : chapeaux et accessoires de mascotte');
  await p.locator('#shop-mascot').scrollIntoViewIfNeeded();
  await p.screenshot({ path: D + 'shop-mascot.png' });

  // concentration : ambiance
  await p.goto(U + '#/focus'); await p.waitForTimeout(600);
  ok(await p.locator('.amb-chip:not(.amb-music)').count() === 10 && await p.locator('.amb-music').count() === 8, 'concentration : 10 ambiances + 8 musiques');
  ok(await p.locator('.amb-chip.on').innerText().then((t) => /Silence/.test(t)), 'silence par défaut');
  await p.locator('.amb-chip:not(.amb-music)', { hasText: 'Pluie' }).click(); await p.waitForTimeout(400);
  ok(await p.locator('.amb-vol').count() === 1 && await p.evaluate(() => JSON.parse(localStorage.getItem('braise-focus-prefs')).ambience) === 'rain', 'pluie choisie et mémorisée, volume affiché');
  await p.locator('.amb-card').scrollIntoViewIfNeeded();
  await p.screenshot({ path: D + 'focus-amb.png' });

  // réglages + recherche
  await p.goto(U + '#/settings'); await p.waitForTimeout(500);
  ok(/v1\.61/.test(await p.locator('body').innerText()), 'réglages : version');
  await p.goto(U + '#/settings?p=affichage'); await p.waitForTimeout(400);
  const sw = p.getByRole('button', { name: 'Messages de la mascotte' });
  await sw.click(); await p.waitForTimeout(200);
  await p.goto(U + '#/gammes/run?src=m:trig&n=10'); await p.waitForTimeout(400);
  for (let i = 0; i < 10; i++) { await p.locator('.quiz-choice').first().click(); await p.waitForTimeout(500); if (await p.locator('.quiz-fb').count()) await p.getByRole('button', { name: /Suivant/ }).click(); }
  await p.waitForTimeout(400);
  ok(await p.locator('.celebrate').count() === 1 && await p.locator('.mascot-pop').count() === 0, 'messages coupés : la mascotte se tait');
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'TOUT OK');
})();
