// e-colle (notes de colles du lycée) : connexion avec les identifiants, puis lecture des notes et des moyennes.
// Le mot de passe sert une fois et n'est écrit nulle part : seul le témoin de session reste, sur cet appareil.
// Deux chemins : l'accès prévu pour les applis (/app_mobile) ; s'il est désactivé par le lycée, les pages du site.
import { checkShared, conf, viaRelay } from './pronote.js';
import { PronoteError } from './pronoteProto.js';
import { getState, saveColles, toast } from './store.js';
import { dayKey } from './dates.js';
import { plural } from './recap.js';
import { clearEcolleConf, dueEcolle, ecolleConf, ecolleNote, fromApp, fromResults, mergeColles, pastDate, setEcolleConf } from './ecolleMap.js';

export const ECOLLE_URL = 'https://joffre.alwaysdata.net';
const MSG = {
  identifiants: 'Identifiant ou mot de passe refusé par e-colle. Vérifie-les : ce ne sont pas ceux de Pronote.',
  session: 'Ta connexion à e-colle a expiré. Entre à nouveau tes identifiants.',
  eleve: 'Ce compte e-colle n’est pas un compte élève.',
  maj: 'Le relais doit être mis à jour pour parler à e-colle.',
  indispo: 'e-colle ne répond pas. Réessaie plus tard.',
  relais0: 'Il faut d’abord un relais.',
  format: 'e-colle a répondu quelque chose d’inattendu. Préviens-moi depuis Réglages → Donner mon avis.',
};
const fail = (code, more) => new PronoteError(code, MSG[code] + (more ? ` (étape : ${more})` : ''));

const subs = new Set();
let busy = false;
export const isBusy = () => busy;
export const watch = (f) => { subs.add(f); return () => subs.delete(f); };
const tell = () => subs.forEach((f) => f());
const put = (patch) => { setEcolleConf(patch); tell(); };

async function talk(path, { corps, temoins = [] } = {}) {
  const { relay } = conf();
  if (!relay) throw fail('relais0');
  checkShared(relay);
  try {
    return await viaRelay(relay, { url: ECOLLE_URL + path, temoins, ...(corps ? { corps: new URLSearchParams(corps).toString() } : {}) });
  } catch (e) { throw e.code === 'hote' ? fail('maj') : e.code === 'indispo' ? fail('indispo') : e; }
}
/** Version du relais : 1 ne connaît que Pronote. */
export async function relayReady() { const { relay } = conf(); return !!relay && ((await viaRelay(relay, { test: 1 })).v || 1) >= 2; }

const json = (r, at) => { try { return JSON.parse(r.texte); } catch { throw fail('format', at); } };
const page = (html) => new DOMParser().parseFromString(String(html), 'text/html');
async function signIn(username, password) {
  const r = await talk('/app_mobile/connect', { corps: { username, password } });
  const session = (x) => (x.temoins || []).filter((t) => t.startsWith('sessionid='));
  if (r.statut === 200) {
    if (/^\s*invalide\s*$/.test(r.texte)) throw fail('identifiants');
    const me = json(r, 'connexion');
    if (!me.student_id) throw fail('eleve');
    if (!session(r).length) throw fail('format', 'session');
    return { user: username, name: me.name, className: me.classe_name, temoins: session(r) };
  }
  if (r.statut >= 500) throw fail('indispo');
  if (r.statut !== 404) throw fail('format', `connexion ${r.statut}`);
  // accès « applis » désactivé : on se connecte comme sur le site
  const home = await talk('/eleve/'), key = page(home.texte).querySelector('input[name=csrfmiddlewaretoken]')?.value;
  if (home.statut !== 200 || !key) throw fail(home.statut >= 500 ? 'indispo' : 'format', `page de connexion ${home.statut}`);
  const p = await talk('/eleve/', { corps: { csrfmiddlewaretoken: key, username, password }, temoins: home.temoins });
  if (p.statut === 200) throw fail('identifiants');
  if (p.statut !== 302 || !session(p).length) throw fail(p.statut >= 500 ? 'indispo' : 'format', `site ${p.statut}`);
  return { user: username, name: '', className: '', temoins: session(p) };
}

