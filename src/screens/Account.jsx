// Compte et classe : écran de bienvenue (connexion Google), invitation dans une
// classe, et bibliothèque partagée (les fiches importées par les camarades).
import { ask, askDelete } from '../lib/ask.js';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useStore, getState, signIn, createClass, joinClass, leaveClass, inviteLink, prettyCode, normCode, classDocs, addClassDoc, updateSettings, ensureSubject, toast, loadClassroom, classErrorText, makeAdmin, removeAdmin, removeMember, readmitMember, renameClass, transferOwner, unshareClassDoc, renameMember, PSEUDO_MAX } from '../lib/store.js';
import { syncAvailable, isAppAdmin } from '../lib/sync.js';
import { Icon, Glyph } from '../components/Icon.jsx';
import { InstallWelcome, copyAppLink } from '../components/Install.jsx';
import { isStandalone, browserInfo, chromeIntent } from '../lib/install.js';
import { Sheet } from '../components/Toasts.jsx';
import { qrMatrix, qrPath, qrPng } from '../lib/qr.js';
import { QrScanSheet } from '../components/QrScan.jsx';
import { FramedAvatar, Name, openProfile } from '../components/Profile.jsx';
import { usePresence, presenceText } from '../lib/presence.js';
import { CLASS_SITE } from '../lib/labels.js';
import { safeImg } from '../lib/safe.js';
import { Skeleton } from '../components/Skeleton.jsx';

const KIND_LABEL = { td: 'TD', cours: 'Cours', correction: 'Corrigé', hints: 'Indications' };

export function GoogleButton({ big = true }) {
  // navigateur intégré à une appli (Instagram, Snapchat…) : Google y refuse la connexion
  if (browserInfo().inApp && !isStandalone()) {
    return (
      <div class="card tint small" style={{ textAlign: 'left' }}>
        Google refuse la connexion dans le navigateur d’une autre appli (Instagram, Snapchat…). Ouvre Epsilon dans ton vrai navigateur pour te connecter.
        <div class="row wrap" style={{ gap: 8, marginTop: 8 }}>
          {browserInfo().os === 'android' && <a class="btn outline small" href={chromeIntent()}>Ouvrir dans Chrome</a>}
          <button class="btn outline small" onClick={copyAppLink}><Icon name="link" size={15} /> Copier le lien</button>
        </div>
      </div>
    );
  }
  return (
    <button class={`btn google-btn ${big ? 'big' : ''}`} onClick={signIn}>
      <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
      Continuer avec Google
    </button>
  );
}

/**
 * Premier lancement. Sur le site dans le navigateur : d'abord l'installation (sans compte).
 * Dans l'appli installée (ou si on continue dans le navigateur) : proposer de se connecter (on peut passer).
 */
export function Welcome({ route }) {
  const s = useStore();
  const [hidden, setHidden] = useState(() => !!localStorage.getItem('braise-welcome'));
  const [webDone, setWebDone] = useState(() => isStandalone() || !!localStorage.getItem('braise-welcome-web'));
  useEffect(() => { if (s.user) { localStorage.setItem('braise-welcome', '1'); setHidden(true); } }, [s.user]);
  if (hidden || s.user) return null;
  if (!webDone && route !== 'join') {
    return <InstallWelcome onContinue={() => { localStorage.setItem('braise-welcome-web', '1'); setWebDone(true); }} />;
  }
  if (!syncAvailable || s.sync.status === 'loading') return null;
  const skip = () => { localStorage.setItem('braise-welcome', '1'); setHidden(true); };
  const cls = s.kv.settings.className;
  return (
    <div class="welcome-screen">
      <div class="welcome-inner">
        <img src="./logo-mark.png" alt="" width="84" height="84" />
        <h1>Bienvenue sur Epsilon</h1>
        {cls && <div class="chip done" style={{ margin: '0 auto' }}>Invitation : {cls}</div>}
        <ul class="welcome-list">
          <li><span>🔥</span><div><b>Un peu chaque jour</b><br />Exercices de tes fiches de TD et cartes de révision, reproposés au bon moment.</div></li>
          <li><span><Glyph e="🎤" /></span><div><b>Colles et planning</b><br />Simulations de colle, colloscope et DS de la classe.</div></li>
          <li><span><Glyph e="☁️" /></span><div><b>Ta progression partout</b><br />Connecte-toi avec Google pour la retrouver sur ton téléphone et ton ordinateur.</div></li>
        </ul>
        <GoogleButton />
        <button class="btn ghost" onClick={skip}>Plus tard (tout reste sur ce téléphone)</button>
        {isStandalone() && <a class="tiny" href="#/telecharger" onClick={skip} style={{ color: 'inherit', fontWeight: 700 }}>Installer Epsilon sur tes autres appareils →</a>}
        <p class="tiny faint">Epsilon ne garde que ton nom, ton e-mail et ta progression, visibles par toi seul.</p>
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
      <div style={{ fontSize: 46 }}><Glyph e="🎒" /></div>
      <h1>{already ? `Tu es dans ${name || 'la classe'}` : `Rejoindre ${name || 'la classe'}`}</h1>
      <p class="muted">Tu auras accès aux fiches partagées par tes camarades (cours, TD, corrigés) : un appui suffit pour les ajouter, sans rien importer.</p>
      {code.length < 8 ? <div class="card tint">Ce lien d’invitation est incomplet.</div> : already ? (
        <a class="btn primary big" href="#/library">Voir les fiches de la classe</a>
      ) : (
        <button class="btn primary big" onClick={() => { joinClass(code, name); toast({ icon: '🎒', title: `Bienvenue dans ${name || 'la classe'} !`, text: 'Ses fiches partagées t’attendent sur l’accueil.', duration: 4500 }); location.hash = '#/'; }}>Rejoindre</button>
      )}
      {!s.user && syncAvailable && <><p class="small muted" style={{ marginTop: 6 }}>Pour accéder aux fiches de la classe, connecte-toi :</p><GoogleButton /></>}
    </div>
  );
}

