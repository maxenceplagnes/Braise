// Voix de secours : synthèse vocale de Gemini (clé de l'élève), jouée en Web Audio
// (le même chemin que les musiques du mode concentration). Utile quand le moteur de
// synthèse du téléphone ne sort aucun son (voix non installée, moteur du fabricant…).
// Les sons sont gardés sur l'appareil (Cache Storage) : une carte n'est demandée qu'une fois.
import { getGeminiKey } from './gemini.js';

const API = 'https://generativelanguage.googleapis.com/v1beta';
const MODEL_KEY = 'braise-gemini-tts-model';
const CACHE = 'epsilon-tts';

/** Modèle de synthèse vocale disponible pour cette clé (la liste change avec le temps). */
async function ttsModel(key) {
  const cached = localStorage.getItem(MODEL_KEY);
  if (cached) return cached;
  const r = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } });
  if (!r.ok) throw await ttsError(r);
  const { models = [] } = await r.json();
  const ver = (n) => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
  const ok = models.filter((m) => /tts/i.test(m.name) && (m.supportedGenerationMethods || []).includes('generateContent'));
  ok.sort((a, b) => (ver(b.name) * 10 + (/flash/.test(b.name) ? 5 : 0)) - (ver(a.name) * 10 + (/flash/.test(a.name) ? 5 : 0)));
  const name = ok[0]?.name;
  if (!name) throw new Error('Aucune voix Gemini disponible pour cette clé.');
  localStorage.setItem(MODEL_KEY, name);
  return name;
}

async function ttsError(r) {
  let msg = '';
  try { msg = (await r.json()).error?.message || ''; } catch { /* rien */ }
  if (r.status === 404) localStorage.removeItem(MODEL_KEY);
  if (r.status === 429) return Object.assign(new Error('Limite gratuite de la voix Gemini atteinte pour le moment : réessaie plus tard (les cartes déjà lues restent disponibles).'), { quota: true });
  if (r.status === 400 && /API key/i.test(msg)) return new Error('Clé Gemini refusée : vérifie-la dans Réglages.');
  if (r.status === 403) return new Error('Clé Gemini refusée (403).');
  return new Error(`Voix Gemini : erreur ${r.status}${msg ? ` (${msg.slice(0, 120)})` : ''}`);
}

async function digest(s) {
  try {
    const h = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s));
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return `x${(h >>> 0).toString(16)}${s.length}`;
  }
}

export const hasGeminiVoice = () => !!getGeminiKey();

/** Son d'un texte : { rate, pcm } (PCM 16 bits mono), depuis le cache ou Gemini. */
export async function geminiAudio(text, lang = 'fr-FR', signal) {
  const key = getGeminiKey();
  if (!key) throw new Error('Pas de clé Gemini sur cet appareil.');
  const url = `${location.origin}/__epsilon_tts/${await digest(`${lang}|${text}`)}`;
  const cache = typeof caches !== 'undefined' ? await caches.open(CACHE).catch(() => null) : null;
  const hit = cache && (await cache.match(url).catch(() => null));
  if (hit) return { rate: Number(hit.headers.get('x-rate')) || 24000, pcm: await hit.arrayBuffer() };
  const model = await ttsModel(key);
  const how = /^en/.test(lang) ? 'Read aloud in British English, in a clear and calm voice:' : 'Read aloud in French, in a clear and calm voice:';
  const r = await fetch(`${API}/${model}:generateContent`, {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `${how} ${text}` }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } } },
    }),
  });
  if (!r.ok) throw await ttsError(r);
  const j = await r.json();
  const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error('Gemini n’a pas renvoyé de son.');
  const rate = Number(/rate=(\d+)/.exec(part.inlineData.mimeType || '')?.[1]) || 24000;
  const bin = atob(part.inlineData.data), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  cache?.put(url, new Response(bytes, { headers: { 'x-rate': String(rate), 'Content-Type': 'application/octet-stream' } })).catch(() => {});
  return { rate, pcm: bytes.buffer };
}

/** Joue un son PCM dans un AudioContext ; renvoie { done: Promise, stop() }. */
export function playPcm(ctx, { rate, pcm }) {
  const n = pcm.byteLength >> 1, dv = new DataView(pcm);
  const buf = ctx.createBuffer(1, Math.max(1, n), rate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = dv.getInt16(i * 2, true) / 32768;
  const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination);
  let finish;
  const done = new Promise((res) => { finish = res; });
  src.onended = () => finish();
  src.start();
  return { done, stop: () => { try { src.stop(); } catch { /* déjà fini */ } finish(); } };
}
