// Un seul compte à la fois sur l'appareil : déconnexion (garder ou effacer les données) et
// connexion avec un second compte Google (ne jamais mélanger les deux sans le demander).
import { ask, askDelete } from '../lib/ask.js';
import { useState } from 'preact/hooks';
import { useStore, signOut, wipeDevice, pendingBeforeWipe, resolveOtherAccount, exportBackup, toast } from '../lib/store.js';
import { Icon } from './Icon.jsx';
import { Sheet } from './Toasts.jsx';

const LOCAL_ONLY = 'Seront perdus, car ils ne sont que sur cet appareil : photos de copies, enregistrements de colles, PDF de programmes, articles collés, brouillons et clé Gemini.';

export function SignOutSheet({ onClose }) {
  const [step, setStep] = useState('ask'); // 'ask' | 'busy' | 'confirm'
  const [left, setLeft] = useState([]);
  const keep = async () => {
    onClose();
    try { await signOut(); } catch (e) { toast({ icon: '⚠️', title: 'Déconnexion impossible', text: e.message }); }
  };
  const check = async () => {
    setStep('busy');
    try { setLeft(await pendingBeforeWipe()); } catch (e) { setLeft([e.message || String(e)]); }
    setStep('confirm');
  };
  const erase = async () => {
    setStep('busy');
    try { await signOut(); await wipeDevice(); } catch (e) { toast({ icon: '⚠️', title: 'Effacement impossible', text: e.message }); setStep('confirm'); }
  };
  return (
    <Sheet onClose={step === 'busy' ? undefined : onClose}>
      <h2>Se déconnecter</h2>
      {step === 'ask' && (
        <div class="stack" style={{ gap: 10 }}>
          <p class="small muted" style={{ margin: 0 }}>Tes notes, tes fiches et ton historique sont aussi enregistrés sur cet appareil. Si tu le prêtes ou le partages, efface-les.</p>
          <button class="btn primary big" onClick={keep}>Me déconnecter et garder mes données</button>
          <button class="btn outline danger" onClick={check}><Icon name="trash" size={16} /> Me déconnecter et effacer cet appareil</button>
          <button class="btn ghost" onClick={onClose}>Annuler</button>
        </div>
      )}
      {step === 'busy' && <p class="small muted"><span class="spinner" /> Dernière synchronisation…</p>}
      {step === 'confirm' && (
        <div class="stack" style={{ gap: 10 }}>
          {left.length > 0
            ? <div class="card warn-card small"><b>Attention, tout n’est pas dans le cloud :</b> {left.join(' ; ')}. Exporte une sauvegarde avant d’effacer.</div>
            : <p class="small" style={{ margin: 0 }}>✓ Ta progression et tes PDF sont dans ton compte : tu les retrouveras en te reconnectant.</p>}
          <p class="small muted" style={{ margin: 0 }}>{LOCAL_ONLY}</p>
          <button class="btn outline" onClick={exportBackup}>Exporter une sauvegarde</button>
          <button class="btn outline danger" onClick={erase}><Icon name="trash" size={16} /> Effacer cet appareil</button>
          <button class="btn ghost" onClick={onClose}>Annuler</button>
        </div>
      )}
    </Sheet>
  );
}

export function OtherAccount() {
  const o = useStore((s) => s.otherAccount);
  const [busy, setBusy] = useState(false);
  if (!o) return null;
  const who = o.owner.name ? `au compte de ${o.owner.name}` : 'à un autre compte';
  const at = o.owner.syncedAt ? new Date(o.owner.syncedAt).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : null;
  const go = (choice) => async () => {
    setBusy(true);
    try { await resolveOtherAccount(choice); } catch (e) { toast({ icon: '⚠️', title: 'Action impossible', text: e.message }); }
    setBusy(false);
  };
  return (
    <Sheet>
      <h2>Cet appareil appartient déjà {who}</h2>
      <div class="stack" style={{ gap: 10 }}>
        <p class="small" style={{ margin: 0 }}>Tu viens de te connecter avec <b>{o.user.name || 'un autre compte'}</b>. Pour ne pas mélanger les notes et les révisions de deux personnes, rien n’a été synchronisé.</p>
        <p class="small muted" style={{ margin: 0 }}>{at ? `Dernière synchronisation des données présentes ici : ${at}. Ce qui a été fait depuis n’est que sur cet appareil.` : 'Les données présentes ici n’ont jamais été synchronisées : elles ne sont que sur cet appareil.'}</p>
        <button class="btn primary big" disabled={busy} onClick={go('cancel')}>Ne rien changer et me déconnecter</button>
        <button class="btn outline" disabled={busy} onClick={exportBackup}>Exporter une sauvegarde</button>
        <button class="btn outline danger" disabled={busy} onClick={() => askDelete(`Effacer les données présentes sur cet appareil ? ${LOCAL_ONLY}`, go('switch'), 'Effacer')}><Icon name="trash" size={16} /> Effacer cet appareil et ouvrir mon compte</button>
        <button class="btn ghost small" disabled={busy} onClick={() => ask('Copier les données présentes ici dans ce compte ? À faire seulement si les deux comptes sont à toi : on ne pourra plus les séparer.', { yes: 'Tout réunir' }, go('merge'))}>Les deux comptes sont à moi : tout réunir</button>
      </div>
    </Sheet>
  );
}
