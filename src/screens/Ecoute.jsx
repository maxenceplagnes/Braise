// Compréhension orale (anglais) : un document audio, deux écoutes, une restitution,
// comme à l'oral de Centrale ; écoute libre phrase par phrase ; dictée.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, saveEcoute, addVocab, addMistake, toast } from '../lib/store.js';
import { ECOUTES, ECOUTE_BY_ID, ecouteStats, LEVELS } from '../data/ecoutes.js';
import { sentencesOf, findIdeas, countWords, diffDictation, dictationSentences } from '../lib/ecoute.js';
import { speakParts, stopParts, canSpeak, activeEngine, primeSpeech } from '../lib/speech.js';
import { getGeminiKey, correctEcoute } from '../lib/gemini.js';
import { agoDay, dayKey } from '../lib/dates.js';
import { Icon } from '../components/Icon.jsx';

const RATE_KEY = 'braise-ecoute-rate';
const RATES = [[0.85, 'Lente'], [1, 'Normale'], [1.1, 'Rapide'], [1.25, 'Très rapide']];
const getRate = () => { const r = Number(localStorage.getItem(RATE_KEY)); return RATES.some(([v]) => v === r) ? r : 1; };
const mmss = (min) => { const s = Math.round(min * 60); return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`; };
const BACK = <a class="btn ghost small" href="#/outils?s=anglais" style={{ marginLeft: -10 }}><Icon name="back" size={18} /> Outils d’anglais</a>;

export function Ecoute({ arg, sub }) {
  useEffect(() => { primeSpeech(); return () => stopParts(); }, []);
  const doc = arg && ECOUTE_BY_ID[arg];
  if (arg && !doc) return <div>{BACK}<p class="muted">Document introuvable.</p></div>;
  if (!doc) return <EcouteList />;
  return sub === 'dictee' ? <Dictation doc={doc} key={`d${doc.id}`} /> : <Listening doc={doc} free={sub === 'libre'} key={`${sub}${doc.id}`} />;
}

/* ---------------------------------------------------------------- liste */
function RatePicker({ rate, setRate }) {
  return (
    <div class="set-row ec-rate">
      <span>Vitesse de lecture</span>
      <div class="seg">
        {RATES.map(([v, l]) => <button class={rate === v ? 'on' : ''} onClick={() => { setRate(v); localStorage.setItem(RATE_KEY, String(v)); }}>{l}</button>)}
      </div>
    </div>
  );
}

function EcouteList() {
  const s = useStore();
  const [rate, setRate] = useState(getRate);
  const hist = (s.kv.ecoutes || []).filter((x) => !x.deleted);
  const engine = canSpeak() ? activeEngine() : null;
  return (
    <div class="ec-page">
      {BACK}
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">Anglais · oral</div>
          <h1>Compréhension orale</h1>
        </div>
      </div>
      <div class="card tint ec-intro">
        <p class="small" style={{ margin: 0 }}>Comme à l’oral de <b>Centrale</b> : tu écoutes un document <b>deux fois</b> (la première sans noter), puis tu en fais la <b>restitution en anglais</b>. Epsilon repère les idées clés que tu as retrouvées, te pose des questions de détail et te donne la transcription. Tu peux aussi t’entraîner librement, phrase par phrase, ou faire des <b>dictées</b> pour affiner l’oreille.</p>
        <p class="tiny faint" style={{ margin: '8px 0 0' }}>{ECOUTES.length} documents originaux (personnes et chiffres inventés), lus par les voix anglaises de ton appareil{engine === 'builtin' ? ' (voix intégrée d’Epsilon : une seule voix pour tous les intervenants)' : ', avec plusieurs accents quand ils sont installés'}. Vitesse, accent et voix se règlent aussi dans Réglages → Voix.</p>
      </div>
      {!canSpeak() && <div class="card" style={{ marginTop: 10 }}><p class="small" style={{ margin: 0 }}>Ce navigateur ne sait pas lire de texte à voix haute : essaie un autre navigateur, ou ajoute ta clé Gemini dans les Réglages.</p></div>}
      <RatePicker rate={rate} setRate={setRate} />
      <div class="ec-list">
        {ECOUTES.map((d) => {
          const st = ecouteStats(d, rate);
          const mine = hist.filter((x) => x.doc === d.id).sort((a, b) => b.ts - a.ts);
          const lastOral = mine.find((x) => x.mode !== 'dictee');
          const lastDict = mine.find((x) => x.mode === 'dictee');
          return (
            <div class="card ec-doc">
              <div class="row between" style={{ gap: 8 }}>
                <span class="chip">{d.kind}</span>
                <span class="tiny faint">{LEVELS[d.level]} · ≈ {mmss(st.minutes)}</span>
              </div>
              <h3 style={{ margin: '8px 0 2px' }}>{d.title}</h3>
              <div class="small muted">{d.theme} · {d.speakers.length > 1 ? `${d.speakers.length} voix` : 'une voix'}</div>
              {(lastOral || lastDict) && (
                <div class="tiny ec-last">
                  {lastOral && <span>Restitution : <b>{lastOral.found?.filter(Boolean).length ?? 0}/{lastOral.total}</b> idées{lastOral.gem?.note20 != null ? ` · ${String(lastOral.gem.note20).replace('.', ',')}/20` : ''} · {agoDay(dayKey(lastOral.ts))}</span>}
                  {lastDict && <span>Dictée : <b>{Math.round((lastDict.acc || 0) * 100)} %</b> · {agoDay(dayKey(lastDict.ts))}</span>}
                </div>
              )}
              <div class="row wrap" style={{ gap: 8, marginTop: 12 }}>
                <a class="btn small primary" href={`#/ecoute/${d.id}`}><Icon name="play" size={14} fill stroke={0} /> Comme à l’oral</a>
                <a class="btn small outline" href={`#/ecoute/${d.id}/libre`}>Écoute libre</a>
                <a class="btn small ghost" href={`#/ecoute/${d.id}/dictee`}><Icon name="edit" size={14} /> Dictée</a>
              </div>
            </div>
          );
        })}
      </div>
      <div class="card ec-method">
        <h3 style={{ marginTop: 0 }}>Méthode de la restitution</h3>
        <ul class="small">
          <li><b>1re écoute</b> : sans rien écrire. Qui parle, à qui, de quoi, sur quel ton ? Quel est le genre (bulletin, interview, débat…) ?</li>
          <li><b>2e écoute</b> : notes en anglais, en abrégé ; chiffres, noms, causes et conséquences, opinions des intervenants.</li>
          <li><b>Restitution</b> : une phrase de présentation (<i>This is an extract from a radio interview in which…</i>), puis les idées dans un ordre logique, avec des liens (<i>first, then, however, as a result</i>), et les points de vue attribués (<i>according to…, she argues that…</i>). Pas d’avis personnel à ce stade.</li>
          <li>Ne recopie pas tes notes mot pour mot : reformule.</li>
        </ul>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- lecteur */
