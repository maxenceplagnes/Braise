// v1.79 : sur ordinateur, chaque page s'adapte à l'écran (portable, grand écran, 1440p) : pas de
// débordement, marges égales, pas de tuile seule au bout d'une ligne ; le téléphone ne change pas.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
let fails = 0; const ok = (c, m, x) => { console.log(c ? 'ok  ' : 'FAIL', m, c ? '' : x ?? ''); if (!c) fails++; };
const T = Date.now();
const MOCK = {
  watchAuth: `(cb) { setTimeout(() => cb({ uid: 'u1', name: 'Testeur', email: 't@example.com', photo: null }), 100); return () => {}; }`,
  syncNow: `(uid, local) { return { logs: [], kv: local.kv, docs: [], deleted: [], lastPull: 1, pushedLogIds: [], toFetch: [] }; }`,
  enterClass: `(code) { return { cls: { code, name: 'MPSI test', owner: 'u1', admins: ['u1'], banned: [] }, status: 'ok' }; }`,
  getClass: `(code) { return { code, name: 'MPSI test', owner: 'u1', admins: ['u1'], banned: [] }; }`,
  listClassDocs: `() { return []; }`, publishMember: `() {}`, claimPseudo: `() {}`, beatPresence: `() {}`, getPresence: `() { return {}; }`, watchQuizzes: `() { return () => {}; }`,
  listMembers: `() { return ['u1', 'u2', 'u3', 'u4', 'u5'].map((uid, i) => ({ uid, name: 'Élève ' + (i + 1), photo: null, joinedAt: ${T}, lastSeen: ${T}, stats: null, profile: null })); }`,
  watchMessages: `(code, n, cb) { cb(Array.from({ length: 9 }, (_, i) => ({ id: 'm' + i, uid: 'u' + (1 + (i * 2) % 3), name: 'Élève', photo: null, text: i % 3 ? 'Vous avez trouvé la question 4 du DM ?' : 'Oui, il faut poser la bonne fonction auxiliaire puis encadrer, regarde le théorème du cours sur les suites adjacentes.', at: ${T} - i * 9e5 }))); return () => {}; }`,
};
const PAGES = ['', 'library', 'outils', 'outils?s=maths', 'outils?s=anglais', 'outils?s=francais', 'colles?s=francais', 'stats', 'stats?tab=trophies', 'planning', 'edt', 'ressources', 'boutique', 'settings', 'settings?p=revisions', 'focus',
  'culture', 'culture/o/antigone', 'culture/carte', 'culture/carte/liberte', 'philo', 'theme', 'synthese', 'tournures', 'ecoute', 'methodes', 'concours', 'info', 'jeux', 'jeux?game=courbes', 'qcm', 'gammes', 'gammes/elements', 'resultats', 'erreurs', 'nouveautes', 'ecolle', 'pronote', 'deck/anglais', 'telecharger', 'classe', 'classe?tab=rank', 'classe?tab=games', 'classe?tab=members'];
