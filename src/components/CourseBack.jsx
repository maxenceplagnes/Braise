// Verso d'une carte du cours : la réponse rédigée (Gemini, camarade ou base de cours Epsilon) et l'encadré du PDF,
// ou seulement l'encadré du PDF.
import { Glyph } from './Icon.jsx';
import { Crop } from './Crop.jsx';
import { MathText } from './MathText.jsx';

export function CourseBack({ card, open = false }) {
  if (!card.aiA) return card.part ? <Crop part={card.part} /> : null;
  return (
    <div class="course-back">
      <div class="flash-back ai-answer"><MathText text={card.aiA} /></div>
      {card.part && (
        <details class="ai-box" open={open}>
          <summary>Voir l’encadré du cours</summary>
          <Crop part={card.part} />
        </details>
      )}
      {card.aiBy === 'ref'
        ? <div class="tiny faint ai-by"><Glyph e="📘" /> Fiche Epsilon (programme de MPSI){card.part ? ' · compare avec l’encadré de ton cours : ton prof peut le formuler autrement' : ' · notion du programme qui n’a pas d’encadré dans ton cours'}</div>
        : <div class="tiny faint ai-by"><Glyph e="✨" /> {card.aiBy === 'classe' ? 'Rédigée par Gemini pour ta classe' : 'Rédigée par Gemini'} à partir de ton cours · vérifie avec l’encadré en cas de doute</div>}
    </div>
  );
}
