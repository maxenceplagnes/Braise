// Onglet « Anglais » : colles (articles d'actualité), vocabulaire, historique.
import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  useStore, addVocab, vocabWords, normWord, updateVocab, deleteUserCard, deckStats,
  saveMyArticle, deleteMyArticle, deleteColle, saveColle, updateSettings, toast,
  loadColleAudio, deleteColleAudio,
} from '../lib/store.js';
import { THEMES, THEME_BY_ID } from '../data/vocab.js';
import { DEFAULT_SHEET } from '../data/colle.js';
import { analyse, a4Excerpt, A4_WORDS } from '../lib/textkit.js';
import { speak, canSpeak } from '../lib/speech.js';
import { db } from '../lib/db.js';
import { dayKey, prettyDay } from '../lib/dates.js';
import { Icon } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { LineChart, DataTable } from '../components/Charts.jsx';
import { MathText } from '../components/MathText.jsx';
import { FR_SHEET } from '../lib/francais.js';
import { safeHref } from '../lib/safe.js';

/** Grille de colle avec les barèmes choisis par l'utilisateur. */
export function colleSheet(settings) {
  const max = settings?.colleMax || {};
  return { ...DEFAULT_SHEET, criteria: DEFAULT_SHEET.criteria.map((c) => ({ ...c, max: max[c.id] ?? c.max })) };
}

export function SpeakBtn({ text, size = 16 }) {
  if (!canSpeak()) return null;
  return (
    <button class="btn icon ghost speak" type="button" aria-label={`Écouter « ${text} »`} title="Écouter" onClick={(e) => { e.stopPropagation(); speak(text); }}>
      <Icon name="speaker" size={size} />
    </button>
  );
}

const themeEmoji = (id) => THEME_BY_ID[id]?.emoji || '📰';
const shortDate = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };

// ---------------- Ancien onglet « Anglais » : redirection vers l'onglet Colle ----------------
export function English({ query }) {
  const tab = query.get('tab');
  location.replace(tab === 'vocab' ? '#/deck/anglais' : tab === 'history' ? '#/colles?s=suivi' : '#/colles?s=anglais');
  return null;
}

