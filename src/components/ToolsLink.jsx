// Lien compact vers la boîte à outils d'une matière (depuis l'onglet Colle) :
// les outils ne s'empilent plus sous les colles.
import { Icon } from './Icon.jsx';

export const TOOL_SUBJECTS = [
  ['cartes', '🃏 Cartes'], ['maths', '📐 Maths'], ['physique', '⚛️ Physique'], ['anglais', '🇬🇧 Anglais'], ['francais', '📖 Français'],
  ['info', '💻 Info'], ['si', '⚙️ SI'], ['tout', '🧭 Tout'],
];
const NAMES = {
  maths: ['Épreuve chronométrée', 'Concours blanc', 'QCM', 'Gammes', 'Méthodes déclic'],
  physique: ['Épreuve chronométrée', 'Concours blanc', 'QCM', 'Physique express', 'Méthodes déclic'],
  anglais: ['Synthèse', 'Thème', 'Vocabulaire', 'Grammaire', 'Concours blanc'],
  francais: ['Dissertation', 'Carnet de citations', 'Concours blanc'],
};
const LABEL = { maths: 'de maths', physique: 'de physique-chimie', anglais: 'd’anglais', francais: 'de français' };

export function ToolsLink({ subject }) {
  return (
    <a class="card click ol-link" href={`#/outils?s=${subject}`}>
      <span class="deck-ic big-ic">🧰</span>
      <span class="grow" style={{ minWidth: 0 }}>
        <b>Outils {LABEL[subject] || ''}</b>
        <span class="ol-chips">{(NAMES[subject] || []).map((n) => <span class="chip">{n}</span>)}</span>
      </span>
      <Icon name="chevron" size={18} />
    </a>
  );
}
