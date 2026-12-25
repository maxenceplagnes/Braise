// v1.58 : Duel de courbes (Jeux) : contre Epsi, à plusieurs, en ligne (serveur simulé).
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
const S = OUT;
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const MOD = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/${f}\\.js/.test(n)))`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// faux serveur partagé par les pages d'un même contexte (localStorage + événement storage)
const FAKE = `
  window.__fs = (() => {
    const K = 'fake-sync';
    const read = () => JSON.parse(localStorage.getItem(K) || '{"quiz":{},"players":{}}');
    const subs = new Set();
    const fire = () => subs.forEach((f) => { try { f(); } catch (e) {} });
    const write = (db) => { localStorage.setItem(K, JSON.stringify(db)); setTimeout(fire, 30); };
    addEventListener('storage', (e) => { if (e.key === K) fire(); });
    return {
      read,
      sub(fn) { subs.add(fn); setTimeout(fn, 20); return () => subs.delete(fn); },
      quizzes: () => Object.values(read().quiz).sort((a, b) => b.createdAt - a.createdAt),
      players: (id) => Object.entries(read().players[id] || {}).map(([uid, p]) => ({ ...p, uid })),
      create(data) { const db = read(); const id = 'q' + Date.now(); db.quiz[id] = { ...data, id, createdAt: Date.now() }; write(db); return id; },
      update(id, patch) { const db = read(); db.quiz[id] = { ...db.quiz[id], ...patch, qStart: patch.qStart === 'now' ? Date.now() : (db.quiz[id].qStart || null) }; write(db); },
      del(id) { const db = read(); delete db.quiz[id]; write(db); },
      join(id, uid, pl) { const db = read(); db.players[id] = db.players[id] || {}; db.players[id][uid] = { ...(db.players[id][uid] || {}), ...pl }; write(db); },
      answer(id, uid, i, ans) { const db = read(); const p = db.players[id][uid]; p.answers = { ...(p.answers || {}), [i]: ans }; write(db); },
    };
  })();
