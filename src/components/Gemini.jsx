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

// Énoncés déjà rendus en image (le partage doit partir juste après l'appui :
// on prépare l'image à l'avance, sinon le navigateur bloque l'ouverture).
const pngs = new Map();
export function preparePng(ex) {
  if (!pngs.has(ex.id)) {
    const p = partToPng(ex.statement);
    p.catch(() => pngs.delete(ex.id));
    pngs.set(ex.id, p);
  }
  return pngs.get(ex.id);
}
const FIRST_KEY = 'braise-gemini-direct';
const canShareFiles = () => {
  try { return !!navigator.canShare?.({ files: [new File([new Blob(['x'])], 'x.png', { type: 'image/png' })] }); } catch { return false; }
};

export function GeminiButton({ ex, onOpen, class: cls = '', label = 'Résoudre avec Gemini' }) {
  const [sheet, setSheet] = useState(null); // null | 'options' | 'first' | 'retry' | 'pc'
  const [busy, setBusy] = useState(false);
  const ch = useStore((s) => s.library.chapterMap.get(ex?.chapterKey));
  const hasKey = !!getGeminiKey();
  useEffect(() => {
    if (!ex?.statement) return undefined;
    // on prépare l'image discrètement, quand l'appli est au repos
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 700));
    const id = idle(() => preparePng(ex).catch(() => {}));
    return () => (window.cancelIdleCallback || clearTimeout)(id);
  }, [ex?.id]);
  if (!ex?.statement) return null;
  const prompt = geminiPrompt(ex, ch);

  const launch = async () => {
    onOpen?.();
    const mobile = isMobile();
    if (mobile && canShareFiles()) {
      if (!localStorage.getItem(FIRST_KEY)) { setSheet('first'); return; }
      setBusy(true);
      let png;
      try { png = await preparePng(ex); } catch { setBusy(false); setSheet('options'); return; }
      await copyText(prompt); // au cas où Gemini n'afficherait que l'image
      const r = await shareToGemini(png, prompt);
      setBusy(false);
      if (r === 'blocked') setSheet('retry'); // trop long : il faut un nouvel appui
      else if (!r) setSheet('options');
      else if (r === 'shared') toast({ icon: '✨', title: 'Énoncé envoyé à Gemini', text: 'La consigne est aussi copiée : si elle n’apparaît pas, colle-la.' });
      return;
    }
    if (mobile) { setSheet('options'); return; }
    // ordinateur : énoncé copié, Gemini s'ouvre dans un nouvel onglet
    setBusy(true);
    let png = null;
    try { png = await preparePng(ex); } catch { /* rien */ }
    const copied = png ? await copyImage(png, prompt) : false;
    window.open(GEMINI_WEB, '_blank', 'noopener');
    setBusy(false);
    setSheet('pc');
    if (!copied) toast({ icon: '⚠️', title: 'Copie impossible', text: 'Fais une capture de l’énoncé et colle-la dans Gemini.' });
  };

  return (
    <span class={`gem-group ${cls}`}>
      <button class={`btn gemini-btn ${cls}`} onClick={launch} disabled={busy}>
        {busy ? <span class="spinner sm" /> : <Icon name="sparkle" size={17} />} <span class="gem-label">{/Gemini$/.test(label) ? <><span class="gem-pre">{label.replace(/Gemini$/, '')}</span>Gemini</> : label}</span>
      </button>
      <button class={`btn gemini-more ${cls}`} onClick={() => { onOpen?.(); setSheet('options'); }} title={hasKey ? 'Voir la correction dans Epsilon' : 'Autres options (réponse dans Epsilon, site Gemini)'} aria-label="Autres options Gemini">
        {hasKey ? <><Icon name="read" size={16} /> <span class="gem-more-t">Dans Epsilon</span></> : <span aria-hidden="true">⋯</span>}
      </button>
      {sheet === 'first' && <FirstTimeSheet onClose={() => setSheet(null)} onGo={() => { localStorage.setItem(FIRST_KEY, '1'); setSheet(null); launch(); }} />}
      {sheet === 'retry' && (
        <Sheet onClose={() => setSheet(null)}>
          <h2>Énoncé prêt</h2>
          <p class="small muted">Ton téléphone a mis un peu de temps à préparer l’image. Appuie encore une fois pour l’envoyer à Gemini.</p>
          <button class="btn primary big block" onClick={() => { setSheet(null); launch(); }}><Icon name="sparkle" size={17} /> Ouvrir Gemini</button>
        </Sheet>
      )}
      {(sheet === 'options' || sheet === 'pc') && <GeminiSheet ex={ex} pc={sheet === 'pc'} onClose={() => setSheet(null)} />}
    </span>
  );
}