// ---------------- Colles d'anglais : choix d'un article ----------------
export function ColleHub() {
  const s = useStore();
  const [theme, setTheme] = useState(null);
  const [paste, setPaste] = useState(null); // null | {} | { title, source, url, date }
  const [method, setMethod] = useState(false);
  const [hl, setHl] = useState(null);
  const [moreHl, setMoreHl] = useState(false);
  const articles = s.news?.articles || [];
  const headlines = (s.news?.headlines || []).filter((h) => !theme || h.themes?.includes(theme));
  const mine = (s.kv.myArticles || []).filter((a) => !a.fr);
  const shown = articles.filter((a) => !theme || a.themes?.includes(theme));
  const themesHere = THEMES.filter((t) => articles.some((a) => a.themes?.includes(t.id)));
  const done = new Set((s.kv.colles || []).filter((c) => !c.deleted).map((c) => c.articleId));
  const random = () => {
    const pool = shown.filter((a) => !done.has(a.id));
    const list = pool.length ? pool : shown;
    if (!list.length) return;
    location.hash = `#/colle/${encodeURIComponent(list[Math.floor(Math.random() * list.length)].id)}?run=1`;
  };

  return (
    <div class="stack">
      <div class="card hero-en">
        <div class="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <span class="deck-ic big-ic"><Icon name="mic" size={24} /></span>
          <div class="grow">
            <h3>Simulation de colle</h3>
            <p class="small muted" style={{ marginTop: 4 }}>Un article tiré au hasard, 20 min de préparation, 10 min de présentation chronométrée (avec enregistrement), puis la fiche de corrigé et ton auto-évaluation.</p>
          </div>
        </div>
        <div class="row wrap" style={{ marginTop: 14, gap: 8 }}>
          <button class="btn primary" disabled={!shown.length} onClick={random}><Icon name="shuffle" size={17} /> Sujet au hasard{theme ? ` · ${THEME_BY_ID[theme].name}` : ''}</button>
          <button class="btn outline" onClick={() => setPaste({})}><Icon name="plus" size={17} /> Coller un article</button>
          <button class="btn ghost" onClick={() => setMethod(true)}><Icon name="bulb" size={17} /> Méthode & barème</button>
        </div>
      </div>

      <a class="card hero-en th-entry" href="#/theme">
        <div class="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <span class="deck-ic big-ic"><Icon name="note" size={24} /></span>
          <div class="grow">
            <h3>Thème (traduction français → anglais)</h3>
            <p class="small muted" style={{ marginTop: 4 }}>L’exercice de l’écrit de Mines-Ponts : un texte à traduire, chronométré ou phrase par phrase, puis la correction (référence, pièges, relecture, note sur 20 et sur 8). Aussi : thème grammatical et tes propres textes.</p>
          </div>
          <Icon name="chevron" size={18} />
        </div>
      </a>

      <a class="card hero-en syn-entry" href="#/synthese">
        <div class="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <span class="deck-ic big-ic"><Icon name="doc" size={24} /></span>
          <div class="grow">
            <h3>Synthèse de documents</h3>
            <p class="small muted" style={{ marginTop: 4 }}>L’écrit de Centrale, du CCINP et de X-ENS : un dossier (articles, graphique, dessin), ta synthèse au format du concours (400, 500 ou 650 mots, chrono), vérifications (longueur, titre, neutralité, recopiage, documents cités), grille, corrigé et correction par Gemini.</p>
          </div>
          <Icon name="chevron" size={18} />
        </div>
      </a>

      {mine.length > 0 && (
        <div>
          <div class="section-title"><h2>Mes articles</h2><span class="tiny faint">{mine.length}</span></div>
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">{mine.map((a) => <ArticleRow a={a} done={done.has(a.id)} onDelete={() => confirm('Retirer cet article ?') && deleteMyArticle(a.id)} />)}</div>
          </div>
        </div>
      )}

      <div>
        <div class="section-title">
          <h2>Actualité</h2>
          <span class="tiny faint">{s.news?.generatedAt ? `mis à jour ${prettyDay(dayKey(new Date(s.news.generatedAt)))}` : ''}</span>
        </div>
        {themesHere.length > 1 && (
          <div class="tabs">
            <button class={`tab ${!theme ? 'on' : ''}`} onClick={() => setTheme(null)}>Tous</button>
            {themesHere.map((t) => <button class={`tab ${theme === t.id ? 'on' : ''}`} onClick={() => setTheme(t.id)}>{t.emoji} {t.name.split(' ')[0]}</button>)}
          </div>
        )}
        {shown.length ? (
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">{shown.map((a) => <ArticleRow a={a} done={done.has(a.id)} />)}</div>
          </div>
        ) : (
          <div class="card tint small muted">
            {articles.length ? 'Aucun article sur ce thème pour l’instant.' : 'Les articles d’actualité arrivent avec la prochaine mise à jour de l’appli (tous les matins). Hors ligne, tu peux coller un article.'}
          </div>
        )}
        <p class="tiny faint" style={{ marginTop: 10 }}>
          Articles de <b>The Conversation</b> (universitaires écrivant pour le grand public), reproduits sans modification sous licence Creative Commons BY-ND 4.0, avec un lien vers l’original. Une page A4 au plus : pour un article plus long, on garde son début.
        </p>
      </div>

      {headlines.length > 0 && (
        <div>
          <div class="section-title"><h2>À la une</h2><span class="tiny faint">The Guardian · BBC News</span></div>
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">
              {headlines.slice(0, moreHl ? 40 : 8).map((h) => (
                <button class="list-item as-btn hl-row" onClick={() => setHl(h)}>
                  <span class={`hl-src ${h.source === 'BBC News' ? 'bbc' : 'gdn'}`}>{h.source === 'BBC News' ? 'BBC' : 'G'}</span>
                  <span class="grow" style={{ minWidth: 0 }}>
                    <span class="small art-title">{h.title}</span>
                    <span class="tiny faint">{[h.source, shortDate(h.published)].filter(Boolean).join(' · ')}</span>
                  </span>
                  <Icon name="back" size={16} style={{ transform: 'rotate(180deg)', flex: 'none', color: 'var(--ink-3)' }} />
                </button>
              ))}
            </div>
            {headlines.length > 8 && <button class="btn ghost small block" style={{ margin: '4px 0 8px' }} onClick={() => setMoreHl(!moreHl)}>{moreHl ? 'Moins' : `Voir les ${headlines.length} titres`}</button>}
          </div>
          <p class="tiny faint" style={{ marginTop: 10 }}>Leurs articles sont protégés : Epsilon affiche le titre et le chapô, tu ouvres l’article sur le site du journal et tu colles son texte ici. Il reste sur ton téléphone.</p>
        </div>
      )}
      {hl && <HeadlineSheet h={hl} onClose={() => setHl(null)} onPrepare={() => { setPaste({ title: hl.title, source: hl.source, url: hl.url, date: hl.published ? dayKey(new Date(hl.published)) : dayKey() }); setHl(null); }} />}
      {paste && <PasteSheet initial={paste} onClose={() => setPaste(null)} />}
      {method && <MethodSheet onClose={() => setMethod(false)} />}
    </div>
  );
}

