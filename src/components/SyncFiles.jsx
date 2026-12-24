// Récupération des fiches du compte sur un nouvel appareil : progression, puis fiches introuvables.
import { Glyph } from './Icon.jsx';
import { useStore, syncNow } from '../lib/store.js';

export function SyncFiles({ compact = false }) {
  const s = useStore();
  const f = s.sync?.files;
  const missing = s.sync?.missing || [];
  if (f) {
    return (
      <div class={`card tint sync-files ${compact ? 'compact' : ''}`} role="status" aria-live="polite">
        <div class="row between" style={{ gap: 8 }}>
          <b class="small"><Glyph e="☁️" /> Récupération de tes fiches · {f.done}/{f.total}</b>
        </div>
        <div class="sync-bar"><i style={{ width: `${Math.round((f.done / Math.max(1, f.total)) * 100)}%` }} /></div>
        <div class="tiny faint" style={{ marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</div>
      </div>
    );
  }
  if (compact || !missing.length) return null;
  return (
    <div class="card tint small sync-files">
      <b>{missing.length} fiche{missing.length > 1 ? 's' : ''} pas encore dans le cloud</b>
      <div class="tiny faint" style={{ marginTop: 4 }}>{missing.slice(0, 4).join(', ')}{missing.length > 4 ? '…' : ''}</div>
      <div class="tiny" style={{ marginTop: 6 }}>Ouvre Epsilon sur l’appareil où tu les as importées (connecté à internet) : elles s’envoient toutes seules, puis reviens ici et appuie sur « Synchroniser ».</div>
      <button class="btn small outline" style={{ marginTop: 8 }} onClick={syncNow}>Réessayer</button>
    </div>
  );
}
