// Base de cours de chimie MPSI. Même format que cours-physique-1.js.
const r = String.raw;

export const REF_CHIMIE = [
  // ------------------------------------------------------------------ transformations de la matière
  {
    id: 'transformations', name: 'Transformations de la matière', kw: ['transformation de la matiere', 'transformations de la matiere', 'transformation chimique', 'evolution d un systeme', 'equilibre chimique', 'systeme physico-chimique'],
    notes: [
      ['avancement', 'd', '!avancement+n i|tableau|ξ', r`Qu'est-ce que l'avancement d'une réaction ? Réactif limitant ?`, r`$\xi$ tel que $n_i = n_{i,0} + \nu_i\xi$ pour chaque espèce ($\nu_i < 0$ pour les réactifs, $> 0$ pour les produits). Le réactif limitant est celui qui s'épuise le premier ; il fixe $\xi_{\max}$.`],
      ['activite', 'd', '!activite+solute|gaz|solvant|solide', r`Que vaut l'activité d'un soluté, d'un gaz, du solvant, d'un solide ?`, r`Soluté dilué : $a = \frac{c}{c^\circ}$ ($c^\circ = 1$ mol/L) ; gaz parfait : $a = \frac{P_i}{P^\circ}$ ($P^\circ = 1$ bar) ; solvant et solide pur : $a = 1$.`],
      ['pression-partielle', 'd', '!pression partielle|!fraction molaire', r`Définis la pression partielle d'un gaz dans un mélange.`, r`$P_i = x_i P$ avec $x_i = \frac{n_i}{n_{\text{gaz}}}$ la fraction molaire ; $\sum P_i = P$ (mélange idéal de gaz parfaits).`],
      ['quotient-reaction', 'd', '!quotient de reaction|q r =|qr =', r`Définis le quotient de réaction.`, r`$Q_r = \prod_i a_i^{\nu_i}$ (produits au numérateur, réactifs au dénominateur, avec leurs coefficients stœchiométriques en exposant).`],
      ['constante-equilibre', '', '!constante d equilibre|!loi d action des masses|!guldberg', r`Énonce la loi d'action des masses.`, r`À l'équilibre, $Q_{r,\text{éq}} = K^\circ(T)$ : la constante d'équilibre ne dépend que de la température.`],
      ['sens-evolution', '', '!sens d evolution|!critere d evolution|q r < k|qr < k', r`Comment prévoir le sens d'évolution d'un système ?`, r`Si $Q_r < K^\circ$ : évolution dans le sens direct ; si $Q_r > K^\circ$ : sens indirect ; si $Q_r = K^\circ$ : équilibre. Si un réactif (ou un produit) s'épuise avant, la transformation est totale (rupture d'équilibre).`],
      ['reaction-totale', '', '!quasi-totale|!quasi totale|reaction totale|k° > 10', r`Quand une réaction peut-elle être considérée comme totale ?`, r`Quand $K^\circ$ est très grand (typiquement $K^\circ > 10^4$) : l'état final correspond pratiquement à l'épuisement du réactif limitant. Si $K^\circ < 10^{-4}$, la réaction est très peu avancée.`],
    ],
  },
  // ------------------------------------------------------------------ cinétique
  {
    id: 'cinetique', name: 'Cinétique chimique', kw: ['cinetique chimique', 'cinetique', 'vitesse de reaction', 'loi de vitesse'],
    notes: [
      ['vitesse', 'd', '!vitesse volumique|!vitesse de reaction|v = 1', r`Définis la vitesse volumique de réaction.`, r`$v = \frac{1}{V}\frac{d\xi}{dt}$ ; à volume constant, $v = \frac{1}{\nu_i}\frac{d[A_i]}{dt}$ (vitesse de disparition d'un réactif : $-\frac{d[A]}{dt}$). En mol·L⁻¹·s⁻¹.`],
      ['ordre', 'd', '!ordre+loi de vitesse|partiel|global|k[a]', r`Qu'est-ce qu'une réaction admettant un ordre ?`, r`$v = k[A]^p[B]^q$ : $p, q$ ordres partiels, $p + q$ ordre global, $k$ constante de vitesse (dépend de $T$). Les ordres ne sont pas forcément les coefficients stœchiométriques.`],
      ['ordre-1', '', 'ordre 1+ln|exponentiel|e −kt|demi', r`Loi d'évolution et temps de demi-réaction pour un ordre 1 ($v = k[A]$, $A \to$ produits) ?`, r`$[A] = [A]_0 e^{-kt}$ : $\ln[A]$ est affine en $t$ ; $t_{1/2} = \frac{\ln 2}{k}$, indépendant de $[A]_0$.`],
      ['ordre-0', '', 'ordre 0|ordre nul', r`Loi d'évolution et temps de demi-réaction pour un ordre 0 ?`, r`$[A] = [A]_0 - kt$ (affine) ; $t_{1/2} = \frac{[A]_0}{2k}$.`],
      ['ordre-2', '', 'ordre 2+1/[a]|demi', r`Loi d'évolution et temps de demi-réaction pour un ordre 2 ($v = k[A]^2$) ?`, r`$\frac{1}{[A]} = \frac{1}{[A]_0} + kt$ : $\frac{1}{[A]}$ est affine en $t$ ; $t_{1/2} = \frac{1}{k[A]_0}$.`],
      ['demi-reaction', 'd', '!temps de demi-reaction|t 1/2|t1/2', r`Qu'est-ce que le temps de demi-réaction ?`, r`La durée au bout de laquelle la moitié du réactif limitant a été consommée ($\xi = \frac{\xi_{\max}}{2}$ pour une réaction totale).`],
      ['arrhenius', '', '!arrhenius|!energie d activation', r`Énonce la loi d'Arrhenius.`, r`$k = A\exp\!\left(-\frac{E_a}{RT}\right)$ ($E_a$ : énergie d'activation) ; $\frac{d\ln k}{dT} = \frac{E_a}{RT^2}$ : la vitesse augmente avec la température.`],
      ['degenerescence', '', '!degenerescence|large exces|grand exces', r`Qu'est-ce que la dégénérescence de l'ordre ?`, r`Si $B$ est en large excès, $[B] \approx [B]_0$ reste constante : $v = k_{\text{app}}[A]^p$ avec $k_{\text{app}} = k[B]_0^q$. On obtient ainsi l'ordre partiel par rapport à $A$.`],
      ['facteurs-cinetiques', 'd', '!facteurs cinetiques|!facteur cinetique|!catalyseur', r`Quels sont les facteurs cinétiques ? Rôle d'un catalyseur ?`, r`Température, concentrations des réactifs, surface de contact, catalyseur. Un catalyseur accélère la réaction sans être consommé et sans modifier l'état final ni $K^\circ$.`],
    ],
  },
  // ------------------------------------------------------------------ atomistique
  {
    id: 'atomistique', name: 'Atomes et classification périodique', kw: ['atomistique', 'classification periodique', 'configuration electronique', 'structure de l atome', 'tableau periodique', 'structure electronique'],
    notes: [
      ['noyau', 'd', '!nombre de masse|!numero atomique|!isotopes|!nucleons', r`Que représentent $Z$ et $A$ dans $^A_Z X$ ? Qu'est-ce que des isotopes ?`, r`$Z$ : numéro atomique (nombre de protons, et d'électrons pour l'atome) ; $A$ : nombre de masse (nucléons) ; $N = A - Z$ neutrons. Isotopes : même $Z$, $A$ différents.`],
      ['nombres-quantiques', 'd', '!nombres quantiques|!nombre quantique', r`Quels sont les nombres quantiques d'un électron ?`, r`$n \geq 1$ (principal), $0 \leq \ell \leq n - 1$ (secondaire : s, p, d, f), $-\ell \leq m_\ell \leq \ell$ (magnétique), $m_s = \pm\frac{1}{2}$ (spin). Une orbitale atomique est définie par $(n, \ell, m_\ell)$.`],
      ['klechkowski', '', '!klechkowski', r`Énonce la règle de Klechkowski.`, r`Les sous-couches se remplissent par $n + \ell$ croissant, et à $n + \ell$ égal par $n$ croissant : 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p…`],
      ['pauli', '', '!pauli|!principe d exclusion', r`Énonce le principe de Pauli.`, r`Deux électrons d'un même atome ne peuvent pas avoir leurs quatre nombres quantiques identiques : une orbitale contient au plus deux électrons, de spins opposés.`],
      ['hund', '', '!hund', r`Énonce la règle de Hund.`, r`Quand des orbitales de même énergie sont disponibles, les électrons en occupent le maximum, avec des spins parallèles, avant de s'apparier.`],
      ['valence', 'd', '!electrons de valence|!couche de valence|!electrons de coeur', r`Qu'appelle-t-on électrons de valence ?`, r`Ceux de nombre quantique $n$ le plus grand, plus ceux des sous-couches en cours de remplissage (ex. : 3d) ; les autres sont les électrons de cœur. Ils déterminent les propriétés chimiques.`],
      ['tableau-periodique', '', '!tableau periodique|!classification periodique+bloc|periode|colonne|famille', r`Comment est organisée la classification périodique ?`, r`Par $Z$ croissant ; une période (ligne) correspond à une valeur de $n$ ; blocs s, p, d, f selon la sous-couche en remplissage ; une colonne regroupe des éléments de même configuration de valence. Familles : alcalins (col. 1), alcalino-terreux (2), halogènes (17), gaz nobles (18).`],
      ['electronegativite', '', '!electronegativite', r`Qu'est-ce que l'électronégativité ? Comment évolue-t-elle ?`, r`L'aptitude d'un atome à attirer vers lui les électrons d'une liaison. Elle augmente de gauche à droite sur une période et de bas en haut dans une colonne : le fluor est le plus électronégatif (gaz nobles exclus).`],
      ['rayon-atomique', '', '!rayon atomique|!rayons atomiques', r`Comment évolue le rayon atomique dans la classification ?`, r`Il augmente de haut en bas dans une colonne ($n$ augmente) et diminue de gauche à droite sur une période (charge effective plus grande).`],
    ],
  },
  // ------------------------------------------------------------------ molécules et interactions
  {
    id: 'molecules', name: 'Molécules et interactions', kw: ['architecture de la matiere', 'molecules', 'lewis', 'vsepr', 'interactions intermoleculaires', 'solvants', 'forces intermoleculaires'],
    notes: [
      ['lewis', 'd', '!lewis|!doublet non liant|!doublets non liants', r`Comment établit-on un schéma de Lewis ?`, r`On compte les électrons de valence, on forme des doublets liants et non liants pour que chaque atome respecte si possible l'octet (duet pour H), on indique les charges formelles (électrons de valence de l'atome libre moins électrons « possédés » dans la molécule).`],
      ['octet', '', '!octet|!duet', r`Énonce la règle de l'octet.`, r`Les atomes des périodes 2 et 3 tendent à s'entourer de 8 électrons (4 doublets) dans les molécules (2 pour l'hydrogène : règle du duet). Les éléments de la période 3 et au-delà peuvent être hypervalents.`],
      ['vsepr', '', '!vsepr|!gillespie', r`Énonce la méthode VSEPR. Géométries usuelles ?`, r`Les doublets autour de l'atome central se repoussent et s'écartent au maximum. AX₂ : linéaire (180°) ; AX₃ : triangulaire plane (120°) ; AX₄ : tétraédrique (109,5°) ; AX₃E : pyramidale ; AX₂E₂ : coudée (ex. H₂O, environ 104,5°).`],
      ['polarite', 'd', '!moment dipolaire|!polarite|!molecule polaire|!liaison polarisee', r`Quand une molécule est-elle polaire ?`, r`Une liaison entre atomes d'électronégativités différentes est polarisée. La molécule est polaire si son moment dipolaire $\vec p$ (somme vectorielle) est non nul, c'est-à-dire si les barycentres des charges positives et négatives sont distincts (ex. : H₂O polaire, CO₂ apolaire). Unité : le debye.`],
      ['van-der-waals', 'd', '!van der waals|!keesom|!london', r`Que sont les interactions de Van der Waals ?`, r`Interactions électrostatiques entre dipôles : Keesom (permanent-permanent), Debye (permanent-induit), London (instantané-induit, toujours présente, croît avec la polarisabilité donc la taille). Énergie de l'ordre de 1 à 10 kJ/mol.`],
      ['liaison-hydrogene', 'd', '!liaison hydrogene|!liaisons hydrogene|!pont hydrogene', r`Qu'est-ce qu'une liaison hydrogène ?`, r`Interaction entre un H lié à un atome très électronégatif (N, O, F) et un doublet non liant d'un atome électronégatif. Énergie de l'ordre de 10 à 40 kJ/mol ; elle explique la température d'ébullition élevée de l'eau.`],
      ['solvants', 'd', 'solvant+polaire|protique|dispersif|permittivite', r`Comment caractérise-t-on un solvant ?`, r`Polaire (moment dipolaire), protique (peut donner des liaisons hydrogène), dispersif ou dissociant (permittivité relative élevée, ex. eau $\varepsilon_r \approx 80$). « Qui se ressemble s'assemble » : un soluté est soluble dans un solvant qui lui ressemble.`],
    ],
  },
  // ------------------------------------------------------------------ cristaux
  {
    id: 'cristallographie', name: 'Solides cristallins', kw: ['cristallographie', 'solides cristallins', 'solide cristallin', 'cristaux', 'cristal parfait'],
    notes: [
      ['maille', 'd', '!maille+reseau|motif|cristal parfait', r`Qu'est-ce qu'un cristal parfait ? une maille ?`, r`Un cristal parfait est un empilement périodique infini : réseau + motif. La maille est le parallélépipède dont la répétition par translations engendre le cristal.`],
      ['population', 'd', '!population|!multiplicite|nombre d atomes par maille', r`Comment compte-t-on les atomes appartenant à une maille cubique ?`, r`Un atome au sommet compte pour $\frac{1}{8}$, sur une arête $\frac{1}{4}$, sur une face $\frac{1}{2}$, au centre $1$. Cubique simple : $1$ ; cubique centré : $2$ ; CFC : $4$.`],
      ['cfc', '', '!cubique faces centrees|!cfc', r`Donne les caractéristiques de la structure cubique faces centrées.`, r`$Z = 4$ atomes par maille ; contact le long de la diagonale d'une face : $a\sqrt2 = 4r$ ; coordinence $12$ ; compacité $\frac{\pi}{3\sqrt 2} \approx 0{,}74$ (empilement compact).`],
      ['compacite', 'd', '!compacite', r`Définis la compacité.`, r`Le rapport du volume occupé par les atomes (sphères) au volume de la maille : $C = \frac{Z \cdot \frac{4}{3}\pi r^3}{a^3}$ ($\leq 0{,}74$).`],
      ['masse-volumique', '', 'masse volumique+maille|n a|a 3', r`Comment calcule-t-on la masse volumique d'un cristal ?`, r`$\rho = \frac{Z M}{N_A a^3}$ ($Z$ : nombre d'entités par maille, $M$ : masse molaire, $a$ : paramètre de maille).`],
      ['coordinence', 'd', '!coordinence', r`Qu'est-ce que la coordinence ?`, r`Le nombre de plus proches voisins d'un atome (ou d'un ion de signe opposé dans un cristal ionique) : 12 en CFC, 8 en cubique centré, 6 en cubique simple.`],
      ['sites', '', '!sites octaedriques|!site octaedrique|!sites tetraedriques|!site tetraedrique|!sites interstitiels', r`Où sont les sites interstitiels dans un CFC ? Leur habitabilité ?`, r`Sites octaédriques : centre de la maille et milieux des arêtes ($4$ par maille), rayon maximal $(\sqrt 2 - 1)r \approx 0{,}414\,r$. Sites tétraédriques : centres des $8$ petits cubes d'arête $\frac{a}{2}$ ($8$ par maille), rayon $\left(\sqrt{\frac{3}{2}} - 1\right)r \approx 0{,}225\,r$.`],
      ['types-cristaux', 'd', '!cristaux metalliques|!cristaux ioniques|!cristaux covalents|!cristaux moleculaires', r`Quels sont les grands types de cristaux ?`, r`Métalliques (cations dans une mer d'électrons : conducteurs, ductiles), ioniques (interactions électrostatiques : durs, cassants, isolants), covalents (liaisons covalentes : diamant, très durs), moléculaires (Van der Waals, liaisons H : faibles températures de fusion).`],
    ],
  },
  // ------------------------------------------------------------------ acides et bases
  {
    id: 'acide-base', name: 'Réactions acido-basiques', kw: ['acide-base', 'acido-basique', 'acido-basiques', 'acides et bases', 'reactions acido-basiques', 'solutions aqueuses'],
    notes: [
      ['bronsted', 'd', '!bronsted|acide+ceder|donneur+proton|h +', r`Définis un acide et une base au sens de Brønsted.`, r`Un acide est une espèce capable de céder un proton H⁺, une base une espèce capable d'en capter un ; couple $\mathrm{AH/A^-}$ : $\mathrm{AH = A^- + H^+}$. Une espèce amphotère (ex. : eau) est acide d'un couple et base d'un autre.`],
      ['ka', 'd', '!constante d acidite|!pka', r`Définis la constante d'acidité et le $\mathrm{p}K_a$.`, r`Pour $\mathrm{AH + H_2O = A^- + H_3O^+}$ : $K_a = \frac{[\mathrm{A^-}][\mathrm{H_3O^+}]}{[\mathrm{AH}]\,c^\circ}$ et $\mathrm{p}K_a = -\log K_a$ ; plus le $\mathrm{p}K_a$ est petit, plus l'acide est fort.`],
      ['ke', 'd', '!produit ionique|!autoprotolyse', r`Qu'est-ce que le produit ionique de l'eau ?`, r`$K_e = [\mathrm{H_3O^+}][\mathrm{HO^-}]/c^{\circ 2} = 10^{-14}$ à $25$ °C ($\mathrm{p}K_e = 14$) ; solution neutre : $\mathrm{pH} = 7$.`],
      ['ph', 'd', 'ph = −log|ph = - log|ph = pka + log|henderson', r`Définis le pH. Relation avec le $\mathrm{p}K_a$ ?`, r`$\mathrm{pH} = -\log\frac{[\mathrm{H_3O^+}]}{c^\circ}$ ; $\mathrm{pH} = \mathrm{p}K_a + \log\frac{[\mathrm{A^-}]}{[\mathrm{AH}]}$.`],
      ['predominance', '', '!diagramme de predominance|!domaine de predominance|!predomine', r`Trace le diagramme de prédominance d'un couple $\mathrm{AH/A^-}$.`, r`AH prédomine si $\mathrm{pH} < \mathrm{p}K_a$, $\mathrm{A^-}$ si $\mathrm{pH} > \mathrm{p}K_a$ ; à $\mathrm{pH} = \mathrm{p}K_a$, $[\mathrm{AH}] = [\mathrm{A^-}]$.`],
      ['acide-fort', 'd', '!acide fort|!base forte|!acides forts', r`Qu'est-ce qu'un acide fort ? pH d'une solution d'acide fort ou de base forte ?`, r`Un acide qui réagit totalement avec l'eau (ex. HCl) : $\mathrm{pH} = -\log c$. Base forte (ex. NaOH) : $\mathrm{pH} = 14 + \log c$ (à $25$ °C, solutions pas trop diluées).`],
      ['reaction-acide-base', '', 'constante+reaction acido-basique|reaction entre|10 pka|k° = 10', r`Que vaut la constante d'équilibre d'une réaction acido-basique ?`, r`Pour $\mathrm{A_1H + A_2^- = A_1^- + A_2H}$ : $K^\circ = 10^{\mathrm{p}K_{a2} - \mathrm{p}K_{a1}}$ ; elle est favorable ($K^\circ > 1$) quand l'acide le plus fort réagit avec la base la plus forte.`],
      ['titrage', '', '!titrage|!dosage+equivalence', r`Qu'est-ce que l'équivalence d'un titrage ? Comment la repérer ?`, r`Les réactifs ont été introduits dans les proportions stœchiométriques de la réaction support (totale, rapide). Repérage : saut de pH (pH-métrie, méthode des tangentes ou dérivée), changement de pente (conductimétrie), virage d'un indicateur coloré.`],
      ['tampon', 'd', '!solution tampon|!tampon', r`Qu'est-ce qu'une solution tampon ?`, r`Une solution dont le pH varie peu par ajout modéré d'acide, de base ou par dilution : mélange d'un acide faible et de sa base conjuguée en quantités voisines ($\mathrm{pH} \approx \mathrm{p}K_a$).`],
    ],
  },
  // ------------------------------------------------------------------ dissolution et précipitation
  {
    id: 'precipitation', name: 'Dissolution et précipitation', kw: ['dissolution', 'precipitation', 'solubilite', 'produit de solubilite'],
    notes: [
      ['ks', 'd', '!produit de solubilite|!pks', r`Définis le produit de solubilité.`, r`La constante de l'équilibre de dissolution $\mathrm{A_xB_y(s) = xA + yB}$ : $K_s = [\mathrm{A}]^x[\mathrm{B}]^y / c^{\circ\,(x+y)}$, vérifiée seulement si le solide est présent ; $\mathrm{p}K_s = -\log K_s$.`],
      ['solubilite', 'd', '!solubilite+s =|mol|maximale|-ph', r`Qu'est-ce que la solubilité ? Lien avec $K_s$ ?`, r`La quantité maximale de solide que l'on peut dissoudre par litre de solution. Pour AB : $s = \sqrt{K_s}$ ; pour AB₂ : $K_s = s(2s)^2 = 4s^3$, soit $s = \left(\frac{K_s}{4}\right)^{1/3}$ (en mol/L, dans l'eau pure).`],
      ['condition-precipitation', '', '!condition de precipitation|!apparition du precipite|q r ⩾ k s|qr ⩾ ks|q r < k s', r`À quelle condition un précipité se forme-t-il ?`, r`On calcule $Q_r$ comme si le solide n'existait pas : si $Q_r < K_s$, la solution n'est pas saturée (pas de précipité) ; le précipité apparaît dès que $Q_r$ atteint $K_s$, et alors $Q_r = K_s$.`],
      ['ion-commun', '', '!ion commun', r`Qu'est-ce que l'effet d'ion commun ?`, r`La solubilité d'un solide ionique diminue dans une solution contenant déjà un de ses ions (déplacement de l'équilibre de dissolution vers le solide).`],
      ['solubilite-ph', '', 'solubilite+ph|influence du ph', r`Comment le pH influe-t-il sur la solubilité ?`, r`Si un ion du solide a des propriétés acido-basiques (ex. : hydroxyde, carbonate), la solubilité dépend du pH : un hydroxyde $\mathrm{M(OH)_n}$ est plus soluble en milieu acide (consommation de $\mathrm{HO^-}$).`],
      ['diagramme-existence', '', '!diagramme d existence|!domaine d existence', r`Qu'est-ce qu'un diagramme d'existence d'un précipité ?`, r`Il indique, en fonction de $\mathrm{p}X = -\log[X]$ (ou du pH), le domaine où le précipité existe, pour une concentration de travail fixée ; la frontière correspond à l'apparition du premier cristal ($Q_r = K_s$).`],
    ],
  },
  // ------------------------------------------------------------------ oxydoréduction
  {
    id: 'redox', name: 'Oxydoréduction', kw: ['oxydoreduction', 'oxydo-reduction', 'redox', 'piles', 'electrochimie', 'diagrammes potentiel-ph', 'diagramme e-ph'],
    notes: [
      ['oxydant-reducteur', 'd', 'oxydant+capte|capter|reducteur+cede|ceder|electrons', r`Définis un oxydant, un réducteur, une oxydation, une réduction.`, r`Un oxydant capte des électrons, un réducteur en cède ; couple $\mathrm{Ox/Red}$ : $\mathrm{Ox} + n\,\mathrm{e^-} = \mathrm{Red}$. Une oxydation est une perte d'électrons, une réduction un gain.`],
      ['nombre-oxydation', 'd', '!nombre d oxydation|!degre d oxydation|!n.o', r`Comment calcule-t-on un nombre d'oxydation ?`, r`Charge fictive de l'atome si les électrons de chaque liaison étaient attribués au plus électronégatif. Usuellement O : $-\mathrm{II}$, H : $+\mathrm{I}$ ; la somme des n.o. vaut la charge de l'édifice. Une oxydation augmente le n.o.`],
      ['pile', 'd', '!pile+anode|cathode|demi-pile|pont salin', r`Décris le fonctionnement d'une pile.`, r`Deux demi-piles reliées par un pont salin. Anode : oxydation (pôle $-$) ; cathode : réduction (pôle $+$). Force électromotrice $e = E_+ - E_-$ ; les électrons circulent dans le circuit extérieur de l'anode vers la cathode.`],
      ['nernst', '', '!nernst', r`Énonce la formule de Nernst.`, r`Pour $\alpha\,\mathrm{Ox} + n\,\mathrm{e^-} = \beta\,\mathrm{Red}$ : $E = E^\circ + \frac{0{,}06}{n}\log\frac{a_{\mathrm{Ox}}^\alpha}{a_{\mathrm{Red}}^\beta}$ à $25$ °C (en V), les ions $\mathrm{H^+}$ éventuels figurant dans le quotient.`],
      ['esh', 'd', '!electrode standard a hydrogene|!esh|!electrode de reference', r`Qu'est-ce que l'électrode standard à hydrogène ?`, r`L'électrode de référence (couple $\mathrm{H^+/H_2}$ dans les conditions standard, électrode de platine), de potentiel nul par convention : les potentiels standard sont mesurés par rapport à elle.`],
      ['k-redox', '', 'constante+oxydoreduction|redox|reaction d oxydo|0,06', r`Que vaut la constante d'équilibre d'une réaction d'oxydoréduction ?`, r`Pour $\mathrm{Ox_1 + Red_2 \to Red_1 + Ox_2}$ échangeant $n$ électrons : $K^\circ = 10^{\frac{n(E^\circ_1 - E^\circ_2)}{0{,}06}}$ à $25$ °C ; elle est très favorable si $E^\circ_1 - E^\circ_2 \gtrsim 0{,}3$ V.`],
      ['prevision', '', 'oxydant le plus fort|reducteur le plus fort|regle du gamma|prevision+reaction', r`Comment prévoit-on une réaction d'oxydoréduction ?`, r`L'oxydant le plus fort (potentiel standard le plus élevé) réagit avec le réducteur le plus fort (potentiel le plus bas) ; règle du gamma sur une échelle de $E^\circ$.`],
      ['dismutation', 'd', '!dismutation|!medimutation|!amphotere redox', r`Qu'est-ce qu'une dismutation ? une médiamutation ?`, r`Dismutation : une espèce, oxydant d'un couple et réducteur d'un autre, réagit sur elle-même (ex. : $\mathrm{2\,Cu^+ \to Cu + Cu^{2+}}$). Médiamutation : réaction inverse.`],
      ['capacite-pile', '', '!capacite d une pile|!quantite d electricite|96 500|96500', r`Qu'est-ce que la capacité d'une pile ?`, r`La charge totale qu'elle peut débiter : $Q = n(\mathrm{e^-})\,\mathcal{F}$, avec $\mathcal{F} = 96\,500$ C/mol (constante de Faraday), $n(\mathrm{e^-})$ étant fixé par le réactif limitant.`],
      ['e-ph', '', '!diagramme potentiel-ph|!diagramme e-ph|!diagrammes e-ph', r`Comment utilise-t-on un diagramme potentiel-pH ?`, r`Il donne les domaines de prédominance ou d'existence des espèces d'un élément selon $E$ et le pH. Deux espèces dont les domaines sont disjoints réagissent (thermodynamiquement) ; on superpose celui de l'eau pour étudier la stabilité dans l'eau.`],
    ],
  },
];
