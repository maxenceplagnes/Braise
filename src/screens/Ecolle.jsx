// e-colle : relier son compte, voir ses moyennes, garder ses notes de colles à jour.
import { useEffect, useState } from 'preact/hooks';
import relaySource from '../../relais/pronote-worker.js?raw';
import { Back, Icon, Glyph } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { EcolleTable } from '../components/EcolleTable.jsx';
import { Offer } from './Pronote.jsx';
import { copyText } from '../lib/gemini.js';
import { conf, relayCode, setConf } from '../lib/pronote.js';
import { classRelay } from '../lib/pronoteMap.js';
import { ecolleConf } from '../lib/ecolleMap.js';
import { connectEcolle, disconnectEcolle, ECOLLE_URL, isBusy, relayReady, syncEcolle, watch } from '../lib/ecolle.js';
import { plural } from '../lib/recap.js';
import { loadClassroom, toast, useStore } from '../lib/store.js';

const when = (t) => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export function Ecolle() {
  const s = useStore();
  const [, force] = useState(0);
  const [ready, setReady] = useState(null); // null : on vérifie ; false : relais trop ancien
  const { relay } = conf(), c = ecolleConf(), offer = classRelay(s.classroom);
  const check = async () => { try { setReady(await relayReady()); } catch { setReady(true); } }; // en panne : l'erreur viendra à la connexion
  useEffect(() => { loadClassroom(); return watch(() => force((n) => n + 1)); }, []);
  useEffect(() => { if (relay) check(); }, [relay?.url, relay?.key]);
  const again = ['session', 'identifiants', 'eleve'].includes(c.errorCode);
  return (
    <div class="stack pronote">
      <div class="page-head"><div><Back href="#/settings">Réglages</Back><div class="eyebrow">Bêta</div><h1>e-colle</h1></div></div>
      {!relay ? (offer ? <Offer ecolle o={offer} onOk={() => { setConf({ relay: { url: offer.url, key: offer.key, by: offer.by, shared: true } }); force((n) => n + 1); }} /> : <NoRelay />)
        : ready === false || c.errorCode === 'maj' ? <Update relay={relay} onDone={async () => { let ok = false; try { ok = await relayReady(); } catch { /* relais en panne */ } if (ok) { setReady(true); if (c.acc) syncEcolle({ manual: true }); } return ok; }} />
          : ready === null && !c.acc ? <div class="card small muted" role="status">Vérification du relais…</div>
          : c.acc && !again ? <Connected c={c} /> : <Login c={c} relay={relay} onOld={() => setReady(false)} />}
      <details class="card small pn-priv" open={window.innerWidth >= 1150}>
        <summary><b>Ce qu’il faut savoir</b></summary>
        <ul>
          <li>Ton mot de passe sert une seule fois, pour ouvrir la connexion. Epsilon ne l’enregistre nulle part.</li>
          <li>La connexion, tes moyennes et ton rang restent sur cet appareil. Tes notes de colles rejoignent ton suivi, comme celles que tu saisis toi-même. Rien n’est montré à la classe.</li>
          <li>Epsilon lit tes notes, il ne modifie rien sur e-colle.</li>
        </ul>
      </details>
    </div>
  );
}

function NoRelay() {
  return (
    <div class="card">
      <b>Il te faut d’abord un relais</b>
      <p class="small muted" style={{ margin: '6px 0 12px' }}>C’est le même que pour Pronote : une seule personne l’installe, puis le partage avec la classe.</p>
      <a class="btn primary" style={{ width: '100%' }} href="#/pronote">Installer ou ajouter un relais</a>
    </div>
  );
}

/** Le relais installé avant l'arrivée d'e-colle ne connaît que Pronote : même clé, même adresse, code plus récent. */
function Update({ relay, onDone }) {
  const [code, setCode] = useState('');
  const [state, setState] = useState(null);
  const mine = !relay.shared && !relay.by;
  useEffect(() => { if (mine) relayCode(relaySource, true).then(setCode); }, [mine]);
  const copy = async () => { const ok = await copyText(code); toast(ok ? { icon: '📋', title: 'Nouveau code copié', duration: 2200 } : { icon: '⚠️', title: 'Copie impossible' }); };
  const test = async () => { setState('test'); setState((await onDone()) ? null : mine ? 'Le relais utilise encore l’ancien code. Vérifie que tu as tout remplacé, puis cliqué sur « Deploy ».' : 'Le relais n’est pas encore à jour.'); };
  return (
    <div class="card">
      <b>Le relais doit être mis à jour</b>
      {mine ? (
        <>
          <p class="small muted" style={{ margin: '6px 0 0' }}>Il ne connaît que Pronote pour l’instant. Son adresse ne change pas, et ta connexion Pronote continue de marcher. Plus simple sur un ordinateur.</p>
          <ol class="dl-steps">
            <li>Copie le nouveau code :<button class="btn primary small pn-copy" disabled={!code} onClick={copy}><Icon name="copy" size={16} /> Copier le nouveau code</button></li>
            <li>Sur <a href="https://dash.cloudflare.com" target="_blank" rel="noopener noreferrer">dash.cloudflare.com</a>, ouvre <b>Workers &amp; Pages</b>, puis ton relais, puis <b>Edit code</b>.</li>
            <li>Efface tout, colle le nouveau code, puis clique sur <b>Deploy</b>.</li>
          </ol>
        </>
      ) : <p class="small muted" style={{ margin: '6px 0 0' }}>Demande à {relay.by || 'la personne qui l’a installé'} d’ouvrir Réglages → e-colle : la marche à suivre y est.</p>}
      {state && state !== 'test' && <p class="small pn-err" role="alert">{state}</p>}
      <button class="btn outline" style={{ width: '100%', marginTop: 12 }} disabled={state === 'test'} onClick={test}>{state === 'test' ? 'Vérification…' : 'C’est fait, vérifier'}</button>
    </div>
  );
}