/** Rejoindre ou créer une classe (quand on n'en a pas encore). */
export function ClassSetup() {
  const [joining, setJoining] = useState(false);
  const [creating, setCreating] = useState(false);
  return (
    <>
      <div class="row wrap" style={{ gap: 10, justifyContent: 'center' }}>
        <button class="btn outline" onClick={() => setJoining(true)}><Icon name="link" size={17} /> J’ai un code</button>
        <button class="btn primary" onClick={() => setCreating(true)}><Icon name="plus" size={17} /> Créer ma classe</button>
      </div>
      {joining && <JoinSheet onClose={() => setJoining(false)} />}
      {creating && <CreateSheet onClose={() => setCreating(false)} />}
    </>
  );
}

/** Onglet Classe sans classe : entrer le code, scanner le QR code d'invitation, ou créer la classe. */
export function JoinClassPanel() {
  const s = useStore();
  const [code, setCode] = useState('');
  const [scan, setScan] = useState(false);
  const [creating, setCreating] = useState(false);
  const join = (c, name) => {
    if (!joinClass(c, name)) return;
    const n = (name || '').trim() || 'la classe';
    toast({ icon: '🎒', title: `Bienvenue dans ${n} !`, text: s.user ? 'Ses fiches partagées t’attendent sur l’accueil.' : 'Connecte-toi pour entrer dans la classe.', duration: 4500 });
  };
  const ok = normCode(code).length >= 8;
  return (
    <div class="stack chat-empty join-panel">
      <div style={{ fontSize: 46 }}><Glyph e="🎒" /></div>
      <h1>Rejoins ta classe</h1>
      <p class="muted">Discussion, classement de la semaine, fiches partagées et jeux avec tes camarades.</p>
      <div class="card join-card">
        <form onSubmit={(e) => { e.preventDefault(); if (ok) join(code); }}>
          <label class="field" style={{ marginTop: 0 }}><span>Code de la classe</span>
            <input value={code} onInput={(e) => setCode(e.target.value)} placeholder="ABCD-EFGH-JK" autocapitalize="characters" autocomplete="off" spellcheck={false} maxLength={20} aria-label="Code de la classe" />
          </label>
          <button class="btn primary big join-go" type="submit" disabled={!ok}>Rejoindre</button>
        </form>
        <div class="join-or"><span>ou</span></div>
        <button class="btn outline big join-scan" onClick={() => setScan(true)}><Icon name="qr" size={19} /> Scanner un QR code</button>
      </div>
      <p class="small muted">Le code et le QR code sont chez tes camarades : onglet Classe → nom de la classe.</p>
      <button class="btn ghost wrap-txt" onClick={() => setCreating(true)}><Icon name="plus" size={17} /> Personne ne l’a encore créée ? Créer ma classe</button>
      {scan && <QrScanSheet onClose={() => setScan(false)} onFound={(inv) => { setScan(false); join(inv.code, inv.name); }} />}
      {creating && <CreateSheet onClose={() => setCreating(false)} />}
    </div>
  );
}

