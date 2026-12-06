// Compte et classe : écran de bienvenue (connexion Google), invitation dans une
// classe, et bibliothèque partagée (les fiches importées par les camarades).
import { useEffect, useState } from 'preact/hooks';
import { useStore, signIn, createClass, joinClass, leaveClass, inviteLink, prettyCode, normCode, classDocs, addClassDoc, updateSettings, ensureSubject, toast } from '../lib/store.js';
import { syncAvailable } from '../lib/sync.js';
import { Icon } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';

const KIND_LABEL = { td: 'TD', cours: 'Cours', correction: 'Corrigé', hints: 'Indications' };

export function GoogleButton({ big = true }) {
  return (
    <button class={`btn google-btn ${big ? 'big' : ''}`} onClick={signIn}>
      <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
      Continuer avec Google
    </button>
  );
}

/** Premier lancement : proposer de se connecter (on peut passer). */
export function Welcome() {
  const s = useStore();
  const [hidden, setHidden] = useState(() => !!localStorage.getItem('braise-welcome'));
  useEffect(() => { if (s.user) { localStorage.setItem('braise-welcome', '1'); setHidden(true); } }, [s.user]);
  if (!syncAvailable || hidden || s.user || s.sync.status === 'loading') return null;
  const skip = () => { localStorage.setItem('braise-welcome', '1'); setHidden(true); };
  const cls = s.kv.settings.className;
  return (
    <div class="welcome-screen">
      <div class="welcome-inner">
        <img src="./logo-mark.png" alt="" width="84" height="84" />
        <h1>Bienvenue sur Braise</h1>
        {cls && <div class="chip done" style={{ margin: '0 auto' }}>Invitation : {cls}</div>}
        <ul class="welcome-list">
          <li><span>🔥</span><div><b>Un peu chaque jour</b><br />Exercices de tes fiches de TD et cartes de révision, reproposés au bon moment.</div></li>
          <li><span>🎤</span><div><b>Colles et planning</b><br />Simulations de colle, colloscope et DS de la classe.</div></li>
          <li><span>☁️</span><div><b>Ta progression partout</b><br />Connecte-toi avec Google pour la retrouver sur ton téléphone et ton ordinateur.</div></li>
        </ul>
        <GoogleButton />
        <button class="btn ghost" onClick={skip}>Plus tard (tout reste sur ce téléphone)</button>
        <a class="tiny" href="#/telecharger" onClick={skip} style={{ color: 'inherit', fontWeight: 700 }}>Installer Braise sur ton PC, Mac ou iPhone →</a>
        <p class="tiny faint">Braise ne garde que ton nom, ton e-mail et ta progression, visibles par toi seul.</p>
      </div>
    </div>
  );
}

/** Lien d'invitation : #/join?c=CODE&n=Nom de la classe */
export function Join({ query }) {
  const s = useStore();
  const code = normCode(query.get('c'));
  const name = query.get('n') || '';
  const already = s.kv.settings.classCode === code;
  return (
    <div class="stack" style={{ maxWidth: 460, margin: '30px auto 0', textAlign: 'center' }}>
      <div style={{ fontSize: 46 }}>🎒</div>
      <h1>{already ? `Tu es dans ${name || 'la classe'}` : `Rejoindre ${name || 'la classe'}`}</h1>
      <p class="muted">Tu auras accès aux fiches partagées par tes camarades (cours, TD, corrigés) : un appui suffit pour les ajouter, sans rien importer.</p>
      {code.length < 8 ? <div class="card tint">Ce lien d’invitation est incomplet.</div> : already ? (
        <a class="btn primary big" href="#/library">Voir les fiches de la classe</a>
      ) : (
        <button class="btn primary big" onClick={() => { joinClass(code, name); toast({ icon: '🎒', title: `Bienvenue dans ${name || 'la classe'} !` }); location.hash = '#/library'; }}>Rejoindre</button>
      )}
      {!s.user && syncAvailable && <><p class="small muted" style={{ marginTop: 6 }}>Pour accéder aux fiches de la classe, connecte-toi :</p><GoogleButton /></>}
    </div>
  );
}

