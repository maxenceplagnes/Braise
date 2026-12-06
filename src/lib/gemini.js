// « Résoudre avec Gemini » : pour un exercice dont on n'a pas (encore) le corrigé.
// Trois chemins, au choix de l'élève :
//  1. ouvrir l'app Gemini (téléphone) en lui partageant l'énoncé en image ;
//  2. ouvrir gemini.google.com (ordinateur), l'énoncé est copié, on le colle ;
//  3. afficher la réponse dans Braise, avec SA clé Gemini gratuite (Google AI
//     Studio). La clé reste sur l'appareil (jamais synchronisée) ; l'énoncé est
//     alors envoyé directement à Google, sans passer par un autre serveur.
import { openPdf, renderSegment } from './pdf.js';
import { db } from './db.js';

const KEY = 'braise-gemini-key';
const API = 'https://generativelanguage.googleapis.com/v1beta';
export const GEMINI_WEB = 'https://gemini.google.com/app';
export const AI_STUDIO_KEYS = 'https://aistudio.google.com/app/apikey';

export const getGeminiKey = () => localStorage.getItem(KEY) || '';
export function setGeminiKey(k) {
  if (k) localStorage.setItem(KEY, k.trim()); else localStorage.removeItem(KEY);
  localStorage.removeItem('braise-gemini-model');
}

export const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));

const SUBJECT_NAME = { maths: 'mathématiques', physique: 'physique-chimie', si: 'sciences de l’ingénieur' };

/** Consigne envoyée avec l'énoncé. */
export function geminiPrompt(ex, ch) {
  const subj = SUBJECT_NAME[ch?.subjectId] || 'sciences';
  const where = [ch?.title || ch?.label, ex?.num ? `exercice ${ex.num}` : ''].filter(Boolean).join(', ');
  return [
    `Je suis en classe prépa MPSI (1re année). Voici l'énoncé d'un exercice de ${subj}${where ? ` (${where})` : ''}, en image.`,
    'Rédige une correction complète, comme un professeur de prépa :',
    '- commence par l’idée clé en une phrase ;',
    '- puis la résolution question par question, avec toutes les étapes de calcul justifiées ;',
    '- encadre ou mets en gras les résultats ;',
    '- termine par les erreurs classiques à éviter.',
    'Reste au programme de MPSI. Écris les formules en LaTeX entre $…$ (ou $$…$$ pour les formules centrées). Réponds en français.',
  ].join('\n');
}

/** Rend l'énoncé (une ou plusieurs zones de PDF) en une seule image PNG. */
export async function partToPng(part, width = 1100) {
  const pdf = await openPdf(part.docId);
  const canvases = [];
  for (const seg of part.segments) canvases.push(await renderSegment(pdf, seg, width / Math.min(3, window.devicePixelRatio || 1)));
  const W = Math.max(...canvases.map((c) => c.width));
  const gap = 16, pad = 24;
  const H = canvases.reduce((a, c) => a + c.height, 0) + gap * (canvases.length - 1) + pad * 2;
  const out = document.createElement('canvas');
  out.width = W + pad * 2; out.height = H;
  const g = out.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height);
  let y = pad;
  for (const c of canvases) { g.drawImage(c, pad, y); y += c.height + gap; }
  return new Promise((res) => out.toBlob(res, 'image/png'));
}

/**
 * Téléphone : envoie l'énoncé (image) et la consigne à une autre appli (Gemini).
 * Renvoie 'shared', 'cancelled', 'blocked' (l'appui est trop ancien : il faut
 * appuyer de nouveau) ou false si le partage est impossible.
 */
export async function shareToGemini(png, prompt) {
  const file = new File([png], 'exercice.png', { type: 'image/png' });
  if (!navigator.canShare?.({ files: [file] })) return false;
  try {
    await navigator.share({ files: [file], text: prompt });
    return 'shared';
  } catch (e) {
    if (e.name === 'AbortError') return 'cancelled'; // l'élève a fermé la liste
    if (e.name === 'NotAllowedError') return 'blocked';
    return false;
  }
}

