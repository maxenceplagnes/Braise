// Découpage hybride : bouton « Découper avec Gemini » pour un PDF dont la mise en page
// n'est pas reconnue (ou mal découpée) par l'algorithme.
import { useState } from 'preact/hooks';
import { aiSplitDoc, toast } from '../lib/store.js';
import { getGeminiKey } from '../lib/gemini.js';
import { Icon } from './Icon.jsx';
import { plural } from '../lib/recap.js';

const STEP = { read: 'Lecture du PDF…', scan: 'Document scanné : préparation des pages…', ai: 'Gemini lit le document…', cut: 'Découpage des exercices…' };
export const countsLabel = (c) => [c.statement && `${c.statement} énoncés`, c.hint && `${c.hint} indications`, c.correction && `${c.correction} corrections`, c.card && `${plural(c.card, 'carte')} de révision`].filter(Boolean).join(' · ');

export function AiSplitButton({ docId, label = 'Découper avec Gemini', onDone, onNavigate }) {
  const [step, setStep] = useState(null);
  if (!getGeminiKey()) {
    return <p class="tiny faint ai-split-nokey">Mise en page inconnue ? Avec ta clé Gemini gratuite (<a class="link" href="#/settings?p=ia" onClick={onNavigate}>Réglages → Gemini</a>), Epsilon peut faire découper ce document par Gemini.</p>;
  }
  const go = async () => {
    setStep('read');
    try {
      const r = await aiSplitDoc(docId, { onStep: setStep });
      toast({ icon: '✨', title: 'Découpé par Gemini', text: countsLabel(r.counts) || 'Aucun exercice trouvé', duration: 5000 });
      onDone?.(r);
    } catch (e) {
      console.error(e);
      toast({ icon: '⚠️', title: 'Découpage impossible', text: e.message, duration: 6000 });
    } finally { setStep(null); }
  };
  return (
    <button class="btn outline small ai-split" disabled={!!step} onClick={go}>
      <Icon name="sparkle" size={15} /> {step ? STEP[step] : label}
    </button>
  );
}
