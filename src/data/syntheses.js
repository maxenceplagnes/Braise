// Synthèse de documents en anglais (écrit de Centrale-Supélec, CCINP, X-ENS…).
// Tous les documents ci-dessous sont ORIGINAUX, écrits pour Epsilon dans le style de la presse
// anglophone : les journaux, auteurs et chiffres sont fictifs (indiqué sur chaque document).
// Formats d'après les notices et rapports de jury (indicatifs : à vérifier chaque année).

export const SYN_FORMATS = {
  centrale: { name: 'Centrale-Supélec', words: 500, tol: 0.1, mins: 240, title: true, note: '4 h. Environ 500 mots (± 10 %), titre obligatoire. Dossier de 3 à 4 documents dont souvent un document iconographique. Pas d’avis personnel.' },
  ccinp: { name: 'CCINP', words: 400, tol: 0.1, mins: 180, title: true, note: '3 h. Environ 400 mots (± 10 %), titre conseillé. Synthèse en anglais d’un dossier en anglais. Pas d’avis personnel.' },
  xens: { name: 'X-ENS', words: 650, tol: 0.05, mins: 240, title: true, note: '4 h pour l’épreuve entière (synthèse puis expression personnelle). Synthèse d’environ 600 à 675 mots. Pas d’avis personnel dans la synthèse.' },
  libre: { name: 'Entraînement court', words: 300, tol: 0.15, mins: 60, title: true, note: 'Pour s’entraîner en 1 h : 300 mots, sur un dossier plus court.' },
};

export const SYN_METHOD = [
  ['Lire le dossier (40-50 min)', 'Pour chaque document : nature, source, date, idée centrale, ton. Repère les points communs et les désaccords entre documents : la synthèse est faite de ces croisements.'],
  ['Construire une problématique', 'Une question qui relie TOUS les documents. Elle doit permettre de les confronter, pas de les résumer un par un.'],
  ['Le plan', 'Deux ou trois parties thématiques. Dans chaque paragraphe, au moins deux documents dialoguent (« While doc 1 argues…, doc 3 shows… »). Jamais un paragraphe par document.'],
  ['Introduction et conclusion', 'Introduction : contexte bref, présentation des documents (nature, source, date), problématique, annonce du plan. Conclusion : réponse nuancée, sans opinion personnelle.'],
  ['Neutralité', 'Aucun « I think », aucune information extérieure au dossier. Tu rapportes les points de vue avec des verbes variés : claims, contends, warns, points out, acknowledges, dismisses…'],
  ['Le titre et le compte de mots', 'Un titre informatif (parfois exigé). Respecte la longueur (± 10 %) : indique le nombre de mots à la fin, honnêtement.'],
  ['Langue', 'Reformule : ne recopie pas les phrases des documents. Utilise des liens logiques (whereas, however, moreover, as a result, on the other hand) et relis temps, accords, articles.'],
];

export const REPORTING_VERBS = ['argue', 'claim', 'contend', 'maintain', 'point out', 'stress', 'underline', 'warn', 'acknowledge', 'concede', 'deplore', 'dismiss', 'question', 'challenge', 'echo', 'illustrate', 'suggest', 'highlight'];
export const LINKERS = ['whereas', 'while', 'however', 'yet', 'moreover', 'furthermore', 'in addition', 'on the other hand', 'by contrast', 'conversely', 'as a result', 'consequently', 'therefore', 'thus', 'similarly', 'likewise', 'nevertheless', 'nonetheless', 'although', 'even though', 'in other words', 'indeed', 'besides'];

