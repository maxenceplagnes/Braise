// Cartes à volonté : continuer après les cartes du jour, compteur de cartes sues, tous les paquets.
const { chromium } = require('playwright'); const path = require('path'); const OUT = require('./out.cjs');
const U = process.env.U || 'http://localhost:5173/';
let fails = 0; const ok = (c, m, x = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m} ${c ? '' : x}`); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app', 'braise-tour-invite']) localStorage.setItem(k, '1'); localStorage.setItem('braise-nouveautes', '9.0'); });
  await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/, (r) => r.abort());
  const p = await c.newPage(); let SU = ''; p.setDefaultTimeout(10000);
  p.on('request', (r) => { if (/\/src\/lib\/store\.js/.test(r.url())) SU = r.url(); });
  p.on('pageerror', (e) => { fails++; console.log('PAGEERROR', e.message); });
  const st = (f, a) => p.evaluate(`import('${SU}').then((m) => (${f})(m, ${JSON.stringify(a ?? null)}))`);
  const go = async (h, sel) => { await p.goto(U + '#/' + h); await p.locator(sel).first().waitFor(); await p.waitForTimeout(250); };
  const shot = (n) => p.screenshot({ path: path.join(OUT, `volonte-${n}.png`) });
  // répond « Bien » (ou autre) à n cartes ; s'arrête si la séance est finie
  const answer = async (n, label = 'Bien') => { let k = 0; for (; k < n; k++) { const t = p.getByRole('button', { name: 'Afficher la réponse' }); if (!await t.count()) break; await t.click(); await p.waitForTimeout(420); await p.locator('.rate', { hasText: label }).click(); await p.waitForTimeout(130); } return k; };

  await p.goto(U); await p.locator('.app > .nav').waitFor(); await p.waitForTimeout(500);
  await st('(m) => m.setVocabList("environment", true)');
  // --- grammaire : les 10 du jour
  await go('review/anglais?sub=grammar', '.flash'); const n1 = await answer(30); ok(n1 === 10, 'les 10 cartes recommandées', n1);
  ok(await p.locator('.free-btn').count() === 3, 'fin de séance : trois façons de continuer'); await shot('1-fin');
  await go('deck/anglais?tab=grammar', '.free-pick'); let t = await p.locator('.main').innerText();
  ok(/10 sues/.test(t), 'dix bonnes réponses : 10 sues', t.slice(0, 200)); ok(/Recommandées du jour faites/.test(t) && !/À jour/.test(t), 'plus d’impasse « À jour »'); await shot('2-paquet');
  // --- à volonté : nouvelles, au-delà de dix
  await p.locator('.free-btn', { hasText: 'Nouvelles' }).click(); await p.locator('.flash').waitFor();
  ok(/À volonté/.test(await p.locator('.session-top').innerText()), 'révision à volonté');
  const n2 = await answer(13); ok(n2 === 13 && /13 faites/.test(await p.locator('.session-top').innerText()), 'treize de suite, sans limite', n2); await shot('3-volonte');
  ok(await st('(m) => m.deckStats("anglais", null, { sub: "grammar" }).known') === 23, 'toutes nouvelles : 23 sues');
  await p.getByRole('button', { name: 'Arrêter' }).click(); await p.getByText('Bien joué').waitFor(); await p.waitForTimeout(1500); ok(/13/.test(await p.locator('.end-stats').innerText()), 'on s’arrête quand on veut, avec le bilan', await p.locator('.end-stats').innerText());
  // --- déjà vues : jamais deux fois la même avant d'avoir fait le tour, échéances intactes
  const due0 = await st('(m) => JSON.stringify([...m.getState().cardSrs].map(([k, v]) => [k, v.due]))');
  await p.locator('.free-btn', { hasText: 'Déjà vues' }).click(); await p.locator('.flash').waitFor();
  const n3 = await answer(40); ok(n3 === 23, 'déjà vues : chacune une fois, puis c’est fini', n3);
  ok(await st('(m) => JSON.stringify([...m.getState().cardSrs].map(([k, v]) => [k, v.due]))') === due0, 'revues le soir même : leurs échéances ne bougent pas');
  // « À revoir » revient dans la séance
  await p.locator('.free-btn', { hasText: 'Déjà vues' }).click(); await p.locator('.flash').waitFor(); await answer(1, 'À revoir'); const n4 = await answer(40); ok(n4 === 23, 'une carte ratée revient avant la fin', n4);
  // --- vocabulaire : les deux sens s'enchaînent
  await go('deck/anglais', '.free-pick'); await shot('4-vocabulaire');
  await p.locator('.free-btn', { hasText: 'Nouvelles' }).click(); await p.locator('.flash').waitFor(); const n5 = await answer(24); ok(n5 === 24, 'vocabulaire : 24 cartes nouvelles', n5);
  ok(await st('(m) => { const w = {}; for (const k of m.getState().cardSrs.keys()) { const i = k.lastIndexOf(":"), d = k.slice(i + 1); if (d === "ef" || d === "fe") (w[k.slice(0, i)] ||= []).push(d); } return Object.values(w).filter((x) => x.length === 2).length; }') >= 8, 'chaque mot revient dans l’autre sens');
  await go('deck/anglais', '.free-pick'); ok(/[1-9]\d* sus/.test(await p.locator('.main').innerText()), 'les listes comptent les mots sus');
  // --- autres paquets
  await st('(m) => { for (let i = 0; i < 14; i++) m.saveUserCard({ subjectId: "maths", front: "Question " + i, back: "Réponse " + i }); }');
  await go('review/maths', '.flash'); ok(await answer(30) === 10, 'maths : 10 recommandées');
  await go('deck/maths', '.free-pick'); ok(/10 sues/.test(await p.locator('.main').innerText()) && await p.locator('.btn.primary', { hasText: 'Réviser' }).count() === 0, 'maths : 10 sues, choix à volonté'); await shot('5-maths');
  await go('outils?s=maths', '.deck'); await p.getByRole('link', { name: 'En faire plus' }).first().click(); await p.locator('.flash').waitFor(); ok(await answer(30) === 14, 'maths : « En faire plus » donne tout le paquet, mélangé');
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'TOUT OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 700)); process.exit(1); });
