// Paquet « Anglais » de l'onglet Cartes : vocabulaire (listes + mots perso) ou grammaire.
import { useState } from 'preact/hooks';
import {
  useStore, deckStats, deckCards, vocabWords, normWord, addVocab, setVocabList, setGrammarChapter,
  hideBuiltinWord, builtinWordId, toast, updateSettings,
} from '../lib/store.js';
import { THEMES, THEME_BY_ID, GROUPS, MIXES } from '../data/vocab.js';
import { GRAMMAR } from '../data/grammar.js';
import { cardLevel, cardStatus } from '../lib/srs.js';
import { Tiles } from '../components/Columns.jsx';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { SegBar } from '../components/Charts.jsx';
import { BatchSheet } from './English.jsx';
import { SpeakBtn, WordEditor } from '../components/WordEditor.jsx';
import { plural } from '../lib/recap.js';
import { FreeCards } from '../components/FreeCards.jsx';

function Progress({ c }) {
  return <SegBar total={c.total} parts={[{ value: c.known, color: 'var(--st-mastered)', label: 'sues' }, { value: c.total - c.new - c.known, color: 'var(--st-learning)', label: 'en cours' }]} />;
}

/** Avancement d'une liste (même inactive) : mots sus / total. */
function listProgress(s, theme) {
  let seen = 0, mastered = 0;
  for (const [en] of theme.words) {
    const id = builtinWordId(en);
    const l = [s.cardSrs.get(`${id}:ef`), s.cardSrs.get(`${id}:fe`)].filter(Boolean); // su : juste dans tous les sens déjà vus
    if (l.length) { seen++; if (l.every((st) => cardLevel(st) === 'mastered')) mastered++; }
  }
  return { seen, mastered, total: theme.words.length };
}

export function EnglishDeck({ query }) {
  const s = useStore();
  const tab = query.get('tab') === 'grammar' ? 'grammar' : 'vocab';
  const go = (t) => { location.hash = `#/deck/anglais?tab=${t}`; };
  const v = deckStats('anglais', null, { sub: 'vocab' });
  const g = deckStats('anglais', null, { sub: 'grammar' });
  return (
    <div>
      <Back href="#/outils?s=anglais">Outils d’anglais</Back>
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">Paquet</div>
          <h1>Anglais</h1>
        </div>
      </div>
      <div class="choice-row">
        <button class={`choice ${tab === 'vocab' ? 'on' : ''}`} onClick={() => go('vocab')}>
          <span class="choice-e"><Glyph e="🗂️" /></span><b>Vocabulaire</b>
          <span class="tiny">{v.todo ? `${v.todo} à revoir` : `${wordCount()} mots`}</span>
        </button>
        <button class={`choice ${tab === 'grammar' ? 'on' : ''}`} onClick={() => go('grammar')}>
          <span class="choice-e"><Glyph e="✍️" /></span><b>Grammaire</b>
          <span class="tiny">{g.todo ? `${g.todo} à revoir` : `${g.total} cartes`}</span>
        </button>
      </div>
      {tab === 'grammar' ? <Grammar c={g} /> : <Vocab c={v} />}
    </div>
  );
}

/** Nombre de mots (et non de cartes) en révision. */
function wordCount() {
  return new Set(deckCards('anglais', null, { sub: 'vocab' }).map((c) => c.wordId)).size;
}