`;
const MOCK = {
  watchAuth: `(cb) { setTimeout(() => cb({ uid: window.__uid || 'u1', name: window.__uname || 'Alice Test', email: 'a@example.com', photo: null }), 150); return () => {}; }`,
  syncNow: `(uid, local) { return { logs: [], kv: local.kv, docs: [], deleted: [], lastPull: 1, pushedLogIds: [], toFetch: [] }; }`,
  enterClass: `(code, user, name) { return { cls: { code, name: 'MPSI test', owner: 'u1', admins: ['u1'], banned: [] }, status: 'ok' }; }`,
  getClass: `(code) { return { code, name: 'MPSI test', owner: 'u1', admins: ['u1'], banned: [] }; }`,
  listClassDocs: `() { return []; }`,
  publishMember: `() {}`,
  listMembers: `() { return [{ uid: 'u1', name: 'Alice Test' }, { uid: 'u2', name: 'Bob Test' }]; }`,
  watchMessages: `() { return () => {}; }`,
  watchQuizzes: `(code, cb) { return window.__fs.sub(() => cb(window.__fs.quizzes())); }`,
  watchQuiz: `(code, id, cb) { return window.__fs.sub(() => cb(window.__fs.read().quiz[id] || null)); }`,
  watchPlayers: `(code, id, cb) { return window.__fs.sub(() => cb(window.__fs.players(id))); }`,
  createQuiz: `(code, data) { return window.__fs.create(data); }`,
  updateQuiz: `(code, id, patch) { window.__fs.update(id, patch); }`,
  deleteQuiz: `(code, id) { window.__fs.del(id); }`,
  joinQuiz: `(code, id, uid, pl) { window.__fs.join(id, uid, pl); }`,
  answerQuiz: `(code, id, uid, i, ans) { window.__fs.answer(id, uid, i, ans); }`,
};

// tir d'« expert » calculé sur la partie affichée
const aim = (p) => p.evaluate(`${MOD('lib\\/courbes')}.then((m) => { const d = window.__courbes; const s = m.botShot(d, 'expert', 'test' + d.turn, { acc: 1 }); const sh = d.shooter(); return { ...s, def: d.defaultDir(sh), u0: sh.id }; })`);
async function shoot(p, f) {
  const s = f ? { f, d: 0 } : await aim(p);
  if (!f && s.d !== s.def) await p.click('.cb-dir');
  if (!f && s.u !== s.u0) { /* le pion choisi par Epsi est le pion par défaut */ }
  await p.fill('.cb-input input', s.f);
  await p.click('.cb-fire');
  return s;
}
const until = async (p, fn, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await sleep(150); } return false; };

(async () => {
  const b = await chromium.launch();

  // ================================================================ contre Epsi
  {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
    await c.route(/gstatic|firebaseio|identitytoolkit|securetoken|googleapis/, (r) => r.abort());
    const p = await c.newPage();
    p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
    await p.goto(U + '#/jeux'); await p.waitForTimeout(1200);
    const tile = p.locator('a.g-tile[href="#/jeux?game=courbes"]');
    ok(await tile.count() === 1 && /Duel de courbes/.test(await p.locator('.g-tile').first().innerText()), 'Jeux : « Duel de courbes » en tête des jeux');
    await tile.click(); await p.waitForTimeout(600);
    ok(/Contre Epsi/.test(await p.locator('.cb-page').innerText()) && /En ligne avec la classe/.test(await p.locator('.cb-page').innerText()), 'accueil : contre Epsi, à plusieurs, en ligne');
    const home = await p.locator('.cb-opts').innerText();
    ok(/Aide à la visée/.test(home) && /Obstacles/.test(home) && await p.locator('.cb-opts .seg button.on:has-text("Complète")').count() === 1 && await p.locator('.cb-opts .seg button.on:has-text("Normal")').count() === 1, 'réglages : aide à la visée (complète) et obstacles (normal) par défaut');
    await p.click('.cb-opts .seg button:has-text("Aucune")');
    ok(/×1,5/.test(await p.locator('.cb-aide-txt').innerText()), 'sans aide : points ×1,5 annoncés');
    await p.click('.cb-opts .seg button:has-text("Complète")');
    await p.screenshot({ path: S + '/courbes-accueil.png' });
    await p.click('.card:has(button:has-text("Jouer contre Epsi")) .seg button:has-text("Facile")');
    await p.click('button:has-text("Jouer contre Epsi")'); await p.waitForTimeout(600);
    ok(await p.locator('.cb-board canvas').count() === 1 && await p.evaluate(() => document.body.classList.contains('session-mode')), 'partie : plateau en plein écran');
    ok(await p.evaluate(() => window.__courbes.units.length) === 4 && await p.locator('.cb-pl').count() === 2, '2 joueurs, 2 pions chacun');
    // toucher la carte : coordonnées
    const box = await p.locator('.cb-board canvas').boundingBox();
    await p.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.25);
    const coords = await p.locator('.cb-coords').innerText();
    const snapped = await p.evaluate(() => window.__courbes.units.some((u) => u.p === 1 && Math.hypot(u.x - 12.5, u.y - 7.5) < 1.4));
    ok((snapped || /Point : \(12,5 ; 7,5\)/.test(coords)) && /Δx/.test(coords) && /pente/.test(coords), `coordonnées du point touché (${coords.replace(/\n/g, ' ')})`);
    // toucher un pion adverse puis « Viser droit »
    const foe = await p.evaluate(() => { const u = window.__courbes.units.find((v) => v.p === 1 && v.alive); return { x: u.x, y: u.y }; });
    const sc = box.width / 50;
    await p.mouse.click(box.x + (foe.x + 25) * sc, box.y + (15 - foe.y) * sc);
    ok(new RegExp(`Point : \\(${String(foe.x).replace('.', ',').replace('-', '-?')} ; ${String(foe.y).replace('.', ',').replace('-', '-?')}\\)`).test(await p.locator('.cb-coords').innerText()), 'toucher un pion adverse : le repère se place sur lui');
    await p.click('.cb-straight');
    const sv = await p.inputValue('.cb-input input');
    const exp = await p.evaluate((f) => { const s = window.__courbes.shooter(); return Math.round(((f.y - s.y) / (f.x - s.x)) * 100) / 100; }, foe);
    ok(sv === `${exp}x`, `« Viser droit » écrit la droite vers le pion (${sv})`);
    await p.waitForTimeout(400);
    const aimTxt = await p.locator('.cb-aim').innerText().catch(() => '');
    ok(/Visée/.test(aimTxt), `la visée s’affiche (${aimTxt})`);
    await p.click('.cb-keys button:text-is("bosse")');
    ok(/^[-0-9.]+x \+ 4exp\(-\(\(x[-+][0-9.]+\)\/2\)\^2\)$/.test(await p.inputValue('.cb-input input')), `touche « bosse » (${await p.inputValue('.cb-input input')})`);
    // formules fausses
    await shoot(p, 'sin(');
    ok(/trop tôt/.test(await p.locator('.cb-error').innerText()), 'formule incomplète : message clair');
    await shoot(p, 'x + y');
    ok(/équation différentielle/.test(await p.locator('.cb-error').innerText()), 'y refusé en mode y = f(x)');
    ok(await p.evaluate(() => window.__courbes.turn) === 0, 'une erreur ne coûte pas le tour');
    // touches rapides
    await p.fill('.cb-input input', '');
    await p.click('.cb-keys button:has-text("sin")'); await p.click('.cb-keys button:text-is("x")'); await p.click('.cb-keys button:text-is(")")');
    ok((await p.inputValue('.cb-input input')) === 'sin(x)', 'touches rapides');
    // la visée annonce le pion touché
    const s0 = await aim(p);
    if (s0.d !== s0.def) await p.click('.cb-dir');
    await p.fill('.cb-input input', s0.f); await p.waitForTimeout(400);
    ok(/touche 1 pion adverse|touche 2 pions adverses/.test(await p.locator('.cb-aim.good').innerText().catch(() => '')), 'la visée annonce un pion adverse touché');
    if (s0.d !== s0.def) await p.click('.cb-dir');
    await p.fill('.cb-input input', '');
    // un vrai tir
    const s1 = await shoot(p);
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const i = document.querySelector('.cb-input input'); return !i || i.disabled; }), 'pendant le tir : saisie bloquée');
    await p.screenshot({ path: S + '/courbes-tir.png' });
    await until(p, () => (window.__courbes.turn >= 2 && !document.querySelector('.cb-input.bot')) || (window.__courbes.over && document.querySelector('.cb-end')), 20000);
    const log = await p.locator('.cb-log').innerText();
    ok(/touché/.test(log.split('\n').reverse().join('\n')) && log.includes(s1.f.split('*')[0]), `mon tir touche (${s1.f})`);
    ok((/Epsi/.test(log) && /y = /.test(log)) || await p.evaluate(() => window.__courbes.over && window.__courbes.turn === 1), 'Epsi a tiré, sa fonction est affichée (sauf victoire au premier tir)');
    // jouer jusqu'au bout
    for (let i = 0; i < 25; i++) {
      const st = await p.evaluate(() => ({ over: window.__courbes.over, cur: window.__courbes.cur }));
      if (st.over) break;
      if (st.cur === 0 && !(await p.locator('.cb-input input').isDisabled().catch(() => true))) await shoot(p);
      await p.waitForTimeout(400);
    }
    await until(p, () => !!document.querySelector('.cb-end'), 25000);
    const end = await p.locator('.cb-end').innerText().catch(() => '');
    ok(/gagné|gagne/.test(end), `fin de partie (${end.split('\n')[1] || end})`);
    const g = await p.evaluate(`${MOD('lib\\/store')}.then((m) => m.getState().kv.games.filter((x) => x.game === 'courbes'))`);
    ok(g.length === 1 && g[0].level === 'facile' && g[0].aide === 'full' && (g[0].won ? g[0].score > 100 : g[0].score === 0), `partie enregistrée (${g[0] && g[0].score} pts)`);
    await p.screenshot({ path: S + '/courbes-fin.png' });
    await p.click('.cb-end button:has-text("Rejouer")'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => window.__courbes.turn === 0 && !window.__courbes.over) && await p.locator('.cb-end').count() === 0, 'rejouer : nouvelle carte');
    await p.click('.cb-top button[aria-label="Quitter"]'); await p.waitForTimeout(300);

    // ================================================================ y' = f(x, y), à trois
    await p.click('.cb-opts .seg button:has-text("y′ = f(x, y)")');
    await p.click('.cb-opts .seg button:has-text("Aucune")');
    await p.click('.cb-opts .seg button:has-text("Peu")');
    await p.click('.card:has(.cb-names) .seg button:text-is("3")');
    await p.fill('.cb-names input >> nth=0', 'Ana');
    await p.click('button:has-text("Lancer la partie")'); await p.waitForTimeout(500);
    ok(await p.locator('.cb-pl').count() === 3 && /y′ =/.test(await p.locator('.cb-prefix').innerText()), 'à trois, mode équation différentielle');
    ok(/À toi, Ana/.test(await p.locator('.cb-turn').innerText()), 'tour du premier joueur nommé');
    const nob = await p.evaluate(() => window.__courbes.obstacles.length);
    ok(nob >= 4 && nob <= 6, `peu d’obstacles (${nob})`);
    await p.fill('.cb-input input', '0.2'); await p.waitForTimeout(400);
    ok(await p.locator('.cb-aim').count() === 0, 'sans aide : pas de visée');
    await shoot(p, '-y/4 + 0.2');
    await until(p, () => window.__courbes.turn === 1 && document.querySelector('.cb-turn') && /Joueur 2/.test(document.querySelector('.cb-turn').innerText), 8000);
    ok(/Joueur 2/.test(await p.locator('.cb-turn').innerText()), 'tour suivant : Joueur 2');
    const odeOk = await p.evaluate(() => { const l = window.__courbes.log[0]; return l.shot.f === '-y/4 + 0.2' && ['edge', 'obstacle'].includes(l.res.end); });
    ok(odeOk, 'tir le long de la solution de l’équation différentielle');
    await p.screenshot({ path: S + '/courbes-ode.png' });
    await c.close();
  }

  // ================================================================ en ligne (deux appareils)
  {
    const c = await b.newContext({ viewport: { width: 1200, height: 860 } });
    await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1'); ${FAKE}`);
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
    const mk = async (uid, name) => {
      const p = await c.newPage();
      await p.addInitScript(`window.__uid = '${uid}'; window.__uname = '${name}'; { const o = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n, ...x) { return o.call(this, n + '-${uid}', ...x); }; }`); // un appareil par élève
      p.on('pageerror', (e) => { console.log('PAGEERROR', uid, e.message); fails++; });
      require('../lib/ask.cjs').accept(p);
      await p.goto(U); await p.waitForTimeout(1200);
      await p.evaluate(`${MOD('lib\\/store')}.then((m) => { m.updateSettings({ classCode: 'ABCDEFGHJK', className: 'MPSI test', classAt: Date.now() }); return m.loadClassroom(); })`);
      return p;
    };
    const A = await mk('u1', 'Alice Test');
    const B = await mk('u2', 'Bob Test');
    await A.goto(U + '#/jeux?game=courbes'); await A.waitForTimeout(800);
    await A.click('.cb-opts .set-row:has-text("Pions par joueur") .seg button:text-is("3")'); // 3 pions : un seul tir ne finit pas la partie
    await A.click('label:has-text("Prévenir la classe") input');
    await A.click('button:has-text("Créer une partie")'); await A.waitForTimeout(600);
    ok(/Salle d’attente/i.test(await A.locator('.cb-page').innerText()) && /En attente d’un adversaire/.test(await A.locator('.cb-page').innerText()), 'hôte : salle d’attente');
    ok(/visée complète/.test(await A.locator('.cb-page').innerText()) && /obstacles : normal/.test(await A.locator('.cb-page').innerText()), 'salle : aide à la visée et obstacles affichés');
    await B.goto(U + '#/classe?tab=games'); await B.waitForTimeout(900);
    ok(await B.locator('.live-row:has-text("Duel de courbes")').count() === 1, 'Classe → Jeux : la partie apparaît « en ce moment »');
    await B.goto(U + '#/jeux?game=courbes'); await B.waitForTimeout(800);
    await B.click('.cb-duel-row'); await B.waitForTimeout(500);
    await B.click('button:has-text("Rejoindre la partie")'); await B.waitForTimeout(600);
    ok(/En attente de Alice/.test(await B.locator('.cb-page').innerText()), 'invité : inscrit, attend l’hôte');
    await A.waitForTimeout(300);
    ok(await A.locator('.cb-lobby .cb-pl:not(.empty)').count() === 2, 'hôte : voit l’invité arriver');
    await A.click('button:has-text("Commencer")');
    ok(await until(A, () => !!window.__courbes) && await until(B, () => !!window.__courbes), 'la partie démarre sur les deux appareils');
    const same = await A.evaluate(() => JSON.stringify(window.__courbes.obstacles)) === await B.evaluate(() => JSON.stringify(window.__courbes.obstacles));
    ok(same, 'même carte des deux côtés');
    ok(!(await A.locator('.cb-input input').isDisabled()) && await B.locator('.cb-input input').isDisabled(), 'Alice commence, Bob attend');
    const sa = await shoot(A);
    ok(await until(B, () => window.__courbes.turn === 1, 8000), 'le tir d’Alice arrive chez Bob');
    await B.waitForTimeout(300);
    await B.screenshot({ path: S + '/courbes-enligne.png' });
    await until(B, () => !document.querySelector('.cb-input input')?.disabled, 8000);
    const killed = await B.evaluate(() => window.__courbes.units.filter((u) => !u.alive).length);
    ok(killed >= 1 && (await B.locator('.cb-log').innerText()).includes('Alice'), `chez Bob : même résultat (${killed} pion touché), historique`);
    ok(!(await B.locator('.cb-input input').isDisabled()) && await A.locator('.cb-input input').isDisabled(), 'au tour de Bob');
    await shoot(B, '0');
    ok(await until(A, () => window.__courbes.turn === 2, 8000), 'le tir de Bob arrive chez Alice');
    await until(B, () => window.__courbes.turn === 2, 8000);
    const stA = await A.evaluate(() => JSON.stringify(window.__courbes.units.map((u) => u.alive)) + JSON.stringify(window.__courbes.craters));
    const stB = await B.evaluate(() => JSON.stringify(window.__courbes.units.map((u) => u.alive)) + JSON.stringify(window.__courbes.craters));
    ok(stA === stB, 'états identiques des deux côtés');
    // Bob abandonne
    await A.waitForTimeout(3500);
    await B.click('.cb-top button[aria-label="Quitter"]'); await B.waitForTimeout(400);
    ok(await until(A, () => !!document.querySelector('.cb-end'), 8000) && /Tu as gagné/.test(await A.locator('.cb-end').innerText()), 'Bob abandonne : Alice gagne');
    const st = await A.evaluate(() => Object.values(window.__fs.read().quiz)[0].state);
    ok(st === 'done', 'salle fermée par l’hôte');
    await A.click('.cb-end button:has-text("Revanche")'); await A.waitForTimeout(800);
    ok(/manche 2/.test(await A.locator('.cb-top').innerText()) && await A.evaluate(() => window.__courbes.turn === 0 && !window.__courbes.over), 'revanche : manche 2');
    await c.close();
  }

  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK');
  process.exit(fails ? 1 : 0);
})();