function ArticleRow({ a, done, onDelete }) {
  const words = a.words || 0;
  return (
    <div class="list-item">
      <a class="grow art-row" href={`#/colle/${encodeURIComponent(a.id)}`}>
        <span class="art-emoji">{themeEmoji(a.theme)}</span>
        <div class="grow" style={{ minWidth: 0 }}>
          <div class="small art-title">{a.title}</div>
          <div class="tiny faint">{[a.source, a.edition && a.source === 'The Conversation' ? a.edition.toUpperCase() : null, shortDate(a.published || a.addedAt), words ? `${words} mots${a.excerpt ? ' (extrait)' : ''} · ${Math.max(1, Math.round(words / 200))} min` : null].filter(Boolean).join(' · ')}</div>
        </div>
        {done && <span class="chip done">✓ fait</span>}
      </a>
      {onDelete && <button class="btn icon ghost" aria-label="Retirer" onClick={onDelete}><Icon name="trash" size={16} /></button>}
    </div>
  );
}

function HeadlineSheet({ h, onClose, onPrepare }) {
  return (
    <Sheet onClose={onClose}>
      <div class="row" style={{ gap: 10, marginBottom: 8 }}>
        <span class={`hl-src lg ${h.source === 'BBC News' ? 'bbc' : 'gdn'}`}>{h.source === 'BBC News' ? 'BBC' : 'G'}</span>
        <div class="tiny faint grow">{[h.source, shortDate(h.published)].filter(Boolean).join(' · ')}</div>
      </div>
      <h2 class="hl-title">{h.title}</h2>
      <p class="hl-sum">{h.summary}</p>
      <div class="stack" style={{ gap: 10, marginTop: 14 }}>
        <a class="btn outline block" href={safeHref(h.url)} target="_blank" rel="noopener"><Icon name="external" size={16} /> Lire l’article sur le site</a>
        <button class="btn primary block" onClick={onPrepare}><Icon name="mic" size={17} /> Préparer une colle sur cet article</button>
      </div>
      <ol class="hl-steps tiny muted">
        <li>Ouvre l’article et copie son texte (appui long sur le premier paragraphe, étire la sélection jusqu’au dernier, puis « Copier »).</li>
        <li>Reviens ici, « Préparer une colle », puis « Coller le texte copié ». Epsilon garde au plus une page A4.</li>
      </ol>
    </Sheet>
  );
}

// lignes parasites d'un copier-coller depuis un site de presse
const JUNK = /^(advertisement|share|share this|save|copy link|photograph:|image source|image caption|getty images|related:|read more|most viewed|explore more on these topics|sign up|skip past newsletter|newsletter promotion|this article was amended|comments \(\d+\))/i;
const cleanParas = (text) => text.split(/\n\s*\n|\n/).map((p) => p.trim()).filter((p) => p && !JUNK.test(p) && !(p.split(/\s+/).length < 3 && !/[.!?:]$/.test(p)));

function PasteSheet({ onClose, initial = {} }) {
  const [title, setTitle] = useState(initial.title || '');
  const [source, setSource] = useState(initial.source || '');
  const [date, setDate] = useState(initial.date || dayKey());
  const [text, setText] = useState('');
  const [url, setUrl] = useState(initial.url || '');
  const [keepA4, setKeepA4] = useState(true);
  const paragraphs = cleanParas(text);
  const ex = a4Excerpt(paragraphs, A4_WORDS);
  const words = ex.fullWords;
  const long = words > A4_WORDS;
  const pasteClip = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t?.trim()) setText(t); else toast({ icon: '📋', title: 'Presse-papiers vide', text: 'Copie d’abord le texte de l’article.' });
    } catch { toast({ icon: '📋', title: 'Collage impossible', text: 'Appuie longuement dans la zone de texte, puis « Coller ».' }); }
  };
  const save = () => {
    const use = long && keepA4 ? ex : { paragraphs, words, cut: false };
    const a = analyse({ title, paragraphs });
    const art = saveMyArticle({
      title: title.trim() || paragraphs[0].slice(0, 80), source: source.trim() || 'Article', published: date,
      paragraphs: use.paragraphs, url: url.trim() || null, words: use.cut ? use.words : a.words, theme: a.themes[0] || null, themes: a.themes, authors: [],
      ...(use.cut ? { excerpt: true, fullWords: words } : {}),
    });
    onClose();
    location.hash = `#/colle/${encodeURIComponent(art.id)}`;
  };
  return (
    <Sheet onClose={onClose}>
      <h2>Coller un article</h2>
      <p class="small muted" style={{ marginTop: 4 }}>L’article reste sur ton téléphone. Copie le texte depuis le site du journal (ou le texte de ta colle) et colle-le ici.</p>
      <label class="field"><span>Titre</span><input value={title} onInput={(e) => setTitle(e.target.value)} placeholder="Ex. : Britain’s housing crisis is getting worse" /></label>
      <div class="row" style={{ gap: 10 }}>
        <label class="field grow"><span>Journal</span><input value={source} onInput={(e) => setSource(e.target.value)} placeholder="The Guardian" /></label>
        <label class="field"><span>Date</span><input type="date" value={date} onInput={(e) => setDate(e.target.value)} /></label>
      </div>
      <div class="field">
        <span class="row between" style={{ alignItems: 'center' }}>Texte de l’article <button type="button" class="btn small outline" onClick={pasteClip}><Icon name="copy" size={14} /> Coller</button></span>
        <textarea rows={8} value={text} onInput={(e) => setText(e.target.value)} placeholder="Colle le texte ici…" aria-label="Texte de l’article" />
      </div>
      {long && (
        <label class="a4-row">
          <input type="checkbox" checked={keepA4} onChange={(e) => setKeepA4(e.currentTarget.checked)} />
          <span class="small"><b>Garder une page A4</b> : le début de l’article, {ex.words} mots sur {words}<br /><span class="tiny faint">Comme un vrai texte de colle (environ {A4_WORDS} mots au plus)</span></span>
        </label>
      )}
      <label class="field"><span>Lien (facultatif)</span><input value={url} onInput={(e) => setUrl(e.target.value)} placeholder="https://…" /></label>
      <div class="row between" style={{ marginTop: 16, gap: 10 }}>
        <span class="tiny faint">{long && keepA4 ? `${ex.words} mots gardés` : `${words} mots`}</span>
        <div class="row" style={{ gap: 8 }}>
          <button class="btn outline" onClick={onClose}>Annuler</button>
          <button class="btn primary" disabled={words < 60} onClick={save}>Préparer la colle</button>
        </div>
      </div>
    </Sheet>
  );
}

