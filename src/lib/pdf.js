// Ouverture et rendu des PDF avec pdf.js (entièrement local).
// pdf.js (≈ 500 Ko) n'est chargé qu'au premier PDF ouvert : l'appli démarre plus vite.
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { db } from './db.js';

let libP = null;
function pdfLib() {
  libP ||= import('pdfjs-dist/legacy/build/pdf.mjs').then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    return pdfjs;
  }).catch((e) => { libP = null; throw e; }); // réessayer plus tard (réseau coupé pendant une mise à jour…)
  return libP;
}
/** Codes des opérations de dessin de pdf.js (repérage des encadrés). */
export const pdfOps = () => pdfLib().then((p) => p.OPS);

const cache = new Map();

export async function loadPdfFromBuffer(buffer) {
  const pdfjs = await pdfLib();
  // pdf.js « consomme » le buffer : on lui donne une copie
  // fontExtraProperties : noms des polices, pour repérer le gras (mots définis)
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer.slice(0)), isEvalSupported: false, fontExtraProperties: true });
  const pdf = await task.promise;
  pdf.close = () => task.destroy();
  return pdf;
}

export function openPdf(docId) {
  if (!cache.has(docId)) {
    cache.set(docId, db.get('blobs', docId).then((buf) => {
      if (!buf) throw new Error('PDF introuvable sur cet appareil');
      return loadPdfFromBuffer(buf);
    }).catch((e) => { cache.delete(docId); throw e; })); // pas d'échec gardé en cache : le PDF peut arriver plus tard
  }
  return cache.get(docId);
}

export function forgetPdf(docId) {
  cache.get(docId)?.then((d) => d.close()).catch(() => {});
  cache.delete(docId);
}

/** Dessine la zone `seg` (points PDF) dans un canvas de largeur CSS `cssWidth`. */
export async function renderSegment(pdf, seg, cssWidth, canvas = document.createElement('canvas')) {
  const page = await pdf.getPage(seg.page);
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const w = seg.x1 - seg.x0, h = seg.y1 - seg.y0;
  const scale = (cssWidth * dpr) / w;
  const viewport = page.getViewport({ scale, offsetX: -seg.x0 * scale, offsetY: -seg.y0 * scale });
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${(cssWidth * h) / w}px`;
  await page.render({ canvas, viewport }).promise;
  return canvas;
}

/** Rend une page entière (lecteur de cours). */
export async function renderPage(pdf, num, cssWidth, canvas = document.createElement('canvas')) {
  const page = await pdf.getPage(num);
  const base = page.getViewport({ scale: 1 });
  return renderSegment(pdf, { page: num, x0: 0, y0: 0, x1: base.width, y1: base.height }, cssWidth, canvas);
}

/**
 * Fabrique la fonction de rognage utilisée par le parseur : on rend chaque page
 * une fois, puis on resserre chaque zone sur l'encre réellement présente.
 */
export function makeTrimmer(pdf) {
  const S = 1.5;
  return async (pageNum, segs) => {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: S });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport }).promise;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const { data, width } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (const s of segs) {
      const xa = Math.max(0, Math.floor(s.x0 * S)), xb = Math.min(width, Math.ceil(s.x1 * S));
      const ya = Math.max(0, Math.floor(s.y0 * S)), yb = Math.min(canvas.height, Math.ceil(s.y1 * S));
      let first = -1, last = -1;
      for (let y = ya; y < yb; y++) {
        let ink = false;
        for (let x = xa; x < xb; x += 1) {
          const i = (y * width + x) * 4;
          if (data[i] < 225 || data[i + 1] < 225 || data[i + 2] < 225) { ink = true; break; }
        }
        if (ink) { if (first < 0) first = y; last = y; }
      }
      if (first < 0 || last - first < 3) { s.empty = true; continue; }
      // étendue horizontale de l'encre
      let xmin = xb, xmax = xa;
      for (let y = first; y <= last; y++) {
        const row = y * width;
        for (let x = xa; x < xmin; x++) {
          const i = (row + x) * 4;
          if (data[i] < 225 || data[i + 1] < 225 || data[i + 2] < 225) { xmin = x; break; }
        }
        for (let x = xb - 1; x > xmax; x--) {
          const i = (row + x) * 4;
          if (data[i] < 225 || data[i + 1] < 225 || data[i + 2] < 225) { xmax = x; break; }
        }
      }
      s.ix0 = xmin / S;
      s.ix1 = xmax / S;
      const pad = 5;
      s.y0 = Math.max(s.y0, first / S - pad);
      s.y1 = Math.min(s.y1, last / S + pad);
    }
    canvas.width = canvas.height = 0;
  };
}
