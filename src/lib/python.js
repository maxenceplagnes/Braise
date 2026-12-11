// Interface du moteur Python : un fil (worker) lancé à la demande, arrêté si le programme
// dépasse le temps permis (boucle infinie), puis relancé au besoin.
let worker = null, seq = 0, ready = false;
const pending = new Map();
const listeners = new Set();
let state = 'idle'; // idle | loading | ready | error

const setState = (s) => { state = s; for (const f of listeners) f(s); };
export const pyState = () => state;
export function onPyState(f) { listeners.add(f); return () => listeners.delete(f); }

const base = () => new URL('pyodide/', document.baseURI).href;

function spawn() {
  worker = new Worker(new URL('./pyworker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    const p = pending.get(e.data.id);
    if (!p) return;
    pending.delete(e.data.id);
    clearTimeout(p.timer);
    if (e.data.fatal) { if (!ready) setState('error'); p.reject(new Error(e.data.fatal)); return; }
    if (!ready) { ready = true; setState('ready'); }
    p.resolve(e.data);
  };
  worker.onerror = (e) => {
    setState('error');
    for (const [, p] of pending) { clearTimeout(p.timer); p.reject(new Error(e.message || 'Le moteur Python s’est arrêté.')); }
    pending.clear();
    worker?.terminate(); worker = null; ready = false;
  };
}

function kill() {
  worker?.terminate(); worker = null; ready = false;
  setState('idle');
}

/**
 * Envoie un travail au moteur. timeout : secondes de calcul permises (le premier chargement
 * de Python, plus long, n'est pas compté dans ce délai).
 */
function send(msg, timeout = 8) {
  if (!worker) { spawn(); if (!ready) setState('loading'); }
  const id = ++seq;
  return new Promise((resolve, reject) => {
    const arm = () => setTimeout(() => {
      pending.delete(id);
      kill();
      reject(Object.assign(new Error(`Temps dépassé (${timeout} s) : boucle infinie, ou algorithme trop lent ?`), { timeout: true }));
    }, timeout * 1000);
    const entry = { resolve, reject, timer: null };
    pending.set(id, entry);
    if (ready) entry.timer = arm();
    else {
      // le temps ne compte qu'une fois Python chargé (jusqu'à 2 min la première fois, sur réseau lent)
      const t = setInterval(() => { if (ready && pending.has(id)) { clearInterval(t); entry.timer = arm(); } else if (!pending.has(id)) clearInterval(t); }, 200);
      entry.timer = setTimeout(() => { clearInterval(t); if (pending.has(id)) { pending.delete(id); kill(); setState('error'); reject(new Error('Python n’a pas pu se charger (connexion ?). Réessaie.')); } }, 120000);
    }
    worker.postMessage({ ...msg, id, base: base() });
  });
}

export const bootPython = () => send({ type: 'boot' }, 30);
export const runPython = (code, timeout) => send({ type: 'run', code }, timeout);
export const testPython = ({ code, cases, forbid, rec }, timeout) => send({ type: 'test', code, cases, forbid, rec }, timeout);
export const runSql = ({ schema, query, expected, ordered }) => send({ type: 'sql', schema, query, expected, ordered }, 8);
export const stopPython = () => { for (const [, p] of pending) { clearTimeout(p.timer); p.reject(Object.assign(new Error('Arrêté.'), { stopped: true })); } pending.clear(); kill(); };
