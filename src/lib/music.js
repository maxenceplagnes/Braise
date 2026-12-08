// Musiques chill du mode concentration, composées et jouées en direct (Web Audio) :
// rien à télécharger, aucun droit d'auteur, ça marche hors ligne, et ça ne se répète
// jamais à l'identique. Chaque « station » a ses instruments (piano électrique FM,
// piano à cordes simulées, nappes, basse, batterie douce), son harmonie (accords de
// 7e et 9e, enchaînements ii-V-I…), ses mélodies improvisées sur la gamme, et un
// traitement façon cassette (filtre, pleurage, saturation douce, réverbération, vinyle).

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const chance = (p) => Math.random() < p;

const QUAL = {
  maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], add9: [0, 4, 7, 14], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14],
  m11: [0, 3, 10, 14, 17], dom9: [0, 4, 10, 14], dom13: [0, 4, 10, 14, 21], sus: [0, 5, 10, 14], m7b5: [0, 3, 6, 10], m6: [0, 3, 7, 9, 14],
};
// enchaînements (degré en demi-tons depuis la tonique, couleur de l'accord)
const PROGS = {
  lofi: [
    [[2, 'm9'], [7, 'dom13'], [0, 'maj9'], [9, 'm9']],
    [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, 'maj9']],
    [[5, 'maj7'], [7, 'dom9'], [4, 'm7'], [9, 'm9']],
    [[0, 'maj9'], [9, 'm9'], [2, 'm11'], [7, 'sus']],
    [[9, 'm9'], [2, 'm9'], [7, 'dom13'], [0, 'maj9']],
    [[5, 'maj9'], [5, 'm6'], [0, 'maj9'], [9, 'm7']],
  ],
  piano: [
    [[0, 'add9'], [9, 'm7'], [5, 'maj7'], [7, 'sus']],
    [[5, 'maj9'], [0, 'add9'], [9, 'm9'], [7, 'sus']],
    [[0, 'maj7'], [4, 'm7'], [5, 'maj9'], [5, 'm6']],
    [[9, 'm9'], [5, 'maj7'], [0, 'add9'], [7, 'sus']],
  ],
  jazz: [
    [[2, 'm9'], [7, 'dom13'], [0, 'maj9'], [0, 'maj9']],
    [[0, 'maj9'], [9, 'm9'], [2, 'm9'], [7, 'dom13']],
    [[4, 'm7'], [9, 'dom9'], [2, 'm9'], [7, 'dom13']],
    [[2, 'm7b5'], [7, 'dom9'], [0, 'm9'], [0, 'm9']],
  ],
  ambient: [
    [[0, 'add9'], [5, 'maj9'], [9, 'm9'], [7, 'sus']],
    [[9, 'm11'], [5, 'maj9'], [0, 'add9'], [2, 'm11']],
    [[0, 'maj9'], [4, 'm7'], [5, 'maj9'], [7, 'sus']],
  ],
};
const PENTA = [0, 2, 4, 7, 9];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

export const STYLES = {
  lofi: { bpm: [70, 80], swing: 0.13, unit: 2, cut: 3600, rev: 0.22, vinyl: 1, gain: 1.15, beats: true },
  night: { bpm: [62, 68], swing: 0.12, unit: 2, cut: 2600, rev: 0.32, vinyl: 1.4, gain: 1.2, beats: true, progs: 'lofi', dark: true },
  piano: { bpm: [60, 68], swing: 0, unit: 2, cut: 7500, rev: 0.42, vinyl: 0.35, gain: 2.3 },
  jazz: { bpm: [86, 96], swing: 0.3, unit: 4, cut: 5200, rev: 0.2, vinyl: 0.7, gain: 1.15 },
  ambient: { bpm: [58, 62], swing: 0, unit: 2, cut: 6000, rev: 0.6, vinyl: 0, gain: 1.4 },
};

