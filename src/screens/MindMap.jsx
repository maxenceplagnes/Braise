// Carte mentale d'un chapitre : zoom (molette, pincement), déplacement, branches
// à déplier, et chaque encadré du cours s'ouvre tel qu'il est dans le PDF.
import { useMemo, useRef, useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { buildTree, layout, defaultOpen, allHeads } from '../lib/mindmap.js';
import { cardStatus } from '../lib/srs.js';
import { Icon, Back } from '../components/Icon.jsx';
import { MapCanvas, saveMapPng } from '../components/MapCanvas.jsx';
import { Crop } from '../components/Crop.jsx';
import { Sheet } from '../components/Toasts.jsx';

const ST_COLOR = { mastered: 'var(--st-mastered)', learning: 'var(--st-learning)', due: 'var(--st-due)', new: 'var(--line)' };
const ST_LABEL = { mastered: 'Sue', learning: 'En cours', due: 'À revoir', new: 'Jamais révisée' };

export function MindMap({ chapterKey }) {
  const s = useStore();
  const ch = s.library.chapterMap.get(chapterKey);
  const cards = useMemo(() => (ch ? ch.cards.filter((c) => c.auto) : []), [ch]);
  const tree = useMemo(() => (ch ? buildTree(ch, cards) : null), [ch, cards]);
  const [open, setOpen] = useState(() => (tree ? defaultOpen(tree) : new Set()));
  const [card, setCard] = useState(null);
  const svgRef = useRef(null);
  const lay = useMemo(() => (tree ? layout(tree, open) : null), [tree, open]);

  const toggle = (n) => {
    if (n.kind === 'card') { setCard(n.card); return; }
    if (n.kind !== 'head' || !n.children.length) return;
    setOpen((o) => { const x = new Set(o); if (x.has(n.id)) x.delete(n.id); else x.add(n.id); return x; });
  };

  const exportPng = () => saveMapPng(svgRef.current, lay.box, ch.title || ch.label);

  if (!ch) return <div><Back href="#/library">Bibliothèque</Back><p class="muted">Chapitre introuvable.</p></div>;
  if (!cards.length) {
    return (
      <div class="stack">
        <Back href={`#/chapter/${encodeURIComponent(chapterKey)}`}>{ch.label}</Back>
        <div class="card tint">Pas encore de carte mentale : importe le <b>cours</b> de ce chapitre (Epsilon y repère les parties et les encadrés : définitions, théorèmes, « À retenir »…).</div>
      </div>
    );
  }

  const heads = allHeads(tree);
  const allOpen = heads.every((id) => open.has(id));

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
      <MapCanvas lay={lay} svgRef={svgRef} onTap={toggle} isOpen={(n) => open.has(n.id)} dot={(n) => ST_COLOR[cardStatus(s.cardSrs.get(n.card.id), s.today)]}>
        {Object.entries(ST_LABEL).map(([k, l]) => <span><i style={{ background: ST_COLOR[k] }} />{l}</span>)}
      </MapCanvas>
      {card && (
        <Sheet onClose={() => setCard(null)}>
          <div class="eyebrow">{card.context || ch.label}</div>
          <h2 style={{ marginTop: 4 }}>{card.label}{card.title ? ` · ${card.title}` : ''}</h2>
          <span class={`chip ${cardStatus(s.cardSrs.get(card.id), s.today)}`} style={{ marginBottom: 10 }}>{ST_LABEL[cardStatus(s.cardSrs.get(card.id), s.today)]}</span>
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
