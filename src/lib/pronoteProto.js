// Dialogue avec un serveur Pronote (espace élève), comme le fait son appli mobile.
// Tout est chiffré et déchiffré ici, sur l'appareil ; `send` transmet (voir relais/pronote-worker.js).
// Aucun accès officiel n'existe : si Pronote change sa façon de parler, c'est ce fichier qu'il faut revoir.

const te = new TextEncoder(), td = new TextDecoder();
const NONE = new Uint8Array(0);
export const toHex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
export const fromHex = (h) => {
  const s = String(h || '');
  if (s.length % 2 || /[^0-9a-f]/i.test(s)) throw new Error('hexadécimal attendu');
  return Uint8Array.from({ length: s.length / 2 }, (_, i) => parseInt(s.substr(i * 2, 2), 16));
};
const b64 = (b) => btoa(String.fromCharCode(...b));

export class PronoteError extends Error {
  constructor(code, message, more) { super(message); this.name = 'PronoteError'; this.code = code; Object.assign(this, more); }
}
const MSG = {
  pin: 'Ce code à 4 chiffres ne correspond pas au QR code. Vérifie-le, ou affiche un nouveau QR code.',
  refus: 'Pronote n’a pas accepté cette connexion. Affiche un nouveau QR code sur Pronote et scanne-le tout de suite : il ne sert qu’une fois et ne dure que 10 minutes.',
  ip: 'Pronote a bloqué ton relais pour un moment (trop d’essais, ou serveur refusé). Attends quelques heures avant de réessayer.',
  indispo: 'Pronote est indisponible pour l’instant. Réessaie plus tard.',
  expire: 'La session Pronote a expiré. Relance la synchronisation.',
  acces: 'Pronote refuse l’accès à cette partie de ton compte.',
  secu: 'Pronote te demande d’abord de régler la sécurité de ton compte (mot de passe ou double authentification). Fais-le sur le site de Pronote, puis affiche un nouveau QR code.',
  pin2: 'Ton compte est protégé par un code PIN Pronote.',
  pin2faux: 'Ce n’est pas le bon code PIN Pronote.',
  format: 'Pronote a répondu quelque chose d’inattendu : il a peut-être changé de version. Préviens-moi depuis Réglages → Donner mon avis.',
};
export const fail = (code, more) => new PronoteError(code, MSG[code] || code, more);

// ------------------------------------------------------------ chiffrement
/** MD5 (le navigateur ne le fournit pas ; Pronote s'en sert pour fabriquer ses clés AES). */
const MD5_K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) | 0);
const MD5_R = [[7, 12, 17, 22], [5, 9, 14, 20], [4, 11, 16, 23], [6, 10, 15, 21]];
export function md5(bytes) {
  const n = bytes.length, buf = new Uint8Array(((n + 72) >> 6) << 6);
  buf.set(bytes); buf[n] = 0x80;
  const v = new DataView(buf.buffer);
  v.setUint32(buf.length - 8, (n << 3) >>> 0, true); v.setUint32(buf.length - 4, Math.floor(n / 2 ** 29), true);
  const h = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476];
  for (let o = 0; o < buf.length; o += 64) {
    let [a, b, c, d] = h;
    for (let i = 0; i < 64; i++) {
      const q = i >> 4;
      const f = q === 0 ? (b & c) | (~b & d) : q === 1 ? (d & b) | (~d & c) : q === 2 ? b ^ c ^ d : c ^ (b | ~d);
      const g = q === 0 ? i : q === 1 ? (5 * i + 1) % 16 : q === 2 ? (3 * i + 5) % 16 : (7 * i) % 16;
      const x = (a + f + MD5_K[i] + v.getInt32(o + g * 4, true)) | 0, r = MD5_R[q][i % 4];
      a = d; d = c; c = b; b = (b + ((x << r) | (x >>> (32 - r)))) | 0;
    }
    h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
  }
  const out = new DataView(new ArrayBuffer(16));
  h.forEach((x, i) => out.setInt32(i * 4, x, true));
  return new Uint8Array(out.buffer);
}
async function aes(mode, data, key, iv) {
  const k = await crypto.subtle.importKey('raw', md5(key), 'AES-CBC', false, [mode]);
  return new Uint8Array(await crypto.subtle[mode]({ name: 'AES-CBC', iv: iv.length ? md5(iv) : new Uint8Array(16) }, k, data));
}
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const deflate = (b) => pipe(b, new CompressionStream('deflate-raw'));
const inflate = (b) => pipe(b, new DecompressionStream('deflate-raw'));

