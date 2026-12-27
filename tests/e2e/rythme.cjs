// Rythme des exercices : écarts affichés sur les boutons, séance qui garde de la place aux nouveaux.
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
  await p.clock.setSystemTime(new Date('2026-09-10T17:00:00'));
  await p.goto(U + '#/library?import=1'); await p.waitForTimeout(1200);
  await p.setInputFiles('.sheet input[type=file]', [writePdf(path.join(OUT, 'td-rythme.pdf'), 7)]); await p.getByText('Parfait').click({ timeout: 40000 });
  const ids = await st('(m) => [...m.getState().library.exercises.values()].map((e) => e.id)'); ok(ids.length === 10, 'dix exercices importés', ids.length);
  const iv = await st('(m, id) => m.previewIntervals(id)', ids[0]);
  ok(iv[0] === 1 && iv[1] === 2 && iv[2] >= 12 && iv[3] >= 38, 'première fois : demain, 2 jours, environ 2 et 6 semaines', iv);
  for (const id of ids.slice(0, 5)) await st('(m, exId) => m.logReview({ exId, rating: 2, durationSec: 600 })', id);
  const plan = () => st('(m) => { m.ensurePlan(true); const s = m.getState(); return m.planStatus().items.map((x) => ({ id: x.ex.id, done: x.done, neuf: !s.srs.has(x.ex.id) })); }');
  const at = async (d) => { await p.clock.setSystemTime(new Date(`${d}T17:00:00`)); await p.goto(U + '#/'); await p.reload(); await p.locator('.now-card').waitFor(); return plan(); };
  // un DS de maths qui approche fait revenir ses chapitres en avance, malgré les longs écarts
  let l = await at('2026-09-15'); const prep = await st('(m) => m.dsPreps().length');
  if (prep) ok(l.length === 5 && l.some((x) => !x.neuf), 'DS dans quelques jours : le chapitre revient plus tôt', JSON.stringify(l));
  await st('(m) => m.updateSettings({ dsPrepOff: true })');
  l = await at('2026-09-15'); ok(l.length === 3 && l.every((x) => x.neuf), 'cinq jours après : aucun exercice réussi à refaire', JSON.stringify(l));
  l = await at('2026-10-20'); ok(l.length === 3 && l.filter((x) => x.neuf).length === 1, 'cinq exercices à refaire : deux au plus, et un nouveau', JSON.stringify(l));
  // en cours de journée, la part gardée aux nouveaux ne change pas
  for (const x of l.filter((y) => !y.neuf)) await st('(m, exId) => m.logReview({ exId, rating: 3, durationSec: 600 })', x.id);
  l = await plan(); ok(l.length === 3 && l.filter((x) => !x.done).every((x) => x.neuf), 'les deux révisions faites, il ne reste que le nouveau', JSON.stringify(l));
  await st('(m) => m.addExtraToPlan(1)'); l = await st('(m) => m.planStatus().items.length'); ok(l === 4, '« Un de plus » ajoute un exercice');
  // raté : il revient le lendemain, avant les autres
  await st('(m, exId) => m.logReview({ exId, rating: 0, durationSec: 600 })', ids[9]);
  l = await at('2026-10-21'); ok(l[0].id === ids[9], 'raté la veille : en premier', JSON.stringify(l));
  // plus de nouveaux : les révisions reprennent toute la place
  for (const id of ids.slice(5)) await st('(m, exId) => m.logReview({ exId, rating: 2, durationSec: 600 })', id);
  l = await at('2026-12-20'); ok(l.length === 3 && l.every((x) => !x.neuf), 'sans nouveauté, la séance reste pleine', JSON.stringify(l));
  await p.goto(U + '#/settings?p=revisions'); ok(await p.getByText('Rythme des exercices').waitFor({ state: 'attached' }).then(() => true, () => false), 'le rythme est expliqué dans les réglages');
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'TOUT OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 700)); process.exit(1); });