export async function shareInvite() {
  const st = getState().kv.settings;
  const url = inviteLink();
  const text = `Rejoins ${st.className || 'la classe'} sur Epsilon (fiches de TD, colles, planning) : ${url}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Epsilon', text, url });
    else { await navigator.clipboard.writeText(url); toast({ icon: '🔗', title: 'Lien copié', text: 'Envoie-le sur le groupe de la classe.' }); }
  } catch { /* partage annulé */ }
}

/** QR code d'invitation : on le scanne avec l'appareil photo et la classe s'ouvre dans Epsilon. */
export function ClassQr({ onBack }) {
  const st = useStore().kv.settings;
  const url = inviteLink();
  const m = useMemo(() => qrMatrix(url), [url]);
  const [big, setBig] = useState(false);
  const n = m.length + 8;
  const name = st.className || 'Ma classe';
  const code = prettyCode(st.classCode);
  const svg = (cls) => (
    <svg class={cls} viewBox={`0 0 ${n} ${n}`} shape-rendering="crispEdges" role="img" aria-label={`QR code pour rejoindre ${name}`}>
      <rect width={n} height={n} fill="#fff" />
      <path d={qrPath(m)} fill="#000" />
    </svg>
  );
  const file = async () => new File([await qrPng(m, { caption: name, sub: `Epsilon · code ${code}` })], `epsilon-classe-${st.classCode}.png`, { type: 'image/png' });
  const save = async (f) => {
    const u = URL.createObjectURL(f);
    const a = document.createElement('a');
    a.href = u; a.download = f.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 10000);
    toast({ icon: '🖼️', title: 'Image du QR code enregistrée', text: 'Envoie-la sur le groupe de la classe ou imprime-la.' });
  };
  const share = async () => {
    const f = await file();
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f], title: `Rejoindre ${name}`, text: `Scanne ce QR code (ou ouvre ${url}) pour rejoindre ${name} sur Epsilon.` }); } catch { /* partage annulé */ }
      return;
    }
    save(f);
  };
  return (
    <>
      <div class="row" style={{ gap: 8, marginBottom: 6 }}>
        {onBack && <button class="btn icon ghost" onClick={onBack} aria-label="Retour"><Icon name="back" size={20} /></button>}
        <h2 style={{ margin: 0 }}>QR code de la classe</h2>
      </div>
      <p class="small muted" style={{ marginTop: 0 }}>Tes camarades le scannent avec l’appareil photo de leur téléphone : Epsilon s’ouvre et leur propose de rejoindre <b>{name}</b>.</p>
      <button class="qr-card" onClick={() => setBig(true)} aria-label="Afficher le QR code en grand">
        {svg('qr-svg')}
        <b class="qr-name">{name}</b>
        <span class="tiny qr-code">Code {code}</span>
      </button>
      <div class="row" style={{ gap: 8, marginTop: 12 }}>
        <button class="btn primary grow" onClick={share}><Icon name="share" size={16} /> Partager l’image</button>
        <button class="btn outline grow" onClick={async () => save(await file())}><Icon name="download" size={16} /> Enregistrer</button>
      </div>
      <button class="btn ghost block" style={{ marginTop: 6 }} onClick={() => setBig(true)}><Icon name="zoom" size={16} /> Afficher en grand</button>
      <p class="tiny faint" style={{ marginBottom: 0 }}>Astuce : projette-le en début de cours ou affiche-le en grand pour ton voisin. Le QR code ne donne accès qu’à l’invitation : tu peux retirer quelqu’un à tout moment dans Membres.</p>
      {big && (
        <div class="qr-full" role="dialog" aria-label="QR code en grand" onClick={() => setBig(false)}>
          {svg('qr-svg')}
          <b>{name}</b>
          <span>Scanne avec l’appareil photo · code {code}</span>
          <span class="tiny">Touche pour fermer</span>
        </div>
      )}
    </>
  );
}

/** Fiche de la classe : s'ouvre en touchant son nom en haut de l'onglet Classe. */
export function ClassInfoSheet({ onClose }) {
  const s = useStore();
  const st = s.kv.settings;
  const c = s.classroom || {};
  const [qr, setQr] = useState(() => /[?&]qr=1/.test(location.hash));
  // fenêtre déjà ouverte : un lien vers le QR code (recherche) l'affiche aussi
  useEffect(() => { const f = () => { if (/[?&]qr=1/.test(location.hash)) setQr(true); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const [renaming, setRenaming] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (st.classCode && s.user) loadClassroom(); }, []);
  const name = c.name || st.className || 'Ma classe';
  const copyCode = async () => {
    try { await navigator.clipboard.writeText(prettyCode(st.classCode)); toast({ icon: '📋', title: 'Code copié' }); } catch { /* rien */ }
  };
  const quit = async () => {
    if (!await ask(c.me?.owner ? 'Quitter la classe ? Tu en restes le créateur : tu pourras revenir avec le code. Tes fiches restent dans ta bibliothèque.' : 'Quitter la classe ? Tes fiches restent dans ta bibliothèque.', { yes: 'Quitter', no: 'Rester', danger: true })) return;
    leaveClass(); onClose();
  };
  if (qr && st.classCode) return <Sheet onClose={onClose}><ClassQr onBack={() => setQr(false)} /></Sheet>;
  return (
    <Sheet onClose={onClose}>
      <div class="cinfo-head">
        <span class="tile-ic lg"><Glyph e="🎒" /></span>
        <div class="grow" style={{ minWidth: 0 }}>
          {renaming == null ? (
            <h2 style={{ margin: 0 }}>{name}</h2>
          ) : (
            <div class="row" style={{ gap: 8 }}>
              <input class="grow" value={renaming} onInput={(e) => setRenaming(e.target.value)} maxLength={60} aria-label="Nom de la classe" />
              <button class="btn small primary" disabled={!renaming.trim() || busy} onClick={async () => { setBusy(true); await renameClass(renaming); setBusy(false); setRenaming(null); }}>OK</button>
            </div>
          )}
          <div class="small muted">{c.me?.owner ? 'Tu es le créateur de la classe' : c.me?.admin ? 'Tu es admin' : 'Membre'}</div>
        </div>
        {c.me?.admin && renaming == null && <button class="btn ghost small" onClick={() => setRenaming(name)}>Renommer</button>}
      </div>

      <div class="cinfo-code">
        <div class="grow"><div class="tiny faint">Code de la classe</div><b class="mono">{prettyCode(st.classCode)}</b></div>
        <button class="btn small outline" onClick={copyCode}><Icon name="copy" size={15} /> Copier</button>
      </div>
      <div class="row" style={{ gap: 8 }}>
        <button class="btn primary grow" onClick={shareInvite}><Icon name="link" size={17} /> Inviter mes camarades</button>
        <button class="btn outline" onClick={() => setQr(true)} aria-label="QR code de la classe"><Icon name="qr" size={18} /> QR code</button>
      </div>

      <div class="cinfo-list">
        {s.user && <MembersPreview onOpen={() => { onClose(); location.hash = '#/classe?tab=members'; }} />}
        <div class="set-row">
          <span class="small"><b>Partager mes fiches avec la classe</b><br /><span class="tiny faint">Seulement les PDF importés, jamais ta progression</span></span>
          <button class={`switch ${st.shareDocs !== false ? 'on' : ''}`} onClick={() => updateSettings({ shareDocs: st.shareDocs === false })} aria-label="Partager mes fiches" />
        </div>
        <div class="set-row">
          <span class="small"><b>Montrer quand je suis en ligne</b><br /><span class="tiny faint">Pastille verte sur ta photo. Désactivé : tu apparais hors ligne</span></span>
          <button class={`switch ${st.showOnline !== false ? 'on' : ''}`} onClick={() => updateSettings({ showOnline: st.showOnline === false })} aria-label="Montrer quand je suis en ligne" />
        </div>
        <a class="set-row link-row" href={CLASS_SITE.u} target="_blank" rel="noopener noreferrer">
          <span class="small"><b><Glyph e="🏫" /> Site de la classe</b><br /><span class="tiny faint">{CLASS_SITE.u.replace(/^https:\/\/|\/$/g, '')}</span></span>
          <Icon name="external" size={16} />
        </a>
        <a class="set-row link-row" href="#/ressources" onClick={onClose}>
          <span class="small"><b>Ressources de la classe</b><br /><span class="tiny faint">Site de la classe, liens et tous les documents</span></span>
          <Icon name="back" size={16} style={{ transform: 'rotate(180deg)' }} />
        </a>
      </div>

      <button class="btn ghost danger block" style={{ marginTop: 14 }} onClick={quit}>Quitter la classe</button>
    </Sheet>
  );
}

// ------------------------------------------------------------ membres
const sortMembers = (list, cls) => [...list].sort((a, b) =>
  (b.uid === cls.owner) - (a.uid === cls.owner)
  || (cls.admins || []).includes(b.uid) - (cls.admins || []).includes(a.uid)
  || String(a.name).localeCompare(String(b.name), 'fr'));

const hue = (t) => [...String(t || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

export function Avatar({ m, size = 36 }) {
  const st = { width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.42)}px` };
  return safeImg(m.photo)
    ? <img class="avatar" style={st} src={safeImg(m.photo)} alt="" referrerpolicy="no-referrer" loading="lazy" />
    : <span class="avatar initial" style={{ ...st, '--av': `hsl(${hue(m.uid || m.name)} 55% 40%)` }}>{(m.name || '?')[0].toUpperCase()}</span>;
}

