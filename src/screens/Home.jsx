import { useState } from 'preact/hooks';
import { useStore, planStatus, planBySubject, addExtraToPlan, deckStats, programmes, toast, gradeRescue, setGradeRescue } from '../lib/store.js';
import { statusOf } from '../lib/srs.js';
import { UpcomingCard, PlanningSetupCard } from './Planning.jsx';
import { planningEvents } from '../lib/planning.js';
import { InstallPrompt } from '../components/Install.jsx';
import { ClassDocsCard } from './Account.jsx';
import { MistakesBeforeDs } from './Mistakes.jsx';
import { DsPrepCard } from '../components/DsPrep.jsx';
import { SyncFiles } from '../components/SyncFiles.jsx';
import { useInstall } from '../lib/install.js';
import { Flame } from '../components/Flame.jsx';
import { Ring } from '../components/Ring.jsx';
import { Stars } from '../components/Stars.jsx';
import { openSearch } from '../components/Search.jsx';
import { WeakHome } from './Weak.jsx';
import { startTour, tourDone } from '../components/Tour.jsx';
import { useFocus, mmss, remaining } from '../lib/focus.js';
import { Icon, Glyph } from '../components/Icon.jsx';
import { HxPill } from './Shop.jsx';
import { equipped } from '../lib/shop.js';
import { flameTier, FLAME_TIERS, levelFor } from '../lib/game.js';
import { addDays, dayKey, longToday, parseDay, diffDays, prettyDay } from '../lib/dates.js';
import { currentProgramme, isNextWeek } from '../lib/sciColle.js';
import { Mascot, MascotSheet, dailyLine, mascotName, stagesOf, stageFor, Typed, TAP_LINES } from '../components/Mascot.jsx';
import { SubjIco, subjColor } from '../components/Subject.jsx';
import { weekRecap, fmtMin, plural } from '../lib/recap.js';

const LETTERS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Encore debout ?';
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

/** Rattrapage après un DS raté : rappel des chapitres qui remontent dans les révisions. */
function RescueCard() {
  const s = useStore();
  const list = (s.kv.grades || []).map((g) => ({ g, r: gradeRescue(g, s) })).filter((x) => x.r)
    .sort((a, b) => (a.g.date < b.g.date ? 1 : -1)).slice(0, 2);
  if (!list.length) return null;
  const subjName = (id) => s.kv.subjects.find((x) => x.id === id)?.name || id;
  const fmt = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  return list.map(({ g, r }) => {
    const title = g.title || `DS de ${subjName(g.subject).toLowerCase()}`;
    const names = r.chapters.map((k) => s.library.chapterMap.get(k)).filter(Boolean).map((c) => `${c.label}${c.title ? ` (${c.title})` : ''}`);
    const end = parseDay(r.until).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    return (
      <div class="card rescue-card">
        <div class="row" style={{ alignItems: 'flex-start', gap: 12 }}>
          <span class="tile-ic"><Glyph e="🔁" /></span>
          <div class="grow" style={{ minWidth: 0 }}>
            <b>Rattrapage · {title} ({fmt(r.v20)}/20)</b>
            <div class="small muted">{names.length
              ? <>{names.join(', ')} {names.length > 1 ? 'remontent' : 'remonte'} en priorité dans ta séance du jour et tes cartes, jusqu’au {end}.</>
              : <>Indique les chapitres du DS : ils remonteront en priorité dans ta séance du jour et tes cartes.</>}</div>
          </div>
        </div>
        <div class="row wrap" style={{ gap: 6, marginTop: 10 }}>
          {names.length
            ? <><a class="btn primary small" href="#/session">Séance du jour</a><a class="btn outline small" href={`#/review/${encodeURIComponent(g.subject)}`}>Cartes</a></>
            : <a class="btn primary small" href={`#/stats?tab=grades&edit=${encodeURIComponent(g.id)}`}>Choisir les chapitres</a>}
          <button class="btn ghost small" onClick={() => { setGradeRescue(g.id, 'off'); toast({ icon: '🔁', title: 'Rattrapage arrêté', text: 'Tu peux le relancer depuis la note (Stats → Notes).' }); }}>Arrêter</button>
        </div>
      </div>
    );
  });
}

