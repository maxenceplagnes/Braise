// Données de la colle d'anglais : grille de notation par défaut (modifiable dans
// l'appli), banques de problématiques par thème, plans types et expressions.

// Méthode des colles (préparation 20 min, présentation 10 min) et grille
// d'auto-évaluation. Le barème est indicatif : il se modifie dans l'appli.
export const DEFAULT_SHEET = {
  name: 'Colle d’anglais — MPSI',
  prepMin: 20,
  talkMin: 10,
  // découpage conseillé des 20 minutes de préparation
  prep: [
    { label: 'Double lecture, crayon en main', min: 5, tip: 'Annote, repère le paratexte, les idées clés, les chiffres, une phrase marquante.' },
    { label: 'Notes pour l’introduction', min: 3, tip: 'Accroche (pourquoi cet article maintenant ?), paratexte, nature, thème.' },
    { label: 'Plan du compte rendu', min: 5, tip: 'En bullet points, pas de phrases rédigées. Regroupe les idées.' },
    { label: 'Plan détaillé du commentaire', min: 6, tip: 'Problématique + 2 ou 3 axes, avec des exemples du monde anglophone.' },
    { label: 'Brève conclusion', min: 1, tip: 'Un bilan + une ouverture qui lance l’entretien.' },
  ],
  // durées visées pendant les 10 minutes (en secondes)
  talk: [
    { id: 'intro', label: 'Introduction', sec: 75, hint: '1 min – 1 min 30' },
    { id: 'summary', label: 'Compte rendu', sec: 195, hint: '3 – 4 min' },
    { id: 'comment', label: 'Transition + commentaire', sec: 290, hint: '5 – 6 min' },
    { id: 'conclusion', label: 'Conclusion', sec: 40, hint: '1 min max' },
  ],
  criteria: [
    { id: 'intro', label: 'Introduction', max: 3, tips: [
      'Accroche : le contexte immédiat (événement, évolution, nouveauté…) qui justifie l’article.',
      'Paratexte exploité, pas seulement lu : lectorat, point de vue, date reliée au contexte.',
      'Nature de l’article : news article ou opinion piece ?',
      'Thème / débat : raises the problem of, tackles the issue of, focuses on…',
      'Pas d’annonce de plan stéréotypée.',
    ] },
    { id: 'summary', label: 'Compte rendu', max: 4, tips: [
      '3 à 4 minutes, organisé et non linéaire.',
      'Aucun commentaire personnel.',
      'Reformuler pour montrer qu’on a compris l’explicite et l’implicite.',
      'Expliciter les références culturelles, sans prendre position.',
    ] },
    { id: 'transition', label: 'Transition & problématique', max: 2, tips: [
      'Une vraie problématique, d’où découle le plan.',
      'Éviter « Now I would like to make a few comments ».',
      'Annoncer ici les points du commentaire.',
    ] },
    { id: 'comment', label: 'Commentaire', max: 5, tips: [
      '5 à 6 minutes, structuré et organisé.',
      'Réaction argumentée, parallèles (autres pays anglophones, autres époques).',
      'Ce que l’article révèle du monde anglophone.',
      'Interroger les arguments et l’approche du journaliste ; point de vue alternatif.',
      'Exemples précis du monde anglophone, sans « plaquer du cours ».',
    ] },
    { id: 'conclusion', label: 'Conclusion', max: 1, tips: [
      'Courte (1 min max) : un bilan sans répéter.',
      'Une ouverture ou une question en suspens pour l’entretien.',
    ] },
    { id: 'lang', label: 'Langue & prononciation', max: 3, tips: [
      'Langue riche et relativement spontanée : parler à partir de notes.',
      'Correction grammaticale, vocabulaire précis, prononciation (ex. Guardian : le « u » est muet).',
    ] },
    { id: 'talk', label: 'Entretien', max: 2, tips: [
      'Souple et réactif aux perches tendues.',
      'Développer, ouvrir le champ de la réflexion, argumenter.',
    ] },
  ],
};

