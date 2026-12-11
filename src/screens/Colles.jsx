// Onglet « Colle » : maths (programme de la semaine, démonstrations, exercices),
// physique (chapitres au choix), anglais (articles d'actualité), français (textes de réflexion) et suivi.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  useStore, programmes, programmeById, programmeChapters, setProgrammeChapters, importProgrammePdf,
  saveProgramme, deleteProgramme, saveColle, updateSettings, toast,
} from '../lib/store.js';
import { currentProgramme, demoHistory, demoLevel, isNextWeek } from '../lib/sciColle.js';
import { matchTopics, bankProgramme } from '../lib/courseQuestion.js';
import { db } from '../lib/db.js';
import { dayKey } from '../lib/dates.js';
import { Icon } from '../components/Icon.jsx';
import { MathText } from '../components/MathText.jsx';
import { Crop } from '../components/Crop.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { ColleHub, ColleHistory, subjLabel } from './English.jsx';
import { printProgramme } from '../components/PrintDocs.jsx';
import { FrenchHub } from './Francais.jsx';

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const short = (d) => { if (!d) return ''; const [, m, j] = d.split('-').map(Number); return `${j} ${MONTHS[m - 1]}`; };
export const weekLabel = (p) => (p.from && p.to ? `du ${short(p.from)} au ${short(p.to)}` : '');
export const progName = (p) => `${p.num ? `Colle ${p.num}` : 'Programme'}`;
const LEVEL = { new: ['new', 'À voir'], due: ['due', 'Pas sue'], learning: ['learning', 'Hésitante'], mastered: ['mastered', 'Sue'] };

/** Matières à colle hors maths et anglais (pas d'informatique : il n'y a pas de colle d'info en MPSI). */
const COLLE_SCI = ['physique', 'chimie', 'si'];
export function sciSubjects(s) {
  const ids = new Set(s.library.chapters.filter((c) => COLLE_SCI.includes(c.subjectId) && c.exercises.some((e) => e.statement)).map((c) => c.subjectId));
  ids.add('physique');
  return COLLE_SCI.filter((id) => ids.has(id));
}

function useHasBlob(id, wanted = true) {
  const [has, setHas] = useState(null);
  useEffect(() => { if (!wanted) { setHas(false); return; } db.get('blobs', id).then((b) => setHas(!!b)).catch(() => setHas(false)); }, [id, wanted]);
  return has;
}

/** Énoncé d'une démonstration : formules (programme intégré) ou zone du PDF importé. */
export function DemoStatement({ prog, demo }) {
  const hasPdf = useHasBlob(prog.id, !!demo.segments?.length);
  const part = useMemo(() => ({ docId: prog.id, segments: demo.segments }), [prog.id, demo]);
  if (demo.segments?.length && hasPdf === null) return <div class="skeleton" style={{ height: 60 }} />;
  if (demo.segments?.length && hasPdf) return <Crop part={part} />;
  return <MathText text={demo.statement} class="demo-st" />;
}

export function Colles({ query }) {
  const [tab, setTab] = useState(() => query.get('s') || localStorage.getItem('braise-colle-tab') || 'maths');
  useEffect(() => { const q = query.get('s'); if (q && q !== tab) setTab(q); }, [query.get('s')]);
  const go = (t) => { setTab(t); localStorage.setItem('braise-colle-tab', t); history.replaceState(null, '', `#/colles?s=${t}`); };
  // onglets plus larges que l'écran du téléphone : on garde l'onglet actif visible
  const bar = useRef(null);
  useEffect(() => {
    const el = bar.current, on = el?.querySelector('button.on');
    if (el && on && el.scrollWidth > el.clientWidth) el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
  }, [tab]);
  return (
    <div>
      <div class="page-head">
        <div>
          <div class="eyebrow">Colles</div>
          <h1>{tab === 'suivi' ? 'Mon suivi' : 'Prépare tes colles'}</h1>
        </div>
      </div>
      <div class="subtabs colle-tabs" ref={bar}>
        <button class={tab === 'maths' ? 'on' : ''} onClick={() => go('maths')}>📐 Maths</button>
        <button class={tab === 'physique' ? 'on' : ''} onClick={() => go('physique')}>⚛️ Physique</button>
        <button class={tab === 'anglais' ? 'on' : ''} onClick={() => go('anglais')}>🇬🇧 Anglais</button>
        <button class={tab === 'francais' ? 'on' : ''} onClick={() => go('francais')}>📖 Français</button>
        <button class={tab === 'info' ? 'on' : ''} onClick={() => go('info')}>💻 Info</button>
        <button class={tab === 'suivi' ? 'on' : ''} onClick={() => go('suivi')}><Icon name="history" size={16} /> Suivi</button>
      </div>
      {tab === 'maths' ? <MathsSection /> : tab === 'physique' ? <PhysicsSection /> : tab === 'anglais' ? <ColleHub /> : tab === 'francais' ? <FrenchHub /> : tab === 'info' ? <InfoTab /> : <ColleHistory />}
    </div>
  );
}