const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
/** Tableau d'une page d'e-colle → lignes { titre de colonne sans accent: cellule }. On le reconnaît à ses titres, où qu'il soit. */
function rows(html, need, at) {
  const doc = page(html);
  if (doc.querySelector('input[name=password]')) throw fail('session');
  const titles = (r) => [...r.cells].map((c) => plain(c.textContent));
  const head = [...doc.querySelectorAll('tr')].find((r) => { const n = titles(r); return need.every((x) => n.includes(x)); });
  if (!head) throw fail('format', at);
  const names = titles(head);
  return [...head.closest('table').rows].filter((r) => r !== head && r.cells.length === names.length).map((r) => Object.fromEntries(names.map((n, i) => {
    const cell = r.cells[i], pop = cell.querySelector('.popup');
    const read = (el) => { el.querySelectorAll('br').forEach((b) => b.replaceWith('\n')); return el.textContent.trim(); };
    const more = pop ? read(pop) : '';
    pop?.remove();
    return [n, { t: read(cell), more }];
  })));
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** Une page d'e-colle. Le serveur est parfois lent à se réveiller : un second essai avant d'abandonner. */
async function get(path, temoins, at) {
  let r;
  for (let i = 0; i < 2; i++) {
    try { r = await talk(path, { temoins }); if (r.statut < 500) break; } catch (e) { if (e.code !== 'indispo' || i) throw e.code === 'indispo' ? fail('indispo', at) : e; }
    if (!i) await pause(1200);
  }
  if (r.statut === 403 || r.statut === 302) throw fail('session');
  if (r.statut !== 200) throw fail(r.statut >= 500 ? 'indispo' : 'format', `${at} ${r.statut}`);
  return r;
}
/** Essaie l'accès « applis », puis la page du site : l'un marche parfois quand l'autre est désactivé ou plante. */
async function either(app, site) {
  try { return await app(); } catch (e) {
    if (!(e instanceof PronoteError) || !['indispo', 'format', 'session'].includes(e.code)) throw e;
    return site();
  }
}
async function read({ temoins }) {
  const today = dayKey();
  const colles = await either(
    async () => fromApp(json(await get('/app_mobile/grades', temoins, 'notes'), 'notes')),
    async () => rows((await get('/eleve/action/note', temoins, 'page des notes')).texte, ['date', 'note'], 'page des notes').map((x) => ({
      subject: x.matiere?.t || '', date: pastDate(x.date?.t, today), who: (x.colleur?.t || '').slice(0, 60).replace(/^None NONE$/i, ''), title: (x.programme?.t || '').slice(0, 120), ...ecolleNote(x.note?.t), comment: (x.commentaire?.more || '').slice(0, 2000),
    })));
  let res = null; // les moyennes sont un plus : sans elles, les notes arrivent quand même
  try {
    res = await either(
      async () => fromResults(json(await get('/app_mobile/results', temoins, 'bilan'), 'bilan').global),
      async () => fromResults(rows((await get('/eleve/action/bilan', temoins, 'page du bilan')).texte, ['moyenne', 'rang'], 'page du bilan').map((x) => ({ matiere__nom: x.matiere?.t, rang: x.rang?.t, note__avg: x.moyenne?.t, noteclasse__avg: x['moyenne de classe']?.t, note__min: x.min?.t, note__max: x.max?.t, note__count: x['nb de notes']?.t }))));
  } catch (e) { console.warn('e-colle, bilan', e); }
  return { colles, res };
}
async function pull(acc) {
  const got = await read(acc), r = mergeColles(getState().kv.colles || [], got.colles);
  if (r) saveColles(r.list);
  put({ ...(got.res ? { res: got.res } : {}), lastOk: Date.now(), lastTry: Date.now(), fails: 0, error: null, errorCode: null });
  return { added: r?.added || 0, total: got.colles.filter((c) => !c.abs && (c.v != null || c.comment)).length };
}
async function alone(job) {
  if (busy) return null;
  busy = true; tell();
  try { return await job(); } catch (e) {
    if (e instanceof PronoteError) throw e;
    console.error(e);
    throw new PronoteError('bug', `Erreur inattendue : ${e.message}`);
  } finally { busy = false; tell(); }
}
export const connectEcolle = (username, password) => alone(async () => {
  const acc = await signIn(username.trim(), password);
  const was = ecolleConf().acc;
  put({ acc, ...(was && was.user !== acc.user ? { res: [] } : {}), error: null, errorCode: null });
  try { return await pull(acc); } catch (e) { put({ lastTry: Date.now(), fails: 1, error: e.message, errorCode: e.code }); throw e; } // relié, mais rien de lu : l'écran le dit
});
/** manual : lancé par un appui (dit aussi quand rien n'a changé). Une erreur s'affiche dans l'écran e-colle. */
export async function syncEcolle({ manual = false } = {}) {
  const c = ecolleConf();
  if (!c.acc) return null;
  put({ lastTry: Date.now() });
  try {
    const r = await alone(() => pull(c.acc));
    if (r?.added) toast({ icon: '🎤', title: `${plural(r.added, 'nouvelle colle', 'nouvelles colles')} sur e-colle`, text: 'À retrouver dans Colle → Suivi.', duration: 5000 });
    else if (r && manual) toast({ icon: '✅', title: 'e-colle est à jour', duration: 2400 });
    return r;
  } catch (e) {
    put({ fails: (c.fails || 0) + 1, error: e.message, errorCode: e.code });
    return null;
  }
}
/** Le témoin et les moyennes sont effacés d'ici ; les colles déjà reçues restent dans le suivi. */
export function disconnectEcolle() { clearEcolleConf(); tell(); }
export function startEcolle() {
  const go = () => { if (document.visibilityState === 'visible' && navigator.onLine !== false && dueEcolle(ecolleConf())) syncEcolle(); };
  setTimeout(go, 6000);
  document.addEventListener('visibilitychange', go);
}
