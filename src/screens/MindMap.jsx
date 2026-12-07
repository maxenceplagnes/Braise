// Carte mentale d'un chapitre : zoom (molette, pincement), déplacement, branches
// à déplier, et chaque encadré du cours s'ouvre tel qu'il est dans le PDF.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { buildTree, layout, defaultOpen, allHeads } from '../lib/mindmap.js';
import { statusOf } from '../lib/srs.js';
import { Icon } from '../components/Icon.jsx';
import { Crop } from '../components/Crop.jsx';
import { Sheet } from '../components/Toasts.jsx';

const ST_COLOR = { mastered: 'var(--st-mastered)', learning: 'var(--st-learning)', due: 'var(--st-due)', new: 'var(--line)' };
const ST_LABEL = { mastered: 'Maîtrisée', learning: 'En cours', due: 'À revoir', new: 'Jamais révisée' };
/** Matières qui ont une carte mentale (cours avec encadrés). */
export const hasMindMap = (ch) => ch && ch.subjectId !== 'anglais' && ch.cards.some((c) => c.auto);

export function MindMap({ chapterKey }) {
  const s = useStore();
  const ch = s.library.chapterMap.get(chapterKey);
  const cards = useMemo(() => (ch ? ch.cards.filter((c) => c.auto) : []), [ch]);
  const tree = useMemo(() => (ch ? buildTree(ch, cards) : null), [ch, cards]);
  const [open, setOpen] = useState(() => (tree ? defaultOpen(tree) : new Set()));
  const [view, setView] = useState({ k: 1, tx: 0, ty: 0 });
  const [card, setCard] = useState(null);
  const wrapRef = useRef(null);
  const svgRef = useRef(null);
  const ptrs = useRef(new Map());
  const gesture = useRef(null);
  const moved = useRef(false);
  const lay = useMemo(() => (tree ? layout(tree, open) : null), [tree, open]);

  const fit = (all = false) => {
    const el = wrapRef.current;
    if (!el || !lay) return;
    const W = el.clientWidth, H = el.clientHeight;
    const bw = lay.box.x1 - lay.box.x0, bh = lay.box.y1 - lay.box.y0;
    const k = Math.min(1.25, Math.max(0.2, Math.min(W / bw, H / bh)));
    // trop petit pour être lu (téléphone) : on centre sur le chapitre à une taille lisible
    if (k < 0.62 && !all) { const k2 = 0.62; setView({ k: k2, tx: W / 2, ty: H / 2 }); return; }
    setView({ k, tx: W / 2 - ((lay.box.x0 + lay.box.x1) / 2) * k, ty: H / 2 - ((lay.box.y0 + lay.box.y1) / 2) * k });
  };
  useEffect(() => { fit(); }, [!!lay]);
  useEffect(() => {
    const on = () => fit();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [lay]);
  useEffect(() => { document.body.classList.add('mm-mode'); return () => document.body.classList.remove('mm-mode'); }, []);

  // zoom molette (centré sur le curseur)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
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
  }, [lay]);

  const zoomBy = (f) => {
    const el = wrapRef.current;
    const W = el.clientWidth / 2, H = el.clientHeight / 2;
    setView((v) => { const k = Math.min(3, Math.max(0.15, v.k * f)); return { k, tx: W - ((W - v.tx) * k) / v.k, ty: H - ((H - v.ty) * k) / v.k }; });
  };

  const onDown = (e) => {
    if (e.target.closest('button, a')) return;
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
      if (n) toggle(n);
    }
    const pts = [...ptrs.current.values()];
    gesture.current = pts.length === 1 ? { type: 'pan', x: pts[0].x, y: pts[0].y, v: view } : null;
  };

  const toggle = (n) => {
    if (moved.current) return;
    if (n.kind === 'card') { setCard(n.card); return; }
    if (n.kind !== 'head' || !n.children.length) return;
    setOpen((o) => { const x = new Set(o); if (x.has(n.id)) x.delete(n.id); else x.add(n.id); return x; });
  };

  const exportPng = async () => {
    const svg = svgRef.current.cloneNode(true);
    const { box } = lay;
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
    a.download = `carte-mentale-${(ch.title || ch.label).replace(/[^\wÀ-ÿ]+/g, '-').toLowerCase()}.png`;
    a.click();
  };

  if (!ch) return <div><a class="btn ghost" href="#/library"><Icon name="back" /> Bibliothèque</a><p class="muted">Chapitre introuvable.</p></div>;
  if (!cards.length) {
    return (
      <div class="stack">
        <a class="btn ghost small" href={`#/chapter/${encodeURIComponent(chapterKey)}`} style={{ marginLeft: -10, alignSelf: 'flex-start' }}><Icon name="back" size={18} /> {ch.label}</a>
        <div class="card tint">Pas encore de carte mentale : importe le <b>cours</b> de ce chapitre (Epsilon y repère les parties et les encadrés : définitions, théorèmes, « À retenir »…).</div>
      </div>
    );
  }

  const heads = allHeads(tree);
  const allOpen = heads.every((id) => open.has(id));
  const path = (a, b) => {
    const x1 = a.x + (b.side * a.w) / 2, y1 = a.y, x2 = b.x - (b.side * b.w) / 2, y2 = b.y;
    const mx = (x1 + x2) / 2;
    return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
  };

  return (
    <div class="mm-page">
      <div class="mm-top">
        <a class="btn icon ghost" href={`#/chapter/${encodeURIComponent(chapterKey)}`} aria-label="Retour"><Icon name="back" /></a>
        <div class="grow" style={{ minWidth: 0 }}>
          <div class="eyebrow">{ch.label} · carte mentale</div>
          <div class="mm-title">{ch.title || ch.label}</div>
        </div>
        <button class="btn small outline mm-hide-sm" onClick={() => setOpen(allOpen ? new Set() : new Set(heads))}>{allOpen ? 'Tout replier' : 'Tout déplier'}</button>
        <button class="btn icon theme-btn" onClick={exportPng} aria-label="Enregistrer en image" title="Enregistrer en image"><Icon name="download" size={18} /></button>
      </div>
      <div class="mm-canvas" ref={wrapRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <svg ref={svgRef} width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <g class="mm-view" transform={`translate(${view.tx},${view.ty}) scale(${view.k})`}>
            {lay.links.map(({ from, to }) => <path d={path(from, to)} fill="none" stroke={to.color} stroke-width={to.depth === 1 ? 3.2 : to.kind === 'card' ? 1.6 : 2.2} stroke-opacity={to.kind === 'card' ? 0.55 : 0.85} />)}
            {lay.nodes.map((n) => {
              const x = n.x - n.w / 2, y = n.y - n.h / 2;
              const st = n.kind === 'card' ? statusOf(s.cardSrs.get(n.card.id), s.today) : null;
              const closed = n.kind === 'head' && n.children.length && !open.has(n.id);
              const fill = n.kind === 'root' ? '#1d2b4f' : n.depth === 1 ? n.color : 'var(--surface)';
              const ink = n.kind === 'root' || n.depth === 1 ? '#fff' : 'var(--ink)';
              return (
                <g class={`mm-node ${n.kind}`} data-node={n.id} style={{ cursor: n.kind === 'card' || (n.kind === 'head' && n.children.length) ? 'pointer' : 'default' }}>
                  <rect x={x} y={y} width={n.w} height={n.h} rx={n.kind === 'card' ? 9 : n.h / 2 > 18 ? 16 : n.h / 2} fill={fill}
                    stroke={n.depth >= 2 ? n.color : 'none'} stroke-width={n.kind === 'card' ? 1.2 : 1.6} stroke-opacity={n.kind === 'card' ? 0.45 : 0.9} />
                  {n.kind === 'card' && <circle cx={x + 9} cy={y + n.st.padY + n.st.line / 2} r="3.4" fill={ST_COLOR[st]} />}
                  {n.lines.map((l, i) => (
                    <text x={x + n.st.padX + (i === 0 ? n.reserve : 0) + (n.kind === 'card' ? 4 : 0)} y={y + n.st.padY + n.st.line * (i + 0.72)} font-family="Nunito, system-ui, sans-serif"
                      font-size={n.st.size} font-weight={n.kind === 'card' ? 600 : 800} fill={ink}>{l}</text>
                  ))}
                  {n.kind === 'card' && <text x={x + n.st.padX + 4} y={y + n.st.padY + n.st.line * 0.72} font-family="Nunito, system-ui, sans-serif" font-size={n.st.size} font-weight="800" fill={n.color}>{n.tag}</text>}
                  {closed && (
                    <g>
                      <rect x={x + n.w - 32} y={n.y - 10} width="24" height="20" rx="10" fill={n.depth === 1 ? 'rgba(255,255,255,.25)' : n.color} fill-opacity={n.depth === 1 ? 1 : 0.15} />
                      <text x={x + n.w - 20} y={n.y + 4.5} text-anchor="middle" font-family="Nunito, system-ui, sans-serif" font-size="11.5" font-weight="900" fill={n.depth === 1 ? '#fff' : n.color}>{n.count || '+'}</text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
        <div class="mm-zoom">
          <button onClick={() => zoomBy(1.25)} aria-label="Zoomer">+</button>
          <button onClick={() => zoomBy(0.8)} aria-label="Dézoomer">−</button>
          <button onClick={() => fit(true)} aria-label="Tout voir"><Icon name="zoom" size={16} /></button>
        </div>
        <div class="mm-legend tiny">
          {Object.entries(ST_LABEL).map(([k, l]) => <span><i style={{ background: ST_COLOR[k] }} />{l}</span>)}
        </div>
      </div>
      {card && (
        <Sheet onClose={() => setCard(null)}>
          <div class="eyebrow">{card.context || ch.label}</div>
          <h2 style={{ marginTop: 4 }}>{card.label}{card.title ? ` · ${card.title}` : ''}</h2>
          <span class={`chip ${statusOf(s.cardSrs.get(card.id), s.today)}`} style={{ marginBottom: 10 }}>{ST_LABEL[statusOf(s.cardSrs.get(card.id), s.today)]}</span>
          <Crop part={card.part} />
          <div class="row" style={{ gap: 8, marginTop: 14 }}>
            <a class="btn outline grow" href={`#/deck/${ch.subjectId}`}><Icon name="cards" size={16} /> Réviser les cartes</a>
            <button class="btn primary grow" onClick={() => setCard(null)}>Fermer</button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
