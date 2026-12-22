// v1.57 : Tournures C1 (anglais) : défi de la semaine, repérage, Gemini, transformations, répertoire.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
const S = OUT;
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const MOD = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/${f}\\.js/.test(n)))`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
  await c.route(/gstatic|firebaseio|identitytoolkit|securetoken/, (r) => r.abort());
  let gemBody = null;
  await c.route(/generativelanguage/, (r) => {
    const req = r.request();
    if (req.method() === 'GET') return r.fulfill({ json: { models: [{ name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] }] } });
    gemBody = req.postData();
    const out = {
      bilan: 'Deux tournures bien placées, la troisième manque.',
      tournures: [
        { numero: 1, statut: 'correcte', extrait: 'x', correction: 'x', commentaire: 'Bien employée.' },
        { numero: 2, statut: 'maladroite', extrait: 'the phrase as written', correction: 'a smoother phrase', commentaire: 'Un peu lourd.' },
        { numero: 3, statut: 'absente', extrait: '', correction: 'A model sentence.', commentaire: 'Tu ne l’as pas employée.' },
      ],
      fautes: [{ extrait: 'peoples thinks', correction: 'people think', explication: 'People est déjà pluriel.' }],
      reecriture: 'A rewritten paragraph in fluent English.',
    };
    return r.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] } });
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  await p.goto(U + '#/outils?s=anglais'); await p.waitForTimeout(1200);
  const tile = p.locator('a.ol-tile[href="#/tournures"]');
  ok(await tile.count() === 1 && (await tile.locator('.ol-badge').innerText().catch(() => '')) === 'défi', 'Outils → Anglais : tuile « Tournures C1 » avec le badge « défi »');
  await tile.click(); await p.waitForTimeout(800);
  ok(await p.locator('.tn-item').count() === 23, `répertoire : 23 tournures (${await p.locator('.tn-item').count()})`);
  ok(await p.locator('.tn-week .tn-chip').count() === 3, 'défi de la semaine : trois tournures imposées');
  const T = `${MOD('data\\/tournures')}`;
  const names = await p.locator('.tn-week .tn-chip').allInnerTexts();
  const week = await p.evaluate(`${T}.then((m) => { const n = ${JSON.stringify(names)}.map((x) => x.replace(/^\\d\\s*/, '').trim()); return n.map((x) => m.TOURNURES.find((t) => t.name === x)); })`);
  ok(week.every(Boolean) && new Set(week.map((t) => t.fam)).size === 3, `trois familles différentes (${week.map((t) => t && t.id).join(', ')})`);
  await p.screenshot({ path: S + '/tournures-accueil.png' });

  // répertoire : fiche, cartes
  await p.click('.tn-item:has-text("Inversion après un adverbe négatif") summary'); await p.waitForTimeout(200);
  ok(await p.locator('.tn-item[open] .tn-ex').count() === 2 && await p.locator('.tn-item[open] .tn-trap').count() === 1, 'fiche : deux exemples et le piège');
  await p.click('.tn-item[open] button:has-text("En cartes")'); await p.waitForTimeout(300);
  const voc = await p.evaluate(`${MOD('lib\\/store')}.then((m) => m.getState().kv.userCards.filter((c) => c.kind === 'vocab' && c.theme === 'Tournures C1').map((c) => c.en))`);
  ok(voc.length === 2 && voc[0].startsWith('Rarely has'), 'exemples ajoutés aux cartes (recto français)');

  // ---- défi : paragraphe avec deux tournures sur trois
  await p.click('.tn-week a:has-text("Écrire mon paragraphe")'); await p.waitForTimeout(500);
  ok(await p.locator('.tn-req').count() === 3 && await p.locator('.tn-req.ok').count() === 0, 'écriture : trois tournures à placer, aucune cochée');
  const para = `In my view, this question deserves a careful answer. ${week[0].ex[0][0]} Many peoples thinks the opposite, and their arguments are worth hearing. ${week[1].ex[1][0]} Yet the situation keeps changing quickly, so we should stay humble about predictions and look at the evidence before deciding anything at all.`;
  await p.fill('.tn-text', para); await p.waitForTimeout(200);
  ok(await p.locator('.tn-req.ok').count() === 2, `repérage en direct pendant l’écriture (${await p.locator('.tn-req.ok').count()}/3)`);
  // brouillon gardé
  await p.goto(U + '#/tournures'); await p.waitForTimeout(300);
  await p.goto(U + '#/tournures/defi'); await p.waitForTimeout(500);
  ok((await p.inputValue('.tn-text')) === para, 'brouillon retrouvé en revenant');
  await p.click('button:has-text("Vérifier mes tournures")'); await p.waitForTimeout(500);
  ok((await p.locator('.ec-score-n').innerText()).replace(/\s/g, '') === '2/3', 'vérification : 2/3');
  ok(await p.locator('.tn-res.ok').count() === 2 && await p.locator('.tn-quote').count() === 2, 'les phrases repérées sont citées');
  ok(await p.locator('.tn-mine .tn-mark').count() === 2, 'paragraphe : les deux phrases surlignées');
  await p.click('.tn-res:not(.ok) button:has-text("Je l’ai bien employée")'); await p.waitForTimeout(200);
  ok((await p.locator('.ec-score-n').innerText()).replace(/\s/g, '') === '3/3' && await p.locator('.lt-pill:has-text("cochée à la main")').count() === 1, 'correction à la main : 3/3');
  await p.click('.tn-res button:has-text("Finalement non") >> nth=2'); await p.waitForTimeout(200);
  const saved = await p.evaluate(`${MOD('lib\\/store')}.then((m) => m.getState().kv.tournures)`);
  const wk = await p.evaluate(`${MOD('lib\\/tournures')}.then((m) => m.weekId())`);
  ok(saved.length === 1 && saved[0].mode === 'defi' && saved[0].week === wk && Object.values(saved[0].found).filter(Boolean).length === 2 && /peoples/.test(saved[0].text), 'défi enregistré pour la semaine');
  ok(await p.evaluate(() => localStorage.getItem('braise-tournures-draft')) === null, 'brouillon effacé après vérification');
  await p.screenshot({ path: S + '/tournures-verif.png', fullPage: true });

  // ---- Gemini
  await p.evaluate(() => localStorage.setItem('braise-gemini-key', 'test-key'));
  await p.goto(U + '#/'); await p.waitForTimeout(200);
  await p.goto(U + `#/tournures/voir/${saved[0].id}`); await p.waitForTimeout(600);
  await p.click('button:has-text("Corriger avec Gemini")'); await p.waitForTimeout(800);
  ok(gemBody && gemBody.includes(week[0].name) && gemBody.includes('peoples thinks'), 'Gemini reçoit les tournures et le paragraphe');
  ok(await p.locator('.tn-res .lt-pill:has-text("correcte")').count() === 1 && await p.locator('.tn-res .lt-pill:has-text("maladroite")').count() === 1 && await p.locator('.tn-res .lt-pill:has-text("absente")').count() === 1, 'verdict de Gemini pour chaque tournure');
  ok(await p.locator('.ec-faute:has-text("people think")').count() === 1, 'autres fautes relevées');
  await p.click('.ec-faute:has-text("people think") button:has-text("+ carnet")'); await p.waitForTimeout(200);
  const mk = await p.evaluate(`${MOD('lib\\/store')}.then((m) => m.getState().kv.mistakes.filter((x) => x.subjectId === 'anglais').map((x) => x.text))`);
  ok(mk.length === 1 && /people think/.test(mk[0]), 'faute envoyée au carnet d’erreurs');
  await p.click('.tn-rewrite summary'); await p.waitForTimeout(100);
  ok(/rewritten paragraph/.test(await p.locator('.tn-rewrite').innerText()), 'version réécrite');
  // maladroite compte, absente non
  await p.goto(U + '#/tournures'); await p.waitForTimeout(500);
  ok(/Fait/.test(await p.locator('.tn-week').innerText()) && await p.locator('.tn-week .tn-chip.ok').count() === 2, 'accueil : défi fait, deux tournures cochées');
  ok(await p.locator('.tn-dots i.on').count() === 2, 'maîtrise : un point pour chaque tournure bien employée');
  ok(await p.locator('.tn-hist a').count() === 1, 'historique des paragraphes');
  await p.goto(U + '#/outils?s=anglais'); await p.waitForTimeout(500);
  ok(await p.locator('a.ol-tile[href="#/tournures"] .ol-badge').count() === 0, 'Outils : plus de badge une fois le défi fait');

  // ---- transformations ciblées
  await p.goto(U + '#/tournures/transfo/neg-inv'); await p.waitForTimeout(500);
  ok(/1 \/ 2/.test(await p.locator('.tn-page .card').first().innerText()) && /Mot imposé : (Seldom|Little)/.test(await p.locator('.tn-key').innerText()), 'transformations ciblées : 2 phrases, mot imposé affiché');
  const src1 = await p.locator('.tn-src').innerText();
  const ans = await p.evaluate(`${T}.then((m) => m.TOURNURE_BY_ID['neg-inv'].tr.find((x) => x.s === ${JSON.stringify(src1)}).a[0])`);
  await p.fill('.tn-answer', ans.toUpperCase().replace(/\./, '').replace('HAVE', "HAVE")); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  ok(await p.locator('.tn-ok:has-text("Exact")').count() === 1, 'bonne réponse (majuscules et ponctuation ignorées)');
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  ok(/2 \/ 2/.test(await p.locator('.tn-page .card').first().innerText()), 'Entrée : phrase suivante');
  await p.click('button:has-text("Indice")');
  ok(/Inversion après un adverbe négatif/.test(await p.locator('.tn-page .card').first().innerText()), 'indice : la tournure attendue');
  await p.fill('.tn-answer', 'We have rarely seen that.'); await p.click('button:has-text("Vérifier")'); await p.waitForTimeout(200);
  ok(await p.locator('.ec-diff-line .miss').count() > 0 && /Réponse modèle/.test(await p.locator('.tn-check').innerText()), 'mauvaise réponse : diff mot à mot et réponse modèle');
  await p.screenshot({ path: S + '/tournures-transfo.png' });
  await p.click('button:has-text("Voir le bilan")'); await p.waitForTimeout(300);
  ok((await p.locator('.ec-score-n').innerText()).replace(/\s/g, '') === '1/2' && /Inversion après un adverbe négatif/.test(await p.locator('.tn-page').innerText()), 'bilan 1/2, tournure à revoir');
  const tr = await p.evaluate(`${MOD('lib\\/store')}.then((m) => m.getState().kv.tournures.filter((x) => x.mode === 'transfo'))`);
  ok(tr.length === 1 && tr[0].res.length === 2 && tr[0].res.filter((r) => r.ok).length === 1, 'série enregistrée');
  await p.click('button:has-text("Nouvelle série")'); await p.waitForTimeout(300);
  ok(/1 \/ 2/.test(await p.locator('.tn-page .card').first().innerText()) && (await p.inputValue('.tn-answer')) === '', 'nouvelle série');
  // série générale
  await p.goto(U + '#/tournures/transfo'); await p.waitForTimeout(400);
  ok(/1 \/ 10/.test(await p.locator('.tn-page .card').first().innerText()), 'série générale : 10 phrases');

  // ---- tirage libre
  await p.goto(U + '#/tournures/libre/let-alone'); await p.waitForTimeout(500);
  ok(await p.locator('.tn-req').count() === 3 && /Let alone/.test(await p.locator('.tn-reqs').innerText()), 'tirage libre à partir d’une tournure choisie');
  const before = await p.locator('h1.tn-h1').innerText();
  await p.click('button:has-text("Autre sujet")'); await p.waitForTimeout(200);
  ok((await p.locator('h1.tn-h1').innerText()) !== before && /Let alone/.test(await p.locator('.tn-reqs').innerText()), 'autre sujet, mêmes tournures');

  // ---- ordinateur
  const d = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await d.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
  await d.route(/gstatic|firebaseio|identitytoolkit|securetoken|generativelanguage/, (r) => r.abort());
  const q = await d.newPage();
  q.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  await q.goto(U + '#/tournures/defi'); await q.waitForTimeout(1200);
  await q.fill('.tn-text', para.replace('Many peoples thinks', 'Many people think')); await q.waitForTimeout(200);
  await q.screenshot({ path: S + '/tournures-pc.png' });
  ok(await q.locator('.tn-req.ok').count() === 2, 'ordinateur : écriture et repérage');

  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK');
  process.exit(fails ? 1 : 0);
})();