export function MethodSheet({ onClose }) {
  const s = useStore();
  const sheet = colleSheet(s.kv.settings);
  const total = sheet.criteria.reduce((a, c) => a + c.max, 0);
  const setMax = (id, v) => updateSettings({ colleMax: { ...(s.kv.settings.colleMax || {}), [id]: Math.max(0, Math.min(10, v)) } });
  return (
    <Sheet onClose={onClose}>
      <h2>Méthode de la colle</h2>
      <h3 class="m-h">Préparation · {sheet.prepMin} min</h3>
      <ol class="m-list">{sheet.prep.map((p) => <li><b>{p.min} min</b> — {p.label}. <span class="muted">{p.tip}</span></li>)}</ol>
      <h3 class="m-h">Présentation · {sheet.talkMin} min</h3>
      <ol class="m-list">{sheet.talk.map((p) => <li><b>{p.label}</b> ({p.hint})</li>)}</ol>
      <p class="small muted">Puis l’<b>entretien</b> : sois souple et réactif aux perches tendues. Et au <b>débrief</b>, ne pars pas sans une trace des recommandations du colleur (note-les ou prends-les en photo).</p>
      <h3 class="m-h">Barème d’auto-évaluation</h3>
      <p class="tiny faint">Indicatif : adapte-le à la grille de ton colleur. Total actuel : <b>{total}</b> points (ramené sur 20).</p>
      <div class="list">
        {sheet.criteria.map((c) => (
          <div class="list-item">
            <div class="grow"><div class="small" style={{ fontWeight: 800 }}>{c.label}</div><div class="tiny faint">{c.tips[0]}</div></div>
            <div class="stepper">
              <button class="btn icon outline" onClick={() => setMax(c.id, c.max - 1)} aria-label="Moins">−</button>
              <b style={{ minWidth: 22, textAlign: 'center' }}>{c.max}</b>
              <button class="btn icon outline" onClick={() => setMax(c.id, c.max + 1)} aria-label="Plus">+</button>
            </div>
          </div>
        ))}
      </div>
      <div class="row" style={{ marginTop: 14, gap: 8 }}>
        <button class="btn ghost small" onClick={() => updateSettings({ colleMax: {} })}>Barème par défaut</button>
        <button class="btn primary grow" onClick={onClose}>Fermer</button>
      </div>
    </Sheet>
  );
}

