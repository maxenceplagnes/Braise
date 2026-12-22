// v1.44 : informatique (ITC) : Python dans l'appli, exercices corrigés par tests, SQL, bacs à sable.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = 'http://localhost:5173/';
const D = OUT + '/shots69/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const SE = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/${f.replace(/\//g, '\\/')}\\.js/.test(n)))`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await c.addInitScript(`localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1');`);
  await c.route(/gstatic|firebaseio|identitytoolkit|securetoken|firestore\.googleapis|www\.google\.com/, (r) => r.abort());
  const p = await c.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
  await p.goto(U); await p.waitForTimeout(800);

  // 1. onglet Info des colles
  await p.goto(U + '#/colles?s=info'); await p.waitForTimeout(1200); ok(/#\/outils\?s=info/.test(p.url()), 'colles?s=info renvoie aux outils'); await p.goto(U + '#/outils?s=info'); await p.waitForTimeout(1200);
  ok(/Python & SQL/.test(await p.locator('.app').innerText()), 'onglet Info dans les outils');
  await p.locator('a[href="#/info"]').first().click(); await p.waitForTimeout(900);
  ok(/#\/info$/.test(p.url()), 'ouvre #/info');
  ok(await p.locator('a.list-item[href^="#/info/c/"]').count() === 11, '11 chapitres Python');
  ok(await p.locator('a.list-item[href="#/info/sql"]').count() === 1, 'chapitre SQL');
  ok(/0\/65 exercices/.test(await p.locator('.app').innerText()), 'progression 0/65');
  await p.screenshot({ path: D + 'hub.png', fullPage: true });

  // 2. chapitre
  await p.goto(U + '#/info/c/bases'); await p.waitForTimeout(700);
  const ch = await p.locator('.app').innerText();
  ok(/L’essentiel/i.test(ch) && /range/.test(ch) && await p.locator('a.list-item[href^="#/info/x/"]').count() === 5, 'chapitre : cours + 5 exercices');

  // 3. exercice : chargement de Python, code faux puis juste
  await p.goto(U + '#/info/x/sommecarres'); await p.waitForTimeout(600);
  const t0 = Date.now();
  ok(await p.locator('.itc-boot').count() === 1, 'indicateur de chargement de Python');
  await p.locator('.itc-boot').waitFor({ state: 'detached', timeout: 90000 });
  console.log('   Python prêt en', Date.now() - t0, 'ms');
  await p.fill('.itc-ta', 'def somme_carres(n):\n    s = 0\n    for k in range(n):\n        s = s + k * k\n    return s');
  await p.getByRole('button', { name: 'Tester' }).click();
  await p.locator('.itc-case').first().waitFor({ timeout: 20000 });
  const r1 = await p.locator('.app').innerText();
  ok(/Tests réussis : \d\/5/.test(r1) && !/Tous les tests passent/.test(r1), 'code faux : tests en échec');
  ok(/obtenu/.test(r1) && /attendu/.test(r1), 'obtenu / attendu affichés');
  await p.screenshot({ path: D + 'fail.png', fullPage: true });
  // erreur de syntaxe avec numéro de ligne
  await p.fill('.itc-ta', 'def somme_carres(n)\n    return 0');
  await p.getByRole('button', { name: 'Tester' }).click(); await p.waitForTimeout(1500);
  ok(/SyntaxError/.test(await p.locator('.app').innerText()) && /ligne 1/.test(await p.locator('.app').innerText()), 'erreur de syntaxe avec la ligne');
  // éditeur : auto-indentation et Tab
  await p.fill('.itc-ta', '');
  await p.locator('.itc-ta').focus();
  await p.keyboard.type('def somme_carres(n):');
  await p.keyboard.press('Enter');
  await p.keyboard.type('s = 0');
  await p.keyboard.press('Enter');
  await p.keyboard.type('for k in range(1, n + 1):');
  await p.keyboard.press('Enter');
  await p.keyboard.type('s += k * k');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Backspace');
  await p.keyboard.type('return s');
  const typed = await p.locator('.itc-ta').inputValue();
  console.log(JSON.stringify(typed)); ok(typed === 'def somme_carres(n):\n    s = 0\n    for k in range(1, n + 1):\n        s += k * k\n    return s', 'auto-indentation + retour arrière de 4 espaces');
  await p.keyboard.press('Control+Enter');
  await p.getByText('Tous les tests passent').waitFor({ timeout: 20000 });
  ok(true, 'Ctrl+Entrée : tous les tests passent');
  ok(await p.locator('a', { hasText: 'Exercice suivant' }).count() === 1, 'bouton exercice suivant');
  await p.screenshot({ path: D + 'pass.png', fullPage: true });
  const kv = await p.evaluate(`${SE('lib/store')}.then((m) => m.getState ? m.getState().kv.itc : null)`).catch(() => null);
  const st = await p.evaluate(`(async () => { const db = await ${SE('lib/db')}; return db.db.get('kv', 'itc'); })()`).catch((e) => String(e));
  ok(Array.isArray(st) && st.some((x) => x.id === 'sommecarres' && x.ok && x.tries === 3), 'progression enregistrée (kv itc) : ' + JSON.stringify(st).slice(0, 120));

  // 4. boucle infinie arrêtée
  await p.goto(U + '#/info/x/syracuse'); await p.waitForTimeout(700);
  await p.fill('.itc-ta', 'def temps_de_vol(n):\n    while True:\n        n = n + 1\n    return n');
  const t1 = Date.now();
  await p.getByRole('button', { name: 'Tester' }).click();
  await p.getByText(/Temps dépassé/).waitFor({ timeout: 60000 });
  console.log('   boucle infinie arrêtée en', Date.now() - t1, 'ms (Python relancé)');
  ok(true, 'boucle infinie : temps dépassé');
  await p.fill('.itc-ta', 'def temps_de_vol(n):\n    k = 0\n    while n != 1:\n        n = n // 2 if n % 2 == 0 else 3 * n + 1\n        k += 1\n    return k');
  await p.getByRole('button', { name: 'Tester' }).click();
  await p.getByText('Tous les tests passent').waitFor({ timeout: 90000 });
  ok(true, 'Python relancé après la boucle infinie');

  // 5. interdit + récursivité
  await p.goto(U + '#/info/x/fact'); await p.waitForTimeout(500);
  await p.fill('.itc-ta', 'def factorielle(n):\n    p = 1\n    for k in range(2, n + 1):\n        p *= k\n    return p');
  await p.getByRole('button', { name: 'Tester' }).click(); await p.locator('.itc-case').first().waitFor({ timeout: 20000 });
  ok(/doit s’appeler elle-même/.test(await p.locator('.app').innerText()) && !/Tous les tests passent/.test(await p.locator('.app').innerText()), 'récursivité exigée');
  await p.goto(U + '#/info/x/max3'); await p.waitForTimeout(500);
  await p.fill('.itc-ta', 'def maximum3(a, b, c):\n    return max(a, b, c)');
  await p.getByRole('button', { name: 'Tester' }).click(); await p.locator('.itc-case').first().waitFor({ timeout: 20000 });
  ok(/interdit ici/.test(await p.locator('.app').innerText()), 'fonction interdite signalée');
  // indice / corrigé
  await p.getByRole('button', { name: 'Indice' }).click(); await p.waitForTimeout(300);
  ok(/Indice/.test(await p.locator('.sheet').innerText()), 'indice');
  await p.locator('.sheet .btn').click(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Corrigé' }).click(); await p.waitForTimeout(300);
  await p.getByText('Le mettre dans l’éditeur').click(); await p.waitForTimeout(300);
  ok(/m = a/.test(await p.locator('.itc-ta').inputValue()), 'corrigé copié dans l’éditeur');

  // 6. exécuter + print
  await p.goto(U + '#/info/bac'); await p.waitForTimeout(600);
  await p.fill('.itc-ta', 'import math\nprint("pi", round(math.pi, 4))\nx = [1, 2]\nprint(x[5])');
  await p.getByRole('button', { name: 'Exécuter' }).click();
  await p.locator('.itc-console').waitFor({ timeout: 20000 });
  const con = await p.locator('.itc-console').innerText();
  ok(/pi 3\.1416/.test(con) && /IndexError/.test(con) && /ligne 4/.test(con), 'bac à sable : print + erreur avec ligne');
  await p.screenshot({ path: D + 'bac.png', fullPage: true });
  await p.fill('.itc-ta', 'x = input()');
  await p.getByRole('button', { name: 'Exécuter' }).click(); await p.waitForTimeout(1500);
  ok(/input\(\) n’est pas disponible/.test(await p.locator('.app').innerText()), 'input() expliqué');

  // 7. SQL
  await p.goto(U + '#/info/q/sql-compte'); await p.waitForTimeout(700);
  await p.locator('.itc-tbtn').first().click(); await p.waitForTimeout(1500);
  ok(await p.locator('.itc-table').first().locator('tbody tr').count() === 10, 'contenu de la table eleve');
  await p.fill('.itc-ta', 'SELECT classe FROM eleve');
  await p.getByRole('button', { name: 'Exécuter' }).click(); await p.waitForTimeout(1200);
  ok(/Pas encore le bon résultat/.test(await p.locator('.app').innerText()), 'SQL faux détecté');
  await p.fill('.itc-ta', 'select classe, count(id) as n from eleve group by classe;');
  await p.getByRole('button', { name: 'Exécuter' }).click(); await p.waitForTimeout(1200);
  ok(/exactement le résultat attendu/.test(await p.locator('.app').innerText()), 'SQL juste (écriture différente acceptée)');
  await p.screenshot({ path: D + 'sql.png', fullPage: true });
  await p.goto(U + '#/info/q/sql-tri'); await p.waitForTimeout(600);
  await p.fill('.itc-ta', 'SELECT nom, annee_naissance FROM eleve WHERE annee_naissance >= 2008');
  await p.getByRole('button', { name: 'Exécuter' }).click(); await p.waitForTimeout(1200);
  ok(/pas dans le bon ordre/.test(await p.locator('.app').innerText()), 'ordre des lignes signalé');
  await p.fill('.itc-ta', 'SELEC nom FROM eleve');
  await p.getByRole('button', { name: 'Exécuter' }).click(); await p.waitForTimeout(1200);
  ok(/Erreur dans la requête/.test(await p.locator('.app').innerText()), 'erreur SQL');

  // 8. progression visible dans l'accueil et recherche
  await p.goto(U + '#/info'); await p.waitForTimeout(700);
  ok(/3\/65 exercices/.test(await p.locator('.app').innerText()), 'accueil : 3/65 réussis');

  // 9. ordinateur
  await p.setViewportSize({ width: 1280, height: 860 });
  await p.goto(U + '#/info/x/dijkstra'); await p.waitForTimeout(900);
  await p.screenshot({ path: D + 'desktop.png' });
  console.log(fails ? `ÉCHECS : ${fails}` : 'TOUT OK');
  await b.close();
})();
