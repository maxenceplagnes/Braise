// « Photo de ma copie » : on photographie sa résolution sur papier, rangée avec
// l'exercice (sur cet appareil seulement), pour la comparer au corrigé ou la
// faire relire par Gemini.
import { useEffect, useRef, useState } from 'preact/hooks';
import { db, uid } from '../lib/db.js';
import { useStore, toast } from '../lib/store.js';
import { partToPng, isMobile, GEMINI_WEB, copyText } from '../lib/gemini.js';
import { Crop } from './Crop.jsx';
import { Sheet } from './Toasts.jsx';
import { Icon } from './Icon.jsx';

const key = (exId) => `copy:${exId}`;
const MAX = 1600;

/** Réduit une photo (≤ 1600 px, JPEG) : quelques centaines de Ko au lieu de plusieurs Mo. */
async function compress(file) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { bmp = await createImageBitmap(file); }
  const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
}

export const loadCopies = async (exId) => (await db.get('blobs', key(exId))) || [];
const saveCopies = (exId, list) => (list.length ? db.put('blobs', list, key(exId)) : db.del('blobs', key(exId)));

function useUrls(list) {
  const [urls, setUrls] = useState([]);
  useEffect(() => {
    const u = list.map((p) => URL.createObjectURL(p.blob));
    setUrls(u);
    return () => u.forEach((x) => URL.revokeObjectURL(x));
  }, [list]);
  return urls;
}

export function checkPrompt(ex, ch, subj) {
  return [
    `Voici l'énoncé d'un exercice de ${subj || 'sciences'} de prépa MPSI${ch?.title ? ` (chapitre « ${ch.title} »)` : ''}, puis la photo de ma résolution manuscrite.`,
    'Relis ma copie comme un correcteur de concours :',
    '1. signale chaque erreur de calcul ou de raisonnement (en citant la ligne) ;',
    '2. indique les justifications ou hypothèses manquantes ;',
    '3. dis ce qui est bien rédigé ;',
    '4. ne donne la correction complète que pour les passages faux.',
    'Termine par une note indicative sur 20 et un conseil pour progresser. Écris les formules en LaTeX.',
  ].join('\n');
}

export function CopyPhotos({ ex, hasCorrection }) {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(null); // index de la photo ouverte
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const urls = useUrls(list);
  useEffect(() => { let on = true; loadCopies(ex.id).then((l) => on && setList(l)); return () => { on = false; }; }, [ex.id]);

  const add = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    try {
      const added = [];
      for (const f of files.slice(0, 6)) added.push({ id: uid(), ts: Date.now(), blob: await compress(f) });
      const next = [...list, ...added].slice(-8);
      await saveCopies(ex.id, next);
      setList(next);
      toast({ icon: '📷', title: added.length > 1 ? `${added.length} photos ajoutées` : 'Photo ajoutée', text: hasCorrection ? 'Compare-la au corrigé quand tu as fini.' : 'Tu peux la faire relire par Gemini.', duration: 2600 });
    } catch (err) {
      console.error(err);
      toast({ icon: '⚠️', title: 'Photo illisible', text: 'Essaie avec une autre image.' });
    } finally { setBusy(false); }
  };
  const remove = async (i) => {
    const next = list.filter((_, j) => j !== i);
    await saveCopies(ex.id, next);
    setList(next);
    setOpen(next.length ? Math.min(i, next.length - 1) : null);
  };

  return (
    <div class="copy-box">
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={add} />
      {list.length === 0 ? (
        <button class="btn ghost small copy-add" disabled={busy} onClick={() => input.current.click()}>
          <Icon name="camera" size={17} /> {busy ? 'Préparation…' : 'Photo de ma copie'}
          <span class="tiny faint">pour comparer au corrigé ou la faire relire</span>
        </button>
      ) : (
        <div class="copy-strip">
          <span class="tiny faint copy-lbl">Ma copie</span>
          {urls.map((u, i) => <button class="copy-thumb" onClick={() => setOpen(i)} aria-label={`Photo ${i + 1}`}><img src={u} alt="" /></button>)}
          <button class="copy-thumb add" disabled={busy} onClick={() => input.current.click()} aria-label="Ajouter une photo"><Icon name="plus" size={18} /></button>
          <button class="btn small outline copy-cmp" onClick={() => setOpen(0)}>{hasCorrection ? 'Comparer' : 'Vérifier'}</button>
        </div>
      )}
      {open != null && list[open] && <CompareSheet ex={ex} list={list} urls={urls} index={open} setIndex={setOpen} onRemove={remove} onClose={() => setOpen(null)} />}
    </div>
  );
}