export function WordEditor({ word = null, initial = {}, onClose }) {
  const [en, setEn] = useState(word?.en || initial.en || '');
  const [fr, setFr] = useState(word?.fr || initial.fr || '');
  const [example, setExample] = useState(word?.example || initial.example || '');
  const [theme, setTheme] = useState(word?.theme || initial.theme || '');
  const save = () => {
    if (word) updateVocab(word.id, { en: en.trim(), fr: fr.trim(), example: example.trim(), theme: theme || null });
    else {
      const n = addVocab([{ en, fr, example, theme: theme || null, source: initial.source }]);
      toast(n ? { icon: '🃏', title: 'Mot ajouté', text: `${en.trim()} — deux cartes créées` } : { icon: 'ℹ️', title: 'Déjà dans tes mots', text: en.trim() });
    }
    onClose();
  };
  const lookup = en.trim() && `https://www.wordreference.com/enfr/${encodeURIComponent(en.trim().replace(/^(to|a|an|the)\s+/i, ''))}`;
  return (
    <Sheet onClose={onClose}>
      <h2>{word ? 'Modifier le mot' : 'Nouveau mot'}</h2>
      <label class="field"><span>Anglais</span>
        <div class="row" style={{ gap: 6 }}><input class="grow" value={en} onInput={(e) => setEn(e.target.value)} placeholder="to tackle" autofocus={!word && !initial.en} /><SpeakBtn text={en} /></div>
      </label>
      <label class="field"><span>Français</span><input value={fr} onInput={(e) => setFr(e.target.value)} placeholder="s’attaquer à (un problème)" autofocus={!!initial.en && !initial.fr} /></label>
      {lookup && !fr && <a class="tiny" href={lookup} target="_blank" rel="noopener">Chercher « {en.trim()} » dans le dictionnaire WordReference ↗</a>}
      <label class="field"><span>Exemple (facultatif)</span><textarea rows={2} value={example} onInput={(e) => setExample(e.target.value)} placeholder="The government has pledged to tackle inequality." /></label>
      <label class="field"><span>Thème</span>
        <select value={theme} onChange={(e) => setTheme(e.target.value)}>
          <option value="">Sans thème</option>
          {THEMES.filter((t) => !t.mix).map((t) => <option value={t.id}>{t.emoji} {t.name}</option>)}
        </select>
      </label>
      <div class="row" style={{ marginTop: 16, gap: 8 }}>
        {word && <button class="btn outline danger" onClick={() => { if (confirm('Supprimer ce mot (et ses deux cartes) ?')) { deleteUserCard(word.id); onClose(); } }}><Icon name="trash" size={16} /></button>}
        <button class="btn outline grow" onClick={onClose}>Annuler</button>
        <button class="btn primary grow" disabled={!en.trim() || !fr.trim()} onClick={save}>Enregistrer</button>
      </div>
    </Sheet>
  );
}

function parseBatch(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.split(/\s*(?:\t|;|=| — | – | - |:)\s*/);
    return m.length >= 2 ? { en: m[0], fr: m[1], example: m.slice(2).join(' ') } : null;
  }).filter(Boolean);
}

export function BatchSheet({ onClose }) {
  const [text, setText] = useState('');
  const [theme, setTheme] = useState('');
  const items = parseBatch(text);
  return (
    <Sheet onClose={onClose}>
      <h2>Ajouter une liste</h2>
      <p class="small muted" style={{ marginTop: 4 }}>Un mot par ligne : <code>anglais ; français</code> (ou <code>=</code>, <code>-</code>, tabulation). Pratique pour recopier la liste de vocabulaire de ton prof.</p>
      <label class="field"><span>Liste</span><textarea rows={8} value={text} onInput={(e) => setText(e.target.value)} placeholder={'a breakthrough ; une avancée majeure\nto foster = favoriser, encourager\nwidespread - répandu'} /></label>
      <label class="field"><span>Thème</span>
        <select value={theme} onChange={(e) => setTheme(e.target.value)}>
          <option value="">Sans thème</option>
          {THEMES.filter((t) => !t.mix).map((t) => <option value={t.id}>{t.emoji} {t.name}</option>)}
        </select>
      </label>
      <div class="row between" style={{ marginTop: 16 }}>
        <span class="tiny faint">{items.length} mot{items.length > 1 ? 's' : ''} reconnu{items.length > 1 ? 's' : ''}</span>
        <button class="btn primary" disabled={!items.length} onClick={() => { const n = addVocab(items.map((i) => ({ ...i, theme: theme || null }))); toast({ icon: '🃏', title: `${n} mot${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}`, text: n < items.length ? `${items.length - n} déjà présent(s)` : 'Deux cartes par mot' }); onClose(); }}>Ajouter</button>
      </div>
    </Sheet>
  );
}

// ---------------- Suivi des colles (toutes matières) ----------------
export const colleSubject = (c) => c.subject || 'anglais';
const SUBJ_LABEL = { anglais: '🇬🇧 Anglais', francais: '📖 Français', maths: '📐 Maths', physique: '⚛️ Physique', chimie: '🧪 Chimie', si: '⚙️ SI', info: '💻 Info' };
export const subjLabel = (id, s) => SUBJ_LABEL[id] || s?.kv.subjects.find((x) => x.id === id)?.short || id;
const kindLabel = (c) => (c.kind === 'real' ? 'colle en classe' : c.kind === 'exam' ? 'épreuve chronométrée' : c.kind === 'demo' ? 'démo récitée' : 'entraînement');
const kindIcon = (c) => (c.kind === 'real' ? 'camera' : c.kind === 'exam' ? 'clock' : c.kind === 'demo' ? 'key' : 'mic');
const DEMO_RES = ['Pas sue', 'Hésitante', 'Sue'];

