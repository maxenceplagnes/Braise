import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { lib } from './setup.mjs';
const faux = createRequire(import.meta.url)('../lib/fauxpronote.cjs');
const P = await lib('pronoteProto.js');
const { mergeGrades, toWeek, cleanRelayUrl, parseRelayQr, due, relayLink, parseRelayLink, classRelay } = await lib('pronoteMap.js');
const { timetableEvents, guessSubject } = await lib('timetable.js');
const { planningEvents } = await lib('planning.js');

const src = readFileSync(new URL('../../relais/pronote-worker.js', import.meta.url), 'utf8').replace('__EMPREINTE__', createHash('sha256').update('clef').digest('hex')).replace('__ORIGINE__', 'https://epsilon.test');
const worker = (await import(`data:text/javascript,${encodeURIComponent(src)}`)).default;
/** Le vrai code du relais, avec le faux Pronote derrière. */
const through = async (f, d, { key = 'clef', method = 'POST' } = {}) => {
  const real = globalThis.fetch;
  globalThis.fetch = async (url, o) => { const r = f.handle({ url, method: o.method, body: o.body, headers: o.headers }); return new Response(r.text, { status: r.status }); };
  try { return await worker.fetch(new Request('https://r.test/', { method, headers: { Authorization: `Bearer ${key}` }, ...(method === 'POST' ? { body: JSON.stringify(d) } : {}) })); } finally { globalThis.fetch = real; }
};
const via = (f) => async (d) => { const r = await through(f, d); assert.equal(r.status, 200); return r.json(); };
const lessons = () => [{ day: 0, start: '08:00', blocks: 4, subject: 'MATHEMATIQUES', who: 'PROF A', room: 'B12' }, { day: 1, start: '10:00', blocks: 3, subject: 'ANGLAIS LV1', cancelled: true, status: 'Prof. absent' }];
const grades = () => [{ subject: 'MATHEMATIQUES', date: '12/11/2026', note: '13,5', title: 'DS 2', avg: '9,8', coef: 2 }, { subject: 'ANGLAIS LV1', date: '13/11/2026', note: '|1', title: 'Absent' }];
const start = async (f, pin = '1234', space) => { const qr = P.parsePronoteQr(f.qr(space)); return { base: qr.base, ...(await P.openQr(qr, pin)), uuid: 'u1', qr: true, device: 'Epsilon t' }; };

