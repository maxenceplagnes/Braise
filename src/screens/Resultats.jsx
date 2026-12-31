// « Mes résultats » : DS (saisis ou venus de Pronote) et colles (saisies ou venues d'e-colle), matière par matière.
import { useState } from 'preact/hooks';
import { useStore, rescues } from '../lib/store.js';
import { allGrades, avg, GradeChart, subjectsOf } from './Grades.jsx';
import { bySubject, class20 } from '../lib/resultats.js';
import { ecolleConf } from '../lib/ecolleMap.js';
import { guessSubject } from '../lib/timetable.js';
import { conf } from '../lib/pronote.js';
import { parseDay } from '../lib/dates.js';
import { plural } from '../lib/recap.js';
import { RescueCard } from '../components/Rescue.jsx';
import { SubjIco } from '../components/Subject.jsx';
import { Back, Icon, Glyph } from '../components/Icon.jsx';

const fmt = (v) => (v == null ? '—' : (Math.round(v * 10) / 10).toString().replace('.', ','));
const signed = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v))}`;
const nth = (n) => <>{n}<sup>{n === 1 ? 'er' : 'e'}</sup></>;
const WAY = { up: ['▲', 'en progrès'], down: ['▼', 'en baisse'], flat: ['=', 'stable'] };

function Subject({ x, subjOf }) {
  const [open, setOpen] = useState(false);
  const facts = [
    x.nDs > 0 && <span>DS <b>{fmt(x.ds)}</b></span>,
    x.nColles > 0 && <span>Colles <b>{fmt(x.colles)}</b></span>,
    x.gap != null && <span title="Sur les DS dont tu connais la moyenne de classe">Classe <b>{signed(x.gap)}</b></span>,
    x.rank && <span>Dernier rang en DS <b>{nth(x.rank.r)}{x.rank.of ? ` / ${x.rank.of}` : ''}</b></span>,
    x.ec?.cls != null && <span>Classe en colle <b>{fmt(x.ec.cls)}</b></span>,
    x.ec?.rank > 0 && <span>Rang en colle <b>{nth(x.ec.rank)}</b></span>,
  ].filter(Boolean);
  const head = (
    <>
      <SubjIco subj={x} size={34} />
      <span class="grow" style={{ minWidth: 0 }}>
        <b>{x.name}</b>
        {x.way && <span class={`res-way ${x.way}`}>{WAY[x.way][0]} {WAY[x.way][1]}{x.way !== 'flat' && ` (${signed(x.trend)})`}</span>}
      </span>
      <b class="res-avg">{fmt(x.avg ?? x.ec?.avg)}</b>
    </>
  );
  return (
    <div class="card res-subj half">
      {x.list.length ? <button class="res-head" aria-expanded={open} onClick={() => setOpen(!open)}>{head}<Icon name="chevron" size={16} style={{ transform: open ? 'rotate(-90deg)' : 'rotate(90deg)' }} /></button> : <div class="res-head">{head}</div>}
      <div class="res-facts small">{facts}</div>
      {open && (
        <div class="res-more">
          {x.list.length > 1 && <GradeChart grades={x.list} subjOf={subjOf} />}
          <div class="list">
            {x.list.slice().reverse().map((g) => (
              <a class="list-item" href={g.src === 'grade' ? `#/stats?tab=grades&edit=${encodeURIComponent(g.id)}` : '#/colles?s=suivi'}>
                <span class="grow" style={{ minWidth: 0 }}><span class="small art-title">{g.title || (g.kind === 'colle' ? 'Colle' : 'DS')}</span>
                  <span class="tiny faint">{g.kind === 'colle' ? 'Colle' : 'Note'} · {parseDay(g.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}{class20(g) != null ? ` · classe ${fmt(class20(g))}` : ''}</span></span>
                <b class="small">{fmt(g.v20)}</b>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Source({ href, ic, name, on, error, last }) {
  return (
    <a class="list-item" href={href}>
      <span class="tile-ic"><Glyph e={ic} /></span>
      <span class="grow" style={{ minWidth: 0 }}><b class="small">{name}</b>
        <span class="tiny faint" style={{ display: 'block' }}>{!on ? 'Tes notes arrivent toutes seules' : error ? 'À vérifier' : last ? `À jour le ${new Date(last).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : 'Relié'}</span></span>
      <span class={`chip ${!on ? '' : error ? 'due' : 'mastered'}`}>{!on ? 'Relier' : error ? 'Problème' : 'Relié'}</span>
    </a>
  );
}

export function Resultats() {
  const s = useStore();
  const all = allGrades(s), subs = subjectsOf(s), ec = ecolleConf(), pn = conf();
  const res = (ec.acc && ec.res ? ec.res : []).map((r) => ({ ...r, subject: guessSubject(r.name) }));
  const rows = bySubject(subs, all, res), subjOf = (id) => subs.find((x) => x.id === id) || { name: id, color: '#8a8f9c' };
  const up = rows.filter((x) => x.way === 'up').sort((a, b) => b.trend - a.trend), down = rows.filter((x) => x.way === 'down').sort((a, b) => a.trend - b.trend);
  const ds = all.filter((g) => g.kind !== 'colle'), colles = all.filter((g) => g.kind === 'colle'), redo = rescues(s).length;
  return (
    <div class="stack fit">
      <div class="page-head"><div><Back href="#/stats?tab=grades">Notes</Back><div class="eyebrow">Visible par toi seul</div><h1>Mes résultats</h1></div></div>
      {rows.length === 0 ? (
        <div class="card center">
          <h2>Pas encore de note</h2>
          <p class="muted small">Relie Pronote et e-colle ci-dessous, ou saisis ta première note.</p>
          <a class="btn primary" href="#/stats?tab=grades"><Icon name="plus" size={17} /> Ajouter une note</a>
        </div>
      ) : (
        <>
          {all.length > 0 && (
            <div class="stats res-top">
              <div class="stat"><span>Moyenne</span><b>{fmt(avg(all))}</b><em>{plural(all.length, 'note')}</em></div>
              <div class="stat"><span>DS</span><b>{fmt(avg(ds))}</b><em>{ds.length ? plural(ds.length, 'note') : 'aucune note'}</em></div>
              <div class="stat"><span>Colles</span><b>{fmt(avg(colles))}</b><em>{colles.length ? plural(colles.length, 'note') : 'aucune note'}</em></div>
            </div>
          )}
          {(up.length > 0 || down.length > 0) && (
            <div class="card res-move">
              {up.length > 0 && <div><span class="res-way up">▲ Ça monte</span><span>{up.map((x) => x.name).join(', ')}</span></div>}
              {down.length > 0 && <div><span class="res-way down">▼ Ça baisse</span><span>{down.map((x) => x.name).join(', ')}</span></div>}
              <p class="tiny faint">Tes dernières notes comparées aux précédentes, DS et colles à part.</p>
            </div>
          )}
          {redo > 0 && <><div class="section-title"><h2>À reprendre</h2></div><RescueCard max={4} back="#/resultats" /></>}
          <div class="section-title"><h2>Par matière</h2><a class="small" href="#/stats?tab=grades">Ajouter une note</a></div>
          {rows.map((x) => <Subject x={x} subjOf={subjOf} key={x.id} />)}
        </>
      )}
      <div class="section-title"><h2>D’où viennent tes notes</h2></div>
      <div class="card" style={{ padding: '6px 14px' }}>
        <div class="list">
          <Source href="#/pronote" ic="📝" name="Pronote" on={!!pn.acc} error={pn.error} last={pn.lastOk} />
          <Source href="#/ecolle" ic="🎤" name="e-colle" on={!!ec.acc} error={ec.error} last={ec.lastOk} />
        </div>
      </div>
    </div>
  );
}
