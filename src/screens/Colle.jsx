// Un article : texte (mots utiles surlignés), fiche de colle générée, simulation chronométrée.
import { ask } from '../lib/ask.js';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, findArticle, addVocab, hasWord, saveColle, saveColleAudio, toast } from '../lib/store.js';
import { buildColle } from '../lib/colle.js';
import { THEME_BY_ID } from '../data/vocab.js';
import { dayKey } from '../lib/dates.js';
import { Icon, Back } from '../components/Icon.jsx';
import { Sheet, Confetti } from '../components/Toasts.jsx';
import { colleSheet, fmt } from './English.jsx';
import { SpeakBtn, WordEditor } from '../components/WordEditor.jsx';
import { readAloud, canSpeak } from '../lib/speech.js';
import { printArticle } from '../components/PrintDocs.jsx';
import { safeHref } from '../lib/safe.js';
import { plural } from '../lib/recap.js';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const keyOf = (en) => en.toLowerCase().replace(/^(a|an|the|to)\s+/, '').replace(/\s*\(.*?\)\s*/g, ' ').split(/\s*\/\s*/)[0].replace(/…/g, '').trim();

/** Découpe un paragraphe en morceaux, les mots du lexique et les mots rares étant marqués. */
function useMarker(lexicon, hard) {
  return useMemo(() => {
    const entries = [];
    for (const e of lexicon) { const k = keyOf(e.en); if (k.length >= 3) entries.push({ k, e, type: 'lx' }); }
    for (const h of hard) entries.push({ k: h, e: { en: h }, type: 'hd' });
    entries.sort((a, b) => b.k.length - a.k.length);
    if (!entries.length) return (p) => [p];
    const re = new RegExp(`\\b(${entries.map((x) => esc(x.k).replace(/\s+/g, '\\s+') + (x.type === 'lx' ? '(?:s|es|d|ed|ing)?' : '')).join('|')})\\b`, 'gi');
    const find = (m) => { const low = m.toLowerCase(); return entries.find((x) => low.startsWith(x.k.toLowerCase().split(' ')[0]) && new RegExp(`^${esc(x.k).replace(/\s+/g, '\\s+')}`, 'i').test(low)); };
    return (p) => {
      const out = [];
      let last = 0;
      for (const m of p.matchAll(re)) {
        const hit = find(m[0]);
        if (!hit) continue;
        // majuscule en milieu de phrase : nom propre (« United States »), on ne surligne pas
        if (/^[A-Z]/.test(m[0]) && m.index > 0 && !/[.!?:“"]\s*$/.test(p.slice(0, m.index))) continue;
        if (m.index > last) out.push(p.slice(last, m.index));
        out.push({ text: m[0], ...hit });
        last = m.index + m[0].length;
      }
      if (last < p.length) out.push(p.slice(last));
      return out;
    };
  }, [lexicon, hard]);
}

function ArticleText({ article, built, onWord, compact = false, reading = -1 }) {
  const mark = useMarker(built.analysis.lexicon, compact ? [] : built.analysis.hard);
  const box = useRef(null);
  useEffect(() => {
    if (reading < 0) return;
    box.current?.children[reading]?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, [reading]);
  return (
    <div class={`article ${compact ? 'compact' : ''}`} ref={box}>
      {article.paragraphs.map((p, i) => (p.startsWith('## ')
        ? <h4 class={i === reading ? 'reading' : ''}>{p.slice(3)}</h4>
        : <p class={i === reading ? 'reading' : ''}>{mark(p).map((x) => (typeof x === 'string' ? x : <mark class={x.type} onClick={() => onWord?.(x)}>{x.text}</mark>))}</p>))}
      {article.excerpt && <p class="art-cut">[…] <span>Extrait : le début de l’article, pour tenir sur une page A4{article.fullWords ? ` (${article.words} mots sur ${article.fullWords})` : ''}.</span></p>}
    </div>
  );
}

const RATES = [0.8, 1, 1.15];
/** Lecteur audio de l'article (synthèse vocale du téléphone, voix anglaise). */
function ArticleAudio({ article, reading, setReading }) {
  const [on, setOn] = useState(false);
  const [rate, setRate] = useState(() => Number(localStorage.getItem('braise-read-rate')) || 1);
  const stop = useRef(null);
  const last = useRef(0);
  useEffect(() => () => stop.current?.(), []);
  if (!canSpeak()) return null;
  const play = (from = last.current, r = rate) => {
    stop.current?.();
    setOn(true);
    stop.current = readAloud(article.paragraphs, {
      start: from, rate: r,
      onIndex: (i) => { last.current = i; setReading(i); },
      onEnd: () => { setOn(false); setReading(-1); last.current = 0; },
    });
  };
  const pause = () => { stop.current?.(); setOn(false); };
  const changeRate = () => {
    const r = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    setRate(r); localStorage.setItem('braise-read-rate', String(r));
    if (on) play(last.current, r);
  };
  return (
    <div class="audio-bar">
      <button class="btn primary small" onClick={() => (on ? pause() : play())}><Icon name={on ? 'stop' : 'speaker'} size={16} /> {on ? 'Pause' : reading >= 0 || last.current > 0 ? 'Reprendre' : 'Écouter l’article'}</button>
      <button class="btn ghost small" onClick={changeRate} title="Vitesse de lecture">{String(rate).replace('.', ',')}×</button>
      {(on || last.current > 0) && <button class="btn ghost small" onClick={() => { last.current = 0; play(0); }}>Depuis le début</button>}
      <span class="tiny faint grow" style={{ textAlign: 'right' }}>voix anglaise du téléphone</span>
    </div>
  );
}

function WordPop({ hit, onClose, article }) {
  const [editing, setEditing] = useState(false);
  const e = hit.e;
  const has = hasWord(e.en);
  if (editing) return <WordEditor initial={{ en: e.en, fr: e.fr || '', theme: e.theme || article.theme, source: article.id }} onClose={onClose} />;
  return (
    <Sheet onClose={onClose}>
      <div class="row" style={{ gap: 8 }}>
        <h2 class="grow">{e.en}</h2>
        <SpeakBtn text={e.en} size={20} />
      </div>
      {e.fr ? <p style={{ fontSize: 'var(--fs-lg)', marginTop: 6 }}>{e.fr}</p> : <p class="small muted" style={{ marginTop: 6 }}>Mot peu courant repéré dans l’article. Cherche sa traduction et ajoute-le à tes cartes.</p>}
      {e.theme && <p class="tiny faint">{THEME_BY_ID[e.theme]?.emoji} {THEME_BY_ID[e.theme]?.name}</p>}
      <div class="row wrap" style={{ marginTop: 16, gap: 8 }}>
        <a class="btn outline small" href={`https://www.wordreference.com/enfr/${encodeURIComponent(keyOf(e.en))}`} target="_blank" rel="noopener"><Icon name="link" size={15} /> WordReference</a>
        {has ? <span class="chip done">✓ Déjà dans tes cartes</span>
          : e.fr ? <button class="btn primary small grow" onClick={() => { addVocab([{ en: e.en, fr: e.fr, theme: e.theme, source: article.id }]); toast({ icon: '🃏', title: 'Mot ajouté', text: `${e.en} — deux cartes créées` }); onClose(); }}><Icon name="plus" size={15} /> Ajouter aux cartes</button>
            : <button class="btn primary small grow" onClick={() => setEditing(true)}><Icon name="plus" size={15} /> Ajouter avec ma traduction</button>}
      </div>
    </Sheet>
  );
}

// ---------------- Page article ----------------
export function Colle({ articleId, query }) {
  const s = useStore();
  const article = findArticle(articleId);
  const [tab, setTab] = useState(query.get('run') ? 'run' : 'text');
  const [seed, setSeed] = useState(1);
  const [word, setWord] = useState(null);
  const [reading, setReading] = useState(-1);
  const [printing, setPrinting] = useState(false);
  const built = useMemo(() => (article ? buildColle(article, seed) : null), [article, seed]);
  if (!article) {
    return (
      <div>
        <Back href="#/colles?s=anglais">Colles d’anglais</Back>
        <div class="card tint" style={{ marginTop: 12 }}>Cet article n’est plus dans la liste d’actualité (elle se renouvelle chaque jour).</div>
      </div>
    );
  }
  if (tab === 'run') return <ColleRun article={article} built={built} onExit={() => setTab('sheet')} />;

  return (
    <div>
      <Back href="#/colles?s=anglais">Colles d’anglais</Back>
      <div class="eyebrow" style={{ marginTop: 8 }}>{THEME_BY_ID[built.theme]?.emoji} {[article.source, built.date].filter(Boolean).join(' · ')}</div>
      <h1 class="art-h1">{article.title}</h1>
      <div class="small muted">{article.authors?.length ? article.authors.join(' ; ') + ' · ' : ''}{built.analysis.words} mots · {built.analysis.readingMin} min de lecture</div>
      <div class="row wrap" style={{ gap: 8, margin: '14px 0' }}>
        <button class="btn primary" onClick={() => setTab('run')}><Icon name="mic" size={17} /> Simuler la colle</button>
        {article.url && <a class="btn outline" href={safeHref(article.url)} target="_blank" rel="noopener"><Icon name="link" size={16} /> Article original</a>}
        <button class="btn ghost" onClick={() => setPrinting(true)}><Icon name="print" size={16} /> Imprimer</button>
      </div>
      {printing && (
        <Sheet onClose={() => setPrinting(false)}>
          <h2>Imprimer en A4</h2>
          <p class="small muted">Pour annoter le texte au stylo comme le jour de la colle. Tu peux aussi choisir « Enregistrer en PDF ».</p>
          <div class="stack" style={{ gap: 8, marginTop: 10 }}>
            <button class="btn primary big" onClick={() => { setPrinting(false); printArticle(article); }}><Icon name="doc" size={18} /> L’article seul (une page)</button>
            <button class="btn outline" onClick={() => { setPrinting(false); printArticle(article, { fiche: <><h1>Fiche de colle</h1><ColleFiche article={article} built={built} compact /></> }); }}><Icon name="bulb" size={17} /> L’article + la fiche de colle</button>
            <button class="btn ghost" onClick={() => setPrinting(false)}>Annuler</button>
          </div>
        </Sheet>
      )}
      <div class="subtabs">
        <button class={tab === 'text' ? 'on' : ''} onClick={() => setTab('text')}><Icon name="doc" size={16} /> Texte</button>
        <button class={tab === 'sheet' ? 'on' : ''} onClick={() => setTab('sheet')}><Icon name="bulb" size={16} /> Fiche de colle</button>
      </div>
      {tab === 'text' ? (
        <>
          <p class="tiny faint"><mark class="lx">surligné</mark> : vocabulaire de prépa (touche pour la traduction) · <mark class="hd">souligné</mark> : mot plus rare à chercher.</p>
          <ArticleAudio article={article} reading={reading} setReading={setReading} />
          <ArticleText article={article} built={built} onWord={setWord} reading={reading} />
          {article.licence && <p class="tiny faint" style={{ marginTop: 14 }}>© {article.authors?.join(', ') || article.source}. Publié par {article.source} sous licence {article.licence}{article.excerpt ? ', extrait non modifié' : ''}{article.url ? <> — <a href={safeHref(article.url)} target="_blank" rel="noopener">texte original</a></> : null}.</p>}
        </>
      ) : <ColleFiche article={article} built={built} onReroll={() => setSeed((x) => x + 1)} />}
      {word && <WordPop hit={word} article={article} onClose={() => setWord(null)} />}
    </div>
  );
}

function Step({ n, title, time, children }) {
  return (
    <section class="card step">
      <div class="step-h"><span class="step-n">{n}</span><h3 class="grow">{title}</h3>{time && <span class="tiny faint">{time}</span>}</div>
      {children}
    </section>
  );
}

const Phr = ({ items }) => <ul class="phr">{items.map((p) => <li>{p}</li>)}</ul>;

export function ColleFiche({ article, built: b, onReroll, compact = false }) {
  const [pick, setPick] = useState(0);
  const lex = b.analysis.lexicon;
  const missing = lex.filter((e) => !hasWord(e.en));
  useStore((s) => s.kv.userCards); // rafraîchit les « déjà ajouté »
  return (
    <div class="stack fiche">
      {!compact && (
        <div class="row between wrap" style={{ gap: 8 }}>
          <p class="tiny faint grow" style={{ margin: 0 }}>Fiche fabriquée automatiquement à partir du texte (statistiques et modèles, sans IA) : une base de travail à vérifier, pas un corrigé officiel.</p>
          <button class="btn small outline" onClick={onReroll}><Icon name="shuffle" size={15} /> Autres propositions</button>
        </div>
      )}

      <Step n="1" title="Introduction" time="1 min – 1 min 30">
        <div class="kv"><b>Accroche</b><span>{b.hookSentence ? <>Repère d’actualité dans le texte : <i>« {b.hookSentence} »</i></> : 'Pourquoi cet article est-il publié maintenant ? (un événement, une évolution, une nouveauté, une étude…)'}</span></div>
        <div class="kv"><b>Paratexte</b><span>{[article.source, b.date, article.authors?.length ? `par ${article.authors.join(', ')}` : null].filter(Boolean).join(' · ')}{b.outlet && <><br /><span class="muted">{b.outlet.fr}</span>{b.outlet.say && <><br /><span class="tiny">🗣 {b.outlet.say}</span></>}</>}</span></div>
        <div class="kv"><b>Nature</b><span>{b.nature.en} ({b.nature.fr}). <span class="muted">{b.nature.why}</span></span></div>
        <div class="kv"><b>Thème</b><span>{b.verbs.map((v) => <code class="pill">{v}</code>)} <span class="muted">…{b.topic}{b.focus ? ` (${b.focus.fr})` : ''}</span></span></div>
        <div class="model"><div class="eyebrow">Exemple</div>{b.intro.map((l) => <p>{l}</p>)}</div>
        <p class="tiny faint">Exploite le paratexte (lectorat, point de vue, contexte de la date) plutôt que de le lire. Pas d’annonce de plan stéréotypée.</p>
      </Step>

      <Step n="2" title="Compte rendu" time="3 – 4 min">
        <p class="small muted">Organisé et non linéaire, sans commentaire personnel. Reformule avec tes mots. Idées principales regroupées :</p>
        {b.summaryAxes.map((ax) => (
          <div class="axis">
            <div class="axis-h">{ax.label}</div>
            <ul>{ax.items.map((x) => <li>{x}</li>)}</ul>
          </div>
        ))}
        {b.analysis.keywords.length > 0 && <div class="kv"><b>Mots-clés</b><span>{b.analysis.keywords.map((k) => <code class="pill">{k}</code>)}</span></div>}
        {b.references.length > 0 && <div class="kv"><b>À expliciter</b><span>{b.references.join(' · ')} <span class="muted">— références (personnes, institutions, lieux) à présenter brièvement, sans prendre position.</span></span></div>}
        <div class="kv"><b>Verbes</b><span>{b.reporting.map((v) => <code class="pill">the author {v}</code>)}</span></div>
      </Step>

      <Step n="3" title="Transition & problématique">
        <p class="small muted">À éviter : « Now I would like to make a few comments ». La problématique doit fonder ton plan. Choisis :</p>
        <div class="issues">
          {b.issues.map((q, i) => <button class={`issue ${pick === i ? 'on' : ''}`} onClick={() => setPick(i)}>{q}</button>)}
        </div>
        <Phr items={['This leads us to wonder whether…', 'The article therefore raises the question of…', `${b.issues[pick]} In order to answer this question, I will first… then… and finally…`]} />
      </Step>

      <Step n="4" title="Commentaire" time="5 – 6 min">
        <div class="plans">
          {b.plans.map((p) => (
            <div class="plan"><div class="eyebrow">{p.name}</div><ol>{p.parts.map((x) => <li>{x}</li>)}</ol></div>
          ))}
        </div>
        <details class="more" open={!compact}>
          <summary>Angles possibles (méthode)</summary>
          {b.angles.map((a) => <div class="kv"><b>{a.t}</b><span>{a.d}<br /><i class="tiny">{a.en}</i></span></div>)}
        </details>
        <details class="more">
          <summary>Regard critique sur l’article</summary>
          <ul class="phr">{b.critique.map((c) => <li>{c}</li>)}</ul>
        </details>
        {b.examples.length > 0 && (
          <details class="more">
            <summary>Exemples du monde anglophone</summary>
            <p class="tiny faint">Seulement s’ils éclairent l’enjeu : il ne s’agit pas de « plaquer du cours ».</p>
            <ul class="phr">{b.examples.map((c) => <li>{c}</li>)}</ul>
          </details>
        )}
        <Phr items={b.phrases.argue} />
      </Step>

      <Step n="5" title="Conclusion" time="1 min max">
        <p class="small muted">Un bilan sans répéter, puis une ouverture qui peut lancer l’entretien.</p>
        <div class="kv"><b>Ouverture</b><span>{b.openQ}</span></div>
        <Phr items={b.phrases.conclude} />
      </Step>

      <Step n="6" title="Entretien">
        <p class="small muted">Sois souple et réactif. Questions que le colleur pourrait te poser — entraîne-toi à y répondre à voix haute :</p>
        <ul class="phr">{b.followUps.map((q) => <li>{q} <SpeakBtn text={q} size={14} /></li>)}</ul>
      </Step>

      {lex.length > 0 && (
        <section class="card">
          <div class="row between wrap" style={{ gap: 8 }}>
            <h3>Vocabulaire de l’article</h3>
            {missing.length > 0 && <button class="btn small primary" onClick={() => { const n = addVocab(missing.map((e) => ({ ...e, source: article.id }))); toast({ icon: '🃏', title: plural(n, 'mot ajouté', 'mots ajoutés'), text: 'Deux cartes par mot' }); }}>Tout ajouter ({missing.length})</button>}
          </div>
          <div class="list" style={{ marginTop: 4 }}>
            {lex.map((e) => (
              <div class="list-item word-row">
                <SpeakBtn text={e.en} />
                <div class="grow"><div class="w-en">{e.en}</div><div class="small muted">{e.fr}</div></div>
                {hasWord(e.en) ? <span class="chip done">✓</span> : <button class="btn icon outline" aria-label="Ajouter" onClick={() => addVocab([{ ...e, source: article.id }])}><Icon name="plus" size={16} /></button>}
              </div>
            ))}
          </div>
        </section>
      )}

      <details class="card more">
        <summary>Trame rédigée (exemple)</summary>
        <p class="tiny faint">À lire pour t’inspirer, pas à apprendre : en colle, on parle à partir de notes, jamais de phrases rédigées.</p>
        {b.model.map((m) => (
          <div class="model"><div class="eyebrow">{m.part}</div>{m.lines.map((l) => <p>{l}</p>)}{m.note && <p class="tiny faint">{m.note}</p>}</div>
        ))}
      </details>

      <details class="card more">
        <summary>Erreurs fréquentes à l’oral</summary>
        <ul class="phr">{b.pitfalls.map((p) => <li>{p}</li>)}</ul>
      </details>
    </div>
  );
}

// ---------------- Simulation ----------------
export function useNow(on) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [on]);
  return now;
}

export function useWakeLock(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return;
    let lock = null;
    const get = () => navigator.wakeLock.request('screen').then((l) => { lock = l; }).catch(() => {});
    get();
    const vis = () => document.visibilityState === 'visible' && get();
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); lock?.release?.(); };
  }, [on]);
}

