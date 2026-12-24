// décodeur PNG minimal (8 bits, RVB/RVBA, non entrelacé) : suffit pour les captures de Chromium
const z = require('zlib');
exports.read = (b) => { let i = 8, w, h, ch, idat = []; while (i < b.length) { const n = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8), d = b.subarray(i + 8, i + 8 + n); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3; } else if (t === 'IDAT') idat.push(d); i += 12 + n; }
  const raw = z.inflateSync(Buffer.concat(idat)), st = w * ch, out = Buffer.alloc(w * h * 4); let prev = Buffer.alloc(st), p = 0;
  for (let y = 0; y < h; y++) { const f = raw[p++], cur = Buffer.from(raw.subarray(p, p + st)); p += st; for (let x = 0; x < st; x++) { const a = x >= ch ? cur[x - ch] : 0, u = prev[x], c = x >= ch ? prev[x - ch] : 0; let v = 0; if (f === 1) v = a; else if (f === 2) v = u; else if (f === 3) v = (a + u) >> 1; else if (f === 4) { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); v = pa <= pb && pa <= pc ? a : pb <= pc ? u : c; } cur[x] = (cur[x] + v) & 255; }
    for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; out[o] = cur[x * ch]; out[o + 1] = cur[x * ch + 1]; out[o + 2] = cur[x * ch + 2]; out[o + 3] = 255; } prev = cur; }
  return { width: w, height: h, data: out }; };
