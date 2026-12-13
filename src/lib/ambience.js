// Ambiances sonores et musiques chill du mode concentration, fabriquées sur l'appareil
// (Web Audio) : rien à télécharger, ça marche hors ligne. Jouées pendant les séances de travail.
// Les bruits de nature sont des boucles longues calculées une fois (ambienceSynth.js).
import { useEffect } from 'preact/hooks';
import { useFocus, ambiencePrefs } from './focus.js';
import { createMusic } from './music.js';

export const MUSICS = [
  { id: 'm:lofi', name: 'Lo-fi chill', icon: '🎧', desc: 'piano électrique, basse ronde, batterie feutrée' },
  { id: 'm:lofirain', name: 'Lo-fi sous la pluie', icon: '🌧️', desc: 'le même, avec la pluie à la fenêtre' },
  { id: 'm:night', name: 'Lo-fi de nuit', icon: '🌙', desc: 'plus lent, plus feutré' },
  { id: 'm:piano', name: 'Piano calme', icon: '🎹', desc: 'arpèges et petite mélodie, sans batterie' },
  { id: 'm:jazz', name: 'Jazz café', icon: '☕', desc: 'basse marchante, balais, accords de jazz' },
  { id: 'm:ambient', name: 'Nappes ambient', icon: '🌌', desc: 'très doux, pour les longues séances' },
  { id: 'm:kalimba', name: 'Kalimba zen', icon: '🪷', desc: 'lames pincées, nappe douce, sans batterie' },
  { id: 'm:synth', name: 'Synthwave calme', icon: '🌆', desc: 'arpèges, écho, batterie légère' },
];

export const SOUNDS = [
  { id: 'none', name: 'Silence', icon: '🔇' },
  { id: 'rain', name: 'Pluie', icon: '🌧️' },
  { id: 'storm', name: 'Orage', icon: '⛈️' },
  { id: 'fire', name: 'Feu de cheminée', icon: '🔥' },
  { id: 'waves', name: 'Vagues', icon: '🌊' },
  { id: 'wind', name: 'Vent', icon: '🍃' },
  { id: 'exam', name: 'Salle d’examen', icon: '🕰️' },
  { id: 'brown', name: 'Bruit brun', icon: '🟤' },
  { id: 'pink', name: 'Bruit rose', icon: '🌸' },
  { id: 'white', name: 'Bruit blanc', icon: '⚪' },
];

let ctx = null, master = null, bus = null, playing = null, timers = [], sources = [], gen = 0;
const buffers = {};

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** Bruit bref (4 s) pour les petits événements : page qu'on tourne, stylo posé… */
function noise(kind) {
  if (buffers[kind]) return buffers[kind];
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'white') d[i] = w * 0.5;
    else {
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
  }
  buffers[kind] = buf;
  return buf;
}

// ---- Couches longues (pluie, feu, vagues…) calculées par ambienceSynth.js, dans un Worker
let worker = null, workerId = 0;
const pending = new Map();
const layers = new Map(); // nom → Promise<AudioBuffer>
const ready = new Map(); // nom → AudioBuffer (pour un accès immédiat : tonnerre)
let used = new Set();

