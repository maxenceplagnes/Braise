// Analyse d'un article en anglais, entièrement locale et déterministe (aucune IA) :
// phrases clés (score de fréquence façon TextRank simplifié), chiffres, mots-clés,
// noms propres, thème, vocabulaire du lexique et mots difficiles.
// Ce module ne dépend pas du DOM : il sert aussi au script qui récupère l'actualité.
import { THEMATIC_LISTS, lexiconIndex } from '../data/vocab.js';

const STOP = new Set(`a about above after again against all almost also although always am among an and another any are aren't around as at be became because become been before being below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each either else even ever every few for from further get gets getting go goes going gone got had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how how's however i i'd i'll i'm i've if in into is isn't it it's its itself just know last least less let let's like likely made make makes many may me might more most much must mustn't my myself near need neither never new no nor not now of off often on once one only or other others otherwise ought our ours ourselves out over own per perhaps put rather re really same say says said see seem seems several shall shan't she she'd she'll she's should shouldn't since so some still such take than that that's the their theirs them themselves then there there's therefore these they they'd they'll they're they've thing things think this those though through thus to too toward towards under until up upon us use used using very via was wasn't way we we'd we'll we're we've well were weren't what what's when when's where where's whether which while who who's whom whose why why's will with within without won't would wouldn't yet you you'd you'll you're you've your yours yourself yourselves year years time times people first two three also much many even back around across part make made way ways lot lots`.split(/\s+/));

// mots longs mais très courants : on ne les propose pas comme « mots rares »
const COMMON_LONG = new Set(`absolutely academic accepted according account activity actually addition additional administration advantage advertising afternoon agreement american analysis announced anything anywhere apparently application approach approximately argument articles assessment associated attention audience authority available background basically beautiful becoming beginning behaviour believed benefits billions birthday building business campaign capacity carefully category centuries certainly challenge challenges changing children citizens classroom colleagues collection commercial commission committee communities community companies company's comparison competition completely computer concerned condition conditions conference confidence connection consider considered consumers continue continued contracts contrast contribution control conversation countries currently customers daughter decision decisions definitely democracy department described describe designed developed developing development difference different difficult direction director discovered discussion distance districts economic economy education effective efforts electricity elements emergency employees encourage energy engineering enormous environment equipment especially established estimated evening eventually everybody everyone everything evidence examples exchange existing expected expensive experience experienced experiences experiment explained families favourite financial following football foreign frequently friendly function generally generation government governments graduates happened happening headline helpful highlight hospital hospitals however hundreds important impossible improve improved including increase increased increasing independent individual individuals industry information initially instance institutions interested interesting interests internet interview introduced involved journalists knowledge language languages learning likewise location machines magazine maintain majority management marketing material materials meanwhile measures medicine membership mentioned millions ministers minister minority minutes mobile moreover mountain movement multiple national natural necessary negative neighbours newspaper normally numbers obviously official officials operation operations opinion opportunity organisation organisations organization original otherwise outcomes overall pandemic parents particular particularly partners patients payments percentage perfectly performance perhaps personal personally physical planning platform platforms pleasure policies political politicians population position positive possibility possible potential powerful practical practice pregnant presence president pressure previous previously principle priority probably problems procedure produced producing products professional professor programme programmes progress projects properly property proposed protection provided provides providing published purposes quality quarter question questions quickly realised realized recently recognise recognised recommend reduced reference regarding regional regularly relationship relatively released religious remained remember reported reporters represent republic required research researchers resources response responsible restaurant revealed sciences scientific scientists secretary security selected separate services shopping significant similar situation software solution solutions something sometimes somewhere specific standard standards starting statement statistics strategy straight strength strongly structure students studying subjects suddenly suggested supporters supported surprised survey systems teachers teaching technical techniques technology telephone television terrible themselves therefore thinking thousand thousands throughout together tomorrow tools traditional training transport treatment uniforms universities university unlikely victims violence watching weekend whatever whenever wherever whether wonderful workers yesterday`.split(/\s+/));

const ABBR = /\b(Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr|vs|etc|e\.g|i\.e|U\.S|U\.K|No|Inc|Ltd|Co|Gov|Sen|Rep)\.$/;

