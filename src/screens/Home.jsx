import { useState } from 'preact/hooks';
import { useStore, planStatus, addExtraToPlan, deckStats, programmes } from '../lib/store.js';
import { UpcomingCard } from './Planning.jsx';
import { planningEvents } from '../lib/planning.js';
import { InstallPrompt } from '../components/Install.jsx';
import { useInstall } from '../lib/install.js';
import { Flame } from '../components/Flame.jsx';
import { Ring } from '../components/Ring.jsx';
import { Stars } from '../components/Stars.jsx';
import { Icon } from '../components/Icon.jsx';
import { HxPill } from './Shop.jsx';
import { equipped } from '../lib/shop.js';
import { flameTier, FLAME_TIERS } from '../lib/game.js';
import { addDays, dayKey, longToday, parseDay, diffDays } from '../lib/dates.js';
import { currentProgramme } from '../lib/sciColle.js';

const LETTERS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Encore debout ?';
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

export function Home() {
  const s = useStore();
  const { game, kv } = s;
  const plan = planStatus();
  const today = dayKey();
  const tier = flameTier(game.streak);
  const nextTier = FLAME_TIERS.find((t) => t.min > game.streak);
  const frozen = new Set(kv.frozenDays);
  const empty = s.library.exercises.size === 0 && s.cards.size === 0;
  const decks = s.kv.subjects.map((subj) => ({ subj, c: deckStats(subj.id) })).filter((d) => d.c.total > 0);
  const allDone = plan.total > 0 && plan.done >= plan.total;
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
      <div class="page-head">
        <div>
          <div class="eyebrow">{longToday()}</div>
          <h1 class="greet">{greeting()}</h1>
          {equipped(kv.settings, 'title').price > 0 && <div class="user-title">{equipped(kv.settings, 'title').name}</div>}
        </div>
        <div class="row" style={{ gap: 8 }}>
          <HxPill />
          <a class="freeze-pill" href="#/shop?freeze=1" title="Gels de série : protègent ta flamme si tu rates un jour (achetables à la boutique)">
            <Icon name="snow" size={16} /> {game.freezes}
          </a>
          <a class="btn icon theme-btn mobile-only" href="#/settings" aria-label="Réglages" title="Réglages"><Icon name="gear" size={19} /></a>
          <a class="btn icon theme-btn cal-btn" href="#/planning" aria-label="Planning" title="Planning">
            <Icon name="calendar" size={20} stroke={2.1} />
            {todayCount > 0 && <span class="cal-dot">{todayCount}</span>}
          </a>
        </div>
      </div>

      <div class="hero rise">
        <div class="hero-flame">
          <Flame streak={game.streak} size={78} dim={!aliveToday && game.streak > 0} />
          <div class="grow">
            <div class="streak-num">{game.streak}</div>
            <div class="streak-label">{game.streak > 1 ? 'jours d’affilée' : 'jour d’affilée'}</div>
            <div class="small muted" style={{ marginTop: 4 }}>
              {tier.name}
              {nextTier && <> · {nextTier.name.toLowerCase()} dans {nextTier.min - game.streak}{'\u00a0'}j</>}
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
                  {on ? '🔥' : ice ? '❄' : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {install !== 'installed' && !installHidden && (
        <InstallPrompt variant="card" onDismiss={() => { localStorage.setItem('braise-install-later', new Date().toDateString()); setInstallHidden(true); }} />
      )}

      {empty && <UpcomingCard />}

      {empty ? (
        <div class="card welcome rise">
          <Flame streak={1} size={56} />
          <h2>Allume ta première braise</h2>
          <p class="muted">Ajoute le cours et la fiche de TD d’un chapitre (et son corrigé) : Braise découpe tout seul les exercices, les indications, les corrections, et fait des cartes de révision avec les encadrés du cours.</p>
          <div class="steps small">
            <div><b>1</b><span>Importe le PDF du chapitre et celui du corrigé.</span></div>
            <div><b>2</b><span>Chaque jour, Braise te propose quelques exercices.</span></div>
            <div><b>3</b><span>Dis comment ça s’est passé : il te les reproposera au bon moment.</span></div>
          </div>
          <a class="btn primary big" href="#/library?import=1"><Icon name="upload" size={20} /> Importer mes fiches</a>
          <a class="btn outline" style={{ marginTop: 10 }} href="#/colles"><Icon name="mic" size={18} /> Ou commencer par les colles : programme de maths, anglais…</a>
        </div>
      ) : (
        <div class="home-grid">
         <div class="home-main">
          <div class="hb" style={{ order: 2 }}>
          <div class="card goal-card rise">
            <Ring value={plan.total ? plan.done / plan.total : 0}>
              <span style={{ fontSize: 18 }}>{plan.done}/{plan.total}</span>
            </Ring>
            <div class="grow">
              <h3>{allDone ? 'Séance terminée 🎉' : plan.done ? 'Continue sur ta lancée' : 'Ta séance du jour'}</h3>
              <div class="small muted" style={{ margin: '2px 0 12px' }}>
                {allDone ? 'Bravo ! Tu peux t’arrêter là… ou en faire un de plus.' : plan.total ? `${plan.total - plan.done} exercice${plan.total - plan.done > 1 ? 's' : ''} t’attend${plan.total - plan.done > 1 ? 'ent' : ''}` : 'Rien de prévu : active un chapitre dans la bibliothèque.'}
              </div>
              {allDone ? (
                <button class="btn outline small" onClick={() => { if (addExtraToPlan(1)) location.hash = '#/session'; }}>
                  <Icon name="plus" size={16} /> Encore un
                </button>
              ) : plan.total ? (
                <a class="btn primary" href="#/session"><Icon name="play" size={18} fill stroke={0} /> {plan.done ? 'Continuer' : 'Commencer'}</a>
              ) : null}
            </div>
          </div>
          </div>

          {decks.length > 0 && (
            <div class="hb" style={{ order: 3 }}>
              <div class="section-title"><h2>Cartes du jour</h2><a class="small" href="#/cards">Tous les paquets</a></div>
              <div class="deck-row">
                {decks.map(({ subj, c }) => (
                  <a class={`deck-chip ${c.todo ? '' : 'done'}`} href={subj.id === 'anglais' ? '#/deck/anglais' : c.todo ? `#/review/${encodeURIComponent(subj.id)}` : `#/deck/${encodeURIComponent(subj.id)}`}>
                    <span class="deck-ic" style={{ background: `color-mix(in srgb, ${subj.color} 22%, var(--surface))`, color: subj.color }}><Icon name="cards" size={18} /></span>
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

          {plan.items.length > 0 && (
            <div class="hb" style={{ order: 7 }}>
              <div class="section-title"><h2>Au programme</h2><span class="small faint">{kv.settings.dailyGoal} / jour</span></div>
              <div>
                {plan.items.map(({ ex, done, state }) => (
                  <a class={`ex-row ${done ? 'done' : ''}`} href={done ? `#/ex/${encodeURIComponent(ex.id)}` : '#/session'}>
                    <span class="ex-num">{ex.num}</span>
                    <div class="grow">
                      <div class="tiny faint">{s.library.chapterMap.get(ex.chapterKey)?.label}</div>
                      <div class="small" style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ex.title || ex.section || 'Exercice'}</div>
                      <Stars n={ex.stars} scale={ex.scale} />
                    </div>
                    {done ? <span class="check"><Icon name="check" size={16} stroke={3} /></span>
                      : state ? <span class="chip due">Révision</span> : <span class="chip new">Nouveau</span>}
                  </a>
                ))}
              </div>
            </div>
          )}
         </div>
         <aside class="home-side">
          <div class="hb" style={{ order: 1 }}><UpcomingCard /></div>
          <div class="hb" style={{ order: 4 }}><Challenges ch={s.challenges} today={today} /></div>

          {(() => {
            const cur = currentProgramme(programmes('maths'), today);
            if (!cur || !cur.from || diffDays(cur.from, today) > 7 || diffDays(today, cur.to) > 0) return null;
            return (
              <div class="hb" style={{ order: 5 }}><a class="card click row colle-chip" href={`#/prog/${encodeURIComponent(cur.id)}`} style={{ gap: 12 }}>
                <span class="deck-ic"><Icon name="mic" size={18} /></span>
                <div class="grow" style={{ minWidth: 0 }}>
                  <div class="tiny faint">{cur.num ? `Colle ${cur.num}` : 'Colle'} de maths · {cur.from <= today ? 'cette semaine' : 'la semaine prochaine'}</div>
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
                  <div class="tiny faint">🇬🇧 {a.source} · {a.words} mots · {Math.max(1, Math.round(a.words / 200))} min</div>
                  <div class="art-day-t">{a.title}</div>
                  <div class="small" style={{ color: 'var(--primary)', fontWeight: 800, marginTop: 6 }}>Lire et préparer la colle →</div>
                </a>
              </div>
            );
          })()}
         </aside>
        </div>
      )}
    </div>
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