// ---------------- Informatique (pas de colle : de l'entraînement Python et SQL) ----------------
function InfoTab() {
  const s = useStore();
  const ok = (s.kv.itc || []).filter((x) => x.ok).length;
  return (
    <div class="stack">
      <a class="card click itc-hero" href="#/info" style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>
        <div class="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <span class="deck-ic big-ic itc-big">🐍</span>
          <div class="grow">
            <h3>Informatique : Python & SQL</h3>
            <p class="small muted" style={{ marginTop: 4 }}>Il n’y a pas de colle d’info, mais l’épreuve d’informatique compte aux concours. Fiches de cours et 65 exercices corrigés aussitôt par des tests (bases, listes, tris, récursivité, graphes, programmation dynamique, SQL…). Python tourne sur ton appareil, même hors ligne.</p>
            {ok > 0 && <p class="tiny muted" style={{ margin: '6px 0 0' }}>{ok} exercice{ok > 1 ? 's' : ''} réussi{ok > 1 ? 's' : ''}</p>}
          </div>
          <Icon name="chevron" size={18} />
        </div>
      </a>
      <div class="row wrap" style={{ gap: 8 }}>
        <a class="btn outline" href="#/info/bac"><Icon name="edit" size={16} /> Bac à sable Python</a>
        <a class="btn ghost" href="#/info/sql"><Icon name="doc" size={16} /> SQL</a>
        <a class="btn ghost" href="#/concours/e/info">🏁 Épreuve de concours blanc</a>
      </div>
    </div>
  );
}

// ---------------- Maths ----------------
function demoStats(prog, hist) {
  const lv = prog.demos.map((d) => demoLevel(hist.get(`${prog.id}:${d.id}`)));
  return { total: lv.length, mastered: lv.filter((l) => l === 'mastered').length, seen: lv.filter((l) => l !== 'new').length };
}

function ProgRow({ p, hist, current }) {
  const st = demoStats(p, hist);
  return (
    <a class="list-item prog-row" href={`#/prog/${encodeURIComponent(p.id)}`}>
      <span class={`prog-num ${current ? 'on' : ''}`}>{p.num ?? '•'}</span>
      <div class="grow" style={{ minWidth: 0 }}>
        <div class="small art-title">{p.title}</div>
        <div class="tiny faint">{[weekLabel(p), `${st.mastered}/${st.total} démo${st.total > 1 ? 's' : ''} sue${st.mastered > 1 ? 's' : ''}`].filter(Boolean).join(' · ')}</div>
      </div>
      {current && <span class="chip new">cette semaine</span>}
    </a>
  );
}

