// Onglet « Anglais » : colles (articles d'actualité), vocabulaire, historique.
import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  useStore, addVocab, vocabWords, normWord, updateVocab, deleteUserCard, deckStats,
  saveMyArticle, deleteMyArticle, deleteColle, saveColle, updateSettings, toast,
} from '../lib/store.js';
import { THEMES, THEME_BY_ID } from '../data/vocab.js';
import { DEFAULT_SHEET } from '../data/colle.js';
import { analyse } from '../lib/textkit.js';
import { speak, canSpeak } from '../lib/speech.js';
import { db } from '../lib/db.js';
import { dayKey, prettyDay } from '../lib/dates.js';
import { Icon } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { LineChart, DataTable } from '../components/Charts.jsx';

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

// ---------------- Hub ----------------
export function English({ query }) {
  const tab = query.get('tab') || 'colle';
  const go = (t) => { location.hash = `#/english?tab=${t}`; };
  return (
    <div>
      <div class="page-head">
        <div>
          <div class="eyebrow">Anglais</div>
          <h1>{tab === 'vocab' ? 'Vocabulaire' : tab === 'history' ? 'Mes colles' : 'Colles'}</h1>
        </div>
      </div>
      <div class="subtabs">
        <button class={tab === 'colle' ? 'on' : ''} onClick={() => go('colle')}><Icon name="globe" size={16} /> Colles</button>
        <button class={tab === 'vocab' ? 'on' : ''} onClick={() => go('vocab')}><Icon name="cards" size={16} /> Vocabulaire</button>
        <button class={tab === 'history' ? 'on' : ''} onClick={() => go('history')}><Icon name="history" size={16} /> Suivi</button>
      </div>
      {tab === 'vocab' ? <Vocab /> : tab === 'history' ? <History /> : <ColleHub />}
    </div>
  );
}

// ---------------- Colles : choix d'un article ----------------
function ColleHub() {
  const s = useStore();
  const [theme, setTheme] = useState(null);
  const [paste, setPaste] = useState(false);
  const [method, setMethod] = useState(false);
  const articles = s.news?.articles || [];
  const mine = s.kv.myArticles || [];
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
          <button class="btn outline" onClick={() => setPaste(true)}><Icon name="plus" size={17} /> Coller un article</button>
          <button class="btn ghost" onClick={() => setMethod(true)}><Icon name="bulb" size={17} /> Méthode & barème</button>
        </div>
      </div>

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
          Articles de <b>The Conversation</b> (universitaires écrivant pour le grand public), reproduits sans modification sous licence Creative Commons BY-ND 4.0, avec un lien vers l’original. Tu peux aussi coller un article du Guardian, de la BBC, du New York Times…
        </p>
      </div>
      {paste && <PasteSheet onClose={() => setPaste(false)} />}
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
          <div class="tiny faint">{[a.source, a.edition && a.source === 'The Conversation' ? a.edition.toUpperCase() : null, shortDate(a.published || a.addedAt), words ? `${words} mots · ${Math.max(1, Math.round(words / 200))} min` : null].filter(Boolean).join(' · ')}</div>
        </div>
        {done && <span class="chip done">✓ fait</span>}
      </a>
      {onDelete && <button class="btn icon ghost" aria-label="Retirer" onClick={onDelete}><Icon name="trash" size={16} /></button>}
    </div>
  );
}