export const buzz = (p = [180, 90, 180]) => navigator.vibrate?.(p);

// chronomètre discret : petit, et masquable (préférence gardée sur l'appareil)
export function useHideTimer() {
  const [hide, setHide] = useState(() => localStorage.getItem('braise-hide-timer') === '1');
  const toggle = () => setHide((h) => { localStorage.setItem('braise-hide-timer', h ? '0' : '1'); return !h; });
  return [hide, toggle];
}
export function TimeLabel({ hide, onToggle, over, children }) {
  return (
    <button class={`timer ${over && !hide ? 'over' : ''}`} onClick={onToggle} title={hide ? 'Afficher le temps' : 'Masquer le temps'}>
      {hide ? <span class="timer-hidden">temps masqué</span> : children}
      <Icon name={hide ? 'clock' : 'eyeoff'} size={13} />
    </button>
  );
}

/** Enregistreur (micro) : start/stop, puis `blob` et `url` pour réécouter. */
export function useRecorder() {
  const [state, setState] = useState({ on: false, url: null, blob: null, error: null });
  const rec = useRef(null);
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        setState({ on: false, url: URL.createObjectURL(blob), blob, type: blob.type, error: null });
      };
      mr.start(1000);
      rec.current = mr;
      setState({ on: true, url: null, blob: null, error: null });
    } catch (e) {
      setState({ on: false, url: null, blob: null, error: 'Micro indisponible (autorise l’accès au micro pour t’enregistrer).' });
    }
  };
  const stop = () => { if (rec.current?.state === 'recording') rec.current.stop(); };
  const reset = () => { stop(); setState({ on: false, url: null, blob: null, error: null }); };
  useEffect(() => () => stop(), []);
  return { ...state, start, stop, reset };
}

