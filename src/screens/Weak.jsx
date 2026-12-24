// Carte des points faibles : les 5 notions à retravailler en priorité (avec de
// quoi s'y mettre tout de suite) et la carte de tous les chapitres.
import { useMemo, useState } from 'preact/hooks';
import { exName } from '../lib/library.js';
import { useStore, getState, programmes, programmeChapters } from '../lib/store.js';
import { weakPoints, summary, cardLabel } from '../lib/weak.js';
import { MathText } from '../components/MathText.jsx';
import { Icon, Glyph } from '../components/Icon.jsx';
import { SubjIco } from '../components/Subject.jsx';

const LEVEL = {
  high: { label: 'Priorité', cls: 'wk-high' },
  mid: { label: 'À revoir', cls: 'wk-mid' },
  low: { label: 'Léger', cls: 'wk-low' },
  ok: { label: 'Solide', cls: 'wk-ok' },
  new: { label: 'Pas commencé', cls: 'wk-new' },
};

export function useWeak() {
  const s = useStore();
  return useMemo(() => weakPoints(getState(), { programmes, programmeChapters }), [s.srs, s.cardSrs, s.kv.colles, s.library, s.cards, s.today]);
}

const rowTitle = (r) => (r.chapter ? `${r.chapter.label}${r.chapter.title ? ` · ${r.chapter.title}` : ''}` : `${r.prog.num ? `Colle ${r.prog.num} · ` : ''}${r.prog.title}`);
const BACK = encodeURIComponent('#/stats?tab=weak');

function Actions({ r, compact }) {
  const exIds = r.ex.slice(0, 6).map((x) => x.ex.id);
  const cardIds = r.cards.slice(0, 15).map((x) => x.card.id);
  const realProg = r.demos.find((d) => !d.prog.virtual)?.prog;
  return (
    <div class="row wrap" style={{ gap: 8, marginTop: compact ? 8 : 12 }}>
      {exIds.length > 0 && <a class={`btn primary ${compact ? 'small' : ''}`} href={`#/drill?ids=${exIds.map(encodeURIComponent).join(',')}&t=${encodeURIComponent(r.chapter?.title || r.chapter?.label || 'Points faibles')}&back=${BACK}`}><Icon name="play" size={14} fill stroke={0} /> Retravailler {exIds.length} exercice{exIds.length > 1 ? 's' : ''}</a>}
      {cardIds.length > 0 && <a class={`btn outline ${compact ? 'small' : ''}`} href={`#/review/${encodeURIComponent(r.subjectId)}?ids=${cardIds.map(encodeURIComponent).join(',')}&back=${BACK}`}><Icon name="cards" size={15} /> Revoir {cardIds.length} carte{cardIds.length > 1 ? 's' : ''}</a>}
      {realProg && <a class={`btn outline ${compact ? 'small' : ''}`} href={`#/prog/${encodeURIComponent(realProg.id)}`}><Icon name="mic" size={15} /> Démonstrations</a>}
      {!compact && r.chapter && <a class="btn ghost small" href={`#/chapter/${encodeURIComponent(r.chapter.key)}`}><Icon name="book" size={15} /> Le chapitre</a>}
    </div>
  );
}

function WeakRow({ r, rank, subj }) {
  const [open, setOpen] = useState(rank === 1);
  const lv = LEVEL[r.level];
  return (
    <div class={`card wk-row ${lv.cls}`}>
      <button class="wk-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span class="wk-rank">{rank}</span>
        <span class="grow" style={{ minWidth: 0 }}>
          <span class="tiny faint">{subj?.name || r.subjectId}</span>
          <b class="wk-title">{rowTitle(r)}</b>
          <span class="small muted">{summary(r)}</span>
        </span>
        <span class={`wk-badge ${lv.cls}`}>{lv.label}</span>
        <Icon name="back" size={16} style={{ transform: open ? 'rotate(90deg)' : 'rotate(-90deg)', transition: 'transform .2s', flex: 'none' }} />
      </button>
      {open && (
        <div class="wk-body">
          <ul class="wk-items">
            {r.demos.slice(0, 4).map((d) => <li><span class="wk-ic"><Glyph e="🎤" /></span><span class="grow"><MathText text={d.demo.title || ''} /></span><em>{d.why}</em></li>)}
            {r.ex.slice(0, 4).map((x) => <li><span class="wk-ic"><Glyph e="📝" /></span><a class="grow" href={`#/ex/${encodeURIComponent(x.ex.id)}`}>{x.ex.label ? exName(x.ex) : `Exercice ${x.ex.num}${x.ex.title ? ` · ${x.ex.title}` : ''}`}</a><em>{x.why}</em></li>)}
            {r.cards.slice(0, 4).map((x) => <li><span class="wk-ic"><Glyph e="🃏" /></span><span class="grow"><MathText text={cardLabel(x.card)} /></span><em>{x.why}</em></li>)}
          </ul>
          {(r.ex.length > 4 || r.cards.length > 4 || r.demos.length > 4) && <div class="tiny faint">… et {Math.max(0, r.ex.length - 4) + Math.max(0, r.cards.length - 4) + Math.max(0, r.demos.length - 4)} autre(s)</div>}
          <Actions r={r} />
        </div>
      )}
    </div>
  );
}

