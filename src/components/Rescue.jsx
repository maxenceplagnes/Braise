// Après une mauvaise note (DS ou colle) : les chapitres concernés, avec de quoi les reprendre tout de suite.
import { useStore, rescues, rescuePack, setGradeRescue, toast } from '../lib/store.js';
import { parseDay } from '../lib/dates.js';
import { plural } from '../lib/recap.js';
import { Glyph } from './Icon.jsx';

const fmt = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
export function RescueCard({ max = 2, back = '#/' }) {
  const s = useStore();
  return rescues(s).slice(0, max).map(({ g, r }) => {
    const subj = s.kv.subjects.find((x) => x.id === g.subject)?.name || g.subject;
    const title = g.title || `${g.kind === 'colle' ? 'Colle' : 'DS'} de ${subj.toLowerCase()}`;
    const names = r.chapters.map((k) => s.library.chapterMap.get(k)).filter(Boolean).map((c) => `${c.label}${c.title ? ` (${c.title})` : ''}`);
    const pack = rescuePack(r.chapters, s), end = parseDay(r.until).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    const q = (ids) => ids.map(encodeURIComponent).join(','), b = encodeURIComponent(back);
    return (
      <div class="card rescue-card" key={g.id}>
        <div class="row" style={{ alignItems: 'flex-start', gap: 12 }}>
          <span class="tile-ic"><Glyph e="🔁" /></span>
          <div class="grow" style={{ minWidth: 0 }}>
            <b>Rattrapage · {title} ({fmt(r.v20)}/20)</b>
            <div class="small muted">{names.length
              ? <>{names.join(', ')} {names.length > 1 ? 'remontent' : 'remonte'} en priorité dans ta séance du jour et tes cartes, jusqu’au {end}.{r.guessed && ' Chapitre retrouvé d’après l’intitulé.'}</>
              : <>Indique les chapitres du DS : ils remonteront en priorité dans ta séance du jour et tes cartes.</>}</div>
          </div>
        </div>
        <div class="row wrap" style={{ gap: 6, marginTop: 10 }}>
          {pack.ex.length > 0 && <a class="btn primary small" href={`#/drill?ids=${q(pack.ex)}&t=${encodeURIComponent('Rattrapage')}&back=${b}`}>{plural(pack.ex.length, 'exercice')}</a>}
          {pack.cards.length > 0 && <a class={`btn small ${pack.ex.length ? 'outline' : 'primary'}`} href={`#/review/${encodeURIComponent(g.subject)}?ids=${q(pack.cards)}&back=${b}`}>{plural(pack.cards.length, 'carte')}</a>}
          {names.length > 0 && !pack.ex.length && !pack.cards.length && <span class="small muted grow">Tout est maîtrisé sur ce chapitre. Bien joué.</span>}
          {g.kind !== 'colle' && (!names.length || r.guessed) && <a class={`btn small ${names.length ? 'ghost' : 'primary'}`} href={`#/stats?tab=grades&edit=${encodeURIComponent(g.id)}`}>{names.length ? 'Changer' : 'Choisir les chapitres'}</a>}
          <button class="btn ghost small" onClick={() => { setGradeRescue(g.id, 'off'); toast({ icon: '🔁', title: 'Rattrapage arrêté', action: { label: 'Annuler', run: () => setGradeRescue(g.id, undefined) }, duration: 5000 }); }}>Arrêter</button>
        </div>
      </div>
    );
  });
}
