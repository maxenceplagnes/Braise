// Synthèse de documents en anglais (écrit de Centrale-Supélec, CCINP, X-ENS) : dossiers
// originaux (articles, graphique, dessin décrit), format et chrono du concours choisi,
// prise de notes par document, compteur de mots, vérifications automatiques, grille de
// correction, corrigé (idées clés, problématique, plan) et correction par Gemini.
import { useMemo, useState } from 'preact/hooks';
import { useStore, saveSynthese, deleteSynthese, addMistake, toast } from '../lib/store.js';
import { SYN_DOSSIERS, SYN_BY_ID, SYN_FORMATS, SYN_METHOD, REPORTING_VERBS, LINKERS } from '../data/syntheses.js';
import { checkSynthese, countWords, SYN_GRID } from '../lib/synthese.js';
import { getGeminiKey, correctSynthese } from '../lib/gemini.js';
import { prettyDay, dayKey } from '../lib/dates.js';
import { useEssayTimer, useDraftSaver } from '../lib/essayTimer.js';
import { Icon } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';

const LEVEL = { facile: '🟢 Facile', moyen: '🟠 Moyen', difficile: '🔴 Difficile' };
const draftKey = (id) => `braise-syn-draft:${id}`;
const readDraft = (id) => { try { return JSON.parse(localStorage.getItem(draftKey(id)) || 'null'); } catch { return null; } };
const writeDraft = (id, v) => { try { if (v) localStorage.setItem(draftKey(id), JSON.stringify(v)); else localStorage.removeItem(draftKey(id)); } catch { /* stockage plein */ } };
const mmss = (s) => { const a = Math.abs(s); const h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60), x = Math.floor(a % 60); return `${s < 0 ? '−' : ''}${h ? `${h} h ` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(x).padStart(2, '0')}`; };
const fmtNote = (n) => String(n).replace('.', ',');

export function Synthese({ arg, sub }) {
  if (arg === 'd' && SYN_BY_ID[sub]) return <Run d={SYN_BY_ID[sub]} key={sub} />;
  if (arg === 'r') return <Result id={sub} />;
  return <Hub />;
}

// ------------------------------------------------------------------ accueil

