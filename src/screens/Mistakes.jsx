// Carnet d'erreurs : les erreurs notées (exercices ratés, relectures de copie par Gemini,
// ajouts à la main), rangées par chapitre, avec les types les plus fréquents, à relire
// avant un DS et à imprimer.
import { useState } from 'preact/hooks';
import { useStore, addMistake, updateMistake, deleteMistake, toast, dsPreps, undoable } from '../lib/store.js';
import { MISTAKE_TYPES, mistakeType, frequentTypes, byChapter } from '../lib/mistakes.js';
import { planningEvents } from '../lib/planning.js';
import { addDays, parseDay, diffDays } from '../lib/dates.js';
import { printNode } from '../lib/print.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { MethodSuggestLazy } from '../components/DeclicLazy.jsx';

const SRC = { exercice: 'après l’exercice', gemini: 'relu par Gemini', manuel: '' };
const shortDate = (ts) => new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const inDaysLabel = (n) => (n <= 0 ? 'aujourd’hui' : n === 1 ? 'demain' : `dans ${n} jours`);

/** Prochain DS (dans les 14 jours) d'une matière, ou de n'importe laquelle. */
export function nextDs(kv, today, subjectId = null, days = 14) {
  return planningEvents(kv, today, addDays(today, days)).filter((e) => e.kind === 'ds' && e.date >= today && (!subjectId || e.subject === subjectId))
    .sort((a, b) => (a.date < b.date ? -1 : 1))[0] || null;
}