/** Dimanche soir et lundi : le bilan de la semaine est prêt (une fois ouvert ou fermé, il ne revient pas). */
function WeekCard() {
  const s = useStore();
  const today = dayKey(), dow = (parseDay(today).getDay() + 6) % 7;
  const monday = dow === 6 ? addDays(today, -6) : dow === 0 ? addDays(today, -7) : null;
  const [seen, setSeen] = useState(() => localStorage.getItem('braise-bilan'));
  if (!monday || seen === monday) return null;
  const r = weekRecap(s, monday);
  if (r.empty) return null;
  const max = Math.max(1, ...r.days.map((d) => d.min));
  return (
    <div class="card bilan-card rise">
      <span class="bilan-bars" aria-hidden="true">{r.days.map((d) => <i style={{ height: `${Math.round((d.min / max) * 100)}%`, opacity: d.n ? 1 : .25 }} />)}</span>
      <div class="grow"><b>Ton bilan est prêt</b><div class="small muted">{fmtMin(r.min)} · {plural(r.active, 'jour')} sur 7</div></div>
      <a class="btn primary small" href={`#/bilan?w=${monday}`}>Voir</a>
      <button class="btn icon ghost small" aria-label="Masquer" onClick={() => { localStorage.setItem('braise-bilan', monday); setSeen(monday); }}><Icon name="close" size={16} /></button>
    </div>
  );
}

