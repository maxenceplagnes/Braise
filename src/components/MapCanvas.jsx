// Le plan d'une carte mentale : zoom (molette, pincement, boutons, clavier), déplacement, nœuds et liens.
// Sert à la carte d'un chapitre (screens/MindMap.jsx) et à celle de la culture générale (screens/CultureMap.jsx).
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './Icon.jsx';

const FONT = 'Nunito, system-ui, sans-serif';
const path = (a, b) => {
  const x1 = a.x + (b.side * a.w) / 2, y1 = a.y, x2 = b.x - (b.side * b.w) / 2, y2 = b.y, mx = (x1 + x2) / 2;
  return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
};

/**
 * `lay` : résultat de layout() ; `onTap(nœud)` ; `dot(nœud)` : couleur de la pastille d'une feuille ;
 * `fitKey` : recadre quand il change ; `focus` : id du nœud à montrer avec ses enfants (sinon toute la carte) ; `isOpen(nœud)` ; `mark(nœud)` : à souligner ; `children` : la légende.
 */
export function MapCanvas({ lay, svgRef, onTap, dot, isOpen, mark, focus, fitKey, children }) {
  const [view, setView] = useState({ k: 1, tx: 0, ty: 0 });
  const [glide, setGlide] = useState(false); // déplacement animé, sauf sous le doigt
  const wrapRef = useRef(null);
  const ptrs = useRef(new Map());
  const gesture = useRef(null);
  const moved = useRef(false);

  const fit = (all = false) => {
    const el = wrapRef.current;
    if (!el || !lay) return;
    const W = el.clientWidth, H = el.clientHeight, f = !all && focus && lay.nodes.find((n) => n.id === focus);
    if (f) {
      // une branche ouverte : elle et ses enfants, à une taille lisible
      const g = [f, ...f.kids], x0 = Math.min(...g.map((n) => n.x - n.w / 2)), x1 = Math.max(...g.map((n) => n.x + n.w / 2)), y0 = Math.min(...g.map((n) => n.y - n.h / 2)), y1 = Math.max(...g.map((n) => n.y + n.h / 2));
      const free = H - 76, kids = f.kids.length ? Math.max(...f.kids.map((n) => n.w)) : 0;
      const whole = Math.min((W - 32) / (x1 - x0), free / (y1 - y0));
      if (whole >= 0.85) { const k = Math.min(1.15, whole); setView({ k, tx: W / 2 - ((x0 + x1) / 2) * k, ty: 8 + free / 2 - ((y0 + y1) / 2) * k }); return; }
      // trop grand : on garde la colonne des enfants entière en largeur, en partant du haut si elle dépasse
      const k = Math.min(1, Math.max(0.78, Math.min((W - 24) / Math.min(x1 - x0, kids + 130), free / (y1 - y0)))), wide = (x1 - x0) * k <= W - 24;
      const tx = wide ? W / 2 - ((x0 + x1) / 2) * k : f.side < 0 ? 12 - x0 * k : W - 12 - x1 * k;
      setView({ k, tx, ty: (y1 - y0) * k <= free ? 8 + free / 2 - ((y0 + y1) / 2) * k : 12 - y0 * k });
      return;
    }
    const bw = lay.box.x1 - lay.box.x0, bh = lay.box.y1 - lay.box.y0;
    const k = Math.min(1.25, Math.max(0.2, Math.min(W / bw, (H - 50) / bh)));
    // trop petit pour être lu (téléphone) : on centre sur le milieu à une taille lisible
    if (k < 0.62 && !all) { const k2 = 0.62; setView({ k: k2, tx: W / 2, ty: H / 2 }); return; }
    setView({ k, tx: W / 2 - ((lay.box.x0 + lay.box.x1) / 2) * k, ty: (H - 50) / 2 - ((lay.box.y0 + lay.box.y1) / 2) * k });
  };
  const first = useRef(true);
  useEffect(() => { if (!first.current) setGlide(true); first.current = false; fit(); }, [!!lay, focus, fitKey, lay?.nodes.find((n) => n.id === focus)?.kids.length]);
  useEffect(() => {
    const on = () => fit();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [lay, focus]);
  useEffect(() => { document.body.classList.add('mm-mode'); return () => document.body.classList.remove('mm-mode'); }, []);

  // zoom molette (centré sur le curseur)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      setGlide(false);
      setView((v) => {
        const k = Math.min(3, Math.max(0.15, v.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018))));
        return { k, tx: px - ((px - v.tx) * k) / v.k, ty: py - ((py - v.ty) * k) / v.k };
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [!!lay]);

  // clavier : + / - / 0
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea')) return;
      if (e.key === '+' || e.key === '=') zoomBy(1.2);
      else if (e.key === '-') zoomBy(1 / 1.2);
      else if (e.key === '0') fit(true);
      else if (e.key.startsWith('Arrow')) {
        const d = 60;
        setView((v) => ({ ...v, tx: v.tx + (e.key === 'ArrowLeft' ? d : e.key === 'ArrowRight' ? -d : 0), ty: v.ty + (e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0) }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lay, focus]);

  const zoomBy = (f) => {
    const el = wrapRef.current;
    setGlide(true);
    const W = el.clientWidth / 2, H = el.clientHeight / 2;
    setView((v) => { const k = Math.min(3, Math.max(0.15, v.k * f)); return { k, tx: W - ((W - v.tx) * k) / v.k, ty: H - ((H - v.ty) * k) / v.k }; });
  };

  const onDown = (e) => {
    if (e.target.closest('button, a')) return;
    setGlide(false);
    wrapRef.current.setPointerCapture?.(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current = false;
    const pts = [...ptrs.current.values()];
    gesture.current = pts.length === 1
      ? { type: 'pan', x: e.clientX, y: e.clientY, v: view }
      : { type: 'pinch', d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), cx: (pts[0].x + pts[1].x) / 2, cy: (pts[0].y + pts[1].y) / 2, v: view };
  };
  const onMove = (e) => {
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;
    const r = wrapRef.current.getBoundingClientRect();
    if (g.type === 'pan') {
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) moved.current = true;
      setView({ ...g.v, tx: g.v.tx + dx, ty: g.v.ty + dy });
    } else {
      const pts = [...ptrs.current.values()];
      if (pts.length < 2) return;
      moved.current = true;
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const cx = (pts[0].x + pts[1].x) / 2 - r.left, cy = (pts[0].y + pts[1].y) / 2 - r.top;
      const k = Math.min(3, Math.max(0.15, g.v.k * (d / g.d)));
      const ox = g.cx - r.left, oy = g.cy - r.top;
      setView({ k, tx: cx - ((ox - g.v.tx) * k) / g.v.k, ty: cy - ((oy - g.v.ty) * k) / g.v.k });
    }
  };
  const onUp = (e) => {
    const wasTap = e.type === 'pointerup' && ptrs.current.size === 1 && !moved.current;
    ptrs.current.delete(e.pointerId);
    // la capture du pointeur détourne le « click » : on retrouve le nœud touché nous-mêmes
    if (wasTap) {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-node]');
      const n = el && lay.nodes.find((x) => x.id === el.dataset.node);
      if (n) onTap(n);
    }
    const pts = [...ptrs.current.values()];
    gesture.current = pts.length === 1 ? { type: 'pan', x: pts[0].x, y: pts[0].y, v: view } : null;
  };

  return (
    <div class="mm-canvas" ref={wrapRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <svg ref={svgRef} width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <g class={`mm-view ${glide ? 'glide' : ''}`} transform={`translate(${view.tx},${view.ty}) scale(${view.k})`}>
          {lay.links.map(({ from, to }) => { const leaf = !['head', 'root'].includes(to.kind); return <path key={`l:${to.id}`} d={path(from, to)} fill="none" stroke={to.color} stroke-width={to.depth === 1 ? 3.2 : leaf ? 1.6 : 2.2} stroke-opacity={leaf ? 0.55 : 0.85} />; })}
          {lay.nodes.map((n) => <Node key={n.id} n={n} dot={dot} on={mark?.(n)} closed={n.kind === 'head' && n.children.length > 0 && !isOpen(n)} onTap={onTap} />)}
        </g>
      </svg>
      <div class="mm-zoom">
        <button onClick={() => zoomBy(1.25)} aria-label="Zoomer">+</button>
        <button onClick={() => zoomBy(0.8)} aria-label="Dézoomer">−</button>
        <button onClick={() => { setGlide(true); fit(true); }} aria-label="Tout voir"><Icon name="zoom" size={16} /></button>
      </div>
      <div class="mm-legend tiny">{children}</div>
    </div>
  );
}

