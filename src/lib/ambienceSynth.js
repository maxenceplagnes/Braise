// Fabrication des ambiances sonores (pluie, feu, vagues, vent…), calculées une fois
// en JavaScript, puis jouées en boucle. Chaque boucle est longue (13 à 33 s), en stéréo,
// et raccordée par un fondu enchaîné à puissance constante : pas de trou ni de clic
// entre deux tours. Les couches d'un même son ont des longueurs différentes, ce qui
// rend la répétition inaudible.
//
// Module pur (sans DOM) : testé sous Node.

export const RATE = 32000;

/** Générateur pseudo-aléatoire (xorshift), pour des sons reproductibles. */
function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

/** Filtre biquad (RBJ). Renvoie une fonction échantillon → échantillon. */
function biquad(type, freq, Q = 0.707) {
  const w = (2 * Math.PI * Math.min(freq, RATE * 0.45)) / RATE, cs = Math.cos(w), a = Math.sin(w) / (2 * Q);
  let b0, b1, b2;
  if (type === 'lowpass') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; }
  else if (type === 'highpass') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; }
  else { b0 = a; b1 = 0; b2 = -a; } // passe-bande, 0 dB au sommet
  const a0 = 1 + a, a1 = (-2 * cs) / a0, a2 = (1 - a) / a0;
  b0 /= a0; b1 /= a0; b2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
const chain = (...fs) => (x) => { for (const f of fs) x = f(x); return x; };

/** Filtre à variables d'état (Simper) dont la fréquence peut bouger à chaque échantillon. */
function svf() {
  let ic1 = 0, ic2 = 0, g = 0, k = 1, a1 = 0, a2 = 0, a3 = 0, n = 0;
  return (x, freq, Q, mode = 'band') => {
    if ((n++ & 15) === 0) { // coefficients recalculés tous les 16 échantillons (0,5 ms)
      g = Math.tan((Math.PI * Math.min(freq, RATE * 0.45)) / RATE); k = 1 / Q;
      a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
    }
    const v3 = x - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
    return mode === 'low' ? v2 : mode === 'high' ? x - k * v1 - v2 : v1;
  };
}

/** Bruits de base, un échantillon à la fois. */
function pinkGen(rnd) {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  return () => {
    const w = rnd() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    const out = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    return out;
  };
}
function brownGen(rnd) {
  // intégrateur « qui fuit » + coupe-bas : pas de dérive lente du signal
  let y = 0; const hp = biquad('highpass', 18);
  return () => { y = y * 0.997 + (rnd() * 2 - 1) * 0.06; return hp(y); };
}

/** Courbe lente et aléatoire (interpolation en cosinus entre des points tirés au hasard). */
function wander(rnd, len, stepSec, lo, hi, shape = 1) {
  const step = Math.max(1, Math.round(stepSec * RATE)), n = Math.ceil(len / step) + 2;
  const pts = Array.from({ length: n }, () => lo + (hi - lo) * Math.pow(rnd(), shape));
  return (i) => {
    const k = Math.floor(i / step), t = (i - k * step) / step, u = (1 - Math.cos(Math.PI * t)) / 2;
    return pts[k] * (1 - u) + pts[k + 1] * u;
  };
}

/**
 * Fabrique une boucle stéréo de `sec` secondes : on calcule un peu plus long (amorce des
 * filtres + raccord), puis la fin est fondue dans le début (puissance constante).
 * `fill(out, rnd, ch)` remplit un canal.
 */
function makeLoop(sec, seed, fill, { fade = 1.5, rms = 0.12 } = {}) {
  const len = Math.round(sec * RATE), xf = Math.round(fade * RATE), pre = Math.round(0.5 * RATE);
  const total = pre + len + xf;
  const chans = [];
  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(total);
    fill(raw, rng(seed * 7 + ch * 1013 + 1), ch);
    const out = raw.slice(pre, pre + len);
    for (let i = 0; i < xf; i++) {
      const t = i / xf;
      out[i] = raw[pre + i] * Math.sin((t * Math.PI) / 2) + raw[pre + len + i] * Math.cos((t * Math.PI) / 2);
    }
    chans.push(out);
  }
  return normalize(chans, rms);
}

/** Met au niveau (valeur efficace commune) et adoucit les crêtes. */
function normalize(chans, rms) {
  let sum = 0, n = 0;
  for (const c of chans) for (let i = 0; i < c.length; i++) { sum += c[i] * c[i]; n++; }
  const k = sum > 0 ? rms / Math.sqrt(sum / n) : 1;
  for (const c of chans) {
    for (let i = 0; i < c.length; i++) {
      const x = c[i] * k, a = Math.abs(x);
      c[i] = a < 0.6 ? x : Math.sign(x) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35));
    }
  }
  return { rate: RATE, data: chans };
}

/** Ajoute un événement bref (goutte, crépitement) dans un canal, à partir de l'échantillon `at`. */
function addAt(out, at, n, fn) {
  for (let j = 0; j < n && at + j < out.length; j++) if (at + j >= 0) out[at + j] += fn(j);
}
/** Instants d'un processus de Poisson (événements au hasard, `rate` par seconde). */
function poisson(rnd, len, rate, cb) {
  let t = 0;
  for (;;) { t += -Math.log(1 - rnd()) / rate; const i = Math.floor(t * RATE); if (i >= len) break; cb(i); }
}

