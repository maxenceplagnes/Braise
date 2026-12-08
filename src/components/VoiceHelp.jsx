// Réglage de la voix des cartes : voix du téléphone ou voix Gemini (pour qui a une clé).
import { useState } from 'preact/hooks';
import { getGeminiKey } from '../lib/gemini.js';
import { voiceEngine, setVoiceEngine, testGeminiVoice } from '../lib/speech.js';

/** Choix de la voix (affiché seulement avec une clé Gemini). */
export function VoiceSettings() {
  const [, force] = useState(0);
  const [gem, setGem] = useState(null); // null | 'testing' | 'ok' | message d'erreur
  if (!getGeminiKey()) return null;
  const engine = voiceEngine();
  const choose = (e) => { setVoiceEngine(e); force((x) => x + 1); };
  const testGem = async () => {
    setGem('testing');
    const r = await testGeminiVoice();
    setGem(r.ok ? 'ok' : r.message || 'La voix Gemini n’a pas pu parler.');
  };
  return (
    <div class="card stack" style={{ gap: 8 }}>
      <b>Voix utilisée pour lire les cartes</b>
      <div class="seg">
        {[['auto', 'Automatique'], ['device', 'Téléphone'], ['gemini', 'Gemini']].map(([k, l]) => (
          <button class={engine === k ? 'on' : ''} onClick={() => choose(k)}>{l}</button>
        ))}
      </div>
      <div class="tiny faint">
        {engine === 'auto' ? 'Voix du téléphone, et Gemini quand le téléphone ne lit pas.'
          : engine === 'device' ? 'Toujours la voix du téléphone.' : 'Toujours la voix Gemini (jouée comme les musiques ; chaque carte est gardée sur l’appareil après sa première lecture).'}
      </div>
      <button class="btn" onClick={testGem} disabled={gem === 'testing'}>{gem === 'testing' ? 'Gemini prépare la voix…' : '✨ Tester la voix Gemini'}</button>
      {gem && gem !== 'testing' && <div class="small">{gem === 'ok' ? '✅ Voix Gemini prête.' : `⚠️ ${gem}`}</div>}
    </div>
  );
}