function FirstTimeSheet({ onClose, onGo }) {
  return (
    <Sheet onClose={onClose}>
      <div class="row" style={{ gap: 12, marginBottom: 6 }}>
        <span class="gem-badge"><Icon name="sparkle" size={18} /></span>
        <h2 style={{ margin: 0 }}>Gemini en un appui</h2>
      </div>
      <p class="small muted">Epsilon envoie l’énoncé (en image) et la consigne « corrige l’exercice » à l’app Gemini. Juste la première fois :</p>
      <ol class="gem-first">
        <li><b>Choisis « Gemini »</b> dans la liste qui s’ouvre. Ensuite, il sera tout en haut de la liste.</li>
        <li>Si ton téléphone demande d’<b>autoriser l’ouverture de Gemini</b> (sur Xiaomi : « démarrage en chaîne » / « autoriser l’activité »), appuie sur <b>Toujours autoriser</b>.</li>
        <li>Dans Gemini, l’énoncé et la consigne sont déjà là : appuie sur <b>Envoyer</b>.</li>
      </ol>
      <p class="tiny faint">Pas l’app Gemini ? Installe-la depuis le Play Store, ou utilise « ⋯ » puis gemini.google.com.</p>
      <button class="btn primary big block" style={{ marginTop: 12 }} onClick={onGo}><Icon name="sparkle" size={18} /> C’est parti</button>
    </Sheet>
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

function GeminiSheet({ ex, onClose, pc = false }) {
  const ch = useStore((s) => s.library.chapterMap.get(ex.chapterKey));
  const prompt = geminiPrompt(ex, ch);
  const png = useRef(null);
  const [ready, setReady] = useState(false);
  const [answer, setAnswer] = useState(null); // { text, model, ts }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [setup, setSetup] = useState(false);
  const [pcSteps, setPcSteps] = useState(pc);
  const [, force] = useState(0);
  const abort = useRef(null);
  const mobile = isMobile();
  const hasKey = !!getGeminiKey();

  useEffect(() => {
    let off = false;
    // on prépare l'image tout de suite : le partage et le presse-papiers doivent
    // partir dans la foulée du clic (sinon le navigateur les bloque)
    preparePng(ex).then((b) => { if (!off) { png.current = b; setReady(true); } }).catch(() => !off && setErr('Impossible de préparer l’énoncé (PDF absent de cet appareil ?).'));
    savedAnswer(ex.id).then((a) => { if (!off && a) setAnswer(a); });
    return () => { off = true; abort.current?.abort(); };
  }, [ex.id]);

  const openApp = async () => {
    if (!png.current) return;
    await copyText(prompt);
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
      {!answer && !pcSteps && (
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

      {!answer && !pc && (
        <div class="stack" style={{ gap: 10, marginTop: 6 }}>
          {hasKey ? (
            <button class="btn primary block" disabled={!ready || busy} onClick={ask}><Icon name="sparkle" size={17} /> Voir la correction ici</button>
          ) : !setup ? (
            <button class="btn outline block" onClick={() => setSetup(true)}><Icon name="sparkle" size={17} /> Afficher la réponse dans Epsilon…</button>
          ) : (
            <div class="card tint">
              <b class="small">Réponse dans Epsilon : clé Gemini gratuite</b>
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
