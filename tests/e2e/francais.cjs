// v1.38 : colle de français (textes, fiche, simulation, suivi, texte collé).
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
const D = OUT + '/shots24/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const SE = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/${f}\\.js/.test(n)))`;

async function wraps(p) {
  return p.evaluate(() => [...document.querySelectorAll('.fr-text .fr-t')].filter((e) => e.getBoundingClientRect().height > parseFloat(getComputedStyle(e).lineHeight) * 1.3).length);
}

(async () => {
  const b = await chromium.launch();
  for (const [w, h, mob] of [[360, 740, true], [390, 844, true], [1280, 860, false]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
    await c.route(/gstatic|firebaseio|identitytoolkit|securetoken|generativelanguage/, (r) => r.abort());
    const p = await c.newPage();
    p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
    await p.goto(U + '#/colles?s=francais'); await p.waitForTimeout(1200);
    if (w === 390) {
      ok(await p.locator('.colle-tabs button', { hasText: 'Français' }).count() === 1, 'onglet Français');
      const rows = await p.locator('.list a.art-row').count();
      ok(rows === 24, `24 textes listés (${rows})`);
      await p.screenshot({ path: D + 'hub.png', fullPage: false });
    }
    for (const id of ['lenteur', 'securite', 'ville']) {
      await p.goto(U + '#/fr/' + id); await p.waitForTimeout(500);
      const n = await wraps(p);
      ok(n === 0, `${w}px ${id} : aucune ligne repliée (${n})`);
    }
    if (w !== 390) { await c.close(); continue; }
    await p.goto(U + '#/fr/lenteur'); await p.waitForTimeout(500);
    await p.screenshot({ path: D + 'texte.png' });
    await p.click('.subtabs button:has-text("Fiche")'); await p.waitForTimeout(300);
    ok(await p.locator('text=L’auteur soutient').count() > 0, 'thèse dans la fiche');
    ok(await p.locator('.fr-q').count() === 1, 'un sujet de développement affiché');
    const refs = await p.locator('.fr-args .fr-ref').count();
    ok(refs === 5, `repères de ligne des arguments (${refs})`);
    await p.screenshot({ path: D + 'fiche.png', fullPage: true });
    await p.locator('.fr-args .fr-ref').nth(2).click(); await p.waitForTimeout(500);
    ok(await p.locator('.fr-line.mark').count() === 1, 'clic sur un repère → ligne surlignée');
    // simulation
    await p.click('button:has-text("Simuler la colle")'); await p.waitForTimeout(300);
    await p.locator('label.check input').uncheck();
    await p.click('button:has-text("Commencer la préparation")'); await p.waitForTimeout(400);
    ok(await p.locator('.phase-card', { hasText: 'Lecture' }).count() === 1, 'phase de préparation');
    await p.fill('textarea', 'Thèse : la vitesse densifie le temps');
    await p.screenshot({ path: D + 'prep.png' });
    await p.click('.session-top button:has-text("Oral")'); await p.waitForTimeout(300);
    ok(await p.locator('.oral-card h2', { hasText: 'Analyse du texte' }).count() === 1, 'oral : analyse');
    await p.click('button:has-text("Partie suivante")'); await p.waitForTimeout(200);
    ok(await p.locator('.oral-card h2', { hasText: 'Développement' }).count() === 1, 'oral : développement');
    await p.click('button:has-text("entretien")'); await p.waitForTimeout(200);
    ok(await p.locator('.oral-card .big-q li').count() === 4, 'entretien : 4 questions');
    await p.screenshot({ path: D + 'entretien.png' });
    await p.click('button:has-text("Terminer et m’évaluer")'); await p.waitForTimeout(300);
    const boxes = p.locator('.crit input[type=checkbox]');
    for (let i = 0; i < 8; i++) await boxes.nth(i).check();
    await p.click('button:has-text("Enregistrer et voir le corrigé")'); await p.waitForTimeout(400);
    ok(await p.locator('.big-score').count() === 1, 'note affichée');
    const saved = await p.evaluate(`${SE('store')}.then((m) => m.getState().kv.colles.filter((c) => c.subject === 'francais'))`);
    ok(saved.length === 1 && saved[0].frId === 'lenteur' && saved[0].score20 > 0 && saved[0].durations.parts.length === 3, `colle enregistrée (${JSON.stringify(saved[0] && { s: saved[0].score20, p: saved[0].durations.parts })})`);
    // suivi
    await p.goto(U + '#/colles?s=suivi'); await p.waitForTimeout(500);
    ok(await p.locator('main .faint', { hasText: 'Français ·' }).count() > 0, 'suivi : colle de français');
    ok(await p.locator('.list-item', { hasText: 'Thèse' }).count() === 0, 'suivi sans erreur');
    await p.locator('button.list-item', { hasText: 'Éloge du temps perdu' }).click(); await p.waitForTimeout(300);
    ok(await p.locator('.sheet', { hasText: 'Exemples culturels' }).count() === 1, 'détail : critères français');
    ok(await p.locator('.sheet a', { hasText: 'Revoir le texte' }).count() === 1, 'détail : lien vers le texte');
    await p.keyboard.press('Escape');
    // texte collé
    await p.goto(U + '#/colles?s=francais'); await p.waitForTimeout(400);
    await p.click('button:has-text("Coller un texte")'); await p.waitForTimeout(200);
    await p.fill('.sheet input >> nth=0', 'Un texte à moi');
    await p.fill('.sheet input >> nth=1', 'Un auteur, Un essai, 2012');
    const para = 'Nous croyons volontiers que la technique est neutre. Pourtant, il faut se demander si un outil ne transforme pas celui qui s’en sert. ';
    await p.fill('.sheet textarea', [para.repeat(4), 'Certes, on dira que l’homme reste libre de ses usages. Mais la question n’est pas seulement celle des usages ? '.repeat(3), 'Ainsi, comme le montre Rousseau en 1755, chaque progrès a son revers. Il ne s’agit pas de refuser la technique. '.repeat(3)].join('\n'));
    await p.click('.sheet button:has-text("Préparer la colle")'); await p.waitForTimeout(500);
    ok(/#\/fr\/mine/.test(p.url()), 'texte collé ouvert');
    ok(await p.locator('.fr-line').count() > 10, 'texte collé numéroté');
    await p.click('.subtabs button:has-text("Fiche")'); await p.waitForTimeout(300);
    ok(await p.locator('h4:has-text("Connecteurs")').count() === 1 && await p.locator('text=Rousseau').count() > 0, 'fiche de repérage automatique');
    await p.screenshot({ path: D + 'auto.png', fullPage: true });
    await p.goto(U + '#/colles?s=anglais'); await p.waitForTimeout(400);
    ok(await p.locator('text=Un texte à moi').count() === 0, 'texte français absent des articles d’anglais');
    await c.close();
  }
  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT EST OK');
  process.exit(fails ? 1 : 0);
})();
