// Écrit de français-philosophie des concours scientifiques (programme 2026-2027).
// Programme : arrêté du 22 avril 2026, BO n° 21 du 21 mai 2026. Tout le texte ci-dessous est
// rédigé pour Epsilon (résumés, axes, sujets d'entraînement, plans) : aucune citation n'est
// reproduite des œuvres. Les citations, l'élève les relève dans SON édition (carnet de citations).

export const PHILO_THEMES = [
  {
    id: 'creation', name: 'Les arcanes de la création', icon: '🎨',
    status: 'Nouveau thème 2026-2027 : au programme des concours 2027 et 2028.',
    intro: 'D’où vient une œuvre ? D’un don, d’une inspiration venue d’ailleurs, d’un savoir-faire, d’un travail acharné, de conditions matérielles ? Les « arcanes », ce sont les secrets de fabrication, ce qui reste caché au public : le thème interroge le mystère de la création, et ce qu’il coûte à celui qui crée.',
    works: ['platon', 'zola', 'woolf'],
    notions: [
      ['Inspiration / enthousiasme', 'Étymologiquement, « avoir un dieu en soi » : le créateur reçoit l’œuvre d’une puissance qui le dépasse (les Muses chez Platon). Opposée au savoir et à la maîtrise.'],
      ['Technique (technè), métier', 'Savoir-faire transmissible, qui sait ce qu’il fait et pourquoi. Le rhapsode Ion n’en a pas ; Claude Lantier le cherche sans fin ; Woolf montre qu’il faut des conditions pour l’acquérir.'],
      ['Mimèsis (imitation)', 'L’art comme imitation du réel. Platon la dévalue (copie de copie, « au troisième rang » après la vérité) ; le naturalisme veut au contraire peindre le vrai, « en plein air ».'],
      ['Génie', 'Talent hors du commun, souvent pensé comme inné. Le thème invite à le discuter : le génie de Shakespeare aurait-il pu éclore chez sa sœur imaginaire ? Le génie de Claude est-il une chance ou une malédiction ?'],
      ['Conditions matérielles', 'Argent, temps, lieu, éducation, reconnaissance sociale : la création a des conditions concrètes (les 500 livres de rente et la pièce à soi chez Woolf ; la misère et l’atelier chez Zola).'],
      ['Œuvre et créateur', 'L’œuvre exprime-t-elle son auteur, ou le dévore-t-elle ? Chez Zola, le tableau devient une rivale pour Christine et finit par tuer Claude.'],
      ['Inachèvement, échec', 'La création comme quête infinie : l’œuvre parfaite rêvée empêche de finir. L’échec fait-il partie de la création ?'],
      ['Public, réception', 'Rires du Salon des Refusés, foule du rhapsode en larmes, éditeurs et critiques : une œuvre existe-t-elle sans son public, et le public juge-t-il bien ?'],
      ['Vérité et beauté', 'L’art éloigne-t-il de la vérité (Platon) ou révèle-t-il le vrai mieux que tout discours ? Woolf demande que l’écrivain dise la vérité de son expérience.'],
      ['Liberté, contraintes', 'Interdits, préjugés, règles académiques : faut-il s’affranchir des règles pour créer, ou les maîtriser d’abord ?'],
    ],
  },
  {
    id: 'nature', name: 'Expériences de la nature', icon: '🌿',
    status: 'Thème de 2025-2026 reconduit : au programme des concours 2027 (puis remplacé). Haushofer : à confirmer avec ton professeur.',
    intro: 'Faire l’expérience de la nature, c’est à la fois l’éprouver (la vivre, la subir, s’y confronter) et l’étudier (expérimenter, connaître). Le thème croise la connaissance scientifique du vivant, l’exploration et la survie dans une nature devenue le seul monde.',
    works: ['canguilhem', 'verne', 'haushofer'],
    notions: [
      ['Expérience / expérimentation', 'L’expérience vécue (épreuve, apprentissage) et l’expérimentation scientifique (provoquer un phénomène pour le connaître). Canguilhem montre les limites de l’expérimentation sur le vivant.'],
      ['Vivant, milieu', 'Le vivant n’est pas une chose parmi les choses : il compose son milieu, il trie et valorise ce qui l’entoure (Canguilhem). Le Nautilus et le chalet sont aussi des milieux humains.'],
      ['Norme, normal, pathologique', 'Pour Canguilhem, la vie est activité normative : être en bonne santé, c’est pouvoir instituer de nouvelles normes face aux changements du milieu.'],
      ['Mécanisme / vitalisme', 'Expliquer le vivant comme une machine (Descartes) ou lui reconnaître une originalité irréductible. Canguilhem renverse la question : la machine prolonge la vie.'],
      ['Classer, nommer', 'Le savoir naturaliste ordonne (Conseil, Aronnax) ; mais la nature déborde les classifications, et la narratrice de Haushofer apprend autrement.'],
      ['Domination / soin', 'Maîtriser, exploiter (chasse, pêche, technique) ou prendre soin, cohabiter (la vache, le chien, le champ de pommes de terre).'],
      ['Sublime, merveilleux', 'La nature fascine et effraie : poulpes géants, Maelström, banquise ; la montagne et la nuit chez Haushofer.'],
      ['Solitude, retrait', 'Nemo a rompu avec les hommes ; la narratrice du Mur est séparée d’eux malgré elle. La nature comme refuge ou comme prison.'],
      ['Nature et culture', 'Ce que l’humain doit à la nature, ce qu’il y ajoute ; ce qu’il reste d’humain quand la société disparaît.'],
      ['Temps', 'Temps des saisons, du travail agricole, de l’écriture qui reconstruit ; temps long de l’évolution, de la science qui progresse.'],
    ],
  },
];

