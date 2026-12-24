// Méthodes « déclic » reliées aux exercices : sur un exercice, les réflexes du
// chapitre (banque intégrée) et les déclics que l'élève a notés lui-même ; chaque
// déclic peut entrer dans sa révision espacée.
import { useEffect, useState } from 'preact/hooks';
import { useStore, saveDeclic, toast } from '../lib/store.js';
import { REF_TOPICS, normRef } from '../lib/refCards.js';
import { METHODES } from '../data/methodes.js';
import { mathToHtml } from './MathText.jsx';

/** Texte avec formules, en ligne (MathText est un bloc). */
export const Tx = ({ text }) => <span class="math-inline" dangerouslySetInnerHTML={{ __html: mathToHtml(text) }} />;
import { Sheet } from './Toasts.jsx';
import { Icon, Glyph } from './Icon.jsx';

export const declicBase = (subjectId) => (subjectId === 'maths' ? 'maths' : subjectId === 'physique' || subjectId === 'chimie' ? 'physique' : null);

/** Groupes de méthodes (thèmes) qui correspondent au titre d'un chapitre. */
export function methodTopicsFor(subjectId, title) {
  const base = declicBase(subjectId);
  if (!base || !title) return [];
  const t = ` ${normRef(title)} `;
  const ids = new Set(REF_TOPICS[base].filter((tp) => (tp.kw || []).some((k) => t.includes(normRef(k)))).map((tp) => tp.id));
  return METHODES[base].filter((g) => ids.has(g.topic)).map((g) => ({ ...g, subject: base }));
}

/** Déclic suivi en révision ? (méthode de la banque, par son id) */
export const followed = (kv, refId) => (kv.declics || []).find((d) => !d.deleted && d.ref === refId);

export function MethodCard({ m, open: open0 = false, compact = false }) {
  const kv = useStore((s) => s.kv);
  const [open, setOpen] = useState(open0);
  useEffect(() => setOpen(open0), [open0]);
  const f = followed(kv, m.id);
  return (
    <div class={`dc-card ${open ? 'open' : ''}`}>
      <button class="dc-q as-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span class="dc-when">Quand…</span>
        <span class="grow small"><Tx text={m.quand} /></span>
        <Icon name="chevron" size={15} />
      </button>
      {open && (
        <div class="dc-a rise">
          <div class="small"><b><Glyph e="💡" /> <Tx text={m.declic} /></b></div>
          {m.detail && <div class="small muted" style={{ marginTop: 6 }}><Tx text={m.detail} /></div>}
          {!compact && (
            <div class="row" style={{ marginTop: 8, gap: 8 }}>
              {f ? <span class="tiny faint">✓ dans tes révisions</span> : <button class="btn ghost small" onClick={() => { saveDeclic({ ref: m.id, subject: m.subject }); toast({ icon: '💡', title: 'Déclic ajouté à tes révisions', duration: 1800 }); }}><Icon name="plus" size={14} /> À réviser</button>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Formulaire : noter le déclic d'un exercice (« quand je vois… → je pense à… »). */
export function DeclicForm({ ex, onDone }) {
  const [quand, setQuand] = useState('');
  const [declic, setDeclic] = useState('');
  const save = () => {
    saveDeclic({ subject: declicBase(ex.subjectId) || ex.subjectId, chapterKey: ex.chapterKey, exId: ex.id, quand, declic });
    toast({ icon: '💡', title: 'Déclic noté', text: 'Il revient dans tes révisions de méthodes.', duration: 2200 });
    onDone?.();
  };
  return (
    <div class="dc-form">
      <label class="field"><span>Quand je vois…</span><textarea rows="2" maxLength={300} value={quand} onInput={(e) => setQuand(e.target.value)} placeholder="ex. une somme de 1/(k(k+1))" /></label>
      <label class="field"><span>… je pense à</span><textarea rows="2" maxLength={400} value={declic} onInput={(e) => setDeclic(e.target.value)} placeholder="ex. décomposer en 1/k − 1/(k+1) et télescoper" /></label>
      <button class="btn primary block" disabled={!quand.trim() || !declic.trim()} onClick={save}>Garder ce déclic</button>
    </div>
  );
}

/** Méthodes du chapitre de l'exercice + déclics notés sur ce chapitre. */
export function DeclicPanel({ ex, title, onDone }) {
  const kv = useStore((s) => s.kv);
  const groups = methodTopicsFor(ex.subjectId, title);
  const mine = (kv.declics || []).filter((d) => !d.deleted && !d.ref && d.chapterKey === ex.chapterKey);
  const [adding, setAdding] = useState(false);
  return (
    <div class="stack" style={{ gap: 10 }}>
      {mine.length > 0 && (
        <div>
          <div class="eyebrow" style={{ marginBottom: 6 }}>Tes déclics sur ce chapitre</div>
          {mine.map((d) => <MethodCard m={{ id: d.id, quand: d.quand, declic: d.declic }} compact />)}
        </div>
      )}
      {groups.length ? groups.map((g) => (
        <div>
          <div class="eyebrow" style={{ marginBottom: 6 }}>{g.name}</div>
          {g.list.map(([id, quand, declic, detail]) => <MethodCard m={{ id: `${g.subject}:${id}`, subject: g.subject, quand, declic, detail }} />)}
        </div>
      )) : <p class="small muted" style={{ margin: 0 }}>Pas de méthode de la banque reliée à ce chapitre. <a class="link" href={`#/methodes?s=${declicBase(ex.subjectId) || 'maths'}`}>Voir toutes les méthodes</a></p>}
      {adding ? <DeclicForm ex={ex} onDone={() => { setAdding(false); onDone?.(); }} /> : <button class="btn outline" onClick={() => setAdding(true)}><Icon name="bulb" size={16} /> Noter le déclic de cet exercice</button>}
    </div>
  );
}

/** Feuille ouverte depuis un exercice : les méthodes de son chapitre. */
export function DeclicSheet({ ex, onClose }) {
  const title = useStore((s) => s.library.chapterMap.get(ex.chapterKey)?.title || '');
  return (
    <Sheet onClose={onClose}>
      <h2 style={{ marginTop: 0 }}>Méthodes déclic</h2>
      <p class="small muted" style={{ marginTop: -4 }}>Repère la situation dans l’énoncé : le réflexe qui va avec débloque souvent l’exercice.</p>
      <DeclicPanel ex={ex} title={title} onDone={onClose} />
    </Sheet>
  );
}

/** Dans le carnet, après une erreur de méthode : les réflexes du chapitre. */
export function MethodSuggest({ ex }) {
  const title = useStore((s) => s.library.chapterMap.get(ex.chapterKey)?.title || '');
  const groups = methodTopicsFor(ex.subjectId, title);
  if (!groups.length) return null;
  const list = groups.flatMap((g) => g.list.map(([id, quand, declic, detail]) => ({ id: `${g.subject}:${id}`, subject: g.subject, quand, declic, detail }))).slice(0, 6);
  return (
    <div class="dc-suggest">
      <div class="tiny faint" style={{ margin: '8px 0 6px' }}><Glyph e="💡" /> Le réflexe qui manquait est peut-être là :</div>
      {list.map((m) => <MethodCard m={m} />)}
    </div>
  );
}
