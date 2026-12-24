// Import de cartes depuis un fichier CSV / TXT (Anki, Quizlet, Excel, Google Sheets) ou un texte collé.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, importUserCards, addVocab, toast } from '../lib/store.js';
import { decodeText, parseTable, buildCards } from '../lib/csvCards.js';
import { Sheet } from './Toasts.jsx';
import { Icon, Lab } from './Icon.jsx';
import { MathText } from './MathText.jsx';

let pendingFile = null;
/** Fichier déposé ailleurs dans l'appli, à ouvrir dans la feuille d'import. */
export const setPendingCardFile = (f) => { pendingFile = f; };
export const isCardFile = (f) => /\.(csv|tsv|txt)$/i.test(f.name) || /^text\/(csv|tab-separated-values|plain)$/.test(f.type);

const colName = (t, i) => (t.header?.[i]?.trim() ? `${t.header[i].trim()}` : `Colonne ${i + 1}`);
const sample = (t, i) => (t.rows.find((r) => (r[i] || '').trim())?.[i] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28);

export function CardImportSheet({ subjectId: initialSubject = null, onClose }) {
  const s = useStore();
  const subjects = s.kv.subjects;
  const [subjectId, setSubjectId] = useState(initialSubject || subjects.find((x) => x.id !== 'anglais')?.id || subjects[0]?.id);
  const [table, setTable] = useState(null);
  const [fileName, setFileName] = useState('');
  const [paste, setPaste] = useState(false);
  const [text, setText] = useState('');
  const [cols, setCols] = useState({ front: 0, back: 1 });
  const [swap, setSwap] = useState(false);
  const [extras, setExtras] = useState(true);
  const [chapter, setChapter] = useState('');
  const [set, setSet] = useState('');
  const [asVocab, setAsVocab] = useState(true);
  const [over, setOver] = useState(false);
  const [err, setErr] = useState('');
  const input = useRef(null);

  const load = (txt, name = '') => {
    const t = parseTable(txt);
    if (!t.rows.length || t.fields.length < 2) {
      setErr(t.rows.length ? 'Il faut au moins deux colonnes : le recto et le verso.' : 'Aucune ligne trouvée dans ce fichier.');
      return;
    }
    setErr('');
    setTable(t);
    setCols({ front: t.front, back: t.back });
    setSwap(false);
    setFileName(name);
    setSet(name.replace(/\.(csv|tsv|txt)$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 60));
  };
  const readFile = async (f) => {
    if (!f) return;
    if (!isCardFile(f)) { setErr('Choisis un fichier .csv, .tsv ou .txt.'); return; }
    if (f.size > 30 * 1024 * 1024) { setErr('Fichier trop gros (30 Mo au plus).'); return; }
    load(decodeText(await f.arrayBuffer()), f.name);
  };
  useEffect(() => { if (pendingFile) { const f = pendingFile; pendingFile = null; readFile(f); } }, []);

  const cards = useMemo(() => (table ? buildCards(table, { ...cols, swap, extras }) : []), [table, cols, swap, extras]);
  const subj = subjects.find((x) => x.id === subjectId);
  const vocab = subjectId === 'anglais' && asVocab;
  const chapters = s.library.chapters.filter((c) => c.subjectId === subjectId);
  const decks = table?.deckCol != null ? [...new Set(cards.map((c) => c.deck).filter(Boolean))] : [];
  const extraCols = table ? table.fields.filter((i) => i !== cols.front && i !== cols.back) : [];

  const run = () => {
    let added, dup;
    if (vocab) {
      added = addVocab(cards.map((c) => ({ en: c.front, fr: c.back, source: set || fileName || null })));
      dup = cards.length - added;
    } else {
      const ch = chapters.find((c) => String(c.num) === chapter);
      ({ added, dup } = importUserCards(cards, { subjectId, chapter: ch ? ch.num : null, set: decks.length ? '' : set }));
    }
    toast({
      icon: '🃏', title: added ? `${added} carte${added > 1 ? 's' : ''} importée${added > 1 ? 's' : ''}` : 'Aucune nouvelle carte',
      text: `${subj?.name || ''}${vocab ? ' · deux sens par mot' : ''}${dup ? ` · ${dup} déjà présente${dup > 1 ? 's' : ''}` : ''}`, duration: 5000,
    });
    onClose();
    if (added) location.hash = `#/deck/${encodeURIComponent(subjectId)}`;
  };

  return (
    <Sheet onClose={onClose}>
      <h2>Importer des cartes</h2>
      {!table ? (
        <>
          <p class="small muted" style={{ marginTop: 4 }}>
            Un fichier <b>CSV</b> ou <b>texte</b> : une ligne par carte, une colonne pour le recto (la question), une pour le verso (la réponse).
          </p>
          {!paste ? (
            <div class={`drop ${over ? 'over' : ''}`} style={{ marginTop: 12 }}
              onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); readFile(e.dataTransfer.files[0]); }}>
              <Icon name="upload" size={34} />
              <div style={{ margin: '8px 0 12px' }}><b>Choisis ou dépose ton fichier</b><div class="small muted">.csv, .tsv ou .txt</div></div>
              <button class="btn primary" onClick={() => input.current?.click()}><Icon name="upload" size={17} /> Choisir un fichier</button>
              <input ref={input} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain,text/tab-separated-values" hidden onChange={(e) => { readFile(e.target.files[0]); e.target.value = ''; }} />
            </div>
          ) : (
            <>
              <label class="field"><span>Colle tes cartes (une par ligne, recto et verso séparés par une tabulation, un point-virgule ou une virgule)</span>
                <textarea rows={7} value={text} onInput={(e) => setText(e.target.value)} placeholder={'Dérivée de $\\sin$ ?;$\\cos$\nCapitale de l’Australie;Canberra'} /></label>
              <button class="btn primary" style={{ marginTop: 8 }} disabled={!text.trim()} onClick={() => load(text, '')}>Continuer</button>
            </>
          )}
          {err && <p class="pseudo-err small" role="alert">{err}</p>}
          <button class="btn ghost small" style={{ marginTop: 8 }} onClick={() => { setPaste(!paste); setErr(''); }}><Lab t={paste ? '📄 Importer un fichier plutôt' : '📋 Coller du texte plutôt'} /></button>
          <details class="imp-help">
            <summary>Depuis Anki, Quizlet, Excel…</summary>
            <ul class="small">
              <li><b>Anki</b> : Fichier → Exporter → « Notes en texte brut (.txt) ». Le paquet, les formules, les textes à trous et la mise en forme sont repris ; les images et les sons ne le sont pas.</li>
              <li><b>Quizlet</b> : ⋯ → Exporter → copie le texte et colle-le ici.</li>
              <li><b>Excel, Google Sheets, Numbers</b> : colonne A = recto, colonne B = verso, puis enregistre en CSV.</li>
              <li>Formules entre dollars : <code>$\int_0^1 f$</code>.</li>
            </ul>
          </details>
        </>
      ) : (
        <>
          <p class="small muted" style={{ marginTop: 4 }}>
            {fileName ? <b>{fileName}</b> : 'Texte collé'} · {table.rows.length} ligne{table.rows.length > 1 ? 's' : ''}{table.anki ? ' · export Anki' : ''}
            {' '}<button class="linkish small" onClick={() => setTable(null)}>Changer</button>
          </p>
          {table.fields.length > 2 && (
            <div class="row imp-cols">
              <label class="field grow"><span>Recto</span>
                <select value={cols.front} onChange={(e) => setCols({ ...cols, front: +e.target.value })}>
                  {table.fields.map((i) => <option value={i}>{colName(table, i)}{table.header ? '' : ` (${sample(table, i)})`}</option>)}
                </select></label>
              <label class="field grow"><span>Verso</span>
                <select value={cols.back} onChange={(e) => setCols({ ...cols, back: +e.target.value })}>
                  {table.fields.map((i) => <option value={i}>{colName(table, i)}{table.header ? '' : ` (${sample(table, i)})`}</option>)}
                </select></label>
            </div>
          )}
          {extraCols.length > 0 && !vocab && (
            <label class="row imp-check small"><input type="checkbox" checked={extras} onChange={(e) => setExtras(e.target.checked)} /> Ajouter les autres colonnes au verso ({extraCols.map((i) => colName(table, i)).join(', ')})</label>
          )}
          <div class="imp-preview">
            {cards.slice(0, 3).map((c) => (
              <div class="imp-card">
                <div class="imp-side"><span class="tiny faint">{vocab ? 'Anglais' : 'Recto'}</span><MathText text={c.front} /></div>
                <div class="imp-side"><span class="tiny faint">{vocab ? 'Français' : 'Verso'}</span><MathText text={c.back} /></div>
              </div>
            ))}
            {!cards.length && <p class="small muted">Aucune carte avec un recto et un verso : choisis d’autres colonnes.</p>}
          </div>
          <div class="row between wrap" style={{ gap: 8, marginTop: 8 }}>
            <span class="small"><b>{cards.length}</b> carte{cards.length > 1 ? 's' : ''}{cards.length > 3 ? ` (les 3 premières ci-dessus)` : ''}</span>
            <button class="btn small outline imp-swap" onClick={() => setSwap(!swap)}>⇄ Inverser recto et verso</button>
          </div>
          <label class="field"><span>Matière</span>
            <select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setChapter(''); }}>
              {subjects.map((x) => <option value={x.id}>{x.name}</option>)}
            </select></label>
          {subjectId === 'anglais' && (
            <label class="row imp-check small"><input type="checkbox" checked={asVocab} onChange={(e) => setAsVocab(e.target.checked)} /> Mots de vocabulaire : anglais au recto, français au verso (deux sens de révision)</label>
          )}
          {!vocab && chapters.length > 0 && (
            <label class="field"><span>Chapitre</span>
              <select value={chapter} onChange={(e) => setChapter(e.target.value)}>
                <option value="">Sans chapitre</option>
                {chapters.map((c) => <option value={String(c.num)}>{c.label}{c.title ? ` — ${c.title}` : ''}</option>)}
              </select></label>
          )}
          {!vocab && (decks.length ? (
            <p class="small muted">Rangées par paquet Anki : {decks.slice(0, 4).join(', ')}{decks.length > 4 ? ` et ${decks.length - 4} autre${decks.length > 5 ? 's' : ''}` : ''}.</p>
          ) : (
            <label class="field"><span>Nom du lot (pour les retrouver dans le paquet)</span>
              <input value={set} maxLength={60} onInput={(e) => setSet(e.target.value)} placeholder="Ex. : Anki — Analyse" /></label>
          ))}
          <div class="row" style={{ marginTop: 16 }}>
            <button class="btn outline grow" onClick={onClose}>Annuler</button>
            <button class="btn primary grow imp-go" disabled={!cards.length} onClick={run}>Importer {cards.length} carte{cards.length > 1 ? 's' : ''}</button>
          </div>
        </>
      )}
    </Sheet>
  );
}