function ImportProgramme({ subject = 'maths', label = 'Importer un programme (PDF)' }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [write, setWrite] = useState(false);
  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setBusy(true);
    try {
      const p = await importProgrammePdf(f, subject);
      toast({ icon: '📄', title: `${progName(p)} importée`, text: `${p.demos.length} démonstration${p.demos.length > 1 ? 's' : ''} trouvée${p.demos.length > 1 ? 's' : ''}` });
      location.hash = `#/prog/${encodeURIComponent(p.id)}`;
    } catch (err) {
      console.error(err);
      toast({ icon: '⚠️', title: 'Lecture impossible', text: 'Ce PDF n’a pas pu être lu. Tu peux écrire le programme à la main.' });
    } finally { setBusy(false); }
  };
  return (
    <div class="row wrap" style={{ gap: 8 }}>
      <input ref={input} type="file" accept="application/pdf" hidden onChange={onFile} />
      <button class="btn outline small" disabled={busy} onClick={() => input.current.click()}><Icon name="upload" size={16} /> {busy ? 'Lecture…' : label}</button>
      <button class="btn ghost small" onClick={() => setWrite(true)}><Icon name="edit" size={16} /> L’écrire à la main</button>
      {write && <ProgrammeEditor subject={subject} onClose={() => setWrite(false)} />}
    </div>
  );
}

function QcmCard() {
  return (
    <a class="card click row exam-card" href="#/qcm" style={{ gap: 14 }}>
      <span class="deck-ic big-ic"><Icon name="check" size={22} /></span>
      <div class="grow">
        <h3>QCM de cours</h3>
        <div class="small muted">Comme les QCM du prof : 10 questions inédites par chapitre, même pour ceux qu’il n’a pas encore faits. Barème +2 / −2/3, note sur 20 et corrigé commenté.</div>
      </div>
      <Icon name="play" size={16} fill stroke={0} />
    </a>
  );
}

function GammesCard({ tab }) {
  const phys = tab === 'physique';
  return (
    <a class="card click row exam-card" href={`#/gammes?tab=${tab}`} style={{ gap: 14 }}>
      <span class="deck-ic big-ic"><Icon name="bolt" size={22} /></span>
      <div class="grow">
        <h3>{phys ? 'Physique express' : 'Gammes de calcul'}</h3>
        <div class="small muted">{phys ? 'Unités, homogénéité, ordres de grandeur et constantes à connaître : des QCM rapides.' : 'Dérivées, primitives, DL, limites, complexes, matrices… des séries chronométrées de 2 à 10 minutes.'}</div>
      </div>
      <Icon name="play" size={16} fill stroke={0} />
    </a>
  );
}

function ExamCard({ subject }) {
  return (
    <a class="card click row exam-card" href={`#/exam?subject=${encodeURIComponent(subject)}`} style={{ gap: 14 }}>
      <span class="deck-ic big-ic"><Icon name="clock" size={22} /></span>
      <div class="grow">
        <h3>Épreuve chronométrée</h3>
        <div class="small muted">Exercices tirés au hasard, temps limité, ni indication ni corrigé avant la fin. Comme un DS.</div>
      </div>
      <Icon name="play" size={16} fill stroke={0} />
    </a>
  );
}

function MethodesCard({ subject }) {
  const due = useStore((s) => (s.kv.declics || []).filter((d) => !d.deleted && (d.due || 0) <= Date.now()).length);
  return (
    <a class="card click row exam-card dc-entry" href={`#/methodes?s=${subject}`} style={{ gap: 14 }}>
      <span class="deck-ic big-ic"><Icon name="bulb" size={22} /></span>
      <div class="grow">
        <h3>Méthodes déclic</h3>
        <div class="small muted">« Quand je vois ça, je pense à ça » : les réflexes qui débloquent les exercices, reliés à tes chapitres et à tes exercices ratés.{due ? ` ${due} à réviser.` : ''}</div>
      </div>
      <Icon name="chevron" size={18} />
    </a>
  );
}

function ConcoursCard() {
  return (
    <a class="card click row exam-card cb-entry" href="#/concours" style={{ gap: 14 }}>
      <span class="deck-ic big-ic">🏁</span>
      <div class="grow">
        <h3>Concours blanc</h3>
        <div class="small muted">Une vraie épreuve de 1 h à 4 h par matière (maths, physique, info, français, anglais), barème sur 20, puis ta moyenne coefficientée.</div>
      </div>
      <Icon name="chevron" size={18} />
    </a>
  );
}

