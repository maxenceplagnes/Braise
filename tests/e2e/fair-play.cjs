// Fair-play (anti-farm) + musiques du mode concentration
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const D = OUT;
let fails = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) fails++; };
const STORE = "performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/store\\.js/.test(n))";
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await c.addInitScript(() => { localStorage.setItem('braise-welcome', '1'); localStorage.setItem('braise-tour', '1'); localStorage.setItem('braise-welcome-web', '1'); });
  await c.route(/googleapis|gstatic|firebaseio/, (r) => r.abort());
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:5173/'); await p.waitForTimeout(900);

  // ---- règles (fonction pure)
  const u = await p.evaluate(async () => {
    const { fairPlay, FAIR_SINCE } = await import('/src/lib/fair.js');
    const now = Date.now(); let i = 0, t = now - 6 * 3600000;
    // horloge : chaque action arrive après la précédente, au rythme déclaré (+ gap)
    const at = (sec, gap = 0.4) => (t += (sec + gap) * 1000);
    const card = (cardId, sec, rating = 2, o = {}) => ({ id: `c${i++}`, kind: 'card', cardId, ts: o.ts ?? at(sec, o.gap), rating, durationSec: sec, fp: 1, ...o.x });
    const ex = (exId, sec, rating = 2, o = {}) => ({ id: `e${i++}`, exId, ts: o.ts ?? at(sec, o.gap), rating, stars: 3, durationSec: sec, fp: 1, ...o.x });
    const reset = () => { t = now - 6 * 3600000; };
    const r = {};
    // cartes : lue OK, trop rapide = 0, même carte 2 fois = 0
    reset(); let f = fairPlay([card('a', 6), card('b', 0.8), card('a', 7)]);
    r.cards = [...f.xpOf.values()];
    // HONNÊTES : élève très rapide (300 cartes à 0,4 s, le minimum de l'écran) → aucune pénalité
    reset(); f = fairPlay(Array.from({ length: 300 }, (_, k) => card(`h${k}`, 0.4, 2, { gap: 0.1 })));
    r.fastHonest = { pen: f.penalties.length, xp: f.xp };
    // HONNÊTES : ancienne version de l'appli (durée arrondie à 0, pas de fp) → aucune pénalité
    reset(); f = fairPlay(Array.from({ length: 100 }, (_, k) => card(`o${k}`, 0, 2, { x: { fp: undefined } })));
    r.oldClient = f.penalties.length;
    // HONNÊTES : épreuve de 12 exercices validés d'un coup (2 s chacun) → aucune pénalité
    reset(); const t0 = at(30); f = fairPlay(Array.from({ length: 40 }, (_, k) => ex(`x${k}`, 2, 2, { ts: t0 + k * 5, x: { via: 'exam' } })));
    r.exam = f.penalties.length;
    // HONNÊTES : exercices à 5 s (dès que le bouton se débloque) → aucune pénalité, XP réduite après 5
    reset(); f = fairPlay(Array.from({ length: 40 }, (_, k) => ex(`q${k}`, 5)));
    r.quickEx = { pen: f.penalties.length, full: [...f.xpOf.values()].filter((x) => x >= 15).length, xp: [...f.xpOf.values()] };
    // HONNÊTES : 30 vraies colles saisies d'un coup (rattrapage) → aucune pénalité, 10 comptent
    f = fairPlay([], { colles: Array.from({ length: 30 }, (_, k) => ({ id: `r${k}`, kind: 'real', createdAt: now + k, date: new Date(now - (k + 1) * 86400000).toISOString().slice(0, 10) })) });
    r.backlog = { pen: f.penalties.length, hx: f.colleHx };
    // TRICHE : 30 cartes notées en 0,1 s (script) → carton jaune, XP jamais négative
    reset(); f = fairPlay(Array.from({ length: 30 }, (_, k) => card(`s${k}`, 0.1, 0, { gap: 0.05 })));
    r.spam = { xp: f.xp, pen: f.penalties.length, hx: f.hxPenalty };
    // TRICHE noyée dans du travail normal : 30 express sur 60 actions → carton ; 30 sur 300 → non (10 %)
    reset(); f = fairPlay([...Array.from({ length: 30 }, (_, k) => card(`n${k}`, 6)), ...Array.from({ length: 30 }, (_, k) => card(`x${k}`, 0.1, 0))]);
    r.spam2 = { xp: f.xp, gross: f.xpGross };
    reset(); f = fairPlay([...Array.from({ length: 270 }, (_, k) => card(`n${k}`, 6)), ...Array.from({ length: 30 }, (_, k) => card(`x${k}`, 0.1, 0))]);
    r.spam3 = f.penalties.length;
    // TRICHE : exercices « réussis » en 1 s (script)
    reset(); f = fairPlay(Array.from({ length: 30 }, (_, k) => ex(`z${k}`, 1)));
    r.exCheat = f.penalties.length;
    // plusieurs onglets : 10 exercices déclarés à 300 s mais validés toutes les 10 s → temps réel 10 s
    reset(); f = fairPlay(Array.from({ length: 10 }, (_, k) => ex(`t${k}`, 300, 2, { ts: now - 3600000 + k * 10000 })));
    r.tabs = [...f.xpOf.values()];
    // rendement décroissant : 450 cartes différentes bien lues
    reset(); f = fairPlay(Array.from({ length: 450 }, (_, k) => card(`d${k}`, 5)));
    const v = [...f.xpOf.values()]; r.taper = [v[0], v[250], v[449], f.cardsOk];
    // même exercice : raté puis réussi (le gain s'ajoute), puis re-réussi (rien)
    reset(); f = fairPlay([ex('e1', 300, 0), ex('e1', 300, 2), ex('e1', 300, 2)]);
    r.again = [...f.xpOf.values()];
    // historique d'avant : intact
    const old = now - 400 * 86400000;
    f = fairPlay(Array.from({ length: 30 }, (_, k) => card('same', 0.1, 0, { ts: old + k })));
    r.old = { xp: f.xp, pen: f.penalties.length };
    // colles : 5 vraies le même jour → 2 ; date future → 0 ; simulation bâclée → 0
    const today = new Date(now).toISOString().slice(0, 10);
    f = fairPlay([], { colles: [
      ...Array.from({ length: 5 }, (_, k) => ({ id: `k${k}`, kind: 'real', createdAt: now + k, date: today })),
      { id: 'fut', kind: 'real', createdAt: now, date: '2099-01-01' },
      { id: 'sim', kind: 'practice', createdAt: now, durations: { total: 20 } },
      { id: 'sim2', kind: 'practice', createdAt: now + 9, durations: { total: 900 } },
    ] });
    r.colles = { hx: f.colleHx, b: ['fut', 'sim'].map((x) => f.blocked.get(x)) };
    // concentration : 15 h d'affilée → 4 h + 2 h ; deux appareils en même temps → compté une fois
    const end = now - 60000;
    f = fairPlay([], { focus: [{ day: today, ts: end, min: 900 }] }); r.focus = f.focusMin;
    f = fairPlay([], { focus: [{ day: today, ts: end, min: 120 }, { day: today, ts: end - 60000, min: 120 }] }); r.overlap = f.focusMin;
    // pénalités qui s'alourdissent, remises à zéro après un mois
    const dayTs = (d) => now + d * 86400000;
    f = fairPlay([0, 1, 2, 40].flatMap((d) => Array.from({ length: 30 }, (_, k) => card(`p${d}-${k}`, 0.1, 0, { ts: dayTs(d) + k * 300 }))));
    r.escal = f.penalties.map((x) => x.xp);
    r.since = FAIR_SINCE;
    return r;
  });
  console.log('   ', JSON.stringify(u));
  ok(u.cards.join() === '2,0,0', 'cartes : trop rapide et doublon sans XP');
  ok(u.fastHonest.pen === 0, 'honnête très rapide (0,4 s/carte) : aucune pénalité');
  ok(u.oldClient === 0, 'ancienne version de l’appli : aucune pénalité');
  ok(u.exam === 0, 'épreuve validée d’un coup : aucune pénalité');
  ok(u.quickEx.pen === 0 && u.quickEx.full === 5, `exercices à 5 s : pas de pénalité, 5 plein tarif (${u.quickEx.xp.slice(0, 8)})`);
  ok(u.backlog.pen === 0 && u.backlog.hx === 50, `30 anciennes colles saisies : aucune pénalité, 10 comptent (${u.backlog.hx} HX)`);
  ok(u.spam.pen === 1 && u.spam.xp === 0 && u.spam.hx === 10, 'script de cartes : carton jaune, XP jamais négative');
  ok(u.spam2.xp === u.spam2.gross - 50, 'pénalité de 50 XP');
  ok(u.spam3 === 0, 'quelques erreurs noyées dans une grosse journée : pas de carton (seuil de 30 %)');
  ok(u.exCheat === 1, 'exercices « réussis » en 1 s : carton jaune');
  ok(u.tabs.slice(0, 6).every((x) => x === 30) && u.tabs.slice(6).every((x) => x < u.tabs[0] / 4), `plusieurs onglets : temps compté une fois (${u.tabs})`);
  ok(u.taper[0] === 2 && u.taper[1] === 1 && u.taper[2] === 0 && u.taper[3] === 400, `rendement décroissant des cartes (${u.taper})`);
  ok(u.again[0] > 0 && u.again[1] > 0 && u.again[2] === 0, `refaire un exercice : seul le meilleur compte (${u.again})`);
  ok(u.old.xp === 30 && u.old.pen === 0, 'historique d’avant la mise à jour intact');
  ok(u.colles.hx === 20 && u.colles.b.join() === 'cap,fast', `colles : 2 par date, pas de date future, simulation bâclée (${JSON.stringify(u.colles)})`);
  ok(u.focus === 360, `concentration : rendement décroissant (${u.focus} min)`);
  ok(u.overlap === 121, `deux appareils en même temps : compté une fois (${u.overlap} min)`);
  ok(u.escal.join() === '50,100,200,50', `pénalités croissantes, remises à zéro après un mois (${u.escal})`);

  // ---- dans l'appli
  const before = await p.evaluate(async (S) => { const m = await import(eval(S)); return { xp: m.getState().game.xp, hx: m.getState().hx.balance }; }, STORE);
  const res = await p.evaluate(async (S) => {
    const m = await import(eval(S));
    const out = [];
    for (let k = 0; k < 30; k++) out.push((await m.logCard({ cardId: `voc:test${k}:ef`, rating: 0, durationSec: 0.1 })).xp);
    const ok2 = (await m.logCard({ cardId: 'voc:slow:ef', rating: 2, durationSec: 8 })).xp;
    return { out, ok2, xp: m.getState().game.xp, hx: m.getState().hx.balance, pen: m.getState().fair.penalties.length };
  }, STORE);
  ok(res.out.every((x) => x === 0) && res.ok2 === 2, 'XP renvoyée par logCard : 0 si trop rapide');
  ok(res.pen === 1 && res.xp === Math.max(0, before.xp + 2 - 50) && res.hx === before.hx - 10 + 2, `pénalité (−10 HX, +2 du jour de flamme) appliquée (${before.xp}→${res.xp} XP, ${before.hx}→${res.hx} HX)`);
  await p.waitForTimeout(300);
  const toasts = await p.$$eval('.toast', (l) => l.map((x) => x.textContent));
  ok(toasts.some((t) => /Trop rapide/.test(t)) && toasts.some((t) => /Carton jaune/.test(t)), 'toasts « Trop rapide » et « Carton jaune »');
  await p.screenshot({ path: `${D}/shots18/fair-toast.png` });
  await p.goto('http://localhost:5173/#/stats'); await p.waitForTimeout(700);
  ok(await p.isVisible('.fair.warn'), 'Stats : pénalité affichée');
  await p.click('.fair summary'); await p.waitForTimeout(200);
  await p.locator('.fair').scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${D}/shots18/fair-stats.png` });
  await p.goto('http://localhost:5173/#/shop'); await p.waitForTimeout(700);
  const rows = await p.evaluate(async (S) => (await import(eval(S))).getState().hx.rows.filter((r) => r.penalty).map((r) => `${r.label} ${r.hx}`), STORE);
  ok(rows.length === 1 && /−?-10$/.test(rows[0]), `Boutique : ligne de pénalité (${rows})`);

  // ---- musiques
  await p.goto('http://localhost:5173/#/focus'); await p.waitForTimeout(700);
  ok(await p.isVisible('text=Musique chill'), 'section Musique chill');
  const chips = await p.$$eval('.amb-music', (l) => l.length);
  ok(chips === 8, `${chips} musiques`);
  await p.locator('.amb-card').scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${D}/shots18/focus-music.png` });
  for (const name of ['Lo-fi chill', 'Lo-fi sous la pluie', 'Piano calme', 'Jazz café', 'Nappes ambient', 'Lo-fi de nuit', 'Kalimba zen', 'Synthwave calme']) {
    await p.click(`.amb-music:has-text("${name}")`); await p.waitForTimeout(1200);
    const playing = await p.evaluate(async () => (await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/lib\/ambience\.js/.test(n)))).nowPlaying());
    ok(playing && playing.startsWith('m:'), `aperçu ${name} (${playing})`);
  }
  await p.click('.amb-chip:has-text("Silence")'); await p.waitForTimeout(300);
  ok(!(await p.evaluate(async () => (await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/lib\/ambience\.js/.test(n)))).nowPlaying())), 'silence coupe la musique');
  ok(!errs.length, `aucune erreur JS ${errs.join(' | ')}`);
  await b.close();
  console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT OK');
})();