function direct(name) {
  return import('./ambienceSynth.js').then((m) => (name.startsWith('thunder') ? m.thunder(Number(name.slice(7)) || 0) : m.renderLayer(name)));
}
function compute(name) {
  if (worker === null && typeof Worker !== 'undefined') {
    try {
      worker = new Worker(new URL('./ambienceWorker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => {
        const p = pending.get(data.id); pending.delete(data.id);
        if (p) data.error ? p.reject(new Error(data.error)) : p.resolve(data);
      };
      worker.onerror = () => { worker = false; pending.forEach((p) => p.reject(new Error('worker'))); pending.clear(); };
    } catch { worker = false; }
  }
  if (!worker) return direct(name);
  return new Promise((resolve, reject) => { const id = ++workerId; pending.set(id, { resolve, reject }); worker.postMessage({ id, name }); })
    .catch(() => direct(name)); // navigateur sans Worker de module : on calcule ici
}
const raw = new Map(); // nom → Promise<{ rate, data }> (calcul lancé d'avance)
function rawLayer(name) {
  if (!raw.has(name)) raw.set(name, compute(name).catch((e) => { raw.delete(name); throw e; }));
  return raw.get(name);
}
function layer(name) {
  used.add(name);
  if (!layers.has(name)) {
    layers.set(name, rawLayer(name).then((b) => {
      raw.delete(name);
      if (!b) throw new Error(name);
      const buf = ctx.createBuffer(b.data.length, b.data[0].length, b.rate);
      b.data.forEach((c, i) => (buf.copyToChannel ? buf.copyToChannel(c, i) : buf.getChannelData(i).set(c)));
      ready.set(name, buf);
      return buf;
    }).catch((e) => { layers.delete(name); throw e; }));
  }
  return layers.get(name);
}

/** Joue une couche en boucle (sans raccord audible), avec un fondu d'entrée. */
function loop(name, gain = 1, filters = []) {
  const g = ctx.createGain(); g.gain.value = 0; g.connect(bus);
  const mine = gen;
  layer(name).then((buf) => {
    if (mine !== gen) return;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    let node = src;
    for (const f of filters) { node.connect(f); node = f; }
    node.connect(g);
    const t = ctx.currentTime;
    src.start(t, Math.random() * buf.duration); // départ au hasard dans la boucle
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 1.5);
    sources.push(src);
  }).catch(() => {});
  return { g };
}
const filt = (type, freq, Q = 0.7) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = Q; return f; };
/** Petit bruit bref (page, stylo…) */
function burst(t, { dur = 0.02, freq = 3000, type = 'highpass', gain = 0.3, kind = 'white', Q = 1 }) {
  const src = ctx.createBufferSource(); src.buffer = noise(kind);
  const f = filt(type, freq, Q), g = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(0.004, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(bus);
  src.start(t, Math.random() * 3); src.stop(t + dur + 0.05);
}
function tick(t, freq, gain = 0.08) {
  const o = ctx.createOscillator(), g = ctx.createGain(), f = filt('bandpass', freq, 8);
  o.type = 'square'; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
  o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.05);
}
/** Planifie des événements aléatoires un peu en avance. */
function every(rate, fn) {
  let next = ctx.currentTime + 0.1;
  const id = setInterval(() => {
    while (next < ctx.currentTime + 0.3) { fn(next); next += (-Math.log(1 - Math.random()) / rate); }
  }, 100);
  timers.push(id);
}

const THUNDERS = ['thunder0', 'thunder1', 'thunder2'];
const LAYERS_OF = {
  white: ['white'], pink: ['pink'], brown: ['brown'], exam: ['brown', 'pink'], waves: ['waves'], wind: ['wind'],
  rain: ['rainBed', 'rainDrops'], 'm:lofirain': ['rainBed', 'rainDrops'], fire: ['fireBed', 'fireCrackle'],
  storm: ['rainBed', 'rainDrops', 'rumble', ...THUNDERS],
};
/** Lance le calcul d'une ambiance à l'avance (écran Concentration ouvert) : elle démarrera tout de suite. */
export function prepareSound(id) {
  const names = LAYERS_OF[id] || [];
  for (const n of [...raw.keys()]) if (!names.includes(n)) raw.delete(n);
  names.forEach((n) => { if (!layers.has(n)) rawLayer(n).catch(() => {}); });
}
const BUILD = {
  white: () => loop('white', 1.2),
  pink: () => loop('pink', 0.9),
  brown: () => loop('brown', 1.2),
  rain: () => { loop('rainBed', 0.85); loop('rainDrops', 0.75); },
  storm: () => {
    loop('rainBed', 1); loop('rainDrops', 0.85); loop('rumble', 0.7);
    THUNDERS.forEach((n) => layer(n).catch(() => {}));
    let last = 0;
    every(1 / 18, (t) => { // tonnerre, plus ou moins proche
      const ok = THUNDERS.filter((n) => ready.has(n));
      if (!ok.length || t - last < 9) return;
      last = t;
      const src = ctx.createBufferSource(), g = ctx.createGain(), lp = filt('lowpass', 500 + Math.random() * 2500);
      src.buffer = ready.get(ok[Math.floor(Math.random() * ok.length)]);
      g.gain.value = 0.5 + Math.random() * 0.7;
      src.connect(lp); lp.connect(g); g.connect(bus); src.start(t); sources.push(src);
    });
  },
  fire: () => { loop('fireBed', 0.95); loop('fireCrackle', 1); },
  waves: () => loop('waves', 1),
  wind: () => loop('wind', 1),
  exam: () => {
    loop('brown', 0.35, [filt('lowpass', 260)]); // ventilation
    loop('pink', 0.03, [filt('bandpass', 700, 0.6)]);
    let even = false;
    const t0 = Math.ceil(ctx.currentTime) + 0.2;
    let n = 0;
    const id = setInterval(() => { // horloge : tic… tac…
      while (t0 + n < ctx.currentTime + 0.5) { tick(t0 + n, even ? 1800 : 2400); even = !even; n++; }
    }, 200);
    timers.push(id);
    every(1 / 25, (t) => burst(t, { dur: 0.35, freq: 1800, type: 'bandpass', Q: 0.6, gain: 0.07, kind: 'pink' })); // une page qu'on tourne
    every(1 / 9, (t) => burst(t, { dur: 0.08, freq: 900, type: 'bandpass', Q: 3, gain: 0.03, kind: 'pink' })); // un stylo posé
  },
};