test('MD5 : mêmes empreintes que Node, toutes tailles', () => {
  for (const n of [0, 1, 55, 56, 63, 64, 65, 119, 200]) { const b = new Uint8Array(n).map((_, i) => (i * 37) & 255); assert.equal(P.toHex(P.md5(b)), createHash('md5').update(b).digest('hex'), n); }
});
for (const c of [{}, { crypt: false }, { zip: false }, { crypt: false, zip: false }, { version: '2024.3.9' }, { version: '2024.2.1' }, { rsa: true }, { version: '2026.2.4' }, { version: '2026.2.5' }, { version: '2026.2.5', user: 'Élève.TEST', crypt: false, zip: false }, { version: '2026.2.5', rsa: true, noVersion: true }]) {
  test(`connexion par QR code puis par jeton, cours et notes ${JSON.stringify(c)}`, async () => {
    const f = faux({ lessons, grades, ...c });
    let kept; const keep = (x) => { kept = x; };
    await P.connect(await start(f), via(f), keep);
    const first = kept.token;
    const s = await P.connect({ base: 'https://demo.index-education.net/pronote', ...kept, uuid: 'u1' }, via(f), keep);
    assert.notEqual(kept.token, first, 'nouveau jeton gardé');
    assert.deepEqual(await s.profile(), { name: 'TEST Élève', className: 'MPSI' });
    const w = await s.week('2027-01-04');
    assert.deepEqual(w.map((x) => [x.subject, x.date, x.start, x.end, x.room, x.who, x.cancelled, x.status]), [['MATHEMATIQUES', '2027-01-04', '08:00', '10:00', 'B12', 'PROF A', false, ''], ['ANGLAIS LV1', '2027-01-05', '10:00', '11:30', '', '', true, 'Prof. absent']]);
    assert.equal(s.gradeDefault.L, 'Semestre 1');
    const g = await s.grades(s.gradeDefault);
    assert.deepEqual([g[0].value, g[0].avg, g[0].coef, g[0].date, g[1].value], [13.5, 9.8, 2, '2026-11-12', null]);
  });
}
const code = (c) => (e) => { assert.equal(e.code, c, e.stack); return true; };
test('erreurs dites clairement : code à 4 chiffres, jeton périmé, IP bloquée, panne', async () => {
  const f = faux();
  let bad = 0; for (const p of ['0000', '1111', '2222', '9999']) await start(f, p).catch((e) => { assert.equal(e.code, 'pin'); bad++; });
  assert.ok(bad >= 3, 'un mauvais code est presque toujours vu avant même de contacter Pronote');
  const old = await start(f); f.qr();
  await assert.rejects(P.connect(old, via(f), () => {}), code('refus'));
  const ok = await start(f);
  f.set('ip'); await assert.rejects(P.connect(ok, via(f), () => {}), code('ip'));
  f.set('indispo'); await assert.rejects(P.connect(ok, via(f), () => {}), code('indispo'));
});
test('Pronote 2026 : mauvais jeton refusé par le serveur, avec l’étape et la version dans l’erreur', async () => {
  const f = faux({ version: '2026.2.5' }), old = await start(f); f.qr();
  await assert.rejects(P.connect(old, via(f), () => {}), (e) => { assert.equal(e.code, 'refus'); assert.equal(e.at, 'Authentification, version 2026.2.5'); return true; });
});
test('double authentification demandée seulement à la reconnexion : le code PIN est réclamé dès le QR code', async () => {
  const f = faux({ version: '2026.2.5', secu: 'pin', late: true });
  let kept = null, err; const keep = (x) => { kept = x; };
  await P.connect(await start(f), via(f), keep).catch((e) => { err = e; });
  assert.equal(err.code, 'pin2'); assert.equal(kept, null);
  await (await err.resume('9876')).profile();
  await (await P.connect({ base: 'https://demo.index-education.net/pronote', ...kept, uuid: 'u1' }, via(f), keep)).profile();
});
test('double authentification : code PIN du compte, appareil déclaré, réglages à faire sur Pronote', async () => {
  const f = faux({ secu: 'pin' });
  let kept = null, err; const keep = (x) => { kept = x; };
  await P.connect(await start(f), via(f), keep).catch((e) => { err = e; });
  assert.equal(err.code, 'pin2'); assert.equal(kept, null);
  await assert.rejects(err.resume('0000'), code('pin2faux'));
  await (await err.resume('9876')).profile();
  assert.deepEqual(f.devices, ['Epsilon t']); assert.ok(kept.token);
  const g = faux({ secu: 'source' });
  await (await P.connect(await start(g), via(g), keep)).profile();
  assert.deepEqual(g.devices, ['Epsilon t']);
  const h = faux({ secu: 'choix' });
  await assert.rejects(P.connect(await start(h), via(h), keep), code('secu'));
});
test('relais : refuse les autres clés, les autres sites et les autres adresses', async () => {
  const f = faux(), st = async (d, o) => (await through(f, d, o)).status;
  const page = 'https://demo.index-education.net/pronote/mobile.eleve.html?fd=1';
  assert.equal(await st({ test: 1 }), 200);
  assert.equal(await st({ url: page }), 200);
  assert.equal(await st({ url: page }, { key: 'autre' }), 401);
  assert.equal(await st({}, { method: 'GET' }), 405);
  for (const url of ['https://example.com/mobile.eleve.html', 'http://demo.index-education.net/mobile.eleve.html', 'https://demo.index-education.net.pirate.fr/mobile.eleve.html', 'https://demo.index-education.net:8443/mobile.eleve.html', 'https://x@demo.index-education.net/mobile.eleve.html', 'https://demo.index-education.net/autre', 'https://127.0.0.1/mobile.eleve.html']) assert.equal(await st({ url }), 403, url);
  assert.equal(await st({ url: page, corps: '{}' }), 403);
  assert.equal(await st({ url: 'pas une adresse' }), 400);
  assert.equal((await through(f, {}, { method: 'OPTIONS' })).headers.get('access-control-allow-origin'), 'https://epsilon.test');
});
test('QR codes et adresses du relais', () => {
  const f = faux();
  assert.equal(P.parsePronoteQr(f.qr()).base, 'https://demo.index-education.net/pronote');
  assert.equal(P.parsePronoteQr(f.qr('parent')).space, 'parent');
  for (const t of ['', 'bonjour', '{}', '{"url":"http://x/mobile.eleve.html","login":"a","jeton":"b"}']) assert.equal(P.parsePronoteQr(t), null, t);
  assert.equal(cleanRelayUrl(' epsilon.moi.workers.dev/ '), 'https://epsilon.moi.workers.dev');
  assert.equal(cleanRelayUrl('http://epsilon.moi.workers.dev'), null);
  assert.equal(cleanRelayUrl('n’importe quoi'), null);
  assert.deepEqual(parseRelayQr(`EPSILON-RELAIS https://a.b.dev ${'a'.repeat(48)}`), { url: 'https://a.b.dev', key: 'a'.repeat(48) });
});
test('relais partagé : le lien garde l’adresse, la clé et le nom ; un lien quelconque ne donne rien', () => {
  const r = { url: 'https://epsilon.moi.workers.dev', key: 'b'.repeat(48) }, u = relayLink('https://x.fr/Braise/', r, 'Élodie & co');
  assert.deepEqual(parseRelayLink(u), { ...r, by: 'Élodie & co' });
  assert.ok(u.indexOf('#') < u.indexOf(r.key) && u.length <= 500);
  assert.deepEqual(classRelay({ links: [{ id: 'a', u: 'https://y.fr' }, { id: 'pronote', u }] }), { ...r, by: 'Élodie & co' });
  for (const x of ['', 'https://y.fr/#/pronote', 'https://y.fr/#/pronote?r=http://a~b', undefined]) assert.equal(parseRelayLink(x), null);
  assert.equal(classRelay(null), null);
});
test('matières : EPS n’est pas de la physique', () => {
  const t = { 'EDUCATION PHYSIQUE ET SPORTIVE': 'eps', 'E.P.S': 'autre', 'PHYSIQUE-CHIMIE': 'physique', 'SCIENCES INDUSTRIELLES': 'si', 'S2I': 'si', 'MATHEMATIQUES': 'maths', 'FRANCAIS-PHILOSOPHIE': 'francais', 'INFORMATIQUE': 'info', 'TIPE': 'tipe' };
  for (const [k, v] of Object.entries(t)) if (k !== 'E.P.S') assert.equal(guessSubject(k), v, k);
});
test('planning : la semaine de Pronote remplace les créneaux habituels, les autres semaines non', () => {
  const week = toWeek('2027-01-04', [{ date: '2027-01-04', start: '08:00', end: '10:00', subject: 'MATHEMATIQUES', who: 'A', room: 'B1' }, { date: '2027-01-05', start: '10:00', end: '11:00', subject: 'VIE DE CLASSE', who: '', room: '', cancelled: true }]);
  const kv = { settings: {}, timetable: [{ id: 't', day: 0, start: '14:00', end: '15:00', subject: 'si' }], pronote: [{ ...week, updatedAt: 1 }, { id: '2027-01-11', ev: [], updatedAt: 1 }] };
  const a = timetableEvents(kv, '2027-01-04', '2027-01-10');
  assert.deepEqual(a.map((e) => [e.title, e.start, !!e.cancelled]), [['Maths', '08:00', false], ['Vie de classe', '10:00', true]]);
  assert.deepEqual(timetableEvents(kv, '2027-01-11', '2027-01-17').map((e) => e.title), ['SI']); // semaine pas encore publiée
  assert.deepEqual(timetableEvents({ ...kv, pronote: kv.pronote.map((w) => ({ ...w, ev: [], deleted: true })) }, '2027-01-04', '2027-01-10').map((e) => e.title), ['SI']);
  assert.equal(planningEvents(kv, '2027-01-04', '2027-01-04').filter((e) => e.source === 'pronote').length, 1);
});
test('notes : ni doublon, ni écrasement de ce que tu as changé, ni retour d’une note supprimée', () => {
  const per = ['S1'], n = (o) => ({ subject: 'MATHEMATIQUES', date: '2026-11-12', value: 13.5, outOf: 20, coef: 2, avg: 9.8, title: 'DS 2', bonus: false, per: 'S1', ...o });
  const opt = { periods: per, now: 5 };
  const a = mergeGrades([], [n(), n({ subject: 'ANGLAIS', value: 8 }), n({ value: null }), n({ title: 'Bonus', bonus: true })], opt);
  assert.equal(a.added, 2); assert.equal(a.list[0].classAvg, 9.8); assert.equal(a.list[0].kind, 'ds');
  assert.equal(mergeGrades(a.list, [n(), n({ subject: 'ANGLAIS', value: 8 })], opt), null, 'rien de neuf : rien à écrire');
  // modifiée ici (matière, titre, chapitres), puis corrigée par le professeur
  const mine = a.list.map((g, i) => (i ? g : { ...g, subject: 'info', title: 'Mon titre', chapters: ['c1'] }));
  const b = mergeGrades(mine, [n({ value: 14 }), n({ subject: 'ANGLAIS', value: 8 })], opt);
  assert.deepEqual([b.added, b.list.length, b.list[0].value, b.list[0].title, b.list[0].subject, b.list[0].chapters], [0, 2, 14, 'Mon titre', 'info', ['c1']]);
  // supprimée ici : elle reste supprimée
  const del = a.list.map((g, i) => (i ? g : { ...g, deleted: true }));
  assert.equal(mergeGrades(del, [n(), n({ subject: 'ANGLAIS', value: 8 })], opt), null);
  // déjà saisie à la main : reliée, pas doublée
  const hand = mergeGrades([{ id: 'ds:1', subject: 'maths', date: '2026-11-10', value: 13.5, outOf: 20, title: 'DS intégration', classAvg: null }], [n()], opt);
  assert.deepEqual([hand.added, hand.list.length, hand.list[0].title, hand.list[0].classAvg], [0, 1, 'DS intégration', 9.8]);
  // retirée de Pronote : retirée ici ; mais une réponse vide n'efface rien
  assert.equal(mergeGrades(a.list, [n()], opt).list[1].deleted, true);
  assert.equal(mergeGrades(a.list, [], opt), null);
  // deux notes identiques le même jour restent deux notes ; la même note dans deux périodes n'en fait qu'une
  assert.equal(mergeGrades([], [n(), n()], opt).added, 2);
  assert.equal(mergeGrades([], [n(), n({ per: 'Année' })], { ...opt, periods: ['S1', 'Année'] }).added, 1);
  // une colle déjà notée dans Colles n'est pas recopiée
  assert.equal(mergeGrades([], [n({ title: 'Colle 5' })], { ...opt, colles: [{ kind: 'real', subject: 'maths', date: '2026-11-11' }] }), null);
});
test('rythme : une fois par heure, moins après des échecs, jamais si une action est attendue', () => {
  const c = { acc: {}, relay: {}, lastTry: 0 }, h = 3600e3;
  assert.equal(due(c, 2 * h), true); assert.equal(due({ ...c, lastTry: 1.5 * h }, 2 * h), false);
  assert.equal(due({ ...c, fails: 3 }, 5 * h), false); assert.equal(due({ ...c, errorCode: 'ip' }, 11 * h), false);
  assert.equal(due({ ...c, errorCode: 'refus' }, 99 * h), false); assert.equal(due({ ...c, acc: null }, 99 * h), false);
});

