// v1.45 : écrit de français-philo : programme, fiches, sujets, exercices, citations, Gemini.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
const D = OUT + '/shots70/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const SE = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/${f.replace(/\//g, '\\/')}\\.js/.test(n)))`;
const AI = { note20: 12.5, bilan: 'Bonne analyse, mais Woolf est oubliée.', pointsForts: ['Sujet bien cité'], remarques: [{ extrait: 'De tout temps', probleme: 'Accroche trop générale', conseil: 'Pars d’un épisode précis.' }], exemple: 'La création échappe-t-elle à celui qui crée ?' };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
  await c.route(/gstatic|firebaseio|identitytoolkit|securetoken|firestore\.googleapis|www\.google\.com/, (r) => r.abort());
  let aiBody = '';
  await c.route(/generativelanguage\.googleapis\.com/, async (r) => {
    const u = r.request().url();
    if (/\/models\?/.test(u)) return r.fulfill({ json: { models: [{ name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] }] } });
    aiBody = r.request().postData() || '';
    return r.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify(AI) }] } }] } });
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
  require('../lib/ask.cjs').accept(p);
  await p.goto(U); await p.waitForTimeout(800);

  // 1. entrée depuis la colle de français
  await p.goto(U + '#/outils?s=francais'); await p.waitForTimeout(1200);
  ok(await p.locator('a.ph-entry').count() === 1, 'carte Dissertation dans les outils de français');
  await p.locator('a.ph-entry').click(); await p.waitForTimeout(900);
  ok(/#\/philo$/.test(p.url()), 'ouvre #/philo');
  let t = await p.locator('.app').innerText();
  ok(/arcanes de la création/i.test(t) && /Platon/.test(t) && /Zola/.test(t) && /Woolf/.test(t), 'thème Arcanes + 3 œuvres');
  ok(await p.locator('a.list-item[href^="#/philo/s/"]').count() === 8, '8 sujets Arcanes');
  await p.screenshot({ path: D + 'hub.png', fullPage: true });
  await p.getByRole('button', { name: /Expériences de la nature/ }).click(); await p.waitForTimeout(400);
  t = await p.locator('.app').innerText();
  ok(/Canguilhem/.test(t) && /Verne/.test(t) && /Haushofer/.test(t) && await p.locator('a.list-item[href^="#/philo/s/"]').count() === 4, 'thème Nature');
  await p.getByRole('button', { name: /arcanes/i }).click(); await p.waitForTimeout(300);
  await p.getByText('Méthode & épreuves').click(); await p.waitForTimeout(300);
  t = await p.locator('.sheet').innerText();
  ok(/Mines-Ponts/.test(t) && /3 h/.test(t) && /100 mots/.test(t) && /200 mots/.test(t), 'épreuves des concours');
  await p.locator('.sheet .btn.block').click(); await p.waitForTimeout(200);
  await p.getByText('Les notions du thème').click(); await p.waitForTimeout(300);
  ok(/Mimèsis/.test(await p.locator('.sheet').innerText()), 'notions');
  await p.locator('.sheet .btn.block').click(); await p.waitForTimeout(200);

  // 2. fiche d'œuvre + citation
  await p.goto(U + '#/philo/o/zola'); await p.waitForTimeout(700);
  t = await p.locator('.app').innerText();
  ok(/Claude Lantier/.test(t) && /Folio classique/.test(t) && /Axes pour la dissertation/i.test(t), 'fiche Zola');
  await p.screenshot({ path: D + 'oeuvre.png', fullPage: true });
  await p.getByRole('button', { name: /Ajouter une citation : Le Salon des Refusés/ }).click(); await p.waitForTimeout(300);
  await p.locator('.sheet textarea').first().fill('Une phrase relevée dans mon édition pour tester le carnet');
  await p.locator('.sheet input.field').nth(1).fill('123');
  await p.locator('.sheet textarea').nth(1).fill('le public qui rit');
  await p.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(500);
  ok(/1 citation/.test(await p.locator('.app').innerText()) || await p.locator('.chip.done').count() > 0, 'citation ajoutée');
  await p.goto(U + '#/philo/cit'); await p.waitForTimeout(600);
  t = await p.locator('.app').innerText();
  ok(/Une phrase relevée/.test(t) && /p\. 123/.test(t) && /Le Salon des Refusés/.test(t), 'carnet de citations');
  ok(/Réviser \(1\)/.test(t), '1 citation à réviser');
  await p.goto(U + '#/philo/rev'); await p.waitForTimeout(600);
  ok(await p.locator('.ph-hole').count() >= 1, 'citation à trous');
  await p.screenshot({ path: D + 'revision.png', fullPage: true });
  await p.getByRole('button', { name: 'Voir la citation' }).click(); await p.waitForTimeout(200);
  await p.getByRole('button', { name: 'Je la savais' }).click(); await p.waitForTimeout(400);
  ok(/Révision terminée/.test(await p.locator('.app').innerText()) && /1\/1/.test(await p.locator('.app').innerText()), 'révision terminée');
  const cit = await p.evaluate(`(async () => { const db = await ${SE('lib/db')}; return db.db.get('kv', 'citations'); })()`);
  ok(cit.length === 1 && cit[0].reps === 1 && cit[0].due > Date.now() + 86400000, 'citation reprogrammée dans plusieurs jours');

  // 3. sujet : corrigé
  await p.goto(U + '#/philo/s/c1'); await p.waitForTimeout(600);
  await p.getByText('Voir l’analyse, la problématique et le plan').click(); await p.waitForTimeout(300);
  t = await p.locator('.app').innerText();
  ok(/Une problématique possible/i.test(t) && /Un plan possible/i.test(t) && /I\. La création échappe/.test(t), 'corrigé : problématique + plan');

  // 4. introduction chronométrée
  await p.getByRole('button', { name: /Introduction/ }).click(); await p.waitForTimeout(400);
  ok(await p.locator('.timer').count() === 1 && /30:00|29:5/.test(await p.locator('.timer').innerText()), 'chrono 30 min');
  const intro = 'Dans l’Ion, le rhapsode avoue qu’il ne sait pas d’où lui vient son talent. « Le créateur ne sait pas ce qu’il fait » : le créateur serait étranger à son acte. Créer, c’est faire exister du nouveau ; ne pas savoir, c’est ignorer la méthode ou l’origine. La création échappe-t-elle à celui qui crée ? Nous verrons d’abord avec Platon, Zola et Woolf que la création échappe au créateur, ensuite qu’elle exige un savoir, enfin que le créateur apprend en créant.';
  await p.locator('textarea.ph-ta').fill(intro);
  await p.waitForTimeout(600);
  ok(/\d+ mots/.test(await p.locator('.app').innerText()), 'compteur de mots');
  // brouillon gardé
  await p.reload(); await p.waitForTimeout(900);
  await p.getByRole('button', { name: /Introduction/ }).click(); await p.waitForTimeout(400);
  ok((await p.locator('textarea.ph-ta').inputValue()).startsWith('Dans l’Ion'), 'brouillon gardé après rechargement');
  await p.getByRole('button', { name: /J’ai fini/ }).click(); await p.waitForTimeout(700);
  t = await p.locator('.app').innerText();
  ok(/Grille de l’introduction/i.test(t), 'grille affichée');
  const checks = await p.locator('.ph-check input').evaluateAll((els) => els.map((e) => e.checked));
  ok(checks.length === 6 && checks.every(Boolean), 'repérage automatique : ' + JSON.stringify(checks));
  await p.screenshot({ path: D + 'intro.png', fullPage: true });
  ok(/Ajoute ta clé Gemini/.test(t), 'sans clé : lien vers la clé');

  // 5. Gemini
  await p.evaluate(() => localStorage.setItem('braise-gemini-key', 'AIzaTEST'));
  await p.goto(U + '#/philo'); await p.waitForTimeout(400);
  await p.goto(U + '#/philo/s/c1'); await p.waitForTimeout(700);
  await p.locator('.ph-head').first().click(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: /Correction par Gemini/ }).click();
  await p.getByText('Correction Gemini').waitFor({ timeout: 10000 });
  t = await p.locator('.app').innerText();
  ok(/12,5\/20/.test(t) && /Accroche trop générale/.test(t) && /Woolf est oubliée/.test(t), 'correction Gemini affichée');
  ok(/<copie>/.test(aiBody) && /Les arcanes de la création/.test(aiBody) && /Dans l’Ion|Dans l\\u2019Ion/.test(aiBody), 'prompt : sujet, thème, copie');
  await p.screenshot({ path: D + 'gemini.png', fullPage: true });
  const att = await p.evaluate(`(async () => { const db = await ${SE('lib/db')}; return db.db.get('kv', 'philo'); })()`);
  ok(att.length === 1 && att[0].note20 === 12.5 && att[0].kind === 'intro', 'essai enregistré (kv philo)');
  await p.goto(U + '#/philo'); await p.waitForTimeout(500);
  ok(/12,5\/20/.test(await p.locator('.app').innerText()), 'moyenne affichée sur l’accueil');

  // 6. plan détaillé sans chrono
  await p.goto(U + '#/philo/s/n1'); await p.waitForTimeout(600);
  await p.getByRole('button', { name: /Plan détaillé/ }).click(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Couper le chrono' }).click();
  ok(/Sans chrono/.test(await p.locator('.app').innerText()), 'chrono coupé');
  await p.locator('textarea.ph-ta').fill('I. Connaître pour maîtriser\nII. La nature échappe\nIII. Vivre avec');
  await p.getByRole('button', { name: /J’ai fini/ }).click(); await p.waitForTimeout(600);
  ok(/Plan détaillé ·/.test(await p.locator('.app').innerText()), 'essai de plan listé');

  // 7. recherche
  await p.goto(U + '#/'); await p.waitForTimeout(600);
  await p.keyboard.press('Control+k'); await p.waitForTimeout(400);
  await p.keyboard.type('dissertation'); await p.waitForTimeout(500);
  ok(/Dissertation de français-philo/.test(await p.locator('.sr-box').innerText()), 'recherche : dissertation');
  await p.keyboard.press('Escape');
  ok(await p.evaluate(`${SE('lib/sync')}.then((m) => ['philo', 'citations'].every((k) => m.LIST_KEYS.includes(k)) && m.mergeKv({ citations: [{ id: 'a', updatedAt: 1 }] }, { citations: [{ id: 'a', updatedAt: 2, x: 1 }] }).citations[0].x === 1)`), 'synchro : philo + citations');

  await p.setViewportSize({ width: 1280, height: 860 });
  await p.goto(U + '#/philo/o/woolf'); await p.waitForTimeout(800);
  await p.screenshot({ path: D + 'desktop.png' });
  console.log(fails ? `ÉCHECS : ${fails}` : 'TOUT OK');
  await b.close();
})();
