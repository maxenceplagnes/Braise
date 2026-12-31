// Pronote : installer son relais, se connecter avec le QR code, choisir ce qu'on synchronise.
import { useEffect, useMemo, useState } from 'preact/hooks';
import relaySource from '../../relais/pronote-worker.js?raw';
import { Back, Icon, Glyph } from '../components/Icon.jsx';
import { QrScanSheet } from '../components/QrScan.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { copyText } from '../lib/gemini.js';
import { conf, setConf, watch, isBusy, relayCode, testRelay, cleanRelayUrl, relayQr, parseRelayQr, connectQr, syncPronote, disconnect, shareRelay } from '../lib/pronote.js';
import { parsePronoteQr } from '../lib/pronoteProto.js';
import { qrMatrix, qrPath } from '../lib/qr.js';
import { classRelay, parseRelayLink, sameRelay } from '../lib/pronoteMap.js';
import { loadClassroom, toast, useStore } from '../lib/store.js';
import { navReplace } from '../lib/nav.js';

const when = (t) => { const d = new Date(t), today = d.toDateString() === new Date().toDateString(); return `${today ? 'aujourd’hui' : `le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`; };
const small = () => innerWidth < 920;

export function Pronote({ query }) {
  const s = useStore();
  const [, force] = useState(0);
  useEffect(() => { loadClassroom(); }, [s.user?.uid]);
  const offer = parseRelayLink(`?${query || ''}`) || classRelay(s.classroom);
  useEffect(() => watch(() => force((n) => n + 1)), []);
  const c = conf();
  const [scan, setScan] = useState(false);
  const [qr, setQr] = useState(null);
  const [redo, setRedo] = useState(false);
  const found = (v) => {
    setScan(false);
    if (v.relay) { setConf({ relay: v.relay, error: null, errorCode: null }); setRedo(false); toast({ icon: '✅', title: 'Relais ajouté', text: 'Il ne reste plus qu’à scanner le QR code de Pronote.' }); } else setQr(v);
  };
  const accept = () => { const { url, key, by } = offer; setConf({ relay: { url, key, by, ...(sameRelay(classRelay(s.classroom), offer) ? { shared: true } : {}) }, error: null, errorCode: null }); setRedo(false); if (query?.get('r')) navReplace('#/pronote'); };
  const setup = !c.relay || redo || (query?.get('r') && offer && !sameRelay(offer, c.relay));
  return (
    <div class="stack pronote">
      <div class="page-head"><div><Back href="#/settings">Réglages</Back><div class="eyebrow">Bêta</div><h1>Pronote</h1></div></div>
      {setup && offer && <Offer o={offer} onOk={accept} />}
      {setup ? <Relay offered={!!offer} onScan={() => setScan(true)} onDone={() => setRedo(false)} onCancel={redo || c.relay ? () => { setRedo(false); if (query?.get('r')) navReplace('#/pronote'); } : null} />
        : c.acc ? <Connected c={c} onScan={() => setScan(true)} onRelay={() => setRedo(true)} />
          : <Connect relay={c.relay} onScan={() => setScan(true)} onRelay={() => setRedo(true)} />}
      {scan && (
        <QrScanSheet onClose={() => setScan(false)} onFound={found} title={setup ? 'Scanner le QR code du relais' : 'Scanner le QR code'}
          intro={setup ? 'Vise le QR code affiché par Epsilon sur ton ordinateur (Réglages → Pronote → Continuer sur mon téléphone).' : 'Vise le QR code affiché par Pronote sur ton ordinateur, ou choisis une capture d’écran.'}
          parse={(t) => { const relay = parseRelayQr(t); return relay ? { relay } : setup ? null : parsePronoteQr(t); }}
          bad={setup ? 'Ce n’est pas le QR code d’un relais Epsilon.' : 'Ce n’est pas un QR code de connexion Pronote. Vise celui qui s’affiche après avoir choisi ton code à 4 chiffres.'} />
      )}
      {qr && <PinSheet qr={qr} onClose={() => setQr(null)} />}
    </div>
  );
}

/** Un relais déjà prêt (partagé par la classe, ou reçu par un lien) : on dit qui l'a installé et ce que ça implique. */
export function Offer({ o, onOk, ecolle = false }) {
  return (
    <div class="card tint pn-offer">
      <b>Un relais est déjà prêt{o.by ? `, installé par ${o.by}` : ''}</b>
      <p class="small" style={{ margin: '6px 0 0' }}>Rien à installer : il te reste à {ecolle ? 'entrer tes identifiants e-colle' : 'scanner le QR code de ton Pronote'}.</p>
      <p class="small muted" style={{ margin: '8px 0 12px' }}>{ecolle ? 'Tes identifiants (une seule fois) et tes notes' : 'Ta connexion, tes cours et tes notes'} passeront par ce relais. Avec le code d’Epsilon, il ne garde et ne montre rien à personne. Mais {o.by || 'la personne qui l’a installé'} pourrait modifier ce code et accéder à ton compte : accepte seulement si tu lui fais confiance.</p>
      <button class="btn primary" style={{ width: '100%' }} onClick={onOk}>Utiliser ce relais</button>
    </div>
  );
}

function Relay({ offered, onScan, onDone, onCancel }) {
  const [url, setUrl] = useState('');
  const [state, setState] = useState(null); // null | 'test' | message d'erreur
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState('');
  useEffect(() => { relayCode(relaySource).then(setCode); }, []);
  const clean = cleanRelayUrl(url);
  const copy = async () => { const ok = await copyText(code); setCopied(ok); toast(ok ? { icon: '📋', title: 'Code du relais copié', duration: 2200 } : { icon: '⚠️', title: 'Copie impossible', text: 'Ouvre « Voir le code » et copie-le à la main.' }); };
  const test = async () => {
    if (!clean) { setState('Colle l’adresse complète : elle finit par « .workers.dev ».'); return; }
    setState('test');
    try { await testRelay(clean); setState(null); onDone(); toast({ icon: '✅', title: 'Ton relais fonctionne' }); } catch (e) { setState(e.message); }
  };
  return (
    <>
      {!offered && <div class="card">
        <b>Ton emploi du temps et tes notes, mis à jour tout seuls</b>
        <p class="small muted" style={{ margin: '6px 0 0' }}>Un site comme Epsilon n’a pas le droit de parler directement à Pronote. Il lui faut un <b>relais</b> : un petit programme à toi, gratuit, chez Cloudflare. <b>Une seule personne l’installe pour toute la classe</b>, puis le partage : les autres n’ont qu’un QR code à scanner.</p>
      </div>}
      <button class="card click row pn-scan" onClick={onScan}><span class="ti-ic"><Icon name="qr" size={20} /></span><span class="grow"><b>Relais déjà installé ?</b><span class="small muted">Scanne le QR code affiché sur ton autre appareil</span></span><Icon name="chevron" size={18} /></button>
      <details class="card pn-install" open={!offered}>
        <summary><b>{offered ? 'Installer plutôt mon propre relais' : 'Installer le relais'}</b><span class="small muted"> · une fois, sur un ordinateur</span></summary>
        <ol class="dl-steps">
          <li>Crée un compte gratuit sur <a href="https://dash.cloudflare.com/sign-up" target="_blank" rel="noopener noreferrer">dash.cloudflare.com</a>. Aucune carte bancaire n’est nécessaire.</li>
          <li>Dans le menu, ouvre <b>Workers &amp; Pages</b>, puis <b>Create application</b>. Choisis le modèle <b>Hello World</b>, donne-lui un nom (par exemple <b>epsilon</b>) et clique sur <b>Deploy</b>.</li>
          <li>Copie le code du relais :
            <button class="btn primary small pn-copy" disabled={!code} onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={16} /> {copied ? 'Code copié' : 'Copier le code'}</button>
          </li>
          <li>Clique sur <b>Edit code</b>, efface tout ce qui s’y trouve, colle le code, puis clique sur <b>Deploy</b>.</li>
          <li>Copie l’adresse de ton relais (elle finit par <b>.workers.dev</b>) et colle-la ici :</li>
        </ol>
        <label class="field"><span>Adresse du relais</span><input type="url" value={url} onInput={(e) => { setUrl(e.target.value); setState(null); }} onKeyDown={(e) => e.key === 'Enter' && test()} placeholder="epsilon.mon-nom.workers.dev" autoComplete="off" autoCapitalize="none" spellcheck={false} /></label>
        {state && state !== 'test' && <p class="small pn-err" role="alert">{state}</p>}
        <button class="btn primary" style={{ width: '100%', marginTop: 10 }} disabled={!url.trim() || state === 'test'} onClick={test}>{state === 'test' ? 'Vérification…' : 'Tester mon relais'}</button>
        {onCancel && <button class="btn ghost" style={{ width: '100%', marginTop: 6 }} onClick={onCancel}>Annuler</button>}
        <details class="pn-code"><summary class="small">Voir le code</summary><pre class="tiny" tabIndex={0}>{code}</pre></details>
      </details>
      <Privacy />
    </>
  );
}

function Connect({ relay, onScan, onRelay }) {
  return (
    <>
      <div class="card">
        <div class="row" style={{ gap: 8 }}><Icon name="check" size={18} /> <b>Ton relais est prêt</b></div>
        <ol class="dl-steps">
          <li>Sur un <b>ordinateur</b>, connecte-toi à ton espace élève Pronote.</li>
          <li>Clique sur la petite icône de <b>QR code</b>, près de ton nom, et choisis un code à 4 chiffres.</li>
          <li>Scanne tout de suite le QR code affiché, puis tape ces 4 chiffres ici.</li>
        </ol>
        <button class="btn primary big" style={{ width: '100%', marginTop: 14 }} onClick={onScan}><Icon name="qr" size={18} /> Scanner le QR code Pronote</button>
        <p class="small muted" style={{ marginBottom: 0 }}><b>Pas d’ordinateur ?</b> Ouvre Pronote dans le navigateur de ton téléphone, en « version pour ordinateur », fais une capture d’écran du QR code, puis choisis-la avec « Choisir une photo ».</p>
        <p class="tiny faint" style={{ marginBottom: 0 }}>Ne partage jamais ce QR code : il donne accès à ton compte. Pas d’icône ? Ton lycée ne l’a peut-être pas activée.</p>
      </div>
      {!relay.shared && <Transfer open={!small()} />}
      <button class="btn ghost" onClick={onRelay}>Changer de relais</button>
      <Privacy />
    </>
  );
}

/** Le relais installé sur l'ordinateur passe sur le téléphone par un QR code. */
function Transfer({ open: first }) {
  const [open, setOpen] = useState(first);
  const text = relayQr();
  const m = useMemo(() => (text ? qrMatrix(text) : null), [text]);
  if (!m) return null;
  const n = m.length + 8;
  return (
    <div class="card">
      <button class="row pn-toggle" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="phone" size={18} /><b class="grow">Continuer sur mon téléphone</b><Icon name="chevron" size={18} style={{ transform: open ? 'rotate(90deg)' : 'none' }} /></button>
      {open && (
        <>
          <p class="small muted">Sur ton téléphone, ouvre Epsilon → Réglages → Pronote → <b>Relais déjà installé ?</b> et vise ce QR code. Il contient la clé de ton relais : garde-le pour toi.</p>
          <svg class="qr-svg pn-qr" viewBox={`0 0 ${n} ${n}`} shape-rendering="crispEdges" role="img" aria-label="QR code de ton relais"><rect width={n} height={n} fill="#fff" /><path d={qrPath(m)} fill="#000" /></svg>
        </>
      )}
    </div>
  );
}

function Connected({ c, onScan, onRelay }) {
  const [bye, setBye] = useState(false);
  const busy = isBusy();
  const redoRelay = ['cle', 'partage'].includes(c.errorCode);
  const again = ['refus', 'secu', 'pin2'].includes(c.errorCode);
  const flip = (k) => { const on = c[k] === false; setConf({ [k]: on }); if (on) syncPronote({ manual: true }); };
  return (
    <>
      <div class="card">
        <div class="row" style={{ gap: 12 }}>
          <span class="ti-ic"><Glyph e="🏫" /></span>
          <div class="grow" style={{ minWidth: 0 }}><b>{c.acc.name || 'Compte Pronote'}</b><div class="small muted">{[c.acc.className, c.lastOk ? `mis à jour ${when(c.lastOk)}` : 'pas encore mis à jour'].filter(Boolean).join(' · ')}</div></div>
        </div>
        {c.error && <p class="small pn-err" role="alert">{c.error}</p>}
        {again || redoRelay
          ? <button class="btn primary" style={{ width: '100%', marginTop: 12 }} disabled={busy} onClick={again ? onScan : onRelay}><Icon name={again ? 'qr' : 'refresh'} size={17} /> {again ? 'Scanner un nouveau QR code' : c.errorCode === 'cle' && !c.relay.shared ? 'Refaire le relais' : 'Changer de relais'}</button>
          : <button class="btn primary" style={{ width: '100%', marginTop: 12 }} disabled={busy} onClick={() => syncPronote({ manual: true })}><Icon name="refresh" size={17} /> {busy ? 'Mise à jour…' : 'Mettre à jour maintenant'}</button>}
      </div>
      <div class="card">
        {[['edt', 'Emploi du temps', 'Cette semaine et les 3 suivantes, avec les salles et les cours annulés'], ['notes', 'Notes', 'Rangées dans tes notes de DS, sans doublon avec celles que tu as saisies']].map(([k, t, d]) => (
          <div class="set-row"><span class="small"><b>{t}</b><br /><span class="tiny faint">{d}</span></span><button class={`switch ${c[k] !== false ? 'on' : ''}`} role="switch" aria-checked={c[k] !== false} aria-label={t} onClick={() => flip(k)} /></div>
        ))}
      </div>
      <div class="row wrap" style={{ gap: 8 }}><a class="btn outline grow" href="#/planning"><Icon name="calendar" size={16} /> Mon planning</a><a class="btn outline grow" href="#/stats?tab=grades"><Icon name="note" size={16} /> Mes notes</a></div>
      <Share c={c} />
      <p class="tiny faint" style={{ margin: 0 }}>La mise à jour se fait à l’ouverture d’Epsilon, au plus une fois par heure.</p>
      <Privacy />
      <button class="btn outline danger" disabled={busy} onClick={() => setBye(true)}>Déconnecter Pronote</button>
      {bye && (
        <Sheet onClose={() => setBye(false)}>
          <h2>Déconnecter Pronote ?</h2>
          <p class="small">Les cours reçus de Pronote quittent ton planning et ton emploi du temps habituel revient. Tes notes sont gardées.</p>
          <div class="stack" style={{ gap: 8 }}>
            <button class="btn outline danger" onClick={() => { disconnect(); setBye(false); }}>Déconnecter</button>
            <button class="btn outline danger" onClick={() => { disconnect({ relay: true }); setBye(false); }}>Déconnecter et oublier le relais</button>
            <button class="btn ghost" onClick={() => setBye(false)}>Annuler</button>
          </div>
        </Sheet>
      )}
    </>
  );
}

/** Une fois que ça marche pour soi : ouvrir son relais à la classe. */
function Share({ c }) {
  const s = useStore();
  const [ask, setAsk] = useState(false);
  const [wait, setWait] = useState(false);
  const cl = s.classroom, name = s.kv.settings.className || 'ta classe';
  if (!s.kv.settings.classCode || !cl || !c.lastOk || c.relay.shared || c.relay.by) return null;
  const on = sameRelay(classRelay(cl), c.relay), other = !on && classRelay(cl);
  const go = async (v) => { setWait(true); await shareRelay(v); setWait(false); setAsk(false); };
  return (
    <div class="card pn-share">
      <b>{on ? `Relais partagé avec ${name}` : `Partager avec ${name}`}</b>
      <p class="small muted" style={{ margin: '6px 0 12px' }}>{on ? 'Tes camarades ouvrent Réglages → Pronote, acceptent ton relais et scannent leur QR code.' : other ? 'Ta classe utilise déjà un autre relais.' : 'Tes camarades n’auront rien à installer : juste leur QR code Pronote à scanner.'}</p>
      {!cl.me?.admin ? <p class="tiny faint" style={{ margin: 0 }}>Seuls les admins de la classe peuvent changer ce partage.</p>
        : on ? <button class="btn outline" style={{ width: '100%' }} disabled={wait} onClick={() => go(false)}>Arrêter le partage</button>
          : <button class="btn outline" style={{ width: '100%' }} disabled={wait} onClick={() => setAsk(true)}><Icon name="share" size={16} /> {other ? 'Le remplacer par le mien' : 'Partager mon relais'}</button>}
      {ask && (
        <Sheet onClose={() => setAsk(false)}>
          <h2>Partager ton relais ?</h2>
          <p class="small">Les connexions, les cours et les notes de tes camarades passeront par ton relais. C’est une vraie responsabilité :</p>
          <ul class="small pn-list">
            <li>Garde le code donné par Epsilon tel quel, et protège bien ton compte Cloudflare.</li>
            <li>Si Pronote bloque ton relais, il s’arrête pour toute la classe.</li>
            <li>Tu peux arrêter le partage quand tu veux. Pour couper aussi ceux qui l’utilisent déjà, supprime le relais chez Cloudflare.</li>
          </ul>
          <button class="btn primary big" style={{ width: '100%', marginTop: 12 }} disabled={wait} onClick={() => go(true)}>{wait ? 'Partage…' : `Partager avec ${name}`}</button>
        </Sheet>
      )}
    </div>
  );
}

function PinSheet({ qr, onClose }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(null);
  const [wait, setWait] = useState(false);
  const [second, setSecond] = useState(null); // compte protégé par un code PIN Pronote
  const go = async (e) => {
    e?.preventDefault();
    if (wait || pin.length < 4) return;
    setWait(true); setErr(null);
    try {
      const r = await (second ? second(pin) : connectQr(qr, pin));
      if (!r) { setErr('Une mise à jour est déjà en cours. Réessaie dans un instant.'); setWait(false); return; }
      toast({ icon: '🏫', title: 'Pronote est connecté', text: r.problems.length ? r.problems.join(' ') : 'Ton emploi du temps et tes notes sont là.', duration: 5000 });
      onClose();
    } catch (x) {
      if (x.resume) { setSecond(() => x.resume); setErr(null); } else setErr(x.message);
      setPin(''); setWait(false);
    }
  };
  return (
    <Sheet onClose={wait ? () => {} : onClose}>
      <h2>{second ? 'Code PIN de ton compte' : 'Code à 4 chiffres'}</h2>
      <p class="small muted" style={{ marginTop: 0 }}>{second ? 'Ton compte Pronote est protégé par un code PIN (double authentification). Tape celui que tu utilises d’habitude : Epsilon ne le garde pas.' : 'Celui que tu viens de choisir sur Pronote en affichant le QR code.'}</p>
      <form onSubmit={go}>
        <input class="pn-pin" value={pin} onInput={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, second ? 8 : 4); e.target.value = v; setPin(v); }} type="text" inputMode="numeric" autoComplete="off" aria-label={second ? 'Code PIN Pronote' : 'Code à 4 chiffres'} autoFocus disabled={wait} />
        {err && <p class="small pn-err" role="alert">{err}</p>}
        <button class="btn primary big" style={{ width: '100%', marginTop: 12 }} disabled={wait || pin.length < 4}>{wait ? 'Connexion à Pronote…' : 'Se connecter'}</button>
      </form>
    </Sheet>
  );
}

function Privacy() {
  return (
    <details class="card small pn-priv" open={window.innerWidth >= 1150}>
      <summary><b>Ce qu’il faut savoir</b></summary>
      <ul>
        <li>Epsilon ne connaît jamais ton mot de passe. La connexion est gardée sur cet appareil seulement.</li>
        <li>Ta connexion, tes cours et tes notes passent par le relais, qui n’enregistre rien. Ils sont ensuite rangés avec le reste de tes données Epsilon.</li>
        <li>Epsilon lit ton compte : il n’y modifie rien, n’envoie aucun message et ne rend aucun devoir. Pour se connecter, il est déclaré comme un appareil de plus.</li>
        <li>Ce n’est pas un accès officiel. Pronote peut le bloquer ou le casser à tout moment : garde l’appli Pronote pour ce qui est important.</li>
      </ul>
    </details>
  );
}
