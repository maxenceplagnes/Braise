// v1.26 : lecture qui marche sur téléphone (pas de speak() avalé après cancel()), mode Auto
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const D = OUT + '/shots18/';
let fails = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await c.addInitScript(() => {
    localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');
    // synthèse factice qui imite le bug Android : un speak() dans la même tâche qu'un cancel() est avalé
    window.__said = []; window.__lost = 0;
    class U { constructor(t) { this.text = t; this.lang = ''; this.volume = 1; } }
    window.SpeechSynthesisUtterance = U;
    let cancelTick = -1, tick = 0; setInterval(() => tick++, 5);
    const synth = { speaking: false, pending: false, paused: false, getVoices: () => [{ lang: 'fr-FR', name: 'fr', localService: true }, { lang: 'en-GB', name: 'en', localService: true }], addEventListener() {}, resume() {},
      cancel() { cancelTick = tick; const u = synth._cur; synth._cur = null; synth.speaking = false; u?.onerror?.({ error: 'interrupted' }); },
      speak(u) {
        if (tick - cancelTick < 2) { window.__lost++; return; } // avalé, sans événement
        if (u.volume === 0) { synth._cur = u; synth.speaking = true; setTimeout(() => { if (synth._cur === u) { synth._cur = null; synth.speaking = false; u.onend?.(); } }, 30); return; }
        window.__said.push({ text: u.text, lang: u.lang }); synth._cur = u; synth.speaking = true;
        setTimeout(() => u.onstart?.(), 10);
        setTimeout(() => { if (synth._cur === u) { synth._cur = null; synth.speaking = false; u.onend?.(); } }, 400);
      } };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  });
  await c.route(/googleapis|gstatic|firebaseio/, (r) => r.abort());
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:5173/#/deck/maths'); await p.waitForTimeout(700);
  for (const [f, bk] of [['Dérivée de $\\arctan$ ?', "$\\arctan'(x) = \\frac{1}{1+x^2}$"], ['Dérivée de $\\ln$ ?', '$\\frac{1}{x}$'], ['Primitive de $\\cos$ ?', '$\\sin$']]) {
    await p.click('.page-head button:has-text("Carte")');
    await p.fill('.sheet textarea >> nth=0', f); await p.fill('.sheet textarea >> nth=1', bk);
    await p.click('.sheet button:has-text("Enregistrer")'); await p.waitForTimeout(250);
  }
  await p.goto('http://localhost:5173/#/review/maths'); await p.waitForSelector('.flash'); await p.waitForTimeout(500);
  const said = () => p.evaluate(() => window.__said.splice(0));

  // 1. lecture manuelle, deux fois de suite (le 2e appui interrompt puis relance)
  await p.click('.read-btn[data-side="q"]'); await p.waitForTimeout(100);
  await p.click('.read-btn[data-side="q"]'); await p.waitForTimeout(100); // stop
  await p.click('.read-btn[data-side="q"]'); await p.waitForTimeout(500);
  let s1 = await said();
  ok(s1.length >= 2 && await p.evaluate(() => window.__lost) === 0, `lecture relancée sans être avalée (${s1.length} lectures, ${await p.evaluate(() => window.__lost)} perdue(s))`);

  // 2. mode Auto
  await p.click('.read-auto'); await p.waitForTimeout(600);
  ok(await p.locator('.read-auto.on').count() === 1, 'bouton Auto enfoncé');
  s1 = await said(); ok(s1.length === 1 && /tangente/.test(s1[0].text), `activation : la carte affichée est lue (${s1.map((x) => x.text)})`);
  await p.screenshot({ path: D + 'auto-front.png' });
  await p.click('button:has-text("Afficher la réponse")'); await p.waitForTimeout(600);
  s1 = await said(); ok(s1.length === 1 && /prime de x/.test(s1[0].text), `réponse lue toute seule : « ${s1[0]?.text} »`);
  await p.screenshot({ path: D + 'auto-back.png' });
  const first = await p.locator('.flash-q').innerText().catch(() => '');
  await p.locator('.rate-grid button').nth(2).click(); await p.waitForTimeout(900);
  s1 = await said(); ok(s1.length === 1 && !/tangente/.test(s1[0].text), `carte suivante lue toute seule : « ${s1[0]?.text} »`);
  // pendant la lecture d'une question, on retourne : la réponse coupe et prend le relais
  await p.locator('.read-btn[data-side="q"]').click(); await p.waitForTimeout(50);
  await p.click('button:has-text("Afficher la réponse")'); await p.waitForTimeout(600);
  s1 = await said(); ok(s1.length >= 1 && await p.evaluate(() => window.__lost) === 0, `réponse lue après interruption, rien d’avalé (${s1.map((x) => x.text).join(' / ')})`);
  // 3. gardé après rechargement
  await p.reload(); await p.waitForTimeout(800);
  ok(await p.locator('.read-auto.on').count() === 1, 'mode Auto gardé');
  // 4. appui long sur Lire → coupe le mode Auto
  const box = await p.locator('.read-btn[data-side="q"]').boundingBox();
  await p.mouse.move(box.x + 10, box.y + 10); await p.mouse.down(); await p.waitForTimeout(800); await p.mouse.up(); await p.waitForTimeout(300);
  ok(await p.locator('.read-auto.on').count() === 0, 'appui long sur « Lire » : mode Auto basculé');
  // 5. touche A
  await p.keyboard.press('a'); await p.waitForTimeout(300);
  ok(await p.locator('.read-auto.on').count() === 1, 'touche A');
  // 6. le téléphone échoue : la voix intégrée prend le relais (et sera utilisée directement ensuite)
  await p.evaluate(() => { window.__pl = 0; const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.__pl++; return st.apply(this, a); };
    window.speechSynthesis.speak = (u) => setTimeout(() => u.onerror?.({ error: 'synthesis-failed' }), 20); });
  await p.click('.read-btn[data-side="q"]');
  await p.waitForFunction(() => window.__pl > 0, null, { timeout: 60000 }).catch(() => {});
  ok(await p.evaluate(() => window.__pl) >= 1 && await p.evaluate(() => localStorage.getItem('braise-voice-device-bad')) === '1', 'téléphone en échec → voix intégrée, retenu pour la suite');
  ok(!errs.length, `aucune erreur JS ${errs.join(' | ')}`);
  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK');
})();