function PasteSheet({ onClose }) {
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('');
  const [date, setDate] = useState(dayKey());
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const paragraphs = text.split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);
  const words = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
  const save = () => {
    const a = analyse({ title, paragraphs });
    const art = saveMyArticle({ title: title.trim() || paragraphs[0].slice(0, 80), source: source.trim() || 'Article', published: date, paragraphs, url: url.trim() || null, words: a.words, theme: a.themes[0] || null, themes: a.themes, authors: [] });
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
      <label class="field"><span>Texte de l’article</span><textarea rows={8} value={text} onInput={(e) => setText(e.target.value)} placeholder="Colle le texte ici…" /></label>
      <label class="field"><span>Lien (facultatif)</span><input value={url} onInput={(e) => setUrl(e.target.value)} placeholder="https://…" /></label>
      <div class="row between" style={{ marginTop: 16, gap: 10 }}>
        <span class="tiny faint">{words} mots</span>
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

// ---------------- Vocabulaire ----------------
function Vocab() {
  const s = useStore();
  const words = vocabWords();
  const known = new Set(words.map((w) => normWord(w.en)));
  const [theme, setTheme] = useState(null);
  const [add, setAdd] = useState(null);
  const [batch, setBatch] = useState(false);
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null);
  const c = s.kv.subjects.some((x) => x.id === 'anglais') ? deckStats('anglais') : null;
  const th = theme && THEME_BY_ID[theme];
  const todo = th ? th.words.filter(([en]) => !known.has(normWord(en))) : [];
  const list = words.filter((w) => !q || (w.en + ' ' + w.fr).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.createdAt - a.createdAt);

  const addTheme = (items) => {
    const n = addVocab(items.map(([en, fr]) => ({ en, fr, theme })));
    toast({ icon: '🃏', title: `${n} mot${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}`, text: 'Chaque mot donne deux cartes : 🇬🇧 → 🇫🇷 et 🇫🇷 → 🇬🇧.' });
  };

  return (
    <div class="stack">
      <div class="card">
        <div class="row between wrap" style={{ gap: 10 }}>
          <div>
            <h3>{words.length} mot{words.length > 1 ? 's' : ''}</h3>
            <div class="small muted">{words.length * 2} cartes, dans les deux sens{c ? ` · ${c.mastered} sues` : ''}</div>
          </div>
          {c && c.todo > 0 ? (
            <a class="btn primary" href="#/review/anglais"><Icon name="play" size={15} fill stroke={0} /> Réviser · {c.todo}</a>
          ) : c && c.total > 0 ? <span class="small muted">✓ À jour</span> : null}
        </div>
        <div class="row wrap" style={{ gap: 8, marginTop: 12 }}>
          <button class="btn small outline" onClick={() => setAdd({})}><Icon name="plus" size={15} /> Ajouter un mot</button>
          <button class="btn small ghost" onClick={() => setBatch(true)}><Icon name="doc" size={15} /> Ajouter une liste</button>
          {c && c.total > 0 && <a class="btn small ghost" href="#/deck/anglais">Voir le paquet</a>}
        </div>
        <p class="tiny faint" style={{ marginTop: 10 }}>Le sens 🇫🇷 → 🇬🇧 (le plus difficile) arrive le lendemain de ta première rencontre avec le mot. Nouvelles cartes par jour : réglable dans Réglages.</p>
      </div>

      <div>
        <div class="section-title"><h2>Suggestions niveau prépa</h2></div>
        <div class="theme-grid">
          {THEMES.map((t) => {
            const left = t.words.filter(([en]) => !known.has(normWord(en))).length;
            return (
              <button class={`theme-tile ${theme === t.id ? 'on' : ''}`} onClick={() => setTheme(theme === t.id ? null : t.id)}>
                <span class="te">{t.emoji}</span>
                <span class="tn">{t.name}</span>
                <span class="tiny faint">{left ? `${left} à découvrir` : '✓ tout ajouté'}</span>
              </button>
            );
          })}
        </div>
        {th && (
          <div class="card" style={{ marginTop: 12 }}>
            <div class="row between wrap" style={{ gap: 8 }}>
              <h3>{th.emoji} {th.name}</h3>
              {todo.length > 0 && (
                <div class="row" style={{ gap: 6 }}>
                  {todo.length > 10 && <button class="btn small outline" onClick={() => addTheme(todo.slice(0, 10))}>+ 10 mots</button>}
                  <button class="btn small primary" onClick={() => addTheme(todo)}>Tout ajouter ({todo.length})</button>
                </div>
              )}
            </div>
            <div class="list" style={{ marginTop: 6 }}>
              {th.words.map(([en, fr]) => {
                const has = known.has(normWord(en));
                return (
                  <div class="list-item word-row">
                    <SpeakBtn text={en} />
                    <div class="grow"><div class="w-en">{en}</div><div class="small muted">{fr}</div></div>
                    {has ? <span class="chip done">✓</span> : <button class="btn icon outline" aria-label={`Ajouter ${en}`} onClick={() => addTheme([[en, fr]])}><Icon name="plus" size={16} /></button>}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <p class="tiny faint" style={{ marginTop: 8 }}>Ouvre un article dans l’onglet Colles : ses mots utiles sont surlignés et s’ajoutent d’un geste.</p>
      </div>

      {words.length > 0 && (
        <div>
          <div class="section-title"><h2>Mes mots</h2><span class="tiny faint">{list.length}</span></div>
          <input class="search" type="search" placeholder="Chercher un mot…" value={q} onInput={(e) => setQ(e.target.value)} />
          <div class="card" style={{ padding: '4px 14px', marginTop: 10 }}>
            <div class="list">
              {list.slice(0, 200).map((w) => (
                <div class="list-item word-row">
                  <SpeakBtn text={w.en} />
                  <button class="grow as-text" onClick={() => setEdit(w)}>
                    <div class="w-en">{w.en}</div>
                    <div class="small muted">{w.fr}</div>
                    {w.example && <div class="tiny faint" style={{ fontStyle: 'italic' }}>{w.example}</div>}
                  </button>
                  <WordStatus id={w.id} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {add && <WordEditor initial={add} onClose={() => setAdd(null)} />}
      {edit && <WordEditor word={edit} onClose={() => setEdit(null)} />}
      {batch && <BatchSheet onClose={() => setBatch(false)} />}
    </div>
  );
}

function WordStatus({ id }) {
  const s = useStore();
  const a = s.cardSrs.get(`${id}:ef`), b = s.cardSrs.get(`${id}:fe`);
  const dot = (st) => <i class={`dot ${!st ? 'n' : st.interval >= 21 ? 'm' : st.due <= s.today ? 'd' : 'l'}`} />;
  return <span class="wstat" title="🇬🇧→🇫🇷 · 🇫🇷→🇬🇧">{dot(a)}{dot(b)}</span>;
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
          {THEMES.map((t) => <option value={t.id}>{t.emoji} {t.name}</option>)}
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

function BatchSheet({ onClose }) {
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
          {THEMES.map((t) => <option value={t.id}>{t.emoji} {t.name}</option>)}
        </select>
      </label>
      <div class="row between" style={{ marginTop: 16 }}>
        <span class="tiny faint">{items.length} mot{items.length > 1 ? 's' : ''} reconnu{items.length > 1 ? 's' : ''}</span>
        <button class="btn primary" disabled={!items.length} onClick={() => { const n = addVocab(items.map((i) => ({ ...i, theme: theme || null }))); toast({ icon: '🃏', title: `${n} mot${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}`, text: n < items.length ? `${items.length - n} déjà présent(s)` : 'Deux cartes par mot' }); onClose(); }}>Ajouter</button>
      </div>
    </Sheet>
  );
}

// ---------------- Suivi des colles ----------------
function History() {
  const s = useStore();
  const [open, setOpen] = useState(null);
  const [real, setReal] = useState(false);
  const colles = (s.kv.colles || []).filter((c) => !c.deleted).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);
  const scored = colles.filter((c) => c.score20 != null).slice().reverse();
  const avg = scored.length ? scored.reduce((a, c) => a + c.score20, 0) / scored.length : null;
  // moyenne par critère (entraînements)
  const sheet = colleSheet(s.kv.settings);
  const perCrit = sheet.criteria.map((cr) => {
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
        <div class="stat"><b>{vocabWords().length}</b><span>mots appris</span></div>
      </div>
      <button class="btn outline" onClick={() => setReal(true)}><Icon name="camera" size={17} /> Noter une colle passée en classe</button>
      {scored.length >= 2 && (
        <div class="card">
          <h3>Évolution de la note</h3>
          <LineChart data={scored.map((c) => ({ value: c.score20 * 5, short: shortDate(c.date), tip: `${c.score20}/20 · ${c.title?.slice(0, 40)}` }))} height={150} />
          <DataTable head={['Date', 'Article', 'Note /20']} rows={scored.map((c) => [c.date, c.title, c.score20])} />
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
                  <span class="card-mini"><Icon name={c.kind === 'real' ? 'camera' : 'mic'} size={15} /></span>
                  <div class="grow" style={{ minWidth: 0 }}>
                    <div class="small art-title">{c.title || 'Colle'}</div>
                    <div class="tiny faint">{prettyDay(c.date, s.today)} · {c.kind === 'real' ? 'colle en classe' : 'entraînement'}{c.problem ? ' · ' + c.problem.slice(0, 50) : ''}</div>
                  </div>
                  {c.score20 != null && <span class={`chip ${c.score20 >= 14 ? 'mastered' : c.score20 >= 10 ? 'learning' : 'due'}`}>{String(c.score20).replace('.', ',')}/20</span>}
                </button>
              ))}
            </div>
          </div>
        ) : <div class="card tint small muted">Aucune colle pour l’instant. Lance une simulation depuis l’onglet Colles, ou note ici tes colles passées en classe avec les recommandations du colleur.</div>}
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

function ColleSheet({ colle, onClose }) {
  const s = useStore();
  const photo = usePhoto(colle.id);
  const sheet = colleSheet(s.kv.settings);
  return (
    <Sheet onClose={onClose}>
      <div class="eyebrow">{colle.kind === 'real' ? 'Colle en classe' : 'Entraînement'} · {prettyDay(colle.date, s.today)}</div>
      <h2 style={{ marginTop: 4 }}>{colle.title}</h2>
      {colle.score20 != null && <div class="big-score">{String(colle.score20).replace('.', ',')}<span>/20</span></div>}
      {colle.problem && <p class="small"><b>Problématique :</b> {colle.problem}</p>}
      {colle.durations && <p class="small muted">Préparation {fmt(colle.durations.prep)} · présentation {fmt(colle.durations.talk)}{colle.durations.parts ? ` (${colle.durations.parts.map((p, i) => `${sheet.talk[i]?.label.split(' ')[0]} ${fmt(p)}`).join(', ')})` : ''}</p>}
      {colle.scores && (
        <div class="list">
          {sheet.criteria.filter((c) => colle.scores[c.id] != null).map((c) => (
            <div class="list-item"><span class="grow small">{c.label}</span><b class="small">{colle.scores[c.id]}/{colle.maxes?.[c.id] ?? c.max}</b></div>
          ))}
        </div>
      )}
      {colle.advice && <div class="card tint" style={{ marginTop: 12 }}><div class="eyebrow">Recommandations du colleur</div><p class="small" style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>{colle.advice}</p></div>}
      {colle.notes && <div class="card tint" style={{ marginTop: 12 }}><div class="eyebrow">Mes notes</div><p class="small" style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>{colle.notes}</p></div>}
      {photo && <img src={photo} alt="Notes du colleur" style={{ width: '100%', borderRadius: 14, marginTop: 12 }} />}
      <div class="row" style={{ marginTop: 16, gap: 8 }}>
        <button class="btn outline danger" onClick={() => { if (confirm('Supprimer cette colle ?')) { deleteColle(colle.id); db.del('blobs', `photo:${colle.id}`); onClose(); } }}><Icon name="trash" size={16} /></button>
        {colle.articleId && <a class="btn outline grow" href={`#/colle/${encodeURIComponent(colle.articleId)}`}>Revoir l’article</a>}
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
  const [date, setDate] = useState(dayKey());
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [advice, setAdvice] = useState('');
  const [problem, setProblem] = useState('');
  const [photo, setPhoto] = useState(null);
  const save = async () => {
    const n = parseFloat(note.replace(',', '.'));
    const c = saveColle({ kind: 'real', date, title: title.trim() || 'Colle d’anglais', score20: isNaN(n) ? null : Math.max(0, Math.min(20, n)), advice: advice.trim(), problem: problem.trim() });
    if (photo) await db.put('blobs', await shrinkPhoto(photo), `photo:${c.id}`);
    toast({ icon: '📝', title: 'Colle enregistrée', text: 'Relis les recommandations avant la prochaine !' });
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <h2>Colle passée en classe</h2>
      <p class="small muted" style={{ marginTop: 4 }}>Le débrief compte : garde une trace de l’appréciation et des recommandations du colleur.</p>
      <div class="row" style={{ gap: 10 }}>
        <label class="field"><span>Date</span><input type="date" value={date} onInput={(e) => setDate(e.target.value)} /></label>
        <label class="field" style={{ maxWidth: 110 }}><span>Note /20</span><input inputMode="decimal" value={note} onInput={(e) => setNote(e.target.value)} placeholder="14" /></label>
      </div>
      <label class="field"><span>Article</span><input value={title} onInput={(e) => setTitle(e.target.value)} placeholder="Titre ou sujet de l’article" /></label>
      <label class="field"><span>Ma problématique</span><input value={problem} onInput={(e) => setProblem(e.target.value)} /></label>
      <label class="field"><span>Recommandations du colleur</span><textarea rows={4} value={advice} onInput={(e) => setAdvice(e.target.value)} placeholder="Ex. : compte rendu trop linéaire, attention au present perfect…" /></label>
      <label class="field"><span>Photo des notes du colleur (reste sur ton téléphone)</span><input type="file" accept="image/*" capture="environment" onChange={(e) => setPhoto(e.target.files[0] || null)} /></label>
      <div class="row" style={{ marginTop: 16, gap: 8 }}>
        <button class="btn outline grow" onClick={onClose}>Annuler</button>
        <button class="btn primary grow" onClick={save}>Enregistrer</button>
      </div>
    </Sheet>
  );
}
