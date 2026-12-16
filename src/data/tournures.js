// Tournures C1 : les structures qui font la différence à l'écrit et à l'oral
// d'anglais des concours. Pour chacune : la forme, l'usage, deux exemples
// originaux (avec leur traduction), le piège classique, deux phrases à
// transformer (la première réponse est la réponse modèle) et un détecteur
// qui la repère dans un texte de l'élève (phrase en minuscules, contractions
// développées, connecteur de tête retiré).

const AUX = '(?:do|does|did|have|has|had|is|are|was|were|can|could|will|would|shall|should|must|may|might|need)';
const R = (src) => new RegExp(src.replace(/AUX/g, AUX));
const any = (...res) => (s) => res.some((re) => re.test(s));

export const FAMILIES = [
  ['inv', 'Inversions'],
  ['rel', 'Mise en relief'],
  ['hyp', 'Hypothèse, souhait, exigence'],
  ['con', 'Concession'],
  ['nua', 'Nuance et modalisation'],
  ['lien', 'Phrases liées'],
];

const ADJ = new Set('clear obvious true important likely unlikely possible impossible essential crucial vital necessary evident undeniable known said believed thought argued striking surprising interesting worth hard difficult easy natural normal fair unfair right wrong strange odd ironic sad unfortunate fortunate certain sure probable doubtful apparent plain urgent time high so very more most less quite rather too increasingly no longer now not'.split(' '));
const NOT_CLEFT = /^(?:a |an |no |the )?(?:pity|shame|wonder|surprise|coincidence|fact|case|truth|reason|idea|hope|danger|risk|problem|paradox|irony|question|feeling|impression|sign|proof|evidence|accident|secret|myth|mistake|illusion)$/;
function cleft(s) {
  const m = s.match(/\bit (?:is|was|will be|has been|may be|might be|would be) (?:(?:not|only|precisely|above all|therefore|thus|perhaps|probably|mainly|primarily|largely|surely|also|often|always|usually|really) )*(.{1,60}?) (?:that|who|which) /);
  if (!m) return false;
  const g = m[1].trim();
  if (NOT_CLEFT.test(g)) return false;
  const words = g.split(/\s+/);
  return !words.every((w) => ADJ.has(w) || /ly$/.test(w) || /(?:ed|able|ible|ful|ous|ive|ic|ical|ant|ent|al|ary|ing)$/.test(w));
}

const MODAL = /^(?:will|would|can|could|should|must|may|might|shall|to|not|cannot|do|does|did|is|are|was|were|has|have|had)$/;
const FUNC = /^(?:that|which|who|whom|whose|to|and|or|of|in|on|for|with|at|by|from|as|than|also|only|now|then|there|here|very|so|too|really|still|already|never|always|often)$/;
function subjunctive(s) {
  const m = s.match(/\b(?:insist(?:s|ed|ing)?|recommend(?:s|ed|ing)?|demand(?:s|ed|ing)?|suggest(?:s|ed|ing)?|propos(?:e|es|ed|ing)|requir(?:e|es|ed|ing)|urg(?:e|es|ed|ing)|ask(?:s|ed|ing)?|request(?:s|ed|ing)?|essential|vital|crucial|imperative|important|necessary|advisable|desirable|recommendation|requirement|insistence)\s+that\s+(.+)$/);
  if (!m) return false;
  const w = m[1].split(/\s+/).slice(0, 8);
  for (let i = 1; i < w.length; i++) {
    if (w[i] === 'be' && !MODAL.test(w[i - 1])) return true;
    if (w[i] === 'not' && i < w.length - 1 && !MODAL.test(w[i - 1])) return true;
  }
  const sg = m[1].match(/^(?:he|she|it|everyone|everybody|nobody|no one|someone|somebody|(?:each|every|the|this|a|an|our|their|his|her|its) [a-z]+)\s+([a-z]+)\b/);
  return !!(sg && !/(?:s|ed)$/.test(sg[1]) && !MODAL.test(sg[1]) && !FUNC.test(sg[1]));
}

const noQ = (raw) => !/\?\s*$/.test(raw);
const CMP = '(?:more|less|fewer|better|worse|greater|higher|lower|faster|slower|cheaper|bigger|harder|easier|longer|shorter|sooner|earlier|later|richer|poorer|stronger|weaker|smaller|larger|wider|deeper|further|farther|older|younger|warmer|hotter|colder|stricter|safer|riskier)';

