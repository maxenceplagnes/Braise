// Base de cours de maths MPSI (1/2) : les notions du programme, rédigées une fois pour toutes,
// sous forme de cartes (question précise + réponse du cours en LaTeX). Epsilon relie chaque
// encadré du PDF du prof à la notion correspondante (voir src/lib/refCards.js) : la carte
// devient lisible même si le texte du PDF est abîmé ou si le poly a des blancs à compléter,
// et les notions du programme absentes des encadrés s'ajoutent au paquet du chapitre.
//
// Note : [id, genre, clés, question, réponse]
//  - genre : 'd' définition, 't' théorème / proposition, '' l'un ou l'autre
//  - clés : groupes séparés par « + » (tous requis), variantes séparées par « | »,
//    cherchés dans le titre, les mots en gras, le texte de l'encadré et le titre du chapitre ;
//    « -mot » : l'encadré ne doit pas contenir ce mot.
const r = String.raw;

export const REF_MATHS_1 = [
  // ------------------------------------------------------------------ logique
  {
    id: 'logique', name: 'Logique', kw: ['logique', 'proposition', 'predicat', 'raisonnement', 'elements d algebre'],
    notes: [
      ['proposition', 'd', 'proposition+vraie|faux|fausse+-predicat+-disjonction|conjonction', r`Qu'est-ce qu'une proposition (assertion) ?`, r`Un énoncé mathématique qui est soit vrai, soit faux (et pas les deux).`],
      ['equivalentes', 'd', 'equivalentes+proposition', r`Quand dit-on que deux propositions $P$ et $Q$ sont équivalentes ?`, r`Lorsqu'elles ont la même valeur de vérité (toutes deux vraies ou toutes deux fausses), pour toutes les valeurs possibles de leurs variables ; on note $P \iff Q$.`],
      ['predicat', 'd', 'predicat', r`Qu'est-ce qu'un prédicat sur un ensemble $E$ ?`, r`Un énoncé $P(x)$ dépendant d'une variable $x \in E$, qui devient une proposition (vraie ou fausse) dès qu'on remplace $x$ par un élément de $E$.`],
      ['negation', 'd', 'negation+non|¬', r`Définis la négation $\neg P$ d'une proposition $P$.`, r`$\neg P$ (« non $P$ ») est vraie si $P$ est fausse, et fausse si $P$ est vraie. On a $\neg(\neg P) \iff P$.`],
      ['disj-conj', 'd', 'disjonction|conjonction', r`Définis la disjonction « $P$ ou $Q$ » et la conjonction « $P$ et $Q$ ».`, r`« $P$ ou $Q$ » est vraie si au moins l'une des deux est vraie (ou inclusif). « $P$ et $Q$ » est vraie si les deux sont vraies.`],
      ['morgan-log', 't', '!morgan|!tiers exclu|¬(p ou q)|non(p ou q)', r`Donne la négation de « $P$ et $Q$ » et de « $P$ ou $Q$ » (lois de De Morgan).`, r`$\neg(P \text{ et } Q) \iff (\neg P) \text{ ou } (\neg Q)$ et $\neg(P \text{ ou } Q) \iff (\neg P) \text{ et } (\neg Q)$.`],
      ['distrib-log', 't', 'distributivite+ou+et', r`Énonce la distributivité de « et » sur « ou » et de « ou » sur « et ».`, r`$P \text{ et } (Q \text{ ou } R) \iff (P \text{ et } Q) \text{ ou } (P \text{ et } R)$ ; $P \text{ ou } (Q \text{ et } R) \iff (P \text{ ou } Q) \text{ et } (P \text{ ou } R)$.`],
      ['implication', 'd', 'implication', r`Définis l'implication $P \Rightarrow Q$. Donne sa table de vérité.`, r`$P \Rightarrow Q$ est la proposition $(\neg P) \text{ ou } Q$ : elle n'est fausse que si $P$ est vraie et $Q$ fausse (VV : V, VF : F, FV : V, FF : V). En particulier, une implication dont l'hypothèse est fausse est vraie.`],
      ['double-implication', 't', 'double implication|equivalence+implique|⇒|=⇒', r`Relie l'équivalence $P \iff Q$ aux implications.`, r`$(P \iff Q) \iff \big((P \Rightarrow Q) \text{ et } (Q \Rightarrow P)\big)$ : on démontre une équivalence par double implication.`],
      ['modus-ponens', 't', '!modus ponens', r`Que dit le modus ponens ?`, r`Si $P$ est vraie et si $P \Rightarrow Q$ est vraie, alors $Q$ est vraie.`],
      ['negation-implication', 't', 'negation+implication', r`Quelle est la négation de $P \Rightarrow Q$ ?`, r`$\neg(P \Rightarrow Q) \iff \big(P \text{ et } \neg Q\big)$. (Ce n'est pas une implication !)`],
      ['contraposee', '', '!contraposee|!contraposition', r`Qu'est-ce que la contraposée de $P \Rightarrow Q$ ? Est-elle équivalente à l'implication ?`, r`C'est $\neg Q \Rightarrow \neg P$ ; elle est équivalente à $P \Rightarrow Q$ (raisonnement par contraposition). À ne pas confondre avec la réciproque $Q \Rightarrow P$.`],
      ['quantificateurs', 't', 'quantificateur|negation+pour tout|∀+il existe|∃', r`Donne la négation de $\forall x \in E,\ P(x)$ et de $\exists x \in E,\ P(x)$.`, r`$\neg(\forall x \in E,\ P(x)) \iff \exists x \in E,\ \neg P(x)$ et $\neg(\exists x \in E,\ P(x)) \iff \forall x \in E,\ \neg P(x)$. On échange $\forall$ et $\exists$ et on nie la propriété.`],
      ['analyse-synthese', '', 'analyse+synthese', r`En quoi consiste un raisonnement par analyse-synthèse ?`, r`Analyse : on suppose qu'une solution existe et on en déduit des conditions nécessaires (souvent sa forme exacte, d'où l'unicité). Synthèse : on vérifie que les candidats obtenus sont bien solutions (existence).`],
      ['recurrence', 't', 'recurrence', r`Énonce le principe de récurrence (simple).`, r`Si $P(n_0)$ est vraie et si pour tout $n \geq n_0$, $P(n) \Rightarrow P(n+1)$, alors $P(n)$ est vraie pour tout $n \geq n_0$. Variantes : récurrence double, récurrence forte ($P(n_0), \dots, P(n)$ vraies $\Rightarrow P(n+1)$).`],
      ['absurde', '', 'absurde', r`En quoi consiste un raisonnement par l'absurde ?`, r`Pour montrer $P$, on suppose $\neg P$ et on aboutit à une contradiction ; donc $P$ est vraie.`],
    ],
  },
  // ------------------------------------------------------------------ ensembles
  {
    id: 'ensembles', name: 'Ensembles', kw: ['ensemble', 'ensembles', 'ensembles & applications', 'ensembles et applications'],
    notes: [
      ['inclusion', 'd', 'inclus|partie de+-majoree+-borne', r`Quand dit-on que $A$ est inclus dans $B$ ? Qu'est-ce que $\mathcal{P}(E)$ ?`, r`$A \subset B \iff \forall x \in A,\ x \in B$ : $A$ est une partie de $B$. $\mathcal{P}(E)$ est l'ensemble des parties de $E$ : $A \in \mathcal{P}(E) \iff A \subset E$.`],
      ['double-inclusion', 't', '!double inclusion', r`Comment montre-t-on que deux ensembles sont égaux ?`, r`Par double inclusion : $A = B \iff (A \subset B \text{ et } B \subset A)$.`],
      ['operations-ens', 'd', 'intersection+reunion+difference', r`Définis $A \cap B$, $A \cup B$ et $A \setminus B$.`, r`$A \cap B = \{x : x \in A \text{ et } x \in B\}$ ; $A \cup B = \{x : x \in A \text{ ou } x \in B\}$ ; $A \setminus B = \{x \in A : x \notin B\}$.`],
      ['complementaire', 'd', 'complementaire', r`Définis le complémentaire d'une partie $A$ de $E$ et donne les lois de De Morgan.`, r`$\overline{A} = E \setminus A = \{x \in E : x \notin A\}$. De Morgan : $\overline{A \cup B} = \overline{A} \cap \overline{B}$ et $\overline{A \cap B} = \overline{A} \cup \overline{B}$ ; $\overline{\overline{A}} = A$.`],
      ['morgan-ens', 't', 'morgan|distributivite+∩|∪', r`Énonce les lois de De Morgan et la distributivité pour les ensembles.`, r`$E \setminus (A \cap B) = (E \setminus A) \cup (E \setminus B)$, $E \setminus (A \cup B) = (E \setminus A) \cap (E \setminus B)$. $A \cap (B \cup C) = (A \cap B) \cup (A \cap C)$ et $A \cup (B \cap C) = (A \cup B) \cap (A \cup C)$.`],
      ['produit-cartesien', 'd', 'produit cartesien', r`Définis le produit cartésien $E \times F$.`, r`$E \times F = \{(x, y) : x \in E,\ y \in F\}$, ensemble des couples ; $(x, y) = (x', y') \iff x = x' \text{ et } y = y'$.`],
      ['famille', 'd', 'famille+indexee', r`Qu'est-ce qu'une famille d'éléments de $E$ indexée par $I$ ?`, r`Une application $i \mapsto x_i$ de $I$ dans $E$, notée $(x_i)_{i \in I}$ ; l'ensemble de ces familles est $E^I$.`],
      ['reunion-famille', 'd', 'reunion de la famille|intersection de la famille', r`Définis la réunion et l'intersection d'une famille $(A_i)_{i \in I}$ de parties de $E$.`, r`$\bigcup_{i \in I} A_i = \{x \in E : \exists i \in I,\ x \in A_i\}$ et $\bigcap_{i \in I} A_i = \{x \in E : \forall i \in I,\ x \in A_i\}$.`],
      ['partition', 'd', 'partition', r`Qu'est-ce qu'une partition d'un ensemble $E$ ?`, r`Une famille $(A_i)_{i \in I}$ de parties de $E$ non vides, deux à deux disjointes ($A_i \cap A_j = \emptyset$ si $i \neq j$), dont la réunion est $E$.`],
    ],
  },
  // ------------------------------------------------------------------ applications
  {
    id: 'applications', name: 'Applications', kw: ['application', 'applications', 'injection', 'surjection', 'bijection', 'ensembles & applications'],
    notes: [
      ['application', 'd', 'application|graphe|associe a chaque+-injective+-surjective+-bijective+-composee+-reciproque', r`Qu'est-ce qu'une application de $E$ dans $F$ ?`, r`Un procédé qui associe à chaque élément $x$ de $E$ un unique élément $f(x)$ de $F$ (formellement, un graphe $\Gamma \subset E \times F$ tel que $\forall x \in E,\ \exists!\, y \in F,\ (x,y) \in \Gamma$). On note $F^E$ l'ensemble des applications de $E$ dans $F$.`],
      ['image-reciproque', 'd', 'image reciproque', r`Définis l'image réciproque $f^{-1}(B)$ d'une partie $B \subset F$ par $f : E \to F$.`, r`$f^{-1}(B) = \{x \in E : f(x) \in B\}$. (Elle existe même si $f$ n'est pas bijective.)`],
      ['image-directe', 'd', 'image directe', r`Définis l'image directe $f(A)$ d'une partie $A \subset E$ par $f : E \to F$.`, r`$f(A) = \{f(x) : x \in A\} = \{y \in F : \exists x \in A,\ y = f(x)\}$.`],
      ['restriction', 'd', 'restriction|prolongement', r`Définis la restriction et un prolongement d'une application.`, r`Si $f : E \to F$ et $A \subset E$, la restriction $f_{|A} : A \to F$, $x \mapsto f(x)$. Un prolongement de $f$ à $E' \supset E$ est une application $g : E' \to F$ telle que $g_{|E} = f$.`],
      ['composee', 'd', 'composee+-injective+-surjective', r`Définis la composée $g \circ f$. Est-elle associative ? commutative ?`, r`Pour $f : E \to F$ et $g : F \to G$, $g \circ f : E \to G$, $x \mapsto g(f(x))$. La composition est associative ($h \circ (g \circ f) = (h \circ g) \circ f$) mais pas commutative en général.`],
      ['injective', 'd', 'injective|injection+-surjective+-bijective', r`Quand dit-on que $f : E \to F$ est injective ?`, r`Lorsque $\forall (x, x') \in E^2,\ f(x) = f(x') \Rightarrow x = x'$ : tout élément de $F$ a au plus un antécédent.`],
      ['surjective', 'd', 'surjective|surjection+-injective+-bijective', r`Quand dit-on que $f : E \to F$ est surjective ?`, r`Lorsque $\forall y \in F,\ \exists x \in E,\ y = f(x)$ : tout élément de $F$ a au moins un antécédent, i.e. $f(E) = F$.`],
      ['bijective', 'd', 'bijective|bijection+-reciproque', r`Quand dit-on que $f : E \to F$ est bijective ?`, r`Lorsque tout élément de $F$ a exactement un antécédent : $\forall y \in F,\ \exists!\, x \in E,\ y = f(x)$, i.e. $f$ est injective et surjective.`],
      ['compo-injective', 't', 'injective|injections+compos|∘+-surjective', r`Que dire de la composée de deux injections ? Et si $g \circ f$ est injective ?`, r`Une composée d'injections est injective. Si $g \circ f$ est injective, alors $f$ est injective.`],
      ['compo-surjective', 't', 'surjective|surjections+compos|∘+-injective', r`Que dire de la composée de deux surjections ? Et si $g \circ f$ est surjective ?`, r`Une composée de surjections est surjective. Si $g \circ f$ est surjective, alors $g$ est surjective.`],
      ['reciproque', 't', 'reciproque+bijective|bijection', r`Caractérise les bijections à l'aide d'une application réciproque.`, r`$f : E \to F$ est bijective si et seulement s'il existe $g : F \to E$ telle que $g \circ f = \mathrm{id}_E$ et $f \circ g = \mathrm{id}_F$ ; $g$ est alors unique : c'est $f^{-1}$, et $f^{-1}$ est bijective de réciproque $f$.`],
      ['reciproque-composee', 't', 'bijective|bijections+compos|∘+reciproque|−1|-1+-id|identite', r`Réciproque d'une composée de bijections ?`, r`Si $f : E \to F$ et $g : F \to G$ sont bijectives, $g \circ f$ est bijective et $(g \circ f)^{-1} = f^{-1} \circ g^{-1}$.`],
    ],
  },
  // ------------------------------------------------------------------ relations
  {
    id: 'relations', name: 'Relations binaires', kw: ['relation', 'relations', 'equivalence', 'relation d ordre'],
    notes: [
      ['relation-binaire', 'd', 'relation binaire', r`Qu'est-ce qu'une relation binaire sur un ensemble $E$ ?`, r`Une partie $\Gamma$ de $E \times E$ ; on note $x \mathcal{R} y$ lorsque $(x, y) \in \Gamma$.`],
      ['proprietes-relation', 'd', 'reflexive+symetrique|antisymetrique+transitive', r`Définis une relation réflexive, symétrique, antisymétrique, transitive.`, r`Réflexive : $\forall x,\ x \mathcal{R} x$. Symétrique : $x \mathcal{R} y \Rightarrow y \mathcal{R} x$. Antisymétrique : $(x \mathcal{R} y \text{ et } y \mathcal{R} x) \Rightarrow x = y$. Transitive : $(x \mathcal{R} y \text{ et } y \mathcal{R} z) \Rightarrow x \mathcal{R} z$.`],
      ['relation-equivalence', 'd', 'relation d equivalence+-classe', r`Qu'est-ce qu'une relation d'équivalence ? Donne un exemple.`, r`Une relation réflexive, symétrique et transitive. Exemples : l'égalité, la congruence modulo $n$ sur $\mathbb{Z}$ ou modulo $2\pi$ sur $\mathbb{R}$.`],
      ['classe-equivalence', 'd', 'classe d equivalence', r`Définis la classe d'équivalence d'un élément. Que forment les classes ?`, r`$\overline{x} = \{y \in E : x \mathcal{R} y\}$ ; tout élément d'une classe en est un représentant. Les classes d'équivalence forment une partition de $E$ ; l'ensemble des classes est l'ensemble quotient $E/\mathcal{R}$.`],
      ['relation-ordre', 'd', 'relation d ordre', r`Qu'est-ce qu'une relation d'ordre ? un ordre total ?`, r`Une relation réflexive, antisymétrique et transitive. L'ordre est total si deux éléments sont toujours comparables ($x \preceq y$ ou $y \preceq x$), partiel sinon (ex. l'inclusion sur $\mathcal{P}(E)$, la divisibilité sur $\mathbb{N}$).`],
      ['application-monotone', 'd', 'croissante+ensemble ordonne|ordonnes|ordre+application', r`Quand dit-on qu'une application entre ensembles ordonnés est croissante ?`, r`$f : (E, \preceq) \to (F, \leq)$ est croissante si $x \preceq y \Rightarrow f(x) \leq f(y)$ ; décroissante si $x \preceq y \Rightarrow f(x) \geq f(y)$ ; strictement croissante si $x \prec y \Rightarrow f(x) < f(y)$.`],
    ],
  },
  // ------------------------------------------------------------------ sommes
  {
    id: 'sommes', name: 'Sommes et produits', kw: ['somme', 'sommes', 'binome', 'elements d algebre', 'calculs algebriques'],
    notes: [
      ['somme-finie', 'd', 'fini+∑|somme|famille', r`Que désigne $\sum_{i \in I} z_i$ pour une famille finie ? Et si $I = \emptyset$ ?`, r`La somme de tous les $z_i$, $i \in I$ ($I$ fini), indépendante de l'ordre. Par convention, une somme indexée par l'ensemble vide vaut $0$ (et un produit vide vaut $1$).`],
      ['linearite-somme', 't', 'λ|lineaire|linearite+∑|somme+-disjoint', r`Quelles sont les propriétés de linéarité du symbole $\sum$ ?`, r`$\sum_{i \in I} \lambda z_i = \lambda \sum_{i \in I} z_i$ et $\sum_{i \in I} (z_i + w_i) = \sum_{i \in I} z_i + \sum_{i \in I} w_i$. (Pas de règle pour un produit : $\sum z_i w_i \neq (\sum z_i)(\sum w_i)$ en général.)`],
      ['chasles-somme', 't', 'disjoint+∑|somme|reunion', r`Énonce la relation de Chasles pour les sommes.`, r`Si $I = J \cup K$ avec $J \cap K = \emptyset$ : $\sum_{i \in I} z_i = \sum_{i \in J} z_i + \sum_{i \in K} z_i$. Ex. $\sum_{k=0}^{n} = \sum_{k=0}^{p} + \sum_{k=p+1}^{n}$.`],
      ['changement-indice', 't', '!changement d indice|!changement d indices', r`Comment effectue-t-on un changement d'indice dans une somme ? Exemples.`, r`Si $\sigma : J \to I$ est bijective, $\sum_{i \in I} z_i = \sum_{j \in J} z_{\sigma(j)}$. Ex. $\sum_{k=1}^{n} u_k = \sum_{j=0}^{n-1} u_{j+1}$ ($k = j+1$) et $\sum_{k=0}^{n} u_k = \sum_{k=0}^{n} u_{n-k}$.`],
      ['telescopage', 't', '!telescop|!cascade', r`Que vaut $\sum_{k=p}^{n} (u_{k+1} - u_k)$ (télescopage) ?`, r`$\sum_{k=p}^{n} (u_{k+1} - u_k) = u_{n+1} - u_p$. Ex. $\sum_{k=1}^{n} \frac{1}{k(k+1)} = \sum_{k=1}^{n} \big(\frac1k - \frac1{k+1}\big) = 1 - \frac{1}{n+1}$.`],
      ['coef-binomial', 'd', 'coefficient binomial|coefficients binomiaux|factorielle', r`Définis le coefficient binomial $\binom{n}{k}$ et donne ses premières propriétés.`, r`Pour $0 \leq k \leq n$, $\binom{n}{k} = \dfrac{n!}{k!\,(n-k)!}$ (et $0$ si $k > n$). $\binom{n}{k} = \binom{n}{n-k}$, $\binom{n}{0} = 1$, $\binom{n}{1} = n$, et $k\binom{n}{k} = n\binom{n-1}{k-1}$.`],
      ['pascal', 't', '!pascal', r`Énonce la formule de Pascal.`, r`Pour $1 \leq k \leq n$ : $\binom{n}{k} + \binom{n}{k+1} = \binom{n+1}{k+1}$ (avec $0 \leq k \leq n-1$), soit $\binom{n-1}{k-1} + \binom{n-1}{k} = \binom{n}{k}$.`],
      ['binome', 't', '!binome+∑|newton|a + b|(a+b)', r`Énonce la formule du binôme de Newton. Que vaut $\sum_{k=0}^{n} \binom{n}{k}$ ?`, r`Pour $a, b \in \mathbb{C}$ et $n \in \mathbb{N}$ : $(a+b)^n = \sum_{k=0}^{n} \binom{n}{k} a^k b^{n-k}$. Avec $a = b = 1$ : $\sum_{k=0}^{n} \binom{n}{k} = 2^n$ ; avec $a = -1, b = 1$ ($n \geq 1$) : $\sum_{k=0}^{n} (-1)^k \binom{n}{k} = 0$.`],
      ['somme-entiers', 't', 'n(n+1)|!sommes remarquables|!somme des entiers', r`Donne $\sum_{k=1}^{n} k$, $\sum_{k=1}^{n} k^2$ et $\sum_{k=1}^{n} k^3$.`, r`$\sum_{k=1}^{n} k = \dfrac{n(n+1)}{2}$, $\sum_{k=1}^{n} k^2 = \dfrac{n(n+1)(2n+1)}{6}$, $\sum_{k=1}^{n} k^3 = \Big(\dfrac{n(n+1)}{2}\Big)^2$.`],
      ['somme-geometrique', 't', 'geometrique+∑|somme|1 − q|1 - q|q 6= 1|q ≠ 1', r`Que vaut la somme géométrique $\sum_{k=0}^{n} q^k$ ?`, r`Si $q \neq 1$ : $\sum_{k=0}^{n} q^k = \dfrac{1 - q^{n+1}}{1 - q}$ ; si $q = 1$ : $n + 1$. Plus généralement $\sum_{k=p}^{n} q^k = q^p \dfrac{1 - q^{n-p+1}}{1-q}$ (premier terme $\times \frac{1 - \text{raison}^{\text{nb de termes}}}{1 - \text{raison}}$).`],
      ['an-bn', 't', 'a n − b n|a^n − b^n|an − bn|factorisation de a|bernoulli', r`Factorise $a^n - b^n$.`, r`$a^n - b^n = (a - b) \sum_{k=0}^{n-1} a^k b^{n-1-k} = (a-b)(a^{n-1} + a^{n-2}b + \dots + b^{n-1})$, pour $n \geq 1$.`],
      ['sommes-doubles', 't', 'somme double|sommes doubles|interversion|fubini|1 ⩽ i ⩽ j|i ⩽ j ⩽ n', r`Comment intervertir une somme double triangulaire ?`, r`$\sum_{1 \leq i \leq j \leq n} a_{i,j} = \sum_{i=1}^{n} \sum_{j=i}^{n} a_{i,j} = \sum_{j=1}^{n} \sum_{i=1}^{j} a_{i,j}$. Pour un rectangle : $\sum_{i=1}^{n}\sum_{j=1}^{p} a_i b_j = \big(\sum_i a_i\big)\big(\sum_j b_j\big)$.`],
      ['produit-fini', '', '∏|produit+factorielle|fini', r`Rappelle les règles de calcul sur les produits $\prod$.`, r`$\prod_{i \in I} (z_i w_i) = \prod z_i \prod w_i$, $\prod_{i \in I} \lambda z_i = \lambda^{|I|} \prod z_i$, télescopage $\prod_{k=p}^{n} \frac{u_{k+1}}{u_k} = \frac{u_{n+1}}{u_p}$, et $n! = \prod_{k=1}^{n} k$.`],
    ],
  },
  // ------------------------------------------------------------------ systèmes linéaires
  {
    id: 'systemes', name: 'Systèmes linéaires', kw: ['systeme', 'systemes lineaires', 'pivot', 'elements d algebre'],
    notes: [
      ['systeme-lineaire', 'd', 'systeme+lineaire|equations+-differentielle', r`Qu'est-ce qu'un système linéaire de $n$ équations à $p$ inconnues ? Quand est-il compatible ?`, r`Un système $\sum_{j=1}^{p} a_{i,j} x_j = b_i$ ($1 \leq i \leq n$) ; il est homogène si tous les $b_i$ sont nuls. Il est compatible s'il admet au moins une solution ; l'ensemble des solutions est vide, ou réduit à un point, ou infini.`],
      ['operations-elementaires', 'd', 'transvection|dilatation+echange', r`Quelles sont les trois opérations élémentaires sur les lignes d'un système ?`, r`Échange $L_i \leftrightarrow L_j$ ; dilatation $L_i \leftarrow \lambda L_i$ avec $\lambda \neq 0$ ; transvection $L_i \leftarrow L_i + \lambda L_j$ ($j \neq i$).`],
      ['systemes-equivalents', 't', 'operations elementaires|operation elementaire+equivalent|meme ensemble|memes solutions', r`Pourquoi la méthode du pivot de Gauss donne-t-elle les bonnes solutions ?`, r`Une opération élémentaire transforme un système en un système équivalent (mêmes solutions), car chacune est inversible. On se ramène ainsi à un système échelonné, qu'on résout en remontant.`],
    ],
  },
  // ------------------------------------------------------------------ réels et inégalités
  {
    id: 'reels', name: 'Nombres réels, inégalités', kw: ['inegalite', 'inegalites', 'valeur absolue', 'partie entiere', 'nombres reels'],
    notes: [
      ['regles-inegalites', 't', 'regles de calcul+⩽|≤|inegalite', r`Peut-on multiplier ou diviser des inégalités ? À quelles conditions ?`, r`On peut ajouter des inégalités de même sens. On peut multiplier membre à membre des inégalités de même sens entre réels positifs : $0 \leq a \leq b$ et $0 \leq c \leq d \Rightarrow ac \leq bd$. Multiplier par un réel négatif change le sens. Passer à l'inverse change le sens entre réels de même signe : $0 < a \leq b \Rightarrow \frac1b \leq \frac1a$. On ne soustrait ni ne divise des inégalités !`],
      ['intervalle', 'd', 'intervalle+-dense', r`Qu'est-ce qu'un intervalle de $\mathbb{R}$ ?`, r`Une partie $I$ de $\mathbb{R}$ telle que $\forall (x, y) \in I^2,\ \forall z \in \mathbb{R},\ x \leq z \leq y \Rightarrow z \in I$ (« sans trou »). Ce sont les $[a,b]$, $]a,b[$, $[a,b[$, $]a,+\infty[$… ; un segment est un intervalle fermé borné $[a,b]$.`],
      ['partie-positive', 'd', 'partie positive|partie negative', r`Définis les parties positive et négative d'un réel $x$.`, r`$x^+ = \max(x, 0)$ et $x^- = \max(-x, 0)$ ; ce sont des réels positifs, $x = x^+ - x^-$ et $|x| = x^+ + x^-$.`],
      ['valeur-absolue', 'd', 'valeur absolue+-triangulaire', r`Définis la valeur absolue et donne ses propriétés de base.`, r`$|x| = \max(x, -x)$ ($= x$ si $x \geq 0$, $-x$ sinon). $|xy| = |x||y|$, $|x| = 0 \iff x = 0$, $\sqrt{x^2} = |x|$, et pour $a \geq 0$ : $|x| \leq a \iff -a \leq x \leq a$ ; $|x - a| \leq r \iff x \in [a - r, a + r]$.`],
      ['inegalite-triangulaire', 't', 'triangulaire+-module|complexe', r`Énonce l'inégalité triangulaire (et sa forme renversée) pour les réels.`, r`$\forall (x, y) \in \mathbb{R}^2$ : $\big||x| - |y|\big| \leq |x + y| \leq |x| + |y|$, avec égalité à droite si et seulement si $x$ et $y$ sont de même signe.`],
      ['droite-achevee', 'd', 'droite achevee|droite numerique achevee', r`Qu'est-ce que la droite numérique achevée $\overline{\mathbb{R}}$ ?`, r`$\overline{\mathbb{R}} = \mathbb{R} \cup \{-\infty, +\infty\}$, muni de l'ordre prolongeant celui de $\mathbb{R}$ avec $-\infty < x < +\infty$ pour tout réel $x$.`],
      ['partie-majoree', 'd', 'majoree+minoree|bornee+partie|ensemble+-suite+-fonction+-plus grand element', r`Quand dit-on qu'une partie $A$ de $\mathbb{R}$ est majorée ? minorée ? bornée ?`, r`Majorée : $\exists M \in \mathbb{R},\ \forall a \in A,\ a \leq M$ ($M$ est un majorant). Minorée : $\exists m,\ \forall a \in A,\ m \leq a$. Bornée : majorée et minorée, ce qui équivaut à $\exists K \geq 0,\ \forall a \in A,\ |a| \leq K$.`],
      ['plus-grand-element', 'd', '!plus grand element|!plus petit element|maximum', r`Définis le plus grand élément d'une partie $A$ de $\mathbb{R}$. Existe-t-il toujours ?`, r`C'est un majorant de $A$ qui appartient à $A$ : $M = \max A \iff (M \in A \text{ et } \forall a \in A,\ a \leq M)$. S'il existe, il est unique. Il n'existe pas toujours : $[0, 1[$ n'a pas de plus grand élément.`],
      ['partie-entiere', 'd', 'partie entiere+-caracterisation+-archimed', r`Définis la partie entière d'un réel $x$.`, r`$\lfloor x \rfloor$ est l'unique entier $n \in \mathbb{Z}$ tel que $n \leq x < n + 1$ : c'est le plus grand entier inférieur ou égal à $x$. Ex. $\lfloor 2{,}7 \rfloor = 2$, $\lfloor -2{,}7 \rfloor = -3$.`],
      ['caracterisation-partie-entiere', 't', 'partie entiere+caracterisation|x − 1|x - 1', r`Donne les encadrements caractéristiques de la partie entière.`, r`Pour $n \in \mathbb{Z}$ : $n = \lfloor x \rfloor \iff n \leq x < n + 1 \iff x - 1 < n \leq x$. Ainsi $\lfloor x \rfloor \leq x < \lfloor x \rfloor + 1$ et $x - 1 < \lfloor x \rfloor \leq x$ ; pour $k \in \mathbb{Z}$, $\lfloor x + k \rfloor = \lfloor x \rfloor + k$.`],
      ['archimedien', 't', 'archimedien|archimedienne', r`Énonce la propriété d'Archimède.`, r`$\mathbb{R}$ est archimédien : pour tout $x \in \mathbb{R}$ et tout $\varepsilon > 0$, il existe $n \in \mathbb{N}$ tel que $n\varepsilon > x$. (En particulier, pour tout réel $x$ il existe un entier $n > x$.)`],
      ['inegalites-classiques', 't', '2ab|a2 + b2|a 2 + b 2|moyenne', r`Donne l'inégalité $2ab \leq a^2 + b^2$ et une conséquence.`, r`$a^2 + b^2 - 2ab = (a - b)^2 \geq 0$. Conséquence : pour $a, b \geq 0$, $\sqrt{ab} \leq \frac{a + b}{2}$ (moyenne géométrique $\leq$ moyenne arithmétique).`],
    ],
  },
  // ------------------------------------------------------------------ trigonométrie
  {
    id: 'trigo', name: 'Trigonométrie', kw: ['trigonometrie', 'fonctions circulaires', 'cosinus', 'sinus'],
    notes: [
      ['pythagore-trigo', 't', 'pythagore|cos 2 + sin 2|cos2 + sin2|cos2(x) + sin2', r`Quelle relation lie $\cos x$ et $\sin x$ ? Et $\tan$ ?`, r`$\cos^2 x + \sin^2 x = 1$. Pour $x \not\equiv \frac{\pi}{2}\ [\pi]$ : $1 + \tan^2 x = \dfrac{1}{\cos^2 x}$.`],
      ['addition', 't', 'formules d addition|addition', r`Donne les formules d'addition pour $\cos$, $\sin$ et $\tan$.`, r`$\cos(a + b) = \cos a \cos b - \sin a \sin b$ ; $\cos(a - b) = \cos a \cos b + \sin a \sin b$ ; $\sin(a + b) = \sin a \cos b + \cos a \sin b$ ; $\sin(a - b) = \sin a \cos b - \cos a \sin b$ ; $\tan(a + b) = \dfrac{\tan a + \tan b}{1 - \tan a \tan b}$.`],
      ['duplication', 't', 'duplication', r`Donne les formules de duplication.`, r`$\cos(2a) = \cos^2 a - \sin^2 a = 2\cos^2 a - 1 = 1 - 2\sin^2 a$ ; $\sin(2a) = 2 \sin a \cos a$ ; $\tan(2a) = \dfrac{2\tan a}{1 - \tan^2 a}$.`],
      ['angle-moitie', 't', 'angle moitie|tan (x/2)|t = tan', r`Exprime $\cos^2 a$, $\sin^2 a$ à l'aide de $\cos 2a$, et $\cos x$, $\sin x$ à l'aide de $t = \tan\frac{x}{2}$.`, r`$\cos^2 a = \dfrac{1 + \cos 2a}{2}$, $\sin^2 a = \dfrac{1 - \cos 2a}{2}$. Avec $t = \tan\frac{x}{2}$ : $\cos x = \dfrac{1 - t^2}{1 + t^2}$, $\sin x = \dfrac{2t}{1 + t^2}$, $\tan x = \dfrac{2t}{1 - t^2}$.`],
      ['symetries', 't', 'symetries+cos|sin|π − x|π + x', r`Exprime $\cos(\pi - x)$, $\sin(\pi - x)$, $\cos(\pi + x)$, $\cos(\frac{\pi}{2} - x)$, $\sin(\frac{\pi}{2} - x)$.`, r`$\cos(-x) = \cos x$, $\sin(-x) = -\sin x$ ; $\cos(\pi - x) = -\cos x$, $\sin(\pi - x) = \sin x$ ; $\cos(\pi + x) = -\cos x$, $\sin(\pi + x) = -\sin x$ ; $\cos(\frac{\pi}{2} - x) = \sin x$, $\sin(\frac{\pi}{2} - x) = \cos x$, $\cos(\frac{\pi}{2} + x) = -\sin x$, $\sin(\frac{\pi}{2} + x) = \cos x$.`],
      ['equations-trigo', 't', '!resolution d equations|cos(x) = cos(y)|cos x = cos y|equations+-derivable', r`Résous $\cos x = \cos a$, $\sin x = \sin a$ et $\tan x = \tan a$.`, r`$\cos x = \cos a \iff x \equiv a\ [2\pi]$ ou $x \equiv -a\ [2\pi]$. $\sin x = \sin a \iff x \equiv a\ [2\pi]$ ou $x \equiv \pi - a\ [2\pi]$. $\tan x = \tan a \iff x \equiv a\ [\pi]$ (pour $x, a \not\equiv \frac{\pi}{2}\ [\pi]$).`],
      ['factorisation-trigo', 't', 'factorisation+cos p|cos(p)|p + q', r`Factorise $\cos p + \cos q$, $\cos p - \cos q$, $\sin p + \sin q$, $\sin p - \sin q$.`, r`$\cos p + \cos q = 2\cos\frac{p+q}{2}\cos\frac{p-q}{2}$ ; $\cos p - \cos q = -2\sin\frac{p+q}{2}\sin\frac{p-q}{2}$ ; $\sin p + \sin q = 2\sin\frac{p+q}{2}\cos\frac{p-q}{2}$ ; $\sin p - \sin q = 2\cos\frac{p+q}{2}\sin\frac{p-q}{2}$.`],
      ['linearisation-trigo', 't', 'linearisation+-moivre+-euler', r`Linéarise $\cos a \cos b$, $\sin a \sin b$ et $\sin a \cos b$.`, r`$\cos a \cos b = \frac12\big[\cos(a+b) + \cos(a-b)\big]$ ; $\sin a \sin b = \frac12\big[\cos(a-b) - \cos(a+b)\big]$ ; $\sin a \cos b = \frac12\big[\sin(a+b) + \sin(a-b)\big]$.`],
      ['tangente', 'd', 'tangente+-hyperbolique|arc', r`Définis la fonction tangente : domaine, parité, période, dérivée.`, r`$\tan x = \dfrac{\sin x}{\cos x}$ sur $\mathbb{R} \setminus \{\frac{\pi}{2} + k\pi,\ k \in \mathbb{Z}\}$ ; impaire, $\pi$-périodique, $\tan' = 1 + \tan^2 = \dfrac{1}{\cos^2}$ ; strictement croissante sur $]-\frac{\pi}{2}, \frac{\pi}{2}[$, de limites $\mp\infty$.`],
      ['cotangente', '', 'cotangente', r`Définis la cotangente et sa dérivée.`, r`$\cot x = \dfrac{\cos x}{\sin x}$ sur $\mathbb{R} \setminus \pi\mathbb{Z}$ ; $\pi$-périodique, impaire, $\cot' = -1 - \cot^2 = -\dfrac{1}{\sin^2}$ ; $\cot x = \tan(\frac{\pi}{2} - x)$.`],
      ['derivees-circulaires', 't', 'derivable+cos|sin+-arc|hyperbolique', r`Donne les dérivées de $\cos$ et $\sin$ et leurs propriétés (parité, période).`, r`$\cos$ et $\sin$ sont $2\pi$-périodiques, dérivables sur $\mathbb{R}$, $\cos' = -\sin$, $\sin' = \cos$ ; $\cos$ est paire, $\sin$ impaire.`],
      ['sinx-x', 't', 'sin x ⩽ x|sin(x) ⩽ x|sin x / x|sin(x)/x', r`Donne une inégalité classique sur $\sin$ et la limite de $\frac{\sin x}{x}$ en $0$.`, r`$\forall x \in \mathbb{R},\ |\sin x| \leq |x|$ (et $\sin x \leq x$ pour $x \geq 0$). $\dfrac{\sin x}{x} \xrightarrow[x \to 0]{} 1$ (taux d'accroissement de $\sin$ en $0$) et $\dfrac{1 - \cos x}{x^2} \xrightarrow[x \to 0]{} \dfrac12$.`],
    ],
  },
  // ------------------------------------------------------------------ structures
  {
    id: 'structures', name: 'Structures algébriques', kw: ['loi de composition', 'groupe', 'groupes', 'anneau', 'corps', 'structures'],
    notes: [
      ['lci', 'd', 'loi de composition interne+-associative+-commutative', r`Qu'est-ce qu'une loi de composition interne sur $E$ ?`, r`Une application $E \times E \to E$, $(x, y) \mapsto x \star y$ : on combine deux éléments de $E$ et on reste dans $E$.`],
      ['associative', 'd', 'associative+commutative', r`Quand une loi $\star$ est-elle associative ? commutative ?`, r`Associative : $\forall (x, y, z) \in E^3,\ (x \star y) \star z = x \star (y \star z)$. Commutative : $\forall (x, y) \in E^2,\ x \star y = y \star x$.`],
      ['distributive', 'd', 'distributive', r`Quand une loi $\times$ est-elle distributive sur une loi $+$ ?`, r`Lorsque $\forall (x, y, z),\ x \times (y + z) = x \times y + x \times z$ et $(y + z) \times x = y \times x + z \times x$.`],
      ['neutre', 'd', 'element neutre', r`Qu'est-ce qu'un élément neutre pour une loi $\star$ ? Est-il unique ?`, r`Un élément $e \in E$ tel que $\forall x \in E,\ x \star e = e \star x = x$. S'il existe, il est unique (si $e, e'$ sont neutres, $e = e \star e' = e'$).`],
      ['symetrique', 'd', 'symetrisable|symetrique de|inversible+neutre', r`Quand un élément $x$ est-il symétrisable (inversible) ? Symétrique de $x \star y$ ?`, r`Si la loi a un neutre $e$ : $x$ est symétrisable s'il existe $x'$ tel que $x \star x' = x' \star x = e$. Pour une loi associative, ce symétrique est unique, et $(x \star y)^{-1} = y^{-1} \star x^{-1}$.`],
      ['groupe', 'd', 'groupe+-sous-groupe+-morphisme', r`Définis un groupe.`, r`Un ensemble $G$ muni d'une loi interne $\star$ associative, possédant un élément neutre, et dans lequel tout élément est symétrisable. Il est abélien si la loi est de plus commutative. Ex. $(\mathbb{Z}, +)$, $(\mathbb{C}^*, \times)$, $(\mathbb{U}, \times)$.`],
      ['sous-groupe', '', 'sous-groupe+-morphisme', r`Qu'est-ce qu'un sous-groupe ? Comment le caractériser ?`, r`Une partie $H$ de $G$ qui est un groupe pour la loi induite. Caractérisation : $H \subset G$, $e \in H$ (ou $H \neq \emptyset$) et $\forall (x, y) \in H^2,\ x \star y^{-1} \in H$.`],
      ['morphisme-groupes', 'd', 'morphisme de groupes|isomorphisme de groupes', r`Définis un morphisme de groupes. Quelles propriétés a-t-il ?`, r`$f : (G, \star) \to (H, \top)$ tel que $\forall (x, y),\ f(x \star y) = f(x) \top f(y)$. Alors $f(e_G) = e_H$ et $f(x^{-1}) = f(x)^{-1}$. Isomorphisme : morphisme bijectif. Ex. $\exp : (\mathbb{R}, +) \to (\mathbb{R}_+^*, \times)$.`],
      ['anneau', 'd', 'anneau', r`Qu'est-ce qu'un anneau ?`, r`Un ensemble $A$ muni de deux lois $+$ et $\times$ : $(A, +)$ est un groupe abélien, $\times$ est associative, possède un neutre $1_A$ et est distributive sur $+$. Ex. $(\mathbb{Z}, +, \times)$, $(\mathbb{R}[X], +, \times)$.`],
      ['corps', 'd', 'corps+-morphisme+-complexes', r`Qu'est-ce qu'un corps ?`, r`Un anneau commutatif $(K, +, \times)$, avec $1_K \neq 0_K$, dans lequel tout élément non nul est inversible pour $\times$. Ex. $\mathbb{Q}$, $\mathbb{R}$, $\mathbb{C}$ ; $\mathbb{Z}$ n'est pas un corps.`],
      ['morphisme-corps', 'd', 'morphisme de corps|isomorphisme de corps', r`Définis un morphisme de corps.`, r`$f : K \to L$ tel que $f(x + y) = f(x) + f(y)$, $f(xy) = f(x) f(y)$ et $f(1_K) = 1_L$. Ex. la conjugaison $z \mapsto \overline{z}$ est un automorphisme du corps $\mathbb{C}$.`],
    ],
  },
];
