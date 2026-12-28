// v1.72 : nouvel accueil, mes résultats, rattrapage, confirmations, « Annuler », quoi de neuf.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = require('./out.cjs');
const { writePdf } = require('./pdf.cjs');
const U = process.env.U || 'http://localhost:5173/';
const D = path.join(OUT, 'shots-resultats'); fs.mkdirSync(D, { recursive: true });
let fails = 0; const ok = (c, m, x) => { console.log(c ? 'ok  ' : 'FAIL', m, c ? '' : x ?? ''); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await c.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app', 'braise-tour-invite']) localStorage.setItem(k, '1'); });
  await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/, (r) => r.abort());
  const p = await c.newPage(); let SU = ''; p.setDefaultTimeout(8000);
  p.on('request', (r) => { if (/\/src\/lib\/store\.js/.test(r.url())) SU = r.url(); });
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  p.on('dialog', (d) => { ok(false, `fenêtre du navigateur : ${d.message()}`); d.accept(); });
  const st = (code) => p.evaluate(`import('${SU}').then(async (m) => { const s = m.getState(); ${code} })`);
  const shot = (n, full) => p.screenshot({ path: path.join(D, `${n}.png`), fullPage: !!full });
  const go = async (h, sel) => { await p.goto(`${U}#/${h}`); await p.locator(sel).first().waitFor(); await p.waitForTimeout(350); };
  await p.clock.setSystemTime(new Date('2026-12-15T17:00:00'));
  await p.goto(`${U}#/library?import=1`); await p.waitForTimeout(1500);
  await p.setInputFiles('.sheet input[type=file]', [writePdf(path.join(OUT, 'td-res.pdf'))]); await p.getByText('Parfait').tap({ timeout: 40000 });
  // notes : DS avec moyenne de classe, note Pronote sur 10, colles, une matière sans fiche
  await st(`const g = (x) => m.saveGrade({ kind: 'ds', outOf: 20, coef: 1, ...x });
    g({ subject: 'maths', date: '2026-09-20', title: 'DS 1', value: 12 }); g({ subject: 'maths', date: '2026-10-18', title: 'DS 2', value: 11, classAvg: 9, rank: 6, of: 42 });
    g({ subject: 'maths', date: '2026-12-10', title: 'DS 3 : travaux dirigés', value: 6.5, classAvg: 9.5, rank: 30, of: 42 });
    g({ subject: 'physique', date: '2026-10-02', title: 'Interro', value: 6, outOf: 10, classAvg: 5, pn: { a: 5 } }); g({ subject: 'physique', date: '2026-12-01', title: 'DS 2', value: 15 });
    m.saveColle({ kind: 'real', subject: 'maths', date: '2026-12-14', title: 'Chapitre 3', score20: 8, who: 'M. Doe', advice: 'Revoir les racines' });
    m.saveColle({ kind: 'real', subject: 'anglais', date: '2026-12-01', title: 'Article', score20: 14 });`);
  // --- accueil
  await go('', '.now-card'); await p.locator('.rem-line').waitFor();
  const line = await p.locator('.rem-line').innerText();
  ok(/rappels?/.test(line) && /Rattrapage/.test(line), 'accueil : rappels sur une ligne', line);
  ok(/exercice/.test(await p.locator('.now-card h2').innerText()) && /environ \d+ min/.test(await p.locator('.now-card').innerText()), 'accueil : à faire maintenant, avec la durée');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'accueil : rien ne dépasse'); await shot('1-accueil');
  await p.locator('.rem-line').tap(); await p.waitForTimeout(250); await shot('2-rappels');
  const resc = p.locator('.rescue-card'); const txt = await resc.allInnerTexts();
  ok(txt.length === 2 && txt.every((t) => /Chapitre 3/.test(t) && /3 exercices/.test(t)), 'DS et colle ratés : chapitre retrouvé, 3 exercices proposés', txt);
  await resc.first().getByText('3 exercices').tap(); await p.locator('.session-top').waitFor(); ok(/drill/.test(p.url()) && await p.locator('.session-top').count() === 1, 'les exercices du chapitre s’ouvrent');
  // --- mes résultats
  await go('resultats', '.res-subj'); const page = await p.locator('.main').innerText(); await shot('3-resultats', true);
  ok(/Ça monte\s*Physique/.test(page) && /Ça baisse\s*Math/.test(page), 'matières qui montent et qui baissent', page.slice(0, 400));
  const m = await p.locator('.res-subj', { hasText: 'Mathématiques' }).innerText(); ok(/DS 9,8/.test(m) && /Colles 8/.test(m) && /Classe −0,5/.test(m) && /30e \/ 42/.test(m), 'maths : DS, colles, écart à la classe, rang', m);
  const ph = await p.locator('.res-subj', { hasText: 'Physique' }).innerText(); ok(/Classe \+2/.test(ph), 'note Pronote sur 10 : écart à la classe ramené sur 20', ph);
  await p.locator('.res-head').first().tap(); await p.locator('.grade-chart').waitFor(); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'résultats : rien ne dépasse'); await shot('4-detail');
  await p.locator('.rescue-card').first().getByText('Arrêter').tap(); await p.getByText('Rattrapage arrêté').waitFor(); const after = await p.locator('.rescue-card').count();
  await p.locator('.toast-act').tap(); await p.waitForTimeout(300); ok(after === 1 && await p.locator('.rescue-card').count() === 2, 'colle : rattrapage arrêté puis repris avec « Annuler »');
  // --- suppression annulable (élément de liste, photo et enregistrement compris)
  const id = await st(`const x = m.saveColle({ kind: 'real', subject: 'maths', date: '2026-11-03', title: 'À effacer', score20: 12, audio: true }); return x.id;`);
  const blob = (k) => p.evaluate((key) => new Promise((r) => { const q = indexedDB.open('braise'); q.onsuccess = () => { const t = q.result.transaction('blobs').objectStore('blobs').get(key); t.onsuccess = () => r(t.result ?? null); }; }), k);
  await p.evaluate((k) => new Promise((r) => { const q = indexedDB.open('braise'); q.onsuccess = () => { const t = q.result.transaction('blobs', 'readwrite'); t.objectStore('blobs').put('son', k); t.oncomplete = r; }; }), `audio:${id}`);
  await go('colles?s=suivi', '.list-item'); await shot('5-suivi'); await p.locator('.list-item', { hasText: 'À effacer' }).tap(); await p.locator('.sheet .danger').tap(); await p.getByText('Colle supprimée').waitFor(); await p.waitForTimeout(300); await shot('5-annuler');
  ok(await p.locator('.list-item', { hasText: 'À effacer' }).count() === 0 && await blob(`audio:${id}`) === null, 'colle supprimée tout de suite, sans question');
  await p.locator('.toast-act').tap(); await p.locator('.list-item', { hasText: 'À effacer' }).waitFor(); ok(await blob(`audio:${id}`) === 'son', '« Annuler » : la colle et son enregistrement reviennent');
  ok(await st(`const x = s.kv.colles.find((y) => y.id === ${JSON.stringify(id)}); return x.score20 === 12 && !x.deleted;`), 'et la note est intacte');
  // --- confirmation : Échap et « Annuler » ne font rien, « oui » agit
  const n = () => st('return s.docs.length;'), n0 = await n();
  await go('chapter/' + encodeURIComponent(await st('return s.library.chapters[0].key;')), 'h1');
  await st("const { ask } = await import(location.origin + '/src/lib/ask.js'); window.__r = []; ask('Supprimer ce document ? Ton historique est conservé.', { yes: 'Supprimer', danger: true }, () => window.__r.push('oui'));"); await p.locator('.ask').waitFor(); await p.waitForTimeout(250); await shot('6-question');
  ok(await p.evaluate(() => document.activeElement.className.includes('ask-no')), 'question dangereuse : « Annuler » est choisi d’avance'); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  ok(await p.locator('.ask').count() === 0 && await p.evaluate(() => window.__r.length) === 0 && await n() === n0, 'Échap : rien ne se passe');
  await go('settings', 'h1');
  // --- quoi de neuf
  await go('nouveautes', '.news-v'); const v = await p.evaluate(async () => (await import('/src/lib/version.js')).APP_VERSION); await shot('7-nouveautes');
  ok((await p.locator('.news-v').first().innerText()).includes(`v${v}`), 'quoi de neuf : la version en cours est décrite');
  // --- à l'ouverture après une mise à jour
  const pop = p.locator('.news-pop'), seen = (x) => p.evaluate((y) => { if (y) localStorage.setItem('braise-nouveautes', y); return localStorage.getItem('braise-nouveautes'); }, x);
  const open = async (h) => { await p.evaluate((x) => { location.hash = '#/' + x; }, h); await p.reload(); await p.locator('.app > .nav').waitFor(); };
  await open(''); await p.waitForTimeout(1200); ok(await pop.count() === 0, 'version déjà vue : pas de fenêtre');
  await seen('1.71'); await open(''); await pop.waitFor(); await p.waitForTimeout(300); await shot('8-maj');
  ok(/Mise à jour/i.test(await pop.innerText()) && await p.locator('.news-list > div').count() >= 5, 'mise à jour : la fenêtre s’ouvre avec les changements');
  ok(await p.evaluate(() => { const r = document.querySelector('.news-pop').getBoundingClientRect(), k = document.querySelector('.news-pop .ask-ok').getBoundingClientRect(); return r.top >= 0 && k.bottom <= innerHeight; }), 'le bouton OK est toujours visible');
  await p.locator('.news-pop .ask-ok').click(); ok(await pop.count() === 0 && await seen() === v, 'OK : fermée et retenue');
  await open(''); await p.waitForTimeout(1200); ok(await pop.count() === 0, 'elle ne revient pas');
  await seen('1.72'); await open(''); await pop.waitFor(); await p.waitForFunction(() => document.activeElement?.matches('.news-pop')); await p.keyboard.press('Enter'); await p.waitForTimeout(150); ok(await pop.count() === 0, 'clavier : Entrée ferme');
  const [before, fresh] = await p.evaluate(async () => { const { NEWS } = await import('/src/data/nouveautes.js'); return [NEWS[1].v, NEWS[0].items.length]; });
  await seen(before); await open(''); await pop.waitFor(); ok(await p.locator('.news-list > div').count() === fresh, 'seulement ce qui a changé depuis la dernière visite');
  await p.locator('.news-x').click(); ok(await pop.count() === 0 && await seen() === v, 'la croix ferme aussi');
  await seen(before); await open('gammes/run?src=m:deriv&n=10'); await p.waitForTimeout(1500); ok(await pop.count() === 0, 'jamais au milieu d’un exercice');
  await p.evaluate(() => { location.hash = '#/'; }); await pop.waitFor(); ok(true, 'elle attend le retour à l’accueil');
  await p.locator('.news-all').click(); await p.locator('.news-v').first().waitFor(); ok(await pop.count() === 0, 'lien vers toutes les mises à jour');
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'TOUT OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 700)); process.exit(1); });
