// Cartes de grammaire anglaise (programme de prépa : points qui reviennent en
// colle, en version et en thème). Une ligne par carte : « recto|verso|règle ».
// Le recto est une phrase à compléter (___) ou à traduire.

const CHAPTERS = [
  {
    id: 'g1', name: 'Prétérit ou present perfect', emoji: '⏳',
    rule: 'Prétérit : action terminée, datée, coupée du présent (yesterday, in 2010, ago, when…). Present perfect : bilan présent d’une action passée, ou action qui dure jusqu’à maintenant (since, for, already, yet, ever, never, so far).',
    cards: `
I ___ (see) that film last week.|saw|Moment passé précis (last week) → prétérit.
I ___ (never / be) to Scotland.|have never been|Expérience jusqu'à maintenant, pas de date → present perfect.
She ___ (live) in Leeds since 2019.|has lived / has been living|since + point de départ → present perfect.
They ___ (move) to Canada ten years ago.|moved|ago → toujours le prétérit.
___ you ___ (finish) your homework yet?|Have … finished|yet (question/négation) → present perfect.
Shakespeare ___ (write) about 39 plays.|wrote|Personne morte, période révolue → prétérit.
The government ___ just ___ (announce) new measures.|has … announced|just = passé très récent avec effet présent → present perfect.
When ___ the Berlin Wall ___ (fall)?|did … fall|Question avec when → prétérit.
Unemployment ___ (rise) sharply over the past five years.|has risen|over the past five years : période qui va jusqu'à maintenant.
Traduis : Je ne l'ai pas vu depuis des années.|I haven't seen him for years.|depuis + durée → for ; action jusqu'à maintenant → present perfect.
Traduis : Il est arrivé hier soir.|He arrived last night.|Moment daté → prétérit (pas de present perfect avec last night).
This is the first time I ___ (speak) in public.|have spoken|This is the first time + present perfect.
`,
  },
  {
    id: 'g2', name: 'Since, for, ago, during', emoji: '📅',
    rule: 'since + point de départ (since 2020, since Monday). for + durée (for two years). ago = il y a, avec le prétérit. during = pendant (une période nommée), while = pendant que (+ verbe).',
    cards: `
I have been studying English ___ ten years.|for|Durée → for.
She has worked here ___ January.|since|Point de départ → since.
The company was founded fifty years ___.|ago|il y a → ago, avec le prétérit.
It rained ___ the whole match.|during|Pendant + nom de période → during.
He fell asleep ___ he was watching TV.|while|Pendant que + proposition → while.
Traduis : Depuis combien de temps apprends-tu l'anglais ?|How long have you been learning English?|Depuis combien de temps → How long + present perfect (be + -ing).
Traduis : J'attends depuis une heure.|I have been waiting for an hour.|Le présent français « depuis » → present perfect (souvent be + -ing).
Traduis : Il y a deux ans qu'ils sont partis.|They left two years ago. / It is two years since they left.|Il y a … que + action ponctuelle → ago (prétérit) ou It is … since.
`,
  },
  {
    id: 'g3', name: 'Futur & conditionnel', emoji: '🔮',
    rule: 'will : prédiction, décision sur le moment. be going to : intention, prévision fondée sur un indice. Présent en be + -ing : projet organisé. Après when, as soon as, until… : présent (pas de will).',
    cards: `
Look at those clouds! It ___ (rain).|is going to rain|Indice présent → be going to.
I'll call you when I ___ (arrive).|arrive|Après when (sens futur) → présent simple, pas de will.
We ___ (meet) the director tomorrow at 10.|are meeting|Rendez-vous organisé → présent en be + -ing.
By 2050, the population ___ (reach) ten billion.|will have reached|by + date future → futur antérieur (will have + participe).
Traduis : Je te le dirai dès qu'il sera là.|I'll tell you as soon as he is here.|as soon as + présent.
Traduis : Il a dit qu'il viendrait.|He said he would come.|Futur dans le passé → would.
The train ___ (leave) at 6.15 tomorrow morning.|leaves|Horaire officiel → présent simple.
Traduis : Elle est sur le point de partir.|She is about to leave.|être sur le point de → be about to.
`,
  },
  {
    id: 'g4', name: 'Les modaux', emoji: '🎚️',
    rule: 'can / could (capacité, permission), may / might (éventualité), must (obligation venant de soi, déduction quasi certaine), have to (obligation extérieure), should / ought to (conseil), needn’t / don’t have to (absence d’obligation), mustn’t (interdiction). Modal + have + participe = regard sur le passé.',
    cards: `
You ___ smoke here: it's forbidden.|mustn't|Interdiction → mustn't.
You ___ come if you don't want to.|don't have to / needn't|Absence d'obligation (≠ mustn't).
He's not answering. He ___ be asleep.|must|Déduction quasi certaine → must.
She ___ have missed the train: she's never late.|must|must have + participe : déduction sur le passé.
You ___ have told me! (reproche)|should|should have + participe = reproche (tu aurais dû).
It ___ rain later, take an umbrella.|may / might|Éventualité → may / might.
Traduis : Il a peut-être oublié.|He may/might have forgotten.|Éventualité dans le passé → may/might have + participe.
Traduis : Je n'ai pas pu venir.|I couldn't come. / I wasn't able to come.|Capacité dans le passé → couldn't / wasn't able to.
Traduis : Tu n'aurais pas dû dire ça.|You shouldn't have said that.|should have + participe.
Traduis : On devra payer plus d'impôts.|We will have to pay more taxes.|must n'a pas de futur → will have to.
Traduis : Il se peut qu'il ne vienne pas.|He may not come.|may not = il se peut que… ne… pas.
`,
  },
  {
    id: 'g5', name: 'La voix passive', emoji: '🔄',
    rule: 'be (au temps voulu) + participe passé. L’agent est introduit par by. Très fréquent en anglais : « on » se traduit souvent par un passif (It is said that…, He is said to…).',
    cards: `
Mise au passif : They built the bridge in 1890.|The bridge was built in 1890.|be au prétérit + participe.
Mise au passif : Someone is repairing my car.|My car is being repaired.|be + being + participe (forme progressive).
Mise au passif : They have cancelled the flight.|The flight has been cancelled.|have been + participe.
Traduis : On m'a dit de rester.|I was told to stay.|« On m'a dit » → I was told (le complément devient sujet).
Traduis : On dit qu'il est très riche.|He is said to be very rich. / It is said that he is very rich.|be said to + infinitif.
Traduis : Cette loi sera votée demain.|This law will be passed tomorrow.|will be + participe.
Traduis : Le projet doit être terminé avant lundi.|The project must be finished by Monday.|modal + be + participe ; avant (date limite) → by.
Mise au passif : People expect prices to rise.|Prices are expected to rise.|be expected to + infinitif.
`,
  },
  {
    id: 'g6', name: 'Discours indirect', emoji: '💬',
    rule: 'Au passé, on recule d’un temps (présent → prétérit, prétérit/present perfect → past perfect, will → would). Les repères changent (now → then, tomorrow → the next day, here → there). Questions : pas d’inversion, if/whether.',
    cards: `
Discours indirect : "I am tired," she said.|She said (that) she was tired.|Présent → prétérit.
Discours indirect : "We will win," he said.|He said they would win.|will → would.
Discours indirect : "I have lost my keys," he said.|He said he had lost his keys.|Present perfect → past perfect.
Discours indirect : "Are you coming?" she asked me.|She asked me if/whether I was coming.|Question fermée → if/whether, sans inversion.
Discours indirect : "Where do you live?" he asked.|He asked me where I lived.|Question ouverte : ordre sujet + verbe, sans do.
Discours indirect : "Don't touch it!" she told him.|She told him not to touch it.|Ordre négatif → tell somebody not to + verbe.
"I'll do it tomorrow." → He said he would do it ___.|the next day / the following day|tomorrow → the next day.
Traduis : Il m'a demandé ce que je voulais.|He asked me what I wanted.|Pas d'inversion dans la question indirecte.
`,
  },
  {
    id: 'g7', name: 'Les relatives', emoji: '🔗',
    rule: 'who (personne), which (chose), that (les deux, relative déterminative), whose (dont, possession), where, when. On peut omettre le relatif complément. Relative explicative (entre virgules) : pas de that.',
    cards: `
The woman ___ lives next door is a doctor.|who / that|Antécédent humain sujet → who/that.
The book ___ I bought is great.|(that / which) — peut être omis|Relatif complément : souvent omis.
That's the man ___ car was stolen.|whose|dont + possession → whose.
London, ___ is the capital, has 9 million inhabitants.|which|Relative explicative (virgules) → which, jamais that.
This is the town ___ I was born.|where|Lieu → where.
Traduis : Ce dont tu as besoin, c'est de repos.|What you need is rest.|Ce que / ce dont → what.
Traduis : Il a échoué, ce qui m'a surpris.|He failed, which surprised me.|ce qui (reprenant toute une proposition) → which.
Traduis : la raison pour laquelle il est parti|the reason why he left|la raison pour laquelle → the reason why.
`,
  },
  {
    id: 'g8', name: 'Comparatifs & superlatifs', emoji: '📏',
    rule: 'Adjectif court : -er / the -est (cheaper, the cheapest). Long : more / the most. Irréguliers : good → better → the best, bad → worse → the worst, far → further. Égalité : as … as. De plus en plus : -er and -er / more and more. Plus… plus : the more…, the more…',
    cards: `
This exercise is ___ (easy) than the last one.|easier|Adjectif court en -y → -ier.
It's the ___ (good) film I've ever seen.|best|good → better → the best.
Things are getting ___ (bad).|worse|bad → worse → the worst.
London is ___ (expensive) than Manchester.|more expensive|Adjectif long → more.
Traduis : de plus en plus cher|more and more expensive|Adjectif long → more and more.
Traduis : de plus en plus grand|bigger and bigger|Adjectif court → -er and -er.
Traduis : Plus on travaille, plus on réussit.|The more you work, the more you succeed.|The more…, the more…
Traduis : Il est aussi grand que son frère.|He is as tall as his brother.|Égalité → as … as.
Traduis : C'est la ville la plus peuplée du pays.|It is the most populated city in the country.|Superlatif + in (lieu), pas of.
`,
  },
  {
    id: 'g9', name: 'Articles & dénombrables', emoji: '🔢',
    rule: 'Pas d’article pour un nom pris dans un sens général (Society, Unemployment, People…). Indénombrables : information, advice, news, research, furniture, evidence, progress, knowledge → singulier, pas de « a ». much/little (indénombrable) ≠ many/few (dénombrable).',
    cards: `
Corrige : The unemployment is rising.|Unemployment is rising.|Sens général → pas d'article.
Corrige : She gave me an advice.|She gave me (a piece of) advice.|advice est indénombrable.
Corrige : The news are bad.|The news is bad.|news est indénombrable singulier.
Corrige : The police has arrived.|The police have arrived.|police est toujours pluriel.
How ___ money do you have?|much|money : indénombrable → much.
There are too ___ cars in the city.|many|cars : dénombrable → many.
Traduis : Les gens sont inquiets.|People are worried.|people : pluriel, sans article au sens général.
Traduis : Il a fait des progrès.|He has made progress.|progress : indénombrable.
Traduis : un meuble|a piece of furniture|furniture : indénombrable.
Traduis : La plupart des étudiants|Most students|La plupart des → most, sans the ni of (sauf groupe précis : most of the students in my class).
`,
  },
  {
    id: 'g10', name: 'Gérondif ou infinitif', emoji: '➰',
    rule: 'Après enjoy, avoid, mind, keep, consider, deny, risk, look forward to, be used to, can’t help : -ing. Après want, decide, hope, refuse, manage, afford, expect : to + verbe. Certains verbes changent de sens : stop, remember, forget, try.',
    cards: `
I enjoy ___ (read).|reading|enjoy + -ing.
She decided ___ (leave).|to leave|decide + to.
I look forward to ___ (hear) from you.|hearing|to est ici une préposition → -ing.
He is used to ___ (get) up early.|getting|be used to + -ing (avoir l'habitude de).
He used to ___ (smoke), but he stopped.|smoke|used to + base verbale : habitude passée révolue.
He stopped ___ (smoke) ten years ago.|smoking|stop + -ing = arrêter de faire.
He stopped ___ (smoke) a cigarette.|to smoke|stop + to = s'arrêter pour faire.
Remember ___ (lock) the door!|to lock|remember to = ne pas oublier de (action à faire).
I remember ___ (meet) her in 2015.|meeting|remember + -ing = se souvenir d'avoir fait.
They can't afford ___ (buy) a house.|to buy|afford + to.
Traduis : Ça ne sert à rien de pleurer.|It's no use crying.|It's no use + -ing.
Traduis : Je ne peux pas m'empêcher de rire.|I can't help laughing.|can't help + -ing.
`,
  },
  {
    id: 'g11', name: 'Hypothèses : if, wish', emoji: '🤔',
    rule: 'If + présent → will (réel). If + prétérit → would (hypothèse). If + past perfect → would have + participe (regret, irréel du passé). I wish / If only + prétérit (souhait présent) ou past perfect (regret). It’s time + prétérit.',
    cards: `
If it ___ (rain), we will stay at home.|rains|Condition réelle → présent / will.
If I ___ (be) rich, I would travel.|were (was)|Hypothèse → prétérit (were à toutes les personnes en anglais soutenu).
If I had known, I ___ (come).|would have come|Irréel du passé → would have + participe.
If she ___ (study) harder, she would have passed.|had studied|Irréel du passé → past perfect après if.
I wish I ___ (have) more time.|had|wish + prétérit = souhait sur le présent.
I wish I ___ (not / say) that.|hadn't said|wish + past perfect = regret sur le passé.
It's high time we ___ (act).|acted|It's (high) time + prétérit.
Traduis : Si j'étais toi, je refuserais.|If I were you, I would refuse.|Conseil → If I were you.
Traduis : À moins qu'il ne pleuve, nous sortirons.|Unless it rains, we will go out.|unless = if … not, suivi du présent.
`,
  },
  {
    id: 'g12', name: 'Questions & question tags', emoji: '❓',
    rule: 'Question : auxiliaire + sujet + verbe (Do you…? Did she…?). Pas d’auxiliaire si le pronom interrogatif est sujet (Who called?). Tag : auxiliaire de la phrase + pronom, polarité inversée (It’s cold, isn’t it?).',
    cards: `
It's a good idea, ___?|isn't it|Phrase affirmative → tag négatif.
You don't like coffee, ___?|do you|Phrase négative → tag affirmatif.
She went to London, ___?|didn't she|Prétérit simple → did.
Let's go, ___?|shall we|Let's → shall we.
Pose la question portant sur le mot souligné : She met [Tom].|Who did she meet?|Pronom complément → auxiliaire did.
Pose la question portant sur le sujet : [Tom] called.|Who called?|Pronom sujet → pas d'auxiliaire.
Traduis : Combien de temps dure le trajet ?|How long does the journey take?|How long + does + take.
Traduis : À quoi ressemble-t-il ?|What does he look like?|ressembler (physique) → look like ; préposition rejetée en fin.
Traduis : De quoi parle l'article ?|What is the article about?|La préposition va en fin de question.
`,
  },
  {
    id: 'g13', name: 'Faire faire, laisser faire', emoji: '🛠️',
    rule: 'make somebody do (contrainte), let somebody do (permission), have somebody do (demander), get somebody to do (persuader). Faire faire quelque chose (service) : have/get something done.',
    cards: `
My parents made me ___ (study).|study|make + COD + base verbale (sans to).
She let him ___ (go).|go|let + COD + base verbale.
I had my hair ___ (cut).|cut|have something done (service rendu).
I got my car ___ (repair).|repaired|get something done.
Traduis : Il m'a fait attendre.|He made me wait. / He kept me waiting.|make + base verbale.
Traduis : Je l'ai convaincu de venir.|I got him to come.|get somebody to do.
Traduis : Laisse-moi t'aider.|Let me help you.|let + base verbale.
Au passif : They made him resign.|He was made to resign.|Au passif, make + to.
`,
  },
  {
    id: 'g14', name: 'Prépositions & verbes', emoji: '📍',
    rule: 'Les prépositions qui suivent un verbe ou un adjectif s’apprennent par cœur : depend on, interested in, responsible for, good at, afraid of, consist of, focus on, rely on, aware of…',
    cards: `
It depends ___ the weather.|on|depend on (jamais of).
She is interested ___ politics.|in|interested in.
He is responsible ___ the project.|for|responsible for.
I'm good ___ maths.|at|good at.
The article focuses ___ climate change.|on|focus on.
The team consists ___ five engineers.|of|consist of.
We can't rely ___ him.|on|rely on.
I'm not aware ___ the problem.|of|aware of.
Traduis : Il a expliqué le problème à ses parents.|He explained the problem to his parents.|explain something to somebody (jamais explain somebody).
Traduis : Écoute-moi !|Listen to me!|listen to.
Traduis : Il attend le bus.|He is waiting for the bus.|wait for.
Traduis : Elle a répondu à la question.|She answered the question.|answer sans préposition.
Traduis : Il est entré dans la pièce.|He entered the room. / He went into the room.|enter sans préposition.
Traduis : Je pense à toi.|I'm thinking of/about you.|think of/about.
`,
  },
  {
    id: 'g15', name: 'Traductions délicates', emoji: '🎯',
    rule: 'Pièges de thème fréquents en colle et à l’écrit.',
    cards: `
Traduis : Il vient de partir.|He has just left.|venir de → have just + participe.
Traduis : Je suis en train de travailler.|I am working.|être en train de → be + -ing.
Traduis : Il a beau essayer, il échoue.|However hard he tries, he fails.|avoir beau → however + adjectif/adverbe.
Traduis : Cela fait longtemps que je ne l'ai pas vu.|I haven't seen him for a long time.|depuis/cela fait + négation → present perfect + for.
Traduis : Il faut que tu partes.|You must leave. / You have to leave.|il faut que → must / have to (+ sujet).
Traduis : Je préfère le thé au café.|I prefer tea to coffee.|prefer A to B.
Traduis : Il est plus intelligent qu'on ne le pense.|He is cleverer than people think.|Pas de « ne » explétif en anglais.
Traduis : Ni lui ni elle n'est venu.|Neither he nor she came.|neither … nor, avec un verbe affirmatif.
Traduis : Il manque deux pages.|Two pages are missing.|il manque → be missing.
Traduis : Tu me manques.|I miss you.|L'ordre s'inverse : I miss you.
Traduis : Plus de la moitié de la population|More than half of the population|plus de + nombre → more than.
Traduis : chaque année|every year / each year|every : tous sans exception ; each : chacun pris séparément.
Traduis : Il s'agit de…|It is about… / It is a question of…|Il s'agit de → It's about / It's a matter of.
Traduis : Quel que soit le résultat,…|Whatever the result,…|quel que soit → whatever.
`,
  },
];

