// « Ton avis sur Epsilon » : signaler un bug, proposer une idée, donner son avis.
// Les messages arrivent directement chez le créateur de l'appli (collection Firestore « feedback »),
// qui les lit ici même (section « Avis reçus », visible par lui seul).
import { askDelete } from '../lib/ask.js';
import { useEffect, useState } from 'preact/hooks';
import { useStore, sendFeedback, toast } from '../lib/store.js';
import * as sync from '../lib/sync.js';
import { APP_VERSION } from '../lib/version.js';
import { Icon, Glyph, Back, Lab } from '../components/Icon.jsx';
import { Skeleton } from '../components/Skeleton.jsx';

const TYPES = [
  ['bug', '🐞', 'Un bug', 'Que s’est-il passé ? Sur quel écran ? Qu’est-ce que tu attendais à la place ? (ex. « Quand je rejoins la classe, l’onglet Classe disparaît. »)'],
  ['idee', '💡', 'Une idée', 'Qu’est-ce qui te manque ou serait plus pratique ? (ex. « Pouvoir réviser les cartes par chapitre. »)'],
  ['avis', '⭐', 'Mon avis', 'Ce que tu aimes, ce qui t’agace, ce qu’il faudrait améliorer…'],
];
const TYPE = Object.fromEntries(TYPES.map(([id, ico, label]) => [id, { ico, label }]));

export function Feedback() {
  const s = useStore();
  const [type, setType] = useState('bug');
  const [text, setText] = useState('');
  const [rating, setRating] = useState(0);
  const [withName, setWithName] = useState(true);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    setAdmin(false);
    if (s.user && sync.syncAvailable) sync.isAppAdmin(s.user.uid).then(setAdmin);
  }, [s.user?.uid]);

  const send = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    const r = await sendFeedback({ type, text, rating, withName });
    setBusy(false);
    setSent(r);
    setText(''); setRating(0);
  };
  const ph = TYPES.find((t) => t[0] === type)[3];

  return (
    <div class="stack fb-page">
      <div class="page-head">
        <div class="grow">
          <Back href="#/settings">Réglages</Back>
          <h1>Ton avis sur Epsilon</h1>
          <div class="small muted">Un bug, une idée, un avis : ton message arrive directement chez le créateur de l’appli.</div>
        </div>
      </div>

      {sent ? (
        <div class="card fb-sent center">
          <div style={{ fontSize: 44 }}><Glyph e={sent === 'sent' ? '🔥' : '📮'} /></div>
          <h2>{sent === 'sent' ? 'Merci, c’est envoyé !' : 'Merci ! Il partira dès que possible'}</h2>
          <p class="small muted">{sent === 'sent' ? 'Chaque message est lu : c’est comme ça qu’Epsilon s’améliore.' : 'Pas de connexion pour l’instant : ton message est gardé sur l’appareil et partira tout seul.'}</p>
          <div class="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
            <button class="btn outline" onClick={() => setSent(null)}>Envoyer autre chose</button>
            <a class="btn ghost" href="#/settings">Retour aux réglages</a>
          </div>
        </div>
      ) : (
        <div class="card stack" style={{ gap: 14 }}>
          <div class="fb-types" role="radiogroup" aria-label="Type de message">
            {TYPES.map(([id, ico, label]) => (
              <button role="radio" aria-checked={type === id} class={`fb-type ${type === id ? 'on' : ''}`} onClick={() => setType(id)}>
                <span><Glyph e={ico} /></span>{label}
              </button>
            ))}
          </div>
          {type === 'avis' && (
            <div class="fb-stars" role="radiogroup" aria-label="Note">
              <span class="small muted">Ta note :</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button role="radio" aria-checked={rating === n} aria-label={`${n} sur 5`} class={n <= rating ? 'on' : ''} onClick={() => setRating(n === rating ? 0 : n)}>★</button>
              ))}
            </div>
          )}
          <label class="field">
            <span>{type === 'bug' ? 'Décris le bug' : type === 'idee' ? 'Ton idée' : 'Ton avis'}</span>
            <textarea rows="6" maxLength={3000} value={text} placeholder={ph} onInput={(e) => setText(e.target.value)} />
          </label>
          <div class="row between tiny faint" style={{ marginTop: -8 }}>
            <span>{type === 'bug' ? 'Plus c’est précis, plus vite c’est corrigé.' : ' '}</span>
            <span>{text.length}/3000</span>
          </div>
          {s.user && (
            <label class="row fb-check">
              <input type="checkbox" checked={withName} onChange={(e) => setWithName(e.target.checked)} />
              <span class="small">Joindre mon nom ({s.user.name || 'compte Google'}) pour que le créateur sache de qui ça vient</span>
            </label>
          )}
          <p class="tiny faint" style={{ margin: 0 }}>Avec ton message partent seulement la version d’Epsilon (v{APP_VERSION}) et le type d’appareil{s.user && withName ? ', et ton nom' : ''}. Jamais tes notes, tes fiches ni ta progression.</p>
          <button class="btn primary big" disabled={!text.trim() || busy} onClick={send}>{busy ? 'Envoi…' : 'Envoyer'}</button>
        </div>
      )}

      {admin && <Inbox />}
    </div>
  );
}