function seenLabel(ts) {
  if (!ts) return null;
  const d = Math.floor((Date.now() - ts) / 86400000);
  return d <= 0 ? 'actif aujourd’hui' : d === 1 ? 'actif hier' : d < 30 ? `actif il y a ${d} j` : 'inactif depuis longtemps';
}

/** Ligne « Membres » de la carte Ma classe : quelques avatars et le nombre. */
function MembersPreview({ onOpen }) {
  const s = useStore();
  const c = s.classroom;
  if (c?.error && !c.members) return <div class="tiny faint" style={{ marginTop: 10 }}>Liste des membres indisponible pour le moment.</div>;
  const list = c?.members ? sortMembers(c.members.filter((m) => !(c.banned || []).includes(m.uid)), c) : null;
  return (
    <button class="members-preview" onClick={onOpen}>
      <span class="av-stack">{(list || []).slice(0, 5).map((m) => <Avatar m={m} size={28} />)}</span>
      <span class="grow small"><b>{list ? `${list.length} membre${list.length > 1 ? 's' : ''}` : 'Membres'}</b>{c?.me?.owner ? ' · tu es le créateur' : c?.me?.admin ? ' · tu es admin' : ''}</span>
      <span class="link small">Voir</span>
    </button>
  );
}

/** Créateur de l'appli (document « admins » dans Firestore) : vérifié une fois par compte. */
const appAdminCache = {};
function useAppAdmin(uid) {
  const [v, setV] = useState(uid ? appAdminCache[uid] === true : false);
  useEffect(() => {
    if (!uid || !syncAvailable) return;
    if (!(uid in appAdminCache)) appAdminCache[uid] = isAppAdmin(uid).then((x) => (appAdminCache[uid] = !!x));
    Promise.resolve(appAdminCache[uid]).then((x) => setV(!!x));
  }, [uid]);
  return v;
}

