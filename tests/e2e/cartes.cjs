// v1.50 : cartes rangées dans chaque matière d'Outils, barre du bas à 5 onglets avec Outils au centre.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const S = OUT;
const U = 'http://localhost:5173/';
const D = S + '/shots75/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
(async () => {
  require('fs').mkdirSync(D, { recursive: true });
  const b = await chromium.launch();
  for (const w of [320, 375, 430]) {
    const c = await b.newContext({ viewport: { width: w, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
    await c.route(/gstatic|firebaseio|identitytoolkit|securetoken|firestore\.googleapis|www\.google\.com|generativelanguage/, (r) => r.abort());
    const p = await c.newPage();
    p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
    await p.goto(U); await p.waitForTimeout(1200);
    const items = await p.$$eval('.nav > a', (els) => els.filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim(), r.left, r.right]; }));
    ok(JSON.stringify(items.map((x) => x[0])) === JSON.stringify(['Aujourd’hui', 'Fiches', 'Outils', 'Colle', 'Classe']), `${w} px : 5 onglets dans l’ordre (${items.map((x) => x[0]).join(', ')})`);
    const mid = (items[2][1] + items[2][2]) / 2;
    ok(Math.abs(mid - w / 2) < 3, `${w} px : Outils au centre (${Math.round(mid)} / ${w / 2})`);
    ok(items.every((x) => x[1] >= 0 && x[2] <= w + 0.5), `${w} px : rien ne déborde`);
    await p.screenshot({ path: D + 'nav' + w + '.png' });
    await c.close();
  }

  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
  await c.route(/gstatic|firebaseio|identitytoolkit|securetoken|firestore\.googleapis|www\.google\.com|generativelanguage/, (r) => r.abort());
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) console.log('CONSOLE', m.text().slice(0, 200)); });
  await p.goto(U); await p.waitForTimeout(1200);
  ok(await p.locator('.nav a[href="#/cards"]').count() === 0, 'plus d’onglet Cartes séparé');
  const ST = `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/store\\.js/.test(n)))`;
  await p.evaluate(`${ST}.then(async (m) => { const L = await import('/src/lib/library.js'); for (const id of ['physique', 'chimie', 'si']) m.addSubject(L.SUBJECT_PRESETS.find((x) => x.id === id)); m.addSubject({ id: 'bio', name: 'Biologie', short: 'Bio', color: '#8c8' }); })`);
  await p.waitForTimeout(500);
  await p.locator('.nav a[href="#/outils"]').click(); await p.waitForTimeout(900);
  ok(await p.locator('.ol-tabs button', { hasText: 'Cartes' }).count() === 0, 'pas d’onglet « Cartes » à part');
  // chaque matière a ses paquets, et seulement les siens
  const want = { maths: ['Mathématiques'], physique: ['Physique-chimie', 'Chimie'], anglais: ['Anglais'], si: ['Sciences de l’ingénieur'], tout: ['Biologie'] };
  for (const [tab, names] of Object.entries(want)) {
    await p.goto(U + '#/outils?s=' + tab); await p.waitForTimeout(700);
    const got = await p.$$eval('.ol-decks .card.deck h3', (e) => e.map((x) => x.textContent.trim()));
    ok(JSON.stringify(got) === JSON.stringify(names), `${tab} : cartes ${got.join(', ') || '(aucune)'}`);
    await p.screenshot({ path: D + 'decks-' + tab + '.png', fullPage: true });
  }
  await p.goto(U + '#/outils?s=info'); await p.waitForTimeout(600);
  ok(await p.locator('.ol-decks').count() === 0, 'info : pas de section cartes sans paquet');
  // anglais : vocabulaire et grammaire, pastille sur l'onglet
  await p.goto(U + '#/outils?s=anglais'); await p.waitForTimeout(700);
  ok(await p.locator('.ol-decks a[href^="#/review/anglais"], .ol-decks a[href^="#/deck/anglais"]').count() >= 2, 'anglais : vocabulaire et grammaire');
  const badge = p.locator('.ol-tabs button', { hasText: 'Anglais' }).locator('.ol-tab-n');
  ok(await badge.count() === 1 && Number(await badge.innerText()) > 0, 'pastille des cartes à revoir sur l’onglet Anglais');
  ok(await p.locator('.ol-tabs button', { hasText: 'Maths' }).locator('.ol-tab-n').count() === 0, 'pas de pastille sans carte à revoir');
  // + Carte dans maths
  await p.goto(U + '#/outils?s=maths'); await p.waitForTimeout(700);
  await p.locator('.ol-decks button:has-text("Carte")').first().click(); await p.waitForTimeout(500);
  ok(await p.locator('.sheet').count() === 1 && /Mathématiques|carte/i.test(await p.locator('.sheet').innerText()), 'maths : ajouter une carte');
  await p.goto(U + '#/'); await p.waitForTimeout(400);
  // import
  await p.goto(U + '#/cards?import=1'); await p.waitForTimeout(900);
  ok(await p.locator('.sheet').count() === 1 && /CSV|Anki|Quizlet/i.test(await p.locator('.sheet').innerText()), 'import de cartes (#/cards?import=1)');
  await p.goto(U + '#/outils?s=tout'); await p.waitForTimeout(600);
  ok(await p.locator('a.ol-tile[href="#/cards?import=1"]').count() === 1, 'Tout : tuile « Importer des cartes »');
  // anciens liens et surlignage
  for (const h of ['#/cards', '#/deck/maths', '#/deck/anglais', '#/review/anglais?sub=grammar']) {
    await p.goto(U + h); await p.waitForTimeout(900);
    ok(await p.locator('.nav a.on').innerText().then((x) => x.trim()) === 'Outils', `${h} : Outils surligné`);
  }
  // retours vers la bonne matière
  await p.goto(U + '#/deck/anglais'); await p.waitForTimeout(800);
  await p.locator('a[href="#/outils?s=anglais"]').first().click(); await p.waitForTimeout(800);
  ok(/s=anglais/.test(p.url()) && await p.locator('.ol-decks').count() === 1, 'paquet d’anglais → retour aux outils d’anglais');
  await p.goto(U + '#/deck/si'); await p.waitForTimeout(800);
  ok(await p.locator('a[href="#/outils?s=si"]').count() >= 1, 'paquet de SI → retour aux outils de SI');
  await p.goto(U + '#/deck/chimie'); await p.waitForTimeout(800);
  ok(await p.locator('a[href="#/outils?s=physique"]').count() >= 1, 'paquet de chimie → retour aux outils de physique');
  // ordinateur : barre latérale
  const d = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await d.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
  await d.route(/gstatic|firebaseio|identitytoolkit|securetoken|firestore\.googleapis|www\.google\.com|generativelanguage/, (r) => r.abort());
  const q = await d.newPage();
  await q.goto(U + '#/cards'); await q.waitForTimeout(1500);
  const side = await q.$$eval('.nav > a', (els) => els.filter((e) => e.offsetParent).map((e) => e.textContent.trim()));
  ok(side.slice(0, 4).join(',') === 'Aujourd’hui,Fiches,Outils,Colle' && !side.includes('Cartes'), `ordinateur : ${side.join(', ')}`);
  await q.screenshot({ path: D + 'desk.png' });
  console.log(fails ? `ECHECS : ${fails}` : 'TOUT OK');
  await b.close();
})();
