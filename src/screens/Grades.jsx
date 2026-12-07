// Notes de DS (et DM, interros, concours blancs) : saisie, moyennes par matière,
// courbe sur 20, à côté des notes de colles.
import { useState } from 'preact/hooks';
import { useStore, getState, saveGrade, deleteGrade, toast, updateSettings, gradeRescue, setGradeRescue, ensurePlan, RESCUE_DAYS } from '../lib/store.js';
import { planningEvents, SUBJECT_INFO } from '../lib/planning.js';
import { addDays, dayKey, parseDay } from '../lib/dates.js';
import { Sheet } from '../components/Toasts.jsx';
import { Icon } from '../components/Icon.jsx';
import { mascotSay } from '../components/Mascot.jsx';

export const GRADE_KINDS = [['ds', 'DS'], ['dm', 'DM'], ['interro', 'Interro'], ['blanc', 'Concours blanc']];
const kindLabel = (k) => GRADE_KINDS.find((x) => x[0] === k)?.[1] || 'Note';
const n20 = (g) => (g.outOf ? (g.value / g.outOf) * 20 : g.value);
const fmt = (v, d = 1) => (v == null || isNaN(v) ? '—' : (Math.round(v * 10 ** d) / 10 ** d).toString().replace('.', ','));
const shortDate = (d) => { const x = parseDay(d); return `${x.getDate()}/${x.getMonth() + 1}`; };
const longDate = (d) => parseDay(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

function subjectsOf(s) {
  const base = s.kv.subjects.map((x) => ({ id: x.id, name: x.name, color: x.color }));
  for (const id of ['maths', 'physique', 'anglais', 'francais', 'si']) if (!base.some((x) => x.id === id)) base.push({ id, name: SUBJECT_INFO[id]?.label || id, color: { francais: '#c0607a', si: '#5f7f99' }[id] || '#8a8f9c' });
  return base;
}

/** Toutes les notes sur 20 : DS saisis + colles notées. */
export function allGrades(s, withColles = true) {
  const ds = (s.kv.grades || []).filter((g) => !g.deleted && g.value != null).map((g) => ({ ...g, v20: n20(g), src: 'grade' }));
  const colles = withColles ? (s.kv.colles || []).filter((c) => !c.deleted && c.kind === 'real' && c.score20 != null).map((c) => ({ id: c.id, subject: c.subject, date: c.date, title: c.title, v20: c.score20, kind: 'colle', coef: 1, src: 'colle' })) : [];
  return [...ds, ...colles].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
const avg = (list) => {
  const w = list.reduce((a, g) => a + (g.coef || 1), 0);
  return w ? list.reduce((a, g) => a + g.v20 * (g.coef || 1), 0) / w : null;
};

export function Grades({ query }) {
  const s = useStore();
  const [withColles, setWithColles] = useState(true);
  const [edit, setEdit] = useState(() => {
    const id = query?.get('edit');
    const old = id && (getState().kv.grades || []).find((g) => g.id === id && !g.deleted);
    if (old) return old;
    const add = query?.get('add');
    if (!add) return null;
    const [subject, date, title] = add.split('|');
    return { kind: 'ds', subject, date, title };
  });
  const subs = subjectsOf(s);
  const all = allGrades(s, withColles);
  const dsOnly = all.filter((g) => g.src === 'grade');
  const subjOf = (id) => subs.find((x) => x.id === id) || { name: SUBJECT_INFO[id]?.label || id, color: '#8a8f9c' };
  const per = subs.map((x) => {
    const list = all.filter((g) => g.subject === x.id);
    const last = list.slice(-3), prev = list.slice(-6, -3);
    return { ...x, n: list.length, avg: avg(list), trend: last.length && prev.length ? avg(last) - avg(prev) : 0 };
  }).filter((x) => x.n);
  // DS passés (planning) sans note
  const today = dayKey();
  const known = new Set((s.kv.grades || []).filter((g) => !g.deleted).map((g) => `${g.subject}|${g.date}`));
  const todo = planningEvents(s.kv, addDays(today, -45), today).filter((e) => e.kind === 'ds' && e.date <= today && !known.has(`${e.subject}|${e.date}`) && !(s.kv.settings.gradeSkip || []).includes(`${e.subject}|${e.date}`)).slice(-4);

  return (
    <div class="stack">
      {todo.length > 0 && (
        <div class="card tint">
          <b class="small">📝 DS à noter</b>
          <div class="stack" style={{ gap: 6, marginTop: 8 }}>
            {todo.map((e) => (
              <div class="row" style={{ gap: 8 }}>
                <span class="grow small">{e.title} · {shortDate(e.date)}</span>
                <button class="btn small primary" onClick={() => setEdit({ kind: 'ds', subject: e.subject, date: e.date, title: e.title })}>Saisir</button>
              </div>
            ))}
          </div>
        </div>
      )}
      <div class="grades-top">
        <div class="stat-big">
          <span class="tiny faint">Moyenne {withColles ? 'DS + colles' : 'des DS'}</span>
          <b>{fmt(avg(all))}<small>/20</small></b>
          <span class="tiny faint">{all.length} note{all.length > 1 ? 's' : ''}{dsOnly.length ? ` · ${dsOnly.length} DS` : ''}</span>
        </div>
        <button class="btn primary" onClick={() => setEdit({ kind: 'ds', date: today })}><Icon name="plus" size={17} /> Ajouter une note</button>
      </div>
      {per.length > 0 && (
        <div class="grade-subjects">
          {per.map((x) => (
            <div class="grade-subj" style={{ '--c': x.color }}>
              <span class="tiny">{x.name}</span>
              <b>{fmt(x.avg)}</b>
              <span class={`tiny ${x.trend > 0.3 ? 'up' : x.trend < -0.3 ? 'down' : 'faint'}`}>{x.trend > 0.3 ? `▲ ${fmt(x.trend)}` : x.trend < -0.3 ? `▼ ${fmt(-x.trend)}` : `${x.n} note${x.n > 1 ? 's' : ''}`}</span>
            </div>
          ))}
        </div>
      )}
      {all.length >= 2 && <div class="card"><GradeChart grades={all} subjOf={subjOf} /></div>}
      <label class="row small" style={{ gap: 8 }}>
        <input type="checkbox" checked={withColles} onChange={(e) => setWithColles(e.target.checked)} /> Compter les notes de colles (saisies dans Colle → Suivi)
      </label>
      {all.length === 0 ? (
        <div class="card center muted small">Aucune note pour l’instant. Ajoute tes notes de DS pour suivre ta progression matière par matière.</div>
      ) : (
        <div class="list">
          {all.slice().reverse().map((g) => {
            const sj = subjOf(g.subject);
            return (
              <button class="list-item grade-row" onClick={() => (g.src === 'grade' ? setEdit(g) : (location.hash = `#/colles?tab=suivi`))}>
                <span class="grade-dot" style={{ background: sj.color }} />
                <div class="grow" style={{ minWidth: 0 }}>
                  <div class="small art-title">{g.title || `${kindLabel(g.kind)} de ${sj.name.toLowerCase()}`}</div>
                  <div class="tiny faint">{g.kind === 'colle' ? 'Colle' : kindLabel(g.kind)} · {shortDate(g.date)}{g.coef && g.coef !== 1 ? ` · coef ${fmt(g.coef)}` : ''}{g.rank ? ` · ${g.rank}${g.rank === 1 ? 'ᵉʳ' : 'ᵉ'}${g.of ? ` / ${g.of}` : ''}` : ''}{g.classAvg != null ? ` · classe ${fmt(g.classAvg)}` : ''}</div>
                  {g.src === 'grade' && (() => { const r = gradeRescue(g, s); return r && <div class="tiny rescue-tag">🔁 {r.chapters.length ? `Rattrapage jusqu’au ${shortDate(r.until)}` : 'Rattrapage : choisis les chapitres'}</div>; })()}
                </div>
                <span class={`chip ${g.v20 >= 14 ? 'mastered' : g.v20 >= 10 ? 'learning' : 'due'}`}>{g.outOf && g.outOf !== 20 ? `${fmt(g.value)}/${fmt(g.outOf)}` : `${fmt(g.v20)}/20`}</span>
              </button>
            );
          })}
        </div>
      )}
      {edit && <GradeSheet g={edit} subs={subs} onClose={() => setEdit(null)} />}
    </div>
  );
}

/** Courbe des notes sur 20, une couleur par matière. */
function GradeChart({ grades, subjOf, height = 170 }) {
  const W = 640, padL = 28, padR = 10, padT = 10, padB = 22;
  const days = grades.map((g) => parseDay(g.date).getTime());
  const t0 = Math.min(...days), t1 = Math.max(...days, t0 + 86400000);
  const x = (d) => padL + ((parseDay(d).getTime() - t0) / (t1 - t0)) * (W - padL - padR);
  const y = (v) => padT + (1 - v / 20) * (height - padT - padB);
  const bySubj = new Map();
  for (const g of grades) { if (!bySubj.has(g.subject)) bySubj.set(g.subject, []); bySubj.get(g.subject).push(g); }
  const ticks = [grades[0].date, grades[Math.floor(grades.length / 2)].date, grades[grades.length - 1].date];
  return (
    <>
      <svg class="grade-chart" viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Évolution des notes sur 20">
        {[0, 10, 20].map((t) => <g><line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} class="viz-grid" /><text x={padL - 6} y={y(t) + 4} class="viz-tick" text-anchor="end">{t}</text></g>)}
        {[...bySubj].map(([id, list]) => {
          const c = subjOf(id).color;
          return (
            <g>
              {list.length > 1 && <path d={list.map((g, i) => `${i ? 'L' : 'M'}${x(g.date)},${y(g.v20)}`).join(' ')} fill="none" stroke={c} stroke-width="2.5" stroke-linejoin="round" opacity=".85" />}
              {list.map((g) => <circle cx={x(g.date)} cy={y(g.v20)} r={g.kind === 'colle' ? 3.5 : 5} fill={g.kind === 'colle' ? 'var(--surface)' : c} stroke={c} stroke-width="2"><title>{`${g.title || subjOf(id).name} · ${fmt(g.v20)}/20 · ${shortDate(g.date)}`}</title></circle>)}
            </g>
          );
        })}
        {[...new Set(ticks)].map((d) => <text x={x(d)} y={height - 5} class="viz-tick" text-anchor="middle">{shortDate(d)}</text>)}
      </svg>
      <div class="legend">{[...bySubj.keys()].map((id) => <span class="tiny"><i style={{ background: subjOf(id).color }} />{subjOf(id).name}</span>)}<span class="tiny faint">● DS · ○ colle</span></div>
    </>
  );
}

/** Chapitres de la bibliothèque travaillés dans les 5 semaines avant le DS (suggestion). */
function workedBefore(s, subject, date) {
  const from = addDays(date, -35);
  const keys = new Set();
  for (const l of s.logs) {
    const d = dayKey(l.ts);
    if (d < from || d > date) continue;
    const it = l.cardId ? s.cards.get(l.cardId) : s.library.exercises.get(l.exId);
    if (it?.subjectId === subject && it.chapterKey) keys.add(it.chapterKey);
  }
  return [...keys];
}

function GradeSheet({ g, subs, onClose }) {
  const s = useStore();
  const chaptersOf = (subject) => s.library.chapters.filter((c) => c.subjectId === subject).sort((a, b) => String(a.num).localeCompare(String(b.num), 'fr', { numeric: true }));
  const [chs, setChs] = useState(() => g.chapters || (g.id ? [] : workedBefore(s, g.subject || 'maths', g.date || dayKey())));
  const [rescueSel, setRescueSel] = useState(null); // null : automatique
  const [f, setF] = useState(() => {
    const init = { kind: 'ds', subject: 'maths', date: dayKey(), title: '', value: '', outOf: 20, coef: 1, rank: '', of: '', classAvg: '', comment: '' };
    for (const k of Object.keys(init)) if (g[k] != null) init[k] = typeof g[k] === 'number' ? String(g[k]).replace('.', ',') : g[k];
    return init;
  });
  const up = (k) => (e) => {
    setF({ ...f, [k]: e.target.value });
    if (!g.id && (k === 'subject' || k === 'date')) setChs(workedBefore(s, k === 'subject' ? e.target.value : f.subject, k === 'date' ? e.target.value : f.date));
  };
  const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
  const val = num(f.value), out = num(f.outOf) || 20;
  const ok = val != null && val >= 0 && val <= out;
  // rattrapage : automatique sous 10/20 (ou nettement sous la moyenne de la classe)
  const v20now = ok ? (val / out) * 20 : null;
  const cAvg = num(f.classAvg);
  const autoWeak = v20now != null && (v20now < 10 || (cAvg != null && v20now < cAvg - 1.5));
  const prevMode = g.rescue || '';
  const rescueOn = rescueSel ?? (prevMode === 'on' ? true : prevMode === 'off' ? false : autoWeak);
  const subjChapters = chaptersOf(f.subject);
  const validChs = chs.filter((k) => subjChapters.some((c) => c.key === k));
  const toggleCh = (k) => setChs(validChs.includes(k) ? validChs.filter((x) => x !== k) : [...validChs, k]);
  const save = () => {
    const rescue = rescueOn === autoWeak ? (rescueSel == null ? (prevMode || undefined) : undefined) : rescueOn ? 'on' : 'off';
    const item = saveGrade({ id: g.id, kind: f.kind, subject: f.subject, date: f.date, title: f.title.trim(), value: val, outOf: out, coef: num(f.coef) || 1, rank: num(f.rank), of: num(f.of), classAvg: num(f.classAvg), comment: f.comment.trim(), chapters: validChs, ...(rescue ? { rescue } : {}) });
    const v20 = n20(item);
    const r = gradeRescue(item, getState());
    const was = g.id && gradeRescue(g, getState());
    if (r || was || (g.chapters || []).length) ensurePlan(true);
    if (r && r.chapters.length) {
      const names = r.chapters.map((k) => getState().library.chapterMap.get(k)?.label || k).join(', ');
      toast({ icon: '🔁', title: `Rattrapage activé : ${fmt(v20)}/20`, text: `${names} remonte${r.chapters.length > 1 ? 'nt' : ''} dans ta séance du jour et tes cartes pendant ${RESCUE_DAYS / 7} semaines.`, duration: 6000 });
    } else toast({ icon: '📝', title: `Note enregistrée : ${fmt(v20)}/20`, duration: 2400 });
    if (!g.id) mascotSay(null, v20 >= 14 ? { mood: 'proud', text: `${fmt(v20)}/20 ! Le travail paie, bravo.` } : v20 >= 10 ? { mood: 'happy', text: 'Une note de plus au compteur. On vise plus haut au prochain DS ?' } : { mood: 'think', text: r && r.chapters.length ? 'Pas facile ce DS. Ses chapitres reviennent dans tes séances : on va combler les trous ensemble.' : 'Pas facile ce DS. Relis le corrigé et note tes erreurs : la prochaine sera meilleure.' });
    onClose();
  };
  const skip = () => { updateSettings({ gradeSkip: [...(s.kv.settings.gradeSkip || []), `${f.subject}|${f.date}`].slice(-40) }); onClose(); };
  return (
    <Sheet onClose={onClose}>
      <h2>{g.id ? 'Modifier la note' : 'Nouvelle note'}</h2>
      <div class="seg" style={{ margin: '6px 0 10px' }}>{GRADE_KINDS.map(([k, l]) => <button class={f.kind === k ? 'on' : ''} onClick={() => setF({ ...f, kind: k })}>{l}</button>)}</div>
      <div class="row" style={{ gap: 10 }}>
        <label class="field grow"><span>Matière</span>
          <select value={f.subject} onChange={up('subject')}>{subs.map((x) => <option value={x.id}>{x.name}</option>)}</select>
        </label>
        <label class="field"><span>Date</span><input type="date" value={f.date} onInput={up('date')} /></label>
      </div>
      <label class="field"><span>Intitulé (facultatif)</span><input value={f.title} onInput={up('title')} placeholder="ex. DS 4 : intégration, équations différentielles" maxLength={100} /></label>
      <div class="row" style={{ gap: 10 }}>
        <label class="field grow"><span>Note</span><input inputMode="decimal" value={f.value} onInput={up('value')} placeholder="13,5" autoFocus /></label>
        <label class="field" style={{ width: 90 }}><span>sur</span><input inputMode="decimal" value={f.outOf} onInput={up('outOf')} /></label>
        <label class="field" style={{ width: 90 }}><span>Coef</span><input inputMode="decimal" value={f.coef} onInput={up('coef')} /></label>
      </div>
      <div class="row" style={{ gap: 10 }}>
        <label class="field grow"><span>Rang (facultatif)</span><input inputMode="numeric" value={f.rank} onInput={up('rank')} placeholder="8" /></label>
        <label class="field grow"><span>sur</span><input inputMode="numeric" value={f.of} onInput={up('of')} placeholder="45" /></label>
        <label class="field grow"><span>Moy. classe</span><input inputMode="decimal" value={f.classAvg} onInput={up('classAvg')} placeholder="9,8" /></label>
      </div>
      {subjChapters.length > 0 && (
        <div class="field grade-chs">
          <span>Chapitres du DS {!g.id && validChs.length > 0 && <span class="tiny faint">(ceux travaillés avant le DS, à corriger si besoin)</span>}</span>
          <div class="row wrap" style={{ gap: 6 }}>
            {subjChapters.map((c) => (
              <button type="button" class={`chip-btn ${validChs.includes(c.key) ? 'on' : ''}`} aria-pressed={validChs.includes(c.key)} onClick={() => toggleCh(c.key)} title={c.title || ''}>
                {validChs.includes(c.key) ? '✓ ' : ''}{c.label}{c.title ? ` · ${c.title.length > 22 ? `${c.title.slice(0, 21)}…` : c.title}` : ''}
              </button>
            ))}
          </div>
          <label class="row rescue-opt">
            <input type="checkbox" checked={rescueOn} onChange={(e) => setRescueSel(e.target.checked)} />
            <span class="small">
              <b>Rattrapage</b> : ces chapitres remontent dans ma séance du jour et mes cartes pendant {RESCUE_DAYS / 7} semaines
              <span class="tiny faint"> {autoWeak ? '(proposé car la note est sous 10 ou sous la moyenne de la classe)' : '(activé d’office sous 10/20)'}</span>
            </span>
          </label>
          {rescueOn && !validChs.length && <span class="tiny" style={{ color: 'var(--rose)' }}>Choisis au moins un chapitre pour le rattrapage.</span>}
        </div>
      )}
      <label class="field"><span>Ce que je retiens (facultatif)</span><textarea rows="2" value={f.comment} onInput={up('comment')} placeholder="ex. perdu des points sur les justifications de convergence" /></label>
      <p class="tiny faint" style={{ margin: '0 0 10px' }}>🔒 Tes notes ne sont visibles que par toi (elles ne sont jamais publiées dans la classe).</p>
      <div class="stack" style={{ gap: 8 }}>
        <button class="btn primary big" disabled={!ok} onClick={save}>{ok ? 'Enregistrer' : val != null && val > out ? `La note dépasse ${fmt(out)}` : 'Indique ta note'}</button>
        {g.id ? <button class="btn ghost small" onClick={() => { deleteGrade(g.id); onClose(); }}><Icon name="trash" size={15} /> Supprimer</button>
          : g.title && <button class="btn ghost small" onClick={skip}>Pas de note pour ce DS</button>}
      </div>
    </Sheet>
  );
}
