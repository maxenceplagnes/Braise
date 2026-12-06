// Lexique anglais niveau prépa scientifique (colles, khôlles, concours).
// Chaque thème sert à trois choses : proposer du vocabulaire à apprendre,
// reconnaître le thème d'un article (mots-clés), et suggérer les mots utiles
// rencontrés dans un article. Format des mots : [anglais, français].

import { LISTS } from './vocab-lists.js';

const BASE = [
  {
    id: 'environment', name: 'Environnement & climat', emoji: '🌍',
    keywords: ['climate', 'warming', 'emission', 'emissions', 'carbon', 'biodiversity', 'pollution', 'species', 'drought', 'flood', 'floods', 'wildfire', 'wildfires', 'ecosystem', 'ecosystems', 'deforestation', 'plastic', 'environmental', 'greenhouse', 'heatwave', 'ocean', 'oceans', 'glacier', 'glaciers', 'sustainability', 'sustainable', 'cop', 'extinction', 'wildlife'],
    words: [
      ['global warming', 'le réchauffement climatique'], ['climate change', 'le changement climatique'],
      ['greenhouse gas', 'un gaz à effet de serre'], ['carbon footprint', "l'empreinte carbone"],
      ['to curb emissions', 'réduire / freiner les émissions'], ['fossil fuels', 'les combustibles fossiles'],
      ['renewable', 'renouvelable'], ['biodiversity loss', 'la perte de biodiversité'],
      ['an endangered species', 'une espèce menacée'], ['extinction', "l'extinction"],
      ['a drought', 'une sécheresse'], ['a flood', 'une inondation'], ['a wildfire', 'un feu de forêt'],
      ['a heatwave', 'une canicule'], ['sea-level rise', "la montée du niveau de la mer"],
      ['to melt', 'fondre'], ['deforestation', 'la déforestation'], ['waste', 'les déchets ; le gaspillage'],
      ['to recycle', 'recycler'], ['sustainable', 'durable (écologiquement)'],
      ['to tackle', 's’attaquer à (un problème)'], ['a tipping point', 'un point de bascule'],
      ['a climate sceptic', 'un climatosceptique'], ['carbon neutrality', 'la neutralité carbone'],
      ['to offset', 'compenser'], ['eco-anxiety', "l'éco-anxiété"], ['greenwashing', "l'écoblanchiment"],
      ['a pledge', 'un engagement, une promesse'],
    ],
  },
  {
    id: 'energy', name: 'Énergie', emoji: '⚡',
    keywords: ['energy', 'nuclear', 'solar', 'wind', 'oil', 'gas', 'electricity', 'grid', 'battery', 'batteries', 'hydrogen', 'reactor', 'power', 'fuel', 'turbine', 'turbines', 'coal'],
    words: [
      ['a power plant', 'une centrale électrique'], ['a nuclear reactor', 'un réacteur nucléaire'],
      ['nuclear waste', 'les déchets nucléaires'], ['solar panels', 'des panneaux solaires'],
      ['a wind turbine', 'une éolienne'], ['wind farm', 'un parc éolien'], ['the power grid', 'le réseau électrique'],
      ['a power cut / outage', 'une coupure de courant'], ['energy efficiency', "l'efficacité énergétique"],
      ['to harness', 'exploiter, capter (une énergie)'], ['hydrogen', "l'hydrogène"], ['coal', 'le charbon'],
      ['crude oil', 'le pétrole brut'], ['shale gas', 'le gaz de schiste'], ['energy security', "la sécurité énergétique"],
      ['to phase out', 'abandonner progressivement'], ['the energy transition', 'la transition énergétique'],
      ['an electric vehicle (EV)', 'un véhicule électrique'], ['a charging station', 'une borne de recharge'],
      ['storage', 'le stockage'], ['a shortage', 'une pénurie'], ['soaring prices', 'des prix qui s’envolent'],
      ['to subsidise', 'subventionner'],
    ],
  },
  {
    id: 'technology', name: 'Technologie & IA', emoji: '🤖',
    keywords: ['ai', 'artificial', 'intelligence', 'algorithm', 'algorithms', 'robot', 'robots', 'data', 'digital', 'software', 'chatgpt', 'chatbot', 'chatbots', 'internet', 'online', 'cyber', 'computer', 'computers', 'tech', 'technology', 'automation', 'smartphone', 'smartphones', 'chip', 'chips', 'quantum', 'privacy'],
    words: [
      ['artificial intelligence', "l'intelligence artificielle"], ['machine learning', "l'apprentissage automatique"],
      ['an algorithm', 'un algorithme'], ['a chatbot', 'un agent conversationnel'], ['automation', "l'automatisation"],
      ['to replace', 'remplacer'], ['a breakthrough', 'une avancée majeure'], ['cutting-edge', 'de pointe'],
      ['data', 'les données'], ['privacy', 'la vie privée'], ['surveillance', 'la surveillance'],
      ['a data breach', 'une fuite de données'], ['cybersecurity', 'la cybersécurité'], ['a hacker', 'un pirate informatique'],
      ['a semiconductor / chip', 'un semi-conducteur / une puce'], ['a device', 'un appareil'],
      ['to upgrade', 'mettre à niveau'], ['the digital divide', 'la fracture numérique'],
      ['a tech giant', 'un géant de la tech'], ['a start-up', 'une jeune pousse'], ['deepfake', 'un hypertrucage'],
      ['bias', 'un biais'], ['to regulate', 'réglementer'], ['accountability', 'la responsabilité (rendre des comptes)'],
      ['quantum computing', "l'informatique quantique"], ['to unleash', 'libérer, déchaîner'], ['a threat', 'une menace'],
    ],
  },
  {
    id: 'science', name: 'Sciences & recherche', emoji: '🔬',
    keywords: ['research', 'researchers', 'scientists', 'scientist', 'study', 'experiment', 'physics', 'space', 'nasa', 'telescope', 'discovery', 'laboratory', 'lab', 'mars', 'moon', 'satellite', 'satellites', 'astronomers', 'particle', 'genome', 'evidence'],
    words: [
      ['a researcher', 'un chercheur'], ['a study', 'une étude'], ['findings', 'les résultats (d’une étude)'],
      ['evidence', 'les preuves, les données'], ['a peer-reviewed paper', 'un article évalué par les pairs'],
      ['a hypothesis', 'une hypothèse'], ['to carry out an experiment', 'mener une expérience'], ['a sample', 'un échantillon'],
      ['to measure', 'mesurer'], ['accuracy', 'la précision'], ['a breakthrough', 'une percée'],
      ['funding', 'le financement'], ['a grant', 'une subvention (de recherche)'], ['space exploration', "l'exploration spatiale"],
      ['a spacecraft', 'un vaisseau spatial'], ['to launch', 'lancer'], ['an orbit', 'une orbite'],
      ['gravity', 'la gravité, la pesanteur'], ['a telescope', 'un télescope'], ['a particle accelerator', 'un accélérateur de particules'],
      ['gene editing', "l'édition génétique"], ['to test', 'tester'], ['reliable', 'fiable'], ['a flaw', 'un défaut'],
      ['scientific integrity', "l'intégrité scientifique"], ['the scientific method', 'la démarche scientifique'],
    ],
  },
  {
    id: 'health', name: 'Santé', emoji: '🩺',
    keywords: ['health', 'disease', 'diseases', 'patients', 'patient', 'vaccine', 'vaccines', 'virus', 'pandemic', 'covid', 'hospital', 'hospitals', 'doctors', 'medical', 'cancer', 'obesity', 'mental', 'drug', 'drugs', 'treatment', 'nhs'],
    words: [
      ['a disease', 'une maladie'], ['an outbreak', 'une épidémie, une flambée'], ['a pandemic', 'une pandémie'],
      ['a vaccine', 'un vaccin'], ['to be vaccinated', 'être vacciné'], ['a treatment', 'un traitement'],
      ['a cure', 'un remède, une guérison'], ['healthcare', 'les soins de santé'], ['a GP', 'un médecin généraliste'],
      ['a surgeon', 'un chirurgien'], ['a ward', 'un service hospitalier'], ['life expectancy', "l'espérance de vie"],
      ['mental health', 'la santé mentale'], ['burnout', "l'épuisement professionnel"], ['obesity', "l'obésité"],
      ['an addiction', 'une addiction'], ['to recover', 'se rétablir'], ['side effects', 'des effets secondaires'],
      ['a shortage of doctors', 'une pénurie de médecins'], ['medical deserts', 'les déserts médicaux'],
      ['ageing population', 'le vieillissement de la population'], ['to prevent', 'prévenir, empêcher'],
      ['public health', 'la santé publique'], ['wellbeing', 'le bien-être'], ['antibiotic resistance', "l'antibiorésistance"],
    ],
  },
  {
    id: 'politics', name: 'Politique & démocratie', emoji: '🏛️',
    keywords: ['election', 'elections', 'vote', 'voters', 'president', 'government', 'parliament', 'democracy', 'democratic', 'republican', 'republicans', 'democrats', 'congress', 'senate', 'minister', 'policy', 'policies', 'campaign', 'trump', 'labour', 'conservative', 'conservatives', 'populism', 'populist', 'law', 'court'],
    words: [
      ['a general election', 'des élections législatives'], ['to run for office', 'se présenter à une élection'],
      ['a candidate', 'un candidat'], ['a voter', 'un électeur'], ['turnout', 'le taux de participation'],
      ['a ballot', 'un bulletin, un scrutin'], ['a landslide victory', 'une victoire écrasante'], ['a polling station', 'un bureau de vote'],
      ['a poll', 'un sondage'], ['the government', 'le gouvernement'], ['a bill', 'un projet de loi'], ['to pass a law', 'adopter une loi'],
      ['to repeal', 'abroger'], ['the opposition', "l'opposition"], ['a lawmaker', 'un législateur'],
      ['a spokesperson', 'un porte-parole'], ['to resign', 'démissionner'], ['a scandal', 'un scandale'],
      ['populism', 'le populisme'], ['polarisation', 'la polarisation'], ['a swing state', 'un État pivot'],
      ['the Supreme Court', 'la Cour suprême'], ['the House of Commons', 'la Chambre des communes'],
      ['free speech', "la liberté d'expression"], ['the rule of law', "l'État de droit"], ['a referendum', 'un référendum'],
      ['to overturn', 'annuler, renverser'], ['a protest', 'une manifestation'],
    ],
  },
  {
    id: 'economy', name: 'Économie & travail', emoji: '💼',
    keywords: ['economy', 'economic', 'inflation', 'market', 'markets', 'jobs', 'workers', 'unemployment', 'wages', 'trade', 'tariffs', 'tariff', 'growth', 'recession', 'companies', 'company', 'business', 'tax', 'taxes', 'bank', 'debt', 'prices', 'gdp', 'employment'],
    words: [
      ['growth', 'la croissance'], ['a recession', 'une récession'], ['inflation', "l'inflation"],
      ['the cost of living', 'le coût de la vie'], ['wages', 'les salaires'], ['a pay rise', 'une augmentation de salaire'],
      ['unemployment', 'le chômage'], ['to lay off', 'licencier (économique)'], ['to hire', 'embaucher'],
      ['a strike', 'une grève'], ['a trade union', 'un syndicat'], ['working conditions', 'les conditions de travail'],
      ['remote work', 'le télétravail'], ['the gig economy', "l'économie des petits boulots"], ['a tariff', 'un droit de douane'],
      ['a trade war', 'une guerre commerciale'], ['supply chain', "la chaîne d'approvisionnement"], ['to outsource', 'délocaliser, externaliser'],
      ['a shareholder', 'un actionnaire'], ['profit', 'le bénéfice'], ['a tax break', 'un allègement fiscal'],
      ['public debt', 'la dette publique'], ['interest rates', "les taux d'intérêt"], ['the stock market', 'la Bourse'],
      ['to thrive', 'prospérer'], ['to struggle', 'avoir du mal, peiner'], ['a living wage', 'un salaire décent'],
    ],
  },
  {
    id: 'society', name: 'Société & inégalités', emoji: '🤝',
    keywords: ['inequality', 'inequalities', 'poverty', 'women', 'gender', 'racism', 'discrimination', 'immigration', 'migrants', 'migrant', 'refugees', 'housing', 'homeless', 'rights', 'equality', 'minority', 'minorities', 'feminism', 'diversity', 'community', 'families', 'children'],
    words: [
      ['inequality', "l'inégalité"], ['poverty', 'la pauvreté'], ['the poverty line', 'le seuil de pauvreté'],
      ['the wealth gap', "l'écart de richesse"], ['the gender pay gap', "l'écart salarial hommes-femmes"],
      ['equal opportunities', "l'égalité des chances"], ['discrimination', 'la discrimination'], ['racism', 'le racisme'],
      ['a minority', 'une minorité'], ['civil rights', 'les droits civiques'], ['an asylum seeker', "un demandeur d'asile"],
      ['a refugee', 'un réfugié'], ['immigration', "l'immigration"], ['to integrate', "(s')intégrer"],
      ['homelessness', 'le sans-abrisme'], ['affordable housing', 'le logement abordable'], ['welfare', "l'aide sociale"],
      ['the welfare state', "l'État-providence"], ['social mobility', "la mobilité sociale"], ['a glass ceiling', 'un plafond de verre'],
      ['to empower', "donner les moyens d'agir"], ['a backlash', 'un retour de bâton'], ['a stereotype', 'un stéréotype'],
      ['to fight against', 'lutter contre'], ['crime rate', 'le taux de criminalité'], ['gun control', 'le contrôle des armes à feu'],
    ],
  },
  {
    id: 'media', name: 'Médias & réseaux sociaux', emoji: '📱',
    keywords: ['media', 'social', 'tiktok', 'facebook', 'instagram', 'twitter', 'youtube', 'misinformation', 'disinformation', 'news', 'journalism', 'journalists', 'platform', 'platforms', 'influencers', 'influencer', 'screen', 'screens', 'content', 'users'],
    words: [
      ['social media', 'les réseaux sociaux'], ['a platform', 'une plateforme'], ['a user', 'un utilisateur'],
      ['an influencer', 'un influenceur'], ['to go viral', 'devenir viral, faire le buzz'], ['fake news', 'les fausses informations'],
      ['misinformation', 'la désinformation (involontaire)'], ['disinformation', 'la désinformation (délibérée)'],
      ['fact-checking', 'la vérification des faits'], ['a newspaper', 'un journal'], ['a headline', 'un gros titre'],
      ['a journalist', 'un journaliste'], ['press freedom', 'la liberté de la presse'], ['an echo chamber', 'une chambre d’écho'],
      ['screen time', "le temps d'écran"], ['addictive', 'addictif'], ['to scroll', 'faire défiler'],
      ['a filter bubble', 'une bulle de filtres'], ['online harassment', 'le cyberharcèlement'], ['content moderation', 'la modération des contenus'],
      ['to ban', 'interdire'], ['a post', 'une publication'], ['the mainstream media', 'les grands médias'],
      ['to spread', 'propager'], ['a conspiracy theory', 'une théorie du complot'], ['bias', 'la partialité'],
    ],
  },
  {
    id: 'geopolitics', name: 'Géopolitique & conflits', emoji: '🌐',
    keywords: ['war', 'ukraine', 'russia', 'china', 'military', 'nato', 'israel', 'gaza', 'conflict', 'troops', 'sanctions', 'nuclear', 'weapons', 'peace', 'invasion', 'army', 'diplomatic', 'diplomacy', 'ceasefire', 'un', 'border', 'terrorism'],
    words: [
      ['a conflict', 'un conflit'], ['a war', 'une guerre'], ['a ceasefire', 'un cessez-le-feu'], ['a peace deal', 'un accord de paix'],
      ['troops', 'des troupes'], ['an invasion', 'une invasion'], ['an ally', 'un allié'], ['sanctions', 'des sanctions'],
      ['a superpower', 'une superpuissance'], ['to escalate', 'dégénérer, s’intensifier'], ['a threat', 'une menace'],
      ['weapons', 'des armes'], ['nuclear deterrence', 'la dissuasion nucléaire'], ['a border', 'une frontière'],
      ['sovereignty', 'la souveraineté'], ['a refugee crisis', 'une crise des réfugiés'], ['humanitarian aid', "l'aide humanitaire"],
      ['a summit', 'un sommet'], ['to negotiate', 'négocier'], ['a treaty', 'un traité'], ['terrorism', 'le terrorisme'],
      ['the United Nations', "l'Organisation des Nations unies"], ['NATO', "l'OTAN"], ['a casualty', 'une victime (blessé ou tué)'],
      ['to withdraw', 'se retirer'], ['tensions', 'des tensions'], ['soft power', 'la puissance douce, l’influence'],
    ],
  },
  {
    id: 'education', name: 'Éducation & jeunesse', emoji: '🎓',
    keywords: ['school', 'schools', 'students', 'student', 'university', 'universities', 'education', 'teachers', 'teacher', 'pupils', 'exam', 'exams', 'learning', 'college', 'degree', 'young', 'youth', 'teenagers'],
    words: [
      ['a pupil', 'un élève'], ['a student', 'un étudiant'], ['a degree', 'un diplôme universitaire'],
      ['tuition fees', 'les frais de scolarité'], ['a student loan', 'un prêt étudiant'], ['to graduate', "obtenir son diplôme"],
      ['higher education', "l'enseignement supérieur"], ['a state school', 'une école publique'], ['a private school', 'une école privée'],
      ['to drop out', 'abandonner ses études'], ['to cheat', 'tricher'], ['an exam / to sit an exam', 'un examen / passer un examen'],
      ['to fail', 'échouer, rater'], ['to pass', 'réussir (un examen)'], ['skills', 'les compétences'],
      ['lifelong learning', 'la formation tout au long de la vie'], ['a scholarship', 'une bourse (au mérite)'],
      ['peer pressure', 'la pression des pairs'], ['teenagers', 'les adolescents'], ['Gen Z', 'la génération Z'],
      ['to bully', 'harceler, brutaliser'], ['academic achievement', 'la réussite scolaire'], ['a curriculum', 'un programme scolaire'],
      ['STEM', 'les filières scientifiques'], ['an internship', 'un stage'],
    ],
  },
  {
    id: 'colle', name: 'Expressions de colle', emoji: '🎤',
    keywords: [],
    words: [
      ['The article under study is entitled…', "L'article étudié s'intitule…"], ['It was published in… on…', 'Il a été publié dans… le…'],
      ['It deals with / It focuses on…', 'Il traite de / Il porte sur…'], ['The journalist points out that…', 'Le journaliste souligne que…'],
      ['According to the author,…', "Selon l'auteur,…"], ['To begin with / First of all', 'Pour commencer / Tout d’abord'],
      ['Moreover / Furthermore', 'De plus / En outre'], ['However / Nevertheless', 'Cependant / Néanmoins'],
      ['Whereas / While', 'Alors que (opposition)'], ['As a result / Consequently', 'Par conséquent'],
      ['That is why…', "C'est pourquoi…"], ['On the one hand… on the other hand…', "D'un côté… de l'autre…"],
      ['To what extent…?', 'Dans quelle mesure…?'], ['This raises the question of…', 'Cela soulève la question de…'],
      ['It is worth noting that…', 'Il convient de noter que…'], ['To put it in a nutshell / In short', 'En résumé / Bref'],
      ['As far as I am concerned,…', 'En ce qui me concerne,…'], ['I strongly believe that…', 'Je suis convaincu que…'],
      ['It goes without saying that…', 'Il va sans dire que…'], ['A case in point is…', 'Un bon exemple en est…'],
      ['To draw a parallel with…', 'Pour faire un parallèle avec…'], ['This is a double-edged sword.', "C'est une arme à double tranchant."],
      ['To sum up / To conclude,…', 'Pour résumer / Pour conclure,…'], ['In the long run', 'À long terme'],
      ['The bottom line is that…', "L'essentiel, c'est que…"], ['I would like to open up the debate on…', "J'aimerais élargir le débat sur…"],
    ],
  },
  {
    id: 'false-friends', name: 'Faux amis', emoji: '⚠️',
    keywords: [],
    words: [
      ['actually', 'en fait (≠ actuellement : currently)'], ['eventually', 'finalement (≠ éventuellement : possibly)'],
      ['to pretend', 'faire semblant (≠ prétendre : to claim)'], ['sensible', 'raisonnable (≠ sensible : sensitive)'],
      ['library', 'une bibliothèque (≠ librairie : bookshop)'], ['a lecture', 'un cours magistral (≠ lecture : reading)'],
      ['to attend', 'assister à (≠ attendre : to wait)'], ['to achieve', 'accomplir (≠ achever : to complete)'],
      ['a journey', 'un voyage (≠ journée : day)'], ['to resume', 'reprendre (≠ résumer : to sum up)'],
      ['a résumé (US)', 'un CV'], ['currently', 'actuellement'], ['a location', 'un lieu (≠ location : rental)'],
      ['to support', 'soutenir (≠ supporter : to bear, to stand)'], ['a novel', 'un roman (≠ nouvelle : short story)'],
      ['a delay', 'un retard (≠ délai : deadline)'], ['to injure', 'blesser (≠ injurier : to insult)'],
      ['an issue', 'un problème, une question (≠ issue : outcome / exit)'], ['to deceive', 'tromper (≠ décevoir : to disappoint)'],
      ['a preservative', 'un conservateur (alimentaire)'], ['efficient', 'efficace, performant (≠ efficient)'],
      ['a grade', 'une note (≠ grade : rank)'], ['to pass an exam', "réussir un examen (≠ passer : to sit / take)"],
    ],
  },
];

