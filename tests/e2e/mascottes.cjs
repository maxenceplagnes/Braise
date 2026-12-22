// v1.32 : mascottes au choix (flamme, goutte, hibou, pousse, étoile), 10 stades jusqu'au niveau 100.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
const D = OUT + '/shots18/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const SE = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/(lib|components)\\/${f}\\.js/.test(n)))`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await c.addInitScript(() => { localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1'); });
  await c.route(/googleapis|gstatic|firebaseio/, (r) => r.abort());
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(U); await p.waitForTimeout(1500);
  const ev = (mod, body) => p.evaluate(`${SE(mod)}.then((m) => { ${body} })`);

  ok(await p.locator('.mascot-card svg.sp-flamme').count() === 1 && /Epsi · Étincelle · niveau 1/.test(await p.locator('.mascot-card').innerText()), 'par défaut : Epsi la flamme');
  await p.click('.mascot-card'); await p.waitForTimeout(600);
  ok(await p.locator('.m-sp').count() === 5, '5 mascottes au choix');
  ok(await p.locator('.m-stage').count() === 10, '10 stades');
  ok(/niv\. 100/.test(await p.locator('.m-stages').innerText()), 'dernier stade au niveau 100');
  await p.screenshot({ path: D + 'v132-sheet-flamme.png' });
  await p.click('.m-sp[data-kind="hibou"]'); await p.waitForTimeout(500);
  ok(await ev('store', 'return m.getState().kv.settings.mascotKind') === 'hibou', 'hibou choisi (enregistré)');
  ok(await p.locator('.m-hero svg.sp-hibou').count() === 1, 'la grande mascotte devient un hibou');
  ok(await p.locator('input[aria-label="Nom de ta mascotte"]').inputValue() === 'Hulu', 'nom par défaut : Hulu');
  ok(/Œuf/.test(await p.locator('.m-level').innerText()), 'stade du hibou : Œuf');
  await p.waitForTimeout(1500);
  await p.screenshot({ path: D + 'v132-sheet-hibou.png' });
  // aperçu d'un stade
  await p.locator('.m-stage').nth(7).click(); await p.waitForTimeout(600);
  ok(/niveau 50/.test(await p.locator('.m-hero-say').innerText()) && await p.locator('.m-hero svg.st-7').count() === 1, 'aperçu du stade du niveau 50');
  await p.screenshot({ path: D + 'v132-sheet-peek.png' });
  // nom perso gardé quand on change d'espèce
  const inp = p.locator('input[aria-label="Nom de ta mascotte"]');
  await inp.fill('Gaston'); await inp.press('Enter'); await p.waitForTimeout(200);
  await p.click('.m-sp[data-kind="etoile"]'); await p.waitForTimeout(400);
  ok(await inp.inputValue() === 'Gaston', 'nom personnalisé gardé');
  await inp.fill(''); await inp.press('Enter'); await p.waitForTimeout(200);
  ok(await inp.inputValue() === 'Stella', 'nom vidé → nom de l’espèce (Stella)');
  for (const k of ['goutte', 'pousse']) { await p.click(`.m-sp[data-kind="${k}"]`); await p.waitForTimeout(300); ok(await p.locator(`.m-hero svg.sp-${k}`).count() === 1, `${k} choisie`); }
  await p.keyboard.press('Escape'); await p.locator('.sheet button:has-text("Fermer")').click().catch(() => {}); await p.waitForTimeout(500);
  ok(await p.locator('.mascot-card svg.sp-pousse').count() === 1 && /Brindille · Graine/.test(await p.locator('.mascot-card').innerText()), 'accueil : la pousse Brindille');
  ok(await ev('social', 'return m.myPublic().profile.mascot') === 'pousse', 'profil publié : espèce de la mascotte');
  await p.reload(); await p.waitForTimeout(1200);
  ok(await p.locator('.mascot-card svg.sp-pousse').count() === 1, 'gardée après rechargement');
  // niveaux
  const lv = await ev('game', 'return [m.levelFor(0).level, m.levelFor(13860).level, m.levelFor(116820).level, m.levelFor(9e9).level, m.xpForLevel(100)]');
  ok(JSON.stringify(lv) === JSON.stringify([1, 22, 100, 100, 116820]), `niveaux : ${lv}`);
  ok(errs.length === 0, `aucune erreur JS ${errs.join(' | ')}`);
  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK');
})();
