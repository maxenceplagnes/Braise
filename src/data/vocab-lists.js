// Listes de vocabulaire supplémentaires (niveau prépa scientifique).
// Format compact : une ligne par mot, « anglais|français ».
// group : 'actu' (thèmes d'actualité, servent aussi à reconnaître le thème d'un article),
//         'civi' (civilisation), 'sciences', 'langue' (outils pour s'exprimer).

export const LISTS = [
  {
    id: 'crime', name: 'Crime & justice', emoji: '⚖️', group: 'actu',
    keywords: ['crime', 'crimes', 'police', 'prison', 'prisons', 'court', 'judge', 'jury', 'sentence', 'sentenced', 'murder', 'violence', 'offender', 'offenders', 'trial', 'guilty', 'gun', 'guns', 'shooting', 'arrest', 'arrested', 'justice'],
    words: `
a crime|un crime, un délit
crime rates|les taux de criminalité
an offence|une infraction, un délit
an offender|un délinquant
a repeat offender|un récidiviste
a criminal record|un casier judiciaire
a burglary|un cambriolage
a theft|un vol
a robbery|un vol à main armée, un braquage
shoplifting|le vol à l'étalage
a murder|un meurtre
manslaughter|un homicide involontaire
an assault|une agression
a knife crime|une agression à l'arme blanche
a shooting|une fusillade
gun control|le contrôle des armes à feu
the right to bear arms|le droit de porter des armes
a gang|un gang
drug trafficking|le trafic de drogue
fraud|la fraude, l'escroquerie
money laundering|le blanchiment d'argent
corruption|la corruption
a bribe|un pot-de-vin
a witness|un témoin
a suspect|un suspect
a victim|une victime
to arrest|arrêter, interpeller
to charge somebody with|inculper quelqu'un de
to sue|poursuivre en justice
a lawsuit|un procès (civil), une action en justice
a trial|un procès
a court|un tribunal
the Supreme Court|la Cour suprême
a judge|un juge
a jury|un jury
a lawyer|un avocat, un juriste
the defendant|l'accusé, le prévenu
the prosecution|l'accusation, le ministère public
evidence|les preuves
guilty|coupable
innocent until proven guilty|présumé innocent
to plead guilty|plaider coupable
a verdict|un verdict
to acquit|acquitter
to convict|déclarer coupable
a sentence|une peine
a life sentence|la réclusion à perpétuité
the death penalty|la peine de mort
to be released on bail|être libéré sous caution
parole|la libération conditionnelle
a prison|une prison
overcrowded prisons|des prisons surpeuplées
rehabilitation|la réinsertion
law enforcement|les forces de l'ordre
police brutality|les violences policières
racial profiling|le contrôle au faciès
surveillance|la surveillance
a deterrent|un moyen de dissuasion
a miscarriage of justice|une erreur judiciaire
to break the law|enfreindre la loi
to abide by the law|respecter la loi
`,
  },
  {
    id: 'immigration', name: 'Immigration & identité', emoji: '🧳', group: 'actu',
    keywords: ['immigration', 'immigrants', 'immigrant', 'migrants', 'migrant', 'migration', 'refugee', 'refugees', 'asylum', 'border', 'borders', 'deportation', 'citizenship', 'visa', 'visas', 'diaspora'],
    words: `
immigration|l'immigration
an immigrant|un immigré, un immigrant
a migrant|un migrant
emigration|l'émigration
a refugee|un réfugié
an asylum seeker|un demandeur d'asile
to seek asylum|demander l'asile
to flee|fuir
persecution|la persécution
a border|une frontière
border control|le contrôle aux frontières
a wall|un mur
illegal immigration|l'immigration clandestine
an undocumented migrant|un sans-papiers
a smuggler|un passeur
to cross the Channel|traverser la Manche
a small boat|une petite embarcation
to deport|expulser
deportation|l'expulsion
a detention centre|un centre de rétention
a visa|un visa
a work permit|un permis de travail
a green card|la carte de résident permanent (États-Unis)
citizenship|la citoyenneté, la nationalité
to be granted citizenship|obtenir la nationalité
to integrate|s'intégrer
integration|l'intégration
assimilation|l'assimilation
a melting pot|un creuset
a salad bowl|une mosaïque (de cultures)
multiculturalism|le multiculturalisme
diversity|la diversité
an ethnic minority|une minorité ethnique
the host country|le pays d'accueil
the country of origin|le pays d'origine
a newcomer|un nouvel arrivant
to settle|s'installer
the brain drain|la fuite des cerveaux
a labour shortage|une pénurie de main-d'œuvre
remittances|les fonds envoyés au pays
xenophobia|la xénophobie
racism|le racisme
a backlash|un retour de bâton, une réaction hostile
a scapegoat|un bouc émissaire
nativism|le nativisme
identity|l'identité
heritage|l'héritage, le patrimoine
roots|les racines
a sense of belonging|un sentiment d'appartenance
a second-generation immigrant|un enfant d'immigrés
the Windrush generation|la génération Windrush (immigrés antillais au Royaume-Uni)
a quota|un quota
a points-based system|un système à points
`,
  },
  {
    id: 'gender', name: 'Égalité & droits des femmes', emoji: '♀️', group: 'actu',
    keywords: ['women', 'woman', 'gender', 'feminist', 'feminism', 'equality', 'sexism', 'harassment', 'abortion', 'lgbtq', 'gay', 'transgender', 'misogyny', 'maternity', 'pay gap'],
    words: `
gender equality|l'égalité femmes-hommes
gender|le genre, le sexe
the gender pay gap|l'écart de salaire entre femmes et hommes
equal pay|l'égalité salariale
the glass ceiling|le plafond de verre
sexism|le sexisme
a sexist remark|une remarque sexiste
misogyny|la misogynie
feminism|le féminisme
a feminist|un(e) féministe
women's rights|les droits des femmes
the suffragettes|les suffragettes
to empower|donner du pouvoir, émanciper
empowerment|l'émancipation, l'autonomisation
sexual harassment|le harcèlement sexuel
the #MeToo movement|le mouvement #MeToo
domestic violence|les violences conjugales
consent|le consentement
abortion|l'avortement
reproductive rights|les droits reproductifs
pro-choice|favorable au droit à l'avortement
pro-life|opposé à l'avortement
maternity leave|le congé maternité
paternity leave|le congé paternité
parental leave|le congé parental
childcare|la garde d'enfants
a stay-at-home parent|un parent au foyer
a breadwinner|un soutien de famille
a stereotype|un stéréotype
gender roles|les rôles genrés
a role model|un modèle
representation|la représentation
underrepresented|sous-représenté
a quota|un quota
affirmative action|la discrimination positive
discrimination|la discrimination
to discriminate against|faire de la discrimination envers
LGBTQ+ rights|les droits des personnes LGBTQ+
same-sex marriage|le mariage homosexuel
to come out|faire son coming out
transgender|transgenre
homophobia|l'homophobie
inclusive|inclusif
a minority|une minorité
civil rights|les droits civiques
to fight for|se battre pour
a breakthrough|une avancée majeure
a setback|un revers, un recul
`,
  },
  {
    id: 'cities', name: 'Villes, logement & transports', emoji: '🏙️', group: 'actu',
    keywords: ['housing', 'rent', 'homeless', 'homelessness', 'city', 'cities', 'urban', 'transport', 'traffic', 'cars', 'car', 'railway', 'trains', 'commute', 'suburbs', 'mortgage', 'landlord', 'tenants'],
    words: `
housing|le logement
the housing crisis|la crise du logement
affordable housing|les logements abordables
social housing|les logements sociaux
a council house|un logement social (Royaume-Uni)
rent|le loyer
a tenant|un locataire
a landlord|un propriétaire (bailleur)
a homeowner|un propriétaire (occupant)
a mortgage|un prêt immobilier
property prices|les prix de l'immobilier
to evict|expulser (d'un logement)
homelessness|le sans-abrisme
a homeless person|un sans-abri
rough sleeping|le fait de dormir dans la rue
gentrification|la gentrification
a neighbourhood|un quartier
the suburbs|la banlieue (résidentielle)
the inner city|les quartiers défavorisés du centre
urban sprawl|l'étalement urbain
a slum|un bidonville
a skyscraper|un gratte-ciel
overcrowding|la surpopulation
public transport|les transports en commun
a commuter|un navetteur
to commute|faire la navette (domicile-travail)
rush hour|l'heure de pointe
a traffic jam|un embouteillage
congestion|les embouteillages, la congestion
a congestion charge|un péage urbain
an electric vehicle|un véhicule électrique
a charging point|une borne de recharge
a cycle lane|une piste cyclable
a pedestrian|un piéton
a high-speed rail line|une ligne à grande vitesse
the Underground|le métro (Londres)
the subway|le métro (États-Unis)
infrastructure|les infrastructures
a self-driving car|une voiture autonome
road safety|la sécurité routière
car-free|sans voiture
a smart city|une ville intelligente
urban planning|l'urbanisme
green spaces|les espaces verts
air quality|la qualité de l'air
noise pollution|la pollution sonore
rural|rural
the countryside|la campagne
to relocate|déménager, délocaliser
`,
  },
  {
    id: 'food', name: 'Alimentation & agriculture', emoji: '🌾', group: 'actu',
    keywords: ['food', 'farmers', 'farming', 'agriculture', 'crops', 'diet', 'meat', 'vegan', 'obesity', 'hunger', 'famine', 'fishing', 'pesticides'],
    words: `
food security|la sécurité alimentaire
hunger|la faim
a famine|une famine
malnutrition|la malnutrition
food waste|le gaspillage alimentaire
a food bank|une banque alimentaire
food prices|les prix alimentaires
agriculture|l'agriculture
a farmer|un agriculteur
a farm|une ferme, une exploitation
crops|les cultures, les récoltes
a harvest|une récolte
to grow|cultiver
livestock|le bétail
cattle|les bovins
intensive farming|l'agriculture intensive
factory farming|l'élevage industriel
organic food|les produits bio
pesticides|les pesticides
fertilisers|les engrais
GMOs (genetically modified organisms)|les OGM
a subsidy|une subvention
soil|le sol
irrigation|l'irrigation
yield|le rendement
overfishing|la surpêche
a diet|une alimentation, un régime
a balanced diet|une alimentation équilibrée
junk food|la malbouffe
processed food|les aliments transformés
ultra-processed food|les aliments ultra-transformés
obesity|l'obésité
overweight|en surpoids
a sugar tax|une taxe sur les boissons sucrées
vegetarian|végétarien
vegan|végan
a meat substitute|un substitut de viande
lab-grown meat|la viande cultivée en laboratoire
local produce|les produits locaux
a supply chain|une chaîne d'approvisionnement
fair trade|le commerce équitable
to feed|nourrir
nutritious|nutritif
a shortage|une pénurie
a drought-resistant crop|une culture résistante à la sécheresse
`,
  },
  {
    id: 'sport', name: 'Sport', emoji: '🏅', group: 'actu',
    keywords: ['sport', 'sports', 'football', 'olympic', 'olympics', 'athletes', 'athlete', 'players', 'league', 'tournament', 'championship', 'doping', 'stadium', 'cup'],
    words: `
an athlete|un athlète, un sportif
a team|une équipe
a coach|un entraîneur
a referee|un arbitre
a match|un match
a tournament|un tournoi
a championship|un championnat
the Olympic Games|les Jeux olympiques
the World Cup|la Coupe du monde
to host|accueillir, organiser
a stadium|un stade
a fan|un supporter
a supporter|un supporter
to win|gagner
to beat|battre (un adversaire)
to lose|perdre
a draw|un match nul
a record|un record
to break a record|battre un record
a medal|une médaille
a gold medallist|un médaillé d'or
doping|le dopage
a performance-enhancing drug|un produit dopant
fair play|le fair-play
to cheat|tricher
a transfer fee|une indemnité de transfert
sponsorship|le parrainage, le sponsoring
a broadcasting deal|un contrat de diffusion
grassroots sport|le sport amateur
physical activity|l'activité physique
fitness|la forme physique
a sedentary lifestyle|un mode de vie sédentaire
an injury|une blessure
a concussion|une commotion cérébrale
to train|s'entraîner
competitive|compétitif
a professional|un professionnel
an amateur|un amateur
a rivalry|une rivalité
national pride|la fierté nationale
women's sport|le sport féminin
a boycott|un boycott
`,
  },
  {
    id: 'culture', name: 'Culture, arts & patrimoine', emoji: '🎭', group: 'actu',
    keywords: ['culture', 'cultural', 'art', 'arts', 'museum', 'museums', 'film', 'films', 'music', 'novel', 'books', 'artist', 'artists', 'heritage', 'theatre', 'literature', 'streaming'],
    words: `
culture|la culture
the arts|les arts
heritage|le patrimoine
a museum|un musée
an art gallery|une galerie d'art
an exhibition|une exposition
a painting|un tableau
a sculpture|une sculpture
an artist|un artiste
a masterpiece|un chef-d'œuvre
a novel|un roman
a novelist|un romancier
a poem|un poème
a playwright|un dramaturge
a play|une pièce de théâtre
a film director|un réalisateur
a box-office hit|un succès au box-office
a blockbuster|un film à gros budget
a series|une série
a streaming platform|une plateforme de streaming
the music industry|l'industrie musicale
a band|un groupe (de musique)
a song|une chanson
a performance|une représentation, une prestation
a review|une critique
a critic|un critique
an audience|un public
to censor|censurer
censorship|la censure
cultural appropriation|l'appropriation culturelle
the cancel culture|la culture de l'effacement
pop culture|la culture populaire
mainstream|grand public, dominant
highbrow|intellectuel, élitiste
soft power|le soft power, l'influence culturelle
to fund|financer
public funding|le financement public
looted artefacts|les objets pillés
to return|restituer
a landmark|un monument emblématique
a tradition|une tradition
a festival|un festival
creativity|la créativité
copyright|le droit d'auteur
`,
  },
  {
    id: 'religion', name: 'Religion & valeurs', emoji: '🕊️', group: 'actu',
    keywords: ['religion', 'religious', 'church', 'faith', 'christian', 'muslim', 'muslims', 'jewish', 'god', 'secular', 'evangelical', 'catholic'],
    words: `
religion|la religion
a faith|une foi, une confession
a believer|un croyant
an atheist|un athée
secular|laïque
secularism|la laïcité
the separation of church and state|la séparation de l'Église et de l'État
the Church of England|l'Église anglicane
an evangelical Christian|un chrétien évangélique
the Bible Belt|la « Bible Belt » (sud des États-Unis très religieux)
a Muslim|un musulman
Jewish|juif
a Hindu|un hindou
a place of worship|un lieu de culte
to worship|vénérer, pratiquer un culte
to pray|prier
a sermon|un sermon
religious freedom|la liberté religieuse
tolerance|la tolérance
fundamentalism|le fondamentalisme
extremism|l'extrémisme
radicalisation|la radicalisation
blasphemy|le blasphème
the Founding Fathers|les Pères fondateurs
values|les valeurs
morals|la morale
ethics|l'éthique
a moral dilemma|un dilemme moral
a taboo|un tabou
conservative|conservateur
liberal|progressiste, libéral
a belief|une croyance
to convert|se convertir
a pilgrimage|un pèlerinage
charity|la charité ; une association caritative
`,
  },
  {
    id: 'family', name: 'Famille, jeunesse & générations', emoji: '👪', group: 'actu',
    keywords: ['family', 'families', 'children', 'parents', 'teenagers', 'young', 'youth', 'elderly', 'ageing', 'aging', 'retirement', 'pensioners', 'generation', 'marriage', 'divorce', 'birth'],
    words: `
a household|un foyer, un ménage
a single-parent family|une famille monoparentale
a blended family|une famille recomposée
an extended family|une famille élargie
a nuclear family|une famille nucléaire
to bring up|élever (un enfant)
upbringing|l'éducation (familiale)
parenting|le rôle de parent
a toddler|un tout-petit
a teenager|un adolescent
adolescence|l'adolescence
peer pressure|la pression des pairs
a generation gap|un fossé générationnel
Generation Z|la génération Z
baby boomers|les baby-boomers
millennials|les milléniaux
the birth rate|le taux de natalité
the fertility rate|le taux de fécondité
an ageing population|une population vieillissante
the elderly|les personnes âgées
a pensioner|un retraité
retirement|la retraite
to retire|prendre sa retraite
the retirement age|l'âge de départ à la retraite
a pension|une pension de retraite
a care home|une maison de retraite
a carer|un aidant
life expectancy|l'espérance de vie
marriage|le mariage
to get married|se marier
a divorce|un divorce
cohabitation|la vie de couple sans être mariés
childless|sans enfants
to look after|s'occuper de
to depend on|dépendre de
loneliness|la solitude
well-being|le bien-être
to leave home|quitter le domicile familial
a boomerang child|un jeune adulte qui retourne vivre chez ses parents
`,
  },
  {
    id: 'work', name: 'Monde du travail', emoji: '🧑‍💼', group: 'actu',
    keywords: ['workers', 'worker', 'jobs', 'employment', 'unemployment', 'wages', 'wage', 'strike', 'strikes', 'unions', 'union', 'employers', 'employees', 'remote', 'workplace', 'salary'],
    words: `
a job|un emploi, un poste
employment|l'emploi
unemployment|le chômage
the unemployment rate|le taux de chômage
to be out of work|être sans emploi
to hire|embaucher
to fire|licencier (pour faute), renvoyer
to lay off|licencier (économique)
redundancies|les licenciements économiques
to apply for a job|postuler à un emploi
a job interview|un entretien d'embauche
a CV / a résumé|un CV
a skill|une compétence
a qualification|un diplôme, une qualification
an employee|un salarié
an employer|un employeur
a colleague|un collègue
a manager|un responsable, un cadre
a wage|un salaire (horaire ou hebdomadaire)
a salary|un salaire (mensuel ou annuel)
the minimum wage|le salaire minimum
a living wage|un salaire décent
a pay rise|une augmentation de salaire
working conditions|les conditions de travail
a trade union|un syndicat
a strike|une grève
to go on strike|faire grève
to negotiate|négocier
a full-time job|un emploi à temps plein
a part-time job|un emploi à temps partiel
a zero-hours contract|un contrat zéro heure
the gig economy|l'économie des petits boulots
a freelancer|un travailleur indépendant
remote work|le télétravail
to work from home|travailler à domicile
a four-day week|la semaine de quatre jours
work-life balance|l'équilibre vie professionnelle-vie privée
burnout|l'épuisement professionnel
an internship|un stage
an apprenticeship|un apprentissage
a career|une carrière
promotion|la promotion
the labour market|le marché du travail
productivity|la productivité
automation|l'automatisation
to retrain|se reconvertir
job security|la sécurité de l'emploi
a workload|une charge de travail
`,
  },
  {
    id: 'finance', name: 'Finance & entreprise', emoji: '📈', group: 'actu',
    keywords: ['bank', 'banks', 'interest', 'inflation', 'shares', 'stock', 'investors', 'investment', 'debt', 'profits', 'tax', 'taxes', 'company', 'market', 'markets', 'tariffs', 'trade', 'gdp'],
    words: `
a company|une entreprise, une société
a firm|une entreprise
a start-up|une jeune pousse, une start-up
a multinational|une multinationale
a shareholder|un actionnaire
shares|les actions
the stock market|la Bourse
a stock exchange|une place boursière
an investor|un investisseur
to invest|investir
a profit|un bénéfice
a loss|une perte
revenue|le chiffre d'affaires, les recettes
a turnover|un chiffre d'affaires
a merger|une fusion
a takeover|un rachat
a monopoly|un monopole
competition|la concurrence
a competitor|un concurrent
to go bankrupt|faire faillite
bankruptcy|la faillite
a bank|une banque
a central bank|une banque centrale
interest rates|les taux d'intérêt
a loan|un prêt
to borrow|emprunter
to lend|prêter
debt|la dette
the national debt|la dette publique
the deficit|le déficit
a budget|un budget
taxes|les impôts, les taxes
tax evasion|la fraude fiscale
tax avoidance|l'optimisation fiscale
a tax haven|un paradis fiscal
inflation|l'inflation
deflation|la déflation
the cost of living|le coût de la vie
purchasing power|le pouvoir d'achat
GDP (gross domestic product)|le PIB
a boom|un essor
a slump|un effondrement, une crise
a bubble|une bulle (spéculative)
a crash|un krach
a bailout|un plan de sauvetage
austerity|l'austérité
a tariff|un droit de douane
free trade|le libre-échange
protectionism|le protectionnisme
exports|les exportations
imports|les importations
supply and demand|l'offre et la demande
a consumer|un consommateur
consumerism|la société de consommation
a brand|une marque
advertising|la publicité
a CEO|un PDG
`,
  },
  {
    id: 'digital', name: 'Internet & cybersécurité', emoji: '🔐', group: 'actu',
    keywords: ['online', 'internet', 'cyber', 'hackers', 'hacking', 'data', 'privacy', 'password', 'encryption', 'smartphone', 'smartphones', 'apps', 'screen', 'screens', 'cryptocurrency', 'bitcoin'],
    words: `
the internet|internet
online|en ligne
a website|un site internet
a search engine|un moteur de recherche
to browse|naviguer
to download|télécharger
to upload|mettre en ligne
a device|un appareil
a smartphone|un smartphone
screen time|le temps d'écran
to be addicted to|être accro à
an app|une application
a user|un utilisateur
personal data|les données personnelles
privacy|la vie privée
to track|suivre, pister
a cookie|un cookie
a password|un mot de passe
a hacker|un pirate informatique
a cyberattack|une cyberattaque
ransomware|un rançongiciel
a data breach|une fuite de données
encryption|le chiffrement
to encrypt|chiffrer
a scam|une arnaque
phishing|l'hameçonnage
identity theft|l'usurpation d'identité
the dark web|le dark web
cybersecurity|la cybersécurité
a firewall|un pare-feu
a server|un serveur
the cloud|le cloud, l'informatique en nuage
a cryptocurrency|une cryptomonnaie
the blockchain|la blockchain
e-commerce|le commerce en ligne
a tech giant|un géant de la tech
Big Tech|les géants du numérique
net neutrality|la neutralité du net
broadband|le haut débit
the digital divide|la fracture numérique
digital literacy|la culture numérique
to go viral|devenir viral
an influencer|un influenceur
a troll|un troll
to block|bloquer
to report|signaler
a deepfake|un hypertrucage, un deepfake
facial recognition|la reconnaissance faciale
a chatbot|un agent conversationnel
`,
  },
  {
    id: 'defence', name: 'Défense & terrorisme', emoji: '🛡️', group: 'actu',
    keywords: ['military', 'army', 'troops', 'soldiers', 'defence', 'defense', 'weapons', 'nuclear', 'missile', 'missiles', 'terrorism', 'terrorist', 'attack', 'nato', 'invasion', 'ceasefire'],
    words: `
the armed forces|les forces armées
the army|l'armée de terre
the navy|la marine
the air force|l'armée de l'air
a soldier|un soldat
troops|les troupes
a veteran|un ancien combattant
defence spending|les dépenses militaires
a weapon|une arme
weapons of mass destruction|les armes de destruction massive
a nuclear warhead|une ogive nucléaire
nuclear deterrence|la dissuasion nucléaire
a missile|un missile
a drone|un drone
to invade|envahir
an invasion|une invasion
to occupy|occuper
a ceasefire|un cessez-le-feu
a truce|une trêve
a peace treaty|un traité de paix
peacekeeping|le maintien de la paix
an ally|un allié
an alliance|une alliance
NATO|l'OTAN
a superpower|une superpuissance
an arms race|une course aux armements
terrorism|le terrorisme
a terrorist attack|un attentat terroriste
a suicide bomber|un kamikaze
a hostage|un otage
to radicalise|radicaliser
intelligence|le renseignement
a spy|un espion
national security|la sécurité nationale
a casualty|une victime (blessé ou tué)
civilian casualties|les victimes civiles
a war crime|un crime de guerre
genocide|le génocide
to surrender|se rendre, capituler
to retaliate|riposter
a threat|une menace
to escalate|s'intensifier, dégénérer
de-escalation|la désescalade
conscription|la conscription
`,
  },
  {
    id: 'rights', name: 'Droits & libertés', emoji: '🗽', group: 'actu',
    keywords: ['rights', 'freedom', 'liberty', 'protest', 'protests', 'protesters', 'censorship', 'speech', 'discrimination', 'activists', 'activist', 'surveillance'],
    words: `
human rights|les droits de l'homme
civil liberties|les libertés publiques
freedom of speech|la liberté d'expression
freedom of the press|la liberté de la presse
freedom of assembly|la liberté de réunion
the right to protest|le droit de manifester
a protest|une manifestation
a protester|un manifestant
a demonstration|une manifestation
a march|une marche
a rally|un rassemblement
an activist|un militant
to campaign for|militer pour
a petition|une pétition
civil disobedience|la désobéissance civile
a riot|une émeute
to crack down on|sévir contre, réprimer
a crackdown|une répression
oppression|l'oppression
a dictatorship|une dictature
an authoritarian regime|un régime autoritaire
a political prisoner|un prisonnier politique
torture|la torture
equality before the law|l'égalité devant la loi
the rule of law|l'État de droit
a constitution|une constitution
an amendment|un amendement
the Bill of Rights|la Déclaration des droits (États-Unis, 1791)
the First Amendment|le premier amendement (liberté d'expression)
civil rights|les droits civiques
segregation|la ségrégation
a whistleblower|un lanceur d'alerte
accountability|l'obligation de rendre des comptes
transparency|la transparence
to violate|violer, enfreindre
to uphold|faire respecter, défendre
to grant|accorder
to deny|refuser, priver de
`,
  },
  {
    id: 'uk-us', name: 'Institutions britanniques & américaines', emoji: '🇬🇧', group: 'civi',
    keywords: ['parliament', 'congress', 'senate', 'commons', 'lords', 'monarchy', 'king', 'president', 'governor', 'constitution', 'prime minister', 'downing'],
    words: `
the United Kingdom|le Royaume-Uni
Great Britain|la Grande-Bretagne
the Crown|la Couronne
the monarch|le monarque
the monarchy|la monarchie
a constitutional monarchy|une monarchie constitutionnelle
the royal family|la famille royale
the coronation|le couronnement
Parliament|le Parlement
the House of Commons|la Chambre des communes
the House of Lords|la Chambre des lords
an MP (Member of Parliament)|un député
a constituency|une circonscription
the Prime Minister|le Premier ministre
10 Downing Street|la résidence du Premier ministre
the Cabinet|le gouvernement, le cabinet
the Chancellor of the Exchequer|le ministre des Finances
the Home Secretary|le ministre de l'Intérieur
the Foreign Secretary|le ministre des Affaires étrangères
the Opposition|l'opposition
the Speaker|le président de la Chambre
the Labour Party|le Parti travailliste
the Conservative Party|le Parti conservateur
a Tory|un conservateur
the Liberal Democrats|les libéraux-démocrates
devolution|la dévolution (transfert de pouvoirs)
the Scottish Parliament|le Parlement écossais
Scottish independence|l'indépendance de l'Écosse
first-past-the-post|le scrutin majoritaire uninominal à un tour
a by-election|une élection partielle
a hung parliament|un parlement sans majorité
the Commonwealth|le Commonwealth
the United States|les États-Unis
the Constitution|la Constitution
the federal government|le gouvernement fédéral
a state|un État
a governor|un gouverneur
Congress|le Congrès
the Senate|le Sénat
a senator|un sénateur
the House of Representatives|la Chambre des représentants
a congressman / a congresswoman|un(e) membre du Congrès
the President|le président
the Vice President|le vice-président
the White House|la Maison-Blanche
the administration|le gouvernement (américain)
the Supreme Court justices|les juges de la Cour suprême
checks and balances|l'équilibre des pouvoirs
the separation of powers|la séparation des pouvoirs
a veto|un veto
impeachment|la procédure de destitution
the Electoral College|le collège électoral
a swing state|un État pivot
the midterms|les élections de mi-mandat
a primary|une primaire
the Democratic Party|le Parti démocrate
the Republican Party|le Parti républicain
the GOP|le Parti républicain (« Grand Old Party »)
a filibuster|une obstruction parlementaire
an executive order|un décret présidentiel
the American Dream|le rêve américain
`,
  },
  {
    id: 'engineering', name: 'Ingénierie & industrie', emoji: '⚙️', group: 'sciences',
    keywords: ['engineering', 'engineers', 'engineer', 'industry', 'industrial', 'manufacturing', 'factory', 'factories', 'robot', 'robots', 'semiconductors', 'chips', 'batteries', 'design'],
    words: `
engineering|l'ingénierie
an engineer|un ingénieur
a civil engineer|un ingénieur en génie civil
mechanical engineering|le génie mécanique
electrical engineering|le génie électrique
an engineering school|une école d'ingénieurs
a prototype|un prototype
to design|concevoir
a blueprint|un plan, un schéma directeur
specifications|le cahier des charges
a component|un composant
a device|un dispositif, un appareil
a sensor|un capteur
an actuator|un actionneur
a motor|un moteur (électrique)
an engine|un moteur (thermique)
a gear|un engrenage
a shaft|un arbre (de transmission)
a bearing|un roulement
a spring|un ressort
a valve|une vanne, une soupape
a pump|une pompe
a circuit|un circuit
a battery|une batterie, une pile
a semiconductor|un semi-conducteur
a microchip|une puce électronique
a robot|un robot
robotics|la robotique
automation|l'automatisation
a production line|une chaîne de production
manufacturing|la fabrication, l'industrie manufacturière
a factory|une usine
a plant|une usine, une centrale
heavy industry|l'industrie lourde
deindustrialisation|la désindustrialisation
reshoring|la relocalisation
3D printing|l'impression 3D
a tool|un outil
maintenance|la maintenance
a failure|une défaillance, une panne
reliability|la fiabilité
efficiency|le rendement, l'efficacité
to test|tester
a test bench|un banc d'essai
a patent|un brevet
an innovation|une innovation
a breakthrough|une avancée majeure
cutting-edge|de pointe
state-of-the-art|ultramoderne, dernier cri
a feasibility study|une étude de faisabilité
a bridge|un pont
a tunnel|un tunnel
a dam|un barrage
a wind turbine|une éolienne
`,
  },
  {
    id: 'stem', name: 'Maths & physique en anglais', emoji: '📐', group: 'sciences',
    keywords: [],
    words: `
an equation|une équation
to solve|résoudre
a solution|une solution
a variable|une variable
a function|une fonction
a derivative|une dérivée
to differentiate|dériver
an integral|une intégrale
to integrate|intégrer
a limit|une limite
a sequence|une suite
a series|une série
a matrix (pl. matrices)|une matrice
a vector|un vecteur
a set|un ensemble
a proof|une démonstration
to prove|démontrer
a theorem|un théorème
a hypothesis|une hypothèse
a property|une propriété
a polynomial|un polynôme
a root|une racine
a square root|une racine carrée
a fraction|une fraction
the numerator|le numérateur
the denominator|le dénominateur
an even number|un nombre pair
an odd number|un nombre impair
a prime number|un nombre premier
to add|additionner
to subtract|soustraire
to multiply|multiplier
to divide|diviser
a ratio|un rapport, un ratio
an average|une moyenne
probability|la probabilité
a graph|un graphique, une courbe
the x-axis|l'axe des abscisses
a straight line|une droite
a circle|un cercle
a triangle|un triangle
a right angle|un angle droit
the area|l'aire
the volume|le volume
the length|la longueur
the width|la largeur
the height|la hauteur
the speed|la vitesse
velocity|la vitesse (vectorielle)
acceleration|l'accélération
a force|une force
mass|la masse
weight|le poids
gravity|la gravité, la pesanteur
energy|l'énergie
power|la puissance
pressure|la pression
temperature|la température
heat|la chaleur
friction|le frottement
a wave|une onde
a frequency|une fréquence
the wavelength|la longueur d'onde
light|la lumière
a lens|une lentille
a mirror|un miroir
an electric current|un courant électrique
a voltage|une tension
a resistor|une résistance (composant)
a capacitor|un condensateur
an atom|un atome
a molecule|une molécule
an electron|un électron
a chemical reaction|une réaction chimique
an experiment|une expérience
a measurement|une mesure
an uncertainty|une incertitude
`,
  },
  {
    id: 'space', name: 'Espace & astronomie', emoji: '🚀', group: 'sciences',
    keywords: ['space', 'nasa', 'moon', 'mars', 'rocket', 'satellite', 'satellites', 'astronauts', 'orbit', 'planet', 'planets', 'telescope', 'spacex', 'asteroid'],
    words: `
outer space|l'espace
space exploration|l'exploration spatiale
a spacecraft|un vaisseau spatial
a rocket|une fusée
a launch|un lancement
to launch|lancer
a satellite|un satellite
an orbit|une orbite
to orbit|être en orbite autour de
an astronaut|un astronaute
the International Space Station|la Station spatiale internationale
a space agency|une agence spatiale
a planet|une planète
the solar system|le système solaire
a star|une étoile
a galaxy|une galaxie
the Milky Way|la Voie lactée
a black hole|un trou noir
an asteroid|un astéroïde
a comet|une comète
a meteorite|une météorite
the Moon landing|l'alunissage, les premiers pas sur la Lune
a rover|un rover, un astromobile
a telescope|un télescope
space debris|les débris spatiaux
a reusable rocket|une fusée réutilisable
space tourism|le tourisme spatial
the space race|la course à l'espace
extraterrestrial life|la vie extraterrestre
light-year|une année-lumière
`,
  },
  {
    id: 'connectors', name: 'Mots de liaison', emoji: '🔗', group: 'langue',
    keywords: [],
    words: `
firstly|premièrement
first of all|tout d'abord
secondly|deuxièmement
then|ensuite
finally|enfin
lastly|pour finir
moreover|de plus
furthermore|en outre
in addition|de plus
besides|d'ailleurs, en plus
what is more|qui plus est
however|cependant
nevertheless|néanmoins
nonetheless|néanmoins
yet|pourtant
still|malgré tout
although|bien que
even though|même si, bien que
whereas|tandis que (opposition)
while|alors que, tandis que
on the one hand|d'une part
on the other hand|d'autre part
on the contrary|au contraire
in contrast|par contraste
conversely|inversement
despite + nom|malgré
in spite of|malgré
because|parce que
since|puisque ; depuis
as|comme (cause)
due to|en raison de
owing to|en raison de
thanks to|grâce à
therefore|donc, par conséquent
thus|ainsi
hence|d'où, par conséquent
consequently|par conséquent
as a result|en conséquence
so that|afin que
in order to|afin de
for instance|par exemple
for example|par exemple
such as|tel que
namely|à savoir
in other words|autrement dit
that is to say|c'est-à-dire
indeed|en effet
in fact|en fait
actually|en fait, en réalité
as far as … is concerned|en ce qui concerne…
regarding|en ce qui concerne
unless|à moins que
provided that|à condition que
as long as|tant que, du moment que
whether|si (alternative)
otherwise|sinon, autrement
instead of|au lieu de
rather than|plutôt que
all in all|tout bien considéré
to sum up|pour résumer
in a nutshell|en un mot
to conclude|pour conclure
`,
  },
  {
    id: 'verbs', name: 'Verbes pour argumenter', emoji: '🗣️', group: 'langue',
    keywords: [],
    words: `
to claim|affirmer, prétendre
to argue|soutenir, faire valoir
to contend|soutenir
to assert|affirmer
to point out|souligner, faire remarquer
to stress|insister sur
to highlight|mettre en évidence
to underline|souligner
to emphasise|mettre l'accent sur
to acknowledge|reconnaître
to admit|admettre
to deny|nier
to question|remettre en question
to challenge|contester, remettre en cause
to deplore|déplorer
to denounce|dénoncer
to warn|avertir, mettre en garde
to suggest|suggérer
to imply|sous-entendre
to infer|déduire
to illustrate|illustrer
to account for|expliquer, rendre compte de
to stem from|provenir de
to result in|avoir pour résultat
to lead to|mener à, entraîner
to bring about|provoquer
to trigger|déclencher
to foster|favoriser, encourager
to boost|stimuler
to enhance|améliorer, renforcer
to hinder|entraver
to hamper|freiner, entraver
to undermine|saper, fragiliser
to jeopardise|mettre en péril
to threaten|menacer
to tackle|s'attaquer à
to address|traiter (un problème)
to deal with|traiter de, s'occuper de
to cope with|faire face à
to curb|freiner, limiter
to ban|interdire
to enforce|faire appliquer
to implement|mettre en œuvre
to assess|évaluer
to rely on|compter sur, dépendre de
to raise awareness|sensibiliser
to raise a question|soulever une question
to shed light on|éclairer
to take into account|prendre en compte
to tend to|avoir tendance à
to fail to|ne pas réussir à
to manage to|réussir à
to cast doubt on|mettre en doute
to overlook|négliger, ne pas voir
to weigh up|peser (le pour et le contre)
`,
  },
  {
    id: 'adjectives', name: 'Adjectifs & nuances', emoji: '🎨', group: 'langue',
    keywords: [],
    words: `
relevant|pertinent
irrelevant|hors de propos
reliable|fiable
accurate|exact, précis
biased|partial, orienté
unbiased|impartial
controversial|controversé
debatable|discutable
striking|frappant
shocking|choquant
worrying|inquiétant
alarming|alarmant
appalling|épouvantable
outrageous|scandaleux
unprecedented|sans précédent
groundbreaking|révolutionnaire
far-reaching|de grande portée
widespread|répandu
growing|croissant
significant|important, notable
substantial|considérable
huge|énorme
tiny|minuscule
crucial|crucial
key|essentiel, clé
major|majeur
minor|mineur
long-term|à long terme
short-term|à court terme
sustainable|durable
harmful|nocif
beneficial|bénéfique
fair|juste, équitable
unfair|injuste
ruthless|impitoyable
reluctant|réticent
eager|désireux, impatient
aware of|conscient de
likely|probable
unlikely|improbable
feasible|réalisable
compelling|convaincant
misleading|trompeur
outdated|dépassé
up-to-date|à jour
straightforward|simple, direct
challenging|difficile, stimulant
thought-provoking|qui fait réfléchir
ironic|ironique
deceptive|trompeur
`,
  },
  {
    id: 'trends', name: 'Chiffres & tendances', emoji: '📊', group: 'langue',
    keywords: [],
    words: `
to rise|augmenter
to increase|augmenter
to grow|croître
to soar|monter en flèche
to rocket|monter en flèche
to surge|bondir
to double|doubler
to fall|baisser
to decrease|diminuer
to decline|décliner
to drop|chuter
to plummet|s'effondrer
to halve|diminuer de moitié
to remain stable|rester stable
to level off|se stabiliser
to fluctuate|fluctuer
to peak|atteindre un pic
a rise|une hausse
a fall|une baisse
a peak|un pic
a trend|une tendance
an upward trend|une tendance à la hausse
a downward trend|une tendance à la baisse
a sharp increase|une forte hausse
a slight decrease|une légère baisse
a steady growth|une croissance régulière
gradually|progressivement
dramatically|de façon spectaculaire
per cent|pour cent
a percentage|un pourcentage
a percentage point|un point de pourcentage
a third|un tiers
a quarter|un quart
the majority|la majorité
a minority|une minorité
roughly|environ
approximately|environ
nearly|presque
over|plus de
up to|jusqu'à
a survey|une enquête, un sondage
a poll|un sondage
a sample|un échantillon
the figures|les chiffres
statistics|les statistiques
a million|un million
a billion|un milliard
a trillion|mille milliards
twice as many as|deux fois plus que
one in five|un sur cinq
on average|en moyenne
`,
  },
  {
    id: 'phrasal', name: 'Verbes à particule', emoji: '🧩', group: 'langue',
    keywords: [],
    words: `
to carry out|effectuer, mener
to set up|créer, mettre en place
to bring up|élever ; aborder (un sujet)
to come up with|trouver, imaginer (une idée)
to come across|tomber sur
to find out|découvrir
to figure out|comprendre, trouver
to point out|faire remarquer
to turn out|s'avérer
to give up|abandonner, renoncer
to keep up with|suivre le rythme de
to catch up with|rattraper
to look forward to|attendre avec impatience
to look into|examiner, enquêter sur
to look up to|admirer
to put off|remettre à plus tard
to put up with|supporter, tolérer
to run out of|manquer de, être à court de
to break down|tomber en panne ; s'effondrer
to break out|éclater (guerre, incendie)
to call for|réclamer, appeler à
to call off|annuler
to cut down on|réduire
to phase out|supprimer progressivement
to rule out|exclure, écarter
to sort out|régler, résoudre
to take over|prendre le contrôle de, racheter
to take up|commencer (une activité) ; occuper
to set off|partir ; déclencher
to wipe out|anéantir
to stand up for|défendre
to speak out|prendre la parole, s'exprimer publiquement
to back down|faire marche arrière
to go through|traverser, subir
to make up for|compenser
to get rid of|se débarrasser de
to pay off|porter ses fruits ; rembourser
to boil down to|se résumer à
to account for|représenter ; expliquer
to opt out|choisir de ne pas participer
`,
  },
  {
    id: 'idioms', name: 'Expressions idiomatiques', emoji: '💬', group: 'langue',
    keywords: [],
    words: `
a double-edged sword|une arme à double tranchant
the tip of the iceberg|la partie émergée de l'iceberg
a drop in the ocean|une goutte d'eau dans la mer
a vicious circle|un cercle vicieux
a win-win situation|une situation gagnant-gagnant
the bottom line|l'essentiel ; le résultat final
a turning point|un tournant
a wake-up call|un signal d'alarme
the elephant in the room|le sujet que tout le monde évite
to kill two birds with one stone|faire d'une pierre deux coups
to be on the same page|être sur la même longueur d'onde
to think outside the box|sortir des sentiers battus
to beat around the bush|tourner autour du pot
to hit the nail on the head|mettre le doigt dessus
to jump on the bandwagon|suivre le mouvement
to turn a blind eye to|fermer les yeux sur
to go the extra mile|faire un effort supplémentaire
to cut corners|bâcler, rogner sur les coûts
to bite the bullet|serrer les dents
to break the ice|briser la glace
to make ends meet|joindre les deux bouts
to pay lip service to|ne soutenir qu'en paroles
to raise the bar|placer la barre plus haut
to fall through the cracks|passer entre les mailles du filet
a level playing field|des règles du jeu équitables
in the long run|à long terme
at stake|en jeu
a slippery slope|une pente glissante
the lesser of two evils|le moindre mal
a hot potato|un sujet brûlant
back to square one|retour à la case départ
to play devil's advocate|se faire l'avocat du diable
food for thought|matière à réflexion
by and large|dans l'ensemble
it goes without saying|il va sans dire
`,
  },
  {
    id: 'debate', name: 'Donner son avis & débattre', emoji: '🙋', group: 'langue',
    keywords: [],
    words: `
In my opinion,…|À mon avis,…
As far as I am concerned,…|En ce qui me concerne,…
From my point of view,…|De mon point de vue,…
I firmly believe that…|Je suis convaincu que…
It seems to me that…|Il me semble que…
I tend to think that…|J'ai tendance à penser que…
I agree with…|Je suis d'accord avec…
I disagree with…|Je ne suis pas d'accord avec…
I partly agree.|Je suis en partie d'accord.
That's a fair point, but…|C'est un argument valable, mais…
It is true that…, but…|Certes…, mais…
Admittedly,…|Certes,…
One could argue that…|On pourrait soutenir que…
Some people claim that…|Certains affirment que…
It is worth noting that…|Il convient de noter que…
It is no coincidence that…|Ce n'est pas un hasard si…
There is no denying that…|On ne peut nier que…
It remains to be seen whether…|Reste à savoir si…
The question is whether…|La question est de savoir si…
This raises the issue of…|Cela soulève la question de…
Let me put it another way.|Je vais le dire autrement.
Could you repeat the question, please?|Pourriez-vous répéter la question, s'il vous plaît ?
What do you mean by…?|Qu'entendez-vous par… ?
That's an interesting question.|C'est une question intéressante.
Let me think about it for a second.|Laissez-moi réfléchir un instant.
I hadn't thought of that.|Je n'y avais pas pensé.
To put it in a nutshell,…|Pour résumer en un mot,…
To a certain extent,…|Dans une certaine mesure,…
On balance,…|Tout bien pesé,…
`,
  },
  {
    id: 'false-friends-2', name: 'Faux amis (suite)', emoji: '🚩', group: 'langue',
    keywords: [],
    words: `
a coin|une pièce de monnaie (≠ coin : corner)
to assist|aider (≠ assister à : to attend)
sympathetic|compatissant (≠ sympathique : nice)
deception|la tromperie (≠ déception : disappointment)
an advertisement|une publicité (≠ avertissement : warning)
an agenda|un ordre du jour (≠ agenda : diary)
a candid answer|une réponse franche (≠ candide : naive)
to control|maîtriser (≠ contrôler : to check)
a crude estimate|une estimation grossière (≠ cru : raw)
a grand|mille dollars/livres (≠ grand : tall, big)
a lunatic|un fou (≠ lunatique : moody)
a professor|un professeur d'université (≠ professeur : teacher)
rude|impoli (≠ rude : rough, harsh)
a stage|une étape ; une scène (≠ stage : internship)
to supply|fournir (≠ supplier : to beg)
a terrible mistake|une erreur épouvantable (≠ terrible : terrific)
ultimately|en fin de compte (≠ ultimement)
a fabric|un tissu (≠ fabrique : factory)
a cave|une grotte (≠ cave : cellar)
a phrase|une expression (≠ phrase : sentence)
to realise|se rendre compte (≠ réaliser : to carry out)
a souvenir|un objet-souvenir (≠ souvenir : memory)
abusive|injurieux, violent (≠ abusif : excessive)
`,
  },
];