function usePlayer(sents, rate) {
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const posRef = useRef(0);
  const endCb = useRef(null);
  const stop = () => { stopParts(); setPlaying(false); };
  const play = (from = posRef.current, only = null) => {
    const list = only != null ? [sents[only]] : sents.slice(from);
    posRef.current = list[0]?.i ?? 0; setPos(posRef.current);
    setPlaying(true);
    speakParts(list.map((s) => ({ text: s.text, lang: s.lang, i: s.i })), {
      rate, key: 'ecoute',
      onPart: (p) => { posRef.current = p.i; setPos(p.i); },
      onEnd: () => {
        setPlaying(false);
        if (only != null) return;
        posRef.current = 0; setPos(0);
        endCb.current?.();
      },
      onError: (m) => { setPlaying(false); toast({ icon: '🔇', title: 'Lecture impossible', text: m, duration: 5000 }); },
    });
  };
  const seek = (i) => { const j = Math.max(0, Math.min(sents.length - 1, i)); posRef.current = j; setPos(j); if (playing) play(j); };
  useEffect(() => () => stopParts(), []);
  return { pos, playing, play, stop, seek, onEnd: (f) => { endCb.current = f; } };
}

function PlayerBar({ p, sents, doc, rate, free, label }) {
  const pct = sents.length ? (p.pos + (p.playing ? 0.5 : 0)) / sents.length : 0;
  const total = ecouteStats(doc, rate).minutes;
  return (
    <div class="card ec-player">
      {label && <div class="eyebrow" style={{ marginBottom: 10 }}>{label}</div>}
      <div class="row" style={{ gap: 14, alignItems: 'center' }}>
        {free && <button class="btn icon ghost" onClick={() => p.seek(p.pos - 1)} aria-label="Phrase précédente" title="Phrase précédente"><Icon name="back" size={18} /></button>}
        <button class={`ec-play ${p.playing ? 'on' : ''}`} onClick={() => (p.playing ? p.stop() : p.play())} aria-label={p.playing ? 'Pause' : 'Écouter'}>
          {p.playing ? <span class="ec-pause" /> : <Icon name="play" size={26} fill stroke={0} />}
        </button>
        {free && <button class="btn icon ghost" onClick={() => p.seek(p.pos + 1)} aria-label="Phrase suivante" title="Phrase suivante"><Icon name="skip" size={18} /></button>}
        <div class="grow">
          <div class="ec-wave" aria-hidden="true">{Array.from({ length: 28 }, (_, k) => <i class={k / 28 < pct ? 'on' : ''} style={{ height: `${30 + 70 * Math.abs(Math.sin(k * 1.7 + doc.id.length))}%` }} />)}</div>
          <div class="row between tiny faint" style={{ marginTop: 6 }}>
            <span>{p.playing ? 'Lecture…' : p.pos ? 'En pause' : 'Prêt'}{free ? ` · phrase ${p.pos + 1}/${sents.length}` : ''}</span>
            <span>≈ {mmss(total)}</span>
          </div>
        </div>
      </div>
      {free && <button class="btn small ghost" style={{ marginTop: 8 }} onClick={() => p.play(0, p.pos)}>Réécouter cette phrase</button>}
    </div>
  );
}

