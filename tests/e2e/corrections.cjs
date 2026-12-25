// v1.60 : synchro, comptes, suppressions, chronos, brouillons… (faux serveur)
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/', S = OUT;
let fails = 0; const ok = (c, m, x) => { console.log(c ? 'OK  ' : 'FAIL', m, c ? '' : x ?? ''); if (!c) fails++; };
const SE = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/${f}\\.js/.test(n)))`;
(async () => {
  const b = await chromium.launch();
  // --- adresse abîmée
  const c2 = await b.newContext(); await c2.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web']) localStorage.setItem(k, '1'); }); await c2.route(/googleapis|gstatic|firebaseio/, (r) => r.abort());
  const p = await c2.newPage(); require('../lib/ask.cjs').accept(p); p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  await p.goto(U + '#/ex/%E0%A4%A'); await p.waitForTimeout(1500); ok((await p.locator('.nav').count()) === 1, 'adresse abîmée : l’appli s’ouvre');
  // --- date de note obligatoire
  await p.goto(U + '#/stats?tab=grades&add=' + encodeURIComponent('maths|2026-12-01|DS')); await p.waitForTimeout(1000);
  await p.fill('.sheet input[placeholder="13,5"]', '12'); await p.fill('.sheet input[type=date]', ''); await p.waitForTimeout(100);
  ok(await p.locator('.sheet button:has-text("Indique la date")').isDisabled(), 'pas de note sans date');
  await p.fill('.sheet input[type=date]', '2026-12-01'); await p.click('.sheet button:has-text("Enregistrer")'); await p.waitForTimeout(400);
  // --- chrono de synthèse
  await p.goto(U + '#/synthese'); await p.waitForTimeout(800); const href = await p.locator('a[href^="#/synthese/d/"]').first().getAttribute('href');
  await p.goto(U + href); await p.waitForTimeout(2300); const t0 = await p.locator('.timer').innerText(); await p.waitForTimeout(1500);
  ok(await p.locator('.timer').innerText() === t0 && !/:59|:58/.test(t0), 'synthèse : le chrono attend', t0);
  ok(await p.evaluate(() => !Object.keys(localStorage).some((k) => k.startsWith('braise-syn-draft'))), 'ouvrir ne crée pas de brouillon');
  await p.click('text=Ma synthèse'); await p.fill('textarea', 'Hello world'); await p.waitForTimeout(2300);
  const t1 = await p.locator('.timer').innerText(); ok(t1 !== t0, 'il part quand on écrit', t1);
  await p.screenshot({ path: `${S}/shots18/v160-syn.png` });
  await p.goto(U + '#/'); await p.waitForTimeout(3000); await p.goto(U + href); await p.waitForTimeout(800);
  const left = (x) => { const m = x.match(/(?:(\d+) h )?(\d+):(\d+)/); return (+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3]; };
  const t2 = await p.locator('.timer').innerText(); ok(left(t1) - left(t2) <= 2 && left(t2) <= left(t1), 'page quittée : le temps ne compte pas', [t1, t2]);
  await p.click('text=Remettre à zéro'); await p.waitForTimeout(100); ok(await p.locator('.timer').innerText() === t0, 'remise à zéro');
  // ancien brouillon (heure d'ouverture) : pas de temps négatif
  await p.goto(U + '#/'); await p.waitForTimeout(300);
  await p.evaluate((id) => localStorage.setItem('braise-syn-draft:' + id, JSON.stringify({ format: 'centrale', title: 'T', text: 'ancien texte', notes: {}, chrono: true, startedAt: Date.now() - 864e5 })), href.match(/d\/([^?]+)/)[1]);
  await p.goto(U + href); await p.waitForTimeout(600); ok(!(await p.locator('.timer').innerText()).includes('−'), 'ancien brouillon : pas de temps négatif'); await p.click('text=Ma synthèse'); ok(await p.inputValue('textarea') === 'ancien texte', 'et son texte est gardé');
  // --- brouillons de tournures
  await p.goto(U + '#/tournures/defi'); await p.waitForTimeout(900); await p.fill('textarea', 'My weekly draft about technology.'); await p.waitForTimeout(200);
  await p.goto(U + '#/tournures'); await p.waitForTimeout(500); await p.click('text=Tirage libre'); await p.waitForTimeout(600); await p.fill('textarea', 'A free draft.'); await p.waitForTimeout(200);
  const h1 = await p.locator('h1').innerText(); await p.reload(); await p.waitForTimeout(1200);
  ok(await p.inputValue('textarea') === 'A free draft.' && await p.locator('h1').innerText() === h1, 'tirage libre : même exercice et brouillon après rechargement');
  await p.goto(U + '#/tournures'); await p.waitForTimeout(500); ok(await p.locator('text=Brouillons à reprendre').count() === 1, 'brouillon proposé à l’accueil');
  await p.screenshot({ path: `${S}/shots18/v160-tourn.png` });
  await p.goto(U + '#/tournures/defi'); await p.waitForTimeout(600); ok(await p.inputValue('textarea') === 'My weekly draft about technology.', 'brouillon du défi intact');
  // --- événement répété
  const D = await p.evaluate(`${SE('store')}.then((m) => { const d = m.getState().today; m.saveEvent({ title: 'Tutorat test', date: d, start: '18:00', end: '19:00', kind: 'autre', repeat: { every: 7, vacations: true } }); return d; })`);
  await p.goto(U + '#/planning?d=' + D); await p.waitForTimeout(900);
  const open = async () => { await p.locator('text=Tutorat test').first().click(); await p.waitForTimeout(300); await p.click('.sheet button[aria-label="Supprimer"]'); await p.waitForTimeout(200); };
  const evt = () => p.evaluate(`${SE('store')}.then((m) => { const e = m.getState().kv.events.find((x) => x.title === 'Tutorat test'); return e ? (e.exdates || []).length : -1; })`);
  await open(); await p.screenshot({ path: `${S}/shots18/v160-evt.png` }); await p.click('.sheet button:has-text("Annuler")'); await p.waitForTimeout(200); ok(await evt() === 0, 'événement répété : Annuler ne supprime rien');
  await p.click('.sheet button[aria-label="Supprimer"]'); await p.click('.sheet button:has-text("Seulement le")'); await p.waitForTimeout(300); ok(await evt() === 1, 'un seul jour supprimé');
  await b.close(); console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