/** Nouveau pseudo pour un membre (créateur de la classe ou de l'appli). */
function RenameForm({ m, onDone }) {
  const [v, setV] = useState(m.name || '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    const name = v.replace(/\s+/g, ' ').trim();
    if (!name) { setErr('Le pseudo ne peut pas être vide.'); return; }
    setBusy(true);
    const r = await renameMember(m, name);
    setBusy(false);
    if (r.taken) setErr(`« ${name} » est déjà pris par un autre élève.`);
    else if (r.ok) onDone();
  };
  return (
    <form class="member-rename" onSubmit={save}>
      <label class="small" for={`rn-${m.uid}`}>Nouveau pseudo de {m.name}</label>
      <div class="row">
        <input id={`rn-${m.uid}`} class="input grow" value={v} maxLength={PSEUDO_MAX} autoFocus disabled={busy}
          aria-invalid={err ? 'true' : undefined} onInput={(e) => { setV(e.target.value); if (err) setErr(''); }} />
        <button class="btn small primary" disabled={busy || !v.trim()}>{busy ? '…' : 'Enregistrer'}</button>
        <button type="button" class="btn small ghost" disabled={busy} onClick={onDone}>Annuler</button>
      </div>
      {err && <p class="pseudo-err small" role="alert">{err}</p>}
    </form>
  );
}

