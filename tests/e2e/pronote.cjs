// v1.67 : Pronote. Le vrai code du relais tourne ici, entre l'appli et un faux serveur Pronote.
const { chromium } = require('playwright');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const faux = require('../lib/fauxpronote.cjs');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/', R = 'https://epsilon.essai.workers.dev';
const D = path.join(OUT, 'shots-pronote'); fs.mkdirSync(D, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const NOW = new Date('2027-01-05T07:30:00');

(async () => {
  const lessons = (monday) => (monday > '2027-01-15' ? [] : [
    { day: 1, start: '08:00', blocks: 4, subject: 'MATHEMATIQUES', who: 'PROF A', room: 'B12' },
    { day: 1, start: '10:00', blocks: 4, subject: 'EDUCATION PHYSIQUE ET SPORTIVE', room: 'Gymnase' },
    { day: 1, start: '14:00', blocks: 4, subject: 'PHYSIQUE-CHIMIE', who: 'PROF B', room: 'C3', ...(state.off ? { cancelled: true, status: 'Prof. absent' } : {}) }]);
  const state = { off: false, more: [] };
  const f = faux({ version: '2026.2.5', lessons, grades: (p) => (p === 'Semestre 1' ? [{ subject: 'MATHEMATIQUES', date: '12/11/2026', note: '13,5', title: 'DS 2 Intégrales', avg: '9,8', coef: 2 }, { subject: 'PHYSIQUE-CHIMIE', date: '20/11/2026', note: '11', title: 'DS optique' }, { subject: 'INFORMATIQUE', date: '02/12/2026', note: '17', title: 'TP noté' }, ...state.more] : []) });
  let worker = null, deployed = false;
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'] });
  await c.clock.setFixedTime(NOW);
  await c.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app']) localStorage.setItem(k, '1'); });
  await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/, (r) => r.abort());
  await c.route(`${R}/**`, async (route) => {
    const q = route.request();
    if (!deployed) { await route.fulfill({ status: 200, body: 'Hello World!', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }); return; }
    const real = globalThis.fetch;
    globalThis.fetch = async (url, o) => { const r = f.handle({ url, method: o.method, body: o.body, headers: o.headers }); return new Response(r.text, { status: r.status }); };
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), ...(q.method() === 'POST' ? { body: q.postData() } : {}) }));
    const body = await r.text(); globalThis.fetch = real;
    await route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body });
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  const shot = (n) => p.screenshot({ path: path.join(D, `${n}.png`) });
  const conf = () => p.evaluate(() => JSON.parse(localStorage.getItem('braise-pronote') || '{}'));
  const text = (sel = '.main') => p.locator(sel).innerText();

  // --- relais
  await p.goto(`${U}#/settings`);
  await p.locator('a[href="#/pronote"]').tap();
  await p.getByText('Installer le relais').waitFor();
  await shot('1-relais');
  await p.getByRole('button', { name: 'Copier le code' }).tap();
  await p.getByRole('button', { name: 'Code copié' }).waitFor();
  const code = await p.evaluate(() => navigator.clipboard.readText()), draft = (await conf()).draftKey;
  ok(code.includes(createHash('sha256').update(draft).digest('hex')) && !code.includes(draft) && !/__[A-Z]+__/.test(code), 'code du relais : empreinte de la clé, jamais la clé');
  worker = (await import(`data:text/javascript,${encodeURIComponent(code)}`)).default;
  const url = p.getByLabel('Adresse du relais');
  await url.fill('bonjour'); await p.getByRole('button', { name: 'Tester mon relais' }).tap();
  ok(/workers\.dev/.test(await text('.pn-err')), 'adresse fausse : expliqué');
  await url.fill('epsilon.essai.workers.dev'); await p.getByRole('button', { name: 'Tester mon relais' }).tap();
  await p.getByText('n’a pas été remplacé').waitFor({ timeout: 5000 });
  ok(true, 'code pas encore collé chez Cloudflare : expliqué');
  deployed = true;
  await p.getByRole('button', { name: 'Tester mon relais' }).tap();
  await p.getByText('Ton relais est prêt').waitFor();
  ok((await conf()).relay?.url === R, 'relais enregistré');
  await p.getByText('Continuer sur mon téléphone').tap();
  ok(await p.locator('.pn-qr').isVisible(), 'QR code pour passer le relais au téléphone');
  await p.waitForTimeout(400); await shot('2-connexion');

  // --- QR code (en photo, comme une capture d'écran)
  const png = async (t, name) => { // dessiné par l'appli elle-même
    const s = await p.evaluate(async (x) => { const q = await import('/src/lib/qr.js'); const bl = await q.qrPng(q.qrMatrix(x), { scale: 6 }); return [...new Uint8Array(await bl.arrayBuffer())]; }, t);
    const file = path.join(D, name); fs.writeFileSync(file, Buffer.from(s)); return file;
  };
  const scan = async (file) => { await p.getByRole('button', { name: /^(Scanner (le|un nouveau) QR code|Relais déjà)/ }).first().tap(); await p.locator('.overlay input[type=file]').setInputFiles(file); };
  await scan(await png('https://exemple.fr', 'q0.png'));
  await p.getByText('Ce n’est pas un QR code de connexion Pronote').waitFor();
  ok(true, 'autre QR code : refusé avec une explication');
  await p.locator('.overlay input[type=file]').setInputFiles(await png(f.qr(), 'q1.png'));
  const pin = p.getByLabel('Code à 4 chiffres'), go = p.getByRole('button', { name: 'Se connecter' });
  await pin.fill('99a999');
  ok((await pin.inputValue()) === '9999', '4 chiffres au plus, rien d’autre');
  await go.tap(); await p.locator('.overlay .pn-err').waitFor();
  ok(/4 chiffres|reconna/.test(await text('.overlay .pn-err')), 'mauvais code : expliqué, on peut recommencer');
  await shot('3-code');
  await pin.fill('1234'); await go.tap();
  await p.getByText('TEST Élève').waitFor({ timeout: 8000 });
  await p.waitForTimeout(400); await shot('4-connecte');
  ok(/MPSI · mis à jour aujourd’hui à 07:30/.test(await text()), 'connecté : nom, classe et heure de mise à jour');
  const t1 = (await conf()).acc.token;

  // --- planning et notes
  await p.goto(`${U}#/planning`); await p.locator('.ev.course').first().waitFor();
  const plan = await text();
  ok(/Maths[\s\S]*PROF A · salle B12/.test(plan) && /EPS/.test(plan), 'cours, professeur et salle dans le planning');
  await p.goto(`${U}#/pronote`);
  const count = () => p.evaluate(() => new Promise((res) => { const o = indexedDB.open('braise'); o.onsuccess = () => { const g = o.result.transaction('kv').objectStore('kv').get('grades'); g.onsuccess = () => { o.result.close(); res((g.result || []).filter((x) => !x.deleted)); }; }; }));
  let g = await count();
  ok(g.length === 3 && g.some((x) => x.value === 13.5 && x.subject === 'maths' && x.classAvg === 9.8 && x.date === '2026-11-12'), `notes rangées (${g.length})`);
  state.off = true; state.more = [{ subject: 'MATHEMATIQUES', date: '18/12/2026', note: '15', title: 'DS 3' }];
  await p.getByRole('button', { name: 'Mettre à jour maintenant' }).tap();
  await p.getByText('1 nouvelle note sur Pronote').waitFor({ timeout: 8000 });
  ok(await p.getByText('2 cours annulés').isVisible(), 'cours annulé et nouvelle note annoncés');
  g = await count();
  const t2 = (await conf()).acc.token;
  ok(g.length === 4 && t2 !== t1, 'une seule note ajoutée, jeton renouvelé');
  await p.goto(`${U}#/planning`); await p.locator('.ev.off').first().waitFor();
  ok(/prof\. absent/.test(await text('.ev.off >> nth=0')), 'cours annulé barré dans le planning');
  await p.locator('.ev.off').first().scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await shot('5-planning');

  // --- mise à jour automatique : une fois par heure, pas plus
  const n0 = f.calls.length;
  await p.reload(); await p.waitForTimeout(4200);
  ok(f.calls.length === n0, 'relancée aussitôt : aucune demande à Pronote');
  await c.clock.setFixedTime(new Date(NOW.getTime() + 2 * 3600e3));
  await p.reload(); await p.waitForTimeout(5000);
  ok(f.calls.length > n0 && !(await conf()).error, 'deux heures après : mise à jour toute seule');

  // --- pannes
  f.set('ip'); await p.goto(`${U}#/pronote`); await p.getByRole('button', { name: 'Mettre à jour maintenant' }).tap();
  await p.locator('.main .pn-err').waitFor();
  ok(/bloqué ton relais/.test(await text('.main .pn-err')) && (await count()).length === 4, 'relais bloqué : dit clairement, rien n’est perdu');
  f.set('ok'); f.kill(); await p.getByRole('button', { name: 'Mettre à jour maintenant' }).tap();
  await p.getByRole('button', { name: 'Scanner un nouveau QR code' }).waitFor({ timeout: 8000 });
  await p.waitForTimeout(300); await shot('6-perime');
  await scan(await png(f.qr(), 'q2.png')); await pin.fill('1234'); await go.tap();
  await p.getByRole('button', { name: 'Mettre à jour maintenant' }).waitFor({ timeout: 8000 });
  ok((await count()).length === 4, 'reconnexion : aucune note en double');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne dépasse de l’écran');

  // --- déconnexion
  await p.getByRole('button', { name: 'Déconnecter Pronote' }).tap(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Déconnecter', exact: true }).tap();
  await p.getByText('Ton relais est prêt').waitFor();
  const end = await conf();
  ok(!end.acc && end.relay && !JSON.stringify(end).includes('|') && (await count()).length === 4, 'déconnecté : jeton effacé, relais et notes gardés');
  await p.goto(`${U}#/planning`); await p.waitForTimeout(600);
  ok((await p.locator('.ev.course').count()) === 0, 'les cours de Pronote ont quitté le planning');
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'TOUT OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.stack.slice(0, 900)); process.exit(1); });
