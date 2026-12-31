// Gammes → Physique → Tableau périodique : tableau interactif (fiche de chaque élément,
// familles, mode « cache »), progression par élément, séries d'entraînement et jeu
// « Placer dans le tableau ».
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, getState, addGammeResult, recordElement } from '../lib/store.js';
import { ELEMENTS, FAMILIES, FAMILY, BY_SYM, electronConfig, SCOPES, scopeOf, MNEMOS, COLUMN_FACTS } from '../data/elements.js';
import { ELEMENT_MODES, pickElements, isMastered, masteryOf } from '../lib/elements.js';
import { gammesHx } from '../lib/shop.js';
import { Tiles } from '../components/Columns.jsx';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { Confetti } from '../components/Toasts.jsx';
import { mascotSay } from '../components/Mascot.jsx';

const SCOPE_KEY = 'braise-el-scope';
const useScope = () => {
  const [scope, set] = useState(() => localStorage.getItem(SCOPE_KEY) || '36');
  return [scope, (v) => { set(v); localStorage.setItem(SCOPE_KEY, v); }];
};
const fmtMass = (e) => (e.synthetic ? `[${Math.round(e.mass)}]` : String(e.mass).replace('.', ','));

/** Le tableau : 18 colonnes + numéros de période, bloc f en dessous. */
export function PTable({ inScope, onPick, selected, hide, revealed, mastery, highlight, marks = {}, blank = false }) {
  const cell = (e) => {
    const on = inScope(e);
    const row = e.f != null ? (e.period === 6 ? 10 : 11) : e.period + 1;
    const col = (e.f != null ? 3 + e.f : e.group) + 1;
    const mark = marks[e.sym];
    const showSym = mark || (!blank && (!hide || revealed?.has(e.sym)));
    const dim = !on || (highlight && e.fam !== highlight);
    return (
      <button
        class={`pt-cell ${on ? '' : 'off'} ${dim ? 'dim' : ''} ${selected === e.sym ? 'sel' : ''} ${mark || ''} ${isMastered(mastery?.[e.sym]) && !blank ? 'ms' : ''} ${showSym ? '' : 'hid'}`}
        style={{ gridRow: row, gridColumn: col, '--fc': FAMILY[e.fam].color }}
        disabled={!on && blank}
        onClick={() => onPick?.(e)}
        aria-label={showSym ? `${e.name} (${e.sym})` : `Case ${e.period}-${e.group}`}
        data-sym={e.sym}>
        {!blank && <span class="pt-z">{e.z}</span>}
        <span class="pt-s">{showSym ? e.sym : ''}</span>
      </button>
    );
  };
  return (
    <div class="ptable-wrap">
      <div class="ptable">
        {Array.from({ length: 18 }, (_, i) => <span class="pt-g" style={{ gridRow: 1, gridColumn: i + 2 }}>{i + 1}</span>)}
        {Array.from({ length: 7 }, (_, i) => <span class="pt-p" style={{ gridRow: i + 2, gridColumn: 1 }}>{i + 1}</span>)}
        <span class="pt-fh" style={{ gridRow: 7, gridColumn: 4 }}>*</span>
        <span class="pt-fh" style={{ gridRow: 8, gridColumn: 4 }}>**</span>
        <span class="pt-gap" style={{ gridRow: 9, gridColumn: '1 / -1' }} />
        <span class="pt-fh" style={{ gridRow: 10, gridColumn: 3 }}>*</span>
        <span class="pt-fh" style={{ gridRow: 11, gridColumn: 3 }}>**</span>
        {ELEMENTS.map(cell)}
      </div>
    </div>
  );
}

function Detail({ e, m }) {
  const c = electronConfig(e.z);
  const f = FAMILY[e.fam];
  return (
    <div class="card el-detail" style={{ '--fc': f.color }}>
      <div class="el-big">
        <span class="el-big-z">{e.z}</span>
        <b class="el-big-s">{e.sym}</b>
        <span class="el-big-m">{fmtMass(e)}</span>
      </div>
      <div class="grow el-info">
        <h2>{e.name}</h2>
        <span class="el-fam">{f.name}</span>
        <div class="tiny muted">Période {e.period} · {e.f != null ? (e.period === 6 ? 'lanthanide' : 'actinide') : `colonne ${e.group}`} · bloc {e.block}</div>
        <div class="tiny muted">M = {fmtMass(e)} g·mol⁻¹{e.synthetic ? ' (aucun isotope stable)' : ''}</div>
        <div class="el-conf small">{e.z <= 36 ? c.full : c.short}</div>
        {e.z <= 36 && e.z > 2 && <div class="tiny faint">soit {c.short}</div>}
        {c.exception && <div class="tiny el-ex">Exception : Klechkowski prévoit {c.klech}</div>}
        {c.valence != null && <div class="tiny muted">{c.valence} électron{c.valence > 1 ? 's' : ''} de valence</div>}
        <div class="tiny" style={{ marginTop: 4 }}>{isMastered(m) ? '✓ Maîtrisé' : m?.n ? `En cours : ${m.ok}/${m.n} bonnes réponses` : <span class="faint">Pas encore travaillé</span>}</div>
      </div>
    </div>
  );
}

