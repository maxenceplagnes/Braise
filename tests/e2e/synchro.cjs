// v1.60 : synchro, comptes, suppressions, chronos, brouillons… (faux serveur)
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const F = require('./fakefs.cjs');
const U = 'http://localhost:5173/', S = OUT;
let fails = 0; const ok = (c, m, x) => { console.log(c ? 'OK  ' : 'FAIL', m, c ? '' : x ?? ''); if (!c) fails++; };
const SE = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/${f}\\.js/.test(n)))`;
F.MOCK = {
  watchAuth: `(cb) { const n = () => localStorage.getItem('t-uid') || 'u1'; window.__login = () => cb({ uid: n(), name: 'Compte ' + n(), email: 'e@example.com', photo: null }); window.__logout = () => cb(null); if (localStorage.getItem('t-auto')) setTimeout(window.__login, 100); return () => {}; }`,
  signOut: `() { localStorage.removeItem('t-auto'); window.__logout(); }`,
  enterClass: `(code) { return { cls: { code, name: 'T', owner: 'u9', admins: ['u9'], banned: [] }, status: 'ok' }; }`,
  getClass: `(code) { return { code, name: 'T', owner: 'u9', admins: [], banned: [] }; }`,
  listClassDocs: `() { return []; }`, publishMember: `() {}`, listMembers: `() { return []; }`, watchMessages: `() { return () => {}; }`,
  watchQuizzes: `() { return () => {}; }`, beatPresence: `() {}`, getPresence: `() { return {}; }`,
};
const cloud = (u, k) => { const d = F.store.get(`users/${u}/kv/${k}`); return d ? JSON.parse(d.json) : null; };
const PDF = require('./pdf.cjs').writePdf(`${S}/Chapitre-3.pdf`);
(async () => {
  const b = await chromium.launch();
  const mk = async (uid, { login = true, init } = {}) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } });
    await c.addInitScript(({ uid, login }) => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web']) localStorage.setItem(k, '1'); if (!localStorage.getItem('t-uid')) { localStorage.setItem('t-uid', uid); if (login) localStorage.setItem('t-auto', '1'); } }, { uid, login });
    await F.attach(c); await c.route(/googleapis|gstatic|firebaseio|example\.com/, (r) => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; }); require('../lib/ask.cjs').accept(p);
    if (init) await p.addInitScript(init);
    await p.goto(U); await p.waitForTimeout(1500); return p;
  };
  const ev = (p, body) => p.evaluate(`${SE('store')}.then(async (m) => { ${body} })`);
  const st = (p) => ev(p, 'return m.getState().sync.status');
  const sync = async (p) => { for (let i = 0; i < 80 && (await st(p)) === 'syncing'; i++) await p.waitForTimeout(100); await ev(p, 'await m.syncNow();'); for (let i = 0; i < 80; i++) { const s = await st(p); if (s === 'ok' || s === 'error') return s; await p.waitForTimeout(150); } return 'timeout'; };
  const n = (p, k) => ev(p, `const v = m.getState().kv[${JSON.stringify(k)}] || []; return Array.isArray(v) ? v.filter((x) => !x.deleted).length : Object.keys(v).length`);
  const docs = (p) => ev(p, 'return m.getState().docs.length');

  const until = async (p, k) => { for (let i = 0; i < 60 && (await docs(p)) !== k; i++) await p.waitForTimeout(250); if ((await docs(p)) !== k) console.log(await ev(p, 'return JSON.stringify(m.getState().sync)')); };
  const A = await mk('u1');
  // --- tableau périodique
  await ev(A, `m.recordElement('Fe', true); m.recordElement('Cu', true);`); await A.waitForTimeout(300);
  await A.reload(); await A.waitForTimeout(1500);
  ok(await n(A, 'elements') === 2, 'tableau périodique gardé après rechargement');
  // --- notes et cartes Gemini
  await ev(A, `m.saveGrade({ subject: 'maths', title: 'DS 1', value: 12, outOf: 20, date: '2026-10-01' }); m.saveGrade({ subject: 'maths', title: 'DS 2', value: 14, outOf: 20, date: '2026-11-20' });`);
  ok(await sync(A) === 'ok', 'synchro A');
  ok(cloud('u1', 'grades')?.length === 2 && Object.keys(cloud('u1', 'elements') || {}).length === 2, 'notes et tableau périodique dans le cloud');
  await A.evaluate(`${SE('sync')}.then((s) => { const r = s.mergeKv({ cardsAi: [{ id: 'd', cards: [1], updatedAt: 5 }] }, {}); window.__miss = s.LIST_KEYS.filter((k) => !(k in r)); window.__ai = r.cardsAi.length; })`);
  ok(await A.evaluate('window.__miss.length === 0 && window.__ai === 1'), 'cartes Gemini dans la fusion, aucune liste oubliée');
  // --- lecture ratée sur un appareil neuf
  const B = await mk('u1', { init: () => { const o = window.__fs; if (!o || o.__w) return; window.__fs = async (op, a) => { if (op === 'get' && window.__fail !== 0 && JSON.parse(a).path.endsWith('kv/grades')) { window.__hit = (window.__hit || 0) + 1; return JSON.stringify({ err: 'unavailable' }); } return o(op, a); }; window.__fs.__w = 1; } });
  await B.waitForTimeout(2500);
  if (!(await B.evaluate('window.__hit'))) ok(false, 'panne simulée non déclenchée');
  ok(cloud('u1', 'grades').length === 2, 'lecture ratée : la copie du cloud reste intacte');
  await ev(B, `m.saveGrade({ subject: 'maths', title: 'DS 3', value: 9, outOf: 20, date: '2026-12-01' });`); await sync(B);
  ok(cloud('u1', 'grades').length === 2, 'toujours illisible : on n’écrit pas par-dessus');
  await B.evaluate('window.__fail = 0'); await sync(B);
  ok(await n(B, 'grades') === 3 && cloud('u1', 'grades').length === 3, 'lecture revenue : les 3 notes sont réunies', [await n(B, 'grades'), cloud('u1', 'grades').length]);
  // --- PDF supprimé puis réimporté
  const imp = async (p) => { await p.goto(U + '#/'); await p.waitForTimeout(200); await p.goto(U + '#/library?import=1'); await p.waitForTimeout(700); await p.setInputFiles('.sheet input[type=file]', [PDF]); await p.waitForSelector('text=Parfait', { timeout: 60000 }); await p.click('text=Parfait'); await p.waitForTimeout(400); };
  await imp(A); await sync(A); await sync(B); await until(B, 1);
  ok(await docs(B) === 1, 'PDF arrivé sur B');
  await ev(A, `await m.deleteDoc(m.getState().docs[0].id)`); await sync(A); await sync(B);
  ok(await docs(A) === 0 && await docs(B) === 0, 'suppression suivie sur B');
  await imp(A); await sync(A); await A.waitForTimeout(500);
  ok(await docs(A) === 1, 'PDF réimporté : toujours là après la synchro');
  await sync(B); await until(B, 1);
  ok(await docs(B) === 1, 'et de retour sur B');
  await sync(A); await A.waitForTimeout(300); ok(await docs(A) === 1, 'stable après un aller-retour');
  // --- matière retirée
  const has = (p, id) => ev(p, `return m.getState().kv.subjects.some((x) => x.id === '${id}')`);
  await ev(A, `m.addSubject({ id: 'philo', name: 'Philo', color: '#7cc8ff' });`); await sync(A); await sync(B);
  ok(await has(B, 'philo'), 'matière ajoutée sur B'); await ev(A, `m.removeSubject('philo')`); await sync(A); await sync(B); await sync(A);
  ok(!(await has(A, 'philo')) && !(await has(B, 'philo')), 'matière retirée partout');
  await ev(B, `m.addSubject({ id: 'philo', name: 'Philo', color: '#7cc8ff' });`); await sync(B); await sync(A);
  ok(await has(A, 'philo'), 'matière remise : elle revient');
  // --- enregistrements pendant la synchro
  F.delay = 40;
  const race = await ev(A, `
    m.saveGrade({ subject: 'maths', title: 'avant', value: 1, outOf: 20, date: '2026-12-02' });
    const p = m.syncNow(); let i = 0, during = 0;
    const t = setInterval(() => { if (i >= 12) return; i++; m.updateSettings({ testRace: i }); m.addGammeResult({ src: 't', n: i }); }, 60);
    const l = []; for (let k = 0; k < 12; k++) { l.push(m.logReview({ exId: 'x:' + k, rating: 2, durationSec: 30 })); if (m.getState().sync.status === 'syncing') during++; await new Promise((r) => setTimeout(r, 25)); }
    await p; clearInterval(t); await Promise.all(l); await new Promise((r) => setTimeout(r, 400));
    const s = m.getState(); return { during, i, goal: s.kv.settings.testRace, want: i, g: s.kv.gammes.filter((x) => x.src === 't').length, logs: s.logs.filter((x) => /^x:/.test(x.exId)).length };`);
  F.delay = 0;
  ok(race.goal === race.want && race.g === race.i && race.logs === 12 && race.during > 5, 'rien ne se perd pendant une synchro', JSON.stringify(race));
  await A.waitForTimeout(500); await A.reload(); await A.waitForTimeout(1500);
  const after = await ev(A, `const s = m.getState(); return { goal: s.kv.settings.testRace, g: s.kv.gammes.filter((x) => x.src === 't').length, logs: s.logs.filter((x) => /^x:/.test(x.exId)).length }`);
  ok(after.goal === race.want && after.g === race.i && after.logs === 12, 'ni après un rechargement', JSON.stringify(after));
  // --- second compte
  await sync(A); await A.goto(U + '#/settings'); await A.waitForTimeout(600);
  if (!(await A.locator('text=Déconnexion').count())) { await A.goto(U + '#/settings?p=compte'); await A.waitForTimeout(500); }
  await A.click('text=Déconnexion'); await A.waitForTimeout(300);
  await A.screenshot({ path: `${S}/shots18/v160-deco.png` });
  await A.click('text=Me déconnecter et garder'); await A.waitForTimeout(400);
  ok(await n(A, 'grades') === 4, 'déconnecté en gardant ses données', await n(A, 'grades'));
  await A.evaluate(`localStorage.setItem('t-uid','u2'); localStorage.setItem('t-auto','1'); window.__login()`); await A.waitForTimeout(2500);
  ok(![...F.store.keys()].some((k) => k.startsWith('users/u2/')), 'second compte : rien n’est envoyé');
  ok(await A.locator('text=Cet appareil appartient déjà').count() === 1, 'question posée');
  await A.screenshot({ path: `${S}/shots18/v160-autre.png` });
  await A.click('text=Ne rien changer'); await A.waitForTimeout(500);
  ok(await ev(A, 'return !m.getState().user && !m.getState().otherAccount') && await n(A, 'grades') === 4, 'annulé : déconnecté, données intactes');
  await A.evaluate(`localStorage.setItem('braise-gemini-key','k'); localStorage.setItem('t-auto','1'); window.__login()`); await A.waitForTimeout(700);
  await A.click('text=Effacer cet appareil et ouvrir'); await A.waitForTimeout(3500);
  ok(await n(A, 'grades') === 0 && await ev(A, 'return m.getState().user?.uid') === 'u2' && !(await A.evaluate(`localStorage.getItem('braise-gemini-key')`)), 'effacé, ouvert avec le second compte');
  ok((cloud('u2', 'grades') || []).length === 0 && cloud('u1', 'grades').length === 4, 'aucune note du premier compte dans le second');
  await A.evaluate(`localStorage.setItem('t-uid','u1'); window.__login()`); await A.waitForTimeout(800);
  await A.click('text=Effacer cet appareil et ouvrir'); await A.waitForTimeout(4000);
  ok(await n(A, 'grades') === 4, 'premier compte : ses 4 notes reviennent', await n(A, 'grades'));
  // --- déconnexion avec effacement
  await A.goto(U + '#/settings?p=compte'); await A.waitForTimeout(500); await A.click('text=Déconnexion'); await A.click('text=Me déconnecter et effacer'); await A.waitForSelector('text=Effacer cet appareil', { timeout: 50000 }); await A.waitForTimeout(300);
  ok(await A.locator('text=dans ton compte').count() === 1, 'tout est dans le cloud avant d’effacer', await A.locator('.sheet').innerText());
  await A.click('.sheet button:has-text("Effacer cet appareil")'); await A.waitForTimeout(2500);
  ok(await n(A, 'grades') === 0 && !(await ev(A, 'return !!m.getState().user')), 'appareil effacé et déconnecté');
  await b.close(); console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
