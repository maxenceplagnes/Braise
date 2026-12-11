// Moteur Python (Pyodide) dans un fil à part : l'appli reste fluide et une boucle infinie
// peut être arrêtée (le fil est alors recréé). Les fichiers de Pyodide sont servis par l'appli
// elle-même (dossier pyodide/), puis gardés en cache : Python marche hors ligne.
import { HARNESS } from './pyharness.js';

let py = null;
let out = [], outLen = 0;
// sortie gardée bornée (une boucle qui affiche sans fin ne remplit pas la mémoire)
const push = (s) => { if (outLen < 20000) { out.push(s); outLen += s.length + 1; } };

async function boot(base) {
  if (py) return py;
  const { loadPyodide } = await import(/* @vite-ignore */ `${base}pyodide.mjs`);
  py = await loadPyodide({ indexURL: base, stdout: push, stderr: push });
  py.setStdin({ stdin: () => { throw new Error('input() n’est pas disponible ici : écris une fonction qui prend ses données en paramètre.'); } });
  py.runPython(HARNESS);
  return py;
}

const call = (name, ...args) => {
  const f = py.globals.get(name);
  try { return JSON.parse(f(...args)); } finally { f.destroy?.(); }
};

self.onmessage = async (e) => {
  const { id, type, base } = e.data;
  try {
    await boot(base);
    out = []; outLen = 0;
    const t0 = performance.now();
    let res;
    if (type === 'boot') res = { ready: true };
    else if (type === 'run') res = call('_epsi_run', e.data.code);
    else if (type === 'test') res = call('_epsi_test', e.data.code, JSON.stringify(e.data.cases || []), JSON.stringify(e.data.forbid || []), e.data.rec || '');
    else if (type === 'sql') res = call('_epsi_sql', e.data.schema, e.data.query, e.data.expected || '', !!e.data.ordered);
    self.postMessage({ id, res, stdout: out.join('\n').slice(0, 20000), ms: Math.round(performance.now() - t0) });
  } catch (err) {
    self.postMessage({ id, fatal: String(err?.message || err).slice(0, 500) });
  }
};