export function Elements() {
  const s = useStore();
  const mastery = s.kv.elements || {};
  const [scope, setScope] = useScope();
  const sc = scopeOf(scope);
  const [sel, setSel] = useState('H');
  const [hide, setHide] = useState(false);
  const [revealed, setRevealed] = useState(() => new Set());
  const [hl, setHl] = useState(null);
  const prog = masteryOf(scope, mastery);
  const pick = (e) => {
    setSel(e.sym);
    if (hide) setRevealed((x) => { const n = new Set(x); n.add(e.sym); return n; });
  };
  const e = BY_SYM[sel];
  return (
    <div class="stack el-page">
      <div class="page-head">
        <div>
          <Back href="#/gammes?tab=physique">Physique express</Back>
          <h1>Tableau périodique</h1>
        </div>
      </div>
      <div class="card tint row el-prog" style={{ gap: 12 }}>
        <span class="gm-sum-ic"><Glyph e="⚛️" /></span>
        <div class="grow small">
          <b>{prog.mastered} / {prog.total} éléments maîtrisés</b>
          <div class="progress" style={{ margin: '6px 0 2px' }}><div style={{ width: `${(prog.mastered / prog.total) * 100}%` }} /></div>
          <div class="tiny muted">Un élément est maîtrisé après 3 bonnes réponses d’affilée. Les séries reviennent surtout sur les autres.</div>
        </div>
      </div>
      <div class="seg wide-seg">{SCOPES.map((x) => <button class={scope === x.id ? 'on' : ''} onClick={() => setScope(x.id)}>{x.name}</button>)}</div>
      <div class="row wrap" style={{ gap: 6 }}>
        <button class={`chip-btn ${hide ? 'on' : ''}`} onClick={() => { setHide(!hide); setRevealed(new Set()); }}><Glyph e="🙈" /> Cacher les symboles</button>
        {hide && <span class="tiny faint">Touche une case pour la retourner.</span>}
      </div>
      <PTable inScope={sc.test} onPick={pick} selected={sel} hide={hide} revealed={revealed} mastery={mastery} highlight={hl} />
      {e && (!hide || revealed.has(e.sym)) && <Detail e={e} m={mastery[e.sym]} />}
      <div class="el-legend">
        {FAMILIES.map((f) => <button class={`el-leg ${hl === f.id ? 'on' : ''}`} style={{ '--fc': f.color }} onClick={() => setHl(hl === f.id ? null : f.id)}><i />{f.short}</button>)}
      </div>

      <div class="section-title"><h2>S’entraîner</h2><span class="small faint">{sc.name} · 10 questions</span></div>
      <Tiles class="gm-grid" min={240}>
        {ELEMENT_MODES.map((m) => (
          <a class="gm-tile" href={m.id === 'pos' ? `#/gammes/placer?scope=${scope}` : `#/gammes/run?src=e:${m.id}:${scope}&n=10`}>
            <span class="gm-ic"><Glyph e={m.icon} /></span>
            <b>{m.name}</b>
            <span class="tiny faint">{m.desc}</span>
          </a>
        ))}
      </Tiles>

      <div class="section-title"><h2>Pour retenir</h2></div>
      <div class="card stack el-mnemo" style={{ gap: 10 }}>
        {MNEMOS.map((m) => (
          <div>
            <div class="tiny faint" style={{ fontWeight: 800 }}>{m.label} · {m.syms.join(' ')}</div>
            <div class="small"><i>{m.text}</i></div>
          </div>
        ))}
        {COLUMN_FACTS.map((f) => <div class="small"><b>Colonne {f.col}.</b> {f.text}</div>)}
        <div class="small"><b>Règle de Klechkowski.</b> Les sous-couches se remplissent par n + ℓ croissant, et à n + ℓ égal par n croissant : 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p… Exceptions à connaître : Cr ([Ar] 4s¹ 3d⁵) et Cu ([Ar] 4s¹ 3d¹⁰).</div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------ placer dans le tableau
const PLACE_N = 10;
export function PlaceQuiz({ query }) {
  const scope = query.get('scope') || '36';
  const sc = scopeOf(scope);
  const list = useMemo(() => ELEMENTS.filter(sc.test), [scope]);
  const asked = useRef(new Set());
  const draw = () => {
    const [e] = pickElements(list, getState().kv.elements || {}, 1, asked.current);
    asked.current.add(e.sym);
    return e;
  };
  const [cur, setCur] = useState(() => draw());
  const [marks, setMarks] = useState({});
  const [done, setDone] = useState(false);
  const [st, setSt] = useState({ ok: 0, total: 0, miss: [] });
  const [end, setEnd] = useState(null);
  const t0 = useRef(Date.now());
  useEffect(() => {
    document.body.classList.add('session-mode');
    return () => document.body.classList.remove('session-mode');
  }, []);
  const next = (nst) => {
    if (nst.total >= PLACE_N) return finish(nst);
    setCur(draw()); setMarks({}); setDone(false);
  };
  const tap = (e) => {
    if (done || !sc.test(e)) return;
    const good = e.sym === cur.sym;
    recordElement(cur.sym, good);
    const nst = { ok: st.ok + (good ? 1 : 0), total: st.total + 1, miss: good ? st.miss : [...st.miss, { want: cur, got: e }] };
    setSt(nst);
    setMarks(good ? { [cur.sym]: 'good' } : { [cur.sym]: 'good', [e.sym]: 'bad' });
    setDone(true);
    if (good) setTimeout(() => next(nst), 800);
  };
  const finish = (x) => {
    const before = gammesHx(getState().kv.gammes);
    addGammeResult({ src: `e:pos:${scope}`, mode: `n${PLACE_N}`, ok: x.ok, total: x.total, sec: Math.round((Date.now() - t0.current) / 1000) });
    const gain = gammesHx(getState().kv.gammes) - before;
    setEnd({ ...x, gain });
    mascotSay(x.ok >= 9 ? 'great' : x.ok >= 5 ? 'ok' : 'tough', { ok: x.ok, total: x.total, kind: 'gamme' });
  };
  if (end) {
    return (
      <div class="celebrate">
        {end.ok >= 9 && <Confetti />}
        <div class="pop gm-big">{end.ok >= 9 ? '📍' : end.ok >= 5 ? '👍' : '💪'}</div>
        <h1>{end.ok} / {end.total} bien placés</h1>
        <p class="muted">Tableau périodique · {sc.name}{end.gain > 0 ? ` · +${end.gain} HX` : ''}</p>
        {end.miss.length > 0 && (
          <div class="gm-mistakes">
            <div class="section-title"><h2>À revoir</h2><span class="small faint">{end.miss.length}</span></div>
            {end.miss.map((m) => (
              <div class="card gm-mis small">
                <b>{m.want.name} ({m.want.sym})</b> : période {m.want.period}, {m.want.f != null ? (m.want.period === 6 ? 'lanthanides' : 'actinides') : `colonne ${m.want.group}`}
                <div class="tiny muted">Tu as touché la case de {m.got.name} ({m.got.sym}).</div>
              </div>
            ))}
          </div>
        )}
        <div class="stack" style={{ maxWidth: 360, margin: '20px auto 0' }}>
          <a class="btn primary big" href={`#/gammes/placer?scope=${scope}&r=${Date.now()}`}>Rejouer</a>
          <a class="btn outline" href="#/gammes/elements">Tableau périodique</a>
        </div>
      </div>
    );
  }
  const wrong = done && marks[cur.sym] && Object.keys(marks).length > 1;
  return (
    <div class="quiz el-place">
      <div class="session-top">
        <a class="btn icon ghost" href="#/gammes/elements" aria-label="Quitter"><Icon name="close" /></a>
        <div class="progress"><div style={{ width: `${(st.total / PLACE_N) * 100}%` }} /></div>
        <span class="quiz-meta">{Math.min(st.total + 1, PLACE_N)}/{PLACE_N}</span>
      </div>
      <div class="row between" style={{ marginBottom: 6 }}>
        <span class="eyebrow">Placer · {sc.name}</span>
        <span class="quiz-score">✓ {st.ok}{st.total > st.ok ? <span class="faint"> · ✗ {st.total - st.ok}</span> : null}</span>
      </div>
      <div class="card quiz-q el-ask" key={cur.sym}><span>Où se trouve <b>{cur.name}</b> ({cur.sym})&nbsp;?</span></div>
      <PTable inScope={sc.test} onPick={tap} blank marks={marks} />
      {wrong && (
        <div class="card quiz-fb rise">
          <div class="small"><b>{cur.name}</b> : période {cur.period}, {cur.f != null ? (cur.period === 6 ? 'lanthanides' : 'actinides') : `colonne ${cur.group}`} (Z = {cur.z}).</div>
          <button class="btn primary" style={{ marginTop: 12, width: '100%' }} onClick={() => next(st)}>Suivant <Icon name="chevron" size={16} /></button>
        </div>
      )}
    </div>
  );
}
