// Faux serveur e-colle (espace élève) : mêmes adresses et mêmes formats que le logiciel libre, écrit à part.
const crypto = require('node:crypto');
const rnd = () => crypto.randomBytes(16).toString('hex');
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** opts : app (accès applis activé), broken (notes et bilan de l'accès applis plantent, comme avec un colleur sans compte), noBilan, user, pass, notes [{ m, d, who, t, n, c }], results */
module.exports = function fauxEcolle(opts = {}) {
  const o = { host: 'joffre.alwaysdata.net', app: true, user: 'eleve1', pass: 'Se&cret=+é 1', name: 'Alex TEST', notes: [], results: [], ...opts };
  const sessions = new Set(), csrf = new Set(), calls = [];
  const html = (body) => ({ status: 200, text: `<!DOCTYPE html><html><body>${body}</body></html>`, cookies: [] });
  function handle({ url, method = 'GET', body, headers = {} }) {
    const u = new URL(url), h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
    if (u.hostname !== o.host) return { status: 404, text: 'autre hôte', cookies: [] };
    calls.push(`${method} ${u.pathname}`);
    const jar = Object.fromEntries((h.cookie || '').split('; ').filter(Boolean).map((c) => c.split('='))), form = new URLSearchParams(body || ''), inside = sessions.has(jar.sessionid);
    const enter = () => { const id = rnd(); sessions.add(id); return [`csrftoken=${rnd()}${rnd()}; Path=/; SameSite=Lax`, `sessionid=${id}; expires=Fri, 24 Dec 2027 00:00:00 GMT; HttpOnly; Path=/`]; };
    const good = form.get('username') === o.user && form.get('password') === o.pass;
    if (u.pathname.startsWith('/app_mobile/')) {
      if (!o.app) return { status: 404, text: 'Not Found', cookies: [] };
      if (u.pathname.endsWith('/connect')) {
        if (method !== 'POST') return { status: 403, text: 'access denied', cookies: [] };
        return good ? { status: 200, text: JSON.stringify({ name: o.name, student_id: 4, classe_id: 1, classe_name: 'MPSI', version: '2.4' }), cookies: enter() } : { status: 200, text: 'invalide', cookies: [] };
      }
      if (!inside) return { status: 403, text: 'not authenticated', cookies: [] };
      if (o.broken) return { status: 500, text: '<h1>Server Error (500)</h1>', cookies: [] };
      if (u.pathname.endsWith('/grades')) return { status: 200, cookies: [], text: JSON.stringify(o.notes.map((n) => ({ subject: n.m, color: '#abc', date: Date.parse(`${n.d}T00:00:00Z`) / 1000, colleur: n.who, title: n.t || null, program: '', grade: n.n, comment: n.c || null }))) };
      if (u.pathname.endsWith('/results')) return { status: 200, cookies: [], text: JSON.stringify({ global: o.results.map((r) => ({ matiere__nom: r.m, rang: r.rank, note__avg: r.avg, noteclasse__avg: r.cls, note__min: r.min, note__max: r.max, note__count: r.n, note__stddev: 1 })) }) };
    }
    if (u.pathname === '/eleve/') {
      if (method === 'GET') { const t = rnd() + rnd(); csrf.add(t); return { ...html(`<form method="post"><input type="hidden" name="csrfmiddlewaretoken" value="${t}"><input name="username"><input name="password" type="password"></form>`), cookies: [`csrftoken=${t}; Path=/`] }; }
      if (!csrf.has(form.get('csrfmiddlewaretoken')) || !csrf.has(jar.csrftoken) || !String(h.referer).startsWith(`https://${o.host}/`)) return { status: 403, text: 'CSRF', cookies: [] };
      return good ? { status: 302, text: '', cookies: enter() } : html('<div class="error">Mauvais mot de passe</div>');
    }
    if (!inside) return { status: 302, text: '', cookies: [] };
    if (u.pathname === '/eleve/action/note') return html(`<table class="accueil"><tr><td>Notes</td></tr></table><table><tr class="entete"><td>Matière</td><td>Date</td><td>Colleur</td><td>Programme</td><td>Note</td><td>Commentaire</td></tr>${o.notes.map((n) => { const d = new Date(`${n.d}T00:00:00Z`); return `<tr><td>${esc(n.m)}</td><td>${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}</td><td>${esc(n.who)}</td><td>${n.t ? `${esc(n.t)}<div class="popup">Détail</div>` : ''}</td><td>${n.n === 21 ? 'n.n' : n.n === 22 ? 'Abs' : n.n}</td><td>${n.c ? `lire<div class="popup">${esc(n.c).replace(/\n/g, '<br>')}</div>` : ''}</td></tr>`; }).join('')}</table>`);
    if (o.noBilan) return { status: 500, text: '', cookies: [] };
    if (u.pathname === '/eleve/action/bilan') return html(`<table><tr class="entete"><td>Matière</td><td>Rang</td><td>Moyenne</td><td>Moyenne de classe</td><td>Min</td><td>Max</td><td>Nb de notes</td><td>&sigma;</td></tr>${o.results.map((r) => `<tr><td>${r.m}</td><td>${r.rank ? `${r.rank}<sup>ème</sup>` : ''}</td><td>${r.avg.toFixed(1).replace('.', ',')}</td><td>${r.cls.toFixed(1).replace('.', ',')}</td><td>${r.min}</td><td>${r.max}</td><td>${r.n}</td><td>1,0</td></tr>`).join('')}</table>`);
    return { status: 404, text: '', cookies: [] };
  }
  return { handle, calls, opts: o, expire: () => sessions.clear() };
};