function ColleRun({ article, built, onExit }) {
  const s = useStore();
  const sheet = colleSheet(s.kv.settings);
  const [step, setStep] = useState('ready');
  const [record, setRecord] = useState(true);
  const [notes, setNotes] = useState('');
  const [t0, setT0] = useState(0);
  const [prepSec, setPrepSec] = useState(0);
  const [marks, setMarks] = useState([]); // instants de passage d'une partie à l'autre
  const [talkSec, setTalkSec] = useState(0);
  const [saved, setSaved] = useState(null);
  const now = useNow(step === 'prep' || step === 'oral');
  const rec = useRecorder();
  const [hideT, toggleT] = useHideTimer();
  useWakeLock(step === 'prep' || step === 'oral');
  useEffect(() => { document.body.classList.add('session-mode'); return () => document.body.classList.remove('session-mode'); }, []);
  const el = (now - t0) / 1000;

  // préparation : vibration à chaque changement de phase et à la fin
  const prepTotal = sheet.prepMin * 60;
  const bounds = sheet.prep.reduce((acc, p) => [...acc, (acc.at(-1) || 0) + p.min * 60], []);
  const phase = Math.min(sheet.prep.length - 1, bounds.findIndex((b) => el < b) === -1 ? sheet.prep.length - 1 : bounds.findIndex((b) => el < b));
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
  const part = marks.length; // 0..talk.length (talk.length = entretien)
  const nextPart = () => { setMarks((m) => [...m, el]); buzz([60]); };
  const finish = () => {
    const n = sheet.talk.length;
    setTalkSec(marks.length >= n ? marks[n - 1] : el);
    if (marks.length < n) setMarks([...marks, el]);
    rec.stop(); setStep('eval'); window.scrollTo({ top: 0 });
  };

  if (step === 'ready') {
    return (
      <div>
        <div class="session-top">
          <button class="btn icon ghost" onClick={onExit} aria-label="Quitter"><Icon name="close" /></button>
          <span class="small muted grow">Simulation de colle</span>
        </div>
        <h1 class="art-h1" style={{ marginTop: 10 }}>{article.title}</h1>
        <p class="small muted">{article.source} · {built.analysis.words} mots</p>
        <div class="card" style={{ marginTop: 14 }}>
          <h3>Déroulé</h3>
          <ol class="m-list">
            <li><b>Préparation · {sheet.prepMin} min.</b> L’article et une zone de notes. Le minuteur te guide : {sheet.prep.map((p) => `${p.min} min ${p.label.toLowerCase()}`).join(', ')}.</li>
            <li><b>Présentation · {sheet.talkMin} min.</b> Parle sans lire, à partir de tes notes. Touche « Partie suivante » à chaque étape pour suivre ton timing.</li>
            <li><b>Entretien.</b> Des questions du colleur s’affichent : réponds à voix haute.</li>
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
          <button class="btn icon ghost" onClick={() => ask('Arrêter la simulation ?', { yes: 'Arrêter', no: 'Continuer', danger: true }, onExit)} aria-label="Quitter"><Icon name="close" /></button>
          <div class="grow">
            <TimeLabel hide={hideT} onToggle={toggleT} over={prepDone}>{prepDone ? `+${fmt(el - prepTotal)}` : fmt(left)}</TimeLabel>
            <div class="seg-track">{sheet.prep.map((x, i) => <span style={{ flexGrow: x.min }} class={i < phase || prepDone ? 'done' : i === phase ? 'on' : ''}><i style={i === phase && !prepDone ? { width: `${(1 - phaseLeft / (x.min * 60)) * 100}%` } : null} /></span>)}</div>
          </div>
          <button class="btn primary small" onClick={startOral}>Oral <Icon name="play" size={14} fill stroke={0} /></button>
        </div>
        <div class="phase-card">
          {prepDone ? <><b>Temps écoulé !</b> Passe à l’oral.</> : <><b>{p.label}</b>{hideT ? '' : ` · encore ${fmt(phaseLeft)}`}<div class="tiny muted">{p.tip}</div></>}
        </div>
        <label class="field"><span>Mes notes (mots-clés, pas de phrases)</span><textarea rows={5} value={notes} onInput={(e) => setNotes(e.target.value)} placeholder={'Intro : …\nCR : 1) … 2) …\nProblématique : …\nI. …  II. …'} /></label>
        <div style={{ marginTop: 14 }}><ArticleText article={article} built={built} compact /></div>
      </div>
    );
  }

  if (step === 'oral') {
    const total = sheet.talk.reduce((a, x) => a + x.sec, 0);
    const inTalk = part >= sheet.talk.length;
    const cur = sheet.talk[part];
    const target = sheet.talk.slice(0, part + 1).reduce((a, x) => a + x.sec, 0);
    const partStart = marks[part - 1] || 0;
    return (
      <div>
        <div class="session-top timer-top">
          <button class="btn icon ghost" onClick={() => ask('Arrêter la simulation ?', { yes: 'Arrêter', no: 'Continuer', danger: true }, () => { rec.stop(); onExit(); })} aria-label="Quitter"><Icon name="close" /></button>
          <div class="grow">
            <TimeLabel hide={hideT} onToggle={toggleT} over={!inTalk && el > total}>{fmt(el)} / {fmt(total)}</TimeLabel>
            <div class="seg-track">{sheet.talk.map((x, i) => <span style={{ flexGrow: x.sec }} class={i < part ? 'done' : i === part ? 'on' : ''}><i style={i === part ? { width: `${Math.min(100, ((el - partStart) / x.sec) * 100)}%` } : null} /></span>)}</div>
          </div>
          {rec.on && <span class="rec-dot" title="Enregistrement en cours">● REC</span>}
        </div>
        {rec.error && <p class="small" style={{ color: 'var(--st-due)' }}>{rec.error}</p>}
        {!inTalk ? (
          <div class="oral-card">
            <div class="eyebrow">Partie {part + 1}/{sheet.talk.length} · visé : {cur.hint}</div>
            <h2>{cur.label}</h2>
            {!hideT && <div class="small muted">{fmt(el - partStart)} sur cette partie{el > target + 30 ? ' · pense à avancer' : ''}</div>}
            <ul class="phr" style={{ marginTop: 10 }}>{(sheet.criteria.find((c) => c.id === cur.id)?.tips || []).slice(0, 3).map((t) => <li>{t}</li>)}</ul>
            <button class="btn primary big" style={{ marginTop: 14 }} onClick={nextPart}>{part + 1 < sheet.talk.length ? <>Partie suivante : {sheet.talk[part + 1].label}</> : <>Fin de la présentation → entretien</>}</button>
          </div>
        ) : (
          <div class="oral-card">
            <div class="eyebrow">Entretien</div>
            <h2>Le colleur te pose des questions</h2>
            <p class="small muted">Réponds à voix haute, en développant (30 s à 1 min par question).</p>
            <ul class="phr big-q">{built.followUps.slice(0, 3).map((q) => <li>{q} <SpeakBtn text={q} size={15} /></li>)}</ul>
            <button class="btn primary big" style={{ marginTop: 14 }} onClick={finish}>Terminer et m’évaluer</button>
          </div>
        )}
        {notes && <details class="card more" style={{ marginTop: 12 }}><summary>Mes notes</summary><p class="small" style={{ whiteSpace: 'pre-wrap' }}>{notes}</p></details>}
        {!inTalk && <button class="btn ghost small" style={{ marginTop: 10 }} onClick={finish}>Terminer maintenant</button>}
      </div>
    );
  }

  // auto-évaluation puis corrigé
  const parts = marks.slice(0, sheet.talk.length).map((m, i) => m - (marks[i - 1] || 0));
  return (
    <Eval article={article} built={built} sheet={sheet} rec={rec} notes={notes}
      durations={{ prep: Math.round(prepSec), talk: Math.round(talkSec || el), parts: parts.map(Math.round) }}
      saved={saved} onSaved={setSaved} onExit={onExit} />
  );
}

