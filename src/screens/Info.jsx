// Informatique commune (ITC) : fiches de cours, exercices Python corrigés par des tests qui
// tournent sur l'appareil (Python complet dans un fil à part, hors ligne une fois chargé),
// requêtes SQL sur une petite base, et bacs à sable Python et SQL.
import { askDelete } from '../lib/ask.js';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, saveItc, toast } from '../lib/store.js';
import { ITC_CHAPTERS, ITC_BY_ID, SQL_EXERCISES, SQL_SCHEMA, SQL_TABLES, SQL_COURS } from '../data/itc.js';
import { pyState, onPyState, bootPython, runPython, testPython, runSql, stopPython } from '../lib/python.js';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { plural } from '../lib/recap.js';

const ORDER = [...ITC_CHAPTERS.flatMap((c) => c.exercises.map((e) => e.id)), ...SQL_EXERCISES.map((e) => e.id)];
const draftKey = (id) => `braise-itc-draft:${id}`;
const readDraft = (id) => { try { return localStorage.getItem(draftKey(id)); } catch { return null; } };
const writeDraft = (id, v) => { try { if (v == null) localStorage.removeItem(draftKey(id)); else localStorage.setItem(draftKey(id), v); } catch { /* stockage plein */ } };
const chapterOf = (id) => ITC_CHAPTERS.find((c) => c.exercises.some((e) => e.id === id));
const exHref = (id) => (ITC_BY_ID[id]?.sql ? `#/info/q/${id}` : `#/info/x/${id}`);

export function Info({ arg, sub }) {
  if (arg === 'x' && ITC_BY_ID[sub] && !ITC_BY_ID[sub].sql) return <PyExercise ex={ITC_BY_ID[sub]} key={sub} />;
  if (arg === 'q' && ITC_BY_ID[sub]?.sql) return <SqlExercise ex={ITC_BY_ID[sub]} key={sub} />;
  if (arg === 'c' && ITC_CHAPTERS.some((c) => c.id === sub)) return <Chapter ch={ITC_CHAPTERS.find((c) => c.id === sub)} />;
  if (arg === 'sql') return <SqlChapter />;
  if (arg === 'bac') return <PySandbox />;
  if (arg === 'sqlbac') return <SqlSandbox />;
  return <Hub />;
}

/** Texte avec des `bouts de code` entre accents graves. */
export function Md({ text, tag = 'span' }) {
  const Tag = tag;
  const parts = String(text).split('`');
  return <Tag>{parts.map((p, i) => (i % 2 ? <code class="itc-code">{p}</code> : p))}</Tag>;
}

function useItc() {
  const s = useStore();
  return useMemo(() => new Map((s.kv.itc || []).map((x) => [x.id, x])), [s.kv.itc]);
}

function usePy() {
  const [st, setSt] = useState(pyState());
  useEffect(() => onPyState(setSt), []);
  return st;
}

function PyStatus({ autoBoot = true }) {
  const st = usePy();
  useEffect(() => { if (autoBoot && pyState() === 'idle') bootPython().catch(() => {}); }, []);
  if (st === 'ready') return null;
  if (st === 'error') {
    return (
      <div class="warn row" style={{ gap: 10 }}>
        <span class="grow small">Python n’a pas pu démarrer (connexion coupée pendant le premier chargement ?).</span>
        <button class="btn small outline" onClick={() => bootPython().catch(() => {})}><Icon name="refresh" size={15} /> Réessayer</button>
      </div>
    );
  }
  if (st === 'loading') {
    return (
      <div class="itc-boot row" style={{ gap: 10 }}>
        <span class="spinner" />
        <span class="small muted">Chargement de Python… La première fois, environ 12 Mo sont téléchargés, puis tout marche hors ligne.</span>
      </div>
    );
  }
  return null;
}

// ------------------------------------------------------------------ accueil

