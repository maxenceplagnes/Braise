// Le strict minimum de navigateur pour charger les modules de src/lib dans Node.
const mem = new Map();
globalThis.localStorage ||= { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.window ||= globalThis;
for (const c of ['IDBRequest', 'IDBDatabase', 'IDBObjectStore', 'IDBIndex', 'IDBCursor', 'IDBTransaction']) globalThis[c] ||= class {};
globalThis.indexedDB ||= { open: () => Object.assign(new IDBRequest(), { addEventListener() {} }) };
export const lib = (f) => import(new URL(`../../src/lib/${f}`, import.meta.url));
export const data = (f) => import(new URL(`../../src/data/${f}`, import.meta.url));
