// Colle de français (oral type Mines-Ponts) : banque de textes de réflexion aux lignes numérotées,
// fiche d'analyse (thème, thèse, plan, arguments, sujets de développement, entretien),
// simulation chronométrée (30 min de préparation, 25 min de passage) et auto-évaluation.
import { useMemo, useRef, useState, useEffect } from 'preact/hooks';
import { useStore, saveMyArticle, deleteMyArticle, saveColle, saveColleAudio, toast } from '../lib/store.js';
import {
  FR_TEXTS, FR_THEMES, FR_THEME, FR_SHEET, FR_PHRASES, FR_VOCAB, FR_FOLLOW_UPS,
  frLines, lineOf, parLines, wordCount, frAutoFiche, frPick,
} from '../lib/francais.js';
import { dayKey } from '../lib/dates.js';
import { Icon } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { printFrText } from '../components/PrintDocs.jsx';
import { useNow, useWakeLock, useHideTimer, TimeLabel, useRecorder, buzz } from './Colle.jsx';
import { fmt } from './English.jsx';
import { canSpeak, sayAsync } from '../lib/speech.js';

const AUTHOR = 'Texte d’entraînement Epsilon';

/** Question du jury lue à voix haute, en français. */
function SpeakFr({ text }) {
  if (!canSpeak()) return null;
  return (
    <button class="btn icon ghost speak" type="button" aria-label="Écouter la question" title="Écouter" onClick={(e) => { e.stopPropagation(); sayAsync(text, { lang: 'fr-FR' }).catch(() => {}); }}>
      <Icon name="speaker" size={15} />
    </button>
  );
}

export function findFrText(id, s) {
  return FR_TEXTS.find((t) => t.id === id) || (s.kv.myArticles || []).find((a) => a.fr && a.id === id) || null;
}

// ---------------- Onglet Colles → Français ----------------
export function FrenchHub() {
  const s = useStore();
  const [theme, setTheme] = useState(null);
  const [paste, setPaste] = useState(false);
  const [method, setMethod] = useState(false);
  const mine = (s.kv.myArticles || []).filter((a) => a.fr);
  const done = new Set((s.kv.colles || []).filter((c) => !c.deleted && c.frId).map((c) => c.frId));
  const shown = FR_TEXTS.filter((t) => !theme || t.theme === theme);
  const random = () => {
    const pool = shown.filter((t) => !done.has(t.id));
    const list = pool.length ? pool : shown;
    location.hash = `#/fr/${encodeURIComponent(list[Math.floor(Math.random() * list.length)].id)}?run=1`;
  };
  return (
    <div class="stack">
      <div class="card hero-en">
        <div class="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <span class="deck-ic big-ic"><Icon name="mic" size={24} /></span>
          <div class="grow">
            <h3>Simulation de colle de français</h3>
            <p class="small muted" style={{ marginTop: 4 }}>Comme à l’oral des Mines : un texte de réflexion d’une page aux lignes numérotées, 30 min de préparation, puis 5 à 7 min d’analyse, 10 à 12 min de développement argumenté et l’entretien. Ensuite, ton auto-évaluation et la fiche de corrigé.</p>
          </div>
        </div>
        <div class="row wrap" style={{ marginTop: 14, gap: 8 }}>
          <button class="btn primary" onClick={random}><Icon name="shuffle" size={17} /> Texte au hasard{theme ? ` · ${FR_THEME[theme].name}` : ''}</button>
          <button class="btn outline" onClick={() => setPaste(true)}><Icon name="plus" size={17} /> Coller un texte</button>
          <button class="btn ghost" onClick={() => setMethod(true)}><Icon name="bulb" size={17} /> Méthode & barème</button>
        </div>
      </div>

      <a class="card hero-en ph-entry" href="#/philo">
        <div class="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <span class="deck-ic big-ic"><Icon name="book" size={24} /></span>
          <div class="grow">
            <h3>Écrit : la dissertation de français-philo</h3>
            <p class="small muted" style={{ marginTop: 4 }}>Programme 2026-2027 (« Les arcanes de la création », « Expériences de la nature ») : fiches des six œuvres, notions, sujets avec problématique et plan, introduction et plan chronométrés, carnet de citations à réviser, correction par Gemini.</p>
          </div>
          <Icon name="chevron" size={18} />
        </div>
      </a>

      {mine.length > 0 && (
        <div>
          <div class="section-title"><h2>Mes textes</h2><span class="tiny faint">{mine.length}</span></div>
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">{mine.map((t) => <FrRow t={t} done={done.has(t.id)} onDelete={() => confirm('Retirer ce texte ?') && deleteMyArticle(t.id)} />)}</div>
          </div>
        </div>
      )}

      <div>
        <div class="section-title"><h2>Textes d’entraînement</h2><span class="tiny faint">{FR_TEXTS.length} textes · {done.size ? `${[...done].filter((id) => FR_TEXTS.some((t) => t.id === id)).length} faits` : 'une page chacun'}</span></div>
        <div class="tabs">
          <button class={`tab ${!theme ? 'on' : ''}`} onClick={() => setTheme(null)}>Tous</button>
          {FR_THEMES.filter((t) => FR_TEXTS.some((x) => x.theme === t.id)).map((t) => <button class={`tab ${theme === t.id ? 'on' : ''}`} onClick={() => setTheme(t.id)}>{t.emoji} {t.name}</button>)}
        </div>
        <div class="card" style={{ padding: '4px 14px', marginTop: 10 }}>
          <div class="list">{shown.map((t) => <FrRow t={t} done={done.has(t.id)} />)}</div>
        </div>
        <p class="tiny faint" style={{ marginTop: 10 }}>L’oral s’appuie sur un texte de réflexion contemporain, postérieur à 1950 : ces textes-là sont protégés par le droit d’auteur. Les textes d’Epsilon sont donc des essais originaux écrits dans la même manière, sur les grandes questions du concours. Pour t’entraîner sur un vrai texte (celui de ta colle, un extrait d’essai), colle-le : il reste sur ton téléphone.</p>
      </div>
      {paste && <FrPasteSheet onClose={() => setPaste(false)} />}
      {method && <FrMethodSheet onClose={() => setMethod(false)} />}
    </div>
  );
}