function Hub() {
  const done = useItc();
  const okCount = (ids) => ids.filter((id) => done.get(id)?.ok).length;
  const total = ORDER.length, ok = okCount(ORDER);
  const next = ORDER.find((id) => !done.get(id)?.ok) || ORDER[0];
  const last = [...done.values()].filter((x) => ITC_BY_ID[x.id]).sort((a, b) => (b.ts || 0) - (a.ts || 0))[0];
  const row = (c) => {
    const ids = c.exercises.map((e) => e.id), n = okCount(ids);
    return (
      <a class="list-item" href={`#/info/c/${c.id}`}>
        <span class="itc-ic"><Glyph e={c.icon} /></span>
        <div class="grow" style={{ minWidth: 0 }}>
          <div class="small"><b>{c.title}</b></div>
          <div class="tiny faint">{plural(ids.length, 'exercice')}</div>
        </div>
        <span class={`chip ${n === ids.length ? 'done' : n ? 'due' : 'new'}`}>{n}/{ids.length}</span>
      </a>
    );
  };
  const sqlIds = SQL_EXERCISES.map((e) => e.id), sqlOk = okCount(sqlIds);
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/outils?s=info">Outils</Back>
          <div class="eyebrow">Informatique commune (ITC)</div>
          <h1>Python & SQL</h1>
        </div>
      </div>

      <div class="card itc-hero">
        <div class="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <span class="deck-ic big-ic itc-big"><Glyph e="🐍" /></span>
          <div class="grow">
            <h3>Coder pour de vrai, corrigé tout de suite</h3>
            <p class="small muted" style={{ marginTop: 4 }}>
              Écris tes fonctions : des tests les vérifient aussitôt, comme le ferait un correcteur. Python tourne sur ton appareil (aucun code n’est envoyé),
              et même sans réseau une fois chargé. Le programme d’ITC de MPSI, plus dictionnaires, programmation dynamique et SQL (2e année).
            </p>
          </div>
        </div>
        <div class="itc-bar" style={{ marginTop: 12 }}><span style={{ width: `${(ok / total) * 100}%` }} /></div>
        <p class="tiny muted" style={{ margin: '6px 0 0' }}>{ok}/{total} exercices réussis</p>
        <div class="row wrap" style={{ marginTop: 12, gap: 8 }}>
          <a class="btn primary" href={exHref(last && !last.ok ? last.id : next)}><Icon name="play" size={16} fill stroke={0} /> {ok || last ? 'Continuer' : 'Commencer'}</a>
          <a class="btn outline" href="#/info/bac"><Icon name="edit" size={16} /> Bac à sable Python</a>
          <a class="btn ghost" href="#/info/sqlbac"><Icon name="doc" size={16} /> Bac à sable SQL</a>
        </div>
      </div>

      <div>
        <div class="section-title"><h2>1re année</h2></div>
        <div class="card" style={{ padding: '4px 14px' }}><div class="list">{ITC_CHAPTERS.filter((c) => c.year === 1).map(row)}</div></div>
      </div>
      <div>
        <div class="section-title"><h2>2e année</h2><span class="tiny faint">au programme de MP</span></div>
        <div class="card" style={{ padding: '4px 14px' }}>
          <div class="list">
            {ITC_CHAPTERS.filter((c) => c.year === 2).map(row)}
            <a class="list-item" href="#/info/sql">
              <span class="itc-ic"><Glyph e="🗃️" /></span>
              <div class="grow"><div class="small"><b>Bases de données (SQL)</b></div><div class="tiny faint">{sqlIds.length} requêtes</div></div>
              <span class={`chip ${sqlOk === sqlIds.length ? 'done' : sqlOk ? 'due' : 'new'}`}>{sqlOk}/{sqlIds.length}</span>
            </a>
          </div>
        </div>
      </div>
      <p class="tiny faint">Raccourcis de l’éditeur : Tab indente, Entrée garde l’indentation, Ctrl + Entrée lance les tests.</p>
    </div>
  );
}

