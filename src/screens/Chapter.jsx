import { askDelete } from '../lib/ask.js';
import { useState } from 'preact/hooks';
import { useStore, isChapterActive, setChapterActive, deleteDoc, reparseDoc, setStarsOverride, dropAiSplit } from '../lib/store.js';
import { AiSplitButton } from '../components/AiSplit.jsx';
import { statusOf, RATINGS } from '../lib/srs.js';
import { prettyDay } from '../lib/dates.js';
import { Stars } from '../components/Stars.jsx';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { chapterProgress, ProgressBar } from './Library.jsx';
import { hasMindMap } from '../lib/labels.js';
import { plural } from '../lib/recap.js';

const STATUS = {
  new: ['new', 'Nouveau'],
  due: ['due', 'À revoir'],
  learning: ['learning', 'En cours'],
  mastered: ['mastered', 'Maîtrisé'],
};
const KIND_LABEL = { td: 'Fiche de TD', cours: 'Cours', correction: 'Corrigé', hints: 'Indications' };

function DocSheet({ doc, onClose }) {
  const [busy, setBusy] = useState(false);
  const counts = { statement: 0, hint: 0, correction: 0, card: 0 };
  for (const it of doc.parsed?.items || []) counts[it.role]++;
  return (
    <Sheet onClose={onClose}>
      <h2 style={{ wordBreak: 'break-word' }}>{doc.name}</h2>
      <p class="small muted">{plural(doc.parsed?.pages || 0, 'page')} · {(doc.size / 1024).toFixed(0)} Ko · {[counts.statement && `${counts.statement} énoncés`, counts.hint && `${counts.hint} indications`, counts.correction && `${counts.correction} corrections`, counts.card && plural(counts.card, 'carte')].filter(Boolean).join(', ') || 'rien de détecté'}</p>
      {doc.si ? (
        <p class="small muted"><Glyph e="⚙️" /> Synchronisé depuis le dossier de SI de la classe ({doc.si.chapter}). Il se met à jour tout seul quand le professeur le modifie.</p>
      ) : <>
      <div class="set-row">
        <span>Type de document</span>
        <div class="seg">
          {Object.entries(KIND_LABEL).map(([k, l]) => (
            <button class={doc.kind === k ? 'on' : ''} disabled={busy} onClick={async () => { setBusy(true); await reparseDoc(doc.id, k, { manual: true }); setBusy(false); }}>{l.replace('Fiche de ', '')}</button>
          ))}
        </div>
      </div>
      <div class="set-row">
        {doc.aiPlan ? (
          <>
            <span class="small"><b><Glyph e="✨" /> Découpé par Gemini</b><br /><span class="tiny faint">La mise en page n’était pas reconnue par l’algorithme</span></span>
            <button class="btn ghost small" disabled={busy} onClick={async () => { setBusy(true); await dropAiSplit(doc.id); setBusy(false); }}>Découpage automatique</button>
          </>
        ) : (
          <>
            <span class="small"><b>Exercices mal découpés ?</b><br /><span class="tiny faint">Gemini lit le document et repère chaque exercice</span></span>
            <AiSplitButton docId={doc.id} label="Découper avec Gemini" onNavigate={onClose} />
          </>
        )}
      </div>
      </>}
      <div class="stack" style={{ marginTop: 16 }}>
        <a class="btn outline" href={`#/read/${doc.id}`}><Icon name="read" size={18} /> Ouvrir le PDF</a>
        <button class="btn danger outline" onClick={() => { askDelete('Supprimer ce document ? Ton historique est conservé.', () => { deleteDoc(doc.id); onClose(); }); }}>
          <Icon name="trash" size={18} /> Supprimer
        </button>
      </div>
    </Sheet>
  );
}