/** RSA PKCS#1 v1.5 (serveurs qui publient leur propre clé). */
function rsa(bytes, modHex, expHex) {
  const mod = BigInt(`0x${modHex}`), size = Math.ceil(mod.toString(2).length / 8);
  const pad = crypto.getRandomValues(new Uint8Array(size - 3 - bytes.length)).map((x) => x || 1);
  let m = BigInt(`0x${toHex(Uint8Array.from([0, 2, ...pad, 0, ...bytes]))}`), e = BigInt(`0x${expHex}`), r = 1n;
  for (; e; e >>= 1n) { if (e & 1n) r = (r * m) % mod; m = (m * m) % mod; }
  return fromHex(r.toString(16).padStart(size * 2, '0'));
}
// clé publique commune à tous les serveurs qui n'en annoncent pas
const RSA_N = 'B99B77A3D72D3A29B4271FC7B7300E2F791EB8948174BE7B8024667E915446D4EEA0C2424B8D1EBF7E2DDFF94691C6E994E839225C627D140A8F1146D1B0B5F18A09BBD3D8F421CA1E3E4796B301EEBCCF80D81A32A1580121B8294433C38377083C5517D5921E8A078CDC019B15775292EFDA2C30251B1CCABE812386C893E5';

// ------------------------------------------------------------ lecture des réponses
const gte = (v, w) => { for (let i = 0; i < 3; i++) if (v[i] !== w[i]) return v[i] > w[i]; return true; };
function names(v) {
  if (gte(v, [2025, 1, 3])) return { data: 'data', order: 'no', secure: 'dataSec', id: 'id', sign: 'Signature' };
  const old = { order: 'numeroOrdre', secure: 'donneesSec', id: 'nom' };
  return gte(v, [2024, 3, 9]) ? { ...old, data: 'data', sign: 'Signature' } : { ...old, data: 'donnees', sign: '_Signature_' };
}
/** « [1,3..5] » → [1, 3, 4, 5] */
export function domain(t) {
  const m = String(t ?? '').trim().match(/^\[(.*)\]$/);
  return m && m[1] ? m[1].split(',').flatMap((p) => { const [a, b = a] = p.split('..').map(Number); return Array.from({ length: Math.min(400, b - a + 1) }, (_, i) => a + i); }) : [];
}
/** « 05/01/2027 08:00:00 » → { d: '2027-01-05', t: '08:00' } */
export function dateOf(v) {
  const m = String(v?.V ?? v ?? '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2})[:h](\d{1,2}))?/);
  if (!m) return null;
  const p = (x) => String(x).padStart(2, '0');
  return { d: `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${p(m[2])}-${p(m[1])}`, t: m[4] ? `${p(m[4])}:${p(m[5])}` : null };
}
/** Une note : un nombre, ou null (« 13,5 » ; « |1 » absent, « |3 » non noté… ; « |6 », « |7 » : zéro compté). */
export function noteOf(v) {
  const t = String(v?.V ?? v ?? ''), kind = Number(t.split('|')[1] || 0);
  if (kind === 6 || kind === 7) return 0;
  const n = kind ? NaN : parseFloat(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const list = (x) => (Array.isArray(x) ? x : Array.isArray(x?.V) ? x.V : []);
const utcDay = (d) => Date.parse(`${d}T00:00:00Z`) / 864e5;

function serverError(text) {
  if (/Votre adresse IP/.test(text)) return fail('ip');
  if (/La page a expir/.test(text)) return fail('expire');
  if (/s refus/.test(text)) return fail('acces');
  if (/Vous avez d/.test(text)) return fail('ip');
  if (/momentan|pas disponible|La page dem|Impossible d'a/.test(text)) return fail('indispo');
  return null;
}

// ------------------------------------------------------------ session
export class Session {
  /** @param base adresse du Pronote, sans « /mobile.eleve.html » ; send({ url, corps }) → { statut, texte } */
  constructor(base, send) { this.base = base; this.send = send; this.key = NONE; this.iv = crypto.getRandomValues(new Uint8Array(16)); this.order = 0; }

  async open(nav = null) {
    const { texte } = await this.send({ url: `${this.base}/mobile.eleve.html?fd=1&bydlg=A6ABB224-12DD-4E31-AD3E-8A39A1C2C335&login=true` });
    const page = String(texte || '').replace(/[ \n\r]/g, ''), v = String(texte || '').match(/>\s*PRONOTE (\d+)\.(\d+)\.(\d+)/);
    const start = page.match(/Start\((\{.*?\})\)/)?.[1];
    if (!start) throw serverError(String(texte)) || fail('indispo');
    const get = (k) => { const m = start.match(new RegExp(`[{,]['"]?${k}['"]?:(?:'([^']*)'|"([^"]*)"|([^,}]*))`)); return m ? m[1] ?? m[2] ?? m[3] : undefined; };
    const yes = (k) => !['', '0', 'false', undefined].includes(get(k));
    this.version = v ? v.slice(1).map(Number) : [2026, 0, 0]; // version absente de la page : on suppose une version récente
    this.sid = parseInt(get('h'), 10);
    if (!Number.isInteger(this.sid)) throw fail('format');
    const recent = gte(this.version, [2025, 1, 3]);
    this.crypt = recent ? yes('CrA') : !yes('sCrA');
    this.zip = recent ? yes('CoA') : !yes('sCoA');
    const own = get('MR') && get('ER');
    const uuid = own ? rsa(this.iv, get('MR'), get('ER')) : yes('http') ? rsa(this.iv, RSA_N, '10001') : this.iv;
    const data = { identifiantNav: nav, Uuid: b64(uuid) };
    const r = await this.call('FonctionParametres', recent ? { data } : { data, donnees: data });
    const p = r.data || r.donnees, g = p?.General;
    if (!g) throw fail('format');
    if (g.versionPN) this.version = String(g.versionPN).split('.').map(Number);
    this.nav = p.identifiantNav ?? nav;
    this.monday = dateOf(g.PremierLundi)?.d;
    this.last = dateOf(g.DerniereDate)?.d;
    this.ends = list(g.ListeHeuresFin).map((x) => { const m = String(x.L).match(/(\d+)h(\d+)/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null; });
    this.perDay = g.PlacesParJour;
    this.periods = list(g.ListePeriodes).map((x) => ({ N: x.N, G: x.G, L: x.L, from: dateOf(x.dateDebut)?.d, to: dateOf(x.dateFin)?.d }));
  }

  async call(name, data) {
    this.at = name;
    const k = names(this.version), n = ++this.order, iv = n === 1 ? NONE : this.iv;
    const no = toHex(await aes('encrypt', te.encode(String(n)), this.key, iv));
    let body = data;
    if (this.zip || this.crypt) {
      let b = te.encode(JSON.stringify(data));
      if (this.zip) b = await deflate(te.encode(toHex(b)));
      if (this.crypt) b = await aes('encrypt', b, this.key, iv);
      body = toHex(b).toUpperCase();
    }
    const { texte } = await this.send({ url: `${this.base}/appelfonction/6/${this.sid}/${no}`, corps: JSON.stringify({ session: this.sid, [k.order]: no, [k.id]: name, [k.secure]: body }) });
    this.order++;
    let r;
    try {
      r = JSON.parse(texte);
      if (!r.Erreur) {
        r = r[k.secure];
        if (typeof r === 'string') {
          let b = this.crypt || this.zip ? fromHex(r) : te.encode(r);
          if (this.crypt) b = await aes('decrypt', b, this.key, this.iv);
          if (this.zip) b = await inflate(b);
          r = JSON.parse(td.decode(b));
        }
      }
    } catch { throw serverError(String(texte)) || fail('format'); }
    const err = r?.Erreur ? r.Erreur.Titre || r.Erreur.Message : r?.[k.sign]?.Erreur !== undefined ? r[k.sign].MessageErreur || 'erreur' : null;
    if (err) throw serverError(err) || new PronoteError('pronote', `Pronote a répondu : ${String(err).slice(0, 160)}`);
    return r || {};
  }
  async ask(name, data, tab) {
    const k = names(this.version);
    return (await this.call(name, { ...(tab ? { [k.sign]: { onglet: tab } } : {}), ...(data ? { [k.data]: data } : {}) }))[k.data] || {};
  }

  /** Connexion avec un jeton (celui du QR code la première fois, puis celui rendu par la connexion d'avant). */
  async login({ user, token, uuid, qr = false }) {
    const id = await this.ask('Identification', {
      genreConnexion: 0, genreEspace: 6, identifiant: user, pourENT: false, enConnexionAuto: false, demandeConnexionAuto: false,
      enConnexionAppliMobile: !qr, demandeConnexionAppliMobile: qr, demandeConnexionAppliMobileJeton: qr,
      uuidAppliMobile: uuid, loginTokenSAV: '', ...(gte(this.version, [2026, 0, 0]) ? {} : { informationsAppareil: { modele: 'iPhone18,3', platforme: 'iOS' } }),
    });
    if (id.modeCompLog) user = user.toLowerCase();
    if (id.modeCompMdp) token = token.toLowerCase();
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode((id.alea ?? '') + token)));
    const key = te.encode(user + toHex(sum).toUpperCase());
    if (!id.challenge) throw fail('format');
    // Jusqu'à 2026.2.4, le défi arrive chiffré, avec une lettre au hasard après chaque vraie lettre.
    // Depuis 2026.2.5, il arrive en clair : on le chiffre tel quel. On reconnaît le cas en essayant de le lire.
    let clear = id.challenge;
    try {
      const t = new TextDecoder('utf-8', { fatal: true }).decode(await aes('decrypt', fromHex(id.challenge), key, this.iv));
      if (t.length > 1 && [...t].every((x) => x >= ' ')) clear = [...Array(Math.ceil(t.length / 2))].map((_, i) => t[i * 2]).join('');
    } catch { /* défi en clair, ou mauvais jeton : le serveur tranche */ }
    const challenge = toHex(await aes('encrypt', te.encode(clear), key, this.iv));
    const a = await this.ask('Authentification', { connexion: 0, challenge, espace: 6 });
    if (a.Acces) throw a.Acces === 9 && a.AccesMessage?.message ? new PronoteError('pronote', `Pronote a répondu : ${String(a.AccesMessage.message).slice(0, 200)}`) : fail(a.Acces === 1 ? 'refus' : 'acces');
    if (!a.cle) throw fail('refus');
    try { this.key = Uint8Array.from(td.decode(await aes('decrypt', fromHex(a.cle), key, this.iv)).split(',').map(Number)); } catch { throw fail('refus'); }
    return { user: id.login ?? user, token: a.jetonConnexionAppliMobile, secu: a.actionsDoubleAuth ? domain(a.actionsDoubleAuth.V) : null };
  }

  /** Double authentification : code PIN du compte (s'il y en a un), puis cet appareil est déclaré sous son vrai nom. */
  async trust(device, pin) {
    const enc = async (t) => toHex(await aes('encrypt', te.encode(t), this.key, this.iv));
    if (pin && !(await this.ask('SecurisationCompteDoubleAuth', { action: 0, codePin: await enc(pin) })).result) throw fail('pin2faux');
    const r = await this.ask('SecurisationCompteDoubleAuth', { action: 3, ...(pin ? { codePin: await enc(pin) } : {}), avecIdentification: true, strIdentification: device });
    return r.jetonConnexionAppliMobile || null;
  }

  async profile() {
    const r = (await this.ask('ParametresUtilisateur')).ressource;
    if (!r) throw fail('format');
    this.me = { G: r.G, L: r.L, N: r.N };
    const tab = list(r.listeOngletsPourPeriodes).find((x) => x.G === 198);
    const find = (n) => this.periods.find((p) => p.N === n);
    this.gradePeriods = tab ? list(tab.listePeriodes).map((x) => find(x.N)).filter(Boolean) : [];
    this.gradeDefault = tab?.periodeParDefaut ? find(tab.periodeParDefaut.V.N) : null;
    return { name: r.L, className: r.classeDEleve?.L || '' };
  }

  /** Cours de la semaine de ce lundi (AAAA-MM-JJ). */
  async week(monday) {
    const n = 1 + Math.floor((utcDay(monday) - utcDay(this.monday)) / 7);
    const r = await this.ask('PageEmploiDuTemps', {
      estEDTAnnuel: false, estEDTPermanence: false, avecAbsencesEleve: false, avecRessourcesLibrePiedHoraire: false, avecAbsencesRessource: true,
      avecInfosPrefsGrille: true, avecConseilDeClasse: true, avecCoursSortiePeda: true, avecDisponibilites: true, avecRetenuesEleve: true,
      edt: { G: 16, L: 'Emploi du temps' }, ressource: this.me, Ressource: this.me, numeroSemaine: n, NumeroSemaine: n,
    }, 16);
    return list(r.ListeCours).flatMap((c) => {
      const at = dateOf(c.DateDuCours);
      if (!at?.t || c.estRetenue !== undefined) return [];
      const of = (g) => list(c.ListeContenus).filter((x) => x.G === g).map((x) => x.L).filter(Boolean);
      const end = dateOf(c.DateDuCoursFin)?.t || this.ends[(c.place % this.perDay) + c.duree - 1];
      if (!end || end <= at.t) return [];
      return [{ date: at.d, start: at.t, end, subject: of(16)[0] || (c.estSortiePedagogique ? c.motif || 'Sortie' : ''), who: of(3).join(', '), room: of(17).join(', '), group: of(2).join(', '), cancelled: !!c.estAnnule, status: c.Statut || '', test: !!c.cahierDeTextes?.V?.estDevoir }];
    });
  }

  /** Notes d'une période. */
  async grades(period) {
    const r = await this.ask('DernieresNotes', { Periode: { N: period.N, G: period.G, L: period.L } }, 198);
    return list(r.listeDevoirs).map((x) => ({
      subject: x.service?.V?.L || '', date: dateOf(x.date)?.d, value: noteOf(x.note), outOf: noteOf(x.bareme) || 20,
      coef: typeof x.coefficient === 'number' ? x.coefficient : noteOf(x.coefficient) ?? 1, avg: x.moyenne ? noteOf(x.moyenne) : null,
      title: String(x.commentaire || '').trim(), bonus: !!x.estBonus,
    }));
  }
}

/** Contenu d'un QR code Pronote, ou null. */
export function parsePronoteQr(text) {
  let o;
  try { o = JSON.parse(text); } catch { return null; }
  if (!o || ![o.url, o.login, o.jeton].every((x) => typeof x === 'string' && x)) return null;
  const m = o.url.match(/^(https:\/\/[^/?#]+(?:\/[^?#]*)?)\/(?:mobile\.)?([a-z]+)\.html/i);
  return m ? { base: m[1], space: m[2].toLowerCase(), login: o.login, jeton: o.jeton } : null;
}
/** Le QR code est chiffré avec le code à 4 chiffres choisi sur Pronote. */
export async function openQr(qr, pin) {
  try {
    const read = async (h) => new TextDecoder('utf-8', { fatal: true }).decode(await aes('decrypt', fromHex(h), te.encode(pin), NONE));
    return { user: await read(qr.login), token: await read(qr.jeton) };
  } catch { throw fail('pin'); }
}

/**
 * Ouvre une session. auth : { base, user, token, uuid, nav, qr }.
 * `keep({ user, token, nav })` est appelé dès que Pronote donne un nouveau jeton : l'ancien ne sert plus.
 * Lève « pin2 » (avec resume(pin)) si le compte demande en plus son code PIN.
 */
export async function connect(auth, send, keep) {
  let s;
  /** Une erreur dit à quelle étape elle est arrivée (rien de secret : le nom de la demande et la version du serveur). */
  const steps = async (job) => {
    try { return await job(); } catch (e) {
      if (e instanceof PronoteError && !e.at && s) e.at = `${s.at || 'ouverture'}${s.version ? `, version ${s.version.join('.')}` : ''}`;
      throw e;
    }
  };
  const enter = async (who, nav) => { s = new Session(auth.base, send); await s.open(nav); return s.login(who); };
  return steps(async () => {
    let r = await enter(auth, auth.nav);
    // Le QR code ne sert qu'une fois : on revient aussitôt avec le jeton obtenu, comme aux prochaines mises à jour.
    // La double authentification n'est parfois demandée qu'à ce moment, tant qu'on est là pour y répondre.
    if (auth.qr) { if (!r.token) throw fail('refus'); r = await enter({ user: r.user, token: r.token, uuid: auth.uuid }, s.nav); }
    const done = async (token) => {
      if (!token) throw fail('refus');
      await keep({ user: r.user, token, nav: s.nav });
      return s;
    };
    if (!r.secu) return done(r.token);
    if (r.secu.some((x) => x <= 2 || x === 4)) throw fail('secu');
    const trust = async (pin) => done((await s.trust(auth.device || 'Epsilon', pin)) || r.token);
    if (r.secu.includes(3)) throw fail('pin2', { resume: (pin) => steps(() => trust(pin)) });
    return trust(null);
  });
}
