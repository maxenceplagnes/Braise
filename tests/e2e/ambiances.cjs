// v1.25 : ambiances sonores refaites (boucles longues sans coupure, calculées dans un Worker)
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext();
  await c.addInitScript(() => {
    localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');
    // on branche un analyseur sur tout ce qui sort vers les haut-parleurs
    const orig = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...rest) {
      if (dest instanceof AudioDestinationNode) {
        const an = this.context.createAnalyser(); an.fftSize = 2048; orig.call(this, an); window.__an = an;
      }
      return orig.call(this, dest, ...rest);
    };
    window.__workers = 0; const W = window.Worker; window.Worker = class extends W { constructor(...a) { super(...a); window.__workers++; } };
  });
  await c.route(/googleapis|gstatic|firebaseio/, (r) => r.abort());
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:5173/'); await p.waitForTimeout(800);
  const level = () => p.evaluate(() => { const a = new Float32Array(2048); window.__an.getFloatTimeDomainData(a); let s = 0; for (const x of a) s += x * x; return Math.sqrt(s / a.length); });
  for (const id of ['rain', 'storm', 'fire', 'waves', 'wind', 'brown', 'pink', 'white', 'exam', 'm:lofirain']) {
    const t0 = Date.now();
    await p.evaluate(async (id) => { const m = await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/lib\/ambience\.js/.test(n)) || '/src/lib/ambience.js'); m.playSound(id, 0.6); }, id);
    // attendre que le son monte
    let lv = 0; for (let k = 0; k < 40 && lv < 0.004; k++) { await p.waitForTimeout(150); lv = await level(); }
    const startMs = Date.now() - t0;
    await p.waitForTimeout(1600);
    const ls = []; for (let k = 0; k < 6; k++) { ls.push(await level()); await p.waitForTimeout(120); }
    const avg = ls.reduce((a, b) => a + b) / ls.length;
    ok(avg > 0.005 && avg < 0.35, `${id} : on l'entend (niveau ${avg.toFixed(3)}, démarré en ${startMs} ms)`);
  }
  ok(await p.evaluate(() => window.__workers) === 1, 'calcul dans un seul Worker');
  await p.evaluate(async () => { const m = await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/lib\/ambience\.js/.test(n)) || '/src/lib/ambience.js'); m.stopSound(); });
  await p.waitForTimeout(1500);
  ok((await level()) < 0.002, 'arrêt');
  // pré-calcul : sur l'écran Concentration, l'ambiance choisie est prête avant le minuteur
  await p.evaluate(() => localStorage.setItem('braise-focus-prefs', JSON.stringify({ ...(JSON.parse(localStorage.getItem('braise-focus-prefs') || '{}')), ambience: 'waves', ambVol: 0.5 })));
  await p.goto('http://localhost:5173/#/focus'); await p.waitForTimeout(400);
  console.log('    carte ambiance affichée :', await p.locator('.amb-card').count(), '| choix :', await p.evaluate(() => localStorage.getItem('braise-focus-prefs')));
  await p.waitForTimeout(2500);
  const t1 = Date.now();
  await p.evaluate(async () => { const m = await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/lib\/ambience\.js/.test(n)) || '/src/lib/ambience.js'); m.playSound('waves', 0.6); });
  let lv2 = 0; for (let k = 0; k < 80 && lv2 < 0.0003; k++) { await p.waitForTimeout(25); lv2 = await level(); }
  ok(Date.now() - t1 < 600, `vagues pré-calculées : départ en ${Date.now() - t1} ms`);
  await p.evaluate(async () => { const m = await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/lib\/ambience\.js/.test(n)) || '/src/lib/ambience.js'); m.stopSound(true); });
  // l'écran de concentration fonctionne toujours (choix d'une ambiance)
  await p.goto('http://localhost:5173/#/focus'); await p.waitForTimeout(800);
  ok(await p.locator('text=Pluie').count() >= 1, 'écran Concentration : ambiances listées');
  ok(!errs.length, `aucune erreur ${errs.join(' | ')}`);
  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK');
})();