export function ColleHistory() {
  const s = useStore();
  const [open, setOpen] = useState(null);
  const [real, setReal] = useState(false);
  const [subj, setSubj] = useState(null);
  const everything = (s.kv.colles || []).filter((c) => !c.deleted);
  const drills = everything.filter((c) => c.kind === 'demo');
  const allColles = everything.filter((c) => c.kind !== 'demo').sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);
  const subjects = [...new Set(allColles.map(colleSubject))];
  const colles = subj ? allColles.filter((c) => colleSubject(c) === subj) : allColles;
  const scored = colles.filter((c) => c.score20 != null).slice().reverse();
  const avg = scored.length ? scored.reduce((a, c) => a + c.score20, 0) / scored.length : null;
  // moyenne par critère (entraînements)
  const sheet = colleSheet(s.kv.settings);
  const perCrit = (subj === 'francais' ? FR_SHEET.criteria : subj && subj !== 'anglais' ? [] : sheet.criteria).map((cr) => {
    const vals = colles.filter((c) => c.scores?.[cr.id] != null).map((c) => c.scores[cr.id] / (c.maxes?.[cr.id] || cr.max));
    return { ...cr, pct: vals.length ? Math.round((vals.reduce((a, v) => a + v, 0) / vals.length) * 100) : null };
  }).filter((c) => c.pct != null);
  const weakest = [...perCrit].sort((a, b) => a.pct - b.pct)[0];

  return (
    <div class="stack">
      <div class="stats">
        <div class="stat"><b>{colles.length}</b><span>colle{colles.length > 1 ? 's' : ''}</span></div>
        <div class="stat"><b>{avg != null ? avg.toFixed(1).replace('.', ',') : '—'}</b><span>moyenne /20</span></div>
        {(() => { const n = colles.filter((c) => c.kind === 'real').length; return <div class="stat"><b>{n}</b><span>{n > 1 ? 'colles en classe' : 'colle en classe'}</span></div>; })()}
        {(() => { const n = [...colles, ...drills.filter((c) => !subj || colleSubject(c) === subj)].filter((c) => c.demo?.result != null).length; return n ? <div class="stat"><b>{n}</b><span>démo{n > 1 ? 's' : ''} récitée{n > 1 ? 's' : ''}</span></div> : null; })()}
      </div>
      {subjects.length > 1 && (
        <div class="tabs">
          <button class={`tab ${!subj ? 'on' : ''}`} onClick={() => setSubj(null)}>Toutes</button>
          {subjects.map((x) => <button class={`tab ${subj === x ? 'on' : ''}`} onClick={() => setSubj(x)}>{subjLabel(x, s)}</button>)}
        </div>
      )}
      <button class="btn outline" onClick={() => setReal(true)}><Icon name="camera" size={17} /> Noter une colle passée en classe</button>
      {scored.length >= 2 && (
        <div class="card">
          <h3>Évolution de la note</h3>
          <LineChart data={scored.map((c) => ({ value: c.score20 * 5, short: shortDate(c.date), tip: `${c.score20}/20 · ${c.title?.slice(0, 40)}` }))} height={150} />
          <DataTable head={['Date', 'Colle', 'Note /20']} rows={scored.map((c) => [c.date, c.title, c.score20])} />
        </div>
      )}
      {perCrit.length > 0 && (
        <div class="card">
          <h3>Par critère</h3>
          <div class="list" style={{ marginTop: 4 }}>
            {perCrit.map((c) => (
              <div class="list-item">
                <span class="grow small">{c.label}</span>
                <span class="meter-sm"><i style={{ width: `${c.pct}%` }} /></span>
                <b class="small" style={{ minWidth: 42, textAlign: 'right' }}>{c.pct} %</b>
              </div>
            ))}
          </div>
          {weakest && weakest.pct < 70 && <p class="small" style={{ marginTop: 10 }}>À travailler en priorité : <b>{weakest.label}</b>. <span class="muted">{weakest.tips[0]}</span></p>}
        </div>
      )}
      <div>
        <div class="section-title"><h2>Historique</h2></div>
        {colles.length ? (
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">
              {colles.map((c) => (
                <button class="list-item as-btn" onClick={() => setOpen(c)}>
                  <span class="card-mini"><Icon name={kindIcon(c)} size={15} /></span>
                  <div class="grow" style={{ minWidth: 0 }}>
                    <div class="small art-title">{c.title || 'Colle'}</div>
                    <div class="tiny faint">{subjLabel(colleSubject(c), s)} · {prettyDay(c.date, s.today)} · {kindLabel(c)}{c.demo?.result != null ? ` · démo ${DEMO_RES[c.demo.result].toLowerCase()}` : ''}{c.problem ? ' · ' + c.problem.slice(0, 50) : ''}{c.audio ? ' · 🎧' : ''}</div>
                  </div>
                  {c.score20 != null && <span class={`chip ${c.score20 >= 14 ? 'mastered' : c.score20 >= 10 ? 'learning' : 'due'}`}>{String(c.score20).replace('.', ',')}/20</span>}
                </button>
              ))}
            </div>
          </div>
        ) : <div class="card tint small muted">Aucune colle pour l’instant. Lance une simulation (maths, physique, anglais ou français), ou note ici tes colles passées en classe avec les recommandations du colleur.</div>}
      </div>
      {open && <ColleSheet colle={open} onClose={() => setOpen(null)} />}
      {real && <RealColleSheet onClose={() => setReal(false)} />}
    </div>
  );
}