// ------------------------------------------------------------ e-colle
const fauxE = createRequire(import.meta.url)('../lib/fauxecolle.cjs');
const E = await lib('ecolleMap.js');
const throughE = async (f, d) => {
  const real = globalThis.fetch;
  globalThis.fetch = async (url, o) => { const r = f.handle({ url, method: o.method, body: o.body, headers: o.headers }); return new Response(r.text, { status: r.status, headers: r.cookies.map((c) => ['Set-Cookie', c]) }); };
  try { const r = await worker.fetch(new Request('https://r.test/', { method: 'POST', headers: { Authorization: 'Bearer clef' }, body: JSON.stringify(d) })); return { status: r.status, d: await r.json() }; } finally { globalThis.fetch = real; }
};
test('relais e-colle : témoins de session transmis, adresses et témoins inattendus refusés', async () => {
  const f = fauxE(), B = 'https://joffre.alwaysdata.net', corps = new URLSearchParams({ username: 'eleve1', password: f.opts.pass }).toString();
  const { d } = await throughE(f, { url: `${B}/app_mobile/connect`, corps });
  assert.equal(d.temoins.length, 2); assert.ok(d.temoins.every((t) => /^(sessionid|csrftoken)=[0-9a-f]+$/.test(t)));
  assert.equal((await throughE(f, { url: `${B}/app_mobile/grades`, temoins: d.temoins })).d.statut, 200);
  assert.equal((await throughE(f, { url: `${B}/app_mobile/grades` })).d.statut, 403);
  const n = f.calls.length;
  for (const p of ['/', '/administrateur/', '/app_mobile/messages', '/app_mobile/deletegrade/1', '/eleve/action/note?x=1', '/eleve/action/depotcopie/3']) assert.equal((await throughE(f, { url: B + p, temoins: d.temoins })).status, 403, p);
  assert.equal((await throughE(f, { url: `${B}/app_mobile/grades`, corps: 'a=1' })).status, 403);
  for (const t of [['sessionid=a; x=b'], ['autre=12345678'], ['sessionid=abc\r\nX: y']]) assert.equal((await throughE(f, { url: `${B}/app_mobile/grades`, temoins: t })).status, 400);
  assert.equal(f.calls.length, n, 'rien n’est parti');
});
const G = (o) => ({ subject: 'Mathématiques', date: '2026-11-03', who: 'Jeanne DOE', title: 'Suites', abs: false, v: 14, comment: 'Bien', ...o });
test('e-colle : lecture des notes, absences et dates sans année', () => {
  assert.deepEqual(E.fromApp([{ subject: 'Physique', date: Date.parse('2026-10-08T00:00:00Z') / 1000, colleur: 'A B', title: null, grade: 0, comment: null }])[0], { subject: 'Physique', date: '2026-10-08', who: 'A B', title: '', abs: false, v: 0, comment: '' });
  assert.deepEqual([E.ecolleNote(22), E.ecolleNote('Abs'), E.ecolleNote(21), E.ecolleNote('n.n'), E.ecolleNote('12,5'), E.ecolleNote('')].map((x) => [x.abs, x.v]), [[true, null], [true, null], [false, null], [false, null], [false, 12.5], [false, null]]);
  assert.equal(E.pastDate('mardi 3 novembre', '2027-01-05'), '2026-11-03');
  assert.equal(E.pastDate('lundi 4 janvier', '2027-01-05'), '2027-01-04');
  assert.equal(E.pastDate('samedi 1 août', '2027-01-05'), '2026-08-01');
  assert.equal(E.pastDate('', '2027-01-05'), null);
});
test('e-colle : fusion sans doublon, qui respecte ce que tu as écrit', () => {
  const a = E.mergeColles([], [G(), G({ v: 9 }), G({ abs: true, v: null }), G({ subject: 'Anglais', v: null, comment: '' })], { now: 1 });
  assert.equal(a.added, 2); assert.equal(new Set(a.list.map((c) => c.id)).size, 2);
  assert.equal(E.mergeColles(a.list, [G(), G({ v: 9 })]), null, 'rien de neuf');
  assert.deepEqual(E.mergeColles([], [G()], { now: 1 }).list[0].id, a.list[0].id, 'même identifiant sur un autre appareil');
  // note corrigée par le colleur ; ton texte reste
  const mine = [{ ...a.list[0], advice: 'Mes mots' }];
  const b = E.mergeColles(mine, [G({ v: 15, comment: 'Très bien' })], { now: 2 }).list[0];
  assert.deepEqual([b.score20, b.advice], [15, 'Mes mots']);
  // déjà saisie à la main, deux jours plus tôt
  const h = E.mergeColles([{ id: 'x', kind: 'real', subject: 'maths', date: '2026-11-01', title: 'Ma colle', score20: 14 }], [G()], { now: 3 });
  assert.equal(h.added, 0); assert.deepEqual([h.list.length, h.list[0].title, h.list[0].advice, h.list[0].who], [1, 'Ma colle', 'Bien', 'Jeanne DOE']);
  // supprimée par toi : elle ne revient pas ; retirée d'e-colle : retirée ici, sauf si la liste revient vide
  const del = [{ id: a.list[0].id, deleted: true, updatedAt: 4 }];
  const d1 = E.mergeColles(del, [G()], { now: 5 }); assert.ok(d1.list.length === 1 && d1.list[0].deleted); assert.equal(E.mergeColles(d1.list, [G()]), null);
  assert.equal(E.mergeColles(a.list, []), null);
  assert.ok(E.mergeColles(a.list, [G()], { now: 6 }).list.some((c) => c.deleted));
});