function FrRow({ t, done, onDelete }) {
  const n = t.words || wordCount(t.paragraphs);
  return (
    <div class="list-item">
      <a class="grow art-row" href={`#/fr/${encodeURIComponent(t.id)}`}>
        <span class="art-emoji">{FR_THEME[t.theme]?.emoji || '📖'}</span>
        <div class="grow" style={{ minWidth: 0 }}>
          <div class="small art-title">{t.title}</div>
          <div class="tiny faint">{[t.fr ? t.author || 'Texte collé' : FR_THEME[t.theme]?.name, `${n} mots`, `${frLines(t.paragraphs).length} lignes`].filter(Boolean).join(' · ')}</div>
        </div>
        {done && <span class="chip done">✓ fait</span>}
      </a>
      {onDelete && <button class="btn icon ghost" aria-label="Retirer" onClick={onDelete}><Icon name="trash" size={16} /></button>}
    </div>
  );
}

// ---------------- Texte aux lignes numérotées ----------------
export function FrLinesView({ lines, mark = null }) {
  return (
    <div class="fr-wrap"><div class="fr-text" role="article">
      {lines.map((l) => (
        <div class={`fr-line ${l.first && l.p ? 'para' : ''} ${mark === l.n ? 'mark' : ''}`} id={`frl-${l.n}`}>
          <span class="fr-n" aria-hidden="true">{l.n % 5 === 0 || l.n === 1 ? l.n : ''}</span>
          <span class="fr-t">{l.text}</span>
        </div>
      ))}
    </div></div>
  );
}

/** Repère cliquable « l. 12 » qui fait défiler le texte jusqu'à la ligne. */
function LineRef({ n, onGo }) {
  if (!n) return null;
  return <button class="fr-ref" onClick={() => onGo?.(n)}>l. {n}</button>;
}