export const TOURNURES = [
  /* ------------------------------------------------------------ inversions */
  {
    id: 'neg-inv', fam: 'inv', name: 'Inversion après un adverbe négatif',
    form: 'Rarely / Seldom / Never before / Little / Nowhere / Under no circumstances + auxiliaire + sujet + verbe',
    use: 'Ouvre une phrase avec force : un constat rare, une ignorance passée, le lieu où un phénomène est le plus visible.',
    ex: [
      ['Rarely has a technology spread as fast as generative AI.', 'Rarement une technologie s’est diffusée aussi vite que l’IA générative.'],
      ['Little did the engineers know that their bridge would become a textbook case.', 'Les ingénieurs étaient loin de se douter que leur pont deviendrait un cas d’école.'],
    ],
    trap: 'Il faut l’auxiliaire avant le sujet : « Rarely have we seen », jamais « Rarely we have seen ». Au présent ou au prétérit simple, on ajoute do / does / did : « Little did they know ».',
    tr: [
      { s: 'We have seldom seen such a fast transition.', k: 'Seldom', a: ['Seldom have we seen such a fast transition.'] },
      { s: 'The founders did not imagine that their app would reach a billion users.', k: 'Little', a: ['Little did the founders imagine that their app would reach a billion users.', 'little did the founders know that their app would reach a billion users', 'little did the founders think that their app would reach a billion users'] },
    ],
    test: (s) => {
      if (/^little (?:did|do|does|had|has|have|is|was)\b/.test(s)) return true;
      const m = s.match(R('^(?:rarely|seldom|never(?: before| again)?|nowhere(?: else)?|at no (?:time|point)|on no account|under no circumstances|in no way|not once|not until [^,]+,?)((?: [a-z\']+){0,4}?) AUX (?!not\\b)[a-z]'));
      // « Rarely we have seen » : le sujet avant l'auxiliaire, ce n'est pas une inversion.
      return !!m && !/ (?:i|we|you|they|he|she|it|people|this|that|there)$/.test(m[1]);
    },
  },
  {
    id: 'not-only', fam: 'inv', name: 'Not only… but also (avec inversion)',
    form: 'Not only + auxiliaire + sujet + verbe, but + sujet + also + verbe',
    use: 'Accumule deux arguments en insistant sur le premier : très efficace dans une synthèse ou une conclusion.',
    ex: [
      ['Not only does fast fashion pollute rivers, but it also relies on underpaid labour.', 'Non seulement la mode jetable pollue les rivières, mais elle repose aussi sur une main-d’œuvre sous-payée.'],
      ['Not only were the results replicated, but they were also improved.', 'Non seulement les résultats ont été reproduits, mais ils ont aussi été améliorés.'],
    ],
    trap: 'L’inversion ne porte que sur la première partie : « but it also relies », pas « but does it also rely ».',
    tr: [
      { s: 'Electric scooters are noisy and they are also dangerous.', k: 'Not only', a: ['Not only are electric scooters noisy, but they are also dangerous.', 'not only are electric scooters noisy but they are dangerous too', 'not only are electric scooters noisy but also dangerous', 'not only are electric scooters noisy they are also dangerous'] },
      { s: 'The policy reduced emissions and it also created jobs.', k: 'Not only', a: ['Not only did the policy reduce emissions, but it also created jobs.', 'not only did the policy reduce emissions but it created jobs too', 'not only did the policy reduce emissions but also created jobs', 'not only did the policy reduce emissions it also created jobs'] },
    ],
    test: any(R('^not only AUX (?!not\\b)[a-z]')),
  },
  {
    id: 'no-sooner', fam: 'inv', name: 'Hardly… when / No sooner… than',
    form: 'Hardly / Scarcely + had + sujet + participe passé + when… ; No sooner + had + sujet + participe passé + than…',
    use: 'Deux événements qui s’enchaînent immédiatement : souligne la rapidité, souvent l’ironie de la situation.',
    ex: [
      ['No sooner had the law been passed than companies found ways around it.', 'À peine la loi avait-elle été votée que les entreprises trouvaient des moyens de la contourner.'],
      ['Hardly had the app been launched when the first data leak was reported.', 'À peine l’application était-elle lancée qu’on signalait la première fuite de données.'],
    ],
    trap: 'Hardly va avec when, No sooner avec than (jamais l’inverse), et le premier verbe est au past perfect.',
    tr: [
      { s: 'As soon as prices went up, sales collapsed.', k: 'No sooner', a: ['No sooner had prices gone up than sales collapsed.', 'no sooner had the prices gone up than sales collapsed'] },
      { s: 'The minister had just finished speaking when the protests began.', k: 'Hardly', a: ['Hardly had the minister finished speaking when the protests began.'] },
    ],
    test: any(/^(?:hardly|scarcely|barely) had\b.*\bwhen\b/, /^no sooner had\b.*\bthan\b/),
  },
  {
    id: 'only-when', fam: 'inv', name: 'Only when / Only by… (avec inversion)',
    form: 'Only when / if / after / by / then + …, + auxiliaire + sujet + verbe',
    use: 'Pose une condition nécessaire (« ce n’est qu’à ce prix que… ») : idéal pour conclure un raisonnement.',
    ex: [
      ['Only when water becomes expensive will people start to save it.', 'Ce n’est que lorsque l’eau deviendra chère que les gens commenceront à l’économiser.'],
      ['Only by taxing carbon can governments change behaviour on a large scale.', 'Ce n’est qu’en taxant le carbone que les gouvernements peuvent changer les comportements à grande échelle.'],
    ],
    trap: 'L’inversion se fait dans la proposition principale, pas après when : « Only when it rains do we notice », pas « Only when does it rain we notice ».',
    tr: [
      { s: 'We will understand the risks only when the first accident happens.', k: 'Only when', a: ['Only when the first accident happens will we understand the risks.'] },
      { s: 'You can master a language only by practising every day.', k: 'Only by', a: ['Only by practising every day can you master a language.'] },
    ],
    test: any(R('^only (?:when|if|after|by|then|once|through|in|later|recently|now|with|at|until)\\b.*?\\bAUX (?!not\\b)[a-z]')),
  },
  {
    id: 'so-that', fam: 'inv', name: 'So + adjectif + inversion… that / Such is… that',
    form: 'So + adjectif + auxiliaire + sujet + that… ; Such + be + nom + that…',
    use: 'Exprime une conséquence en plaçant l’intensité en tête de phrase : style de presse ou de discours.',
    ex: [
      ['So severe was the drought that rivers ran dry in July.', 'La sécheresse fut si grave que les rivières étaient à sec en juillet.'],
      ['Such is the power of algorithms that they now shape what we read.', 'Le pouvoir des algorithmes est tel qu’ils façonnent désormais ce que nous lisons.'],
    ],
    trap: 'So + adjectif (So great was…), Such + be + nom (Such was the demand…), et toujours l’inversion du verbe.',
    tr: [
      { s: 'The demand was so high that the servers crashed.', k: 'So', a: ['So high was the demand that the servers crashed.'] },
      { s: 'Its influence is so great that no politician dares to criticise it.', k: 'Such', a: ['Such is its influence that no politician dares to criticise it.', 'such is its influence that no politician dares criticise it', 'such is its influence that no politician dares to criticise it'] },
    ],
    test: any(R('^so [a-z]+(?: [a-z]+)? AUX\\b.*\\bthat\\b'), /^such (?:is|was|are|were|has been|had been)\b.*\bthat\b/),
  },
  {
    id: 'nor-inv', fam: 'inv', name: 'Nor / Neither + inversion',
    form: '…, nor + auxiliaire + sujet + verbe ; Neither + auxiliaire + sujet + verbe',
    use: 'Ajoute un second élément négatif avec élégance, sans répéter « not… either ».',
    ex: [
      ['The report does not mention costs, nor does it propose a timetable.', 'Le rapport ne mentionne pas les coûts, et il ne propose pas non plus de calendrier.'],
      ['Governments cannot solve the crisis alone; nor should they try to.', 'Les gouvernements ne peuvent pas résoudre la crise seuls ; ils ne devraient d’ailleurs pas essayer.'],
    ],
    trap: 'Après nor, l’auxiliaire passe devant le sujet et la proposition reste affirmative : « nor does it », pas « nor it does not ».',
    tr: [
      { s: 'The app does not collect data and it does not show ads either.', k: 'nor', a: ['The app does not collect data, nor does it show ads.', 'the app does not collect data and nor does it show ads'] },
      { s: 'The minister did not apologise, and she did not resign either.', k: 'nor', a: ['The minister did not apologise, nor did she resign.', 'the minister did not apologise and nor did she resign'] },
    ],
    test: any(R('\\bnor AUX (?:it|they|we|i|you|he|she|this|that|the|there|these|those|anyone|anybody|governments?|people|[a-z]+s)\\b'), R('^neither AUX (?:it|they|we|i|you|he|she|this|that|the|there)\\b')),
  },

  /* ------------------------------------------------------------ mise en relief */
  {
    id: 'cleft', fam: 'rel', name: 'It is… that (phrase clivée)',
    form: 'It is / was + élément mis en relief + that / who…',
    use: 'Met en valeur un élément précis (un acteur, une cause, un moment) ; parfait pour corriger une idée reçue.',
    ex: [
      ['It is not technology that destroys jobs, but the way we choose to use it.', 'Ce n’est pas la technologie qui détruit des emplois, mais la façon dont nous choisissons de l’utiliser.'],
      ['It was only in 2015 that the agreement was finally signed.', 'Ce n’est qu’en 2015 que l’accord a finalement été signé.'],
    ],
    trap: 'À ne pas confondre avec « It is important that… » (simple tournure impersonnelle) : dans la clivée, on peut retirer « it is… that » et retrouver une phrase complète.',
    tr: [
      { s: 'Consumers, not governments, will decide the future of meat.', k: 'It is', a: ['It is consumers, not governments, who will decide the future of meat.', 'it is consumers not governments that will decide the future of meat', 'it is consumers rather than governments who will decide the future of meat', 'it is consumers rather than governments that will decide the future of meat', 'it is not governments but consumers who will decide the future of meat', 'it is not governments but consumers that will decide the future of meat'] },
      { s: 'The problem became visible only after the storm.', k: 'It was', a: ['It was only after the storm that the problem became visible.'] },
    ],
    test: cleft,
  },
  {
    id: 'pseudo-cleft', fam: 'rel', name: 'What… is (pseudo-clivée)',
    form: 'What + sujet + verbe + is / was + élément mis en relief ; All (that) we need is…',
    use: 'Annonce l’essentiel : idéal pour une problématique ou une conclusion (« What is at stake is… »).',
    ex: [
      ['What worries scientists most is the speed of the change.', 'Ce qui inquiète le plus les scientifiques, c’est la rapidité du changement.'],
      ['What we need is not more data but better questions.', 'Ce dont nous avons besoin, ce n’est pas de plus de données mais de meilleures questions.'],
    ],
    trap: 'Le verbe be reste au singulier, accordé avec la proposition en what : « What we need is new laws » est correct.',
    tr: [
      { s: 'Long-term thinking is what politicians lack.', k: 'What', a: ['What politicians lack is long-term thinking.'] },
      { s: 'The cost of the project surprised me most.', k: 'What', a: ['What surprised me most was the cost of the project.', 'what surprised me most is the cost of the project', 'what surprised me the most was the cost of the project'] },
    ],
    test: (s, raw) => noQ(raw) && !/^what(?:'s| is) more\b/.test(s) && (/^what [a-z]+(?: [a-z']+){0,8}? (?:is|was|remains|seems|matters)\b/.test(s) || /^all (?:that )?(?:we|you|they|i|one|he|she|it|this|governments?|people|society)\b(?: [a-z']+){1,6}? (?:is|was)\b/.test(s)),
  },

  /* ------------------------------------------------------------ hypothèse */
  {
    id: 'cond-inv', fam: 'hyp', name: 'Condition inversée (Had… / Were… / Should…)',
    form: 'Had + sujet + participe passé… ; Were it not for… ; Should + sujet + verbe…',
    use: 'Remplace « if » dans un registre soutenu : hypothèse sur le passé (Had), irréel (Were), éventualité (Should).',
    ex: [
      ['Had the warnings been taken seriously, the flood could have been avoided.', 'Si l’on avait pris les avertissements au sérieux, l’inondation aurait pu être évitée.'],
      ['Were it not for public funding, most vaccines would never have been developed.', 'Sans les financements publics, la plupart des vaccins n’auraient jamais été mis au point.'],
    ],
    trap: 'Pas de « if » avec l’inversion, et pas de contraction à la négation : « Had they not known », jamais « Hadn’t they known ».',
    tr: [
      { s: 'If the company had invested earlier, it would not have gone bankrupt.', k: 'Had', a: ['Had the company invested earlier, it would not have gone bankrupt.'] },
      { s: 'Without the internet, remote work would be impossible.', k: 'Were it not', a: ['Were it not for the internet, remote work would be impossible.'] },
    ],
    test: (s, raw) => noQ(raw) && s.includes(',') && /^(?:had|were|should) (?:it|we|they|i|you|he|she|the|this|that|these|those|governments?|people|society|scientists?|companies|our|their|his|her|its|anyone|someone|[a-z]+s)\b/.test(s),
  },
  {
    id: 'were-to', fam: 'hyp', name: 'If… were to / Were… to (hypothèse improbable)',
    form: 'If + sujet + were to + verbe… ; Were + sujet + to + verbe…',
    use: 'Envisage une hypothèse peu probable ou provocatrice : typique de l’argumentation (« Si demain… »).',
    ex: [
      ['If social networks were to disappear tomorrow, would democracy be any healthier?', 'Si les réseaux sociaux disparaissaient demain, la démocratie s’en porterait-elle mieux ?'],
      ['Were the Gulf Stream to collapse, winters in Europe would become much harsher.', 'Si le Gulf Stream venait à s’effondrer, les hivers européens deviendraient bien plus rudes.'],
    ],
    trap: 'Toujours were, même au singulier (« If it were to happen »), et le conditionnel dans la principale.',
    tr: [
      { s: 'Suppose oil prices doubled: what would happen to airlines?', k: 'were to', a: ['If oil prices were to double, what would happen to airlines?', 'were oil prices to double what would happen to airlines'] },
      { s: 'If AI ever replaced doctors, patients would lose trust.', k: 'Were', a: ['Were AI ever to replace doctors, patients would lose trust.', 'were ai to replace doctors patients would lose trust', 'were ai to ever replace doctors patients would lose trust'] },
    ],
    test: any(/\bif (?:[a-z']+ ){1,4}?(?:were|was) (?:ever )?to [a-z]+/, /^were (?:[a-z']+ ){1,4}?(?:ever )?to [a-z]+/),
  },
  {
    id: 'time-rather', fam: 'hyp', name: 'It’s high time / would rather + prétérit',
    form: 'It is (high) time + sujet + prétérit ; would rather + sujet + prétérit',
    use: 'Réclame un changement qui tarde, ou exprime une préférence qui porte sur quelqu’un d’autre.',
    ex: [
      ['It is high time governments took the plastic crisis seriously.', 'Il est grand temps que les gouvernements prennent au sérieux la crise du plastique.'],
      ['Many teachers would rather students wrote their essays by hand.', 'Beaucoup de professeurs préféreraient que les élèves rédigent leurs dissertations à la main.'],
    ],
    trap: 'Le prétérit a ici une valeur d’irréel : « It’s time we acted », pas « we act » ni « we should act ».',
    tr: [
      { s: 'We should act now; it is already very late.', k: 'high time', a: ['It is high time we acted.'] },
      { s: 'I would prefer you not to use your phone during the meeting.', k: 'rather', a: ['I would rather you did not use your phone during the meeting.', 'i would rather you did not use your phone in the meeting'] },
    ],
    test: any(/\bit (?:is|was) (?:high |about )?time (?!to\b|for\b|of\b|and\b|is\b|has\b)[a-z]/, /\b(?:would|'d) rather (?:we|they|you|i|he|she|it|people|students|the|our|their|governments?|someone|everyone|nobody|citizens|consumers|companies|children|parents|teachers)\b/),
  },
  {
    id: 'wish', fam: 'hyp', name: 'I wish / If only + past perfect',
    form: 'wish / If only + sujet + prétérit (irréel du présent) ou past perfect (regret sur le passé)',
    use: 'Exprime un regret ou un souhait irréalisable : donne de la hauteur à une conclusion.',
    ex: [
      ['If only we had listened to the climate scientists of the 1980s.', 'Si seulement nous avions écouté les climatologues des années 1980.'],
      ['Many workers wish their jobs were less dependent on algorithms.', 'Beaucoup de salariés aimeraient que leur emploi dépende moins des algorithmes.'],
    ],
    trap: 'Regret sur le passé = past perfect : « I wish I had known », jamais « I wish I would have known ».',
    tr: [
      { s: 'It is a pity we did not invest in renewables earlier.', k: 'wish', a: ['I wish we had invested in renewables earlier.', 'we wish we had invested in renewables earlier', 'one wishes we had invested in renewables earlier'] },
      { s: 'I regret not learning to code at school.', k: 'If only', a: ['If only I had learnt to code at school.', 'if only i had learned to code at school'] },
    ],
    test: any(/\b(?:if only|wish(?:es|ed)?)\b (?!to\b)(?:that )?(?:[a-z']+ ){0,4}?(?:had|were|could|would|did|knew)\b/),
  },
  {
    id: 'subjunctive', fam: 'hyp', name: 'Subjonctif après insist, recommend, essential…',
    form: 'insist / recommend / demand / suggest / it is essential + that + sujet + base verbale (sans -s, « be » à toutes les personnes)',
    use: 'Formule une exigence ou une recommandation de façon soutenue, comme dans les textes officiels.',
    ex: [
      ['Experts recommend that every household install a water meter.', 'Les experts recommandent que chaque foyer installe un compteur d’eau.'],
      ['It is essential that the data be stored in Europe.', 'Il est essentiel que les données soient stockées en Europe.'],
    ],
    trap: 'Pas de -s à la 3e personne et « be » à toutes les personnes : « that he be », « that it not be ». « Should + verbe » est correct mais ne compte pas comme subjonctif.',
    tr: [
      { s: 'The union demanded that the factory should be closed.', k: 'be closed', a: ['The union demanded that the factory be closed.'] },
      { s: 'The doctor told him he absolutely had to stop smoking.', k: 'insisted', a: ['The doctor insisted that he stop smoking.', 'the doctor insisted he stop smoking'] },
    ],
    test: subjunctive,
  },

  /* ------------------------------------------------------------ concession */
  {
    id: 'concessive-as', fam: 'con', name: 'Adjectif + as + sujet + verbe (Hard as it may seem)',
    form: 'Adjectif / adverbe + as + sujet + verbe, … (Much as I admire…, Strange as it may seem…)',
    use: 'Concède un point avant de le dépasser : plus élégant que « although ».',
    ex: [
      ['Tempting as it may be, banning smartphones in schools will not solve the problem.', 'Aussi tentant que ce soit, interdire les smartphones à l’école ne résoudra pas le problème.'],
      ['Much as I admire their ambition, the plan seems unrealistic.', 'Bien que j’admire leur ambition, le projet paraît irréaliste.'],
    ],
    trap: 'Rien devant l’adjectif : « Hard as it is », pas « So hard as it is » ; « As hard as it is » en tête de phrase est surtout américain et familier.',
    tr: [
      { s: 'Although the idea seems strange, it has been tested successfully.', k: 'Strange as', a: ['Strange as it may seem, the idea has been tested successfully.', 'strange as it may seem it has been tested successfully', 'strange as it seems it has been tested successfully', 'strange as the idea may seem it has been tested successfully', 'strange as the idea seems it has been tested successfully', 'strange as it might seem it has been tested successfully'] },
      { s: 'Although I respect their work, I disagree with their conclusions.', k: 'Much as', a: ['Much as I respect their work, I disagree with their conclusions.'] },
    ],
    test: any(/^(?!such\b|just\b|so\b|as\b|known\b|same\b|insofar\b|inasmuch\b|well\b)[a-z]+ as (?:it|they|we|i|you|he|she|this|that|these|those|the|some|many|one|our|their|his|her|its)\b[^,]*,/, /^try as (?:they|we|i|you|he|she|it|one) (?:might|may)\b/),
  },
  {
    id: 'however-adj', fam: 'con', name: 'However + adjectif / No matter how',
    form: 'However + adjectif / adverbe + sujet + verbe ; No matter how / what / who…',
    use: 'Affirme qu’une conclusion tient quel que soit le degré ou la circonstance.',
    ex: [
      ['However efficient solar panels become, we will still need to consume less.', 'Aussi efficaces que deviennent les panneaux solaires, il nous faudra quand même consommer moins.'],
      ['No matter how strict the rules are, some companies will find loopholes.', 'Aussi strictes que soient les règles, certaines entreprises trouveront des failles.'],
    ],
    trap: '« However, » avec virgule = « cependant » ; sans virgule + adjectif = « si… que ». Pas de will dans la subordonnée : « however hard we try ».',
    tr: [
      { s: 'Even if we try very hard, we cannot predict every crisis.', k: 'However', a: ['However hard we try, we cannot predict every crisis.'] },
      { s: 'Whatever the price is, people will buy the new phone.', k: 'No matter', a: ['No matter what the price is, people will buy the new phone.', 'no matter how high the price is people will buy the new phone', 'no matter what the price people will buy the new phone', 'no matter how expensive the new phone is people will buy it'] },
    ],
    test: any(/\bno matter (?:how|what|who|where|when|whether|which)\b/, /(?:^|[,;:] )however (?!,)[a-z]+ (?:[a-z]+ )?(?:it|they|we|i|you|he|she|the|this|that|these|those|people|one|our|their|a|an|governments?|technology|[a-z]+s)\b/),
  },
  {
    id: 'not-that', fam: 'con', name: 'Not that… (« non pas que »)',
    form: 'Phrase affirmative. Not that + proposition',
    use: 'Prévient un malentendu juste après une affirmation, souvent avec une pointe d’ironie.',
    ex: [
      ['The reform was quietly abandoned. Not that anyone was surprised.', 'La réforme a été discrètement abandonnée. Non pas que quiconque ait été surpris.'],
      ['Remote work is here to stay – not that offices will disappear altogether.', 'Le télétravail est là pour durer, non pas que les bureaux vont disparaître complètement.'],
    ],
    trap: 'Ni inversion ni subjonctif après « Not that » : « Not that it matters ». À ne pas confondre avec « It is not that simple ».',
    tr: [
      { s: 'The museum is free now. I don’t mean that it was expensive before.', k: 'Not that', a: ['The museum is free now – not that it was expensive before.'] },
      { s: 'He finally apologised, although it changed nothing.', k: 'Not that', a: ['He finally apologised – not that it changed anything.', 'he finally apologised not that it made any difference'] },
    ],
    test: any(/(?:^|[,;:–—-] ?)not that (?:it|they|we|i|you|he|she|this|the|anyone|anybody|anything|there|people|everyone|any|many|much|[a-z]+s)\b/),
  },

  /* ------------------------------------------------------------ nuance */
  {
    id: 'modal-perfect', fam: 'nua', name: 'Modal + have + participe passé',
    form: 'should / could / might / must / cannot + have + participe passé',
    use: 'Juge le passé : reproche (should have), possibilité non réalisée (could have), déduction (must have, cannot have).',
    ex: [
      ['The crisis could have been avoided had the banks been properly regulated.', 'La crise aurait pu être évitée si les banques avaient été correctement régulées.'],
      ['The authors cannot have ignored the risks: they were described as early as 2010.', 'Les auteurs ne peuvent pas avoir ignoré les risques : ils étaient décrits dès 2010.'],
    ],
    trap: 'Jamais « should of » ; et must have = déduction (« a dû », « a sûrement »), pas une obligation passée (had to).',
    tr: [
      { s: 'It was a mistake for the government to ignore the report.', k: 'should', a: ['The government should not have ignored the report.', 'the government should never have ignored the report'] },
      { s: 'I am sure the authors knew about the bias.', k: 'must', a: ['The authors must have known about the bias.'] },
    ],
    test: any(/\b(?:should|could|might|may|must|cannot|ought to|need not)(?: not)?(?: [a-z]+ly| never| well| easily| also)? have (?:been|[a-z]+(?:ed|en|wn|ne|t|ght|ung|un|ade|id|ld|ord|ept|ost|ound|ung|uck))\b/),
  },
  {
    id: 'reporting', fam: 'nua', name: 'Passif de rapport (is said to…)',
    form: 'Sujet + is said / thought / believed / estimated + to + verbe (ou to have + participe passé)',
    use: 'Rapporte une opinion ou un chiffre sans le prendre à son compte : indispensable en synthèse de documents.',
    ex: [
      ['The new variant is believed to be more contagious.', 'On pense que le nouveau variant est plus contagieux.'],
      ['Around 70% of the world’s fresh water is estimated to be used for agriculture.', 'On estime qu’environ 70 % de l’eau douce mondiale sert à l’agriculture.'],
    ],
    trap: 'Pour un fait passé, to have + participe passé : « He is said to have resigned » (on dit qu’il a démissionné).',
    tr: [
      { s: 'People say that the CEO resigned last night.', k: 'is said', a: ['The CEO is said to have resigned last night.'] },
      { s: 'Experts believe that the reform will cost billions.', k: 'is believed', a: ['The reform is believed to cost billions.', 'the reform is believed to be going to cost billions', 'the reform is expected to cost billions'] },
    ],
    test: any(/\b(?:is|are|was|were|has been|have been)(?: widely| commonly| often| generally| now| also| still)? (?:said|thought|believed|reported|known|expected|estimated|considered|alleged|supposed|claimed|rumoured|rumored|understood|feared|assumed|presumed) to (?:have )?[a-z]+/),
  },
  {
    id: 'hedge', fam: 'nua', name: 'Modaliser : it would seem that, arguably, to some extent',
    form: 'It would seem / appear that… ; arguably ; to some extent ; it could be argued that…',
    use: 'Nuance une affirmation pour la rendre défendable : ce que les correcteurs appellent « prendre du recul ».',
    ex: [
      ['It would seem that the four-day week works best in small firms.', 'Il semblerait que la semaine de quatre jours fonctionne mieux dans les petites entreprises.'],
      ['Social media is arguably the most powerful advertising tool ever invented.', 'Les réseaux sociaux sont sans doute l’outil publicitaire le plus puissant jamais inventé.'],
    ],
    trap: 'Arguably se place juste devant ce qui est discutable (« is arguably the most… ») ; une nuance par idée suffit, sinon le propos devient flou.',
    tr: [
      { s: 'Perhaps the reform came too late.', k: 'would seem', a: ['It would seem that the reform came too late.', 'it would seem the reform came too late'] },
      { s: 'One could say this is the most important invention of the century.', k: 'arguably', a: ['This is arguably the most important invention of the century.'] },
    ],
    test: any(/\b(?:it would (?:seem|appear)(?: that)?|arguably|to (?:some|a certain|a large) extent|it could be argued(?: that)?|one (?:might|could) argue(?: that)?)\b/),
  },
  {
    id: 'let-alone', fam: 'nua', name: 'Let alone (« et encore moins »)',
    form: 'Proposition négative ou restrictive + let alone + élément encore moins probable',
    use: 'Enchaîne une deuxième impossibilité, plus forte que la première.',
    ex: [
      ['Most people cannot name their local MP, let alone explain what the Senate does.', 'La plupart des gens ne savent pas nommer leur député, et encore moins expliquer ce que fait le Sénat.'],
      ['The startup can barely pay its staff, let alone fund research.', 'La start-up peut à peine payer ses salariés, et encore moins financer de la recherche.'],
    ],
    trap: 'La première partie doit être négative ou restrictive (cannot, barely, hardly, few) ; let alone n’est pas suivi d’un sujet.',
    tr: [
      { s: 'Few students understand the theorem, and even fewer can prove it.', k: 'let alone', a: ['Few students understand the theorem, let alone prove it.', 'few students understand the theorem let alone can prove it'] },
      { s: 'The country cannot feed its population, so exporting food is out of the question.', k: 'let alone', a: ['The country cannot feed its population, let alone export food.'] },
    ],
    test: any(/\blet alone\b/),
  },

  /* ------------------------------------------------------------ phrases liées */
  {
    id: 'participial', fam: 'lien', name: 'Proposition participiale (Having…, Faced with…)',
    form: 'Having + participe passé, … ; participe passé en tête (Faced with…, Driven by…), …',
    use: 'Condense une cause ou deux actions successives en une seule phrase ; le sujet doit être le même.',
    ex: [
      ['Having lost its main customer, the company had to rethink its strategy.', 'Ayant perdu son principal client, l’entreprise a dû revoir sa stratégie.'],
      ['Faced with rising prices, many households are cutting back on heating.', 'Face à la hausse des prix, de nombreux ménages réduisent leur chauffage.'],
    ],
    trap: 'Le sujet sous-entendu doit être celui de la principale : « Having read the report, the conclusions seemed clear » est faux (ce ne sont pas les conclusions qui ont lu).',
    tr: [
      { s: 'The committee read the report and then rejected the proposal.', k: 'Having', a: ['Having read the report, the committee rejected the proposal.'] },
      { s: 'Because they were faced with a water shortage, farmers changed crops.', k: 'Faced', a: ['Faced with a water shortage, farmers changed crops.', 'faced with a water shortage farmers changed their crops'] },
    ],
    test: any(/^(?:not )?having (?:been |also |already |just |finally )?(?:been|[a-z]+(?:ed|en|wn|ne|t|ght|ung|un|ade|ead|id|ld|ord|ept|ost|ound|uck|one|ome|ade))\b[^,]*,/, /^(?:faced|confronted|driven|compared|given|seen|viewed|built|designed|left|caught|forced|encouraged|inspired|backed|fuelled|fueled|deprived|exposed|combined|coupled|taken|born|raised|armed|freed|struck|hit|threatened|pressed|pushed) (?:with|by|to|as|from|in|on|for|together|up|out)\b[^,]*,/),
  },
  {
    id: 'of-which', fam: 'lien', name: 'Relative après quantifieur (most of which…)',
    form: 'Nom, + some / most / none / all / few + of which (choses) / of whom (personnes)',
    use: 'Ajoute une précision chiffrée ou nuancée sans couper la phrase en deux.',
    ex: [
      ['The study surveyed 2,000 teenagers, most of whom use their phone after midnight.', 'L’étude a interrogé 2 000 adolescents, dont la plupart utilisent leur téléphone après minuit.'],
      ['The plan lists forty measures, none of which has been funded so far.', 'Le plan prévoit quarante mesures, dont aucune n’a été financée à ce jour.'],
    ],
    trap: 'Of whom pour des personnes, of which pour des choses ; et pas « most of them » après une virgule pour relier deux propositions.',
    tr: [
      { s: 'The city has 300 buses. Only ten of them are electric.', k: 'of which', a: ['The city has 300 buses, only ten of which are electric.'] },
      { s: 'The startup hired fifty engineers. Most of them come from abroad.', k: 'whom', a: ['The startup hired fifty engineers, most of whom come from abroad.'] },
    ],
    test: any(/\b(?:some|many|most|all|none|few|both|each|one|half|several|neither|either|much|two|three|four|five|a third|a quarter|the majority|a number|any|a few|only [a-z]+|[0-9]+%?)\s+of (?:which|whom)\b/),
  },
  {
    id: 'the-more', fam: 'lien', name: 'The more…, the more…',
    form: 'The + comparatif + sujet + verbe, the + comparatif + sujet + verbe',
    use: 'Montre que deux phénomènes évoluent ensemble : frappant en introduction ou en conclusion.',
    ex: [
      ['The more data we collect, the harder it becomes to protect privacy.', 'Plus nous collectons de données, plus il devient difficile de protéger la vie privée.'],
      ['The longer we wait, the more expensive the transition will be.', 'Plus nous attendons, plus la transition coûtera cher.'],
    ],
    trap: 'Pas de « more » devant un comparatif en -er (« the more easier ») ; pas de will dans la première partie : « The longer we wait… ».',
    tr: [
      { s: 'If you practise more, you will make fewer mistakes.', k: 'The more', a: ['The more you practise, the fewer mistakes you will make.', 'the more you practise the fewer mistakes you make'] },
      { s: 'When products are cheap, people throw them away more easily.', k: 'The cheaper', a: ['The cheaper products are, the more easily people throw them away.', 'the cheaper the products are the more easily people throw them away', 'the cheaper the products the more easily people throw them away', 'the cheaper products are the more easily people throw them out'] },
    ],
    test: any(R(`\\bthe ${CMP}\\b[^.;,]*, ?the ${CMP}\\b`), R(`\\bthe ${CMP} the (?:better|worse)\\b`)),
  },
];

export const TOURNURE_BY_ID = Object.fromEntries(TOURNURES.map((t) => [t.id, t]));
export const FAMILY_NAME = Object.fromEntries(FAMILIES);

/** Sujets de paragraphe, comme à l'écrit ou à l'oral des concours. */
export const SUJETS = [
  ['Should cars be banned from city centres?', 'Faut-il bannir la voiture des centres-villes ?'],
  ['Is artificial intelligence a threat to employment or an opportunity?', 'L’IA, menace ou chance pour l’emploi ?'],
  ['Should social media be forbidden for children under fifteen?', 'Faut-il interdire les réseaux sociaux aux moins de quinze ans ?'],
  ['Can technology alone solve the climate crisis?', 'La technologie peut-elle à elle seule résoudre la crise climatique ?'],
  ['Is nuclear power indispensable to the energy transition?', 'Le nucléaire est-il indispensable à la transition énergétique ?'],
  ['Should higher education be free for everyone?', 'L’enseignement supérieur doit-il être gratuit pour tous ?'],
  ['Is remote work the future of work?', 'Le télétravail est-il l’avenir du travail ?'],
  ['Should space exploration remain a priority while problems remain on Earth?', 'L’exploration spatiale doit-elle rester une priorité tant qu’il reste des problèmes sur Terre ?'],
  ['Do we still need to learn foreign languages in the age of machine translation?', 'Faut-il encore apprendre les langues à l’heure de la traduction automatique ?'],
  ['Should voting be compulsory?', 'Le vote doit-il être obligatoire ?'],
  ['Is fast fashion compatible with a sustainable future?', 'La mode jetable est-elle compatible avec un avenir durable ?'],
  ['Should scientists be allowed to edit human genes?', 'Faut-il autoriser les scientifiques à modifier les gènes humains ?'],
  ['Are video games a waste of time or a new art form?', 'Les jeux vidéo : perte de temps ou nouvel art ?'],
  ['Should mass tourism be restricted to protect fragile places?', 'Faut-il limiter le tourisme de masse pour protéger les lieux fragiles ?'],
  ['Is privacy dead in the digital age?', 'La vie privée est-elle morte à l’ère numérique ?'],
  ['Should meat be taxed like tobacco?', 'Faut-il taxer la viande comme le tabac ?'],
  ['Should engineers be held responsible for how their inventions are used?', 'Les ingénieurs sont-ils responsables de l’usage de leurs inventions ?'],
  ['Are cities the solution or the problem in the fight against climate change?', 'Les villes, solution ou problème face au changement climatique ?'],
];
