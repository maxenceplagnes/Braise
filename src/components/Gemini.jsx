// Bouton « Résoudre avec Gemini » (exercice sans corrigé) et sa feuille.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, toast } from '../lib/store.js';
import {
  geminiPrompt, partToPng, onePng, shareToGemini, copyImage, copyText, savePng, openGeminiWeb, askGemini, isMobile,
  getGeminiKey, setGeminiKey, savedAnswer, saveAnswer, deleteAnswer, AI_STUDIO_KEYS,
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
// Ordinateur : la consigne et l'énoncé réunis en une image, à coller en une fois.
const ones = new Map();
function prepareOne(ex, prompt) {
  const k = `${ex.id}|${prompt}`;
  if (!ones.has(k)) {
    const p = preparePng(ex).then((blob) => onePng(prompt, [{ title: 'Énoncé', blob }]));
    p.catch(() => ones.delete(k));
    ones.set(k, p);
  }
  return ones.get(k);
}
/** Copie le tout puis ouvre Gemini. Renvoie { copied, opened }. */
async function sendToWeb(ex, prompt) {
  let png = null;
  try { png = await prepareOne(ex, prompt); } catch { /* énoncé illisible */ }
  const copied = png ? await copyImage(png) : false; // avant d'ouvrir l'onglet : la page doit être au premier plan
  return { copied, opened: openGeminiWeb() };
}
const FIRST_KEY = 'braise-gemini-direct';
const canShareFiles = () => {
  try { return !!navigator.canShare?.({ files: [new File([new Blob(['x'])], 'x.png', { type: 'image/png' })] }); } catch { return false; }
};

export function GeminiButton({ ex, onOpen, class: cls = '', label = 'Résoudre avec Gemini' }) {
  const [sheet, setSheet] = useState(null); // null | 'options' | 'first' | 'retry' | 'pc' | 'auto'
  const [sent, setSent] = useState(null); // { copied, opened }
  const [busy, setBusy] = useState(false);
  const ch = useStore((s) => s.library.chapterMap.get(ex?.chapterKey));
  const hasKey = !!getGeminiKey(), pc = !isMobile();
  const prompt = ex ? geminiPrompt(ex, ch) : '';
  useEffect(() => {
    if (!ex?.statement) return undefined;
    // on prépare l'image discrètement, quand l'appli est au repos
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 700));
    const id = idle(() => (pc ? prepareOne(ex, prompt) : preparePng(ex)).catch(() => {}));
    return () => (window.cancelIdleCallback || clearTimeout)(id);
  }, [ex?.id]);
  if (!ex?.statement) return null;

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
    // ordinateur : avec une clé, la correction arrive toute seule dans Epsilon
    if (hasKey) { setSheet('auto'); return; }
    await web();
  };
  // sinon : consigne et énoncé copiés ensemble, Gemini s'ouvre dans un nouvel onglet
  const web = async () => {
    onOpen?.();
    setBusy(true);
    const r = await sendToWeb(ex, prompt);
    setBusy(false); setSent(r); setSheet('pc');
  };

  return (
    <span class={`gem-group ${cls}`}>
      <button class={`btn gemini-btn ${cls}`} onClick={launch} disabled={busy}>
        {busy ? <span class="spinner sm" /> : <Icon name="sparkle" size={17} />} <span class="gem-label">{/Gemini$/.test(label) ? <><span class="gem-pre">{label.replace(/Gemini$/, '')}</span>Gemini</> : label}</span>
      </button>
      <button class={`btn gemini-more ${cls}`} onClick={hasKey && pc ? web : () => { onOpen?.(); setSheet('options'); }} title={hasKey ? (pc ? 'Tout copier et ouvrir le site Gemini' : 'Voir la correction dans Epsilon') : 'Autres options (réponse dans Epsilon, site Gemini)'} aria-label="Autres options Gemini">
        {hasKey ? <><Icon name={pc ? 'external' : 'read'} size={16} /> <span class="gem-more-t">{pc ? 'Site Gemini' : 'Dans Epsilon'}</span></> : <span aria-hidden="true">⋯</span>}
      </button>
      {sheet === 'first' && <FirstTimeSheet onClose={() => setSheet(null)} onGo={() => { localStorage.setItem(FIRST_KEY, '1'); setSheet(null); launch(); }} />}
      {sheet === 'retry' && (
        <Sheet onClose={() => setSheet(null)}>
          <h2>Énoncé prêt</h2>
          <p class="small muted">Ton téléphone a mis un peu de temps à préparer l’image. Appuie encore une fois pour l’envoyer à Gemini.</p>
          <button class="btn primary big block" onClick={() => { setSheet(null); launch(); }}><Icon name="sparkle" size={17} /> Ouvrir Gemini</button>
        </Sheet>
      )}
      {['options', 'pc', 'auto'].includes(sheet) && <GeminiSheet key={sheet} ex={ex} pc={sheet === 'pc'} auto={sheet === 'auto'} sent={sent} onClose={() => setSheet(null)} />}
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

function GeminiSheet({ ex, onClose, pc = false, auto = false, sent = null }) {
  const ch = useStore((s) => s.library.chapterMap.get(ex.chapterKey));
  const prompt = geminiPrompt(ex, ch);
  const png = useRef(null);
  const [ready, setReady] = useState(false);
  const [answer, setAnswer] = useState(null); // { text, model, ts }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [setup, setSetup] = useState(false);
  const [web, setWeb] = useState(pc ? sent : null); // site Gemini : { copied, opened }
  const [, force] = useState(0);
  const abort = useRef(null);
  const mobile = isMobile();
  const hasKey = !!getGeminiKey();

  useEffect(() => {
    let off = false;
    // on prépare l'image tout de suite : le partage et le presse-papiers doivent
    // partir dans la foulée du clic (sinon le navigateur les bloque)
    preparePng(ex).then((b) => { if (!off) { png.current = b; setReady(true); } }).catch(() => !off && setErr('Impossible de préparer l’énoncé (PDF absent de cet appareil ?).'));
    const old = savedAnswer(ex.id).then((a) => { if (!off && a) setAnswer(a); return a; });
    // demandée depuis le bouton : la correction part sans autre appui (sauf si on l'a déjà)
    if (auto) Promise.all([old, preparePng(ex)]).then(([a]) => { if (!off && !a) ask(); }).catch(() => {});
    return () => { off = true; abort.current?.abort(); };
  }, [ex.id]);

  const openApp = async () => {
    if (!png.current) return;
    await copyText(prompt);
    const ok = await shareToGemini(png.current, prompt);
    if (!ok) await openWeb();
  };
  const openWeb = async () => {
    setWeb(await sendToWeb(ex, prompt));
  };
  const recopy = async () => {
    const ok = await copyImage(await prepareOne(ex, prompt)).catch(() => false);
    setWeb({ ...web, copied: ok });
    if (ok) toast({ icon: '📋', title: 'Tout est copié', text: 'Colle dans Gemini avec Ctrl+V.' });
  };
  const save = async () => { try { savePng(await prepareOne(ex, prompt)); } catch { setErr('Impossible de préparer l’énoncé (PDF absent de cet appareil ?).'); } };
  const ask = async () => {
    png.current ||= await preparePng(ex).catch(() => null);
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
      {!answer && !web && !auto && (
        <p class="small muted" style={{ margin: '10px 0' }}>
          Pas de corrigé pour cet exercice. Gemini peut en rédiger un à partir de l’énoncé.
          Cherche d’abord un peu, et garde un œil critique : une IA peut se tromper.
        </p>
      )}

      {answer && !web && (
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

      {!answer && !web && !(auto && !err) && (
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
      {auto && !answer && !err && <div class="gem-wait" style={{ marginTop: 12 }}><span class="spinner" /> Préparation de l’énoncé…</div>}
      {web && (
        <div class="stack" style={{ gap: 10, marginTop: 12 }}>
          <div class="card tint">
            {web.copied ? (
              <>
                <b>La consigne et l’énoncé sont copiés ensemble</b>
                <p class="small" style={{ margin: '6px 0 0' }}>Dans l’onglet Gemini : <kbd>Ctrl</kbd>+<kbd>V</kbd> (<kbd>⌘</kbd>+<kbd>V</kbd> sur Mac), puis Envoyer. C’est une seule image : rien d’autre à copier.</p>
              </>
            ) : (
              <>
                <b>Ton navigateur a refusé la copie</b>
                <p class="small" style={{ margin: '6px 0 0' }}>Réessaie, ou enregistre l’image (consigne et énoncé) et glisse-la dans Gemini.</p>
              </>
            )}
            <div class="row wrap" style={{ gap: 8, marginTop: 12 }}>
              <button class="btn small outline" onClick={recopy}><Icon name="copy" size={15} /> {web.copied ? 'Copier de nouveau' : 'Réessayer la copie'}</button>
              {!web.copied && <button class="btn small outline" onClick={save}><Icon name="download" size={15} /> Enregistrer l’image</button>}
              <button class={`btn small ${web.opened ? 'outline' : 'primary'}`} onClick={() => setWeb({ ...web, opened: openGeminiWeb() })}><Icon name="external" size={15} /> Ouvrir Gemini</button>
            </div>
          </div>
          {!hasKey && (
            <details class="card">
              <summary class="small"><b>Ne plus rien coller du tout</b></summary>
              <p class="small muted" style={{ margin: '8px 0 0' }}>Avec une clé Gemini gratuite, la correction s’affiche toute seule ici, dès que tu appuies sur le bouton.</p>
              <GeminiKeyForm onSaved={() => { force((x) => x + 1); if (getGeminiKey()) { setWeb(null); ask(); } }} />
            </details>
          )}
        </div>
      )}
      <button class="btn ghost block" style={{ marginTop: 10 }} onClick={onClose}>Fermer</button>
    </Sheet>
  );
}