function usePhoto(id) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let u = null;
    db.get('blobs', `photo:${id}`).then((b) => { if (b) { u = URL.createObjectURL(b instanceof Blob ? b : new Blob([b], { type: 'image/jpeg' })); setUrl(u); } });
    return () => u && URL.revokeObjectURL(u);
  }, [id]);
  return url;
}

function useAudio(id, on) {
  const [a, setA] = useState(null);
  useEffect(() => {
    let u = null;
    if (on) loadColleAudio(id).then((b) => { if (b) { u = URL.createObjectURL(b); setA({ url: u, type: b.type }); } });
    return () => u && URL.revokeObjectURL(u);
  }, [id, on]);
  return a;
}

function ColleSheet({ colle, onClose }) {
  const s = useStore();
  const photo = usePhoto(colle.id);
  const audio = useAudio(colle.id, colle.audio);
  const sheet = colleSheet(s.kv.settings);
  return (
    <Sheet onClose={onClose}>
      <div class="eyebrow">{subjLabel(colleSubject(colle), s)} · {kindLabel(colle)} · {prettyDay(colle.date, s.today)}</div>
      <h2 style={{ marginTop: 4 }}>{colle.title}</h2>
      {colle.score20 != null && <div class="big-score">{String(colle.score20).replace('.', ',')}<span>/20</span></div>}
      {colle.problem && <p class="small"><b>{colleSubject(colle) === 'anglais' ? 'Problématique' : 'Sujet'} :</b> {colle.problem}</p>}
      {colle.demo && <div class="small" style={{ margin: '8px 0' }}><b>Question de cours</b> {colle.demo.result != null && <span class={`chip ${['due', 'learning', 'mastered'][colle.demo.result]}`}>{DEMO_RES[colle.demo.result]}</span>}<MathText text={colle.demo.title} class="demo-title" /></div>}
      {colle.card && <p class="small"><b>Question de cours :</b> {colle.card.title} {colle.card.result != null && <span class={`chip ${['due', 'learning', 'mastered'][colle.card.result]}`}>{DEMO_RES[colle.card.result]}</span>}</p>}
      {colle.exercises?.length > 0 && (
        <div class="list">
          {colle.exercises.map((e) => <div class="list-item"><span class="grow small">{e.bank && /\$/.test(e.label) ? <MathText text={e.label} /> : e.label}</span>{e.rating != null && <b class="small">{['Pas trouvé', 'Avec aide', 'Réussi', 'Facile'][e.rating]}</b>}</div>)}
        </div>
      )}
      {colle.durations?.total != null && <p class="small muted">Durée : {fmt(colle.durations.total)}</p>}
      {colle.durations?.prep != null && <p class="small muted">Préparation {fmt(colle.durations.prep)} · présentation {fmt(colle.durations.talk)}{colle.durations.parts ? ` (${colle.durations.parts.map((p, i) => `${(colle.frId ? ['Analyse', 'Développement', 'Entretien'][i] : sheet.talk[i]?.label.split(' ')[0]) || ''} ${fmt(p)}`).join(', ')})` : ''}</p>}
      {colle.scores && ['anglais', 'francais'].includes(colleSubject(colle)) && (
        <div class="list">
          {(colleSubject(colle) === 'francais' ? FR_SHEET : sheet).criteria.filter((c) => colle.scores[c.id] != null).map((c) => (
            <div class="list-item"><span class="grow small">{c.label}</span><b class="small">{colle.scores[c.id]}/{colle.maxes?.[c.id] ?? c.max}</b></div>
          ))}
        </div>
      )}
      {colle.advice && <div class="card tint" style={{ marginTop: 12 }}><div class="eyebrow">Recommandations du colleur</div><p class="small" style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>{colle.advice}</p></div>}
      {colle.notes && <div class="card tint" style={{ marginTop: 12 }}><div class="eyebrow">Mes notes</div><p class="small" style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>{colle.notes}</p></div>}
      {photo && <img src={photo} alt="Notes du colleur" style={{ width: '100%', borderRadius: 14, marginTop: 12 }} />}
      {audio && (
        <div class="card tint" style={{ marginTop: 12 }}>
          <div class="row between"><div class="eyebrow">🎧 Mon enregistrement</div>
            <span class="row" style={{ gap: 2 }}>
              <a class="btn ghost small" href={safeHref(audio.url)} download={`colle-${colle.date}.${(audio.type || '').includes('mp4') ? 'm4a' : 'webm'}`} aria-label="Télécharger"><Icon name="download" size={15} /></a>
              <button class="btn ghost small" onClick={() => { if (confirm('Supprimer l’enregistrement ?')) { deleteColleAudio(colle.id); onClose(); } }} aria-label="Supprimer l’enregistrement"><Icon name="trash" size={15} /></button>
            </span>
          </div>
          <audio controls src={audio.url} style={{ width: '100%', marginTop: 6 }} />
        </div>
      )}
      <div class="row" style={{ marginTop: 16, gap: 8 }}>
        <button class="btn outline danger" onClick={() => { if (confirm('Supprimer cette colle ?')) { deleteColle(colle.id); db.del('blobs', `photo:${colle.id}`); onClose(); } }}><Icon name="trash" size={16} /></button>
        {colle.articleId && <a class="btn outline grow" href={`#/colle/${encodeURIComponent(colle.articleId)}`}>Revoir l’article</a>}
        {colle.frId && <a class="btn outline grow" href={`#/fr/${encodeURIComponent(colle.frId)}`}>Revoir le texte</a>}
        <button class="btn primary grow" onClick={onClose}>Fermer</button>
      </div>
    </Sheet>
  );
}