/** Liste des membres (avec actions des admins). Utilisée dans la feuille et dans l'onglet Classe. */
export function MembersPanel() {
  const s = useStore();
  const c = s.classroom || {};
  const me = s.user?.uid;
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const [shared, setShared] = useState({});
  useEffect(() => { loadClassroom(); classDocs().then((l) => { const m = {}; for (const d of l) m[d.by] = (m[d.by] || 0) + 1; setShared(m); }).catch(() => {}); }, []);
  const banned = new Set(c.banned || []);
  const admins = new Set(c.admins || []);
  const all = c.members ? sortMembers(c.members, c) : null;
  const presence = usePresence();
  const activeAll = all?.filter((m) => !banned.has(m.uid)) || [];
  const pres = Object.fromEntries(activeAll.map((m) => [m.uid, presence(m.uid)]));
  const RANK = { on: 0, focus: 1, away: 2, off: 3 };
  const active = [...activeAll].sort((a, b) => RANK[pres[a.uid].st] - RANK[pres[b.uid].st]);
  const nOnline = active.filter((m) => pres[m.uid].st !== 'off').length;
  const removed = all?.filter((m) => banned.has(m.uid)) || [];
  const run = async (f, m) => { setBusy(true); await f(m); setBusy(false); setOpen(null); };
  const isAdmin = !!c.me?.admin, isOwner = !!c.me?.owner;
  const appAdmin = useAppAdmin(me);
  const canRename = isOwner || appAdmin;
  const [renaming, setRenaming] = useState(null);

  const actions = (m) => {
    if (m.uid === me) return [];
    const a = [];
    if (canRename) a.push({ label: 'Changer le pseudo', icon: '✏️', cls: 'outline', rename: true });
    if (!isAdmin || m.uid === c.owner) return a;
    if (!admins.has(m.uid)) a.push({ label: 'Nommer admin', icon: '⭐', cls: 'outline', f: makeAdmin });
    else if (isOwner) {
      a.push({ label: 'Retirer le titre d’admin', icon: '👤', cls: 'outline', f: removeAdmin });
      a.push({ label: 'Transférer le rôle de créateur', icon: '👑', cls: 'outline', confirm: `Faire de ${m.name} le créateur de la classe ? Tu resteras admin, mais seul le nouveau créateur pourra retirer le titre d’admin.`, f: transferOwner });
    }
    if (!admins.has(m.uid) || isOwner) a.push({ label: 'Retirer de la classe', icon: '🚪', cls: 'outline danger', confirm: `Retirer ${m.name} de la classe ? Cette personne n’aura plus accès aux fiches partagées et ne pourra pas revenir avec le code (tu pourras la réintégrer).`, f: removeMember });
    return a;
  };

  return (
    <div class="members-panel">
      <h2 class="sr-only">Membres de {c.name || s.kv.settings.className || 'la classe'}</h2>
      <p class="small muted" style={{ margin: '0 0 6px' }}>
        {isOwner ? 'Tu as créé cette classe : tu es admin. Tu peux nommer d’autres admins, retirer des élèves et changer leur pseudo.'
          : isAdmin ? 'Tu es admin : tu peux nommer d’autres admins et retirer des élèves.'
          : 'Les admins peuvent retirer des élèves et nommer d’autres admins.'}
      </p>
      {c.error && (c.error === 'quota' || c.error === 'lent'
        ? <div class="card tint small class-down"><Glyph e="⏳" /> {classErrorText(c.error)}{all && ' Liste enregistrée sur ton appareil :'}</div>
        : !all && <div class="card tint small">Liste des membres indisponible ({c.error}).</div>)}
      {!all && !c.error && <Skeleton kind="list" n={2} />}
      {all && (
        <div class="list members-list">
          {active.map((m, i) => {
            const acts = actions(m);
            const p = pres[m.uid];
            const head = i === 0 ? (p.st !== 'off' ? `En ligne — ${nOnline}` : `Hors ligne — ${active.length}`) : (p.st === 'off' && pres[active[i - 1].uid].st !== 'off' ? `Hors ligne — ${active.length - nOnline}` : null);
            const n = shared[m.uid] || 0;
            return (
              <>{head && <div class="members-group">{head}</div>}
              <div class={`member ${p.st === 'off' ? 'is-off' : ''}`}>
                <button class="member-row" onClick={() => { setRenaming(null); acts.length ? setOpen(open === m.uid ? null : m.uid) : openProfile(m.uid); }} aria-expanded={acts.length ? open === m.uid : undefined}>
                  <FramedAvatar m={m} size={38} onClick={() => openProfile(m.uid)} status={p.st} />
                  <span class="grow" style={{ minWidth: 0 }}>
                    <b class="member-name"><Name m={m} />{m.uid === me && <span class="faint"> (toi)</span>}</b>
                    <span class="tiny faint">{[p.st !== 'off' || p.hidden ? presenceText(p) : p.t ? presenceText(p, m.lastSeen) : seenLabel(m.lastSeen), n ? `${n} fiche${n > 1 ? 's' : ''} partagée${n > 1 ? 's' : ''}` : null].filter(Boolean).join(' · ')}</span>
                  </span>
                  {m.uid === c.owner ? <span class="role-badge owner">Créateur</span> : admins.has(m.uid) ? <span class="role-badge">Admin</span> : null}
                  {acts.length > 0 && <span class="member-more" aria-hidden="true">⋯</span>}
                </button>
                {open === m.uid && renaming !== m.uid && (
                  <div class="member-actions row wrap">
                    <button class="btn small outline" onClick={() => openProfile(m.uid)}><Glyph e="👤" /> Voir le profil</button>
                    {acts.map((a) => <button class={`btn small ${a.cls}`} disabled={busy} onClick={() => (a.rename ? setRenaming(m.uid) : a.confirm ? ask(a.confirm, { yes: 'Oui', danger: a.cls.includes('danger') }, () => run(a.f, m)) : run(a.f, m))}><Glyph e={a.icon} /> {a.label}</button>)}
                  </div>
                )}
                {open === m.uid && renaming === m.uid && <RenameForm m={m} onDone={() => { setRenaming(null); setOpen(null); }} />}
              </div></>
            );
          })}
        </div>
      )}
      {isAdmin && removed.length > 0 && (
        <>
          <div class="eyebrow" style={{ marginTop: 16 }}>Retirés de la classe</div>
          <div class="list members-list">
            {removed.map((m) => (
              <div class="member-row static">
                <Avatar m={m} size={30} />
                <span class="grow small">{m.name}</span>
                <button class="btn small outline" disabled={busy} onClick={() => run(readmitMember, m)}>Réintégrer</button>
              </div>
            ))}
          </div>
          <p class="tiny faint">Une fois réintégrée, la personne pourra revenir avec le lien d’invitation.</p>
        </>
      )}
    </div>
  );
}

