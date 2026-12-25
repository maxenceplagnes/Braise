import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, importFiles, isChapterActive, setChapterActive, addSubject } from '../lib/store.js';
import { SUBJECT_PRESETS, chapterLabel } from '../lib/library.js';
import { statusOf } from '../lib/srs.js';
import { Icon, Glyph } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { dayKey } from '../lib/dates.js';
import { ClassShelf } from './Account.jsx';
import { hasMindMap } from '../lib/labels.js';
import { takeDropped } from '../components/DropZone.jsx';
import { AiSplitButton, countsLabel } from '../components/AiSplit.jsx';
import { SubjIco, subjColor } from '../components/Subject.jsx';
import { plural } from '../lib/recap.js';

const KIND_LABEL = { td: 'Fiche de TD', cours: 'Cours', correction: 'Corrigé', hints: 'Indications' };
const STATUS_COLORS = { mastered: 'var(--st-mastered)', learning: 'var(--st-learning)', due: 'var(--st-due)', new: 'var(--surface-2)' };

export function chapterProgress(ch, srs, today = dayKey()) {
  const c = { new: 0, due: 0, learning: 0, mastered: 0, total: 0 };
  for (const e of ch.exercises) {
    if (!e.statement) continue;
    c[statusOf(srs.get(e.id), today)]++;
    c.total++;
  }
  return c;
}

export function ProgressBar({ c }) {
  return (
    <div class="bar">
      {['mastered', 'learning', 'due'].map((k) => c[k] > 0 && <span style={{ width: `${(c[k] / c.total) * 100}%`, background: STATUS_COLORS[k] }} />)}
    </div>
  );
}

