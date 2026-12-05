// Fabrique une fiche de colle à partir d'un article, sans IA : analyse statistique
// du texte (textkit), règles simples et banques de phrases (data/colle.js), en
// suivant la méthode : introduction → compte rendu → transition → commentaire → conclusion.
import { analyse, splitSentences } from './textkit.js';
import {
  ISSUES, PLANS, PHRASES, PITFALLS, THEME_VERBS, REPORTING_VERBS, OUTLETS, COUNTRIES,
  EXAMPLES, FOLLOW_UPS, OPINION_CUES, HOOK_CUES, AXES,
} from '../data/colle.js';
import { THEME_BY_ID } from '../data/vocab.js';

function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function pickN(list, n, r) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}

export const outletOf = (source) => OUTLETS.find((o) => o.re.test(source || '')) || null;

export function englishDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d)) return null;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** « Jane Doe, University of Leeds » → { name, from } */
function splitAuthor(a) {
  const i = a.indexOf(',');
  return i < 0 ? { name: a.trim(), from: null } : { name: a.slice(0, i).trim(), from: a.slice(i + 1).trim() };
}

function sentenceCase(text, phrase) {
  const m = text.match(new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'));
  return m ? m[0] : phrase;
}

/**
 * article : { title, paragraphs, source, published, authors, url }
 * Retourne tout ce qu'il faut pour préparer la colle.
 */
export function buildColle(article, seed = 1) {
  const r = rng(seed);
  const body = (article.paragraphs || []).filter((p) => !p.startsWith('## '));
  const text = body.join('\n');
  const a = analyse({ title: article.title, paragraphs: body });
  const sentences = splitSentences(text);
  const theme = a.themes[0] || null;
  const themeInfo = theme ? THEME_BY_ID[theme] : null;
  const outlet = outletOf(article.source);
  const date = englishDate(article.published);
  const authors = (article.authors || []).map(splitAuthor);

  // nature : opinion ou information
  const opinionHits = (text.match(OPINION_CUES) || []).length;
  const firstPerson = (text.match(/\b(I|my|I'm|I've)\b/g) || []).length;
  const per1000 = (opinionHits / Math.max(1, a.words)) * 1000;
  const nature = firstPerson >= 4 || per1000 > 9
    ? { id: 'opinion', en: 'an opinion piece', fr: 'article d’opinion', why: `${firstPerson ? `${firstPerson} emplois de « I / my »` : 'beaucoup de modaux (should, must…)'} : l’auteur défend un point de vue.` }
    : { id: 'news', en: 'a news article', fr: 'article d’information', why: 'Ton plutôt neutre et factuel : il rapporte des faits, des études, des témoignages.' };
  if (outlet?.name === 'The Conversation') nature.why += ' Sur The Conversation, l’auteur est un universitaire qui explique ses recherches : informatif, mais souvent avec une prise de position argumentée.';

  // pays du monde anglophone évoqués
  const countries = COUNTRIES.map((c) => ({ ...c, n: (text.match(c.re) || []).length })).filter((c) => c.n >= 2).sort((x, y) => y.n - x.n);
  const focus = countries[0] || null;

  // accroche : repère d'actualité
  const hookSentence = sentences.slice(0, 12).find((s) => HOOK_CUES.test(s)) || null;

  // sujet (pour « It deals with … »)
  const topicRaw = a.keywords[0] || (themeInfo ? themeInfo.name : 'this issue');
  const topic = sentenceCase(text, topicRaw);
  const verbs = pickN(THEME_VERBS, 3, r);

  // introduction rédigée (modèle)
  const by = authors.length
    ? `It was written by ${authors.map((x) => x.name).join(' and ')}${authors[0].from ? `, from ${authors[0].from.replace(/^(The )?/, (m) => (/^(University|Institute|College|School)/.test(authors[0].from) ? 'the ' : m))}` : ''}`
    : null;
  const intro = [
    `This ${nature.id === 'opinion' ? 'opinion piece' : 'article'}, entitled “${article.title}”, was published ${outlet ? `in ${outlet.name}` : article.source ? `in ${article.source}` : ''}${date ? ` on ${date}` : ''}.`.replace(/ +/g, ' ').replace(' .', '.'),
    by ? `${by}${outlet?.name === 'The Conversation' ? ', an academic, which gives the article an expert point of view.' : '.'}` : null,
    outlet ? `${outlet.name} is ${outlet.desc}, which ${outlet.name === 'The Conversation' ? 'means the article is meant to make research accessible to a wide audience' : 'may shed light on its point of view'}.` : null,
    `It ${verbs[0]} ${/ of$/.test(verbs[0]) || /^(the|a|an) /i.test(topic) ? topic : `the issue of ${topic}`}${focus ? ` in ${focus.name}` : ''}.`,
  ].filter(Boolean);

  // compte rendu non linéaire : idées classées par axe
  const scored = a.key;
  const pool = [...new Set([...scored, ...a.figures])];
  const axes = AXES.map((ax) => ({ ...ax, items: [] }));
  for (const s of pool) {
    const ax = axes.find((x) => x.id !== 'facts' && x.re.test(s)) || (axes[0].re.test(s) ? axes[0] : null) || axes[0];
    if (ax.items.length < 4) ax.items.push(s);
  }
  const summaryAxes = axes.filter((x) => x.items.length);

  // phrase marquante → problématique
  const strong = /\b(must|should|never|crisis|threat|urgent|crucial|fail|failed|danger|dangerous|unprecedented|alarming|key|essential|myth|wrong|right)\b/i;
  const quotes = sentences
    .map((s, i) => ({ s, i, w: s.split(/\s+/).length }))
    .filter((x) => x.w >= 10 && x.w <= 40 && (strong.test(x.s) || /["“”]/.test(x.s)))
    .slice(0, 6);
  const quote = quotes.length ? quotes[Math.floor(r() * Math.min(3, quotes.length))].s : a.key[a.key.length - 1] || null;

  // problématiques
  const main = pickN(ISSUES[theme] || ISSUES.general, 1, r);
  const bank = [...(ISSUES[theme] || []), ...(a.themes[1] ? ISSUES[a.themes[1]] || [] : [])].filter((q) => !main.includes(q));
  const issues = [
    ...main, ...pickN(bank, 1, r),
    focus && focus.id !== 'uk'
      ? `Is the situation described in ${focus.name} specific to this country, or is it shared by other English-speaking countries?`
      : focus?.id === 'uk' ? 'Is this a specifically British issue, or does it echo debates in the United States and elsewhere?' : pickN(ISSUES.general, 1, r)[0],
    quote ? `The author writes: “${quote.length > 160 ? quote.slice(0, 157) + '…' : quote}” To what extent do you agree?` : null,
  ].filter(Boolean);

  // plans (le premier adapté à la nature de l'article)
  const plans = nature.id === 'opinion' ? [PLANS[1], ...pickN(PLANS.filter((p) => p !== PLANS[1]), 1, r)] : [PLANS[0], ...pickN(PLANS.slice(1), 1, r)];

  // regard critique sur l'argumentation
  const nStudies = (text.match(/\b(study|studies|survey|report|research|data|analysis|poll)\b/gi) || []).length;
  const nQuotes = (text.match(/[“"][^”"]{15,}[”"]/g) || []).length;
  const nFigures = (text.match(/\b\d[\d,.]*\s*(%|per cent|percent|million|billion)/gi) || []).length;
  const hedges = (text.match(/\b(may|might|could|perhaps|possibly|suggests?|likely|unclear)\b/gi) || []).length;
  const critique = [
    nStudies + nFigures >= 5 ? `L’article s’appuie sur des données (${nFigures} chiffres, ${nStudies} mentions d’études ou d’enquêtes) : les arguments sont étayés. Les sources sont-elles toutes citées ?` : `Peu de données chiffrées (${nFigures}) : l’argumentation repose sur des exemples ou des avis. Est-ce suffisant ?`,
    nQuotes >= 2 ? `${nQuotes} citations : qui parle ? Donne-t-on la parole à tous les camps ?` : 'Presque pas de citations : un seul point de vue est donné. Lequel manque ?',
    hedges >= 8 ? `Beaucoup de prudence (may, could, likely… ×${hedges}) : l’auteur nuance, les conséquences restent hypothétiques.` : 'Peu de nuances : le ton est assuré. L’auteur généralise-t-il trop vite ?',
    focus ? `Centré sur ${focus.fr} : tes parallèles avec d’autres pays anglophones (ou d’autres époques) seront bienvenus.` : 'Aucun pays n’est mis en avant : situe toi-même le phénomène dans le monde anglophone.',
  ];

  // angles de commentaire proposés par la méthode
  const angles = [
    { t: 'Ta réaction', d: 'Ce qui rend l’article marquant, révélateur, surprenant, choquant… et pourquoi. Une porte d’entrée vers l’analyse, pas un simple ressenti.', en: 'What struck me most in this article is… / I found it particularly revealing that…' },
    { t: 'Des parallèles', d: focus ? `Le même phénomène existe-t-il ailleurs que ${focus.fr === 'États-Unis' ? 'aux' : 'en'} ${focus.fr} ? À une autre époque ? Avec quelles différences, et pourquoi ?` : 'Dans d’autres pays anglophones ? À d’autres époques ? Similitudes, variations, réactions différentes : pourquoi ?', en: 'This is reminiscent of… / A similar phenomenon can be observed in…' },
    { t: 'Ce que l’article révèle', d: 'Ce qu’il dit du monde anglophone, de sa diversité et de son évolution.', en: 'This article sheds light on… / It is symptomatic of…' },
    { t: 'Les arguments et l’approche', d: 'Validité et pertinence des arguments et des exemples ; démarche du journaliste ; un point de vue alternatif argumenté.', en: 'The author’s argument is convincing insofar as… / However, one may object that…' },
    { t: 'Une phrase marquante', d: 'Pars d’un passage fort qui soulève la question de ta problématique.', en: 'The sentence “…” raises a key question: …' },
  ];

  const examples = [...(EXAMPLES[theme] || []), ...(a.themes[1] ? EXAMPLES[a.themes[1]] || [] : [])].slice(0, 5);

  // conclusion et entretien
  const openQ = pickN([...(ISSUES[theme] || []), ...ISSUES.general].filter((q) => !issues.includes(q)), 1, r)[0];
  const followUps = pickN(FOLLOW_UPS, 5, r).map((q) => q.replace('You said that … Could you develop this idea?', `You mentioned ${topic}. Could you develop this idea?`));
  const reporting = pickN(REPORTING_VERBS, 5, r);

  // texte modèle complet (exemple, à ne pas apprendre par cœur)
  const lead = article.authors?.length ? 'the author' : 'the journalist';
  const ideas = summaryAxes.flatMap((ax) => ax.items.slice(0, 2));
  // noms propres : mots écrits avec une majuscule en milieu de phrase
  const midCap = new Set([...text.matchAll(/[a-z,;:'’”)] +([A-Z][a-z']+)/g)].map((m) => m[1]));
  const lowerFirst = (str) => {
    const w = str?.match(/^[A-Z][a-z']*\b/)?.[0];
    if (!w || w === 'I' || midCap.has(w)) return str || '';
    return w.toLowerCase() + str.slice(w.length);
  };
  const sayThat = (s, i) => (/\b(argue|argues|say|says|said|claim|claims|according to|believe|believes|warn|warns)\b/i.test(s) ? 'the article reports that' : `${lead} ${reporting[i % reporting.length]}${/that$/.test(reporting[i % reporting.length]) ? '' : ' that'}`);
  const model = [
    { part: 'Introduction', lines: intro },
    {
      part: 'Compte rendu',
      lines: ideas.slice(0, 5).map((s, i, arr) => `${i === arr.length - 1 && i > 1 ? 'Finally' : ['First', 'Then', 'Moreover', 'In addition'][i]}, ${sayThat(s, i)} ${lowerFirst(s)}`),
      note: 'Phrases de l’article : à reformuler avec tes mots à l’oral.',
    },
    { part: 'Transition', lines: [`This article raises a broader question: ${issues[0]}`, `To answer it, I will first ${plans[0].say[0]}, then ${plans[0].say[1]}, and finally ${plans[0].say[2]}.`] },
    { part: 'Commentaire', lines: plans[0].parts.map((p, i) => `${['I', 'II', 'III'][i]}. ${p}`) },
    { part: 'Conclusion', lines: [`All in all, ${lead === 'the author' ? 'the author' : 'the journalist'} shows that ${lowerFirst((a.key[0] || '').replace(/\.$/, ''))}.`, `One question remains open: ${openQ}`] },
  ];

  return {
    analysis: a, theme, themeInfo, outlet, date, authors, nature, countries, focus,
    hookSentence, topic, verbs, intro, summaryAxes, references: a.entities, quote, issues, plans,
    critique, angles, examples, openQ, followUps, reporting, model,
    phrases: PHRASES, pitfalls: PITFALLS,
  };
}
