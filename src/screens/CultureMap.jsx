// Culture générale, carte des thèmes : les sujets de colle, et les œuvres reliées à chacun.
// Toucher un sujet l'ouvre ; toucher une œuvre ouvre sa fiche, et le retour ramène à la même branche.
import { useMemo, useRef, useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { MAIN, THEMES, LINKS } from '../data/cultureAll.js';
import { cultureTree, learnedCulture } from '../lib/culture.js';
import { useFull } from '../lib/cultureFull.js';
import { navReplace } from '../lib/nav.js';
import { layout } from '../lib/mindmap.js';
import { MapCanvas, saveMapPng } from '../components/MapCanvas.jsx';
import { Icon } from '../components/Icon.jsx';

const SHOW = [['main', 'Principales'], ['all', 'Toutes'], ['mine', 'Apprises']];
const memo = { open: null, more: new Set(), show: '' }; // la carte reste comme on l'a laissée

// `id` : sujet ouvert ; `from` : œuvre d'où l'on vient
export function CultureMap({ id, from }) {
  const kv = useStore((s) => s.kv);
  const learned = useMemo(() => new Set(learnedCulture(kv).map((x) => x.id)), [kv.culture]);
  const done = MAIN.every((w) => learned.has(w.id));
  const [show, setShow] = useState(memo.show || (done ? 'all' : 'main'));
  const [more, setMore] = useState(memo.more);
  const cur = LINKS.subjects.find((s) => s.id === id);
  const [open, setOpen] = useState(() => {
    const o = new Set(memo.open || (window.innerWidth >= 1100 ? THEMES.map((_, i) => `t:${i + 1}`) : []));
    if (cur) o.add(`t:${cur.th}`);
    return o;
  });
  const [focus, setFocus] = useState(cur ? `s:${cur.id}` : null);
  useFull(); // les fiches sont prêtes quand on touche une œuvre
  const svgRef = useRef(null), phone = window.innerWidth < 700;
  Object.assign(memo, { open, more, show });

  const tree = useMemo(() => cultureTree(THEMES, LINKS, { more, must: show === 'mine' ? null : from, oneSide: phone, max: phone ? 8 : 10, keep: (w) => learned.has(w.id) || (show !== 'mine' && (!w.x || show === 'all')) }), [show, more, learned, from]);
  const opened = useMemo(() => new Set([...open, ...(cur ? [`s:${cur.id}`] : [])]), [open, cur]);
  const lay = useMemo(() => layout(tree, opened), [tree, opened]);

  // un seul sujet ouvert à la fois : l'adresse le retient, le bouton retour aussi
  const go = (s) => { if ((s || undefined) !== cur?.id) navReplace(s ? `#/culture/carte/${s}` : '#/culture/carte'); };
  const jump = (s) => { setOpen((o) => new Set([...o, `t:${s.th}`])); setFocus(`s:${s.id}`); go(s.id); };
  const tap = (n) => {
    if (n.kind === 'work') { location.hash = `#/culture/o/${n.work.id}?de=${n.subject.id}`; return; }
    if (n.kind === 'more') { setMore(new Set([...more, n.subject.id])); return; }
    if (n.subject) { if (cur?.id === n.subject.id) { setFocus(`t:${n.subject.th}`); go(null); } else jump(n.subject); return; }
    if (n.kind !== 'head') return;
    const shut = open.has(n.id);
    setOpen((o) => { const x = new Set(o); if (shut) x.delete(n.id); else x.add(n.id); return x; });
    if (shut && cur && n.id === `t:${cur.th}`) go(null);
    setFocus(shut ? null : n.id);
  };
  const heads = tree.children.map((t) => t.id), allOpen = heads.length > 0 && heads.every((h) => open.has(h));
  const nWorks = cur ? tree.children.flatMap((t) => t.children).find((s) => s.id === `s:${cur.id}`)?.count || 0 : 0;

  return (
    <div class="mm-page cu-map">
      <div class="mm-top">
        <a class="btn icon ghost" href="#/culture" aria-label="Retour à Culture générale"><Icon name="back" /></a>
        <div class="grow" style={{ minWidth: 0 }}>
          <div class="eyebrow">Culture générale</div>
          <h1 class="mm-title">Carte des thèmes</h1>
        </div>
        <button class="btn small outline mm-hide-sm" onClick={() => { setOpen(allOpen ? new Set() : new Set(heads)); setFocus(null); go(null); }}>{allOpen ? 'Tout replier' : 'Tout déplier'}</button>
        <button class="btn icon theme-btn" onClick={() => saveMapPng(svgRef.current, lay.box, cur?.name || 'culture-generale')} aria-label="Enregistrer en image" title="Enregistrer en image"><Icon name="download" size={18} /></button>
      </div>
      <div class="cu-map-bar">
        <select value={cur?.id || ''} aria-label="Aller à un thème" onChange={(e) => { const s = LINKS.subjects.find((x) => x.id === e.target.value); if (s) jump(s); else { setFocus(null); go(null); } }}>
          <option value="">Aller à un thème…</option>
          {THEMES.map(([name], i) => <optgroup label={name}>{LINKS.subjects.filter((s) => s.th === i + 1).map((s) => <option value={s.id}>{s.name}</option>)}</optgroup>)}
        </select>
        <div class="seg small-seg">{SHOW.map(([k, l]) => <button class={show === k ? 'on' : ''} aria-pressed={show === k} onClick={() => setShow(k)}>{l}</button>)}</div>
      </div>
      <p class="cu-ask small">{cur ? <><b>{cur.ask}</b> <span class="muted">{nWorks} œuvre{nWorks > 1 ? 's' : ''}</span></> : <span class="muted">Touche un thème, puis un sujet, pour voir ses œuvres.</span>}</p>
      {tree.children.length ? (
        <MapCanvas lay={lay} svgRef={svgRef} onTap={tap} mark={(n) => !!from && n.work?.id === from} focus={focus} fitKey={`${show}/${more.size}`} isOpen={(n) => opened.has(n.id)} dot={(n) => (learned.has(n.work.id) ? 'var(--mint)' : 'var(--ink-3)')}>
          <span><i style={{ background: 'var(--mint)' }} />Apprise</span><span><i style={{ background: 'var(--ink-3)' }} />À apprendre</span>
        </MapCanvas>
      ) : (
        <div class="card cu-empty"><b>Aucune œuvre apprise pour l’instant</b><p class="small muted">Quand tu auras validé des fiches, tu verras ici les thèmes que tu peux déjà illustrer.</p><button class="btn primary" onClick={() => setShow('main')}>Voir toute la carte</button></div>
      )}
    </div>
  );
}
