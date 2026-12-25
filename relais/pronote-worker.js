// Relais Epsilon ↔ Pronote et e-colle, à coller dans un Worker Cloudflare (offre gratuite).
// Epsilon prépare ce code pour toi : Réglages → Pronote. Ne le copie pas d'ici, il manquerait ta clé.
//
// Un site web n'a pas le droit de parler directement à ces sites : ce relais transmet les demandes.
//  - il ne répond qu'à ton Epsilon (clé secrète, dont il ne connaît que l'empreinte) ;
//  - il ne contacte que Pronote et l'e-colle du lycée, et seulement les adresses de l'espace élève ;
//  - il n'enregistre rien, ni sur Cloudflare ni ailleurs.
const EMPREINTE = '__EMPREINTE__';
const ORIGINE = '__ORIGINE__';

const HOTE = /^[a-z0-9-]+\.index-education\.net$/;
const PAGE = /\/mobile\.eleve\.html$/;
const APPEL = /\/appelfonction\/6\/\d{1,12}\/[0-9a-fA-F]{32,64}$/;
const ECOLLE = 'joffre.alwaysdata.net';
const ECOLLE_LIRE = /^\/(app_mobile\/(grades|results)|eleve\/|eleve\/action\/(note|bilan))$/;
const ECOLLE_CONNEXION = /^\/(app_mobile\/connect|eleve\/)$/;
const TEMOIN = /^(sessionid|csrftoken)=[A-Za-z0-9]{8,128}$/;
const MAX = 5_000_000;
const APPLI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 PRONOTE Mobile APP Version/2.0.11';

const CORS = {
  'Access-Control-Allow-Origin': ORIGINE,
  'Access-Control-Allow-Methods': 'POST',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
};
const rep = (status, o) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

async function empreinte(texte) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** e-colle : la connexion passe une fois, ensuite seul le témoin de session (gardé par l'appareil) circule. */
async function ecolle(url, d, envoi) {
  const temoins = Array.isArray(d.temoins) ? d.temoins : [];
  if (url.search || !(envoi ? ECOLLE_CONNEXION : ECOLLE_LIRE).test(url.pathname)) return rep(403, { erreur: 'adresse' });
  if (temoins.length > 2 || !temoins.every((t) => TEMOIN.test(t)) || (envoi && d.corps.length > 2000)) return rep(400, { erreur: 'demande' });
  try {
    const r = await fetch(url.href, {
      method: envoi ? 'POST' : 'GET',
      redirect: 'manual',
      headers: { 'User-Agent': 'Mozilla/5.0 Epsilon', ...(temoins.length ? { Cookie: temoins.join('; ') } : {}), ...(envoi ? { 'Content-Type': 'application/x-www-form-urlencoded', Referer: `https://${ECOLLE}/eleve/` } : {}) },
      ...(envoi ? { body: d.corps } : {}),
      signal: AbortSignal.timeout(20_000),
    });
    const texte = await r.text();
    if (texte.length > MAX) return rep(502, { erreur: 'taille' });
    return rep(200, { statut: r.status, texte, temoins: r.headers.getSetCookie().map((c) => c.split(';')[0].trim()).filter((c) => TEMOIN.test(c)) });
  } catch { return rep(502, { erreur: 'ecolle' }); }
}

export default {
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'POST') return rep(405, { erreur: 'methode' });
    const cle = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    if (!cle || (await empreinte(cle)) !== EMPREINTE) return rep(401, { erreur: 'cle' });

    let d, url;
    try {
      const t = await req.text();
      if (t.length > MAX) return rep(413, { erreur: 'taille' });
      d = JSON.parse(t);
      if (d.test) return rep(200, { relais: 'epsilon', v: 2 });
      url = new URL(d.url);
    } catch { return rep(400, { erreur: 'demande' }); }
    const appel = typeof d.corps === 'string';
    if (url.protocol !== 'https:' || url.port || url.username || !(HOTE.test(url.hostname) || url.hostname === ECOLLE)) return rep(403, { erreur: 'hote' });
    if (url.hostname === ECOLLE) return ecolle(url, d, appel);
    if (!(appel ? APPEL : PAGE).test(url.pathname)) return rep(403, { erreur: 'adresse' });

    try {
      const r = await fetch(url.href, {
        method: appel ? 'POST' : 'GET',
        redirect: 'manual', // jamais ailleurs que chez Pronote
        headers: { 'User-Agent': APPLI, ...(appel ? { 'Content-Type': 'application/json' } : { Cookie: 'appliMobile=1' }) },
        ...(appel ? { body: d.corps } : {}),
        signal: AbortSignal.timeout(20_000),
      });
      const texte = await r.text();
      if (texte.length > MAX) return rep(502, { erreur: 'taille' });
      return rep(200, { statut: r.status, texte });
    } catch { return rep(502, { erreur: 'pronote' }); }
  },
};
