// v1.24 : bouton « Lire » sur les cartes (remplace le mode audio), formules et anglais bien lus
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const D = OUT + '/shots18/';
let fails = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await c.addInitScript(() => {
    localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');
    // synthèse vocale factice : on enregistre ce qui est dit et dans quelle langue
    window.__said = [];
    class U { constructor(t) { this.text = t; this.lang = ''; } }
    window.SpeechSynthesisUtterance = U;
    const synth = { speaking: false, getVoices: () => [{ lang: 'fr-FR', name: 'fr' }, { lang: 'en-GB', name: 'en' }], addEventListener() {}, cancel() { synth._cur?.onerror?.({ error: 'interrupted' }); synth._cur = null; },
      speak(u) { window.__said.push({ text: u.text, lang: u.lang }); synth._cur = u; setTimeout(() => u.onstart?.(), 10); setTimeout(() => { if (synth._cur === u) { synth._cur = null; u.onend?.(); } }, 150); } };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  });
  await c.route(/googleapis|gstatic|firebaseio/, (r) => r.abort());
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:5173/'); await p.waitForTimeout(800);

  // ---- conversion (fonctions pures)
  const u = await p.evaluate(async () => {
    const { texToSpeech, mathToSpeech } = await import('/src/lib/texSpeech.js');
    const { cardSpeech, guessLang } = await import('/src/lib/cardSpeech.js');
    return {
      a: texToSpeech("f'(x) = \\frac{1}{1+x^2}"),
      b: texToSpeech('\\sum_{k=0}^{n} \\binom{n}{k} = 2^n'),
      c: texToSpeech('\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1'),
      d: texToSpeech('g = 9{,}81\\ \\mathrm{m\\cdot s^{-2}}'),
      e: texToSpeech('\\frac{1}{\\sqrt{1-x^2}}'),
      f: mathToSpeech('Si $f$ est dérivable en $a$, alors $f$ est continue en $a$.'),
      g: guessLang('It is worth noting that the government has failed'),
      h: guessLang('Le gouvernement a échoué'),
      vocab: cardSpeech({ vocab: true, dir: 'ef', en: 'to curb emissions', fr: 'réduire les émissions' }),
      user: cardSpeech({ subjectId: 'anglais', front: 'global warming', back: 'le réchauffement climatique' }, { english: true }),
      mix: cardSpeech({ subjectId: 'maths', front: 'Dérivée de $\\arctan$ ?', back: "$\\arctan'(x) = \\frac{1}{1+x^2}$" }),
    };
  });
  console.log('   ', JSON.stringify(u));
  ok(u.a === 'f prime de x égale 1 sur 1 plus x au carré', `f'(x) : « ${u.a} »`);
  ok(/^somme pour k égale 0 jusqu’à n, de k parmi n égale 2 puissance n$/.test(u.b), `somme : « ${u.b} »`);
  ok(/limite quand x tend vers 0/.test(u.c) && /sinus de x/.test(u.c), `limite : « ${u.c} »`);
  ok(u.d === 'g égale 9,81 mètre par seconde carrée', `unités : « ${u.d} »`);
  ok(u.e === '1 sur racine de 1 moins x au carré', `fractions imbriquées : « ${u.e} »`);
  ok(!/\$|\\/.test(u.f) && /continue en a/.test(u.f), 'texte avec formules');
  ok(u.g === 'en-GB' && u.h === 'fr-FR', 'détection de la langue');
  ok(u.vocab.q[0].lang === 'en-GB' && u.vocab.a[0].lang === 'fr-FR', 'vocabulaire : anglais puis français');
  ok(u.user.q[0].lang === 'en-GB' && u.user.a[0].lang === 'fr-FR', 'carte perso d’anglais : bonne voix de chaque côté');
  ok(u.mix.q[0].lang === 'fr-FR' && /arc tangente/.test(u.mix.q[0].text) && /arc tangente prime de x/.test(u.mix.a[0].text), 'carte de maths');

  // ---- dans la révision : carte perso de maths
  await p.goto('http://localhost:5173/#/deck/maths'); await p.waitForTimeout(500);
  await p.click('.page-head button:has-text("Carte")');
  await p.fill('.sheet textarea >> nth=0', 'Dérivée de $\\arctan$ ?');
  await p.fill('.sheet textarea >> nth=1', "$\\arctan'(x) = \\frac{1}{1+x^2}$");
  await p.click('.sheet button:has-text("Enregistrer")'); await p.waitForTimeout(300);
  await p.goto('http://localhost:5173/#/cards'); await p.waitForTimeout(600);
  ok(!(await p.locator('text=Écouter').count()), 'plus de bouton « Écouter » (ancien mode audio)');
  await p.goto('http://localhost:5173/#/review/maths'); await p.waitForSelector('.flash'); await p.waitForTimeout(400);
  ok(!(await p.locator('.audio-bar').count()) && !(await p.locator('[aria-label="Mode audio"]').count()), 'plus de mode audio dans la révision');
  await p.click('.read-btn[data-side="q"]'); await p.waitForTimeout(100);
  ok(await p.locator('.read-btn.on').count() === 1, 'bouton en cours de lecture (Stop)');
  await p.screenshot({ path: D + 'read-front.png' });
  await p.waitForTimeout(500);
  let said = await p.evaluate(() => window.__said.splice(0));
  ok(said.length === 1 && said[0].lang === 'fr-FR' && /arc tangente/.test(said[0].text), `recto lu : ${JSON.stringify(said)}`);
  ok(!(await p.locator('.read-btn.on').count()), 'le bouton revient à « Lire » à la fin');
  await p.click('button:has-text("Afficher la réponse")'); await p.waitForTimeout(400);
  await p.keyboard.press('l'); await p.waitForTimeout(500);
  said = await p.evaluate(() => window.__said.splice(0));
  ok(said.length === 1 && /arc tangente prime de x égale 1 sur 1 plus x au carré/.test(said[0].text), `verso lu (touche L) : ${JSON.stringify(said)}`);
  await p.screenshot({ path: D + 'read-back.png' });

  // ---- vocabulaire anglais
  await p.goto('http://localhost:5173/#/deck/anglais'); await p.waitForTimeout(600);
  const add = p.locator('button:has-text("Ajouter")').first();
  if (await add.count()) { await add.click(); await p.waitForTimeout(300); }
  await p.goto('http://localhost:5173/#/review/anglais?sub=vocab'); await p.waitForTimeout(700);
  if (await p.locator('.read-btn').count()) {
    const front = await p.locator('.flash-q').innerText();
    await p.click('.read-btn[data-side="q"]'); await p.waitForTimeout(400);
    said = await p.evaluate(() => window.__said.splice(0));
    const fe = await p.locator('text=Français → anglais').count();
    ok(said.length === 1 && said[0].lang === (fe ? 'fr-FR' : 'en-GB'), `vocabulaire « ${front} » lu en ${said[0]?.lang}`);
    await p.screenshot({ path: D + 'read-vocab.png' });
  } else console.log('    (pas de carte de vocabulaire à revoir : test sauté)');
  ok(!errs.length, `aucune erreur JS ${errs.join(' | ')}`);
  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK');
})();