export function FrenchText({ textId, query }) {
  const s = useStore();
  const text = findFrText(textId, s);
  const [tab, setTab] = useState(query.get('run') ? 'run' : 'text');
  const [mark, setMark] = useState(null);
  const lines = useMemo(() => (text ? frLines(text.paragraphs) : []), [text]);
  if (!text) {
    return (
      <div>
        <a class="btn ghost small" href="#/colles?s=francais" style={{ marginLeft: -10 }}><Icon name="back" size={18} /> Colles de français</a>
        <div class="card tint" style={{ marginTop: 12 }}>Ce texte n’existe plus.</div>
      </div>
    );
  }
  if (tab === 'run') return <FrRun text={text} lines={lines} onExit={() => setTab('fiche')} />;
  const go = (n) => { setTab('text'); setMark(n); setTimeout(() => document.getElementById(`frl-${n}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60); };
  return (
    <div>
      <a class="btn ghost small" href="#/colles?s=francais" style={{ marginLeft: -10 }}><Icon name="back" size={18} /> Colles de français</a>
      <div class="eyebrow" style={{ marginTop: 8 }}>{text.fr ? '📖 Texte collé' : `${FR_THEME[text.theme]?.emoji} ${FR_THEME[text.theme]?.name}`}</div>
      <h1 class="art-h1">{text.title}</h1>
      <div class="small muted">{text.fr ? text.author || 'Auteur non précisé' : AUTHOR} · {wordCount(text.paragraphs)} mots · {lines.length} lignes</div>
      <div class="row wrap" style={{ gap: 8, margin: '14px 0' }}>
        <button class="btn primary" onClick={() => setTab('run')}><Icon name="mic" size={17} /> Simuler la colle</button>
        <button class="btn ghost" onClick={() => printFrText(text, lines)}><Icon name="print" size={16} /> Imprimer le texte</button>
      </div>
      <div class="subtabs">
        <button class={tab === 'text' ? 'on' : ''} onClick={() => setTab('text')}><Icon name="doc" size={16} /> Texte</button>
        <button class={tab === 'fiche' ? 'on' : ''} onClick={() => setTab('fiche')}><Icon name="bulb" size={16} /> Fiche de colle</button>
      </div>
      {tab === 'text' ? <FrLinesView lines={lines} mark={mark} /> : <FrFiche text={text} lines={lines} onGo={go} />}
    </div>
  );
}

// ---------------- Fiche de colle ----------------
function Block({ n, title, time, children }) {
  return (
    <section class="card step">
      <div class="step-h"><span class="step-n">{n}</span><h3 class="grow">{title}</h3>{time && <span class="tiny faint">{time}</span>}</div>
      {children}
    </section>
  );
}

export function FrFiche({ text, lines, onGo, compact = false }) {
  const f = text.fiche;
  const auto = useMemo(() => (f ? null : frAutoFiche(text.paragraphs)), [text, f]);
  const [pick, setPick] = useState(0);
  if (!f) return <FrAutoFiche text={text} a={auto} onGo={onGo} />;
  const suj = f.sujets[Math.min(pick, f.sujets.length - 1)];
  return (
    <div class="stack fr-fiche">
      <Block n="1" title="Analyse du texte" time="5 – 7 min">
        <p class="small"><b>Auteur :</b> « Ce texte est écrit par… » <span class="faint">({AUTHOR} : à l’oral, présente l’auteur et la nature du texte — un essai de réflexion.)</span></p>
        <p class="small"><b>Thème :</b> {f.theme}.</p>
        <p class="small"><b>Thèse :</b> {f.these}</p>
        <h4 class="m-h">Plan général</h4>
        <ol class="fr-plan">{f.plan.map(([a, b, t]) => <li><button class="fr-ref" onClick={() => onGo?.(lines.find((l) => l.p === a)?.n)}>{parLines(lines, a, b)}</button> {t}</li>)}</ol>
        <h4 class="m-h">Arguments et procédés</h4>
        <ul class="fr-args">{f.args.map(([type, t, k]) => <li><span class="chip">{type}</span> {t} <LineRef n={lineOf(lines, k)} onGo={onGo} /> <span class="faint">« {k}… »</span></li>)}</ul>
        <p class="small"><b>Raisonnement :</b> {f.raisonnement}</p>
        <p class="small"><b>Ton :</b> {f.ton}</p>
        <p class="tiny faint">Reste strictement objectif : rends compte du raisonnement exact, sans jugement ni ajout personnel, et donne régulièrement des repères (ligne, paragraphe, mots clés).</p>
      </Block>
      <Block n="2" title="Développement argumenté" time="10 – 12 min">
        {f.sujets.length > 1 && !compact && (
          <div class="tabs">{f.sujets.map((x, i) => <button class={`tab ${pick === i ? 'on' : ''}`} onClick={() => setPick(i)}>Sujet {i + 1}</button>)}</div>
        )}
        {(compact ? f.sujets : [suj]).map((x) => (
          <div class="fr-sujet">
            <p class="small"><b>Amorce :</b> « L’auteur avance que “{x.quote}” <LineRef n={lineOf(lines, x.quote)} onGo={onGo} /> ; mais qu’en est-il exactement ? »</p>
            <p class="fr-q">{x.q}</p>
            <h4 class="m-h">Plan annoncé</h4>
            <ul class="phr">{x.plan.map((p) => <li>{p}</li>)}</ul>
            <h4 class="m-h">Exemples culturels possibles</h4>
            <ul class="fr-ex">{x.ex.map((e) => <li>{e}</li>)}</ul>
          </div>
        ))}
        <p class="tiny faint">Choisis une question qui fait vraiment débat dans le texte : d’ordre philosophique, littéraire, sociologique ou artistique. Reste nuancé : l’oral n’est pas une tribune.</p>
      </Block>
      <Block n="3" title="Entretien" time="5 – 6 min">
        <ul class="phr big-q">{f.entretien.map((q) => <li>{q}</li>)}</ul>
      </Block>
      {!compact && <Phrases />}
    </div>
  );
}

function FrAutoFiche({ text, a, onGo }) {
  return (
    <div class="stack fr-fiche">
      <div class="card tint small">Fiche de repérage automatique : Epsilon relève les étapes, les connecteurs et les phrases fortes de ton texte. L’analyse elle-même, c’est à toi de la construire avec la méthode ci-dessous.</div>
      <Block n="1" title="Repères pour l’analyse" time="5 – 7 min">
        <p class="small"><b>Auteur :</b> {text.author || 'à présenter (nom, époque, nature du texte : essai, article, préface…)'}.</p>
        <h4 class="m-h">Étapes (un paragraphe = une étape possible)</h4>
        <ol class="fr-plan">{a.plan.map((p) => <li><button class="fr-ref" onClick={() => onGo?.(a.lines.find((l) => l.p === p.p)?.n)}>{p.range}</button> <span class="faint">« {p.start}… »</span></li>)}</ol>
        {a.thesis.length > 0 && (<>
          <h4 class="m-h">Phrases candidates pour la thèse</h4>
          <ul class="fr-args">{a.thesis.map((x) => <li><LineRef n={x.line} onGo={onGo} /> {x.s}</li>)}</ul>
        </>)}
        {a.marks.length > 0 && (<>
          <h4 class="m-h">Connecteurs : la logique du texte</h4>
          <ul class="fr-args">{a.marks.map((m) => <li><LineRef n={m.line} onGo={onGo} /> <b>{m.word}</b> <span class="faint">({m.role})</span></li>)}</ul>
        </>)}
        {(a.refs.length > 0 || a.dates.length > 0) && <p class="small"><b>Références à expliciter :</b> {[...a.refs, ...a.dates].join(', ')}</p>}
        <h4 class="m-h">Indices de ton</h4>
        <ul class="phr">{a.tone.map((t) => <li>{t}</li>)}</ul>
      </Block>
      <Block n="2" title="Développement argumenté" time="10 – 12 min">
        {a.questions.length > 0 && <><p class="small">Le texte pose lui-même des questions : de bons points de départ.</p><ul class="fr-args">{a.questions.map((x) => <li><LineRef n={x.line} onGo={onGo} /> {x.s}</li>)}</ul></>}
        <ul class="phr">
          <li>Pars d’une phrase qui fait débat : « la proposition avancée à la ligne… paraît discutable ».</li>
          <li>Transforme-la en question culturelle (philosophique, littéraire, sociologique, artistique).</li>
          <li>Plan en deux ou trois parties, annoncé lentement, avec un exemple précis par partie.</li>
        </ul>
      </Block>
      <Block n="3" title="Entretien" time="5 – 6 min">
        <ul class="phr big-q">{frPick(FR_FOLLOW_UPS, 5, text.paragraphs.join('').length).map((q) => <li>{q}</li>)}</ul>
      </Block>
      <Phrases />
    </div>
  );
}

function Phrases() {
  return (
    <details class="card more">
      <summary>Formules et vocabulaire de l’analyse</summary>
      {[['Présenter', FR_PHRASES.intro], ['La thèse', FR_PHRASES.these], ['Le plan', FR_PHRASES.plan], ['L’analyse', FR_PHRASES.analyse], ['Relier le sujet au texte', FR_PHRASES.lien], ['Annoncer et conclure', [...FR_PHRASES.annonce, ...FR_PHRASES.conclusion]]].map(([h, l]) => (
        <><h4 class="m-h">{h}</h4><ul class="phr">{l.map((p) => <li>{p}</li>)}</ul></>
      ))}
      <h4 class="m-h">Vocabulaire technique</h4>
      <p class="small"><b>Raisonnement :</b> {FR_VOCAB.raisonnement.join(', ')}.</p>
      <p class="small"><b>Arguments :</b> {FR_VOCAB.arguments.join(', ')}.</p>
      <p class="small"><b>Exemples :</b> {FR_VOCAB.exemples.join(', ')}.</p>
      <p class="small"><b>Ton, registre :</b> {FR_VOCAB.tons.join(', ')}.</p>
    </details>
  );
}

// ---------------- Méthode ----------------
export function FrMethodSheet({ onClose }) {
  const total = FR_SHEET.criteria.reduce((a, c) => a + c.max, 0);
  return (
    <Sheet onClose={onClose}>
      <h2>Méthode de la colle de français</h2>
      <p class="small muted" style={{ marginTop: 4 }}>Oral type Mines-Ponts : un texte de réflexion contemporain d’environ une page, lignes numérotées. Préparation {FR_SHEET.prepMin} min, passage 25 min.</p>
      <h3 class="m-h">Préparation · {FR_SHEET.prepMin} min</h3>
      <ol class="m-list">{FR_SHEET.prep.map((p) => <li><b>{p.label} · {p.min} min.</b> {p.tip}</li>)}</ol>
      <h3 class="m-h">Passage · 25 min</h3>
      <ol class="m-list">
        <li><b>Analyse du texte (5 – 7 min).</b> Auteur, thème (un groupe nominal), thèse reformulée, plan général, puis analyse des arguments, exemples et procédés dans l’ordre, avec des repères de ligne. Strictement objective.</li>
        <li><b>Développement argumenté (10 – 12 min).</b> Rattacher le sujet au texte par une citation, poser la problématique, annoncer le plan lentement, reprendre chaque partie avec les mêmes mots, conclure clairement et vite.</li>
        <li><b>Entretien (5 – 6 min).</b> Questions sur le texte (lexique, thèse, arguments) ou sur ton développement, pour préciser ou étayer.</li>
      </ol>
      <h3 class="m-h">Ce que le jury évalue (barème indicatif sur {total})</h3>
      <div class="list">{FR_SHEET.criteria.map((c) => <div class="list-item"><span class="grow small">{c.label}</span><b class="small">{c.max}</b></div>)}</div>
      <p class="tiny faint" style={{ marginTop: 10 }}>Le jour J : bouchons d’oreilles, montre classique ou chronomètre, stylos, surligneurs, brouillon. Téléphone, écouteurs et montre connectée sont interdits.</p>
      <button class="btn primary block" style={{ marginTop: 14 }} onClick={onClose}>Compris</button>
    </Sheet>
  );
}

// ---------------- Coller un texte ----------------
function FrPasteSheet({ onClose }) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [text, setText] = useState('');
  const paragraphs = text.split(/\n\s*\n|\n/).map((p) => p.replace(/^\s*\d{1,3}\s+/, '').trim()).filter((p) => p.split(/\s+/).length >= 3);
  const words = wordCount(paragraphs);
  const pasteClip = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t?.trim()) setText(t); else toast({ icon: '📋', title: 'Presse-papiers vide', text: 'Copie d’abord le texte.' });
    } catch { toast({ icon: '📋', title: 'Collage impossible', text: 'Appuie longuement dans la zone de texte, puis « Coller ».' }); }
  };
  const save = () => {
    const t = saveMyArticle({ fr: true, title: title.trim() || paragraphs[0].slice(0, 70), author: author.trim() || null, source: 'Texte collé', paragraphs, words, published: dayKey() });
    onClose();
    location.hash = `#/fr/${encodeURIComponent(t.id)}`;
  };
  return (
    <Sheet onClose={onClose}>
      <h2>Coller un texte</h2>
      <p class="small muted" style={{ marginTop: 4 }}>Le texte de ta colle ou un extrait d’essai : il reste sur ton téléphone. Epsilon numérote les lignes et prépare une fiche de repérage.</p>
      <label class="field"><span>Titre</span><input value={title} onInput={(e) => setTitle(e.target.value)} placeholder="Ex. : Le temps des écrans" /></label>
      <label class="field"><span>Auteur, œuvre, date</span><input value={author} onInput={(e) => setAuthor(e.target.value)} placeholder="Ex. : Nom de l’auteur, titre de l’essai, 2015" /></label>
      <div class="field">
        <span class="row between" style={{ alignItems: 'center' }}>Texte <button type="button" class="btn small outline" onClick={pasteClip}><Icon name="copy" size={14} /> Coller</button></span>
        <textarea rows={9} value={text} onInput={(e) => setText(e.target.value)} placeholder="Colle le texte ici, un paragraphe par ligne…" aria-label="Texte" />
      </div>
      <div class="row between" style={{ marginTop: 16, gap: 10 }}>
        <span class="tiny faint">{words} mots{words > 750 ? ' · plus d’une page' : ''}</span>
        <div class="row" style={{ gap: 8 }}>
          <button class="btn outline" onClick={onClose}>Annuler</button>
          <button class="btn primary" disabled={words < 80} onClick={save}>Préparer la colle</button>
        </div>
      </div>
    </Sheet>
  );
}

// ---------------- Simulation ----------------
function FrRun({ text, lines, onExit }) {
  const sheet = FR_SHEET;
  const [step, setStep] = useState('ready');
  const [record, setRecord] = useState(true);
  const [notes, setNotes] = useState('');
  const [t0, setT0] = useState(0);
  const [prepSec, setPrepSec] = useState(0);
  const [marks, setMarks] = useState([]);
  const [saved, setSaved] = useState(null);
  const [end, setEnd] = useState(null);
  const now = useNow(step === 'prep' || step === 'oral');
  const rec = useRecorder();
  const [hideT, toggleT] = useHideTimer();
  useWakeLock(step === 'prep' || step === 'oral');
  useEffect(() => { document.body.classList.add('session-mode'); return () => document.body.classList.remove('session-mode'); }, []);
  const el = (now - t0) / 1000;
  const questions = useMemo(() => (text.fiche ? [...frPick(text.fiche.entretien, 3, Date.now() % 997), ...frPick(FR_FOLLOW_UPS, 1, Date.now() % 991)] : frPick(FR_FOLLOW_UPS, 4, Date.now() % 997)), [text]);

  const prepTotal = sheet.prepMin * 60;
  const bounds = sheet.prep.reduce((acc, p) => [...acc, (acc.at(-1) || 0) + p.min * 60], []);
  const idx = bounds.findIndex((b) => el < b);
  const phase = idx === -1 ? sheet.prep.length - 1 : idx;
  const lastPhase = useRef(-1);
  useEffect(() => {
    if (step !== 'prep') return;
    if (lastPhase.current !== -1 && phase !== lastPhase.current) buzz([120]);
    lastPhase.current = phase;
  }, [phase, step]);
  const prepDone = step === 'prep' && el >= prepTotal;
  useEffect(() => { if (prepDone) buzz(); }, [prepDone]);

  const startPrep = () => { setT0(Date.now()); setStep('prep'); window.scrollTo({ top: 0 }); };
  const startOral = () => {
    setPrepSec(step === 'prep' ? el : 0);
    setT0(Date.now()); setMarks([]); setStep('oral');
    if (record) rec.start();
    window.scrollTo({ top: 0 });
  };
  const part = marks.length; // 0 analyse, 1 développement, 2 entretien
  const nextPart = () => { setMarks((m) => [...m, el]); buzz([60]); window.scrollTo({ top: 0 }); };
  const finish = () => {
    const m = [...marks, el];
    setEnd(m);
    rec.stop(); setStep('eval'); window.scrollTo({ top: 0 });
  };
  const exit = () => { rec.stop(); onExit(); };

  if (step === 'ready') {
    return (
      <div>
        <div class="session-top">
          <button class="btn icon ghost" onClick={exit} aria-label="Quitter"><Icon name="close" /></button>
          <span class="small muted grow">Simulation de colle de français</span>
        </div>
        <h1 class="art-h1" style={{ marginTop: 10 }}>{text.title}</h1>
        <p class="small muted">{wordCount(text.paragraphs)} mots · {lines.length} lignes</p>
        <div class="card" style={{ marginTop: 14 }}>
          <h3>Déroulé</h3>
          <ol class="m-list">
            <li><b>Préparation · {sheet.prepMin} min.</b> Le texte et une zone de notes. Le minuteur te guide : {sheet.prep.map((p) => `${p.min} min ${p.label.toLowerCase()}`).join(', ')}.</li>
            <li><b>Analyse du texte · 5 à 7 min.</b> Sans lire tes notes : auteur, thème, thèse, plan, arguments, avec des repères de ligne.</li>
            <li><b>Développement argumenté · 10 à 12 min.</b> Lien avec le texte, problématique, plan annoncé, exemples, conclusion.</li>
            <li><b>Entretien · 5 à 6 min.</b> Les questions du jury s’affichent : réponds à voix haute.</li>
            <li><b>Auto-évaluation</b> selon la grille, puis la fiche de corrigé.</li>
          </ol>
          <label class="check"><input type="checkbox" checked={record} onChange={(e) => setRecord(e.target.checked)} /> M’enregistrer pendant l’oral pour me réécouter (l’audio reste sur le téléphone)</label>
        </div>
        <div class="stack" style={{ marginTop: 16 }}>
          <button class="btn primary big" onClick={startPrep}><Icon name="clock" size={19} /> Commencer la préparation</button>
          <button class="btn ghost" onClick={startOral}>J’ai déjà préparé : passer à l’oral</button>
        </div>
      </div>
    );
  }

  if (step === 'prep') {
    const left = Math.max(0, prepTotal - el);
    const p = sheet.prep[phase];
    const phaseLeft = Math.max(0, bounds[phase] - el);
    return (
      <div>
        <div class="session-top timer-top">
          <button class="btn icon ghost" onClick={() => confirm('Arrêter la simulation ?') && exit()} aria-label="Quitter"><Icon name="close" /></button>
          <div class="grow">
            <TimeLabel hide={hideT} onToggle={toggleT} over={prepDone}>{prepDone ? `+${fmt(el - prepTotal)}` : fmt(left)}</TimeLabel>
            <div class="seg-track">{sheet.prep.map((x, i) => <span style={{ flexGrow: x.min }} class={i < phase || prepDone ? 'done' : i === phase ? 'on' : ''}><i style={i === phase && !prepDone ? { width: `${(1 - phaseLeft / (x.min * 60)) * 100}%` } : null} /></span>)}</div>
          </div>
          <button class="btn primary small" onClick={startOral}>Oral <Icon name="play" size={14} fill stroke={0} /></button>
        </div>
        <div class="phase-card">
          {prepDone ? <><b>Temps écoulé !</b> Passe à l’oral.</> : <><b>{p.label}</b>{hideT ? '' : ` · encore ${fmt(phaseLeft)}`}<div class="tiny muted">{p.tip}</div></>}
        </div>
        <label class="field"><span>Mes notes (mots clés et numéros de ligne, pas de phrases)</span><textarea rows={6} value={notes} onInput={(e) => setNotes(e.target.value)} placeholder={'Thème : …\nThèse : l’auteur soutient que…\nPlan : l. 1-8 … / l. 9-20 …\nSujet : « … » (l. …) → problématique ?\nI. …  II. …  III. …'} /></label>
        <div style={{ marginTop: 14 }}><FrLinesView lines={lines} /></div>
      </div>
    );
  }

  if (step === 'oral') {
    const total = sheet.talk.reduce((a, x) => a + x.sec, 0) + sheet.interviewSec;
    const inTalk = part >= sheet.talk.length;
    const cur = sheet.talk[part];
    const partStart = marks[part - 1] || 0;
    const segs = [...sheet.talk, { id: 'entretien', label: 'Entretien', sec: sheet.interviewSec }];
    const tipsFor = { analyse: ['Auteur, thème (groupe nominal), thèse reformulée.', 'Plan général avec les lignes, puis les arguments dans l’ordre.', 'Objectivité : pas de jugement personnel.'], dev: ['Amorce : une citation du texte qui fait débat.', 'Problématique, puis plan annoncé lentement.', 'Un exemple culturel précis par partie ; conclusion rapide.'] };
    return (
      <div>
        <div class="session-top timer-top">
          <button class="btn icon ghost" onClick={() => confirm('Arrêter la simulation ?') && exit()} aria-label="Quitter"><Icon name="close" /></button>
          <div class="grow">
            <TimeLabel hide={hideT} onToggle={toggleT} over={el > total}>{fmt(el)} / {fmt(total)}</TimeLabel>
            <div class="seg-track">{segs.map((x, i) => <span style={{ flexGrow: x.sec }} class={i < part ? 'done' : i === part ? 'on' : ''}><i style={i === part ? { width: `${Math.min(100, ((el - partStart) / x.sec) * 100)}%` } : null} /></span>)}</div>
          </div>
          {rec.on && <span class="rec-dot" title="Enregistrement en cours">● REC</span>}
        </div>
        {rec.error && <p class="small" style={{ color: 'var(--st-due)' }}>{rec.error}</p>}
        {!inTalk ? (
          <div class="oral-card">
            <div class="eyebrow">Partie {part + 1}/3 · visé : {cur.hint}</div>
            <h2>{cur.label}</h2>
            {!hideT && <div class="small muted">{fmt(el - partStart)} sur cette partie{el - partStart > cur.sec + 60 ? ' · pense à avancer' : ''}</div>}
            <ul class="phr" style={{ marginTop: 10 }}>{tipsFor[cur.id].map((t) => <li>{t}</li>)}</ul>
            <button class="btn primary big" style={{ marginTop: 14 }} onClick={nextPart}>{part === 0 ? <>Partie suivante : développement</> : <>Fin du développement → entretien</>}</button>
          </div>
        ) : (
          <div class="oral-card">
            <div class="eyebrow">Entretien · visé : 5 – 6 min</div>
            <h2>Le jury te pose des questions</h2>
            <p class="small muted">Réponds à voix haute, en développant : précise, nuance, donne un nouvel exemple.</p>
            <ul class="phr big-q">{questions.map((q) => <li>{q} <SpeakFr text={q} /></li>)}</ul>
            <button class="btn primary big" style={{ marginTop: 14 }} onClick={finish}>Terminer et m’évaluer</button>
          </div>
        )}
        {notes && <details class="card more" style={{ marginTop: 12 }}><summary>Mes notes</summary><p class="small" style={{ whiteSpace: 'pre-wrap' }}>{notes}</p></details>}
        <details class="card more" style={{ marginTop: 12 }}><summary>Le texte</summary><FrLinesView lines={lines} /></details>
        {!inTalk && <button class="btn ghost small" style={{ marginTop: 10 }} onClick={finish}>Terminer maintenant</button>}
      </div>
    );
  }

  const parts = (end || []).map((m, i) => Math.round(m - (end[i - 1] || 0)));
  return <FrEval text={text} lines={lines} rec={rec} notes={notes} durations={{ prep: Math.round(prepSec), talk: Math.round(end?.at(-1) || 0), parts }} saved={saved} onSaved={setSaved} onExit={onExit} />;
}

function FrEval({ text, lines, rec, notes, durations, saved, onSaved, onExit }) {
  const sheet = FR_SHEET;
  const [checks, setChecks] = useState({});
  const [scores, setScores] = useState({});
  const sujets = text.fiche?.sujets.map((x) => x.q) || [];
  const [problem, setProblem] = useState(sujets[0] || '');
  const [self, setSelf] = useState('');
  const suggested = (c) => { const n = c.tips.filter((_, i) => checks[`${c.id}:${i}`]).length; return Math.round((c.max * n / c.tips.length) * 2) / 2; };
  const scoreOf = (c) => scores[c.id] ?? suggested(c);
  const maxTotal = sheet.criteria.reduce((a, c) => a + c.max, 0);
  const total = sheet.criteria.reduce((a, c) => a + scoreOf(c), 0);
  const score20 = Math.round((total / Math.max(1, maxTotal)) * 20 * 2) / 2;
  const labels = ['Analyse', 'Développement', 'Entretien'];
  const targets = [[300, 420], [600, 720], [300, 360]];

  if (saved) {
    return (
      <div>
        <div class="celebrate" style={{ paddingTop: 10 }}>
          <h1>Colle terminée !</h1>
          <div class="big-score">{String(saved.score20).replace('.', ',')}<span>/20</span></div>
          <p class="muted small">Préparation {fmt(durations.prep)} · passage {fmt(durations.talk)}</p>
          {rec.url && <audio controls src={rec.url} style={{ width: '100%', marginTop: 10 }} />}
        </div>
        <h2 style={{ margin: '18px 2px 10px' }}>Fiche de corrigé</h2>
        <FrFiche text={text} lines={lines} compact />
        <div class="stack" style={{ marginTop: 16 }}>
          <button class="btn primary big" onClick={onExit}>Terminer</button>
          <a class="btn outline" href="#/colles?s=suivi">Voir mon suivi</a>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div class="session-top">
        <button class="btn icon ghost" onClick={onExit} aria-label="Quitter"><Icon name="close" /></button>
        <span class="small muted grow">Auto-évaluation</span>
      </div>
      {rec.url && (
        <div class="card" style={{ marginTop: 10 }}>
          <h3>Réécoute-toi</h3>
          <p class="small muted">Avant de te noter : clarté, débit, repères de ligne, annonce du plan.</p>
          <audio controls src={rec.url} style={{ width: '100%', marginTop: 8 }} />
        </div>
      )}
      {durations.parts?.length > 0 && (
        <div class="card" style={{ marginTop: 10 }}>
          <h3>Ton timing</h3>
          <div class="list">
            {durations.parts.map((d, i) => labels[i] && (
              <div class="list-item"><span class="grow small">{labels[i]}</span><span class="tiny faint">visé {fmt(targets[i][0])} – {fmt(targets[i][1])}</span><b class={`small ${d > targets[i][1] * 1.2 || d < targets[i][0] * 0.6 ? 'warn' : ''}`} style={{ minWidth: 44, textAlign: 'right' }}>{fmt(d)}</b></div>
            ))}
          </div>
        </div>
      )}
      <label class="field"><span>Mon sujet de développement</span>
        {sujets.length ? (
          <select value={problem} onChange={(e) => setProblem(e.target.value)}>
            {sujets.map((q) => <option value={q}>{q}</option>)}
            <option value="">Un autre (le mien)</option>
          </select>
        ) : <input value={problem} onInput={(e) => setProblem(e.target.value)} placeholder="Ta problématique" />}
      </label>
      <div class="stack" style={{ marginTop: 14 }}>
        {sheet.criteria.map((c) => (
          <div class="card crit">
            <div class="row between"><h3>{c.label}</h3><b>{scoreOf(c)}/{c.max}</b></div>
            {c.tips.map((t, i) => (
              <label class="check"><input type="checkbox" checked={!!checks[`${c.id}:${i}`]} onChange={(e) => setChecks({ ...checks, [`${c.id}:${i}`]: e.target.checked })} /> {t}</label>
            ))}
            <div class="stepper" style={{ marginTop: 8 }}>
              <button class="btn icon outline" onClick={() => setScores({ ...scores, [c.id]: Math.max(0, scoreOf(c) - 0.5) })}>−</button>
              <input type="range" min="0" max={c.max} step="0.5" value={scoreOf(c)} onInput={(e) => setScores({ ...scores, [c.id]: Number(e.target.value) })} class="grow" aria-label={c.label} />
              <button class="btn icon outline" onClick={() => setScores({ ...scores, [c.id]: Math.min(c.max, scoreOf(c) + 0.5) })}>+</button>
            </div>
          </div>
        ))}
      </div>
      <label class="field"><span>Ce que je dois améliorer</span><textarea rows={3} value={self} onInput={(e) => setSelf(e.target.value)} placeholder="Ex. : thèse mal reformulée, pas assez de repères de ligne, exemples trop vagues…" /></label>
      <div class="card tint row between" style={{ marginTop: 14 }}><b>Total</b><b style={{ fontSize: 22 }}>{String(score20).replace('.', ',')}/20</b></div>
      <button class="btn primary big" style={{ marginTop: 14 }} onClick={() => {
        const maxes = Object.fromEntries(sheet.criteria.map((c) => [c.id, c.max]));
        const sc = Object.fromEntries(sheet.criteria.map((c) => [c.id, scoreOf(c)]));
        window.scrollTo({ top: 0 });
        const value = saveColle({ kind: 'practice', subject: 'francais', date: dayKey(), frId: text.id, title: text.title, problem, scores: sc, maxes, score20, durations, notes: [self.trim(), notes.trim() && `Notes de préparation :\n${notes.trim()}`].filter(Boolean).join('\n\n') });
        if (rec.blob) saveColleAudio(value.id, rec.blob);
        onSaved(value);
      }}>Enregistrer et voir le corrigé</button>
    </div>
  );
}
