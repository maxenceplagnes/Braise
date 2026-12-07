// Récupère des articles d'actualité en anglais pour les colles et les range dans
// public/news.json (servi avec l'appli). Lancé par GitHub Actions avant chaque
// publication, et tous les matins. Aucune IA : simple lecture de flux Atom.
//
// Textes : The Conversation — articles écrits par des universitaires, publiés sous
// licence Creative Commons BY-ND 4.0 (reproduction autorisée, en tout ou en partie,
// sans modification, avec mention de l'auteur et de la source). Un article trop long
// est réduit à son début (paragraphes entiers) pour tenir sur une page A4.
//
// À la une : The Guardian et BBC News — seulement le titre, le chapô du flux RSS et
// le lien (leurs articles sont protégés : l'élève les ouvre sur le site du journal
// et colle le texte dans Epsilon, où il reste sur son téléphone).
import fs from 'node:fs';
import path from 'node:path';
import { analyse, a4Excerpt, A4_WORDS } from '../src/lib/textkit.js';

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
    const res = await fetch(url, { headers: { 'user-agent': 'braise-study-app (news for language practice)' }, signal: AbortSignal.timeout(20000) });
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
    if (a.words < 300 || a.words > 3000) continue;
    // une page A4 au plus : au-delà, on garde le début de l'article
    const ex = a4Excerpt(it.paragraphs, A4_WORDS);
    if (ex.words < 300) continue;
    articles.push({
      id, title: it.title, url: it.url, published: it.published, authors: it.authors,
      source: 'The Conversation', edition: it.edition, licence: 'CC BY-ND 4.0',
      theme: a.themes[0] || null, themes: a.themes, words: ex.words, paragraphs: ex.paragraphs,
      ...(ex.cut ? { excerpt: true, fullWords: ex.fullWords } : {}),
    });
  }
}
articles.sort((a, b) => String(b.published).localeCompare(String(a.published)));
const keep = articles.slice(0, MAX);