export function Home() {
  const s = useStore();
  const { game, kv } = s;
  const plan = planStatus();
  const bySubject = planBySubject();
  const today = dayKey();
  const tier = flameTier(game.streak);
  const nextTier = FLAME_TIERS.find((t) => t.min > game.streak);
  const frozen = new Set(kv.frozenDays);
  const empty = s.library.exercises.size === 0 && s.cards.size === 0;
  const decks = s.kv.subjects.map((subj) => ({ subj, c: deckStats(subj.id) })).filter((d) => d.c.total > 0);
  const aliveToday = game.doneToday > 0;
  const install = useInstall();
  const [installHidden, setInstallHidden] = useState(() => localStorage.getItem('braise-install-later') === new Date().toDateString());
  // événements du jour (colles, DS…) : petite pastille sur le bouton du planning
  const todayCount = planningEvents(kv, today, today).filter((e) => e.kind === 'colle' || e.kind === 'ds' || e.kind === 'task').length;

  // semaine en cours (lundi → dimanche)
  const dow = (parseDay(today).getDay() + 6) % 7;
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - dow));

  return (
    <div class="stack">
      <div class="page-head home-head">
        <div>
          <div class="eyebrow">{longToday()}</div>
          <h1 class="greet">{greeting()}</h1>
          {equipped(kv.settings, 'title').id !== 'title:none' && <div class="user-title">{equipped(kv.settings, 'title').name}</div>}
        </div>
        <div class="row" style={{ gap: 8 }}>
          {!kv.settings.sober && <HxPill />}
          {!kv.settings.sober && <a class="freeze-pill" href="#/shop?freeze=1" title="Gels de série : protègent ta flamme si tu rates un jour (achetables à la boutique)">
            <Icon name="snow" size={16} /> {game.freezes}
          </a>}
          <a class="btn icon theme-btn mobile-only stats-btn" href="#/stats" aria-label="Statistiques" title="Statistiques"><Icon name="chart" size={19} stroke={2.1} /></a>
          <a class="btn icon theme-btn mobile-only" href="#/settings" aria-label="Réglages" title="Réglages"><Icon name="gear" size={19} /></a>
          <a class="btn icon theme-btn cal-btn" href="#/planning" aria-label="Planning" title="Planning">
            <Icon name="calendar" size={20} stroke={2.1} />
            {todayCount > 0 && <span class="cal-dot">{todayCount}</span>}
          </a>
        </div>
      </div>

      <button class="m-search mobile-only" onClick={openSearch} aria-label="Rechercher"><Icon name="search" size={18} /> Chapitre, exercice, théorème, mot anglais…</button>

      {install !== 'installed' && !installHidden && (
        <InstallPrompt variant="card" onDismiss={() => { localStorage.setItem('braise-install-later', new Date().toDateString()); setInstallHidden(true); }} />
      )}

      <SyncFiles compact />
      <WeekCard />
      <PlanningSetupCard />
      <ClassDocsCard />
      <DsPrepCard />
      <RescueCard />
      <MistakesBeforeDs />

      {empty ? (
        <>
          <div class="hero rise">
        <div class="hero-flame">
          <Flame streak={game.streak} size={78} dim={!aliveToday && game.streak > 0} />
          <div class="grow">
            <div class="streak-num">{game.streak}</div>
            <div class="streak-label">{game.streak > 1 ? 'jours d’affilée' : 'jour d’affilée'}</div>
            <div class="small muted" style={{ marginTop: 4 }}>
              {kv.settings.sober ? (game.streak === 0 ? 'Un exercice ou 5 cartes par jour pour tenir ta série' : `record : ${game.best}\u00a0j`) : game.streak === 0 ? 'Un exercice ou 5 cartes pour rallumer ta flamme' : <>{tier.name}{nextTier && <> · {nextTier.name.toLowerCase()} dans {nextTier.min - game.streak}{'\u00a0'}j</>}</>}
            </div>
          </div>
        </div>
        {!aliveToday && game.streak > 0 && (
          <p class="small" style={{ margin: '14px 0 0', color: 'var(--primary)', fontWeight: 700 }}>
            Fais un exercice (ou révise 5 cartes) aujourd’hui pour garder ta flamme allumée 🔥
          </p>
        )}
        <div class="week">
          {week.map((d) => {
            const on = game.active.has(d), ice = frozen.has(d) && !on;
            return (
              <div class="d">
                {LETTERS[parseDay(d).getDay()]}
                <span class={`dot ${on ? 'on' : ''} ${ice ? 'ice' : ''} ${d === today ? 'today' : ''}`}>
                  {on ? (kv.settings.sober ? '' : '🔥') : ice ? (kv.settings.sober ? '' : '❄') : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>
          <UpcomingCard />
          <div class="card welcome rise">
            <Flame streak={1} size={56} />
            <h2>Allume ta première braise</h2>
            <p class="muted">Ajoute le cours et la fiche de TD d’un chapitre (et son corrigé) : Epsilon découpe tout seul les exercices, les indications, les corrections, et fait des cartes de révision avec les encadrés du cours.</p>
            <div class="steps small">
              <div><b>1</b><span>Importe le PDF du chapitre et celui du corrigé.</span></div>
              <div><b>2</b><span>Chaque jour, Epsilon te propose quelques exercices par matière.</span></div>
              <div><b>3</b><span>Dis comment ça s’est passé : il te les reproposera au bon moment.</span></div>
            </div>
            <a class="btn primary big" href="#/library?import=1"><Icon name="upload" size={20} /> Importer mes fiches</a>
            <a class="btn outline" style={{ marginTop: 10 }} href="#/colles"><Icon name="mic" size={18} /> Ou commencer par les colles : programme de maths, anglais…</a>
          </div>
        </>
      ) : (
        <div class="home-grid">
          <div class="home-main">
            <div class="hb" style={{ order: 0 }}><div class="hero rise">
        <div class="hero-flame">
          <Flame streak={game.streak} size={78} dim={!aliveToday && game.streak > 0} />
          <div class="grow">
            <div class="streak-num">{game.streak}</div>
            <div class="streak-label">{game.streak > 1 ? 'jours d’affilée' : 'jour d’affilée'}</div>
            <div class="small muted" style={{ marginTop: 4 }}>
              {kv.settings.sober ? (game.streak === 0 ? 'Un exercice ou 5 cartes par jour pour tenir ta série' : `record : ${game.best}\u00a0j`) : game.streak === 0 ? 'Un exercice ou 5 cartes pour rallumer ta flamme' : <>{tier.name}{nextTier && <> · {nextTier.name.toLowerCase()} dans {nextTier.min - game.streak}{'\u00a0'}j</>}</>}
            </div>
          </div>
        </div>
        {!aliveToday && game.streak > 0 && (
          <p class="small" style={{ margin: '14px 0 0', color: 'var(--primary)', fontWeight: 700 }}>
            Fais un exercice (ou révise 5 cartes) aujourd’hui pour garder ta flamme allumée 🔥
          </p>
        )}
        <div class="week">
          {week.map((d) => {
            const on = game.active.has(d), ice = frozen.has(d) && !on;
            return (
              <div class="d">
                {LETTERS[parseDay(d).getDay()]}
                <span class={`dot ${on ? 'on' : ''} ${ice ? 'ice' : ''} ${d === today ? 'today' : ''}`}>
                  {on ? (kv.settings.sober ? '' : '🔥') : ice ? (kv.settings.sober ? '' : '❄') : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div></div>
            {!kv.settings.sober && <div class="hb" style={{ order: 0 }}><MascotCard /></div>}
            <TourInvite />
            <div class="hb" style={{ order: 2 }}><DayPlan plan={plan} bySubject={bySubject} /></div>

            {plan.items.length > 0 && (
              <div class="hb" style={{ order: 7 }}>
                <div class="section-title"><h2>Au programme</h2><span class="small faint">{plan.done}/{plan.total} fait{plan.done > 1 ? 's' : ''}</span></div>
                <div class="ex-list">
                  {plan.items.map(({ ex, done, state }) => {
                    const subj = kv.subjects.find((x) => x.id === ex.subjectId);
                    return (
                      <a class={`ex-row ${done ? 'done' : ''}`} href={done ? `#/ex/${encodeURIComponent(ex.id)}` : `#/session?s=${encodeURIComponent(ex.subjectId)}`}>
                        <span class="ex-num" style={subj ? { color: `color-mix(in srgb, ${subjColor(subj.id, subj.color)} 72%, var(--ink))` } : null}>{ex.num}</span>
                        <div class="grow">
                          <div class="tiny faint">{subj?.short || subj?.name} · {s.library.chapterMap.get(ex.chapterKey)?.label}</div>
                          <div class="small" style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ex.title || ex.section || 'Exercice'}</div>
                          <Stars n={ex.stars} scale={ex.scale} />
                        </div>
                        {done ? <span class="check"><Icon name="check" size={16} stroke={3} /></span>
                          : state ? <span class="chip due">Révision</span> : <span class="chip new">Nouveau</span>}
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div class="home-mid">
            {decks.length > 0 && (
              <div class="hb" style={{ order: 3 }}>
                <div class="section-title"><h2>Cartes du jour</h2><a class="small" href="#/outils">Tous les paquets</a></div>
                <div class="deck-row">
                  {decks.map(({ subj, c }) => (
                    <a class={`deck-chip ${c.todo ? '' : 'done'}`} href={subj.id === 'anglais' ? '#/deck/anglais' : c.todo ? `#/review/${encodeURIComponent(subj.id)}` : `#/deck/${encodeURIComponent(subj.id)}`}>
                      <SubjIco subj={subj} size={36} />
                      <div class="grow">
                        <b class="small">{subj.short || subj.name}</b>
                        <div class="tiny muted">{c.todo ? `${c.todo} à revoir` : 'à jour ✓'}</div>
                      </div>
                      {c.todo > 0 && <Icon name="play" size={14} fill stroke={0} />}
                    </a>
                  ))}
                </div>
              </div>
            )}
            <div class="hb" style={{ order: 3 }}><WeakHome /></div>
            <div class="hb desk-block" style={{ order: 8 }}><WeekActivity logs={s.logs} today={today} /></div>
            <div class="hb desk-block" style={{ order: 9 }}><Mastery /></div>
          </div>

          <aside class="home-side">
            <div class="hb" style={{ order: 1 }}><UpcomingCard /></div>
            {!kv.settings.sober && <div class="hb" style={{ order: 4 }}><Challenges ch={s.challenges} today={today} /></div>}
            {(() => {
              const cur = currentProgramme(programmes('maths'), today);
              if (!cur || !cur.from || diffDays(cur.from, today) > 7 || diffDays(today, cur.to) > 0) return null;
              return (
                <div class="hb" style={{ order: 5 }}><a class="card click row colle-chip" href={`#/prog/${encodeURIComponent(cur.id)}`} style={{ gap: 12 }}>
                  <span class="deck-ic"><Icon name="mic" size={18} /></span>
                  <div class="grow" style={{ minWidth: 0 }}>
                    <div class="tiny faint">{cur.num ? `Colle ${cur.num}` : 'Colle'} de maths · {isNextWeek(cur, today) ? 'lundi : prépare-la ce week-end' : cur.from <= today ? 'cette semaine' : 'la semaine prochaine'}</div>
                    <div class="small" style={{ fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cur.title}</div>
                  </div>
                  <span class="small" style={{ color: 'var(--primary)', fontWeight: 800 }}>Réviser →</span>
                </a></div>
              );
            })()}
            {s.news?.articles?.length > 0 && (() => {
              const done = new Set((kv.colles || []).map((c) => c.articleId));
              const a = s.news.articles.find((x) => !done.has(x.id)) || s.news.articles[0];
              return (
                <div class="hb" style={{ order: 6 }}>
                  <div class="section-title"><h2>Article du jour</h2><a class="small" href="#/colles?s=anglais">Colles d’anglais</a></div>
                  <a class="card click art-day" href={`#/colle/${encodeURIComponent(a.id)}`}>
                    <div class="tiny faint"><Glyph e="🇬🇧" /> {a.source} · {a.words} mots · {Math.max(1, Math.round(a.words / 200))} min</div>
                    <div class="art-day-t">{a.title}</div>
                    <div class="small" style={{ color: 'var(--primary)', fontWeight: 800, marginTop: 6 }}>Lire et préparer la colle →</div>
                  </a>
                </div>
              );
            })()}
            <div class="hb" style={{ order: 10 }}><QuickLinks /></div>
          </aside>
        </div>
      )}
    </div>
  );
}

/** La mascotte et son petit mot du jour (touche-la pour la personnaliser). */
function MascotCard() {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const [daily] = useState(() => dailyLine(s));
  const [tapLine, setTapLine] = useState(null);
  const [mood, text] = tapLine ? ['happy', tapLine] : daily;
  const lv = levelFor(s.game?.xp || 0);
  const st = stagesOf(s.kv.settings.mascotKind)[stageFor(lv.level)];
  const dim = s.game.streak > 0 && !s.game.doneToday && new Date().getHours() >= 21;
  const [greet] = useState(() => { const k = 'braise-mascot-hi'; const d = dayKey(); if (sessionStorage.getItem(k) === d) return false; sessionStorage.setItem(k, d); return true; });
  return (
    <>
      <div class="card mascot-card rise" role="button" tabIndex={0} onClick={() => setOpen(true)} onKeyDown={(e) => e.key === 'Enter' && setOpen(true)} aria-label={`${mascotName(s.kv.settings)}, ta mascotte`}>
        <Mascot size={84} mood={mood} dim={dim && !tapLine} act={greet && !tapLine ? 'wave' : undefined} interactive onTap={(m) => setTapLine(TAP_LINES[m][Math.floor(Math.random() * TAP_LINES[m].length)])} />
        <div class="grow" style={{ minWidth: 0 }}>
          <div class="tiny faint"><b>{mascotName(s.kv.settings)}</b> · {st.name} · niveau {lv.level}</div>
          <div class="mascot-bubble inline"><Typed text={text} /></div>
        </div>
      </div>
      {open && <MascotSheet onClose={() => setOpen(false)} />}
    </>
  );
}

/** Séance du jour, matière par matière ; on peut toujours en faire plus. */
function DayPlan({ plan, bySubject }) {
  const allDone = plan.total > 0 && plan.done >= plan.total;
  const more = (n, sid) => {
    const got = addExtraToPlan(n, sid);
    if (got) location.hash = sid ? `#/session?s=${encodeURIComponent(sid)}` : '#/session';
    else toast({ icon: '📭', title: 'Plus rien en réserve', text: 'Active d’autres chapitres ou importe de nouvelles fiches.' });
  };
  return (
    <div class="card goal-card rise">
      <div class="goal-top">
        <Ring value={plan.total ? plan.done / plan.total : 0}>
          <span style={{ fontSize: 'var(--fs-lg)' }}>{plan.done}/{plan.total}</span>
        </Ring>
        <div class="grow">
          <h3>{allDone ? 'Séance terminée 🎉' : plan.done ? 'Continue sur ta lancée' : 'Ta séance du jour'}</h3>
          <div class="small muted" style={{ margin: '2px 0 12px' }}>
            {allDone ? 'Objectif atteint ! Tu peux continuer autant que tu veux.' : plan.total ? `${plan.total - plan.done} exercice${plan.total - plan.done > 1 ? 's' : ''} t’attend${plan.total - plan.done > 1 ? 'ent' : ''}${plan.extraDone ? ` · +${plan.extraDone} fait${plan.extraDone > 1 ? 's' : ''} en plus` : ''}` : 'Rien de prévu : active un chapitre dans la bibliothèque.'}
          </div>
          <div class="row wrap" style={{ gap: 8 }}>
            {!allDone && plan.total > 0 && <a class="btn primary" href="#/session"><Icon name="play" size={18} fill stroke={0} /> {plan.done ? 'Continuer' : 'Commencer'}</a>}
            {plan.total > 0 && (
              <button class={`btn ${allDone ? 'primary' : 'outline'} small`} onClick={() => more(allDone ? 3 : 1)} title="En plus de l’objectif du jour">
                <Icon name="plus" size={16} /> {allDone ? '3 de plus' : 'Un de plus'}
              </button>
            )}
          </div>
        </div>
      </div>
      {bySubject.length > 1 && (
        <div class="subj-plan">
          {bySubject.map(({ subj, done, total }) => (
            <div class="sp-row">
              <SubjIco subj={subj} size={24} />
              <b class="small grow">{subj.short || subj.name}</b>
              <span class="meter-sm"><i style={{ width: `${total ? (done / total) * 100 : 0}%`, background: subj.color }} /></span>
              <span class="tiny sp-n">{done}/{total}</span>
              {done < total
                ? <a class="btn small outline sp-go" href={`#/session?s=${encodeURIComponent(subj.id)}`}>{done ? 'Continuer' : 'Go'}</a>
                : <button class="btn small ghost sp-go" onClick={() => more(1, subj.id)} title={`Un exercice de ${subj.name} en plus`}><Icon name="plus" size={14} /> 1</button>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Activité des 14 derniers jours (ordinateur). */
function WeekActivity({ logs, today }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const by = new Map(days.map((d) => [d, { ex: 0, cards: 0, min: 0 }]));
  for (const l of logs) {
    const a = by.get(dayKey(l.ts));
    if (!a) continue;
    if (l.cardId) a.cards++; else { a.ex++; a.min += (l.durationSec || 0) / 60; }
  }
  const max = Math.max(4, ...[...by.values()].map((a) => a.ex + a.cards / 5));
  const tot = [...by.values()].reduce((t, a) => ({ ex: t.ex + a.ex, cards: t.cards + a.cards, min: t.min + a.min }), { ex: 0, cards: 0, min: 0 });
  return (
    <>
      <div class="section-title"><h2>Tes 14 derniers jours</h2><a class="small" href="#/stats">Stats</a></div>
      <div class="card">
        <div class="act-bars">
          {days.map((d) => {
            const a = by.get(d);
            const hEx = (a.ex / max) * 100, hC = ((a.cards / 5) / max) * 100;
            return (
              <div class={`act-col ${d === today ? 'today' : ''}`} title={`${prettyDay(d)} : ${a.ex} exercice${a.ex > 1 ? 's' : ''}, ${a.cards} carte${a.cards > 1 ? 's' : ''}`}>
                <div class="act-stack"><i class="c" style={{ height: `${hC}%` }} /><i class="e" style={{ height: `${hEx}%` }} /></div>
                <span>{LETTERS[parseDay(d).getDay()]}</span>
              </div>
            );
          })}
        </div>
        <div class="row wrap tiny muted" style={{ gap: 14, marginTop: 10 }}>
          <span><i class="lg e" /> {tot.ex} exercice{tot.ex > 1 ? 's' : ''}</span>
          <span><i class="lg c" /> {tot.cards} carte{tot.cards > 1 ? 's' : ''}</span>
          {tot.min >= 1 && <span><Glyph e="⏱" /> {Math.round(tot.min)} min sur les exos</span>}
        </div>
      </div>
    </>
  );
}

/** Maîtrise par matière (ordinateur). */
function Mastery() {
  const s = useStore();
  const rows = s.kv.subjects.map((subj) => {
    const exs = [...s.library.exercises.values()].filter((e) => e.subjectId === subj.id && e.statement);
    const cards = [...s.cards.values()].filter((c) => c.subjectId === subj.id);
    const st = (get, list) => list.reduce((o, x) => { const k = statusOf(get(x.id), s.today); o[k] = (o[k] || 0) + 1; return o; }, {});
    return { subj, exs: exs.length, ex: st((id) => s.srs.get(id), exs), cards: cards.length, ca: st((id) => s.cardSrs.get(id), cards) };
  }).filter((r) => r.exs || r.cards);
  if (!rows.length) return null;
  const bar = (o, n) => (
    <div class="mbar" title={`${o.mastered || 0} maîtrisés · ${o.learning || 0} en cours · ${o.due || 0} à revoir · ${o.new || 0} jamais vus`}>
      {['mastered', 'learning', 'due'].map((k) => <i class={k} style={{ width: `${((o[k] || 0) / Math.max(1, n)) * 100}%` }} />)}
    </div>
  );
  return (
    <>
      <div class="section-title"><h2>Maîtrise</h2><a class="small" href="#/library">Fiches</a></div>
      <div class="card stack" style={{ gap: 12 }}>
        {rows.map((r) => (
          <a class="mastery-row" href={`#/library?s=${encodeURIComponent(r.subj.id)}`}>
            <div class="row between"><b class="small"><SubjIco subj={r.subj} size={20} /> {r.subj.name}</b><span class="tiny faint">{r.exs ? `${r.ex.mastered || 0}/${r.exs} exos` : ''}{r.exs && r.cards ? ' · ' : ''}{r.cards ? `${r.ca.mastered || 0}/${r.cards} cartes` : ''}</span></div>
            {r.exs > 0 && bar(r.ex, r.exs)}
            {r.cards > 0 && bar(r.ca, r.cards)}
          </a>
        ))}
        <div class="row wrap tiny muted" style={{ gap: 12 }}><span><i class="lg mastered" /> maîtrisé</span><span><i class="lg learning" /> en cours</span><span><i class="lg due" /> à revoir</span></div>
      </div>
    </>
  );
}

/** Raccourcis. */
function QuickLinks() {
  const st = useFocus();
  const items = [
    ['#/focus', 'clock', st.phase === 'idle' ? 'Mode concentration' : `${st.phase === 'work' ? 'Concentration' : 'Pause'} · ${mmss(remaining(st))}`],
    [null, 'search', 'Rechercher partout'],
    ['#/colles', 'mic', 'Simuler une colle'],
    ['#/exam', 'doc', 'Épreuve chronométrée'],
    ['#/gammes', 'bolt', 'Gammes de calcul'],
    ['#/jeux?game=daily', 'game', 'Défi du jour'],
    ['#/qcm', 'check', 'QCM de cours'],
    ['#/library?import=1', 'upload', 'Importer des fiches'],
    ['#/edt', 'calendar', 'Emploi du temps'],
    ['#/shop', 'trophy', 'Boutique'],
  ];
  return (
    <>
      <div class="section-title"><h2>Raccourcis</h2></div>
      <div class="quick-grid">
        {items.map(([href, ic, t]) => href
          ? <a class="card click quick" href={href}><Icon name={ic} size={20} /><span class="small">{t}</span></a>
          : <button class="card click quick" onClick={openSearch}><Icon name={ic} size={20} /><span class="small">{t}</span></button>)}
      </div>
    </>
  );
}

function Challenges({ ch, today }) {
  if (!ch?.list) return null;
  const left = diffDays(ch.ends, today);
  return (
    <>
      <div class="section-title"><h2>Défis de la semaine</h2><span class="small faint">{left === 0 ? 'dernier jour' : `encore ${left + 1} j`}</span></div>
      <div class="card" style={{ padding: '6px 14px' }}>
        <div class="list">
          {ch.list.map((c) => (
            <div class={`list-item chal ${c.done ? 'done' : ''}`}>
              <span class="chal-ic">{c.done ? '✅' : c.icon}</span>
              <div class="grow" style={{ minWidth: 0 }}>
                <div class="small" style={{ fontWeight: 800 }}>{c.label}</div>
                <div class="meter-sm" style={{ width: '100%', marginTop: 6 }}><i style={{ width: `${(c.value / c.goal) * 100}%` }} /></div>
              </div>
              <div class="chal-r"><b class="small">{c.value}/{c.goal}</b><span class="tiny">+{c.hx} HX</span></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/** Invitation à la visite guidée (utilisateurs déjà installés, une seule fois). */
function TourInvite() {
  const [hidden, setHidden] = useState(() => tourDone() || !!localStorage.getItem('braise-tour-invite'));
  const isNew = useStore((st) => !st.logs.length && !st.library.chapters.length);
  if (hidden || isNew || tourDone()) return null;
  const later = () => { localStorage.setItem('braise-tour-invite', '1'); setHidden(true); };
  return (
    <div class="hb" style={{ order: 1 }}>
      <div class="card tint tour-invite">
        <span class="ti-ic"><Glyph e="🧭" /></span>
        <div class="grow"><b>Découvre tout Epsilon en 2 minutes</b><div class="small muted">Visite guidée de toutes les fonctionnalités.</div></div>
        <div class="row" style={{ gap: 6 }}>
          <button class="btn ghost small" onClick={later}>Plus tard</button>
          <button class="btn primary small" onClick={() => { later(); startTour(); }}>Lancer</button>
        </div>
      </div>
    </div>
  );
}