function ChapterMap({ list, subjects }) {
  const bySubj = subjects.map((sb) => ({ sb, rows: list.filter((r) => r.subjectId === sb.id && r.chapter).sort((a, b) => a.chapter.label.localeCompare(b.chapter.label, 'fr', { numeric: true })) })).filter((g) => g.rows.length);
  if (!bySubj.length) return null;
  return (
    <div>
      <div class="section-title"><h2>Carte de tes chapitres</h2></div>
      <div class="wk-legend tiny">
        {['high', 'mid', 'low', 'ok', 'new'].map((k) => <span><i class={LEVEL[k].cls} /> {LEVEL[k].label}</span>)}
      </div>
      {bySubj.map(({ sb, rows }) => (
        <div style={{ marginTop: 12 }}>
          <div class="small" style={{ fontWeight: 800, marginBottom: 8 }}><SubjIco subj={sb} /> {sb.name}</div>
          <div class="wk-map">
            {rows.map((r) => (
              <a class={`wk-tile ${LEVEL[r.level].cls}`} href={`#/chapter/${encodeURIComponent(r.chapter.key)}`} title={`${rowTitle(r)} — ${summary(r) || LEVEL[r.level].label}`}>
                <b>{r.chapter.label}</b>
                <span>{r.chapter.title || ''}</span>
                <em>{r.total ? `${Math.round(r.mastery * 100)} % solide` : '—'}</em>
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Onglet complet (Statistiques › Points faibles). */
function MistakesLink({ subject }) {
  const n = useStore((s) => (s.kv.mistakes || []).filter((m) => !m.deleted && !m.solved && (!subject || m.subjectId === subject)).length);
  return (
    <a class="card click row mk-link" href={`#/erreurs${subject ? `?s=${encodeURIComponent(subject)}` : ''}`}>
      <span class="tile-ic"><Glyph e="📓" /></span>
      <div class="grow"><b>Carnet d’erreurs</b><div class="small muted">{n ? `${n} erreur${n > 1 ? 's' : ''} à ne plus refaire` : 'Note ce qui coince pour ne pas le refaire en DS'}</div></div>
      <Icon name="back" size={18} style={{ transform: 'rotate(180deg)' }} />
    </a>
  );
}

export function WeakPanel({ subject = null }) {
  const s = useStore();
  const { list, top: top0 } = useWeak();
  const filt = (r) => !subject || r.subjectId === subject;
  const top = subject ? list.filter((r) => r.score > 0 && filt(r)).slice(0, 5) : top0;
  const subjects = s.kv.subjects.filter((x) => !subject || x.id === subject);
  return (
    <div class="wk-cols">
      <div class="stack">
        <MistakesLink subject={subject} />
        <div class="section-title"><h2>À retravailler en priorité</h2><span class="tiny faint">exercices, cartes et colles croisés</span></div>
        {top.length ? top.map((r, i) => <WeakRow r={r} rank={i + 1} subj={s.kv.subjects.find((x) => x.id === r.subjectId)} />) : (
          <div class="card welcome">
            <h3>Aucun point faible repéré 💪</h3>
            <p class="small muted">Epsilon repère tout seul ce qui coince : exercices ratés ou difficiles, corrigés consultés, cartes oubliées, démonstrations mal sues en colle. Fais ta séance du jour et quelques colles, la carte se remplira.</p>
          </div>
        )}
      </div>
      <ChapterMap list={list.filter(filt)} subjects={subjects} />
    </div>
  );
}

/** Bloc de l'accueil : les 3 premiers points faibles. */
export function WeakHome() {
  const s = useStore();
  const { top } = useWeak();
  if (!top.length) return null;
  return (
    <>
      <div class="section-title"><h2>Tes points faibles</h2><a class="link small" href="#/stats?tab=weak">Tout voir</a></div>
      <div class="card" style={{ padding: '6px 14px' }}>
        <div class="list">
          {top.slice(0, 3).map((r, i) => (
            <a class="list-item wk-mini" href="#/stats?tab=weak">
              <span class={`wk-dot ${LEVEL[r.level].cls}`}>{i + 1}</span>
              <div class="grow" style={{ minWidth: 0 }}>
                <div class="small" style={{ fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{rowTitle(r)}</div>
                <div class="tiny faint" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.kv.subjects.find((x) => x.id === r.subjectId)?.short || r.subjectId} · {summary(r)}</div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </>
  );
}
