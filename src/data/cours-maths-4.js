// Base de cours de maths MPSI (4/5) : algèbre du second semestre (même format que cours-maths-1.js).
// Thèmes « en réserve » : ils ne s'activent que dans un chapitre importé qui les traite.
const r = String.raw;

export const REF_MATHS_4 = [
  // ------------------------------------------------------------------ arithmétique
  {
    id: 'arithmetique', name: 'Arithmétique dans Z', kw: ['arithmetique', 'divisibilite', 'nombres premiers', 'congruences', 'pgcd'],
    notes: [
      ['divise', 'd', 'divise|divisible|diviseur+∃ k ∈ z|k ∈ z|multiple+-polynome', r`Que signifie « $a$ divise $b$ » dans $\mathbb{Z}$ ?`, r`$a \mid b$ s'il existe $k \in \mathbb{Z}$ tel que $b = ka$ ($b$ est un multiple de $a$). La divisibilité est réflexive et transitive ; $a \mid b$ et $b \mid a$ $\iff |a| = |b|$.`],
      ['division-euclidienne-z', 't', 'division euclidienne+0 ⩽ r|entier|∈ z|n ∗+-polynome|deg', r`Énonce la division euclidienne dans $\mathbb{Z}$.`, r`Pour $a \in \mathbb{Z}$ et $b \in \mathbb{N}^*$, il existe un unique couple $(q, r) \in \mathbb{Z}^2$ tel que $a = bq + r$ et $0 \leq r < b$.`],
      ['pgcd', 'd', '!pgcd|plus grand diviseur commun+-polynome', r`Qu'est-ce que le PGCD de deux entiers ? Propriété clé ?`, r`$a \wedge b$ est le plus grand diviseur positif commun à $a$ et $b$ (non tous deux nuls). Les diviseurs communs à $a$ et $b$ sont exactement les diviseurs de $a \wedge b$, et $a\mathbb{Z} + b\mathbb{Z} = (a \wedge b)\mathbb{Z}$.`],
      ['euclide-algorithme', 't', '!algorithme d euclide|a ∧ b = b ∧ r', r`Décris l'algorithme d'Euclide.`, r`Si $a = bq + r$, alors $a \wedge b = b \wedge r$. On itère les divisions euclidiennes jusqu'à un reste nul : le dernier reste non nul est le PGCD. En remontant les calculs, on obtient des coefficients de Bézout.`],
      ['bezout', 't', '!bezout+-polynome', r`Énonce le théorème de Bézout.`, r`Il existe $(u, v) \in \mathbb{Z}^2$ tel que $au + bv = a \wedge b$. En particulier, $a$ et $b$ sont premiers entre eux ssi il existe $(u, v) \in \mathbb{Z}^2$ tel que $au + bv = 1$.`],
      ['premiers-entre-eux', 'd', '!premiers entre eux+-polynome', r`Quand dit-on que deux entiers sont premiers entre eux ?`, r`Lorsque $a \wedge b = 1$ : leurs seuls diviseurs communs sont $\pm 1$. Toute fraction s'écrit de façon unique $\frac{p}{q}$ avec $p \wedge q = 1$ et $q > 0$ (forme irréductible).`],
      ['gauss', 't', '!gauss+divise|premiers entre eux|a ∧ b = 1', r`Énonce le lemme de Gauss.`, r`Si $a \mid bc$ et $a \wedge b = 1$, alors $a \mid c$. Corollaire : si $a \mid n$, $b \mid n$ et $a \wedge b = 1$, alors $ab \mid n$.`],
      ['ppcm', 'd', '!ppcm|plus petit multiple commun', r`Qu'est-ce que le PPCM ? Lien avec le PGCD ?`, r`$a \vee b$ est le plus petit multiple strictement positif commun à $a$ et $b$ ; $a\mathbb{Z} \cap b\mathbb{Z} = (a \vee b)\mathbb{Z}$ et $(a \wedge b)(a \vee b) = |ab|$.`],
      ['nombre-premier', 'd', 'nombre premier+diviseurs|p ⩾ 2+-entre eux', r`Qu'est-ce qu'un nombre premier ?`, r`Un entier $p \geq 2$ dont les seuls diviseurs positifs sont $1$ et $p$. Tout entier $n \geq 2$ admet un diviseur premier.`],
      ['infinite-premiers', 't', 'infinite de nombres premiers|nombres premiers est infini|infinite+premiers', r`L'ensemble des nombres premiers est-il fini ? Pourquoi ?`, r`Il est infini : si $p_1, \dots, p_n$ étaient tous les premiers, $p_1 \cdots p_n + 1$ aurait un diviseur premier différent de tous les $p_i$.`],
      ['lemme-euclide', 't', '!lemme d euclide|premier+divise un produit', r`Énonce le lemme d'Euclide.`, r`Si un nombre premier $p$ divise $ab$, alors $p \mid a$ ou $p \mid b$.`],
      ['decomposition-premiers', 't', '!facteurs premiers|!decomposition en produit|valuation', r`Énonce la décomposition en facteurs premiers.`, r`Tout entier $n \geq 2$ s'écrit de façon unique (à l'ordre près) $n = \prod_{p \text{ premier}} p^{v_p(n)}$ ; $v_p(n)$ est la valuation $p$-adique. $a \mid b \iff v_p(a) \leq v_p(b)$ pour tout $p$ ; $v_p(a \wedge b) = \min$, $v_p(a \vee b) = \max$.`],
      ['congruence', 'd', 'congru|congrus|congruence+[n]|modulo n|entiers+-reel|θ|α', r`Que signifie $a \equiv b\ [n]$ ? Propriétés ?`, r`$n \mid b - a$. C'est une relation d'équivalence compatible avec $+$ et $\times$ : si $a \equiv b$ et $c \equiv d\ [n]$, alors $a + c \equiv b + d$ et $ac \equiv bd\ [n]$, et $a^k \equiv b^k\ [n]$.`],
      ['inverse-modulo', 't', 'inversible modulo|inverse modulo', r`Quand $a$ est-il inversible modulo $n$ ?`, r`Ssi $a \wedge n = 1$ : par Bézout, $au + nv = 1$ donne $au \equiv 1\ [n]$.`],
      ['fermat', 't', '!fermat', r`Énonce le petit théorème de Fermat.`, r`Si $p$ est premier et $a \in \mathbb{Z}$ : $a^p \equiv a\ [p]$ ; si de plus $p \nmid a$ : $a^{p-1} \equiv 1\ [p]$.`],
    ],
  },
  // ------------------------------------------------------------------ polynômes (compléments)
  {
    id: 'polynomes2', name: 'Polynômes', kw: ['polynomes', 'polynome', 'k[x]', 'arithmetique des polynomes', 'racines des polynomes'],
    notes: [
      ['degre', 'd', 'degre+coefficient dominant|unitaire+-racine', r`Définis le degré et le coefficient dominant d'un polynôme. Degré d'un produit ?`, r`$\deg P$ est le plus grand $k$ tel que $a_k \neq 0$ ($\deg 0 = -\infty$) ; $a_{\deg P}$ est le coefficient dominant ($P$ unitaire s'il vaut $1$). $\deg(PQ) = \deg P + \deg Q$ et $\deg(P + Q) \leq \max(\deg P, \deg Q)$.`],
      ['multiplicite', 'd', '!multiplicite|!racine multiple|!racine double|racine d ordre', r`Qu'est-ce qu'une racine de multiplicité $m$ ? Comment la caractériser ?`, r`$a$ est racine d'ordre $m$ de $P$ si $(X - a)^m \mid P$ et $(X - a)^{m+1} \nmid P$. Équivalent : $P(a) = P'(a) = \dots = P^{(m-1)}(a) = 0$ et $P^{(m)}(a) \neq 0$.`],
      ['taylor-polynome', 't', '!taylor+polynome|p(k)(a)|p (k)(a)', r`Énonce la formule de Taylor pour les polynômes.`, r`Pour $P \in \mathbb{K}[X]$ et $a \in \mathbb{K}$ : $P = \sum_{k=0}^{\deg P} \frac{P^{(k)}(a)}{k!} (X - a)^k$.`],
      ['scinde', 'd', '!scinde', r`Qu'est-ce qu'un polynôme scindé ?`, r`Un polynôme qui est produit de polynômes de degré $1$ : $P = \lambda \prod_{i=1}^{n} (X - x_i)$. Un polynôme de degré $n$ est scindé ssi la somme des multiplicités de ses racines vaut $n$.`],
      ['dalembert-gauss', 't', '!d alembert|!alembert-gauss|theoreme fondamental de l algebre', r`Énonce le théorème de d'Alembert-Gauss.`, r`Tout polynôme non constant de $\mathbb{C}[X]$ admet au moins une racine dans $\mathbb{C}$ ; donc tout polynôme de $\mathbb{C}[X]$ est scindé.`],
      ['irreductibles', 't', '!irreductibles+r[x]|c[x]|degre 2|∆ < 0', r`Quels sont les polynômes irréductibles de $\mathbb{C}[X]$ et de $\mathbb{R}[X]$ ?`, r`Dans $\mathbb{C}[X]$ : les polynômes de degré $1$. Dans $\mathbb{R}[X]$ : ceux de degré $1$ et ceux de degré $2$ à discriminant strictement négatif.`],
      ['racines-conjuguees', 't', 'coefficients reels+conjugue|conjuguee', r`Que dire des racines complexes d'un polynôme à coefficients réels ?`, r`Si $P \in \mathbb{R}[X]$ et $z$ est racine, alors $\overline{z}$ est racine avec la même multiplicité.`],
      ['relations-coefficients-racines', 't', '!relations coefficients-racines|!relations entre coefficients et racines|fonctions symetriques', r`Énonce les relations entre coefficients et racines.`, r`Si $P = a_n X^n + \dots + a_0 = a_n \prod_{i=1}^{n}(X - x_i)$ : $\sum x_i = -\frac{a_{n-1}}{a_n}$, $\prod x_i = (-1)^n \frac{a_0}{a_n}$ et plus généralement $\sigma_k = (-1)^k \frac{a_{n-k}}{a_n}$.`],
      ['lagrange', 't', '!lagrange+interpolation|polynome|l i', r`Énonce l'interpolation de Lagrange.`, r`Pour $x_0, \dots, x_n$ distincts et $y_0, \dots, y_n$, il existe un unique $P$ de degré $\leq n$ tel que $P(x_i) = y_i$ : $P = \sum_{i=0}^{n} y_i L_i$ avec $L_i = \prod_{j \neq i} \frac{X - x_j}{x_i - x_j}$.`],
      ['bezout-polynomes', 't', 'bezout|premiers entre eux+polynome|polynomes', r`Énonce le théorème de Bézout pour les polynômes.`, r`$A$ et $B$ sont premiers entre eux ssi il existe $U, V \in \mathbb{K}[X]$ tels que $AU + BV = 1$. Gauss : si $A \mid BC$ et $A \wedge B = 1$, alors $A \mid C$.`],
    ],
  },
  // ------------------------------------------------------------------ fractions rationnelles
  {
    id: 'fractions', name: 'Fractions rationnelles', kw: ['fractions rationnelles', 'fraction rationnelle', 'decomposition en elements simples'],
    notes: [
      ['forme-irreductible', 'd', '!fraction rationnelle+irreductible|pole|poles', r`Qu'est-ce que la forme irréductible d'une fraction rationnelle ? Ses pôles ?`, r`$F = \frac{P}{Q}$ avec $P \wedge Q = 1$ (et $Q$ unitaire). Ses pôles sont les racines de $Q$ (la multiplicité d'un pôle est celle de la racine) ; $\deg F = \deg P - \deg Q$.`],
      ['partie-entiere-fraction', 't', 'partie entiere+fraction', r`Qu'est-ce que la partie entière d'une fraction rationnelle ?`, r`L'unique polynôme $E$ tel que $\deg(F - E) < 0$ : c'est le quotient de la division euclidienne de $P$ par $Q$. Elle est nulle si $\deg F < 0$.`],
      ['des-pole-simple', 't', 'elements simples+pole simple|poles simples|q′|λ =', r`Décompose $\frac{P}{Q}$ quand $Q$ est scindé à racines simples. Comment trouver les coefficients ?`, r`$\frac{P}{Q} = E + \sum_{i=1}^{n} \frac{\lambda_i}{X - a_i}$ avec $\lambda_i = \frac{P(a_i)}{Q'(a_i)}$ (ou : multiplier par $X - a_i$ puis évaluer en $a_i$).`],
      ['des-general', 't', 'elements simples+c(x)|r(x)|degre 2|irreductible', r`Quelle est la forme de la décomposition en éléments simples dans $\mathbb{C}(X)$ et dans $\mathbb{R}(X)$ ?`, r`Dans $\mathbb{C}(X)$ : partie entière $+$ pour chaque pôle $a$ d'ordre $m$, $\sum_{k=1}^{m} \frac{\lambda_k}{(X - a)^k}$. Dans $\mathbb{R}(X)$ s'ajoutent, pour chaque facteur irréductible $X^2 + pX + q$ de multiplicité $m$, des termes $\frac{\alpha_k X + \beta_k}{(X^2 + pX + q)^k}$.`],
      ['derivee-logarithmique', 't', '!derivee logarithmique|p′/p', r`Décompose $\frac{P'}{P}$ pour $P$ scindé.`, r`Si $P = \lambda \prod (X - a_i)^{m_i}$ : $\frac{P'}{P} = \sum_i \frac{m_i}{X - a_i}$.`],
    ],
  },
  // ------------------------------------------------------------------ calcul matriciel
  {
    id: 'matrices', name: 'Calcul matriciel', kw: ['calcul matriciel', 'matrices', 'matrice'],
    notes: [
      ['produit-matriciel', 'd', 'produit+matrices|matriciel+∑|coefficient', r`Définis le produit de deux matrices. Est-il commutatif ?`, r`Pour $A \in \mathcal{M}_{n,p}$ et $B \in \mathcal{M}_{p,q}$ : $(AB)_{ij} = \sum_{k=1}^{p} a_{ik} b_{kj}$. Il est associatif, bilinéaire, mais pas commutatif, et $AB = 0$ n'implique pas $A = 0$ ou $B = 0$.`],
      ['transposee', 'd', '!transposee', r`Définis la transposée. Propriétés ?`, r`$(A^T)_{ij} = a_{ji}$. $(A^T)^T = A$, $(AB)^T = B^T A^T$, linéaire. $A$ symétrique si $A^T = A$, antisymétrique si $A^T = -A$.`],
      ['inversible', 'd', 'inversible+matrice|a −1|ab = i|i n', r`Quand une matrice carrée est-elle inversible ? Inverse d'un produit ?`, r`$A \in \mathcal{M}_n$ est inversible s'il existe $B$ telle que $AB = BA = I_n$ (il suffit de $AB = I_n$). $GL_n(\mathbb{K})$ est un groupe ; $(AB)^{-1} = B^{-1}A^{-1}$, $(A^T)^{-1} = (A^{-1})^T$.`],
      ['inverse-2x2', 't', 'ad − bc|2 × 2|taille 2', r`Quand une matrice $2 \times 2$ est-elle inversible ? Son inverse ?`, r`$\begin{pmatrix} a & b \\ c & d \end{pmatrix}$ est inversible ssi $ad - bc \neq 0$, et son inverse est $\frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}$.`],
      ['trace', 'd', '!trace', r`Définis la trace. Propriété clé ?`, r`$\operatorname{tr} A = \sum_{i=1}^{n} a_{ii}$ ; elle est linéaire et $\operatorname{tr}(AB) = \operatorname{tr}(BA)$.`],
      ['binome-matrices', 't', 'binome+commutent|ab = ba', r`Quand peut-on appliquer la formule du binôme à des matrices ?`, r`Si $AB = BA$ : $(A + B)^n = \sum_{k=0}^{n} \binom{n}{k} A^k B^{n-k}$. Souvent avec une matrice nilpotente et $\lambda I_n$.`],
      ['nilpotente', 'd', '!nilpotente', r`Qu'est-ce qu'une matrice nilpotente ?`, r`$A$ telle qu'il existe $p \geq 1$ avec $A^p = 0$ (ex. : triangulaire stricte). Alors $I_n - A$ est inversible d'inverse $\sum_{k=0}^{p-1} A^k$.`],
      ['triangulaires', 't', 'triangulaire|triangulaires|diagonale+produit|inversible', r`Que dire des produits et de l'inversibilité des matrices triangulaires ?`, r`Un produit de triangulaires supérieures est triangulaire supérieur, de diagonale le produit des diagonales. Une triangulaire est inversible ssi ses coefficients diagonaux sont non nuls, et son inverse est triangulaire.`],
      ['operations-elementaires-matrices', 't', 'matrices elementaires|transvection|dilatation+matrice|produit', r`Comment traduit-on les opérations élémentaires en termes de produits matriciels ?`, r`Une opération élémentaire sur les lignes de $A$ revient à multiplier $A$ à gauche par une matrice inversible (transvection, dilatation, permutation) ; sur les colonnes, à droite.`],
      ['calcul-inverse', 't', '!gauss-jordan|calcul de l inverse|inverser+pivot', r`Comment calcule-t-on l'inverse d'une matrice ?`, r`Méthode de Gauss-Jordan : on applique à $I_n$ les opérations sur les lignes qui transforment $A$ en $I_n$ ; on obtient $A^{-1}$. Ou bien on résout $AX = Y$ en exprimant $X$ en fonction de $Y$.`],
    ],
  },
  // ------------------------------------------------------------------ espaces vectoriels
  {
    id: 'ev', name: 'Espaces vectoriels', kw: ['espaces vectoriels', 'espace vectoriel', 'sous-espaces vectoriels'],
    notes: [
      ['ev-def', 'd', 'espace vectoriel+loi externe|groupe abelien|1 · x', r`Qu'est-ce qu'un $\mathbb{K}$-espace vectoriel ?`, r`Un ensemble $E$ muni d'une loi $+$ qui en fait un groupe abélien et d'une loi externe $\mathbb{K} \times E \to E$ telle que $1 \cdot x = x$, $\lambda(\mu x) = (\lambda\mu)x$, $(\lambda + \mu)x = \lambda x + \mu x$, $\lambda(x + y) = \lambda x + \lambda y$.`],
      ['sev', 'd', '!sous-espace vectoriel|!sev+-engendre|vect', r`Comment montre-t-on qu'une partie est un sous-espace vectoriel ?`, r`$F \subset E$ est un sev si $0_E \in F$ et $\forall \lambda \in \mathbb{K},\ \forall x, y \in F,\ \lambda x + y \in F$ (stable par combinaisons linéaires). Un sev est un espace vectoriel.`],
      ['combinaison-lineaire', 'd', '!combinaison lineaire|!combinaisons lineaires+-vect', r`Qu'est-ce qu'une combinaison linéaire ?`, r`Un vecteur de la forme $\sum_{i=1}^{n} \lambda_i x_i$ avec $\lambda_i \in \mathbb{K}$ (somme finie).`],
      ['vect', 'd', 'vect(|!sous-espace engendre', r`Qu'est-ce que $\operatorname{Vect}(A)$ ?`, r`L'ensemble des combinaisons linéaires (finies) de vecteurs de $A$ : c'est le plus petit sev de $E$ contenant $A$.`],
      ['intersection-sev', 't', 'intersection|reunion+sous-espaces|sev', r`Une intersection, une réunion de sous-espaces vectoriels sont-elles des sev ?`, r`Une intersection de sev est un sev. Une réunion ne l'est pas en général : $F \cup G$ est un sev ssi $F \subset G$ ou $G \subset F$.`],
      ['somme-sev', 'd', 'somme+f + g+sous-espaces|sev+-directe', r`Qu'est-ce que la somme de deux sous-espaces ?`, r`$F + G = \{x + y : x \in F,\ y \in G\}$ ; c'est un sev, égal à $\operatorname{Vect}(F \cup G)$.`],
      ['somme-directe', 'd', '!somme directe|f ∩ g = {0}', r`Quand une somme $F + G$ est-elle directe ?`, r`Si tout vecteur de $F + G$ s'écrit de façon unique $x + y$ avec $x \in F$, $y \in G$ ; équivalent : $F \cap G = \{0\}$. On note $F \oplus G$.`],
      ['supplementaires', 'd', '!supplementaires|!supplementaire+-orthogonal', r`Quand deux sous-espaces sont-ils supplémentaires ?`, r`$E = F \oplus G$ : tout $x \in E$ s'écrit de façon unique $x = y + z$ avec $y \in F$, $z \in G$ ; équivalent : $F + G = E$ et $F \cap G = \{0\}$.`],
      ['famille-libre', 'd', '!famille libre|!lineairement independante|libre+∑ λ|λ i = 0+-generatrice', r`Qu'est-ce qu'une famille libre ?`, r`$(x_1, \dots, x_n)$ est libre si $\sum \lambda_i x_i = 0 \Rightarrow \lambda_1 = \dots = \lambda_n = 0$. Une famille est liée ssi un de ses vecteurs est combinaison linéaire des autres.`],
      ['famille-generatrice', 'd', '!famille generatrice|generatrice+vect|combinaison+-libre', r`Qu'est-ce qu'une famille génératrice ?`, r`$(x_i)$ engendre $E$ si $\operatorname{Vect}(x_i) = E$ : tout vecteur de $E$ est combinaison linéaire des $x_i$.`],
      ['base', 'd', '!base+libre|generatrice|coordonnees+-incomplete|dimension', r`Qu'est-ce qu'une base ? Coordonnées ?`, r`Une famille libre et génératrice : tout $x \in E$ s'écrit de façon unique $x = \sum \lambda_i e_i$ ; les $\lambda_i$ sont les coordonnées de $x$. Ex. : base canonique de $\mathbb{K}^n$, $(1, X, \dots, X^n)$ pour $\mathbb{K}_n[X]$.`],
    ],
  },
  // ------------------------------------------------------------------ applications linéaires
  {
    id: 'applications-lineaires', name: 'Applications linéaires', kw: ['applications lineaires', 'application lineaire', 'endomorphismes'],
    notes: [
      ['al-def', 'd', '!application lineaire+f(λx + y)|f(x + y)|λ f(x)', r`Qu'est-ce qu'une application linéaire ? Vocabulaire ?`, r`$f : E \to F$ telle que $f(\lambda x + y) = \lambda f(x) + f(y)$. Endomorphisme ($E = F$), isomorphisme (bijective), automorphisme ; $\mathcal{L}(E, F)$ est un espace vectoriel, $GL(E)$ un groupe.`],
      ['noyau-image', 'd', '!noyau+image', r`Définis le noyau et l'image d'une application linéaire.`, r`$\ker f = \{x \in E : f(x) = 0\} = f^{-1}(\{0\})$ et $\operatorname{Im} f = f(E)$ ; ce sont des sev de $E$ et de $F$. $f$ est surjective ssi $\operatorname{Im} f = F$.`],
      ['injective-noyau', 't', 'injective+noyau|ker f = {0}|ker(f) = {0}', r`Comment caractériser l'injectivité d'une application linéaire ?`, r`$f$ est injective ssi $\ker f = \{0\}$.`],
      ['image-base', 't', 'image d une base|base+isomorphisme|injective|surjective+libre|generatrice', r`Que dire de l'image d'une base par une application linéaire ?`, r`$f$ est injective (resp. surjective, bijective) ssi l'image d'une base de $E$ est libre (resp. génératrice de $F$, une base de $F$). Une application linéaire est entièrement déterminée par l'image d'une base.`],
      ['projecteur', 'd', '!projecteur|!projection+parallelement|p ∘ p = p+-orthogonale', r`Qu'est-ce qu'un projecteur ? Comment le reconnaître ?`, r`Si $E = F \oplus G$, la projection sur $F$ parallèlement à $G$ est $p(y + z) = y$. Un endomorphisme $p$ est un projecteur ssi $p \circ p = p$ ; alors $E = \operatorname{Im} p \oplus \ker p$ et $\operatorname{Im} p = \ker(p - \mathrm{id})$.`],
      ['symetrie', 'd', '!symetrie+parallelement|s ∘ s = id|s 2 = id', r`Qu'est-ce qu'une symétrie ? Comment la reconnaître ?`, r`La symétrie par rapport à $F$ parallèlement à $G$ : $s(y + z) = y - z$, soit $s = 2p - \mathrm{id}$. Un endomorphisme $s$ est une symétrie ssi $s \circ s = \mathrm{id}$ ; alors $E = \ker(s - \mathrm{id}) \oplus \ker(s + \mathrm{id})$.`],
      ['hyperplan', 'd', '!hyperplan|!forme lineaire', r`Qu'est-ce qu'une forme linéaire ? un hyperplan ?`, r`Une forme linéaire est une application linéaire $E \to \mathbb{K}$. Un hyperplan est le noyau d'une forme linéaire non nulle ; ses supplémentaires sont les droites qu'il ne contient pas. En dimension $n$ : sev de dimension $n - 1$, d'équation $a_1 x_1 + \dots + a_n x_n = 0$.`],
      ['equation-lineaire', 't', '!equation lineaire|u(x) = b+solutions', r`Quelle est la structure des solutions d'une équation linéaire $u(x) = b$ ?`, r`L'ensemble des solutions est vide ou de la forme $x_0 + \ker u$, où $x_0$ est une solution particulière (cas des systèmes linéaires, des équations différentielles linéaires, des suites récurrentes linéaires).`],
    ],
  },
  // ------------------------------------------------------------------ dimension finie
  {
    id: 'dimension', name: 'Dimension finie', kw: ['dimension finie', 'espaces de dimension finie', 'rang'],
    notes: [
      ['dimension-def', 'd', '!dimension+base|bases|cardinal', r`Qu'est-ce que la dimension d'un espace vectoriel ?`, r`Si $E$ admet une famille génératrice finie, il admet des bases, et toutes ont le même cardinal $n = \dim E$. $\dim \mathbb{K}^n = n$, $\dim \mathbb{K}_n[X] = n + 1$, $\dim \mathcal{M}_{n,p}(\mathbb{K}) = np$.`],
      ['base-incomplete', 't', '!base incomplete|completer une famille libre|completee en une base|extraire une base', r`Énonce le théorème de la base incomplète.`, r`Toute famille libre de $E$ peut être complétée en une base de $E$ (avec des vecteurs d'une famille génératrice donnée). De toute famille génératrice, on peut extraire une base.`],
      ['cardinal-libre', 't', 'libre+au plus|⩽ n|cardinal+generatrice', r`En dimension $n$, que dire du nombre de vecteurs d'une famille libre ? génératrice ?`, r`Une famille libre a au plus $n$ vecteurs, une famille génératrice au moins $n$. Une famille de $n$ vecteurs est une base ssi elle est libre ssi elle est génératrice.`],
      ['sev-dimension', 't', 'sous-espace+dim f ⩽ dim e|dim f = dim e|f = e', r`Que dire de la dimension d'un sous-espace ?`, r`Si $F$ est un sev de $E$ (dimension finie) : $\dim F \leq \dim E$, avec égalité ssi $F = E$.`],
      ['grassmann', 't', '!grassmann|dim(f + g)', r`Énonce la formule de Grassmann.`, r`$\dim(F + G) = \dim F + \dim G - \dim(F \cap G)$.`],
      ['supplementaires-dim', 't', 'supplementaires+dim f + dim g|dimension', r`Comment montrer que deux sous-espaces sont supplémentaires en dimension finie ?`, r`$E = F \oplus G$ ssi $F \cap G = \{0\}$ et $\dim F + \dim G = \dim E$ (ou $F + G = E$ et $\dim F + \dim G = \dim E$). Tout sev admet un supplémentaire.`],
      ['rang-famille', 'd', 'rang+famille|vect', r`Qu'est-ce que le rang d'une famille de vecteurs ?`, r`$\operatorname{rg}(x_1, \dots, x_p) = \dim \operatorname{Vect}(x_1, \dots, x_p) \leq p$, avec égalité ssi la famille est libre.`],
      ['theoreme-rang', 't', '!theoreme du rang|!formule du rang', r`Énonce le théorème du rang.`, r`Si $E$ est de dimension finie et $f \in \mathcal{L}(E, F)$ : $\dim E = \dim \ker f + \operatorname{rg} f$, où $\operatorname{rg} f = \dim \operatorname{Im} f$. (Tout supplémentaire de $\ker f$ est isomorphe à $\operatorname{Im} f$.)`],
      ['iso-dimension', 't', 'dim e = dim f|meme dimension+injective|surjective|bijective|isomorph', r`Si $\dim E = \dim F$ (finie), que dire d'une application linéaire $E \to F$ ?`, r`$f$ injective $\iff$ $f$ surjective $\iff$ $f$ bijective. Deux espaces de dimension finie sont isomorphes ssi ils ont même dimension. Pour une matrice carrée : $AB = I_n \Rightarrow BA = I_n$.`],
      ['dimensions-usuelles', 't', 'dim(e × f)|dim l(e, f)|dim(l(e, f))|produit+dimension', r`Donne la dimension de $E \times F$ et de $\mathcal{L}(E, F)$.`, r`$\dim(E \times F) = \dim E + \dim F$ et $\dim \mathcal{L}(E, F) = \dim E \times \dim F$.`],
    ],
  },
  // ------------------------------------------------------------------ matrices et applications linéaires
  {
    id: 'matrices-al', name: 'Matrices et applications linéaires', kw: ['representation matricielle', 'changement de base', 'matrices et applications lineaires', 'matrice d une application lineaire'],
    notes: [
      ['matrice-al', 'd', 'matrice+application lineaire|endomorphisme+colonne|bases|base', r`Comment construit-on la matrice d'une application linéaire ?`, r`$\operatorname{Mat}_{\mathcal{B}, \mathcal{C}}(f)$ : sa $j$-ième colonne contient les coordonnées de $f(e_j)$ dans la base $\mathcal{C}$. Si $X$ et $Y$ sont les colonnes de coordonnées de $x$ et de $y = f(x)$ : $Y = AX$.`],
      ['matrice-composee', 't', 'composee|∘+matrice|mat', r`Matrice d'une composée ? d'une réciproque ?`, r`$\operatorname{Mat}(g \circ f) = \operatorname{Mat}(g)\operatorname{Mat}(f)$ (bases compatibles) ; $f$ est bijective ssi sa matrice est inversible, et $\operatorname{Mat}(f^{-1}) = \operatorname{Mat}(f)^{-1}$.`],
      ['matrice-passage', 'd', '!matrice de passage', r`Qu'est-ce que la matrice de passage de $\mathcal{B}$ à $\mathcal{B}'$ ?`, r`$P$ dont les colonnes sont les coordonnées des vecteurs de $\mathcal{B}'$ dans $\mathcal{B}$ ; elle est inversible et $X = PX'$ (anciennes coordonnées en fonction des nouvelles).`],
      ['changement-base', 't', '!changement de base|p −1 ap|p−1ap', r`Énonce la formule de changement de base pour un endomorphisme.`, r`$A' = P^{-1} A P$ où $A = \operatorname{Mat}_{\mathcal{B}}(f)$, $A' = \operatorname{Mat}_{\mathcal{B}'}(f)$ et $P = P_{\mathcal{B} \to \mathcal{B}'}$. Pour $f \in \mathcal{L}(E, F)$ : $A' = Q^{-1} A P$.`],
      ['semblables', 'd', '!semblables', r`Quand deux matrices sont-elles semblables ? Invariants ?`, r`$B = P^{-1} A P$ avec $P$ inversible (elles représentent le même endomorphisme dans deux bases). Deux matrices semblables ont même trace, même rang et même déterminant.`],
      ['rang-matrice', 't', 'rang+matrice+colonnes|lignes|transposee|inversible', r`Qu'est-ce que le rang d'une matrice ? Propriétés ?`, r`Le rang de la famille de ses colonnes (= rang de l'application linéaire canoniquement associée) ; $\operatorname{rg} A^T = \operatorname{rg} A$. Il est inchangé par opérations élémentaires et par produit par une matrice inversible. $A \in \mathcal{M}_n$ est inversible ssi $\operatorname{rg} A = n$.`],
    ],
  },
  // ------------------------------------------------------------------ groupe symétrique et déterminants
  {
    id: 'determinants', name: 'Groupe symétrique et déterminants', kw: ['determinant', 'determinants', 'groupe symetrique', 'permutations'],
    notes: [
      ['groupe-symetrique', 'd', '!groupe symetrique|permutation+bijection', r`Qu'est-ce que le groupe symétrique $S_n$ ?`, r`L'ensemble des bijections (permutations) de $[\![1, n]\!]$, muni de la composition : c'est un groupe (non commutatif si $n \geq 3$) de cardinal $n!$.`],
      ['transpositions-cycles', 'd', '!transposition|!transpositions|!cycle+support|longueur', r`Qu'est-ce qu'une transposition ? un cycle ?`, r`Une transposition $(i\ j)$ échange $i$ et $j$ et fixe le reste. Un $p$-cycle $(a_1\ a_2\ \dots\ a_p)$ envoie $a_1 \mapsto a_2 \mapsto \dots \mapsto a_p \mapsto a_1$ et fixe le reste.`],
      ['decomposition-permutations', 't', 'produit de transpositions|produit de cycles|supports disjoints|engendre', r`Comment décompose-t-on une permutation ?`, r`Toute permutation est un produit de transpositions ; elle est aussi produit de cycles à supports disjoints, de façon unique à l'ordre près (ces cycles commutent).`],
      ['signature', 'd', '!signature', r`Qu'est-ce que la signature d'une permutation ?`, r`L'unique morphisme $\varepsilon : S_n \to \{-1, 1\}$ qui vaut $-1$ sur les transpositions ; $\varepsilon(\sigma) = (-1)^{N}$ où $N$ est le nombre d'inversions. Un $p$-cycle a pour signature $(-1)^{p-1}$.`],
      ['multilineaire-alternee', 'd', 'multilineaire|n-lineaire+alternee|antisymetrique', r`Qu'est-ce qu'une forme $n$-linéaire alternée ?`, r`Une application $E^n \to \mathbb{K}$ linéaire par rapport à chaque variable, qui s'annule dès que deux vecteurs sont égaux ; elle est alors antisymétrique et s'annule sur toute famille liée.`],
      ['determinant-def', 'd', 'determinant+base|det b|formes n-lineaires', r`Comment définit-on le déterminant dans une base ? Formule pour une matrice ?`, r`En dimension $n$, les formes $n$-linéaires alternées forment une droite ; $\det_{\mathcal{B}}$ est l'unique telle forme qui vaut $1$ sur $\mathcal{B}$. Pour une matrice : $\det A = \sum_{\sigma \in S_n} \varepsilon(\sigma) \prod_{i=1}^{n} a_{\sigma(i), i}$.`],
      ['determinant-proprietes', 't', 'det(ab)|det(a b)|det(λa)|det(a t)|multiplicatif', r`Donne les propriétés du déterminant d'une matrice.`, r`$\det(AB) = \det A \det B$, $\det(\lambda A) = \lambda^n \det A$, $\det A^T = \det A$ ; $A$ est inversible ssi $\det A \neq 0$, et alors $\det(A^{-1}) = \frac{1}{\det A}$.`],
      ['determinant-operations', 't', 'operations+lignes|colonnes+determinant|det', r`Quel est l'effet des opérations élémentaires sur un déterminant ?`, r`Échanger deux colonnes (ou lignes) : multiplie par $-1$ ; multiplier une colonne par $\lambda$ : multiplie par $\lambda$ ; ajouter à une colonne une combinaison des autres : ne change rien.`],
      ['determinant-triangulaire', 't', 'triangulaire+determinant|det|produit des coefficients diagonaux', r`Que vaut le déterminant d'une matrice triangulaire ?`, r`Le produit de ses coefficients diagonaux (idem par blocs : $\det \begin{pmatrix} A & C \\ 0 & B \end{pmatrix} = \det A \det B$).`],
      ['developpement', 't', '!developpement+ligne|colonne|cofacteur|mineur', r`Comment développe-t-on un déterminant selon une colonne ?`, r`$\det A = \sum_{i=1}^{n} (-1)^{i+j} a_{ij} \Delta_{ij}$ (colonne $j$), où $\Delta_{ij}$ est le déterminant obtenu en supprimant la ligne $i$ et la colonne $j$ (mineur).`],
      ['vandermonde', 't', '!vandermonde', r`Que vaut le déterminant de Vandermonde ?`, r`$\det\big(x_i^{j-1}\big)_{1 \leq i, j \leq n} = \prod_{1 \leq i < j \leq n} (x_j - x_i)$ : non nul ssi les $x_i$ sont distincts.`],
      ['determinant-endomorphisme', 'd', 'determinant+endomorphisme|famille|base', r`Qu'est-ce que le déterminant d'un endomorphisme ? d'une famille ?`, r`$\det f = \det \operatorname{Mat}_{\mathcal{B}}(f)$, indépendant de la base ; $f$ est bijectif ssi $\det f \neq 0$. Une famille de $n$ vecteurs est une base ssi $\det_{\mathcal{B}}(x_1, \dots, x_n) \neq 0$.`],
    ],
  },
  // ------------------------------------------------------------------ espaces préhilbertiens
  {
    id: 'prehilbertiens', name: 'Espaces préhilbertiens réels', kw: ['espaces prehilbertiens', 'prehilbertien', 'produit scalaire', 'espaces euclidiens', 'espace euclidien'],
    notes: [
      ['produit-scalaire', 'd', '!produit scalaire+bilineaire|symetrique|definie positive', r`Qu'est-ce qu'un produit scalaire ? Exemples ?`, r`Une forme bilinéaire symétrique définie positive : $\langle x, x \rangle \geq 0$ et $\langle x, x \rangle = 0 \Rightarrow x = 0$. Ex. : $\sum x_i y_i$ sur $\mathbb{R}^n$, $\int_a^b fg$ sur $\mathcal{C}([a, b], \mathbb{R})$, $\operatorname{tr}(A^T B)$ sur $\mathcal{M}_n(\mathbb{R})$.`],
      ['cauchy-schwarz', 't', '!cauchy-schwarz|!cauchy schwarz', r`Énonce l'inégalité de Cauchy-Schwarz et son cas d'égalité.`, r`$|\langle x, y \rangle| \leq \|x\|\,\|y\|$, avec égalité ssi $x$ et $y$ sont colinéaires. Ex. : $\left(\int_a^b fg\right)^2 \leq \int_a^b f^2 \int_a^b g^2$.`],
      ['norme-associee', 't', 'norme+associee|polarisation|minkowski', r`Quelle norme est associée à un produit scalaire ? Identités utiles ?`, r`$\|x\| = \sqrt{\langle x, x \rangle}$ ; inégalité triangulaire $\|x + y\| \leq \|x\| + \|y\|$ ; $\|x + y\|^2 = \|x\|^2 + 2\langle x, y \rangle + \|y\|^2$, d'où $\langle x, y \rangle = \frac{1}{2}\left(\|x + y\|^2 - \|x\|^2 - \|y\|^2\right)$ (polarisation).`],
      ['orthogonalite', 'd', 'orthogonal|orthogonaux+⟨x, y⟩ = 0|= 0+-supplementaire|projection', r`Quand deux vecteurs sont-ils orthogonaux ? Qu'est-ce que $A^\perp$ ?`, r`$x \perp y$ si $\langle x, y \rangle = 0$. $A^\perp = \{x : \forall a \in A,\ \langle x, a \rangle = 0\}$ est un sev. Une famille orthogonale de vecteurs non nuls est libre.`],
      ['pythagore-ev', 't', '!pythagore+norme|orthogonaux|⟨+-cos|sin', r`Énonce le théorème de Pythagore dans un espace préhilbertien.`, r`$x \perp y \iff \|x + y\|^2 = \|x\|^2 + \|y\|^2$. Pour une famille orthogonale : $\left\|\sum x_i\right\|^2 = \sum \|x_i\|^2$.`],
      ['base-orthonormee', 'd', '!orthonormee|!orthonormale', r`Qu'est-ce qu'une base orthonormée ? Calcul des coordonnées ?`, r`$\langle e_i, e_j \rangle = \delta_{ij}$. Dans une BON : $x = \sum \langle x, e_i \rangle e_i$, $\langle x, y \rangle = \sum x_i y_i$ et $\|x\|^2 = \sum x_i^2$.`],
      ['gram-schmidt', 't', '!gram-schmidt|!schmidt|orthonormalisation', r`Énonce le procédé d'orthonormalisation de Gram-Schmidt.`, r`À partir d'une famille libre $(x_1, \dots, x_n)$, on construit une famille orthonormée $(e_1, \dots, e_n)$ avec $\operatorname{Vect}(e_1, \dots, e_k) = \operatorname{Vect}(x_1, \dots, x_k)$ pour tout $k$ : $e_k = \frac{u_k}{\|u_k\|}$ où $u_k = x_k - \sum_{i<k} \langle x_k, e_i \rangle e_i$.`],
      ['supplementaire-orthogonal', 't', '!supplementaire orthogonal|f ⊕ f ⊥|f⊥', r`Que dire de $F^\perp$ quand $F$ est de dimension finie ?`, r`$E = F \oplus F^\perp$ ($F^\perp$ est le supplémentaire orthogonal de $F$) ; si $E$ est de dimension finie, $\dim F^\perp = \dim E - \dim F$ et $(F^\perp)^\perp = F$.`],
      ['projection-orthogonale', 'd', '!projection orthogonale|!projete orthogonal', r`Comment calcule-t-on le projeté orthogonal sur $F$ ?`, r`Si $(e_1, \dots, e_p)$ est une BON de $F$ : $p_F(x) = \sum_{i=1}^{p} \langle x, e_i \rangle e_i$ ; $x - p_F(x) \in F^\perp$.`],
      ['distance-sev', 't', 'distance+projete|projection|minimum', r`Comment calcule-t-on la distance d'un vecteur à un sous-espace ?`, r`$d(x, F) = \min_{y \in F} \|x - y\| = \|x - p_F(x)\|$, atteinte uniquement en $p_F(x)$ ; et $\|x\|^2 = \|p_F(x)\|^2 + d(x, F)^2$.`],
    ],
  },
  // ------------------------------------------------------------------ groupes et anneaux (compléments)
  {
    id: 'groupes-anneaux', name: 'Groupes et anneaux', kw: ['groupes et anneaux', 'anneaux', 'structures algebriques'],
    notes: [
      ['sous-groupes-z', 't', 'sous-groupes de z|n z|nz', r`Quels sont les sous-groupes de $(\mathbb{Z}, +)$ ?`, r`Ce sont les $n\mathbb{Z}$ avec $n \in \mathbb{N}$.`],
      ['noyau-morphisme', 't', 'noyau+morphisme+injectif|sous-groupe', r`Que dire du noyau et de l'image d'un morphisme de groupes ?`, r`$\ker f = f^{-1}(\{e\})$ et $\operatorname{Im} f$ sont des sous-groupes ; $f$ est injectif ssi $\ker f = \{e\}$.`],
      ['anneau-integre', 'd', '!integre', r`Qu'est-ce qu'un anneau intègre ?`, r`Un anneau commutatif non nul sans diviseur de zéro : $ab = 0 \Rightarrow a = 0$ ou $b = 0$. Ex. : $\mathbb{Z}$, $\mathbb{K}[X]$ ; contre-exemple : $\mathcal{M}_n(\mathbb{K})$ ($n \geq 2$).`],
      ['inversibles-anneau', 'd', 'inversibles+anneau|groupe des inversibles', r`Que dire des inversibles d'un anneau ?`, r`Ils forment un groupe pour $\times$, noté $A^\times$. Ex. : $\mathbb{Z}^\times = \{-1, 1\}$, $\mathbb{K}[X]^\times$ = polynômes constants non nuls. Un corps est un anneau commutatif où tout élément non nul est inversible.`],
    ],
  },
];
