// Lien compact vers la boîte à outils d'une matière (depuis l'onglet Colle) :
// les outils ne s'empilent plus sous les colles.
import { Icon } from './Icon.jsx';

export const TOOL_SUBJECTS = [
  ['maths', 'Maths'], ['physique', 'Physique'], ['anglais', 'Anglais'], ['francais', 'Français'],
  ['info', 'Info'], ['si', 'SI'], ['tout', 'Tout'],
];
/** Onglet d'Outils où se trouvent les cartes d'une matière. */
export const toolsTabOf = (subjectId) => ({ maths: 'maths', physique: 'physique', chimie: 'physique', anglais: 'anglais', francais: 'francais', info: 'info', si: 'si' }[subjectId] || 'tout');
const NAMES = {
  maths: ['Cartes', 'Épreuve chronométrée', 'Concours blanc', 'QCM', 'Gammes', 'Méthodes déclic'],
  physique: ['Cartes', 'Épreuve chronométrée', 'Concours blanc', 'QCM', 'Physique express', 'Méthodes déclic'],
  anglais: ['Synthèse', 'Thème', 'Vocabulaire', 'Grammaire', 'Concours blanc'],
  francais: ['Culture générale', 'Dissertation', 'Carnet de citations', 'Concours blanc'],
};
const LABEL = { maths: 'de maths', physique: 'de physique-chimie', anglais: 'd’anglais', francais: 'de français' };

export function ToolsLink({ subject }) {
  return (
    <a class="card click ol-link half" href={`#/outils?s=${subject}`}>
      <span class="deck-ic big-ic"><Icon name="tools" size={22} /></span>
      <span class="grow" style={{ minWidth: 0 }}>
        <b>Outils {LABEL[subject] || ''}</b>
        <span class="ol-chips">{(NAMES[subject] || []).map((n) => <span class="chip">{n}</span>)}</span>
      </span>
      <Icon name="chevron" size={18} />
    </a>
  );
}