export const SYN_DOSSIERS = [
  {
    id: 'cities-cars', title: 'Cities without cars?', topic: 'Urbanisme, transports', level: 'moyen',
    docs: [
      {
        kind: 'article', label: 'Document 1', title: 'The quiet revolution on our streets', source: 'Op-ed, The Northern Chronicle (fictional newspaper), 2025',
        text: `When the city council closed the riverside road to cars five years ago, shopkeepers predicted ruin. They were wrong. Footfall on the embankment has risen, the cafés that once faced four lanes of traffic now spill onto the pavement, and the number of children cycling to school has doubled. Air quality monitors along the route show a sharp fall in nitrogen dioxide.

What changed was not only the road but the way residents think about public space. A street, it turns out, can be a place where people linger rather than a pipe through which vehicles flow. Other cities have taken note: delegations from across the continent now visit to see how it was done.

The lesson is not that every road should be closed tomorrow. It is that the car's dominance of urban space was a choice, made decades ago, and choices can be revisited. Each time a street is given back to people, the predicted chaos fails to materialise. Traffic, like water, finds other routes or simply evaporates as people change their habits.`,
      },
      {
        kind: 'article', label: 'Document 2', title: 'Car bans hit those with fewest options', source: 'Report summary, Commuters’ Alliance (fictional association), 2024',
        text: `Low-traffic schemes are popular in leafy central districts, where residents can walk to work and shops are close by. But for the night-shift nurse living on the outskirts, or the plumber who carries his tools from job to job, the car is not a luxury. Our survey of 2,000 commuters found that those living more than ten kilometres from the centre were three times as likely to say that new restrictions had made their lives harder.

Public transport, the usual answer, rarely runs where and when these workers need it. Buses stop at midnight; rail lines converge on the centre and ignore journeys between suburbs. Charging zones and banned streets therefore fall hardest on people who already spend a large share of their income on transport.

We do not oppose cleaner cities. We ask that alternatives be built before restrictions are imposed, and that those with the least choice are not made to pay the most.`,
      },
      {
        kind: 'chart', label: 'Document 3', title: 'How residents of a mid-sized city get to work', source: 'Chart based on fictional survey data, for training purposes',
        chart: { unit: '% of commuters', series: [['2015', [['Car', 62], ['Public transport', 21], ['Bicycle', 6], ['Walking', 11]]], ['2025', [['Car', 44], ['Public transport', 27], ['Bicycle', 15], ['Walking', 14]]]] },
        caption: 'Share of each mode of transport for daily commutes, 2015 and 2025.',
      },
      {
        kind: 'article', label: 'Document 4', title: 'Electric is not enough', source: 'Interview with an urban planner, City Futures (fictional magazine), 2025',
        text: `Some people imagine that once every car is electric, the problem is solved. It is not. An electric car still takes up the same space, still sits in traffic, still makes streets dangerous for children. Congestion is a geometry problem, not just a fuel problem.

That said, I am wary of the word "ban". Cities work when people have real choices. The most successful places I have studied did three things at once: they invested heavily in frequent public transport, they made walking and cycling safe and pleasant, and only then did they reduce space for cars. Done in the wrong order, the policy breeds resentment and is reversed at the next election.`,
      },
    ],
    keys: [
      ['Doc 1', 'Fermer une route a amélioré l’air, le commerce et la vie de quartier ; la place de la voiture est un choix politique réversible.'],
      ['Doc 2', 'Les restrictions pénalisent les travailleurs des périphéries, faute de transports adaptés : construire les alternatives d’abord.'],
      ['Doc 3', 'Part de la voiture en baisse (62 % → 44 %), vélo multiplié par 2,5 : le changement de pratiques est réel mais la voiture reste majoritaire.'],
      ['Doc 4', 'La voiture électrique ne règle pas l’encombrement ; il faut des alternatives avant de réduire la place de la voiture.'],
    ],
    problematique: 'To what extent can cities reduce the place of the car without penalising those who depend on it most?',
    plan: [
      ['The benefits of taking space back from cars', 'Docs 1, 3, 4: cleaner air, livelier streets, changing habits; electric cars do not solve congestion.'],
      ['An unequal burden', 'Docs 2, 3, 4: suburban workers, inadequate public transport, risk of political backlash.'],
      ['Conditions for a fair transition', 'Docs 2, 4 (and 1): build alternatives first, sequence the policy, gradual change.'],
    ],
    vocab: [['footfall', 'fréquentation (commerce)'], ['congestion', 'embouteillages'], ['outskirts', 'périphérie'], ['backlash', 'retour de bâton'], ['commute', 'trajet domicile-travail']],
  },
  {
    id: 'ai-school', title: 'Artificial intelligence in the classroom', topic: 'Éducation, technologie', level: 'moyen',
    docs: [
      {
        kind: 'article', label: 'Document 1', title: 'My students write better with a machine at their side', source: 'Column by a secondary-school teacher, The Weekly Educator (fictional), 2025',
        text: `I was among the sceptics. When chatbots appeared, I assumed my pupils would simply hand in whatever the machine produced. Some did, at first. But after a term of using AI openly in class, I have changed my mind.

I ask students to draft an argument, then to ask the chatbot for counter-arguments, then to rewrite. The quality of their reasoning has improved, because they are forced to confront objections they would never have imagined alone. Shy pupils, who never dared ask me a question in front of thirty classmates, now ask the machine, and then come to me with better questions.

The tool is not a teacher. It makes mistakes, sometimes confidently. But spotting those mistakes has become an exercise in itself. Banning it would only push its use underground.`,
      },
      {
        kind: 'article', label: 'Document 2', title: 'The skills we risk losing', source: 'Editorial, The Morning Standard (fictional), 2025',
        text: `Calculators did not destroy arithmetic, the optimists say, so why fear chatbots? Because writing is not like long division. To write is to think: to find out what one believes by struggling to put it into words. A student who outsources the first draft outsources the thinking.

Universities report a surge in essays that are fluent, well organised and strangely empty. Examiners can no longer tell whether a piece of coursework reflects the student's own ability. Some institutions have returned to handwritten exams in supervised rooms, a step back that few would have predicted a decade ago.

The question is not whether these tools are clever; they plainly are. It is whether children who grow up with them will ever develop the patience, memory and concentration that difficult work requires.`,
      },
      {
        kind: 'cartoon', label: 'Document 3', title: 'Cartoon', source: 'Description of a cartoon drawn for training purposes',
        text: `A classroom. At the front, a teacher points to the board, on which is written "Homework: write about your weekend". In the rows of desks, every pupil is asleep, head on the desk, while a small robot sits on each desk, typing busily on a laptop. One robot turns to another and says: "Did you have a nice weekend?" The other robot answers: "No idea. I'll ask."`,
      },
      {
        kind: 'article', label: 'Document 4', title: 'Rules for a new tool', source: 'Extract from a fictional government guidance note on AI in schools, 2026',
        text: `Schools should neither ignore nor ban generative AI. They should teach pupils to use it critically: to check its claims against reliable sources, to understand that it can invent facts, and to acknowledge when they have used it. Assessment should be adapted so that a significant part of pupils' work is produced in class, under supervision.

Personal data must be protected: no pupil should be required to create an account on a commercial platform. Finally, teachers need time and training; the success of any reform depends on them.`,
      },
    ],
    keys: [
      ['Doc 1', 'Utilisée ouvertement, l’IA améliore le raisonnement (contre-arguments), aide les élèves timides ; ses erreurs deviennent un exercice ; l’interdire la rendrait clandestine.'],
      ['Doc 2', 'Écrire, c’est penser : déléguer le brouillon, c’est déléguer la pensée ; copies creuses, retour aux examens surveillés ; risque pour l’attention et la mémoire.'],
      ['Doc 3', 'Dessin satirique : les élèves dorment, les robots font le devoir… sur une expérience qu’ils n’ont pas : l’IA vide le travail de son sens.'],
      ['Doc 4', 'Ni ignorer ni interdire : esprit critique, transparence, évaluation en classe, protection des données, formation des professeurs.'],
    ],
    problematique: 'Is artificial intelligence a tool that can enrich learning, or a threat to the very skills school is meant to develop?',
    plan: [
      ['A promising learning aid', 'Docs 1, 4: confronting objections, helping shy pupils, critical thinking.'],
      ['A danger for thinking and assessment', 'Docs 2, 3 (and 1): outsourcing thought, empty essays, unreliable assessment.'],
      ['Regulating rather than banning', 'Docs 4, 1, 2: supervised work, transparency, data protection, training teachers.'],
    ],
    vocab: [['to outsource', 'sous-traiter, déléguer'], ['coursework', 'devoirs notés, contrôle continu'], ['underground', 'dans la clandestinité'], ['assessment', 'évaluation'], ['sceptic', 'sceptique']],
  },
  {
    id: 'tourism', title: 'Too many tourists?', topic: 'Société, environnement, économie', level: 'facile',
    docs: [
      {
        kind: 'article', label: 'Document 1', title: 'Residents push back', source: 'News report, Southern Herald (fictional), 2025',
        text: `Thousands of residents marched through the old town on Saturday, carrying banners that read "Our city is not a theme park". Organisers say that short-term holiday rentals have pushed rents beyond the reach of local families: in the historic centre, one flat in four is now let to visitors. Bakeries and hardware shops have given way to souvenir stores. "We are becoming strangers in our own streets," said a retired teacher who has lived in the same building for forty years.

The protest is the largest the city has seen in a decade. Organisers are calling for a freeze on new holiday-rental licences, a cap on the number of cruise ships allowed to dock each day and a tax on visitors to fund affordable housing. The mayor, who was elected on a promise to "give the city back to its residents", said he understood their anger but warned against "turning our backs on the people who keep our economy alive". Local business owners were divided: some joined the march, others closed their shutters in protest against what they called "tourist-bashing".`,
      },
      {
        kind: 'article', label: 'Document 2', title: 'Don’t blame the visitors', source: 'Opinion piece by a hotel owners’ representative, Travel Trade Review (fictional), 2025',
        text: `Tourism employs one worker in eight in our region. It pays for the restoration of monuments and keeps rural airports and railway lines open. Those who now call for limits forget how hard the region was hit when visitors stayed away during the pandemic. The problem is not the number of tourists but their concentration: the same three streets in the same two months. Spread visitors across the year and across the region, and the pressure disappears.

Nor should we forget that travel broadens minds. Young people who discover another culture, families who save all year for a week by the sea, retired couples who finally see the cathedral they read about at school: these are not a plague to be contained. Cities that close their doors risk becoming museums for the wealthy few who can afford whatever price is set. The answer is better management, not fewer visitors: more trains to secondary towns, incentives to travel out of season, and clear information about quieter places that deserve to be discovered.`,
      },
      {
        kind: 'chart', label: 'Document 3', title: 'Visitors to a historic city', source: 'Chart based on fictional data, for training purposes',
        chart: { unit: 'millions of visitors per year', series: [['Visitors', [['2005', 4], ['2010', 6], ['2015', 9], ['2020', 3], ['2025', 12]]]] },
        caption: 'Annual number of visitors (the city has 250,000 inhabitants).',
      },
      {
        kind: 'article', label: 'Document 4', title: 'An entry fee for a city?', source: 'Analysis, The Global Review (fictional), 2026',
        text: `Several cities have experimented with entry fees for day-trippers, caps on cruise-ship arrivals or bans on new holiday rentals. Early results are mixed. Fees raise money but barely reduce numbers; rental restrictions free up some flats for residents but are easily evaded. The most effective measures seem to be the least spectacular: better information to steer visitors away from peak hours, and investment in lesser-known destinations nearby.

Some experts also point to a deeper question. For decades, cities competed to attract as many visitors as possible, measuring success in arrivals and hotel nights. A growing number of urban planners now argue that the goal should be the well-being of residents, with tourism welcome only insofar as it serves that goal. Such a shift would require local authorities to give up easy revenue, which few have yet been willing to do.`,
      },
    ],
    keys: [
      ['Doc 1', 'Manifestation d’habitants : locations touristiques, loyers, disparition des commerces de proximité, sentiment de dépossession.'],
      ['Doc 2', 'Le tourisme fait vivre la région (emplois, monuments, transports) ; le problème est la concentration, pas le nombre.'],
      ['Doc 3', 'Fréquentation triplée en 20 ans (4 → 12 millions), chute pendant la pandémie, pour 250 000 habitants.'],
      ['Doc 4', 'Taxes et quotas : résultats mitigés ; mieux vaut répartir les visiteurs dans le temps et l’espace.'],
    ],
    problematique: 'How can cities reconcile the economic benefits of tourism with the quality of life of their residents?',
    plan: [
      ['A vital but overwhelming industry', 'Docs 2, 3, 1: jobs and heritage vs. soaring numbers.'],
      ['Residents squeezed out', 'Docs 1, 3, 4: rents, shops, identity.'],
      ['Managing rather than stopping tourism', 'Docs 4, 2: spreading visitors, limited effect of fees.'],
    ],
    vocab: [['short-term rental', 'location de courte durée'], ['day-tripper', 'excursionniste'], ['to evade', 'contourner'], ['peak hours', 'heures de pointe'], ['to steer', 'orienter']],
  },
  {
    id: 'space', title: 'The new space race', topic: 'Sciences, géopolitique, économie', level: 'difficile',
    docs: [
      {
        kind: 'article', label: 'Document 1', title: 'Why we must go back to the Moon', source: 'Speech by a fictional space agency director, 2025',
        text: `Every generation needs a frontier. Exploring space has given us weather satellites, satellite navigation, medical imaging and a deeper understanding of our own planet's fragility. A permanent presence on the Moon would be a laboratory for technologies we will need on Earth: closed-loop recycling of water and air, compact energy sources, robotics. And it would inspire millions of young people to study science and engineering, as the first lunar landings did half a century ago.

Some say the money would be better spent on Earth. But the budget of our agency represents a tiny fraction of public spending, and every euro is spent on Earth, in laboratories, factories and universities. Space is also where we watch our climate change: without satellites, we would not know how fast the ice caps are melting. Turning away from space now would mean leaving the field to others, and losing the skills our engineers have taken decades to acquire.`,
      },
      {
        kind: 'article', label: 'Document 2', title: 'Billionaires in orbit', source: 'Editorial, The Evening Ledger (fictional), 2025',
        text: `Space used to be the business of governments, answerable, at least in theory, to citizens. Today, private companies launch most of the satellites circling the Earth, and their owners speak openly of colonising Mars. Who decides how the night sky is used, when tens of thousands of satellites streak across the view of astronomers? Who is liable when debris falls back to Earth? International law, written in the 1960s, has no answer. Meanwhile, the money spent on tourist flights to the edge of space could feed, house or vaccinate millions.

Supporters of private space companies reply that competition has driven down the cost of launches dramatically, and that public agencies now buy their services at a fraction of former prices. That may be true. But cheaper access is not the same as fair access. When a handful of individuals control the rockets, the satellites and the data they produce, decisions that affect everyone are taken by people answerable to no one but their shareholders.`,
      },
      {
        kind: 'chart', label: 'Document 3', title: 'Objects launched into orbit', source: 'Chart based on fictional, rounded figures, for training purposes',
        chart: { unit: 'objects launched per year', series: [['Launched', [['2000', 100], ['2010', 120], ['2015', 220], ['2020', 1200], ['2025', 2800]]]] },
        caption: 'Number of objects (mostly satellites) placed in orbit each year.',
      },
      {
        kind: 'article', label: 'Document 4', title: 'Crowded skies', source: 'Science feature, Discovery Today (fictional magazine), 2026',
        text: `Low Earth orbit is becoming crowded. Every collision creates thousands of fragments, each capable of destroying another satellite; scientists fear a chain reaction that could make some orbits unusable for decades. Several solutions are being tested: satellites designed to burn up when their mission ends, robotic "tugs" to remove debris, and international traffic rules. None will work unless the main space powers, public and private, agree to them.

The difficulty is that space is a shared resource with no owner. A country that spends money cleaning up orbits benefits everyone, including its rivals, while a company that cuts corners saves money and spreads the risk to all. Economists call this a "tragedy of the commons". Some researchers propose an orbital fee for each satellite launched, which would fund debris removal and encourage operators to design cleaner missions. Others fear that such rules will only be adopted after a major accident.`,
      },
    ],
    keys: [
      ['Doc 1', 'L’exploration spatiale apporte des technologies utiles sur Terre et inspire les jeunes : argument pour une présence lunaire.'],
      ['Doc 2', 'Privatisation de l’espace : qui décide, qui est responsable ? Droit international dépassé ; coût moral du tourisme spatial.'],
      ['Doc 3', 'Explosion des lancements depuis 2015 (×20 environ en dix ans).'],
      ['Doc 4', 'Encombrement orbital, risque de réaction en chaîne ; solutions techniques et règles communes nécessaires.'],
    ],
    problematique: 'Does the rapid expansion of space activities serve humanity as a whole, and on what conditions?',
    plan: [
      ['Space as a source of progress and inspiration', 'Docs 1, 3: technology, science, education.'],
      ['A frontier without rules', 'Docs 2, 3, 4: privatisation, debris, legal vacuum, inequality.'],
      ['Towards shared governance', 'Docs 4, 2, 1: traffic rules, cooperation, public interest.'],
    ],
    vocab: [['frontier', 'frontière (à conquérir)'], ['liable', 'responsable (juridiquement)'], ['debris', 'débris'], ['to streak across', 'traverser en filant'], ['low Earth orbit', 'orbite basse']],
  },
];

export const SYN_BY_ID = Object.fromEntries(SYN_DOSSIERS.map((d) => [d.id, d]));
