// Base de cours de maths MPSI (5/5) : dénombrement et probabilités (même format que cours-maths-1.js).
// Thèmes « en réserve » : ils ne s'activent que dans un chapitre importé qui les traite.
const r = String.raw;

export const REF_MATHS_5 = [
  // ------------------------------------------------------------------ dénombrement
  {
    id: 'denombrement', name: 'Dénombrement', kw: ['denombrement', 'ensembles finis', 'combinatoire'],
    notes: [
      ['cardinal', 'd', 'cardinal+fini|bijection', r`Qu'est-ce qu'un ensemble fini de cardinal $n$ ?`, r`Un ensemble en bijection avec $[\![1, n]\!]$ ; $n$ est unique, noté $|E|$ ou $\operatorname{card} E$. Une partie d'un ensemble fini est finie, de cardinal inférieur, avec égalité ssi elle est égale à l'ensemble.`],
      ['cardinal-reunion', 't', 'cardinal|card+reunion|∪+intersection|disjoint', r`Que vaut le cardinal d'une réunion ?`, r`$|A \cup B| = |A| + |B| - |A \cap B|$ ; si $A$ et $B$ sont disjoints, $|A \cup B| = |A| + |B|$. Complémentaire : $|E \setminus A| = |E| - |A|$.`],
      ['cardinal-produit', 't', 'produit cartesien+cardinal|card(e × f)|e × f', r`Que vaut le cardinal d'un produit cartésien ?`, r`$|E \times F| = |E| \cdot |F|$, donc $|E^p| = |E|^p$ (nombre de $p$-listes).`],
      ['nombre-applications', 't', 'nombre d applications|card(f e)|applications de e dans f', r`Combien y a-t-il d'applications de $E$ dans $F$ ? de parties de $E$ ?`, r`$|F^E| = |F|^{|E|}$ et $|\mathcal{P}(E)| = 2^{|E|}$ (une partie ↔ sa fonction indicatrice).`],
      ['arrangements', 't', '!arrangements|!injections+nombre|p-listes d elements distincts', r`Combien y a-t-il de $p$-listes d'éléments distincts (injections) ?`, r`Pour $|E| = p$ et $|F| = n$ ($p \leq n$) : $\frac{n!}{(n - p)!} = n(n - 1)\cdots(n - p + 1)$. En particulier, $n!$ permutations d'un ensemble à $n$ éléments.`],
      ['combinaisons', 't', '!combinaisons|parties a p elements|binom', r`Combien un ensemble à $n$ éléments a-t-il de parties à $p$ éléments ?`, r`$\binom{n}{p} = \frac{n!}{p!(n - p)!}$ (l'ordre ne compte pas).`],
      ['meme-cardinal', 't', 'meme cardinal+injective|surjective|bijective', r`Que dire d'une application entre deux ensembles finis de même cardinal ?`, r`Si $|E| = |F|$ : $f$ injective $\iff$ $f$ surjective $\iff$ $f$ bijective.`],
    ],
  },
  // ------------------------------------------------------------------ probabilités
  {
    id: 'probabilites', name: 'Probabilités', kw: ['probabilites', 'probabilite', 'espaces probabilises', 'espace probabilise'],
    notes: [
      ['univers', 'd', 'univers+evenement|evenements|issue', r`Qu'est-ce qu'un univers ? un événement ? des événements incompatibles ?`, r`L'univers $\Omega$ (fini) est l'ensemble des issues ; un événement est une partie de $\Omega$. $A$ et $B$ sont incompatibles si $A \cap B = \emptyset$.`],
      ['systeme-complet', 'd', '!systeme complet d evenements|!systeme complet', r`Qu'est-ce qu'un système complet d'événements ?`, r`Une famille $(A_i)$ d'événements deux à deux incompatibles dont la réunion est $\Omega$ (une partition de $\Omega$, en autorisant des parties vides).`],
      ['probabilite-def', 'd', 'probabilite+p(ω) = 1|additiv|incompatibles', r`Qu'est-ce qu'une probabilité sur un univers fini ?`, r`Une application $P : \mathcal{P}(\Omega) \to [0, 1]$ telle que $P(\Omega) = 1$ et $P(A \cup B) = P(A) + P(B)$ si $A$ et $B$ sont incompatibles. Elle est déterminée par les $P(\{\omega\})$, positifs de somme $1$.`],
      ['proprietes-probabilite', 't', 'p(a ∪ b)|complementaire+p(|probabilite', r`Quelles sont les propriétés usuelles d'une probabilité ?`, r`$P(\overline{A}) = 1 - P(A)$, $P(\emptyset) = 0$, $A \subset B \Rightarrow P(A) \leq P(B)$, $P(A \cup B) = P(A) + P(B) - P(A \cap B)$.`],
      ['equiprobabilite', 'd', '!equiprobabilite|!uniforme+card|cardinal', r`Que vaut la probabilité d'un événement en situation d'équiprobabilité ?`, r`$P(A) = \frac{|A|}{|\Omega|}$ (« cas favorables sur cas possibles »).`],
      ['conditionnelle', 'd', '!probabilite conditionnelle|!sachant', r`Définis la probabilité conditionnelle $P_B(A)$.`, r`Si $P(B) > 0$ : $P_B(A) = P(A \mid B) = \frac{P(A \cap B)}{P(B)}$ ; $P_B$ est une probabilité.`],
      ['probabilites-composees', 't', '!probabilites composees', r`Énonce la formule des probabilités composées.`, r`$P(A_1 \cap \dots \cap A_n) = P(A_1)\, P_{A_1}(A_2) \cdots P_{A_1 \cap \dots \cap A_{n-1}}(A_n)$ (si $P(A_1 \cap \dots \cap A_{n-1}) > 0$).`],
      ['probabilites-totales', 't', '!probabilites totales', r`Énonce la formule des probabilités totales.`, r`Si $(A_i)$ est un système complet d'événements : $P(B) = \sum_i P(B \cap A_i) = \sum_i P(A_i)\, P_{A_i}(B)$ (pour les $A_i$ de probabilité non nulle).`],
      ['bayes', 't', '!bayes', r`Énonce la formule de Bayes.`, r`$P_B(A) = \frac{P_A(B)\, P(A)}{P(B)}$ ; avec un système complet $(A_i)$ : $P_B(A_j) = \frac{P_{A_j}(B)\, P(A_j)}{\sum_i P_{A_i}(B)\, P(A_i)}$.`],
      ['independance', 'd', '!independants|!independance+p(a ∩ b)|p(a)p(b)|mutuellement', r`Quand deux événements sont-ils indépendants ? une famille d'événements ?`, r`$P(A \cap B) = P(A)P(B)$. Une famille est mutuellement indépendante si $P\left(\bigcap_{i \in J} A_i\right) = \prod_{i \in J} P(A_i)$ pour toute sous-famille finie $J$ (plus fort que l'indépendance deux à deux).`],
    ],
  },
  // ------------------------------------------------------------------ variables aléatoires
  {
    id: 'variables-aleatoires', name: 'Variables aléatoires', kw: ['variables aleatoires', 'variable aleatoire', 'esperance', 'lois usuelles'],
    notes: [
      ['va-def', 'd', 'variable aleatoire+loi|application', r`Qu'est-ce qu'une variable aléatoire ? sa loi ?`, r`Une application $X : \Omega \to E$. Sa loi est la probabilité $P_X : A \mapsto P(X \in A)$ sur $X(\Omega)$, déterminée par les $P(X = x)$, $x \in X(\Omega)$.`],
      ['bernoulli', 'd', '!bernoulli', r`Donne la loi de Bernoulli, son espérance et sa variance.`, r`$X(\Omega) = \{0, 1\}$, $P(X = 1) = p$, $P(X = 0) = 1 - p$ ; $E(X) = p$ et $V(X) = p(1 - p)$.`],
      ['binomiale', 'd', '!binomiale|b(n, p)|b(n,p)', r`Donne la loi binomiale, son interprétation, son espérance et sa variance.`, r`$P(X = k) = \binom{n}{k} p^k (1 - p)^{n - k}$ pour $k \in [\![0, n]\!]$ : nombre de succès en $n$ épreuves de Bernoulli indépendantes de paramètre $p$. $E(X) = np$, $V(X) = np(1 - p)$.`],
      ['uniforme', 'd', '!loi uniforme', r`Donne la loi uniforme sur $[\![1, n]\!]$, son espérance et sa variance.`, r`$P(X = k) = \frac{1}{n}$ ; $E(X) = \frac{n + 1}{2}$ et $V(X) = \frac{n^2 - 1}{12}$.`],
      ['esperance', 'd', '!esperance+∑|somme|x p(x', r`Définis l'espérance. Propriétés ?`, r`$E(X) = \sum_{x \in X(\Omega)} x\, P(X = x)$. Linéarité, positivité, croissance ; $E(\mathbb{1}_A) = P(A)$.`],
      ['transfert', 't', '!transfert', r`Énonce la formule de transfert.`, r`$E(f(X)) = \sum_{x \in X(\Omega)} f(x)\, P(X = x)$ : pas besoin de la loi de $f(X)$.`],
      ['variance', 'd', '!variance|ecart type|ecart-type', r`Définis la variance et l'écart type. Formule de König-Huygens ?`, r`$V(X) = E\big((X - E(X))^2\big) = E(X^2) - E(X)^2$ (König-Huygens) ; $\sigma(X) = \sqrt{V(X)}$ ; $V(aX + b) = a^2 V(X)$.`],
      ['markov', 't', '!markov', r`Énonce l'inégalité de Markov.`, r`Si $X \geq 0$ et $a > 0$ : $P(X \geq a) \leq \frac{E(X)}{a}$.`],
      ['bienayme-tchebychev', 't', '!bienayme|!tchebychev', r`Énonce l'inégalité de Bienaymé-Tchebychev.`, r`Pour $a > 0$ : $P\big(|X - E(X)| \geq a\big) \leq \frac{V(X)}{a^2}$.`],
      ['loi-conjointe', 'd', '!loi conjointe|!lois marginales|!loi marginale', r`Qu'est-ce que la loi conjointe d'un couple ? Comment retrouver les lois marginales ?`, r`La loi de $(X, Y)$ : les $P(X = x, Y = y)$. Marginales : $P(X = x) = \sum_y P(X = x, Y = y)$ (probabilités totales). Les marginales ne déterminent pas la loi conjointe.`],
      ['va-independantes', 'd', 'variables aleatoires independantes|independantes+p(x = x, y = y)|p(x = x)', r`Quand deux variables aléatoires sont-elles indépendantes ? Conséquences ?`, r`$P(X = x, Y = y) = P(X = x)P(Y = y)$ pour tous $x, y$. Alors $f(X)$ et $g(Y)$ sont indépendantes, $E(XY) = E(X)E(Y)$ et $V(X + Y) = V(X) + V(Y)$.`],
      ['covariance', 'd', '!covariance', r`Définis la covariance. À quoi sert-elle ?`, r`$\operatorname{Cov}(X, Y) = E\big((X - EX)(Y - EY)\big) = E(XY) - E(X)E(Y)$ ; $V(X + Y) = V(X) + V(Y) + 2\operatorname{Cov}(X, Y)$. Indépendantes $\Rightarrow$ covariance nulle (réciproque fausse).`],
      ['somme-bernoulli', 't', 'somme+bernoulli+independantes|binomiale', r`Quelle est la loi d'une somme de variables de Bernoulli indépendantes ?`, r`Si $X_1, \dots, X_n$ sont indépendantes de loi $\mathcal{B}(p)$, alors $X_1 + \dots + X_n \sim \mathcal{B}(n, p)$.`],
    ],
  },
];