export function splitSentences(text) {
  const out = [];
  for (const para of text.split(/\n+/)) {
    const parts = para.match(/[^.!?]+(?:[.!?]+["”’)]*|$)/g) || [];
    let buf = '';
    for (const p of parts) {
      buf += p;
      const t = buf.trim();
      if (!t) continue;
      if (ABBR.test(t) || /\b[A-Z]\.$/.test(t) || /\d\.$/.test(t) && /^\d/.test(p)) continue;
      out.push(t);
      buf = '';
    }
    if (buf.trim()) out.push(buf.trim());
  }
  return out.filter((s) => s.split(/\s+/).length >= 4);
}

const words = (s) => (s.toLowerCase().match(/[a-z][a-z'’-]*[a-z]|[a-z]/g) || []).map((w) => w.replace(/’/g, "'"));
const stem = (w) => w.replace(/'s$/, '').replace(/(ies)$/, 'y').replace(/(sses)$/, 'ss').replace(/([^s])s$/, '$1');

/** Analyse complète d'un article ({ title, paragraphs }) */
export function analyse(article) {
  const paragraphs = article.paragraphs || String(article.text || '').split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);
  const text = paragraphs.join('\n');
  const sentences = splitSentences(text);
  const all = words(text);
  const content = all.filter((w) => w.length > 2 && !STOP.has(w));

  // fréquences (racines)
  const tf = new Map();
  for (const w of content) { const k = stem(w); tf.set(k, (tf.get(k) || 0) + 1); }
  const titleWords = new Set(words(article.title || '').filter((w) => !STOP.has(w)).map(stem));

  // phrases clés
  const scored = sentences.map((s, i) => {
    const ws = words(s).filter((w) => w.length > 2 && !STOP.has(w)).map(stem);
    const len = s.split(/\s+/).length;
    let score = ws.reduce((a, w) => a + Math.log(1 + (tf.get(w) || 0)) + (titleWords.has(w) ? 1.2 : 0), 0) / Math.sqrt(Math.max(6, ws.length));
    if (i < 3) score *= 1.25; // l'attaque d'un article résume souvent l'essentiel
    if (/\d/.test(s)) score *= 1.08;
    if (/^["“]|["”]$/.test(s) || len > 48 || len < 8) score *= 0.55; // citations, phrases trop longues/courtes
    if (/\?$/.test(s)) score *= 0.7;
    return { s, i, score };
  });
  const k = Math.max(4, Math.min(7, Math.round(sentences.length * 0.14)));
  const key = [...scored].sort((a, b) => b.score - a.score).slice(0, k).sort((a, b) => a.i - b.i).map((x) => x.s);

  // chiffres
  const figures = [];
  for (const s of sentences) {
    if (!/\d/.test(s) || /^\d{4}$/.test(s)) continue;
    if (!/\b\d[\d,.]*\s*(%|per cent|percent|million|billion|trillion|bn|m\b|km|kg|tonnes|degrees|°C|times|people|years|dollars|pounds)|[$£€]\s?\d|\b\d{2,}\b/i.test(s)) continue;
    figures.push(s.length > 220 ? s.slice(0, 217) + '…' : s);
    if (figures.length >= 4) break;
  }

  // mots-clés : mots fréquents + expressions de deux mots répétées
  const bigrams = new Map();
  for (const s of sentences) {
    const ws = words(s);
    for (let j = 0; j + 1 < ws.length; j++) {
      const [a, b] = [ws[j], ws[j + 1]];
      if (a.length < 3 || b.length < 3 || STOP.has(a) || STOP.has(b)) continue;
      const g = `${a} ${b}`;
      bigrams.set(g, (bigrams.get(g) || 0) + 1);
    }
  }
  const surface = new Map(); // racine → forme la plus fréquente
  for (const w of content) { const st = stem(w); const m = surface.get(st) || new Map(); m.set(w, (m.get(w) || 0) + 1); surface.set(st, m); }
  const best = (st) => [...(surface.get(st) || new Map([[st, 1]]))].sort((a, b) => b[1] - a[1])[0][0];
  const keywords = [
    ...[...bigrams].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([g]) => g),
    ...[...tf].filter(([w]) => w.length > 3).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([w]) => best(w)),
  ].filter((w, i, arr) => arr.findIndex((x) => x.includes(w) || w.includes(x)) === i).slice(0, 10);

  // noms propres répétés (personnes, organisations, lieux)
  const names = new Map();
  const capitalised = new Set();
  for (const s of sentences) {
    for (const m of s.matchAll(/\b([A-Z][a-z]+(?:\s+(?:of|the|for|and)\s+[A-Z][a-z]+|\s+[A-Z][a-z]+)*|[A-Z]{2,})\b/g)) {
      const n = m[1];
      if (m.index === 0 && !n.includes(' ')) continue; // simple majuscule de début de phrase
      if (STOP.has(n.toLowerCase()) || n.length < 3) continue;
      names.set(n, (names.get(n) || 0) + 1);
      for (const w of n.split(/\s+/)) capitalised.add(w.toLowerCase());
    }
  }
  const entities = [...names].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n]) => n);

  // thème
  const lowSet = new Map();
  for (const w of all) lowSet.set(w, (lowSet.get(w) || 0) + 1);
  const themeScores = THEMATIC_LISTS.filter((t) => t.keywords?.length).map((t) => ({
    id: t.id, score: t.keywords.reduce((a, kw) => a + Math.min(4, lowSet.get(kw) || 0), 0),
  })).sort((a, b) => b.score - a.score);
  const themes = themeScores.filter((t, i) => t.score >= (article.themeMin || 3) && (i === 0 || t.score >= themeScores[0].score * 0.6)).slice(0, 2).map((t) => t.id);

  // vocabulaire du lexique présent dans l'article
  const low = ' ' + all.join(' ') + ' ';
  const lexicon = [];
  for (const [kw, entry] of lexiconIndex()) {
    const pat = kw.split(/\s+/).map((p) => p.replace(/[^a-z'-]/g, '')).filter(Boolean);
    if (!pat.length) continue;
    const re = new RegExp(`\\s${pat.map((p, i) => (i === pat.length - 1 ? `${p}(?:s|es|d|ed|ing)?` : p)).join('\\s')}\\s`);
    if (re.test(low)) lexicon.push(entry);
  }
  // mots plus rares (longs, peu fréquents) qu'on pourrait vouloir apprendre
  const lexWords = new Set(lexicon.flatMap((e) => words(e.en)));
  const kwSet = new Set(keywords.flatMap((k) => k.split(' ')));
  const hard = [...new Set(content.filter((w) => w.length >= 8 && !COMMON_LONG.has(w) && !COMMON_LONG.has(stem(w)) && !lexWords.has(w) && !kwSet.has(w) && !capitalised.has(w) && !/'/.test(w)))]
    .sort((a, b) => (tf.get(stem(a)) || 0) - (tf.get(stem(b)) || 0) || b.length - a.length).slice(0, 10);

  const nWords = all.length;
  return {
    words: nWords,
    readingMin: Math.max(1, Math.round(nWords / 200)),
    avgSentence: Math.round(nWords / Math.max(1, sentences.length)),
    sentences: sentences.length,
    key, figures, keywords, entities, themes, lexicon, hard,
  };
}

/** Thème principal uniquement (pour le script d'actualité). */
export function detectTheme(article) {
  return analyse(article).themes[0] || null;
}

// ------------------------------------------------------------ longueur « une page A4 »
/** Nombre de mots qui tient sur une page A4 (texte de colle, police 11-12). */
export const A4_WORDS = 650;
const countWords = (p) => (String(p).match(/\S+/g) || []).length;

/**
 * Garde le début d'un article, paragraphes entiers, pour tenir sur une page A4.
 * Les intertitres (« ## … ») sont gardés s'ils sont suivis d'un paragraphe.
 * Renvoie { paragraphs, words, fullWords, cut }.
 */
export function a4Excerpt(paragraphs, max = A4_WORDS) {
  const body = (p) => !String(p).startsWith('## ');
  const fullWords = paragraphs.filter(body).reduce((a, p) => a + countWords(p), 0);
  if (fullWords <= max) {
    const out = [...paragraphs];
    while (out.length && !body(out.at(-1))) out.pop();
    return { paragraphs: out, words: fullWords, fullWords, cut: false };
  }
  const out = [];
  let n = 0;
  for (const p of paragraphs) {
    const w = body(p) ? countWords(p) : 0;
    if (n + w > max && n > 0) break;
    out.push(p);
    n += w;
  }
  while (out.length && !body(out.at(-1))) out.pop(); // pas d'intertitre orphelin à la fin
  return { paragraphs: out, words: n, fullWords, cut: true };
}