export function Chapter({ chapterKey }) {
  const s = useStore();
  const ch = s.library.chapterMap.get(chapterKey);
  const [docSheet, setDocSheet] = useState(null);
  const [edit, setEdit] = useState(false);
  if (!ch) return <div><Back href="#/library">Bibliothèque</Back><p class="muted">Chapitre introuvable.</p></div>;
  const active = isChapterActive(ch.key);
  const c = chapterProgress(ch, s.srs, s.today);
  const td = ch.docs.find((d) => d.kind === 'cours') || ch.docs.find((d) => d.kind === 'td');
  const nCards = s.cards ? [...s.cards.values()].filter((c) => c.chapterKey === ch.key).length : 0;
  // exercices sans énoncé (souvent une fiche de TD prise pour un corrigé) : on dit pourquoi et comment réparer
  const noStmt = ch.exercises.filter((e) => !e.statement).length;
  const suspect = noStmt ? ch.docs.find((d) => !d.si && (d.kind === 'correction' || d.kind === 'hints')) : null;

  // regroupement par section
  const groups = [];
  for (const ex of ch.exercises) {
    const sec = ex.section || 'Exercices';
    let g = groups[groups.length - 1];
    if (!g || g.name !== sec) groups.push((g = { name: sec, items: [] }));
    g.items.push(ex);
  }

  return (
    <div class="chapter-page">
      <Back href="#/library">Bibliothèque</Back>
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">{ch.label}</div>
          <h1>{ch.title || 'Sans titre'}</h1>
        </div>
      </div>

      <div class="card">
        <ProgressBar c={c} />
        <div class="row between wrap" style={{ marginTop: 12, gap: 12 }}>
          <span class="small muted">{plural(c.total, 'exercice')} · {plural(c.mastered, 'maîtrisé')} · {c.new} jamais fait{c.new > 1 ? 's' : ''}</span>
          <label class="row small" style={{ gap: 8, fontWeight: 700 }}>
            <span class="muted">Au programme</span>
            <button class={`switch ${active ? 'on' : ''}`} onClick={() => setChapterActive(ch.key, !active)} aria-pressed={active} />
          </label>
        </div>
        <div class="row wrap" style={{ marginTop: 14, gap: 8 }}>
          {hasMindMap(ch) && <a class="btn small primary" href={`#/mindmap/${encodeURIComponent(ch.key)}`}><Icon name="mindmap" size={16} /> Carte mentale</a>}
          {td && <a class="btn small" href={`#/read/${td.id}`}><Icon name="read" size={16} /> Lire le cours</a>}
          {nCards > 0 && <a class="btn small" href={`#/review/${encodeURIComponent(ch.subjectId)}?chapter=${encodeURIComponent(ch.key)}`}><Icon name="cards" size={16} /> {plural(nCards, 'carte')}</a>}
          {ch.docs.map((d) => (
            <button class="btn small outline" onClick={() => setDocSheet(d)}><Icon name="doc" size={16} /> {KIND_LABEL[d.kind]}</button>
          ))}
        </div>
      </div>

      {ch.exercises.length > 0 && (
        <div class="row between" style={{ margin: '22px 2px 4px' }}>
          <h2>Exercices</h2>
          <button class="btn small ghost" onClick={() => setEdit(!edit)}>{edit ? 'Terminé' : 'Corriger les étoiles'}</button>
        </div>
      )}
      {ch.exercises.length === 0 && (
        <div class="card tint" style={{ marginTop: 18 }}>
          <p class="small muted" style={{ margin: 0 }}>Pas d’exercices dans ce chapitre pour l’instant{nCards ? ' : ses encadrés de cours sont devenus des cartes de révision.' : '.'} Importe la fiche de TD correspondante pour les ajouter.</p>
        </div>
      )}
      {noStmt > 0 && !edit && (
        <div class="card tint ch-missing" style={{ marginTop: 10 }}>
          <p class="small" style={{ margin: 0 }}><b>{noStmt === ch.exercises.length ? 'Aucun énoncé trouvé' : `${noStmt} exercice${noStmt > 1 ? 's' : ''} sans énoncé`}</b> : {noStmt > 1 ? 'ils ne s’ouvrent' : 'il ne s’ouvre'} pas tant que la fiche de TD n’est pas reconnue.{suspect ? ` « ${suspect.name} » est rangé comme ${KIND_LABEL[suspect.kind].toLowerCase()} : si c’est la fiche d’exercices, change son type.` : ' Importe la fiche de TD de ce chapitre.'}</p>
          {suspect && (
            <div class="row wrap" style={{ gap: 8, marginTop: 10 }}>
              <button class="btn small primary" onClick={async (e) => { const b = e.currentTarget; b.disabled = true; await reparseDoc(suspect.id, 'td', { manual: true }); }}><Icon name="doc" size={16} /> C’est la fiche de TD</button>
              <button class="btn small ghost" onClick={() => setDocSheet(suspect)}>Autre type…</button>
            </div>
          )}
        </div>
      )}
      {groups.map((g) => (
        <div>
          <div class="section-title" style={{ marginTop: 18 }}><h3 class="muted" style={{ fontSize: 'var(--fs-base)' }}>{g.name}</h3></div>
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">
              {g.items.map((ex) => {
                const st = s.srs.get(ex.id);
                const [cls, label] = STATUS[statusOf(st, s.today)];
                return (
                  <a class="list-item" href={ex.statement && !edit ? `#/ex/${encodeURIComponent(ex.id)}` : undefined}>
                    <span class={`ex-num ${ex.label ? 'si' : ''}`}>{ex.label ? ex.label.replace(/^Partie (\d+) · /, '$1·') : ex.num}</span>
                    <div class="grow">
                      <div class="small" style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ex.title || (ex.statement ? '' : 'Énoncé manquant')}</div>
                      {edit ? (
                        <div class="stars" style={{ fontSize: 'var(--fs-xl)', gap: 4 }}>
                          {Array.from({ length: ex.scale || 5 }, (_, k) => k + 1).map((i) => <span class={i <= (ex.stars || 0) ? '' : 'off'} style={{ cursor: 'pointer' }} onClick={() => setStarsOverride(ex.id, i)}>★</span>)}
                        </div>
                      ) : (
                        <div class="row" style={{ gap: 8 }}>
                          <Stars n={ex.stars} scale={ex.scale} />
                          <span class="icons-mini">
                            <Icon name="bulb" size={13} class={ex.hint ? 'on' : ''} />
                            <Icon name="key" size={13} class={ex.correction ? 'on2' : ''} />
                          </span>
                        </div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span class={`chip ${cls}`}>{label}</span>
                      {st && cls !== 'due' && <div class="tiny faint" style={{ marginTop: 3 }}>{prettyDay(st.due, s.today)}</div>}
                      {st && st.lastRating != null && RATINGS[st.lastRating] && <div><span class={`ex-last ${RATINGS[st.lastRating].tone}`} title={`Dernière fois : ${RATINGS[st.lastRating].label}`}>{RATINGS[st.lastRating].label}</span></div>}
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      ))}
      {docSheet && <DocSheet doc={s.docs.find((d) => d.id === docSheet.id) || docSheet} onClose={() => setDocSheet(null)} />}
    </div>
  );
}