function Login({ c, relay, onOld }) {
  const [user, setUser] = useState(c.acc?.user || '');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState(c.error || null);
  const busy = isBusy();
  const go = async (e) => {
    e.preventDefault();
    if (busy || !user.trim() || !pass) return;
    setErr(null);
    try {
      const r = await connectEcolle(user, pass);
      if (r) toast({ icon: '🎤', title: 'e-colle est relié', text: r.total ? `${plural(r.total, 'colle trouvée', 'colles trouvées')}.` : 'Aucune note de colle pour l’instant.', duration: 4000 });
    } catch (x) { if (x.code === 'maj') onOld(); setErr(x.message); }
    setPass('');
  };
  return (
    <form class="card" onSubmit={go}>
      <b>Tes identifiants e-colle</b>
      <p class="small muted" style={{ margin: '6px 0 10px' }}>Les mêmes que sur <a href={`${ECOLLE_URL}/eleve/`} target="_blank" rel="noopener noreferrer">le site e-colle</a> du lycée. Tes notes de colles arriveront ensuite toutes seules.</p>
      <label class="field"><span>Identifiant</span><input name="username" value={user} onInput={(e) => setUser(e.target.value)} autoComplete="username" autoCapitalize="none" spellcheck={false} disabled={busy} /></label>
      <label class="field"><span>Mot de passe</span><input name="password" type="password" value={pass} onInput={(e) => setPass(e.target.value)} autoComplete="current-password" disabled={busy} /></label>
      {relay.by && <p class="tiny faint">Ton mot de passe passe une fois par le relais installé par {relay.by}. Continue seulement si tu lui fais confiance.</p>}
      {err && <p class="small pn-err" role="alert">{err}</p>}
      <button class="btn primary big" style={{ width: '100%', marginTop: 12 }} disabled={busy || !user.trim() || !pass}>{busy ? 'Connexion…' : 'Se connecter'}</button>
    </form>
  );
}

function Connected({ c }) {
  const [bye, setBye] = useState(false);
  const busy = isBusy();
  return (
    <>
      <div class="card">
        <div class="row" style={{ gap: 12 }}>
          <span class="ti-ic"><Glyph e="🎤" /></span>
          <div class="grow" style={{ minWidth: 0 }}><b>{c.acc.name || c.acc.user}</b><div class="small muted">{[c.acc.className, c.lastOk ? `mis à jour le ${when(c.lastOk)}` : 'pas encore mis à jour'].filter(Boolean).join(' · ')}</div></div>
        </div>
        {c.error && <p class="small pn-err" role="alert">{c.error}</p>}
        <button class="btn primary" style={{ width: '100%', marginTop: 12 }} disabled={busy} onClick={() => syncEcolle({ manual: true })}><Icon name="refresh" size={17} /> {busy ? 'Mise à jour…' : 'Mettre à jour maintenant'}</button>
        {['cle', 'partage'].includes(c.errorCode) && <a class="btn outline" style={{ width: '100%', marginTop: 8 }} href="#/pronote">Changer de relais</a>}
      </div>
      {c.res?.length > 0 && <div class="card"><h3>Mes moyennes de colles</h3><EcolleTable res={c.res} /></div>}
      <a class="btn outline" href="#/colles?s=suivi"><Icon name="note" size={16} /> Voir toutes mes colles</a>
      <button class="btn outline danger" disabled={busy} onClick={() => setBye(true)}>Déconnecter e-colle</button>
      {bye && (
        <Sheet onClose={() => setBye(false)}>
          <h2>Déconnecter e-colle ?</h2>
          <p class="small">La connexion et tes moyennes sont effacées de cet appareil. Les colles déjà reçues restent dans ton suivi.</p>
          <div class="stack" style={{ gap: 8 }}><button class="btn outline danger" onClick={() => { disconnectEcolle(); setBye(false); }}>Déconnecter</button><button class="btn ghost" onClick={() => setBye(false)}>Annuler</button></div>
        </Sheet>
      )}
    </>
  );
}
