// Réglage de la voix qui lit les cartes : automatique, téléphone, voix intégrée, Gemini (avec une clé).
import { Glyph } from './Icon.jsx';
import { useState, useEffect } from 'preact/hooks';
import { getGeminiKey } from '../lib/gemini.js';
import { voiceEngine, setVoiceEngine, setDeviceVoiceBad, activeEngine, testVoice, isAndroid, voiceRate, setVoiceRate, previewBuiltin, stopParts } from '../lib/speech.js';
import { builtinSupported, onVoiceProgress, VOICES, chosenVoice, setChosenVoice } from '../lib/builtinVoice.js';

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
        {test === 'testing' ? (dl ? `Téléchargement de la voix… ${Math.round(dl.loaded / 1e6)} Mo` : 'Lecture…') : 'Tester la voix'}
      </button>
      {test && test !== 'testing' && <div class="small">{test === 'ok' ? 'Si tu as entendu la phrase, tout est prêt.' : test}</div>}
      <b style={{ marginTop: 6 }}>Vitesse</b>
      <div class="seg">
        {[[0.85, 'Lente'], [1, 'Normale'], [1.15, 'Rapide']].map(([r, l]) => <button class={voiceRate() === r ? 'on' : ''} onClick={() => { setVoiceRate(r); force((x) => x + 1); }}>{l}</button>)}
      </div>
      {(activeEngine() === 'builtin' || engine === 'builtin') && <VoicePicker />}
    </div>
  );
}

/** Timbre de la voix intégrée, par langue, avec écoute (téléchargement au premier essai). */
function VoicePicker() {
  const [, force] = useState(0);
  const [busy, setBusy] = useState(null); // id en cours d'écoute
  const [err, setErr] = useState(null);
  const [dl, setDl] = useState(null);
  useEffect(() => onVoiceProgress((m) => setDl(m.done ? null : m)), []);
  useEffect(() => () => stopParts(), []);
  const listen = async (lang, id) => {
    if (busy) { stopParts(); setBusy(null); return; }
    setErr(null); setBusy(id);
    const r = await previewBuiltin(id);
    setBusy(null);
    if (r.ok) { setChosenVoice(lang, id); force((x) => x + 1); }
    else setErr({ id, message: /téléchargement|fetch|réseau|connexion/i.test(r.message) ? 'Téléchargement impossible : vérifie ta connexion, puis réessaie. La voix actuelle reste en place.' : r.message });
  };
  return (
    <div class="stack voice-picker" style={{ gap: 6, marginTop: 6 }}>
      <b>Timbre de la voix intégrée</b>
      <div class="tiny faint">Touche une voix pour l’écouter : elle est gardée si elle te plaît (téléchargée une fois, puis hors connexion). Les voix « HD » sonnent moins robotiques.</div>
      {[['fr', 'Français'], ['en', 'Anglais']].map(([lang, title]) => (
        <div class="stack" style={{ gap: 4 }}>
          <div class="tiny faint" style={{ marginTop: 4 }}>{title}</div>
          {VOICES[lang].map((v) => {
            const on = chosenVoice(lang) === v.id;
            return (
              <button type="button" class={`voice-opt ${on ? 'on' : ''}`} data-voice={v.id} onClick={() => listen(lang, v.id)} disabled={!!busy && busy !== v.id}>
                <span class="voice-name">{on ? '✓ ' : ''}{v.name}</span>
                <span class="tiny faint grow">{v.desc}</span>
                <span class="tiny">{busy === v.id ? (dl ? `${Math.round(dl.loaded / 1e6)} Mo…` : '…') : '▶︎ Écouter'}</span>
              </button>
            );
          })}
          {err && VOICES[lang].some((v) => v.id === err.id) && <div class="small"><Glyph e="⚠️" /> {err.message}</div>}
        </div>
      ))}
    </div>
  );
}
