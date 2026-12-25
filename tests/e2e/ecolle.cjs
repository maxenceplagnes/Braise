// v1.70 : e-colle relié avec ses identifiants, par le vrai code du relais et un faux serveur e-colle.
const { chromium } = require('playwright');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const faux = require('../lib/fauxecolle.cjs');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/', R = 'https://epsilon.essai.workers.dev', KEY = 'd'.repeat(48);
const D = path.join(OUT, 'shots-ecolle'); fs.mkdirSync(D, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const notes = () => [
  { m: 'Mathématiques', d: '2026-12-14', who: 'Jeanne DOE', t: 'Suites Réelles', n: 14, c: 'Bon cours.\nRevoir les <limites> & les bornes' },
  { m: 'Physique', d: '2026-11-19', who: 'Paul ROE', t: '', n: 9, c: '' },
  { m: 'Anglais', d: '2026-11-10', who: 'Ann POE', t: '', n: 22, c: '' },
  { m: 'Mathématiques', d: '2026-10-05', who: 'Jeanne DOE', t: 'Complexes', n: 21, c: 'À reprendre' }];
const results = [{ m: 'Mathématiques', rank: 3, avg: 14, cls: 11.24, min: 14, max: 14, n: 1 }, { m: 'Physique', rank: 0, avg: 9, cls: 10.5, min: 9, max: 9, n: 1 }];

/** Les parcours avancent ensemble, mais le relais simulé remplace fetch : un seul appel à la fois. */
let line = Promise.resolve();
const one = (job) => { const p = line.then(job); line = p.catch(() => {}); return p; };
async function run(b, app, broken = false) {
  const T = broken ? 'accès applis en panne' : app ? 'accès applis' : 'pages du site', f = faux({ app, broken, notes: notes(), results });
  const src = fs.readFileSync(path.join(__dirname, '../../relais/pronote-worker.js'), 'utf8').replace('__EMPREINTE__', createHash('sha256').update(KEY).digest('hex')).replace('__ORIGINE__', 'http://localhost:5173');
  const worker = (await import(`data:text/javascript,${encodeURIComponent(src)}`)).default;
  let old = app && !broken, bodies = ''; // premier passage : relais installé avant e-colle
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write'] });
  await c.clock.setFixedTime(new Date('2027-01-05T07:30:00'));
  await c.addInitScript(([url, key]) => { for (const x of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app']) localStorage.setItem(x, '1'); if (!localStorage.getItem('braise-pronote')) localStorage.setItem('braise-pronote', JSON.stringify({ relay: { url, key }, draftKey: 'f'.repeat(48) })); }, [R, KEY]);
  await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/, (r) => r.abort());
  await c.route(`${R}/**`, async (route) => {
    const q = route.request();
    const d = q.method() === 'POST' ? JSON.parse(q.postData()) : {};
    const cors = { 'Access-Control-Allow-Origin': 'http://localhost:5173' };
    if (old && d.test) return route.fulfill({ status: 200, headers: cors, body: '{"relais":"epsilon","v":1}' });
    const { r, body } = await one(async () => {
      const real = globalThis.fetch;
      globalThis.fetch = async (url, o) => { const r = f.handle({ url, method: o.method, body: o.body, headers: o.headers }); return new Response(r.text, { status: r.status, headers: r.cookies.map((x) => ['Set-Cookie', x]) }); };
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), ...(q.method() === 'POST' ? { body: q.postData() } : {}) }));
    const body = await r.text();
      globalThis.fetch = real;
      return { r, body };
    });
    bodies += body;
    await route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body });
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  const shot = (n) => p.screenshot({ path: path.join(D, `${n}.png`) });
  const conf = () => p.evaluate(() => JSON.parse(localStorage.getItem('braise-ecolle') || '{}'));
  await p.goto(`${U}#/settings`); await p.locator('a[href="#/ecolle"]').waitFor(); await p.locator('a[href="#/ecolle"]').tap();
  if (old) {
    await p.getByText('Le relais doit être mis à jour').waitFor(); await p.waitForTimeout(400); await shot('1-relais');
    await p.getByRole('button', { name: 'Copier le nouveau code' }).tap(); await p.waitForTimeout(200);
    const code = await p.evaluate(() => navigator.clipboard.readText());
    ok(code.includes(createHash('sha256').update(KEY).digest('hex')) && code.includes('joffre.alwaysdata.net'), 'nouveau code : même clé, e-colle en plus');
    await p.getByRole('button', { name: 'C’est fait, vérifier' }).tap();
    await p.getByText('utilise encore l’ancien code').waitFor(); old = false;
    await p.getByRole('button', { name: 'C’est fait, vérifier' }).tap();
  }
  await p.getByText('Tes identifiants e-colle').waitFor();
  const login = async (pass) => { await p.getByLabel('Identifiant').fill('eleve1 '); await p.getByLabel('Mot de passe').fill(pass); await p.getByRole('button', { name: 'Se connecter' }).tap(); };
  await login('faux'); await p.getByText('refusé par e-colle').waitFor({ timeout: 6000 });
  ok(await p.getByLabel('Mot de passe').inputValue() === '' && !(await conf()).acc, `${T} : mauvais mot de passe dit clairement`);
  await shot('2-connexion');
  await login(f.opts.pass);
  await p.getByText('Mes moyennes de colles').waitFor({ timeout: 6000 }); await p.waitForTimeout(500); await shot(`3-relie-${app ? 'app' : 'site'}`);
  const txt = (await p.locator('.ec-list').innerText()).replace(/\s+/g, ' ');
  ok(/Mathématiques.*classe 11,2.*3 ?e de la classe.*14/.test(txt) && /Physique.*classe 10,5.*9/.test(txt), `${T} : moyennes et rang`);
  const store = await p.evaluate(() => JSON.stringify({ ...localStorage }));
  const cookie = await p.evaluate(() => document.cookie);
  ok(!store.includes(f.opts.pass.slice(0, 6)) && !cookie, `${T} : mot de passe gardé nulle part`);
  ok(!/Se&cret|Se%26cret/.test(bodies), `${T} : le relais ne renvoie jamais le mot de passe`);
  if (broken) { // sans bilan, les notes arrivent quand même ; tout en panne : c'est dit, avec l'étape
    f.opts.noBilan = true;
    await p.getByRole('button', { name: 'Mettre à jour maintenant' }).tap(); await p.getByText('e-colle est à jour').waitFor({ timeout: 9000 });
    ok((await conf()).res.length === 2, `${T} : bilan en panne, les dernières moyennes restent`);
  }
  await p.getByText('Voir toutes mes colles').tap();
  await p.locator('.list-item.as-btn').first().waitFor({ timeout: 8000 }); await p.waitForTimeout(400); await shot('4-suivi');
  const hist = await p.locator('.list-item.as-btn').allInnerTexts();
  ok(hist.length === 3 && /14\/20/.test(hist[0]) && /9\/20/.test(hist[1]) && !/\/20/.test(hist[2]), `${T} : 3 colles dans l’ordre, absence ignorée (${hist.length})`);
  await p.locator('.list-item.as-btn').first().tap();
  const sheet = await p.locator('.overlay').innerText();
  ok(/Avec Jeanne DOE/.test(sheet) && /Revoir les <limites> & les bornes/.test(sheet), `${T} : colleur et commentaire`);
  await p.waitForTimeout(300); await shot('5-colle');
  await p.locator('.overlay').getByRole('button', { name: 'Fermer' }).tap();
  // nouvelle note et note corrigée
  f.opts.notes[1].n = 11; f.opts.notes.unshift({ m: 'Mathématiques', d: '2027-01-04', who: 'Jeanne DOE', t: 'Dérivation', n: 17, c: '' });
  await p.evaluate(() => { location.hash = '#/ecolle'; });
  await p.getByRole('button', { name: 'Mettre à jour maintenant' }).tap();
  await p.getByText('Une nouvelle colle').or(p.getByText('1 nouvelle colle')).first().waitFor({ timeout: 6000 });
  await p.evaluate(() => { location.hash = '#/stats?tab=grades'; }); await p.getByText('Dérivation', { exact: true }).locator('visible=true').first().waitFor({ timeout: 8000 });
  const g = await p.locator('main, .app').first().innerText();
  ok(/11/.test(g) && /Dérivation/.test(g), `${T} : la nouvelle note et la correction sont dans les notes`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${T} : rien ne dépasse`);
  // session expirée
  f.expire();
  await p.evaluate(() => { location.hash = '#/ecolle'; });
  await p.getByRole('button', { name: 'Mettre à jour maintenant' }).tap();
  await p.getByText('a expiré').waitFor({ timeout: 6000 });
  ok(await p.getByLabel('Identifiant').inputValue() === 'eleve1', `${T} : session expirée, on redemande juste le mot de passe`);
  await login(f.opts.pass); await p.getByText('Mes moyennes de colles').waitFor({ timeout: 6000 });
  await p.getByRole('button', { name: 'Déconnecter e-colle' }).tap(); await p.waitForTimeout(300);
  await p.locator('.overlay').getByRole('button', { name: 'Déconnecter' }).tap(); await p.getByText('Tes identifiants e-colle').waitFor();
  ok(!(await conf()).acc, `${T} : déconnexion, témoin effacé`);
  await c.close();
}
(async () => {
  const b = await chromium.launch();
  await Promise.all([run(b, true), run(b, false), run(b, true, true)]);
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'TOUT OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.stack.slice(0, 900)); process.exit(1); });
