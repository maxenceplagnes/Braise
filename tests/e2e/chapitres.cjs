// Séance du jour : chapitres variés par défaut, « Récents d'abord » au choix, rattrapage et DS limités.
const { chromium } = require('playwright'); const path = require('path');
const { writePdf } = require('./pdf.cjs'); const OUT = require('./out.cjs');
const U = process.env.U || 'http://localhost:5173/';
let fails = 0; const ok = (c, m, x = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m} ${c ? '' : x}`); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app', 'braise-tour-invite']) localStorage.setItem(k, '1'); localStorage.setItem('braise-nouveautes', '9.0'); });
  await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/, (r) => r.abort());
  const p = await c.newPage(); let SU = ''; p.setDefaultTimeout(10000);
  p.on('request', (r) => { if (/\/src\/lib\/store\.js/.test(r.url())) SU = r.url(); });
  p.on('pageerror', (e) => { fails++; console.log('PAGEERROR', e.message); });
  const st = (f, a) => p.evaluate(`import('${SU}').then((m) => (${f})(m, ${JSON.stringify(a ?? null)}))`);
  await p.clock.setSystemTime(new Date('2026-12-28T17:00:00')); // vacances : pas de DS dans les 5 jours
  await p.goto(U + '#/library?import=1'); await p.waitForTimeout(1200);
  await p.setInputFiles('.sheet input[type=file]', [3, 5, 7, 9, 10].map((n) => writePdf(path.join(OUT, `ch${n}.pdf`), 7, n))); await p.getByText('Parfait').click({ timeout: 60000 });
  const nb = await st('(m) => m.getState().library.exercises.size'); ok(nb === 50, 'cinq chapitres de dix exercices', nb);
  await st('(m) => m.updateSettings({ sober: true })'); // pas d'animation d'évolution par-dessus les boutons
  const plan = () => st('(m) => { m.ensurePlan(true); return m.planStatus().items.map((x) => Number(x.ex.chapterKey.split(":")[1])); }');
  const at = async (d) => { await p.clock.setSystemTime(new Date(`${d}T17:00:00`)); await p.reload(); await p.locator('.app > .nav').waitFor(); await p.waitForTimeout(300); };
  const doAll = () => st('async (m) => { for (const x of m.planStatus().items) if (!x.done) await m.logReview({ exId: x.ex.id, rating: 2, durationSec: 700 }); }');
  // variés : jour après jour
  const seen = []; for (const d of ['2026-12-28', '2026-12-29', '2026-12-30']) { await at(d); const l = await plan(); ok(new Set(l).size === 3, `${d} : trois chapitres différents`, l.join()); seen.push(...l); await doAll(); }
  ok(new Set(seen).size === 5, 'en trois jours, les cinq chapitres y passent', seen.join());
  // une mauvaise note au chapitre 10
  await at('2026-12-31'); await st('(m) => m.saveGrade({ kind: "ds", subject: "maths", date: "2026-12-30", title: "Chapitre 10", value: 5, outOf: 20, coef: 1 })');
  let l = await plan(); ok(l.filter((x) => x === 10).length === 1 && l.length === 3, 'chapitre 10 à rattraper : un exercice sur trois', l.join());
  // le réglage, dans l'appli
  await p.goto(U + '#/settings?p=revisions'); const row = p.locator('.set-row', { hasText: 'Chapitres des exercices' }); await row.scrollIntoViewIfNeeded();
  ok(await row.locator('button.on').innerText() === 'Variés', 'réglage : « Variés » par défaut'); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, 'chapitres-reglage.png') });
  await row.getByRole('button', { name: 'Récents' }).click(); await p.waitForTimeout(400);
  l = await st('(m) => m.planStatus().items.map((x) => Number(x.ex.chapterKey.split(":")[1]))'); ok(l.length === 3 && l.every((x) => x === 10), '« Récents d’abord » : le rattrapage passe devant, et la séance change tout de suite', l.join());
  await st('(m) => { const g = m.getState().kv.grades.find((x) => !x.deleted); m.setGradeRescue(g.id, "off"); }');
  l = await plan(); ok(l.filter((x) => x >= 9).length >= 2, 'sans rattrapage : surtout les deux derniers chapitres', l.join());
  await p.reload(); await row.waitFor(); ok(await row.locator('button.on').innerText() === 'Récents d’abord', 'le choix est retenu');
  await row.getByRole('button', { name: 'Variés' }).click(); await p.waitForTimeout(400); l = await st('(m) => m.planStatus().items.map((x) => x.ex.chapterKey)'); ok(new Set(l).size === 3, 'retour à « Variés »', l.join());
  // un DS de maths dans quelques jours
  await at('2027-01-12'); const n = await st('(m) => { m.updateSettings({ dsPrep: { "2027-01-16:maths": { chapters: ["maths:10"] } } }); return m.dsPreps().length; }');
  l = await plan(); ok(n === 1 && l.length === 5 && l.filter((x) => x === 10).length === 3, 'DS dans 4 jours : trois exercices du DS sur cinq, deux d’ailleurs', `${n} ${l.join()}`);
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'TOUT OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 700)); process.exit(1); });
