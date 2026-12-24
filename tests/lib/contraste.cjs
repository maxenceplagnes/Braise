// Mesure le contraste réel (pixels) des textes et icônes à chaque pause d'un test. À charger avant de lancer le navigateur ;
// marche aussi sur une suite existante : AUD_OUT=x.jsonl node -r ./tests/lib/contraste.cjs tests/e2e/outils.cjs
const fs = require('fs'), pw = require('playwright'), PNG = { sync: require('./png.cjs') };
let wait;
const OUT = process.env.AUD_OUT || 'aud.jsonl'; const seen = new Set(); const busy = new WeakSet();
const COLLECT = (known) => { const K = new Set(known), out = [], P = (s) => { const m = (s.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number); return /color\(/.test(s) ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1]; };
  const cn = (e) => (e.className?.baseVal ?? e.className ?? '').toString().trim().replace(/\s+/g, '.'); const th = document.documentElement.dataset;
  for (const e of document.querySelectorAll('body *')) { const svg = e.tagName === 'svg'; if (!svg && e.closest('svg')) continue; const inp = /^(INPUT|TEXTAREA)$/.test(e.tagName) && !/checkbox|radio|file|range/.test(e.type);
    let r; if (svg) { if (!/none/.test(getComputedStyle(e).fill) && !e.getAttribute('stroke')) continue; if (e.matches('.subj-flag,.mascot,[class*=flame],[class*=plot],[class*=map]') || e.querySelectorAll('*').length > 6) continue; r = e.getBoundingClientRect(); }
    else if (inp) r = e.getBoundingClientRect(); else { const t = [...e.childNodes].find((n) => n.nodeType === 3 && n.data.trim() && /[\p{L}\p{N}]/u.test(n.data)); if (!t) continue; const g = document.createRange(); g.selectNodeContents(t); r = g.getBoundingClientRect(); }
    const fade = e.closest('.more-l, .more-r'); if (fade) { const f = fade.getBoundingClientRect(); if (r.right > f.right - 48 || r.left < f.left + 48) continue; } // bord estompé d'un menu qui défile
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || /text/.test(cs.webkitBackgroundClip || '')) continue;
    const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)); const top = document.elementFromPoint(x, y); if (!top || !(top === e || e.contains(top) || top.contains(e))) { continue; }
    let op = 1, a = e, dis = false; while (a && a !== document) { op *= +getComputedStyle(a).opacity; if (a.disabled) dis = true; a = a.parentElement; }
    const ph = inp && !e.value; const col = P(ph ? getComputedStyle(e, '::placeholder').color : cs.color); const pa = e.parentElement, gp = pa?.parentElement;
    const sig = [th.theme, th.card || '', th.sober || '', svg ? 'svg' : ph ? 'ph' : e.tagName.toLowerCase(), cn(e), cn(pa), cn(gp).slice(0, 40), col.map((v) => Math.round(v * 10) / 10), Math.round(op * 20)].join('|'); if (K.has(sig)) continue; K.add(sig);
    out.push({ sig, kind: svg ? 'icone' : ph ? 'ph' : 'texte', txt: (svg ? pa.textContent || pa.getAttribute('aria-label') || '' : ph ? e.placeholder : inp ? e.value : [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ')).trim().slice(0, 40), sel: `${svg ? 'svg' : e.tagName.toLowerCase()}.${cn(e)} < ${cn(pa)} < ${cn(gp)}`.slice(0, 130), r: [r.left, r.top, r.right, r.bottom], col, op, dis, fs: parseFloat(cs.fontSize), fw: +cs.fontWeight, at: location.hash.slice(0, 40), theme: th.theme + (th.card ? '/' + th.card : '') + (th.sober ? '/sobre' : '') }); }
  return out; };
const L = (q) => { const f = (x) => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * f(q[0]) + .7152 * f(q[1]) + .0722 * f(q[2]); };
async function audit(p) { if (busy.has(p) || p.isClosed()) return; busy.add(p); try {
  const items = await p.evaluate(COLLECT, [...seen]); if (!items.length) return;
  await p.evaluate(() => { const s = document.createElement('style'); s.id = '__aud'; s.textContent = '*,*::before,*::after{transition:none!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important}svg{visibility:hidden!important}::placeholder{-webkit-text-fill-color:transparent!important}'; document.head.append(s); });
  const buf = await p.screenshot({ animations: 'allow', caret: 'hide' }).catch(() => null); await p.evaluate(() => document.getElementById('__aud')?.remove()); if (!buf) return;
  const img = PNG.sync.read(buf); const vw = (await p.evaluate(() => innerWidth)); const k = img.width / vw;
  for (const it of items) { seen.add(it.sig); const [x0, y0, x1, y1] = it.r.map((v) => v * k); const px = []; for (let i = 1; i < 12; i++) for (let j = 1; j < 6; j++) { const x = Math.round(x0 + (x1 - x0) * i / 12), y = Math.round(y0 + (y1 - y0) * j / 6); if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue; const o = (y * img.width + x) * 4; px.push([img.data[o], img.data[o + 1], img.data[o + 2]]); } if (!px.length) continue;
    const al = it.col[3] * it.op; const cr = px.map((b) => { const m = [0, 1, 2].map((i) => it.col[i] * al + b[i] * (1 - al)); const u = L(m), v = L(b); return [(Math.max(u, v) + .05) / (Math.min(u, v) + .05), b]; }).sort((u, v) => u[0] - v[0]); const [ratio, bg] = cr[Math.floor(cr.length * .25)];
    const need = it.kind === 'icone' ? 3 : it.fs >= 24 || (it.fs >= 18.6 && it.fw >= 700) ? 3 : 4.5;
    if (ratio < need - .05) fs.appendFileSync(OUT, JSON.stringify({ ratio: +ratio.toFixed(2), need, ...it, bg, sig: undefined, r: it.r.map(Math.round) }) + '\n'); }
 } catch (e) { if (process.env.AUD_DBG) console.log('AUD', e.message.slice(0, 200)); } finally { busy.delete(p); } }
const patch = (p) => { const pr = Object.getPrototypeOf(p); if (pr.__aud) return; pr.__aud = true; wait = pr.waitForTimeout; pr.waitForTimeout = async function (ms) { const r = await wait.call(this, ms); await audit(this); return r; }; };
const wrap = (o, k, f) => { const v = o[k].bind(o); o[k] = async (...a) => { const r = await v(...a); f(r); return r; }; };
wrap(pw.chromium, 'launch', (b) => { wrap(b, 'newPage', patch); wrap(b, 'newContext', (c) => wrap(c, 'newPage', patch)); });
