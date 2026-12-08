// Réglage de la voix qui lit les cartes : automatique, téléphone, voix intégrée, Gemini (avec une clé).
import { useState, useEffect } from 'preact/hooks';
import { getGeminiKey } from '../lib/gemini.js';
import { voiceEngine, setVoiceEngine, setDeviceVoiceBad, activeEngine, testVoice, isAndroid } from '../lib/speech.js';
import { builtinSupported, onVoiceProgress } from '../lib/builtinVoice.js';

const NAMES = { device: 'la voix du téléphone', builtin: 'la voix intégrée d’Epsilon', gemini: 'la voix Gemini' };

export function VoiceSettings() {
  const [, force] = useState(0);
  const [test, setTest] = useState(null); // null | 'testing' | 'ok' | message d'erreur
  const [dl, setDl] = useState(null);
  useEffect(() => onVoiceProgress((m) => setDl(m.done ? null : m)), []);
  const key = !!getGeminiKey();
  const engine = voiceEngine();
  const choose = (e) => { setVoiceEngine(e); if (e === 'auto') setDeviceVoiceBad(false); setTest(null); force((x) => x + 1); };
  const run = async () => { setTest('testing'); const r = await testVoice(); setTest(r.ok ? 'ok' : r.message || 'La voix n’a pas pu parler.'); };
  const opts = [['auto', 'Automatique'], ['device', 'Téléphone']];
  if (builtinSupported()) opts.push(['builtin', 'Intégrée']);
  if (key) opts.push(['gemini', 'Gemini']);
  const help = {
    auto: isAndroid() ? 'Voix intégrée d’Epsilon (le moteur des téléphones Android reste parfois muet).' : 'Voix du téléphone, et voix intégrée d’Epsilon si rien ne sort.',
    device: 'Toujours le moteur de synthèse du téléphone.',
    builtin: 'Voix calculée par Epsilon sur l’appareil et jouée comme les musiques : marche même quand le téléphone reste muet. Téléchargée une fois (≈30 Mo, plus ≈60 Mo pour l’anglais), puis hors connexion.',
    gemini: 'Toujours la voix Gemini (chaque carte est gardée sur l’appareil après sa première lecture).',
  }[engine];
  return (
    <div class="card stack" style={{ gap: 8 }}>
      <b>Voix utilisée pour lire les cartes</b>
      <div class="seg">
        {opts.map(([k, l]) => <button class={engine === k ? 'on' : ''} onClick={() => choose(k)}>{l}</button>)}
      </div>
      <div class="tiny faint">{help}{engine === 'auto' ? ` En ce moment : ${NAMES[activeEngine()]}.` : ''}</div>
      <button class="btn" onClick={run} disabled={test === 'testing'}>
        {test === 'testing' ? (dl ? `Téléchargement de la voix… ${Math.round(dl.loaded / 1e6)} Mo` : 'Lecture…') : '🔊 Tester la voix'}
      </button>
      {test && test !== 'testing' && <div class="small">{test === 'ok' ? '✅ Si tu as entendu la phrase, tout est prêt.' : `⚠️ ${test}`}</div>}
    </div>
  );
}
