// Voix intégrée d'Epsilon : synthèse vocale neuronale (Piper) calculée sur l'appareil,
// sans passer par le moteur de synthèse du téléphone (muet sur certains Android).
//  - phonèmes : espeak-ng compilé en WebAssembly (src/vendor/piper_phonemize.js) ;
//  - voix : modèle ONNX Piper exécuté par onnxruntime-web (1 fil : GitHub Pages n'est pas
//    « cross-origin isolated ») ;
//  - fichiers téléchargés une seule fois puis gardés dans le Cache Storage (epsilon-voix).
// Messages : { type: 'say', id, text, lang, rate } → { type: 'audio', id, pcm, rate }
//            { type: 'prepare', lang } ; en retour aussi { type: 'progress', loaded, total }.
import * as ort from 'onnxruntime-web/wasm';
import createPiperPhonemize from '../vendor/piper_phonemize.js';

const CACHE = 'epsilon-voix';
const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/';
const hf = (lang, region, name, q, speaker) => {
  const model = `${HF}${lang}/${region}/${name}/${q}/${region}-${name}-${q}.onnx`;
  return { model: () => model, config: () => `${model}.json`, speaker };
};
let base = '';
// voix proposées (identifiants partagés avec builtinVoice.js) ; la première de chaque langue
// est la voix de base, servie par le site d'Epsilon
const VOICES = {
  'fr-siwis-low': { model: () => `${base}fr-siwis-low.onnx.gzip`, config: () => `${base}fr-siwis-low.onnx.json` },
  'fr-siwis-medium': hf('fr', 'fr_FR', 'siwis', 'medium'),
  'fr-tom-medium': hf('fr', 'fr_FR', 'tom', 'medium'),
  'fr-upmc-jessica': hf('fr', 'fr_FR', 'upmc', 'medium', 'jessica'),
  'fr-upmc-pierre': hf('fr', 'fr_FR', 'upmc', 'medium', 'pierre'),
  'en-alba-medium': hf('en', 'en_GB', 'alba', 'medium'),
  'en-alan-medium': hf('en', 'en_GB', 'alan', 'medium'),
};
const BASE_VOICE = { fr: 'fr-siwis-low', en: 'en-alba-medium' };

// ---- téléchargements (avec progression), gardés sur l'appareil
const progress = new Map(); // url → { loaded, total }
let lastPost = 0;
function report(force) {
  const now = Date.now();
  if (!force && now - lastPost < 150) return;
  lastPost = now;
  let loaded = 0, total = 0;
  for (const p of progress.values()) { loaded += p.loaded; total += p.total || p.loaded; }
  const done = [...progress.values()].every((p) => p.done);
  self.postMessage({ type: 'progress', loaded, total, done });
  if (done) progress.clear();
}

async function download(url) {
  const cache = await caches.open(CACHE).catch(() => null);
  const hit = cache && (await cache.match(url).catch(() => null));
  if (hit) return new Uint8Array(await hit.arrayBuffer());
  const name = url.split('/').pop();
  const r = await fetch(url).catch(() => { throw new Error(`téléchargement impossible (${name}) : vérifie la connexion`); });
  if (!r.ok) throw new Error(`téléchargement impossible (${name}, ${r.status})`);
  const total = Number(r.headers.get('content-length')) || 0;
  const p = { loaded: 0, total, done: false };
  progress.set(url, p);
  const chunks = [];
  const reader = r.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); p.loaded += value.length;
    report();
  }
  const bytes = new Uint8Array(p.loaded);
  let o = 0;
  for (const c of chunks) { bytes.set(c, o); o += c.length; }
  p.done = true; p.total = p.loaded;
  report(true);
  await cache?.put(url, new Response(bytes, { headers: { 'Content-Type': 'application/octet-stream' } })).catch(() => {});
  return bytes;
}
// fichiers compressés en gzip (sauf si le serveur les a déjà décompressés en route)
const gunzip = async (bytes) => (bytes[0] !== 0x1f || bytes[1] !== 0x8b ? bytes : new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()));
const files = new Map();
function file(url) {
  if (!files.has(url)) {
    const job = download(url).then((b) => (url.endsWith('.gzip') ? gunzip(b) : b));
    job.catch(() => files.delete(url)); // on réessaiera plus tard (hors connexion…)
    files.set(url, job);
  }
  return files.get(url);
}
const json = async (url) => JSON.parse(new TextDecoder().decode(await file(url)));

// ---- phonèmes (espeak-ng)
let phon = null;
function phonemizer() {
  if (!phon) {
    phon = Promise.all([file(`${base}piper_phonemize.wasm.gzip`), file(`${base}piper_phonemize.data.gzip`)])
      .then(async ([wasm, data]) => ({ module: await WebAssembly.compile(wasm), data: data.buffer }));
    phon.catch(() => { phon = null; });
  }
  return phon;
}
async function phonemize(text, espeakVoice) {
  const { module, data } = await phonemizer();
  const lines = [];
  const m = await createPiperPhonemize({
    print: (s) => lines.push(s),
    printErr: () => {},
    getPreloadedPackage: () => data, // fichiers d'espeak-ng, lus sans copie
    instantiateWasm: (imports, ok) => { WebAssembly.instantiate(module, imports).then((inst) => ok(inst)); return {}; },
    locateFile: (u) => u,
  });
  m.callMain(['-l', espeakVoice, '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data']);
  const ids = [];
  for (const l of lines) { try { ids.push(...(JSON.parse(l).phoneme_ids || [])); } catch { /* ligne de journal */ } }
  return ids;
}