// ---------------- Vocabulaire ----------------
function Vocab({ c }) {
  const s = useStore();
  const active = s.kv.settings.vocabLists || {};
  const mine = vocabWords();
  const [open, setOpen] = useState(null);
  const [add, setAdd] = useState(false);
  const [batch, setBatch] = useState(false);
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null);
  const actives = THEMES.filter((t) => active[t.id]);
  const total = THEMES.reduce((a, t) => a + t.words.length, 0);
  const list = mine.filter((w) => !q || (w.en + ' ' + w.fr).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div class="stack">
      <div class="card">
        <div class="row between wrap" style={{ gap: 10 }}>
          <div>
            <h3>{wordCount()} mots en révision</h3>
            <div class="small muted">{actives.length} liste{actives.length > 1 ? 's' : ''} · {mine.length} mot{mine.length > 1 ? 's' : ''} perso · {plural(c.known, 'carte sue', 'cartes sues')}</div>
          </div>
          {c.todo > 0 ? <a class="btn primary" href="#/review/anglais?sub=vocab"><Icon name="play" size={15} fill stroke={0} /> Réviser · {c.todo}</a>
            : c.total > 0 ? <span class="small muted">✓ Recommandées du jour faites</span> : null}
        </div>
        {c.total > 0 && <div style={{ marginTop: 12 }}><Progress c={c} /></div>}
        <FreeCards subjectId="anglais" sub="vocab" />
        <div class="dir-pick" role="group" aria-label="Sens de révision">
          <span class="tiny faint">Sens</span>
          {[['both', 'EN ⇄ FR', 'Les deux'], ['ef', 'EN → FR', 'Version'], ['fe', 'FR → EN', 'Thème']].map(([k, f, l]) => (
            <button class={`dir-btn ${(s.kv.settings.vocabDir || 'both') === k ? 'on' : ''}`} onClick={() => updateSettings({ vocabDir: k })} title={l} aria-pressed={(s.kv.settings.vocabDir || 'both') === k}><b>{f}</b><span>{l}</span></button>
          ))}
        </div>
        <p class="tiny faint" style={{ marginTop: 8 }}>{(s.kv.settings.vocabDir || 'both') === 'both'
          ? 'Chaque mot se révise dans les deux sens : EN → FR, puis FR → EN quelques cartes plus loin, chacun à son rythme.'
          : s.kv.settings.vocabDir === 'fe' ? 'Tu révises seulement du français vers l’anglais (tu écris le mot anglais).' : 'Tu révises seulement de l’anglais vers le français.'} {s.kv.settings.newCardsPerDay ?? 10} nouvelles cartes recommandées par jour (réglable).</p>
      </div>

      {!actives.length && (
        <div class="card tint small"><b>Pour commencer :</b> choisis une ou plusieurs listes ci-dessous (par exemple « Mots de liaison » et un thème d’actualité). Leurs mots arriveront petit à petit dans tes révisions.</div>
      )}
      {actives.length > 0 && (
        <div>
          <div class="section-title"><h2>Mes listes</h2></div>
          <div class="card" style={{ padding: '4px 14px' }}>
            <div class="list">
              {actives.map((t) => {
                const p = listProgress(s, t);
                const st = deckStats('anglais', null, { sub: 'vocab', list: t.id });
                return (
                  <div class="list-item">
                    <button class="grow as-text row" style={{ gap: 12 }} onClick={() => setOpen(t.id)}>
                      <span class="art-emoji">{t.emoji}</span>
                      <div class="grow" style={{ minWidth: 0 }}>
                        <div class="small" style={{ fontWeight: 800 }}>{t.name}</div>
                        <div class="tiny faint">{p.seen}/{p.total} vus · {p.mastered} sus</div>
                        <span class="meter-sm" style={{ width: '100%', marginTop: 4 }}><i style={{ width: `${(p.seen / p.total) * 100}%` }} /></span>
                      </div>
                    </button>
                    {st.due > 0 && <a class="chip due" href={`#/review/anglais?sub=vocab&list=${t.id}`}>{st.due}</a>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div>
        <div class="section-title"><h2>Listes niveau prépa</h2><span class="tiny faint">{THEMES.length} listes · {total} mots</span></div>
        {GROUPS.map((gr) => (
          <div>
            <h3 class="muted grp-h">{gr.name}</h3>
            {gr.id === 'mix' && <p class="tiny faint" style={{ margin: '-4px 0 8px' }}>Des mots de tous les thèmes ({MIXES[MIXES.length - 1].words.length} au total), dans le désordre : idéal pour réviser beaucoup de vocabulaire sans rester sur un seul sujet.</p>}
            <Tiles class="theme-grid" min={180}>
              {THEMES.filter((t) => t.group === gr.id).map((t) => (
                <button class={`theme-tile ${active[t.id] ? 'on' : ''}`} onClick={() => setOpen(t.id)}>
                  <span class="te">{t.emoji}</span>
                  <span class="tn">{t.name}</span>
                  <span class="tiny faint">{plural(t.words.length, 'mot')}{active[t.id] ? ' · ✓ apprise' : ''}</span>
                </button>
              ))}
            </Tiles>
          </div>
        ))}
      </div>

      <div>
        <div class="section-title"><h2>Mes mots</h2><span class="tiny faint">{mine.length}</span></div>
        <div class="row wrap" style={{ gap: 8 }}>
          <button class="btn small outline" onClick={() => setAdd(true)}><Icon name="plus" size={15} /> Ajouter un mot</button>
          <button class="btn small ghost" onClick={() => setBatch(true)}><Icon name="doc" size={15} /> Coller une liste</button>
        </div>
        {mine.length > 0 && (
          <>
            <input class="search" style={{ marginTop: 10 }} type="search" placeholder="Chercher dans mes mots…" value={q} onInput={(e) => setQ(e.target.value)} />
            <div class="card" style={{ padding: '4px 14px', marginTop: 10 }}>
              <div class="list">
                {list.slice(0, 300).map((w) => (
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
          </>
        )}
        <p class="tiny faint" style={{ marginTop: 8 }}>Les mots surlignés dans les articles (onglet Anglais) s’ajoutent ici d’un geste.</p>
      </div>
      {open && <ListSheet theme={THEME_BY_ID[open]} onClose={() => setOpen(null)} />}
      {add && <WordEditor onClose={() => setAdd(false)} />}
      {edit && <WordEditor word={edit} onClose={() => setEdit(null)} />}
      {batch && <BatchSheet onClose={() => setBatch(false)} />}
    </div>
  );
}

function WordStatus({ id }) {
  const s = useStore();
  const a = s.cardSrs.get(`${id}:ef`), b = s.cardSrs.get(`${id}:fe`);
  const dot = (st) => <i class={`dot ${!st ? 'n' : cardLevel(st) === 'mastered' ? 'm' : st.due <= s.today ? 'd' : 'l'}`} />;
  return <span class="wstat" title="EN→FR · FR→EN">{dot(a)}{dot(b)}</span>;
}

function ListSheet({ theme, onClose }) {
  const s = useStore();
  const on = !!s.kv.settings.vocabLists?.[theme.id];
  const edits = s.kv.cardEdits || {};
  const mineSet = new Set(vocabWords().map((w) => normWord(w.en)));
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(200);
  const words = theme.words.filter(([en, fr]) => !q || (en + fr).toLowerCase().includes(q.toLowerCase()));
  const st = deckStats('anglais', null, { sub: 'vocab', list: theme.id });
  return (
    <Sheet onClose={onClose}>
      <div class="row" style={{ gap: 10 }}>
        <span style={{ fontSize: 'var(--fs-2xl)' }}>{theme.emoji}</span>
        <div class="grow"><h2>{theme.name}</h2><div class="small muted">{plural(theme.words.length, 'mot')}{theme.mix ? ' · tous les thèmes mélangés' : ''}</div></div>
      </div>
      <div class="row wrap" style={{ gap: 8, marginTop: 14 }}>
        {on ? (
          <>
            {st.todo > 0 && <a class="btn primary small" href={`#/review/anglais?sub=vocab&list=${theme.id}`} onClick={onClose}><Icon name="play" size={14} fill stroke={0} /> Réviser cette liste · {st.todo}</a>}
            <button class="btn outline small" onClick={() => setVocabList(theme.id, false)}>Retirer de mes listes</button>
          </>
        ) : (
          <button class="btn primary" onClick={() => { setVocabList(theme.id, true); toast({ icon: theme.emoji, title: 'Liste ajoutée', text: 'Les nouveaux mots arrivent chaque jour dans tes révisions.' }); }}><Icon name="plus" size={16} /> Apprendre cette liste</button>
        )}
      </div>
      {on && <FreeCards subjectId="anglais" sub="vocab" list={theme.id} onGo={onClose} />}
      <p class="tiny faint" style={{ marginTop: 8 }}>{on ? 'Touche « Je connais » pour retirer un mot que tu maîtrises déjà.' : 'Les mots arriveront petit à petit (selon ton quota de nouvelles cartes par jour), dans les deux sens.'}</p>
      {theme.words.length > 20 && <input class="search" style={{ marginTop: 6 }} type="search" placeholder="Chercher…" value={q} onInput={(e) => setQ(e.target.value)} />}
      <div class="list" style={{ marginTop: 6 }}>
        {words.slice(0, shown).map(([en, fr, src]) => {
          const wid = builtinWordId(en);
          const hidden = edits[`${wid}:ef`]?.off;
          const mine = mineSet.has(normWord(en));
          return (
            <div class={`list-item word-row ${hidden ? 'faded' : ''}`}>
              <SpeakBtn text={en} />
              <div class="grow"><div class="w-en">{en}</div><div class="small muted">{fr}{src && THEME_BY_ID[src] ? <span class="tiny faint"> · {THEME_BY_ID[src].emoji} {THEME_BY_ID[src].name}</span> : null}</div></div>
              {mine ? <span class="tiny faint">dans mes mots</span>
                : on ? <><WordStatus id={wid} /><button class="btn small ghost" onClick={() => hideBuiltinWord(wid, !hidden)}>{hidden ? 'Réafficher' : 'Je connais'}</button></>
                  : null}
            </div>
          );
        })}
      </div>
      {words.length > shown && <button class="btn outline small" style={{ width: '100%', marginTop: 10 }} onClick={() => setShown(shown + 300)}>Afficher plus ({words.length - shown} mots restants)</button>}
    </Sheet>
  );
}

// ---------------- Grammaire ----------------
function Grammar({ c }) {
  const s = useStore();
  const off = s.kv.settings.grammarOff || {};
  const [open, setOpen] = useState(null);
  return (
    <div class="stack">
      <div class="card">
        <div class="row between wrap" style={{ gap: 10 }}>
          <div>
            <h3>{c.total} cartes de grammaire</h3>
            <div class="small muted">{plural(c.known, 'sue')} · {c.new} jamais vue{c.new > 1 ? 's' : ''}</div>
          </div>
          {c.todo > 0 ? <a class="btn primary" href="#/review/anglais?sub=grammar"><Icon name="play" size={15} fill stroke={0} /> Réviser · {c.todo}</a>
            : c.total > 0 ? <span class="small muted">✓ Recommandées du jour faites</span> : null}
        </div>
        {c.total > 0 && <div style={{ marginTop: 12 }}><Progress c={c} /></div>}
        <FreeCards subjectId="anglais" sub="grammar" />
        <p class="tiny faint" style={{ marginTop: 10 }}>Phrases à compléter, à transformer ou à traduire, avec la règle au verso. Tu peux écrire ta réponse : l’appli la compare à la solution. Désactive les chapitres que tu ne veux pas travailler.</p>
      </div>
      <div class="card" style={{ padding: '4px 14px' }}>
        <div class="list">
          {GRAMMAR.map((g) => {
            const st = deckStats('anglais', null, { sub: 'grammar', list: g.id });
            const seen = st.total - st.new;
            return (
              <div class={`list-item ${off[g.id] ? 'faded' : ''}`}>
                <button class="grow as-text row" style={{ gap: 12 }} onClick={() => setOpen(g.id)}>
                  <span class="art-emoji">{g.emoji}</span>
                  <div class="grow" style={{ minWidth: 0 }}>
                    <div class="small" style={{ fontWeight: 800 }}>{g.name}</div>
                    <div class="tiny faint">{off[g.id] ? `${plural(g.cards.length, 'carte')} · désactivé` : `${seen}/${st.total} vues · ${plural(st.known, 'sue')}`}</div>
                  </div>
                </button>
                {!off[g.id] && st.due > 0 && <a class="chip due" href={`#/review/anglais?sub=grammar&list=${g.id}`}>{st.due}</a>}
                <label class="switch" title={off[g.id] ? 'Activer' : 'Désactiver'}><input type="checkbox" checked={!off[g.id]} onChange={(e) => setGrammarChapter(g.id, e.target.checked)} /><span /></label>
              </div>
            );
          })}
        </div>
      </div>
      {open && <GrammarSheet ch={GRAMMAR.find((g) => g.id === open)} onClose={() => setOpen(null)} />}
    </div>
  );
}

function GrammarSheet({ ch, onClose }) {
  const s = useStore();
  const off = s.kv.settings.grammarOff?.[ch.id];
  const st = deckStats('anglais', null, { sub: 'grammar', list: ch.id });
  return (
    <Sheet onClose={onClose}>
      <div class="row" style={{ gap: 10 }}>
        <span style={{ fontSize: 'var(--fs-2xl)' }}>{ch.emoji}</span>
        <h2 class="grow">{ch.name}</h2>
      </div>
      <div class="rule">{ch.rule}</div>
      <div class="row wrap" style={{ gap: 8, marginTop: 12 }}>
        {!off && st.todo > 0 && <a class="btn primary small" href={`#/review/anglais?sub=grammar&list=${ch.id}`} onClick={onClose}><Icon name="play" size={14} fill stroke={0} /> Réviser · {st.todo}</a>}
        <button class="btn outline small" onClick={() => setGrammarChapter(ch.id, !!off)}>{off ? 'Activer ce chapitre' : 'Désactiver'}</button>
      </div>
      {!off && <FreeCards subjectId="anglais" sub="grammar" list={ch.id} onGo={onClose} />}
      <div class="list" style={{ marginTop: 8 }}>
        {ch.cards.map((c) => {
          const sr = s.cardSrs.get(c.id);
          return (
            <div class="list-item" style={{ alignItems: 'flex-start' }}>
              <div class="grow">
                <div class="small">{c.front}</div>
                <div class="small" style={{ fontWeight: 800, color: 'var(--primary)' }}>{c.back}</div>
              </div>
              <span class={`chip ${cardStatus(sr, s.today)}`} style={{ flexShrink: 0 }}>{{ new: 'Nouvelle', due: 'À revoir', learning: 'En cours', mastered: 'Sue' }[cardStatus(sr, s.today)]}</span>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}
