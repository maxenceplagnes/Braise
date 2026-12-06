// Bouton « Résoudre avec Gemini » (exercice sans corrigé) et sa feuille.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, toast } from '../lib/store.js';
import {
  geminiPrompt, partToPng, shareToGemini, copyImage, copyText, askGemini, isMobile,
  getGeminiKey, setGeminiKey, savedAnswer, saveAnswer, deleteAnswer, GEMINI_WEB, AI_STUDIO_KEYS,
} from '../lib/gemini.js';
import { Icon } from './Icon.jsx';
import { Sheet } from './Toasts.jsx';
import { Markdown } from './MathText.jsx';

export function GeminiButton({ ex, onOpen, class: cls = '', label = 'Résoudre avec Gemini' }) {
  const [open, setOpen] = useState(false);
  if (!ex?.statement) return null;
  return (
    <>
      <button class={`btn gemini-btn ${cls}`} onClick={() => { setOpen(true); onOpen?.(); }}>
        <Icon name="sparkle" size={17} /> {label}
      </button>
      {open && <GeminiSheet ex={ex} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Mini-réglage de la clé (aussi utilisé dans Réglages). */
export function GeminiKeyForm({ onSaved, compact = false }) {
  const [key, setKey] = useState(getGeminiKey());
  const has = !!getGeminiKey();
  return (
    <div class="stack" style={{ gap: 8 }}>
      {!compact && (
        <ol class="small gem-steps">
          <li>Ouvre <a href={AI_STUDIO_KEYS} target="_blank" rel="noopener">Google AI Studio</a> avec ton compte Google.</li>
          <li>« Create API key » (gratuit, pas de carte bancaire), puis copie la clé.</li>
          <li>Colle-la ici. Elle reste sur cet appareil.</li>
        </ol>
      )}
      <div class="row" style={{ gap: 8 }}>
        <input class="grow" type="password" placeholder="Clé Gemini (AIza…)" value={key} onInput={(e) => setKey(e.currentTarget.value)} autocomplete="off" spellcheck={false} />
        <button class="btn primary small" disabled={!key.trim() || key.trim() === getGeminiKey()} onClick={() => { setGeminiKey(key); toast({ icon: '✨', title: 'Clé Gemini enregistrée' }); onSaved?.(); }}>Enregistrer</button>
      </div>
      {has && <button class="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => { setGeminiKey(''); setKey(''); onSaved?.(); }}>Retirer la clé</button>}
    </div>
  );
}

function GeminiSheet({ ex, onClose }) {
  const ch = useStore((s) => s.library.chapterMap.get(ex.chapterKey));
  const prompt = geminiPrompt(ex, ch);
  const png = useRef(null);
  const [ready, setReady] = useState(false);
  const [answer, setAnswer] = useState(null); // { text, model, ts }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [setup, setSetup] = useState(false);
  const [pcSteps, setPcSteps] = useState(false);
  const [, force] = useState(0);
  const abort = useRef(null);
  const mobile = isMobile();
  const hasKey = !!getGeminiKey();

  useEffect(() => {
    let off = false;
    // on prépare l'image tout de suite : le partage et le presse-papiers doivent
    // partir dans la foulée du clic (sinon le navigateur les bloque)
    partToPng(ex.statement).then((b) => { if (!off) { png.current = b; setReady(true); } }).catch(() => !off && setErr('Impossible de préparer l’énoncé (PDF absent de cet appareil ?).'));
    savedAnswer(ex.id).then((a) => { if (!off && a) setAnswer(a); });
    return () => { off = true; abort.current?.abort(); };
  }, [ex.id]);

  const openApp = async () => {
    if (!png.current) return;
    const ok = await shareToGemini(png.current, prompt);
    if (!ok) await openWeb();
  };
  const openWeb = async () => {
    const copied = png.current ? await copyImage(png.current, prompt) : false;
    window.open(GEMINI_WEB, '_blank', 'noopener');
    setPcSteps(true);
    if (!copied) toast({ icon: '⚠️', title: 'Copie impossible', text: 'Fais une capture de l’énoncé et colle-la dans Gemini.' });
  };
  const ask = async () => {
    if (!png.current) return;
    setErr(''); setBusy(true); setAnswer({ text: '' });
    abort.current = new AbortController();
    try {
      const a = await askGemini({ png: png.current, prompt, signal: abort.current.signal, onText: (text) => setAnswer({ text }) });
      setAnswer(a);
      await saveAnswer(ex.id, a);
    } catch (e) {
      if (e.name !== 'AbortError') { setErr(e.message); setAnswer(null); }
    } finally { setBusy(false); }
  };

  return (
    <Sheet onClose={onClose}>
      <div class="row" style={{ gap: 10 }}>
        <span class="gem-badge"><Icon name="sparkle" size={18} /></span>
        <div class="grow">
          <div class="eyebrow">{ch?.label} · exercice {ex.num}</div>
          <h2 style={{ margin: 0 }}>Résoudre avec Gemini</h2>
        </div>
      </div>
      {!answer && (
        <p class="small muted" style={{ margin: '10px 0' }}>
          Pas de corrigé pour cet exercice. Gemini peut en rédiger un à partir de l’énoncé.
          Cherche d’abord un peu, et garde un œil critique : une IA peut se tromper.
        </p>
      )}

      {answer && (
        <div class="gem-answer">
          {answer.text ? <Markdown text={answer.text} /> : <div class="gem-wait"><span class="spinner" /> Gemini réfléchit…</div>}
          {busy && answer.text && <span class="gem-caret" />}
          {!busy && answer.text && (
            <div class="row wrap" style={{ gap: 8, marginTop: 12 }}>
              <button class="btn small outline" onClick={async () => { await copyText(answer.text); toast({ icon: '📋', title: 'Correction copiée' }); }}><Icon name="copy" size={15} /> Copier</button>
              <button class="btn small outline" onClick={ask}><Icon name="shuffle" size={15} /> Redemander</button>
              <button class="btn small ghost" onClick={async () => { await deleteAnswer(ex.id); setAnswer(null); }}>Effacer</button>
              {answer.model && <span class="tiny faint grow" style={{ textAlign: 'right' }}>{answer.model}</span>}
            </div>
          )}
          {busy && <button class="btn small ghost" style={{ marginTop: 8 }} onClick={() => abort.current?.abort()}>Arrêter</button>}
        </div>
      )}
      {err && <div class="warn-card small" style={{ margin: '10px 0' }}>{err}</div>}

      {!answer && (
        <div class="stack" style={{ gap: 10, marginTop: 6 }}>
          {hasKey ? (
            <button class="btn primary block" disabled={!ready || busy} onClick={ask}><Icon name="sparkle" size={17} /> Voir la correction ici</button>
          ) : !setup ? (
            <button class="btn outline block" onClick={() => setSetup(true)}><Icon name="sparkle" size={17} /> Afficher la réponse dans Braise…</button>
          ) : (
            <div class="card tint">
              <b class="small">Réponse dans Braise : clé Gemini gratuite</b>
              <div style={{ marginTop: 8 }}><GeminiKeyForm onSaved={() => { setSetup(false); force((x) => x + 1); }} /></div>
              <p class="tiny faint" style={{ marginTop: 8 }}>L’énoncé part alors directement de ton appareil vers Google (offre gratuite, limitée par jour).</p>
            </div>
          )}
          {mobile ? (
            <button class={`btn ${hasKey ? 'outline' : 'primary'} block`} disabled={!ready} onClick={openApp}><Icon name="share" size={17} /> Ouvrir dans l’app Gemini</button>
          ) : (
            <button class={`btn ${hasKey ? 'outline' : 'primary'} block`} disabled={!ready} onClick={openWeb}><Icon name="external" size={17} /> Ouvrir Gemini dans le navigateur</button>
          )}
          {mobile && <button class="btn ghost small" disabled={!ready} onClick={openWeb}>Plutôt gemini.google.com</button>}
          {mobile && <p class="tiny faint">Choisis « Gemini » dans la liste de partage : l’énoncé et la consigne y sont envoyés.</p>}
        </div>
      )}
      {pcSteps && (
        <div class="card tint small" style={{ marginTop: 10 }}>
          <b>Dans l’onglet Gemini :</b>
          <ol class="gem-steps">
            <li>Clique dans la zone de message et colle l’énoncé : <kbd>Ctrl</kbd>+<kbd>V</kbd> (<kbd>⌘</kbd>+<kbd>V</kbd> sur Mac).</li>
            <li>Ajoute la consigne : <button class="btn small outline" onClick={async () => { await copyText(prompt); toast({ icon: '📋', title: 'Consigne copiée', text: 'Colle-la dans Gemini.' }); }}><Icon name="copy" size={14} /> Copier la consigne</button></li>
            <li>Envoie !</li>
          </ol>
        </div>
      )}
      <button class="btn ghost block" style={{ marginTop: 10 }} onClick={onClose}>Fermer</button>
    </Sheet>
  );
}