// ---- voix (ONNX)
let ortReady = null;
function runtime() {
  if (!ortReady) {
    ortReady = file(`${base}ort-1.22.0.wasm.gzip`).then((wasm) => {
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      ort.env.wasm.wasmBinary = wasm;
      // le « collage » JavaScript du moteur, servi avec la voix (le paquetage le perd en route)
      ort.env.wasm.wasmPaths = { mjs: `${base}ort-1.22.0.mjs` };
      ort.env.logLevel = 'error';
    });
    ortReady.catch(() => { ortReady = null; });
  }
  return ortReady;
}
const sessions = new Map(); // adresse du modèle → { config, session }
function load(id) {
  const v = VOICES[id] || VOICES[BASE_VOICE.fr];
  const url = v.model();
  if (!sessions.has(url)) {
    const job = Promise.all([runtime(), json(v.config()), file(url)])
      .then(async ([, config, model]) => {
        const session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] });
        files.delete(url); // le moteur a sa copie : on libère la nôtre
        return { config, session };
      });
    job.catch(() => sessions.delete(url));
    sessions.set(url, job);
  }
  return sessions.get(url).then((x) => ({ ...x, sid: v.speaker ? x.config.speaker_id_map?.[v.speaker] ?? 0 : 0 }));
}
// Une voix téléchargée à part (grosse, hébergée ailleurs) n'est pas attendue : en attendant
// (ou si elle ne vient pas), la voix de base dit le texte avec les phonèmes de la bonne langue.
const ready = new Set(), tried = new Map();
const onDevice = async (url) => { try { return !!(await (await caches.open(CACHE)).match(url)); } catch { return false; } };
async function voiceFor(id, l) {
  // déjà sur l'appareil (téléchargée lors d'une visite précédente) : on l'attend, c'est rapide
  if (id === BASE_VOICE.fr || ready.has(id) || await onDevice(VOICES[id].model())) return load(id).then((x) => { ready.add(id); return x; });
  if (Date.now() - (tried.get(id) || 0) > 10 * 60 * 1000) {
    tried.set(id, Date.now());
    load(id).then(() => ready.add(id)).catch(() => {});
  }
  const fr = await load(BASE_VOICE.fr);
  return l === 'en' ? { ...fr, config: { ...fr.config, espeak: { voice: 'en-gb-x-rp' } } } : fr;
}

async function say({ text, lang, rate = 1, voice, wait }) {
  const l = /^en/i.test(lang || '') ? 'en' : 'fr';
  const id = VOICES[voice] && voice.startsWith(l) ? voice : BASE_VOICE[l];
  const { config, session, sid } = wait ? await load(id) : await voiceFor(id, l);
  let ids = await phonemize(String(text), config.espeak?.voice || (l === 'en' ? 'en-gb-x-rp' : 'fr'));
  // voix plus anciennes (130 symboles) : les signes ajoutés depuis (tilde des nasales…) n'y
  // existent pas ; on les saute avec leur séparateur, comme Piper le faisait à l'entraînement.
  const n = config.num_symbols || 256;
  if (ids.some((x) => x >= n)) ids = ids.filter((x, i) => x < n && !(x === 0 && ids[i - 1] >= n));
  const sr = config.audio?.sample_rate || 22050;
  if (ids.length < 3) return { pcm: new Float32Array(0), rate: sr };
  const inf = config.inference || {};
  const feeds = {
    input: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor('float32', Float32Array.from([inf.noise_scale ?? 0.667, (inf.length_scale ?? 1) / Math.max(0.5, rate), inf.noise_w ?? 0.8]), [3]),
  };
  if (config.speaker_id_map && Object.keys(config.speaker_id_map).length) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([BigInt(sid || 0)]), [1]);
  const out = await session.run(feeds);
  const pcm = Float32Array.from(out.output.data);
  // volume régulier : on ramène le pic vers 0,9 (sans amplifier plus de 3 fois)
  let peak = 0;
  for (let i = 0; i < pcm.length; i++) { const a = Math.abs(pcm[i]); if (a > peak) peak = a; }
  const g = peak > 0 ? Math.min(3, 0.9 / peak) : 1;
  if (g !== 1) for (let i = 0; i < pcm.length; i++) pcm[i] *= g;
  return { pcm, rate: sr };
}

self.onmessage = async ({ data: m }) => {
  if (m.base) base = m.base;
  try {
    if (m.type === 'prepare') {
      const l = /^en/i.test(m.lang || m.voice || '') ? 'en' : 'fr';
      await load(VOICES[m.voice] ? m.voice : BASE_VOICE[l]);
      if (m.voice) ready.add(m.voice);
      await phonemizer();
      self.postMessage({ type: 'prepared', id: m.id });
    } else if (m.type === 'prune') {
      // voix téléchargées qui ne servent plus : on rend la place
      const keep = new Set((m.keep || []).map((v) => VOICES[v]?.model()).filter(Boolean));
      const cache = await caches.open(CACHE).catch(() => null);
      for (const [id, v] of Object.entries(VOICES)) {
        const url = v.model();
        if (id === BASE_VOICE.fr || keep.has(url) || !url.startsWith(HF)) continue;
        await cache?.delete(url); await cache?.delete(v.config());
        sessions.delete(url); ready.delete(id);
      }
      self.postMessage({ type: 'pruned', id: m.id });
    } else if (m.type === 'say') {
      const { pcm, rate } = await say(m);
      self.postMessage({ type: 'audio', id: m.id, pcm, rate }, [pcm.buffer]);
    }
  } catch (e) {
    self.postMessage({ type: 'error', id: m.id, message: e?.message || String(e), stack: String(e?.stack || '') });
  }
};
