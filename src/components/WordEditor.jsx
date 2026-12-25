// Un mot d'anglais : le modifier ou l'ajouter, et l'écouter.
import { useState } from 'preact/hooks';
import { addVocab, updateVocab, deleteUserCard, toast, undoable } from '../lib/store.js';
import { THEMES } from '../data/vocab.js';
import { speak, canSpeak } from '../lib/speech.js';
import { Icon } from './Icon.jsx';
import { Sheet } from './Toasts.jsx';

export function SpeakBtn({ text, size = 16 }) {
  if (!canSpeak()) return null;
  return (
    <button class="btn icon ghost speak" type="button" aria-label={`Écouter « ${text} »`} title="Écouter" onClick={(e) => { e.stopPropagation(); speak(text); }}>
      <Icon name="speaker" size={size} />
    </button>
  );
}

export function WordEditor({ word = null, initial = {}, onClose }) {
  const [en, setEn] = useState(word?.en || initial.en || '');
  const [fr, setFr] = useState(word?.fr || initial.fr || '');
  const [example, setExample] = useState(word?.example || initial.example || '');
  const [theme, setTheme] = useState(word?.theme || initial.theme || '');
  const save = () => {
    if (word) updateVocab(word.id, { en: en.trim(), fr: fr.trim(), example: example.trim(), theme: theme || null });
    else {
      const n = addVocab([{ en, fr, example, theme: theme || null, source: initial.source }]);
      toast(n ? { icon: '🃏', title: 'Mot ajouté', text: `${en.trim()} — deux cartes créées` } : { icon: 'ℹ️', title: 'Déjà dans tes mots', text: en.trim() });
    }
    onClose();
  };
  const lookup = en.trim() && `https://www.wordreference.com/enfr/${encodeURIComponent(en.trim().replace(/^(to|a|an|the)\s+/i, ''))}`;
  return (
    <Sheet onClose={onClose}>
      <h2>{word ? 'Modifier le mot' : 'Nouveau mot'}</h2>
      <label class="field"><span>Anglais</span>
        <div class="row" style={{ gap: 6 }}><input class="grow" value={en} onInput={(e) => setEn(e.target.value)} placeholder="to tackle" autofocus={!word && !initial.en} /><SpeakBtn text={en} /></div>
      </label>
      <label class="field"><span>Français</span><input value={fr} onInput={(e) => setFr(e.target.value)} placeholder="s’attaquer à (un problème)" autofocus={!!initial.en && !initial.fr} /></label>
      {lookup && !fr && <a class="tiny" href={lookup} target="_blank" rel="noopener">Chercher « {en.trim()} » dans le dictionnaire WordReference ↗</a>}
      <label class="field"><span>Exemple (facultatif)</span><textarea rows={2} value={example} onInput={(e) => setExample(e.target.value)} placeholder="The government has pledged to tackle inequality." /></label>
      <label class="field"><span>Thème</span>
        <select value={theme} onChange={(e) => setTheme(e.target.value)}>
          <option value="">Sans thème</option>
          {THEMES.filter((t) => !t.mix).map((t) => <option value={t.id}>{t.emoji} {t.name}</option>)}
        </select>
      </label>
      <div class="row" style={{ marginTop: 16, gap: 8 }}>
        {word && <button class="btn outline danger" onClick={() => { undoable('Mot supprimé', () => deleteUserCard(word.id)); onClose(); }}><Icon name="trash" size={16} /></button>}
        <button class="btn outline grow" onClick={onClose}>Annuler</button>
        <button class="btn primary grow" disabled={!en.trim() || !fr.trim()} onClick={save}>Enregistrer</button>
      </div>
    </Sheet>
  );
}
