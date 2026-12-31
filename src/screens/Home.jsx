import { useState, useRef, useEffect } from 'preact/hooks';
import { useStore, planStatus, planBySubject, addExtraToPlan, deckStats, programmes, toast } from '../lib/store.js';
import { statusOf, cardLevel } from '../lib/srs.js';
import { UpcomingCard, PlanningSetupCard } from '../components/Upcoming.jsx';
import { planningEvents } from '../lib/planning.js';
import { InstallPrompt } from '../components/Install.jsx';
import { ClassDocsCard } from './Account.jsx';
import { MistakesBeforeDs } from './Mistakes.jsx';
import { RescueCard } from '../components/Rescue.jsx';
import { DsPrepCard } from '../components/DsPrep.jsx';
import { SyncFiles } from '../components/SyncFiles.jsx';
import { useInstall } from '../lib/install.js';
import { Flame } from '../components/Flame.jsx';
import { Stars } from '../components/Stars.jsx';
import { openSearch } from '../components/Search.jsx';
import { WeakHome } from './Weak.jsx';
import { startTour, tourDone } from '../components/Tour.jsx';
import { useFocus, mmss, remaining } from '../lib/focus.js';
import { Tiles } from '../components/Columns.jsx';
import { Icon, Glyph } from '../components/Icon.jsx';
import { HxPill } from '../components/Hx.jsx';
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
  const frozen = new Set(kv.frozenDays);
  const empty = s.library.exercises.size === 0 && s.cards.size === 0;
  const decks = s.kv.subjects.map((subj) => ({ subj, c: deckStats(subj.id) })).filter((d) => d.c.total > 0);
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
          <button class="btn icon theme-btn mobile-only search-btn" onClick={openSearch} aria-label="Rechercher" title="Rechercher"><Icon name="search" size={19} stroke={2.1} /></button>
          <a class="btn icon theme-btn mobile-only stats-btn" href="#/stats" aria-label="Statistiques" title="Statistiques"><Icon name="chart" size={19} stroke={2.1} /></a>
          <a class="btn icon theme-btn mobile-only" href="#/settings" aria-label="Réglages" title="Réglages"><Icon name="gear" size={19} /></a>
          <a class="btn icon theme-btn cal-btn" href="#/planning" aria-label="Planning" title="Planning">
            <Icon name="calendar" size={20} stroke={2.1} />
            {todayCount > 0 && <span class="cal-dot">{todayCount}</span>}
          </a>
        </div>
      </div>

      <SyncFiles compact />

      {empty ? (
        <>
          <Streak week={week} frozen={frozen} />
          <Reminders>
              <RescueCard />
              <WeekCard />
              <MistakesBeforeDs />
              <PlanningSetupCard />
              <ClassDocsCard />
              <TourInvite />
              {install !== 'installed' && !installHidden && (
                <InstallPrompt variant="card" onDismiss={() => { localStorage.setItem('braise-install-later', new Date().toDateString()); setInstallHidden(true); }} />
              )}
            </Reminders>
          <DsPrepCard />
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
            <div class="hb" style={{ order: 0 }}><NowCard plan={plan} bySubject={bySubject} decks={decks} /></div>
            <div class="hb" style={{ order: 1 }}><DsPrepCard /></div>
            <div class="hb" style={{ order: 2 }}><Reminders>
              <RescueCard />
              <WeekCard />
              <MistakesBeforeDs />
              <PlanningSetupCard />
              <ClassDocsCard />
              <TourInvite />
              {install !== 'installed' && !installHidden && (
                <InstallPrompt variant="card" onDismiss={() => { localStorage.setItem('braise-install-later', new Date().toDateString()); setInstallHidden(true); }} />
              )}
            </Reminders></div>
            <div class="hb" style={{ order: 2 }}><Streak week={week} frozen={frozen} /></div>
            {!kv.settings.sober && <div class="hb" style={{ order: 6 }}><MascotCard /></div>}
            {plan.items.length > 0 && (
              <div class="hb" style={{ order: 7 }}>
                <div class="section-title"><h2>Au programme</h2><span class="small faint">{plan.done}/{plan.total} fait{plan.done > 1 ? 's' : ''}</span></div>
                <Tiles class="ex-list" min={320}>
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
                </Tiles>
              </div>
            )}
          </div>

          <div class="home-mid">
            {decks.length > 0 && (
              <div class="hb" style={{ order: 3 }}>
                <div class="section-title"><h2>Cartes du jour</h2><a class="small" href="#/outils">Tous les paquets</a></div>
                <Tiles class="deck-row" min={170}>
                  {decks.map(({ subj, c }) => (
                    <a class={`deck-chip ${c.todo ? '' : 'done'}`} href={subj.id === 'anglais' ? '#/deck/anglais' : c.todo ? `#/review/${encodeURIComponent(subj.id)}` : `#/deck/${encodeURIComponent(subj.id)}`}>
                      <SubjIco subj={subj} size={36} />
                      <div class="grow">
                        <b class="small">{subj.short || subj.name}</b>
                        <div class="tiny muted">{c.todo ? `${c.todo} à revoir` : '✓ en faire plus'}</div>
                      </div>
                      {c.todo > 0 && <Icon name="play" size={14} fill stroke={0} />}
                    </a>
                  ))}
                </Tiles>
              </div>
            )}
            <div class="hb" style={{ order: 7 }}><WeakHome /></div>
            <div class="hb desk-block" style={{ order: 8 }}><WeekActivity logs={s.logs} today={today} /></div>
            <div class="hb desk-block" style={{ order: 9 }}><Mastery /></div>
            {s.news?.articles?.length > 0 && (() => {
              const done = new Set((kv.colles || []).map((c) => c.articleId));
              const a = s.news.articles.find((x) => !done.has(x.id)) || s.news.articles[0];
              return (
                <div class="hb" style={{ order: 9 }}>
                  <div class="section-title"><h2>Article du jour</h2><a class="small" href="#/colles?s=anglais">Colles d’anglais</a></div>
                  <a class="card click art-day" href={`#/colle/${encodeURIComponent(a.id)}`}>
                    <div class="tiny faint"><Glyph e="🇬🇧" /> {a.source} · {a.words} mots · {Math.max(1, Math.round(a.words / 200))} min</div>
                    <div class="art-day-t">{a.title}</div>
                    <div class="small" style={{ color: 'var(--primary)', fontWeight: 800, marginTop: 6 }}>Lire et préparer la colle →</div>
                  </a>
                </div>
              );
            })()}
          </div>

          <aside class="home-side">
            <div class="hb" style={{ order: 4 }}><UpcomingCard /></div>
            {!kv.settings.sober && <div class="hb" style={{ order: 8 }}><Challenges ch={s.challenges} today={today} /></div>}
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

/** « À faire maintenant » : la séance du jour d'abord, puis les cartes, puis du rab. */
function NowCard({ plan, bySubject, decks }) {
  const s = useStore();
  const left = Math.max(0, plan.total - plan.done);
  const cards = decks.reduce((t, d) => t + d.c.todo, 0);
  const next = decks.find((d) => d.c.todo > 0);
  const more = (n, sid) => {
    const got = addExtraToPlan(n, sid);
    if (got) location.hash = sid ? `#/session?s=${encodeURIComponent(sid)}` : '#/session';
    else toast({ icon: '📭', title: 'Plus rien en réserve', text: 'Active d’autres chapitres ou importe de nouvelles fiches.' });
  };
  // durée : temps médian passé par exercice (10 min sans historique), 10 s par carte
  const times = s.logs.filter((l) => !l.cardId && l.durationSec > 30).slice(-40).map((l) => l.durationSec).sort((a, b) => a - b);
  const perEx = times.length >= 5 ? Math.min(1800, times[times.length >> 1]) : 600;
  const sec = left * perEx + cards * 10, min = sec < 300 ? Math.ceil(sec / 60) : Math.round(sec / 300) * 5;
  const pl = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
  const cardsHref = next && (next.subj.id === 'anglais' ? '#/deck/anglais' : `#/review/${encodeURIComponent(next.subj.id)}`);
  const title = left && cards ? `${pl(left, 'exercice')} et ${pl(cards, 'carte')}` : left ? pl(left, 'exercice') : cards ? `${pl(cards, 'carte')} à réviser` : plan.total ? 'Tout est fait pour aujourd’hui' : 'Rien de prévu';
  return (
    <section class={`card now-card rise ${left || cards ? '' : 'ok'}`} aria-label="À faire maintenant">
      <div class="now-eb">{left ? 'À faire maintenant' : cards ? 'Il reste tes cartes' : 'Séance du jour'}</div>
      <h2>{title}</h2>
      <p>{left || cards ? <>environ {min} min{plan.done > 0 && <> · {pl(plan.done, 'exercice')} déjà fait{plan.done > 1 ? 's' : ''}</>}</>
        : plan.total ? 'Bravo. Tu peux t’arrêter là, ou continuer autant que tu veux.' : 'Active un chapitre dans tes fiches pour recevoir des exercices.'}</p>
      {plan.total > 0 && left > 0 && <div class="now-bar" role="img" aria-label={`${plan.done} sur ${plan.total} exercices faits`}><i style={{ width: `${(plan.done / plan.total) * 100}%` }} /></div>}
      {left ? <a class="btn primary now-go" href="#/session"><Icon name="play" size={18} fill stroke={0} /> {plan.done ? 'Continuer la séance' : 'Commencer la séance'}</a>
        : cards ? <a class="btn primary now-go" href={cardsHref}><Icon name="cards" size={18} /> Réviser mes cartes</a>
          : plan.total ? <button class="btn primary now-go" onClick={() => more(3)}><Icon name="plus" size={18} /> 3 exercices de plus</button>
            : <a class="btn primary now-go" href="#/library"><Icon name="book" size={18} /> Ouvrir mes fiches</a>}
      {bySubject.length > 0 && (
        <div class="now-subj">
          {bySubject.map(({ subj, done, total }) => (done < total
            ? <a href={`#/session?s=${encodeURIComponent(subj.id)}`} aria-label={`Séance de ${subj.name}, ${done} sur ${total}`}><i style={{ background: subj.color }} /> {subj.short || subj.name} <b>{done}/{total}</b></a>
            : <button onClick={() => more(1, subj.id)} title={`Un exercice de ${subj.name} en plus`}><Icon name="check" size={14} stroke={3} /> {subj.short || subj.name} <b>+1</b></button>))}
          {left > 0 && <button onClick={() => more(1)} title="En plus de l’objectif du jour"><Icon name="plus" size={14} /> Un de plus</button>}
        </div>
      )}
    </section>
  );
}

/** La série, sur une ligne : flamme, jours de la semaine, gels. */
function Streak({ week, frozen }) {
  const { game, kv, today } = useStore();
  const alive = game.doneToday > 0;
  const tier = flameTier(game.streak), next = FLAME_TIERS.find((t) => t.min > game.streak);
  return (
    <div class="hero streak-line rise" title={next ? `${tier.name} · ${next.name.toLowerCase()} dans ${next.min - game.streak} j` : tier.name}>
      <Flame streak={game.streak} size={44} dim={!alive && game.streak > 0} />
      <div class="sl-n"><b>{game.streak}</b> {game.streak > 1 ? 'jours' : 'jour'}
        <span>{game.streak === 0 ? 'rallume ta flamme' : alive ? 'flamme allumée' : 'à garder aujourd’hui'}</span></div>
      <div class="week">
        {week.map((d) => {
          const on = game.active.has(d), ice = frozen.has(d) && !on;
          return <div class="d">{LETTERS[parseDay(d).getDay()]}<span class={`dot ${on ? 'on' : ''} ${ice ? 'ice' : ''} ${d === today ? 'today' : ''}`}>{on ? <Icon name="check" size={12} stroke={3.4} /> : ice ? <Icon name="snow" size={12} /> : ''}</span></div>;
        })}
      </div>
      <a class="freeze-pill" href="#/shop?freeze=1" title="Gels de série : protègent ta flamme si tu rates un jour (achetables à la boutique)"><Icon name="snow" size={15} /> {game.freezes}</a>
    </div>
  );
}

/** Les rappels tiennent sur une ligne ; un appui les déplie. Compte les cartes réellement affichées. */
function Reminders({ children }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [names, setNames] = useState([]);
  useEffect(() => {
    const read = () => setNames((old) => { const n = [...ref.current.children].map((c) => (c.querySelector('b, h3')?.textContent || 'Rappel').trim()); return n.join('|') === old.join('|') ? old : n; });
    read();
    const mo = new MutationObserver(read); mo.observe(ref.current, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  return (
    <div class={`reminders ${names.length ? '' : 'none'}`}>
      <button class="rem-line" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="bell" size={18} />
        <span class="grow"><b>{names.length} rappel{names.length > 1 ? 's' : ''}</b> · {names.join(' · ')}</span>
        <Icon name="chevron" size={16} style={{ transform: open ? 'rotate(-90deg)' : 'rotate(90deg)' }} />
      </button>
      <div class="rem-body" ref={ref} hidden={!open}>{children}</div>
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
    const st = (get, list, of = statusOf) => list.reduce((o, x) => { const k = of(get(x.id), s.today); o[k] = (o[k] || 0) + 1; return o; }, {});
    return { subj, exs: exs.length, ex: st((id) => s.srs.get(id), exs), cards: cards.length, ca: st((id) => s.cardSrs.get(id), cards, cardLevel) };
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
      <div class="card tint tour-invite">
        <span class="ti-ic"><Glyph e="🧭" /></span>
        <div class="grow"><b>Découvre tout Epsilon en 2 minutes</b><div class="small muted">Visite guidée de toutes les fonctionnalités.</div></div>
        <div class="row" style={{ gap: 6 }}>
          <button class="btn ghost small" onClick={later}>Plus tard</button>
          <button class="btn primary small" onClick={() => { later(); startTour(); }}>Lancer</button>
        </div>
      </div>
  );
}