const parseWords = (txt) => txt.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf('|'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; });

export const GROUPS = [
  { id: 'mix', name: 'Listes mélangées (tous thèmes confondus)' },
  { id: 'actu', name: 'Thèmes d’actualité' },
  { id: 'civi', name: 'Civilisation' },
  { id: 'sciences', name: 'Sciences & technique' },
  { id: 'langue', name: 'Outils pour s’exprimer' },
];

const THEMATIC = [
  ...BASE.map((t) => ({ ...t, group: ['colle', 'false-friends'].includes(t.id) ? 'langue' : t.id === 'science' ? 'sciences' : 'actu' })),
  ...LISTS.map((l) => ({ ...l, words: parseWords(l.words) })),
];

// Listes mélangées : tous les thèmes confondus, dans un ordre aléatoire (mais le même
// pour tout le monde), pour réviser beaucoup de mots sans rester sur un seul sujet.
const MIX_SIZE = 150;
function mixLists() {
  const seen = new Set();
  const all = [];
  for (const t of THEMATIC) {
    if (t.id === 'colle') continue; // phrases toutes faites pour la colle, pas du vocabulaire
    for (const [en, fr] of t.words) {
      const k = en.toLowerCase();
      if (!seen.has(k)) { seen.add(k); all.push([en, fr, t.id]); }
    }
  }
  // mélange déterministe (graine fixe)
  let x = 20262027;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const n = Math.round(all.length / MIX_SIZE);
  const size = Math.ceil(all.length / n);
  const out = [];
  for (let i = 0; i < n; i++) out.push({ id: `mix-${i + 1}`, name: `Mélange n°${i + 1}`, emoji: '🎲', group: 'mix', mix: true, words: all.slice(i * size, (i + 1) * size) });
  out.push({ id: 'mix-all', name: 'Tout le vocabulaire', emoji: '🌍', group: 'mix', mix: true, words: all });
  return out;
}

export const MIXES = mixLists();
export const THEMES = [...THEMATIC, ...MIXES];
/** Listes thématiques seulement (sans les mélanges). */
export const THEMATIC_LISTS = THEMATIC;

export const THEME_BY_ID = Object.fromEntries(THEMES.map((t) => [t.id, t]));

/** Index « forme anglaise simplifiée » → entrée, pour repérer les mots du lexique dans un texte. */
let LEX = null;
export function lexiconIndex() {
  if (LEX) return LEX;
  const idx = new Map();
  // vocabulaire thématique seulement (pas les mots de liaison, chiffres, maths…)
  for (const t of THEMATIC) {
    if (t.group === 'langue' || t.id === 'stem' || t.id === 'colle') continue;
    for (const [en, fr] of t.words) {
      const key = en.toLowerCase().replace(/^(a|an|the|to)\s+/, '').replace(/\s*\(.*?\)\s*/g, ' ').split(/\s*\/\s*/)[0].trim();
      if (/^(the |a |an )?[A-Z]/.test(en)) continue; // noms propres
      if (key.length >= 3 && !/[…?]/.test(key) && !idx.has(key)) idx.set(key, { en, fr, theme: t.id });
    }
  }
  return (LEX = idx);
}
