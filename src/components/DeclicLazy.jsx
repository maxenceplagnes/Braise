// Accès léger aux méthodes « déclic » depuis les écrans toujours chargés (exercice,
// carnet) : la banque de méthodes n'est téléchargée qu'au premier usage.
import { useEffect, useState } from 'preact/hooks';
import { Icon } from './Icon.jsx';

let mod = null;
const load = () => (mod ||= import('./Declic.jsx'));
const SCI = ['maths', 'physique', 'chimie'];

export function DeclicLauncher({ ex }) {
  const [M, setM] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!SCI.includes(ex.subjectId)) return null;
  const go = async () => {
    setBusy(true);
    try { const m = await load(); setM(() => m.DeclicSheet); setOpen(true); } finally { setBusy(false); }
  };
  return (
    <>
      <button class="btn ghost small dc-btn" disabled={busy} onClick={go}><Icon name="bulb" size={16} /> Méthodes déclic</button>
      {open && M && <M ex={ex} onClose={() => setOpen(false)} />}
    </>
  );
}

export function MethodSuggestLazy({ ex }) {
  const [M, setM] = useState(null);
  useEffect(() => { let on = true; if (SCI.includes(ex.subjectId)) load().then((m) => on && setM(() => m.MethodSuggest)); return () => { on = false; }; }, [ex.id]);
  return M ? <M ex={ex} /> : null;
}
