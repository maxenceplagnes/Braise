// v1.63 : bilan de fin de séance et bilan de la semaine.
const { chromium } = require('playwright');
const path = require('path');
const OUT = require('./out.cjs');
const U = process.env.U || 'http://localhost:5173/';
let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const { writePdf } = require('./pdf.cjs');

(async () => {
  const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:900},hasTouch:true,acceptDownloads:true});await c.addInitScript(()=>{for(const k of ['braise-welcome','braise-tour','braise-welcome-web','braise-tour-app'])localStorage.setItem(k,'1')});await c.route(/googleapis|gstatic|firebaseio|pcloud|google\.com/,r=>r.abort());
  const p=await c.newPage();let SU='';p.on('request',r=>{if(/\/src\/lib\/store\.js/.test(r.url()))SU=r.url()});p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.log('PAGEERROR',e.message);fails++});
  await p.clock.setSystemTime(new Date('2026-12-14T18:00:00'));await p.goto(U+'#/library?import=1');await p.waitForTimeout(2200);await p.setInputFiles('.sheet input[type=file]',[writePdf(path.join(OUT, 'td-bilan.pdf'))]);await p.waitForSelector('text=Parfait',{timeout:40000});await p.click('text=Parfait');
  const plan=[[14,2],[15,3],[16,0],[21,2],[22,4],[23,1],[24,3],[26,5]];let k=0;
  for(const [d,n] of plan){await p.clock.setSystemTime(new Date(`2026-12-${d}T18:00:00`));await p.evaluate(`import('${SU}').then(async(m)=>{const ex=[...m.getState().library.exercises.keys()],en=[...m.getState().cards.keys()].filter(x=>!x.startsWith('card:'));for(let i=0;i<${n};i++){await m.logReview({exId:ex[0],rating:(i%4)||2,durationSec:900});await m.logCard({cardId:en[${k}+i],rating:2,durationSec:70});}})`);k+=n;}
  await p.clock.setSystemTime(new Date('2026-12-27T18:00:00'));await p.goto(U+'#/');await p.reload();await p.waitForTimeout(2600);const ev=p.locator('.m-evolve');if(await ev.count()){await p.waitForTimeout(4200);await ev.locator('button').last().click().catch(()=>{});await p.waitForTimeout(600)}
  ok(await p.locator('.bilan-card').count()===1,'dimanche : carte du bilan sur l’accueil « '+(await p.locator('.bilan-card').innerText().catch(()=>'')).replace(/\n/g,' · ')+' »');await p.screenshot({path:path.join(OUT, 'bil-home.png')});
  await p.locator('.rem-line').click();await p.locator('.bilan-card a').click();await p.waitForTimeout(1500);ok(/bilan\?w=2026-12-21/.test(p.url()),'ouvre la bonne semaine');await p.screenshot({path:path.join(OUT, 'bil-page.png')});console.log('   ',await p.locator('.bilan-img').getAttribute('aria-label'));
  const u=await p.evaluate(()=>document.querySelector('.bilan-img').toDataURL());require('fs').writeFileSync(path.join(OUT, 'bilan.png'),Buffer.from(u.split(',')[1],'base64'));
  const [dl]=await Promise.all([p.waitForEvent('download'),p.getByText('Enregistrer').click()]);ok(dl.suggestedFilename()==='epsilon-semaine-2026-12-21.png','image enregistrée');
  await p.goto(U+'#/');await p.waitForTimeout(700);ok(await p.locator('.bilan-card').count()===0,'une fois vu, il ne revient pas');
  await p.goto(U+'#/bilan?w=2026-11-02');await p.waitForTimeout(600);ok(await p.getByText('semaine de repos').count()===1,'semaine vide');
  await p.goto(U+'#/session?s=maths');await p.waitForTimeout(1500);for(let i=0;i<8&&await p.locator('.rate').count();i++){await p.evaluate(()=>{const n=Date.now();});await p.waitForTimeout(5300);await p.locator('.rate').nth(i%3===0?2:i%3===1?3:0).click();await p.waitForTimeout(500);const x=p.getByText(/Plus tard|Passer|Pas maintenant/).last();if(await p.locator('.overlay').count()&&await x.count())await x.click().catch(()=>{});await p.waitForTimeout(400)}
  ok(await p.locator('h1',{hasText:'Séance terminée'}).count()===1,'séance finie');await p.waitForTimeout(1400);console.log('   ',(await p.locator('.end').innerText()).replace(/\n+/g,' | '));await p.screenshot({path:path.join(OUT, 'bil-end.png'),fullPage:true});
  const ids=await p.evaluate(`import('${SU}').then(m=>[...m.getState().cards.keys()].filter(x=>!x.startsWith('card:')).slice(18,23).join(','))`);await p.goto(U+'#/review/anglais?ids='+encodeURIComponent(ids));await p.waitForTimeout(1000);for(let i=0;i<14&&await p.getByText('Afficher la réponse').count();i++){await p.getByText('Afficher la réponse').click();await p.waitForTimeout(800);await p.locator('.rate').nth(i===2?0:2).click();await p.waitForTimeout(250)}
  await p.waitForTimeout(1300);ok(/\| \d+ cartes à revoir|cartes? à revoir/.test((await p.locator('.end-next').innerText())), 'demain annoncé');ok(await p.locator('h1',{hasText:'Paquet révisé'}).count()===1,'paquet fini');console.log('   ',(await p.locator('.end').innerText()).replace(/\n+/g,' | '));await p.screenshot({path:path.join(OUT, 'bil-end2.png'),fullPage:true});
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'TOUT OK'); process.exit(fails ? 1 : 0);
})();
