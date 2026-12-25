// v1.56 : compréhension orale (anglais) : deux écoutes, restitution, correction, dictée.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
const S = OUT;
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const MOD = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/${f}\\.js/.test(n)))`;
// fausse synthèse vocale : chaque phrase « dure » 40 ms et est notée dans window.__said
const FAKE_TTS = `
  window.__said = [];
  const synth = { speaking: false, pending: false, paused: false, gen: 0,
    getVoices: () => [{ lang: 'en-GB', name: 'Fake GB', localService: true }, { lang: 'en-US', name: 'Fake US', localService: true }, { lang: 'en-AU', name: 'Fake AU', localService: true }],
    cancel() { this.gen++; this.speaking = false; }, resume() {}, addEventListener() {},
    speak(u) { const g = this.gen; this.speaking = true; window.__said.push({ text: u.text, lang: u.lang, rate: u.rate });
      setTimeout(() => { if (g !== this.gen) return; u.onstart && u.onstart(); setTimeout(() => { if (g !== this.gen) return; this.speaking = false; u.onend && u.onend(); }, 40); }, 5); } };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1'); ${FAKE_TTS}`);
  await c.route(/gstatic|firebaseio|identitytoolkit|securetoken/, (r) => r.abort());
  let gemBody = null;
  await c.route(/generativelanguage/, (r) => {
    const req = r.request();
    if (req.method() === 'GET') return r.fulfill({ json: { models: [{ name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] }] } });
    gemBody = req.postData();
    const out = { note20: 13.5, bilan: 'Bonne compréhension globale, mais il manque la partie juridique.', idees: [{ idee: 'Kessler syndrome', statut: 'partielle', commentaire: 'La réaction en chaîne est évoquée sans ses conséquences.' }], fautes: [{ extrait: 'the satellites is', correction: 'the satellites are', explication: 'Accord du verbe au pluriel.' }], conseils: ['Cite les chiffres exacts.'] };
    return r.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] } });
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  await p.goto(U + '#/outils?s=anglais'); await p.waitForTimeout(1200);
  ok(await p.locator('a.ol-tile[href="#/ecoute"]:has-text("Compréhension orale")').count() === 1, 'Outils → Anglais : tuile « Compréhension orale »');
  await p.click('a.ol-tile[href="#/ecoute"]'); await p.waitForTimeout(800);
  ok(await p.locator('.ec-doc').count() === 8, `8 documents (${await p.locator('.ec-doc').count()})`);
  ok(await p.evaluate(() => location.hash) === '#/ecoute' && await p.locator('.nav a.on, .nav a[aria-current]').first().innerText().then((t) => /outils/i.test(t)).catch(() => true), 'onglet Outils allumé');
  await p.screenshot({ path: S + '/ecoute-liste.png' });

  // ---- comme à l'oral
  await p.click('.ec-doc:has-text("Too crowded up there") a:has-text("Comme à l’oral")'); await p.waitForTimeout(500);
  await p.click('button:has-text("Lancer la 1re écoute")'); await p.waitForTimeout(150);
  ok(await p.locator('.ec-notes').count() === 0 && /1re écoute/i.test(await p.locator('.ec-player .eyebrow').innerText()), '1re écoute : pas de prise de notes');
  await p.waitForSelector('button:has-text("2e écoute")', { timeout: 20000 });
  const said1 = await p.evaluate(() => window.__said);
  ok(said1.length >= 25 && said1.some((x) => x.lang === 'en-US') && said1.some((x) => x.lang === 'en-AU'), `tout le document lu, avec deux accents (${said1.length} phrases, ${[...new Set(said1.map((x) => x.lang))].join(', ')})`);
  ok(await p.locator('.ec-notes textarea').count() === 1, 'après la 1re écoute : les notes s’ouvrent');
  await p.fill('.ec-notes textarea', 'sats x3 in 5y, 10k; debris; 28,000 km/h; Kessler');
  await p.click('button:has-text("2e écoute")');
  await p.waitForSelector('text=Restitution en anglais', { timeout: 20000 });
  ok(await p.evaluate(() => window.__said.length) >= said1.length * 2 - 1, 'deuxième écoute complète, puis restitution');
  ok(await p.locator('details.ec-notes-ro').count() === 1, 'mes notes restent consultables');
  const resto = `This is an extract from a podcast about space junk. The number of active satellites has tripled in five years because of internet constellations, and there is a lot of debris such as old rocket stages and dead satellites. Small pieces travel at 28,000 kilometres per hour so even a marble can be very dangerous, and the space station must dodge debris. The hosts mention the Kessler syndrome, a chain reaction of collisions. Clean-up missions with nets and harpoons exist but they are expensive.`;
  await p.fill('.ec-page textarea.input', resto);
  await p.click('button:has-text("Corriger")'); await p.waitForTimeout(600);
  const score = await p.locator('.ec-score-n').innerText();
  const n = Number(score.split('/')[0]);
  ok(n >= 6 && n <= 8 && /\/10/.test(score), `idées repérées automatiquement : ${score.replace(/\n/g, '')}`);
  ok(await p.locator('.ec-idea:not(.ok):has-text("GPS")').count() === 1 && await p.locator('.ec-idea:not(.ok):has-text("Legal")').count() === 1, 'idées non dites : GPS, aspect juridique');
  await p.click('.ec-idea:has-text("GPS")'); await p.waitForTimeout(300);
  ok(await p.locator('.ec-score-n').innerText().then((t) => Number(t.split('/')[0])) === n + 1, 'je coche une idée à la main : le score suit');
  const saved = await p.evaluate(`${MOD('lib\\/store')}.then((m) => m.getState().kv.ecoutes)`);
  ok(saved.length === 1 && saved[0].doc === 'space-junk' && saved[0].found.filter(Boolean).length === n + 1 && /podcast/.test(saved[0].text) && /Kessler/.test(saved[0].notes), 'écoute enregistrée (restitution, notes, idées)');
  await p.click('.ec-q:first-child button:has-text("Voir la réponse")');
  ok(/28,000/.test(await p.locator('.ec-q:first-child .ec-a').innerText()), 'question de détail : réponse révélée');
  ok(await p.locator('.ec-transcript .ec-sp:has-text("Maya")').count() > 0 && await p.locator('.ec-transcript .ec-s').count() >= 25, 'transcription avec les intervenants');
  // réécoute en suivant le texte
  await p.evaluate(() => { window.__said = []; });
  await p.locator('.ec-s').nth(5).click(); await p.waitForTimeout(30);
  ok(await p.locator('.ec-s.now').count() === 1, 'toucher une phrase : lecture à partir de là, phrase surlignée');
  await p.waitForTimeout(300);
  await p.locator('.ec-player .ec-play').click(); // pause
  // vocabulaire
  await p.click('button:has-text("Tout en cartes")'); await p.waitForTimeout(300);
  const voc = await p.evaluate(`${MOD('lib\\/store')}.then((m) => m.getState().kv.userCards.filter((c) => c.kind === 'vocab').map((c) => c.en))`);
  ok(voc.length === 10 && voc.includes('space junk / debris'), `lexique ajouté aux cartes (${voc.length})`);
  // Gemini
  await p.evaluate(() => localStorage.setItem('braise-gemini-key', 'test-key'));
  await p.goto(U + '#/'); await p.waitForTimeout(200);
  await p.goto(U + '#/ecoute/space-junk'); await p.waitForTimeout(500);
  await p.click('button:has-text("Lancer la 1re écoute")'); await p.waitForSelector('button:has-text("2e écoute")', { timeout: 20000 });
  await p.click('button:has-text("2e écoute")'); await p.waitForSelector('text=Restitution en anglais', { timeout: 20000 });
  await p.fill('.ec-page textarea.input', resto + ' The satellites is falling.');
  await p.click('button:has-text("Corriger")'); await p.waitForTimeout(500);
  await p.click('button:has-text("Corriger avec Gemini")'); await p.waitForSelector('.ec-note', { timeout: 10000 });
  ok(/13,5\/20/.test(await p.locator('.ec-note').innerText()) && gemBody && /Kessler/.test(gemBody) && /The satellites is falling/.test(gemBody), 'Gemini : note, transcription et restitution envoyées');
  ok(await p.locator('.ec-faute:has-text("the satellites are")').count() === 1, 'Gemini : fautes de langue');
  await p.click('.ec-faute button:has-text("+ carnet")'); await p.waitForTimeout(200);
  ok(await p.evaluate(`${MOD('lib\\/store')}.then((m) => m.getState().kv.mistakes.some((x) => /satellites are/.test(x.text)))`), 'faute envoyée au carnet d’erreurs');
  await p.screenshot({ path: S + '/ecoute-correction.png', fullPage: true });

  // ---- écoute libre
  await p.goto(U + '#/ecoute/beavers/libre'); await p.waitForTimeout(500);
  await p.click('button:has-text("Écouter")'); await p.waitForTimeout(100);
  ok(await p.locator('.ec-notes textarea').count() === 1 && await p.locator('button[aria-label="Phrase suivante"]').count() === 1, 'écoute libre : notes et navigation phrase par phrase');
  await p.locator('.ec-play').click();
  await p.click('button[aria-label="Phrase suivante"]'); await p.click('button[aria-label="Phrase suivante"]');
  await p.evaluate(() => { window.__said = []; });
  await p.click('button:has-text("Réécouter cette phrase")'); await p.waitForTimeout(200);
  const one = await p.evaluate(() => window.__said);
  const at = Number((await p.locator('.ec-player .tiny span').first().innerText()).match(/phrase (\d+)/)[1]);
  const expected = await p.evaluate(`import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/ecoute\\.js/.test(n))).then(async (m) => { const d = await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/data\\/ecoutes\\.js/.test(n))); return m.sentencesOf(d.ECOUTE_BY_ID.beavers)[${at - 1}].text; })`);
  ok(one.length === 1 && one[0].text === expected, `réécouter une seule phrase, celle où l’on est (${at} : ${one[0]?.text.slice(0, 30)})`);

  // ---- dictée
  await p.goto(U + '#/ecoute/beavers/dictee'); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__said = []; });
  await p.click('button:has-text("Écouter")'); await p.waitForTimeout(150);
  const sent = (await p.evaluate(() => window.__said))[0].text;
  await p.click('button:has-text("Plus lentement")'); await p.waitForTimeout(150);
  const rates = (await p.evaluate(() => window.__said)).map((x) => x.rate);
  ok(rates.length === 2 && rates[1] < rates[0], `« Plus lentement » (${rates.join(' → ')})`);
  const ws = sent.split(' ');
  const typed = ws.filter((_, i) => i !== 2).map((w, i, a) => (i === a.length - 1 ? 'zzz' : w)).join(' ');
  await p.fill('.ec-dict', typed); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const acc = await p.locator('.ec-diff .small b').innerText();
  ok(await p.locator('.ec-diff-line .miss').count() >= 1 && Number(acc.replace(/\D/g, '')) < 100 && Number(acc.replace(/\D/g, '')) >= 50, `dictée corrigée mot à mot (${acc}, ${await p.locator('.ec-diff-line .miss').allInnerTexts()})`);
  await p.screenshot({ path: S + '/ecoute-dictee.png' });
  await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  ok(/Phrase 2 \//.test(await p.locator('.ec-page .card .muted').first().innerText()), 'Entrée : phrase suivante');
  await p.click('button:has-text("Terminer")'); await p.waitForTimeout(300);
  ok(await p.locator('.ec-miss span').count() >= 1 && /\d+%/.test((await p.locator('.ec-score-n').innerText()).replace(/\s/g, '')), 'bilan de la dictée et mots manqués');
  // la liste montre les derniers résultats
  await p.goto(U + '#/ecoute'); await p.waitForTimeout(500);
  const last = await p.locator('.ec-doc:has-text("Too crowded") .ec-last').innerText().catch(() => '');
  const lastB = await p.locator('.ec-doc:has-text("The return of the engineers") .ec-last').innerText().catch(() => '');
  ok(/Restitution : \d+\/10 idées · 13,5\/20/.test(last) && /Dictée : \d+ %/.test(lastB), `derniers résultats sur la liste (${last} | ${lastB})`);
  // recherche
  await p.goto(U + '#/'); await p.waitForTimeout(400);
  await p.locator('.search-btn:visible, .nav-search:visible').first().click(); await p.waitForTimeout(300);
  await p.keyboard.type('dictee'); await p.waitForTimeout(400);
  ok(await p.locator('text=Compréhension orale (anglais)').count() > 0, 'recherche « dictee »');
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'TOUT OK');
  process.exit(fails ? 1 : 0);
})();