// Verbes pour présenter le thème (introduction)
export const THEME_VERBS = ['raises the problem of', 'tackles the issue of', 'deals with', 'focuses on', 'examines', 'challenges the perception of', 'sheds light on'];

// Verbes de compte rendu (pour varier « the author says »)
export const REPORTING_VERBS = ['points out', 'argues', 'claims', 'stresses', 'highlights', 'underlines', 'warns that', 'deplores', 'acknowledges', 'suggests', 'contends', 'reports'];

// Journaux et médias : lectorat et orientation (pour exploiter le paratexte)
export const OUTLETS = [
  { re: /the conversation/i, name: 'The Conversation', desc: 'a non-profit news website where academics write about their research for the general public', fr: 'site d’information à but non lucratif : des universitaires écrivent pour le grand public, articles republiés librement (Creative Commons).' },
  { re: /guardian/i, name: 'The Guardian', desc: 'a British centre-left daily newspaper', fr: 'quotidien britannique de centre gauche.', say: 'The GAR-dian (le « u » est muet)' },
  { re: /\bobserver\b/i, name: 'The Observer', desc: 'a British centre-left Sunday newspaper', fr: 'hebdomadaire du dimanche britannique, centre gauche.' },
  { re: /\bthe times\b|^times$/i, name: 'The Times', desc: 'a British centre-right daily newspaper', fr: 'quotidien britannique de centre droit.' },
  { re: /telegraph/i, name: 'The Daily Telegraph', desc: 'a British conservative daily newspaper', fr: 'quotidien britannique conservateur.' },
  { re: /independent/i, name: 'The Independent', desc: 'a British liberal news website', fr: 'site d’information britannique, libéral (centre gauche).' },
  { re: /financial times|\bft\b/i, name: 'The Financial Times', desc: 'a British business daily read by decision-makers', fr: 'quotidien économique britannique, lu par les décideurs.' },
  { re: /economist/i, name: 'The Economist', desc: 'a British weekly that defends economic liberalism', fr: 'hebdomadaire britannique, libéral sur le plan économique.', say: 'the e-CO-no-mist' },
  { re: /daily mail|mail online/i, name: 'The Daily Mail', desc: 'a British right-wing tabloid', fr: 'tabloïd britannique de droite.' },
  { re: /\bbbc\b/i, name: 'the BBC', desc: 'the British public service broadcaster, committed to impartiality', fr: 'service public audiovisuel britannique, tenu à l’impartialité.' },
  { re: /new york times|nyt/i, name: 'The New York Times', desc: 'an American daily newspaper, usually quite progressive on social issues', fr: 'quotidien américain, plutôt progressiste sur les questions de société.' },
  { re: /washington post/i, name: 'The Washington Post', desc: 'an American daily newspaper known for its political coverage', fr: 'quotidien américain réputé pour sa couverture politique (Watergate).' },
  { re: /wall street journal|wsj/i, name: 'The Wall Street Journal', desc: 'an American business daily with a conservative editorial line', fr: 'quotidien économique américain, ligne éditoriale conservatrice.' },
  { re: /fox news/i, name: 'Fox News', desc: 'an American right-wing conservative media outlet', fr: 'chaîne américaine conservatrice de droite.' },
  { re: /\bcnn\b/i, name: 'CNN', desc: 'an American 24-hour news channel, rather liberal', fr: 'chaîne d’information continue américaine, plutôt libérale (gauche).' },
  { re: /\bnpr\b/i, name: 'NPR', desc: 'the American public radio network', fr: 'radio publique américaine.' },
  { re: /atlantic/i, name: 'The Atlantic', desc: 'an American magazine of ideas and long-form journalism', fr: 'magazine américain d’idées et de grands reportages.' },
  { re: /new yorker/i, name: 'The New Yorker', desc: 'an American magazine famous for in-depth reporting', fr: 'magazine américain réputé pour ses longues enquêtes.' },
  { re: /time magazine|^time$/i, name: 'Time', desc: 'an American weekly news magazine', fr: 'hebdomadaire d’information américain.' },
  { re: /\babc\b.*austral|austral.*\babc\b/i, name: 'ABC (Australia)', desc: 'the Australian public broadcaster', fr: 'service public audiovisuel australien.' },
];

