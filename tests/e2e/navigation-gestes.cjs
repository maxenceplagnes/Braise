// v1.63 : navigation (défilement retrouvé, transitions), gestes au doigt, vibrations, fenêtres.
const { chromium } = require('playwright');
const path = require('path');
const OUT = require('./out.cjs');
const decode = (b) => require('../lib/png.cjs').read(b).data;
const U = process.env.U || 'http://localhost:5173/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };

async function navigation() {
  const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:700},hasTouch:true});await c.addInitScript(()=>{for(const k of ['braise-welcome','braise-tour','braise-welcome-web','braise-tour-app'])localStorage.setItem(k,'1')});await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/,r=>r.abort());
  const p=await c.newPage();p.on('pageerror',e=>{console.log('PAGEERROR',e.message);fails++});p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&console.log('CONSOLE',m.text().slice(0,200)));
  await p.goto(U);await p.waitForTimeout(3500);const y=()=>p.evaluate(()=>Math.round(scrollY));const h=()=>p.evaluate(()=>location.hash);
  await p.goto(U+'#/outils?s=tout');await p.waitForTimeout(700);await p.evaluate(()=>scrollTo(0,260));await p.waitForTimeout(200);const y0=await y();
  const t=p.locator('.ol-tile, a.card').last();const vis=await t.evaluate(e=>{e.scrollIntoView({block:'center',behavior:'instant'});return e.getAttribute('href')});await p.waitForTimeout(150);const y1=await y();
  await t.click();await p.waitForTimeout(90);await p.screenshot({path:path.join(OUT, 'vt1.png')});const mid=await p.evaluate(()=>document.documentElement.dataset.vt+'|'+document.getAnimations().filter(a=>a.effect?.pseudoElement?.includes('view-transition')).length);console.log('   milieu',mid);
  await p.waitForTimeout(700);ok(await h()===vis,'la tuile ouvre sa page '+vis);ok(await y()===0,'nouvelle page en haut');ok(await p.evaluate(()=>!document.documentElement.classList.contains('vt')&&!document.documentElement.dataset.vt),'transition nettoyée');
  await p.goBack();await p.waitForTimeout(800);ok(Math.abs(await y()-y1)<3,`retour du téléphone : défilement retrouvé (${y1} → ${await y()})`);
  await t.click();await p.waitForTimeout(700);const bl=p.locator('.back-link').first();const len=await p.evaluate(()=>history.length);if(await bl.count()){await bl.click();await p.waitForTimeout(800);ok(Math.abs(await y()-y1)<3,`bouton Retour : défilement retrouvé (${await y()}) ${await h()}`);ok(await p.evaluate(()=>history.length)===len,'historique pas gonflé')}
  await p.evaluate(()=>scrollTo(0,200));await p.waitForTimeout(100);await p.locator('.nav a.on').click();await p.waitForTimeout(900);ok(await y()===0,'toucher l’onglet ouvert remonte en haut '+await h());
  await p.locator('.nav a[href="#/library"]').click();await p.waitForTimeout(600);await p.reload();await p.waitForTimeout(1500);ok(await h()==='#/library','rechargement');await p.goBack();await p.waitForTimeout(700);ok(/outils/.test(await h()),'retour après rechargement '+await h());
  await b.close();
}