function CompareSheet({ ex, list, urls, index, setIndex, onRemove, onClose }) {
  const ch = useStore((s) => s.library.chapterMap.get(ex.chapterKey));
  const subj = useStore((s) => s.kv.subjects.find((x) => x.id === ex.subjectId)?.name);
  const [showCorr, setShowCorr] = useState(false);
  const [sending, setSending] = useState(false);
  const askGemini = async () => {
    setSending(true);
    const prompt = checkPrompt(ex, ch, subj);
    try {
      const files = [];
      if (ex.statement) { const png = await partToPng(ex.statement); files.push(new File([png], 'enonce.png', { type: 'image/png' })); }
      list.forEach((p, i) => files.push(new File([p.blob], `ma-copie-${i + 1}.jpg`, { type: 'image/jpeg' })));
      if (isMobile() && navigator.canShare?.({ files })) {
        copyText(prompt);
        try { await navigator.share({ files, text: prompt }); } catch (e) { if (e.name !== 'AbortError') throw e; }
      } else {
        await copyText(prompt);
        // ordinateur : on télécharge les images, à glisser dans Gemini
        for (const f of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
        window.open(GEMINI_WEB, '_blank', 'noopener');
        toast({ icon: '✨', title: 'Consigne copiée', text: 'Colle-la dans Gemini (Ctrl+V), puis glisse l’énoncé et ta copie qui viennent d’être téléchargés.', duration: 7000 });
      }
    } catch (e) {
      console.error(e);
      toast({ icon: '⚠️', title: 'Partage impossible', text: 'Ouvre Gemini et envoie la photo à la main : la consigne est dans le presse-papiers.' });
    } finally { setSending(false); }
  };
  return (
    <Sheet onClose={onClose}>
      <div class="row between" style={{ gap: 8 }}>
        <h2 style={{ margin: 0 }}>Ma copie · ex. {ex.num}</h2>
        {list.length > 1 && <span class="small muted">{index + 1} / {list.length}</span>}
      </div>
      <div class={`cmp-grid ${showCorr ? 'two' : ''}`}>
        <div class="cmp-photo">
          <img src={urls[index]} alt="Ma copie" />
          {list.length > 1 && (
            <div class="cmp-nav">
              <button class="btn icon small" disabled={index === 0} onClick={() => setIndex(index - 1)} aria-label="Photo précédente"><Icon name="back" size={16} /></button>
              <button class="btn icon small" disabled={index === list.length - 1} onClick={() => setIndex(index + 1)} aria-label="Photo suivante"><Icon name="chevron" size={16} /></button>
            </div>
          )}
        </div>
        {showCorr && ex.correction && <div class="cmp-corr"><div class="tiny faint" style={{ marginBottom: 4 }}>Corrigé</div><Crop part={ex.correction} variant="corr" /></div>}
      </div>
      <div class="stack" style={{ marginTop: 12, gap: 8 }}>
        {ex.correction && <button class={`btn ${showCorr ? 'toggled' : 'outline'}`} onClick={() => setShowCorr(!showCorr)}><Icon name="key" size={17} /> {showCorr ? 'Masquer le corrigé' : 'Afficher le corrigé à côté'}</button>}
        <button class="btn primary" disabled={sending} onClick={askGemini}><Icon name="sparkle" size={17} /> {sending ? 'Préparation…' : 'Faire relire ma copie par Gemini'}</button>
        <p class="tiny faint center" style={{ margin: 0 }}>Envoie l’énoncé et ta photo à l’appli Gemini, avec la consigne « relis comme un correcteur de concours ».</p>
        <div class="row" style={{ gap: 8 }}>
          <button class="btn ghost small grow" onClick={() => onRemove(index)}><Icon name="trash" size={15} /> Supprimer cette photo</button>
          <button class="btn ghost small grow" onClick={onClose}>Fermer</button>
        </div>
      </div>
      <p class="tiny faint center" style={{ marginTop: 8 }}>🔒 Tes photos restent sur cet appareil.</p>
    </Sheet>
  );
}