function MathsSection() {
  const s = useStore();
  const progs = programmes('maths');
  const hist = useMemo(() => demoHistory(s.kv.colles), [s.kv.colles]);
  const cur = currentProgramme(progs, s.today);
  const st = cur && demoStats(cur, hist);
  const chs = cur ? programmeChapters(cur) : [];
  const nEx = chs.reduce((a, k) => a + (s.library.chapterMap.get(k)?.exercises.filter((e) => e.statement).length || 0), 0);
  return (
    <div class="stack colle-cols">
      {cur ? (
        <div class="card hero-en">
          <div class="eyebrow">{progName(cur)} · {isNextWeek(cur, s.today) ? 'semaine prochaine · à préparer ce week-end' : cur.from && cur.from <= s.today && s.today <= cur.to ? 'cette semaine' : weekLabel(cur)}</div>
          <h2 style={{ marginTop: 4 }}>{cur.title}</h2>
          <div class="row wrap small muted" style={{ gap: 10, marginTop: 6 }}>
            <span>✍️ {st.mastered}/{st.total} démos sues</span>
            <span>📝 {nEx ? `${nEx} exercices de ta fiche` : cur.bank?.length ? `${cur.bank.length} exercices types` : 'aucun exercice lié'}</span>
          </div>
          <div class="meter-sm" style={{ marginTop: 10, width: '100%' }}><i style={{ width: `${(st.mastered / Math.max(1, st.total)) * 100}%` }} /></div>
          <div class="row wrap" style={{ marginTop: 14, gap: 8 }}>
            <a class="btn primary" href={`#/sci?prog=${encodeURIComponent(cur.id)}`}><Icon name="mic" size={17} /> Lancer une colle</a>
            <a class="btn outline" href={`#/prog/${encodeURIComponent(cur.id)}`}><Icon name="doc" size={17} /> Programme & démos</a>
          </div>
        </div>
      ) : (
        <div class="card tint small">Aucun programme de colle. Importe le PDF de ton professeur pour commencer.</div>
      )}
      <ExamCard subject="maths" />
      <ConcoursCard />
      <MethodesCard subject="maths" />
      <QcmCard />
      <GammesCard tab="maths" />
      <div>
        <div class="section-title"><h2>Programmes de colle</h2><span class="tiny faint">{progs.length}</span></div>
        {progs.length > 0 && (
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">{progs.map((p) => <ProgRow p={p} hist={hist} current={cur?.id === p.id} />)}</div>
          </div>
        )}
        <p class="tiny faint" style={{ margin: '10px 2px' }}>Chaque semaine, importe le PDF du programme de colle : Epsilon y retrouve les démonstrations à connaître et les relie au chapitre de ta bibliothèque.</p>
        <ImportProgramme subject="maths" />
      </div>
    </div>
  );
}

