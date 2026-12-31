// Tournures C1 : un répertoire de structures qui font la différence à l'écrit
// et à l'oral des concours ; chaque semaine, un sujet et trois tournures à
// placer dans un paragraphe (repérées automatiquement, correction Gemini
// facultative) ; des phrases à transformer, la clé étant donnée.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, getState, saveTournure, addVocab, addMistake, toast } from '../lib/store.js';
import { TOURNURES, TOURNURE_BY_ID, FAMILIES, FAMILY_NAME, SUJETS } from '../data/tournures.js';
import { detectTournures, checkTransfo, weekId, drawChallenge, mastery, isAcquired } from '../lib/tournures.js';
import { countWords, diffDictation } from '../lib/ecoute.js';
import { speakParts, stopParts, canSpeak } from '../lib/speech.js';
import { Columns } from '../components/Columns.jsx';
import { getGeminiKey, correctTournures } from '../lib/gemini.js';
import { agoDay, dayKey, prettyDay } from '../lib/dates.js';
import { Icon, Glyph, Lab, Back } from '../components/Icon.jsx';
import { plural } from '../lib/recap.js';

const DRAFT = 'braise-tournures-draft';
// Brouillons : { [clé]: { key, text, at } }, un par paragraphe commencé (défi de la semaine et
// tirages libres ne s'écrasent plus). L'ancien format ne gardait qu'un seul brouillon { key, text }.
function readDrafts() {
  try { const d = JSON.parse(localStorage.getItem(DRAFT) || 'null') || {}; return typeof d.key === 'string' ? (d.text ? { [d.key]: d } : {}) : d; } catch { return {}; }
}
function writeDraft(key, text) {
  const all = readDrafts();
  if (text?.trim()) all[key] = { key, text, at: Date.now() };
  else if (all[key]) delete all[key];
  else return;
  const last = Object.values(all).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 8);
  try { if (last.length) localStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(last.map((d) => [d.key, d])))); else localStorage.removeItem(DRAFT); } catch { /* stockage plein */ }
}
const draftKeyOf = (x) => `${x.mode}/${x.ids.join('.')}/${x.sujet}`;
const libreHref = (c) => `#/tournures/libre/${c.ids.join('.')}~${c.sujet}`;
const MIN_WORDS = 40;
const say = (text) => speakParts([{ text, lang: 'en-GB' }], { key: 'tournures', onError: (m) => toast({ icon: '🔇', title: 'Lecture impossible', text: m, duration: 5000 }) });
const Speak = ({ text }) => (canSpeak() ? <button class="btn icon ghost tn-say" onClick={(e) => { e.preventDefault(); e.stopPropagation(); say(text); }} aria-label="Écouter" title="Écouter"><Icon name="speaker" size={15} /></button> : null);
const BACK_OUTILS = <Back href="#/outils?s=anglais">Outils d’anglais</Back>;
const BACK = <Back href="#/tournures">Tournures C1</Back>;
const history = (s) => (s.kv.tournures || []).filter((x) => !x.deleted);
const weekly = () => drawChallenge(`defi:${weekId()}`, TOURNURES, SUJETS.length);
const Dots = ({ n }) => <span class="tn-dots" title={`${Math.min(n, 3)}/3 emplois réussis`}>{[0, 1, 2].map((i) => <i class={i < n ? 'on' : ''} />)}</span>;

export function Tournures({ arg, sub }) {
  useEffect(() => () => stopParts(), []);
  if (arg === 'defi') return <Write mode="defi" key="defi" />;
  if (arg === 'libre') {
    const [ids, sujet] = (sub || '').split('~');
    return <Write mode="libre" want={ids.split('.').filter((id) => TOURNURE_BY_ID[id])} sujet={SUJETS[sujet] ? Number(sujet) : null} key={`libre/${sub || ''}`} />;
  }
  if (arg === 'voir') return <Write mode="voir" attemptId={sub} key={`voir/${sub}`} />;
  if (arg === 'transfo') return <Drill focus={(sub || '').split('.').filter((id) => TOURNURE_BY_ID[id])} key={`tr/${sub || ''}`} />;
  return <Home />;
}

