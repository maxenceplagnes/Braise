// Impression A4 : on rend un document dédié dans #print-root, seul visible à
// l'impression (voir @media print dans styles.css), puis on ouvre la boîte
// d'impression du navigateur (où l'on peut aussi « Enregistrer en PDF »).
import { render } from 'preact';
import { openPdf, renderSegment } from './pdf.js';

let cleanup = null;

/** `content` : un élément JSX, ou une fonction (éventuellement async) qui le rend. */
export async function printNode(content, title) {
  cleanup?.();
  let root = document.getElementById('print-root');
  if (!root) { root = document.createElement('div'); root.id = 'print-root'; document.body.appendChild(root); }
  const vnode = typeof content === 'function' ? await content() : content;
  render(vnode, root);
  const old = document.title;
  if (title) document.title = title;
  document.body.classList.add('printing');
  cleanup = () => {
    document.body.classList.remove('printing');
    render(null, root);
    document.title = old;
    window.removeEventListener('afterprint', cleanup);
    cleanup = null;
  };
  window.addEventListener('afterprint', cleanup);
  await document.fonts?.ready;
  await Promise.all([...root.querySelectorAll('img')].map((img) => (img.complete ? 0 : new Promise((r) => { img.onload = img.onerror = r; }))));
  await new Promise((r) => setTimeout(r, 80));
  window.print();
}

/** Une partie d'exercice (zones de PDF) en images, pour l'impression. */
export async function partImages(part, cssWidth = 680) {
  if (!part?.segments?.length) return [];
  try {
    const pdf = await openPdf(part.docId);
    const out = [];
    for (const seg of part.segments) {
      const w = Math.min(cssWidth, (seg.x1 - seg.x0) * 1.35);
      const c = await renderSegment(pdf, seg, w);
      out.push({ src: c.toDataURL('image/png'), w });
    }
    return out;
  } catch (e) {
    console.warn('impression', e);
    return [];
  }
}

export const PrintImgs = ({ imgs }) => imgs.map((i) => <img class="pr-img" src={i.src} style={{ width: `${i.w}px` }} alt="" />);