export const fmt = (sec) => { if (sec == null) return '—'; const m = Math.floor(sec / 60), x = Math.round(sec % 60); return `${m}:${String(x).padStart(2, '0')}`; };

async function shrinkPhoto(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.75));
}

function RealColleSheet({ onClose }) {
  const s = useStore();
  const [subject, setSubject] = useState('anglais');
  const [date, setDate] = useState(dayKey());
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [advice, setAdvice] = useState('');
  const [problem, setProblem] = useState('');
  const [photo, setPhoto] = useState(null);
  const save = async () => {
    const n = parseFloat(note.replace(',', '.'));
    const c = saveColle({ kind: 'real', subject, date, title: title.trim() || `Colle de ${subjLabel(subject, s).replace(/^\S+\s/, '').toLowerCase()}`, score20: isNaN(n) ? null : Math.max(0, Math.min(20, n)), advice: advice.trim(), problem: problem.trim() });
    if (photo) await db.put('blobs', await shrinkPhoto(photo), `photo:${c.id}`);
    toast({ icon: '📝', title: 'Colle enregistrée', text: 'Relis les recommandations avant la prochaine !' });
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <h2>Colle passée en classe</h2>
      <p class="small muted" style={{ marginTop: 4 }}>Le débrief compte : garde une trace de l’appréciation et des recommandations du colleur.</p>
      <label class="field"><span>Matière</span>
        <select value={subject} onChange={(e) => setSubject(e.target.value)}>
          {[...new Set(['anglais', 'francais', 'maths', 'physique', ...s.kv.subjects.map((x) => x.id)])].map((id) => <option value={id}>{subjLabel(id, s)}</option>)}
        </select>
      </label>
      <div class="row" style={{ gap: 10 }}>
        <label class="field"><span>Date</span><input type="date" value={date} onInput={(e) => setDate(e.target.value)} /></label>
        <label class="field" style={{ maxWidth: 110 }}><span>Note /20</span><input inputMode="decimal" value={note} onInput={(e) => setNote(e.target.value)} placeholder="14" /></label>
      </div>
      <label class="field"><span>{subject === 'anglais' ? 'Article' : 'Titre'}</span><input value={title} onInput={(e) => setTitle(e.target.value)} placeholder={subject === 'anglais' ? 'Titre ou sujet de l’article' : 'Ex. : Colle 9, ensembles et applications'} /></label>
      <label class="field"><span>{subject === 'anglais' ? 'Ma problématique' : 'Question de cours / exercice'}</span><input value={problem} onInput={(e) => setProblem(e.target.value)} /></label>
      <label class="field"><span>Recommandations du colleur</span><textarea rows={4} value={advice} onInput={(e) => setAdvice(e.target.value)} placeholder="Ex. : compte rendu trop linéaire, attention au present perfect…" /></label>
      <label class="field"><span>Photo des notes du colleur (reste sur ton téléphone)</span><input type="file" accept="image/*" capture="environment" onChange={(e) => setPhoto(e.target.files[0] || null)} /></label>
      <div class="row" style={{ marginTop: 16, gap: 8 }}>
        <button class="btn outline grow" onClick={onClose}>Annuler</button>
        <button class="btn primary grow" onClick={save}>Enregistrer</button>
      </div>
    </Sheet>
  );
}