// Pays et régions du monde anglophone (repérage dans l'article)
export const COUNTRIES = [
  { id: 'us', name: 'the United States', fr: 'États-Unis', re: /\b(US|U\.S\.|USA|United States|America|American|Americans|Washington|Congress|Trump|White House|Supreme Court|federal)\b/g },
  { id: 'uk', name: 'the United Kingdom', fr: 'Royaume-Uni', re: /\b(UK|U\.K\.|Britain|British|England|English|Scotland|Scottish|Wales|Welsh|London|Westminster|NHS|Labour|Tory|Tories|Starmer)\b/g },
  { id: 'ie', name: 'Ireland', fr: 'Irlande', re: /\b(Ireland|Irish|Dublin)\b/g },
  { id: 'ca', name: 'Canada', fr: 'Canada', re: /\b(Canada|Canadian|Canadians|Ottawa|Ontario|Quebec|Toronto)\b/g },
  { id: 'au', name: 'Australia', fr: 'Australie', re: /\b(Australia|Australian|Australians|Canberra|Sydney|Melbourne|Queensland|Albanese)\b/g },
  { id: 'nz', name: 'New Zealand', fr: 'Nouvelle-Zélande', re: /\b(New Zealand|Aotearoa|Wellington|Auckland|Māori|Maori)\b/g },
  { id: 'in', name: 'India', fr: 'Inde', re: /\b(India|Indian|Delhi|Mumbai)\b/g },
  { id: 'za', name: 'South Africa', fr: 'Afrique du Sud', re: /\b(South Africa|South African|Johannesburg|Cape Town)\b/g },
];

// Exemples du monde anglophone par thème (à n'utiliser que s'ils éclairent l'enjeu)
export const EXAMPLES = {
  environment: [
    'UK: the Climate Change Act (2008), the first legally binding national climate target; net zero by 2050.',
    'US: the Inflation Reduction Act (2022), the largest climate investment in US history, partly rolled back since 2025.',
    'US: withdrawal from the Paris Agreement under Trump (2017, then again in 2025).',
    'Australia: the “Black Summer” bushfires (2019–2020).',
  ],
  energy: [
    'US: the shale revolution (fracking) made the country a major oil and gas exporter.',
    'UK: the end of coal power (last coal plant closed in 2024) and the growth of offshore wind.',
    'UK: the energy price cap and the cost-of-living crisis after 2022.',
  ],
  technology: [
    'UK: the Online Safety Act (2023) makes platforms responsible for harmful content.',
    'Australia: a ban on social media for under-16s, in force since December 2025.',
    'US: Silicon Valley giants (Google, Meta, OpenAI…) and the debate on regulating AI.',
    'The Cambridge Analytica scandal (2018): personal data used for political targeting.',
  ],
  science: [
    'NASA’s Artemis programme aims to send astronauts back to the Moon.',
    'The Oxford–AstraZeneca vaccine (2020) and the role of public research.',
    'US: cuts to federal research funding and scientific agencies in 2025.',
  ],
  health: [
    'UK: the NHS (founded in 1948), free at the point of use, under pressure (waiting lists, strikes).',
    'US: the Affordable Care Act (“Obamacare”, 2010) and the debate on universal healthcare.',
    'US: the opioid crisis, fuelled by over-prescription of painkillers.',
  ],
  politics: [
    'UK: Brexit (referendum in 2016, exit in 2020) and its consequences.',
    'US: the storming of the Capitol (6 January 2021) and the polarisation of politics.',
    'US: the Electoral College, which can elect a president who lost the popular vote (2000, 2016).',
    'UK: the first-past-the-post voting system and calls for proportional representation.',
  ],
  economy: [
    'UK: the 2022 mini-budget crisis under Liz Truss.',
    'US: tariffs and trade wars since 2018, intensified in 2025.',
    'The gig economy (Uber, Deliveroo): flexibility or precariousness?',
  ],
  society: [
    'US: the Black Lives Matter movement, revived after the murder of George Floyd (2020).',
    'UK: the Windrush scandal (2018): Caribbean immigrants wrongly threatened with deportation.',
    'US: the Supreme Court overturned Roe v. Wade in 2022 (Dobbs decision).',
  ],
  media: [
    'UK: the phone-hacking scandal and the Leveson Inquiry (2011–2012).',
    'Elon Musk’s takeover of Twitter (now X) in 2022 and content moderation.',
    'The spread of fake news during the 2016 US election and the Brexit campaign.',
  ],
  geopolitics: [
    'AUKUS (2021): a security pact between Australia, the UK and the US.',
    'The Five Eyes intelligence alliance (US, UK, Canada, Australia, New Zealand).',
    'The “special relationship” between the UK and the US.',
  ],
  education: [
    'UK: university tuition fees (about £9,500 a year in England) and student debt.',
    'US: the Supreme Court ended affirmative action in university admissions (2023).',
    'US: the student debt crisis (more than 1.6 trillion dollars).',
  ],
};

