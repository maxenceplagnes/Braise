import { useEffect, useRef, useState } from 'preact/hooks';
import { openPdf, renderSegment } from '../lib/pdf.js';
import { Icon } from './Icon.jsx';

const MAX_SCALE = 1.7; // agrandissement max par rapport au papier (lisible sans être énorme)
const ZOOM_SCALE = 1.9; // en mode zoom : taille confortable, on fait défiler horizontalement

/** Affiche une partie d'exercice (une ou plusieurs zones de PDF). Toucher = zoom. */
export function Crop({ part, variant = '' }) {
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
        for (const seg of part.segments) {
          const segW = seg.x1 - seg.x0;
          const fit = Math.min(w, segW * MAX_SCALE);
          if (fit < segW * 1.25) small = true; // texte rendu plus petit que confortable
          const cssW = zoom ? Math.max(fit, segW * ZOOM_SCALE) : fit;
          canvases.push(await renderSegment(pdf, seg, cssW));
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
  }, [part, zoom]);

  return (
    <div class={`paper ${variant} ${zoom ? 'zoomed' : ''} ${zoomable && state === 'ok' ? 'can-zoom' : ''}`} ref={box} onClick={() => zoomable && setZoom(!zoom)}>
      {state === 'loading' && <div class="skeleton" />}
      {state === 'error' && <p class="muted small center">Impossible d’afficher ce passage (PDF absent de cet appareil ?)</p>}
      <div class="paper-inner" ref={inner} />
      {zoomable && state === 'ok' && (
        <span class="zoom-hint" aria-label={zoom ? 'Dézoomer' : 'Zoomer'}><Icon name={zoom ? 'close' : 'zoom'} size={15} stroke={2.4} /></span>
      )}
    </div>
  );
}