// ---------------------------------------------------------------- sons
const LAYERS = {
  white: () => makeLoop(13, 1, (o, r) => { const lp = biquad('lowpass', 9000); for (let i = 0; i < o.length; i++) o[i] = lp(r() * 2 - 1); }, { rms: 0.1 }),
  pink: () => makeLoop(13, 2, (o, r) => { const p = pinkGen(r); for (let i = 0; i < o.length; i++) o[i] = p(); }),
  brown: () => makeLoop(13, 3, (o, r) => { const b = brownGen(r), lp = biquad('lowpass', 700); for (let i = 0; i < o.length; i++) o[i] = lp(b()); }, { rms: 0.14 }),

  // Pluie : nappe (le bruissement) et gouttes (les impacts), en deux boucles de longueurs différentes
  rainBed: () => makeLoop(17, 4, (o, r) => {
    const p = pinkGen(r), f = chain(biquad('highpass', 350), biquad('lowpass', 6500));
    const b = brownGen(r), low = biquad('lowpass', 450);
    const swell = wander(r, o.length, 1.7, 0.72, 1);
    for (let i = 0; i < o.length; i++) o[i] = f(p()) * swell(i) + low(b()) * 0.35;
  }, { fade: 2, rms: 0.11 }),
  rainDrops: () => makeLoop(23, 5, (o, r) => {
    // gouttes « bulle » (sinus amorti qui monte un peu) et petits impacts secs
    poisson(r, o.length, 140, (at) => {
      const amp = 0.015 + 0.35 * Math.pow(r(), 4);
      if (r() < 0.55) {
        const f0 = 1400 + r() * 3600, tau = (2 + r() * 7) * RATE / 1000, ph = r() * 6.28;
        let phase = ph;
        addAt(o, at, Math.round(tau * 5), (j) => {
          phase += (2 * Math.PI * f0 * (1 + 0.5 * j / (tau * 5))) / RATE;
          return amp * 0.6 * Math.sin(phase) * Math.exp(-j / tau);
        });
      } else {
        const tau = (0.2 + r() * 1.5) * RATE / 1000;
        addAt(o, at, Math.round(tau * 6), (j) => amp * (r() * 2 - 1) * Math.exp(-j / tau));
      }
    });
    const f = chain(biquad('highpass', 900), biquad('lowpass', 10000));
    for (let i = 0; i < o.length; i++) o[i] = f(o[i]);
  }, { fade: 1, rms: 0.07 }),

  // Orage : grondement lointain continu (les coups de tonnerre sont joués à part)
  rumble: () => makeLoop(19, 6, (o, r) => {
    const b = brownGen(r), lp = chain(biquad('lowpass', 160), biquad('lowpass', 220));
    const m = wander(r, o.length, 2.3, 0.25, 1, 2);
    for (let i = 0; i < o.length; i++) o[i] = lp(b()) * m(i);
  }, { fade: 2.5, rms: 0.12 }),

  // Feu : souffle des flammes qui vacille, puis crépitements en grappes
  fireBed: () => makeLoop(17, 7, (o, r) => {
    const b = brownGen(r), lp = biquad('lowpass', 420), p = pinkGen(r), hiss = biquad('bandpass', 2600, 0.6);
    const flick = wander(r, o.length, 0.22, 0.45, 1), slow = wander(r, o.length, 2.1, 0.7, 1);
    for (let i = 0; i < o.length; i++) o[i] = lp(b()) * flick(i) * slow(i) + hiss(p()) * 0.05 * slow(i);
  }, { fade: 1.5, rms: 0.11 }),
  fireCrackle: () => makeLoop(29, 8, (o, r) => {
    const pop = (at, amp) => {
      const tau = (0.15 + r() * 1.2) * RATE / 1000;
      addAt(o, at, Math.round(tau * 6), (j) => amp * (r() * 2 - 1) * Math.exp(-j / tau));
    };
    // grappes de petits crépitements
    poisson(r, o.length, 2.2, (at) => {
      const n = 1 + Math.floor(Math.pow(r(), 1.5) * 9);
      let t = at;
      for (let k = 0; k < n; k++) { pop(t, 0.05 + 0.4 * Math.pow(r(), 3)); t += Math.round((0.004 + r() * 0.06) * RATE); }
    });
    // quelques claquements plus francs (bois qui éclate), avec une petite résonance
    poisson(r, o.length, 0.35, (at) => {
      const amp = 0.4 + 0.5 * r(), f0 = 700 + r() * 1400, tau = (4 + r() * 8) * RATE / 1000;
      pop(at, amp);
      addAt(o, at, Math.round(tau * 5), (j) => amp * 0.25 * Math.sin((2 * Math.PI * f0 * j) / RATE) * Math.exp(-j / tau));
    });
    const hp = biquad('highpass', 500);
    for (let i = 0; i < o.length; i++) o[i] = hp(o[i]);
  }, { fade: 0.8, rms: 0.045 }),

  // Vagues : chaque vague monte, se brise, puis reflue avec l'écume
  waves: () => makeLoop(33, 9, (o, r, ch) => {
    const env = new Float32Array(o.length), foam = new Float32Array(o.length);
    const sr = rng(90); // même rythme de vagues des deux côtés ; seul l'équilibre gauche/droite change
    let t = -sr() * 4;
    while (t < o.length / RATE + 2) {
      const rise = 2 + sr() * 2.2, wash = 3 + sr() * 3.5, peak = 0.55 + sr() * 0.45, side = sr() * 0.6 - 0.3;
      const pan = 1 + (ch === 0 ? -side : side);
      const s0 = Math.floor(t * RATE), nRise = Math.round(rise * RATE), nWash = Math.round(wash * RATE);
      for (let j = 0; j < nRise + nWash; j++) {
        const i = s0 + j; if (i < 0 || i >= o.length) continue;
        let e, f;
        if (j < nRise) { const u = j / nRise; e = Math.pow(u, 2.2); f = 0; }
        else { const u = (j - nRise) / nWash; e = Math.exp(-u * 3.2); f = Math.exp(-u * 2) * (1 - Math.exp(-u * 30)); }
        env[i] = Math.max(env[i], e * peak * pan); foam[i] = Math.max(foam[i], f * peak * pan);
      }
      t += rise + wash * (0.55 + sr() * 0.35);
    }
    const p = pinkGen(r), w = pinkGen(r), lp = svf(), b = brownGen(r), low = biquad('lowpass', 220), fh = biquad('highpass', 2500);
    for (let i = 0; i < o.length; i++) {
      const e = env[i];
      o[i] = lp(p(), 250 + 2600 * e * e, 0.6, 'low') * (0.12 + e) + fh(w()) * foam[i] * 0.35 + low(b()) * 0.25;
    }
  }, { fade: 3, rms: 0.12 }),

  // Vent : rafales (bande de fréquences qui bouge) et léger sifflement
  wind: () => {
    const shared = rng(10);
    const gustPts = Array.from({ length: 64 }, () => Math.pow(shared(), 1.6));
    return makeLoop(27, 10, (o, r, ch) => {
      const step = Math.round(2.2 * RATE);
      const gust = (i) => { const k = Math.floor(i / step), t = (i - k * step) / step, u = (1 - Math.cos(Math.PI * t)) / 2; return gustPts[k % 64] * (1 - u) + gustPts[(k + 1) % 64] * u; };
      const jit = wander(r, o.length, 0.9, -0.08, 0.08);
      const n = pinkGen(r), bp = svf(), wh = svf(), wn = pinkGen(r), b = brownGen(r), low = biquad('lowpass', 180);
      const whistle = wander(r, o.length, 3.1, 750, 1500);
      for (let i = 0; i < o.length; i++) {
        const g = Math.max(0, Math.min(1, gust(i + (ch ? Math.round(0.25 * RATE) : 0)) + jit(i)));
        o[i] = bp(n(), 260 + 900 * g, 0.9 + 1.6 * g) * (0.25 + 1.1 * g)
          + wh(wn(), whistle(i) * (0.85 + 0.3 * g), 14) * 0.5 * g * g
          + low(b()) * 0.3;
      }
    }, { fade: 2.5, rms: 0.11 });
  },
};

