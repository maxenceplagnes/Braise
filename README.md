# Epsilon — tes exercices de prépa, un peu chaque jour

Epsilon est une application (mobile **et** ordinateur) pour travailler les feuilles de TD de prépa
en **répétition espacée** : tu importes les PDF de ton prof, l'appli découpe toute seule les
exercices, les indications et les corrections, puis te propose chaque jour quelques exercices et
te les représente au bon moment selon ta réussite.

- 100 % indépendante : aucune IA ni service externe nécessaire, tout tourne sur l'appareil
  (Gemini n'est utilisé que si l'élève le demande, pour un exercice sans corrigé).
- Fonctionne **hors-ligne** et s'installe comme une vraie appli (Android, iPhone, Windows, Mac, Linux).
- Connexion Google **facultative** pour retrouver sa progression sur tous ses appareils.

## Fonctionnalités (v1.9)

| | |
|---|---|
| **Import de PDF** | Cours, fiche de TD (exercices + indications) et corrigé, dans n'importe quel ordre. Le type, le chapitre (« Chapitre 3 » ou code « E1 », « O2 »…) et son titre sont détectés automatiquement. |
| **Découpage automatique** | Repère chaque « Exercice 3.17 » ou « Exercice 4 », sa difficulté (★ à ★★★★★ ou ●○○ à ●●●), son titre, sa section (« Les exercices incontournables », « Pour aller plus loin »…), son indication (même en 2 colonnes, même coupée entre deux colonnes ou deux pages) et sa correction. Les passages sont affichés comme des images du PDF : les formules et les schémas restent parfaits. |
| **Cartes de révision** 🃏 | Un paquet **par matière** (jamais mélangés). Les encadrés du cours (définitions, théorèmes, propositions, « À retenir », « On retiendra que »…) deviennent des cartes automatiquement, repérées grâce aux cadres dessinés dans le PDF. On peut aussi écrire ses cartes, avec formules LaTeX (`$…$`). Répétition espacée propre aux cartes : À revoir / Difficile / Bien / Facile. |
| **Séance du jour** | **Matière par matière** (maths, physique-chimie, SI…) : pour chacune, révisions dues d'abord, puis nouveaux exercices des chapitres « au programme ». Objectif quotidien réglable par matière ; ce n'est pas une limite : « Un de plus », « 3 de plus » et le bouton + pendant la séance ajoutent des exercices à volonté. Nombre de nouvelles cartes par jour réglable. |
| **Auto-évaluation** | Pas trouvé / Avec de l'aide / Réussi / Facile → l'exercice revient demain… ou dans 3 semaines. |
| **Flammes** | Série de jours consécutifs (un jour compte avec 1 exercice ou 5 cartes). La flamme change de couleur : vive (1 j), rose (1 semaine), améthyste (1 mois), saphir (100 j), dorée (1 an). |
| **Gels de série** ❄️ | Gagnés en réussissant un exercice de difficulté maximale (★★★★★ ou ●●●) et à chaque semaine complète, ou achetés à la boutique (200 HX), jusqu'à 5 en réserve. Utilisés automatiquement si tu rates un jour. |
| **Défis de la semaine** 🎯 | Trois défis par semaine (exercices, cartes, régularité ou colles), les mêmes sur tous les appareils, qui rapportent des HX. |
| **Rappel quotidien** 🔔 | Notification le soir si la journée ne compte pas encore (synchronisation périodique en arrière-plan sur Android, appli installée). Pastille sur l'icône et raccourcis par appui long (une appli web ne peut pas créer de widget Android). |
| **Statistiques** 📈 | Filtres par matière et par période ; activité par jour (exercices, cartes, minutes), taux de réussite, maîtrise par chapitre, réussite par difficulté, calendrier ; **historique** jour par jour de tous les exercices et révisions ; trophées (flammes, 13 badges, niveaux). |
| **Bibliothèque** | Plusieurs matières (maths, physique-chimie, anglais…), chapitres, liste des exercices avec leur statut, lecture du cours en PDF, correction manuelle des étoiles. |
| **Planning** 📅 | Bouton agenda sur l'accueil. Vue de la semaine (jour par jour, balayage gauche/droite), numéro de semaine de colle, vacances, prochain DS avec compte à rebours. **Colloscope** : on choisit son numéro de groupe, les colles de maths, de physique et d'anglais s'ajoutent avec le colleur, l'heure et la salle (colloscope MPSI 2 du 1er semestre intégré ; celui du 2e semestre s'importe depuis le PDF, lu sur l'appareil). **Planning des DS** 2026-2027 intégré (dates à vérifier signalées, chaque événement est modifiable ou masquable). **Événements perso** : colle de français proposée en premier, colles, DS, DM, TP…, avec répétition chaque semaine ou toutes les deux semaines (sautée pendant les vacances). Depuis une colle de maths, accès direct au programme de la semaine et à la simulation. Export **.ics** vers l'agenda du téléphone. Le thème clair / sombre se règle dans Réglages. |
| **Onglet Colle** 🎤 | **Maths** : programmes de colle (colles 7 à 10 fournis, les suivants s'importent depuis le PDF du professeur : numéro, titre, semaine, démonstrations repérées et affichées telles quelles). Pour chaque programme, les démonstrations à connaître avec un plan de preuve et leur niveau (à voir, pas sue, hésitante, sue), le programme, des exercices types, et les chapitres liés de la bibliothèque. **Simulation** : une démonstration (les moins sues d'abord) + deux exercices du chapitre (un abordable, un plus costaud), chronométrée, enregistrement audio facultatif pour se réécouter (gardé sur le téléphone, retrouvable dans le suivi), puis auto-évaluation qui alimente la répétition espacée. **Physique** (et autres sciences) : on coche les chapitres de la colle, Epsilon tire une question de cours (encadré « à retenir ») et des exercices. **Épreuve chronométrée** : exercices au hasard, temps limité, corrigé seulement après avoir rendu sa copie. **Suivi** de toutes les colles, matière par matière. |
| **Questions de cours** ❓ | Vraies questions, précises, comme un colleur les pose (« Énonce la relation de conjugaison de Descartes… », « Quelle est la célérité de la lumière dans le vide ? Définis l'indice optique… ») au lieu de « On retiendra » : banque intégrée de plus de 120 questions de physique-chimie MPSI (optique, électrocinétique, ondes, mécanique, thermodynamique, chimie) avec la réponse attendue, choisies selon les chapitres de la colle ; les encadrés du cours (définitions, théorèmes, lois) sont reformulés en questions dans les colles et les cartes. Le programme de colle de la semaine bascule dès le **samedi** sur celui de la semaine suivante, pour réviser le week-end. |
| **Points faibles** 🎯 | Statistiques › Points faibles (et un bloc sur l'accueil) : Epsilon croise les exercices ratés ou difficiles, les corrigés consultés, les cartes oubliées et les démonstrations / questions mal sues en colle pour classer les **5 notions à retravailler en priorité**, avec le détail et des boutons « Retravailler les exercices » (séance ciblée) et « Revoir les cartes ». En dessous, la **carte de tous les chapitres** colorée du plus fragile au plus solide. |
| **Visite guidée** 🧭 | Au premier lancement de l'appli installée (pas sur le site ouvert dans le navigateur), un tutoriel passable de 22 étapes fait le tour de toutes les fonctionnalités en mettant en lumière chaque endroit : flamme, Epsi, séance du jour, fiches, cartes, colles, QCM, gammes, planning, emploi du temps, classe, jeux, points faibles, notes, stats, concentration, recherche, boutique et réglages. Flèches ← → et Échap au clavier ; on peut le relancer à tout moment depuis les Réglages ou la recherche. |
| **Fiches de la classe à l'arrivée** 📚 | En rejoignant une classe, l'accueil propose ses fiches partagées (cours, TD, corrigés, par matière) : « Tout ajouter » les télécharge et les découpe d'un coup (avec la progression), « Choisir » ouvre Fiches. Les nouvelles fiches partagées ensuite sont reproposées de la même façon. Sans compte, la carte invite à se connecter pour les récupérer. |
| **Mode sobre** ◐ | Réglages → Apparence → « Mode sobre », indépendant du thème clair / sombre : tout passe en noir et blanc (couleurs des matières et emojis compris), plus aucune animation ni transition, pas de flammes, de mascotte, de confettis, de HX, de gels, de défis de la semaine ni de notifications « récompense » (niveau, badge, record), onglet Boutique masqué. Ombres remplacées par de fins traits : une interface calme, centrée sur le travail, pour limiter la dopamine. Les séries disparaissent aussi : plus de « jours d'affilée » (accueil, stats → « Jours de travail », séance, classement), plus de gels utilisés, rappel du soir neutre. |
| **Ajouter à mon agenda** 📅 | Planning → « Ajouter à mon agenda » (ou la recherche) : colles, DS et repères, événements perso et cours, sur 4 semaines ou jusqu'à la fin de l'année, avec un rappel 30 min avant ou la veille. iPhone : « Ajouter au Calendrier de l'iPhone » (Safari propose « Ajouter tout »). Android : envoi à l'appli Agenda (Samsung, Outlook, Xiaomi…). Ordinateur : import en deux clics dans Google Agenda, ou fichier .ics pour Outlook / Calendrier. Chaque événement peut aussi être ajouté un par un à Google Agenda (seul moyen dans l'appli Google Agenda d'Android), et depuis sa fiche dans le planning. Fichier à l'heure de Paris, identifiants stables. |
| **QR code de la classe** 🔳 | Classe → nom de la classe → « QR code » (ou la recherche) : les camarades scannent avec l'appareil photo et Epsilon s'ouvre sur l'invitation. Affichage en grand (à projeter en cours), image PNG à partager sur le groupe ou à enregistrer, avec le nom et le code de la classe. Encodeur écrit à la main dans `src/lib/qr.js` (aucune dépendance), toujours sur fond blanc pour rester lisible en sombre et en mode sobre. |
| **Pseudo et photo de profil** ✏️ | Réglages → Compte → « Pseudo et photo » (ou depuis « Personnaliser mon profil ») : pseudo libre (30 caractères) et photo importée, recadrée en carré et allégée (quelques Ko) ; « Retirer la photo », « Photo Google », « Reprendre mon nom Google ». Visibles par la classe (membres, discussion, classement, jeux), synchronisés entre appareils ; le compte Google n'est pas modifié. |
| **Taille du texte** 🔠 | Réglages → Apparence → « Taille du texte » : petite, normale, grande, très grande (×0,9 à ×1,25). Seul le texte grossit, la mise en page reste stable ; appliquée dès l'ouverture de l'appli, synchronisée entre appareils. Les énoncés en image gardent leur loupe. |
| **Rattrapage après un DS** 🔁 | En saisissant une note (Stats → Notes), on coche les chapitres du DS (ceux travaillés dans les 5 semaines d'avant sont proposés). Sous 10/20, ou 1,5 point sous la moyenne de la classe, le rattrapage s'active (on peut aussi le forcer ou le refuser) : pendant 3 semaines, les exercices mal réussis de ces chapitres reviennent en avance dans la séance du jour, leurs nouveaux exercices passent en premier (même si le chapitre est désactivé), et les cartes prévues dans la semaine reviennent tout de suite. Carte « Rattrapage » sur l'accueil (séance, cartes, arrêter), étiquette « Rattrapage DS » dans la séance. |
| **Carnet d'erreurs** 📓 | Après un exercice raté (« Pas trouvé » / « Avec de l'aide »), Epsilon demande ce qui a coincé : type (calcul, cours, méthode, justification, raisonnement, énoncé mal lu, rédaction) et une phrase, facultatives (« Passer », « Ne plus demander », réglage dans Réglages). Stats → Points faibles → « Carnet d'erreurs » (ou la recherche) : erreurs rangées par chapitre, types les plus fréquents avec un conseil, « ce qu'il faut faire », « Je ne la fais plus », refaire l'exercice, ajout à la main, impression A4, et ce qu'on a retenu de ses DS. Quand un DS approche (7 jours), l'accueil rappelle de relire les erreurs de la matière. Synchronisé entre appareils. |
| **Simulateur de moyenne** 🎯 | Stats → Notes → « Simulateur de moyenne » : objectif par matière (gardé), note à avoir au prochain DS selon son coefficient, ou moyenne à tenir sur les N prochains DS si c'est impossible en un seul ; curseur « Et si j'avais … » qui montre la nouvelle moyenne. |
| **Correction de copie par Gemini** ✨ | Exercice → « Photo de ma copie » → « Corriger ma copie avec Gemini » (avec sa clé gratuite) : l'énoncé, le corrigé du prof et les photos partent chez Google, seulement à la demande. Retour structuré : note indicative, bilan, points forts, erreurs typées avec ce qu'il fallait faire, conseil ; chaque erreur s'ajoute au carnet en un geste. Correction gardée sur l'appareil. Sans clé, l'envoi à l'appli Gemini reste possible. |
| **Découpage hybride** ✨ | Si l'algorithme (réglé sur la mise en page du prof) ne trouve aucun exercice, ou découpe mal un document d'un autre prof, « Découper avec Gemini » : seul le texte du PDF, ligne par ligne, part chez Google ; Gemini indique où commence chaque énoncé, indication ou corrigé, et Epsilon découpe lui-même les zones. Le plan est gardé et synchronisé ; « Découpage automatique » revient en arrière. **PDF scannés** (sans texte) : les pages (30 au plus) partent en image, Gemini indique la hauteur où commence chaque exercice ; positions approximatives. |
| **Ressources** 📁 | Fiches → « Ressources » (ou la barre latérale sur ordinateur) : le **site de la classe** ([mpsi2joffre.ovh](https://mpsi2joffre.ovh/)) en tête, les liens ajoutés par les admins pour toute la classe et ses liens perso ; **tous les documents** (cours, TD, indications, corrigés) rangés par matière et chapitre, avec recherche et filtres, à lire tels quels ; les documents partagés par la classe qu'on n'a pas encore (« Ajouter et lire ») ; les outils de référence. |
| **Présence** 🟢 | Pastille sur la photo, façon Discord : 🟢 dans l'appli, 🌙 appli en arrière-plan ou quittée depuis peu, ⛔ en séance de concentration, ⚪ hors ligne (« vu il y a … »). Membres groupés « En ligne / Hors ligne », « n en ligne » dans l'en-tête de la classe. Un battement toutes les 4 min, lu à la demande (pas d'écoute en direct) pour rester dans le quota gratuit. « Montrer quand je suis en ligne » se coupe dans les Réglages. |
| **Veille de DS** 📝 | 5 jours avant un DS (planning de la classe ou DS ajouté à la main), l'accueil montre le plan de révision : chapitres devinés d'après ce qu'on a travaillé (modifiables), répartis jour par jour ; la séance du jour met ces chapitres en avant avec 2 exercices de plus, les cartes à revoir avant le DS passent devant, le carnet d'erreurs est rappelé à J-3. La veille : on consolide (déjà vus, cartes, erreurs), pas de nouvel exercice difficile. « Ne pas préparer ce DS » remet la séance normale. |
| **Mode audio des cartes** 🔊 | Cartes → « Écouter » (ou 🔊 pendant une révision) : l'appli lit la question (anglais avec une voix anglaise, formules lues en français), laisse 3, 5 ou 10 s pour répondre dans sa tête, lit la réponse, puis attend la note — ou enchaîne sans rien noter (« écoute seule », sans XP). L'écran reste allumé pendant l'écoute. |
| **Pas de HX sans chercher** ⏳ | « Réussi » et « Facile » ne se donnent qu'après 5 s sur l'exercice (compte à rebours sur les boutons, raccourcis clavier compris) ; « Pas trouvé » et « Avec de l'aide » restent immédiats. |
| **Cartes de cours explicites** 🃏 | Les questions ne renvoient plus au numéro (« Définition 3.12 ») : elles sont tirées du contenu de l'encadré — « Soient G un ensemble et ⋆ une loi… Quand dit-on que (G, ⋆) est un groupe ? », « Énonce le principe du tiers exclu et les lois de Morgan », « Complète : « … Alors, g ◦ f est … » ». Le petit titre devient « Définition · Groupes ». |
| **Complète ton planning** 📅 | Pour les nouveaux, sur l'accueil : choisir son groupe de colle (la carte disparaît une fois le groupe choisi), ajouter son emploi du temps ; les DS et vacances y sont déjà. |
| **Modifier / supprimer dans le chat** ✏️ | Toucher ou appui long sur son message (⋯ au survol sur ordinateur) : Modifier, Supprimer. Mentions « (modifié) » et « 🗑️ Message supprimé » ; les citations suivent la modification ou la suppression. Une astuce l'explique la première fois. |
| **Ton avis sur Epsilon** 💬 | Réglages → « Donner mon avis · signaler un bug » (ou la recherche) : bug, idée ou avis noté sur 5, envoyé directement au créateur de l'appli, avec seulement la version et le type d'appareil (et le nom si on le souhaite). Sans connexion, le message est gardé et part tout seul plus tard. Le créateur lit les messages reçus au même endroit (à traiter, bugs, idées, avis ; marquer comme traité, supprimer). |
| **Membres de la classe** 🎒 | Réglages → Ma classe → Membres : la liste des élèves de la classe (activité, fiches partagées). Celui qui crée la classe en est le créateur et admin : il peut nommer d’autres admins, retirer le titre d’admin, transmettre son rôle de créateur, retirer des élèves (ils perdent l’accès aux fiches partagées et ne peuvent pas revenir avec le code, sauf réintégration) et renommer la classe. Les admins peuvent aussi retirer des élèves et des fiches partagées. Tout est vérifié par les règles Firestore. |
| **Chat de classe** 💬 | Onglet « Classe » (dès qu'on est dans une classe) : messages en temps réel, réponses avec citation, réactions (👍 ❤️ 😂 😮 🎉 🙏), mentions @prénom (avec suggestions et mise en avant chez la personne mentionnée), formules $…$ rendues comme dans les cours, liens cliquables, **gras**, partage d'une fiche avec 📎 (les autres l'ajoutent à leur bibliothèque d'un appui), modifier ou supprimer ses messages, historique complet. Les admins épinglent un message et suppriment ceux des autres. Compteur de messages non lus dans la barre de navigation, repère « Nouveaux messages », notification dans l'appli (ou du système si Epsilon est en arrière-plan), qu'on peut couper. Réservé aux membres (règles Firestore). |
| **Onglet Classe** 🎒 | Un seul onglet regroupe Discussion, Classement, Jeux et Membres. Touche le nom de la classe en haut pour sa fiche : code (à copier), invitation, partage de tes fiches, renommer (admins), quitter. |
| **Saison du mois** 🗓️ | Un second classement qui repart à zéro le 1er de chaque mois. À la fin de la saison : 300 / 200 / 100 HX pour le podium, 30 HX pour tous dès 200 points. Les podiums restent affichés sur le profil. |
| **Classement de la semaine** 🏆 | Podium et liste des membres, remis à zéro chaque lundi : points (XP + minutes de concentration), exercices, cartes, concentration, flamme. Champion·ne de la semaine passée, écart avec la personne juste devant toi. Les profils privés n'y figurent pas. |
| **Sondages** 📊 | Dans la discussion : une question, de 2 à 6 choix, choix unique ou multiple, résultats en direct avec la liste des votants. L'auteur ou un admin peut le clôturer. |
| **Profils** 👤 | Touche la photo ou le nom d'un camarade (dans le chat, le classement ou la liste des membres) pour voir son profil : flamme, record, HX, XP et niveau, exercices et réussite, cartes, temps de concentration, jours de travail, points de la semaine, matière préférée, vitrine de succès. Chacun écrit sa bio, choisit les succès de sa vitrine et peut rendre son profil privé (Réglages → Mon profil). Seuls des chiffres agrégés sont publiés, jamais l'adresse e-mail. |
| **Boutique : personnalisation du profil** ✨ | Fonds de profil (dont des fonds animés), cadres d'avatar, couleurs et dégradés de pseudo, vitrines plus grandes. Versions dorées en HX. Ce que tu équipes est visible par toute ta classe, dans le chat et dans le classement. |
| **Colles d'anglais** 🎤 | Articles d'actualité en anglais (The Conversation, licence CC BY-ND, rafraîchis chaque matin), limités à **une page A4** (environ 650 mots : au-delà, le début de l'article, signalé comme extrait). Rubrique **À la une** : les titres et chapôs du jour du **Guardian** et de **BBC News**, avec un lien ; on ouvre l'article, on le copie et on le colle dans Epsilon (bouton « Coller », nettoyage des lignes parasites, réduction à une page A4 proposée). Pour chaque article, une **fiche de colle** suit la méthode : accroche, paratexte exploité (journal, lectorat, orientation), nature (news article / opinion piece), thème ; compte rendu non linéaire (idées regroupées par axes), références à expliciter ; problématiques ; plans ; angles de commentaire, regard critique, exemples du monde anglophone ; conclusion et questions d'entretien ; trame rédigée d'exemple. **Simulation** : 20 min de préparation guidée, 10 min d'oral chronométré partie par partie, enregistrement audio, auto-évaluation avec une grille modifiable, suivi des notes et des colles passées en classe (recommandations du colleur, photo). **Lecture audio** de l'article (voix anglaise du téléphone, vitesse réglable). Tout est calculé localement, sans IA. |
| **Anglais dans les cartes** 🇬🇧 | Le paquet Anglais propose deux sous-paquets. **Vocabulaire** : environ 1 400 mots niveau prépa en 39 listes à activer (actualité, institutions britanniques et américaines, ingénierie, maths et physique en anglais, mots de liaison, verbes pour argumenter, chiffres et tendances, verbes à particule, expressions, faux amis…), plus des **listes mélangées** (9 mélanges d'environ 160 mots de tous les thèmes, et « Tout le vocabulaire ») et tes mots perso. Chaque mot donne deux cartes : anglais → français, puis français → anglais quelques cartes plus loin dans la même séance ; on peut aussi choisir de ne réviser que dans un sens. « Je connais » retire un mot. **Grammaire** : 270 cartes en 16 chapitres (temps, modaux, passif, discours indirect, relatives, hypothèses, verbes irréguliers…) avec la règle au verso. Réponse écrite facultative, vérifiée automatiquement. |
| **Boutique** 🛍️ | La monnaie **HX** se gagne en travaillant : exercices, cartes, jours de flamme, badges, colles, épreuves, défis. On la dépense en cosmétiques (couleurs de l'appli, flammes, fonds, style des cartes, célébrations, titres), en gels de série, et dans la **Collection Or** : objets dorés très chers (de 3 000 à 12 000 HX). |
| **Compte et classe** 🎒 | Connexion Google proposée dès le premier lancement (facultative) : la progression, les réglages, les colles et le planning suivent sur tous les appareils. **Bibliothèque de classe** : un élève crée la classe et envoie le lien d'invitation ; les PDF importés par l'un apparaissent chez les autres, ajoutés en un appui. Chaque PDF n'est stocké qu'une fois dans le cloud, quel que soit le nombre d'élèves. La progression reste personnelle. |
| **Cartes mentales** 🧠 | Pour chaque chapitre de maths, de physique-chimie ou de SI dont le cours est importé : le plan du cours (parties I., 1., a)…) donne les branches, les encadrés (définitions, théorèmes, « À retenir ») les feuilles, colorées selon leur révision (maîtrisée, en cours, à revoir). Zoom (molette, pincement, + / −), déplacement, branches à déplier, chaque encadré s'ouvre tel qu'il est dans le PDF. Export en image PNG. |
| **Corrigé par Gemini** ✨ | Quand un exercice n'a pas (encore) de corrigé, le bouton *Corrigé par Gemini* : sur téléphone, un seul appui envoie l'énoncé (image, préparée à l'avance) et la consigne à l'**app Gemini** (la première fois, une explication : choisir Gemini, autoriser l'ouverture) ; la consigne est aussi copiée ; sur ordinateur, copie l'énoncé et ouvre **gemini.google.com**. Avec une **clé Gemini gratuite** (Google AI Studio, gardée sur l'appareil, jamais synchronisée), la correction s'affiche directement dans Epsilon, formules comprises, et reste enregistrée. |
| **Mode concentration** 🍅 | Minuteur Pomodoro (25/5, 45/10 ou 50/10, grande pause toutes les 4 séances) : grand cadran, petit minuteur dans la barre latérale (ordinateur) ou pastille flottante (téléphone), compte à rebours dans l'onglet, son et notification à la fin. Le minuteur continue quand on navigue dans Epsilon et survit à un rechargement. Le temps de concentration apparaît dans les statistiques (synchronisé) et rapporte 1 HX toutes les 5 minutes (cumulées, même si on arrête en cours de route). |
| **Recherche globale** 🔍 | `Ctrl+K` (ou `/`, la loupe de la barre latérale, la barre de recherche de l'accueil sur téléphone) : chapitres, exercices (par numéro ou par titre), définitions et théorèmes du cours avec aperçu, cartes perso, cartes mentales, programmes de colle, vocabulaire anglais, colles et DS du planning, pages et réglages. Sans accents ni majuscules, navigation au clavier. |
| **Glisser-déposer** 📥 | Sur ordinateur, dépose des PDF n'importe où dans la fenêtre : l'import s'ouvre avec les fichiers, il ne reste qu'à vérifier la matière. |
| **Ordinateur** 💻 | Toute la largeur de l'écran : barre latérale avec profil (niveau, série, HX) et onglet Boutique, accueil sur trois colonnes (séance, cartes du jour, activité des 14 derniers jours, maîtrise par matière, agenda, défis, raccourcis), fiches, paquets et exercices en grille, colles et réglages sur deux colonnes, séance avec l'énoncé à gauche et indication / correction / évaluation à droite, barre de titre intégrée une fois installée, planning en vue semaine, raccourcis clavier (Alt+1…8 pour les onglets, Ctrl+K pour rechercher, 1-4 pour noter, flèches et + / − dans la carte mentale), survols. Page **Télécharger** (`/Braise/telecharger/`) : détection de l'appareil, installation en un clic quand le navigateur le permet, marche à suivre pour Windows, Mac, Android et iPhone. |
| **QCM de maths (façon DS)** ☑️ | Colle → QCM de cours : sujets de 10 ou 20 questions **inédites**, générées à chaque fois, au format des QCM du prof (une seule bonne réponse sur quatre, barème +2 / −2/3 / 0, note sur 20 arrondie au demi-point). Un sujet par chapitre (logique et sommes, trigonométrie, complexes, étude de fonctions, fonctions usuelles, intégrales, équations différentielles) avec 3 rappels des chapitres précédents, ou un bilan de tout. Chrono facultatif (15 ou 30 min, copie ramassée à la fin), copie conservée si tu quittes, corrigé commenté avec une explication par question, meilleure note par chapitre, impression du sujet ou du corrigé en A4. Les chapitres sont aussi jouables en quiz en direct. |
| **Gammes de calcul** ⚡ | Colle → Gammes : séries chronométrées (2, 5 ou 10 min) de calculs générés à l'infini et vérifiés par Epsilon : dérivées, primitives, limites, DL en 0, complexes, matrices, trigonométrie, sommes, ou tout mélangé. QCM à 4 choix (touches 1-4 sur ordinateur), explication en cas d'erreur, liste « À revoir » à la fin, record par thème et par durée. 1 HX pour 5 bonnes réponses (20 HX par jour au plus). |
| **Physique express** ⚛️ | Unités SI, homogénéité (analyse dimensionnelle), ordres de grandeur et constantes, en séries de 10 ou 20 questions. Fiche **Constantes à connaître** (33 constantes avec unités, ★ pour celles à savoir par cœur) avec un mode « cache » pour s'interroger, impression A4 et test. |
| **Photo de ma copie** 📷 | Sous l'énoncé d'un exercice : photographie ta copie (gardée sur l'appareil, jamais envoyée à la classe), compare-la au corrigé côte à côte, ou fais-la relire par **Gemini** (partage de l'énoncé, des photos et d'une consigne de correction). |
| **Notes de DS** 📝 | Stats → Notes : DS, DM, interros, concours blancs, avec coefficient, rang et moyenne de classe. Moyenne générale et par matière avec tendance, courbe sur /20, notes de colles en option. Les DS passés du planning sont proposés à la saisie (« Saisir ma note »). Les notes restent privées. |
| **Impression A4** 🖨️ | Article et fiche de colle d'anglais, programme de colle (démonstrations), sujet d'épreuve (avec ou sans corrigé), fiche des constantes : mise en page A4 dédiée, ou « Enregistrer en PDF ». |
| **Emploi du temps** 🗓️ | Planning → Emploi du temps : grille de la semaine (lundi → samedi), cours, TD, TP et devoirs par matière, avec salle et professeur ; semaines **A / B** (alternance qui saute les vacances, inversable). Saisie à la main (plusieurs jours d'un coup) ou **import** d'une photo / d'un PDF de l'emploi du temps, lu par Gemini (clé gratuite, ou app Gemini puis « coller la réponse »). Les cours s'ajoutent automatiquement au planning, sauf pendant les vacances, les jours fériés et les DS ; chaque cours se masque ou se modifie pour un jour donné. |
| **Jeux** 🕹️ | Classe → Jeux (ou `#/jeux`) : **Défi du jour**, 10 questions (calcul, physique, anglais) identiques pour toute la classe, 20 s chacune, seule la première partie compte, avec classement du jour et corrections ; **Vrai ou faux** (60 s, combo jusqu'à ×5, une erreur coûte 3 s, au doigt ou aux flèches) ; **Memory** (fonctions et dérivées, constantes, vocabulaire) ; **Pluie de calculs** (calcul mental avant que les gouttes ne touchent le sol, 3 vies). Records personnels et records de la classe. Jusqu'à 15 HX par jour. |
| **Quiz en direct** 🎮 | Classe → Jeux : un élève lance un quiz (gammes, physique express, vocabulaire et grammaire anglaise, ou ses cartes perso), la classe rejoint et répond en même temps sur les téléphones avec 4 boutons de couleur. Plus on répond vite, plus on marque (jusqu'à 1 000 points), réponse révélée quand tout le monde a répondu, classement entre les questions et podium. Les bonnes réponses restent chez l'animateur jusqu'à leur révélation. Mode **Survie** : une erreur (ou pas de réponse) et c'est l'élimination, le dernier debout gagne. |
| **Mascotte Epsi** 🔥 | Une petite flamme animée (corps qui ondule, braises, yeux qui suivent ton doigt, humeurs : fière, amoureuse, endormie, étourdie…) qui grandit avec ton niveau (étincelle, flammèche, flamme, brasier, feu bleu, phénix ailé), avec une **animation d'évolution** à chaque nouveau stade. Touche-la pour la faire réagir (sauts, danse, pirouette… et gare au tournis), joue avec elle depuis sa fiche, renomme-la et habille-la avec des chapeaux et accessoires de la boutique. Elle félicite ou encourage à la fin des exercices, des séries, des gammes, des révisions et des quiz (messages désactivables dans les Réglages) et se montre sur ton profil. |
| **Cosmétiques de saison** 🗓️ | Un cadre et un titre exclusifs pour chaque mois de l'année (sapin en décembre, givre en janvier, cerisier en avril…), réservés au podium (top 3) de la saison de la classe : impossibles à acheter, à toi pour toujours une fois gagnés. |
| **Ambiances sonores** 🌧️ | Mode concentration : pluie, orage, feu de cheminée, vagues, vent, salle d'examen, bruit brun, rose ou blanc, fabriqués en direct sur l'appareil (fonctionne hors ligne). Silence par défaut ; l'ambiance choisie se lance avec le minuteur et se coupe pendant les pauses, volume réglable. |
| **Données** | Stockage local (IndexedDB), sauvegarde/restauration en fichier, synchro Google optionnelle (cartes perso comprises). |

## Essayer sur son ordinateur

Il faut [Node.js](https://nodejs.org) (version 20 ou plus).

```bash
npm install
npm run dev        # puis ouvrir http://localhost:5173
```

## Mettre l'appli en ligne (gratuit) pour l'installer partout

L'appli est un site statique : n'importe quel hébergeur gratuit convient.

**Option A — GitHub Pages (automatique)**
1. Crée un dépôt GitHub et pousse ce dossier sur la branche `main`.
2. Dans le dépôt : *Settings → Pages → Build and deployment → Source : GitHub Actions*.
3. Chaque push publie l'appli sur `https://<ton-pseudo>.github.io/<nom-du-dépôt>/`.

**Option B — Netlify (glisser-déposer)**
1. `npm run build` crée le dossier `dist/`.
2. Sur [app.netlify.com/drop](https://app.netlify.com/drop), glisse le dossier `dist/`.

### Installer l'appli
Il suffit d'ouvrir **https://maxenceplagnes.github.io/Braise/** : au premier passage, le site propose d'abord d'**installer l'appli, sans compte** (la connexion Google se fait ensuite, dans l'appli installée). Un bouton « Installer Epsilon » quand le navigateur le permet, sinon la marche à suivre exacte pour le navigateur utilisé :

- **Android** : Chrome, Brave (menu ⋮ → *Installer l'application*), Samsung Internet (☰ → *Ajouter la page à* → *Écran d'accueil*), Firefox (⋮ → *Ajouter à l'écran d'accueil*), Edge, Opera, Mi Browser ; bouton « Ouvrir dans Chrome » en secours.
- **iPhone / iPad** : Safari, et Chrome, Edge ou Firefox depuis iOS 16.4 (Partager → *Sur l'écran d'accueil*).
- **Ordinateur** : Chrome, Edge, Brave (icône d'installation de la barre d'adresse), Safari sur Mac (*Fichier → Ajouter au Dock*) ; depuis Firefox sous Windows, un bouton ouvre Epsilon dans Edge pour l'installer.
- **Navigateur intégré** (Instagram, Snapchat…) : il ne peut ni installer ni connecter à Google ; Epsilon l'explique et propose d'ouvrir le vrai navigateur.

La page **https://maxenceplagnes.github.io/Braise/telecharger/** donne aussi la marche à suivre pour les autres appareils.

## Connexion Google et bibliothèque de classe

L'appli publiée est reliée au projet Firebase `braise-4c812` (`src/firebase-config.js`, qui n'est pas secret).
Les règles de sécurité sont dans `firestore.rules` : à coller dans *Firestore → Règles* à chaque modification.

- `users/{uid}/…` : la progression et les réglages de chacun, lisibles par lui seul.
- `files/{empreinte}` : chaque PDF, rangé une seule fois. On ne peut le lire qu'en connaissant son empreinte (impossible de lister les fichiers).
- `classes/{code}/docs/{empreinte}` : la bibliothèque d'une classe, visible seulement par ceux qui ont le code (lien d'invitation).
- `feedback/{id}` : les avis et signalements. Tout le monde peut en envoyer (contenu vérifié par les règles), personne ne peut les relire sauf le créateur de l'appli.

### Recevoir les avis dans l'appli (créateur)
1. Colle la dernière version de `firestore.rules` dans *Firestore → Règles* → *Publier* (sans ça, les avis restent en attente sur les téléphones et partiront dès que les règles seront publiées).
2. Dans *Authentication → Users*, copie l'**UID utilisateur** de ton compte Google.
3. Dans *Firestore → Données* : *Commencer une collection* `admins`, ID du document = ton UID, un champ quelconque (par exemple `role` = `createur`).
4. Ouvre Epsilon connecté avec ce compte : Réglages → « Donner mon avis » affiche la section **Avis reçus**. Les messages sont aussi visibles dans la console, collection `feedback`.

Pour héberger ta propre version : crée un projet Firebase (Authentication → Google, domaine autorisé ;
Firestore en mode production avec `firestore.rules`) et remplace la configuration dans `src/firebase-config.js`.
Le forfait gratuit suffit pour une classe (1 Go stocké, 50 000 lectures par jour).

## Comment marche le découpage

`src/lib/parser.js` lit la position de chaque mot avec [pdf.js](https://mozilla.github.io/pdf.js/) :

- **ancres** : lignes qui commencent par `Exercice 3.17` ou `Exercice 4` (étoiles ★ ou pastilles ●○○ et titre juste après) ;
- **titres de section** : lignes en police plus grande (`Calculs algébriques…`, `Indications`) ou phrases typiques (`Les exercices incontournables`, `Pour aller plus loin`…) ;
- **encadrés du cours** : `Définition 3.1`, `Théorème…`, `À retenir`, `On retiendra que…` ; le cadre est retrouvé parmi les dessins vectoriels de la page (aplats tcolorbox, bordures de tableaux Word) pour découper exactement la boîte ;
- **en-têtes / pieds de page** repérés et exclus, **colonnes** détectées automatiquement ;
- chaque exercice va de son ancre à la suivante, en suivant colonnes et pages ;
- les zones sont ensuite resserrées au pixel près sur le texte réellement imprimé.

Un exercice est relié à son indication et à sa correction par son numéro (`3.17`) au sein d'une
matière. Les fiches d'autres profs/matières marcheront si elles suivent la même logique
(« Exercice n » en début de ligne) ; sinon, il faudra adapter le parseur.

## Organisation du code

```
src/
  lib/parser.js     découpage des PDF (testable sous Node)
  lib/srs.js        répétition espacée (inspirée de SM-2)
  lib/game.js       flammes, gels, XP, badges
  lib/store.js      état de l'appli, import, planning du jour, sauvegardes
  lib/sync.js       synchronisation Firebase (chargée seulement si configurée)
  lib/pdf.js        rendu des zones de PDF
  lib/textkit.js    analyse d'un article anglais (phrases clés, mots-clés, thème, vocabulaire)
  lib/colle.js      fabrication de la fiche de colle (règles + banques de phrases)
  data/             listes de vocabulaire, grammaire, méthode et barème des colles
  lib/shop.js       boutique : catalogue, gains de HX
  lib/challenges.js défis de la semaine
  lib/programme.js  lecture d'un PDF de programme de colle
  lib/sciColle.js   tirage des colles de maths / physique
  lib/mindmap.js    carte mentale : arbre (plan du cours + encadrés) et mise en page
  lib/gemini.js     « Corrigé par Gemini » : partage, presse-papiers, API avec la clé de l'élève
  lib/reminder.js   rappel quotidien, pastille de l'icône (+ public/sw-reminder.js)
  lib/gammes.js     générateurs de calculs (gammes) et QCM
  data/physique-express.js  unités, homogénéité, ordres de grandeur, constantes
  lib/live.js       quiz en direct : sources de questions, points, classement
  lib/print.jsx     impression A4 (+ components/PrintDocs.jsx)
  lib/ambience.js   ambiances sonores (Web Audio)
  scripts/fetch-news.mjs  récupère les articles d'actualité (GitHub Actions, chaque matin)
  screens/          Aujourd'hui, Séance, Bibliothèque, Cartes, Colles, Stats, Boutique, Réglages
  components/       Flamme, étoiles, anneau de progression, découpe PDF…
```

Stack : Preact + Vite, pdf.js, IndexedDB, PWA (Workbox), Firebase (optionnel).

## Pistes pour la suite

- Applis dans les stores (Capacitor pour Android/iOS, ou Tauri pour PC) à partir du même code : widget Android possible.
- Outil de découpage manuel pour les fiches au format différent.
- Sciences de l'ingénieur : modèles de colle propres à la SI.