// ------------------------------------------------------------ à la une (Guardian, BBC)
const HEADLINE_FEEDS = [
  ['The Guardian', 'world', 'https://www.theguardian.com/world/rss'],
  ['The Guardian', 'uk', 'https://www.theguardian.com/uk-news/rss'],
  ['The Guardian', 'us', 'https://www.theguardian.com/us-news/rss'],
  ['The Guardian', 'environment', 'https://www.theguardian.com/environment/rss'],
  ['The Guardian', 'science', 'https://www.theguardian.com/science/rss'],
  ['The Guardian', 'technology', 'https://www.theguardian.com/technology/rss'],
  ['The Guardian', 'society', 'https://www.theguardian.com/society/rss'],
  ['The Guardian', 'education', 'https://www.theguardian.com/education/rss'],
  ['BBC News', 'top', 'https://feeds.bbci.co.uk/news/rss.xml'],
  ['BBC News', 'world', 'https://feeds.bbci.co.uk/news/world/rss.xml'],
  ['BBC News', 'uk', 'https://feeds.bbci.co.uk/news/uk/rss.xml'],
  ['BBC News', 'science', 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml'],
  ['BBC News', 'technology', 'https://feeds.bbci.co.uk/news/technology/rss.xml'],
  ['BBC News', 'health', 'https://feeds.bbci.co.uk/news/health/rss.xml'],
  ['BBC News', 'education', 'https://feeds.bbci.co.uk/news/education/rss.xml'],
];
// pas de direct, vidéo, podcast, diaporama, sport, jeux…
const SKIP_URL = /\/(live|video|videos|av|sounds|audio|sport|gallery|picture|crosswords|games|newsbeat)\b|\/commentisfree\/picture|\/media\/|iplayer/i;
const SKIP_TITLE = /\b(live|video|podcast|quiz|crossword|in pictures|photo of the day|weekly briefing|morning mail|first edition|cartoon)\b|^watch:|–\s*video$/i;
const plain = (h) => decode(decode(String(h || ''))).replace(/<a\b[^>]*>\s*Continue reading[\s\S]*?<\/a>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
function shorten(t, n = 320) {
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  const i = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return i > 120 ? cut.slice(0, i + 1) : `${cut.replace(/\s+\S*$/, '')}…`;
}
async function fetchHeadlines([source, section, url]) {
  let xml;
  if (process.env.NEWS_HL_LOCAL) xml = fs.readFileSync(process.env.NEWS_HL_LOCAL, 'utf8').replaceAll('{SRC}', section); // tests hors-ligne
  else {
    const res = await fetch(url, { headers: { 'user-agent': 'braise-study-app (headlines for language practice)' }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
    xml = await res.text();
  }
  const out = [];
  for (const m of xml.matchAll(/<item\b[\s\S]*?<\/item>/g)) {
    const e = m[0];
    const title = plain(tag(e, 'title'));
    const link = plain(tag(e, 'link')).split('?')[0];
    // chapô : premier paragraphe du flux (le Guardian enchaîne chapô et début d'article)
    const parts = decode(decode(tag(e, 'description'))).split(/<\/p>/i).map(plain).filter(Boolean);
    let lead = parts[0] || '';
    if (lead.split(/\s+/).length < 15 && parts[1]) lead = `${/[.!?…]$/.test(lead) ? lead : `${lead}.`} ${parts[1]}`;
    const summary = shorten(lead);
    const published = new Date(plain(tag(e, 'pubDate')) || Date.now());
    if (!title || !/^https:\/\//.test(link) || SKIP_URL.test(link) || SKIP_TITLE.test(title)) continue;
    if (summary.split(/\s+/).length < 8) continue; // il faut au moins un vrai chapô
    out.push({ source, section, title, url: link, summary, published: isNaN(published) ? null : published.toISOString() });
  }
  return out;
}
const hl = await Promise.allSettled(HEADLINE_FEEDS.map(fetchHeadlines));
const hlSeen = new Set();
const bySource = {};
for (const [i, r] of hl.entries()) {
  if (r.status === 'rejected') { console.warn('⚠️', HEADLINE_FEEDS[i][0], HEADLINE_FEEDS[i][1], r.reason?.message); continue; }
  for (const h of r.value) {
    const key = h.url.replace(/^https?:\/\/(www\.)?/, '');
    if (hlSeen.has(key) || hlSeen.has(h.title)) continue;
    hlSeen.add(key); hlSeen.add(h.title);
    const a = analyse({ title: h.title, paragraphs: [h.summary], themeMin: 2 });
    const id = `${h.source === 'BBC News' ? 'bbc' : 'gdn'}-${key.replace(/[^a-z0-9]+/gi, '-').slice(-70)}`;
    (bySource[h.source] ||= []).push({ id, ...h, theme: a.themes[0] || null, themes: a.themes });
  }
}
// les plus récents de chaque journal, en alternance
const HL_MAX = 18;
for (const list of Object.values(bySource)) list.sort((a, b) => String(b.published).localeCompare(String(a.published)));
const headlines = [];
for (let i = 0; headlines.length < 2 * HL_MAX && Object.values(bySource).some((l) => l[i]); i++) {
  for (const l of Object.values(bySource)) if (l[i] && headlines.filter((x) => x.source === l[i].source).length < HL_MAX) headlines.push(l[i]);
}
console.log('à la une :', Object.entries(bySource).map(([k, v]) => `${k} ${v.length}`).join(', '), '→', headlines.length);
for (const h of headlines.slice(0, 4)) console.log(`   [${h.source}] ${h.title} — ${h.summary.slice(0, 100)}`);

let old = null;
try { old = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { /* pas encore de fichier */ }
if (!keep.length && !headlines.length && old) {
  console.warn('Aucun article récupéré : on garde le fichier existant.');
} else {
  fs.writeFileSync(OUT, JSON.stringify({
    generatedAt: new Date().toISOString(),
    articles: keep.length ? keep : old?.articles || [],
    headlines: headlines.length ? headlines : old?.headlines || [],
  }));
  console.log(`news.json : ${keep.length} articles (${Math.round(fs.statSync(OUT).size / 1024)} Ko)`);
  const byTheme = {};
  for (const a of keep) byTheme[a.theme || 'autre'] = (byTheme[a.theme || 'autre'] || 0) + 1;
  console.log('thèmes :', JSON.stringify(byTheme));
  // aperçu (contrôle de l'extraction dans les logs)
  for (const a of keep.slice(0, 2)) {
    console.log(`--- ${a.title} (${a.words} mots${a.excerpt ? ` sur ${a.fullWords}, extrait` : ''}, ${a.paragraphs.length} §)`);
    for (const p of [...a.paragraphs.slice(0, 3), '…', ...a.paragraphs.slice(-3)]) console.log('   ', p.slice(0, 120));
  }
}
