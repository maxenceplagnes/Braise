// Faux Firestore partagé entre plusieurs contextes Playwright (même « cloud » pour deux appareils).
const store = new Map(); // chemin → données (horodatages { __ts }, octets { __bytes })
let clock = Date.now();
const stamp = (v) => {
  if (v && typeof v === 'object') {
    if (v.__st) return { __ts: ++clock };
    if (Array.isArray(v)) {
      if (v.some(Array.isArray)) throw new Error('Nested arrays are not supported');
      return v.map(stamp);
    }
    if (v.__ts || v.__bytes) return v;
    return Object.fromEntries(Object.entries(v).filter(([, x]) => !(x && x.__del)).map(([k, x]) => [k, stamp(x)]));
  }
  if (v === undefined) throw new Error('Unsupported field value: undefined');
  return v;
};
const size = (d) => JSON.stringify(d).length;
const stats = { reads: 0, writes: 0 };
function handle(op, a) {
  if (op === 'get') { stats.reads++; return store.has(a.path) ? store.get(a.path) : null; }
  if (op === 'set') {
    stats.writes++;
    const d = stamp(a.data);
    if (size(d) > 1048576) throw new Error(`Document ${a.path} exceeds the maximum allowed size of 1,048,576 bytes.`);
    store.set(a.path, a.merge ? { ...(store.get(a.path) || {}), ...d } : d);
    return true;
  }
  if (op === 'query') {
    const pre = a.path + '/';
    const out = [];
    for (const [k, v] of store) {
      if (!k.startsWith(pre) || k.slice(pre.length).includes('/')) continue;
      if (a.where && !(a.where.op === '>' && v[a.where.f] && v[a.where.f].__ts > a.where.v)) continue;
      out.push({ id: k.slice(pre.length), data: v });
    }
    stats.reads += Math.max(1, out.length);
    return out;
  }
  throw new Error('op ' + op);
}
// code injecté dans la page à la place de load() de sync.js
const BROWSER = `
function __fake() {
  const P = (x) => x.path;
  const join = (base, segs) => [base && base.path, ...segs].filter(Boolean).join('/');
  const revive = (v) => {
    if (v && typeof v === 'object') {
      if (v.__ts) return { toMillis: () => v.__ts };
      if (v.__bytes) return { toUint8Array: () => Uint8Array.from(atob(v.__bytes), (c) => c.charCodeAt(0)) };
      if (Array.isArray(v)) return v.map(revive);
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)]));
    }
    return v;
  };
  const ser = (v) => {
    if (v instanceof Uint8Array) { let b = ''; for (let i = 0; i < v.length; i += 0x8000) b += String.fromCharCode(...v.subarray(i, i + 0x8000)); return { __bytes: btoa(b) }; }
    if (v && typeof v === 'object' && !Array.isArray(v) && (v.__st || v.__ts || v.__bytes || v.__del)) return v;
    if (v === undefined) return { __undef: 1 };
    if (Array.isArray(v)) return v.map(ser);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ser(x)]));
    return v;
  };
  const call = async (op, a) => { const r = await window.__fs(op, JSON.stringify(a)); const o = JSON.parse(r); if (o.err) throw new Error(o.err); return o.ok; };
  const fs = {
    doc: (base, ...segs) => ({ path: join(base && base.path ? base : null, segs), get id() { return this.path.split('/').pop(); } }),
    collection: (base, ...segs) => ({ path: join(base && base.path ? base : null, segs) }),
    async getDoc(ref) { const d = await call('get', { path: ref.path }); return { id: ref.path.split('/').pop(), exists: () => d != null, data: () => (d == null ? undefined : revive(d)) }; },
    async setDoc(ref, data, opt) { await call('set', { path: ref.path, data: ser(data), merge: !!(opt && opt.merge) }); },
    async updateDoc(ref, data) { const d = await call('get', { path: ref.path }); if (d == null) throw new Error('No document to update'); await call('set', { path: ref.path, data: ser(data), merge: true }); },
    query: (col, ...cons) => ({ path: col.path, where: cons.find((c) => c && c.op) || null }),
    where: (f, op, v) => ({ f, op, v: v && v.__ts }),
    orderBy: () => null, limit: () => null,
    async getDocs(q) { const r = await call('query', { path: q.path, where: q.where }); const docs = r.map((x) => ({ id: x.id, data: () => revive(x.data), metadata: {} })); return { docs, forEach: (f) => docs.forEach(f), size: docs.length }; },
    writeBatch: () => { const ops = []; return { set: (ref, data) => ops.push([ref, data]), update: () => {}, async commit() { for (const [r, d] of ops) await fs.setDoc(r, d); } }; },
    serverTimestamp: () => ({ __st: 1 }),
    deleteField: () => ({ __del: 1 }),
    Timestamp: { fromMillis: (ms) => ({ __ts: ms }) },
    Bytes: { fromUint8Array: (u) => u },
  };
  return Promise.resolve({ db: {}, fs, auth: {}, authMod: {} });
}`;
async function attach(context) {
  await context.exposeFunction('__fs', async (op, a) => {
    if (module.exports.delay) await new Promise((r) => setTimeout(r, module.exports.delay)); // serveur lent
    try { return JSON.stringify({ ok: handle(op, JSON.parse(a)) }); } catch (e) { return JSON.stringify({ err: e.message }); }
  });
  await context.route(/\/src\/lib\/sync\.js/, async (route) => {
    const res = await route.fetch();
    let body = await res.text();
    body = body.replace(/function load\(\) \{/, `${BROWSER}\nfunction load() { return __fake();`);
    for (const [name, impl] of Object.entries(module.exports.MOCK)) {
      const re = new RegExp(`export async function ${name}\\(`);
      if (!re.test(body)) throw new Error('absent: ' + name);
      body = body.replace(re, `export async function ${name}${impl}\nasync function __orig_${name}(`);
    }
    await route.fulfill({ response: res, body });
  });
}
module.exports = { store, stats, attach, MOCK: {}, delay: 0 };
