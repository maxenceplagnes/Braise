import { useStore } from '../lib/store.js';
import { BADGES, FLAME_TIERS, levelFor, isSuccess } from '../lib/game.js';
import { addDays, parseDay } from '../lib/dates.js';
import { Flame } from '../components/Flame.jsx';
import { Stars } from '../components/Stars.jsx';

export function Progress() {
  const s = useStore();
  const { game, logs, kv } = s;
  const lv = levelFor(game.xp);
  const frozen = new Set(kv.frozenDays);
  const success = logs.length ? Math.round((logs.filter(isSuccess).length / logs.length) * 100) : 0;
  const minutes = Math.round(logs.reduce((a, l) => a + (l.durationSec || 0), 0) / 60);

  // calendrier : 20 dernières semaines, colonnes = semaines (lundi en haut)
  const weeks = 20;
  const dow = (parseDay(s.today).getDay() + 6) % 7;
  const start = addDays(s.today, -dow - (weeks - 1) * 7);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));

  const byStars = [1, 2, 3, 4, 5].map((n) => {
    const ls = logs.filter((l) => l.stars === n);
    return { n, count: ls.length, rate: ls.length ? ls.filter(isSuccess).length / ls.length : 0 };
  });

  return (
    <div>
      <div class="page-head">
        <div>
          <div class="eyebrow">Progrès</div>
          <h1>Ton parcours</h1>
        </div>
      </div>

      <div class="stats">
        <div class="stat"><b>🔥 {game.streak}</b><span>série actuelle</span></div>
        <div class="stat"><b>{game.best}</b><span>meilleure série</span></div>
        <div class="stat"><b>{logs.length}</b><span>{logs.length > 1 ? 'exercices faits' : 'exercice fait'}</span></div>
        <div class="stat"><b>{success}%</b><span>de réussite</span></div>
      </div>

      <div class="card" style={{ marginTop: 14 }}>
        <div class="row between">
          <div><div class="eyebrow">Niveau</div><h2>Niveau {lv.level}</h2></div>
          <div class="right small muted">{game.xp} XP · {minutes} min de travail</div>
        </div>
        <div class="level-bar" style={{ marginTop: 10 }}><div style={{ width: `${lv.progress * 100}%` }} /></div>
        <div class="tiny faint" style={{ marginTop: 6 }}>Encore {lv.toNext} XP pour le niveau {lv.level + 1}. Plus l’exercice a d’étoiles, plus il rapporte.</div>
      </div>

      <div class="section-title"><h2>Calendrier</h2><span class="small faint">❄ = gel utilisé</span></div>
      <div class="card">
        <div class="heat">
          {cells.map((d) => {
            const n = game.active.get(d) || 0;
            const cls = d > s.today ? 'future' : n >= 4 ? 'l3' : n >= 2 ? 'l2' : n >= 1 ? 'l1' : frozen.has(d) ? 'ice' : '';
            return <i class={cls} title={`${d} : ${n} exercice${n > 1 ? 's' : ''}`} />;
          })}
        </div>
      </div>

      <div class="section-title"><h2>Flammes</h2><span class="small faint">la couleur change avec la série</span></div>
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

      <div class="section-title"><h2>Par difficulté</h2></div>
      <div class="card">
        {byStars.map((r) => (
          <div class="row" style={{ padding: '6px 0' }}>
            <span style={{ width: 92 }}><Stars n={r.n} /></span>
            <div class="grow bar" style={{ height: 10 }}><span style={{ width: `${r.rate * 100}%`, background: 'var(--mint)' }} /></div>
            <span class="small muted" style={{ width: 92, textAlign: 'right' }}>{r.count ? `${Math.round(r.rate * 100)}% · ${r.count}` : '—'}</span>
          </div>
        ))}
        <p class="tiny faint" style={{ margin: '8px 0 0' }}>❄ Chaque exercice ★★★★★ réussi rapporte un gel de série (et chaque semaine complète aussi), jusqu’à 5 en réserve.</p>
      </div>
    </div>
  );
}