export function Mistakes({ query }) {
  const s = useStore();
  const [subj, setSubj] = useState(query?.get('s') || '');
  const [solvedView, setSolvedView] = useState(false);
  const [edit, setEdit] = useState(() => (query?.get('add') ? { subjectId: query.get('s') || '' } : null));
  const all = (s.kv.mistakes || []).filter((m) => !m.deleted);
  const subjects = s.kv.subjects.filter((x) => all.some((m) => m.subjectId === x.id) || x.id === subj);
  const mine = all.filter((m) => !subj || m.subjectId === subj);
  const open = mine.filter((m) => !m.solved);
  const solved = mine.filter((m) => m.solved);
  const list = solvedView ? solved : open;
  const freq = frequentTypes(open);
  const ds = nextDs(s.kv, s.today, subj || null);
  const dsNotes = (s.kv.grades || []).filter((g) => !g.deleted && g.comment && (!subj || g.subject === subj)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const subjName = (id) => s.kv.subjects.find((x) => x.id === id)?.name || id || 'Sans matière';
  const chName = (k) => { const c = s.library.chapterMap.get(k); return c ? `${c.label}${c.title ? ` · ${c.title}` : ''}` : 'Sans chapitre'; };

  const print = () => printNode(() => (
    <div class="pr-doc">
      <p class="pr-kicker">Epsilon · carnet d’erreurs</p>
      <h1>{subj ? subjName(subj) : 'Toutes les matières'}</h1>
      <p class="pr-sub">{open.length} erreur{open.length > 1 ? 's' : ''} à ne plus refaire · {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
      {byChapter(open).map(([k, l]) => (
        <div>
          <h2>{!subj && l[0]?.subjectId ? `${subjName(l[0].subjectId)} · ` : ''}{chName(k)}</h2>
          <ul>{l.map((m) => <li><b>{mistakeType(m.type).label}</b>{m.exNum ? ` (ex. ${m.exNum})` : ''} : {m.text || '—'}{m.fix ? <><br /><i>→ {m.fix}</i></> : null}</li>)}</ul>
        </div>
      ))}
      {dsNotes.length > 0 && <><h2>Retenu de mes DS</h2><ul>{dsNotes.map((g) => <li><b>{g.title || `DS de ${subjName(g.subject).toLowerCase()}`}</b> : {g.comment}</li>)}</ul></>}
    </div>
  ), `Carnet d'erreurs${subj ? ` – ${subjName(subj)}` : ''}`);

  return (
    <div class="stack fit mk-page">
      <div class="page-head">
        <div class="grow">
          <Back href="#/stats?tab=weak">Points faibles</Back>
          <h1>Carnet d’erreurs</h1>
          <div class="small muted">Tes erreurs à ne plus refaire, chapitre par chapitre. Relis-le avant chaque DS.</div>
        </div>
      </div>
      <div class="row wrap" style={{ gap: 8 }}>
        <button class="btn primary" onClick={() => setEdit({ subjectId: subj })}><Icon name="plus" size={16} /> Ajouter une erreur</button>
        <button class="btn outline" disabled={!open.length} onClick={print}><Icon name="download" size={16} /> Imprimer</button>
      </div>
      {subjects.length > 0 && (
        <div class="row wrap" style={{ gap: 6 }}>
          <button class={`chip-btn ${!subj ? 'on' : ''}`} onClick={() => setSubj('')}>Tout · {all.filter((m) => !m.solved).length}</button>
          {subjects.map((x) => <button class={`chip-btn ${subj === x.id ? 'on' : ''}`} onClick={() => setSubj(x.id)}>{x.name} · {all.filter((m) => m.subjectId === x.id && !m.solved).length}</button>)}
        </div>
      )}
      {ds && open.length > 0 && (
        <div class="card tint mk-ds half">
          <b><Glyph e="📅" /> {ds.title || 'DS'} {inDaysLabel(diffDays(s.today, ds.date))}</b>
          <div class="small muted">Relis ces {open.length} erreur{open.length > 1 ? 's' : ''} la veille : chaque erreur évitée, ce sont des points gagnés.</div>
        </div>
      )}
      {freq.length > 0 && !solvedView && (
        <div class="card half">
          <div class="eyebrow">Tes erreurs les plus fréquentes</div>
          <div class="mk-freq">
            {freq.slice(0, 4).map((f) => (
              <div class="mk-bar">
                <span class="small"><Glyph e={mistakeType(f.type).ico} /> {mistakeType(f.type).label}</span>
                <span class="mk-track"><i style={{ width: `${Math.round((f.n / freq[0].n) * 100)}%` }} /></span>
                <b class="small">{f.n}</b>
              </div>
            ))}
          </div>
          {freq[0] && <p class="tiny faint" style={{ margin: '8px 0 0' }}>{TIPS[freq[0].type]}</p>}
        </div>
      )}

      {list.length === 0 ? (
        <div class="card center muted small">
          {solvedView ? 'Aucune erreur réglée pour l’instant.' : all.length
            ? 'Plus aucune erreur à revoir ici. 💪'
            : <>Ton carnet est vide. Il se remplit quand tu notes ce qui a coincé après un exercice raté (« Pas trouvé » ou « Avec de l’aide »), quand Gemini relit ta copie, ou à la main.</>}
        </div>
      ) : byChapter(list).map(([k, l]) => (
        <div class="stack fit" style={{ gap: 8 }}>
          <div class="section-title"><h3>{!subj && l[0]?.subjectId ? <span class="faint">{subjName(l[0].subjectId)} · </span> : null}{chName(k)}</h3><span class="tiny faint">{l.length}</span></div>
          {l.map((m) => <MistakeItem m={m} onEdit={() => setEdit(m)} />)}
        </div>
      ))}
      {(solved.length > 0 || solvedView) && (
        <button class="btn ghost small" onClick={() => setSolvedView(!solvedView)}>{solvedView ? 'Erreurs à revoir' : `Erreurs réglées (${solved.length})`}</button>
      )}
      {dsNotes.length > 0 && !solvedView && (
        <div class="stack" style={{ gap: 8 }}>
          <div class="section-title"><h3>Retenu de mes DS</h3><a class="link small" href="#/stats?tab=grades">Notes</a></div>
          {dsNotes.slice(0, 8).map((g) => <div class="card mk-item"><b class="small">{g.title || `DS de ${subjName(g.subject).toLowerCase()}`}</b><p class="mk-text">{g.comment}</p></div>)}
        </div>
      )}
      {edit && <MistakeSheet m={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

const TIPS = {
  calcul: 'Astuce : refais chaque calcul important une 2ᵉ fois autrement (valeur particulière, homogénéité, signe attendu).',
  cours: 'Astuce : repasse les cartes de ces chapitres ; les définitions exactes rapportent des points faciles.',
  methode: 'Astuce : pour chaque exercice raté, écris en une ligne « l’idée qui débloque » : c’est elle qu’il faut retenir.',
  justif: 'Astuce : avant d’appliquer un théorème, écris ses hypothèses et coche-les une à une.',
  raisonnement: 'Astuce : écris clairement ce que tu supposes et ce que tu veux montrer avant de te lancer.',
  enonce: 'Astuce : souligne ce qui est demandé et les données avant de commencer, et relis la question à la fin.',
  redaction: 'Astuce : une phrase par étape, les notations introduites avant d’être utilisées, le résultat encadré.',
  autre: 'Relis ton carnet la veille de chaque DS.',
};

function MistakeItem({ m, onEdit }) {
  const t = mistakeType(m.type);
  return (
    <div class={`card mk-item ${m.solved ? 'solved' : ''}`}>
      <div class="row between" style={{ gap: 8 }}>
        <span class="mk-type"><Glyph e={t.ico} /> {t.label}</span>
        <span class="tiny faint">{[m.exNum ? `ex. ${m.exNum}` : '', shortDate(m.ts), SRC[m.src] || ''].filter(Boolean).join(' · ')}</span>
      </div>
      {m.text ? <p class="mk-text">{m.text}</p> : <p class="mk-text faint">(pas de détail)</p>}
      {m.fix && <p class="mk-fix"><Glyph e="✅" /> {m.fix}</p>}
      <div class="row wrap" style={{ gap: 6 }}>
        {m.solved
          ? <button class="btn ghost small" onClick={() => updateMistake(m.id, { solved: false })}>À revoir</button>
          : <button class="btn outline small" onClick={() => { updateMistake(m.id, { solved: true }); toast({ icon: '✅', title: 'Erreur réglée', text: 'Retrouve-la dans « Erreurs réglées ».', duration: 2200 }); }}><Icon name="check" size={14} /> Je ne la fais plus</button>}
        {m.exId && <a class="btn ghost small" href={`#/ex/${encodeURIComponent(m.exId)}`}>Refaire l’exercice</a>}
        <button class="btn ghost small" onClick={onEdit} aria-label="Modifier"><Icon name="edit" size={14} /></button>
        <button class="btn ghost small" onClick={() => { undoable('Erreur supprimée', () => deleteMistake(m.id)); }} aria-label="Supprimer"><Icon name="trash" size={14} /></button>
      </div>
    </div>
  );
}

/** Ajouter ou modifier une erreur à la main. */
function MistakeSheet({ m, onClose }) {
  const s = useStore();
  const [f, setF] = useState({ subjectId: m.subjectId || s.kv.subjects.find((x) => s.library.chapters.some((c) => c.subjectId === x.id))?.id || 'maths', chapterKey: m.chapterKey || '', type: m.type || '', text: m.text || '', fix: m.fix || '' });
  const chapters = s.library.chapters.filter((c) => c.subjectId === f.subjectId).sort((a, b) => String(a.num).localeCompare(String(b.num), 'fr', { numeric: true }));
  const ok = f.text.trim() || f.type;
  const save = () => {
    const data = { subjectId: f.subjectId, chapterKey: f.chapterKey || null, type: f.type || 'autre', text: f.text.trim(), fix: f.fix.trim() || null };
    if (m.id) updateMistake(m.id, data);
    else { addMistake({ ...data, src: 'manuel' }); toast({ icon: '📓', title: 'Ajoutée au carnet', duration: 1800 }); }
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <h2>{m.id ? 'Modifier l’erreur' : 'Nouvelle erreur'}</h2>
      <div class="row" style={{ gap: 10 }}>
        <label class="field grow"><span>Matière</span>
          <select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value, chapterKey: '' })}>{s.kv.subjects.map((x) => <option value={x.id}>{x.name}</option>)}</select>
        </label>
        {chapters.length > 0 && (
          <label class="field grow"><span>Chapitre</span>
            <select value={f.chapterKey} onChange={(e) => setF({ ...f, chapterKey: e.target.value })}>
              <option value="">—</option>
              {chapters.map((c) => <option value={c.key}>{c.label}{c.title ? ` · ${c.title}` : ''}</option>)}
            </select>
          </label>
        )}
      </div>
      <MistakeTypes value={f.type} onChange={(type) => setF({ ...f, type })} />
      <label class="field"><span>Mon erreur</span><textarea rows="2" maxLength={400} value={f.text} placeholder="ex. oublié de vérifier que le dénominateur ne s’annule pas" onInput={(e) => setF({ ...f, text: e.target.value })} /></label>
      <label class="field"><span>Ce qu’il faut faire (facultatif)</span><textarea rows="2" maxLength={400} value={f.fix} placeholder="ex. toujours écrire le domaine de définition en premier" onInput={(e) => setF({ ...f, fix: e.target.value })} /></label>
      <button class="btn primary big" style={{ width: '100%' }} disabled={!ok} onClick={save}>{m.id ? 'Enregistrer' : 'Ajouter au carnet'}</button>
    </Sheet>
  );
}

export function MistakeTypes({ value, onChange }) {
  return (
    <div class="mk-types" role="radiogroup" aria-label="Type d’erreur">
      {MISTAKE_TYPES.map((t) => (
        <button type="button" role="radio" aria-checked={value === t.id} class={`chip-btn ${value === t.id ? 'on' : ''}`} title={t.hint} onClick={() => onChange(value === t.id ? '' : t.id)}><Glyph e={t.ico} /> {t.label}</button>
      ))}
    </div>
  );
}

/** Après un exercice raté : « qu'est-ce qui a coincé ? » (une phrase, facultatif). */
export function MistakePrompt({ ex, rating, onDone, onNever }) {
  const [type, setType] = useState('');
  const [text, setText] = useState('');
  const save = () => {
    addMistake({ subjectId: ex.subjectId, chapterKey: ex.chapterKey, exId: ex.id, exNum: ex.num, type: type || 'autre', text, src: 'exercice' });
    toast({ icon: '📓', title: 'Noté dans ton carnet d’erreurs', duration: 1800 });
    onDone();
  };
  return (
    <Sheet onClose={onDone}>
      <h2>{rating === 0 ? 'Qu’est-ce qui a bloqué ?' : 'Qu’est-ce qui a coincé ?'}</h2>
      <p class="small muted" style={{ marginTop: 4 }}>Une phrase suffit : tu la reliras avant le DS pour ne pas refaire la même erreur.</p>
      <MistakeTypes value={type} onChange={setType} />
      {type === 'methode' && <MethodSuggestLazy ex={ex} />}
      <label class="field"><span>En une phrase (facultatif)</span>
        <textarea rows="2" maxLength={400} value={text} placeholder={type ? (mistakeType(type).hint ? `ex. ${mistakeType(type).hint.split(',')[0]}…` : '') : 'ex. pas pensé à passer à la forme exponentielle'} onInput={(e) => setText(e.target.value)} />
      </label>
      <button class="btn primary big" style={{ width: '100%' }} disabled={!type && !text.trim()} onClick={save}>Noter dans mon carnet</button>
      <div class="row between" style={{ marginTop: 8 }}>
        <button class="btn ghost small" onClick={onDone}>Passer</button>
        <button class="btn ghost small faint" onClick={onNever}>Ne plus demander</button>
      </div>
    </Sheet>
  );
}

/** Accueil : un DS approche et des erreurs de la matière sont dans le carnet. */
export function MistakesBeforeDs() {
  const s = useStore();
  const ds = nextDs(s.kv, s.today, null, 7);
  if (!ds) return null;
  // déjà dans le plan de révision du DS (veille de DS)
  if (dsPreps(s).some((p) => p.ev.date === ds.date && p.ev.subject === ds.subject)) return null;
  const n = (s.kv.mistakes || []).filter((m) => !m.deleted && !m.solved && m.subjectId === ds.subject).length;
  if (!n) return null;
  const when = parseDay(ds.date).toLocaleDateString('fr-FR', { weekday: 'long' });
  return (
    <a class="card click row mk-home" href={`#/erreurs?s=${encodeURIComponent(ds.subject)}`}>
      <span class="tile-ic"><Glyph e="📓" /></span>
      <div class="grow" style={{ minWidth: 0 }}>
        <b>{ds.title || 'DS'} {diffDays(s.today, ds.date) <= 1 ? inDaysLabel(diffDays(s.today, ds.date)) : when}</b>
        <div class="small muted">Relis tes {n} erreur{n > 1 ? 's' : ''} à ne plus refaire</div>
      </div>
      <Icon name="back" size={18} style={{ transform: 'rotate(180deg)' }} />
    </a>
  );
}