export const PHILO_WORKS = {
  platon: {
    theme: 'creation', author: 'Platon', title: 'Ion et La République, livre X (595a-608b)', edition: 'GF Flammarion', date: 'IVe siècle av. J.-C.', genre: 'Dialogues philosophiques',
    resume: [
      'Ion. Socrate interroge Ion, rhapsode (récitant et commentateur d’Homère) qui vient de remporter un concours. Ion se dit excellent sur Homère mais incapable de parler des autres poètes : preuve, selon Socrate, qu’il ne possède aucune technique, car une technique s’appliquerait à tous les poètes.',
      'Socrate propose une autre explication : le poète compose sous l’effet d’une puissance divine. Image centrale : l’aimant, qui attire un anneau de fer et lui transmet sa force, si bien que l’anneau en attire d’autres. La Muse inspire le poète, qui inspire le rhapsode, qui inspire les spectateurs : une chaîne d’enthousiasme où personne n’agit par savoir.',
      'Ion, poussé à dire de quel savoir il parle (conduite d’un char, médecine, pêche, art du général), n’en a aucun en propre. Il finit par préférer être appelé « divin » plutôt que menteur ou ignorant.',
      'La République, livre X. Socrate revient sur la poésie, qu’il exclut de la cité juste (sauf les hymnes aux dieux et les éloges des hommes de bien). Exemple des trois lits : l’Idée du lit (œuvre du dieu), le lit du menuisier, le lit peint par le peintre. Le peintre et le poète imitent des apparences : leur œuvre est éloignée de trois degrés de la vérité.',
      'Le poète imitateur ne connaît pas ce dont il parle (Homère n’a gouverné aucune cité ni gagné de guerre), et il flatte la partie inférieure de l’âme : il nourrit les passions (lamentations, rire) au lieu de la raison. Socrate parle d’une « vieille querelle » entre philosophie et poésie, et invite les défenseurs de la poésie à plaider pour elle, en prose.',
    ],
    figures: [['Socrate', 'mène l’enquête par questions'], ['Ion', 'rhapsode, spécialiste d’Homère, sûr de lui'], ['Glaucon', 'interlocuteur de Socrate au livre X'], ['Les Muses', 'source divine de l’inspiration']],
    axes: [
      ['Inspiration contre technique', 'La création poétique n’est pas un savoir : elle vient d’ailleurs, le poète est « hors de lui ». Force et faiblesse de la thèse.'],
      ['La chaîne de l’enthousiasme', 'Création et réception sont liées : l’œuvre transmet une énergie jusqu’au public. Utile pour tout sujet sur le public.'],
      ['Critique de la mimèsis', 'L’art imite les apparences, pas le vrai. À confronter au naturalisme de Zola et à l’exigence de vérité chez Woolf.'],
      ['Ironie socratique', 'Le dialogue lui-même est une création très travaillée : Platon critique la poésie… en écrivant des scènes et des mythes.'],
    ],
    passages: ['L’image de l’aimant et des anneaux', 'Ion qui pleure et fait pleurer en récitant', 'Les savoirs techniques passés en revue (cocher, médecin, général)', 'Les trois lits et le miroir qu’on promène', 'Le peintre de la bride et les trois arts (utiliser, fabriquer, imiter)', 'La « vieille querelle » et l’invitation à défendre la poésie'],
  },
  zola: {
    theme: 'creation', author: 'Émile Zola', title: 'L’Œuvre', edition: 'Folio classique', date: '1886', genre: 'Roman (14e volume des Rougon-Macquart)',
    resume: [
      'Paris, années 1860. Claude Lantier, jeune peintre doué, veut peindre la vie moderne « en plein air », en rupture avec l’Académie. Une nuit d’orage, il recueille Christine, jeune femme égarée, qui devient son modèle puis sa compagne.',
      'Autour de lui, une bande d’amis venus de Plassans : l’écrivain Sandoz (double de Zola, qui rêve d’une vaste série de romans), l’architecte Dubuche, le sculpteur Mahoudeau, le peintre Fagerolles, le critique Jory. Son grand tableau « Plein air » est exposé au Salon des Refusés : la foule en rit.',
      'Retraite heureuse à la campagne (Bennecourt), naissance de leur fils Jacques ; puis retour à Paris, où Claude s’enferme dans un projet immense, une vue de Paris avec une femme nue au centre, qu’il recommence sans fin. La misère s’installe ; Fagerolles réussit en affadissant les audaces de Claude.',
      'Jacques meurt ; Claude peint « L’Enfant mort », mal accroché et ignoré au Salon. Christine lutte contre le tableau, devenu une rivale. Une nuit, elle croit l’avoir reconquis ; au matin, Claude s’est pendu devant sa toile. Aux funérailles, Sandoz et le vieux peintre Bongrand méditent sur l’échec et l’art, puis Sandoz retourne au travail.',
    ],
    figures: [['Claude Lantier', 'peintre de génie qui n’arrive pas à « accoucher » de son chef-d’œuvre'], ['Christine', 'modèle et compagne, sacrifiée à l’œuvre'], ['Sandoz', 'écrivain travailleur, méthodique, double de Zola'], ['Fagerolles', 'le succès par l’habileté et le compromis'], ['Bongrand', 'peintre reconnu, rongé par le doute'], ['Mahoudeau', 'sculpteur pauvre, statue détruite par le gel']],
    axes: [
      ['La création comme travail et souffrance', 'Création comparée à un accouchement, à une lutte avec la toile ; Sandoz incarne le travail régulier, Claude l’effort désespéré.'],
      ['Génie et impuissance', 'Le génie de Claude est réel mais il ne « réalise » pas : l’idéal empêche d’achever. Lien avec l’inachèvement.'],
      ['L’œuvre qui dévore', 'Le tableau prend la place de la femme, de l’enfant, de la vie : la création a un coût humain.'],
      ['Art et public', 'Le rire du Salon, le marché de l’art, la critique : la reconnaissance ne coïncide pas avec la valeur.'],
      ['Peindre le vrai', 'Le plein air, la vie moderne, la vérité contre les conventions académiques : réponse moderne à la question de la mimèsis.'],
    ],
    passages: ['L’arrivée de Christine dans l’atelier, la nuit d’orage', 'Le Salon des Refusés et les rires', 'Les promenades de Claude et Christine sur les quais', 'La statue de Mahoudeau qui s’effondre', 'Le tableau de Paris sans cesse repris', 'L’Enfant mort au Salon', 'La dernière nuit et le matin', 'Les funérailles et le dialogue Sandoz-Bongrand'],
  },
  woolf: {
    theme: 'creation', author: 'Virginia Woolf', title: 'Un lieu à soi (A Room of One’s Own)', edition: 'Folio, trad. Marie Darrieussecq', date: '1929', genre: 'Essai (issu de conférences de 1928)',
    resume: [
      'Invitée à parler des femmes et du roman, Woolf (sous le masque d’une narratrice qui se nomme « Mary Beton, Mary Seton, ou n’importe quel nom ») défend une thèse simple : pour écrire de la fiction, une femme doit avoir de l’argent et une pièce à elle, qui ferme à clé.',
      'La narratrice se promène à « Oxbridge » : on la chasse de la pelouse, on lui refuse l’entrée de la bibliothèque ; le déjeuner raffiné d’un collège d’hommes contraste avec le dîner maigre d’un collège de femmes. Ces inégalités matérielles expliquent l’absence d’œuvres de femmes.',
      'Au British Museum, elle découvre la masse de livres écrits par des hommes sur les femmes, souvent pleins de colère. Elle imagine Judith, la sœur de Shakespeare, aussi douée que lui : sans éducation, mariée de force, moquée au théâtre, elle finit par se tuer. Le génie ne suffit pas sans conditions.',
      'Elle parcourt les romancières du XIXe siècle (Jane Austen qui écrit dans le salon commun, Charlotte Brontë dont la colère abîme l’œuvre, George Eliot) puis une romancière moderne imaginaire, Mary Carmichael. Elle conclut sur l’esprit androgyne, condition d’une création pleine, et invite ses auditrices à écrire, à gagner leur vie et à préparer la venue de la sœur de Shakespeare.',
    ],
    figures: [['La narratrice', 'masque qui se démultiplie (Mary Beton, Seton, Carmichael)'], ['Judith Shakespeare', 'sœur imaginaire, génie empêché'], ['Jane Austen, Charlotte Brontë, George Eliot', 'romancières qui ont écrit malgré les conditions'], ['Mary Carmichael', 'romancière inventée, qui ose une écriture nouvelle']],
    axes: [
      ['Conditions matérielles de la création', 'Argent, temps, espace, éducation : la création n’est pas un pur mystère, elle a des causes sociales. Contrepoint à l’inspiration divine.'],
      ['Le génie empêché', 'Judith Shakespeare : le talent existe, mais la société l’étouffe. Discuter l’idée de génie inné.'],
      ['Écrire sans colère', 'La rancune, la peur, la contrainte se voient dans l’œuvre : il faut une liberté intérieure (esprit androgyne, « incandescent »).'],
      ['Tradition et transmission', 'On pense « à travers nos mères » : une créatrice a besoin de modèles et d’une tradition, ce qui manquait aux femmes.'],
      ['Une forme libre', 'Essai qui raconte, invente, ironise : la forme même montre une pensée en train de se créer.'],
    ],
    passages: ['La pelouse et la bibliothèque d’Oxbridge', 'Le déjeuner et le dîner (les deux collèges)', 'Le British Museum et le professeur en colère', 'L’histoire de Judith Shakespeare', 'Jane Austen et la porte qui grince', 'Mary Carmichael et « Chloé aimait Olivia »', 'Le couple dans le taxi et l’esprit androgyne', 'L’adresse finale aux auditrices'],
  },
  canguilhem: {
    theme: 'nature', author: 'Georges Canguilhem', title: 'La connaissance de la vie (introduction « La pensée et le vivant » ; I. Méthode ; III. Philosophie, ch. II à V)', edition: 'Vrin, coll. Bibliothèque des textes philosophiques', date: '1952 (2e éd. 1965)', genre: 'Essais de philosophie de la biologie',
    resume: [
      'Introduction. La connaissance de la vie est elle-même une activité d’un vivant : l’humain connaît pour vivre, et la pensée ne peut pas traiter le vivant comme un objet tout à fait extérieur. Connaître, ce n’est pas seulement analyser et découper.',
      'Méthode (l’expérimentation en biologie animale). Après Claude Bernard, Canguilhem montre ce que l’expérimentation a de spécifique sur le vivant : chaque organisme est singulier et forme une totalité, on ne peut pas isoler une partie sans changer le tout ; il faut tenir compte de l’espèce, de l’individu, et des questions éthiques.',
      'Machine et organisme. On a expliqué l’organisme par la machine (Descartes) ; Canguilhem renverse la perspective : les machines sont des prolongements des organes, la technique est une activité du vivant humain.',
      'Le vivant et son milieu. Histoire de la notion de milieu (de la mécanique à Lamarck et Darwin) ; avec Uexküll et Goldstein, le vivant n’est pas soumis à un milieu tout fait : il se compose un milieu propre, en triant ce qui a pour lui une valeur.',
      'Le normal et le pathologique. La norme biologique n’est pas une moyenne statistique : la santé, c’est la capacité de tolérer des écarts et d’instituer de nouvelles normes ; la maladie, une réduction de cette marge. La vie est « normative ».',
      'La monstruosité et le monstrueux. Le monstre est un vivant à valeur négative, qui révèle la fragilité des formes ; le monstrueux, lui, est une catégorie de l’imagination. La science des monstres (tératologie) a fait reculer le merveilleux.',
    ],
    figures: [['Claude Bernard', 'théoricien de la médecine expérimentale'], ['Descartes', 'l’animal-machine'], ['Uexküll', 'chaque animal a son monde propre (exemple de la tique)'], ['Goldstein', 'l’organisme malade réorganise son rapport au milieu']],
    axes: [
      ['Connaître le vivant de l’intérieur', 'Le savant est lui-même un vivant : la connaissance est une expérience vitale, pas une contemplation neutre.'],
      ['Limites de l’expérimentation', 'Le vivant résiste à l’analyse : singularité, totalité, historicité.'],
      ['Normativité', 'Vivre, c’est poser des valeurs et des normes : utile pour penser la survie (Haushofer) et l’adaptation (Nemo).'],
      ['Milieu et monde propre', 'Le Nautilus, le chalet et la forêt : des milieux composés et valorisés par un vivant.'],
      ['Technique et vie', 'La machine prolonge l’organisme : éclaire le Nautilus et les outils de la narratrice.'],
    ],
    passages: ['L’ouverture de l’introduction sur la connaissance et la vie', 'Les difficultés propres de l’expérimentation sur l’animal', 'Le renversement machine / organisme', 'L’exemple de la tique (monde propre)', 'La santé comme marge de tolérance', 'La distinction entre monstruosité et monstrueux'],
  },
  verne: {
    theme: 'nature', author: 'Jules Verne', title: 'Vingt mille lieues sous les mers', edition: 'au choix du professeur (vérifie l’édition demandée)', date: '1869-1870', genre: 'Roman d’aventures scientifiques (Voyages extraordinaires)',
    resume: [
      '1866-1867 : un « monstre marin » éperonne des navires. Pierre Aronnax, professeur au Muséum d’histoire naturelle et narrateur, embarque avec son domestique Conseil sur une frégate américaine qui le traque ; avec le harponneur canadien Ned Land, il tombe à la mer et se retrouve à bord du « monstre » : le Nautilus, sous-marin électrique du capitaine Nemo.',
      'Prisonniers mais traités en hôtes, ils font le tour des mers : chasse sous-marine dans les forêts de l’île Crespo, cimetière de corail, détroit de Torrès, pêcheurs de perles de Ceylan, passage souterrain de la mer Rouge à la Méditerranée, trésors de la baie de Vigo, ruines de l’Atlantide, pôle Sud, prisonniers de la banquise, combat contre des poulpes géants.',
      'Aronnax admire la nature et la science de Nemo, misanthrope génial qui a rompu avec la terre et ses tyrans mais aide les peuples opprimés. Conseil classe tout ce qu’il voit ; Ned Land étouffe et veut fuir. Nemo devient de plus en plus sombre et coule sans pitié un navire de guerre.',
      'Les trois hommes s’évadent au moment où le Nautilus est pris dans le Maelström, au large de la Norvège. Aronnax ignore le sort de Nemo et souhaite que le savant l’emporte sur le justicier.',
    ],
    figures: [['Pierre Aronnax', 'naturaliste, narrateur, fasciné'], ['Conseil', 'domestique flegmatique, passion de la classification'], ['Ned Land', 'harponneur, homme d’action, réclame la liberté'], ['Le capitaine Nemo', 'ingénieur génial, révolté, solitaire'], ['Le Nautilus', 'machine-milieu, musée et bibliothèque']],
    axes: [
      ['Expérience et savoir', 'Le voyage confronte le savoir des livres à l’expérience directe : Aronnax voit enfin ce qu’il classait.'],
      ['Classer la nature', 'Listes, nomenclatures, émerveillement savant : la nature comme objet de science, et ce qui lui échappe.'],
      ['Maîtrise technique', 'Le Nautilus tire de la mer son énergie et sa nourriture : rêve d’autonomie et de domination de la nature.'],
      ['Merveilleux et terreur', 'Abysses, poulpes, banquise, Maelström : une nature sublime qui menace.'],
      ['La mer, lieu de liberté', 'Pour Nemo, la mer échappe aux despotes ; pour Ned Land, le Nautilus est une prison.'],
    ],
    passages: ['La découverte du Nautilus et de son salon-musée', 'La promenade dans la forêt sous-marine', 'L’enterrement dans le cimetière de corail', 'La pêche aux perles et le pêcheur sauvé', 'L’Atlantide', 'Le pôle Sud et la banquise', 'Les poulpes géants', 'Le Maelström'],
  },
  haushofer: {
    theme: 'nature', author: 'Marlen Haushofer', title: 'Le Mur invisible (Die Wand)', edition: 'Babel (Actes Sud), trad. Liselotte Bodo et Jacqueline Chambon', date: '1963', genre: 'Roman', confirm: true,
    resume: [
      'Une femme d’une quarantaine d’années passe un week-end dans le chalet de chasse de sa cousine, dans les montagnes autrichiennes. Le couple descend au village et ne revient pas. Le lendemain, elle se heurte à un mur invisible qui la sépare du reste du monde ; au-delà, les êtres vivants semblent figés, morts.',
      'Seule avec le chien Lynx, une vache (Bella), des chats, elle doit survivre : traire, faucher, planter des pommes de terre, chasser, couper du bois, monter l’été à l’alpage. Le temps est rythmé par les saisons, les bêtes, le travail et la fatigue.',
      'Plus de deux ans après, elle écrit un « rapport » sur les papiers qui lui restent, pour ne pas perdre la raison. Le récit dit l’attachement aux animaux, la perte de l’identité sociale, une autre manière d’être au monde.',
      'Un homme surgit et tue le chien et le jeune taureau ; elle l’abat. Le récit s’achève quand le papier vient à manquer.',
    ],
    figures: [['La narratrice', 'sans nom, qui écrit son rapport'], ['Lynx', 'le chien, compagnon et « ami »'], ['Bella', 'la vache, et son veau'], ['Les chats', 'présences indépendantes'], ['L’homme', 'intrusion de la violence humaine']],
    axes: [
      ['L’épreuve de la nature', 'Survivre, c’est apprendre par le corps et le travail : l’expérience comme épreuve.'],
      ['Soin et dépendance', 'Les animaux dépendent d’elle, elle dépend d’eux : une relation de soin plutôt que de domination.'],
      ['Une nouvelle norme de vie', 'Perte des repères sociaux, invention d’autres valeurs : à rapprocher de la normativité de Canguilhem.'],
      ['Écrire pour tenir', 'Le rapport donne forme à l’expérience et la garde du chaos.'],
      ['Nature indifférente', 'La forêt, la nuit, les saisons ne se soucient pas de l’humain : ni refuge idyllique, ni ennemie.'],
    ],
    passages: ['La découverte du mur', 'Les premiers inventaires (provisions, outils, bêtes)', 'La naissance du veau', 'L’été à l’alpage', 'Les nuits et la lampe', 'La mort de Lynx', 'La fin du papier'],
  },
};

