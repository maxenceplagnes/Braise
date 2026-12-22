// v1.31 : barre du bas à 5 onglets (Classe toujours là), rejoindre par code / QR code (caméra et photo),
// pseudos uniques, durée de concentration réglable.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const fs = require('fs');
const { execFileSync } = require('child_process');
const U = 'http://localhost:5173/';
const S = OUT;
const D = S + '/shots18/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const MOCK = {
  watchAuth: `(cb) { if (!window.__noUser) setTimeout(() => cb({ uid: 'u1', name: 'Testeur Dupont', email: 't@example.com', photo: null }), 150); else setTimeout(() => cb(null), 150); return () => {}; }`,
  syncNow: `(uid, local) { return { logs: [], kv: local.kv, docs: [], deleted: [], lastPull: 1, pushedLogIds: [], toFetch: [] }; }`,
  enterClass: `(code, user, name) { (window.__enter = window.__enter || []).push(code); return { cls: { code, name: name || 'MPSI test', owner: 'u2', admins: ['u2'], banned: [] }, status: 'ok' }; }`,
  getClass: `(code) { return { code, name: 'MPSI test', owner: 'u2', admins: ['u2'], banned: [] }; }`,
  listClassDocs: `() { return []; }`,
  publishMember: `() {}`,
  listMembers: `() { return []; }`,
  watchMessages: `() { return () => {}; }`,
  watchQuizzes: `() { return () => {}; }`,
  claimPseudo: `(uid, name, prev) { (window.__claims = window.__claims || []).push([name, prev || '']); if (['pris', 'pris2'].includes(pseudoKey(name))) { const e = new Error('Ce pseudo est déjà pris.'); e.code = 'pseudo/taken'; throw e; } }`,
};
const SE = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/${f}\\.js/.test(n)))`;

(async () => {
  const b = await chromium.launch();
  const mk = async (opts = {}, { browser = b, init } = {}) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...opts });
    await c.addInitScript(() => { localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1'); });
    if (init) await c.addInitScript(init);
    await c.route(/\/src\/lib\/sync\.js/, async (route) => {
      const res = await route.fetch();
      let body = await res.text();
      for (const [name, impl] of Object.entries(MOCK)) {
        const re = new RegExp(`export async function ${name}\\(`);
        if (!re.test(body)) throw new Error('absent: ' + name);
        body = body.replace(re, `export async function ${name}${impl}\nasync function __orig_${name}(`);
      }
      await route.fulfill({ response: res, body });
    });
    await c.route(/example\.com|googleapis|gstatic|firebaseio/, (r) => r.abort());
    const p = await c.newPage();
    p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
    await p.goto(U); await p.waitForTimeout(1200);
    return p;
  };
  const ev = (p, mod, body) => p.evaluate(`${SE(mod)}.then((m) => { ${body} })`);

  // ---------------- 1. barre du bas : 5 onglets, Classe même sans classe ; Stats depuis l'accueil
  let p = await mk();
  const tabs = await p.locator('.nav > a').evaluateAll((as) => as.filter((a) => a.getBoundingClientRect().width > 0).map((a) => a.textContent.trim()));
  ok(JSON.stringify(tabs) === JSON.stringify(['Aujourd’hui', 'Fiches', 'Outils', 'Colle', 'Classe']), `téléphone : 5 onglets (${tabs.join(', ')})`);
  await p.screenshot({ path: D + 'v131-home.png' });
  await p.click('.stats-btn'); await p.waitForTimeout(500);
  ok(/#\/stats/.test(p.url()) && await p.locator('.page-head h1').count() > 0, 'accueil → bouton Statistiques');

  // ---------------- 2. Classe sans classe : code
  await p.click('.nav a[href="#/classe"]'); await p.waitForTimeout(600);
  ok(await p.locator('.join-card').count() === 1, 'onglet Classe sans classe : rejoindre');
  ok(await p.locator('.join-go').isDisabled(), 'Rejoindre grisé sans code');
  await p.screenshot({ path: D + 'v131-join.png' });
  await p.fill('.join-card input', 'abcd-efgh-jk');
  ok(!(await p.locator('.join-go').isDisabled()), 'code saisi → Rejoindre actif');
  await p.click('.join-go'); await p.waitForTimeout(900);
  const code1 = await ev(p, 'store', 'return m.getState().kv.settings.classCode');
  ok(code1 === 'ABCDEFGHJK', `classe rejointe par code (${code1})`);
  ok(await p.locator('.join-card').count() === 0 && await p.locator('.chat-head').count() === 1, 'l’onglet Classe montre la classe');

  // image de QR code d'une autre classe (pour la photo et la caméra)
  const LINK = 'https://maxenceplagnes.github.io/Braise/#/join?c=QRTE5T2345&n=MPSI%203%20%C3%A9t%C3%A9';
  const b64 = await p.evaluate(`import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/qr\\.js/.test(n)) || '/src/lib/qr.js').then(async (m) => { const blob = await m.qrPng(m.qrMatrix(${JSON.stringify(LINK)}), { caption: 'MPSI 3' }); const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (const x of buf) s += String.fromCharCode(x); return btoa(s); })`);
  fs.writeFileSync(S + '/qr-invite.png', Buffer.from(b64, 'base64'));
  // photo prise de travers et réduite (comme une vraie photo)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', S + '/qr-invite.png', '-vf', 'scale=420:-1,pad=640:640:110:60:0xd8d2c4,rotate=0.12:fillcolor=0xd8d2c4', S + '/qr-photo.png']);
  await p.context().close();

  // ---------------- 3. QR code depuis une photo (pas de caméra), sans BarcodeDetector → jsQR
  p = await mk({}, { init: () => { delete window.BarcodeDetector; } });
  await p.goto(U + '#/classe'); await p.waitForTimeout(600);
  await p.click('.join-scan'); await p.waitForTimeout(1500);
  const camState = await p.locator('.qr-cam').getAttribute('class');
  ok(/nocam|denied|live|start/.test(camState), `feuille de scan ouverte (${camState})`);
  await p.screenshot({ path: D + 'v131-scan-nocam.png' });
  // un QR code qui n'est pas une invitation
  const other = await p.evaluate(`import('/src/lib/qr.js').then(async (m) => { const blob = await m.qrPng(m.qrMatrix('https://example.org/menu')); const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (const x of buf) s += String.fromCharCode(x); return btoa(s); })`);
  await p.setInputFiles('.sheet input[type=file]', { name: 'autre.png', mimeType: 'image/png', buffer: Buffer.from(other, 'base64') });
  await p.waitForTimeout(1500);
  ok(/pas une invitation/.test(await p.locator('.qr-hint').innerText().catch(() => '')), 'QR code étranger : refusé');
  await p.setInputFiles('.sheet input[type=file]', S + '/qr-photo.png');
  await p.waitForTimeout(2000);
  const st3 = await ev(p, 'store', 'const s = m.getState().kv.settings; return [s.classCode, s.className]');
  ok(st3[0] === 'QRTE5T2345' && st3[1] === 'MPSI 3 été', `photo du QR code → classe rejointe (${st3})`);
  ok(await p.locator('.sheet').count() === 0, 'feuille refermée');
  await p.context().close();

  // ---------------- 4. caméra (fausse caméra qui filme le QR code)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', S + '/qr-photo.png', '-t', '3', '-r', '10', '-vf', 'scale=640:640,pad=854:640:107:0:0xd8d2c4,format=yuv420p', S + '/qr-cam.y4m']);
  const bc = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${S}/qr-cam.y4m`] });
  p = await mk({ permissions: ['camera'] }, { browser: bc });
  ok(await p.evaluate(() => 'BarcodeDetector' in window).then((x) => { console.log('     (BarcodeDetector :', x, ')'); return true; }), 'navigateur prêt');
  await p.goto(U + '#/classe'); await p.waitForTimeout(600);
  await p.click('.join-scan');
  await p.waitForFunction(() => !document.querySelector('.sheet'), null, { timeout: 15000 }).catch(() => {});
  const st4 = await ev(p, 'store', 'return m.getState().kv.settings.classCode');
  ok(st4 === 'QRTE5T2345', `caméra → QR code lu, classe rejointe (${st4})`);
  await p.context().close();
  // capture de la caméra en direct (sans QR code lisible : vidéo factice par défaut)
  const bc2 = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  p = await mk({ permissions: ['camera'] }, { browser: bc2 });
  await p.goto(U + '#/classe'); await p.waitForTimeout(600);
  await p.click('.join-scan'); await p.waitForTimeout(2000);
  ok(/live/.test(await p.locator('.qr-cam').getAttribute('class')), 'caméra en direct + cadre de visée');
  await p.screenshot({ path: D + 'v131-scan-live.png' });
  await p.context().close(); await bc.close(); await bc2.close();

  // ---------------- 5. pas connecté : rejoindre quand même, puis se connecter
  p = await mk({}, { init: () => { window.__noUser = true; } });
  await p.goto(U + '#/classe'); await p.waitForTimeout(600);
  ok(await p.locator('.join-card').count() === 1, 'sans compte : rejoindre proposé');
  await p.fill('.join-card input', 'ZZZZ2222YY'); await p.click('.join-go'); await p.waitForTimeout(600);
  ok(await p.locator('.google-btn').count() === 1 && /Connecte-toi/.test(await p.locator('.main').innerText()), 'puis « Connecte-toi » pour entrer');
  await p.context().close();

  // ---------------- 6. pseudos uniques
  p = await mk();
  await p.goto(U + '#/settings?p=compte'); await p.waitForTimeout(700);
  const hasEditor = await p.locator('input[aria-label="Pseudo"]').count();
  if (!hasEditor) { await p.click('.set-av').catch(() => {}); await p.waitForTimeout(500); }
  const inp = p.locator('input[aria-label="Pseudo"]').first();
  await inp.fill('Pris'); await inp.press('Enter'); await p.waitForTimeout(600);
  ok(/déjà pris/.test(await p.locator('.pseudo-err').innerText().catch(() => '')), 'pseudo déjà pris : refusé');
  ok(!(await ev(p, 'store', 'return m.getState().kv.settings.displayName')), 'pseudo non enregistré');
  await p.screenshot({ path: D + 'v131-pseudo-pris.png' });
  await inp.fill('Max P.'); await inp.press('Enter'); await p.waitForTimeout(600);
  ok(await ev(p, 'store', 'return m.getState().kv.settings.displayName') === 'Max P.' && await p.locator('.pseudo-err').count() === 0, 'pseudo libre : enregistré');
  const claims = await p.evaluate(() => window.__claims);
  ok(JSON.stringify(claims.at(-1)) === JSON.stringify(['Max P.', '']), `réservé, ancien libéré (${JSON.stringify(claims)})`);
  // pseudo choisi avant (autre appareil / hors connexion) déjà pris : retiré à la synchro
  await ev(p, 'store', `localStorage.removeItem('braise-pseudo-ok'); m.updateSettings({ displayName: 'PRIS' }); return m.syncNow()`);
  await p.waitForTimeout(800);
  await p.waitForTimeout(300);
  ok(await ev(p, 'store', 'return m.getState().kv.settings.displayName') === 'PRIS 3' && await p.locator('.toast:has-text("PRIS 3")').count() === 1, 'pseudo en double découvert à la synchro : variante libre « PRIS 3 » + message');
  ok(String(await ev(p, 'store', 'return localStorage.getItem("braise-pseudo-ok")')).endsWith('|pris3'), 'variante marquée réservée');
  await p.screenshot({ path: D + 'v133-pseudo-double.png' });
  const keys = await ev(p, 'sync', 'return [m.pseudoKey("Max P."), m.pseudoKey("max p"), m.pseudoKey("Élodie"), m.pseudoKey("elodie"), m.pseudoKey("🔥🔥")]');
  ok(keys[0] === keys[1] && keys[2] === keys[3] && keys[4] && !keys[4].includes('/'), `clés : ${keys.join(' | ')}`);
  await p.context().close();

  // ---------------- 7. concentration : durée réglable
  p = await mk();
  await p.goto(U + '#/focus'); await p.waitForTimeout(600);
  await p.click('.focus-presets button:has-text("Perso")'); await p.waitForTimeout(200);
  ok(await p.locator('.min-stepper').count() === 2, 'Perso : réglage concentration + pause');
  await p.click('button[aria-label="Concentration : plus"]'); await p.waitForTimeout(150);
  ok(/35:00/.test(await p.locator('.focus-time').innerText()), `+ : 35 min (${await p.locator('.focus-time').innerText()})`);
  const w = p.locator('input[aria-label="Concentration (minutes)"]');
  await w.fill('37'); await w.press('Enter'); await p.waitForTimeout(200);
  ok(/37:00/.test(await p.locator('.focus-time').innerText()), 'durée tapée : 37 min');
  await p.click('button[aria-label="Concentration : moins"]'); await p.waitForTimeout(150);
  ok(/35:00/.test(await p.locator('.focus-time').innerText()), '− : arrondi au multiple de 5 (35)');
  const pb = p.locator('input[aria-label="Pause (minutes)"]');
  await pb.fill('500'); await pb.press('Enter'); await p.waitForTimeout(200);
  ok(await pb.inputValue() === '60', 'pause bornée à 60 min');
  await p.locator('.focus-main').screenshot({ path: D + 'v131-focus.png' });
  await p.reload(); await p.waitForTimeout(800);
  ok(/35:00/.test(await p.locator('.focus-time').innerText()) && await p.locator('.focus-presets button.on').innerText() === 'Perso', 'gardé après rechargement');
  await p.click('.focus-main button.primary'); await p.waitForTimeout(400);
  const total = await p.evaluate(() => JSON.parse(localStorage.getItem('braise-focus')).total);
  ok(total === 35 * 60000, `séance lancée pour 35 min (${total / 60000})`);
  await p.context().close();

  // ---------------- 8. ordinateur : Stats dans la barre latérale
  p = await mk({ viewport: { width: 1280, height: 860 }, isMobile: false, hasTouch: false });
  const side = await p.locator('.nav > a').evaluateAll((as) => as.filter((a) => a.getBoundingClientRect().width > 0).map((a) => a.textContent.trim()));
  ok(side.includes('Stats') && side.includes('Classe'), `ordinateur : ${side.join(', ')}`);
  await p.goto(U + '#/classe'); await p.waitForTimeout(600);
  await p.screenshot({ path: D + 'v131-join-desk.png' });
  await p.context().close();

  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK');
})();
