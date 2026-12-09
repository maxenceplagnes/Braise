// Glisser-déposer des PDF n'importe où dans la fenêtre (ordinateur) : on ouvre
// l'import avec les fichiers déposés, il ne reste qu'à choisir la matière.
import { useEffect, useState } from 'preact/hooks';
import { toast } from '../lib/store.js';
import { Icon } from './Icon.jsx';
import { isCardFile, setPendingCardFile } from './CardImport.jsx';

let pending = null;
/** Fichiers déposés en attente d'import (lus une seule fois). */
export const takeDropped = () => { const p = pending; pending = null; return p; };

const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

export function DropZone() {
  const [over, setOver] = useState(false);
  useEffect(() => {
    let depth = 0;
    // la feuille d'import a sa propre zone : on la laisse faire
    const sheetOpen = () => !!document.querySelector('.sheet .drop');
    const enter = (e) => { if (!hasFiles(e) || sheetOpen()) return; depth++; setOver(true); };
    const leave = (e) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) setOver(false); };
    const overFn = (e) => { if (hasFiles(e)) e.preventDefault(); };
    const drop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0; setOver(false);
      if (sheetOpen()) return;
      const files = [...e.dataTransfer.files];
      const pdfs = files.filter(isPdf);
      // cartes (CSV, export Anki ou Quizlet) : feuille d'import des cartes
      if (!pdfs.length && files.some(isCardFile)) {
        setPendingCardFile(files.find(isCardFile));
        location.hash = `#/cards?import=1&t=${Date.now()}`;
        return;
      }
      if (!pdfs.length) { toast({ icon: '📄', title: 'Seuls les PDF et les CSV s’importent', text: 'PDF : cours, fiche de TD, corrigé ou programme de colle. CSV : des cartes (Anki, Quizlet, tableur).' }); return; }
      pending = pdfs;
      location.hash = '#/library?import=1&drop=1';
      window.dispatchEvent(new Event('braise-drop'));
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', overFn);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', overFn);
      window.removeEventListener('drop', drop);
    };
  }, []);
  if (!over) return null;
  return (
    <div class="dropzone-global" aria-hidden="true">
      <div class="dz-box">
        <Icon name="upload" size={44} />
        <b>Dépose tes PDF pour les importer</b>
        <span class="small">Cours, fiches de TD, corrigés : Epsilon reconnaît tout seul ce que c’est. Un CSV ou un export Anki devient des cartes.</span>
      </div>
    </div>
  );
}
