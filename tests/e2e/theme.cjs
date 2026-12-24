// v1.43 : thème anglais (français → anglais) : textes, phrase par phrase, thème grammatical, texte libre, Gemini.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
const D = OUT + '/shots68/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const SE = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/${f.replace(/\//g, '\\/')}\\.js/.test(n)))`;
const AI = {
  fautes: [
    { phrase: 1, extrait: 'There are ten years', type: 'grammaire', correction: 'Ten years ago', explication: 'Il y a + durée = ago.' },
    { phrase: 2, extrait: 'since three years', type: 'grammaire', correction: 'since 2019', explication: 'Since + date.' },
    { phrase: 4, extrait: 'automobilists', type: 'barbarisme', correction: 'drivers', explication: 'Le mot n’existe pas.' },
  ],
  trouvailles: ['speak for themselves'],
  versionCorrigee: 'Ten years ago, few Parisians dared to cross the square by bike.',
  conseils: ['Relis les temps.', 'Évite les calques.'],
};
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
  await c.route(/gstatic|firebaseio|identitytoolkit|securetoken|firestore\.googleapis|www\.google\.com/, (r) => r.abort());
  let aiCalls = 0, aiBody = '';
  await c.route(/generativelanguage\.googleapis\.com/, async (r) => {
    const u = r.request().url();
    if (/\/models\?/.test(u)) return r.fulfill({ json: { models: [{ name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] }] } });
    aiCalls++; aiBody = r.request().postData() || '';
    return r.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify(AI) }] } }] } });
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
  await p.goto(U); await p.waitForTimeout(800);

  // 1. entrée depuis la colle d'anglais
  await p.goto(U + '#/outils?s=anglais'); await p.waitForTimeout(1200);
  ok(await p.locator('.th-entry').count() === 1, 'carte Thème dans les outils d’anglais');
  await p.locator('.th-entry').click(); await p.waitForTimeout(900);
  ok(/#\/theme$/.test(p.url()), 'ouvre #/theme');
  const hub = await p.locator('.app').innerText();
  ok(/Thème/.test(hub) && /noté sur 8/.test(hub) && /version/.test(hub), 'accueil : explication thème / version, note sur 8');
  ok(await p.locator('a.list-item[href^="#/theme/t/"]').count() === 10, '10 textes');
  await p.screenshot({ path: D + 'hub.png', fullPage: true });
  await p.getByText('Méthode & barème').click(); await p.waitForTimeout(400);
  const m = await p.locator('.sheet').innerText();
  ok(/Lis tout le texte/.test(m) && /Omission/.test(m) && /Calque/.test(m) && /sans dictionnaire/.test(m), 'méthode et barème');
  await p.getByText('J’ai compris').click(); await p.waitForTimeout(300);

  // 2. texte « vélo » comme au concours
  await p.goto(U + '#/theme/t/velo'); await p.waitForTimeout(900);
  ok(/Comme au concours/.test(await p.locator('.app').innerText()), 'choix du mode');
  await p.getByText('25 min').click();
  await p.getByText('Commencer').click(); await p.waitForTimeout(600);
  ok(/2[45]:\d\d/.test(await p.locator('.timer').innerText()), 'chrono 25 min');
  const mine = 'There are ten years, few parisians dared to cross the Place de la Concorde by bike. Today, cycle lanes have multiplied and the number of cyclists has more than doubled since three years. This revolution was not easy. The shopkeepers feared to lose their customers, the automobilists complained about endless traffic jams. Some of them still protest. But the figures speak for themselves: air pollution has fallen and serious accidents are less frequent than we feared. European cities now look at Paris with curiosity. One question remains: can cycling suit everyone? For elderly people, the car remains essential. If we want this transition to be fair, we will have to think of those it leaves behind.';
  await p.locator('textarea').fill(mine);
  // brouillon gardé après rechargement
  await p.reload(); await p.waitForTimeout(1200);
  ok((await p.locator('textarea').inputValue()).startsWith('There are ten years'), 'brouillon gardé après rechargement');
  await p.getByText('Terminer et corriger').click(); await p.waitForTimeout(900);
  const corr = await p.locator('.app').innerText();
  ok(/\/20/.test(corr) && /\/8/.test(corr), 'note sur 20 et sur 8');
  ok(/Since \+ durée/.test(corr), 'relecture : since + durée');
  ok(/majuscule/.test(corr), 'relecture : majuscule de nationalité');
  ok(await p.locator('mark.th-mark.err').count() >= 2, 'passages soulignés');
  ok(await p.locator(".th-st.bad").count() > 0 && await p.locator(".th-st.ok").count() > 0, 'pièges : réussis et manqués');
  ok(/« Il y a dix ans »/.test(corr) && /ten years ago/.test(corr), 'piège « il y a » expliqué');
  ok(/Référence :/.test(corr) && /Toi :/.test(corr), 'phrase par phrase : toi / référence (alignées)');
  const note1 = parseFloat((await p.locator('.th-note b').innerText()).replace(',', '.'));
  ok(note1 > 0 && note1 < 20, `note calculée (${note1})`);
  let kv = await p.evaluate(`${SE('lib/store')}.then((m) => m.getState().kv.themes)`);
  ok(kv.length === 1 && kv[0].textId === 'velo' && kv[0].note20 === note1 && kv[0].text.startsWith('There are'), 'tentative enregistrée');
  ok(await p.evaluate(`localStorage.getItem('braise-theme-draft:velo')`) === null, 'brouillon effacé');
  await p.screenshot({ path: D + 'correction.png', fullPage: true });
  // ajouter une faute à la main
  await p.locator('.th-row').first().locator('.th-add').click();
  await p.locator('.th-row').first().locator('select').selectOption('contresens');
  await p.locator('.th-row').first().locator('input').fill('test');
  await p.locator('.th-row').first().getByText('Ajouter').click(); await p.waitForTimeout(400);
  const note2 = parseFloat((await p.locator('.th-note b').innerText()).replace(',', '.'));
  ok(note2 < note1, `faute ajoutée : la note baisse (${note1} → ${note2})`);
  kv = await p.evaluate(`${SE('lib/store')}.then((m) => m.getState().kv.themes)`);
  ok(kv.length === 1 && kv[0].note20 === note2, 'tentative mise à jour (pas dupliquée)');
  ok(/Ajouter ma clé/.test(await p.locator('.app').innerText()), 'sans clé : lien vers la clé Gemini');
  // carnet d'erreurs + vocabulaire
  await p.getByText('Mettre mes fautes dans le carnet d’erreurs').click(); await p.waitForTimeout(400);
  const mist = await p.evaluate(`${SE('lib/store')}.then((m) => m.getState().kv.mistakes.filter((x) => x.src === 'theme'))`);
  ok(mist.length >= 3 && mist.every((x) => x.subjectId === 'anglais' && /Thème/.test(x.text)), `carnet : ${mist.length} fautes`);
  const before = await p.evaluate(`${SE('lib/store')}.then((m) => m.getState().kv.userCards.length)`);
  await p.getByText(/Ajouter le vocabulaire du texte/).click(); await p.waitForTimeout(400);
  const after = await p.evaluate(`${SE('lib/store')}.then((m) => m.getState().kv.userCards.length)`);
  ok(after === before + 4, `vocabulaire ajouté aux cartes (${before} → ${after})`);

  // 3. Gemini (clé de l'élève, réponse simulée)
  await p.evaluate(`localStorage.setItem('braise-gemini-key', 'AIzaTEST')`);
  await p.goto(U + '#/theme'); await p.waitForTimeout(500);
  await p.goto(U + '#/theme/t/velo'); await p.waitForTimeout(800);
  await p.getByText('Sans chrono').click();
  await p.getByText('Commencer').click(); await p.waitForTimeout(400);
  await p.locator('textarea').fill(mine);
  await p.getByText('Terminer et corriger').click(); await p.waitForTimeout(800);
  await p.getByText('Corriger avec Gemini').click(); await p.waitForTimeout(1500);
  const g = await p.locator('.app').innerText();
  ok(aiCalls === 1 && /Thème|thème/.test(aiBody) && aiBody.includes('There are ten years') && aiBody.includes('Ten years ago'), 'Gemini appelé avec texte, traduction et référence');
  ok(/Ta traduction corrigée/i.test(g) && /Relis les temps/.test(g), 'version corrigée et conseils');
  ok(/automobilists/.test(g) && /Trouvaille/.test(g), 'fautes de Gemini et trouvaille');
  const fl = await p.locator('.th-fault').count();
  ok(fl === 4, `fautes de Gemini à la place de la relecture (${fl})`);
  await p.screenshot({ path: D + 'gemini.png', fullPage: true });
  kv = await p.evaluate(`${SE('lib/store')}.then((m) => m.getState().kv.themes.filter((x) => !x.deleted))`);
  ok(kv.length === 2 && kv[1].ai === true, 'tentative Gemini enregistrée');
  await p.evaluate(`localStorage.removeItem('braise-gemini-key')`);

  // 4. phrase par phrase
  await p.goto(U + '#/theme/t/ia-copies'); await p.waitForTimeout(800);
  await p.getByText('Phrase par phrase').click();
  await p.getByText('Commencer').click(); await p.waitForTimeout(400);
  await p.getByText(/piège.? dans cette phrase/).click(); await p.waitForTimeout(200);
  ok(/À surveiller/.test(await p.locator('.th-hint').innerText()), 'indice : pièges de la phrase');
  await p.locator('textarea').fill('Since the start of the school year, several schools are testing a software that can correct homeworks in a few seconds.');
  await p.getByRole('button', { name: 'Vérifier' }).click(); await p.waitForTimeout(400);
  const s1 = await p.locator('.app').innerText();
  ok(/Une traduction possible/i.test(s1) && /have been testing/.test(s1), 'référence de la phrase');
  ok(await p.locator('.th-fault').count() >= 3, `fautes de la phrase relevées (${await p.locator('.th-fault').count()})`);
  await p.screenshot({ path: D + 'phrase.png', fullPage: true });
  await p.getByText('Phrase suivante').click(); await p.waitForTimeout(300);
  for (let k = 1; k < 10; k++) {
    await p.getByRole('button', { name: 'Je ne sais pas' }).click(); await p.waitForTimeout(150);
    await p.locator('.btn.primary.block').click(); await p.waitForTimeout(200);
  }
  const s2 = await p.locator('.app').innerText();
  ok(/9 omission/.test(s2), 'phrases non traduites = omissions');
  const n3 = parseFloat((await p.locator('.th-note b').innerText()).replace(',', '.'));
  ok(n3 <= 2, `note très basse avec 9 omissions (${n3})`);

  // 5. thème grammatical : réponses justes reconnues
  await p.goto(U + '#/theme/phrases'); await p.waitForTimeout(800);
  await p.getByText('C’est parti').click(); await p.waitForTimeout(300);
  for (let k = 0; k < 10; k++) {
    const fr = await p.locator('.th-fr').innerText();
    const en = await p.evaluate(`${SE('data/themes-anglais')}.then((m) => m.DRILL.find((d) => d.fr === ${JSON.stringify(fr)}).en)`);
    await p.locator('.th-input').fill(k === 0 ? 'Something completely wrong.' : en);
    await p.locator('.th-input').press('Enter'); await p.waitForTimeout(150);
    if (k === 0) { ok(await p.getByText('J’avais faux').count() === 1, 'réponse non reconnue : auto-évaluation'); await p.getByText('J’avais faux').click(); }
    else if (!(await p.locator('.th-ok').count())) { console.log('non reconnue :', en); fails++; }
    await p.locator('.btn.primary.block').click(); await p.waitForTimeout(150);
  }
  const d = await p.locator('.app').innerText();
  ok(/9\s*\/10/.test(d.replace(/\n/g, ' ')), 'score 9/10');
  ok(/À revoir/.test(d) && /Something completely wrong/.test(d), 'phrase manquée à revoir');
  kv = await p.evaluate(`${SE('lib/store')}.then((m) => m.getState().kv.themes.filter((x) => x.kind === 'drill'))`);
  ok(kv.length === 1 && kv[0].ok === 9 && kv[0].total === 10, 'série enregistrée une fois');
  await p.screenshot({ path: D + 'drill.png', fullPage: true });

  // 6. texte libre
  await p.goto(U + '#/theme/libre'); await p.waitForTimeout(800);
  await p.locator('textarea').nth(0).fill('Les jeunes lisent de moins en moins de journaux. Ils préfèrent les vidéos courtes.');
  await p.locator('textarea').nth(1).fill('Young people read fewer and fewer newspapers. They prefer short videos.');
  await p.getByText('Commencer').click(); await p.waitForTimeout(300);
  await p.locator('textarea').fill('The youngs read less and less newspapers. They prefer short videos.');
  await p.getByText('Terminer et corriger').click(); await p.waitForTimeout(700);
  const l = await p.locator('.app').innerText();
  ok(/Corrigé|Référence/i.test(l) && /fewer and fewer/.test(l), 'corrigé du prof affiché');
  ok(/invariables/.test(l), 'relecture : adjectif invariable');
  kv = await p.evaluate(`${SE('lib/store')}.then((m) => m.getState().kv.themes.filter((x) => x.kind === 'libre'))`);
  ok(kv.length === 1 && /Les jeunes lisent/.test(kv[0].title), 'texte libre enregistré');

  // 7. historique + suppression, recherche
  await p.goto(U + '#/theme'); await p.waitForTimeout(800);
  const h = await p.locator('.app').innerText();
  ok(/Historique/.test(h) && /Moyenne de tes/.test(h), 'historique et moyenne');
  ok(await p.locator('.chip.done').count() >= 2, 'meilleure note affichée sur les textes faits');
  p.once('dialog', (dl) => dl.accept());
  const nb = await p.locator('.list-item button[aria-label="Supprimer"]').count();
  await p.locator('.list-item button[aria-label="Supprimer"]').first().click(); await p.waitForTimeout(400);
  ok(await p.locator('.list-item button[aria-label="Supprimer"]').count() === nb - 1, 'tentative supprimée');
  // synchro : la liste fusionne par id
  const merged = await p.evaluate(`${SE('lib/sync')}.then((m) => m.mergeKv({ themes: [{ id: 'a', updatedAt: 1 }] }, { themes: [{ id: 'a', updatedAt: 2, x: 1 }, { id: 'b', updatedAt: 1 }] }).themes)`);
  ok(merged.length === 2 && merged.find((x) => x.id === 'a').x === 1, 'synchro : fusion des tentatives');
  ok(await p.evaluate(`${SE('lib/sync')}.then((m) => m.LIST_KEYS.includes('themes'))`), 'synchro : liste « themes » envoyée');

  // 8. version ordinateur
  const pc = await b.newPage({ viewport: { width: 1280, height: 860 } });
  pc.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  await pc.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
  await pc.goto(U + '#/theme/t/salle-classe'); await pc.waitForTimeout(1200);
  ok(/La salle de classe/.test(await pc.locator('.app').innerText()), 'ordinateur : texte ouvert');
  await pc.screenshot({ path: D + 'pc.png' });

  console.log(fails ? `ÉCHECS : ${fails}` : 'TOUT OK');
  await b.close();
})();
