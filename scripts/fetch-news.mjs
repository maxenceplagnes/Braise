// Récupère des articles d'actualité en anglais pour les colles et les range dans
// public/news.json (servi avec l'appli). Lancé par GitHub Actions avant chaque
// publication, et tous les matins. Aucune IA : simple lecture de flux Atom.
//
// Source : The Conversation — articles écrits par des universitaires, publiés sous
// licence Creative Commons BY-ND 4.0 (reproduction autorisée sans modification,
// avec mention de l'auteur et de la source), contenu intégral dans les flux.
import fs from 'node:fs';
import path from 'node:path';
import { analyse } from '../src/lib/textkit.js';

const FEEDS = [
  ['uk', 'https://theconversation.com/uk/articles.atom'],
  ['us', 'https://theconversation.com/us/articles.atom'],
  ['global', 'https://theconversation.com/global/articles.atom'],
  ['ca', 'https://theconversation.com/ca/articles.atom'],
  ['au', 'https://theconversation.com/au/articles.atom'],
];
const OUT = process.env.NEWS_OUT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../public/news.json');
const MAX = 48;

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–', hellip: '…', eacute: 'é', egrave: 'è' };
const decode = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`)); return m ? m[1] : ''; };

function paragraphsFromHtml(html) {
  const h = decode(decode(html)); // contenu HTML échappé dans le flux
  const paras = [];
  for (const m of h.matchAll(/<(p|h2|h3|li)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    let t = m[2].replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    t = decode(t);
    if (!t || t.length < 2) continue;
    if (/republished from The Conversation|Read more:|^Read more|creative commons|^\s*\(Image|^Get news that|Sign up/i.test(t)) continue;
    paras.push(m[1] === 'p' || m[1] === 'li' ? t : `## ${t}`);
  }
  // mention légale de fin d'article (« X is affiliated with… », « … received funding … »)
  const DISCLOSURE = /\b(is affiliated with|are affiliated with|received funding|receives funding|has received|have received|does not work for, consult|do not work for, consult|no relevant affiliations|declares? no|is a member of|consults? for|has been funded|is funded by|research is funded)\b/i;
  while (paras.length && DISCLOSURE.test(paras.at(-1)) && paras.at(-1).length < 600) paras.pop();
  return paras;
}

async function fetchFeed([edition, url]) {
  let xml;
  if (process.env.NEWS_LOCAL) xml = fs.readFileSync(process.env.NEWS_LOCAL, 'utf8'); // tests hors-ligne
  else {
    const res = await fetch(url, { headers: { 'user-agent': 'braise-study-app (news for language practice)' } });
    if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
    xml = await res.text();
  }
  const items = [];
  for (const m of xml.matchAll(/<entry\b[\s\S]*?<\/entry>/g)) {
    const e = m[0];
    const title = decode(tag(e, 'title')).replace(/<[^>]+>/g, '').trim();
    const link = (e.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/) || e.match(/<link[^>]*href="([^"]+)"/) || [])[1];
    const published = tag(e, 'published') || tag(e, 'updated');
    const authors = [...e.matchAll(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>/g)].map((a) => decode(a[1]).trim());
    const paragraphs = paragraphsFromHtml(tag(e, 'content') || tag(e, 'summary'));
    const summary = decode(tag(e, 'summary')).replace(/<[^>]+>/g, '').trim();
    if (!title || !link || !paragraphs.length) continue;
    items.push({ title, url: link, published, authors, paragraphs, summary, edition });
  }
  return items;
}

const results = await Promise.allSettled(FEEDS.map(fetchFeed));
const seen = new Set();
const articles = [];
for (const [i, r] of results.entries()) {
  if (r.status === 'rejected') { console.warn('⚠️', FEEDS[i][0], r.reason?.message); continue; }
  console.log('✓', FEEDS[i][0], r.value.length, 'articles');
  for (const it of r.value) {
    const id = it.url.replace(/^https?:\/\/theconversation\.com\//, '').replace(/[^a-z0-9-]+/gi, '-').slice(-90);
    if (seen.has(id)) continue;
    seen.add(id);
    const body = it.paragraphs.filter((p) => !p.startsWith('## '));
    const a = analyse({ title: it.title, paragraphs: body });
    // longueur d'un texte de colle : environ 350 à 1 500 mots
    if (a.words < 350 || a.words > 1600) continue;
    articles.push({
      id, title: it.title, url: it.url, published: it.published, authors: it.authors,
      source: 'The Conversation', edition: it.edition, licence: 'CC BY-ND 4.0',
      theme: a.themes[0] || null, themes: a.themes, words: a.words, paragraphs: it.paragraphs,
    });
  }
}
articles.sort((a, b) => String(b.published).localeCompare(String(a.published)));
const keep = articles.slice(0, MAX);

if (!keep.length && fs.existsSync(OUT)) {
  console.warn('Aucun article récupéré : on garde le fichier existant.');
} else {
  fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), articles: keep }));
  console.log(`news.json : ${keep.length} articles (${Math.round(fs.statSync(OUT).size / 1024)} Ko)`);
  const byTheme = {};
  for (const a of keep) byTheme[a.theme || 'autre'] = (byTheme[a.theme || 'autre'] || 0) + 1;
  console.log('thèmes :', JSON.stringify(byTheme));
  // aperçu (contrôle de l'extraction dans les logs)
  for (const a of keep.slice(0, 2)) {
    console.log(`--- ${a.title} (${a.words} mots, ${a.paragraphs.length} §)`);
    for (const p of [...a.paragraphs.slice(0, 3), '…', ...a.paragraphs.slice(-3)]) console.log('   ', p.slice(0, 120));
  }
}
