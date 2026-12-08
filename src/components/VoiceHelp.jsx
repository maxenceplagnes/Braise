// Réglage de la lecture à voix haute : test de la voix du téléphone (« Tu l'as entendue ? »),
// marche à suivre quand rien ne sort (Android, Xiaomi…), voix de secours Gemini.
import { useState } from 'preact/hooks';
import { Sheet } from './Toasts.jsx';
import { GeminiKeyForm } from './Gemini.jsx';
import { getGeminiKey } from '../lib/gemini.js';
import {
  testDeviceVoice, testGeminiVoice, voiceEngine, setVoiceEngine, deviceVoiceBad, setDeviceVoiceBad, isAndroid, canSpeak,
} from '../lib/speech.js';

const OK_KEY = 'braise-voice-ok';
/** La voix a été confirmée (l'élève l'a entendue) : on n'affiche plus « Pas de son ? ». */
export const voiceConfirmed = () => { try { return localStorage.getItem(OK_KEY) === '1'; } catch { return false; } };
const confirm = (v) => { try { if (v) localStorage.setItem(OK_KEY, '1'); else localStorage.removeItem(OK_KEY); } catch { /* rien */ } };

function AndroidSteps() {
  return (
    <ol class="small voice-steps">
      <li>Dans le <b>Play Store</b>, installe ou mets à jour <b>« Services vocaux Google »</b> (Speech Recognition &amp; Synthesis).</li>
      <li>Ouvre les <b>Paramètres</b> du téléphone et cherche <b>« synthèse vocale »</b> (sur Xiaomi : Paramètres supplémentaires → Accessibilité ou Langues et saisie → <i>Sortie de la synthèse vocale</i>).</li>
      <li>Choisis <b>« Services vocaux Google »</b> comme moteur préféré (pas le moteur Xiaomi).</li>
      <li>Touche la roue dentée à côté → <b>Installer les données vocales</b> → <b>Français</b> et <b>Anglais (Royaume-Uni)</b>.</li>
      <li>Vérifie que le moteur parle avec <b>« Écouter un exemple »</b>, puis reviens ici et refais le test.</li>
    </ol>
  );
}

