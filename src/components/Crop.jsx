import { useEffect, useRef, useState } from 'preact/hooks';
import { openPdf, renderSegment } from '../lib/pdf.js';
import { Icon } from './Icon.jsx';

const MAX_SCALE = 1.7; // agrandissement max par rapport au papier (lisible sans être énorme)
const ZOOM_SCALE = 1.9; // en mode zoom : taille confortable, on fait défiler horizontalement

/** Pose les caches d'une carte à trous sur le rendu d'une zone (coordonnées de la page → %). */
function withMasks(canvas, seg, rects, onPeek) {
  if (!rects?.length) return canvas;
  const wrap = document.createElement('div');
  wrap.className = 'crop-seg';
  wrap.style.width = canvas.style.width;
  wrap.appendChild(canvas);
  const w = seg.x1 - seg.x0, h = seg.y1 - seg.y0;
  for (const r of rects) {
    const x0 = Math.max(seg.x0, r.x0), x1 = Math.min(seg.x1, r.x1), y0 = Math.max(seg.y0, r.y0), y1 = Math.min(seg.y1, r.y1);
    if (x1 - x0 < 2 || y1 - y0 < 2) continue;
    const m = document.createElement('span');
    m.className = 'crop-mask';
    m.title = 'Toucher pour jeter un œil';
    Object.assign(m.style, { left: `${((x0 - seg.x0) / w) * 100}%`, top: `${((y0 - seg.y0) / h) * 100}%`, width: `${((x1 - x0) / w) * 100}%`, height: `${((y1 - y0) / h) * 100}%` });
    m.addEventListener('click', (e) => { e.stopPropagation(); m.classList.toggle('peek'); onPeek?.(); });
    wrap.appendChild(m);
  }
  return wrap;
}

/**
 * Affiche une partie d'exercice (une ou plusieurs zones de PDF). Toucher = zoom.
 * `mask` : caches d'une carte à trous ({ s, x0, y0, x1, y1 } en coordonnées de la page), qu'on peut toucher pour jeter un œil.
 */
export function Crop({ part, variant = '', mask = null, onPeek = null }) {
  const box = useRef(null);
  const inner = useRef(null);
  const [state, setState] = useState('loading');
  const [zoom, setZoom] = useState(false);
  const [zoomable, setZoomable] = useState(false);

  useEffect(() => {
    let cancelled = false, lastKey = '', timer = null;
    const el = box.current;
    const draw = async () => {
      const w = Math.floor(el.clientWidth - 12);
      const key = `${Math.round(w / 8)}:${zoom}`;
      if (!w || key === lastKey) return;
      lastKey = key;
      try {
        const pdf = await openPdf(part.docId);
        const canvases = [];
        let small = false;
        for (const [i, seg] of part.segments.entries()) {
          const segW = seg.x1 - seg.x0;
          const fit = Math.min(w, segW * MAX_SCALE);
          if (fit < segW * 1.25) small = true; // texte rendu plus petit que confortable
          const cssW = zoom ? Math.max(fit, segW * ZOOM_SCALE) : fit;
          const cv = await renderSegment(pdf, seg, cssW);
          canvases.push(mask ? withMasks(cv, seg, mask.filter((r) => r.s === i), onPeek) : cv);
        }
        if (cancelled || !inner.current) return;
        inner.current.replaceChildren(...canvases);
        setZoomable(small || zoom);
        setState('ok');
      } catch (e) {
        console.error(e);
        if (!cancelled) setState('error');
      }
    };
    draw();
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(draw, 150); });
    ro.observe(el);
    return () => { cancelled = true; ro.disconnect(); clearTimeout(timer); };
  }, [part, zoom, mask]);

  return (
    <div class={`paper ${variant} ${mask ? 'masked' : ''} ${zoom ? 'zoomed' : ''} ${zoomable && state === 'ok' ? 'can-zoom' : ''}`} ref={box} onClick={() => zoomable && setZoom(!zoom)}>
      {state === 'loading' && <div class="skeleton" />}
      {state === 'error' && <p class="muted small center">Impossible d’afficher ce passage (PDF absent de cet appareil ?)</p>}
      <div class="paper-inner" ref={inner} />
      {zoomable && state === 'ok' && (
        <span class="zoom-hint" aria-label={zoom ? 'Dézoomer' : 'Zoomer'}><Icon name={zoom ? 'close' : 'zoom'} size={15} stroke={2.4} /></span>
      )}
    </div>
  );
}
