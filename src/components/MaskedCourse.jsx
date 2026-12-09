// Recto « à trous » des cartes du cours sans IA : l'encadré du PDF avec des caches
// (condition d'une définition, conclusion d'un théorème, mot défini, formule…).
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Crop } from './Crop.jsx';
import { db } from '../lib/db.js';
import { courseMask } from '../lib/cardMask.js';

const seen = new Map(); // docId → PDF présent sur l'appareil ?

/** Le PDF d'origine est-il sur cet appareil ? (null : on ne sait pas encore) */
export function useHasBlob(id, wanted = true) {
  const [has, setHas] = useState(() => (wanted && id ? seen.get(id) ?? null : false));
  useEffect(() => {
    if (!wanted || !id) { setHas(false); return; }
    if (seen.has(id)) { setHas(seen.get(id)); return; }
    let off = false;
    db.get('blobs', id).then((b) => { seen.set(id, !!b); if (!off) setHas(!!b); }).catch(() => { if (!off) setHas(false); });
    return () => { off = true; };
  }, [id, wanted]);
  return has;
}

export { courseMask };

/** { mask, pending } : mask seulement si le PDF est là pour l'afficher. */
export function useCourseMask(card) {
  const mask = useMemo(() => courseMask(card), [card]);
  const has = useHasBlob(card?.part?.docId, !!mask);
  return { mask: mask && has ? mask : null, pending: !!mask && has === null };
}

/** L'encadré avec ses caches ; `revealed` les fait disparaître (après « Afficher la réponse »). */
export function MaskedCrop({ card, mask, revealed = false }) {
  // on resserre la zone à droite sur le texte : un encadré court s'affiche plus grand (lisible sur téléphone)
  const part = useMemo(() => {
    const segments = (mask.segments || card.part.segments).map((g, i) => {
      const right = Math.max(...card.lines.filter((l) => l.s === i).map((l) => l.r), ...mask.rects.filter((r) => r.s === i).map((r) => r.x1));
      return Number.isFinite(right) && right + 10 < g.x1 ? { ...g, x1: right + 10 } : g;
    });
    return { ...card.part, segments };
  }, [card, mask]);
  return <Crop part={part} mask={mask.rects} variant={revealed ? 'revealed' : ''} />;
}
