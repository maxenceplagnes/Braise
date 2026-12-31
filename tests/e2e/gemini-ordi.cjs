// Gemini sur ordinateur : consigne et énoncé en un seul collage ; avec une clé, la correction arrive seule.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const { writePdf } = require('./pdf.cjs'); const OUT = require('./out.cjs');
const U = process.env.U || 'http://localhost:5173/';
let fails = 0; const ok = (c, m, x = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m} ${c ? '' : x}`); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 850 }, deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'] });
  await c.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app', 'braise-tour-invite']) localStorage.setItem(k, '1'); localStorage.setItem('braise-nouveautes', '9.0'); });
  await c.route(/googleapis|gstatic|firebaseio|pcloud/, (r) => r.abort());
  // faux site Gemini : une zone de message qui note ce qu'on y colle
  await c.route('https://gemini.google.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<div id="z" contenteditable autofocus></div><script>window.got=[];z.focus();document.addEventListener("paste",async(e)=>{e.preventDefault();for(const i of e.clipboardData.items){if(i.kind==="file"){const m=await createImageBitmap(i.getAsFile());got.push(["image",m.width,m.height])}else got.push([i.type])}})</script>' }));
  let calls = 0; await c.route('https://generativelanguage.googleapis.com/**', (r) => {
    if (/\/models\?/.test(r.request().url())) return r.fulfill({ json: { models: [{ name: 'models/gemini-9.9-flash', supportedGenerationMethods: ['generateContent'] }] } });
    calls++; return r.fulfill({ contentType: 'text/event-stream', body: `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: '## Idée clé\nOn calcule $|z| = \\sqrt{2}$.' }] } }] })}\r\n\r\n` });
  });
  const p = await c.newPage(); p.setDefaultTimeout(12000); let SU = '';
  p.on('request', (r) => { if (/\/src\/lib\/store\.js/.test(r.url())) SU = r.url(); }); p.on('pageerror', (e) => { fails++; console.log('PAGEERROR', e.message); });
  await p.goto(U + '#/library?import=1'); await p.waitForTimeout(1000);
  await p.setInputFiles('.sheet input[type=file]', [writePdf(path.join(OUT, 'gem.pdf'), 3, 3)]); await p.getByText('Parfait').click({ timeout: 60000 });
  await p.evaluate(`import('${SU}').then((m) => m.updateSettings({ sober: false }))`);
  await p.goto(U + '#/session'); const btn = p.locator('.gemini-btn').first(); await btn.waitFor();
  const types = () => p.evaluate(async () => (await navigator.clipboard.read()).flatMap((i) => i.types));
  // 1. sans clé : un appui, un collage
  let [g] = await Promise.all([c.waitForEvent('page'), btn.click()]); await g.waitForLoadState();
  ok(/gemini\.google\.com/.test(g.url()), 'un seul appui ouvre Gemini'); await g.bringToFront(); await g.locator('#z').click(); await g.keyboard.press('Control+V'); await g.waitForTimeout(500);
  const got = await g.evaluate('window.got'); ok(got.length === 1 && got[0][0] === 'image' && got[0][1] >= 1200 && got[0][2] > 450, 'un seul Ctrl+V : une image avec la consigne et l’énoncé', JSON.stringify(got)); ok(await g.evaluate('window.opener') === null, 'l’onglet ouvert ne peut pas agir sur Epsilon'); await g.close(); await p.bringToFront();
  const t = await types(); ok(t.length === 1 && t[0] === 'image/png', 'presse-papiers : seulement l’image', t.join());
  const data = await p.evaluate(async () => { const [i] = await navigator.clipboard.read(); const bl = await i.getType('image/png'); return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(bl); }); });
  fs.writeFileSync(path.join(OUT, 'gemini-image.png'), Buffer.from(data, 'base64'));
  const sheet = p.locator('.sheet'); ok(/copiés ensemble/.test(await sheet.innerText()) && !/Copier la consigne/.test(await sheet.innerText()), 'la feuille n’a plus d’étape « copier la consigne »'); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, 'gemini-ordi.png') });
  const w = await p.evaluate(`import('${U}src/lib/gemini.js').then((m) => { const text = m.geminiPrompt({ num: 4 }, { subjectId: 'physique', title: 'Oscillateurs' }), out = m.wrapLines(text, (x) => x.length, 60), flat = (x) => x.replace(/\\s+/g, ' '); return [out.every((l) => l.length <= 60), flat(out.join(' ')) === flat(text), out.length > 10]; })`);
  ok(w.every(Boolean), 'consigne : aucun mot perdu, aucune ligne qui dépasse', w.join());
  // 2. une clé enregistrée ici : la correction part aussitôt
  await sheet.locator('summary').click(); await sheet.locator('input[type=password]').fill('AIzaTEST'); await sheet.getByRole('button', { name: 'Enregistrer', exact: true }).click(); await sheet.locator('.gem-answer .katex').waitFor(); ok(calls === 1, 'clé enregistrée : la correction s’affiche sans autre appui', calls);
  await sheet.getByRole('button', { name: 'Effacer' }).click(); await sheet.getByRole('button', { name: 'Fermer' }).last().click();
  await btn.click(); await sheet.locator('.gem-answer .katex').waitFor(); ok(calls === 2 && c.pages().length === 1, 'avec une clé : un appui, la correction arrive dans Epsilon', calls); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, 'gemini-auto.png') });
  await sheet.getByRole('button', { name: 'Fermer' }).last().click(); await btn.click(); await sheet.locator('.gem-answer .katex').waitFor(); await p.waitForTimeout(400); ok(calls === 2, 'déjà corrigé : on relit sans redemander', calls); await sheet.getByRole('button', { name: 'Fermer' }).last().click();
  [g] = await Promise.all([c.waitForEvent('page'), p.locator('.gemini-more').first().click()]); await g.close(); await p.bringToFront(); await sheet.waitFor(); ok(/copiés ensemble/.test(await sheet.innerText()), 'le site Gemini reste à un appui'); await sheet.getByRole('button', { name: 'Fermer' }).last().click();
  // 3. copie refusée et onglet bloqué : on le dit, et l'image s'enregistre
  await p.evaluate(() => { localStorage.removeItem('braise-gemini-key'); navigator.clipboard.write = () => Promise.reject(new Error('non')); window.open = () => null; });
  await p.reload(); await btn.waitFor(); await p.evaluate(() => { navigator.clipboard.write = () => Promise.reject(new Error('non')); window.open = () => null; indexedDB.databases(); });
  await btn.click(); await p.waitForTimeout(700); const txt = await sheet.innerText();
  if (/refusé la copie/.test(txt)) { const [d] = await Promise.all([p.waitForEvent('download'), sheet.getByRole('button', { name: 'Enregistrer l’image' }).click()]); ok(d.suggestedFilename() === 'exercice-gemini.png', 'copie refusée : l’image s’enregistre'); ok(await sheet.locator('.btn.primary', { hasText: 'Ouvrir Gemini' }).count() === 1, 'onglet bloqué : bouton pour l’ouvrir'); } else ok(false, 'copie refusée : prévenu', txt);
  // 4. photo de ma copie et emploi du temps : un seul collage aussi
  await p.reload(); await btn.waitFor(); const photo = path.join(OUT, 'gemini-image.png');
  await p.locator('input[type=file][accept*="image"]').first().setInputFiles(photo); await p.locator('.copy-cmp').click();
  [g] = await Promise.all([c.waitForEvent('page'), sheet.locator('button', { hasText: /Gemini/ }).first().click()]); await g.waitForLoadState(); await g.locator('#z').click(); await g.keyboard.press('Control+V'); await g.waitForTimeout(600);
  const g2 = await g.evaluate('window.got'); ok(g2.length === 1 && g2[0][0] === 'image' && g2[0][2] > got[0][2] * 1.5, 'ma copie : consigne, énoncé et photo en un collage', JSON.stringify(g2)); await g.close(); await p.bringToFront();
  await p.goto(U + '#/edt'); await p.waitForTimeout(600); const imp = p.locator('button', { hasText: /photo|Importer/i }).first();
  if (await imp.count()) { await imp.click(); await sheet.locator('input[type=file]').first().setInputFiles(photo); [g] = await Promise.all([c.waitForEvent('page'), sheet.getByRole('button', { name: /Envoyer à Gemini/ }).click()]); await g.waitForLoadState(); await g.locator('#z').click(); await g.keyboard.press('Control+V'); await g.waitForTimeout(600); const g3 = await g.evaluate('window.got'); ok(g3.length === 1 && g3[0][0] === 'image', 'emploi du temps : l’image et la consigne en un collage', JSON.stringify(g3)); } else ok(false, 'emploi du temps : bouton introuvable', await p.locator('main, .app').first().innerText());
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'TOUT OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 700)); process.exit(1); });