function Node({ n, dot, on, closed, onTap }) {
  const x = n.x - n.w / 2, y = n.y - n.h / 2, leaf = !['head', 'root'].includes(n.kind), live = n.kind !== 'root' && (leaf || n.children.length > 0);
  const fill = n.kind === 'root' ? '#1d2b4f' : n.depth === 1 ? n.color : 'var(--surface)';
  const ink = n.kind === 'root' || n.depth === 1 ? '#fff' : 'var(--ink)';
  const c = n.kind === 'card' || n.kind === 'work' ? dot(n) : null, pad = n.kind === 'card' ? 4 : n.kind === 'work' ? 12 : 0;
  const line = (i) => y + n.st.padY + n.st.line * (i + 0.72);
  return (
    <g class={`mm-node ${n.kind}`} data-node={n.id} style={{ cursor: live ? 'pointer' : 'default' }}
      {...(live && { tabindex: 0, role: n.kind === 'work' ? 'link' : 'button', 'aria-label': [n.label, ...(n.subs || [])].join(', '), 'aria-expanded': n.kind === 'head' ? !closed : undefined, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(n); } } })}>
      <rect x={x} y={y} width={n.w} height={n.h} rx={leaf ? 9 : n.h / 2 > 18 ? 16 : n.h / 2} fill={fill}
        stroke={n.depth >= 2 ? n.color : 'none'} stroke-width={on ? 2.6 : leaf ? 1.2 : 1.6} stroke-opacity={leaf && !on ? 0.45 : 0.9} stroke-dasharray={n.kind === 'more' ? '5 4' : undefined} />
      {c && <circle cx={x + (n.kind === 'work' ? 13 : 9)} cy={y + n.st.padY + n.st.line / 2} r={n.kind === 'work' ? 4 : 3.4} fill={c} />}
      {n.lines.map((l, i) => <text x={x + n.st.padX + (i === 0 ? n.reserve : 0) + pad} y={line(i)} font-family={FONT} font-size={n.st.size} font-weight={n.kind === 'card' ? 600 : 800} fill={ink}>{l}</text>)}
      {(n.subs || []).map((l, i) => <text x={x + n.st.padX + pad} y={line(n.lines.length - 1) + 14.5 * (i + 1)} font-family={FONT} font-size="11.5" font-weight="600" fill="var(--ink-2)">{l}</text>)}
      {n.kind === 'card' && <text x={x + n.st.padX + 4} y={line(0)} font-family={FONT} font-size={n.st.size} font-weight="800" fill={n.color}>{n.tag}</text>}
      {closed && (
        <g>
          <rect x={x + n.w - 32} y={n.y - 10} width="24" height="20" rx="10" fill={n.depth === 1 ? 'rgba(255,255,255,.25)' : n.color} fill-opacity={n.depth === 1 ? 1 : 0.15} />
          <text x={x + n.w - 20} y={n.y + 4.5} text-anchor="middle" font-family={FONT} font-size="11.5" font-weight="900" fill={n.depth === 1 ? '#fff' : 'var(--ink)'}>{n.count || '+'}</text>
        </g>
      )}
    </g>
  );
}

/** Enregistre la carte en image. */
export async function saveMapPng(node, box, name) {
  const svg = node.cloneNode(true);
  const W = box.x1 - box.x0, H = box.y1 - box.y0;
  svg.setAttribute('viewBox', `${box.x0} ${box.y0} ${W} ${H}`);
  svg.setAttribute('width', W * 2); svg.setAttribute('height', H * 2);
  svg.querySelector('g.mm-view').removeAttribute('transform');
  const dark = document.documentElement.dataset.theme === 'dark';
  // les couleurs viennent de variables CSS : on les fige pour l'image
  const cs = getComputedStyle(document.documentElement);
  let txt = new XMLSerializer().serializeToString(svg).replace(/var\((--[\w-]+)\)/g, (_, v) => cs.getPropertyValue(v).trim() || '#888');
  txt = txt.replace('<svg', `<svg style="background:${dark ? '#0d1530' : '#faf7f2'}"`);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(txt);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = W * 2; c.height = H * 2;
  const g = c.getContext('2d');
  g.fillStyle = dark ? '#0d1530' : '#faf7f2';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `carte-mentale-${name.replace(/[^\wÀ-ÿ]+/g, '-').toLowerCase()}.png`;
  a.click();
}