function music(style, withRain = false) {
  const m = createMusic(ctx, bus, style, sources);
  // page cachée : le navigateur ne réveille plus les minuteurs qu'une fois par seconde,
  // on prépare donc les notes plus loin à l'avance pour ne pas faire de trou
  const ahead = () => ctx.currentTime + (document.hidden ? 1.6 : 0.4);
  m.schedule(ahead());
  const id = setInterval(() => m.schedule(ahead()), 90);
  timers.push(id);
  if (withRain) {
    const main = bus, sub = ctx.createGain();
    sub.gain.value = 0.35; sub.connect(main);
    bus = sub; BUILD.rain(); bus = main;
  }
  return m;
}
for (const [id, style, rain] of [['m:lofi', 'lofi'], ['m:lofirain', 'lofi', true], ['m:night', 'night'], ['m:piano', 'piano'], ['m:jazz', 'jazz'], ['m:ambient', 'ambient'], ['m:kalimba', 'kalimba'], ['m:synth', 'synth']]) BUILD[id] = () => music(style, rain);

const LEVEL = 0.35;
export function playSound(id, volume = 0.5) {
  if (!id || id === 'none') { stopSound(); return; }
  if (!audio()) return;
  if (playing === id) { setVolume(volume); return; }
  stopSound(true);
  bus = ctx.createGain(); bus.gain.value = 1; bus.connect(master);
  used = new Set();
  BUILD[id]?.();
  // on ne garde en mémoire que les couches de l'ambiance en cours
  for (const n of [...layers.keys()]) if (!used.has(n)) { layers.delete(n); ready.delete(n); }
  playing = id;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
  master.gain.linearRampToValueAtTime(volume * LEVEL, ctx.currentTime + 1.2);
}
export function setVolume(v) {
  if (!ctx || !playing) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(v * LEVEL, ctx.currentTime, 0.1);
}
export function stopSound(now = false) {
  timers.forEach(clearInterval); timers = [];
  gen++;
  const old = sources, oldBus = bus;
  sources = []; playing = null;
  if (!ctx || !oldBus) return;
  const end = ctx.currentTime + (now ? 0.05 : 0.8);
  if (!now) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(master.gain.value, ctx.currentTime); master.gain.linearRampToValueAtTime(0, end); }
  setTimeout(() => { old.forEach((s) => { try { s.stop(); } catch { /* déjà arrêté */ } }); try { oldBus.disconnect(); } catch { /* */ } }, (end - ctx.currentTime) * 1000 + 50);
}
export const nowPlaying = () => playing;

let previewTimer = null;
/** Écoute de quelques secondes (choix d'une ambiance hors séance). */
export function previewSound(id, volume) {
  clearTimeout(previewTimer);
  playSound(id, volume);
  previewTimer = setTimeout(() => { previewTimer = null; if (!shouldPlay()) stopSound(); }, id.startsWith('m:') ? 15000 : 7000);
}
let shouldPlay = () => false;

/** Composant invisible : joue l'ambiance choisie pendant les séances de travail. */
export function Ambience() {
  const st = useFocus();
  const p = ambiencePrefs();
  const want = p.ambience !== 'none' && st.phase === 'work' && !st.paused;
  shouldPlay = () => want;
  useEffect(() => {
    if (want) { clearTimeout(previewTimer); previewTimer = null; playSound(p.ambience, p.ambVol); } else if (!previewTimer) stopSound();
  }, [want, p.ambience]);
  useEffect(() => { if (nowPlaying()) setVolume(p.ambVol); }, [p.ambVol]);
  return null;
}