async function gestes() {
  const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:760},hasTouch:true,isMobile:true});await c.addInitScript(()=>{for(const k of ['braise-welcome','braise-tour','braise-welcome-web','braise-tour-app'])localStorage.setItem(k,'1');window.__vib=[];navigator.vibrate=(x)=>{window.__vib.push(x);return true}});await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/,r=>r.abort());
  const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{console.log('PAGEERROR',e.message);fails++});const cdp=await c.newCDPSession(p);
  const drag=async(x0,y0,x1,y1,shot)=>{const n=8;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y:y0}]});for(let i=1;i<=n;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*i/n,y:y0+(y1-y0)*i/n}]});await p.waitForTimeout(18)}if(shot)await p.screenshot({path:shot});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})};
  await p.goto(U+'#/review/anglais?sub=grammar');await p.waitForTimeout(3500);
  ok(await p.getByText('Afficher la réponse').count()===1,'révision ouverte');const count=()=>p.locator('.session-top .tiny').innerText();const cards=()=>p.locator('.flash').first().innerText();
  const c0=await count();await drag(300,250,80,252);await p.waitForTimeout(400);ok(await count()===c0,'avant la réponse : glisser ne note pas');
  await p.getByText('Afficher la réponse').click();await p.waitForTimeout(700);ok(await p.locator('.sw-hint').count()===1,'astuce affichée');const a=await cards();
  await drag(150,250,200,252);await p.waitForTimeout(500);ok(await cards()===a&&await p.locator('.rate').count()===4,'petit glissement : la carte revient');
  await drag(120,250,280,256,path.join(OUT, 'sw.png'));await p.waitForTimeout(700);ok(await cards()!==a,'glisser à droite : carte suivante '+c0+' → '+await count());
  const rat=()=>p.evaluate(async()=>{const m=await import(performance.getEntriesByType('resource').map(e=>e.name).find(n=>/\/src\/lib\/store\.js/.test(n)));return m.getState().logs.map(l=>l.rating)});ok((await rat()).join()==='2','notée « Bien » '+(await rat()));
  await p.getByText('Afficher la réponse').click();await p.waitForTimeout(700);await drag(300,250,120,254);await p.waitForTimeout(700);ok((await rat()).join()==='2,0','glisser à gauche : « À revoir » '+(await rat()));
  ok((await p.evaluate(()=>window.__vib.length))>=4,'vibrations '+JSON.stringify(await p.evaluate(()=>window.__vib)));
  await p.goto(U+'#/planning?add=1');await p.waitForTimeout(1200);const sh=()=>p.locator('.sheet').count();ok(await sh()===1,'fenêtre ouverte');const bx=await p.locator('.sheet').boundingBox();
  await drag(195,bx.y+12,195,bx.y+60);await p.waitForTimeout(500);ok(await sh()===1,'petit tirage : elle reste');
  await drag(195,bx.y+12,195,bx.y+330,path.join(OUT, 'sheet.png'));await p.waitForTimeout(500);ok(await sh()===0,'tirée vers le bas : fermée');
  await p.goto(U+'#/settings?p=son');await p.waitForTimeout(700);ok(await p.getByText('Petits sons').count()===1,'réglage des sons');await p.screenshot({path:path.join(OUT, 'son.png')});
  await p.goto(U+'#/library');await p.waitForTimeout(500);await p.getByText('Importer').first().click();await p.waitForTimeout(500);ok(await sh()===1,'fenêtre importer');await p.keyboard.press('Escape');await p.waitForTimeout(500);ok(await sh()===0,'Échap ferme');
  await b.close();
}

/** Un lien vers une partie de l'écran déjà ouvert (recherche) doit l'afficher. */
async function liens() {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app']) localStorage.setItem(k, '1'); });
  await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/, (r) => r.abort());
  const p = await c.newPage(); p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  await p.goto(U + '#/stats'); await p.waitForTimeout(2000);
  const on = () => p.locator('.subtabs .on').first().innerText();
  const t0 = await on(); await p.goto(U + '#/stats?tab=weak'); await p.waitForTimeout(500);
  ok(await on() !== t0, `lien direct dans Statistiques (${t0} -> ${await on()})`);
  await p.goto(U + '#/gammes'); await p.waitForTimeout(700); const g0 = await p.locator('main').innerText();
  await p.goto(U + '#/gammes?tab=physique'); await p.waitForTimeout(500); ok(await p.locator('main').innerText() !== g0, 'lien direct dans Gammes');
  await p.goto(U + '#/planning'); await p.waitForTimeout(700); await p.goto(U + '#/planning?agenda=1'); await p.waitForTimeout(500);
  ok(await p.locator('.sheet').count() === 1, 'lien direct vers l’agenda dans Planning');
  await b.close();
}

