// Veille de DS : 5 jours avant un DS, l'accueil montre le plan de révision jour par jour
// (chapitres du jour, séance, cartes, carnet d'erreurs) ; la séance du jour suit ce plan.
import { useState } from 'preact/hooks';
import { useStore, dsPreps, setDsPrep, planStatus, deckStats, toast, guessDsChapters } from '../lib/store.js';
import { parseDay } from '../lib/dates.js';
import { Sheet } from './Toasts.jsx';
import { Icon, Glyph } from './Icon.jsx';

const wd = (d) => parseDay(d).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
const leftLabel = (n) => (n === 1 ? 'demain' : `dans ${n} jours`);

function chapterName(s, k, short = false) {
  const c = s.library.chapterMap.get(k);
  if (!c) return k;
  return short ? c.short || c.label : `${c.label}${c.title ? ` · ${c.title}` : ''}`;
}

export function DsPrepSheet({ prep, onClose }) {
  const s = useStore();
  const all = s.library.chapters.filter((c) => c.subjectId === prep.ev.subject && c.exercises.some((e) => e.statement));
  const [sel, setSel] = useState(() => new Set(prep.chapters));
  const toggle = (k) => setSel((x) => { const n = new Set(x); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const save = () => {
    const chapters = all.map((c) => c.key).filter((k) => sel.has(k));
    if (!chapters.length) return;
    setDsPrep(prep.key, { chapters });
    toast({ icon: '📝', title: 'Plan de révision mis à jour', text: `${chapters.length} chapitre${chapters.length > 1 ? 's' : ''} au programme du DS.` });
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <h2>Chapitres du {prep.ev.title || 'DS'}</h2>
      <p class="small muted">Coche ce qui tombe au DS du {parseDay(prep.ev.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}. Ils sont répartis sur les jours qui restent, et la veille sert à tout relire.</p>
      <div class="prep-chs">
        {all.map((c) => (
          <button class={`chip-btn ${sel.has(c.key) ? 'on' : ''}`} aria-pressed={sel.has(c.key)} onClick={() => toggle(c.key)}>
            {sel.has(c.key) ? '✓ ' : ''}{c.label}{c.title ? ` · ${c.title}` : ''}
          </button>
        ))}
      </div>
      <div class="row wrap" style={{ gap: 8, marginTop: 14 }}>
        <button class="btn primary grow" disabled={!sel.size} onClick={save}>Enregistrer</button>
        <button class="btn ghost" onClick={() => setSel(new Set(guessDsChapters(prep.ev, s)))}>Deviner</button>
      </div>
      <button class="btn ghost danger block" style={{ marginTop: 10 }} onClick={() => {
        setDsPrep(prep.key, { off: true });
        toast({ icon: '📝', title: 'Pas de préparation pour ce DS', text: 'Ta séance du jour redevient normale.' });
        onClose();
      }}>Ne pas préparer ce DS</button>
    </Sheet>
  );
}

function PrepOne({ p }) {
  const s = useStore();
  const [edit, setEdit] = useState(false);
  const sid = p.ev.subject;
  const ps = planStatus(sid);
  const cards = deckStats(sid);
  const mistakes = (s.kv.mistakes || []).filter((m) => !m.deleted && !m.solved && m.subjectId === sid).length;
  const workedOn = (date, keys) => s.logs.some((l) => !l.cardId && sameDay(l.ts, date) && keys.includes(s.library.exercises.get(l.exId)?.chapterKey));
  const sessionDone = ps.total > 0 && ps.done >= ps.total;
  const todayCh = p.today?.chapters || [];
  return (
    <div class={`card prep-card ${p.eve ? 'is-eve' : ''}`}>
      <div class="row" style={{ alignItems: 'flex-start', gap: 12 }}>
        <span class="tile-ic"><Glyph e="📝" /></span>
        <div class="grow" style={{ minWidth: 0 }}>
          <b>{p.eve ? `Veille du ${p.ev.title || 'DS'}` : `${p.ev.title || 'DS'} ${leftLabel(p.left)}`}</b>
          <div class="small muted">{p.eve
            ? 'On consolide : carnet d’erreurs, cartes et exercices déjà vus. Pas de nouvel exercice difficile, et couche-toi tôt.'
            : 'Ta séance du jour révise ses chapitres, un peu chaque jour.'}</div>
        </div>
      </div>

      <div class="prep-days" role="list" aria-label="Plan de révision">
        {p.days.map((d) => {
          const past = d.date < s.today, now = d.date === s.today;
          const done = past ? workedOn(d.date, d.chapters) : now && sessionDone;
          return (
            <div role="listitem" class={`prep-day ${now ? 'now' : ''} ${past ? 'past' : ''} ${d.eve ? 'eve' : ''} ${done ? 'done' : ''}`}
              title={d.eve ? 'Veille : tout relire' : d.chapters.map((k) => chapterName(s, k)).join(', ')}>
              <span class="pd-wd">{now ? 'Auj.' : wd(d.date)}</span>
              <span class="pd-ch">{d.eve ? '🌙' : done ? '✓' : d.chapters.map((k) => chapterName(s, k, true)).join(' ')}</span>
            </div>
          );
        })}
        <div role="listitem" class="prep-day ds"><span class="pd-wd">{wd(p.ev.date)}</span><span class="pd-ch">DS</span></div>
      </div>

      {!p.eve && todayCh.length > 0 && (
        <div class="small" style={{ marginTop: 8 }}><b>Aujourd’hui :</b> {todayCh.map((k) => chapterName(s, k)).join(', ')}</div>
      )}

      <div class="prep-todo">
        <a class={`prep-row ${sessionDone ? 'ok' : ''}`} href={`#/session?s=${encodeURIComponent(sid)}`}>
          <span class="prep-ck">{sessionDone ? '✓' : ''}</span>
          <span class="grow">Séance du jour <span class="faint">· {ps.done}/{ps.total} exercice{ps.total > 1 ? 's' : ''}</span></span>
          <Icon name="chevron" size={16} />
        </a>
        {cards.total > 0 && (
          <a class={`prep-row ${cards.todo === 0 ? 'ok' : ''}`} href={`#/review/${encodeURIComponent(sid)}`}>
            <span class="prep-ck">{cards.todo === 0 ? '✓' : ''}</span>
            <span class="grow">Cartes <span class="faint">· {cards.todo ? `${cards.todo} à revoir` : 'à jour'}</span></span>
            <Icon name="chevron" size={16} />
          </a>
        )}
        {mistakes > 0 && (p.eve || p.left <= 3) && (
          <a class="prep-row" href={`#/erreurs?s=${encodeURIComponent(sid)}`}>
            <span class="prep-ck" />
            <span class="grow">Relire le carnet d’erreurs <span class="faint">· {mistakes} erreur{mistakes > 1 ? 's' : ''}</span></span>
            <Icon name="chevron" size={16} />
          </a>
        )}
      </div>

      <div class="row between" style={{ marginTop: 8, gap: 8 }}>
        <span class="tiny faint" style={{ minWidth: 0 }}>{p.chapters.length} chapitre{p.chapters.length > 1 ? 's' : ''}{p.auto ? ` (deviné${p.chapters.length > 1 ? 's' : ''} d’après ce que tu as travaillé)` : ''}</span>
        <button class="btn ghost small" onClick={() => setEdit(true)}>Modifier</button>
      </div>
      {edit && <DsPrepSheet prep={p} onClose={() => setEdit(false)} />}
    </div>
  );
}

const sameDay = (ts, date) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === date;
};

/** Accueil : un plan par DS à venir (au plus deux). */
export function DsPrepCard() {
  const s = useStore();
  const list = dsPreps(s).slice(0, 2);
  if (!list.length) return null;
  return list.map((p) => <PrepOne p={p} key={p.key} />);
}