function JoinSheet({ onClose }) {
  const [code, setCode] = useState('');
  return (
    <Sheet onClose={onClose}>
      <h2>Rejoindre une classe</h2>
      <p class="small muted">Demande le lien d’invitation ou le code à un camarade (onglet Classe → nom de la classe), ou scanne son QR code depuis l’onglet Classe.</p>
      <label class="field"><span>Code de la classe</span><input value={code} onInput={(e) => setCode(e.target.value)} placeholder="ABCD-EFGH-JK" autocapitalize="characters" /></label>
      <button class="btn primary big" style={{ width: '100%', marginTop: 14 }} disabled={normCode(code).length < 8} onClick={() => { if (joinClass(code)) { toast({ icon: '🎒', title: 'Classe rejointe', text: 'Ses fiches partagées t’attendent sur l’accueil.', duration: 4500 }); location.hash = '#/'; } onClose(); }}>Rejoindre</button>
    </Sheet>
  );
}

function CreateSheet({ onClose }) {
  const [name, setName] = useState('MPSI 2');
  return (
    <Sheet onClose={onClose}>
      <h2>Créer ta classe</h2>
      <p class="small muted">Epsilon crée un code secret. Envoie le lien d’invitation sur le groupe de la classe : ceux qui l’ont voient les fiches partagées, personne d’autre.</p>
      <label class="field"><span>Nom de la classe</span><input value={name} onInput={(e) => setName(e.target.value)} /></label>
      <button class="btn primary big" style={{ width: '100%', marginTop: 14 }} disabled={!name.trim()} onClick={() => { createClass(name); toast({ icon: '🎒', title: 'Classe créée', text: 'Invite tes camarades avec le bouton « Inviter ».' }); onClose(); }}>Créer</button>
    </Sheet>
  );
}

const seenKey = (code) => `braise-class-docs-seen:${code}`;
const readSeen = (code) => new Set(JSON.parse(localStorage.getItem(seenKey(code)) || '[]'));

/**
 * Accueil : en arrivant dans une classe (puis à chaque nouvelle fiche partagée), proposer
 * d'ajouter d'un coup les fiches de la classe à sa bibliothèque.
 */