/** Copie l'image (et la consigne en texte) dans le presse-papiers. */
export async function copyImage(png, prompt) {
  try {
    const item = { 'image/png': png };
    if (prompt) item['text/plain'] = new Blob([prompt], { type: 'text/plain' });
    await navigator.clipboard.write([new ClipboardItem(item)]);
    return true;
  } catch {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]); return true; } catch { return false; }
  }
}
export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { return false; }
}

// ------------------------------------------------------------------
// Réponse dans Braise (API Gemini, clé de l'élève)

/** Choisit un modèle « Flash » disponible pour cette clé (la liste change avec le temps). */
async function pickModel(key) {
  const cached = localStorage.getItem('braise-gemini-model');
  if (cached) return cached;
  const r = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } });
  if (!r.ok) throw await apiError(r);
  const { models = [] } = await r.json();
  const ok = models.filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')
    && /gemini/i.test(m.name) && !/(image|tts|audio|live|embedding|thinking-exp|robotics|computer|nano)/i.test(m.name));
  const ver = (n) => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
  const score = (m) => {
    const n = m.name;
    let s = ver(n) * 10;
    if (/flash/.test(n)) s += 50; // rapide et dans l'offre gratuite
    if (/lite/.test(n)) s -= 8;
    if (/pro/.test(n)) s -= 30; // souvent payant
    if (/preview|exp/.test(n)) s -= 4;
    if (/latest/.test(n)) s += 2;
    return s;
  };
  ok.sort((a, b) => score(b) - score(a));
  const name = ok[0]?.name;
  if (!name) throw new Error('Aucun modèle Gemini disponible pour cette clé.');
  localStorage.setItem('braise-gemini-model', name);
  return name;
}

async function apiError(r) {
  let msg = '';
  try { msg = (await r.json()).error?.message || ''; } catch { /* rien */ }
  if (r.status === 400 && /API key/i.test(msg)) return new Error('Clé Gemini refusée : vérifie-la dans Réglages.');
  if (r.status === 403) return new Error('Clé Gemini refusée (403) : vérifie-la ou crée-en une nouvelle sur Google AI Studio.');
  if (r.status === 429) return new Error('Limite gratuite atteinte pour le moment : réessaie dans une minute (ou demain).');
  if (r.status === 404) { localStorage.removeItem('braise-gemini-model'); return new Error('Modèle indisponible, réessaie.'); }
  return new Error(`Gemini a répondu ${r.status}${msg ? ` : ${msg}` : ''}`);
}

const b64 = (blob) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });

/** Envoie l'énoncé à Gemini ; `onText` reçoit le texte au fil de l'eau. */
export async function askGemini({ png, prompt, onText, signal }) {
  const key = getGeminiKey();
  if (!key) throw new Error('Pas de clé Gemini.');
  const model = await pickModel(key);
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }, { inline_data: { mime_type: 'image/png', data: await b64(png) } }] }],
    generationConfig: { temperature: 0.3 },
  };
  const r = await fetch(`${API}/${model}:streamGenerateContent?alt=sse`, {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw await apiError(r);
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '', text = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      try {
        const j = JSON.parse(line.slice(5));
        const parts = j.candidates?.[0]?.content?.parts || [];
        const add = parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
        if (add) { text += add; onText?.(text); }
        if (j.promptFeedback?.blockReason) throw new Error('Gemini a refusé de répondre à cet énoncé.');
      } catch (e) { if (e.message.startsWith('Gemini')) throw e; }
    }
  }
  if (!text) throw new Error('Gemini n’a rien renvoyé.');
  return { text, model: model.replace(/^models\//, '') };
}

// Réponses gardées sur l'appareil (pas besoin de redemander)
export const savedAnswer = (exId) => db.get('kv', `gemini:${exId}`);
export const saveAnswer = (exId, a) => db.put('kv', { ...a, ts: Date.now() }, `gemini:${exId}`);
export const deleteAnswer = (exId) => db.del('kv', `gemini:${exId}`);
