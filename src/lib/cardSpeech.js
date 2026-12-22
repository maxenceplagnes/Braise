// Ce qu'on lit à voix haute pour une carte (bouton 🔊 « Lire ») : le recto ou le verso,
// découpé en morceaux avec leur langue (voix anglaise pour l'anglais, française sinon ;
// formules LaTeX dites comme à l'oral).
import { mathToSpeech } from './texSpeech.js';
import { courseQuestion } from './courseQuestion.js';
import { courseMask } from './cardMask.js';

const EN_WORDS = /\b(the|is|are|was|were|of|to|and|in|that|it|for|you|with|on|be|this|have|has|had|by|from|they|we|he|she|his|her|their|will|would|should|can|could|not|do|does|did|an|a|at|as|or|which|who|what|when|where|why|how|been|being|there|these|those|my|your|our|its|than|then|so|if|but|about|into|over)\b/gi;
const FR_WORDS = /\b(le|la|les|de|des|du|et|est|un|une|que|qui|en|pour|dans|pas|sur|au|aux|ce|ces|cette|il|elle|ils|elles|on|nous|vous|je|tu|son|sa|ses|leur|leurs|par|plus|ne|se|sont|été|être|avec|mais|ou|où|donc|car|si|tout|tous|toute)\b/gi;
/** Langue probable d'un morceau de texte (sans les formules). */
export function guessLang(text, fallback = 'fr-FR') {
  const t = String(text || '').replace(/\$[^$]*\$/g, ' ');
  if (/[àâçéèêëîïôùûüœ]/i.test(t)) return 'fr-FR';
  const en = (t.match(EN_WORDS) || []).length, fr = (t.match(FR_WORDS) || []).length;
  if (en > fr) return 'en-GB';
  if (fr > en) return 'fr-FR';
  return fallback;
}

const en = (text) => ({ text: String(text || '').replace(/\(.*?\)/g, '').replace(/\s*\/\s*/g, ', ').replace(/…/g, ''), lang: 'en-GB' });
const fr = (text) => ({ text: mathToSpeech(text), lang: 'fr-FR' });
/** Texte libre (carte perso) : chaque ligne ou partie « A = B », « A → B » est lue dans sa langue. */
function mixed(text, fallback) {
  const out = [];
  for (const line of String(text || '').split(/\n+/)) {
    for (const seg of line.split(/\s+(?:=|→|->|:|–|—)\s+(?![^$]*\$)/)) {
      if (!seg.trim()) continue;
      const lang = /\$/.test(seg) ? 'fr-FR' : guessLang(seg, fallback);
      out.push(lang === 'en-GB' ? en(seg) : fr(seg));
    }
  }
  return out;
}

/** { q: [{ text, lang }], a: [...] } pour une carte. `english` : paquet d'anglais. */
export function cardSpeech(card, { english = false } = {}) {
  if (card.vocab) {
    return card.dir === 'ef' ? { q: [en(card.en)], a: [fr(card.fr)] } : { q: [fr(card.fr)], a: [en(card.en)] };
  }
  if (card.gram) {
    const front = String(card.front || '');
    const isFr = /^Traduis/.test(front);
    // phrase à trous : lue en anglais, le trou devient « blank »
    const q = card.irregular && card.base ? [en(`to ${card.base}`)]
      : isFr ? [fr(front.replace(/^Traduis\s*:?\s*/, ''))] : [en(front.replace(/_{2,}/g, ' blank ').replace(/[()]/g, ', '))];
    const back = String(card.back || '').replace(/·/g, ',');
    return { q, a: [card.irregular && card.base ? en(`${card.base}, ${back.replace(/\//g, ' or ')}`) : en(back)] };
  }
  const fb = english ? 'en-GB' : 'fr-FR';
  if (card.auto && !card.front && card.aiA) return { q: [fr(card.aiQ)], a: mixed(card.aiA, fb) };
  if (card.auto && !card.front) {
    const cq = courseQuestion(card);
    // carte à trous : on lit le début visible de l'encadré, puis un blanc
    const mk = courseMask(card);
    const q = mk ? `${mk.prompt.replace(/\s*\?$/, '')}. ${mk.lead ? `${mk.lead} …` : ''}` : cq.q;
    // réponse : le début de l'encadré (quelques phrases), pas tout le texte extrait
    const sn = String(card.snippet || '');
    const cut = sn.length > 320 ? `${sn.slice(0, 320).replace(/([.;:])\s[^.;:]*$|\s+\S*$/, (_, p) => p || '')}…` : sn;
    return { q: [fr(q)], a: cut ? [fr(cut)] : [] };
  }
  return { q: mixed(card.front, fb), a: mixed(card.back, fb) };
}