/* ---------------------------------------------------------------- accueil */
function Home() {
  const s = useStore();
  const hist = history(s);
  const m = useMemo(() => mastery(hist), [s.kv.tournures]);
  const wk = weekId();
  const done = hist.filter((x) => x.mode === 'defi' && x.week === wk).sort((a, b) => b.ts - a.ts)[0];
  const ch = done?.ids?.length ? { ids: done.ids, sujet: done.sujet } : weekly();
  // brouillons à reprendre (celui du défi en cours s'ouvre avec le défi)
  const drafts = Object.values(readDrafts()).filter((d) => d.key !== draftKeyOf({ ...ch, mode: 'defi' }))
    .map((d) => { const [, ids, sujet] = d.key.split('/'); return { ...d, ids: ids.split('.'), sujet: Number(sujet) }; })
    .filter((d) => SUJETS[d.sujet] && d.ids.length === 3 && d.ids.every((id) => TOURNURE_BY_ID[id])).sort((a, b) => (b.at || 0) - (a.at || 0));
  const acquired = TOURNURES.filter((t) => isAcquired(m[t.id])).length;
  const paras = hist.filter((x) => x.mode !== 'transfo').sort((a, b) => b.ts - a.ts);
  const toCards = (t) => {
    const n = addVocab(t.ex.map(([en, fr]) => ({ en, fr, theme: 'Tournures C1', source: t.name })));
    toast({ icon: '🃏', title: n ? `${n} carte${n > 1 ? 's' : ''} ajoutée${n > 1 ? 's' : ''}` : 'Déjà dans tes cartes', text: n ? 'Recto en français : à toi de retrouver la tournure.' : '', duration: 3500 });
  };
  const practise = (id) => { const c = drawChallenge(`libre:${Date.now()}`, TOURNURES, SUJETS.length, [id]); location.hash = libreHref(c); };
  return (
    <div class="tn-page">
      {BACK_OUTILS}
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">Anglais · écrit et oral</div>
          <h1>Tournures C1</h1>
        </div>
      </div>
      <div class="card tint">
        <p class="small" style={{ margin: 0 }}>Les correcteurs récompensent une langue <b>riche et idiomatique</b>. Ces {TOURNURES.length} tournures font souvent la différence entre un 13 et un 16, à condition de savoir les <b>placer</b> au bon endroit. Chaque semaine : un sujet, <b>trois tournures imposées</b>, un paragraphe.</p>
      </div>

      <div class="card tn-week">
        <div class="row between" style={{ gap: 8 }}>
          <div class="eyebrow">Défi de la semaine</div>
          <span class="tiny faint">depuis {prettyDay(wk)}</span>
        </div>
        <h3 class="tn-sujet">{SUJETS[ch.sujet][0]}</h3>
        <div class="small muted">{SUJETS[ch.sujet][1]}</div>
        <div class="tn-chips">
          {ch.ids.map((id, i) => <span class={`tn-chip ${done?.found?.[id] ? 'ok' : ''}`}><b>{i + 1}</b>{TOURNURE_BY_ID[id].name}</span>)}
        </div>
        {done ? (
          <div class="row wrap" style={{ gap: 8, marginTop: 12, alignItems: 'center' }}>
            <span class="small"><b>Fait</b> · {ch.ids.filter((id) => done.found?.[id]).length}/3 tournures · {agoDay(dayKey(done.ts))}</span>
            <a class="btn small outline" href={`#/tournures/voir/${done.id}`}>Revoir</a>
            <a class="btn small ghost" href="#/tournures/defi">Réécrire</a>
          </div>
        ) : <a class="btn primary" style={{ marginTop: 12 }} href="#/tournures/defi"><Icon name="edit" size={16} /> Écrire mon paragraphe</a>}
      </div>

      <div class="tn-actions">
        <a class="card tn-action" href="#/tournures/transfo">
          <b>Transformations</b>
          <span class="small muted">10 phrases à réécrire avec un mot imposé, corrigées tout de suite</span>
        </a>
        <button class="card tn-action" onClick={() => practise(null)}>
          <b>Tirage libre</b>
          <span class="small muted">Trois autres tournures, un autre sujet, autant de fois que tu veux</span>
        </button>
      </div>

      {drafts.length > 0 && (
        <div class="card tn-hist">
          <div class="eyebrow" style={{ padding: '10px 10px 2px' }}>Brouillons à reprendre</div>
          {drafts.map((d) => (
            <a class="row between" href={libreHref(d)}>
              <span class="small ellipsis">{SUJETS[d.sujet][0]}</span>
              <span class="tiny faint" style={{ whiteSpace: 'nowrap' }}>{plural(countWords(d.text), 'mot')}</span>
            </a>
          ))}
        </div>
      )}

      <div class="card tn-progress">
        <div class="row between"><b>{acquired} / {TOURNURES.length} tournures acquises</b><span class="tiny faint">3 emplois réussis = acquise</span></div>
        <div class="bar tn-bar"><span style={{ width: `${(acquired / TOURNURES.length) * 100}%` }} /></div>
      </div>

      <div class="section-title"><h2>Répertoire</h2></div>
      <Columns weights={FAMILIES.map(([fam]) => 60 + 44 * TOURNURES.filter((t) => t.fam === fam).length)} gap={18}>{FAMILIES.map(([fam, label]) => (
        <div class="tn-fam">
          <div class="eyebrow" style={{ margin: '14px 0 6px' }}>{label}</div>
          <div class="card tn-list">
            {TOURNURES.filter((t) => t.fam === fam).map((t) => {
              const g = m[t.id];
              return (
                <details class="tn-item">
                  <summary>
                    <span class="tn-name">{t.name}</span>
                    {isAcquired(g) ? <span class="lt-pill mint">acquise</span> : <Dots n={g?.uses || 0} />}
                  </summary>
                  <div class="tn-body">
                    <div class="tn-form">{t.form}</div>
                    <p class="small">{t.use}</p>
                    {t.ex.map(([en, fr]) => (
                      <div class="tn-ex">
                        <div class="row" style={{ gap: 6, alignItems: 'flex-start' }}><i class="grow">{en}</i><Speak text={en} /></div>
                        <div class="tiny muted">{fr}</div>
                      </div>
                    ))}
                    <div class="tn-trap small"><b>Piège :</b> {t.trap}</div>
                    {g?.tN > 0 && <div class="tiny faint">Transformations : {g.tOk}/{g.tN} réussies</div>}
                    <div class="row wrap" style={{ gap: 8, marginTop: 10 }}>
                      <button class="btn small outline" onClick={() => practise(t.id)}><Icon name="edit" size={14} /> M’entraîner avec</button>
                      <a class="btn small ghost" href={`#/tournures/transfo/${t.id}`}>Transformations</a>
                      <button class="btn small ghost" onClick={() => toCards(t)}><Icon name="cards" size={14} /> En cartes</button>
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
        </div>
      ))}</Columns>

      {paras.length > 0 && (
        <>
          <div class="section-title"><h2>Mes paragraphes</h2></div>
          <div class="card tn-hist">
            {paras.slice(0, 8).map((x) => (
              <a class="row between" href={`#/tournures/voir/${x.id}`}>
                <span class="small"><b>{x.mode === 'defi' ? 'Défi' : 'Libre'}</b> · {SUJETS[x.sujet]?.[0] || ''}</span>
                <span class="tiny faint" style={{ whiteSpace: 'nowrap' }}>{(x.ids || []).filter((id) => x.found?.[id]).length}/3 · {agoDay(dayKey(x.ts))}</span>
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- paragraphe */
function Write({ mode, want = [], sujet = null, attemptId }) {
  const s = useStore();
  const saved = attemptId ? history(s).find((x) => x.id === attemptId) : null;
  const wk = weekId();
  const [setup, setSetup] = useState(() => {
    if (saved) return { ids: saved.ids, sujet: saved.sujet, mode: saved.mode, week: saved.week };
    if (mode === 'defi') { const c = weekly(); return { ...c, mode, week: wk }; }
    if (want.length === 3 && sujet != null) return { ids: want, sujet, mode };
    const c = drawChallenge(`libre:${Date.now()}`, TOURNURES, SUJETS.length, want);
    return { ...c, mode };
  });
  const list = setup.ids.map((id) => TOURNURE_BY_ID[id]).filter(Boolean);
  const draftKey = draftKeyOf(setup);
  const [text, setText] = useState(() => (saved ? '' : (readDrafts()[draftKey] || readDrafts()[draftKeyOf({ ...setup, mode: 'defi' })])?.text || ''));
  const [item, setItem] = useState(saved || null);
  const typed = useRef(false); // rien n'est écrit tant qu'on n'a pas touché au texte
  useEffect(() => { if (!item && typed.current) writeDraft(draftKey, text); }, [text, draftKey, item]);
  // l'adresse retient le tirage : revenir en arrière ou recharger retombe sur le même exercice
  useEffect(() => { if (mode === 'libre' && !item) window.history.replaceState(history.state, '', libreHref(setup)); }, [draftKey]);
  const live = useMemo(() => detectTournures(text, list).at, [text, setup]);
  const n = countWords(text);

  if (mode === 'voir' && !saved) return <div class="tn-page">{BACK}<p class="muted">Paragraphe introuvable.</p></div>;
  if (item) return <Result item={item} list={list} onItem={setItem} onRewrite={() => { typed.current = true; setText(item.text); setItem(null); }} />;

  const check = () => {
    const det = detectTournures(text, list);
    const found = {}; const quotes = {};
    for (const t of list) { const i = det.at[t.id]; found[t.id] = i >= 0; quotes[t.id] = i >= 0 ? det.sents[i] : ''; }
    const it = saveTournure({ mode: setup.mode, week: setup.week, ids: setup.ids, sujet: setup.sujet, text, words: n, found, auto: { ...found }, quotes });
    writeDraft(draftKey, '');
    writeDraft(draftKeyOf({ ...setup, mode: 'defi' }), '');
    setItem(it);
    scrollTo(0, 0);
  };
  const reroll = (keepIds) => {
    const c = drawChallenge(`libre:${Date.now()}`, TOURNURES, SUJETS.length);
    if (typed.current) writeDraft(draftKey, ''); // le texte suit le nouveau tirage
    setSetup(keepIds ? { ...setup, sujet: c.sujet === setup.sujet ? (c.sujet + 1) % SUJETS.length : c.sujet } : { ...setup, ids: c.ids });
  };
  return (
    <div class="tn-page">
      {BACK}
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">{setup.mode === 'defi' ? 'Défi de la semaine' : 'Tirage libre'}</div>
          <h1 class="tn-h1">{SUJETS[setup.sujet][0]}</h1>
          <div class="small muted">{SUJETS[setup.sujet][1]}</div>
        </div>
      </div>
      <div class="tn-reqs">
        {list.map((t, i) => (
          <details class={`card tn-req ${live[t.id] >= 0 ? 'ok' : ''}`}>
            <summary>
              <span class="tn-num">{live[t.id] >= 0 ? '✓' : i + 1}</span>
              <span class="grow"><b>{t.name}</b><span class="tiny muted tn-req-form">{t.form}</span></span>
            </summary>
            <div class="tn-body">
              <div class="tn-ex"><div class="row" style={{ gap: 6, alignItems: 'flex-start' }}><i class="grow">{t.ex[0][0]}</i><Speak text={t.ex[0][0]} /></div><div class="tiny muted">{t.ex[0][1]}</div></div>
              <div class="tn-trap small"><b>Piège :</b> {t.trap}</div>
            </div>
          </details>
        ))}
      </div>
      <div class="card" style={{ marginTop: 12 }}>
        <div class="row between"><b class="small">Ton paragraphe</b><span class={`tiny ${n >= MIN_WORDS ? 'faint' : 'muted'}`}>{plural(n, 'mot')} · vise 120 à 180</span></div>
        <textarea class="input tn-text" rows={10} placeholder="Write a well-argued paragraph in English…" value={text} onInput={(e) => { typed.current = true; setText(e.currentTarget.value); }} spellcheck={false} />
        <div class="row wrap" style={{ gap: 8, marginTop: 10, alignItems: 'center' }}>
          <button class="btn primary" disabled={n < MIN_WORDS} onClick={check}><Icon name="check" size={16} /> Vérifier mes tournures</button>
          {n < MIN_WORDS && <span class="tiny faint">au moins {MIN_WORDS} mots</span>}
        </div>
      </div>
      {setup.mode !== 'defi' && (
        <div class="row wrap" style={{ gap: 8, marginTop: 10 }}>
          <button class="btn small ghost" onClick={() => reroll(true)}><Icon name="shuffle" size={14} /> Autre sujet</button>
          <button class="btn small ghost" onClick={() => reroll(false)}><Icon name="shuffle" size={14} /> Autres tournures</button>
        </div>
      )}
      <p class="tiny faint">Les coches se mettent à jour pendant que tu écris. Une tournure doit servir ton argument : une par idée, pas trois dans la même phrase. Ton brouillon est gardé si tu quittes la page.</p>
    </div>
  );
}

const GEM_TONE = { correcte: 'mint', maladroite: 'lilac', incorrecte: 'rose', absente: 'rose' };

function Result({ item, list, onItem, onRewrite }) {
  const [busy, setBusy] = useState(false);
  const found = item.found || {};
  const nFound = list.filter((t) => found[t.id]).length;
  const gem = item.gem;
  const hasKey = !!getGeminiKey();
  const sujet = SUJETS[item.sujet] || ['', ''];
  const toggle = (id) => onItem(saveTournure({ id: item.id, found: { ...found, [id]: !found[id] } }));
  const gemini = async () => {
    setBusy(true);
    try { onItem(saveTournure({ id: item.id, gem: await correctTournures({ tournures: list, sujet: sujet[0], text: item.text }) })); }
    catch (e) { toast({ icon: '⚠️', title: 'Gemini', text: e.message, duration: 6000 }); }
    setBusy(false);
  };
  const toCarnet = (f) => {
    addMistake({ subjectId: 'anglais', type: 'redaction', text: `Tournures : « ${f.extrait} » → ${f.correction}${f.explication || f.commentaire ? ` (${f.explication || f.commentaire})` : ''}`, src: `tournures:${item.id}` });
    toast({ icon: '📓', title: 'Ajouté au carnet d’erreurs', duration: 2500 });
  };
  // Le paragraphe, phrases repérées soulignées avec le numéro de la tournure.
  const marked = useMemo(() => {
    const det = detectTournures(item.text, list);
    return det.sents.map((sent, i) => ({ sent, nums: list.map((t, k) => (det.at[t.id] === i && found[t.id] ? k + 1 : 0)).filter(Boolean) }));
  }, [item.text, item.found]);
  const verdict = nFound === 3 ? 'Les trois tournures sont là' : nFound === 2 ? 'Presque : il en manque une' : nFound === 1 ? 'Une seule tournure repérée' : 'Aucune tournure repérée';
  return (
    <div class="tn-page">
      <Back href="#/tournures" onClick={() => stopParts()}>Tournures C1</Back>
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">{item.mode === 'defi' ? 'Défi de la semaine' : 'Tirage libre'} · vérification</div>
          <h1 class="tn-h1">{sujet[0]}</h1>
        </div>
      </div>
      <div class="card ec-score">
        <div class="ec-score-n"><b>{nFound}</b>/3</div>
        <div><b>{verdict}</b><div class="small muted">{item.words} mots. Epsilon repère la forme des tournures ; s’il s’est trompé, corrige-le ci-dessous.{hasKey && !gem ? ' Gemini peut vérifier qu’elles sont bien employées.' : ''}</div></div>
      </div>

      <div class="tn-res-list">
        {list.map((t, k) => {
          const g = gem?.tournures?.find((x) => x.numero === k + 1);
          const ok = found[t.id];
          return (
            <div class={`card tn-res ${ok ? 'ok' : ''}`}>
              <div class="row between" style={{ gap: 8, alignItems: 'flex-start' }}>
                <span><span class="tn-num">{k + 1}</span> <b>{t.name}</b></span>
                {g ? <span class={`lt-pill ${GEM_TONE[g.statut]}`}>{g.statut}</span> : <span class={`lt-pill ${ok ? 'mint' : 'rose'}`}>{ok ? (item.auto?.[t.id] ? 'repérée' : 'cochée à la main') : 'pas repérée'}</span>}
              </div>
              {ok && item.quotes?.[t.id] && <blockquote class="tn-quote small">{item.quotes[t.id]}</blockquote>}
              {g && g.statut !== 'correcte' && g.correction && (
                <div class="ec-faute small" style={{ marginTop: 8 }}>
                  {g.extrait && <><span class="strike">{g.extrait}</span> → </>}<b>{g.correction}</b>
                  {g.commentaire && <div class="tiny muted">{g.commentaire}</div>}
                  {g.extrait && <button class="btn tiny ghost" onClick={() => toCarnet(g)}>+ carnet</button>}
                </div>
              )}
              {g?.statut === 'correcte' && g.commentaire && <div class="tiny muted" style={{ marginTop: 6 }}>{g.commentaire}</div>}
              {!ok && !g && <div class="small" style={{ marginTop: 8 }}><span class="muted">{t.form}</span><div class="tn-ex"><i>{t.ex[0][0]}</i></div></div>}
              <button class="btn tiny ghost" style={{ marginTop: 8 }} onClick={() => toggle(t.id)}>{ok ? 'Finalement non' : 'Je l’ai bien employée'}</button>
            </div>
          );
        })}
      </div>

      <div class="card ec-gem">
        {gem ? (
          <>
            <b><Glyph e="✨" /> Correction de Gemini</b>
            {gem.bilan && <p class="small">{gem.bilan}</p>}
            {gem.fautes?.length > 0 && (
              <div class="ec-fautes">
                <b class="small">Autres fautes</b>
                {gem.fautes.map((f) => (
                  <div class="ec-faute small"><span class="strike">{f.extrait}</span> → <b>{f.correction}</b>{f.explication && <div class="tiny muted">{f.explication}</div>}<button class="btn tiny ghost" onClick={() => toCarnet(f)}>+ carnet</button></div>
                ))}
              </div>
            )}
            {gem.reecriture && (
              <details class="tn-rewrite">
                <summary class="small"><b>Version réécrite</b></summary>
                <div class="row" style={{ gap: 6, alignItems: 'flex-start', marginTop: 8 }}><p class="small grow" style={{ margin: 0 }}>{gem.reecriture}</p><Speak text={gem.reecriture} /></div>
              </details>
            )}
          </>
        ) : hasKey ? (
          <div class="row between wrap" style={{ gap: 8 }}>
            <span class="small"><b>Correction détaillée</b><br /><span class="tiny faint">Gemini vérifie chaque tournure, relève tes fautes et réécrit ton paragraphe</span></span>
            <button class="btn small" disabled={busy} onClick={gemini}><Lab t={busy ? 'Correction…' : '✨ Corriger avec Gemini'} /></button>
          </div>
        ) : <span class="tiny faint">Avec ta clé Gemini (Réglages), tu peux aussi faire vérifier que chaque tournure est bien employée, et obtenir une version réécrite.</span>}
      </div>

      <div class="section-title"><h2>Mon paragraphe</h2></div>
      <div class="card tn-mine small">
        {marked.map(({ sent, nums }) => (nums.length ? <><mark class="tn-mark">{sent}<sup>{nums.join(',')}</sup></mark> </> : <>{sent} </>))}
      </div>
      <div class="row wrap" style={{ gap: 8, marginTop: 14 }}>
        <button class="btn outline" onClick={onRewrite}><Icon name="edit" size={15} /> Réécrire</button>
        <a class="btn ghost" href={`#/tournures/transfo/${list.map((t) => t.id).join('.')}`}>Transformations sur ces tournures</a>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- transformations */
function pickItems(focus) {
  const all = TOURNURES.flatMap((t) => t.tr.map((x, idx) => ({ ...x, sid: t.id, idx })));
  if (focus.length) return all.filter((x) => focus.includes(x.sid));
  const past = {};
  for (const h of history(getState())) if (h.mode === 'transfo') for (const r of h.res || []) { const key = `${r.sid}/${r.idx}`; past[key] = (past[key] || 0) + (r.ok ? 2 : -1); }
  return all.map((x) => ({ x, w: (past[`${x.sid}/${x.idx}`] || 0) + Math.random() * 2 })).sort((a, b) => a.w - b.w).slice(0, 10).map((o) => o.x).sort(() => Math.random() - 0.5);
}

function Drill({ focus }) {
  const [items, setItems] = useState(() => pickItems(focus));
  const [k, setK] = useState(0);
  const [answer, setAnswer] = useState('');
  const [res, setRes] = useState(null); // { ok, diff }
  const [hint, setHint] = useState(false);
  const [done, setDone] = useState([]); // { sid, k, ok }
  const [over, setOver] = useState(false);
  const input = useRef(null);
  const cur = items[k];
  const t = cur && TOURNURE_BY_ID[cur.sid];
  useEffect(() => { input.current?.focus(); }, [k]);
  const check = () => {
    if (!cur || res || !answer.trim()) return;
    const ok = checkTransfo(cur, answer);
    setRes({ ok, diff: ok ? null : diffDictation(cur.a[0], answer) });
    setDone([...done, { sid: cur.sid, idx: cur.idx, ok }]);
  };
  const iWasRight = () => {
    setRes({ ...res, ok: true, manual: true });
    setDone(done.map((d, i) => (i === done.length - 1 ? { ...d, ok: true } : d)));
  };
  const finish = (all = done) => { if (all.length) saveTournure({ mode: 'transfo', res: all }); setOver(true); };
  const next = () => { if (k + 1 >= items.length) { finish(); return; } setK(k + 1); setAnswer(''); setRes(null); setHint(false); };
  const restart = () => { setItems(pickItems(focus)); setK(0); setAnswer(''); setRes(null); setHint(false); setDone([]); setOver(false); scrollTo(0, 0); };
  const head = (
    <>
      {BACK}
      <div class="page-head" style={{ marginTop: 4 }}>
        <div>
          <div class="eyebrow">Tournures C1</div>
          <h1>Transformations</h1>
        </div>
      </div>
    </>
  );
  if (over) {
    const ok = done.filter((d) => d.ok).length;
    const miss = [...new Set(done.filter((d) => !d.ok).map((d) => d.sid))];
    return (
      <div class="tn-page">
        {head}
        <div class="card ec-score">
          <div class="ec-score-n"><b>{ok}</b>/{done.length}</div>
          <div><b>{ok === done.length ? 'Sans faute' : ok >= done.length * 0.7 ? 'Bien joué' : 'À reprendre'}</b><div class="small muted">phrases bien transformées</div></div>
        </div>
        {miss.length > 0 && (
          <div class="card">
            <b class="small">À revoir</b>
            <ul class="small" style={{ margin: '8px 0 0', paddingLeft: 18 }}>{miss.map((id) => <li>{TOURNURE_BY_ID[id].name}</li>)}</ul>
            <a class="btn small outline" style={{ marginTop: 10 }} href={`#/tournures/libre/${miss.slice(0, 3).join('.')}`}><Icon name="edit" size={14} /> Les placer dans un paragraphe</a>
          </div>
        )}
        <div class="row wrap" style={{ gap: 8, marginTop: 14 }}>
          <button class="btn primary" onClick={restart}>Nouvelle série</button>
          <a class="btn ghost" href="#/tournures">Répertoire</a>
        </div>
      </div>
    );
  }
  if (!cur) return <div class="tn-page">{head}<p class="muted">Rien à transformer.</p></div>;
  return (
    <div class="tn-page">
      {head}
      <div class="card">
        <div class="row between">
          <span class="small muted">Phrase {k + 1} / {items.length} · {FAMILY_NAME[t.fam]}</span>
          {done.length > 0 && <button class="btn tiny ghost" onClick={() => finish()}>Terminer</button>}
        </div>
        <p class="tn-src">{cur.s}</p>
        <div class="row wrap" style={{ gap: 8, alignItems: 'center' }}>
          <span class="tn-key">Mot imposé : <b>{cur.k}</b></span>
          {!hint && !res && <button class="btn tiny ghost" onClick={() => setHint(true)}>Indice</button>}
        </div>
        {(hint || res) && <div class="tiny muted" style={{ marginTop: 6 }}><b>{t.name}</b> — {t.form}</div>}
        <textarea ref={input} class="input tn-answer" rows={2} placeholder="Réécris la phrase avec le mot imposé, sans changer le sens…" value={answer} readOnly={!!res}
          onInput={(e) => setAnswer(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); res ? next() : check(); } }} spellcheck={false} autocapitalize="sentences" />
        {res ? (
          <div class="tn-check">
            {res.ok ? <div class="tn-ok"><b>✓ {res.manual ? 'Compté juste' : 'Exact'}</b>{!res.manual && cur.a.length > 1 ? <span class="tiny muted"> · aussi possible : {cur.a[1].charAt(0).toUpperCase() + cur.a[1].slice(1)}</span> : null}</div> : (
              <>
                <div class="ec-diff-line">{res.diff.ref.map((x) => <span class={x.ok ? 'ok' : 'miss'}>{x.w}</span>)}</div>
                <div class="small" style={{ marginTop: 6 }}>Réponse modèle : <b>{cur.a[0]}</b></div>
                <button class="btn tiny ghost" style={{ marginTop: 6 }} onClick={iWasRight}>J’avais bon (autre formulation correcte)</button>
              </>
            )}
            <div class="tiny muted" style={{ marginTop: 6 }}><b>Piège :</b> {t.trap}</div>
            <button class="btn primary" style={{ marginTop: 10 }} onClick={next}>{k + 1 >= items.length ? 'Voir le bilan' : 'Phrase suivante'}</button>
          </div>
        ) : <button class="btn" style={{ marginTop: 10 }} disabled={!answer.trim()} onClick={check}><Icon name="check" size={16} /> Vérifier</button>}
      </div>
      <p class="tiny faint">La ponctuation, les majuscules, les contractions et l’orthographe britannique ou américaine ne comptent pas. Entrée pour vérifier, puis pour passer à la suite.</p>
    </div>
  );
}