// ---------------- Page d'un programme ----------------
export function ProgrammePage({ id }) {
  const s = useStore();
  const prog = programmeById(id);
  const hist = useMemo(() => demoHistory(s.kv.colles), [s.kv.colles]);
  const [open, setOpen] = useState(null);
  const [links, setLinks] = useState(false);
  const [edit, setEdit] = useState(false);
  const [bankOpen, setBankOpen] = useState(null);
  const hasPdf = useHasBlob(id, !!prog?.progSegments?.length);
  if (!prog) return <div><a class="btn ghost small" href="#/colles?s=maths" style={{ marginLeft: -10 }}><Icon name="back" size={18} /> Colles</a><p class="muted">Programme introuvable.</p></div>;
  const back = `#/colles?s=${prog.subject === 'maths' || !prog.subject ? 'maths' : 'physique'}`;
  const chs = programmeChapters(prog).map((k) => s.library.chapterMap.get(k)).filter(Boolean);
  const builtin = !String(prog.id).startsWith('prog:');
  return (
    <div class="stack">
      <div>
        <a class="btn ghost small" href={back} style={{ marginLeft: -10 }}><Icon name="back" size={18} /> Colles</a>
        <div class="eyebrow" style={{ marginTop: 8 }}>{subjLabel(prog.subject || 'maths', s)} · {progName(prog)}{prog.from ? ` · semaine ${weekLabel(prog)}` : ''}</div>
        <h1 class="art-h1">{prog.title}</h1>
        <div class="row wrap" style={{ gap: 8, marginTop: 12 }}>
          <a class="btn primary" href={`#/sci?prog=${encodeURIComponent(prog.id)}`}><Icon name="mic" size={17} /> Lancer une colle</a>
          {!builtin && <button class="btn outline" onClick={() => setEdit(true)}><Icon name="edit" size={16} /> Modifier</button>}
          <button class="btn ghost" onClick={() => printProgramme(prog, `${subjLabel(prog.subject || 'maths', s).replace(/^\S+\s/, '')} · ${progName(prog)}${prog.from ? ` · semaine ${weekLabel(prog)}` : ''}`)}><Icon name="print" size={16} /> Imprimer</button>
        </div>
      </div>

      <div>
        <div class="section-title"><h2>Démonstrations à connaître</h2><span class="tiny faint">{prog.demos.length}</span></div>
        <div class="card" style={{ padding: '4px 14px' }}>
          <div class="list">
            {prog.demos.map((d, i) => {
              const lv = LEVEL[demoLevel(hist.get(`${prog.id}:${d.id}`))];
              return (
                <button class="list-item as-btn" onClick={() => setOpen(d)}>
                  <span class="ex-num" style={{ minWidth: 30 }}>{i + 1}</span>
                  <div class="grow" style={{ minWidth: 0 }}><MathText text={d.title} class="demo-title" /></div>
                  <span class={`chip ${lv[0]}`}>{lv[1]}</span>
                </button>
              );
            })}
          </div>
        </div>
        {!prog.demos.length && <div class="card tint small muted">Aucune démonstration trouvée dans ce programme. Tu peux les ajouter avec « Modifier ».</div>}
      </div>

      <div>
        <div class="section-title"><h2>Exercices</h2><button class="btn ghost small" onClick={() => setLinks(true)}><Icon name="link" size={15} /> Chapitres liés</button></div>
        {chs.length ? (
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">
              {chs.map((ch) => (
                <a class="list-item" href={`#/chapter/${encodeURIComponent(ch.key)}`}>
                  <span class="card-mini"><Icon name="book" size={15} /></span>
                  <div class="grow"><div class="small" style={{ fontWeight: 800 }}>{ch.label}{ch.title ? ` · ${ch.title}` : ''}</div><div class="tiny faint">{ch.exercises.filter((e) => e.statement).length} exercices</div></div>
                </a>
              ))}
            </div>
          </div>
        ) : (
          <div class="card tint small">
            Aucun chapitre de ta bibliothèque n’est relié à ce programme. <button class="btn link small" onClick={() => setLinks(true)}>Choisir les chapitres</button>
            {prog.bank?.length ? <> En attendant, les colles utilisent les exercices types ci-dessous.</> : <> Importe la fiche de TD du chapitre pour avoir des exercices.</>}
          </div>
        )}
        {prog.bank?.length > 0 && (
          <>
            <h3 class="m-h" style={{ marginTop: 16 }}>Exercices types</h3>
            <div class="card" style={{ padding: '4px 14px' }}>
              <div class="list">
                {prog.bank.map((b) => (
                  <div class="list-item" style={{ display: 'block' }}>
                    <MathText text={b.statement} />
                    {bankOpen === b.id ? (
                      <div class="bank-sol"><div class="tiny faint">Indication</div><MathText text={b.hint} /><div class="tiny faint" style={{ marginTop: 6 }}>Réponse</div><MathText text={b.answer} /></div>
                    ) : <button class="btn link small" onClick={() => setBankOpen(b.id)}>Indication et réponse</button>}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <div>
        <div class="section-title"><h2>Programme</h2></div>
        {hasPdf && prog.progSegments?.length ? <Crop part={{ docId: prog.id, segments: prog.progSegments }} /> : (
          <div class="card prog-list">
            {prog.programme.map((l) => (l.startsWith('#') ? <h4>{l.replace(/^#\s*/, '')}</h4> : <div class="prog-li"><MathText text={l} /></div>))}
          </div>
        )}
      </div>

      <button class="btn ghost danger small" style={{ alignSelf: 'flex-start' }} onClick={() => { if (confirm(builtin ? 'Masquer ce programme ?' : 'Supprimer ce programme ?')) { deleteProgramme(prog.id); location.hash = back; } }}>
        <Icon name="trash" size={15} /> {builtin ? 'Masquer ce programme' : 'Supprimer ce programme'}
      </button>

      {open && <DemoSheet prog={prog} demo={open} onClose={() => setOpen(null)} />}
      {links && <LinksSheet prog={prog} onClose={() => setLinks(false)} />}
      {edit && <ProgrammeEditor prog={prog} onClose={() => setEdit(false)} />}
    </div>
  );
}

/** Une démonstration : énoncé, plan de preuve, et « je la sais ? » (entraînement rapide). */
function DemoSheet({ prog, demo, onClose }) {
  const [proof, setProof] = useState(false);
  const rate = (result) => {
    saveColle({ kind: 'demo', subject: prog.subject || 'maths', date: dayKey(), title: `${progName(prog)} · ${prog.title}`, progId: prog.id, demo: { progId: prog.id, id: demo.id, title: demo.title, result } });
    toast({ icon: ['📌', '🙂', '✅'][result], title: ['À retravailler', 'Presque !', 'Démonstration sue'][result], text: result < 2 ? 'Elle reviendra en priorité dans tes colles.' : 'Elle reviendra moins souvent.' });
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <div class="eyebrow">{progName(prog)} · question de cours</div>
      <div style={{ marginTop: 8 }}><DemoStatement prog={prog} demo={demo} /></div>
      {demo.proof?.length ? (
        proof ? (
          <div class="card tint proof" style={{ marginTop: 12 }}>
            <div class="eyebrow">Plan de la preuve</div>
            <ol>{demo.proof.map((p) => <li><MathText text={p} /></li>)}</ol>
          </div>
        ) : <button class="btn outline" style={{ marginTop: 12, width: '100%' }} onClick={() => setProof(true)}><Icon name="key" size={16} /> Voir le plan de la preuve</button>
      ) : <p class="tiny faint" style={{ marginTop: 10 }}>Rédige la preuve sur une feuille, puis compare avec ton cours.</p>}
      <p class="small" style={{ marginTop: 16, fontWeight: 800 }}>Tu saurais la faire au tableau ?</p>
      <div class="rate-grid three">
        <button class="rate rose" onClick={() => rate(0)}>Pas encore</button>
        <button class="rate lilac" onClick={() => rate(1)}>Avec hésitations</button>
        <button class="rate mint" onClick={() => rate(2)}>Oui, sans aide</button>
      </div>
    </Sheet>
  );
}

function LinksSheet({ prog, onClose }) {
  const s = useStore();
  const subject = prog.subject || 'maths';
  const [sel, setSel] = useState(() => new Set(programmeChapters(prog)));
  const chapters = s.library.chapters.filter((c) => c.subjectId === subject);
  const toggle = (k) => setSel((x) => { const n = new Set(x); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  return (
    <Sheet onClose={onClose}>
      <h2>Chapitres liés</h2>
      <p class="small muted" style={{ marginTop: 4 }}>Les exercices de la colle sont tirés de ces chapitres.</p>
      {chapters.length ? (
        <div class="list">
          {chapters.map((c) => (
            <button class="list-item as-btn" onClick={() => toggle(c.key)}>
              <span class={`checkbox ${sel.has(c.key) ? 'on' : ''}`}>{sel.has(c.key) && <Icon name="check" size={14} stroke={3} />}</span>
              <div class="grow"><div class="small" style={{ fontWeight: 800 }}>{c.label}{c.title ? ` · ${c.title}` : ''}</div><div class="tiny faint">{c.exercises.filter((e) => e.statement).length} exercices</div></div>
            </button>
          ))}
        </div>
      ) : <div class="card tint small muted">Aucun chapitre dans ta bibliothèque pour cette matière. <a href="#/library?import=1">Importer une fiche</a></div>}
      <div class="row" style={{ marginTop: 16, gap: 8 }}>
        <button class="btn outline grow" onClick={onClose}>Annuler</button>
        <button class="btn primary grow" onClick={() => { setProgrammeChapters(prog.id, [...sel]); onClose(); }}>Enregistrer</button>
      </div>
    </Sheet>
  );
}

/** Saisie manuelle (ou correction) d'un programme : une démonstration par ligne. */
function ProgrammeEditor({ prog = null, subject = 'maths', onClose }) {
  const [num, setNum] = useState(prog?.num ?? '');
  const [title, setTitle] = useState(prog?.title || '');
  const [from, setFrom] = useState(prog?.from || '');
  const [to, setTo] = useState(prog?.to || '');
  const [demos, setDemos] = useState(prog ? prog.demos.map((d) => d.statement).join('\n') : '');
  const [items, setItems] = useState(prog ? prog.programme.join('\n') : '');
  const save = () => {
    const lines = demos.split('\n').map((l) => l.trim()).filter(Boolean);
    const old = prog?.demos || [];
    const p = saveProgramme({
      ...(prog ? { id: prog.id } : { subject }),
      num: num === '' ? null : Number(num), title: title.trim() || 'Programme de colle', from: from || null, to: to || null,
      programme: items.split('\n').map((l) => l.trim()).filter(Boolean),
      demos: lines.map((st, i) => {
        const same = old.find((d) => d.statement === st);
        return same || { id: `d${Date.now().toString(36)}${i}`, statement: st, title: st.length > 110 ? `${st.slice(0, 110)}…` : st };
      }),
    });
    onClose();
    location.hash = `#/prog/${encodeURIComponent(p.id)}`;
  };
  return (
    <Sheet onClose={onClose}>
      <h2>{prog ? 'Modifier le programme' : 'Nouveau programme'}</h2>
      <div class="row" style={{ gap: 10 }}>
        <label class="field" style={{ maxWidth: 90 }}><span>N°</span><input inputMode="numeric" value={num} onInput={(e) => setNum(e.target.value.replace(/\D/g, ''))} placeholder="11" /></label>
        <label class="field grow"><span>Titre</span><input value={title} onInput={(e) => setTitle(e.target.value)} placeholder="Suites réelles" /></label>
      </div>
      <div class="row" style={{ gap: 10 }}>
        <label class="field grow"><span>Du</span><input type="date" value={from} onInput={(e) => setFrom(e.target.value)} /></label>
        <label class="field grow"><span>Au</span><input type="date" value={to} onInput={(e) => setTo(e.target.value)} /></label>
      </div>
      <label class="field"><span>Démonstrations (une par ligne, formules entre $…$)</span><textarea rows={6} value={demos} onInput={(e) => setDemos(e.target.value)} placeholder={'Montrer que toute suite convergente est bornée.\nThéorème de la limite monotone.'} /></label>
      <label class="field"><span>Programme (facultatif, une notion par ligne)</span><textarea rows={4} value={items} onInput={(e) => setItems(e.target.value)} /></label>
      <div class="row" style={{ marginTop: 16, gap: 8 }}>
        <button class="btn outline grow" onClick={onClose}>Annuler</button>
        <button class="btn primary grow" disabled={!title.trim() && !demos.trim()} onClick={save}>Enregistrer</button>
      </div>
    </Sheet>
  );
}

// ---------------- Physique (et autres sciences) ----------------
function PhysicsSection() {
  const s = useStore();
  const subs = sciSubjects(s);
  const [subject, setSubject] = useState(() => (subs.includes(localStorage.getItem('braise-colle-sci')) ? localStorage.getItem('braise-colle-sci') : subs[0]));
  const chapters = s.library.chapters.filter((c) => c.subjectId === subject && c.exercises.some((e) => e.statement));
  const saved = s.kv.settings.colleSel?.[subject] || [];
  const sel = new Set(saved.filter((k) => chapters.some((c) => c.key === k)));
  const setSel = (keys) => updateSettings({ colleSel: { ...(s.kv.settings.colleSel || {}), [subject]: keys } });
  const toggle = (k) => { const n = new Set(sel); if (n.has(k)) n.delete(k); else n.add(k); setSel([...n]); };
  const [count, setCount] = useState(() => Number(localStorage.getItem('braise-colle-nex')) || 2);
  const progs = programmes(subject);
  const selCards = [...s.cards.values()].filter((c) => sel.has(c.chapterKey));
  const nCards = selCards.length;
  const nBank = bankProgramme(matchTopics({ chapters: chapters.filter((c) => sel.has(c.key)), cards: selCards, subject }), subject)?.demos.length || 0;
  const nEx = chapters.filter((c) => sel.has(c.key)).reduce((a, c) => a + c.exercises.filter((e) => e.statement).length, 0);
  const pick = (id) => { setSubject(id); localStorage.setItem('braise-colle-sci', id); };
  const start = () => { localStorage.setItem('braise-colle-nex', String(count)); location.hash = `#/sci?subject=${encodeURIComponent(subject)}&ch=${encodeURIComponent([...sel].join(','))}&n=${count}`; };

  return (
    <div class="stack">
      {subs.length > 1 && (
        <div class="tabs">{subs.map((id) => <button class={`tab ${subject === id ? 'on' : ''}`} onClick={() => pick(id)}>{subjLabel(id, s)}</button>)}</div>
      )}
      {chapters.length ? (
        <div class="card">
          <h3>Sur quoi porte la colle ?</h3>
          <p class="small muted" style={{ marginTop: 4 }}>Coche les chapitres au programme de la semaine : la colle mélangera une question de cours et des exercices de ces chapitres.</p>
          <div class="list" style={{ marginTop: 6 }}>
            {chapters.map((c) => (
              <button class="list-item as-btn" onClick={() => toggle(c.key)}>
                <span class={`checkbox ${sel.has(c.key) ? 'on' : ''}`}>{sel.has(c.key) && <Icon name="check" size={14} stroke={3} />}</span>
                <div class="grow" style={{ minWidth: 0 }}>
                  <div class="small" style={{ fontWeight: 800 }}>{c.label}{c.title ? ` · ${c.title}` : ''}</div>
                  <div class="tiny faint">{c.exercises.filter((e) => e.statement).length} exercices · {c.cards.length} encadrés de cours</div>
                </div>
              </button>
            ))}
          </div>
          <div class="row between wrap" style={{ marginTop: 14, gap: 10 }}>
            <div class="row" style={{ gap: 6 }}>
              <span class="small muted">Exercices :</span>
              {[1, 2, 3].map((n) => <button class={`tab ${count === n ? 'on' : ''}`} onClick={() => setCount(n)}>{n}</button>)}
            </div>
            <span class="tiny faint">{sel.size} chapitre{sel.size > 1 ? 's' : ''} · {nEx} exercices · {nBank + nCards} questions de cours</span>
          </div>
          <button class="btn primary big" style={{ marginTop: 14, width: '100%' }} disabled={!sel.size || !nEx} onClick={start}><Icon name="mic" size={18} /> Générer la colle</button>
        </div>
      ) : (
        <div class="card welcome">
          <h3>Pas encore de fiches de {subjLabel(subject, s).replace(/^\S+\s/, '').toLowerCase()}</h3>
          <p class="small muted">Importe les fiches de TD (et le cours) de tes chapitres : Epsilon y prendra les exercices et les encadrés « à retenir » pour composer tes colles.</p>
          <a class="btn primary" href="#/library?import=1"><Icon name="upload" size={18} /> Importer des fiches</a>
        </div>
      )}
      <ExamCard subject={subject} />
      {subject === 'physique' && <ConcoursCard />}
      {subject === 'physique' && <MethodesCard subject="physique" />}
      {subject === 'physique' && <GammesCard tab="physique" />}
      <div>
        <div class="section-title"><h2>Programmes de colle</h2><span class="tiny faint">facultatif</span></div>
        {progs.length > 0 && (
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">{progs.map((p) => <ProgRow p={p} hist={demoHistory(s.kv.colles)} current={false} />)}</div>
          </div>
        )}
        <p class="tiny faint" style={{ margin: '10px 2px' }}>Si ton professeur donne une liste de questions de cours, importe-la : elles seront posées en priorité.</p>
        <ImportProgramme subject={subject} />
      </div>
    </div>
  );
}
