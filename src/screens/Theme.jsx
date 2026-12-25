// Thème anglais : traduire un texte français en anglais, comme à l'écrit des concours
// (Mines-Ponts : thème noté sur 8 dans l'épreuve d'1 h 30), puis se corriger : référence
// phrase par phrase, pièges du texte, relecture automatique des fautes sûres, barème
// de prépa, et correction détaillée par Gemini avec la clé de l'élève.
import { ask } from '../lib/ask.js';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useStore, saveThemeAttempt, deleteThemeAttempt, addMistake, addVocab, toast, undoable } from '../lib/store.js';
import { THEME_TEXTS, THEME_BY_ID, DRILL, DRILL_TAGS } from '../data/themes-anglais.js';
import { FAULTS, FAULT, BONUS, scoreOf, lint, checkNotes, checkDrill, alignSentences, splitSentences, countWords, normEn, mistakeTypeOf } from '../lib/theme.js';
import { getGeminiKey, correctTheme } from '../lib/gemini.js';
import { prettyDay, dayKey } from '../lib/dates.js';
import { Icon, Glyph, Lab, Back, Level } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { plural } from '../lib/recap.js';

const DURS = [[20 * 60, '20 min'], [25 * 60, '25 min'], [30 * 60, '30 min'], [0, 'Sans chrono']];
const draftKey = (id) => `braise-theme-draft:${id}`;
const fid = () => Math.random().toString(36).slice(2, 9);
const mmss = (s) => `${s < 0 ? '−' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.floor(Math.abs(s) % 60)).padStart(2, '0')}`;
const fmtNote = (n) => String(n).replace('.', ',');

function readDraft(id) {
  try { return JSON.parse(localStorage.getItem(draftKey(id)) || 'null'); } catch { return null; }
}
function writeDraft(id, d) {
  try { if (d) localStorage.setItem(draftKey(id), JSON.stringify(d)); else localStorage.removeItem(draftKey(id)); } catch { /* stockage plein : le brouillon n'est pas gardé */ }
}

export function Theme({ arg, sub }) {
  if (arg === 't' && THEME_BY_ID[sub]) return <TextRun text={THEME_BY_ID[sub]} key={sub} />;
  if (arg === 'phrases') return <Drill />;
  if (arg === 'libre') return <FreeRun />;
  return <Hub />;
}

// ------------------------------------------------------------------ accueil