// Questions possibles pendant l'entretien (pour s'entraîner à improviser)
export const FOLLOW_UPS = [
  'Why did you choose this problem?',
  'Do you think the situation is similar in France?',
  'Is the author objective? Why (not)?',
  'Can you give another example of this phenomenon in the English-speaking world?',
  'What would you do if you were in charge?',
  'How do you think the situation will evolve in the next ten years?',
  'Who is this article written for?',
  'You said that … Could you develop this idea?',
  'Do you agree with the author’s conclusion?',
  'Has this issue affected you personally?',
];

// Mots repérant un article d'opinion
export const OPINION_CUES = /\b(I|I'm|I've|my|we should|we must|should|must|ought to|in my view|I believe|I think|it is time|let us|we need)\b/g;
// Repères d'actualité pour l'accroche
export const HOOK_CUES = /\b(this week|last week|this month|last month|this year|on (Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|recently|new (study|report|research|data|figures|law|policy|rules)|announced|has been released|was published|unveiled|launched|comes as|follows|ahead of|today)\b/i;
// Repères pour classer les idées du compte rendu
export const AXES = [
  { id: 'facts', label: 'Le constat (faits, chiffres)', en: 'The facts', re: /\d|according to|data|figures|survey|study|report|found that|shows that|per cent|percent|%/i },
  { id: 'causes', label: 'Les causes', en: 'The causes', re: /because|due to|caused by|result of|driven by|stems from|since|reason|fuel(?:s|led|ed)?\b|lead(?:s)? to|blame/i },
  { id: 'effects', label: 'Les conséquences, les enjeux', en: 'The consequences', re: /as a result|consequen|impact|effect|risk|threat|could|may|might|will|harm|danger|cost/i },
  { id: 'solutions', label: 'Les solutions, les débats', en: 'Solutions and debates', re: /should|must|need to|needs to|solution|policy|policies|measure|regulat|ban|law|reform|plan|propos|call(?:s|ed)? for|critics|however|but /i },
];

// Problématiques classiques par thème (à adapter à l'article)
export const ISSUES = {
  environment: [
    'To what extent can individual choices make a difference in the fight against climate change?',
    'Should economic growth be sacrificed to protect the planet?',
    'Is technology the solution to the environmental crisis or part of the problem?',
    'Are international climate agreements effective?',
  ],
  energy: [
    'Can renewable energy fully replace fossil fuels?',
    'Is nuclear power a necessary evil in the energy transition?',
    'How can countries ensure both energy security and climate goals?',
  ],
  technology: [
    'Should artificial intelligence be strictly regulated?',
    'Is technology making us more connected or more isolated?',
    'Will automation destroy more jobs than it creates?',
    'Who should be held accountable when an algorithm makes a mistake?',
  ],
  science: [
    'Should there be limits to scientific research?',
    'How can scientists regain public trust?',
    'Is space exploration worth the cost?',
  ],
  health: [
    'Should healthcare be entirely free?',
    'To what extent is health an individual responsibility?',
    'How can societies cope with an ageing population?',
  ],
  politics: [
    'Is democracy under threat today?',
    'Why are so many citizens losing faith in politicians?',
    'Should voting be compulsory?',
    'How far can free speech go in a democracy?',
  ],
  economy: [
    'Is economic globalisation still a good thing?',
    'Should governments intervene more in the economy?',
    'Is remote work the future of work?',
    'How can the cost-of-living crisis be addressed?',
  ],
  society: [
    'Is equal opportunity a myth?',
    'How can societies fight discrimination effectively?',
    'Should immigration be seen as an opportunity or a challenge?',
  ],
  media: [
    'Should social media platforms be held responsible for the content they host?',
    'How can we fight misinformation without threatening free speech?',
    'Should social media be banned for teenagers?',
  ],
  geopolitics: [
    'Is the world entering a new Cold War?',
    'Are international organisations still able to maintain peace?',
    'Can economic sanctions really change a country’s policy?',
  ],
  education: [
    'Is university still the best path to success?',
    'Should artificial intelligence be allowed in schools?',
    'Does the education system reduce or reinforce inequalities?',
  ],
  general: [
    'To what extent is this issue specific to the English-speaking world?',
    'Who should take responsibility for solving this problem: individuals, companies or governments?',
    'Is the situation described in the article likely to improve in the future?',
  ],
};

// Plans types (I / II / III) selon la nature de la problématique
export const PLANS = [
  { name: 'Constat → causes → solutions', parts: ['An alarming situation (what the article shows)', 'Why? The causes and the stakes', 'What can be done? Possible solutions and their limits'], say: ['show what the situation reveals', 'analyse its causes and what is at stake', 'consider possible solutions and their limits'] },
  { name: 'Pour / contre / dépassement', parts: ['Arguments in favour', 'Arguments against / limits', 'A more nuanced view: under which conditions?'], say: ['examine the arguments in favour', 'look at their limits', 'suggest a more nuanced view'] },
  { name: 'Acteurs', parts: ['The role of individuals', 'The role of companies', 'The role of governments and international bodies'], say: ['focus on the role of individuals', 'turn to the responsibility of companies', 'assess what governments and international bodies can do'] },
  { name: 'Hier / aujourd’hui / demain', parts: ['How did we get here?', 'The current situation and its consequences', 'What future? Opportunities and threats'], say: ['explain how we got here', 'assess the current situation and its consequences', 'consider what the future may hold'] },
];

// Expressions par étape de la colle
export const PHRASES = {
  intro: [
    'The document I am going to present is an article entitled “…”, published in … on ….',
    'It was written by …, and it deals with …',
    'This article is particularly topical since …',
  ],
  summary: [
    'First, the journalist explains that …',
    'Then, he / she points out that …',
    'The article also mentions that …',
    'Finally, the author concludes that …',
  ],
  transition: [
    'This article raises an important question: …',
    'In order to answer this question, I will first … then … and finally …',
    'Let us now turn to …',
  ],
  argue: [
    'On the one hand, … On the other hand, …',
    'A case in point is …', 'This is illustrated by …',
    'Admittedly, … but …', 'It could be argued that …',
  ],
  conclude: [
    'To conclude, …', 'All in all, …',
    'In my opinion, the key issue is …',
    'It will be interesting to see whether …',
  ],
};

// Erreurs fréquentes à surveiller à l'oral
export const PITFALLS = [
  'people are / the police are (pluriel) — information, advice, news (indénombrables, singulier)',
  'since + point de départ / for + durée, avec le present perfect : I have lived here for two years',
  'the -s de la 3e personne : the article shows, it raises',
  'make vs do : make a decision, do research',
  'pas d’article devant les noms pris dans un sens général : Society is changing, Climate change is…',
  'it depends on (pas of), to explain something to someone',
  'accents : de-VE-lop-ment, e-CO-no-my, tech-NO-lo-gy, re-SEARCH (nom en anglais britannique : RE-search)',
];
