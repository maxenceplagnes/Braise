// Ambiances sonores et musiques chill du mode concentration, fabriquées en direct
// (Web Audio) : rien à télécharger, ça marche hors ligne. Jouées pendant les séances de travail.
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

let ctx = null, master = null, bus = null, playing = null, timers = [], sources = [];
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

/** Bruits de base (4 s, en boucle). */
function noise(kind) {
  if (buffers[kind]) return buffers[kind];
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'white') d[i] = w * 0.5;
    else if (kind === 'pink') {
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    } else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  }
  // fondu des extrémités pour une boucle sans clic
  for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] *= k; d[len - 1 - i] *= k; }
  buffers[kind] = buf;
  return buf;
}

function loop(kind, gain = 1, filters = []) {
  const src = ctx.createBufferSource();
  src.buffer = noise(kind); src.loop = true;
  src.loopStart = Math.random() * 2; // décalage pour éviter les répétitions audibles
  const g = ctx.createGain(); g.gain.value = gain;
  let node = src;
  for (const f of filters) { node.connect(f); node = f; }
  node.connect(g); g.connect(bus);
  src.start(0, Math.random() * 3);
  sources.push(src);
  return { src, g };
}
const filt = (type, freq, Q = 0.7) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = Q; return f; };
const lfo = (target, freq, depth, base) => {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = freq; g.gain.value = depth; target.value = base;
  o.connect(g); g.connect(target); o.start(); sources.push(o);
};
/** Petit bruit bref (goutte, crépitement, page…) */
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
/** Planifie des événements aléatoires (gouttes, crépitements…) un peu en avance. */
function every(rate, fn) {
  let next = ctx.currentTime + 0.1;
  const id = setInterval(() => {
    while (next < ctx.currentTime + 0.3) { fn(next); next += (-Math.log(1 - Math.random()) / rate); }
  }, 100);
  timers.push(id);
}

const BUILD = {
  white: () => loop('white', 0.5, [filt('lowpass', 9000)]),
  pink: () => loop('pink', 0.9),
  brown: () => loop('brown', 0.9, [filt('lowpass', 800)]),
  rain: () => {
    loop('pink', 0.55, [filt('highpass', 500), filt('lowpass', 7000)]);
    loop('brown', 0.3, [filt('lowpass', 400)]);
    every(28, (t) => burst(t, { dur: 0.01 + Math.random() * 0.03, freq: 2500 + Math.random() * 4000, type: 'bandpass', Q: 2, gain: 0.05 + Math.random() * 0.12 }));
  },
  storm: () => {
    BUILD.rain();
    const { g } = loop('brown', 0.6, [filt('lowpass', 140)]);
    lfo(g.gain, 0.05, 0.3, 0.5);
    every(1 / 22, (t) => { // tonnerre lointain
      const src = ctx.createBufferSource(); src.buffer = noise('brown');
      const f = filt('lowpass', 200), gg = ctx.createGain(), d = 3 + Math.random() * 4;
      gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(1.4, t + 0.3 + Math.random()); gg.gain.exponentialRampToValueAtTime(0.001, t + d);
      src.connect(f); f.connect(gg); gg.connect(bus); src.start(t, Math.random()); src.stop(t + d + 0.1);
    });
  },
  fire: () => {
    const { g } = loop('brown', 0.7, [filt('lowpass', 500)]);
    lfo(g.gain, 0.3, 0.15, 0.6);
    loop('pink', 0.06, [filt('bandpass', 1200, 0.8)]);
    every(6, (t) => burst(t, { dur: 0.004 + Math.random() * 0.02, freq: 1500 + Math.random() * 3500, gain: 0.15 + Math.random() * 0.45 }));
    every(0.7, (t) => { for (let i = 0; i < 3 + Math.random() * 5; i++) burst(t + i * (0.02 + Math.random() * 0.05), { dur: 0.006, freq: 2500, gain: 0.1 + Math.random() * 0.25 }); });
  },
  waves: () => {
    const f = filt('lowpass', 900);
    const { g } = loop('pink', 0.8, [f]);
    lfo(g.gain, 0.09, 0.45, 0.5);
    lfo(f.frequency, 0.09, 600, 1000);
    loop('brown', 0.35, [filt('lowpass', 250)]);
  },
  wind: () => {
    const f = filt('bandpass', 500, 1.5);
    const { g } = loop('white', 0.7, [f]);
    lfo(f.frequency, 0.07, 300, 550);
    lfo(g.gain, 0.04, 0.25, 0.6);
    loop('brown', 0.3, [filt('lowpass', 300)]);
  },
  exam: () => {
    loop('brown', 0.25, [filt('lowpass', 260)]); // ventilation
    loop('pink', 0.025, [filt('bandpass', 700, 0.6)]);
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
  m.schedule(ctx.currentTime + 0.4);
  const id = setInterval(() => m.schedule(ctx.currentTime + 0.4), 90);
  timers.push(id);
  if (withRain) {
    const main = bus, sub = ctx.createGain();
    sub.gain.value = 0.45; sub.connect(main);
    bus = sub; BUILD.rain(); bus = main;
  }
  return m;
}
for (const [id, style, rain] of [['m:lofi', 'lofi'], ['m:lofirain', 'lofi', true], ['m:night', 'night'], ['m:piano', 'piano'], ['m:jazz', 'jazz'], ['m:ambient', 'ambient']]) BUILD[id] = () => music(style, rain);

const LEVEL = 0.35;
export function playSound(id, volume = 0.5) {
  if (!id || id === 'none') { stopSound(); return; }
  if (!audio()) return;
  if (playing === id) { setVolume(volume); return; }
  stopSound(true);
  bus = ctx.createGain(); bus.gain.value = 1; bus.connect(master);
  BUILD[id]?.();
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
  previewTimer = setTimeout(() => { previewTimer = null; if (!shouldPlay()) stopSound(); }, id.startsWith('m:') ? 15000 : 5000);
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