/* ---------------------------------------------------------------- écoute + restitution */
function Listening({ doc, free }) {
  const [rate, setRate] = useState(getRate);
  const sents = useMemo(() => sentencesOf(doc), [doc]);
  const p = usePlayer(sents, rate);
  // étapes : intro → l1 → l2 → resto → result (libre : intro → free → resto → result)
  const [phase, setPhase] = useState('intro');
  const [notes, setNotes] = useState('');
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(null);
  const [plays, setPlays] = useState(0);
  p.onEnd(() => {
    setPlays((n) => n + 1);
    if (phase === 'l1') setPhase('after1');
    else if (phase === 'l2') setPhase('resto');
  });
  const start = (ph) => { setPhase(ph); p.play(0); };
  const correct = (oral = false) => {
    p.stop();
    const found = oral ? doc.ideas.map(() => false) : findIdeas(doc, text);
    const item = saveEcoute({ doc: doc.id, mode: free ? 'libre' : 'oral', oral, found, total: doc.ideas.length, text: oral ? '' : text, notes, words: countWords(text), rate, plays });
    setSaved(item);
    setPhase('result');
    window.scrollTo({ top: 0 });
  };

  if (phase === 'result' && saved) return <Result doc={doc} item={saved} sents={sents} rate={rate} onItem={setSaved} />;

  const title = (
    <>
      <a class="btn ghost small" href="#/ecoute" style={{ marginLeft: -10 }} onClick={() => p.stop()}><Icon name="back" size={18} /> Compréhension orale</a>
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">{doc.kind} · {doc.theme}</div>
          <h1>{doc.title}</h1>
        </div>
      </div>
    </>
  );

  if (phase === 'intro') {
    return (
      <div class="ec-page">
        {title}
        <div class="card">
          {free ? (
            <p class="small" style={{ marginTop: 0 }}><b>Écoute libre</b> : autant d’écoutes que tu veux, phrase par phrase si besoin, notes à tout moment. Puis la restitution.</p>
          ) : (
            <p class="small" style={{ marginTop: 0 }}><b>Comme à l’oral</b> : deux écoutes complètes, sans retour en arrière. Pendant la première, <b>n’écris rien</b> : repère le genre, les intervenants et le sujet. Tu prendras des notes pendant la seconde, puis tu feras la restitution en anglais.</p>
          )}
          <div class="small muted">{doc.speakers.map((sp) => sp.name).join(' · ')}</div>
          <RatePicker rate={rate} setRate={setRate} />
          <button class="btn primary big" style={{ width: '100%', marginTop: 8 }} onClick={() => start(free ? 'free' : 'l1')}><Icon name="play" size={18} fill stroke={0} /> {free ? 'Écouter' : 'Lancer la 1re écoute'}</button>
        </div>
      </div>
    );
  }

  const notesBox = (
    <div class="card ec-notes">
      <div class="row between"><b class="small">Mes notes</b><span class="tiny faint">{countWords(notes)} mots</span></div>
      <textarea class="input" rows={7} placeholder="Notes en anglais, en abrégé : qui, quoi, chiffres, causes, conséquences, opinions…" value={notes} onInput={(e) => setNotes(e.currentTarget.value)} spellcheck={false} autocapitalize="off" />
    </div>
  );

  if (phase === 'l1' || phase === 'after1' || phase === 'l2' || phase === 'free') {
    const label = phase === 'l1' ? '1re écoute · sans prendre de notes' : phase === 'after1' ? '1re écoute terminée' : phase === 'l2' ? '2e écoute · prends des notes' : `Écoute libre${plays ? ` · ${plays} écoute${plays > 1 ? 's' : ''} complète${plays > 1 ? 's' : ''}` : ''}`;
    return (
      <div class="ec-page">
        {title}
        <PlayerBar p={p} sents={sents} doc={doc} rate={rate} free={phase === 'free'} label={label} />
        {phase === 'l1' && <div class="card tint small ec-tip">Écoute sans écrire : qui parle ? Quel genre de document ? Quel sujet, quel ton ?</div>}
        {phase === 'after1' && (
          <div class="card">
            <p class="small" style={{ marginTop: 0 }}>Note en quelques mots ce que tu as retenu, puis lance la seconde écoute.</p>
            <button class="btn primary" onClick={() => start('l2')}><Icon name="play" size={16} fill stroke={0} /> 2e écoute</button>
          </div>
        )}
        {phase !== 'l1' && notesBox}
        {(phase === 'l2' || phase === 'free') && <button class="btn outline" style={{ width: '100%' }} onClick={() => { p.stop(); setPhase('resto'); }}>Passer à la restitution</button>}
        {phase === 'l1' && <button class="btn small ghost" onClick={() => { p.stop(); setPhase('after1'); }}>J’ai fini la 1re écoute</button>}
      </div>
    );
  }

  // restitution
  const n = countWords(text);
  return (
    <div class="ec-page">
      {title}
      {notes.trim() && <details class="card ec-notes-ro"><summary class="small"><b>Mes notes</b></summary><pre class="small">{notes}</pre></details>}
      <div class="card">
        <div class="row between"><b>Restitution en anglais</b><span class={`tiny ${n >= 80 ? '' : 'faint'}`}>{n} mots</span></div>
        <p class="tiny faint" style={{ margin: '4px 0 8px' }}>Présente le document (genre, intervenants, sujet), puis ses idées dans un ordre logique. Une restitution solide fait souvent 150 à 250 mots.</p>
        <textarea class="input" rows={12} placeholder="This is an extract from… In this document, …" value={text} onInput={(e) => setText(e.currentTarget.value)} spellcheck={false} />
        <div class="row wrap" style={{ gap: 8, marginTop: 10 }}>
          <button class="btn primary" disabled={n < 15} onClick={() => correct(false)}><Icon name="check" size={16} /> Corriger</button>
          <button class="btn ghost small" onClick={() => correct(true)} title="Tu as fait ta restitution à voix haute : tu coches toi-même les idées dites">Je l’ai faite à l’oral</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- correction */
const STATUT_TONE = { retrouvée: 'mint', partielle: 'lilac', manquée: 'rose', contresens: 'rose' };

function Result({ doc, item, sents, rate, onItem }) {
  const p = usePlayer(sents, rate);
  const [show, setShow] = useState({});
  const [busy, setBusy] = useState(false);
  const found = item.found || [];
  const nFound = found.filter(Boolean).length;
  const toggle = (i) => onItem(saveEcoute({ id: item.id, found: found.map((v, k) => (k === i ? !v : v)) }));
  const allWords = () => {
    const n = addVocab(doc.glossary.map(([en, fr]) => ({ en, fr, theme: 'Compréhension orale', source: doc.title })));
    toast({ icon: '🃏', title: n ? `${n} mot${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}` : 'Déjà dans tes cartes', text: n ? 'Dans Outils → Anglais → Vocabulaire (mes mots).' : '', duration: 3500 });
  };
  const gemini = async () => {
    setBusy(true);
    try {
      const gem = await correctEcoute({ doc, text: item.text });
      onItem(saveEcoute({ id: item.id, gem }));
    } catch (e) { toast({ icon: '⚠️', title: 'Gemini', text: e.message, duration: 6000 }); }
    setBusy(false);
  };
  const toCarnet = (f) => {
    addMistake({ subjectId: 'anglais', type: 'redaction', text: `Compréhension orale : « ${f.extrait} » → ${f.correction}${f.explication ? ` (${f.explication})` : ''}`, src: `ecoute:${item.id}` });
    toast({ icon: '📓', title: 'Ajouté au carnet d’erreurs', duration: 2500 });
  };
  const pct = nFound / doc.ideas.length;
  const verdict = pct >= 0.8 ? 'Très bonne compréhension' : pct >= 0.55 ? 'L’essentiel est là' : pct >= 0.3 ? 'Compréhension partielle' : 'À réécouter';
  const gem = item.gem;
  const hasKey = !!getGeminiKey();
  return (
    <div class="ec-page">
      <a class="btn ghost small" href="#/ecoute" style={{ marginLeft: -10 }} onClick={() => p.stop()}><Icon name="back" size={18} /> Compréhension orale</a>
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">{doc.kind} · correction</div>
          <h1>{doc.title}</h1>
        </div>
      </div>

      <div class="card ec-score">
        <div class="ec-score-n"><b>{nFound}</b>/{doc.ideas.length}</div>
        <div>
          <b>{item.oral ? 'Coche les idées que tu as dites' : verdict}</b>
          <div class="small muted">{item.oral ? 'Restitution faite à voix haute.' : `idées clés repérées dans ta restitution (${item.words} mots). Epsilon cherche des mots-clés : coche ou décoche si besoin.`}</div>
        </div>
      </div>

      <div class="section-title"><h2>Idées clés</h2></div>
      <div class="card ec-ideas">
        {doc.ideas.map((idea, i) => (
          <button class={`ec-idea ${found[i] ? 'ok' : ''}`} onClick={() => toggle(i)} aria-pressed={!!found[i]}>
            <span class="ec-tick">{found[i] ? '✓' : ''}</span>
            <span>{idea.t}</span>
          </button>
        ))}
      </div>

      {!item.oral && (
        <div class="card ec-gem">
          {gem ? (
            <>
              <div class="row between"><b>✨ Correction de Gemini</b>{gem.note20 != null && <span class="ec-note">{String(gem.note20).replace('.', ',')}/20</span>}</div>
              {gem.bilan && <p class="small">{gem.bilan}</p>}
              {gem.idees?.some((d) => d.statut === 'contresens' || d.statut === 'partielle') && (
                <ul class="small ec-gem-ideas">
                  {gem.idees.filter((d) => d.statut !== 'retrouvée' && d.statut !== 'manquée').map((d) => <li><span class={`lt-pill ${STATUT_TONE[d.statut]}`}>{d.statut}</span> {d.idee}{d.commentaire ? <span class="muted"> — {d.commentaire}</span> : ''}</li>)}
                </ul>
              )}
              {gem.fautes?.length > 0 && (
                <div class="ec-fautes">
                  <b class="small">Fautes de langue</b>
                  {gem.fautes.map((f) => (
                    <div class="ec-faute small"><span class="strike">{f.extrait}</span> → <b>{f.correction}</b>{f.explication && <div class="tiny muted">{f.explication}</div>}<button class="btn tiny ghost" onClick={() => toCarnet(f)}>+ carnet</button></div>
                  ))}
                </div>
              )}
              {gem.conseils?.length > 0 && <ul class="small">{gem.conseils.map((c) => <li>{c}</li>)}</ul>}
            </>
          ) : hasKey ? (
            <div class="row between wrap" style={{ gap: 8 }}>
              <span class="small"><b>Correction détaillée</b><br /><span class="tiny faint">Gemini note sur 20, repère les contresens et les fautes de langue</span></span>
              <button class="btn small" disabled={busy} onClick={gemini}>{busy ? 'Correction…' : '✨ Corriger avec Gemini'}</button>
            </div>
          ) : <span class="tiny faint">Avec ta clé Gemini (Réglages), tu peux aussi avoir une note sur 20, les contresens et tes fautes de langue.</span>}
        </div>
      )}

      <div class="section-title"><h2>Questions de détail</h2></div>
      <div class="card ec-qs">
        {doc.questions.map((q, i) => (
          <div class="ec-q">
            <div class="small"><b>{i + 1}.</b> {q.q}</div>
            {show[i] ? <div class="small ec-a">{q.a}</div> : <button class="btn tiny ghost" onClick={() => setShow({ ...show, [i]: true })}>Voir la réponse</button>}
          </div>
        ))}
      </div>

      <div class="section-title row between"><h2>Transcription</h2></div>
      <PlayerBar p={p} sents={sents} doc={doc} rate={rate} free label="Réécoute en suivant le texte" />
      <div class="card ec-transcript">
        {doc.lines.map(([sp], line) => (
          <p>
            {doc.speakers.length > 1 && <b class="ec-sp">{doc.speakers[sp]?.name} : </b>}
            {sents.filter((x) => x.line === line).map((x) => <span class={`ec-s ${p.playing && p.pos === x.i ? 'now' : ''}`} onClick={() => p.play(x.i)}>{x.text} </span>)}
          </p>
        ))}
      </div>

      <div class="section-title row between"><h2>Vocabulaire</h2><button class="btn small ghost" onClick={allWords}><Icon name="cards" size={15} /> Tout en cartes</button></div>
      <div class="card ec-gloss">
        {doc.glossary.map(([en, fr]) => <div class="row between small"><b>{en}</b><span class="muted">{fr}</span></div>)}
      </div>

      {item.text && <details class="card ec-notes-ro"><summary class="small"><b>Ma restitution</b></summary><pre class="small">{item.text}</pre></details>}
      <div class="row wrap" style={{ gap: 8, marginTop: 14 }}>
        <a class="btn outline" href={`#/ecoute/${doc.id}/dictee`}><Icon name="edit" size={15} /> Dictée sur ce document</a>
        <a class="btn ghost" href="#/ecoute">Autre document</a>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- dictée */
function Dictation({ doc }) {
  const [rate, setRate] = useState(getRate);
  const list = useMemo(() => dictationSentences(doc), [doc]);
  const [k, setK] = useState(0);
  const [answer, setAnswer] = useState('');
  const [res, setRes] = useState(null);
  const [done, setDone] = useState([]); // { i, acc, miss: [] }
  const [plays, setPlays] = useState(0);
  const [over, setOver] = useState(false);
  const input = useRef(null);
  const cur = list[k];
  useEffect(() => () => stopParts(), []);
  const say = (slow = false) => {
    if (!cur) return;
    setPlays((n) => n + 1);
    speakParts([{ text: cur.text, lang: cur.lang }], { rate: rate * (slow ? 0.75 : 1), key: 'ecoute', onError: (m) => toast({ icon: '🔇', title: 'Lecture impossible', text: m, duration: 5000 }) });
    setTimeout(() => input.current?.focus(), 50);
  };
  const check = () => {
    if (!cur || res) return;
    const r = diffDictation(cur.text, answer);
    setRes(r);
    setDone([...done, { i: cur.i, acc: r.acc, miss: r.ref.filter((x) => !x.ok).map((x) => x.w) }]);
  };
  const finish = (all = done) => {
    stopParts();
    if (all.length) {
      const acc = all.reduce((a, x) => a + x.acc, 0) / all.length;
      saveEcoute({ doc: doc.id, mode: 'dictee', acc, n: all.length, miss: [...new Set(all.flatMap((x) => x.miss))].slice(0, 60), rate });
    }
    setOver(true);
  };
  const next = () => {
    if (k + 1 >= list.length) { finish(); return; }
    setK(k + 1); setAnswer(''); setRes(null); setPlays(0);
  };
  const head = (
    <>
      <a class="btn ghost small" href="#/ecoute" style={{ marginLeft: -10 }}><Icon name="back" size={18} /> Compréhension orale</a>
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">Dictée · {doc.kind}</div>
          <h1>{doc.title}</h1>
        </div>
      </div>
    </>
  );
  if (over) {
    const acc = done.length ? done.reduce((a, x) => a + x.acc, 0) / done.length : 0;
    const miss = [...new Set(done.flatMap((x) => x.miss))];
    return (
      <div class="ec-page">
        {head}
        <div class="card ec-score">
          <div class="ec-score-n"><b>{Math.round(acc * 100)}</b>%</div>
          <div><b>{done.length} phrase{done.length > 1 ? 's' : ''}</b><div class="small muted">des mots bien entendus et bien écrits</div></div>
        </div>
        {miss.length > 0 && (
          <div class="card">
            <b class="small">Mots manqués</b>
            <div class="ec-miss">{miss.map((w) => <span>{w}</span>)}</div>
            <p class="tiny faint" style={{ marginBottom: 0 }}>Souvent : les mots grammaticaux prononcés en forme faible (<i>of, to, have, can, that</i>), les terminaisons (<i>-ed, -s</i>) et les liaisons.</p>
          </div>
        )}
        <div class="row wrap" style={{ gap: 8, marginTop: 14 }}>
          <a class="btn primary" href={`#/ecoute/${doc.id}`}>Restitution de ce document</a>
          <a class="btn ghost" href="#/ecoute">Autre document</a>
        </div>
      </div>
    );
  }
  return (
    <div class="ec-page">
      {head}
      <div class="card">
        <div class="row between">
          <span class="small muted">Phrase {k + 1} / {list.length}{cur ? ` · ${doc.speakers[cur.speaker]?.name || ''}` : ''}</span>
          {done.length > 0 && <button class="btn tiny ghost" onClick={() => finish()}>Terminer</button>}
        </div>
        <div class="row wrap" style={{ gap: 8, margin: '12px 0' }}>
          <button class="btn primary" onClick={() => say(false)}><Icon name="speaker" size={16} /> {plays ? 'Réécouter' : 'Écouter'}</button>
          <button class="btn outline" onClick={() => say(true)}>Plus lentement</button>
        </div>
        <textarea ref={input} class="input ec-dict" rows={3} placeholder="Écris ce que tu entends…" value={answer} readOnly={!!res}
          onInput={(e) => setAnswer(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); res ? next() : check(); } }} spellcheck={false} autocapitalize="off" autocorrect="off" />
        {res ? (
          <div class="ec-diff">
            <div class="ec-diff-line">{res.ref.map((x) => <span class={x.ok ? 'ok' : 'miss'}>{x.w}</span>)}</div>
            {res.extra.length > 0 && <div class="tiny muted">En trop ou mal écrit : {res.extra.join(' · ')}</div>}
            <div class="small" style={{ marginTop: 6 }}><b>{Math.round(res.acc * 100)} %</b> · <span class="muted">{cur.text}</span></div>
            <button class="btn primary" style={{ marginTop: 10 }} onClick={next}>{k + 1 >= list.length ? 'Voir le bilan' : 'Phrase suivante'}</button>
          </div>
        ) : <button class="btn" style={{ marginTop: 10 }} disabled={!answer.trim()} onClick={check}><Icon name="check" size={16} /> Vérifier</button>}
      </div>
      <RatePicker rate={rate} setRate={setRate} />
      <p class="tiny faint">Majuscules, ponctuation et contractions (<i>don’t</i> / <i>do not</i>) ne comptent pas. Entrée pour vérifier, puis pour passer à la suite.</p>
    </div>
  );
}