/** Petit paquet fini sans exercice du jour : le bilan s'affiche (v1.50 à v1.62 : écran planté). */
async function petitPaquet() {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app']) localStorage.setItem(k, '1'); });
  await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/, (r) => r.abort());
  const p = await c.newPage(); let store = ''; p.on('request', (r) => { if (/\/src\/lib\/store\.js/.test(r.url())) store = r.url(); });
  await p.goto(U + '#/deck/anglais'); await p.waitForTimeout(2000);
  const ids = await p.evaluate(`import('${store}').then((m) => [...m.getState().cards.keys()].slice(0, 2).join(','))`);
  await p.goto(U + '#/review/anglais?ids=' + encodeURIComponent(ids)); await p.waitForTimeout(900);
  for (let i = 0; i < 2; i++) { await p.getByText('Afficher la réponse').click(); await p.waitForTimeout(2300); await p.locator('.rate').nth(2).click(); await p.waitForTimeout(400); }
  await p.waitForTimeout(600);
  ok(await p.locator('.guard-card').count() === 0 && await p.locator('h1', { hasText: 'Paquet révisé' }).count() === 1, 'paquet de 2 cartes : bilan affiché');
  ok(/Encore 3 cartes/.test(await p.locator('main').innerText()), 'il reste 3 cartes pour la flamme');
  await b.close();
}

/** La barre du bas reste immobile et au-dessus de la page pendant une transition (v1.63 : la page passait par-dessus). */
async function barre() {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { for (const k of ['braise-welcome', 'braise-tour', 'braise-welcome-web', 'braise-tour-app']) localStorage.setItem(k, '1'); });
  await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/, (r) => r.abort());
  const p = await c.newPage(); p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  await p.goto(U); await p.waitForTimeout(2200);
  await p.evaluate(() => { window.__vt = 0; new MutationObserver(() => { if (document.documentElement.classList.contains('vt')) window.__vt++; }).observe(document.documentElement, { attributes: true }); });
  for (const i of [1, 2, 3, 4, 0, 2]) await p.evaluate((k) => document.querySelectorAll('.app > .nav > a[href^="#"]')[k].click(), i);
  await p.waitForTimeout(700);
  ok(await p.evaluate(() => window.__vt) === 0, 'entre onglets : la barre ne participe pas à l’animation');
  ok(/#\/outils/.test(p.url()) && /Outils/.test(await p.locator('.app > .nav a.on').innerText()) && await p.locator('h1', { hasText: 'Outils' }).count() === 1, 'onglets tapés très vite : bonne page, bon onglet');
  await p.evaluate(() => { const go = () => { const a = document.getAnimations().filter((x) => x.effect?.pseudoElement); if (a.length) { a.forEach((x) => { x.pause(); x.currentTime = 60; }); window.__a = a; } else requestAnimationFrame(go); }; requestAnimationFrame(go); });
  await p.locator('main a[href^="#/colles"]').first().click({ noWaitAfter: true }); await p.waitForTimeout(500);
  const clip = { x: 0, y: 775, width: 390, height: 69 }, mid = decode(await p.screenshot({ clip }));
  await p.evaluate(() => window.__a.forEach((x) => x.finish())); await p.waitForTimeout(500);
  const end = decode(await p.screenshot({ clip })); let max = 0;
  for (let i = 0; i < end.length; i++) max = Math.max(max, Math.abs(end[i] - mid[i]));
  ok(max <= 12, `carte ouverte : barre identique pendant et après (écart ${max}/255)`);
  await b.close();
}

Promise.all([navigation(), gestes(), liens(), petitPaquet(), barre()]).then(() => { console.log(fails ? `${fails} échec(s)` : 'TOUT OK'); process.exit(fails ? 1 : 0); });
