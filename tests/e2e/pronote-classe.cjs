// v1.68 : un seul relais pour toute la classe. Un admin le partage, un camarade l'accepte et scanne son QR code.
const { chromium } = require('playwright');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const faux = require('../lib/fauxpronote.cjs');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/', R = 'https://epsilon.essai.workers.dev', KEY = 'c'.repeat(48);
const D = path.join(OUT, 'shots-pronote'); fs.mkdirSync(D, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const cloud = { links: [{ id: 'a', t: 'Cahier de textes', u: 'https://exemple.fr/' }] };
const MOCK = {
  watchAuth: `(cb) { setTimeout(() => cb({ uid: window.__uid, name: window.__uid === 'u1' ? 'Alex' : 'Sam', email: 'x@example.com', photo: null }), 100); return () => {}; }`,
  syncNow: `(uid, local) { return { logs: [], kv: local.kv, docs: [], deleted: [], lastPull: 1, pushedLogIds: [], toFetch: [] }; }`,
  getClass: `(code) { return { code, name: 'MPSI test', owner: 'u1', admins: ['u1'], banned: [], ...(await window.__cloud()) }; }`,
  enterClass: `(code) { return { cls: await getClass(code), status: 'ok' }; }`,
  updateClass: `(code, patch) { await window.__cloud(patch); }`,
  listMembers: `() { return [{ uid: 'u1', name: 'Alex' }, { uid: 'u2', name: 'Sam' }]; }`,
  listClassDocs: `() { return []; }`, publishMember: `() {}`, watchMessages: `() { return () => {}; }`, watchQuizzes: `() { return () => {}; }`, claimPseudo: `() {}`,
};

(async () => {
  const f = faux({ version: '2026.2.5', lessons: () => [{ day: 1, start: '08:00', blocks: 4, subject: 'MATHEMATIQUES', who: 'PROF A', room: 'B12' }], grades: (p) => (p === 'Semestre 1' ? [{ subject: 'MATHEMATIQUES', date: '12/11/2026', note: '13,5', title: 'DS 2' }] : []) });
  const code = fs.readFileSync(path.join(__dirname, '../../relais/pronote-worker.js'), 'utf8').replace('__EMPREINTE__', createHash('sha256').update(KEY).digest('hex')).replace('__ORIGINE__', 'http://localhost:5173');
  const worker = (await import(`data:text/javascript,${encodeURIComponent(code)}`)).default;
  const b = await chromium.launch();
  const device = async (uid, conf) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await c.clock.setFixedTime(new Date('2027-01-05T07:30:00'));
    await c.exposeFunction('__cloud', (patch) => { if (patch && 'links' in patch) { if (patch.links.length) cloud.links = patch.links; else delete cloud.links; } return cloud; });
    await c.addInitScript(([id, k]) => { window.__uid = id; for (const x of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app']) localStorage.setItem(x, '1'); if (k && !localStorage.getItem('braise-pronote')) localStorage.setItem('braise-pronote', JSON.stringify(k)); }, [uid, conf]);
    await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/, (r) => r.abort());
    await c.route(/\/src\/lib\/sync\.js/, async (route) => {
      const res = await route.fetch(); let body = await res.text();
      for (const [name, impl] of Object.entries(MOCK)) {
        const re = new RegExp(`export async function ${name}\\(`);
        if (!re.test(body)) throw new Error('absent: ' + name);
        body = body.replace(re, () => `export async function ${name}${impl}\nasync function __orig_${name}(`);
      }
      await route.fulfill({ response: res, body });
    });
    await c.route(`${R}/**`, async (route) => {
      const q = route.request(), real = globalThis.fetch;
      globalThis.fetch = async (url, o) => { const r = f.handle({ url, method: o.method, body: o.body, headers: o.headers }); return new Response(r.text, { status: r.status }); };
      const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), ...(q.method() === 'POST' ? { body: q.postData() } : {}) }));
      const body = await r.text(); globalThis.fetch = real;
      await route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body });
    });
    const p = await c.newPage();
    p.on('request', (r) => { if (/\/src\/lib\/store\.js/.test(r.url())) p.store = r.url(); });
    p.on('pageerror', (e) => { console.log('PAGEERROR', uid, e.message); fails++; });
    await p.goto(U); await p.locator('.app > .nav').waitFor(); await p.waitForTimeout(500);
    await p.evaluate(async (u) => { const m = await import(u); m.updateSettings({ classCode: 'ABCD1234EF', className: 'MPSI test', classAt: 1 }); await m.loadClassroom({ force: true }); }, p.store);
    return p;
  };
  const shot = (p, n) => p.screenshot({ path: path.join(D, `${n}.png`) });
  const go = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(500); };
  const conf = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('braise-pronote') || '{}'));
  const connect = async (p) => {
    const s = await p.evaluate(async (x) => { const q = await import('/src/lib/qr.js'); return [...new Uint8Array(await (await q.qrPng(q.qrMatrix(x), { scale: 6 })).arrayBuffer())]; }, f.qr());
    const file = path.join(D, 'qc.png'); fs.writeFileSync(file, Buffer.from(s));
    await p.getByRole('button', { name: 'Scanner le QR code Pronote' }).tap();
    await p.locator('.overlay input[type=file]').setInputFiles(file);
    await p.getByLabel('Code à 4 chiffres').fill('1234'); await p.getByRole('button', { name: 'Se connecter' }).tap();
    await p.getByText('TEST Élève').waitFor({ timeout: 8000 });
  };

  // --- celui qui a installé le relais
  const a = await device('u1', { relay: { url: R, key: KEY } });
  await go(a, '#/pronote');
  ok(!(await a.getByText('Partager mon relais').count()), 'pas de partage avant d’avoir réussi à se connecter soi-même');
  await connect(a);
  await a.getByRole('button', { name: 'Partager mon relais' }).tap();
  await a.getByText('vraie responsabilité').waitFor(); await a.waitForTimeout(400); await shot(a, 'c1-partage');
  ok(cloud.links.length === 1, 'rien n’est partagé avant la confirmation');
  await a.locator('.overlay').getByRole('button', { name: 'Partager avec MPSI test' }).tap();
  await a.getByText('Relais partagé avec MPSI test').waitFor({ timeout: 6000 });
  ok(cloud.links.length === 2 && cloud.links.some((l) => l.id === 'a') && cloud.links.find((l) => l.id === 'pronote').u.includes(KEY), 'relais dans les liens de la classe, les autres liens gardés');

  // --- un camarade
  const s = await device('u2');
  await go(s, '#/ressources');
  ok(await s.getByText('Connecter mon Pronote').isVisible(), 'visible dans les ressources de la classe');
  await s.getByText('Connecter mon Pronote').tap();
  await s.getByText('installé par Alex').waitFor();
  ok(/accéder à ton compte : accepte seulement/.test(await s.locator('.pn-offer').innerText()) && !(await conf(s)).relay, 'il sait à qui il fait confiance, et rien n’est accepté à sa place');
  ok(!(await s.getByRole('button', { name: 'Copier le code' }).isVisible()), 'l’installation est repliée : elle ne le concerne pas');
  await shot(s, 'c2-camarade');
  await s.getByRole('button', { name: 'Utiliser ce relais' }).tap();
  await connect(s);
  await s.waitForTimeout(300); await shot(s, 'c3-connecte');
  ok((await conf(s)).relay.shared && !(await s.getByText('Partager mon relais').count()), 'connecté par le relais de la classe, sans pouvoir le repartager');
  await s.getByRole('button', { name: 'Mettre à jour maintenant' }).tap();
  await s.getByText('Pronote est à jour').waitFor({ timeout: 8000 });
  ok(true, 'mise à jour par le relais partagé');

  // --- lien de partage reçu autrement
  const l = await device('u3');
  await go(l, `#/pronote?r=epsilon.essai.workers.dev~${KEY}&p=Alex`);
  ok(await l.getByText('installé par Alex').isVisible() && !(await conf(l)).relay, 'lien : jamais accepté sans demander');

  // --- fin du partage
  await a.getByRole('button', { name: 'Arrêter le partage' }).tap();
  await a.getByRole('button', { name: 'Partager mon relais' }).waitFor({ timeout: 6000 });
  ok(cloud.links.length === 1 && cloud.links[0].id === 'a', 'partage arrêté, les autres liens gardés');
  await s.evaluate(async (u) => { await (await import(u)).loadClassroom({ force: true }); }, s.store);
  const n = f.calls.length;
  await s.getByRole('button', { name: 'Mettre à jour maintenant' }).tap();
  await s.getByText('ne partage plus ce relais').waitFor({ timeout: 6000 });
  ok(f.calls.length === n && await s.getByRole('button', { name: 'Changer de relais' }).isVisible(), 'le camarade est prévenu et rien ne part');
  ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne dépasse de l’écran');
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'TOUT OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.stack.slice(0, 900)); process.exit(1); });