/** Coups de tonnerre (sons isolés, joués de temps en temps). */
export function thunder(seed) {
  const r = rng(100 + seed), len = Math.round((6 + r() * 3) * RATE);
  const chans = [];
  for (let ch = 0; ch < 2; ch++) {
    const rr = rng(200 + seed * 3 + ch), b = brownGen(rr), lp = svf(), crack = biquad('lowpass', 1800);
    const out = new Float32Array(len);
    const bumps = Array.from({ length: 3 + Math.floor(r() * 4) }, (_, k) => ({ at: (k === 0 ? 0.05 : 0.2 + r() * 2.8) * RATE, a: k === 0 ? 1 : 0.35 + r() * 0.6, tau: (0.6 + r() * 1.6) * RATE }));
    for (let i = 0; i < len; i++) {
      let e = 0;
      for (const bp of bumps) if (i >= bp.at) { const d = i - bp.at; e += bp.a * (1 - Math.exp(-d / (0.08 * RATE))) * Math.exp(-d / bp.tau); }
      const fc = 120 + 380 * Math.min(1, e);
      const first = i < 0.6 * RATE ? crack(rr() * 2 - 1) * Math.exp(-i / (0.12 * RATE)) * 0.35 * (seed % 2 ? 1 : 0.4) : 0;
      out[i] = lp(b(), fc, 0.7, 'low') * e + first;
    }
    for (let i = 0; i < 0.3 * RATE; i++) out[len - 1 - i] *= i / (0.3 * RATE);
    chans.push(out);
  }
  return normalize(chans, 0.16);
}

/** Calcule une couche (mise en cache par l'appelant). */
export function renderLayer(name) {
  return LAYERS[name]?.() || null;
}
export const LAYER_NAMES = Object.keys(LAYERS);