function Hub() {
  const s = useStore();
  const [method, setMethod] = useState(false);
  const [fmt, setFmt] = useState(() => localStorage.getItem('braise-syn-format') || 'centrale');
  const list = (s.kv.syntheses || []).filter((x) => !x.deleted).sort((a, b) => b.ts - a.ts);
  const graded = list.filter((x) => typeof x.note20 === 'number').slice(0, 5);
  const avg = graded.length ? Math.round((graded.reduce((a, x) => a + x.note20, 0) / graded.length) * 2) / 2 : null;
  const pick = (f) => { setFmt(f); try { localStorage.setItem('braise-syn-format', f); } catch { /* */ } };
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <a class="tiny faint" href="#/colles?s=anglais">← Colle d’anglais</a>
          <div class="eyebrow">Anglais · épreuve écrite</div>
          <h1>Synthèse de documents</h1>
        </div>
      </div>
      <div class="card hero-en">
        <div class="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <span class="deck-ic big-ic"><Icon name="doc" size={24} /></span>
          <div class="grow">
            <h3>Croiser des documents, en anglais</h3>
            <p class="small muted" style={{ marginTop: 4 }}>
              À Centrale, au CCINP et à X-ENS, l’écrit d’anglais commence par une synthèse : un dossier de documents (articles, graphique, dessin), une problématique,
              un plan qui confronte les documents, sans avis personnel, en un nombre de mots imposé.
            </p>
          </div>
        </div>
        <div class="row wrap" style={{ marginTop: 14, gap: 8 }}>
          <button class="btn ghost" onClick={() => setMethod(true)}><Icon name="bulb" size={17} /> Méthode</button>
        </div>
        {avg != null && <p class="tiny muted" style={{ margin: '12px 0 0' }}>Moyenne de tes {graded.length} dernières synthèses corrigées : <b>{fmtNote(avg)}/20</b></p>}
      </div>

      <div>
        <div class="section-title"><h2>Format</h2></div>
        <div class="stack" style={{ gap: 8 }}>
          {Object.entries(SYN_FORMATS).map(([k, f]) => (
            <button class={`th-mode ${fmt === k ? 'on' : ''}`} onClick={() => pick(k)} aria-pressed={fmt === k}>
              <b>{f.name} · {f.words} mots</b>
              <span class="tiny muted">{f.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div class="section-title"><h2>Dossiers</h2><span class="tiny faint">{SYN_DOSSIERS.length}</span></div>
        <div class="card" style={{ padding: '4px 14px' }}>
          <div class="list">
            {SYN_DOSSIERS.map((d) => {
              const n = list.filter((x) => x.dossierId === d.id).length;
              return (
                <a class="list-item" href={`#/synthese/d/${d.id}?f=${fmt}`}>
                  <div class="grow" style={{ minWidth: 0 }}>
                    <div class="small"><b>{d.title}</b></div>
                    <div class="tiny faint">{d.topic} · {d.docs.length} documents · {LEVEL[d.level]}</div>
                  </div>
                  {n > 0 && <span class="chip done">{n} essai{n > 1 ? 's' : ''}</span>}
                </a>
              );
            })}
          </div>
        </div>
        <p class="tiny faint">Dossiers d’entraînement écrits pour Epsilon (journaux et chiffres fictifs), un peu plus courts qu’au concours.</p>
      </div>

      {list.length > 0 && (
        <div>
          <div class="section-title"><h2>Mes synthèses</h2></div>
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">
              {list.slice(0, 20).map((x) => (
                <a class="list-item" href={`#/synthese/r/${x.id}`}>
                  <div class="grow" style={{ minWidth: 0 }}>
                    <div class="small"><b>{SYN_BY_ID[x.dossierId]?.title || 'Synthèse'}</b></div>
                    <div class="tiny faint">{prettyDay(dayKey(x.ts))} · {SYN_FORMATS[x.format]?.name} · {x.words} mots</div>
                  </div>
                  {typeof x.note20 === 'number' && <span class="chip done">{fmtNote(x.note20)}/20</span>}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {method && (
        <Sheet onClose={() => setMethod(false)}>
          <h3>La synthèse, pas à pas</h3>
          {SYN_METHOD.map(([t, x]) => <div style={{ marginBottom: 10 }}><b class="small">{t}</b><p class="small" style={{ margin: '2px 0 0' }}>{x}</p></div>)}
          <div class="eyebrow" style={{ margin: '8px 0 4px' }}>Verbes pour rapporter</div>
          <p class="small" style={{ margin: 0 }}>{REPORTING_VERBS.join(', ')}</p>
          <div class="eyebrow" style={{ margin: '8px 0 4px' }}>Liens logiques</div>
          <p class="small">{LINKERS.join(', ')}</p>
          <button class="btn block" onClick={() => setMethod(false)}>Fermer</button>
        </Sheet>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ documents

function Chart({ chart }) {
  const all = chart.series.flatMap(([, pts]) => pts.map(([, v]) => v));
  const max = Math.max(...all);
  return (
    <div class="syn-chart" role="img" aria-label={chart.unit}>
      {chart.series.map(([name, pts]) => (
        <div style={{ marginBottom: 10 }}>
          {chart.series.length > 1 && <div class="tiny"><b>{name}</b></div>}
          {pts.map(([k, v]) => (
            <div class="syn-bar">
              <span class="syn-k">{k}</span>
              <span class="syn-track"><span style={{ width: `${(v / max) * 100}%` }} /></span>
              <span class="syn-v">{v}</span>
            </div>
          ))}
        </div>
      ))}
      <div class="tiny faint">Unit: {chart.unit}</div>
    </div>
  );
}

export function Doc({ doc }) {
  return (
    <div class="card syn-doc">
      <div class="eyebrow">{doc.label}{doc.kind === 'chart' ? ' · chart' : doc.kind === 'cartoon' ? ' · cartoon' : ''}</div>
      <h3 style={{ margin: '2px 0 2px' }}>{doc.title}</h3>
      <div class="tiny faint" style={{ marginBottom: 8 }}>{doc.source}</div>
      {doc.chart && <><Chart chart={doc.chart} /><p class="small" style={{ margin: '6px 0 0' }}><i>{doc.caption}</i></p></>}
      {doc.text && (doc.kind === 'cartoon'
        ? <p class="small syn-cartoon">{doc.text}</p>
        : doc.text.split(/\n\s*\n/).map((p) => <p class="syn-p">{p}</p>))}
    </div>
  );
}

// ------------------------------------------------------------------ épreuve

function Run({ d }) {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const saved = readDraft(d.id);
  const [format, setFormat] = useState(saved?.format || (SYN_FORMATS[q.get('f')] ? q.get('f') : 'centrale'));
  const F = SYN_FORMATS[format];
  const [tab, setTab] = useState('docs');
  const [title, setTitle] = useState(saved?.title || '');
  const [text, setText] = useState(saved?.text || '');
  const [notes, setNotes] = useState(saved?.notes || {});
  const [chrono, setChrono] = useState(saved?.chrono ?? true);
  const clock = useEssayTimer(saved);
  const save = useDraftSaver((x) => writeDraft(d.id, x), () => ({ format, title, text, notes, chrono, secs: clock.secs() }), [format, title, text, notes, chrono]);
  const left = F.mins * 60 - clock.secs();
  const n = countWords(text);
  const lo = Math.round(F.words * (1 - F.tol)), hi = Math.round(F.words * (1 + F.tol));
  const finish = () => {
    if (n < 20) { toast({ icon: '✍️', title: 'Synthèse trop courte', text: 'Écris au moins quelques phrases.' }); return; }
    const checks = checkSynthese({ title, text, dossier: d, format: F });
    const item = saveSynthese({ dossierId: d.id, format, title, text, notes, words: n, secs: clock.secs(), checks });
    save.stop();
    writeDraft(d.id, null);
    location.hash = `#/synthese/r/${item.id}`;
  };
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <a class="tiny faint" href="#/synthese">← Synthèse</a>
          <div class="eyebrow">{F.name} · {F.words} mots</div>
          <h1>{d.title}</h1>
        </div>
      </div>
      <div class="row wrap" style={{ gap: 8 }}>
        {chrono ? <span class={`timer ${left < 0 ? 'warn' : ''}`}><Icon name="clock" size={15} /> {mmss(left)}</span> : <span class="tiny faint">Sans chrono</span>}
        {chrono && (clock.on
          ? <button class="btn ghost small" onClick={() => { clock.pause(); save(); }}>Pause</button>
          : <button class="btn outline small" onClick={clock.start}><Icon name="play" size={14} /> {clock.secs() ? 'Reprendre' : 'Démarrer'}</button>)}
        {chrono && clock.secs() > 0 && <button class="btn ghost small" onClick={() => { clock.reset(); save(); }}>Remettre à zéro</button>}
        <button class="btn ghost small" onClick={() => setChrono((c) => !c)}>{chrono ? 'Couper le chrono' : 'Chrono'}</button>
        <select class="field syn-fmt" value={format} onChange={(e) => setFormat(e.currentTarget.value)} aria-label="Format">
          {Object.entries(SYN_FORMATS).map(([k, f]) => <option value={k}>{f.name} ({f.words} mots)</option>)}
        </select>
      </div>
      <div class="subtabs">
        <button class={tab === 'docs' ? 'on' : ''} onClick={() => setTab('docs')}>📄 Dossier</button>
        <button class={tab === 'notes' ? 'on' : ''} onClick={() => setTab('notes')}>🗒️ Notes</button>
        <button class={tab === 'write' ? 'on' : ''} onClick={() => setTab('write')}>✍️ Ma synthèse</button>
      </div>
      {tab === 'docs' && <div class="stack syn-docs">{d.docs.map((x) => <Doc doc={x} />)}</div>}
      {tab === 'notes' && (
        <div class="stack">
          <p class="tiny muted" style={{ margin: 0 }}>Pour chaque document : nature, source, idée centrale, ton. Puis les points communs et désaccords.</p>
          {[...d.docs.map((x) => [x.label, `${x.label} — ${x.title}`]), ['links', 'Points communs, désaccords, problématique']].map(([k, label]) => (
            <div>
              <label class="tiny faint">{label}</label>
              <textarea class="field" rows={k === 'links' ? 4 : 3} value={notes[k] || ''} onInput={(e) => { clock.start(); setNotes({ ...notes, [k]: e.currentTarget.value }); }} />
            </div>
          ))}
        </div>
      )}
      {tab === 'write' && (
        <div class="stack">
          <input class="field" placeholder={F.title ? 'Title (required)' : 'Title'} value={title} onInput={(e) => { clock.start(); setTitle(e.currentTarget.value); }} maxLength={140} aria-label="Titre" lang="en" />
          <textarea class="field syn-ta" rows={18} lang="en" spellcheck={false} value={text} onInput={(e) => { clock.start(); setText(e.currentTarget.value); }} placeholder="Introduction (documents, problématique, plan)…" aria-label="Ta synthèse" />
          <div class="row" style={{ gap: 10 }}>
            <span class={`chip ${n >= lo && n <= hi ? 'done' : n > hi ? 'due' : 'new'}`}>{n} mots</span>
            <span class="tiny faint grow">attendu : {lo} à {hi}</span>
          </div>
          <div class="syn-gauge"><span style={{ width: `${Math.min(100, (n / hi) * 100)}%` }} class={n > hi ? 'over' : n >= lo ? 'ok' : ''} /></div>
        </div>
      )}
      <button class="btn primary block" onClick={finish}><Icon name="check" size={17} /> J’ai fini : correction</button>
      <p class="tiny faint" style={{ textAlign: 'center', margin: 0 }}>Le chrono part quand tu commences à écrire, ou avec « Démarrer » pour compter la lecture du dossier. Ton brouillon est gardé sur cet appareil.</p>
    </div>
  );
}

// ------------------------------------------------------------------ correction

function Result({ id }) {
  const s = useStore();
  const it = (s.kv.syntheses || []).find((x) => x.id === id && !x.deleted);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [showDocs, setShowDocs] = useState(false);
  if (!it) return <div class="card"><p>Synthèse introuvable.</p><a class="btn" href="#/synthese">Retour</a></div>;
  const d = SYN_BY_ID[it.dossierId];
  const F = SYN_FORMATS[it.format] || SYN_FORMATS.centrale;
  const c = it.checks || checkSynthese({ title: it.title, text: it.text, dossier: d, format: F });
  const grid = it.grid || {};
  const self = SYN_GRID.reduce((a, [k]) => a + (grid[k] ?? 0), 0);
  const setGrid = (k, v) => {
    const g = { ...grid, [k]: v };
    const done = SYN_GRID.every(([x]) => typeof g[x] === 'number');
    saveSynthese({ ...it, grid: g, ...(done && !it.ai ? { note20: SYN_GRID.reduce((a, [x]) => a + g[x], 0) } : {}) });
  };
  const ask = async () => {
    setBusy(true); setErr('');
    try {
      const ai = await correctSynthese({ dossier: d, format: F, title: it.title, text: it.text });
      saveSynthese({ ...it, ai, note20: ai.note20 });
    } catch (e) { setErr(String(e?.message || e)); }
    finally { setBusy(false); }
  };
  const toCarnet = (f) => {
    addMistake({ subjectId: 'anglais', type: 'redaction', text: `Synthèse : « ${f.extrait} » → ${f.correction}${f.explication ? ` (${f.explication})` : ''}`, src: `synthese:${it.id}` });
    toast({ icon: '📒', title: 'Ajouté au carnet d’erreurs', text: f.correction });
  };
  const Check = ({ ok, children }) => <div class={`syn-check ${ok ? 'ok' : 'ko'}`}><span>{ok ? '✓' : '!'}</span><div class="small grow">{children}</div></div>;
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <a class="tiny faint" href="#/synthese">← Synthèse</a>
          <div class="eyebrow">{F.name} · {prettyDay(dayKey(it.ts))}</div>
          <h1>{d?.title || 'Synthèse'}</h1>
        </div>
      </div>
      {typeof it.note20 === 'number' && <div class="card tint row" style={{ gap: 10 }}><b class="grow">Note {it.ai ? 'Gemini' : 'de ta grille'}</b><span class="chip done">{fmtNote(it.note20)}/20</span></div>}

      <div class="card">
        <div class="eyebrow" style={{ marginBottom: 6 }}>Vérifications automatiques</div>
        <Check ok={c.length}>{c.words} mots pour {c.lo} à {c.hi} attendus{c.length ? '' : c.words < c.lo ? ' : trop court' : ' : trop long (au concours, des points sont retirés)'}</Check>
        <Check ok={c.title}>{c.title ? 'Un titre' : 'Pas de titre (exigé pour ce format)'}</Check>
        <Check ok={c.allDocs}>{c.allDocs ? 'Tous les documents sont mentionnés' : `Documents jamais nommés : ${c.docsCited.map((x, i) => (x ? null : i + 1)).filter(Boolean).join(', ')}`}</Check>
        <Check ok={c.neutral}>{c.neutral ? 'Pas d’avis personnel repéré' : `Avis personnel à supprimer : ${c.firstPerson.map((x) => `« ${x} »`).join(', ')}`}</Check>
        <Check ok={c.noCopy}>{c.noCopy ? 'Pas de recopiage des documents' : <>Passages recopiés (reformule) : {c.copied.slice(0, 3).map((x) => <i>« {x} » </i>)}</>}</Check>
        <Check ok={c.structured}>{c.paragraphs} paragraphe{c.paragraphs > 1 ? 's' : ''}{c.structured ? '' : ' : sépare introduction, parties et conclusion'}</Check>
        <Check ok={c.varied}>{c.linkers.length} lien{c.linkers.length > 1 ? 's' : ''} logique{c.linkers.length > 1 ? 's' : ''}, {c.reportingVerbs.length} verbe{c.reportingVerbs.length > 1 ? 's' : ''} pour rapporter{c.varied ? '' : ' : varie davantage'}</Check>
        <Check ok={c.question}>{c.question ? 'Une problématique en question' : 'Pas de question : formule ta problématique'}</Check>
      </div>

      <div class="card">
        <div class="eyebrow" style={{ marginBottom: 6 }}>Ta grille (sur 5 chacun)</div>
        {SYN_GRID.map(([k, label, help]) => (
          <div style={{ marginBottom: 10 }}>
            <div class="small"><b>{label}</b> <span class="tiny faint">{help}</span></div>
            <div class="row wrap" style={{ gap: 4, marginTop: 4 }}>
              {[0, 1, 2, 3, 4, 5].map((v) => <button class={`chip-btn ${grid[k] === v ? 'on' : ''}`} onClick={() => setGrid(k, v)} aria-label={`${label} : ${v} sur 5`}>{v}</button>)}
            </div>
          </div>
        ))}
        {SYN_GRID.every(([k]) => typeof grid[k] === 'number') && <p class="tiny muted" style={{ margin: 0 }}>Total de ta grille : {self}/20</p>}
      </div>

      {it.ai ? <AiReport ai={it.ai} onCarnet={toCarnet} /> : (
        <div class="card">
          {getGeminiKey()
            ? <button class="btn outline" disabled={busy} onClick={ask}>{busy ? <><span class="spinner" /> Correction…</> : <><Icon name="sparkle" size={16} /> Correction par Gemini</>}</button>
            : <p class="small muted" style={{ margin: 0 }}>Avec ta clé Gemini gratuite, ta synthèse est notée critère par critère et chaque faute de langue est relevée. <a href="#/settings?p=ia">Ajouter ma clé</a></p>}
          {err && <p class="small warn">{err}</p>}
        </div>
      )}

      <div class="card ph-model">
        <div class="eyebrow" style={{ marginBottom: 6 }}>Corrigé : idées clés</div>
        <ul class="m-list">{d.keys.map(([k, v]) => <li class="small"><b>{k}</b> : {v}</li>)}</ul>
        <div class="eyebrow" style={{ margin: '10px 0 4px' }}>Une problématique possible</div>
        <p class="small" style={{ margin: 0 }} lang="en"><i>{d.problematique}</i></p>
        <div class="eyebrow" style={{ margin: '10px 0 4px' }}>Un plan possible</div>
        {d.plan.map(([t, x], i) => <p class="small" style={{ margin: '0 0 4px' }} lang="en"><b>{['I', 'II', 'III'][i]}. {t}</b> — {x}</p>)}
        <div class="eyebrow" style={{ margin: '10px 0 4px' }}>Vocabulaire</div>
        <p class="small" style={{ margin: 0 }}>{d.vocab.map(([en, fr]) => <><b lang="en">{en}</b> ({fr}) · </>)}</p>
      </div>

      <div class="card">
        <div class="eyebrow" style={{ marginBottom: 6 }}>Ta synthèse</div>
        {it.title && <h3 lang="en" style={{ margin: '0 0 6px' }}>{it.title}</h3>}
        <pre class="ph-text" lang="en">{it.text}</pre>
      </div>
      <button class="btn ghost" onClick={() => setShowDocs((x) => !x)}><Icon name="doc" size={16} /> {showDocs ? 'Cacher' : 'Revoir'} le dossier</button>
      {showDocs && d.docs.map((x) => <Doc doc={x} />)}
      <div class="row wrap" style={{ gap: 8 }}>
        <a class="btn outline" href={`#/synthese/d/${d.id}?f=${it.format}`}><Icon name="refresh" size={16} /> Refaire</a>
        <button class="btn ghost" onClick={() => { if (confirm('Supprimer cette synthèse ?')) { deleteSynthese(it.id); location.hash = '#/synthese'; } }}><Icon name="trash" size={16} /> Supprimer</button>
      </div>
    </div>
  );
}

function AiReport({ ai, onCarnet }) {
  return (
    <div class="card tint">
      <div class="row" style={{ gap: 8 }}><b class="grow">Correction Gemini</b><span class="chip done">{fmtNote(ai.note20)}/20</span></div>
      {ai.bilan && <p class="small" style={{ margin: '6px 0 0' }}>{ai.bilan}</p>}
      <div class="stack" style={{ gap: 6, marginTop: 10 }}>
        {ai.criteres.map((x) => <div class="small"><b>{x.nom}</b> · {fmtNote(x.note)}/5 <span class="muted">— {x.commentaire}</span></div>)}
      </div>
      {ai.fautes.length > 0 && (
        <>
          <div class="eyebrow" style={{ margin: '12px 0 4px' }}>Fautes de langue</div>
          {ai.fautes.map((f) => (
            <div class="ph-rem row" style={{ gap: 8, alignItems: 'flex-start' }}>
              <div class="grow">
                <div class="small" lang="en"><s class="faint">{f.extrait}</s> → <b>{f.correction}</b></div>
                {f.explication && <div class="tiny muted">{f.explication}</div>}
              </div>
              <button class="btn icon ghost" aria-label="Ajouter au carnet d’erreurs" title="Carnet d’erreurs" onClick={() => onCarnet(f)}><Icon name="plus" size={15} /></button>
            </div>
          ))}
        </>
      )}
      {ai.conseils.length > 0 && <><div class="eyebrow" style={{ margin: '12px 0 4px' }}>Conseils</div><ul class="m-list">{ai.conseils.map((x) => <li class="small">{x}</li>)}</ul></>}
      <p class="tiny faint" style={{ margin: '8px 0 0' }}>Note indicative ({ai.model}).</p>
    </div>
  );
}
