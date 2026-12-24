// v1.62 : lisibilité. Ouvre les écrans en clair et en sombre et mesure le contraste réel de chaque texte et icône.
const fs = require('fs'), path = require('path');
const LOG = path.join(require('./out.cjs'), 'lisibilite.jsonl');
process.env.AUD_OUT = LOG; fs.rmSync(LOG, { force: true });
require('../lib/contraste.cjs');
const { chromium } = require('playwright');
const U = process.env.U || 'http://localhost:5173/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROUTES = ['', 'outils?s=maths', 'outils?s=physique', 'outils?s=anglais', 'outils?s=francais', 'outils?s=info', 'outils?s=si', 'outils?s=tout', 'colles?s=maths', 'colles?s=francais', 'library', 'stats', 'stats?tab=grades', 'bilan', 'planning', 'classe', 'settings', 'focus', 'deck/anglais', 'session', 'jeux', 'gammes', 'concours', 'info', 'philo', 'theme', 'tournures', 'methodes', 'edt'];
(async () => {
  const b = await chromium.launch();
  for (const theme of ['light', 'dark']) {
    const part = async (routes) => {
      const c = await b.newContext({ viewport: { width: 390, height: 2000 }, colorScheme: theme });
      await c.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app']) localStorage.setItem(k, '1'); });
      await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/, (r) => r.abort());
      const p = await c.newPage();
      p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
      for (const r of routes) { await p.goto(U + '#/' + r); await sleep(r ? 700 : 1800); await p.waitForTimeout(50); if (await p.locator('.guard-card').count()) { console.log('FAIL', `écran planté : #/${r}`); fails++; } }
      await c.close();
    };
    await Promise.all([0, 1, 2].map((k) => part(['', ...ROUTES.filter((_, i) => i && i % 3 === k)])));
    // les boutons indisponibles gardent un peu de marge ; les autres suivent la règle (4,5 pour un texte, 3 pour une icône ou un gros titre)
    const bad = (fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : []).filter((x) => x.theme.startsWith(theme) && x.ratio < (x.dis ? 3 : x.need));
    for (const x of bad) console.log('   ', x.ratio, `#/${x.at.replace(/^#?\/?/, '')}`, x.sel, '«', x.txt, '»');
    ok(!bad.length, `mode ${theme === 'light' ? 'clair' : 'sombre'} : tous les textes et icônes sont lisibles (${ROUTES.length} écrans)`);
  }
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'Tout est bon');
  process.exit(fails ? 1 : 0);
})();
