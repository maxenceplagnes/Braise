// Faux serveur Pronote (espace élève) : même protocole que le vrai, écrit à part avec les outils de Node
// pour ne pas répéter les erreurs éventuelles de src/lib/pronoteProto.js.
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const md5 = (b) => crypto.createHash('md5').update(b).digest();
const enc = (d, k, iv) => { const c = crypto.createCipheriv('aes-128-cbc', md5(k), iv.length ? md5(iv) : Buffer.alloc(16)); return Buffer.concat([c.update(d), c.final()]); };
const dec = (d, k, iv) => { const c = crypto.createDecipheriv('aes-128-cbc', md5(k), iv.length ? md5(iv) : Buffer.alloc(16)); return Buffer.concat([c.update(d), c.final()]); };
const E = Buffer.alloc(0);
const dt = (V, T = 7) => ({ _T: T, V });

/** Depuis 2026 : page d'accueil en <script>, guillemets doubles ; depuis 2026.2.5 : défi envoyé en clair, sans aléa.
 *  opts : version, crypt, zip, rsa, user, secu ('pin' | 'source' | 'choix'), late (double authentification demandée seulement avec le jeton), noVersion, lessons(semaine), grades(période) */
module.exports = function fauxPronote(opts = {}) {
  const o = { host: 'demo.index-education.net', version: '2025.2.8', crypt: true, zip: true, user: 'élève.test', pin: '1234', secu: null, accountPin: '9876', lessons: () => [], grades: () => [], ...opts };
  const v = o.version.split('.').map(Number), recent = v[0] > 2025 || (v[0] === 2025 && (v[1] > 1 || (v[1] === 1 && v[2] >= 3))), mid = recent || (v[0] === 2024 && (v[1] > 3 || (v[1] === 3 && v[2] >= 9))) || v[0] === 2025;
  const y26 = v[0] >= 2026, plain = y26 && (v[0] > 2026 || v[1] > 2 || (v[1] === 2 && v[2] >= 5));
  const K = recent ? { data: 'data', order: 'no', secure: 'dataSec', id: 'id', sign: 'Signature' } : { order: 'numeroOrdre', secure: 'donneesSec', id: 'nom', data: mid ? 'data' : 'donnees', sign: mid ? 'Signature' : '_Signature_' };
  const rsa = o.rsa ? crypto.generateKeyPairSync('rsa', { modulusLength: 1024 }) : null;
  const sessions = new Map(), calls = [], devices = [];
  const tokens = new Set(['JETON-QR-1']);
  let qrToken = 'JETON-QR-1', n = 1000, trusted = !o.secu, mode = 'ok';
  const BLOCKS = 20; // demi-heures à partir de 8 h
  const ends = Array.from({ length: BLOCKS }, (_, i) => { const m = 480 + (i + 1) * 30; return { G: i, L: `${String(Math.floor(m / 60)).padStart(2, '0')}h${String(m % 60).padStart(2, '0')}` }; });
  const periods = [{ N: 'P1#x', G: 1, L: 'Semestre 1', dateDebut: dt('01/09/2026'), dateFin: dt('31/01/2027') }, { N: 'P2#x', G: 1, L: 'Semestre 2', dateDebut: dt('01/02/2027'), dateFin: dt('05/07/2027') }];

  function answer(s, name, all) {
    const d = all[K.data] || {};
    calls.push(name);
    if (name === 'FonctionParametres') {
      const raw = Buffer.from((all.data || all.donnees).Uuid, 'base64');
      s.next = { iv: rsa ? unpad(raw) : raw };
      return { [K.data]: { identifiantNav: 'NAV1', General: {
        versionPN: o.version, JourOuvre: dt('04/01/2027'), PremierLundi: dt('31/08/2026'), PremiereDate: dt('01/09/2026'), DerniereDate: dt('05/07/2027'),
        ListeHeuresFin: { V: ends }, ListePeriodes: periods, listeJoursFeries: { V: [] }, PlacesParJour: BLOCKS,
        DomainesFrequences: [null, dt('[1..20]', 8), dt('[21..44]', 8)], LibellesFrequences: ['', 'Q1', 'Q2'] } } };
    }
    if (name === 'Identification') {
      s.qr = d.demandeConnexionAppliMobileJeton; s.alea = plain ? '' : crypto.randomBytes(8).toString('hex'); s.clear = crypto.randomBytes(plain ? 16 : 12).toString('hex').toUpperCase();
      const tok = s.qr ? qrToken : s.token = [...tokens].find((t) => t.startsWith(`${d.uuidAppliMobile}|`)) || 'aucun';
      s.k = Buffer.from((plain ? o.user.toLowerCase() : o.user) + crypto.createHash('sha256').update(s.alea + tok).digest('hex').toUpperCase());
      s.uuid = d.uuidAppliMobile;
      return { [K.data]: { alea: s.alea, modeCompLog: plain ? 1 : 0, modeCompMdp: 0, challenge: plain ? s.clear : enc(Buffer.from([...s.clear].map((c) => c + 'z').join('')), s.k, s.iv).toString('hex') } };
    }
    if (name === 'Authentification') {
      let good = false;
      try { good = dec(Buffer.from(d.challenge, 'hex'), s.k, s.iv).toString() === s.clear; } catch { /* mauvais jeton */ }
      if (!good) return { [K.data]: { Acces: 1 } };
      if (s.qr) qrToken = `perime${n}`; else tokens.delete(s.token); // chaque jeton ne sert qu'une fois
      const token = `${s.uuid}|${crypto.randomBytes(6).toString('hex')}`;
      tokens.add(token);
      const key = crypto.randomBytes(16);
      s.next = { key }; s.auth = trusted;
      if (o.late && s.qr) s.auth = true;
      const more = trusted || (o.late && s.qr) ? {} : { actionsDoubleAuth: dt({ pin: '[3]', source: '[5]', choix: '[1]' }[o.secu], 8), modesPossibles: dt('[1..3]', 8), modeSecurisationParDefaut: 1, reglesSaisieMDP: { min: 8, max: 32, regles: dt('[]', 8) } };
      return { [K.data]: { cle: enc(Buffer.from([...key].join(',')), s.k, s.iv).toString('hex'), jetonConnexionAppliMobile: token, ...more } };
    }
    if (name === 'SecurisationCompteDoubleAuth') {
      const pinOk = () => { try { return dec(Buffer.from(d.codePin, 'hex'), s.key, s.iv).toString() === o.accountPin; } catch { return false; } };
      if (d.action === 0) return { [K.data]: { result: pinOk() } };
      if (d.action === 2) return { [K.data]: { dejaConnu: false } };
      if (o.secu === 'pin' && !pinOk()) throw new Error('pin');
      devices.push(d.strIdentification); trusted = true; s.auth = true;
      return { [K.data]: {} };
    }
    if (!s.auth) return { Erreur: { Titre: 'Accès refusé' } };
    if (name === 'ParametresUtilisateur') return { [K.data]: { autorisations: {}, listeOnglets: [], ressource: { G: 4, N: '46#abc', L: 'TEST Élève', classeDEleve: { L: 'MPSI' }, Etablissement: { V: { L: 'Lycée' } }, listeOngletsPourPeriodes: { V: [{ G: 198, listePeriodes: { V: periods.map(({ N, L }) => ({ N, L })) }, periodeParDefaut: { V: { N: 'P1#x' } } }] } } } };
    if (name === 'PageEmploiDuTemps') {
      if (all[K.sign]?.onglet !== 16 || d.ressource?.N !== '46#abc') return { Erreur: { Titre: 'Accès refusé' } };
      const monday = new Date(Date.UTC(2026, 7, 31) + (d.numeroSemaine - 1) * 7 * 864e5).toISOString().slice(0, 10);
      return { [K.data]: { avecCoursAnnule: true, ListeCours: o.lessons(monday).map((l) => {
        const day = new Date(Date.parse(`${monday}T00:00:00Z`) + l.day * 864e5), [h, m] = l.start.split(':').map(Number), p = (x) => String(x).padStart(2, '0');
        return { N: `c${n++}`, G: 0, place: l.day * BLOCKS + (h * 60 + m - 480) / 30, duree: l.blocks, DateDuCours: dt(`${p(day.getUTCDate())}/${p(day.getUTCMonth() + 1)}/${day.getUTCFullYear()} ${p(h)}:${p(m)}:00`), ...(l.cancelled ? { estAnnule: true } : {}), ...(l.status ? { Statut: l.status } : {}),
          ListeContenus: { V: [{ G: 16, N: '1', L: l.subject }, ...(l.who ? [{ G: 3, N: '2', L: l.who }] : []), ...(l.room ? [{ G: 17, N: '3', L: l.room }] : [])] } };
      }) } };
    }
    if (name === 'DernieresNotes') {
      return { [K.data]: { listeServices: { V: [] }, listeDevoirs: { V: o.grades(d.Periode.L).map((g) => ({
        N: `g${n++}`, G: 60, note: dt(g.note, 10), bareme: dt(String(g.outOf || 20), 10), baremeParDefaut: dt('20', 10), date: dt(g.date), service: { V: { N: 's', L: g.subject } }, coefficient: g.coef ?? 1, commentaire: g.title || '', ...(g.avg ? { moyenne: dt(g.avg, 10) } : {}), ...(g.bonus ? { estBonus: true } : {}) })) } } };
    }
    return { Erreur: { Titre: `Fonction inconnue ${name}` } };
  }
  function unpad(raw) {
    const jwk = rsa.privateKey.export({ format: 'jwk' }), big = (x) => BigInt(`0x${Buffer.from(x, 'base64url').toString('hex')}`);
    let m = BigInt(`0x${raw.toString('hex')}`), e = big(jwk.d), r = 1n; const mod = big(jwk.n);
    for (; e; e >>= 1n) { if (e & 1n) r = (r * m) % mod; m = (m * m) % mod; }
    const b = Buffer.from(r.toString(16).padStart(256, '0'), 'hex');
    if (b[0] !== 0 || b[1] !== 2) throw new Error('RSA');
    return b.subarray(b.indexOf(0, 2) + 1);
  }

  /** Reçoit une requête HTTP { url, method, body, headers } et rend { status, text }. */
  function handle({ url, method = 'GET', body, headers = {} }) {
    const u = new URL(url);
    if (u.hostname !== o.host) return { status: 404, text: 'autre hôte' };
    if (mode === 'ip') return { status: 200, text: '<title>PRONOTE</title>Votre adresse IP est provisoirement suspendue' };
    if (mode === 'indispo') return { status: 503, text: "Le site n'est pas disponible" };
    if (method === 'GET') {
      if (!/PRONOTE Mobile/.test(headers['User-Agent'] || headers['user-agent'] || '')) return { status: 302, text: '' };
      const id = ++n;
      sessions.set(id, { iv: E, key: E, want: 1 });
      const pub = rsa?.publicKey.export({ format: 'jwk' }), hx = (x) => Buffer.from(x, 'base64url').toString('hex').toUpperCase();
      const flags = recent ? `${o.crypt ? ',CrA:true' : ''}${o.zip ? ',CoA:true' : ''}` : `${o.crypt ? '' : ',sCrA:true'}${o.zip ? '' : ',sCoA:true'}`;
      const q = rsa ? `,"MR":"${hx(pub.n)}","ER":"${hx(pub.e)}"` : '', shown = o.noVersion ? '' : `<span>PRONOTE ${o.version}</span>`;
      if (y26) return { status: 200, text: `<html><head><script>window.addEventListener("load", function () { try { Start ({"h":${id},"a":6${q}${o.crypt ? ',"CrA":true' : ''}${o.zip ? ',"CoA":true' : ''}}) } catch (e) {} });</script></head><body id="id_body">${shown}</body></html>` };
      return { status: 200, text: `<html><body onload="try { Start ({h:'${id}', a:6${pub ? `, MR:'${hx(pub.n)}', ER:'${hx(pub.e)}'` : ''}${flags}}) } catch (e) {}"><span>PRONOTE ${o.version}</span></body></html>` };
    }
    const [, sid, no] = u.pathname.match(/appelfonction\/6\/(\d+)\/([0-9a-f]+)$/i) || [];
    const s = sessions.get(Number(sid)), b = JSON.parse(body);
    if (!s) return { status: 200, text: '{"Erreur":{"Titre":"La page a expiré"}}' };
    const iv = s.want === 1 ? E : s.iv;
    if (b.session !== Number(sid) || b[K.order] !== no || dec(Buffer.from(no, 'hex'), s.key, iv).toString() !== String(s.want)) return { status: 200, text: '{"Erreur":{"Titre":"La page a expiré (ordre)"}}' };
    let d = b[K.secure];
    if (typeof d === 'string') {
      d = Buffer.from(d, 'hex');
      if (o.crypt) d = dec(d, s.key, iv);
      if (o.zip) d = Buffer.from(zlib.inflateRawSync(d).toString(), 'hex');
      d = JSON.parse(d.toString());
    } else if (o.crypt || o.zip) return { status: 200, text: '{"Erreur":{"Titre":"non chiffré"}}' };
    s.want += 2;
    const out = answer(s, b[K.id], d);
    if (out.Erreur) return { status: 200, text: JSON.stringify(out) };
    if (s.next?.iv) { s.iv = s.next.iv; s.next = null; }
    let r = out;
    if (o.crypt || o.zip) {
      let x = Buffer.from(JSON.stringify(out));
      if (o.zip) x = zlib.deflateRawSync(x);
      if (o.crypt) x = enc(x, s.key, s.iv);
      r = x.toString('hex');
    }
    if (s.next?.key) { s.key = s.next.key; s.next = null; }
    return { status: 200, text: JSON.stringify({ [K.secure]: r }) };
  }
  /** Le QR code affiché par Pronote (chiffré avec le code à 4 chiffres). */
  const qr = (space = 'eleve') => {
    qrToken = `JETON-QR-${++n}`;
    const e = (t) => enc(Buffer.from(t), Buffer.from(o.pin), E).toString('hex');
    return JSON.stringify({ avatar: '', login: e(o.user), jeton: e(qrToken), url: `https://${o.host}/pronote/mobile.${space}.html` });
  };
  return { handle, qr, calls, devices, opts: o, set: (m) => { mode = m; }, kill: () => tokens.clear() };
};
