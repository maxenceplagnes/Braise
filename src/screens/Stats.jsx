import { useTabBar } from '../lib/tabBar.js';
import { useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { BADGES, FLAME_TIERS, levelFor, isSuccess, isCard, CARDS_FOR_DAY } from '../lib/game.js';
import { RATINGS, CARD_RATINGS, statusOf } from '../lib/srs.js';
import { addDays, parseDay, prettyDay, dayKey } from '../lib/dates.js';
import { Flame } from '../components/Flame.jsx';
import { Stars } from '../components/Stars.jsx';
import { WeakPanel } from './Weak.jsx';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { ColumnChart, LineChart, SegBar, Legend, DataTable } from '../components/Charts.jsx';
import { Grades } from './Grades.jsx';
import { CARD_MIN_SEC, EX_SEC_PER_STAR, FAST_EX_PER_DAY, CARDS_DAY, EX_DAY, FOCUS_DAY, COLLES_PER_DAY, SUSPECT_DAY, SUSPECT_SHARE, PENALTIES } from '../lib/fair.js';
import { SubjIco } from '../components/Subject.jsx';

const PERIODS = [[7, '7 j'], [30, '30 j'], [90, '90 j'], [0, 'Tout']];
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const short = (d) => { const x = parseDay(d); return `${x.getDate()}/${x.getMonth() + 1}`; };
const longDay = (d) => { const x = parseDay(d); return `${x.toLocaleDateString('fr-FR', { weekday: 'long' })} ${x.getDate()} ${MONTHS[x.getMonth()]}`; };
const fmtMin = (sec) => (sec < 3600 ? `${Math.round(sec / 60)} min` : `${Math.floor(sec / 3600)} h ${String(Math.round((sec % 3600) / 60)).padStart(2, '0')}`);
const ST = { mastered: 'var(--st-mastered)', learning: 'var(--st-learning)', due: 'var(--st-due)' };

/** Matière d'une tentative (exercice « maths:3:3.1 », carte « card:maths:… » ou carte perso). */
function subjectOf(l, s) {
  if (l.exId) return l.exId.split(':')[0];
  if (l.cardId?.startsWith('card:')) return l.cardId.split(':')[1];
  return s.cards.get(l.cardId)?.subjectId || (s.kv.userCards || []).find((c) => c.id === l.cardId)?.subjectId || null;
}

function Filters({ subject, setSubject, period, setPeriod, subjects, showPeriod = true }) {
  return (
    <div class="filters">
      <div class="tabs" style={{ padding: '2px 2px 6px' }}>
        <button class={`tab ${subject === null ? 'on' : ''}`} onClick={() => setSubject(null)}>Toutes</button>
        {subjects.map((x) => (
          <button class={`tab ${subject === x.id ? 'on' : ''}`} onClick={() => setSubject(x.id)}><SubjIco subj={x} />{x.short || x.name}</button>
        ))}
      </div>
      {showPeriod && (
        <div class="seg">
          {PERIODS.map(([n, l]) => <button class={period === n ? 'on' : ''} onClick={() => setPeriod(n)}>{l}</button>)}
        </div>
      )}
    </div>
  );
}

// ---------------- Vue d'ensemble ----------------
function Overview({ s, subject, period }) {
  const { game, fair } = s;
  const all = s.logs.filter((l) => subject === null || subjectOf(l, s) === subject);
  const firstDay = s.logs.length ? s.logs[0].ts : Date.now();
  const days = period || Math.max(14, Math.min(365, Math.ceil((Date.now() - firstDay) / 86400000) + 1));
  const from = addDays(s.today, -(days - 1));
  const range = Array.from({ length: days }, (_, i) => addDays(from, i));
  const inRange = all.filter((l) => s.dayOf(l) >= from);
  const ex = inRange.filter((l) => !isCard(l)), cards = inRange.filter(isCard);
  const rate = ex.length ? Math.round((ex.filter(isSuccess).length / ex.length) * 100) : null;
  const solo = ex.filter((l) => isSuccess(l) && !l.usedHint && !l.usedCorrection).length;
  const secs = inRange.reduce((a, l) => a + (l.durationSec || 0), 0);
  const [metric, setMetric] = useState('ex');

  const byDay = new Map(range.map((d) => [d, { ex: 0, cards: 0, ok: 0, sec: 0 }]));
  for (const l of inRange) {
    const b = byDay.get(s.dayOf(l));
    if (!b) continue;
    if (isCard(l)) b.cards++; else { b.ex++; if (isSuccess(l)) b.ok++; }
    b.sec += l.durationSec || 0;
  }
  const focusBy = new Map();
  for (const f of s.kv.focus || []) if (!f.deleted && f.day >= from) focusBy.set(f.day, (focusBy.get(f.day) || 0) + f.min);
  const focusMin = [...focusBy.values()].reduce((a, m) => a + m, 0);
  const every = days <= 14 ? 2 : days <= 31 ? 7 : days <= 90 ? 14 : 30;
  const col = range.map((d) => {
    const b = byDay.get(d);
    const v = metric === 'ex' ? b.ex : metric === 'cards' ? b.cards : metric === 'focus' ? (focusBy.get(d) || 0) : Math.round(b.sec / 60);
    return { label: d, short: short(d), value: v, tip: longDay(d) };
  });
  // réussite glissante sur 7 jours (exercices)
  const line = range.map((d, i) => {
    let n = 0, ok = 0;
    for (let k = Math.max(0, i - 6); k <= i; k++) { const b = byDay.get(range[k]); n += b.ex; ok += b.ok; }
    return { short: short(d), value: n ? (ok / n) * 100 : null, tip: `${longDay(d)} · sur ${n} exercice${n > 1 ? 's' : ''} (7 j)` };
  });

  // maîtrise par chapitre
  const chapters = s.library.chapters.filter((c) => (subject === null || c.subjectId === subject) && (c.exercises.some((e) => e.statement) || c.cards.length));
  const chapRows = chapters.map((ch) => {
    const c = { mastered: 0, learning: 0, due: 0, new: 0, total: 0 };
    for (const e of ch.exercises) if (e.statement) { c[statusOf(s.srs.get(e.id), s.today)]++; c.total++; }
    const k = { mastered: 0, learning: 0, due: 0, new: 0, total: 0 };
    for (const card of s.cards.values()) if (card.chapterKey === ch.key) { k[statusOf(s.cardSrs.get(card.id), s.today)]++; k.total++; }
    return { ch, c, k, subj: s.kv.subjects.find((x) => x.id === ch.subjectId) };
  });

  // par difficulté (sur 5)
  const byStars = [1, 2, 3, 4, 5].map((n) => {
    const ls = ex.filter((l) => l.stars === n);
    return { n, count: ls.length, rate: ls.length ? ls.filter(isSuccess).length / ls.length : 0 };
  });

  // calendrier : 20 dernières semaines
  const weeks = 20;
  const dow = (parseDay(s.today).getDay() + 6) % 7;
  const start = addDays(s.today, -dow - (weeks - 1) * 7);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
  const frozen = new Set(s.kv.frozenDays);
  const dayCount = new Map();
  for (const l of all) { const d = s.dayOf(l); dayCount.set(d, (dayCount.get(d) || 0) + (isCard(l) ? 1 / CARDS_FOR_DAY : 1)); }
  const lv = levelFor(game.xp);

  return (
    <div>
      <div class="stats">
        {s.kv.settings.sober
          ? <div class="stat"><span>Jours de travail</span><b>{game.active.size}</b><em>depuis le début</em></div>
          : <div class="stat"><span>Série actuelle</span><b>🔥 {game.streak}</b><em>record {game.best} j</em></div>}
        <div class="stat"><span>Exercices</span><b>{ex.length}</b><em>{solo} sans aide</em></div>
        <div class="stat"><span>Réussite</span><b>{rate == null ? '—' : `${rate} %`}</b><em>des exercices</em></div>
        <div class="stat"><span>Cartes</span><b>{cards.length}</b><em>{cards.length ? `${Math.round((cards.filter(isSuccess).length / cards.length) * 100)} % sues` : 'révisées'}</em></div>
      </div>

      <div class="card" style={{ marginTop: 14 }}>
        <div class="row between wrap" style={{ gap: 10 }}>
          <div><h3>Activité</h3><div class="tiny faint">{fmtMin(secs)} de travail sur la période{focusMin ? ` · ${fmtMin(focusMin * 60)} de concentration` : ''}</div></div>
          <div class="seg small-seg">
            {[['ex', 'Exercices'], ['cards', 'Cartes'], ['min', 'Minutes'], ['focus', 'Concentration']].map(([k, l]) => <button class={metric === k ? 'on' : ''} onClick={() => setMetric(k)}>{l}</button>)}
          </div>
        </div>
        <div style={{ marginTop: 12 }}><ColumnChart data={col} axisEvery={every} unit={metric === 'min' || metric === 'focus' ? ' min' : ''} /></div>
        <DataTable head={['Jour', 'Exercices', 'Cartes', 'Minutes']} rows={range.filter((d) => byDay.get(d).ex || byDay.get(d).cards).reverse().map((d) => { const b = byDay.get(d); return [longDay(d), b.ex, b.cards, Math.round(b.sec / 60)]; })} />
      </div>

      <div class="card" style={{ marginTop: 14 }}>
        <h3>Taux de réussite</h3>
        <div class="tiny faint">exercices « Réussi » ou « Facile », moyenne glissante sur 7 jours</div>
        {ex.length ? (
          <>
            <div style={{ marginTop: 12 }}><LineChart data={line} /></div>
            <DataTable head={['Jour', 'Réussite (7 j)']} rows={line.map((p, i) => [longDay(range[i]), p.value == null ? '—' : `${Math.round(p.value)} %`]).filter((r) => r[1] !== '—').reverse()} />
          </>
        ) : <p class="small muted">Pas encore d’exercice sur cette période.</p>}
      </div>

      <div class="section-title"><h2>Maîtrise par chapitre</h2></div>
      <div class="card">
        <Legend items={[{ label: 'Maîtrisé / su', color: ST.mastered }, { label: 'En cours', color: ST.learning }, { label: 'À revoir', color: ST.due }, { label: 'Jamais vu', color: 'var(--surface-2)' }]} />
        {chapRows.length === 0 && <p class="small muted">Importe des fiches pour suivre ta progression.</p>}
        <div class="meter-list">
          {chapRows.map(({ ch, c, k, subj }) => (
            <a class="meter-row" href={`#/chapter/${encodeURIComponent(ch.key)}`}>
              <div class="meter-name"><span class="sw" style={{ background: subj?.color }} /><b>{ch.short}</b> <span class="muted">{ch.title || ''}</span></div>
              {c.total > 0 && (
                <div class="meter-line">
                  <span class="meter-kind">Exos</span>
                  <SegBar parts={[{ label: 'Maîtrisés', value: c.mastered, color: ST.mastered }, { label: 'En cours', value: c.learning, color: ST.learning }, { label: 'À revoir', value: c.due, color: ST.due }]} total={c.total} />
                  <span class="meter-fig">{c.mastered}/{c.total}</span>
                </div>
              )}
              {k.total > 0 && (
                <div class="meter-line">
                  <span class="meter-kind">Cartes</span>
                  <SegBar parts={[{ label: 'Sues', value: k.mastered, color: ST.mastered }, { label: 'En cours', value: k.learning, color: ST.learning }, { label: 'À revoir', value: k.due, color: ST.due }]} total={k.total} />
                  <span class="meter-fig">{k.mastered}/{k.total}</span>
                </div>
              )}
            </a>
          ))}
        </div>
      </div>

      <div class="section-title"><h2>Par difficulté</h2><span class="small faint">réussite</span></div>
      <div class="card">
        {byStars.map((r) => (
          <div class="row" style={{ padding: '6px 0' }}>
            <span style={{ width: 92 }}><Stars n={r.n} /></span>
            <div class="grow meter-track"><span style={{ width: `${r.rate * 100}%` }} /></div>
            <span class="small muted" style={{ width: 86, textAlign: 'right' }}>{r.count ? `${Math.round(r.rate * 100)} % · ${r.count}` : '—'}</span>
          </div>
        ))}
        <p class="tiny faint" style={{ margin: '8px 0 0' }}>Les fiches notées sur 3 (●○○) sont ramenées sur 5 : ●○○ = ★★, ●●○ = ★★★, ●●● = ★★★★★.</p>
      </div>

      <div class="section-title"><h2>Calendrier</h2><span class="small faint">❄ = gel utilisé</span></div>
      <div class="card">
        <div class="heat">
          {cells.map((d) => {
            const n = dayCount.get(d) || 0;
            const cls = d > s.today ? 'future' : n >= 4 ? 'l3' : n >= 2 ? 'l2' : n >= 1 ? 'l1' : n > 0 ? 'l0' : frozen.has(d) ? 'ice' : '';
            return <i class={cls} title={`${longDay(d)} : ${Math.round(n * 10) / 10} (1 exercice = ${CARDS_FOR_DAY} cartes)`} />;
          })}
        </div>
        <div class="heat-legend tiny faint">moins <i class="l0" /><i class="l1" /><i class="l2" /><i class="l3" /> plus</div>
      </div>

      <div class="card" style={{ marginTop: 14 }}>
        <div class="row between">
          <div><div class="eyebrow">Niveau</div><h2>Niveau {lv.level}</h2></div>
          <div class="right small muted">{game.xp} XP</div>
        </div>
        <div class="level-bar" style={{ marginTop: 10 }}><div style={{ width: `${lv.progress * 100}%` }} /></div>
        <div class="tiny faint" style={{ marginTop: 6 }}>{lv.max ? 'Niveau 100 : le niveau maximal, bravo !' : `Encore ${lv.toNext} XP pour le niveau ${lv.level + 1}.`} Plus l’exercice est difficile, plus il rapporte ; une carte rapporte 2 XP.</div>
        <FairPlay fair={fair} />
      </div>
    </div>
  );
}

// ---------------- Historique ----------------
function History({ s, subject }) {
  const [type, setType] = useState('all');
  const [limit, setLimit] = useState(14);
  const logs = s.logs.filter((l) => (subject === null || subjectOf(l, s) === subject) && (type === 'all' || (type === 'ex' ? !isCard(l) : isCard(l))));
  const byDay = new Map();
  for (let i = logs.length - 1; i >= 0; i--) {
    const l = logs[i];
    const d = s.dayOf(l);
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(l);
  }
  const dayList = [...byDay.keys()].slice(0, limit);
  const subjectById = new Map(s.kv.subjects.map((x) => [x.id, x]));

  return (
    <div>
      <div class="seg" style={{ marginBottom: 12 }}>
        {[['all', 'Tout'], ['ex', 'Exercices'], ['cards', 'Cartes']].map(([k, l]) => <button class={type === k ? 'on' : ''} onClick={() => setType(k)}>{l}</button>)}
      </div>
      {!dayList.length && (
        <div class="card welcome"><div style={{ fontSize: 40 }}><Glyph e="🕰️" /></div><h2>Rien pour l’instant</h2><p class="muted small">Chaque exercice et chaque révision de cartes apparaîtra ici, jour par jour.</p></div>
      )}
      {dayList.map((d) => {
        const ls = byDay.get(d);
        const exs = ls.filter((l) => !isCard(l));
        const cs = ls.filter(isCard);
        // les cartes sont regroupées par matière (sinon la liste déborde)
        const cardGroups = new Map();
        for (const l of cs) {
          const sid = subjectOf(l, s) || '?';
          const g = cardGroups.get(sid) || { n: 0, ok: 0, sec: 0, last: 0 };
          g.n++; if (isSuccess(l)) g.ok++; g.sec += l.durationSec || 0; g.last = Math.max(g.last, l.ts);
          cardGroups.set(sid, g);
        }
        const secs = ls.reduce((a, l) => a + (l.durationSec || 0), 0);
        return (
          <div>
            <div class="section-title" style={{ marginTop: 18 }}>
              <h3 style={{ fontSize: 'var(--fs-base)', textTransform: 'capitalize' }}>{prettyDay(d, s.today) === "aujourd'hui" ? "Aujourd’hui" : prettyDay(d, s.today) === 'hier' ? 'Hier' : longDay(d)}</h3>
              <span class="tiny faint">{[exs.length && `${exs.length} exo${exs.length > 1 ? 's' : ''}`, cs.length && `${cs.length} carte${cs.length > 1 ? 's' : ''}`, secs >= 60 && fmtMin(secs)].filter(Boolean).join(' · ')}</span>
            </div>
            <div class="card" style={{ padding: '4px 14px' }}>
              <div class="list">
                {exs.map((l) => {
                  const ex = s.library.exercises.get(l.exId);
                  const subj = subjectById.get(subjectOf(l, s));
                  const ch = ex && s.library.chapterMap.get(ex.chapterKey);
                  const r = RATINGS[l.rating];
                  const num = ex?.num || l.exId.split(':').pop();
                  return (
                    <a class="list-item" href={ex?.statement ? `#/ex/${encodeURIComponent(l.exId)}` : undefined}>
                      <span class="hist-time">{new Date(l.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                      <div class="grow">
                        <div class="small" style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          <span class="sw" style={{ background: subj?.color }} /> Exercice {num}{ex?.title ? ` · ${ex.title}` : ''}
                        </div>
                        <div class="tiny faint row" style={{ gap: 8 }}>
                          <span>{ch?.label || ''}</span>
                          {l.stars != null && <Stars n={l.stars} />}
                          {l.usedHint && <span title="Indication utilisée"><Icon name="bulb" size={12} /></span>}
                          {l.usedCorrection && <span title="Correction lue"><Icon name="key" size={12} /></span>}
                          {l.durationSec >= 30 && <span>{fmtMin(l.durationSec)}</span>}
                        </div>
                      </div>
                      <span class={`rate-chip ${r.tone}`}>{r.label}</span>
                    </a>
                  );
                })}
                {[...cardGroups].map(([sid, g]) => {
                  const subj = subjectById.get(sid);
                  return (
                    <a class="list-item" href={`#/deck/${encodeURIComponent(sid)}`}>
                      <span class="hist-time">{new Date(g.last).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                      <div class="grow">
                        <div class="small" style={{ fontWeight: 700 }}><span class="sw" style={{ background: subj?.color }} /> {g.n} carte{g.n > 1 ? 's' : ''} · {subj?.name || 'Cartes'}</div>
                        <div class="tiny faint">{g.sec >= 60 ? fmtMin(g.sec) : 'révision éclair'}</div>
                      </div>
                      <span class={`rate-chip ${g.ok / g.n >= 0.7 ? 'mint' : g.ok / g.n >= 0.4 ? 'lilac' : 'rose'}`}>{Math.round((g.ok / g.n) * 100)} % sues</span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
      {byDay.size > limit && <button class="btn outline" style={{ width: '100%', marginTop: 16 }} onClick={() => setLimit(limit + 14)}>Voir les jours précédents</button>}
      <p class="tiny faint center" style={{ marginTop: 14 }}>Légende des cartes : {CARD_RATINGS.map((r) => r.label).join(' · ')}</p>
    </div>
  );
}

// ---------------- Trophées ----------------
function Trophies({ s }) {
  const { game } = s;
  return (
    <div>
      <div class="sober-hide">
      <div class="section-title" style={{ marginTop: 4 }}><h2>Flammes</h2><span class="small faint">la couleur change avec la série</span></div>
      <div class="tiers">
        {FLAME_TIERS.slice(1).map((t) => {
          const got = game.best >= t.min;
          return (
            <div class={`tier ${got ? '' : 'locked'}`}>
              <Flame tier={t} size={40} animate={got} />
              <div class="tiny" style={{ fontWeight: 800, marginTop: 4 }}>{t.name.replace('Flamme ', '')}</div>
              <div class="tiny faint">{t.unlock || '1 jour'}</div>
            </div>
          );
        })}
      </div>
      <div class="card tint" style={{ marginTop: 14 }}>
        <div class="row"><span style={{ fontSize: 'var(--fs-xl)' }}>❄️</span><div class="small"><b>{game.freezes} gel{game.freezes > 1 ? 's' : ''} de série en réserve</b><div class="muted">Réussir un exercice de difficulté maximale (★★★★★ ou ●●●) en rapporte un, chaque semaine complète aussi (5 max). Ils protègent ta flamme les jours sans travail.</div></div></div>
      </div>
      </div>
      <div class="section-title"><h2>Badges</h2><span class="small faint">{s.badges.length}/{BADGES.length}</span></div>
      <div class="badges">
        {BADGES.map((b) => {
          const got = s.badges.includes(b.id);
          return (
            <div class={`badge ${got ? '' : 'locked'}`}>
              <div class="ic">{b.icon}</div>
              <div class="small" style={{ fontWeight: 800 }}>{b.name}</div>
              <div class="tiny muted">{b.desc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const dayCache = new WeakMap();
const dayOf = (l) => { let d = dayCache.get(l); if (!d) { d = dayKey(l.ts); dayCache.set(l, d); } return d; };

export function Stats({ query }) {
  const s0 = useStore();
  const s = { ...s0, dayOf };
  const [tab, setTab] = useState(() => query?.get('tab') || 'overview');
  const [subject, setSubject] = useState(null);
  const [period, setPeriod] = useState(30);
  const bar = useTabBar(tab);
  return (
    <div>
      <div class="page-head">
        <div>
          <Back href="#/" mobile>Aujourd’hui</Back>
          <div class="eyebrow">Statistiques</div>
          <h1>Ta progression</h1>
        </div>
      </div>
      <div class="subtabs colle-tabs" ref={bar}>
        {[['overview', 'chart', 'Vue d’ensemble'], ['grades', 'note', 'Notes'], ['weak', 'bulb', 'Points faibles'], ['history', 'history', 'Historique'], ['trophies', 'trophy', 'Trophées']].map(([k, ic, l]) => (
          <button class={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon name={ic} size={16} /> {l}</button>
        ))}
      </div>
      {tab !== 'trophies' && tab !== 'grades' && <Filters subject={subject} setSubject={setSubject} period={period} setPeriod={setPeriod} subjects={s.kv.subjects} showPeriod={tab === 'overview'} />}
      {tab === 'overview' && <Overview s={s} subject={subject} period={period} />}
      {tab === 'weak' && <WeakPanel subject={subject} />}
      {tab === 'history' && <History s={s} subject={subject} />}
      {tab === 'trophies' && <Trophies s={s} />}
      {tab === 'grades' && <Grades query={query} />}
    </div>
  );
}

/** Fair-play : ce qui ne compte pas, et les pénalités éventuelles (jamais d'exclusion). */
function FairPlay({ fair }) {
  if (!fair) return null;
  const pen = fair.penalties;
  const fast = [...fair.blocked.values()].filter((r) => r === 'fast').length;
  return (
    <details class={`fair ${pen.length ? 'warn' : ''}`}>
      <summary class="tiny">{pen.length ? `🟨 ${pen.length} pénalité${pen.length > 1 ? 's' : ''} fair-play : −${fair.xpPenalty} XP, −${fair.hxPenalty} HX` : `🤝 Fair-play${fast ? ` · ${fast} action${fast > 1 ? 's' : ''} trop rapide${fast > 1 ? 's' : ''} sans XP` : ' : rien à signaler'}`}</summary>
      <div class="tiny muted stack" style={{ gap: 6, marginTop: 6 }}>
        <span>Pour que le classement reste juste, l’XP et les HX ne se « farment » pas :</span>
        <span><b>Ce qui rapporte moins</b> (jamais une punition, rien ne t’est retiré) :</span>
        <span>• une carte notée en moins de {String(CARD_MIN_SEC).replace('.', ',')} s, ou revue une 2e fois dans la journée, ne rapporte rien ;</span>
        <span>• un exercice compte {EX_SEC_PER_STAR} s par étoile : plus vite, il rapporte tout {FAST_EX_PER_DAY} fois par jour (tu l’as fait sur papier), puis au prorata du temps ; refait dans la journée, seule la meilleure tentative compte ;</span>
        <span>• plusieurs onglets ou appareils en même temps : le temps n’est compté qu’une fois (séances de concentration superposées aussi) ;</span>
        <span>• au-delà de {CARDS_DAY[0]} cartes, {EX_DAY[0]} exercices ou {FOCUS_DAY[0] / 60} h de concentration par jour, c’est moitié prix, et plus rien après {CARDS_DAY[1]} cartes, {EX_DAY[1]} exercices ou {FOCUS_DAY[1] / 60} h ;</span>
        <span>• colles : {COLLES_PER_DAY.practice} simulations et {COLLES_PER_DAY.exam} épreuves par jour (une simulation bâclée en quelques secondes ne compte pas), {COLLES_PER_DAY.real} vraies colles par date.</span>
        <span><b>Carton jaune</b> : seulement pour des actions que l’appli rend impossibles (exercice validé avant la fin des 5 s, carte notée avant même d’avoir vu la réponse), au moins {SUSPECT_DAY} dans la journée et {Math.round(SUSPECT_SHARE * 100)} % de tes actions : −{PENALTIES[0].xp} XP et −{PENALTIES[0].hx} HX ({PENALTIES[1].xp}/{PENALTIES[1].hx} puis {PENALTIES[2].xp}/{PENALTIES[2].hx} si ça recommence dans le mois). Travailler vite, beaucoup ou sur deux appareils ne peut pas en donner. Personne n’est exclu.</span>
        {pen.map((p) => <span class="fair-pen">🟨 {longDay(p.day)} : −{p.xp} XP, −{p.hx} HX · {p.n} actions impossibles ({p.reasons.join(', ')})</span>)}
      </div>
    </details>
  );
}