export function ClassDocsCard() {
  const s = useStore();
  const code = s.kv.settings.classCode;
  const cls = s.kv.settings.className || 'ta classe';
  const [list, setList] = useState(null);
  const [seen, setSeen] = useState(() => (code ? readSeen(code) : new Set()));
  const [prog, setProg] = useState(null);
  const [loginLater, setLoginLater] = useState(() => !!localStorage.getItem(`braise-class-login-later:${code}`));
  useEffect(() => {
    setList(null);
    if (!code) return;
    setSeen(readSeen(code));
    setLoginLater(!!localStorage.getItem(`braise-class-login-later:${code}`));
    if (s.user) classDocs().then(setList).catch((e) => { console.warn('fiches de la classe', e); setList([]); });
  }, [code, s.user]);
  if (!syncAvailable || !code) return null;
  if (!s.user) {
    if (loginLater) return null;
    return (
      <div class="card class-docs-card rise">
        <div class="class-docs-ico"><Glyph e="🎒" /></div>
        <div class="grow">
          <b>Récupère les fiches de {cls}</b>
          <div class="small muted">Connecte-toi pour voir les cours, TD et corrigés partagés par ta classe et les ajouter en un geste.</div>
          <div class="row wrap install-btns">
            <GoogleButton big={false} />
            <button class="btn ghost small" onClick={() => { localStorage.setItem(`braise-class-login-later:${code}`, '1'); setLoginLater(true); }}>Plus tard</button>
          </div>
        </div>
      </div>
    );
  }
  if (!list) return null;
  // les fiches du compte arrivent toutes seules (synchro) : on ne les propose pas en double
  const mine = new Set([...s.docs.map((d) => d.id), ...(s.kv.docsMeta || []).map((d) => d.id)]);
  const deleted = new Set(s.kv.deletedDocs || []);
  const todo = list.filter((d) => !mine.has(d.id) && !deleted.has(d.id) && !seen.has(d.id));
  if (!todo.length && !prog) return null;
  const markSeen = (ids) => {
    const all = new Set([...readSeen(code), ...ids]);
    localStorage.setItem(seenKey(code), JSON.stringify([...all]));
    setSeen(all);
  };
  const addAll = async () => {
    const items = [...todo];
    let fail = 0;
    setProg({ done: 0, total: items.length });
    for (let i = 0; i < items.length; i++) {
      try {
        const r = await addClassDoc(items[i]);
        if (r?.status === 'error') throw new Error(r.error);
      } catch (e) { console.warn('ajout', items[i].name, e); fail++; }
      setProg({ done: i + 1, total: items.length });
    }
    markSeen(items.map((d) => d.id));
    setProg(null);
    const ok = items.length - fail;
    toast(fail
      ? { icon: '⚠️', title: `${ok} fiche${ok > 1 ? 's' : ''} ajoutée${ok > 1 ? 's' : ''}, ${fail} indisponible${fail > 1 ? 's' : ''}`, text: 'Réessaie plus tard depuis Fiches.', duration: 5000 }
      : { icon: '📚', title: `${ok} fiche${ok > 1 ? 's' : ''} ajoutée${ok > 1 ? 's' : ''}`, text: 'Exercices et cartes sont prêts dans Fiches.' });
  };
  const bySubject = new Map();
  for (const d of todo) bySubject.set(d.subjectId, (bySubject.get(d.subjectId) || 0) + 1);
  const subjName = (id) => s.kv.subjects.find((x) => x.id === id)?.name || (id ? id[0].toUpperCase() + id.slice(1) : 'Autres');
  const fresh = seen.size > 0; // déjà vu des fiches de cette classe : ce sont des nouveautés
  return (
    <div class="card class-docs-card rise">
      <div class="class-docs-ico"><Glyph e="📚" /></div>
      <div class="grow">
        <b>{fresh ? `${todo.length} nouvelle${todo.length > 1 ? 's' : ''} fiche${todo.length > 1 ? 's' : ''} dans ${cls}` : `${cls} partage ${todo.length} fiche${todo.length > 1 ? 's' : ''}`}</b>
        <div class="small muted">{[...bySubject].map(([id, n]) => `${subjName(id)} · ${n}`).join('   ')}</div>
        {prog ? (
          <div class="class-docs-prog">
            <div class="bar"><i style={{ width: `${Math.round((prog.done / prog.total) * 100)}%` }} /></div>
            <span class="tiny muted">Téléchargement {prog.done}/{prog.total}… tu peux continuer à utiliser l’appli.</span>
          </div>
        ) : (
          <div class="row wrap install-btns">
            <button class="btn primary small" onClick={addAll}><Icon name="download" size={16} /> Tout ajouter</button>
            <a class="btn ghost small" href="#/library" onClick={() => markSeen(todo.map((d) => d.id))}>Choisir</a>
            <button class="btn ghost small" onClick={() => markSeen(todo.map((d) => d.id))}>Plus tard</button>
          </div>
        )}
      </div>
    </div>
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
  if (!s.user) return <div class="card tint small" style={{ marginTop: 12 }}><Glyph e="🎒" /> Connecte-toi (Réglages → Compte) pour voir les fiches partagées par {s.kv.settings.className || 'ta classe'}.</div>;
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
        <h3><Glyph e="🎒" /> Fiches de {s.kv.settings.className || 'la classe'}</h3>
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
              {(s.classroom?.me?.admin || d.by === s.user?.uid) && <button class="btn small ghost" title="Retirer de la classe" aria-label="Retirer cette fiche de la classe" onClick={async () => { if (!await askDelete(`Retirer « ${d.name} » des fiches de la classe ? Elle restera chez ceux qui l’ont déjà ajoutée.`, null, 'Retirer')) return; await unshareClassDoc(d); setList((l) => l.filter((x) => x.id !== d.id)); }}><Icon name="trash" size={14} /></button>}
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
