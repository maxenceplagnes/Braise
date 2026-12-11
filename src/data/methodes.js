// Méthodes « déclic » de MPSI : pour chaque situation qu'on rencontre en exercice,
// le réflexe qui débloque. Rangées par thème du programme (mêmes identifiants que
// la base de cours, src/data/cours-*.js), ce qui permet de les relier aux chapitres
// importés et aux exercices ratés.
// Format : [id, quand (la situation reconnue dans l'énoncé), réflexe (le déclic), détail (comment faire, exemple, piège)]
const r = String.raw;

export const METHODES = {
  maths: [
    {
      topic: 'logique', name: 'Logique et raisonnement',
      list: [
        ['contraposee', r`Montrer $P \Rightarrow Q$ alors que supposer $P$ ne mène nulle part`, 'Passer par la contraposée : supposer non Q et montrer non P.', r`Exemple : « si $n^2$ est pair, alors $n$ est pair » se montre bien par contraposée (si $n$ est impair, $n^2 = 4k^2+4k+1$ est impair).`],
        ['absurde', r`Montrer qu'un objet n'existe pas, ou qu'un nombre est irrationnel`, 'Raisonner par l’absurde : supposer qu’il existe et aboutir à une contradiction.', r`Écris clairement « Supposons par l'absurde que… », puis cherche une contradiction précise (deux parités, une fraction non irréductible, une inégalité stricte violée).`],
        ['analyse-synthese', r`Montrer qu'un objet existe et est unique, ou trouver « toutes les fonctions telles que… »`, 'Analyse-synthèse : supposer qu’il existe, en déduire sa forme (unicité), puis vérifier que cette forme convient (existence).', r`Exemple classique : toute fonction de $\mathbb R$ dans $\mathbb R$ s'écrit de façon unique comme somme d'une fonction paire et d'une impaire : $p(x) = \frac{f(x)+f(-x)}{2}$.`],
        ['recurrence-forte', r`La propriété au rang $n+1$ dépend de plusieurs rangs précédents ($u_{n+2}$ en fonction de $u_{n+1}$ et $u_n$)`, 'Récurrence double ou forte : hypothèse sur les rangs n et n+1, ou sur tous les rangs ≤ n.', r`Initialise autant de rangs que l'hérédité en utilise (deux pour une récurrence double).`],
        ['quantificateurs', r`Nier une phrase avec « pour tout » et « il existe »`, 'Échanger ∀ et ∃, garder l’ordre, nier seulement la propriété finale.', r`$\neg(\forall \varepsilon>0, \exists \eta>0, \forall x, P) \iff \exists \varepsilon>0, \forall \eta>0, \exists x, \neg P$.`],
      ],
    },
    {
      topic: 'applications', name: 'Applications',
      list: [
        ['injectif', r`Montrer qu'une application $f$ est injective`, r`Prendre $x, x'$ avec $f(x) = f(x')$ et montrer $x = x'$.`, r`Pour une application linéaire, c'est plus rapide : montrer que $\ker f = \{0\}$.`],
        ['surjectif', r`Montrer qu'une application est surjective`, r`Fixer $y$ quelconque dans l'arrivée et lui construire un antécédent (résoudre $f(x) = y$).`, r`Pour une bijection, trouver directement la réciproque $g$ avec $g\circ f = \mathrm{id}$ et $f \circ g = \mathrm{id}$ montre tout d'un coup.`],
        ['compo-inj', r`On sait que $g \circ f$ est injective (ou surjective)`, r`$g\circ f$ injective ⇒ $f$ injective ; $g \circ f$ surjective ⇒ $g$ surjective.`, r`Retiens-le avec « la première appliquée » pour l'injectivité et « la dernière » pour la surjectivité.`],
      ],
    },
    {
      topic: 'sommes', name: 'Sommes et produits',
      list: [
        ['telescopage', r`Une somme de termes qui s'écrivent comme une différence $a_{k+1} - a_k$`, 'Télescopage : tout se simplifie sauf le dernier et le premier terme.', r`Exemple : $\frac{1}{k(k+1)} = \frac1k - \frac1{k+1}$ donc $\sum_{k=1}^n \frac{1}{k(k+1)} = 1 - \frac1{n+1}$.`],
        ['changement-indice', r`Une somme qu'on aimerait « retourner » ou décaler`, r`Changer d'indice ($j = n-k$ ou $j = k+1$) et réécrire les bornes.`, r`Le retournement $j = n-k$ sert pour $\sum k\binom nk$ ou pour les sommes symétriques ; vérifie toujours les bornes.`],
        ['somme-double', r`Une somme double, ou une somme de sommes`, r`Échanger l'ordre de sommation en dessinant le domaine des indices.`, r`$\sum_{i=1}^n \sum_{j=i}^n a_{ij} = \sum_{j=1}^n \sum_{i=1}^j a_{ij}$ (domaine triangulaire $1 \le i \le j \le n$).`],
        ['binome', r`Une somme avec des $\binom nk$`, 'Penser à la formule du binôme, puis dériver ou intégrer si un k ou un 1/(k+1) traîne.', r`$\sum \binom nk x^k = (1+x)^n$ ; en dérivant : $\sum k \binom nk x^{k-1} = n(1+x)^{n-1}$, puis $x=1$ donne $n2^{n-1}$.`],
      ],
    },
    {
      topic: 'reels', name: 'Inégalités',
      list: [
        ['etude-fonction-ineg', r`Montrer une inégalité entre deux fonctions, comme $\ln(1+x) \le x$`, 'Étudier la différence : dérivée, variations, signe.', r`Pose $g(x) = x - \ln(1+x)$ : $g'(x) = \frac{x}{1+x}$, minimum en $0$ où $g(0) = 0$, donc $g \ge 0$.`],
        ['convexite-ineg', r`Une inégalité avec une moyenne, $\ln$, $\exp$, ou une tangente`, 'Convexité : la courbe est au-dessus de ses tangentes et en dessous de ses cordes.', r`$\exp$ convexe donne $e^x \ge 1 + x$ ; $\ln$ concave donne $\ln x \le x - 1$ et l'inégalité arithmético-géométrique.`],
        ['valeur-absolue', r`Majorer une valeur absolue d'une somme`, 'Inégalité triangulaire, puis majorer chaque terme.', r`$|a + b| \le |a| + |b|$ et $\big||a| - |b|\big| \le |a - b|$ (pour minorer).`],
      ],
    },
    {
      topic: 'complexes', name: 'Nombres complexes',
      list: [
        ['angle-moitie', r`Une expression $1 + e^{i\theta}$ ou $e^{ia} + e^{ib}$`, 'Factoriser par l’angle moitié.', r`$e^{ia} + e^{ib} = e^{i\frac{a+b}2}\left(e^{i\frac{a-b}2} + e^{-i\frac{a-b}2}\right) = 2\cos\frac{a-b}2\, e^{i\frac{a+b}2}$ : module et argument en découlent.`],
        ['racines-unite', r`Une équation $z^n = a$`, r`Écrire $a = re^{i\alpha}$ : les solutions sont $r^{1/n} e^{i(\alpha + 2k\pi)/n}$, $k = 0, \dots, n-1$.`, r`La somme des racines $n$-ièmes de l'unité vaut $0$ (pour $n \ge 2$) : très utile dans les sommes.`],
        ['somme-cos', r`Calculer $\sum \cos(k\theta)$ ou $\sum \binom nk \cos(k\theta)$`, r`Passer en complexe : c'est la partie réelle de $\sum e^{ik\theta}$ (somme géométrique) ou de $(1+e^{i\theta})^n$.`, r`Puis angle moitié pour simplifier le quotient $\frac{e^{i(n+1)\theta}-1}{e^{i\theta}-1}$.`],
        ['linearisation', r`Intégrer ou primitiver $\cos^n x$, $\sin^p x \cos^q x$`, 'Linéariser avec les formules d’Euler.', r`$\cos^3 x = \left(\frac{e^{ix}+e^{-ix}}2\right)^3 = \frac{\cos 3x + 3\cos x}{4}$.`],
        ['geometrie-c', r`Montrer que trois points sont alignés, ou un triangle rectangle ou équilatéral`, r`Regarder le quotient $\frac{c-a}{b-a}$ : réel ⇔ alignés ; imaginaire pur ⇔ angle droit ; $e^{\pm i\pi/3}$ ⇔ équilatéral.`, ''],
      ],
    },
    {
      topic: 'trigo', name: 'Trigonométrie',
      list: [
        ['equation-trigo', r`Résoudre $\cos x = \cos a$ ou $a\cos x + b \sin x = c$`, r`$\cos x = \cos a \iff x \equiv \pm a\ [2\pi]$ ; pour $a\cos x + b\sin x$, factoriser par $\sqrt{a^2+b^2}$.`, r`$a\cos x + b\sin x = \sqrt{a^2+b^2}\cos(x - \varphi)$ avec $\cos\varphi = \frac{a}{\sqrt{a^2+b^2}}$, $\sin\varphi = \frac{b}{\sqrt{a^2+b^2}}$.`],
      ],
    },
    {
      topic: 'polynomes', name: 'Polynômes',
      list: [
        ['racine-multiple', r`Montrer que $a$ est racine double (ou d'ordre $m$) de $P$`, r`Vérifier $P(a) = P'(a) = 0$ (et $P''(a) \ne 0$ pour exactement double).`, r`Ordre $m$ : $P(a) = \dots = P^{(m-1)}(a) = 0$ et $P^{(m)}(a) \ne 0$.`],
        ['reste-division', r`Trouver le reste de la division de $P$ par $(X-a)(X-b)$`, 'Le reste est de degré < 2 : écrire R = αX + β et évaluer en a et b.', r`$P = Q(X-a)(X-b) + \alpha X + \beta$, donc $P(a) = \alpha a + \beta$ et $P(b) = \alpha b + \beta$. Si racine double, dériver.`],
        ['relations-coef', r`On connaît la somme ou le produit des racines, ou on veut $\sum x_i^2$`, 'Relations coefficients-racines.', r`Pour $X^2 - sX + p$ : $x_1 + x_2 = s$, $x_1x_2 = p$ ; et $x_1^2 + x_2^2 = s^2 - 2p$.`],
        ['degre-racines', r`Montrer qu'un polynôme est nul`, 'Il a plus de racines que son degré (ou une infinité de racines).', r`Un polynôme de degré $\le n$ qui s'annule en $n+1$ points distincts est nul.`],
      ],
    },
    {
      topic: 'integrales', name: 'Calcul de primitives',
      list: [
        ['ipp', r`Intégrer un produit polynôme × exp, sin, cos, ou une fonction avec $\ln$ ou $\arctan$`, 'Intégration par parties : dériver le polynôme (ou ln, arctan), intégrer l’autre.', r`$\int \ln x\, dx$ : prendre $u = \ln x$, $v' = 1$, d'où $x\ln x - x$.`],
        ['changement-variable', r`Une intégrale avec $\sqrt{1 - x^2}$, $e^x$ partout, ou une fonction de $\tan$`, r`Changement de variable adapté : $x = \sin t$, $t = e^x$, $t = \tan(x/2)$…`, r`Change tout : les bornes, $dx$ et l'expression. Vérifie que le changement est $C^1$ et bijectif sur l'intervalle.`],
        ['fraction-trinome', r`Primitiver $\frac{1}{ax^2+bx+c}$ sans racine réelle`, r`Forme canonique, puis $\arctan$.`, r`$\frac{1}{x^2+x+1} = \frac{1}{(x+\frac12)^2 + \frac34}$, primitive $\frac{2}{\sqrt3}\arctan\frac{2x+1}{\sqrt3}$.`],
        ['exp-complexe', r`Primitiver $e^{ax}\cos(bx)$`, r`Partie réelle de $e^{(a+ib)x}$, dont une primitive est $\frac{e^{(a+ib)x}}{a+ib}$.`, 'Plus rapide que deux intégrations par parties.'],
      ],
    },
    {
      topic: 'equadiff', name: 'Équations différentielles',
      list: [
        ['ordre1', r`Résoudre $y' + a(x)y = b(x)$`, r`Solution homogène $Ce^{-A(x)}$ ($A$ primitive de $a$), puis variation de la constante.`, r`Pose $y = C(x)e^{-A(x)}$ : il reste $C'(x) = b(x)e^{A(x)}$. Ensemble des solutions = homogène + particulière.`],
        ['ordre2', r`Résoudre $ay'' + by' + cy = f(x)$ à coefficients constants`, 'Équation caractéristique pour l’homogène, puis solution particulière de la même forme que le second membre.', r`Second membre $Pe^{mx}$ : chercher $Qe^{mx}$, en montant le degré si $m$ est racine (simple : $\times x$, double : $\times x^2$). Pour $\cos(\omega x)$, passer par $e^{i\omega x}$.`],
        ['recollement', r`Une équation $a(x)y' + b(x)y = c(x)$ où $a$ s'annule`, 'Résoudre sur chaque intervalle où a ne s’annule pas, puis étudier le recollement (continuité, dérivabilité) au point critique.', ''],
      ],
    },
    {
      topic: 'suites', name: 'Suites',
      list: [
        ['suite-recurrente', r`Étudier $u_{n+1} = f(u_n)$`, 'Trouver un intervalle stable, étudier le signe de f(x) − x et la monotonie de f ; la limite éventuelle est un point fixe de f (si f continue).', r`$f$ croissante ⇒ $(u_n)$ monotone (sens donné par $u_1 - u_0$). $f$ décroissante ⇒ étudier les suites extraites $(u_{2n})$ et $(u_{2n+1})$, via $f\circ f$.`],
        ['monotone-bornee', r`Montrer qu'une suite converge sans connaître sa limite`, 'Théorème de la limite monotone : croissante et majorée ⇒ converge.', 'Sinon, suites adjacentes : une croissante, une décroissante, différence qui tend vers 0.'],
        ['encadrement', r`Une suite avec une somme, une partie entière, ou $(-1)^n$`, 'Encadrer par deux suites de même limite (gendarmes).', r`Exemple : $\sum_{k=1}^n \frac{n}{n^2+k}$ est entre $\frac{n^2}{n^2+n}$ et $\frac{n^2}{n^2+1}$, donc tend vers $1$.`],
        ['recurrente-lineaire', r`$u_{n+2} = au_{n+1} + bu_n$`, r`Équation caractéristique $r^2 = ar + b$ : $u_n = \lambda r_1^n + \mu r_2^n$ (ou $(\lambda + \mu n)r^n$ si racine double).`, 'Trouver λ et μ avec u₀ et u₁.'],
        ['arithmetico-geo', r`$u_{n+1} = au_n + b$ avec $a \ne 1$`, r`Chercher le point fixe $\ell = a\ell + b$ : $v_n = u_n - \ell$ est géométrique de raison $a$.`, ''],
        ['sous-suites', r`Montrer qu'une suite diverge`, 'Trouver deux suites extraites de limites différentes.', r`$u_n = (-1)^n$ : $u_{2n} \to 1$ et $u_{2n+1} \to -1$.`],
      ],
    },
    {
      topic: 'limites', name: 'Limites et continuité',
      list: [
        ['tvi', r`Montrer qu'une équation $f(x) = 0$ a une solution`, 'Théorème des valeurs intermédiaires : f continue et change de signe.', 'Pour l’unicité, ajouter la stricte monotonie (théorème de la bijection).'],
        ['point-fixe', r`Montrer que $f : [a,b] \to [a,b]$ continue a un point fixe`, r`Appliquer le TVI à $g(x) = f(x) - x$ : $g(a) \ge 0$ et $g(b) \le 0$.`, ''],
        ['limite-forme-ind', r`Une forme indéterminée`, 'Factoriser par le terme dominant, puis croissances comparées ; sinon développement limité ou équivalents.', r`Rappel : $\frac{\ln^a x}{x^b} \to 0$, $\frac{x^b}{e^{cx}} \to 0$ en $+\infty$ pour $a, b, c > 0$.`],
        ['equation-fonctionnelle', r`Une équation fonctionnelle comme $f(x+y) = f(x) + f(y)$`, r`Tester des valeurs particulières ($x = y = 0$, $y = -x$, $y = x$), trouver $f$ sur $\mathbb N$, $\mathbb Z$, $\mathbb Q$, puis utiliser la continuité et la densité de $\mathbb Q$.`, ''],
      ],
    },
    {
      topic: 'derivabilite', name: 'Dérivabilité',
      list: [
        ['rolle', r`Montrer que $f'$ (ou $f''$) s'annule quelque part`, 'Rolle : trouver deux points où f prend la même valeur.', r`Pour $f^{(n)}$, appliquer Rolle plusieurs fois à partir de $n+1$ zéros de $f$.`],
        ['taf', r`Majorer $|f(x) - f(y)|$, ou une inégalité entre $f(b) - f(a)$ et $b-a$`, 'Inégalité des accroissements finis : |f(x) − f(y)| ≤ M|x − y| si |f′| ≤ M.', 'Très utile pour les suites récurrentes : si |f′| ≤ k < 1, alors |uₙ − ℓ| ≤ kⁿ|u₀ − ℓ|.'],
        ['derivee-n', r`Calculer une dérivée $n$-ième d'un produit`, 'Formule de Leibniz.', r`$(fg)^{(n)} = \sum_{k=0}^n \binom nk f^{(k)} g^{(n-k)}$ : efficace si l'un des facteurs est un polynôme (la somme s'arrête vite).`],
        ['prolongement-c1', r`Montrer qu'une fonction prolongée est $C^1$ en un point`, r`Théorème de la limite de la dérivée : si $f$ est continue en $a$ et $f'(x) \to \ell$, alors $f'(a)$ existe et vaut $\ell$.`, ''],
      ],
    },
    {
      topic: 'asymptotique', name: 'Analyse asymptotique',
      list: [
        ['dl-quotient', r`Un développement limité d'un quotient`, r`Factoriser le dénominateur sous la forme $1 + u$ avec $u \to 0$, puis $\frac{1}{1+u} = 1 - u + u^2 - \dots$`, 'Calcule les ordres dont tu as besoin au départ : le premier terme non nul du dénominateur fixe la perte d’ordre.'],
        ['equivalent-somme', r`Un équivalent d'une somme`, 'On n’additionne pas les équivalents : passer par un DL ou factoriser le terme dominant.', r`Piège : $x \sim x + x^2$ et $-x \sim -x$ en $0$, mais la somme ne fait pas $0$.`],
        ['position-tangente', r`Étudier la position d'une courbe par rapport à sa tangente`, r`DL à l'ordre 2 (ou plus) : le signe du premier terme après la partie affine donne la position.`, r`Pour une asymptote en $+\infty$, faire un DL de $f(x)/x$ en posant $h = 1/x$.`],
      ],
    },
    {
      topic: 'integration', name: 'Intégration',
      list: [
        ['somme-riemann', r`La limite d'une somme $\frac1n\sum_{k=1}^{n} f\!\left(\frac kn\right)$`, r`Somme de Riemann : elle tend vers $\int_0^1 f$.`, r`Fais apparaître $\frac kn$ : $\sum_{k=1}^n \frac{1}{n+k} = \frac1n \sum \frac{1}{1 + k/n} \to \ln 2$.`],
        ['integrale-parametre', r`Une suite d'intégrales $I_n = \int_0^1 x^n f(x)\,dx$`, 'Encadrer, ou intégrer par parties pour une relation de récurrence.', r`Si $|f| \le M$, alors $|I_n| \le \frac{M}{n+1} \to 0$.`],
        ['fonction-integrale', r`Étudier $F(x) = \int_a^x f(t)\,dt$ ou $\int_{u(x)}^{v(x)} f$`, r`Théorème fondamental : $F' = f$ ; pour des bornes variables, $(\int_{u}^{v} f)' = v' f(v) - u'f(u)$.`, ''],
      ],
    },
    {
      topic: 'series', name: 'Séries',
      list: [
        ['nature-serie', r`Déterminer la nature d'une série à termes positifs`, 'Chercher un équivalent du terme général et comparer à une série de Riemann.', r`$\sum \frac{1}{n^\alpha}$ converge ssi $\alpha > 1$. Vérifie d'abord que le terme général tend vers $0$ (sinon divergence grossière).`],
        ['serie-alternee', r`Une série $\sum (-1)^n a_n$`, 'Critère des séries alternées : (aₙ) décroissante de limite nulle.', 'Le reste est majoré par le premier terme négligé et a son signe.'],
        ['serie-telescopique', r`Calculer la somme d'une série`, 'Faire apparaître un télescopage ou une série géométrique, puis passer à la limite dans les sommes partielles.', ''],
      ],
    },
    {
      topic: 'arithmetique', name: 'Arithmétique',
      list: [
        ['bezout', r`Résoudre $ax + by = c$ dans $\mathbb Z$`, r`Algorithme d'Euclide étendu pour une solution particulière, puis Gauss pour toutes.`, r`Solutions si et seulement si $\mathrm{pgcd}(a, b)$ divise $c$.`],
        ['congruences', r`Le reste d'une grande puissance, ou une divisibilité pour tout $n$`, 'Congruences : chercher la période des puissances, ou le petit théorème de Fermat.', r`$a^{p-1} \equiv 1\ [p]$ si $p$ premier ne divise pas $a$.`],
        ['gauss', r`$a$ divise $bc$, et $a$ est premier avec $b$`, 'Lemme de Gauss : a divise c.', ''],
      ],
    },
    {
      topic: 'ev', name: 'Espaces vectoriels',
      list: [
        ['sev', r`Montrer qu'un ensemble est un espace vectoriel`, r`Montrer que c'est un sous-espace d'un espace connu : contient $0$, stable par combinaison linéaire.`, 'Ou l’écrire comme noyau d’une application linéaire, ou comme Vect(…) : c’est immédiat.'],
        ['libre', r`Montrer qu'une famille est libre`, 'Partir d’une combinaison linéaire nulle et montrer que tous les coefficients sont nuls.', 'Polynômes de degrés échelonnés, fonctions : évaluer en des points ou regarder le comportement en +∞.'],
        ['supplementaires', r`Montrer que $F$ et $G$ sont supplémentaires`, r`En dimension finie : $F \cap G = \{0\}$ et $\dim F + \dim G = \dim E$.`, 'Sinon, analyse-synthèse : décomposer x = f + g et montrer existence et unicité.'],
      ],
    },
    {
      topic: 'applications-lineaires', name: 'Applications linéaires',
      list: [
        ['rang', r`Trouver la dimension d'un noyau ou d'une image`, 'Théorème du rang : dim E = dim Ker f + rg f.', 'Souvent, trouver l’un donne l’autre. En dimension finie, f injective ⇔ f surjective ⇔ bijective (si dim E = dim F).'],
        ['projecteur', r`Une application avec $p \circ p = p$`, r`C'est un projecteur : $E = \ker p \oplus \mathrm{Im}\, p$, projection sur $\mathrm{Im}\, p$ parallèlement à $\ker p$.`, r`Et $s$ avec $s^2 = \mathrm{id}$ est une symétrie : $E = \ker(s - \mathrm{id}) \oplus \ker(s + \mathrm{id})$.`],
      ],
    },
    {
      topic: 'matrices', name: 'Calcul matriciel',
      list: [
        ['puissance-matrice', r`Calculer $A^n$`, r`Écrire $A = \lambda I + N$ avec $N$ nilpotente (binôme, car $I$ et $N$ commutent), ou trouver un polynôme annulateur.`, r`Avec $A^2 = aA + bI$, on montre par récurrence $A^n = a_n A + b_n I$. Ou diviser $X^n$ par le polynôme annulateur.`],
        ['inverse', r`Montrer qu'une matrice est inversible et trouver son inverse`, r`Résoudre $AX = Y$, ou utiliser un polynôme annulateur avec terme constant non nul.`, r`Si $A^2 - 3A + 2I = 0$, alors $A \cdot \frac{3I - A}{2} = I$.`],
      ],
    },
    {
      topic: 'determinants', name: 'Déterminants',
      list: [
        ['det-operations', r`Calculer un déterminant d'ordre $n$`, 'Opérations sur les lignes et colonnes pour faire apparaître des zéros, puis développer ; ou chercher une relation de récurrence.', 'Astuce : si toutes les lignes ont la même somme, ajouter toutes les colonnes à la première pour factoriser.'],
      ],
    },
    {
      topic: 'prehilbertiens', name: 'Espaces préhilbertiens',
      list: [
        ['cauchy-schwarz', r`Majorer une intégrale de produit ou une somme de produits`, r`Inégalité de Cauchy-Schwarz : $|\langle x, y\rangle| \le \|x\|\,\|y\|$.`, r`$\left(\int fg\right)^2 \le \int f^2 \int g^2$, et $\left(\sum a_k\right)^2 \le n \sum a_k^2$.`],
        ['projection-ortho', r`Minimiser une distance, comme $\int (f - P)^2$ sur des polynômes`, 'Projection orthogonale : le minimum est atteint en le projeté, caractérisé par des produits scalaires nuls.', 'Écrire que f − p est orthogonal à chaque vecteur d’une base du sous-espace.'],
      ],
    },
    {
      topic: 'denombrement', name: 'Dénombrement',
      list: [
        ['denombrer', r`Compter des tirages, mots, anagrammes`, 'Se demander : ordre ou pas ? répétition ou pas ? Puis listes, arrangements ou combinaisons.', r`Listes : $n^p$ ; arrangements : $\frac{n!}{(n-p)!}$ ; parties à $p$ éléments : $\binom np$.`],
        ['complementaire-den', r`Compter « au moins un »`, 'Passer au complémentaire : total moins « aucun ».', ''],
      ],
    },
    {
      topic: 'probabilites', name: 'Probabilités',
      list: [
        ['proba-totales', r`Une expérience en plusieurs étapes, ou une urne qui change`, 'Formule des probabilités totales avec un système complet d’événements (souvent : le résultat de la première étape).', 'Puis Bayes pour remonter le temps : P(A|B) = P(B|A)P(A)/P(B).'],
        ['au-moins-un', r`La probabilité d'« au moins un succès »`, r`Complémentaire : $1 - P(\text{aucun succès})$, avec l'indépendance si elle est donnée.`, ''],
      ],
    },
    {
      topic: 'variables-aleatoires', name: 'Variables aléatoires',
      list: [
        ['loi-usuelle', r`Reconnaître la loi d'une variable`, 'Compter des succès dans n épreuves indépendantes ⇒ binomiale ; rang du premier succès ⇒ géométrique.', r`$\mathcal B(n,p)$ : $E = np$, $V = np(1-p)$.`],
        ['esperance-indic', r`Calculer l'espérance d'un nombre d'objets vérifiant quelque chose`, 'Écrire la variable comme somme d’indicatrices et utiliser la linéarité (pas besoin d’indépendance).', r`$E(X) = \sum P(A_i)$.`],
        ['bienayme', r`Majorer la probabilité qu'une variable s'écarte de sa moyenne`, r`Bienaymé-Tchebychev : $P(|X - E(X)| \ge a) \le \frac{V(X)}{a^2}$.`, 'Pour P(X ≥ a) avec X ≥ 0 : inégalité de Markov, E(X)/a.'],
      ],
    },
  ],
  physique: [
    {
      topic: 'optique', name: 'Optique géométrique',
      list: [
        ['construction', r`Trouver l'image d'un objet par une lentille`, 'Tracer deux des trois rayons particuliers (par le centre, parallèle à l’axe, par le foyer objet), puis vérifier avec la relation de conjugaison.', r`Descartes : $\frac{1}{\overline{OA'}} - \frac{1}{\overline{OA}} = \frac{1}{f'}$ ; grandissement $\gamma = \frac{\overline{OA'}}{\overline{OA}}$. Attention aux signes algébriques.`],
        ['reflexion-totale', r`Un rayon passe d'un milieu plus réfringent à un moins réfringent`, r`Penser à la réflexion totale : au-delà de $\sin i_\ell = \frac{n_2}{n_1}$, pas de rayon réfracté.`, 'Base de la fibre optique : calculer l’angle limite à l’interface cœur-gaine.'],
        ['lentille-foyers', r`Un objet placé au foyer objet, ou une image « à l'infini »`, 'Objet au foyer objet ⇒ image à l’infini (rayons parallèles) ; objet à l’infini ⇒ image dans le plan focal image.', r`Pour l'œil au repos ou une lunette afocale : le foyer image de l'objectif est confondu avec le foyer objet de l'oculaire.`],
      ],
    },
    {
      topic: 'ondes', name: 'Signaux et ondes',
      list: [
        ['onde-progressive', r`Reconnaître une onde progressive`, r`Une fonction de $t - x/c$ se propage vers les $x$ croissants à la vitesse $c$.`, r`Sinusoïdale : $s = A\cos(\omega t - kx)$ avec $k = \frac{2\pi}{\lambda} = \frac{\omega}{c}$.`],
        ['interferences', r`Deux ondes de même fréquence qui se superposent`, 'Calculer la différence de marche δ : constructives si δ = pλ, destructives si δ = (p + 1/2)λ.', ''],
        ['diffraction', r`Une onde traverse une ouverture de largeur $a$`, r`Diffraction : demi-angle d'ouverture $\theta \approx \frac{\lambda}{a}$, d'autant plus marquée que $a$ est petit devant $\lambda$.`, 'Vérifie les ordres de grandeur : λ ≈ 500 nm pour la lumière visible, quelques centimètres à quelques mètres pour le son.'],
      ],
    },
    {
      topic: 'circuits', name: 'Circuits électriques',
      list: [
        ['diviseur', r`Une tension aux bornes d'une résistance parmi plusieurs en série`, r`Diviseur de tension : $u_k = \frac{R_k}{\sum R}\,E$ (même courant partout).`, 'Diviseur de courant pour des branches en parallèle. Vérifie que rien n’est branché entre les dipôles.'],
        ['millman', r`Un circuit avec un nœud et plusieurs branches`, 'Loi des nœuds en termes de potentiels (Millman), ou simplifier par associations et équivalences Thévenin/Norton.', ''],
        ['thevenin', r`Simplifier un circuit vu depuis deux bornes`, 'Modèle de Thévenin : tension à vide E_th et résistance vue des bornes (sources éteintes).', r`Puissance maximale transférée à une charge quand $R_{\text{charge}} = R_{\text{th}}$.`],
      ],
    },
    {
      topic: 'premier-ordre', name: 'Régimes transitoires',
      list: [
        ['continuite', r`Trouver les conditions initiales après la fermeture d'un interrupteur`, 'La tension aux bornes d’un condensateur et le courant dans une bobine sont continus.', r`À $t = 0^+$, ils gardent leur valeur de $t = 0^-$ ; en régime permanent continu, le condensateur est un interrupteur ouvert et la bobine un fil.`],
        ['equa-diff-circuit', r`Établir l'équation différentielle d'un circuit RC ou RL`, r`Loi des mailles + relation de la capacité ($i = C\frac{du}{dt}$) ou de la bobine ($u = L\frac{di}{dt}$), puis la mettre sous forme canonique $\frac{dx}{dt} + \frac{x}{\tau} = \frac{x_\infty}{\tau}$.`, r`Solution : $x(t) = x_\infty + (x_0 - x_\infty)e^{-t/\tau}$.`],
      ],
    },
    {
      topic: 'second-ordre', name: 'Oscillateurs',
      list: [
        ['forme-canonique', r`Un oscillateur amorti (RLC, ressort avec frottement)`, r`Mettre sous la forme $\ddot x + \frac{\omega_0}{Q}\dot x + \omega_0^2 x = \omega_0^2 x_\infty$ et lire $\omega_0$ et $Q$.`, r`$Q > 1/2$ : pseudo-périodique ; $Q = 1/2$ : critique ; $Q < 1/2$ : apériodique.`],
        ['resonance', r`Une amplitude qui passe par un maximum en fonction de la fréquence`, 'Résonance : chercher le maximum du module de la fonction de transfert (en intensité pour un RLC série, à ω₀ ; en tension aux bornes de C, seulement si Q > 1/√2).', r`La bande passante à $-3$ dB vaut $\Delta\omega = \frac{\omega_0}{Q}$ pour la résonance en intensité.`],
      ],
    },
    {
      topic: 'rsf', name: 'Régime sinusoïdal et filtrage',
      list: [
        ['impedances', r`Un circuit en régime sinusoïdal forcé`, r`Passer en complexes avec les impédances : $R$, $\frac{1}{jC\omega}$, $jL\omega$, puis lois habituelles.`, ''],
        ['comportement-limite', r`Trouver la nature d'un filtre`, 'Regarder les limites basse et haute fréquence : condensateur = fil en HF, interrupteur ouvert en BF ; bobine l’inverse.', 'Puis écrire la fonction de transfert sous forme canonique et tracer le diagramme de Bode.'],
        ['bode', r`Tracer un diagramme de Bode`, r`Chercher les équivalents de $H(j\omega)$ en basse et haute fréquence : chaque équivalent donne une asymptote (pente en $\pm 20$ dB par décade par puissance de $\omega$).`, r`$G_{dB} = 20\log|H|$ ; la phase est l'argument de $H$.`],
      ],
    },
    {
      topic: 'mecanique', name: 'Mécanique du point',
      list: [
        ['pfd', r`Trouver le mouvement d'un point`, 'Définir le système et le référentiel, faire le bilan des forces, choisir la base adaptée, puis principe fondamental de la dynamique projeté.', r`Mouvement circulaire : base polaire, $\vec a = -r\dot\theta^2 \vec u_r + r\ddot\theta \vec u_\theta$.`],
        ['frottement-fluide', r`Une chute avec frottement fluide`, r`PFD donne $\dot v + \frac{v}{\tau} = g$ : vitesse limite $v_\ell = g\tau$, atteinte en quelques $\tau$.`, 'Pour une force en v², séparer les variables ou raisonner sur la vitesse limite.'],
        ['pendule', r`Un pendule simple ou un mouvement sur un cercle`, r`Base polaire et PFD projeté sur $\vec u_\theta$ (élimine la tension du fil), ou énergie mécanique.`, r`$\ddot\theta + \frac{g}{\ell}\sin\theta = 0$, soit $\omega_0 = \sqrt{g/\ell}$ pour les petites oscillations.`],
        ['plan-incline', r`Un solide qui glisse sur un plan incliné avec frottement`, r`Projeter sur la pente et sur la normale ; lois de Coulomb : $T = fN$ en glissement, $T \le fN$ sans glissement.`, 'Vérifie le sens de la vitesse : le frottement de glissement s’y oppose.'],
      ],
    },
    {
      topic: 'energie', name: 'Énergétique',
      list: [
        ['theoreme-energie', r`On demande une vitesse ou une hauteur, pas le temps`, 'Penser énergie (théorème de l’énergie cinétique ou mécanique) plutôt que PFD.', r`Si seules des forces conservatives travaillent, $E_m = E_c + E_p$ se conserve.`],
        ['equilibre-stab', r`Étudier les positions d'équilibre et leur stabilité`, r`Équilibre : $\frac{dE_p}{dx} = 0$ ; stable si $\frac{d^2E_p}{dx^2} > 0$ (minimum d'énergie potentielle).`, 'Au voisinage d’un équilibre stable : petites oscillations de pulsation ω = √(E″p/m).'],
        ['puissance', r`Une force qui ne travaille pas`, r`Puissance nulle quand la force est perpendiculaire à la vitesse : réaction normale sans frottement, tension d'un fil fixe, force magnétique.`, r`$\mathcal P = \vec F \cdot \vec v$ et $W = \int \mathcal P\, dt$.`],
      ],
    },
    {
      topic: 'forces-centrales', name: 'Forces centrales',
      list: [
        ['moment-cinetique-cons', r`Une force toujours dirigée vers un point fixe`, 'Le moment cinétique en ce point est conservé : mouvement plan et loi des aires.', r`$C = r^2\dot\theta$ constante ; puis énergie potentielle effective $E_{p,\mathrm{eff}} = E_p + \frac{mC^2}{2r^2}$.`],
        ['orbite-circulaire', r`Un satellite en orbite circulaire`, r`PFD en base polaire : $\frac{mv^2}{r} = \frac{GMm}{r^2}$, d'où $v = \sqrt{GM/r}$ et la troisième loi de Kepler.`, r`$\frac{T^2}{r^3} = \frac{4\pi^2}{GM}$ ; pour une ellipse, remplacer $r$ par le demi-grand axe $a$.`],
      ],
    },
    {
      topic: 'thermo', name: 'Thermodynamique',
      list: [
        ['premier-principe', r`Calculer un travail ou un transfert thermique`, 'Identifier la transformation (isochore, isobare, isotherme, adiabatique), puis premier principe ΔU = W + Q.', r`Isochore : $W = 0$. Isobare : $Q = \Delta H$. Gaz parfait : $\Delta U = C_v \Delta T$. Adiabatique réversible d'un GP : Laplace $PV^\gamma$ constant.`],
        ['entropie', r`Montrer qu'une transformation est irréversible`, 'Bilan d’entropie : ΔS = S_échange + S_créée, avec S_créée > 0 si irréversible.', r`$S_{\text{éch}} = \frac{Q}{T_{\text{ext}}}$ pour un thermostat.`],
        ['machine', r`Une machine thermique (moteur, frigo, pompe à chaleur)`, 'Premier et second principes sur un cycle, puis rendement ou efficacité = ce qu’on veut / ce que ça coûte.', r`Carnot : moteur $\eta \le 1 - \frac{T_f}{T_c}$.`],
        ['calorimetrie', r`Mélanger deux corps à des températures différentes (calorimètre)`, r`Évolution isobare et adiabatique : $\Delta H = 0$, somme des $m c \Delta T$ (et des $m L$ s'il y a changement d'état) nulle.`, 'Vérifie à la fin que la température trouvée est cohérente (sinon, le changement d’état n’est que partiel).'],
      ],
    },
    {
      topic: 'induction', name: 'Induction',
      list: [
        ['lenz', r`Un circuit qui bouge dans un champ, ou un flux qui varie`, 'Loi de Faraday e = −dΦ/dt, puis schéma électrique équivalent ; la loi de Lenz donne le sens.', 'Couplage électromécanique : équation électrique + équation mécanique (force de Laplace), puis bilan de puissance.'],
        ['auto-induction', r`Un circuit parcouru par un courant variable, sans aimant extérieur`, r`Auto-induction : flux propre $\Phi = Li$, force électromotrice $e = -L\frac{di}{dt}$.`, 'Deux circuits proches : inductance mutuelle M, Φ₁→₂ = M i₁.'],
      ],
    },
    {
      topic: 'cinetique', name: 'Cinétique chimique',
      list: [
        ['ordre-reaction', r`Déterminer l'ordre d'une réaction à partir de mesures`, 'Méthode intégrale : tester ordre 0 ([A] linéaire), 1 (ln[A] linéaire), 2 (1/[A] linéaire).', r`Ou temps de demi-réaction : indépendant de $[A]_0$ à l'ordre 1.`],
        ['degenerescence', r`Une loi de vitesse $v = k[A]^\alpha[B]^\beta$ à deux réactifs`, 'Dégénérescence de l’ordre : mettre B en large excès, [B] reste constante et on se ramène à un seul réactif.', r`Constante apparente $k_{\text{app}} = k[B]_0^\beta$ ; ou mélange stœchiométrique pour trouver l'ordre global.`],
      ],
    },
    {
      topic: 'solide', name: 'Solide en rotation',
      list: [
        ['tmc', r`Un solide qui tourne autour d'un axe fixe`, r`Théorème du moment cinétique scalaire par rapport à l'axe : $J\ddot\theta = \sum \mathcal M_\Delta$.`, 'Le moment d’une force dont la droite d’action coupe l’axe (ou lui est parallèle) est nul : la liaison pivot parfaite ne compte pas.'],
      ],
    },
    {
      topic: 'quantique', name: 'Physique quantique',
      list: [
        ['photon', r`Un échange d'énergie entre lumière et matière`, r`Photon : $E = h\nu = \frac{hc}{\lambda}$, et conservation de l'énergie entre niveaux.`, r`Matière : longueur d'onde de de Broglie $\lambda = \frac{h}{p}$, effets quantiques si $\lambda$ est comparable aux dimensions du problème.`],
      ],
    },
    {
      topic: 'transformations', name: 'Transformations chimiques',
      list: [
        ['tableau-avancement', r`Trouver l'état final d'une transformation`, 'Tableau d’avancement, puis comparer le quotient de réaction initial à la constante K pour le sens d’évolution.', 'Réaction quasi totale si K très grand : réactif limitant.'],
      ],
    },
    {
      topic: 'acide-base', name: 'Acide-base',
      list: [
        ['reaction-preponderante', r`Calculer le pH d'une solution`, 'Méthode de la réaction prépondérante : la réaction entre l’acide le plus fort et la base la plus forte présents.', 'Diagramme de prédominance : acide si pH < pKa, base si pH > pKa.'],
      ],
    },
    {
      topic: 'atomistique', name: 'Atomes et classification',
      list: [
        ['configuration', r`Écrire la configuration électronique d'un atome`, 'Règle de Klechkowski (n + ℓ croissant), Pauli, Hund ; les électrons de valence donnent la place dans le tableau.', r`Exemple : Fe ($Z = 26$) : $1s^2 2s^2 2p^6 3s^2 3p^6 4s^2 3d^6$.`],
      ],
    },
    {
      topic: 'molecules', name: 'Molécules',
      list: [
        ['lewis-vsepr', r`Prévoir la géométrie d'une molécule`, 'Schéma de Lewis (compter les électrons de valence), puis VSEPR : AXₙEₘ, les doublets se repoussent au maximum.', 'AX₄ tétraédrique, AX₃E pyramidale (NH₃), AX₂E₂ coudée (H₂O).'],
      ],
    },
    {
      topic: 'cristallographie', name: 'Solides cristallins',
      list: [
        ['compacite', r`Calculer une compacité ou une masse volumique`, 'Compter les atomes par maille (sommet 1/8, arête 1/4, face 1/2, centre 1), puis la condition de contact selon la structure.', r`CFC : contact sur la diagonale d'une face, $a\sqrt2 = 4r$, compacité $\approx 0{,}74$.`],
      ],
    },
    {
      topic: 'precipitation', name: 'Dissolution et précipitation',
      list: [
        ['solubilite', r`Calculer une solubilité ou prévoir une précipitation`, r`Écrire $K_s$ en fonction de la solubilité $s$ ; précipité si le quotient de réaction initial dépasse $K_s$.`, r`Pour AgCl : $K_s = s^2$ ; un ion commun diminue la solubilité.`],
      ],
    },
    {
      topic: 'redox', name: 'Oxydoréduction',
      list: [
        ['equilibrer-redox', r`Écrire une équation d'oxydoréduction`, 'Demi-équations : équilibrer l’élément, O avec H₂O, H avec H⁺, puis les charges avec e⁻ ; combiner pour éliminer les électrons.', 'Potentiel de Nernst pour prévoir le sens : l’oxydant du couple au plus haut potentiel réagit avec le réducteur du plus bas.'],
      ],
    },
  ],
};

/** Toutes les méthodes à plat : { id, subject, topic, topicName, quand, declic, detail }. */
export const METHODES_ALL = Object.entries(METHODES).flatMap(([subject, topics]) => topics.flatMap((t) => t.list.map(([id, quand, declic, detail]) => ({ id: `${subject}:${id}`, subject, topic: t.topic, topicName: t.name, quand, declic, detail }))));
export const METHODE_BY_ID = Object.fromEntries(METHODES_ALL.map((m) => [m.id, m]));
