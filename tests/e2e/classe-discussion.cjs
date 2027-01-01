// Discussion de la classe : elle défile dans son cadre, la zone d'écriture reste à l'écran, à toutes les tailles.
const { chromium } = require('playwright');
const OUT = require('./out.cjs');
const U = process.env.U || 'http://localhost:5173/', CODE = 'ABCDEFGHJK', now = Date.now();
let fails = 0;
const ok = (c, m, x = '') => { console.log(c ? 'ok  ' : 'FAIL', m, c ? '' : x); if (!c) fails++; };
const SE = (f) => `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/src\\/lib\\/${f}\\.js/.test(n)))`;
const people = [['u2', 'Alice'], ['u9', 'Camarade'], ['u3', 'Bob']].map(([uid, name]) => ({ uid, name, photo: null, stats: null, profile: null }));
const cls = { cls: { code: CODE, name: 'MPSI test', owner: 'u2', admins: ['u2'], banned: [] }, members: people, at: now };
const msgs = Array.from({ length: 30 }, (_, i) => ({ id: `m${30 - i}`, by: people[i % 3].uid, name: people[i % 3].name, text: `Message ${30 - i} : ${'une phrase assez longue pour prendre de la place. '.repeat(1 + (i % 3))}`, at: now - (i + 1) * 400000 }));
const SIZES = [['téléphone', 390, 844, true], ['petit téléphone', 360, 600, true], ['tablette', 820, 1100, true], ['ordinateur', 1150, 760, false], ['grand écran', 1500, 900, false]];

const one = async (b, [name, width, height, touch]) => {
  const c = await b.newContext({ viewport: { width, height }, isMobile: touch, hasTouch: touch });
  await c.addInitScript(([code, a, m, at]) => { for (const [k, v] of Object.entries({ 'braise-welcome': '1', 'braise-tour': '1', 'braise-welcome-web': '1', [`braise-class-cache:${code}`]: a, [`braise-chat-cache:${code}`]: m, [`braise-chat-read:${code}`]: at })) localStorage.setItem(k, v); }, [CODE, JSON.stringify(cls), JSON.stringify(msgs), String(now)]);
  await c.route(/\/src\/lib\/sync\.js/, async (route) => {
    const res = await route.fetch(); let body = await res.text();
    for (const [n, impl] of Object.entries({ watchAuth: `(cb) { setTimeout(() => cb({ uid: 'u9', name: 'Camarade', email: 'c@example.com', photo: null }), 100); return () => {}; }`, claimPseudo: '() {}' })) body = body.replace(new RegExp(`export async function ${n}\\(`), `export async function ${n}${impl}\nasync function __orig_${n}(`);
    await route.fulfill({ response: res, body });
  });
  await c.route(/firestore\.googleapis\.com/, () => {}); await c.route(/gstatic|firebaseio|identitytoolkit|securetoken|google\.com/, (r) => r.abort());
  const p = await c.newPage(); p.on('pageerror', (e) => ok(false, `${name} : erreur`, e.message));
  await p.goto(U); await p.waitForTimeout(700); await p.evaluate(`${SE('store')}.then((m) => m.updateSettings({ classCode: '${CODE}', className: 'MPSI test', classAt: Date.now() }))`);
  await p.goto(`${U}#/classe`); await p.locator('.msg').nth(29).waitFor({ state: 'attached' }); await p.waitForTimeout(600);
  const look = () => p.evaluate(() => {
    const e = document.querySelector('.chat-scroll'), r = e.getBoundingClientRect(), k = document.querySelector('.chat-compose').getBoundingClientRect(), nav = [...document.querySelectorAll('.nav')].map((n) => n.getBoundingClientRect()).find((n) => n.width > innerWidth * 0.8 && n.height);
    return { free: e.scrollHeight - e.clientHeight, left: Math.round(e.scrollHeight - e.scrollTop - e.clientHeight), top: e.scrollTop, h: r.height, under: Math.round(k.bottom - (nav ? nav.top : innerHeight)), page: document.documentElement.scrollHeight - innerHeight };
  });
  let v = await look();
  ok(v.free > 300 && v.h > height * 0.3, `${name} : la discussion défile dans son cadre`, JSON.stringify(v)); ok(v.under <= 2 && v.page <= 2, `${name} : la zone d’écriture est à l’écran`, JSON.stringify(v)); ok(v.left <= 2, `${name} : ouverte sur le dernier message`, JSON.stringify(v));
  await p.screenshot({ path: `${OUT}/classe-${width}.png` });
  const box = await p.locator('.chat-scroll').boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
  let cdp; const drag = async (dy) => {
    if (!touch) { await p.mouse.move(x, y); await p.mouse.wheel(0, dy); } else {
      const s = cdp ||= await c.newCDPSession(p), T = (type, yy) => s.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] }), y0 = y + dy / 2;
      await T('touchStart', y0); for (let i = 1; i <= 8; i++) { await T('touchMove', y0 - dy * i / 8); await p.waitForTimeout(16); } await T('touchEnd');
    }
    await p.waitForTimeout(350);
  };
  await drag(-Math.round(height * 0.3)); const up = await look(); ok(up.left > 60, `${name} : on remonte`, JSON.stringify(up));
  for (let i = 0; i < 4; i++) await drag(Math.round(height * 0.3)); v = await look(); ok(v.left <= 2, `${name} : on redescend jusqu’en bas`, JSON.stringify(v));
  // clavier ouvert (fenêtre plus basse) : le dernier message reste visible
  if (touch) { await p.locator('.chat-compose textarea').first().focus(); await p.setViewportSize({ width, height: Math.round(height * 0.6) }); await p.waitForTimeout(400); v = await look(); ok(v.left <= 2 && v.under <= 2 && v.page <= 2 && v.h > 60, `${name} : clavier ouvert, le dernier message et la zone d’écriture restent visibles`, JSON.stringify(v)); }
  await c.close();
};
(async () => {
  const b = await chromium.launch(); await Promise.all(SIZES.filter((z) => !process.env.Z || z[1] === +process.env.Z).map((z) => one(b, z))); await b.close();
  console.log(fails ? `${fails} échec(s)` : 'TOUT OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 700)); process.exit(1); });