// Verbes irréguliers les plus utiles : « base|prétérit|participe passé|sens ».
const IRREGULAR = `
arise|arose|arisen|survenir
be|was/were|been|être
bear|bore|borne|supporter, porter
beat|beat|beaten|battre
become|became|become|devenir
begin|began|begun|commencer
bend|bent|bent|plier
bet|bet|bet|parier
bind|bound|bound|lier
bite|bit|bitten|mordre
bleed|bled|bled|saigner
blow|blew|blown|souffler
break|broke|broken|casser
bring|brought|brought|apporter
build|built|built|construire
burn|burnt/burned|burnt/burned|brûler
burst|burst|burst|éclater
buy|bought|bought|acheter
catch|caught|caught|attraper
choose|chose|chosen|choisir
come|came|come|venir
cost|cost|cost|coûter
creep|crept|crept|ramper
cut|cut|cut|couper
deal|dealt|dealt|traiter, distribuer
dig|dug|dug|creuser
do|did|done|faire
draw|drew|drawn|dessiner, tirer
dream|dreamt/dreamed|dreamt/dreamed|rêver
drink|drank|drunk|boire
drive|drove|driven|conduire
eat|ate|eaten|manger
fall|fell|fallen|tomber
feed|fed|fed|nourrir
feel|felt|felt|ressentir
fight|fought|fought|se battre
find|found|found|trouver
flee|fled|fled|fuir
fly|flew|flown|voler (avion, oiseau)
forbid|forbade|forbidden|interdire
forecast|forecast|forecast|prévoir
forget|forgot|forgotten|oublier
forgive|forgave|forgiven|pardonner
freeze|froze|frozen|geler
get|got|got (US gotten)|obtenir, devenir
give|gave|given|donner
go|went|gone|aller
grind|ground|ground|moudre
grow|grew|grown|grandir, cultiver
hang|hung|hung|pendre, accrocher
have|had|had|avoir
hear|heard|heard|entendre
hide|hid|hidden|cacher
hit|hit|hit|frapper
hold|held|held|tenir
hurt|hurt|hurt|blesser, faire mal
keep|kept|kept|garder
know|knew|known|savoir, connaître
lay|laid|laid|poser, étendre
lead|led|led|mener
lean|leant/leaned|leant/leaned|se pencher
learn|learnt/learned|learnt/learned|apprendre
leave|left|left|quitter, laisser
lend|lent|lent|prêter
let|let|let|laisser, permettre
lie|lay|lain|être allongé
light|lit|lit|allumer
lose|lost|lost|perdre
make|made|made|fabriquer, faire
mean|meant|meant|signifier
meet|met|met|rencontrer
mistake|mistook|mistaken|confondre
overcome|overcame|overcome|surmonter
pay|paid|paid|payer
put|put|put|mettre
quit|quit|quit|quitter, arrêter
read|read|read|lire
ride|rode|ridden|monter (vélo, cheval)
ring|rang|rung|sonner
rise|rose|risen|s'élever, augmenter
run|ran|run|courir
say|said|said|dire
see|saw|seen|voir
seek|sought|sought|chercher
sell|sold|sold|vendre
send|sent|sent|envoyer
set|set|set|fixer, placer
shake|shook|shaken|secouer
shine|shone|shone|briller
shoot|shot|shot|tirer (arme)
show|showed|shown|montrer
shrink|shrank|shrunk|rétrécir
shut|shut|shut|fermer
sing|sang|sung|chanter
sink|sank|sunk|couler, sombrer
sit|sat|sat|être assis
sleep|slept|slept|dormir
slide|slid|slid|glisser
speak|spoke|spoken|parler
spend|spent|spent|dépenser, passer (du temps)
spread|spread|spread|répandre
stand|stood|stood|être debout
steal|stole|stolen|voler (dérober)
stick|stuck|stuck|coller
sting|stung|stung|piquer
strike|struck|struck|frapper ; faire grève
swear|swore|sworn|jurer
swim|swam|swum|nager
take|took|taken|prendre
teach|taught|taught|enseigner
tear|tore|torn|déchirer
tell|told|told|dire, raconter
think|thought|thought|penser
throw|threw|thrown|jeter, lancer
undergo|underwent|undergone|subir
understand|understood|understood|comprendre
upset|upset|upset|contrarier
wake|woke|woken|se réveiller
wear|wore|worn|porter (vêtement)
win|won|won|gagner
withdraw|withdrew|withdrawn|retirer
write|wrote|written|écrire
`;

export const GRAMMAR = [
  ...CHAPTERS.map((c) => ({
    ...c,
    cards: c.cards.split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => {
      const [front, back, why] = l.split('|');
      return { id: `gram:${c.id}:${i + 1}`, front, back, why };
    }),
  })),
  {
    id: 'irr', name: 'Verbes irréguliers', emoji: '📚',
    rule: 'Base verbale, prétérit, participe passé. Apprends-les par séries : cut-cut-cut, bring-brought-brought, sing-sang-sung…',
    cards: IRREGULAR.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [base, past, pp, fr] = l.split('|');
      return { id: `gram:irr:${base}`, front: `to ${base} (${fr}) → prétérit ? participe passé ?`, back: `${past} · ${pp}`, why: `${base} – ${past} – ${pp} : ${fr}`, irregular: true, base };
    }),
  },
];

export const GRAMMAR_BY_ID = Object.fromEntries(GRAMMAR.map((g) => [g.id, g]));