const measure = () => {
  const m = document.querySelector('.app > .main'), r = m.getBoundingClientRect(), s = getComputedStyle(m), nav = document.querySelector('.app > .nav'), n = nav?.getBoundingClientRect(), left = n && n.height > 300 ? n.right : 0, w = document.documentElement.clientWidth;
  const gl = r.left + parseFloat(s.paddingLeft) - left, gr = w - r.right + parseFloat(s.paddingRight);
  const holes = [...document.querySelectorAll('.tiles')].filter((t) => t.clientWidth).filter((t) => { const a = [...t.children].map((x) => x.getBoundingClientRect()), b = t.getBoundingClientRect(); return a.length > 0 && b.right - a.at(-1).right > 6; }).map((t) => t.className);
  const alone = [...document.querySelectorAll('.tiles')].filter((t) => { const y = [...t.children].map((x) => Math.round(x.getBoundingClientRect().top)); return y.length === 7 && y.filter((v) => v === y.at(-1)).length === 1 && y.at(-1) !== y[0] && y.filter((v) => v === y[0]).length > 3; }).map((t) => t.className);
  return { over: document.documentElement.scrollWidth - w, gl, gr, part: (w - left - gl - gr) / (w - left), holes, alone, tiles: document.querySelectorAll('.tiles').length, cls: m.className, text: m.innerText.length };
};
(async () => {
  const b = await chromium.launch();
  const mk = async (width, height, extra = {}) => {
    const c = await b.newContext({ viewport: { width, height }, ...extra });
    await c.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app', 'braise-tour-invite']) localStorage.setItem(k, '1'); localStorage.setItem('braise-nouveautes', '99.0'); });
    await c.route(/\/src\/lib\/sync\.js/, async (route) => {
      const res = await route.fetch(); let body = await res.text();
      for (const [name, impl] of Object.entries(MOCK)) { const re = new RegExp(`export async function ${name}\\(`); if (!re.test(body)) throw new Error('absent: ' + name); body = body.replace(re, `export async function ${name}${impl}\nasync function __orig_${name}(`); }
      await route.fulfill({ response: res, body });
    });
    await c.route(/example\.com|googleapis|gstatic|firebaseio|pcloud/, (r) => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
    await p.goto(U); await p.waitForSelector('.main .home, .main h1'); await p.waitForTimeout(700);
    await p.evaluate(`import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/store\\.js/.test(n))).then((m) => { m.joinClass('ABCDEFGHJK', 'MPSI test'); })`);
    return p;
  };
  const go = async (p, h) => { await p.goto(`${U}#/${h}`); await p.waitForFunction((t) => { const m = document.querySelector('.app > .main'); return m && (!t || m.className.includes(`page-${t}`)) && m.innerText.length > 40; }, h.split(/[/?]/)[0]); await p.waitForTimeout(350); };
  const tour = async (w, h) => {
    const p = await mk(w, h), bad = [];
    for (const page of PAGES) {
      await go(p, page); const m = await p.evaluate(measure);
      const pb = []; if (m.over > 0) pb.push(`déborde de ${m.over}`); if (Math.abs(m.gl - m.gr) > 24) pb.push(`décentré ${m.gl | 0}/${m.gr | 0}`); if (m.part < 0.8) pb.push(`remplit ${Math.round(m.part * 100)} %`);
      if (m.holes.length) pb.push('ligne trouée ' + m.holes); if (m.alone.length) pb.push('tuile seule ' + m.alone);
      if (pb.length) bad.push(`${page || 'accueil'} : ${pb.join(', ')}`);
      if (page.startsWith('classe') || page === 'culture/o/antigone') await p.screenshot({ path: `${OUT}/ordi-${w}-${page.replace(/\W+/g, '-')}.png` });
    }
    ok(!bad.length, `${w} × ${h} : ${PAGES.length} pages adaptées`, bad.join('\n     '));
    return p;
  };
  const [, big] = await Promise.all([tour(1366, 768), tour(1920, 1080), tour(2560, 1440), tour(1024, 768)]);
  // la même page suit la fenêtre quand on la redimensionne
  await go(big, 'jeux'); const cols = () => big.evaluate(() => { const y = [...document.querySelectorAll('.g-tiles > *')].map((x) => Math.round(x.getBoundingClientRect().top)); return y.filter((v) => v === y[0]).length; });
  const wide = await cols(); await big.setViewportSize({ width: 1000, height: 800 }); await big.waitForTimeout(300); const thin = await cols(); ok(wide > thin && thin > 1, 'les colonnes suivent la largeur de la fenêtre', [wide, thin]);
  await big.setViewportSize({ width: 390, height: 844 }); await big.waitForTimeout(300); ok(await big.evaluate(() => !document.querySelector('.tiles')), 'fenêtre étroite : présentation du téléphone');
  // un bloc ouvert ne fait pas sauter les autres de colonne
  await big.setViewportSize({ width: 1920, height: 1080 }); await go(big, 'methodes'); const where = () => big.evaluate(() => [...document.querySelectorAll('.cols > .col')].map((c) => c.children.length).join());
  const before = await where(); await big.evaluate(() => document.querySelector('.cols button, .cols summary, .cols [role=button]')?.click()); await big.waitForTimeout(300); ok(before.split(',').length >= 3 && before === await where(), 'méthodes : colonnes stables', before);
  // une séance reste centrée
  await go(big, 'gammes/run?src=m:mix&d=5'); const g = await big.evaluate(() => { const r = document.querySelector('.app > .main').getBoundingClientRect(); return [r.left, innerWidth - r.right, r.width]; }); ok(Math.abs(g[0] - g[1]) < 24 && g[2] < 1300, 'séance : centrée et pas trop large', g);
  // téléphone
  const t = await mk(390, 844, { isMobile: true, hasTouch: true }), badT = [];
  for (const page of PAGES) { await go(t, page); const m = await t.evaluate(measure); if (m.over > 0 || m.tiles) badT.push(`${page} ${m.over} ${m.tiles}`); }
  ok(!badT.length, 'téléphone : rien ne déborde, mise en page inchangée', badT.join('\n     '));
  await b.close(); console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT EST BON'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