/** Carte « Ma classe » des réglages. */
export function ClassCard() {
  const s = useStore();
  const st = s.kv.settings;
  const [joining, setJoining] = useState(false);
  const [creating, setCreating] = useState(false);
  const share = async () => {
    const url = inviteLink();
    const text = `Rejoins ${st.className || 'la classe'} sur Braise (fiches de TD, colles, planning) : ${url}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Braise', text, url });
      else { await navigator.clipboard.writeText(url); toast({ icon: '🔗', title: 'Lien copié', text: 'Envoie-le sur le groupe de la classe.' }); }
    } catch { /* partage annulé */ }
  };
  return (
    <div class="card">
      {st.classCode ? (
        <>
          <div class="row">
            <span style={{ fontSize: 26 }}>🎒</span>
            <div class="grow"><b>{st.className || 'Ma classe'}</b><div class="small muted">Code : <b class="mono">{prettyCode(st.classCode)}</b></div></div>
            <button class="btn small outline" onClick={() => confirm('Quitter la classe ? Tes fiches restent dans ta bibliothèque.') && leaveClass()}>Quitter</button>
          </div>
          <button class="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={share}><Icon name="link" size={17} /> Inviter mes camarades</button>
          <div class="set-row" style={{ marginTop: 10 }}>
            <span class="small">Partager mes fiches importées avec la classe<br /><span class="tiny faint">Seulement les PDF, jamais ta progression</span></span>
            <button class={`switch ${st.shareDocs !== false ? 'on' : ''}`} onClick={() => updateSettings({ shareDocs: st.shareDocs === false })} aria-label="Partager mes fiches" />
          </div>
        </>
      ) : (
        <div class="stack">
          <div class="small"><b>Bibliothèque de classe</b><div class="muted">Les fiches importées par un élève apparaissent chez tous les autres : personne n’a à tout importer.</div></div>
          <div class="row" style={{ gap: 8 }}>
            <button class="btn outline grow" onClick={() => setJoining(true)}>J’ai un code</button>
            <button class="btn primary grow" onClick={() => setCreating(true)}>Créer ma classe</button>
          </div>
        </div>
      )}
      {joining && <JoinSheet onClose={() => setJoining(false)} />}
      {creating && <CreateSheet onClose={() => setCreating(false)} />}
    </div>
  );
}

function JoinSheet({ onClose }) {
  const [code, setCode] = useState('');
  return (
    <Sheet onClose={onClose}>
      <h2>Rejoindre une classe</h2>
      <p class="small muted">Demande le lien d’invitation ou le code à un camarade (Réglages → Ma classe).</p>
      <label class="field"><span>Code de la classe</span><input value={code} onInput={(e) => setCode(e.target.value)} placeholder="ABCD-EFGH-JK" autocapitalize="characters" /></label>
      <button class="btn primary big" style={{ width: '100%', marginTop: 14 }} disabled={normCode(code).length < 8} onClick={() => { joinClass(code); toast({ icon: '🎒', title: 'Classe rejointe' }); onClose(); }}>Rejoindre</button>
    </Sheet>
  );
}

function CreateSheet({ onClose }) {
  const [name, setName] = useState('MPSI 2');
  return (
    <Sheet onClose={onClose}>
      <h2>Créer ta classe</h2>
      <p class="small muted">Braise crée un code secret. Envoie le lien d’invitation sur le groupe de la classe : ceux qui l’ont voient les fiches partagées, personne d’autre.</p>
      <label class="field"><span>Nom de la classe</span><input value={name} onInput={(e) => setName(e.target.value)} /></label>
      <button class="btn primary big" style={{ width: '100%', marginTop: 14 }} disabled={!name.trim()} onClick={() => { createClass(name); toast({ icon: '🎒', title: 'Classe créée', text: 'Invite tes camarades avec le bouton « Inviter ».' }); onClose(); }}>Créer</button>
    </Sheet>
  );
}

/** Fiches de la classe pas encore dans ma bibliothèque (pour la matière affichée). */
export function ClassShelf({ subjectId, onSubject }) {
  const s = useStore();
  const code = s.kv.settings.classCode;
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState({});
  const [err, setErr] = useState(null);
  useEffect(() => {
    if (!code || !s.user) return;
    classDocs().then(setList).catch((e) => { console.warn(e); setErr(e.message); });
  }, [code, s.user]);
  if (!syncAvailable || !code) return null;
  if (!s.user) return <div class="card tint small" style={{ marginTop: 12 }}>🎒 Connecte-toi (Réglages → Compte) pour voir les fiches partagées par {s.kv.settings.className || 'ta classe'}.</div>;
  if (err) return <div class="card tint small" style={{ marginTop: 12 }}>Fiches de la classe indisponibles pour le moment ({err}).</div>;
  if (!list) return null;
  const mine = new Set(s.docs.map((d) => d.id));
  const deleted = new Set(s.kv.deletedDocs || []);
  const todo = list.filter((d) => !mine.has(d.id));
  const here = todo.filter((d) => d.subjectId === subjectId && !deleted.has(d.id));
  const elsewhere = todo.filter((d) => d.subjectId !== subjectId && !deleted.has(d.id));
  if (!here.length && !elsewhere.length) return null;
  const add = async (d) => {
    setBusy((b) => ({ ...b, [d.id]: true }));
    try {
      const r = await addClassDoc(d);
      if (r?.status === 'error') throw new Error(r.error);
    } catch (e) {
      toast({ icon: '⚠️', title: 'Ajout impossible', text: e.message });
    }
    setBusy((b) => ({ ...b, [d.id]: false }));
  };
  const addAll = async () => { for (const d of here) await add(d); };
  // regroupé par chapitre
  const groups = new Map();
  for (const d of here.sort((a, b) => String(a.chapter || '~').localeCompare(String(b.chapter || '~'), 'fr', { numeric: true }) || a.name.localeCompare(b.name))) {
    const k = d.chapter ? `${d.chapter}${d.chapterTitle ? ` · ${d.chapterTitle}` : ''}` : 'Autres';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(d);
  }
  return (
    <div class="card class-shelf" style={{ marginTop: 12 }}>
      <div class="row between">
        <h3>🎒 Fiches de {s.kv.settings.className || 'la classe'}</h3>
        {here.length > 1 && <button class="btn small primary" onClick={addAll} disabled={Object.values(busy).some(Boolean)}>Tout ajouter</button>}
      </div>
      {here.length ? [...groups].map(([k, docs]) => (
        <div>
          <div class="eyebrow" style={{ marginTop: 10 }}>{k}</div>
          {docs.map((d) => (
            <div class="list-item">
              <span class="chip">{KIND_LABEL[d.kind] || 'PDF'}</span>
              <span class="grow small" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
              <button class="btn small outline" disabled={busy[d.id]} onClick={() => add(d)}>{busy[d.id] ? '…' : <><Icon name="plus" size={14} /> Ajouter</>}</button>
            </div>
          ))}
        </div>
      )) : <p class="small muted" style={{ margin: '6px 0 0' }}>Rien de nouveau dans cette matière.</p>}
      {elsewhere.length > 0 && (
        <div class="row wrap" style={{ gap: 6, marginTop: 10 }}>
          <span class="tiny faint">Aussi partagées :</span>
          {[...new Set(elsewhere.map((d) => d.subjectId))].map((id) => (
            <button class="chip-btn" onClick={() => { ensureSubject(id); onSubject?.(id); }}>
              {s.kv.subjects.find((x) => x.id === id)?.name || id} · {elsewhere.filter((d) => d.subjectId === id).length}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
