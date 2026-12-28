import { ask } from '../lib/ask.js';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  useStore, deckStats, deckCards, cardQueue, freeCards, logCard, previewCardIntervals,
  saveUserCard, deleteUserCard, editAutoCard, toast, getState, runAiCards, aiCardsOf, hasCourse, undoable } from '../lib/store.js';
import { CARD_RATINGS, cardStatus } from '../lib/srs.js';
import { flameTier, CARDS_FOR_DAY } from '../lib/game.js';
import { inDays, prettyDay } from '../lib/dates.js';
import { Icon, Glyph, Lab, Back } from '../components/Icon.jsx';
import { Crop } from '../components/Crop.jsx';
import { MathText } from '../components/MathText.jsx';
import { courseQuestion, courseEyebrow } from '../lib/courseQuestion.js';
import { SI_TOPIC } from '../data/si-formules.js';
import { Sheet, Confetti } from '../components/Toasts.jsx';
import { MascotSpeech } from '../components/Mascot.jsx';
import { Flame } from '../components/Flame.jsx';
import { WordEditor } from '../components/WordEditor.jsx';
import { CardImportSheet } from '../components/CardImport.jsx';
import { toolsTabOf } from '../components/ToolsLink.jsx';
import { CourseBack } from '../components/CourseBack.jsx';
import { useCourseMask, MaskedCrop, courseMask } from '../components/MaskedCourse.jsx';
import { getGeminiKey } from '../lib/gemini.js';
import { speak, speakParts, stopParts, canSpeak, speakingKey, onSpeaking, onSpeechTrouble, primeSpeech, prefetchParts } from '../lib/speech.js';
import { onVoiceProgress } from '../lib/builtinVoice.js';
import { cardSpeech } from '../lib/cardSpeech.js';
import { THEME_BY_ID } from '../data/vocab.js';
import { GRAMMAR_BY_ID } from '../data/grammar.js';
import { safeBack } from '../lib/safe.js';
import { FreeCards, FREE } from '../components/FreeCards.jsx';
import { SubjIco } from '../components/Subject.jsx';
import { feel } from '../lib/feel.js';
import { useSwipe } from '../lib/gestures.js';
import { EndCard, useSessionStart } from '../components/EndCard.jsx';
import { plural } from '../lib/recap.js';