function Chapter({ ch }) {
  const done = useItc();
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/info">Informatique</Back>
          <div class="eyebrow">{ch.year === 1 ? '1re année' : '2e année'}</div>
          <h1>{ch.title}</h1>
        </div>
      </div>
      <Cours lines={ch.cours} />
      <ExList list={ch.exercises} done={done} />
    </div>
  );
}

function Cours({ lines }) {
  return (
    <div class="card">
      <div class="eyebrow" style={{ marginBottom: 6 }}>L’essentiel</div>
      <ul class="m-list itc-cours">{lines.map((l) => <li><Md text={l} /></li>)}</ul>
    </div>
  );
}

function ExList({ list, done }) {
  return (
    <div>
      <div class="section-title"><h2>Exercices</h2></div>
      <div class="card" style={{ padding: '4px 14px' }}>
        <div class="list">
          {list.map((e, i) => {
            const d = done.get(e.id);
            return (
              <a class="list-item" href={exHref(e.id)}>
                <span class="itc-num">{i + 1}</span>
                <div class="grow" style={{ minWidth: 0 }}>
                  <div class="small"><b>{e.title}</b></div>
                  {d && !d.ok && <div class="tiny faint">{d.tries} essai{d.tries > 1 ? 's' : ''}</div>}
                </div>
                {d?.ok ? <span class="chip done">✓ réussi</span> : d ? <span class="chip due">en cours</span> : <Icon name="chevron" size={16} />}
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ éditeur

const KEYS = ['⇥', ':', '(', ')', '[', ']', '=', '==', '+', '-', '*', '/', '//', '%', '<', '>', '_', "'", '"', ',', '#'];

export function CodeEditor({ value, onInput, onRun, lang = 'py', minRows = 8, label = 'Code Python' }) {
  const ta = useRef(null);
  const esc = useRef(false);
  const lines = value.split('\n').length;
  // remplace [a, b) par txt directement dans le champ (le curseur reste en place, Ctrl+Z marche)
  const replace = (a, b, txt, selA, selB) => {
    const el = ta.current; if (!el) return;
    el.focus();
    el.setSelectionRange(a, b);
    let done = false;
    try { done = !!txt && document.execCommand('insertText', false, txt); } catch { done = false; }
    if (!done) { el.setRangeText(txt, a, b, 'end'); onInput(el.value); }
    if (selA != null) el.setSelectionRange(selA, selB ?? selA);
  };
  const insert = (txt) => { const el = ta.current; if (el) replace(el.selectionStart, el.selectionEnd, txt); };
  const onKey = (e) => {
    const el = e.currentTarget, a = el.selectionStart, b = el.selectionEnd;
    if (e.key === 'Escape') { esc.current = true; return; }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onRun?.(); return; }
    if (e.key === 'Tab' && !esc.current) {
      e.preventDefault();
      const ls = value.lastIndexOf('\n', a - 1) + 1;
      if (e.shiftKey || a !== b) {
        // (dés)indenter toutes les lignes de la sélection
        const le = value.indexOf('\n', b - (b > a && value[b - 1] === '\n' ? 1 : 0));
        const end = le < 0 ? value.length : le;
        const block = value.slice(ls, end).split('\n');
        const out = block.map((l) => (e.shiftKey ? l.replace(/^ {1,4}/, '') : `    ${l}`)).join('\n');
        replace(ls, end, out, ls, ls + out.length);
      } else insert('    ');
      return;
    }
    esc.current = false;
    if (e.key === 'Enter' && !e.shiftKey && lang === 'py') {
      e.preventDefault();
      const ls = value.lastIndexOf('\n', a - 1) + 1;
      const line = value.slice(ls, a);
      let ind = line.match(/^ */)[0];
      if (/:\s*(#.*)?$/.test(line)) ind += '    ';
      insert(`\n${ind}`);
      return;
    }
    if (e.key === 'Backspace' && a === b && lang === 'py') {
      const ls = value.lastIndexOf('\n', a - 1) + 1;
      const before = value.slice(ls, a);
      if (before.length >= 4 && /^ +$/.test(before)) {
        e.preventDefault();
        const k = before.length % 4 || 4;
        replace(a - k, a, '');
      }
    }
  };
  return (
    <div class="itc-editor-wrap">
      <div class="itc-editor">
        <pre class="itc-gutter" aria-hidden="true">{Array.from({ length: Math.max(lines, minRows) }, (_, i) => i + 1).join('\n')}</pre>
        <textarea
          ref={ta} class="itc-ta" value={value} rows={Math.max(lines, minRows)} wrap="off" aria-label={label}
          spellcheck={false} autocapitalize="off" autocomplete="off" autocorrect="off"
          onInput={(e) => onInput(e.currentTarget.value)} onKeyDown={onKey}
        />
      </div>
      <div class="itc-keys" role="toolbar" aria-label="Touches utiles">
        {(lang === 'py' ? KEYS : ['*', ',', '=', "'", '(', ')', '<', '>', ';', '.', '_']).map((k) => (
          <button type="button" class="itc-key" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(k === '⇥' ? '    ' : k)}>{k}</button>
        ))}
      </div>
    </div>
  );
}

export function Console({ text, err }) {
  if (!text && !err) return null;
  return (
    <div class="itc-console">
      {text && <pre>{text}{text.length >= 19990 ? '\n… (sortie coupée)' : ''}</pre>}
      {err && <pre class="itc-err">{err}</pre>}
    </div>
  );
}

const errText = (e) => (e?.stopped ? 'Programme arrêté.' : String(e?.message || e));

// ------------------------------------------------------------------ exercice Python

function nextOf(id, done) {
  const i = ORDER.indexOf(id);
  return ORDER.slice(i + 1).find((x) => !done.get(x)?.ok) || ORDER[i + 1] || null;
}

function PyExercise({ ex }) {
  const done = useItc();
  const rec = done.get(ex.id);
  const ch = chapterOf(ex.id);
  const [code, setCode] = useState(() => readDraft(ex.id) ?? rec?.code ?? ex.start);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null); // { kind: 'test'|'run', data, stdout, err, ms }
  const [sheet, setSheet] = useState(null); // 'hint' | 'sol'
  useEffect(() => { const t = setTimeout(() => writeDraft(ex.id, code === ex.start ? null : code), 300); return () => clearTimeout(t); }, [code]);

  const run = async () => {
    if (busy) return;
    setBusy(true); setRes(null);
    try {
      const r = await runPython(code, 10);
      setRes({ kind: 'run', stdout: r.stdout, err: r.res.error, ms: r.ms });
    } catch (e) { setRes({ kind: 'run', err: errText(e) }); }
    finally { setBusy(false); }
  };
  const test = async () => {
    if (busy) return;
    setBusy(true); setRes(null);
    try {
      const r = await testPython({ code, cases: ex.cases, forbid: ex.forbid || [], rec: ex.rec || '' }, 10);
      const d = r.res;
      const passed = !d.error && d.cases.every((c) => c.ok) && !d.forbidden.length && !d.norec;
      setRes({ kind: 'test', data: d, stdout: r.stdout, ms: r.ms, passed });
      saveItc(ex.id, { ok: !!(rec?.ok || passed), tries: (rec?.tries || 0) + 1, code });
      if (passed) {
        writeDraft(ex.id, null);
        if (!rec?.ok) toast({ icon: '✅', title: 'Exercice réussi', text: ex.title });
      }
    } catch (e) {
      setRes({ kind: 'test', err: errText(e) });
      saveItc(ex.id, { ok: !!rec?.ok, tries: (rec?.tries || 0) + 1, code });
    } finally { setBusy(false); }
  };
  const stop = () => { stopPython(); setBusy(false); };
  const next = nextOf(ex.id, done);

  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href={`#/info/c/${ch.id}`}>{ch.title}</Back>
          <div class="eyebrow">Python · {ch.exercises.findIndex((e) => e.id === ex.id) + 1}/{ch.exercises.length}</div>
          <h1>{ex.title} {rec?.ok && <span class="chip done" style={{ verticalAlign: 'middle' }}>✓ réussi</span>}</h1>
        </div>
      </div>
      <div class="card">
        <Md text={ex.stmt} tag="p" />
        {(ex.forbid?.length > 0 || ex.rec) && (
          <p class="tiny muted" style={{ margin: '8px 0 0' }}>
            {ex.rec && <>Fonction <code class="itc-code">{ex.rec}</code> récursive exigée. </>}
            {ex.forbid?.length > 0 && <>Interdit : {ex.forbid.map((f, i) => <>{i ? ', ' : ''}<code class="itc-code">{f}</code></>)}.</>}
          </p>
        )}
      </div>
      <PyStatus />
      <CodeEditor value={code} onInput={setCode} onRun={test} />
      <div class="row wrap" style={{ gap: 8 }}>
        {busy
          ? <button class="btn outline" onClick={stop}><Icon name="stop" size={16} /> Arrêter</button>
          : <button class="btn primary" onClick={test}><Icon name="check" size={16} /> Tester</button>}
        <button class="btn outline" disabled={busy} onClick={run} title="Exécute ton programme (pour voir tes print)"><Icon name="play" size={15} fill stroke={0} /> Exécuter</button>
        <button class="btn ghost" onClick={() => setSheet('hint')}><Icon name="bulb" size={16} /> Indice</button>
        <button class="btn ghost" onClick={() => setSheet('sol')}><Icon name="eyeoff" size={16} /> Corrigé</button>
        {code !== ex.start && <button class="btn ghost small" onClick={() => { askDelete('Effacer ton code et repartir du début ?', () => { setCode(ex.start); setRes(null); }, 'Effacer'); }}><Icon name="refresh" size={15} /> Repartir</button>}
      </div>
      {busy && pyState() === 'ready' && <p class="tiny muted row" style={{ gap: 8 }}><span class="spinner" /> Exécution…</p>}
      {res && <Results res={res} ex={ex} next={next} />}
      {sheet === 'hint' && <Sheet onClose={() => setSheet(null)}><h3>Indice</h3><Md text={ex.hint} tag="p" /><button class="btn block" onClick={() => setSheet(null)}>Compris</button></Sheet>}
      {sheet === 'sol' && (
        <Sheet onClose={() => setSheet(null)}>
          <h3>Un corrigé possible</h3>
          {!rec?.ok && (rec?.tries || 0) < 2 && <p class="tiny muted">Essaie au moins deux fois avant de regarder : c’est en cherchant qu’on retient.</p>}
          <pre class="itc-sol">{ex.sol}</pre>
          <div class="row" style={{ gap: 8 }}>
            <button class="btn outline grow" onClick={() => { setCode(ex.sol); setSheet(null); }}>Le mettre dans l’éditeur</button>
            <button class="btn grow" onClick={() => setSheet(null)}>Fermer</button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function Results({ res, ex, next }) {
  if (res.kind === 'run') {
    return (
      <div class="card">
        <div class="eyebrow" style={{ marginBottom: 6 }}>Console {res.ms != null && <span class="faint">· {res.ms} ms</span>}</div>
        {!res.stdout && !res.err && <p class="tiny muted" style={{ margin: 0 }}>Rien d’affiché. Ton programme définit sans doute des fonctions sans les appeler : ajoute par exemple un <code class="itc-code">print(…)</code> en bas, ou clique sur « Tester ».</p>}
        <Console text={res.stdout} err={res.err} />
      </div>
    );
  }
  const d = res.data;
  if (!d) return <div class="card"><Console err={res.err} /></div>;
  const nOk = d.cases.filter((c) => c.ok).length;
  return (
    <div class={`card ${res.passed ? 'itc-pass' : ''}`}>
      {res.passed ? (
        <div class="row wrap" style={{ gap: 10 }}>
          <b class="grow"><Glyph e="✅" /> Tous les tests passent.</b>
          {next && <a class="btn primary small" href={exHref(next)}>Exercice suivant →</a>}
        </div>
      ) : d.error ? (
        <><b>Ton programme ne se lance pas.</b><Console err={d.error} /></>
      ) : (
        <b>Tests réussis : {nOk}/{d.cases.length}</b>
      )}
      {d.forbidden?.length > 0 && <p class="warn small" style={{ marginTop: 8 }}>Tu utilises {d.forbidden.map((f) => `« ${f} »`).join(', ')}, interdit ici : le but est de l’écrire toi-même.</p>}
      {d.norec && <p class="warn small" style={{ marginTop: 8 }}>La fonction <code class="itc-code">{ex.rec}</code> doit s’appeler elle-même (récursivité).</p>}
      {!d.error && (
        <div class="itc-cases">
          {d.cases.map((c) => (
            <div class={`itc-case ${c.ok ? 'ok' : 'ko'}`}>
              <span class="itc-mark">{c.ok ? '✓' : '✗'}</span>
              <div class="grow" style={{ minWidth: 0 }}>
                <code class="itc-expr">{c.expr}</code>
                {!c.ok && (c.err
                  ? <div class="tiny itc-err">{c.err}</div>
                  : <div class="tiny">obtenu <code class="itc-code">{c.got}</code> · attendu <code class="itc-code">{c.want}</code></div>)}
              </div>
            </div>
          ))}
        </div>
      )}
      {res.stdout && <><div class="tiny faint" style={{ marginTop: 10 }}>Affichages (print) :</div><Console text={res.stdout} /></>}
    </div>
  );
}

// ------------------------------------------------------------------ bac à sable Python

const BAC_START = '# Écris ce que tu veux, puis « Exécuter ».\ndef carre(x):\n    return x * x\n\nfor k in range(5):\n    print(k, carre(k))\n';

function PySandbox() {
  const [code, setCode] = useState(() => readDraft('bac') ?? BAC_START);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  useEffect(() => { const t = setTimeout(() => writeDraft('bac', code), 300); return () => clearTimeout(t); }, [code]);
  const run = async () => {
    if (busy) return;
    setBusy(true); setRes(null);
    try { const r = await runPython(code, 20); setRes({ stdout: r.stdout, err: r.res.error, ms: r.ms }); }
    catch (e) { setRes({ err: errText(e) }); }
    finally { setBusy(false); }
  };
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/info">Informatique</Back>
          <div class="eyebrow">Python 3 · sur ton appareil</div>
          <h1>Bac à sable</h1>
        </div>
      </div>
      <PyStatus />
      <CodeEditor value={code} onInput={setCode} onRun={run} minRows={12} />
      <div class="row wrap" style={{ gap: 8 }}>
        {busy
          ? <button class="btn outline" onClick={() => { stopPython(); setBusy(false); }}><Icon name="stop" size={16} /> Arrêter</button>
          : <button class="btn primary" onClick={run}><Icon name="play" size={15} fill stroke={0} /> Exécuter</button>}
        <button class="btn ghost small" onClick={() => setRes(null)}>Effacer la console</button>
      </div>
      {res && (
        <div class="card">
          <div class="eyebrow" style={{ marginBottom: 6 }}>Console {res.ms != null && <span class="faint">· {res.ms} ms</span>}</div>
          {!res.stdout && !res.err ? <p class="tiny muted" style={{ margin: 0 }}>Rien d’affiché.</p> : <Console text={res.stdout} err={res.err} />}
        </div>
      )}
      <p class="tiny faint">Bibliothèque standard disponible (math, random, collections, heapq…). <code class="itc-code">input()</code> n’est pas disponible : mets tes données dans des variables. Un programme est arrêté au bout de 20 s.</p>
    </div>
  );
}

// ------------------------------------------------------------------ SQL

function ResultTable({ cols, rows, n }) {
  if (!cols?.length) return <p class="tiny muted">Aucune colonne renvoyée.</p>;
  return (
    <div class="itc-tablewrap">
      <table class="itc-table">
        <thead><tr>{cols.map((c) => <th>{c}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr>{r.map((v) => <td>{v == null ? <i class="faint">NULL</i> : typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : String(v)}</td>)}</tr>)}</tbody>
      </table>
      <div class="tiny faint" style={{ marginTop: 4 }}>{n} ligne{n > 1 ? 's' : ''}{n > rows.length ? ` (les ${rows.length} premières affichées)` : ''}</div>
    </div>
  );
}

function Schema() {
  const [open, setOpen] = useState(null);
  const [data, setData] = useState(null);
  const show = async (t) => {
    if (open === t) { setOpen(null); return; }
    setOpen(t); setData(null);
    try { const r = await runSql({ schema: SQL_SCHEMA, query: `SELECT * FROM ${t}` }); setData(r.res); } catch (e) { setData({ error: errText(e) }); }
  };
  return (
    <div class="card">
      <div class="eyebrow" style={{ marginBottom: 6 }}>La base (un lycée imaginaire)</div>
      {SQL_TABLES.map((t) => (
        <div style={{ marginBottom: 6 }}>
          <button class="btn ghost small itc-tbtn" onClick={() => show(t.name)}>
            <b>{t.name}</b>({t.cols.join(', ')}) <Icon name="chevron" size={14} />
          </button>
          {open === t.name && (data ? (data.error ? <Console err={data.error} /> : <ResultTable {...data} />) : <span class="spinner" />)}
        </div>
      ))}
      <p class="tiny faint" style={{ margin: 0 }}><code class="itc-code">note.id_eleve</code> fait référence à <code class="itc-code">eleve.id</code>. Touche une table pour voir son contenu.</p>
    </div>
  );
}

function SqlChapter() {
  const done = useItc();
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/info">Informatique</Back>
          <div class="eyebrow">2e année</div>
          <h1><Glyph e="🗃️" /> Bases de données (SQL)</h1>
        </div>
      </div>
      <Cours lines={SQL_COURS} />
      <PyStatus autoBoot={false} />
      <Schema />
      <ExList list={SQL_EXERCISES} done={done} />
      <a class="btn outline" href="#/info/sqlbac"><Icon name="doc" size={16} /> Bac à sable SQL</a>
    </div>
  );
}

function SqlExercise({ ex }) {
  const done = useItc();
  const rec = done.get(ex.id);
  const [q, setQ] = useState(() => readDraft(ex.id) ?? rec?.code ?? 'SELECT ');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [sheet, setSheet] = useState(null);
  useEffect(() => { const t = setTimeout(() => writeDraft(ex.id, q === 'SELECT ' ? null : q), 300); return () => clearTimeout(t); }, [q]);
  const run = async () => {
    if (busy || !q.trim()) return;
    setBusy(true); setRes(null);
    try {
      const r = (await runSql({ schema: SQL_SCHEMA, query: q, expected: ex.sol, ordered: !!ex.ordered })).res;
      setRes(r);
      if (!r.error) {
        saveItc(ex.id, { ok: !!(rec?.ok || r.ok), tries: (rec?.tries || 0) + 1, code: q });
        if (r.ok) { writeDraft(ex.id, null); if (!rec?.ok) toast({ icon: '✅', title: 'Requête juste', text: ex.title }); }
      }
    } catch (e) { setRes({ error: errText(e) }); }
    finally { setBusy(false); }
  };
  const i = SQL_EXERCISES.findIndex((e) => e.id === ex.id);
  const next = nextOf(ex.id, done);
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/info/sql">SQL</Back>
          <div class="eyebrow"><Glyph e="🗃️" /> SQL · {i + 1}/{SQL_EXERCISES.length}</div>
          <h1>{ex.title} {rec?.ok && <span class="chip done" style={{ verticalAlign: 'middle' }}>✓ réussi</span>}</h1>
        </div>
      </div>
      <div class="card">
        <p style={{ margin: 0 }}>Écris une requête qui renvoie : <b>{ex.stmt}</b></p>
        {ex.ordered && <p class="tiny muted" style={{ margin: '6px 0 0' }}>L’ordre des lignes compte ici.</p>}
      </div>
      <PyStatus />
      <Schema />
      <CodeEditor value={q} onInput={setQ} onRun={run} lang="sql" minRows={4} label="Requête SQL" />
      <div class="row wrap" style={{ gap: 8 }}>
        <button class="btn primary" disabled={busy} onClick={run}><Icon name="play" size={15} fill stroke={0} /> Exécuter</button>
        <button class="btn ghost" onClick={() => setSheet('hint')}><Icon name="bulb" size={16} /> Indice</button>
        <button class="btn ghost" onClick={() => setSheet('sol')}><Icon name="eyeoff" size={16} /> Corrigé</button>
      </div>
      {res && (
        <div class={`card ${res.ok ? 'itc-pass' : ''}`}>
          {res.error ? <><b>Erreur dans la requête.</b><Console err={res.error} /></> : (
            <>
              {res.ok ? (
                <div class="row wrap" style={{ gap: 10, marginBottom: 8 }}>
                  <b class="grow"><Glyph e="✅" /> C’est exactement le résultat attendu.</b>
                  {next && <a class="btn primary small" href={exHref(next)}>Suivant →</a>}
                </div>
              ) : (
                <p class="small" style={{ marginTop: 0 }}>
                  <b>Pas encore le bon résultat.</b>{' '}
                  {res.order ? 'Les bonnes lignes, mais pas dans le bon ordre (ORDER BY ?).'
                    : `Attendu : ${res.wantN} ligne${res.wantN > 1 ? 's' : ''} et ${res.wantCols} colonne${res.wantCols > 1 ? 's' : ''} ; tu en as ${res.n} et ${res.cols.length}.`}
                </p>
              )}
              <ResultTable {...res} />
            </>
          )}
        </div>
      )}
      {sheet === 'hint' && <Sheet onClose={() => setSheet(null)}><h3>Indice</h3><Md text={ex.hint} tag="p" /><button class="btn block" onClick={() => setSheet(null)}>Compris</button></Sheet>}
      {sheet === 'sol' && (
        <Sheet onClose={() => setSheet(null)}>
          <h3>Une requête possible</h3>
          <pre class="itc-sol">{ex.sol}</pre>
          <p class="tiny muted">D’autres écritures donnent le même résultat : elles sont aussi acceptées.</p>
          <button class="btn block" onClick={() => setSheet(null)}>Fermer</button>
        </Sheet>
      )}
    </div>
  );
}

function SqlSandbox() {
  const [q, setQ] = useState(() => readDraft('sqlbac') ?? 'SELECT classe, COUNT(*)\nFROM eleve\nGROUP BY classe');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  useEffect(() => { const t = setTimeout(() => writeDraft('sqlbac', q), 300); return () => clearTimeout(t); }, [q]);
  const run = async () => {
    if (busy || !q.trim()) return;
    setBusy(true); setRes(null);
    try { setRes((await runSql({ schema: SQL_SCHEMA, query: q })).res); } catch (e) { setRes({ error: errText(e) }); }
    finally { setBusy(false); }
  };
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/info/sql">SQL</Back>
          <div class="eyebrow">SQLite · sur ton appareil</div>
          <h1>Bac à sable SQL</h1>
        </div>
      </div>
      <PyStatus />
      <Schema />
      <CodeEditor value={q} onInput={setQ} onRun={run} lang="sql" minRows={4} label="Requête SQL" />
      <div class="row" style={{ gap: 8 }}>
        <button class="btn primary" disabled={busy} onClick={run}><Icon name="play" size={15} fill stroke={0} /> Exécuter</button>
      </div>
      {res && <div class="card">{res.error ? <Console err={res.error} /> : <ResultTable {...res} />}</div>}
      <p class="tiny faint">La base est recréée à chaque requête : tu peux tout essayer, rien n’est abîmé.</p>
    </div>
  );
}
