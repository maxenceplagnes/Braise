// v1.40 : serveur Firebase saturé (quota du jour épuisé) : plus de chargement sans fin dans l'onglet Classe.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
const D = OUT + '/shots26/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const SE = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/${f}\\.js/.test(n)))`;
const MOCK = {
  watchAuth: `(cb) { setTimeout(() => cb({ uid: 'u9', name: 'Camarade', email: 'c@example.com', photo: null }), 150); return () => {}; }`,
  claimPseudo: `() {}`,
};
const CODE = 'ABCDEFGHJK';
(async () => {
  const b = await chromium.launch();
  const mk = async (init = '') => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1'); ${init}`);
    await c.route(/\/src\/lib\/sync\.js/, async (route) => {
      const res = await route.fetch(); let body = await res.text();
      for (const [name, impl] of Object.entries(MOCK)) {
        const re = new RegExp(`export async function ${name}\\(`);
        if (!re.test(body)) throw new Error('absent: ' + name);
        body = body.replace(re, `export async function ${name}${impl}\nasync function __orig_${name}(`);
      }
      await route.fulfill({ response: res, body });
    });
    // Firestore ne répond jamais (comme quand le quota est épuisé : le SDK réessaie sans fin)
    const probes = [];
    await c.route(/firestore\.googleapis\.com/, () => {});
    await c.route(/firestore\.googleapis\.com\/v1\/projects\/.*\/quota\/probe/, (r) => { probes.push(1); r.fulfill({ status: 429, json: { error: { code: 429, status: 'RESOURCE_EXHAUSTED' } } }); });
    await c.route(/gstatic|firebaseio|identitytoolkit|securetoken|www\.google\.com/, (r) => r.abort());
    const p = await c.newPage();
    p.on('console', (m) => { if (/warn|error/.test(m.type())) console.log('CONSOLE', m.text().slice(0, 200)); });
    p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
    await p.goto(U); await p.waitForTimeout(800);
    await p.evaluate(`${SE('store')}.then((m) => m.updateSettings({ classCode: '${CODE}', className: 'MPSI test', classAt: Date.now() }))`);
    return { p, c, probes };
  };

  // 1. rien en cache : message clair au lieu de « Chargement… » sans fin
  let { p, c, probes } = await mk();
  await p.goto(U + '#/classe'); await p.waitForTimeout(1500);
  ok(await p.locator('.chat-scroll .skel').count() === 1, 'au début : chargement');
  await p.waitForTimeout(16000);
  const t1 = await p.locator('.chat-scroll').innerText();
  console.log('T1', t1.slice(0, 400));
  ok(!/Chargement…/.test(t1) && await p.locator('.chat-scroll .skel').count() === 0, 'plus de chargement sans fin');
  ok(/limite pour aujourd’hui/.test(t1) && /reviennent toutes seules vers \d\d:\d\d/.test(t1), 'chat : quota expliqué avec l’heure de retour');
  ok(probes.length >= 1, `quota vérifié (${probes.length} requête(s))`);
  await p.screenshot({ path: D + 'quota-chat.png' });
  await p.goto(U + '#/classe?tab=members'); await p.waitForTimeout(1500);
  const t2 = await p.locator('.members-panel').innerText();
  ok(/limite pour aujourd’hui/.test(t2) && !/Chargement…/.test(t2) && await p.locator('.members-panel .skel').count() === 0, 'membres : quota expliqué, pas de chargement');
  await p.waitForTimeout(26000);
  const sy = await p.evaluate(`${SE('store')}.then((m) => m.getState().sync)`);
  ok(sy.status === 'error' && sy.quota && /quota gratuit/.test(sy.error), `synchro : erreur lisible (${sy.status})`);
  await c.close();

  // 2. classe et messages déjà vus sur cet appareil : affichés tout de suite, avec le bandeau
  const now = Date.now();
  const cache = { cls: { code: CODE, name: 'MPSI test', owner: 'u2', admins: ['u2'], banned: [] }, members: [
    { uid: 'u2', name: 'Alice', photo: null, stats: null, profile: null }, { uid: 'u9', name: 'Camarade', photo: null, stats: null, profile: null }, { uid: 'u3', name: 'Bob', photo: null, stats: null, profile: null }], at: now };
  const msgs = [{ id: 'm2', by: 'u2', name: 'Alice', text: 'Quelqu’un a fini le DM ?', at: now - 60000 }, { id: 'm1', by: 'u3', name: 'Bob', text: 'Salut la classe', at: now - 120000 }];
  ({ p, c, probes } = await mk(`localStorage.setItem('braise-class-cache:${CODE}', ${JSON.stringify(JSON.stringify(cache))}); localStorage.setItem('braise-chat-cache:${CODE}', ${JSON.stringify(JSON.stringify(msgs))});`));
  await p.goto(U + '#/classe'); await p.waitForTimeout(1500);
  const t3 = await p.locator('.chat-scroll').innerText();
  ok(/Quelqu’un a fini le DM/.test(t3) && /Salut la classe/.test(t3), 'derniers messages affichés tout de suite');
  ok(/3 membres/.test(await p.locator('.chat-head').innerText()), 'en-tête : 3 membres (cache)');
  await p.waitForTimeout(14000);
  const t4 = await p.locator('.chat-scroll').innerText();
  ok(/limite pour aujourd’hui/.test(t4) && /Quelqu’un a fini le DM/.test(t4), 'bandeau quota + messages gardés');
  await p.screenshot({ path: D + 'quota-chat-cache.png' });
  await p.goto(U + '#/classe?tab=members'); await p.waitForTimeout(1500);
  const t5 = await p.locator('.members-panel').innerText();
  ok(/Alice/.test(t5) && /Bob/.test(t5), 'membres : liste enregistrée affichée');
  await p.screenshot({ path: D + 'quota-members.png' });
  await c.close();

  // 3. regroupement des envois : une révision ne déclenche pas une synchro tout de suite
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/lib/store.js'), 'utf8');
  ok(/scheduleSync\(LOG_SYNC\)/.test(src) && (src.match(/scheduleSync\(LOG_SYNC\)/g) || []).length === 2, 'révisions : synchro groupée');
  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK');
})();