/** Compare une réponse écrite à la solution (plusieurs solutions séparées par / ou ;). */
const simplify = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, "'").replace(/\(.*?\)/g, '').replace(/[^a-z0-9' ]+/g, ' ').replace(/\b(to|a|an|the)\b/g, ' ').replace(/\s+/g, ' ').trim();
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
export function checkAnswer(given, solution) {
  const g = simplify(given);
  const sols = solution.split(/\s*[\/;·,]\s*|\s+—\s+/).map(simplify).filter(Boolean);
  const whole = simplify(solution);
  if (sols.includes(g) || whole === g) return 'ok';
  const best = Math.min(...sols.map((x) => lev(g, x)), lev(g, whole));
  return best <= Math.max(1, Math.floor(g.length / 8)) ? 'close' : 'ko';
}

const REVEAL_MIN_MS = 350;
const STATUS = { new: ['new', 'Nouvelle'], due: ['due', 'À revoir'], learning: ['learning', 'En cours'], mastered: ['mastered', 'Sue'] };

/** Consigne affichée au recto d'une carte tirée d'un encadré du cours. */
export function promptFor(card) {
  const l = (card.label || '').toLowerCase();
  if (/^définition/.test(l)) return 'Donne la définition';
  if (/^(théorème|proposition|propriété|corollaire|lemme)/.test(l)) return 'Énonce le résultat';
  if (/^(formule|relation|loi)/.test(l)) return 'Écris la relation';
  return 'Réponds, puis retourne la carte';
}

const topicLabel = (card) => { const t = courseEyebrow(card); return t && t !== card.label ? t.replace(/^[^·]*·\s*/, '') : ''; };

/** Titre court d'une carte (listes). */
export function cardTitle(card) {
  if (card.vocab) return card.dir === 'ef' ? `${card.en} → ${card.fr}` : `${card.fr} → ${card.en}`;
  if (!card.auto) return (card.front || '').replace(/\$+/g, '').split('\n')[0].slice(0, 90) || 'Carte';
  if (card.front) return card.front.replace(/\$+/g, '').slice(0, 90);
  if (courseMask(card)) return [card.label, card.title || topicLabel(card)].filter(Boolean).join(' · ');
  return courseQuestion(card).q.slice(0, 120) || [card.label, card.title].filter(Boolean).join(' · ');
}


/** Lecture à voix haute d'un côté de la carte (q = recto, a = verso). */
const AUTO_KEY = 'braise-autoread';
const readKey = (card, side) => `${card.id}:${side}`;
const partsOf = (card, side) => cardSpeech(card, { english: card.subjectId === 'anglais' })[side] || [];
function readSide(card, side) {
  const parts = card ? partsOf(card, side) : [];
  if (!parts.some((p) => p.text?.trim())) return;
  speakParts(parts, { key: readKey(card, side) });
  // voix intégrée ou Gemini : la réponse est préparée pendant qu'on réfléchit
  if (side === 'q') prefetchParts(partsOf(card, 'a'));
}
/** Téléchargement de la voix intégrée en cours : pourcentage, sinon null. */
function useVoiceDownload() {
  const [pct, setPct] = useState(null);
  useEffect(() => onVoiceProgress((m) => setPct(m.done ? null : Math.min(99, Math.round((100 * m.loaded) / Math.max(m.total, 31e6))))), []);
  return pct;
}
function useSpeakingKey() {
  const [k, setK] = useState(speakingKey());
  useEffect(() => { const off = onSpeaking(setK); return () => { off(); }; }, []);
  return k;
}

/**
 * Bouton 🔊 « Lire » (+ « Auto » : lit tout seul chaque nouvelle carte, puis la réponse
 * quand on la retourne). Un appui long sur « Lire » active aussi la lecture automatique.
 */
function ReadBtn({ card, side, auto, onAuto }) {
  const k = useSpeakingKey();
  const on = k === readKey(card, side);
  const ok = useMemo(() => partsOf(card, side).some((p) => p.text?.trim()), [card.id, side]);
  const press = useRef({ t: null, long: false });
  const dl = useVoiceDownload();
  if (!canSpeak() || !ok) return null;
  const toggle = (e) => {
    e?.stopPropagation?.();
    if (press.current.long) { press.current.long = false; return; }
    if (on) stopParts(); else readSide(card, side);
  };
  const down = () => { clearTimeout(press.current.t); press.current.long = false; press.current.t = setTimeout(() => { press.current.long = true; onAuto?.(); }, 650); };
  const up = () => clearTimeout(press.current.t);
  return (
    <div class="read-group" onClick={(e) => e.stopPropagation()}>
      <button class={`read-btn ${on ? 'on' : ''}`} type="button" data-side={side} onClick={toggle} onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}
        aria-label={on ? 'Arrêter la lecture' : side === 'q' ? 'Lire la question' : 'Lire la réponse'} title={`${on ? 'Arrêter' : 'Lire à voix haute'} (touche L ; appui long : lecture automatique)`}>
        <Icon name={on ? 'stop' : 'speaker'} size={16} /> {on ? (dl != null ? `Voix ${dl} %` : 'Stop') : 'Lire'}
      </button>
      {onAuto && (
        <button class={`read-auto ${auto ? 'on' : ''}`} type="button" aria-pressed={auto} onClick={onAuto} title="Lecture automatique : chaque carte est lue toute seule (touche A)">
          Auto
        </button>
      )}
    </div>
  );
}

function VocabFront({ card }) {
  const ef = card.dir === 'ef';
  return (
    <div class="flash-front">
      <div class="eyebrow">{ef ? 'Anglais → français' : 'Français → anglais'}</div>
      <div class="flash-q vocab-q">{ef ? card.en : card.fr}</div>
      <div class="flash-prompt">{ef ? 'Traduis en français' : 'Comment le dire en anglais ?'}</div>
    </div>
  );
}

function VocabBack({ card }) {
  const ef = card.dir === 'ef';
  return (
    <div class="flash-back vocab-back">
      <div class="row" style={{ gap: 8 }}>
        <div class="vocab-a grow">{ef ? card.fr : card.en}</div>
      </div>
      {card.example && <p class="small muted" style={{ fontStyle: 'italic', marginTop: 8 }}>{card.example}</p>}
      {card.theme && THEME_BY_ID[card.theme] && <div class="tiny faint" style={{ marginTop: 8 }}>{THEME_BY_ID[card.theme].emoji} {THEME_BY_ID[card.theme].name}</div>}
    </div>
  );
}

function GramFront({ card }) {
  const ch = GRAMMAR_BY_ID[card.chapter];
  return (
    <div class="flash-front">
      <div class="eyebrow">{ch?.emoji} {ch?.name}</div>
      <div class="flash-q gram-q">{card.front}</div>
      <div class="flash-prompt">{card.irregular ? 'Récite les trois formes' : /^Traduis/.test(card.front) ? 'Traduis' : 'Trouve la bonne forme'}</div>
    </div>
  );
}
function GramBack({ card }) {
  return (
    <div class="flash-back">
      <div class="vocab-a">{card.back}</div>
      {card.why && <p class="small muted" style={{ marginTop: 8 }}>{card.why}</p>}
    </div>
  );
}

function CardFront({ card, shown = false }) {
  if (card.gram) return <GramFront card={card} />;
  if (card.vocab) return <VocabFront card={card} />;
  if (!card.auto || card.front) {
    return (
      <div class="flash-front">
        {card.auto && <div class="eyebrow">{card.label}</div>}
        {card.siFormula && <div class="eyebrow">Formulaire de SI · {SI_TOPIC[card.topic]?.name}</div>}
        <MathText text={card.front || ''} class="big" />
      </div>
    );
  }
  return <AutoFront card={card} shown={shown} />;
}

/** Recto d'une carte du cours : l'encadré à trous (sans IA), sinon la question écrite. */
function AutoFront({ card, shown }) {
  const { mask, pending } = useCourseMask(card);
  if (pending) return <div class="flash-front"><div class="skeleton" style={{ height: 140 }} /></div>;
  if (mask) {
    return (
      <div class="flash-front masked-front">
        <div class="eyebrow">{courseEyebrow(card)}</div>
        {card.title && mask.mode !== 'name' && !/^(admis|provisoirement|hors programme|à savoir|important|rappel)/i.test(card.title) && <div class="mask-title">{card.title}</div>}
        <div class="mask-prompt">{shown ? 'Les caches sont levés : compare' : mask.prompt}</div>
        <MaskedCrop card={card} mask={mask} revealed={shown} />
        {!shown && <div class="tiny faint mask-tip">Touche un cache pour jeter un œil</div>}
      </div>
    );
  }
  const cq = courseQuestion(card);
  return (
    <div class="flash-front">
      <div class="eyebrow">{courseEyebrow(card)}</div>
      <div class={`flash-q course-q ${cq.q.includes('\n') ? 'list' : ''}`}><MathText text={cq.q} /></div>
      {cq.hint && <div class="small muted" style={{ marginTop: 6 }}>{cq.hint}</div>}
      <div class="flash-prompt">Réponds, puis retourne la carte</div>
    </div>
  );
}

function CardBack({ card }) {
  if (card.gram) return <GramBack card={card} />;
  if (card.vocab) return <VocabBack card={card} />;
  if (card.auto) return <AutoBack card={card} />;
  return <div class="flash-back"><MathText text={card.back || ''} /></div>;
}

/** Verso sous la carte (rien si le recto à trous vient de se dévoiler : la réponse est dessus). */
function AnswerSide({ card }) {
  const { mask, pending } = useCourseMask(card.auto ? card : null);
  if (pending || mask) return null;
  return <div class="rise card-back-wrap" style={{ marginTop: 14 }}><ReadBtn card={card} side="a" /><CardBack card={card} /></div>;
}

/** Verso d'une carte du cours : rien à rajouter si le recto à trous vient de se dévoiler. */
function AutoBack({ card }) {
  const { mask, pending } = useCourseMask(card);
  if (pending || mask) return null;
  return <CourseBack card={card} />;
}

// ---------------- Éditeur de carte ----------------
export function CardEditor({ subjectId, card = null, chapterKey = null, onClose }) {
  const s = useStore();
  const chapters = s.library.chapters.filter((c) => c.subjectId === subjectId);
  const initialChapter = card?.chapter ?? (chapterKey ? s.library.chapterMap.get(chapterKey)?.num : '') ?? '';
  const [front, setFront] = useState(card?.front || '');
  const [back, setBack] = useState(card?.back || '');
  const [chapter, setChapter] = useState(initialChapter === null ? '' : String(initialChapter));
  const auto = card?.auto;
  const subject = s.kv.subjects.find((x) => x.id === subjectId);

  const save = () => {
    if (auto) {
      editAutoCard(card.id, { front: front.trim() || null });
    } else {
      const ch = chapters.find((c) => String(c.num) === chapter);
      saveUserCard({ ...(card ? { id: card.id } : {}), subjectId, chapter: ch ? ch.num : null, front: front.trim(), back: back.trim() });
    }
    toast({ icon: '🃏', title: card ? 'Carte modifiée' : 'Carte ajoutée', text: subject?.name });
    onClose();
  };

  return (
    <Sheet onClose={onClose}>
      <h2>{auto ? 'Modifier la question' : card ? 'Modifier la carte' : 'Nouvelle carte'}</h2>
      <p class="small muted" style={{ marginTop: 4 }}>
        Paquet : <b>{subject?.name}</b>. Écris les formules entre dollars : <code>$\int_0^1 f$</code>, ou <code>$$…$$</code> pour une formule centrée.
      </p>
      {!auto && (
        <label class="field">
          <span>Chapitre</span>
          <select value={chapter} onChange={(e) => setChapter(e.target.value)}>
            <option value="">Sans chapitre</option>
            {chapters.map((c) => <option value={String(c.num)}>{c.label}{c.title ? ` — ${c.title}` : ''}</option>)}
          </select>
        </label>
      )}
      <label class="field">
        <span>{auto ? 'Question (laisse vide pour la question automatique)' : 'Recto — la question'}</span>
        <textarea rows={3} value={front} onInput={(e) => setFront(e.target.value)} placeholder={auto ? courseQuestion({ ...card, front: null }).q : 'Ex. : Formule de Taylor-Young à l’ordre $n$ ?'} />
      </label>
      {front.includes('$') && <div class="preview"><MathText text={front} /></div>}
      {!auto && (
        <>
          <label class="field">
            <span>Verso — la réponse</span>
            <textarea rows={4} value={back} onInput={(e) => setBack(e.target.value)} placeholder="Ex. : $f(x) = \sum_{k=0}^n \frac{f^{(k)}(a)}{k!}(x-a)^k + o((x-a)^n)$" />
          </label>
          {back.includes('$') && <div class="preview"><MathText text={back} /></div>}
        </>
      )}
      <div class="row" style={{ marginTop: 16 }}>
        <button class="btn outline grow" onClick={onClose}>Annuler</button>
        <button class="btn primary grow" disabled={!auto && (!front.trim() || !back.trim())} onClick={save}>Enregistrer</button>
      </div>
    </Sheet>
  );
}

// ---------------- Détail d'une carte ----------------
function CardSheet({ card, onClose, onEdit }) {
  const st = useStore((s) => s.cardSrs.get(card.id));
  const today = useStore((s) => s.today);
  const [cls, label] = STATUS[cardStatus(st, today)];
  return (
    <Sheet onClose={onClose}>
      <div class="row between">
        <span class={`chip ${cls}`}>{label}</span>
        <span class="tiny faint">{st ? `vue ${st.count}× · prochaine ${prettyDay(st.due, today)}` : 'jamais révisée'}</span>
      </div>
      <div class="card tint" style={{ marginTop: 12 }}><CardFront card={card} /></div>
      <div style={{ marginTop: 10 }}><CardBack card={card} /></div>
      <div class="row wrap" style={{ marginTop: 16, gap: 8 }}>
        <button class="btn small outline" onClick={onEdit}><Icon name="edit" size={16} /> {card.auto ? 'Changer la question' : card.vocab ? 'Modifier le mot' : 'Modifier'}</button>
        {card.auto ? (
          <button class="btn small outline danger" onClick={() => { editAutoCard(card.id, { off: true }); onClose(); toast({ icon: '🙈', title: 'Carte masquée', text: 'Elle ne sera plus proposée.' }); }}>
            <Icon name="eyeoff" size={16} /> Ne plus proposer
          </button>
        ) : (
          <button class="btn small outline danger" onClick={() => { undoable(card.vocab ? 'Mot supprimé' : 'Carte supprimée', () => deleteUserCard(card.wordId || card.id)); onClose(); }}>
            <Icon name="trash" size={16} /> Supprimer
          </button>
        )}
      </div>
    </Sheet>
  );
}

function DeckBar({ c }) {
  if (!c.total) return null;
  return (
    <div class="bar">
      {[[c.known, 'var(--st-mastered)'], [c.total - c.new - c.known, 'var(--st-learning)']].map(([n, col]) => n > 0 && <span style={{ width: `${(n / c.total) * 100}%`, background: col }} />)}
    </div>
  );
}

/** Carte d'un paquet (une matière) : avancement, Réviser, Voir le paquet, + Carte. */
function DeckCard({ subj, c, onAdd }) {
  return (
    <div class="card deck">
      <div class="row" style={{ alignItems: 'flex-start' }}>
        <SubjIco subj={subj} size={42} />
        <div class="grow">
          <h3 style={{ fontSize: 'var(--fs-lg)' }}>{subj.name}</h3>
          <div class="small muted">{c.total ? `${plural(c.total, 'carte')} · ${plural(c.known, 'sue')}` : 'Paquet vide'}{subj.id === 'anglais' ? ' · vocabulaire (deux sens) et grammaire' : ''}</div>
        </div>
        {c.todo > 0 && <span class="chip due">{c.todo} à revoir</span>}
      </div>
      {c.total > 0 && <div style={{ marginTop: 12 }}><DeckBar c={c} /></div>}
      {subj.id === 'anglais' ? (
        <div class="row wrap" style={{ marginTop: 14, gap: 8 }}>
          <a class={`btn small ${c.vocab.todo ? 'primary' : 'outline'}`} href={c.vocab.todo ? '#/review/anglais?sub=vocab' : '#/deck/anglais'}><Glyph e="🗂️" /> Vocabulaire{c.vocab.todo ? ` · ${c.vocab.todo}` : ''}</a>
          <a class={`btn small ${c.grammar.todo ? 'primary' : 'outline'}`} href={c.grammar.todo ? '#/review/anglais?sub=grammar' : '#/deck/anglais?tab=grammar'}><Glyph e="✍️" /> Grammaire{c.grammar.todo ? ` · ${c.grammar.todo}` : ''}</a>
          <a class="btn small ghost" href="#/deck/anglais">Listes & réglages</a>
        </div>
      ) : (
      <div class="row wrap" style={{ marginTop: 14, gap: 8 }}>
        {c.todo > 0 ? (
          <a class="btn primary small" href={`#/review/${encodeURIComponent(subj.id)}`}><Icon name="play" size={15} fill stroke={0} /> {c.due ? `Réviser ${plural(c.due, 'carte')}${c.newAvail ? ` + ${plural(c.newAvail, 'nouvelle')}` : ''}` : `Découvrir ${plural(c.newAvail, 'nouvelle carte', 'nouvelles cartes')}`}</a>
        ) : c.total > 0 ? (
          <a class="btn small outline" href={`#/review/${encodeURIComponent(subj.id)}?libre=mix`}><Icon name="plus" size={15} /> En faire plus</a>
        ) : null}
        {c.total > 0 && <a class="btn small outline" href={`#/deck/${encodeURIComponent(subj.id)}`}>Voir le paquet</a>}
        <button class="btn small ghost" onClick={onAdd}><Icon name="plus" size={15} /> Carte</button>
      </div>
      )}
    </div>
  );
}

/** Les paquets de quelques matières, rangés dans l'onglet de la matière (Outils). */
export function SubjectDecks({ ids }) {
  const s = useStore();
  const [editor, setEditor] = useState(null);
  const [importing, setImporting] = useState(null);
  const subs = s.kv.subjects.filter((x) => ids.includes(x.id));
  if (!subs.length) return null;
  return (
    <div class="stack deck-grid">
      {subs.map((subj) => <DeckCard subj={subj} c={deckStats(subj.id)} onAdd={() => setEditor(subj.id)} />)}
      <p class="tiny faint" style={{ margin: '2px 4px 0' }}>Tes cartes Anki, Quizlet ou d’un tableur : <button class="linkish tiny" onClick={() => setImporting(subs[0].id)}>importer un fichier CSV</button>.</p>
      {editor === 'anglais' ? <WordEditor onClose={() => setEditor(null)} /> : editor && <CardEditor subjectId={editor} onClose={() => setEditor(null)} />}
      {importing && <CardImportSheet subjectId={importing} onClose={() => setImporting(null)} />}
    </div>
  );
}

// ---------------- Cartes rédigées par Gemini : état et boutons ----------------
export function AiCardsBar({ subjectId, chKey = null }) {
  const s = useStore();
  const [busy, setBusy] = useState(false);
  if (subjectId === 'anglais') return null;
  const docs = s.docs.filter((d) => hasCourse(d) && d.subjectId === subjectId
    && (!chKey || s.library.chapterMap.get(chKey)?.docs.some((x) => x.id === d.id)));
  if (!docs.length) return null;
  const done = docs.filter((d) => aiCardsOf(d.id));
  const missing = docs.filter((d) => !aiCardsOf(d.id));
  const key = !!getGeminiKey();
  const running = s.aiCards?.busy && docs.some((d) => d.id === s.aiCards.busy);
  const go = async (list, force) => {
    setBusy(true);
    const n = await runAiCards({ force, only: list.map((d) => d.id) });
    setBusy(false);
    toast(n ? { icon: '✨', title: `Cartes rédigées pour ${n} cours`, text: 'Questions et réponses écrites par Gemini à partir du PDF.' }
      : { icon: '⚠️', title: 'Cartes non rédigées', text: getState().aiCards?.error || 'Réessaie dans un moment.' });
  };
  let body;
  if (running || busy) {
    body = <><span class="ai-spin" aria-hidden="true" /> <span>Gemini rédige les cartes{s.aiCards?.name ? <> de <b>{s.aiCards.name.replace(/\.pdf$/i, '')}</b></> : null}… (environ une minute par cours)</span></>;
  } else if (missing.length && key) {
    body = <><span><Glyph e="✨" /> {missing.length} cours {chKey ? '' : `sur ${docs.length} `}avec des questions automatiques, moins précises.</span>
      <button class="btn small primary ai-go" onClick={() => go(missing, true)}>Faire rédiger par Gemini</button></>;
  } else if (missing.length) {
    body = <><span>Les questions automatiques peuvent être imprécises (formules mal lues dans le PDF). Avec une <b>clé Gemini gratuite</b>, Epsilon fait rédiger chaque carte à partir de tes cours, et toute ta classe en profite.</span>
      <a class="btn small outline ai-go" href="#/settings?p=ia">Ajouter ma clé Gemini</a></>;
  } else {
    body = <><span><Glyph e="✨" /> Questions et réponses rédigées par Gemini à partir de {done.length > 1 ? `tes ${done.length} cours` : 'ton cours'}.</span>
      {key && <button class="btn small ghost ai-go" onClick={() => ask(`Faire réécrire les cartes ${chKey ? 'de ce chapitre' : `de ${docs.length > 1 ? `tes ${docs.length} cours` : 'ce cours'}`} par Gemini ? Ta progression est gardée.`, { yes: 'Réécrire' }, () => go(docs, true))}>Réécrire</button>}</>;
  }
  return (
    <div class={`ai-bar ${missing.length && !running && !busy ? 'todo' : ''}`}>
      <div class="ai-bar-row">{body}</div>
      {s.aiCards?.error && !running && !busy && missing.length > 0 && <div class="tiny ai-err">{s.aiCards.error}</div>}
    </div>
  );
}

// ---------------- Un paquet ----------------
export function Deck({ subjectId }) {
  const s = useStore();
  const subj = s.kv.subjects.find((x) => x.id === subjectId);
  const [chKey, setChKey] = useState(null);
  const [open, setOpen] = useState(null);
  const [editor, setEditor] = useState(null);
  const [importing, setImporting] = useState(false);
  if (!subj) return <p class="muted">Matière introuvable.</p>;
  const cards = deckCards(subjectId);
  const chapters = s.library.chapters.filter((c) => c.subjectId === subjectId && cards.some((x) => x.chapterKey === c.key));
  const hasLoose = cards.some((x) => !x.chapterKey);
  const shown = cards.filter((x) => chKey === null || (chKey === '' ? !x.chapterKey : x.chapterKey === chKey));
  const groups = [];
  for (const ch of chapters) {
    const list = shown.filter((x) => x.chapterKey === ch.key);
    if (list.length) groups.push({ key: ch.key, name: `${ch.label}${ch.title ? ` — ${ch.title}` : ''}`, list });
  }
  const loose = shown.filter((x) => !x.chapterKey && !x.vocab && !x.set);
  if (loose.length) groups.push({ key: '', name: 'Mes cartes sans chapitre', list: loose });
  // cartes importées (CSV, Anki…) : un groupe par lot
  const lots = [...new Set(shown.filter((x) => !x.chapterKey && !x.vocab && x.set).map((x) => x.set))];
  for (const lot of lots) groups.push({ key: `set:${lot}`, name: lot, list: shown.filter((x) => !x.chapterKey && !x.vocab && x.set === lot) });
  const vocab = shown.filter((x) => x.vocab);
  const vThemes = [...new Set(vocab.map((x) => x.theme || ''))];
  for (const t of vThemes) {
    const list = vocab.filter((x) => (x.theme || '') === t).sort((a, b) => b.order - a.order);
    groups.push({ key: `v:${t}`, name: t && THEME_BY_ID[t] ? `${THEME_BY_ID[t].emoji} ${THEME_BY_ID[t].name}` : 'Vocabulaire', list });
  }
  const c = deckStats(subjectId, chKey || null);
  const openCard = open && s.cards.get(open);

  return (
    <div>
      <Back href={`#/outils?s=${toolsTabOf(subjectId)}`}>Outils</Back>
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">Paquet</div>
          <h1>{subj.name}</h1>
        </div>
        <button class="btn primary" onClick={() => setEditor({})}><Icon name="plus" size={18} /> Carte</button>
      </div>
      {(chapters.length > 1 || hasLoose) && (
        <div class="tabs">
          <button class={`tab ${chKey === null ? 'on' : ''}`} onClick={() => setChKey(null)}>Tout</button>
          {chapters.map((ch) => <button class={`tab ${chKey === ch.key ? 'on' : ''}`} onClick={() => setChKey(ch.key)}>{ch.short}</button>)}
          {hasLoose && <button class={`tab ${chKey === '' ? 'on' : ''}`} onClick={() => setChKey('')}>Perso</button>}
        </div>
      )}
      <div class="card" style={{ marginTop: 12 }}>
        <DeckBar c={c} />
        <div class="row between wrap" style={{ marginTop: 12, gap: 10 }}>
          <span class="small muted">{plural(c.total, 'carte')} · {plural(c.known, 'sue')} · {c.new} jamais vue{c.new > 1 ? 's' : ''}</span>
          {c.todo > 0 && <a class="btn small primary" href={`#/review/${encodeURIComponent(subjectId)}${chKey ? `?chapter=${encodeURIComponent(chKey)}` : ''}`}>
            <Icon name="play" size={15} fill stroke={0} /> {chKey ? 'Réviser ce chapitre' : 'Réviser'} · {c.todo}
          </a>}
        </div>
        <FreeCards subjectId={subjectId} chKey={chKey || null} />
        <button class="linkish small deck-import" style={{ marginTop: 10 }} onClick={() => setImporting(true)}><Glyph e="📥" /> Importer des cartes</button>
      </div>
      <AiCardsBar subjectId={subjectId} chKey={chKey || null} />
      {groups.map((g) => (
        <div>
          <div class="section-title" style={{ marginTop: 18 }}><h3 class="muted" style={{ fontSize: 'var(--fs-base)' }}>{g.name}</h3><span class="tiny faint">{g.list.length}</span></div>
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">
              {g.list.map((card) => {
                const st = s.cardSrs.get(card.id);
                const [cls, label] = STATUS[cardStatus(st, s.today)];
                return (
                  <button class="list-item as-btn" onClick={() => setOpen(card.id)}>
                    <span class="card-mini">{card.vocab ? (card.dir === 'ef' ? 'EN' : 'FR') : <Icon name={card.auto ? 'doc' : 'edit'} size={15} />}</span>
                    <div class="grow" style={{ textAlign: 'left' }}>
                      <div class="small" style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cardTitle(card)}</div>
                      {card.auto && card.context && <div class="tiny faint" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{card.context}</div>}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span class={`chip ${cls}`}>{label}</span>
                      {st && cls !== 'due' && <div class="tiny faint" style={{ marginTop: 3 }}>{prettyDay(st.due, s.today)}</div>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ))}
      {!cards.length && (
        <div class="card welcome" style={{ marginTop: 14 }}>
          <div style={{ fontSize: 40 }}><Glyph e="🃏" /></div>
          <h2>Paquet vide</h2>
          <p class="muted small">Importe un cours de {subj.name.toLowerCase()} (ses encadrés deviennent des cartes), crée ta première carte, ou <button class="linkish small" onClick={() => setImporting(true)}>importe tes cartes Anki, Quizlet ou CSV</button>.</p>
        </div>
      )}
      {openCard && <CardSheet card={openCard} onClose={() => setOpen(null)} onEdit={() => { setEditor({ card: openCard }); setOpen(null); }} />}
      {editor && (editor.card?.vocab || (subjectId === 'anglais' && !editor.card)
        ? <WordEditor word={editor.card ? s.kv.userCards.find((u) => u.id === editor.card.wordId) : null} onClose={() => setEditor(null)} />
        : <CardEditor subjectId={subjectId} card={editor.card} chapterKey={chKey || null} onClose={() => setEditor(null)} />)}
      {importing && <CardImportSheet subjectId={subjectId} onClose={() => setImporting(false)} />}
    </div>
  );
}

// ---------------- Révision ----------------
function useElapsed(key) {
  const [start, setStart] = useState(Date.now());
  useEffect(() => setStart(Date.now()), [key]);
  return () => (Date.now() - start) / 1000;
}

// l'astuce du glissement disparaît une fois le geste compris
const HINT_KEY = 'braise-swipe';
const swipeCount = () => { try { return Number(localStorage.getItem(HINT_KEY)) || 0; } catch { return 9; } };
const swipeHint = () => 'ontouchstart' in window && swipeCount() < 3;
const bumpSwipeHint = () => { try { localStorage.setItem(HINT_KEY, String(swipeCount() + 1)); } catch { /* rien */ } };

export function Review({ subjectId, query }) {
  const chKey = query.get('chapter') || null;
  const sub = query.get('sub') || null;
  const listId = query.get('list') || null;
  const s = useStore();
  const subj = s.kv.subjects.find((x) => x.id === subjectId);
  const idList = query.get('ids');
  // à volonté : dix cartes à la fois, la file se remplit toute seule jusqu'à ce qu'on s'arrête
  const [free, setFree] = useState(() => (FREE[query.get('libre')] ? query.get('libre') : null));
  const seenNow = useRef(new Set());
  const nextFree = (mode, inQueue = []) => freeCards(subjectId, { chKey, sub, list: listId, mode, skip: new Set([...seenNow.current, ...inQueue]) });
  const [queue, setQueue] = useState(() => (free ? nextFree(free) : idList ? idList.split(',').filter((id) => getState().cards.has(id)) : cardQueue(subjectId, { chKey, sub, list: listId })));
  const [typed, setTyped] = useState('');
  const [total, setTotal] = useState(queue.length);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sum, setSum] = useState({ n: 0, xp: 0, ok: 0 });
  const { start, reset } = useSessionStart(true);
  const card = queue[0] && s.cards.get(queue[0]);
  // « tour » : change à chaque note, même quand la dernière carte revient tout de suite
  const turn = `${queue[0]}:${queue.length}:${sum.n}`;
  const elapsed = useElapsed(turn);
  const ivs = useMemo(() => (card ? previewCardIntervals(card.id) : []), [card?.id, s.cardSrs.get(card?.id)]);
  const back = safeBack(query.get('back'), null) || (chKey ? `#/chapter/${encodeURIComponent(chKey)}` : subjectId === 'anglais' ? `#/deck/anglais${sub === 'grammar' ? '?tab=grammar' : ''}` : `#/outils?s=${toolsTabOf(subjectId)}`);

  useEffect(() => {
    document.body.classList.add('session-mode');
    return () => document.body.classList.remove('session-mode');
  }, []);
  useEffect(() => { setShown(false); setTyped(''); window.scrollTo({ top: 0 }); }, [turn]);

  // ---- lecture à voix haute : bouton « Lire », et mode « Auto » (gardé d'une séance à l'autre)
  const [auto, setAuto] = useState(() => { try { return localStorage.getItem(AUTO_KEY) === '1'; } catch { return false; } });
  const autoRef = useRef(auto); autoRef.current = auto;
  useEffect(() => { if (auto) primeSpeech(); }, [auto]);
  useEffect(() => {
    let last = 0;
    onSpeechTrouble((text) => { if (Date.now() - last > 60000) { last = Date.now(); toast({ icon: '🔇', title: 'Lecture impossible', text, duration: 7000 }); } });
    // premier usage de la voix intégrée : elle se télécharge une fois pour toutes
    let told = false;
    const offDl = onVoiceProgress((m) => {
      if (!told && !m.done) { told = true; toast({ icon: '⬇️', title: 'Téléchargement de la voix', text: 'Une seule fois (≈30 Mo) : ensuite elle marche même hors connexion.', duration: 6000 }); }
    });
    return () => { onSpeechTrouble(null); offDl(); stopParts(); };
  }, []);
  // nouvelle carte : on coupe la lecture en cours ; en mode Auto, on lit la question
  useEffect(() => {
    if (!card || !autoRef.current) { if (speakingKey() != null) stopParts(); return; }
    const t = setTimeout(() => readSide(card, 'q'), 250);
    return () => clearTimeout(t);
  }, [turn]);
  const toggleAuto = () => {
    const v = !autoRef.current;
    setAuto(v);
    try { localStorage.setItem(AUTO_KEY, v ? '1' : '0'); } catch { /* rien */ }
    if (v) readSide(card, shown ? 'a' : 'q'); else stopParts();
    toast({ icon: v ? '🔊' : '🔇', title: v ? 'Lecture automatique' : 'Lecture automatique coupée', text: v ? 'Chaque carte est lue toute seule, puis sa réponse quand tu la retournes.' : 'Touche « Lire » quand tu veux entendre une carte.' });
  };

  // anti double-clic : on ne note pas une carte dans la fraction de seconde qui suit « Afficher la réponse »
  const revealAt = useRef(0);
  const reveal = () => {
    revealAt.current = Date.now(); setShown(true);
    feel('flip', { mute: autoRef.current || card?.vocab });
    // lu tout de suite (dans le geste : l'iPhone l'accepte mieux)
    if (autoRef.current) readSide(card, 'a');
    else if (card?.vocab && card.dir === 'fe') speak(card.en);
  };
  const typeable = card && (card.gram || (card.vocab && card.dir === 'fe'));
  const verdict = shown && typed.trim() && card ? checkAnswer(typed, card.gram ? card.back : card.en) : null;
  const rate = async (rating) => {
    if (busy || !card || Date.now() - revealAt.current < REVEAL_MIN_MS) return;
    setBusy(true);
    const wasNew = !getState().cardSrs.has(card.id);
    feel(rating >= 2 ? 'good' : rating ? 'tap' : 'bad', { mute: autoRef.current });
    const res = await logCard({ cardId: card.id, rating, durationSec: elapsed() });
    setBusy(false);
    seenNow.current.add(card.id);
    if (res.newBadges.length) feel('badge', { mute: autoRef.current });
    for (const b of res.newBadges) toast({ icon: b.icon, title: `Badge : ${b.name}`, text: b.desc });
    if (res.streakUp) toast({ icon: '🔥', title: `${res.streak} jour${res.streak > 1 ? 's' : ''} d’affilée !`, text: flameTier(res.streak).name });
    setSum((x) => ({ n: x.n + 1, xp: x.xp + res.xp, ok: x.ok + (rating >= 2 ? 1 : 0) }));
    // vocabulaire : un mot découvert 🇬🇧 → 🇫🇷 revient quelques cartes plus loin dans l'autre sens
    const sib = wasNew && card.vocab && card.dir === 'ef' ? `${card.wordId}:fe` : null;
    const addSib = sib && getState().cards.has(sib) && !getState().cardSrs.has(sib) && !queue.includes(sib);
    // « À revoir » : la carte revient en fin de séance
    setQueue((q) => {
      const rest = rating === 0 ? [...q.slice(1), q[0]] : q.slice(1);
      if (addSib) rest.splice(Math.min(3, rest.length), 0, sib);
      if (free && rest.length < 3) rest.push(...nextFree(free, rest));
      return rest;
    });
    setTotal((t) => t + (rating === 0 ? 1 : 0) + (addSib ? 1 : 0));
  };

  // au doigt : la carte retournée part à droite (« Bien ») ou à gauche (« À revoir »)
  const zone = useRef(null);
  useSwipe(zone, {
    on: shown && !!card, key: turn,
    onSwipe: (dir, ask) => {
      if (busy || Date.now() - revealAt.current < REVEAL_MIN_MS) return false;
      if (!ask) { bumpSwipeHint(); rate(dir > 0 ? 2 : 0); }
    },
  });

  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) { if (e.key === 'Enter' && !shown) { e.preventDefault(); reveal(); } return; }
      if (!shown && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); reveal(); return; }
      if (shown && ['1', '2', '3', '4'].includes(e.key)) rate(Number(e.key) - 1);
      if (e.key === 'l' || e.key === 'L') document.querySelector(`.read-btn[data-side="${shown ? 'a' : 'q'}"]`)?.click();
      if ((e.key === 'a' || e.key === 'A') && !e.ctrlKey && !e.metaKey) toggleAuto();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!subj) return <p class="muted">Matière introuvable.</p>;

  if (!card) {
    const goFree = (mode) => { reset(); seenNow.current = new Set(); setFree(mode); setQueue(nextFree(mode)); setSum({ n: 0, xp: 0, ok: 0 }); };
    const more = <div class="card free-end"><FreeCards subjectId={subjectId} chKey={chKey} sub={sub} list={listId} onPick={goFree} /></div>;
    return (
      <div class="celebrate">
        {sum.n > 0 && <Confetti />}
        {sum.n > 0 ? <MascotSpeech kind="cards-done" /> : <div class="pop"><Flame streak={s.game.streak} size={100} /></div>}
        <h1>{sum.n ? (free ? 'Bien joué !' : 'Paquet révisé !') : 'Rien à revoir'}</h1>
        {sum.n > 0 ? <EndCard start={start} xp={sum.xp} unit={['carte', 'cartes']}>{more}</EndCard>
          : <p class="muted">Toutes les cartes de {subj.name.toLowerCase()} sont à jour. Elles reviendront au bon moment.</p>}
        {!sum.n && more}
        {s.game.todayEx === 0 && s.game.todayCards > 0 && s.game.todayCards < CARDS_FOR_DAY && (
          <p class="small sober-hide" style={{ color: 'var(--primary)', fontWeight: 700 }}>Encore {CARDS_FOR_DAY - s.game.todayCards} carte{CARDS_FOR_DAY - s.game.todayCards > 1 ? 's' : ''} (ou un exercice) pour allumer ta flamme du jour.</p>
        )}
        <div class="stack" style={{ maxWidth: 360, margin: '18px auto 0' }}>
          <a class="btn primary big" href={back}>Terminer</a>
        </div>
      </div>
    );
  }

  const done = total - queue.length;
  const ch = card.chapterKey && s.library.chapterMap.get(card.chapterKey);
  return (
    <div>
      <div class="session-top">
        {free && sum.n > 0 ? <button class="btn small ghost" onClick={() => { stopParts(); setQueue([]); }}><Icon name="close" size={16} /> Arrêter</button>
          : <a class="btn icon ghost" href={back} aria-label="Quitter"><Icon name="close" /></a>}
        {free ? <span class="grow tiny faint" style={{ textAlign: 'center' }}>À volonté · {FREE[free].toLowerCase()}</span>
          : <div class="progress"><div style={{ width: `${(done / Math.max(1, total)) * 100}%` }} /></div>}
        <span class="tiny faint" style={{ minWidth: 44, textAlign: 'right' }}>{free ? plural(sum.n, 'faite') : `${done + 1}/${total}`}</span>
      </div>
      <div class="row between small muted" style={{ margin: '6px 2px 10px' }}>
        <span><SubjIco subj={subj} size={20} /> {subj.short || subj.name}{ch ? ` · ${ch.si ? ch.title : ch.label}` : ''}{sub === 'grammar' ? ' · grammaire' : sub === 'vocab' ? ' · vocabulaire' : sub === 'formules' ? ' · formulaire' : ''}{listId ? ` · ${THEME_BY_ID[listId]?.name || GRAMMAR_BY_ID[listId]?.name || ''}` : ''}</span>
        {!s.cardSrs.has(card.id) && <span class="chip new">Nouvelle</span>}
      </div>
      <div class="swipe" ref={zone} key={turn}>
        {shown && <><span class="sw-tag r" aria-hidden="true">Bien</span><span class="sw-tag l" aria-hidden="true">À revoir</span></>}
        <div class="flash rise">
          <ReadBtn card={card} side="q" auto={auto} onAuto={toggleAuto} />
          <CardFront card={card} shown={shown} />
        </div>
        {verdict && <div class={`verdict ${verdict}`}>{verdict === 'ok' ? '✓ Bonne réponse' : verdict === 'close' ? '≈ Presque : vérifie l’orthographe' : `✗ Ta réponse : ${typed}`}</div>}
        {shown && <AnswerSide card={card} />}
      </div>
      {!shown ? (
        <>
          {typeable && <input class="search typed" value={typed} onInput={(e) => setTyped(e.target.value)} placeholder="Écris ta réponse (facultatif)…" autocapitalize="off" autocomplete="off" spellcheck={false} />}
          <button class="btn primary big" style={{ marginTop: 12 }} onClick={reveal}><Icon name="flip" size={19} /> Afficher la réponse</button>
        </>
      ) : (
        <>
          <div class="rate-panel">
            <div class="row between"><b>Tu savais ?</b><span class="tiny faint">prochaine fois</span></div>
            <div class="rate-grid">
              {CARD_RATINGS.map((r) => (
                <button class={`rate ${r.tone}`} disabled={busy} onClick={() => rate(r.v)} title={`${r.hint} (touche ${r.v + 1})`}>
                  {r.label}
                  <span class="iv">{r.v === 0 ? 'tout de suite' : inDays(ivs[r.v])}</span>
                </button>
              ))}
            </div>
          </div>
          {swipeHint() && <p class="tiny faint sw-hint">Tu peux aussi glisser la carte : à droite « Bien », à gauche « À revoir ».</p>}
        </>
      )}
    </div>
  );
}