const NOISE = new WeakMap();
function noiseBuf(ctx) {
  if (NOISE.has(ctx)) return NOISE.get(ctx);
  const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  NOISE.set(ctx, b);
  return b;
}
/** Réverbération : réponse impulsionnelle stéréo générée (queue sombre qui décroît). */
function reverb(ctx, sec = 2.8) {
  const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const x = i / len;
      lp += 0.25 * ((Math.random() * 2 - 1) - lp); // un peu plus sombre
      d[i] = lp * Math.exp(-5.5 * x) * (i < ctx.sampleRate * 0.012 ? i / (ctx.sampleRate * 0.012) : 1);
    }
  }
  const c = ctx.createConvolver(); c.buffer = b;
  return c;
}
function shaper(ctx, k = 1.6) {
  const n = 1024, curve = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curve[i] = Math.tanh(k * x) / Math.tanh(k); }
  const w = ctx.createWaveShaper(); w.curve = curve; w.oversample = '2x';
  return w;
}

/**
 * Crée une station. `out` : nœud de sortie. `keep` : liste où ranger les sources permanentes
 * (pour les arrêter). Renvoie { schedule(jusqu'à), song } : `schedule` place les notes à venir.
 */
export function createMusic(ctx, out, styleId, keep = []) {
  const S = STYLES[styleId];
  const progSet = PROGS[S.progs || styleId];
  const g = (v = 1) => { const x = ctx.createGain(); x.gain.value = v; return x; };
  const filt = (type, f, Q = 0.7) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = Q; return x; };
  const osc = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; };
  const lfo = (param, f, depth) => { const o = osc('sine', f), d = g(depth); o.connect(d); d.connect(param); o.start(); keep.push(o); };

  // ---- chaîne de sortie : bus → filtre → pleurage (retard modulé) → saturation → compresseur
  const level = g(S.gain);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.25;
  const sat = shaper(ctx, 1.4);
  const wow = ctx.createDelay(0.1); wow.delayTime.value = 0.015;
  lfo(wow.delayTime, 0.45, 0.0007); lfo(wow.delayTime, 0.13, 0.0011);
  const tone = filt('lowpass', S.cut, 0.5);
  const lowcut = filt('highpass', 38, 0.6);
  const mix = g(1);
  mix.connect(lowcut); lowcut.connect(tone); tone.connect(wow); wow.connect(sat); sat.connect(comp); comp.connect(level); level.connect(out);
  const rev = reverb(ctx, styleId === 'ambient' ? 5 : styleId === 'piano' ? 3.6 : 2.6);
  const revIn = g(1), revOut = g(S.rev * 1.6);
  revIn.connect(filt('highpass', 220)).connect(rev); rev.connect(revOut); revOut.connect(tone);

  // bus des instruments (avec envoi vers la réverbération)
  const bus = (dry, send, pan = null) => {
    const b = g(dry);
    let o = b;
    if (pan) { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (p) { b.connect(p); o = p; lfo(p.pan, pan.f, pan.d); } }
    o.connect(mix);
    const s = g(send); o.connect(s); s.connect(revIn);
    return b;
  };
  const keys = bus(0.9, 1, styleId === 'lofi' || styleId === 'night' || styleId === 'jazz' ? { f: 0.9, d: 0.22 } : null);
  const drums = bus(styleId === 'jazz' ? 1.6 : 0.7, 0.25);
  const low = bus(1, 0.05);

  // ---- instruments
  const N = noiseBuf(ctx);
  function noise(t, dur, f, type, vel, dest, Q = 0.7, attack = 0.002) {
    const s = ctx.createBufferSource(); s.buffer = N;
    const fl = filt(type, f, Q), a = g(0);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vel, t + attack); a.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
    s.connect(fl); fl.connect(a); a.connect(dest);
    s.start(t, Math.random() * 1.5); s.stop(t + attack + dur + 0.05);
  }
  /** Piano électrique (synthèse FM) : attaque claire, cloche douce, longue tenue. */
  function epiano(t, m, vel, dur, dest = keys) {
    const f = mtof(m) * 2 ** (rnd(-4, 4) / 1200);
    const car = osc('sine', f), mod = osc('sine', f), tine = osc('sine', f * 14);
    const idx = g(0), tidx = g(0), amp = g(0);
    const bright = m > 66 ? 0.8 : 1.3;
    idx.gain.setValueAtTime(f * bright * (0.6 + vel), t); idx.gain.setTargetAtTime(f * 0.18, t, 0.35);
    tidx.gain.setValueAtTime(f * 0.5 * vel, t); tidx.gain.setTargetAtTime(0, t, 0.025);
    mod.connect(idx); idx.connect(car.frequency); tine.connect(tidx); tidx.connect(car.frequency);
    const peak = 0.18 * vel;
    amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(peak, t + 0.005);
    amp.gain.setTargetAtTime(peak * 0.35, t + 0.005, 0.6);
    amp.gain.setTargetAtTime(0, t + dur, 0.14);
    car.connect(amp); amp.connect(dest);
    const end = t + dur + 0.9;
    for (const o of [car, mod, tine]) { o.start(t); o.stop(end); }
  }
  /** Piano « à cordes » : partiels légèrement inharmoniques, aigus qui s'éteignent plus vite, marteau. */
  function piano(t, m, vel, dur, dest = keys) {
    const f0 = mtof(m), B = 0.0004, amp = g(1), lp = filt('lowpass', 1800 + vel * 5000 + (m - 48) * 40, 0.3);
    lp.connect(amp); amp.connect(dest);
    amp.gain.setValueAtTime(1, t); amp.gain.setTargetAtTime(0, t + dur, 0.28); // étouffoir
    const base = Math.max(0.5, 3.4 - (m - 48) * 0.04);
    const end = t + dur + 1.6;
    for (let n = 1; n <= 7; n++) {
      const fn = n * f0 * Math.sqrt(1 + B * n * n);
      if (fn > 12000) break;
      const a = (0.075 * vel) / n ** 1.15 * (n === 2 ? 1.1 : 1);
      for (const det of n <= 2 ? [-1.3, 1.3] : [0]) {
        const o = osc('sine', fn * 2 ** (det / 1200)), e = g(0);
        e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a / (n <= 2 ? 1.6 : 1), t + 0.003);
        e.gain.setTargetAtTime(0, t + 0.003, base / (1 + 0.55 * (n - 1)));
        o.connect(e); e.connect(lp); o.start(t); o.stop(end);
      }
    }
    noise(t, 0.03, 2200, 'lowpass', 0.03 * vel, lp);
  }
  /** Nappe : scies désaccordées, filtre qui s'ouvre lentement. */
  function pad(t, notes, dur, vel = 1) {
    const lp = filt('lowpass', 500, 0.4), a = g(0);
    lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1300, t + dur * 0.5); lp.frequency.linearRampToValueAtTime(700, t + dur + 2);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.03 * vel, t + 1.8); a.gain.setValueAtTime(0.03 * vel, t + dur); a.gain.linearRampToValueAtTime(0, t + dur + 2.5);
    lp.connect(a); a.connect(keys);
    for (const m of notes) for (const det of [-8, 7]) {
      const o = osc('sawtooth', mtof(m) * 2 ** (det / 1200));
      o.connect(lp); o.start(t); o.stop(t + dur + 2.6);
    }
  }
  function bass(t, m, dur, vel = 1) {
    const f = mtof(m), o = osc('sine', f), o2 = osc('triangle', f * 2), a = g(0), a2 = g(0.12), lp = filt('lowpass', 420, 0.5);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.17 * vel, t + 0.012);
    a.gain.setTargetAtTime(0.105 * vel, t + 0.012, 0.35); a.gain.setTargetAtTime(0, t + dur, 0.05);
    o.connect(a); o2.connect(a2); a2.connect(a); a.connect(lp); lp.connect(low);
    for (const x of [o, o2]) { x.start(t); x.stop(t + dur + 0.4); }
  }
  function kick(t, vel) {
    const o = osc('sine', 120), a = g(0);
    o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.75 * vel, t + 0.003); a.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(a); a.connect(drums); o.start(t); o.stop(t + 0.5);
    noise(t, 0.012, 1200, 'lowpass', 0.08 * vel, drums);
  }
  function snare(t, vel) {
    noise(t, 0.17, 1900, 'bandpass', 0.32 * vel, drums, 0.6);
    const o = osc('triangle', 195), a = g(0);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.18 * vel, t + 0.002); a.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    o.connect(a); a.connect(drums); o.start(t); o.stop(t + 0.12);
  }
  const hat = (t, vel, open = false) => noise(t, open ? 0.22 : 0.035, 7500, 'highpass', 0.11 * vel, drums, 0.5);
  const ride = (t, vel) => { noise(t, 0.4, 6200, 'bandpass', 0.13 * vel, drums, 1.2); noise(t, 0.05, 9000, 'highpass', 0.1 * vel, drums); };
  const brush = (t, vel) => noise(t, 0.16, 2600, 'bandpass', 0.24 * vel, drums, 0.5, 0.045);

  // ---- vinyle : souffle + craquements
  if (S.vinyl) {
    const s = ctx.createBufferSource(); s.buffer = N; s.loop = true;
    const h = filt('highpass', 2500), l = filt('lowpass', 9000), a = g(0.0045 * S.vinyl);
    s.connect(h); h.connect(l); l.connect(a); a.connect(out); s.start(); keep.push(s);
  }

  // ---- composition
  const bpm = rnd(...S.bpm), sd = 60 / bpm / 4; // durée d'une double croche
  const t0 = ctx.currentTime + 0.15;
  let step = 0;
  const song = { key: 0, prog: null, voicing: [], chordBars: styleId === 'piano' ? 2 : styleId === 'ambient' ? 4 : 1, bars: 32, bar: -1 };
  function newSong() {
    song.key = pick(S.dark ? [57, 50, 52, 55] : [53, 55, 57, 50, 52, 48]) - 48; // tonalité
    song.progs = [pick(progSet), pick(progSet)];
    song.comp = pick([[[0, 15, 1]], [[0, 9, 1], [10, 6, 0.85]], [[0, 5, 1], [6, 4, 0.75], [10, 6, 0.9]]]);
    song.bars = styleId === 'ambient' ? 48 : 32;
    song.bar = -1;
    song.melody = null;
    song.scale = (styleId === 'jazz' ? MAJOR : PENTA).map((x) => (x + song.key) % 12);
  }
  newSong();
  /** Voicing proche du précédent (conduite des voix), sans la fondamentale (jouée par la basse). */
  function voice(root, q) {
    const pcs = QUAL[q].map((x) => (root + x) % 12);
    const body = pcs.length >= 4 ? pcs.slice(1) : pcs;
    const prevMean = song.voicing.length ? song.voicing.reduce((a, b) => a + b, 0) / song.voicing.length : 62;
    const center = Math.max(57, Math.min(66, prevMean));
    const v = body.map((pc) => { let m = pc + 48; while (m < center - 6) m += 12; return m; }).sort((a, b) => a - b);
    song.voicing = v;
    return v;
  }
  const chordAt = (bar) => {
    const prog = song.progs[Math.floor(bar / (4 * song.chordBars)) % 2];
    const [deg, q] = prog[Math.floor(bar / song.chordBars) % 4];
    return { root: (song.key + deg) % 12, q, deg };
  };
  // mélodie : motif rythmique de 2 mesures, notes conjointes sur la gamme, réponse variée
  function makeMotif() {
    const slots = styleId === 'piano' ? [0, 4, 6, 8, 12, 16, 20, 24, 28] : [0, 3, 4, 6, 8, 10, 11, 12, 14, 16, 19, 20, 22, 24, 26];
    const n = Math.floor(rnd(3, 6.99));
    const on = [...new Set([0, ...Array.from({ length: n }, () => pick(slots))])].sort((a, b) => a - b).filter((x) => x < 28);
    return on.map((s, i) => ({ s, len: Math.min(8, (on[i + 1] ?? 32) - s) }));
  }
  let melNote = 72;
  function nextNote(chordPcs, strong) {
    const lo = styleId === 'ambient' ? 74 : 67, hi = styleId === 'ambient' ? 91 : 84;
    const cands = [];
    for (let m = lo; m <= hi; m++) {
      const pc = m % 12;
      if (!song.scale.includes(pc) && !chordPcs.includes(pc)) continue;
      const dist = Math.abs(m - melNote);
      let w = dist === 0 ? 0.3 : dist <= 2 ? 3 : dist <= 4 ? 2 : dist <= 7 ? 0.8 : 0.1;
      if (chordPcs.includes(pc)) w *= strong ? 3 : 1.4;
      cands.push([m, w]);
    }
    let r = Math.random() * cands.reduce((a, c) => a + c[1], 0);
    for (const [m, w] of cands) { r -= w; if (r <= 0) { melNote = m; return m; } }
    return melNote;
  }

  function playStep(st, t) {
    const inBar = st % 16;
    if (inBar === 0) {
      song.bar++;
      if (song.bar >= song.bars) { newSong(); song.bar = 0; }
    }
    const bar = song.bar;
    const c = chordAt(bar);
    const chordPcs = QUAL[c.q].map((x) => (c.root + x) % 12);
    const firstOfChord = inBar === 0 && bar % song.chordBars === 0;
    if (firstOfChord) voice(c.root, c.q);
    const v = song.voicing;
    const hum = () => rnd(-0.008, 0.008);
    const section = song.bars === 32 ? (bar < 4 ? 'intro' : bar < 12 ? 'A' : bar < 20 ? 'B' : bar < 24 ? 'break' : 'A2') : 'A';
    const bassRoot = 36 + ((c.root - 0 + 12) % 12);

    if (styleId === 'lofi' || styleId === 'night') {
      for (const [s, len, vm] of song.comp) if (inBar === s) v.forEach((m, i) => epiano(t + i * rnd(0.008, 0.02) + hum(), m, rnd(0.45, 0.6) * vm, len * sd));
      if (section !== 'intro') {
        if (inBar === 0) bass(t, bassRoot, 6 * sd);
        if (inBar === 10 && chance(0.7)) bass(t, chance(0.5) ? bassRoot + 7 : bassRoot + 12, 4 * sd, 0.8);
        if (inBar === 14 && chance(0.35)) { const nx = chordAt(bar + 1); bass(t, 36 + nx.root + (chance(0.5) ? 1 : -1), 2 * sd, 0.6); }
      }
      if (section === 'A' || section === 'B' || section === 'A2') {
        if (inBar === 0 || (inBar === 10) || (inBar === 7 && chance(0.35)) || (inBar === 13 && chance(0.15))) kick(t + hum(), inBar === 0 ? 1 : 0.8);
        if (inBar === 4 || inBar === 12) snare(t + 0.012, rnd(0.75, 0.9));
        if ((inBar === 15 || inBar === 9) && chance(0.15)) snare(t, 0.2);
        if (inBar % 2 === 0 && chance(0.93)) hat(t + hum(), inBar % 4 === 0 ? 0.6 : 0.35);
        else if (chance(0.08)) hat(t, 0.2);
      } else if (section === 'break' && inBar % 4 === 0) hat(t, 0.3);
      if (section === 'B' || section === 'A2') melodyStep(st, t, chordPcs, epiano, 0.5);
      if (inBar === 0 && chance(0.6) && S.vinyl) noise(t + rnd(0, 2), 0.002, 1500, 'highpass', rnd(0.02, 0.07), out);
    } else if (styleId === 'piano') {
      // main gauche : basse et quinte ; main droite : arpège lent puis petite mélodie
      const half = (bar % 2) * 16 + inBar;
      if (half === 0) { piano(t, bassRoot + 12 > 50 ? bassRoot : bassRoot + 12, rnd(0.55, 0.65), 30 * sd); piano(t + 0.03, (bassRoot + 12 > 50 ? bassRoot : bassRoot + 12) + 7, 0.4, 28 * sd); }
      const arp = [0, 1, 2, 3, 2, 1].map((i) => v[i % v.length] + (i >= v.length ? 12 : 0));
      if (inBar % 4 === 2 && half < 24 && chance(0.85)) piano(t + hum(), arp[Math.floor(half / 4) % arp.length] ?? v[0], rnd(0.3, 0.42), 10 * sd);
      if (section !== 'intro') melodyStep(st, t, chordPcs, piano, 0.6);
    } else if (styleId === 'jazz') {
      if (inBar % 4 === 0) { // basse marchante
        const beat = inBar / 4, nx = chordAt(bar + 1);
        const m = beat === 0 ? bassRoot : beat === 3 ? 36 + nx.root + (chance(0.5) ? 1 : -1) : bassRoot + pick(beat === 1 ? [QUAL[c.q][1], 2] : [7, QUAL[c.q][2] ?? 7]);
        bass(t + hum(), m, 3.6 * sd, 0.5);
      }
      if ((inBar === 0 && chance(0.4)) || inBar === 6 || (inBar === 10 && chance(0.5)) || (inBar === 14 && chance(0.2))) v.forEach((m, i) => epiano(t + i * 0.006 + hum(), m, rnd(0.5, 0.65), (inBar === 6 ? 3 : 2) * sd));
      if (section !== 'intro') {
        if ([0, 4, 6, 8, 12, 14].includes(inBar)) ride(t + hum(), inBar === 6 || inBar === 14 ? 0.55 : 0.8);
        if (inBar === 4 || inBar === 12) brush(t, 0.8);
        if (inBar % 4 === 0) kick(t, 0.12);
      }
      if (section === 'B' || section === 'A2') melodyStep(st, t, chordPcs, epiano, 0.45);
    } else if (styleId === 'ambient') {
      if (firstOfChord) {
        pad(t, v, song.chordBars * 16 * sd, 1);
        bass(t, bassRoot, song.chordBars * 16 * sd - 0.2, 0.55);
      }
      if (inBar % 4 === 0 && chance(0.16)) epiano(t + rnd(0, 0.1), nextNote(chordPcs, false), rnd(0.25, 0.4), 12 * sd);
    }
  }
  function melodyStep(st, t, chordPcs, inst, vel) {
    const pos = st % 64; // phrase de 4 mesures
    if (pos === 0) song.melody = chance(0.75) ? makeMotif() : null;
    if (!song.melody) return;
    const p = pos % 32;
    if (pos >= 56) return; // respiration en fin de phrase
    const n = song.melody.find((x) => x.s === p);
    if (!n) return;
    const m = nextNote(chordPcs, p % 8 === 0);
    inst(t + rnd(-0.006, 0.012), m, vel * rnd(0.85, 1.05), n.len * sd * (pos >= 32 && p === song.melody[song.melody.length - 1].s ? 1.8 : 0.9));
  }

  const timeOf = (st) => t0 + st * sd + (S.swing && (st % S.unit) === S.unit / 2 ? S.swing * sd * (S.unit / 2) : 0);
  return {
    bpm,
    song,
    buses: { keys, drums, low },
    schedule(until) {
      // onglet resté en veille : on saute les notes en retard au lieu de les jouer toutes d'un coup
      if (timeOf(step) < ctx.currentTime - 0.25) {
        const target = Math.ceil((ctx.currentTime - t0) / sd / 16) * 16;
        song.bar += Math.floor((target - step) / 16);
        if (song.bar >= song.bars) newSong();
        step = target;
      }
      while (timeOf(step) < until) { playStep(step, Math.max(timeOf(step), ctx.currentTime)); step++; }
    },
  };
}
