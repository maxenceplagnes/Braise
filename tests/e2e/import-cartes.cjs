// v1.34 : import de cartes (CSV, export Anki, Quizlet collé, glisser-déposer).
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const fs = require('fs');
const U = 'http://localhost:5173/';
const S = OUT;
const D = S + '/shots18/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const SE = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/${f}\\.js/.test(n)))`;

(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await c.addInitScript(() => { localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1'); });
  await c.route(/googleapis|gstatic|firebaseio/, (r) => r.abort());
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  const ev = (mod, body) => p.evaluate(`${SE(mod)}.then((m) => { ${body} })`);
  await p.goto(U + '#/outils?s=tout'); await p.waitForTimeout(1200);

  // ---------- 1. export Anki
  ok(await p.locator('a.ol-tile[href="#/cards?import=1"]').count() === 1, 'tuile Importer des cartes (Outils → Tout)');
  await p.click('a.ol-tile[href="#/cards?import=1"]'); await p.waitForTimeout(300);
  ok(await p.locator('.sheet h2:has-text("Importer des cartes")').count() === 1, 'feuille d’import');
  await p.screenshot({ path: D + 'v134-import-start.png' });
  await p.setInputFiles('.sheet input[type=file]', __dirname + '/fixtures/anki.txt'); await p.waitForTimeout(600);
  const head = await p.locator('.sheet > p.small').first().innerText();
  ok(/anki\.txt/.test(head) && /3 lignes/.test(head) && /export Anki/.test(head), `fichier reconnu (${head.replace(/\n/g, ' ')})`);
  ok(await p.locator('.imp-card').count() === 3, 'aperçu de 3 cartes');
  const first = await p.locator('.imp-card').first().innerText();
  ok(/Formule de Taylor-Young à l'ordre/.test(first) && !/<b>/.test(first), 'HTML d’Anki retiré, entités décodées');
  ok(await p.locator('.imp-card').first().locator('.katex').count() >= 2, 'formules \\( \\) rendues');
  const cz = await p.locator('.imp-card').nth(2).innerText();
  ok(/\[…\] est un magma associatif avec \[élément\]/.test(cz) && /Un groupe est un magma associatif avec neutre/.test(cz) && /Rappel/.test(cz), 'texte à trous : recto avec trous, verso complet');
  ok(/Analyse, Algèbre/.test(await p.locator('.sheet').innerText()), 'paquets Anki repris');
  await p.screenshot({ path: D + 'v134-import-anki.png' });
  await p.click('.imp-go'); await p.waitForTimeout(800);
  ok(/#\/deck\/maths/.test(p.url()), 'ouvre le paquet');
  ok(await p.locator('.toast:has-text("3 cartes importées")').count() === 1, 'message : 3 cartes importées');
  const groups = await p.locator('.section-title h3').allInnerTexts();
  ok(groups.some((g) => g.trim() === "Analyse") && groups.some((g) => g.trim() === "Algèbre"), `rangées par lot (${groups.join(' | ')})`);
  await p.screenshot({ path: D + 'v134-deck.png' });

  // ---------- 2. même fichier : doublons ignorés (depuis le paquet)
  await p.click('.deck-import'); await p.waitForTimeout(300);
  await p.setInputFiles('.sheet input[type=file]', __dirname + '/fixtures/anki.txt'); await p.waitForTimeout(500);
  await p.click('.imp-go'); await p.waitForTimeout(600);
  ok(await p.locator('.toast:has-text("Aucune nouvelle carte")').count() === 1 && await p.locator('.toast:has-text("3 déjà présentes")').count() === 1, 'réimport : doublons ignorés');
  ok(await ev('store', 'return m.getState().kv.userCards.filter((c) => !c.deleted).length') === 3, '3 cartes en tout');

  // ---------- 3. CSV d'Excel (Windows-1252, point-virgule, en-tête, 3 colonnes)
  await p.goto(U + '#/cards?import=1'); await p.waitForTimeout(800);
  ok(await p.locator('.sheet h2:has-text("Importer des cartes")').count() === 1, 'lien #/cards?import=1');
  await p.setInputFiles('.sheet input[type=file]', __dirname + '/fixtures/excel.csv'); await p.waitForTimeout(500);
  const t3 = await p.locator('.imp-preview').innerText();
  ok(/Canberra/.test(t3) && /pas Sydney/.test(t3) && /Vitesse de la lumière ; valeur/.test(t3) && /Château/.test(t3), 'accents d’Excel, guillemets, colonne Remarque au verso');
  ok(await p.locator('.imp-cols select').count() === 2, 'choix des colonnes (3 colonnes)');
  await p.uncheck('.imp-check input'); await p.waitForTimeout(200);
  ok(!/pas Sydney/.test(await p.locator('.imp-preview').innerText()), 'sans les autres colonnes');
  await p.click('.imp-swap'); await p.waitForTimeout(200);
  ok(/^RECTO\s*Canberra/i.test((await p.locator('.imp-card').first().innerText()).trim()), 'inverser recto et verso');
  await p.click('.imp-swap');
  await p.fill('.sheet input[maxlength="60"]', 'Culture G');
  await p.screenshot({ path: D + 'v134-import-excel.png' });
  await p.click('.imp-go'); await p.waitForTimeout(700);
  const cards = await ev('store', 'return m.getState().kv.userCards.filter((c) => c.set === "Culture G").map((c) => c.front + "|" + c.back)');
  ok(cards.length === 3 && cards.includes('Capitale de l\'Australie|Canberra'), `CSV importé (${JSON.stringify(cards)})`);

  // ---------- 4. Quizlet collé → vocabulaire d'anglais
  await ev('store', 'm.ensureSubject("anglais")');
  await p.goto(U + '#/outils?s=tout'); await p.waitForTimeout(700);
  await p.click('a.ol-tile[href="#/cards?import=1"]'); await p.waitForTimeout(300);
  await p.getByText('Coller du texte plutôt').click();
  await p.fill('.sheet textarea', 'to foster\tfavoriser\nwidespread\trépandu\nto tackle\ts’attaquer à');
  await p.getByRole('button', { name: 'Continuer' }).click(); await p.waitForTimeout(300);
  await p.selectOption('.sheet select', 'anglais'); await p.waitForTimeout(200);
  ok(/Anglais/i.test(await p.locator('.imp-card').first().innerText()), 'anglais : recto Anglais / verso Français');
  await p.screenshot({ path: D + 'v134-import-quizlet.png' });
  await p.click('.imp-go'); await p.waitForTimeout(600);
  ok(await ev('store', 'return m.vocabWords().length') === 3, '3 mots de vocabulaire (deux sens)');

  // ---------- 5. glisser-déposer un CSV n'importe où
  await p.goto(U + '#/'); await p.waitForTimeout(800);
  const csv = fs.readFileSync(__dirname + '/fixtures/excel.csv').toString('base64');
  await p.evaluate((b64) => {
    const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    const dt = new DataTransfer(); dt.items.add(new File([bytes], 'fiches.csv', { type: 'text/csv' }));
    window.dispatchEvent(new DragEvent('dragenter', { dataTransfer: dt, bubbles: true }));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, csv);
  await p.waitForTimeout(900);
  ok(/#\/cards\?import=1/.test(p.url()) && /fiches\.csv/.test(await p.locator('.sheet').innerText().catch(() => '')), 'CSV déposé → feuille d’import remplie');
  await p.locator('.sheet .btn.outline.grow').click(); await p.waitForTimeout(300);

  // ---------- 6. révision d'une carte importée
  await p.goto(U + '#/review/maths'); await p.waitForTimeout(1000);
  ok(await p.locator('.katex, .math-text').count() > 0, 'révision des cartes importées');
  await p.screenshot({ path: D + 'v134-review.png' });

  // ---------- 7. erreurs
  await p.goto(U + '#/cards?import=1'); await p.waitForTimeout(700);
  fs.writeFileSync(__dirname + '/fixtures/one.csv', 'juste une colonne\nautre\n');
  await p.setInputFiles('.sheet input[type=file]', __dirname + '/fixtures/one.csv'); await p.waitForTimeout(400);
  ok(/deux colonnes/.test(await p.locator('.sheet .pseudo-err').innerText().catch(() => '')), 'une seule colonne : message');

  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK');
  process.exit(fails ? 1 : 0);
})();
