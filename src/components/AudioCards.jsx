// Mode audio des cartes : l'appli lit la question, laisse quelques secondes pour répondre
// dans sa tête, puis lit la réponse. Pour réviser dans les transports ou en marchant.
// « Noter chaque carte » : on attend ta note (comme d'habitude) ; sinon on enchaîne sans
// rien enregistrer (pas d'XP : simple écoute).
import { useEffect, useRef, useState } from 'preact/hooks';
import { sayAsync, stopSpeech, mathToSpeech, canSpeak } from '../lib/speech.js';
import { courseQuestion } from '../lib/courseQuestion.js';
import { Icon } from './Icon.jsx';

const KEY = 'braise-audio';
export const audioPrefs = () => { try { return { think: 5, rate: true, speed: 1, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { think: 5, rate: true, speed: 1 }; } };
const savePrefs = (p) => localStorage.setItem(KEY, JSON.stringify(p));

/** Ce qu'on lit pour une carte : { q: [{ text, lang }], a: [...] }. */
export function cardSpeech(card) {
  const fr = (text) => ({ text: mathToSpeech(text), lang: 'fr-FR' });
  const en = (text) => ({ text: String(text || '').replace(/\(.*?\)/g, '').replace(/\s*\/\s*/g, ', '), lang: 'en-GB' });
  if (card.vocab) {
    return card.dir === 'ef'
      ? { q: [en(card.en)], a: [fr(card.fr)] }
      : { q: [fr(card.fr), { text: 'en anglais ?', lang: 'fr-FR' }], a: [en(card.en)] };
  }
  if (card.gram) {
    const front = String(card.front || '');
    const isFr = /^Traduis/.test(front);
    // phrase à trous : lue en anglais, le trou devient « blank », l'indice entre parenthèses est gardé
    const q = card.irregular && card.base ? [{ text: `to ${card.base}`, lang: 'en-GB' }, { text: 'prétérit et participe passé ?', lang: 'fr-FR' }]
      : isFr ? [fr(front)] : [{ text: front.replace(/_{2,}/g, ' blank ').replace(/[()]/g, ', '), lang: 'en-GB' }];
    return { q, a: [en(String(card.back || '').replace(/·/g, ','))] };
  }
  if (card.auto && !card.front) {
    const cq = courseQuestion(card);
    return {
      q: [fr(cq.q)],
      a: card.snippet ? [{ text: 'Début de l’encadré :', lang: 'fr-FR' }, fr(card.snippet)] : [{ text: 'Regarde l’encadré à l’écran.', lang: 'fr-FR' }],
    };
  }
  return { q: [fr(card.front)], a: [fr(card.back || '')] };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Barre du mode audio, au-dessus de la carte. Pilote la lecture : question → réflexion → réponse,
 * puis attend la note (ou passe à la suivante si on ne note pas).
 */
export function AudioBar({ card, runKey, onReveal, onSkip, onExit }) {
  const [prefs, setPrefs] = useState(audioPrefs);
  const [phase, setPhase] = useState('q'); // q | think | a | wait | next
  const [left, setLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [nonce, setNonce] = useState(0);
  const run = useRef(0);
  const set = (patch) => setPrefs((p) => { const n = { ...p, ...patch }; savePrefs(n); return n; });

  // l'écran reste allumé pendant l'écoute (sinon la lecture s'arrête)
  useEffect(() => {
    let lock = null;
    const get = () => navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});
    get();
    const onVis = () => { if (document.visibilityState === 'visible') get(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { document.removeEventListener('visibilitychange', onVis); lock?.release?.().catch(() => {}); stopSpeech(); };
  }, []);

  useEffect(() => {
    if (!card || paused) return undefined;
    const id = ++run.current;
    const alive = () => run.current === id;
    (async () => {
      const sp = cardSpeech(card);
      stopSpeech();
      setPhase('q');
      for (const part of sp.q) { if (!alive()) return; await sayAsync(part.text, { lang: part.lang, rate: prefs.speed }); }
      for (let t = prefs.think; t > 0; t--) {
        if (!alive()) return;
        setPhase('think'); setLeft(t);
        await sleep(1000);
      }
      if (!alive()) return;
      onReveal(true);
      setPhase('a');
      for (const part of sp.a) { if (!alive()) return; await sayAsync(part.text, { lang: part.lang, rate: prefs.speed }); }
      if (!alive()) return;
      if (prefs.rate) { setPhase('wait'); return; }
      setPhase('next');
      await sleep(1500);
      if (alive()) onSkip();
    })();
    return () => { run.current++; stopSpeech(); };
  }, [runKey, paused, nonce, prefs.rate, prefs.think, prefs.speed]);

  if (!canSpeak()) {
    return <div class="card tint small audio-bar">La synthèse vocale n’est pas disponible dans ce navigateur. <button class="btn ghost small" onClick={onExit}>Fermer</button></div>;
  }
  const label = paused ? 'En pause'
    : phase === 'q' ? '🔊 Question…'
    : phase === 'think' ? `🤔 Réfléchis… ${left} s`
    : phase === 'a' ? '🔊 Réponse…'
    : phase === 'wait' ? '👇 Tu savais ? Note la carte'
    : '⏭️ Carte suivante…';
  return (
    <div class={`audio-bar phase-${phase} ${paused ? 'paused' : ''}`} role="region" aria-label="Mode audio">
      <div class="row" style={{ gap: 8 }}>
        <button class="btn icon audio-play" onClick={() => { if (paused) setPaused(false); else { setPaused(true); stopSpeech(); } }} aria-label={paused ? 'Reprendre' : 'Pause'}>
          {paused ? <Icon name="play" size={20} /> : <Icon name="stop" size={18} />}
        </button>
        <div class="grow" style={{ minWidth: 0 }}>
          <b class="audio-label" aria-live="polite">{label}</b>
          {phase === 'think' && !paused && <div class="audio-meter"><i style={{ width: `${(left / prefs.think) * 100}%` }} /></div>}
        </div>
        <button class="btn ghost small" onClick={() => { setPaused(false); onReveal(false); setNonce((n) => n + 1); }} title="Relire la carte" aria-label="Relire la carte"><Icon name="refresh" size={17} /></button>
        <button class="btn ghost small" onClick={onExit} aria-label="Quitter le mode audio"><Icon name="close" size={17} /></button>
      </div>
      <div class="audio-opts">
        <span class="tiny faint">Temps pour répondre</span>
        <div class="seg small-seg" role="radiogroup" aria-label="Temps pour répondre">
          {[3, 5, 10].map((t) => <button role="radio" aria-checked={prefs.think === t} class={prefs.think === t ? 'on' : ''} onClick={() => set({ think: t })}>{t} s</button>)}
        </div>
        <label class="audio-chk"><input type="checkbox" checked={prefs.rate} onChange={(e) => set({ rate: e.currentTarget.checked })} /> Noter chaque carte</label>
      </div>
      {!prefs.rate && <div class="tiny faint" style={{ marginTop: 4 }}>Écoute seule : les cartes s’enchaînent sans être notées (pas d’XP, ta progression ne bouge pas).</div>}
    </div>
  );
}
