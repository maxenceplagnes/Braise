// « À volonté » : continuer un paquet autant qu'on veut, au-delà des cartes recommandées du jour.
import { useStore, freeStats } from '../lib/store.js';

export const FREE = { new: 'Nouvelles', seen: 'Déjà vues', mix: 'Les deux' };

/** Le choix : liens vers la révision, ou `onPick(mode)` quand on y est déjà. */
export function FreeCards({ subjectId, chKey = null, sub = null, list = null, onPick, onGo }) {
  useStore();
  const n = freeStats(subjectId, { chKey, sub, list });
  const modes = [n.fresh > 0 && ['new', n.fresh], n.seen > 0 && ['seen', n.seen], n.fresh > 0 && n.seen > 0 && ['mix', n.fresh + n.seen]].filter(Boolean);
  if (!modes.length) return null;
  const href = (m) => `#/review/${encodeURIComponent(subjectId)}?${new URLSearchParams({ ...(sub && { sub }), ...(list && { list }), ...(chKey && { chapter: chKey }), libre: m })}`;
  return (
    <div class="free-pick">
      <div class="small"><b>À volonté</b> <span class="muted">· tu t’arrêtes quand tu veux</span></div>
      <div class="free-row">
        {modes.map(([m, k]) => {
          const body = <><b>{FREE[m]}</b><span>{k}</span></>;
          return onPick ? <button class="btn outline free-btn" onClick={() => onPick(m)}>{body}</button> : <a class="btn outline free-btn" href={href(m)} onClick={onGo}>{body}</a>;
        })}
      </div>
    </div>
  );
}