function Hub() {
  const s = useStore();
  const [method, setMethod] = useState(false);
  const list = (s.kv.themes || []).filter((x) => !x.deleted);
  const texts = list.filter((x) => x.kind !== 'drill' && typeof x.note20 === 'number');
  const last5 = texts.slice(-5);
  const avg = last5.length ? Math.round((last5.reduce((a, x) => a + x.note20, 0) / last5.length) * 2) / 2 : null;
  const best = (id) => list.filter((x) => x.textId === id && typeof x.note20 === 'number').reduce((m, x) => Math.max(m, x.note20), -1);
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/outils?s=anglais">Outils d’anglais</Back>
          <div class="eyebrow">Anglais · épreuve écrite</div>
          <h1>Thème</h1>
        </div>
      </div>

      <div class="card hero-en">
        <div class="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <span class="deck-ic big-ic"><Icon name="note" size={24} /></span>
          <div class="grow">
            <h3>Traduire du français vers l’anglais</h3>
            <p class="small muted" style={{ marginTop: 4 }}>
              Aux concours, cet exercice s’appelle le <b>thème</b> (la <i>version</i>, c’est l’inverse : de l’anglais vers le français).
              À Mines-Ponts, l’écrit d’anglais (1 h 30) commence par un thème <b>noté sur 8</b> : compte 20 à 30 minutes, sans dictionnaire.
            </p>
          </div>
        </div>
        <div class="row wrap" style={{ marginTop: 14, gap: 8 }}>
          <a class="btn primary" href={`#/theme/t/${THEME_TEXTS[Math.floor(Math.random() * THEME_TEXTS.length)].id}`}><Icon name="shuffle" size={17} /> Texte au hasard</a>
          <button class="btn ghost" onClick={() => setMethod(true)}><Icon name="bulb" size={17} /> Méthode & barème</button>
        </div>
        {avg != null && <p class="tiny muted" style={{ margin: '12px 0 0' }}>Moyenne de tes {last5.length} derniers textes : <b>{fmtNote(avg)}/20</b> (≈ {fmtNote(Math.round(avg * 0.8) / 2)}/8 à Mines-Ponts)</p>}
      </div>

      <div>
        <div class="section-title"><h2>Textes</h2><span class="tiny faint">{THEME_TEXTS.length}</span></div>
        <div class="card" style={{ padding: '4px 14px' }}>
          <div class="list">
            {THEME_TEXTS.map((t) => {
              const b = best(t.id);
              return (
                <a class="list-item" href={`#/theme/t/${t.id}`}>
                  <div class="grow" style={{ minWidth: 0 }}>
                    <div class="small" style={{ fontWeight: 800 }}>{t.title}</div>
                    <div class="tiny faint">{t.theme} · <Level l={t.level} /> · {countWords(t.fr.join(' '))} mots</div>
                  </div>
                  {b >= 0 ? <span class="chip done">{fmtNote(b)}/20</span> : <span class="tiny faint">à faire</span>}
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <div class="row wrap" style={{ gap: 12, alignItems: 'stretch' }}>
        <a class="card grow th-tile" href="#/theme/phrases">
          <b><Glyph e="✍️" /> Thème grammatical</b>
          <span class="small muted">Des phrases courtes, un piège chacune : depuis / il y a, indénombrables, faux amis, « on »…</span>
        </a>
        <a class="card grow th-tile" href="#/theme/libre">
          <b><Glyph e="📋" /> Mon texte</b>
          <span class="small muted">Colle le thème donné par ton prof (et son corrigé si tu l’as) pour t’entraîner dessus.</span>
        </a>
      </div>

      {list.length > 0 && (
        <div>
          <div class="section-title"><h2>Historique</h2><span class="tiny faint">{list.length}</span></div>
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">
              {list.slice(-12).reverse().map((x) => (
                <div class="list-item">
                  <div class="grow" style={{ minWidth: 0 }}>
                    <div class="small" style={{ fontWeight: 700 }}>{x.kind === 'drill' ? `Thème grammatical${x.tag ? ` · ${DRILL_TAGS.find((d) => d.id === x.tag)?.label || ''}` : ''}` : x.title}</div>
                    <div class="tiny faint">{prettyDay(dayKey(new Date(x.ts)))}{x.mode === 'phrase' ? ' · phrase par phrase' : x.kind === 'text' ? ' · comme au concours' : ''}{x.secs ? ` · ${Math.round(x.secs / 60)} min` : ''}{x.ai ? ' · corrigé par Gemini' : ''}</div>
                  </div>
                  <b class="small">{x.kind === 'drill' ? `${x.ok}/${x.total}` : `${fmtNote(x.note20)}/20`}</b>
                  <button class="btn icon ghost" aria-label="Supprimer" onClick={() => undoable('Tentative retirée', () => deleteThemeAttempt(x.id))}><Icon name="trash" size={16} /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {method && <ThemeMethod onClose={() => setMethod(false)} />}
    </div>
  );
}

export function ThemeMethod({ onClose }) {
  return (
    <Sheet onClose={onClose}>
      <h2>Le thème aux concours</h2>
      <p class="small muted">À Mines-Ponts (MP, MPI, PC…), l’écrit d’anglais dure 1 h 30 : un <b>thème sur 8 points</b>, puis deux questions d’expression écrite (environ 80 et 180 mots). Les autres concours (X-ENS, Centrale, CCINP, e3a) font plutôt faire une synthèse, mais le thème reste l’exercice classique des DS de prépa.</p>
      <h3 class="m-h">Ce que le jury attend</h3>
      <ol class="m-list">
        <li><b>Lis tout le texte avant d’écrire.</b> Repère le registre (presse, récit), les temps, qui parle. Le jury reproche chaque année de traduire phrase à phrase sans vue d’ensemble.</li>
        <li><b>Traduis tout.</b> Une omission coûte plus cher qu’une traduction approximative : ne laisse jamais de blanc.</li>
        <li><b>Les temps et la concordance</b> : depuis → present perfect (for + durée, since + date) ; il y a → ago + prétérit ; récit au passé → pluperfect pour l’antériorité.</li>
        <li><b>Le « on »</b> : passif (it is said, English is spoken), people, you… pas we partout.</li>
        <li><b>Les fautes que relèvent les rapports</b> : accords (every pupil, le -s de la 3e personne), adjectifs invariables (different, other), indénombrables (information, advice, news), faux amis (actually, eventually), orthographe (which, apartment, too / to).</li>
        <li><b>Un anglais idiomatique</b> : pas de calque. Peu de mots de liaison, bien choisis.</li>
        <li><b>Garde 5 minutes pour te relire</b> : chasse aux -s, aux temps et aux prépositions.</li>
        <li>Entraîne-toi <b>sans dictionnaire</b>.</li>
      </ol>
      <h3 class="m-h">Barème utilisé ici</h3>
      <p class="tiny faint">Indicatif : le barème du concours n’est pas publié. Celui-ci reprend les usages des corrections de prépa (points-fautes retirés de 20).</p>
      <div class="list">
        {FAULTS.map((f) => <div class="list-item"><div class="grow"><div class="small" style={{ fontWeight: 800 }}>{f.label}</div><div class="tiny faint">{f.hint}</div></div><b class="small">−{fmtNote(f.pts)} pt{f.pts > 1 ? 's' : ''}</b></div>)}
        <div class="list-item"><div class="grow"><div class="small" style={{ fontWeight: 800 }}>{BONUS.label}</div><div class="tiny faint">{BONUS.hint}</div></div><b class="small">bonus</b></div>
      </div>
      <p class="tiny muted">Note sur 20 = 20 − points-fautes × 80 ÷ (nombre de mots du texte), + 0,5 par trouvaille (3 au plus). Note sur 8 (Mines-Ponts) = note sur 20 × 0,4.</p>
      <button class="btn primary block" onClick={onClose}>J’ai compris</button>
    </Sheet>
  );
}

// ------------------------------------------------------------------ chrono

function useClock(start, on) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [on]);
  return start ? Math.max(0, Math.round((now - start) / 1000)) : 0;
}

function Clock({ start, dur }) {
  const el = useClock(start, true);
  if (!dur) return <span class="timer">{mmss(el)}</span>;
  const left = dur - el;
  return <span class={`timer ${left < 0 ? 'warn' : ''}`} title={left < 0 ? 'Temps conseillé dépassé' : 'Temps restant'}>{left < 0 ? `+${mmss(-left)}` : mmss(left)}</span>;
}

// ------------------------------------------------------------------ un texte de la base

function TextRun({ text }) {
  const frWords = countWords(text.fr.join(' '));
  const [st, setSt] = useState(() => readDraft(text.id) || { phase: 'setup', mode: 'concours', dur: Number(localStorage.getItem('braise-theme-dur') ?? 1500) || 0, text: '', answers: [], idx: 0, checked: [] });
  const save = (patch) => setSt((cur) => { const n = { ...cur, ...patch }; writeDraft(text.id, n.phase === 'setup' ? null : n); return n; });

  if (st.phase === 'setup') {
    return (
      <div class="stack">
        <Head text={text} />
        <div class="card stack" style={{ gap: 12 }}>
          <b>Comment veux-tu t’entraîner ?</b>
          <button class={`th-mode ${st.mode === 'concours' ? 'on' : ''}`} onClick={() => save({ mode: 'concours' })}>
            <b><Glyph e="⏱️" /> Comme au concours</b>
            <span class="small muted">Tout le texte d’un coup, chronométré, puis la correction complète.</span>
          </button>
          <button class={`th-mode ${st.mode === 'phrase' ? 'on' : ''}`} onClick={() => save({ mode: 'phrase' })}>
            <b><Glyph e="🔎" /> Phrase par phrase</b>
            <span class="small muted">Une phrase à la fois, avec les pièges à repérer et la correction tout de suite.</span>
          </button>
          {st.mode === 'concours' && (
            <div class="row between wrap" style={{ gap: 8 }}>
              <b class="small">Temps</b>
              <div class="seg small-seg">{DURS.map(([d, l]) => <button class={st.dur === d ? 'on' : ''} onClick={() => { localStorage.setItem('braise-theme-dur', String(d)); save({ dur: d }); }}>{l}</button>)}</div>
            </div>
          )}
          <p class="tiny faint" style={{ margin: 0 }}>Lis d’abord tout le texte : registre, temps, qui parle. Pas de dictionnaire. Ton brouillon est gardé si tu quittes l’écran.</p>
          <button class="btn primary block" onClick={() => setSt((cur) => { const n = { ...cur, phase: 'write', start: Date.now() }; writeDraft(text.id, n); return n; })}><Icon name="play" size={17} /> Commencer</button>
        </div>
        <div class="card tint">
          <div class="eyebrow" style={{ marginBottom: 6 }}>Le texte</div>
          <p class="th-fr">{text.fr.join(' ')}</p>
        </div>
      </div>
    );
  }

  if (st.phase === 'write' && st.mode === 'concours') {
    const n = countWords(st.text);
    return (
      <div class="stack">
        <Head text={text} right={<Clock start={st.start} dur={st.dur} />} />
        <div class="card tint"><p class="th-fr">{text.fr.join(' ')}</p></div>
        <label class="field"><span>Ta traduction</span>
          <textarea rows={14} lang="en" spellcheck={false} autocapitalize="sentences" value={st.text} onInput={(e) => save({ text: e.target.value })} placeholder="Write your translation here…" />
        </label>
        <div class="row between wrap" style={{ gap: 8 }}>
          <span class="tiny faint">{n} mot{n > 1 ? 's' : ''} · texte : {frWords} mots</span>
          <div class="row" style={{ gap: 8 }}>
            <button class="btn ghost" onClick={() => ask('Abandonner ce thème ? Ton brouillon sera effacé.', { yes: 'Abandonner', no: 'Continuer', danger: true }, () => { writeDraft(text.id, null); setSt({ ...st, phase: 'setup', text: '', answers: [], idx: 0, checked: [] }); })}>Abandonner</button>
            <button class="btn primary" disabled={n < 5} onClick={() => save({ phase: 'correct', secs: Math.round((Date.now() - st.start) / 1000) })}><Icon name="check" size={17} /> Terminer et corriger</button>
          </div>
        </div>
      </div>
    );
  }

  if (st.phase === 'write') return <SentenceRun text={text} st={st} save={save} />;

  // correction
  const student = st.mode === 'phrase' ? text.fr.map((_, i) => (st.answers[i] || '').trim()).join(' ') : st.text;
  const aligned = st.mode === 'phrase' ? text.fr.map((_, i) => (st.answers[i] || '').trim()) : alignSentences(text.fr, st.text);
  return (
    <Correction
      key={st.start}
      title={text.title} head={<Head text={text} />}
      fr={text.fr} reference={text.en} notes={text.notes} vocab={text.vocab}
      student={student} aligned={aligned} frWords={frWords}
      attempt={{ kind: 'text', textId: text.id, title: text.title, mode: st.mode, secs: st.secs || Math.round((Date.now() - (st.start || Date.now())) / 1000) }}
      initial={st.mode === 'phrase' ? st.faults : null}
      onRestart={() => { writeDraft(text.id, null); setSt({ phase: 'setup', mode: st.mode, dur: st.dur, text: '', answers: [], idx: 0, checked: [] }); }}
      onDone={() => writeDraft(text.id, null)}
    />
  );
}

function Head({ text, right }) {
  return (
    <div class="page-head">
      <div class="grow">
        <Back href="#/theme">Thème</Back>
        <div class="eyebrow">{text.theme} · <Level l={text.level} /></div>
        <h1>{text.title}</h1>
      </div>
      {right}
    </div>
  );
}

/** Phrase par phrase : une phrase, ses pièges, la correction tout de suite. */
function SentenceRun({ text, st, save }) {
  const i = Math.min(st.idx || 0, text.fr.length - 1);
  const ans = st.answers[i] || '';
  const checked = !!st.checked?.[i];
  const [hint, setHint] = useState(false);
  const notes = text.notes.filter((n) => n.s === i);
  const res = checked ? checkNotes(text.notes, ans, i) : [];
  const lints = checked ? lint(ans) : [];
  const faults = st.faults || [];
  const mine = faults.filter((f) => f.s === i);
  const setAns = (v) => { const a = [...st.answers]; a[i] = v; save({ answers: a }); };
  const check = () => {
    const c = [...(st.checked || [])]; c[i] = true;
    const auto = ans.trim() ? autoFaults(lint(ans), checkNotes(text.notes, ans, i), i) : [{ id: fid(), kind: 'omission', s: i, label: 'Phrase non traduite', src: 'auto' }];
    save({ checked: c, faults: [...faults.filter((f) => f.s !== i), ...auto] });
    setHint(false);
  };
  const next = () => {
    if (i + 1 < text.fr.length) save({ idx: i + 1 });
    else save({ phase: 'correct', secs: Math.round((Date.now() - st.start) / 1000) });
  };
  return (
    <div class="stack">
      <Head text={text} right={<span class="tiny faint">{i + 1}/{text.fr.length}</span>} />
      <div class="th-progress"><span style={{ width: `${(100 * (i + (checked ? 1 : 0))) / text.fr.length}%` }} /></div>
      <details class="tiny faint"><summary>Tout le texte (pour le contexte)</summary><p class="th-fr small">{text.fr.map((f, k) => <span class={k === i ? 'th-cur' : ''}>{f} </span>)}</p></details>
      <div class="card tint"><p class="th-fr" style={{ margin: 0 }}>{text.fr[i]}</p></div>
      {!checked && notes.length > 0 && (
        hint
          ? <div class="card th-hint small"><b>À surveiller :</b> {notes.map((n, k) => <span>{k ? ' · ' : ' '}« {n.fr} »</span>)}</div>
          : <button class="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setHint(true)}><Icon name="bulb" size={15} /> {notes.length} piège{notes.length > 1 ? 's' : ''} dans cette phrase</button>
      )}
      <label class="field"><span>Ta traduction</span>
        <textarea rows={4} lang="en" spellcheck={false} value={ans} disabled={checked} onInput={(e) => setAns(e.target.value)} placeholder="Your translation…" />
      </label>
      {!checked ? (
        <div class="row" style={{ gap: 8, justifyContent: 'flex-end' }}>
          <button class="btn primary" onClick={check}>{ans.trim() ? 'Vérifier' : 'Je ne sais pas'}</button>
        </div>
      ) : (
        <>
          <div class="card th-ref"><div class="eyebrow">Une traduction possible</div><p style={{ margin: '4px 0 0' }}>{text.en[i]}</p></div>
          {!ans.trim() && <p class="small warn" style={{ margin: 0 }}>Phrase non traduite : au concours, c’est une omission (la faute la plus chère). Écris toujours quelque chose.</p>}
          <NotesList res={res} />
          <LintList items={lints} />
          <FaultEditor faults={mine} onChange={(l) => save({ faults: [...faults.filter((f) => f.s !== i), ...l.map((f) => ({ ...f, s: i }))] })} sentence={i} />
          <button class="btn primary block" onClick={next}>{i + 1 < text.fr.length ? <>Phrase suivante <Icon name="skip" size={16} /></> : <>Voir ma note <Icon name="check" size={16} /></>}</button>
        </>
      )}
    </div>
  );
}

/** Fautes proposées d'office : relecture sûre (err) et pièges mal traduits. */
function autoFaults(lints, notes, s = null) {
  const out = [];
  for (const l of lints) if (l.sev === 'err') out.push({ id: fid(), kind: l.kind, s, label: `« ${l.text} » : ${l.msg}`, src: 'lint' });
  for (const r of notes) if (r.status === 'bad') out.push({ id: fid(), kind: r.note.kind, s: r.note.s, label: `« ${r.note.fr} » → ${r.note.en}. ${r.note.rule}`, src: 'note' });
  // même passage relevé deux fois (relecture et piège) : une seule faute
  const hits = notes.filter((r) => r.status === 'bad' && r.hit).map((r) => r.hit.toLowerCase());
  return out.filter((f, k) => f.src !== 'lint' || !hits.some((h) => { const t = lints.find((l) => `« ${l.text} » : ${l.msg}` === f.label)?.text.toLowerCase() || ''; return t && (h.includes(t) || t.includes(h)); }));
}

// ------------------------------------------------------------------ correction

function Correction({ title, head, fr, reference, notes = [], vocab = [], student, aligned, frWords, attempt, initial, onRestart, onDone }) {
  const lints = useMemo(() => lint(student), [student]);
  const res = useMemo(() => checkNotes(notes, student), [notes, student]);
  const [faults, setFaults] = useState(() => initial || autoFaults(lints, res, null));
  const [ai, setAi] = useState(null);
  const [aiState, setAiState] = useState({ busy: false, err: '' });
  const [savedId, setSavedId] = useState(null);
  const [sentCarnet, setSentCarnet] = useState(false);
  const sc = scoreOf(faults, frWords);
  const hasKey = !!getGeminiKey();
  const refText = Array.isArray(reference) ? reference.join(' ') : reference || '';

  // enregistrée dès l'arrivée sur la correction, puis mise à jour à chaque changement
  useEffect(() => {
    const by = {};
    for (const f of faults) by[f.kind] = (by[f.kind] || 0) + 1;
    const item = saveThemeAttempt({ ...attempt, id: savedId || undefined, note20: sc.note20, words: countWords(student), faults: by, ai: !!ai, text: student });
    if (!savedId) { setSavedId(item.id); onDone?.(); }
  }, [sc.note20, faults.length, !!ai]);

  const runAi = async () => {
    setAiState({ busy: true, err: '' });
    try {
      const r = await correctTheme({ fr, student, reference: refText });
      setAi(r);
      const fromAi = r.fautes.map((f) => ({ id: fid(), kind: f.kind, s: f.phrase ? f.phrase - 1 : null, label: `${f.extrait ? `« ${f.extrait} »` : '(omission)'} → ${f.correction}${f.explication ? `. ${f.explication}` : ''}`, src: 'ai' }));
      const bonus = r.trouvailles.map((t) => ({ id: fid(), kind: 'trouvaille', s: null, label: `« ${t} »`, src: 'ai' }));
      setFaults((cur) => [...cur.filter((f) => f.src === 'moi'), ...fromAi, ...bonus]);
      setAiState({ busy: false, err: '' });
    } catch (e) {
      setAiState({ busy: false, err: e.message || 'Correction impossible pour le moment.' });
    }
  };

  const toCarnet = () => {
    let n = 0;
    for (const f of faults) {
      if (f.kind === 'trouvaille') continue;
      addMistake({ subjectId: 'anglais', chapterKey: null, type: mistakeTypeOf(f.kind), text: `Thème « ${title} » · ${FAULT[f.kind]?.label || f.kind} : ${f.label}`.slice(0, 400), src: 'theme' });
      n++;
    }
    setSentCarnet(true);
    toast({ icon: '📓', title: n ? `${n} faute${n > 1 ? 's' : ''} ajoutée${n > 1 ? 's' : ''} au carnet` : 'Aucune faute à ajouter', duration: 2200 });
  };

  return (
    <div class="stack">
      {head}
      <div class="card th-score">
        <div class="row" style={{ gap: 16, alignItems: 'center' }}>
          <div class="th-note"><b>{fmtNote(sc.note20)}</b><span>/20</span></div>
          <div class="grow">
            <div class="small"><b>≈ {fmtNote(sc.note8)}/8</b> au thème de Mines-Ponts</div>
            <div class="tiny faint">{plural(countWords(student), 'mot écrit', 'mots écrits')} · texte : {frWords} mots{attempt.secs ? ` · ${Math.round(attempt.secs / 60)} min` : ''}</div>
            <div class="row wrap" style={{ gap: 4, marginTop: 6 }}>
              {Object.entries(sc.by).map(([k, n]) => <span class="chip">{n} {FAULT[k]?.label.toLowerCase()}</span>)}
              {sc.bonus > 0 && <span class="chip done">{sc.bonus} trouvaille{sc.bonus > 1 ? 's' : ''}</span>}
              {!faults.length && <span class="chip done">aucune faute comptée</span>}
            </div>
          </div>
        </div>
        <p class="tiny faint" style={{ margin: '10px 0 0' }}>Note indicative, calculée avec le barème de prépa (Méthode & barème). Compare ta traduction à la référence et ajoute les fautes que la relecture automatique ne voit pas.</p>
      </div>

      <div class="card stack" style={{ gap: 8 }}>
        <div class="row between wrap" style={{ gap: 8 }}>
          <b>Correction détaillée par Gemini</b>
          {hasKey && <button class="btn small primary" disabled={aiState.busy} onClick={runAi}>{aiState.busy ? <><span class="spinner" /> Correction…</> : <><Icon name="sparkle" size={15} /> {ai ? 'Recorriger' : 'Corriger avec Gemini'}</>}</button>}
        </div>
        {!hasKey && <p class="small muted" style={{ margin: 0 }}>Avec ta clé Gemini gratuite, chaque faute est relevée, classée (omission, contresens, faux-sens, grammaire…) et expliquée. <a href="#/settings?p=ia">Ajouter ma clé</a></p>}
        {aiState.err && <p class="small warn" style={{ margin: 0 }}>{aiState.err}</p>}
        {ai && (
          <>
            <p class="tiny faint" style={{ margin: 0 }}>Les fautes de Gemini remplacent celles de la relecture automatique (les tiennes sont gardées). Gemini peut se tromper : retire une faute injuste.</p>
            {ai.versionCorrigee && <div class="th-ref"><div class="eyebrow">Ta traduction corrigée</div><p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{ai.versionCorrigee}</p></div>}
            {ai.conseils.length > 0 && <ul class="small" style={{ margin: 0, paddingLeft: 18 }}>{ai.conseils.map((c) => <li>{c}</li>)}</ul>}
          </>
        )}
      </div>

      {lints.length > 0 && (
        <div class="card stack" style={{ gap: 8 }}>
          <b>Relecture automatique</b>
          <Marked text={normEn(student)} items={lints} />
          <LintList items={lints} onCount={(l) => setFaults((cur) => [...cur, { id: fid(), kind: l.kind, s: null, label: `« ${l.text} » : ${l.msg}`, src: 'moi' }])} />
        </div>
      )}

      {res.length > 0 && (
        <div class="card stack" style={{ gap: 8 }}>
          <b>Les pièges du texte</b>
          <NotesList res={res} onFault={(n) => setFaults((cur) => [...cur, { id: fid(), kind: n.kind, s: n.s, label: `« ${n.fr} » → ${n.en}. ${n.rule}`, src: 'moi' }])} />
        </div>
      )}

      <div class="stack" style={{ gap: 10 }}>
        <div class="section-title"><h2>Phrase par phrase</h2></div>
        {!aligned && <div class="card"><div class="eyebrow">Ta traduction</div><p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{student}</p></div>}
        {fr.map((f, i) => (
          <div class="card stack th-row" style={{ gap: 6 }}>
            <div class="small"><span class="th-num">{i + 1}</span> {f}</div>
            {aligned && <div class="small th-me"><span class="tiny faint">Toi :</span> {aligned[i] || <i class="warn">non traduite</i>}</div>}
            {Array.isArray(reference) && <div class="small th-en"><span class="tiny faint">Référence :</span> {reference[i]}</div>}
            <FaultEditor faults={faults.filter((x) => x.s === i)} sentence={i} onChange={(l) => setFaults((cur) => [...cur.filter((x) => x.s !== i), ...l.map((x) => ({ ...x, s: i }))])} />
          </div>
        ))}
        {!Array.isArray(reference) && refText && <div class="card th-ref"><div class="eyebrow">Corrigé</div><p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{refText}</p></div>}
        <div class="card stack" style={{ gap: 6 }}>
          <div class="small" style={{ fontWeight: 800 }}>Sur tout le texte</div>
          <FaultEditor faults={faults.filter((x) => x.s == null)} sentence={null} onChange={(l) => setFaults((cur) => [...cur.filter((x) => x.s != null), ...l.map((x) => ({ ...x, s: null }))])} />
        </div>
      </div>

      <div class="card stack" style={{ gap: 8 }}>
        <button class="btn outline th-wrap" disabled={sentCarnet || !faults.some((f) => f.kind !== 'trouvaille')} onClick={toCarnet}><Icon name="note" size={16} /> {sentCarnet ? 'Fautes ajoutées au carnet' : 'Mettre mes fautes dans le carnet d’erreurs'}</button>
        {vocab.length > 0 && <button class="btn outline th-wrap" onClick={() => { addVocab(vocab.map((v) => ({ ...v, source: `Thème · ${title}` }))); toast({ icon: '🗂️', title: 'Vocabulaire ajouté à tes cartes d’anglais', duration: 2200 }); }}><Icon name="cards" size={16} /> Ajouter le vocabulaire du texte ({plural(vocab.length, 'mot')}) à mes cartes</button>}
        <div class="row wrap" style={{ gap: 8 }}>
          <button class="btn ghost grow" onClick={onRestart}><Icon name="refresh" size={16} /> Refaire</button>
          <a class="btn primary grow" href="#/theme">Autre texte</a>
        </div>
        <span class="tiny faint">Note enregistrée dans ton historique.</span>
      </div>
    </div>
  );
}

function NotesList({ res, onFault }) {
  if (!res.length) return null;
  const ico = { ok: ['✅', 'Réussi'], bad: ['❌', 'Raté'], check: ['🔍', 'À vérifier'] };
  return (
    <div class="list">
      {res.map(({ note: n, status }) => (
        <div class="list-item" style={{ alignItems: 'flex-start' }}>
          <span class={`th-st ${status}`} role="img" aria-label={ico[status][1]} title={ico[status][1]}><Glyph e={ico[status][0]} /></span>
          <div class="grow small">
            <div><b>« {n.fr} »</b> → <span class="th-en">{n.en}</span></div>
            <div class="tiny muted">{n.rule}</div>
            {status === 'check' && <div class="tiny faint">Traduction non reconnue : compare avec la référence (une autre formulation peut être juste).</div>}
          </div>
          {status === 'check' && onFault && <button class="btn small ghost" onClick={(e) => { onFault(n); e.currentTarget.disabled = true; }}>Faute</button>}
        </div>
      ))}
    </div>
  );
}

function LintList({ items, onCount }) {
  if (!items.length) return null;
  return (
    <div class="list">
      {items.map((l) => (
        <div class="list-item" style={{ alignItems: 'flex-start' }}>
          <span><Glyph e={l.sev === 'err' ? '⛔' : '⚠️'} /></span>
          <div class="grow small">{l.start >= 0 && <b>« {l.text} » </b>}<span class="muted">{l.msg}</span>{l.sev === 'err' && onCount && <span class="tiny faint"> (comptée)</span>}</div>
          {l.sev === 'warn' && onCount && <button class="btn small ghost" onClick={(e) => { onCount(l); e.currentTarget.disabled = true; }}>Faute</button>}
        </div>
      ))}
    </div>
  );
}

/** Le texte de l'élève avec les passages relevés soulignés (sans HTML injecté). */
function Marked({ text, items }) {
  const spans = items.filter((x) => x.start >= 0).sort((a, b) => a.start - b.start);
  const out = [];
  let at = 0;
  for (const sp of spans) {
    if (sp.start < at) continue;
    out.push(text.slice(at, sp.start));
    out.push(<mark class={`th-mark ${sp.sev}`} title={sp.msg}>{text.slice(sp.start, sp.end)}</mark>);
    at = sp.end;
  }
  out.push(text.slice(at));
  return <p class="small th-student">{out}</p>;
}

/** Fautes d'une phrase : liste + ajout d'une faute par type. */
function FaultEditor({ faults, onChange, sentence }) {
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState('');
  const [label, setLabel] = useState('');
  const add = () => {
    if (!kind) return;
    onChange([...faults, { id: fid(), kind, s: sentence, label: label.trim() || (kind === 'trouvaille' ? 'Bonne tournure' : FAULT[kind]?.label || kind), src: 'moi' }]);
    setAdding(false); setKind(''); setLabel('');
  };
  return (
    <div class="th-faults">
      {faults.map((f) => (
        <div class={`th-fault ${f.kind === 'trouvaille' ? 'good' : ''}`}>
          <b>{f.kind === 'trouvaille' ? '＋ Trouvaille' : FAULT[f.kind]?.label || f.kind}</b>
          <span class="grow">{f.label}</span>
          <button class="btn icon ghost" aria-label="Retirer cette faute" title="Retirer" onClick={() => onChange(faults.filter((x) => x.id !== f.id))}><Icon name="close" size={14} /></button>
        </div>
      ))}
      {adding ? (
        <div class="row wrap" style={{ gap: 6 }}>
          <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Type de faute">
            <option value="">Type…</option>
            {FAULTS.map((f) => <option value={f.id}>{f.label} (−{fmtNote(f.pts)})</option>)}
            <option value="trouvaille">Trouvaille (bonus)</option>
          </select>
          <input class="grow" value={label} maxLength={200} onInput={(e) => setLabel(e.target.value)} placeholder="Le passage, la correction (facultatif)" onKeyDown={(e) => e.key === 'Enter' && add()} />
          <button class="btn small primary" disabled={!kind} onClick={add}>Ajouter</button>
          <button class="btn small ghost" onClick={() => setAdding(false)}>Annuler</button>
        </div>
      ) : (
        <button class="btn small ghost th-add" onClick={() => setAdding(true)}><Icon name="plus" size={14} /> Faute ou trouvaille</button>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ texte libre

function FreeRun() {
  const KEY = 'libre';
  const [st, setSt] = useState(() => readDraft(KEY) || { phase: 'setup', fr: '', ref: '', text: '', dur: 0 });
  const save = (patch) => setSt((cur) => { const n = { ...cur, ...patch }; writeDraft(KEY, n); return n; });
  const frList = useMemo(() => splitSentences(st.fr), [st.fr]);
  const title = (st.fr.trim().split(/\s+/).slice(0, 7).join(' ') || 'Mon texte') + (countWords(st.fr) > 7 ? '…' : '');
  const head = (
    <div class="page-head"><div class="grow"><Back href="#/theme">Thème</Back><div class="eyebrow">Mon texte</div><h1>Thème libre</h1></div>
      {st.phase === 'write' && <Clock start={st.start} dur={st.dur} />}</div>
  );
  if (st.phase === 'setup') {
    return (
      <div class="stack">
        {head}
        <label class="field"><span>Le texte français</span>
          <textarea rows={8} value={st.fr} maxLength={4000} onInput={(e) => save({ fr: e.target.value })} placeholder="Colle ici le thème donné par ton prof (un article, un extrait de roman…)" />
        </label>
        <label class="field"><span>Le corrigé (facultatif)</span>
          <textarea rows={5} lang="en" value={st.ref} maxLength={6000} onInput={(e) => save({ ref: e.target.value })} placeholder="Si tu as la traduction du prof, colle-la : elle s’affichera à la correction (et aidera Gemini)." />
        </label>
        <div class="row between wrap" style={{ gap: 8 }}>
          <b class="small">Temps</b>
          <div class="seg small-seg">{DURS.map(([d, l]) => <button class={st.dur === d ? 'on' : ''} onClick={() => save({ dur: d })}>{l}</button>)}</div>
        </div>
        <button class="btn primary block" disabled={countWords(st.fr) < 5} onClick={() => save({ phase: 'write', start: Date.now() })}><Icon name="play" size={17} /> Commencer</button>
      </div>
    );
  }
  if (st.phase === 'write') {
    const n = countWords(st.text);
    return (
      <div class="stack">
        {head}
        <div class="card tint"><p class="th-fr" style={{ whiteSpace: 'pre-wrap' }}>{st.fr}</p></div>
        <label class="field"><span>Ta traduction</span>
          <textarea rows={14} lang="en" spellcheck={false} value={st.text} maxLength={8000} onInput={(e) => save({ text: e.target.value })} placeholder="Write your translation here…" />
        </label>
        <div class="row between wrap" style={{ gap: 8 }}>
          <span class="tiny faint">{plural(n, 'mot')} · texte : {countWords(st.fr)} mots</span>
          <div class="row" style={{ gap: 8 }}>
            <button class="btn ghost" onClick={() => save({ phase: 'setup' })}>Modifier le texte</button>
            <button class="btn primary" disabled={n < 5} onClick={() => save({ phase: 'correct', secs: Math.round((Date.now() - st.start) / 1000) })}><Icon name="check" size={17} /> Terminer et corriger</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <Correction
      key={st.start}
      title={title} head={head}
      fr={frList} reference={st.ref.trim()} student={st.text}
      aligned={alignSentences(frList, st.text)} frWords={countWords(st.fr)}
      attempt={{ kind: 'libre', title, mode: 'concours', secs: st.secs }}
      onRestart={() => save({ phase: 'write', text: '', start: Date.now() })}
      onDone={() => writeDraft(KEY, { ...st, phase: 'setup', text: '' })}
    />
  );
}

// ------------------------------------------------------------------ thème grammatical

function pickDrill(tag, n) {
  const pool = DRILL.filter((d) => !tag || d.tag === tag);
  const a = [...pool];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}

function Drill() {
  const [tag, setTag] = useState(() => localStorage.getItem('braise-theme-tag') || '');
  const [run, setRun] = useState(null); // { items, i, answers: [{ text, ok, self }] }
  const [val, setVal] = useState('');
  const head = <div class="page-head"><div class="grow"><Back href="#/theme">Thème</Back><div class="eyebrow">Anglais · écrit</div><h1>Thème grammatical</h1></div>{run && run.i < run.items.length && <span class="tiny faint">{run.i + 1}/{run.items.length}</span>}</div>;
  const start = () => { setRun({ items: pickDrill(tag, 10), i: 0, answers: [] }); setVal(''); };

  if (!run) {
    return (
      <div class="stack">
        {head}
        <p class="small muted" style={{ margin: 0 }}>10 phrases courtes, chacune avec un piège classique des copies. Ta réponse est reconnue automatiquement quand elle correspond à une traduction attendue ; sinon, compare avec la référence et juge-toi honnêtement.</p>
        <div class="card stack" style={{ gap: 8 }}>
          <b class="small">Point de langue</b>
          <div class="row wrap" style={{ gap: 6 }}>
            <button class={`chip-btn ${!tag ? 'on' : ''}`} onClick={() => { setTag(''); localStorage.removeItem('braise-theme-tag'); }}>Tout mélanger</button>
            {DRILL_TAGS.map((d) => <button class={`chip-btn ${tag === d.id ? 'on' : ''}`} onClick={() => { setTag(d.id); localStorage.setItem('braise-theme-tag', d.id); }}>{d.label}</button>)}
          </div>
        </div>
        <button class="btn primary block" onClick={start}><Icon name="play" size={17} /> C’est parti</button>
      </div>
    );
  }

  if (run.i >= run.items.length) {
    const ok = run.answers.filter((a) => a.ok || a.self).length;
    const misses = run.items.map((it, k) => ({ it, a: run.answers[k] })).filter((x) => !(x.a.ok || x.a.self));
    return (
      <div class="stack">
        {head}
        <div class="card th-score"><div class="row" style={{ gap: 16, alignItems: 'center' }}><div class="th-note"><b>{ok}</b><span>/{run.items.length}</span></div><div class="grow small">{ok === run.items.length ? 'Sans faute !' : ok >= 7 ? 'Bien : revois les phrases manquées.' : 'Relis les règles ci-dessous, puis recommence.'}</div></div></div>
        {misses.length > 0 && (
          <div class="card stack" style={{ gap: 8 }}>
            <b>À revoir</b>
            <div class="list">{misses.map(({ it, a }) => (
              <div class="list-item" style={{ alignItems: 'flex-start' }}>
                <div class="grow small"><div>{it.fr}</div><div class="th-me"><span class="tiny faint">Toi :</span> {a.text || <i>rien</i>}</div><div class="th-en"><span class="tiny faint">Référence :</span> {it.en}</div><div class="tiny muted">{it.rule}</div></div>
              </div>
            ))}</div>
            <button class="btn outline th-wrap" onClick={(e) => { for (const { it, a } of misses) addMistake({ subjectId: 'anglais', chapterKey: null, type: 'cours', text: `Thème : « ${it.fr} » → ${it.en} (j’avais écrit : ${a.text || 'rien'}). ${it.rule}`.slice(0, 400), src: 'theme' }); e.currentTarget.disabled = true; toast({ icon: '📓', title: 'Ajoutées au carnet d’erreurs', duration: 1800 }); }}><Icon name="note" size={16} /> Mettre ces phrases dans le carnet d’erreurs</button>
          </div>
        )}
        <div class="row wrap" style={{ gap: 8 }}>
          <button class="btn primary grow" onClick={start}><Icon name="refresh" size={16} /> Nouvelle série</button>
          <a class="btn ghost grow" href="#/theme">Retour</a>
        </div>
      </div>
    );
  }

  const it = run.items[run.i];
  const a = run.answers[run.i];
  const submit = () => { if (a) return; setRun({ ...run, answers: [...run.answers, { text: val.trim(), ok: !!val.trim() && checkDrill(it, val) }] }); };
  const judge = (self) => setRun({ ...run, answers: run.answers.map((x, k) => (k === run.i ? { ...x, self } : x)) });
  const next = () => {
    // « Je ne sais pas » compte comme faux ; la série terminée est enregistrée une fois
    const answers = run.answers.map((x, k) => (k === run.i && !x.ok && x.self == null ? { ...x, self: false } : x));
    if (run.i + 1 >= run.items.length) saveThemeAttempt({ kind: 'drill', title: 'Thème grammatical', tag: tag || null, ok: answers.filter((x) => x.ok || x.self).length, total: run.items.length });
    setRun({ ...run, answers, i: run.i + 1 }); setVal('');
  };
  return (
    <div class="stack">
      {head}
      <div class="th-progress"><span style={{ width: `${(100 * (run.i + (a ? 1 : 0))) / run.items.length}%` }} /></div>
      <div class="card tint"><div class="tiny faint">{DRILL_TAGS.find((d) => d.id === it.tag)?.label}</div><p class="th-fr" style={{ margin: '4px 0 0' }}>{it.fr}</p></div>
      <textarea class="th-input" rows={2} lang="en" spellcheck={false} value={val} disabled={!!a} onInput={(e) => setVal(e.target.value)} placeholder="Your translation…"
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!a) submit(); else if (a.ok || a.self != null || !a.text) next(); } }} />
      {!a ? (
        <button class="btn primary block" onClick={submit}>{val.trim() ? 'Vérifier' : 'Je ne sais pas'}</button>
      ) : (
        <>
          <div class={`card ${a.ok ? 'th-ok' : 'th-ref'}`}>
            <div class="eyebrow"><Lab t={a.ok ? '✅ Juste' : 'Une traduction attendue'} /></div>
            <p style={{ margin: '4px 0 0' }}>{it.en}</p>
            <p class="tiny muted" style={{ margin: '6px 0 0' }}>{it.rule}</p>
          </div>
          {!a.ok && a.self == null && a.text && (
            <div class="row" style={{ gap: 8 }}>
              <button class="btn outline grow" onClick={() => judge(true)}>J’avais bon (autre formulation)</button>
              <button class="btn ghost grow" onClick={() => judge(false)}>J’avais faux</button>
            </div>
          )}
          {(a.ok || a.self != null || !a.text) && <button class="btn primary block" onClick={next}>{run.i + 1 < run.items.length ? 'Phrase suivante' : 'Voir mon score'}</button>}
        </>
      )}
    </div>
  );
}