/** Boîte de réception du créateur de l'appli. */
function Inbox() {
  const [list, setList] = useState(null);
  const [err, setErr] = useState(null);
  const [filter, setFilter] = useState('new');
  const load = () => sync.listFeedback().then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  if (err) return <div class="card tint small">Avis reçus indisponibles ({err}).</div>;
  if (!list) return <Skeleton kind="list" />;
  const count = (f) => list.filter((x) => (f === 'all' ? true : f === 'new' ? x.status !== 'done' : x.type === f)).length;
  const shown = list.filter((x) => (filter === 'all' ? true : filter === 'new' ? x.status !== 'done' : x.type === filter));
  const setStatus = async (x, status) => {
    try { await sync.setFeedbackStatus(x.id, status); setList((l) => l.map((y) => (y.id === x.id ? { ...y, status } : y))); }
    catch (e) { toast({ icon: '⚠️', title: 'Impossible', text: e.message }); }
  };
  const del = async (x) => {
    if (!await askDelete('Supprimer ce message ?')) return;
    try { await sync.deleteFeedback(x.id); setList((l) => l.filter((y) => y.id !== x.id)); }
    catch (e) { toast({ icon: '⚠️', title: 'Impossible', text: e.message }); }
  };
  return (
    <div class="stack" style={{ gap: 10 }}>
      <div class="section-title row between"><h2><Glyph e="📬" /> Avis reçus</h2><button class="btn ghost small" onClick={load}>Actualiser</button></div>
      <div class="row wrap" style={{ gap: 6 }}>
        {[['new', 'À traiter'], ['bug', '🐞 Bugs'], ['idee', '💡 Idées'], ['avis', '⭐ Avis'], ['all', 'Tous']].map(([f, l]) => (
          <button class={`chip-btn ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}><Lab t={l} /> · {count(f)}</button>
        ))}
      </div>
      {!shown.length && <div class="card small muted center">Rien ici pour l’instant.</div>}
      {shown.map((x) => (
        <div class={`card fb-item ${x.status === 'done' ? 'done' : ''}`}>
          <div class="row between" style={{ gap: 8 }}>
            <b><Glyph e={TYPE[x.type]?.ico} /> {TYPE[x.type]?.label || x.type}{x.rating ? <span class="fb-rate"> {'★'.repeat(x.rating)}{'☆'.repeat(5 - x.rating)}</span> : null}</b>
            <span class="tiny faint">{x.createdAt ? new Date(x.createdAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : ''}</span>
          </div>
          <p class="fb-text">{x.text}</p>
          <div class="tiny faint">{x.name || 'Anonyme'} · v{x.version} · {x.device}</div>
          <div class="row wrap" style={{ gap: 6, marginTop: 8 }}>
            {x.status === 'done'
              ? <button class="btn ghost small" onClick={() => setStatus(x, 'new')}>Remettre à traiter</button>
              : <button class="btn outline small" onClick={() => setStatus(x, 'done')}><Icon name="check" size={14} /> Traité</button>}
            <button class="btn ghost small" onClick={() => del(x)} aria-label="Supprimer"><Icon name="trash" size={14} /></button>
          </div>
        </div>
      ))}
    </div>
  );
}
