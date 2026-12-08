// Calcule les ambiances sonores hors du fil principal (pas de saccade à l'écran).
import { renderLayer, thunder } from './ambienceSynth.js';

self.onmessage = ({ data: { id, name } }) => {
  try {
    const b = name.startsWith('thunder') ? thunder(Number(name.slice(7)) || 0) : renderLayer(name);
    if (!b) { self.postMessage({ id, error: 'inconnu' }); return; }
    self.postMessage({ id, rate: b.rate, data: b.data }, b.data.map((c) => c.buffer));
  } catch (e) {
    self.postMessage({ id, error: String(e?.message || e) });
  }
};