/** Contenu des réglages de la voix (dans une feuille ou dans Réglages). */
export function VoiceSettings({ onDone }) {
  const [, force] = useState(0);
  const [step, setStep] = useState(null); // null | 'testing' | 'ask' | 'bad' | 'good'
  const [info, setInfo] = useState(null);
  const [gem, setGem] = useState(null); // null | 'testing' | 'ok' | message d'erreur
  const engine = voiceEngine();
  const hasKey = !!getGeminiKey();

  const test = async () => {
    setStep('testing');
    const r = await testDeviceVoice();
    setInfo(r);
    setStep('ask');
  };
  const heard = (yes) => {
    setDeviceVoiceBad(!yes);
    confirm(yes);
    setStep(yes ? 'good' : 'bad');
  };
  const testGem = async () => {
    setGem('testing');
    const r = await testGeminiVoice();
    setGem(r.ok ? 'ok' : r.message || 'La voix Gemini n’a pas pu parler.');
    if (r.ok) confirm(true);
  };
  const choose = (e) => { setVoiceEngine(e); force((x) => x + 1); };

  return (
    <div class="stack" style={{ gap: 12 }}>
      <div class="card stack" style={{ gap: 8 }}>
        <b>1. La voix du téléphone</b>
        {!canSpeak() ? <div class="small muted">Ce navigateur n’a pas de synthèse vocale. Utilise la voix Gemini ci-dessous.</div> : (
          <>
            <button class="btn" onClick={test} disabled={step === 'testing'}>{step === 'testing' ? 'Écoute…' : '🔊 Tester la voix du téléphone'}</button>
            {step === 'ask' && (
              <div class="stack" style={{ gap: 6 }}>
                <div class="small"><b>Tu as entendu « Bonjour ! Si tu m’entends… » ?</b></div>
                <div class="row" style={{ gap: 8 }}>
                  <button class="btn primary" onClick={() => heard(true)}>Oui</button>
                  <button class="btn" onClick={() => heard(false)}>Non, rien</button>
                </div>
                {info && <div class="tiny faint">Voix annoncées par le navigateur : {info.voices.total} (français {info.voices.fr}, anglais {info.voices.en}){info.error ? ` · ${info.error === 'silence' ? 'le moteur n’a pas commencé à parler' : `erreur : ${info.error}`}` : ''}</div>}
              </div>
            )}
            {step === 'good' && <div class="small">✅ Parfait, les cartes seront lues avec la voix du téléphone.</div>}
            {(step === 'bad' || (step == null && deviceVoiceBad())) && (
              <div class="stack" style={{ gap: 6 }}>
                <div class="small">Le son des musiques marche mais pas la lecture : c’est le <b>moteur de synthèse vocale</b> du téléphone qui ne parle pas (souvent une voix non installée, ou le moteur du fabricant). {isAndroid() ? 'Pour le régler :' : 'Vérifie la voix dans les réglages du téléphone, ou utilise la voix Gemini.'}</div>
                {isAndroid() && <AndroidSteps />}
                <div class="tiny faint">Ouvre Epsilon dans <b>Chrome</b> : le navigateur du fabricant n’a parfois pas de synthèse vocale.</div>
              </div>
            )}
          </>
        )}
      </div>

      <div class="card stack" style={{ gap: 8 }}>
        <b>2. Voix de secours : Gemini</b>
        <div class="small muted">Lue par Gemini avec ta clé gratuite, puis jouée comme les musiques : elle marche même si le téléphone reste muet. Le texte de la carte (pas tes notes) est envoyé à Google ; chaque carte n’est demandée qu’une fois puis gardée sur l’appareil. La limite gratuite est faible : si elle est atteinte, réessaie plus tard.</div>
        {!hasKey ? (
          <details class="help">
            <summary>Ajouter une clé Gemini (2 minutes, gratuit)</summary>
            <div style={{ marginTop: 8 }}><GeminiKeyForm onSaved={() => force((x) => x + 1)} /></div>
          </details>
        ) : (
          <>
            <button class="btn" onClick={testGem} disabled={gem === 'testing'}>{gem === 'testing' ? 'Gemini prépare la voix…' : '✨ Tester la voix Gemini'}</button>
            {gem && gem !== 'testing' && <div class="small">{gem === 'ok' ? '✅ Voix Gemini prête.' : `⚠️ ${gem}`}</div>}
          </>
        )}
      </div>

      <div class="card stack" style={{ gap: 8 }}>
        <b>Voix utilisée pour lire les cartes</b>
        <div class="seg">
          {[['auto', 'Automatique'], ['device', 'Téléphone'], ['gemini', 'Gemini']].map(([k, l]) => (
            <button class={engine === k ? 'on' : ''} onClick={() => choose(k)} disabled={k === 'gemini' && !hasKey}>{l}</button>
          ))}
        </div>
        <div class="tiny faint">
          {engine === 'auto' ? `Voix du téléphone, et Gemini si le téléphone reste muet${hasKey ? '' : ' (il faut une clé)'}.${deviceVoiceBad() && hasKey ? ' Actuellement : Gemini.' : ''}`
            : engine === 'device' ? 'Toujours la voix du téléphone.' : 'Toujours la voix Gemini.'}
        </div>
      </div>
      {onDone && <button class="btn primary" onClick={onDone}>Fermer</button>}
    </div>
  );
}

export function VoiceHelpSheet({ onClose }) {
  return (
    <Sheet onClose={onClose}>
      <h2>Pas de son ?</h2>
      <p class="small muted" style={{ marginTop: 4 }}>Teste la voix, puis suis la marche à suivre si rien ne sort.</p>
      <VoiceSettings onDone={onClose} />
    </Sheet>
  );
}