function Eval({ article, built, sheet, rec, notes, durations, saved, onSaved, onExit }) {
  const [checks, setChecks] = useState({});
  const [scores, setScores] = useState({});
  const [problem, setProblem] = useState(built.issues[0]);
  const [self, setSelf] = useState('');
  const suggested = (c) => { const n = c.tips.filter((_, i) => checks[`${c.id}:${i}`]).length; return Math.round((c.max * n / c.tips.length) * 2) / 2; };
  const scoreOf = (c) => scores[c.id] ?? suggested(c);
  const maxTotal = sheet.criteria.reduce((a, c) => a + c.max, 0);
  const total = sheet.criteria.reduce((a, c) => a + scoreOf(c), 0);
  const score20 = Math.round((total / Math.max(1, maxTotal)) * 20 * 2) / 2;

  if (saved) {
    return (
      <div>
        <div class="celebrate" style={{ paddingTop: 10 }}>
          <Confetti />
          <h1>Colle terminée !</h1>
          <div class="big-score">{String(saved.score20).replace('.', ',')}<span>/20</span></div>
          <p class="muted small">Préparation {fmt(durations.prep)} · présentation {fmt(durations.talk)}</p>
          {rec.url && <audio controls src={rec.url} style={{ width: '100%', marginTop: 10 }} />}
          {rec.url && <a class="btn small ghost" href={safeHref(rec.url)} download={`colle-${dayKey()}.${(rec.type || '').includes('mp4') ? 'm4a' : 'webm'}`}><Icon name="download" size={15} /> Télécharger l’enregistrement</a>}
        </div>
        <h2 style={{ margin: '18px 2px 10px' }}>Fiche de corrigé</h2>
        <ColleFiche article={article} built={built} compact />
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
          <p class="small muted">Écoute avant de te noter : hésitations, prononciation, temps de chaque partie.</p>
          <audio controls src={rec.url} style={{ width: '100%', marginTop: 8 }} />
        </div>
      )}
      {durations.parts?.length > 0 && (
        <div class="card" style={{ marginTop: 10 }}>
          <h3>Ton timing</h3>
          <div class="list">
            {sheet.talk.map((t, i) => durations.parts[i] != null && (
              <div class="list-item"><span class="grow small">{t.label}</span><span class="tiny faint">visé {t.hint}</span><b class={`small ${durations.parts[i] > t.sec * 1.3 || durations.parts[i] < t.sec * 0.5 ? 'warn' : ''}`} style={{ minWidth: 44, textAlign: 'right' }}>{fmt(durations.parts[i])}</b></div>
            ))}
          </div>
        </div>
      )}
      <label class="field"><span>Ma problématique</span>
        <select value={problem} onChange={(e) => setProblem(e.target.value)}>
          {built.issues.map((q) => <option value={q}>{q.slice(0, 90)}</option>)}
          <option value="">Une autre (la mienne)</option>
        </select>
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
              <input type="range" min="0" max={c.max} step="0.5" value={scoreOf(c)} onInput={(e) => setScores({ ...scores, [c.id]: Number(e.target.value) })} class="grow" />
              <button class="btn icon outline" onClick={() => setScores({ ...scores, [c.id]: Math.min(c.max, scoreOf(c) + 0.5) })}>+</button>
            </div>
          </div>
        ))}
      </div>
      <label class="field"><span>Ce que je dois améliorer</span><textarea rows={3} value={self} onInput={(e) => setSelf(e.target.value)} placeholder="Ex. : trop lu mes notes, compte rendu trop long…" /></label>
      <div class="card tint row between" style={{ marginTop: 14 }}><b>Total</b><b style={{ fontSize: 'var(--fs-xl)' }}>{String(score20).replace('.', ',')}/20</b></div>
      <button class="btn primary big" style={{ marginTop: 14 }} onClick={() => {
        const maxes = Object.fromEntries(sheet.criteria.map((c) => [c.id, c.max]));
        const sc = Object.fromEntries(sheet.criteria.map((c) => [c.id, scoreOf(c)]));
        window.scrollTo({ top: 0 });
        const value = saveColle({ kind: 'practice', date: dayKey(), articleId: article.id, title: article.title, source: article.source, problem, scores: sc, maxes, score20, durations, notes: [self.trim(), notes.trim() && `Notes de préparation :\n${notes.trim()}`].filter(Boolean).join('\n\n') });
        if (rec.blob) saveColleAudio(value.id, rec.blob);
        onSaved(value);
      }}>Enregistrer et voir le corrigé</button>
    </div>
  );
}