function ImportSheet({ subjectId: initialSubject, onClose, initialFiles = null }) {
  const subjects = useStore((s) => s.kv.subjects);
  const [subjectId, setSubjectId] = useState(initialSubject);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [reports, setReports] = useState(null);
  const [over, setOver] = useState(false);
  const [queued, setQueued] = useState(initialFiles);
  const input = useRef(null);

  const run = async (files) => {
    const pdfs = [...files].filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (!pdfs.length) return;
    setBusy(true);
    // les fiches de TD d'abord, puis les corrigés (plus lisible dans le rapport)
    pdfs.sort((a, b) => /corrig/i.test(a.name) - /corrig/i.test(b.name));
    const r = await importFiles(pdfs, { subjectId, onProgress: setProgress });
    setReports(r);
    setBusy(false);
  };

  return (
    <Sheet onClose={busy ? null : onClose}>
      <h2>Importer des fiches</h2>
      {!reports && (
        <div class="tabs" style={{ margin: '4px 0 10px' }}>
          {subjects.map((x) => (
            <button class={`tab ${x.id === subjectId ? 'on' : ''}`} disabled={busy} onClick={() => setSubjectId(x.id)}>
              <SubjIco subj={x} />{x.short || x.name}
            </button>
          ))}
        </div>
      )}
      <p class="small muted">Tu peux sélectionner plusieurs PDF à la fois (cours, TD, corrigé, indications) : Epsilon reconnaît leur type, relie chaque exercice à son indication et à sa correction grâce à son numéro, et transforme les encadrés du cours (définitions, théorèmes, « À retenir »…) en cartes de révision.</p>
      {!reports && queued && !busy && (
        <div class="card tint stack" style={{ gap: 10 }}>
          <b class="small">{queued.length} PDF déposé{queued.length > 1 ? 's' : ''} :</b>
          <div class="small muted" style={{ wordBreak: 'break-word' }}>{queued.map((f) => f.name).join(' · ')}</div>
          <div class="small">Vérifie la matière ci-dessus, puis :</div>
          <div class="row" style={{ gap: 8 }}>
            <button class="btn primary grow" onClick={() => { const f = queued; setQueued(null); run(f); }}><Icon name="upload" size={17} /> Importer en {subjects.find((x) => x.id === subjectId)?.name || subjectId}</button>
            <button class="btn ghost" onClick={() => setQueued(null)}>Annuler</button>
          </div>
        </div>
      )}
      {!reports && !queued && (
        <div
          class={`drop ${over ? 'over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); run(e.dataTransfer.files); }}
        >
          {busy ? (
            <div>
              <div class="skeleton" style={{ height: 8, marginBottom: 14 }} />
              <b>Découpage en cours…</b>
              {progress && (
                <div class="small muted">
                  {progress.file} ({progress.index}/{progress.count}) — {progress.phase === 'read' ? 'lecture' : 'mise en page'} {progress.page}/{progress.total}
                </div>
              )}
            </div>
          ) : (
            <>
              <Icon name="upload" size={34} />
              <p style={{ margin: '8px 0 14px', fontWeight: 700 }}>Glisse tes PDF ici</p>
              <button class="btn primary" onClick={() => input.current.click()}>Choisir des fichiers</button>
              <input ref={input} type="file" accept="application/pdf,.pdf" multiple hidden onChange={(e) => run(e.target.files)} />
            </>
          )}
        </div>
      )}
      {reports && (
        <div class="stack" style={{ marginTop: 6 }}>
          {reports.map((r) => (
            <div class="card flat">
              <div class="row">
                <span style={{ fontSize: 'var(--fs-xl)' }}><Glyph e={r.status === 'ok' ? '✅' : r.status === 'duplicate' ? '♻️' : '⚠️'} /></span>
                <div class="grow">
                  <b class="small" style={{ wordBreak: 'break-word' }}>{r.name}</b>
                  {r.status === 'ok' && (
                    <div class="small muted">
                      {KIND_LABEL[r.kind]} · {chapterLabel(r.chapter)}{r.chapterTitle ? ` (${r.chapterTitle})` : ''}<br />
                      {countsLabel(r.counts) || 'Aucun exercice détecté'}{r.ai ? ' · découpé par Gemini' : ''}
                    </div>
                  )}
                  {r.status === 'ok' && !countsLabel(r.counts) && (
                    <div style={{ marginTop: 6 }}>
                      <AiSplitButton docId={r.id} onNavigate={onClose} onDone={(x) => setReports((rs) => rs.map((y) => (y === r ? { ...y, ...x, ai: true } : y)))} />
                    </div>
                  )}
                  {r.status === 'duplicate' && <div class="small muted">Déjà importé.</div>}
                  {r.status === 'error' && <div class="small" style={{ color: '#d64545' }}>{r.error}</div>}
                </div>
              </div>
            </div>
          ))}
          <button class="btn primary big" onClick={onClose}>Parfait</button>
        </div>
      )}
    </Sheet>
  );
}

function AddSubjectSheet({ onClose }) {
  const subjects = useStore((s) => s.kv.subjects);
  const [name, setName] = useState('');
  const available = SUBJECT_PRESETS.filter((p) => !subjects.some((s) => s.id === p.id));
  return (
    <Sheet onClose={onClose}>
      <h2>Ajouter une matière</h2>
      <p class="small muted">Chaque matière a sa bibliothèque et son propre paquet de cartes. Le découpage repère les « Exercice n » (numérotés 3.17 ou 1, 2, 3…), la difficulté en ★ ou en ●○○, et les encadrés du cours.</p>
      <div class="row wrap" style={{ margin: '14px 0' }}>
        {available.map((p) => (
          <button class="tab" onClick={() => { addSubject(p); onClose(p.id); }}><SubjIco subj={p} />{p.name}</button>
        ))}
      </div>
      <div class="row">
        <input value={name} onInput={(e) => setName(e.target.value)} placeholder="Autre matière…" style={{ flex: 1, padding: '12px 16px', borderRadius: 999, border: '1.5px solid var(--line)', background: 'var(--surface)', color: 'var(--ink)', font: 'inherit' }} />
        <button class="btn primary" disabled={!name.trim()} onClick={() => {
          const id = name.trim().toLowerCase().normalize('NFD').replace(/[^\w]+/g, '-');
          addSubject({ id, name: name.trim(), short: name.trim(), color: '#c9a7ff' });
          onClose(id);
        }}>Ajouter</button>
      </div>
    </Sheet>
  );
}

export function Library({ query }) {
  const s = useStore();
  const [subject, setSubject] = useState(() => query.get('s') || sessionStorage.getItem('subject') || 'maths');
  const [importing, setImporting] = useState(false);
  const [dropped, setDropped] = useState(null);
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    const open = () => { const f = takeDropped(); if (f) setDropped(f); setImporting(true); history.replaceState(history.state, '', '#/library'); };
    if (query.get('import')) open();
    // dépôt pendant qu'on est déjà sur la bibliothèque
    const onDrop = () => setTimeout(open, 0);
    window.addEventListener('braise-drop', onDrop);
    return () => window.removeEventListener('braise-drop', onDrop);
  }, []);
  useEffect(() => sessionStorage.setItem('subject', subject), [subject]);
  const subj = s.kv.subjects.find((x) => x.id === subject) || s.kv.subjects[0];
  const chapters = s.library.chapters.filter((c) => c.subjectId === subj.id);

  return (
    <div>
      <div class="page-head">
        <div>
          <div class="eyebrow">Bibliothèque</div>
          <h1>Mes fiches</h1>
        </div>
        <button class="btn primary" onClick={() => setImporting(true)}><Icon name="plus" size={18} /> Importer</button>
      </div>

      <div class="tabs">
        {s.kv.subjects.map((x) => (
          <button class={`tab ${x.id === subj.id ? 'on' : ''}`} onClick={() => setSubject(x.id)}>
            <SubjIco subj={x} />{x.short || x.name}
          </button>
        ))}
        <button class="tab" onClick={() => setAdding(true)}><Icon name="plus" size={14} /> Matière</button>
      </div>

      <a class="res-entry" href="#/ressources">
        <span class="res-entry-ico"><Icon name="folder" size={19} /></span>
        <span class="grow" style={{ minWidth: 0 }}><b>Ressources</b><span class="tiny faint ellipsis">Tous les documents à lire, le site de la classe, tes liens</span></span>
        <Icon name="chevron" size={17} />
      </a>

      {subj.id === 'si' && (
        <a class="res-entry si-entry" href="#/si">
          <span class="res-entry-ico"><Glyph e="⚙️" /></span>
          <span class="grow" style={{ minWidth: 0 }}><b>Espace SI</b><span class="tiny faint ellipsis">Sujets question par question, cours, formulaire · dossier de la classe synchronisé</span></span>
          <Icon name="chevron" size={17} />
        </a>
      )}
      <ClassShelf subjectId={subj.id} onSubject={setSubject} />

      {chapters.length === 0 ? (
        <div class="card welcome" style={{ marginTop: 12 }}>
          <div style={{ fontSize: 40 }}><Glyph e="📄" /></div>
          <h2>Aucune fiche en {subj.name.toLowerCase()}</h2>
          <p class="muted small">Importe le cours, la feuille de TD d’un chapitre et son corrigé pour commencer.</p>
          <button class="btn primary" onClick={() => setImporting(true)}><Icon name="upload" size={18} /> Importer des PDF</button>
        </div>
      ) : (
        <div class="stack chapter-grid" style={{ marginTop: 12 }}>
          {chapters.map((ch) => {
            const c = chapterProgress(ch, s.srs, s.today);
            const active = isChapterActive(ch.key);
            const nHint = ch.exercises.filter((e) => e.hint).length, nCorr = ch.exercises.filter((e) => e.correction).length;
            const nCards = ch.cards.length;
            return (
              <div class="card">
                <a class="chapter-card" href={`#/chapter/${encodeURIComponent(ch.key)}`} style={{ textDecoration: 'none' }}>
                  <span class="chapter-num" style={{ background: subjColor(subj.id, subj.color) }}>{ch.short}</span>
                  <div class="grow">
                    {ch.label !== ch.short && <div class="eyebrow">{ch.label}</div>}
                    <h3 style={{ fontSize: 'var(--fs-lg)' }}>{ch.title || 'Sans titre'}</h3>
                    <div class="small muted">{[c.total && plural(c.total, 'exercice'), nHint && plural(nHint, 'indication'), nCorr && plural(nCorr, 'corrigé'), nCards && plural(nCards, 'carte')].filter(Boolean).join(' · ') || 'Rien de détecté'}</div>
                  </div>
                </a>
                {hasMindMap(ch) && <a class="btn small outline mm-chip" href={`#/mindmap/${encodeURIComponent(ch.key)}`}><Icon name="mindmap" size={15} /> Carte mentale</a>}
                {c.total > 0 && <><div style={{ marginTop: 14 }}><ProgressBar c={c} /></div>
                <div class="legend" style={{ marginTop: 10 }}>
                  <span><i style={{ background: 'var(--st-mastered)' }} />{plural(c.mastered, 'maîtrisé')}</span>
                  <span><i style={{ background: 'var(--st-learning)' }} />{c.learning} en cours</span>
                  <span><i style={{ background: 'var(--st-due)' }} />{c.due} à revoir</span>
                  <span><i style={{ background: 'var(--line)' }} />{c.new} jamais fait{c.new > 1 ? 's' : ''}</span>
                </div></>}
                <div class="row between" style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--line)' }} title="Les nouveaux exercices du jour sont tirés des chapitres au programme">
                  <span class="small"><b>{active ? 'Au programme' : 'En pause'}</b> <span class="muted">{active ? (c.total ? '· nouveaux exos proposés' : '· nouvelles cartes proposées') : '· révisions seulement'}</span></span>
                  <button class={`switch ${active ? 'on' : ''}`} onClick={() => setChapterActive(ch.key, !active)} aria-pressed={active} aria-label="Au programme" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {importing && <ImportSheet key={dropped ? dropped.length + dropped[0].name : 'x'} subjectId={subj.id} initialFiles={dropped} onClose={() => { setImporting(false); setDropped(null); }} />}
      {adding && <AddSubjectSheet onClose={(id) => { setAdding(false); if (id) setSubject(id); }} />}
    </div>
  );
}