// Sujets d'entraînement : formulations originales (pas de citations de critiques réels).
export const PHILO_SUBJECTS = [
  {
    id: 'c1', theme: 'creation',
    sujet: '« Le créateur ne sait pas ce qu’il fait. » Dans quelle mesure cette affirmation éclaire-t-elle votre lecture des œuvres au programme ?',
    mots: [['créateur', 'celui qui fait exister une œuvre nouvelle : poète, peintre, écrivaine'], ['ne sait pas', 'absence de savoir : ignorance de la méthode, ou impossibilité d’expliquer d’où vient l’œuvre ?'], ['ce qu’il fait', 'l’acte de créer, mais aussi l’œuvre produite et ses effets']],
    problematique: 'La création échappe-t-elle à la conscience et à la maîtrise de celui qui crée, ou suppose-t-elle au contraire un savoir que le créateur conquiert ?',
    plan: [
      ['La création échappe au créateur', ['Ion : la poésie n’est pas une technique, elle vient d’une puissance divine.', 'Claude Lantier est possédé par son tableau, qu’il ne parvient ni à comprendre ni à achever.', 'Woolf : l’écriture la plus haute naît d’un esprit libre, « incandescent », qui s’oublie lui-même.']],
      ['Pourtant, créer exige un savoir et un travail', ['Sandoz, travailleur méthodique, face à Claude ; le métier et la technique de la peinture.', 'Woolf : il faut apprendre, lire, avoir une tradition, et des conditions pour le faire.', 'Platon, livre X : le reproche fait au poète (ne pas savoir) suppose qu’un savoir serait possible et souhaitable.']],
      ['Le créateur apprend en créant : un savoir qui se fait dans l’œuvre', ['L’œuvre est une recherche : Claude cherche par la peinture ce qu’il veut voir.', 'L’essai de Woolf pense en racontant : la forme fait découvrir l’idée.', 'Platon écrit des dialogues : la création philosophique, savoir en acte.']],
    ],
    pieges: ['Réduire le sujet à « l’inspiration » sans traiter « ce qu’il fait » (l’œuvre et ses effets).', 'Oublier qu’« éclairer votre lecture » demande de discuter, pas seulement d’illustrer.'],
  },
  {
    id: 'c2', theme: 'creation',
    sujet: 'Faut-il souffrir pour créer ?',
    mots: [['faut-il', 'nécessité (condition indispensable) ou obligation morale ?'], ['souffrir', 'douleur physique, morale, sacrifice, privation, mais aussi « supporter » (endurer un travail)'], ['créer', 'faire naître une œuvre, et peut-être se faire soi-même']],
    problematique: 'La souffrance est-elle une condition de la création, ou seulement un obstacle et un mythe romantique qui masque ses vraies conditions ?',
    plan: [
      ['La création paraît inséparable de la souffrance', ['Claude Lantier : travail acharné, misère, échec, suicide.', 'Woolf : les romancières ont créé dans la gêne, l’interruption, le mépris.', 'Ion : l’inspiration arrache le poète à lui-même, il est « hors de lui ».']],
      ['Mais la souffrance empêche ou abîme la création', ['Judith Shakespeare : la souffrance tue le génie avant l’œuvre.', 'Woolf : la colère et la rancune déforment l’œuvre de Charlotte Brontë.', 'Zola : Christine et Jacques sacrifiés pour une œuvre qui n’aboutit pas.']],
      ['Créer suppose un effort, non une douleur : une exigence', ['Sandoz : la discipline joyeuse du travail quotidien.', 'Woolf : l’argent et la pièce à soi libèrent pour l’effort de créer.', 'Platon : l’enthousiasme est une joie, une énergie partagée avec le public.']],
    ],
    pieges: ['Faire un catalogue d’artistes maudits sans définir « souffrir ».', 'Répondre oui ou non dès l’introduction.'],
  },
  {
    id: 'c3', theme: 'creation',
    sujet: '« L’œuvre dévore celui qui la fait. » Discutez cette affirmation à la lumière des œuvres au programme.',
    mots: [['l’œuvre', 'le résultat, mais aussi le projet en cours, l’idéal visé'], ['dévore', 'consumer, absorber, détruire : métaphore de la prédation'], ['celui qui la fait', 'le créateur, sa vie, ses proches, son identité']],
    problematique: 'La création se fait-elle nécessairement au détriment du créateur, ou peut-elle au contraire le construire et l’accomplir ?',
    plan: [
      ['L’œuvre consume le créateur', ['Claude Lantier dévoré par le grand tableau de Paris jusqu’à la mort.', 'Le poète de l’Ion dépossédé de sa raison.', 'Judith Shakespeare : désir d’écrire qui la conduit à la mort.']],
      ['Elle ne dévore que faute de conditions et de mesure', ['Woolf : argent, temps, lieu permettent de créer sans s’y perdre.', 'Sandoz et Bongrand : continuer, accepter l’imperfection.', 'Platon : la raison doit garder la maîtrise face aux passions que l’art éveille.']],
      ['L’œuvre fait aussi le créateur', ['Woolf : écrire, c’est conquérir une identité et une liberté.', 'Zola : à travers Sandoz, l’œuvre-somme qui construit une vie.', 'Le dialogue platonicien comme formation de soi.']],
    ],
    pieges: ['Rester dans la métaphore sans l’analyser.', 'Ne parler que de Zola.'],
  },
  {
    id: 'c4', theme: 'creation',
    sujet: 'Le génie suffit-il pour créer ?',
    mots: [['génie', 'aptitude exceptionnelle, souvent pensée comme innée ; aussi « esprit » qui inspire (sens antique)'], ['suffit-il', 'condition suffisante : on admet que le génie est nécessaire ?'], ['créer', 'produire une œuvre aboutie et reconnue ?']],
    problematique: 'Si le génie paraît la source de toute création, celle-ci ne dépend-elle pas aussi de conditions (travail, savoir, argent, liberté, public) qui le dépassent ?',
    plan: [
      ['Le génie semble la source de la création', ['Platon : don divin, l’inspiration fait tout.', 'Claude Lantier : un génie reconnu par ses amis.', 'Woolf : le génie de Shakespeare, d’Austen.']],
      ['Le génie ne suffit pas', ['Judith Shakespeare : génie sans conditions = pas d’œuvre.', 'Claude : génie sans réalisation ; Fagerolles réussit sans génie.', 'Ion : l’inspiration sans savoir ne permet pas de rendre compte.']],
      ['Le génie se construit dans une histoire et une société', ['Woolf : tradition, modèles, chambre à soi.', 'Zola : un mouvement collectif, une génération qui cherche.', 'Platon : chaîne qui relie poète, rhapsode et public.']],
    ],
    pieges: ['Oublier de définir le génie.', 'Confondre réussite sociale et création.'],
  },
  {
    id: 'c5', theme: 'creation',
    sujet: 'Créer, est-ce imiter ?',
    mots: [['créer', 'faire du nouveau, sans modèle ?'], ['imiter', 'reproduire le réel (mimèsis) ou copier d’autres œuvres (tradition)']],
    problematique: 'Toute création part-elle d’un modèle, réel ou artistique, ou consiste-t-elle à rompre avec l’imitation pour produire du nouveau ?',
    plan: [
      ['L’art imite', ['Platon, livre X : peintre et poète imitent des apparences.', 'Zola : peindre la vie moderne, le vrai.', 'Woolf : écrire à partir de son expérience réelle.']],
      ['Créer, c’est rompre avec l’imitation', ['Claude contre l’Académie, contre la copie des maîtres.', 'Woolf : les femmes doivent inventer leurs phrases et leurs formes.', 'Ion : l’inspiration vient d’ailleurs, pas d’un modèle.']],
      ['Une imitation créatrice', ['Woolf : on écrit à travers ses mères, la tradition rend possible le nouveau.', 'Le tableau transforme Paris, il ne le copie pas.', 'Platon imite des conversations pour faire penser.']],
    ],
    pieges: ['Ne traiter qu’un sens d’« imiter ».'],
  },
  {
    id: 'c6', theme: 'creation',
    sujet: 'Une œuvre existe-t-elle sans public ?',
    mots: [['œuvre', 'objet achevé ou projet ; valeur artistique'], ['existe', 'existence matérielle, ou existence comme œuvre (sens, valeur, reconnaissance) ?'], ['public', 'spectateurs, lecteurs, critiques, marché']],
    problematique: 'L’œuvre est-elle achevée par le geste du créateur, ou ne prend-elle sens et valeur que dans sa réception ?',
    plan: [
      ['L’œuvre existe par le créateur', ['Claude peint pour lui, contre le goût du public.', 'Woolf : écrire pour dire la vérité, pas pour plaire.', 'Platon : la vérité ne dépend pas de l’avis de la foule.']],
      ['Mais elle s’accomplit dans sa réception', ['Ion : chaîne de l’aimant jusqu’au spectateur.', 'Les rires du Salon des Refusés tuent l’œuvre de Claude.', 'Woolf écrit pour des auditrices, l’essai est une adresse.']],
      ['Un public à créer', ['Woolf : préparer les lectrices et les écrivaines futures.', 'Zola : un art nouveau doit former son public.', 'Platon : invite les défenseurs de la poésie à argumenter.']],
    ],
    pieges: ['Confondre public et succès commercial.'],
  },
  {
    id: 'c7', theme: 'creation',
    sujet: 'Faut-il des conditions pour créer ?',
    mots: [['conditions', 'matérielles (argent, lieu, temps), sociales (liberté, éducation), intérieures (calme, absence de colère)'], ['créer', 'acte libre par excellence ?']],
    problematique: 'La création, qu’on dit libre et mystérieuse, dépend-elle de conditions déterminées, ou ces conditions ne suffisent-elles jamais à l’expliquer ?',
    plan: [
      ['La création a des conditions concrètes', ['Woolf : 500 livres de rente et une pièce à soi.', 'Zola : misère et atelier, dépendance au Salon.', 'Platon : le rhapsode a besoin d’un concours et d’un public.']],
      ['Les conditions ne font pas l’œuvre', ['Fagerolles a tout pour réussir et ne crée rien de neuf.', 'Ion : l’inspiration vient d’ailleurs, imprévisible.', 'Woolf : il faut aussi une liberté intérieure.']],
      ['Créer, c’est aussi créer ses conditions', ['Woolf invite à conquérir argent et liberté.', 'Sandoz organise sa vie pour son œuvre.', 'Platon : la cité décide de la place qu’elle fait aux poètes.']],
    ],
    pieges: ['Ne parler que de Woolf, qui « répond » trop vite au sujet.'],
  },
  {
    id: 'c8', theme: 'creation',
    sujet: 'Créer, est-ce chercher la vérité ?',
    mots: [['créer', 'produire une œuvre d’art'], ['chercher', 'quête, effort jamais terminé'], ['vérité', 'conformité au réel, au vrai des Idées, sincérité de l’expérience']],
    problematique: 'L’art éloigne-t-il de la vérité en s’attachant aux apparences, ou est-il au contraire une manière propre de la chercher ?',
    plan: [
      ['L’art s’éloigne du vrai', ['Platon : imitation d’apparences, au troisième rang après la vérité.', 'Ion ne sait rien de ce dont parle Homère.', 'Fagerolles : un art d’habileté qui plaît.']],
      ['Créer, c’est vouloir le vrai', ['Claude : peindre la lumière vraie, la vie moderne.', 'Woolf : dire la vérité de l’expérience des femmes.', 'Platon lui-même use de mythes pour conduire au vrai.']],
      ['Une vérité propre à l’œuvre', ['La vérité de l’œuvre n’est pas la copie : elle révèle (Woolf, Zola).', 'Elle se cherche sans fin : l’inachèvement de Claude.', 'La philosophie platonicienne comme dialogue vivant.']],
    ],
    pieges: ['Rester flou sur le mot « vérité ».'],
  },
  {
    id: 'n1', theme: 'nature',
    sujet: 'Connaître la nature, est-ce la maîtriser ?',
    mots: [['connaître', 'savoir scientifique, mais aussi expérience vécue'], ['nature', 'ensemble des êtres vivants et des phénomènes, milieu'], ['maîtriser', 'dominer, contrôler, exploiter ; ou se maîtriser face à elle']],
    problematique: 'Le savoir sur la nature est-il d’abord un pouvoir sur elle, ou nous apprend-il au contraire les limites de toute maîtrise ?',
    plan: [
      ['Connaître pour maîtriser', ['Le Nautilus tire de la mer énergie et nourriture.', 'Canguilhem : la technique prolonge la vie, l’expérimentation agit sur le vivant.', 'La narratrice apprend à cultiver, chasser, élever.']],
      ['La nature échappe à la maîtrise', ['Maelström, banquise, poulpes : la nature reprend le dessus.', 'Canguilhem : le vivant résiste à l’analyse et à l’expérimentation.', 'Le mur, l’hiver, la maladie des bêtes.']],
      ['Connaître, c’est apprendre à vivre avec', ['Normativité : le vivant s’invente des normes (Canguilhem).', 'Soin des bêtes chez Haushofer.', 'Aronnax : la contemplation savante plutôt que la domination.']],
    ],
    pieges: ['Ne traiter que la science et oublier l’expérience vécue.'],
  },
  {
    id: 'n2', theme: 'nature',
    sujet: 'La nature est-elle un refuge ?',
    mots: [['nature', 'milieu sauvage, ou nature humaine ?'], ['refuge', 'lieu où l’on s’abrite d’un danger, où l’on se retire']],
    problematique: 'La nature protège-t-elle l’humain de la société et de lui-même, ou l’expose-t-elle à une épreuve qui ruine l’idée de refuge ?',
    plan: [
      ['Un refuge loin des hommes', ['Nemo et la mer, libre des despotes.', 'La narratrice : la forêt la protège de la mort hors du mur.', 'Canguilhem : le vivant se compose un milieu favorable.']],
      ['Un lieu d’épreuve', ['Faim, froid, travail, solitude chez Haushofer.', 'Dangers de la mer, enfermement du Nautilus pour Ned Land.', 'La maladie, le monstre : la vie menacée.']],
      ['Un refuge à construire', ['Le chalet, le Nautilus : milieux humains fabriqués.', 'Normativité : inventer ses normes pour vivre.', 'L’écriture comme abri (le rapport, le récit d’Aronnax).']],
    ],
    pieges: ['Oublier que l’humain apporte la violence avec lui (l’homme qui tue Lynx, les navires de guerre).'],
  },
  {
    id: 'n3', theme: 'nature',
    sujet: 'Qu’apprend-on par l’expérience de la nature ?',
    mots: [['apprendre', 'acquérir un savoir, un savoir-faire, ou se transformer'], ['expérience', 'épreuve vécue, observation, expérimentation']],
    problematique: 'L’expérience de la nature produit-elle un savoir sur elle, ou surtout une transformation de celui qui l’éprouve ?',
    plan: [
      ['Un savoir sur la nature', ['Aronnax complète sa science par l’observation directe.', 'Canguilhem : la méthode expérimentale en biologie.', 'La narratrice apprend les saisons, les bêtes, les plantes.']],
      ['Les limites de ce savoir', ['Le vivant singulier résiste (Canguilhem).', 'Les classifications de Conseil face au merveilleux.', 'La nature reste opaque, indifférente (Haushofer).']],
      ['Un apprentissage de soi', ['La narratrice devient une autre.', 'Normativité : apprendre à vivre autrement.', 'Aronnax mesure ce qu’il doit à la nature et à Nemo.']],
    ],
    pieges: ['Confondre expérience et expérimentation sans les distinguer.'],
  },
  {
    id: 'n4', theme: 'nature',
    sujet: '« Vivre, c’est préférer. » Discutez cette affirmation à la lumière des œuvres au programme.',
    mots: [['vivre', 'vie biologique, vie humaine'], ['préférer', 'choisir, valoriser, hiérarchiser']],
    problematique: 'La vie est-elle d’abord une activité de choix et de valorisation, ou une soumission aux nécessités de la nature ?',
    plan: [
      ['La vie trie et valorise', ['Canguilhem : normativité, le vivant compose son milieu.', 'La narratrice choisit ce qu’elle sauve.', 'Nemo choisit la mer contre la terre.']],
      ['La nécessité impose ses lois', ['Faim, froid, saisons chez Haushofer.', 'La mer impose ses dangers au Nautilus.', 'Maladie et monstre : la vie subit.']],
      ['Préférer, c’est répondre à la nécessité', ['La santé comme capacité d’inventer de nouvelles normes.', 'Le soin des animaux, choix éthique dans la nécessité.', 'La liberté d’Aronnax et de Ned : choisir de fuir.']],
    ],
    pieges: ['Ne pas exploiter Canguilhem, à qui le sujet fait écho.'],
  },
];

