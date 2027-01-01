// Culture générale : apprendre une œuvre, la retrouver, se tester dessus, raconter, problématiques.
const { chromium } = require('playwright'); const path = require('path'); const OUT = require('./out.cjs');
const U = process.env.U || 'http://localhost:5173/';
let fails = 0; const ok = (c, m, x = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m} ${c ? '' : x}`); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await c.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app', 'braise-tour-invite']) localStorage.setItem(k, '1'); localStorage.setItem('braise-nouveautes', '9.0'); });
  await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/, (r) => r.abort());
  const p = await c.newPage(); let SU = ''; p.setDefaultTimeout(10000);
  p.on('request', (r) => { if (/\/src\/lib\/store\.js/.test(r.url())) SU = r.url(); });
  p.on('pageerror', (e) => { fails++; console.log('PAGEERROR', e.message); });
  const st = (f, a) => p.evaluate(`import('${SU}').then((m) => (${f})(m, ${JSON.stringify(a ?? null)}))`);
  const shot = async (n) => { await p.waitForTimeout(350); await p.screenshot({ path: path.join(OUT, `culture-${n}.png`) }); };
  const large = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await p.goto(U + '#/outils?s=francais'); await p.locator('a.ol-tile[href="#/culture"]').click();
  await p.getByText('0 / 210 œuvres apprises').waitFor(); ok(true, 'Outils → Français → Culture générale : 210 œuvres'); await shot('apprendre');
  ok(await p.locator('.cu-theme').count() === 12, 'douze thèmes');
  // rien d'appris : le test l'explique
  await p.locator('.cu-tabs a', { hasText: 'Se tester' }).click(); await p.getByText('Apprends d’abord une œuvre').waitFor(); ok(true, 'partie « Se tester » vide au début, avec un lien'); await p.locator('.cu-tabs a', { hasText: 'Apprendre' }).click();
  // thème, fiche, retour au même endroit
  await p.locator('.cu-th', { hasText: 'Liberté, pouvoir' }).click(); await p.locator('.cu-row', { hasText: 'Antigone' }).click();
  await p.getByRole('heading', { name: 'À dire en colle' }).waitFor(); ok((await p.locator('.cu-sheet').innerText()).includes('Polynice'), 'fiche détaillée d’Antigone'); await shot('fiche'); ok(await large() <= 0, 'fiche : rien ne dépasse', await large());
  await p.getByRole('button', { name: 'J’ai appris cette œuvre' }).click(); await p.getByText('Œuvre apprise').waitFor(); await p.locator('.cu-done').scrollIntoViewIfNeeded(); await shot('apprise');
  await p.locator('.page-head .back, .page-head a').first().click(); await p.getByText('1 / 210 œuvres apprises').waitFor(); ok(await p.locator('.cu-row', { hasText: 'Antigone' }).locator('.cu-ic.ok').count() === 1, 'retour : le thème est resté ouvert, l’œuvre est cochée');
  // recherche, filtres
  await p.fill('.cu-page input[type=search]', 'camus'); await p.waitForTimeout(150); ok(await p.locator('.cu-row').count() === 5, 'recherche « camus » : cinq œuvres, dont une secondaire', await p.locator('.cu-row').count()); await p.fill('.cu-page input[type=search]', '');
  await p.getByRole('button', { name: 'Art et musique' }).click(); await p.waitForTimeout(150); const art = await p.locator('.cu-row').count(); ok(art >= 18, 'filtre « Art et musique »', art); await p.getByRole('button', { name: 'Tous les genres' }).click();
  await p.getByRole('button', { name: 'Apprises', exact: true }).click(); await p.waitForTimeout(150); ok(await p.locator('.cu-row').count() === 1, 'filtre « Apprises »'); await p.getByRole('button', { name: 'Toutes', exact: true }).click();
  // test sur une seule œuvre
  const Q = await p.evaluate(`import('${U}src/data/cultureQuiz.js').then((m) => m.CULTURE_QUIZ)`); const W = await p.evaluate(`import('${U}src/screens/Culture.jsx').then((m) => m.WORKS)`);
  const answer = async (right) => {
    await p.locator('.cu-opt:not(:disabled)').first().waitFor();
    const q = await p.locator('.cu-q h2').innerText(), text = (await p.locator('.cu-q blockquote').allInnerTexts()).join(''), opts = await p.locator('.cu-opt').allInnerTexts();
    // la bonne réponse, retrouvée comme le ferait l'élève : dans les données
    let good = Object.values(Q).flat().find((x) => x[0] === q && opts.includes(x[1]))?.[1];
    if (!good) { const w = W.find((x) => q.includes(x.t)); good = w && opts.find((o) => o === w.a.replace(/\s*\(.*$/, '') || o === w.u || o === 'Ve siècle av. J.-C.'); }
    const k = good ? (right ? opts.indexOf(good) : opts.findIndex((o) => o !== good)) : 0;
    await p.locator('.cu-opt').nth(k).click(); await p.locator('.cu-fb').waitFor(); return { q, text, good: !(await p.locator('.cu-fb').getAttribute('class')).includes('bad') };
  };
  await p.goto(U + '#/culture/quiz/antigone'); const seen = []; let first = null;
  for (let i = 0; i < 12 && await p.locator('.cu-end').count() === 0; i++) { const r = await answer(i > 0); seen.push(r); if (i === 0) { first = r; await shot('question'); } await p.locator('.cu-fb .btn.primary').click(); await p.waitForTimeout(120); }
  const asked = new Set(seen.map((x) => x.q + x.text)).size, miss = seen.length - asked;
  ok(await p.locator('.cu-end').count() === 1 && asked === 5 && seen.slice(1).every((x) => x.good), `test sur Antigone : ${asked} questions différentes, puis le résultat`, JSON.stringify(seen)); ok(seen.some((x) => !x.good) ? miss >= 1 : true, 'une question ratée est reposée à la fin', `${miss}`); await shot('resultat');
  let me = await st('(m) => m.getState().kv.culture[0]'); ok(me.n === asked && me.id === 'antigone', 'suivi : seules les premières réponses comptent', JSON.stringify(me)); ok(first.good || me.ivl === 1, 'après une erreur : elle revient le lendemain', JSON.stringify(me));
  // plusieurs œuvres : dix questions, choix du thème
  await st('(m) => { for (const id of ["1984", "guernica", "matrix", "tartuffe", "cri", "peste", "germinal"]) m.setCultureLearned(id, true); }');
  await p.goto(U + '#/culture/test'); await p.getByText('Lancer le test').waitFor(); await shot('tester'); ok(Number(await p.locator('.cu-count').innerText()) >= 7, 'pastille : œuvres à revoir');
  await p.getByText('Lancer le test').click(); await p.locator('.cu-opt').first().waitFor(); ok((await p.locator('.cu-page').innerText()).includes('Question 1 sur 10'), 'test : dix questions');
  await p.keyboard.press('1'); await p.locator('.cu-fb').waitFor(); await p.locator('.cu-fb summary').click(); ok(await p.locator('.cu-fb .cu-sec').count() >= 4, 'au clavier ; la fiche se relit sans quitter le test'); await p.locator('.cu-fb .btn.primary').click(); ok((await p.locator('.cu-page').innerText()).includes('Question 2 sur 10'), 'question suivante');
  // raconter
  await p.goto(U + '#/culture/raconter/1984'); await p.getByRole('button', { name: 'Je commence' }).click(); await p.waitForTimeout(1200); await shot('raconter'); await p.getByRole('button', { name: /J’ai fini/ }).click(); await p.getByRole('heading', { name: 'À dire en colle' }).waitFor(); await p.getByRole('button', { name: 'Oui, bien racontée' }).click();
  me = await st('(m) => m.getState().kv.culture.find((x) => x.id === "1984")'); ok(me.ok >= 1 && me.ivl >= 1, 'raconter une œuvre compte comme une révision', JSON.stringify(me));
  // problématiques
  await p.goto(U + '#/culture/pb'); await p.getByRole('button', { name: 'Voir des œuvres possibles' }).click(); ok(await p.locator('.cu-row').count() >= 2, 'problématique : des œuvres à citer'); await shot('references');
  // oublier une œuvre
  await p.goto(U + '#/culture/o/antigone'); await p.getByRole('button', { name: 'Je ne la sais plus' }).click(); await p.getByRole('button', { name: 'J’ai appris cette œuvre' }).waitFor(); await p.reload(); await p.getByRole('button', { name: 'J’ai appris cette œuvre' }).waitFor(); ok(await st('(m) => m.getState().kv.culture.filter((x) => !x.deleted).length') === 7, 'œuvre retirée, le reste est gardé après rechargement');
  // carte des thèmes : thème → sujet → œuvre → fiche, puis retour à la même branche
  await st('(m) => m.setCultureLearned("miserables", true)');
  await p.goto(U + '#/culture'); await p.locator('.cu-tabs a', { hasText: 'Carte' }).click(); await p.locator('[data-node="t:12"]').waitFor(); ok(await p.locator('.mm-node.head').count() === 12, 'carte : douze thèmes');
  const seen2 = async (id) => { await p.waitForTimeout(500); const r = await p.locator(`[data-node="${id}"]`).boundingBox(), c2 = await p.locator('.mm-canvas').boundingBox(); return !!r && r.x >= c2.x - 1 && r.x + r.width <= c2.x + c2.width + 1 && r.y >= c2.y - 1; };
  ok(await seen2('t:1') && await seen2('t:12'), 'les douze thèmes tiennent dans l’écran du téléphone');
  await p.locator('[data-node="t:5"]').click(); await p.locator('[data-node="s:liberte"]').waitFor(); ok(await seen2('s:dictature'), 'un thème ouvert montre ses sujets'); await p.locator('[data-node="s:liberte"]').click(); await p.locator('[data-node="liberte/antigone"]').waitFor();
  ok(await seen2('liberte/antigone') && (await p.locator('.cu-ask').innerText()).includes('Peut-on être libre'), 'un sujet ouvert : sa question et ses œuvres, entières à l’écran'); await shot('carte'); ok(await large() <= 0, 'carte : rien ne dépasse');
  const nW = await p.locator('.mm-node.work').count(); await p.locator('[data-node="liberte/+"]').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(200); ok(await p.locator('.mm-node.work').count() > nW, 'le reste des œuvres se déplie');
  await p.locator('[data-node="liberte/antigone"]').click(); await p.getByRole('heading', { name: 'Antigone', exact: true }).waitFor(); ok(/o\/antigone/.test(p.url()), 'toucher une œuvre ouvre sa fiche');
  await p.locator('.page-head a').first().click(); await p.locator('[data-node="liberte/antigone"]').waitFor(); ok(p.url().includes('#/culture/carte/liberte'), 'retour : la même branche');
  await p.locator('[data-node="liberte/antigone"]').click(); await p.locator('.cu-links a', { hasText: 'Justice et loi' }).click(); await p.locator('[data-node="justice/antigone"]').waitFor(); ok(await p.locator('[data-node="s:justice"][aria-expanded=true]').count() === 1, 'depuis la fiche : ses autres thèmes sur la carte');
  await p.getByRole('button', { name: 'Apprises', exact: true }).click(); await p.waitForTimeout(200); ok(await p.locator('[data-node="justice/miserables"]').count() === 1 && await p.locator('[data-node="justice/antigone"]').count() === 0, 'carte : seulement les œuvres apprises'); await p.getByRole('button', { name: 'Principales' }).click();
  await p.locator('.cu-map-bar select').selectOption('art'); await p.locator('[data-node="art/fontaine"]').waitFor(); ok(await seen2('art/fontaine'), 'la liste va droit à un thème');
  // les œuvres ajoutées ont une fiche aussi complète que celles du document
  await p.locator('[data-node="art/soleil-levant"]').click(); await p.getByRole('heading', { name: 'À dire en colle' }).waitFor(); const fo = await p.locator('.cu-sheet').innerText();
  ok(/Le contexte/.test(fo) && /En une phrase/.test(fo) && /Un détail à citer/.test(fo) && fo.split(/\s+/).length > 350, 'une œuvre de la carte ouvre une fiche complète', fo.split(/\s+/).length); ok(await large() <= 0, 'fiche longue : rien ne dépasse'); await shot('fiche-carte');
  // œuvres secondaires : à part, puis avec les autres quand les principales sont apprises
  await p.goto(U + '#/culture'); await p.locator('.cu-bonus').waitFor(); await p.locator('.cu-th', { hasText: 'Vérité, information' }).click(); ok(await p.locator('.cu-theme .cu-row', { hasText: 'Le Nom de la rose' }).count() === 0, 'secondaires : absentes des thèmes au début');
  await p.evaluate(`Promise.all([import('${SU}'), import('${U}src/data/cultureAll.js')]).then(([m, d]) => d.MAIN.forEach((w) => m.setCultureLearned(w.id, true)))`);
  await p.getByText('210 / 210 œuvres apprises').waitFor(); await p.waitForTimeout(200); ok(await p.locator('.cu-bonus').count() === 0 && await p.locator('.cu-theme .cu-row', { hasText: 'Le Nom de la rose' }).count() === 1, 'les 210 apprises : les secondaires arrivent dans les thèmes'); await shot('secondaires');
  const idea = await p.locator('.cu-idea, .cu-page .card').first().innerText(); ok(/À découvrir/i.test(idea) && idea.includes('0 / 90 secondaires'), 'et dans les idées du jour', idea);
  await p.goto(U + '#/colles?s=francais'); await p.locator('a[href="#/culture"]').first().waitFor(); ok(true, 'lien depuis Colle → Français');
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'TOUT OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 700)); process.exit(1); });
