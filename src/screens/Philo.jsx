// Écrit de français-philosophie (dissertation des concours scientifiques) : programme 2026-2027,
// fiches des œuvres, notions, sujets d'entraînement avec problématique et plan, exercices
// chronométrés (problématiser, introduction, plan détaillé), carnet de citations avec révision
// espacée, et correction par Gemini avec la clé de l'élève.
import { ask } from '../lib/ask.js';
import { useMemo, useRef, useState } from 'preact/hooks';
import { useStore, savePhiloAttempt, deletePhiloAttempt, saveCitation, deleteCitation, toast, undoable } from '../lib/store.js';
import { PHILO_THEMES, PHILO_WORKS, PHILO_SUBJECTS, PHILO_FORMATS, PHILO_METHOD, INTRO_CHECKS } from '../data/philo.js';
import { getGeminiKey, correctPhilo } from '../lib/gemini.js';
import { prettyDay, dayKey } from '../lib/dates.js';
import { useEssayTimer, useDraftSaver } from '../lib/essayTimer.js';
import { Icon, Back } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { plural } from '../lib/recap.js';

const SUBJ = Object.fromEntries(PHILO_SUBJECTS.map((s) => [s.id, s]));
const THEME = Object.fromEntries(PHILO_THEMES.map((t) => [t.id, t]));
const KINDS = {
  probl: { label: 'Problématiser', short: 'Analyse + problématique', dur: 15 * 60, icon: 'bulb', help: 'Définis les mots du sujet, repère la tension, puis écris ta problématique (une ou deux questions).' },
  intro: { label: 'Introduction', short: 'Introduction rédigée', dur: 30 * 60, icon: 'edit', help: 'Accroche, sujet cité, analyse des termes, problématique, présentation des trois œuvres, annonce du plan.' },
  plan: { label: 'Plan détaillé', short: 'Plan en 3 parties', dur: 45 * 60, icon: 'mindmap', help: 'Trois parties, deux ou trois sous-parties chacune, avec à chaque fois un exemple précis tiré des œuvres.' },
};
const DAY = 86400000;
const draftKey = (sid, kind) => `braise-philo-draft:${sid}:${kind}`;
const readDraft = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const writeDraft = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* stockage plein */ } };
const mmss = (s) => `${s < 0 ? '−' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.floor(Math.abs(s) % 60)).padStart(2, '0')}`;
const words = (t) => (String(t).trim().match(/[\p{L}\p{N}’'-]+/gu) || []).length;
const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const fmtNote = (n) => String(n).replace('.', ',');

export function Philo({ arg, sub }) {
  if (arg === 'o' && PHILO_WORKS[sub]) return <Work id={sub} />;
  if (arg === 's' && SUBJ[sub]) return <Subject s={SUBJ[sub]} />;
  if (arg === 'cit') return <Citations work={sub} />;
  if (arg === 'rev') return <Review />;
  return <Hub />;
}

function useTheme() {
  const [t, setT] = useState(() => localStorage.getItem('braise-philo-theme') || 'creation');
  return [THEME[t] ? t : 'creation', (v) => { setT(v); try { localStorage.setItem('braise-philo-theme', v); } catch { /* */ } }];
}

const dueCitations = (list) => list.filter((c) => !c.deleted && (c.due || 0) <= Date.now());

// ------------------------------------------------------------------ accueil

function Hub() {
  const s = useStore();
  const [themeId, setTheme] = useTheme();
  const [method, setMethod] = useState(false);
  const [notions, setNotions] = useState(false);
  const th = THEME[themeId];
  const tries = (s.kv.philo || []).filter((x) => !x.deleted);
  const cits = (s.kv.citations || []).filter((c) => !c.deleted);
  const due = dueCitations(cits).length;
  const subjects = PHILO_SUBJECTS.filter((x) => x.theme === themeId);
  const doneOn = (id) => tries.filter((x) => x.sujetId === id);
  const graded = tries.filter((x) => typeof x.note20 === 'number').slice(-5);
  const avg = graded.length ? Math.round((graded.reduce((a, x) => a + x.note20, 0) / graded.length) * 2) / 2 : null;
  return (
    <div class="stack fit">
      <div class="page-head">
        <div>
          <Back href="#/outils?s=francais">Outils de français</Back>
          <div class="eyebrow">Français-philosophie · écrit</div>
          <h1>Dissertation</h1>
        </div>
      </div>

      <div class="card hero-en">
        <div class="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <span class="deck-ic big-ic"><Icon name="book" size={24} /></span>
          <div class="grow">
            <h3>L’écrit de français-philo des concours</h3>
            <p class="small muted" style={{ marginTop: 4 }}>
              Une dissertation sur le thème de l’année, qui confronte les trois œuvres au programme. Ici : les fiches des œuvres, les notions, des sujets avec problématique et plan,
              des exercices chronométrés corrigés, et ton carnet de citations à réviser.
            </p>
          </div>
        </div>
        <div class="row wrap" style={{ marginTop: 14, gap: 8 }}>
          <a class="btn primary" href={`#/philo/s/${subjects[Math.floor(Math.random() * subjects.length)].id}`}><Icon name="shuffle" size={17} /> Sujet au hasard</a>
          <button class="btn ghost" onClick={() => setMethod(true)}><Icon name="bulb" size={17} /> Méthode & épreuves</button>
        </div>
        {avg != null && <p class="tiny muted" style={{ margin: '12px 0 0' }}>Moyenne de tes {graded.length} dernières corrections : <b>{fmtNote(avg)}/20</b></p>}
      </div>

      <div class="seg small-seg ph-seg" role="tablist">
        {PHILO_THEMES.map((t) => <button class={themeId === t.id ? 'on' : ''} onClick={() => setTheme(t.id)}>{t.icon} {t.name}</button>)}
      </div>

      <div class="card half">
        <div class="eyebrow" style={{ marginBottom: 4 }}>Thème</div>
        <h3 style={{ margin: '0 0 6px' }}>{th.name}</h3>
        <p class="small" style={{ margin: 0 }}>{th.intro}</p>
        <p class="tiny muted" style={{ margin: '8px 0 0' }}>{th.status}</p>
        <button class="btn ghost small" style={{ marginTop: 8 }} onClick={() => setNotions(true)}><Icon name="mindmap" size={15} /> Les notions du thème</button>
      </div>

      <div class="half">
        <div class="section-title"><h2>Les œuvres</h2></div>
        <div class="card" style={{ padding: '4px 14px' }}>
          <div class="list">
            {th.works.map((id) => {
              const w = PHILO_WORKS[id];
              const n = cits.filter((c) => c.work === id).length;
              return (
                <a class="list-item" href={`#/philo/o/${id}`}>
                  <div class="grow" style={{ minWidth: 0 }}>
                    <div class="small"><b>{w.author}</b>, <i>{w.title.split(' (')[0]}</i></div>
                    <div class="tiny faint">{w.genre} · {w.date}</div>
                  </div>
                  <span class={`chip ${n >= 10 ? 'done' : n ? 'due' : 'new'}`}>{n} citation{n > 1 ? 's' : ''}</span>
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <div class="card row wrap" style={{ gap: 10 }}>
        <div class="grow">
          <h3 style={{ margin: 0 }}>Carnet de citations</h3>
          <p class="tiny muted" style={{ margin: '2px 0 0' }}>{cits.length ? `${cits.length} citation${cits.length > 1 ? 's' : ''} · ${due} à réviser aujourd’hui` : 'Relève dans ton édition les citations courtes qui servent : tu les réviseras à trous.'}</p>
        </div>
        <a class="btn outline small" href="#/philo/cit"><Icon name="note" size={15} /> Ouvrir</a>
        {due > 0 && <a class="btn primary small" href="#/philo/rev"><Icon name="flip" size={15} /> Réviser ({due})</a>}
      </div>

      <div>
        <div class="section-title"><h2>Sujets d’entraînement</h2><span class="tiny faint">{subjects.length}</span></div>
        <div class="card" style={{ padding: '4px 14px' }}>
          <div class="list">
            {subjects.map((x) => {
              const d = doneOn(x.id);
              return (
                <a class="list-item" href={`#/philo/s/${x.id}`}>
                  <div class="grow small" style={{ minWidth: 0 }}>{x.sujet}</div>
                  {d.length > 0 && <span class="chip done">{d.length} essai{d.length > 1 ? 's' : ''}</span>}
                </a>
              );
            })}
          </div>
        </div>
      </div>

      {method && (
        <Sheet onClose={() => setMethod(false)}>
          <h3>Les épreuves</h3>
          <table class="ph-table">
            <tbody>{PHILO_FORMATS.map(([c, d, t]) => <tr><td><b>{c}</b></td><td>{d}</td><td>{t}</td></tr>)}</tbody>
          </table>
          <p class="tiny muted">Formats indicatifs : vérifie chaque année la notice de ton concours.</p>
          <h3>La méthode</h3>
          {PHILO_METHOD.map(([t, x]) => <div style={{ marginBottom: 10 }}><b class="small">{t}</b><p class="small" style={{ margin: '2px 0 0' }}>{x}</p></div>)}
          <button class="btn block" onClick={() => setMethod(false)}>Fermer</button>
        </Sheet>
      )}
      {notions && (
        <Sheet onClose={() => setNotions(false)}>
          <h3>{th.name} : notions</h3>
          {th.notions.map(([n, d]) => <div style={{ marginBottom: 10 }}><b class="small">{n}</b><p class="small" style={{ margin: '2px 0 0' }}>{d}</p></div>)}
          <button class="btn block" onClick={() => setNotions(false)}>Fermer</button>
        </Sheet>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ fiche d'œuvre

function Work({ id }) {
  const w = PHILO_WORKS[id];
  const s = useStore();
  const [add, setAdd] = useState(null);
  const cits = (s.kv.citations || []).filter((c) => !c.deleted && c.work === id);
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/philo">Dissertation</Back>
          <div class="eyebrow">{THEME[w.theme].name}</div>
          <h1>{w.author}</h1>
        </div>
      </div>
      <div class="card">
        <h3 style={{ margin: 0 }}><i>{w.title}</i></h3>
        <p class="tiny muted" style={{ margin: '4px 0 0' }}>{w.genre} · {w.date} · édition au programme : {w.edition}</p>
        {w.confirm && <p class="tiny warn" style={{ margin: '6px 0 0' }}>Œuvre à confirmer avec ton professeur (programme publié au Bulletin officiel).</p>}
      </div>
      <div class="card">
        <div class="eyebrow" style={{ marginBottom: 6 }}>De quoi ça parle</div>
        {w.resume.map((p) => <p class="small ph-p">{p}</p>)}
        <p class="tiny faint" style={{ margin: 0 }}>Résumé rédigé pour Epsilon : il ne remplace pas la lecture de l’œuvre.</p>
      </div>
      <div class="card">
        <div class="eyebrow" style={{ marginBottom: 6 }}>Personnages et figures</div>
        <ul class="m-list">{w.figures.map(([n, d]) => <li class="small"><b>{n}</b> : {d}</li>)}</ul>
      </div>
      <div class="card">
        <div class="eyebrow" style={{ marginBottom: 6 }}>Axes pour la dissertation</div>
        {w.axes.map(([a, d]) => <div style={{ marginBottom: 8 }}><b class="small">{a}</b><p class="small" style={{ margin: '2px 0 0' }}>{d}</p></div>)}
      </div>
      <div class="card">
        <div class="eyebrow" style={{ marginBottom: 6 }}>Passages à connaître</div>
        <p class="tiny muted" style={{ marginTop: 0 }}>Pour chacun, relève dans ton édition une ou deux phrases courtes et la page : touche « + » pour l’ajouter à ton carnet.</p>
        <div class="list">
          {w.passages.map((p) => {
            const n = cits.filter((c) => c.passage === p).length;
            return (
              <div class="list-item">
                <div class="grow small">{p}</div>
                {n > 0 && <span class="chip done">{n}</span>}
                <button class="btn icon ghost" aria-label={`Ajouter une citation : ${p}`} onClick={() => setAdd({ work: id, passage: p })}><Icon name="plus" size={17} /></button>
              </div>
            );
          })}
        </div>
      </div>
      <a class="btn outline" href={`#/philo/cit/${id}`}><Icon name="note" size={16} /> Mes citations de {w.author} ({cits.length})</a>
      {add && <CitationEditor init={add} onClose={() => setAdd(null)} />}
    </div>
  );
}

// ------------------------------------------------------------------ sujet et exercices

/** Vérifications automatiques d'une introduction (repères, pas une note). */
export function introAutoChecks(text, s) {
  const t = norm(text);
  const th = THEME[s.theme];
  const authors = th.works.map((id) => norm(PHILO_WORKS[id].author.split(' ').pop()));
  // sujet-citation : seule la citation entre guillemets doit être recopiée
  const q = s.sujet.match(/«([^»]+)»/);
  const subj = norm(q ? q[1] : s.sujet);
  const subjWords = subj.split(' ').filter((w) => w.length > 3);
  const quoted = subjWords.length && subjWords.filter((w) => t.includes(w)).length / subjWords.length >= 0.7;
  const first = norm(text.split(/[.!?]/)[0] || '');
  return {
    accroche: text.trim().length > 0 && !/^(de tout temps|depuis (toujours|la nuit des temps|l aube)|aujourd hui plus que jamais)/.test(first),
    citation: !!quoted,
    analyse: s.mots.filter(([m]) => t.includes(norm(m).split(' ').slice(-1)[0])).length >= Math.min(2, s.mots.length),
    problematique: /\?/.test(text),
    oeuvres: authors.every((a) => t.includes(a)),
    plan: /(dans un premier temps|tout d abord|d abord|premierement|nous verrons|nous montrerons|ensuite|dans un second temps|enfin|dans un dernier temps)/.test(t),
  };
}

function Subject({ s }) {
  const st = useStore();
  const [kind, setKind] = useState(null);
  const [model, setModel] = useState(false);
  const tries = (st.kv.philo || []).filter((x) => !x.deleted && x.sujetId === s.id).sort((a, b) => b.ts - a.ts);
  const [open, setOpen] = useState(null);
  if (kind) return <Exercise s={s} kind={kind} onDone={(a) => { setKind(null); setOpen(a.id); }} onQuit={() => setKind(null)} />;
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/philo">Dissertation</Back>
          <div class="eyebrow">{THEME[s.theme].icon} {THEME[s.theme].name}</div>
          <h1>Sujet</h1>
        </div>
      </div>
      <div class="card ph-sujet"><p>{s.sujet}</p></div>
      <div>
        <div class="section-title"><h2>S’entraîner</h2></div>
        <div class="stack" style={{ gap: 8 }}>
          {Object.entries(KINDS).map(([k, v]) => (
            <button class="th-mode" onClick={() => setKind(k)}>
              <span class="row" style={{ gap: 8 }}><Icon name={v.icon} size={17} /><b>{v.label}</b><span class="tiny faint">· {v.dur / 60} min</span></span>
              <span class="tiny muted">{v.help}</span>
            </button>
          ))}
        </div>
      </div>
      <button class="btn outline" onClick={() => setModel((m) => !m)}><Icon name={model ? 'eyeoff' : 'bulb'} size={16} /> {model ? 'Cacher le corrigé' : 'Voir l’analyse, la problématique et le plan'}</button>
      {model && <ModelAnswer s={s} />}
      {tries.length > 0 && (
        <div>
          <div class="section-title"><h2>Tes essais</h2></div>
          <div class="stack" style={{ gap: 8 }}>
            {tries.map((a) => <Attempt a={a} s={s} open={open === a.id} onToggle={() => setOpen(open === a.id ? null : a.id)} />)}
          </div>
        </div>
      )}
    </div>
  );
}

export function ModelAnswer({ s }) {
  return (
    <div class="card ph-model">
      <div class="eyebrow" style={{ marginBottom: 6 }}>Les mots du sujet</div>
      <ul class="m-list">{s.mots.map(([m, d]) => <li class="small"><b>{m}</b> : {d}</li>)}</ul>
      <div class="eyebrow" style={{ margin: '12px 0 6px' }}>Une problématique possible</div>
      <p class="small" style={{ margin: 0 }}><i>{s.problematique}</i></p>
      <div class="eyebrow" style={{ margin: '12px 0 6px' }}>Un plan possible</div>
      {s.plan.map(([t, sp], i) => (
        <div style={{ marginBottom: 8 }}>
          <b class="small">{['I', 'II', 'III'][i]}. {t}</b>
          <ul class="m-list">{sp.map((x) => <li class="small">{x}</li>)}</ul>
        </div>
      ))}
      <div class="eyebrow" style={{ margin: '12px 0 6px' }}>Pièges</div>
      <ul class="m-list">{s.pieges.map((x) => <li class="small">{x}</li>)}</ul>
      <p class="tiny faint" style={{ margin: '8px 0 0' }}>Ce n’est qu’un plan possible : d’autres sont aussi bons s’ils répondent au sujet avec les trois œuvres.</p>
    </div>
  );
}

function Exercise({ s, kind, onDone, onQuit }) {
  const K = KINDS[kind];
  const dk = draftKey(s.id, kind);
  const saved = readDraft(dk);
  const [text, setText] = useState(saved?.text || '');
  const [chrono, setChrono] = useState(saved?.chrono ?? true);
  const clock = useEssayTimer(saved);
  const save = useDraftSaver((x) => writeDraft(dk, x), () => ({ text, chrono, secs: clock.secs() }), [text, chrono]);
  const left = K.dur - clock.secs();
  const finish = () => {
    if (!text.trim()) return;
    const a = savePhiloAttempt({
      sujetId: s.id, theme: s.theme, kind, text,
      secs: clock.secs(),
      auto: kind === 'intro' ? introAutoChecks(text, s) : undefined,
    });
    save.stop();
    writeDraft(dk, null);
    toast({ icon: '📝', title: 'Essai enregistré', text: 'Compare avec le corrigé, coche ta grille, ou demande la correction à Gemini.' });
    onDone(a);
  };
  const n = words(text);
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back onClick={() => { if (!text.trim()) onQuit(); else ask('Quitter ? Ton brouillon reste gardé sur cet appareil.', { yes: 'Quitter', no: 'Continuer' }, onQuit); }}>Sujet</Back>
          <div class="eyebrow">{K.label}</div>
          <h1 class="ph-h1">{s.sujet}</h1>
        </div>
      </div>
      <div class="row wrap" style={{ gap: 8 }}>
        {chrono
          ? <span class={`timer ${left < 0 ? 'warn' : ''}`}><Icon name="clock" size={15} /> {mmss(left)}</span>
          : <span class="tiny faint">Sans chrono</span>}
        {chrono && (clock.on
          ? <button class="btn ghost small" onClick={() => { clock.pause(); save(); }}>Pause</button>
          : <button class="btn outline small" onClick={clock.start}><Icon name="play" size={14} /> {clock.secs() ? 'Reprendre' : 'Démarrer'}</button>)}
        {chrono && clock.secs() > 0 && <button class="btn ghost small" onClick={() => { clock.reset(); save(); }}>Remettre à zéro</button>}
        <button class="btn ghost small" onClick={() => setChrono((c) => !c)}>{chrono ? 'Couper le chrono' : 'Chrono'}</button>
        <span class="grow" />
        <span class="tiny faint">{n} mot{n > 1 ? 's' : ''}</span>
      </div>
      <p class="tiny muted" style={{ margin: 0 }}>{K.help}</p>
      <textarea class="field ph-ta" rows={kind === 'probl' ? 10 : 16} value={text} onInput={(e) => { clock.start(); setText(e.currentTarget.value); }}
        placeholder={kind === 'probl' ? 'Les mots du sujet…\n\nLa tension…\n\nProblématique : …?' : kind === 'plan' ? 'I. …\n  A. … (exemple : …)\n  B. …\nII. …' : 'Ton introduction…'} />
      <button class="btn primary block" disabled={!text.trim()} onClick={finish}><Icon name="check" size={17} /> J’ai fini : voir la correction</button>
    </div>
  );
}

function Attempt({ a, s, open, onToggle }) {
  const K = KINDS[a.kind];
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const checks = { ...(a.auto || {}), ...(a.self || {}) };
  const toggle = (k) => savePhiloAttempt({ ...a, self: { ...(a.self || {}), [k]: !checks[k] } });
  const ask = async () => {
    setBusy(true); setErr('');
    try {
      const th = THEME[s.theme];
      const ai = await correctPhilo({ sujet: s.sujet, kind: a.kind, text: a.text, works: th.works.map((id) => `${PHILO_WORKS[id].author}, ${PHILO_WORKS[id].title.split(' (')[0]}`), theme: th.name });
      savePhiloAttempt({ ...a, ai, note20: ai.note20 });
    } catch (e) { setErr(String(e?.message || e)); }
    finally { setBusy(false); }
  };
  return (
    <div class="card">
      <button class="row ph-head" onClick={onToggle} aria-expanded={open}>
        <Icon name={K.icon} size={16} />
        <b class="small grow">{K.label} · {prettyDay(dayKey(a.ts))}</b>
        {typeof a.note20 === 'number' && <span class="chip done">{fmtNote(a.note20)}/20</span>}
        <Icon name="chevron" size={15} />
      </button>
      {open && (
        <div class="stack" style={{ gap: 10, marginTop: 10 }}>
          <pre class="ph-text">{a.text}</pre>
          <p class="tiny faint" style={{ margin: 0 }}>{plural(words(a.text), 'mot')}{a.secs ? ` · ${Math.round(a.secs / 60)} min` : ''}</p>
          {a.kind === 'intro' && (
            <div>
              <div class="eyebrow" style={{ marginBottom: 6 }}>Grille de l’introduction</div>
              {INTRO_CHECKS.map(([k, label]) => (
                <label class="row ph-check" style={{ gap: 8 }}>
                  <input type="checkbox" checked={!!checks[k]} onChange={() => toggle(k)} />
                  <span class="small grow">{label}</span>
                  {a.auto && k in a.auto && !(a.self && k in a.self) && <span class="tiny faint">{a.auto[k] ? 'repéré' : 'non repéré'}</span>}
                </label>
              ))}
              <p class="tiny faint" style={{ margin: '4px 0 0' }}>Repérage automatique indicatif : corrige les cases toi-même.</p>
            </div>
          )}
          {a.ai ? <AiReport ai={a.ai} /> : (
            <div class="row wrap" style={{ gap: 8 }}>
              {getGeminiKey()
                ? <button class="btn outline small" disabled={busy} onClick={ask}>{busy ? <><span class="spinner" /> Correction…</> : <><Icon name="sparkle" size={15} /> Correction par Gemini</>}</button>
                : <a class="btn ghost small th-wrap" href="#/settings?p=ia"><Icon name="key" size={15} /> Ajoute ta clé Gemini pour une correction détaillée</a>}
            </div>
          )}
          {err && <p class="small warn" style={{ margin: 0 }}>{err}</p>}
          <ModelAnswer s={s} />
          <button class="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => { undoable('Essai supprimé', () => deletePhiloAttempt(a.id)); }}><Icon name="trash" size={15} /> Supprimer</button>
        </div>
      )}
    </div>
  );
}

function AiReport({ ai }) {
  return (
    <div class="card tint">
      <div class="row" style={{ gap: 8 }}>
        <b class="grow">Correction Gemini</b>
        <span class="chip done">{fmtNote(ai.note20)}/20</span>
      </div>
      {ai.bilan && <p class="small" style={{ margin: '6px 0 0' }}>{ai.bilan}</p>}
      {ai.pointsForts.length > 0 && <><div class="eyebrow" style={{ margin: '10px 0 4px' }}>Points forts</div><ul class="m-list">{ai.pointsForts.map((x) => <li class="small">{x}</li>)}</ul></>}
      {ai.remarques.length > 0 && (
        <>
          <div class="eyebrow" style={{ margin: '10px 0 4px' }}>À améliorer</div>
          {ai.remarques.map((r) => (
            <div class="ph-rem">
              {r.extrait && <div class="tiny"><span class="faint">« {r.extrait} »</span></div>}
              <div class="small"><b>{r.probleme}</b></div>
              {r.conseil && <div class="small muted">{r.conseil}</div>}
            </div>
          ))}
        </>
      )}
      {ai.exemple && <><div class="eyebrow" style={{ margin: '10px 0 4px' }}>Piste de réécriture</div><p class="small" style={{ margin: 0 }}><i>{ai.exemple}</i></p></>}
      <p class="tiny faint" style={{ margin: '8px 0 0' }}>Note indicative, à confronter à la grille et au corrigé ({ai.model}).</p>
    </div>
  );
}

// ------------------------------------------------------------------ carnet de citations

function CitationEditor({ init, onClose }) {
  const [c, setC] = useState({ work: init.work || 'platon', passage: init.passage || '', text: init.text || '', page: init.page || '', comment: init.comment || '', id: init.id });
  const set = (k) => (e) => setC({ ...c, [k]: e.currentTarget.value });
  const save = () => {
    if (!c.text.trim()) return;
    saveCitation(c);
    toast({ icon: '🔖', title: init.id ? 'Citation modifiée' : 'Citation ajoutée', text: 'Tu la réviseras à trous.' });
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <h3>{init.id ? 'Modifier la citation' : 'Nouvelle citation'}</h3>
      <label class="tiny faint">Œuvre</label>
      <select class="field" value={c.work} onChange={set('work')}>
        {PHILO_THEMES.map((t) => <optgroup label={t.name}>{t.works.map((id) => <option value={id}>{PHILO_WORKS[id].author}</option>)}</optgroup>)}
      </select>
      <label class="tiny faint">Citation exacte, recopiée de ton édition</label>
      <textarea class="field" rows={3} maxLength={600} value={c.text} onInput={set('text')} placeholder="Une phrase courte, mot pour mot" />
      <div class="row" style={{ gap: 8 }}>
        <div class="grow"><label class="tiny faint">Passage</label><input class="field" maxLength={120} value={c.passage} onInput={set('passage')} placeholder="ex. la nuit d’orage" /></div>
        <div style={{ width: 90 }}><label class="tiny faint">Page</label><input class="field" maxLength={12} value={c.page} onInput={set('page')} /></div>
      </div>
      <label class="tiny faint">Ce qu’elle permet de montrer</label>
      <textarea class="field" rows={2} maxLength={400} value={c.comment} onInput={set('comment')} placeholder="ex. l’œuvre comme rivale ; utile pour « l’œuvre dévore son créateur »" />
      <div class="row" style={{ gap: 8, marginTop: 8 }}>
        <button class="btn ghost grow" onClick={onClose}>Annuler</button>
        <button class="btn primary grow" disabled={!c.text.trim()} onClick={save}>Enregistrer</button>
      </div>
    </Sheet>
  );
}

function Citations({ work }) {
  const s = useStore();
  const [edit, setEdit] = useState(null);
  const [only, setOnly] = useState(work && PHILO_WORKS[work] ? work : '');
  const all = (s.kv.citations || []).filter((c) => !c.deleted);
  const list = all.filter((c) => !only || c.work === only).sort((a, b) => (a.work + a.passage).localeCompare(b.work + b.passage));
  const due = dueCitations(all).length;
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/philo">Dissertation</Back>
          <div class="eyebrow">Français-philo</div>
          <h1>Carnet de citations</h1>
        </div>
      </div>
      <div class="row wrap" style={{ gap: 8 }}>
        <button class="btn primary" onClick={() => setEdit({ work: only || 'platon' })}><Icon name="plus" size={16} /> Ajouter</button>
        {due > 0 && <a class="btn outline" href="#/philo/rev"><Icon name="flip" size={16} /> Réviser ({due})</a>}
      </div>
      <div class="row wrap" style={{ gap: 6 }}>
        <button class={`chip-btn ${!only ? 'on' : ''}`} onClick={() => setOnly('')}>Toutes ({all.length})</button>
        {Object.entries(PHILO_WORKS).map(([id, w]) => <button class={`chip-btn ${only === id ? 'on' : ''}`} onClick={() => setOnly(id)}>{w.author.split(' ').pop()} ({all.filter((c) => c.work === id).length})</button>)}
      </div>
      {list.length === 0 && <div class="card"><p class="small muted" style={{ margin: 0 }}>Aucune citation pour l’instant. Ouvre une fiche d’œuvre : chaque « passage à connaître » a un bouton pour en ajouter une. Vise dix à quinze citations courtes par œuvre.</p></div>}
      {list.map((c) => (
        <div class="card ph-cit">
          <div class="tiny faint">{PHILO_WORKS[c.work]?.author}{c.passage ? ` · ${c.passage}` : ''}{c.page ? ` · p. ${c.page}` : ''}</div>
          <p class="ph-quote">« {c.text} »</p>
          {c.comment && <p class="tiny muted" style={{ margin: 0 }}>{c.comment}</p>}
          <div class="row" style={{ gap: 6, marginTop: 6 }}>
            <span class="tiny faint grow">{c.reps ? `revue ${c.reps} fois · prochaine ${c.due <= Date.now() ? 'aujourd’hui' : prettyDay(dayKey(c.due))}` : 'pas encore révisée'}</span>
            <button class="btn icon ghost" aria-label="Modifier" onClick={() => setEdit(c)}><Icon name="edit" size={15} /></button>
            <button class="btn icon ghost" aria-label="Supprimer" onClick={() => { undoable('Citation supprimée', () => deleteCitation(c.id)); }}><Icon name="trash" size={15} /></button>
          </div>
        </div>
      ))}
      {edit && <CitationEditor init={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

/** Cache environ un mot sur trois parmi les mots longs (au moins un). */
export function cloze(text, seed = 1) {
  const parts = String(text).split(/(\s+)/);
  const idx = parts.map((p, i) => (/[\p{L}]{4,}/u.test(p) ? i : -1)).filter((i) => i >= 0);
  let r = seed;
  const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  const k = Math.max(1, Math.round(idx.length / 3));
  const hide = new Set([...idx].sort(() => rnd() - 0.5).slice(0, k));
  return parts.map((p, i) => ({ t: p, hidden: hide.has(i) }));
}

function Review() {
  const s = useStore();
  const [queue] = useState(() => dueCitations(s.kv.citations || []).sort(() => Math.random() - 0.5).slice(0, 20));
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [ok, setOk] = useState(0);
  const c = queue[i];
  const parts = useMemo(() => (c ? cloze(c.text, (c.reps || 0) + c.text.length) : []), [c?.id]);
  const grade = (good) => {
    const ivl = good ? Math.min(120, Math.max(2, Math.round((c.ivl || 1) * 2.5))) : 1;
    saveCitation({ ...c, ivl, reps: (c.reps || 0) + 1, due: Date.now() + (good ? ivl : 1) * DAY - 3600000 });
    if (good) setOk((n) => n + 1);
    setShown(false); setI(i + 1);
  };
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/philo/cit">Carnet</Back>
          <div class="eyebrow">Révision à trous</div>
          <h1>Citations</h1>
        </div>
      </div>
      {!c ? (
        <div class="card">
          <h3 style={{ margin: 0 }}>{queue.length ? 'Révision terminée' : 'Rien à réviser'}</h3>
          <p class="small muted">{queue.length ? `${ok}/${queue.length} citations sues.` : 'Toutes tes citations sont à jour. Ajoutes-en de nouvelles depuis les fiches d’œuvres.'}</p>
          <a class="btn primary" href="#/philo">Retour</a>
        </div>
      ) : (
        <div class="card">
          <div class="tiny faint">{i + 1}/{queue.length} · {PHILO_WORKS[c.work]?.author}{c.passage ? ` · ${c.passage}` : ''}</div>
          {c.comment && <p class="tiny muted" style={{ margin: '4px 0 0' }}>{c.comment}</p>}
          <p class="ph-quote" style={{ fontSize: '1.05em' }}>« {parts.map((p) => (p.hidden && !shown ? <span class="ph-hole">{'_'.repeat(Math.min(12, p.t.length))}</span> : p.hidden ? <b class="ph-found">{p.t}</b> : p.t))} »</p>
          {!shown
            ? <button class="btn primary block" onClick={() => setShown(true)}>Voir la citation</button>
            : (
              <div class="row" style={{ gap: 8 }}>
                <button class="btn outline grow" onClick={() => grade(false)}>À revoir</button>
                <button class="btn primary grow" onClick={() => grade(true)}>Je la savais</button>
              </div>
            )}
        </div>
      )}
    </div>
  );
}
