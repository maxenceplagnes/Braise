// v1.33 : pseudos en double avant les pseudos uniques ; le créateur change les pseudos.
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
  enterClass: `(code, user, name) { (window.__enter = window.__enter || []).push(user.name); return { cls: { code, name: name || 'MPSI test', owner: window.__owner || 'u2', admins: [window.__owner || 'u2'], banned: [] }, status: 'ok' }; }`,
  getClass: `(code) { return { code, name: 'MPSI test', owner: window.__owner || 'u2', admins: [window.__owner || 'u2'], banned: [] }; }`,
  listClassDocs: `() { return []; }`,
  publishMember: `() {}`,
  listMembers: `() { return (window.__members || []).map((m) => ({ ...m })); }`,
  isAppAdmin: `() { return !!window.__appAdmin; }`,
  renameMember: `(code, by, uid, name) { (window.__renames = window.__renames || []).push([code, by, uid, name]); if (pseudoKey(name) === 'pris') { const e = new Error('Ce pseudo est déjà pris.'); e.code = 'pseudo/taken'; throw e; } const m = (window.__members || []).find((x) => x.uid === uid); if (m) m.name = name; }`,
  getRename: `(code, uid) { (window.__getRename = (window.__getRename || 0) + 1); return window.__rename || null; }`,
  clearRename: `(code, uid) { window.__cleared = (window.__cleared || 0) + 1; window.__rename = null; }`,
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


  const members = JSON.stringify([
    { uid: 'u1', name: 'Testeur Dupont', photo: null, stats: null, profile: null },
    { uid: 'u3', name: 'Kevin', photo: null, stats: null, profile: null },
    { uid: 'u4', name: 'Léa', photo: null, stats: null, profile: null },
  ]);
  const inClass = (extra = '') => `localStorage.setItem('braise-welcome','1'); window.__members = ${members}; ${extra}`;

  // ---------------- 1. élève simple : pas de « Changer le pseudo »
  let p = await mk({}, { init: inClass() });
  await ev(p, 'store', `m.updateSettings({ classCode: 'ABCDEFGHJK', className: 'MPSI test', classAt: Date.now() }); return m.loadClassroom()`);
  await p.goto(U + '#/classe?tab=members'); await p.waitForTimeout(1200);
  await p.locator('.member-row', { hasText: 'Kevin' }).click(); await p.waitForTimeout(300);
  ok(await p.getByText('Changer le pseudo').count() === 0, 'élève simple : pas de « Changer le pseudo »');
  await p.context().close();

  // ---------------- 2. créateur de la classe : change le pseudo de Kevin
  p = await mk({}, { init: inClass("window.__owner = 'u1';") });
  await ev(p, 'store', `m.updateSettings({ classCode: 'ABCDEFGHJK', className: 'MPSI test', classAt: Date.now() }); return m.enterClassNow(true).then(() => m.loadClassroom())`);
  await p.goto(U + '#/classe?tab=members'); await p.waitForTimeout(1200);
  ok(/changer leur pseudo/.test(await p.locator('.members-panel > p').first().innerText()), 'créateur : texte d’aide');
  await p.locator('.member-row', { hasText: 'Kevin' }).click(); await p.waitForTimeout(300);
  ok(await p.getByText('Changer le pseudo').count() === 1, 'créateur : « Changer le pseudo »');
  await p.getByText('Changer le pseudo').click(); await p.waitForTimeout(300);
  ok(await p.locator('.member-rename input').inputValue() === 'Kevin', 'formulaire pré-rempli');
  await p.locator('.member-rename input').fill('Pris');
  await p.locator('.member-rename button.primary').click(); await p.waitForTimeout(500);
  ok(/déjà pris/.test(await p.locator('.member-rename .pseudo-err').innerText().catch(() => '')), 'pseudo pris : refusé');
  await p.screenshot({ path: D + 'v133-rename-pris.png' });
  await p.locator('.member-rename input').fill('  Kev   le boss ');
  await p.locator('.member-rename button.primary').click(); await p.waitForTimeout(900);
  const rn = await p.evaluate(() => window.__renames.at(-1));
  ok(JSON.stringify(rn) === JSON.stringify(['ABCDEFGHJK', 'u1', 'u3', 'Kev le boss']), `renommage envoyé (${JSON.stringify(rn)})`);
  ok(await p.locator('.member-rename').count() === 0 && await p.locator('.member-row', { hasText: 'Kev le boss' }).count() === 1, 'liste à jour');
  ok(await p.locator('.toast:has-text("Kev le boss")').count() === 1, 'message de confirmation');
  await p.screenshot({ path: D + 'v133-rename-ok.png' });
  // pas pour soi-même
  await p.locator('.member-row', { hasText: 'Testeur' }).click(); await p.waitForTimeout(300);
  ok(await p.locator('.member-rename').count() === 0, 'pas de renommage de soi-même');
  await p.context().close();

  // ---------------- 3. créateur de l'appli (pas admin de la classe) : peut aussi
  p = await mk({}, { init: inClass("window.__appAdmin = true;") });
  await ev(p, 'store', `m.updateSettings({ classCode: 'ABCDEFGHJK', className: 'MPSI test', classAt: Date.now() }); return m.loadClassroom()`);
  await p.goto(U + '#/classe?tab=members'); await p.waitForTimeout(1200);
  await p.locator('.member-row', { hasText: 'Léa' }).click(); await p.waitForTimeout(300);
  const acts = await p.locator('.member-actions button').allInnerTexts();
  ok(acts.some((t) => /Changer le pseudo/.test(t)) && !acts.some((t) => /admin|Retirer/.test(t)), `créateur de l’appli : renommage seul (${acts.join(' | ')})`);
  await p.context().close();

  // ---------------- 4. l'élève renommé : appliqué avant de s'inscrire, message, note effacée
  p = await mk({}, { init: inClass("window.__rename = { name: 'Kev le boss', by: 'u2' };") + " localStorage.setItem('braise-pseudo-ok', 'x');" });
  await ev(p, 'store', `m.updateSettings({ displayName: 'Kevin', classCode: 'ABCDEFGHJK', className: 'MPSI test', classAt: Date.now() }); return m.enterClassNow(true)`);
  await p.waitForTimeout(600);
  ok(await ev(p, 'store', 'return m.getState().kv.settings.displayName') === 'Kev le boss', 'pseudo appliqué');
  ok(await ev(p, 'store', 'return m.getState().user.name') === 'Kev le boss', 'nom du compte à jour');
  const enter = await p.evaluate(() => window.__enter);
  ok(enter.at(-1) === 'Kev le boss', `inscrit sous le nouveau nom (${JSON.stringify(enter)})`);
  const cl = await p.evaluate(() => window.__claims || []);
  ok(JSON.stringify(cl.find((c) => c[0] === 'Kev le boss')) === JSON.stringify(['Kev le boss', 'Kevin']), `réservé, ancien libéré (${JSON.stringify(cl)})`);
  ok(await p.evaluate(() => window.__cleared) === 1, 'note effacée');
  ok(await p.locator('.toast:has-text("Ton pseudo est maintenant")').count() === 1, 'message à l’élève');
  await p.screenshot({ path: D + 'v133-renamed.png' });
  // pas de relecture à chaque synchro
  const n0 = await p.evaluate(() => window.__getRename);
  await ev(p, 'store', 'return m.enterClassNow(true)'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__getRename) === n0, 'lecture limitée (45 s)');
  await p.context().close();

  // ---------------- 5. pseudo en double découvert à la synchro : variante
  p = await mk();
  await ev(p, 'store', `localStorage.removeItem('braise-pseudo-ok'); m.updateSettings({ displayName: 'PRIS' }); return m.syncNow()`);
  await p.waitForTimeout(800);
  ok(await ev(p, 'store', 'return m.getState().kv.settings.displayName') === 'PRIS 3', 'double : variante libre « PRIS 3 »');
  await p.context().close();

  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK');
  process.exit(fails ? 1 : 0);
})();