export const PHILO_FORMATS = [
  ['Mines-Ponts', '3 h', 'Dissertation seule.'],
  ['X-ENS', '4 h', 'Dissertation.'],
  ['Centrale-Supélec', '4 h', 'Résumé d’un texte (environ 200 mots, ±10 %) puis dissertation.'],
  ['CCINP', '4 h', 'Résumé d’un texte (environ 100 mots, ±10 %) puis dissertation.'],
];

export const PHILO_METHOD = [
  ['Analyser le sujet (15-20 min)', 'Recopie le sujet, définis chaque mot (plusieurs sens !), repère ce qui fait débat, la forme de la question (faut-il, est-ce, dans quelle mesure…). Un sujet n’est jamais une simple question de cours.'],
  ['Trouver la problématique', 'Une tension entre deux réponses possibles, toutes deux défendables avec les œuvres. Formule-la en une ou deux questions précises, qui reprennent les termes du sujet.'],
  ['Construire le plan', 'Souvent dialectique (thèse, antithèse, dépassement), ou par degrés. Chaque partie confronte LES TROIS œuvres : pas de partie consacrée à une seule œuvre.'],
  ['L’introduction', 'Accroche brève et liée au sujet ; citation exacte du sujet ; analyse des termes ; problématique ; présentation des trois œuvres (auteur, titre, genre) ; annonce du plan.'],
  ['Le développement', 'Chaque paragraphe : une idée (phrase d’ouverture), un ou des exemples précis tirés des œuvres (épisode, citation brève et commentée), une conclusion partielle. Transitions entre parties.'],
  ['La conclusion', 'Réponse nette à la problématique, qui résume le chemin parcouru. Pas de nouvel argument ; une ouverture seulement si elle apporte quelque chose.'],
  ['Les citations', 'Courtes, exactes, commentées, avec l’œuvre et le passage. Dix à quinze par œuvre, sues par cœur, valent mieux qu’un catalogue approximatif.'],
];

export const INTRO_CHECKS = [
  ['accroche', 'Accroche liée au sujet (pas une généralité « de tout temps »)'],
  ['citation', 'Le sujet est cité exactement'],
  ['analyse', 'Les mots importants du sujet sont définis ou interrogés'],
  ['problematique', 'Une problématique sous forme de question précise'],
  ['oeuvres', 'Les trois œuvres sont présentées (auteur, titre)'],
  ['plan', 'Le plan est annoncé'],
];
