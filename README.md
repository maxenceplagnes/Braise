# Braise — tes exercices de prépa, un peu chaque jour

Braise est une application (mobile **et** ordinateur) pour travailler les feuilles de TD de prépa
en **répétition espacée** : tu importes les PDF de ton prof, l'appli découpe toute seule les
exercices, les indications et les corrections, puis te propose chaque jour quelques exercices et
te les représente au bon moment selon ta réussite.

- 100 % indépendante : aucune IA ni service externe nécessaire, tout tourne sur l'appareil.
- Fonctionne **hors-ligne** et s'installe comme une vraie appli (Android, iPhone, Windows, Mac, Linux).
- Connexion Google **facultative** pour retrouver sa progression sur tous ses appareils.

## Fonctionnalités (v0.4)

| | |
|---|---|
| **Import de PDF** | Cours, fiche de TD (exercices + indications) et corrigé, dans n'importe quel ordre. Le type, le chapitre (« Chapitre 3 » ou code « E1 », « O2 »…) et son titre sont détectés automatiquement. |
| **Découpage automatique** | Repère chaque « Exercice 3.17 » ou « Exercice 4 », sa difficulté (★ à ★★★★★ ou ●○○ à ●●●), son titre, sa section (« Les exercices incontournables », « Pour aller plus loin »…), son indication (même en 2 colonnes, même coupée entre deux colonnes ou deux pages) et sa correction. Les passages sont affichés comme des images du PDF : les formules et les schémas restent parfaits. |
| **Cartes de révision** 🃏 | Un paquet **par matière** (jamais mélangés). Les encadrés du cours (définitions, théorèmes, propositions, « À retenir », « On retiendra que »…) deviennent des cartes automatiquement, repérées grâce aux cadres dessinés dans le PDF. On peut aussi écrire ses cartes, avec formules LaTeX (`$…$`). Répétition espacée propre aux cartes : À revoir / Difficile / Bien / Facile. |
| **Séance du jour** | Révisions dues d'abord, puis nouveaux exercices des chapitres « au programme ». Objectif quotidien et nombre de nouvelles cartes par jour réglables. |
| **Auto-évaluation** | Pas trouvé / Avec de l'aide / Réussi / Facile → l'exercice revient demain… ou dans 3 semaines. |
| **Flammes** | Série de jours consécutifs (un jour compte avec 1 exercice ou 5 cartes). La flamme change de couleur : vive (1 j), rose (1 semaine), améthyste (1 mois), saphir (100 j), dorée (1 an). |
| **Gels de série** ❄️ | Gagnés en réussissant un exercice de difficulté maximale (★★★★★ ou ●●●) et à chaque semaine complète, jusqu'à 5 en réserve. Utilisés automatiquement si tu rates un jour. |
| **Statistiques** 📈 | Filtres par matière et par période ; activité par jour (exercices, cartes, minutes), taux de réussite, maîtrise par chapitre, réussite par difficulté, calendrier ; **historique** jour par jour de tous les exercices et révisions ; trophées (flammes, 13 badges, niveaux). |
| **Bibliothèque** | Plusieurs matières (maths, physique-chimie, anglais…), chapitres, liste des exercices avec leur statut, lecture du cours en PDF, correction manuelle des étoiles. |
| **Colles d'anglais** 🎤 | Articles d'actualité en anglais (The Conversation, licence CC BY-ND, rafraîchis chaque matin) ou article collé à la main. Pour chaque article, une **fiche de colle** suit la méthode : accroche, paratexte exploité (journal, lectorat, orientation), nature (news article / opinion piece), thème ; compte rendu non linéaire (idées regroupées par axes), références à expliciter ; problématiques ; plans ; angles de commentaire, regard critique, exemples du monde anglophone ; conclusion et questions d'entretien ; trame rédigée d'exemple. **Simulation** : 20 min de préparation guidée, 10 min d'oral chronométré partie par partie, enregistrement audio, auto-évaluation avec une grille modifiable, suivi des notes et des colles passées en classe (recommandations du colleur, photo). Tout est calculé localement, sans IA. |
| **Anglais dans les cartes** 🇬🇧 | Le paquet Anglais propose deux sous-paquets. **Vocabulaire** : environ 1 400 mots niveau prépa en 39 listes à activer (actualité, institutions britanniques et américaines, ingénierie, maths et physique en anglais, mots de liaison, verbes pour argumenter, chiffres et tendances, verbes à particule, expressions, faux amis…), plus tes mots perso. Chaque mot donne deux cartes : anglais → français, puis français → anglais le lendemain. « Je connais » retire un mot. **Grammaire** : 270 cartes en 16 chapitres (temps, modaux, passif, discours indirect, relatives, hypothèses, verbes irréguliers…) avec la règle au verso. Réponse écrite facultative, vérifiée automatiquement. |
| **Boutique** 🛍️ | La monnaie **HW** se gagne en travaillant : exercices, cartes, jours de flamme, badges, colles. On la dépense en cosmétiques : couleurs de l'appli, flammes, fonds (papier quadrillé, plan d'ingénieur…), style des cartes, célébrations, titres. |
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
- **Android (Chrome)** : ouvrir l'adresse → menu ⋮ → *Installer l'application*.
- **iPhone (Safari)** : bouton Partager → *Sur l'écran d'accueil*.
- **Ordinateur (Chrome / Edge)** : icône d'installation dans la barre d'adresse.

## Activer la connexion Google (synchronisation entre appareils)

Sans cette étape, tout marche, mais les données restent sur chaque appareil (tu peux quand même
passer de l'un à l'autre avec *Réglages → Exporter / Importer une sauvegarde*).

1. Va sur [console.firebase.google.com](https://console.firebase.google.com) → *Ajouter un projet* (gratuit, pas besoin d'Analytics).
2. *Build → Authentication → Commencer → Google* : activer.
   Dans *Settings → Authorized domains*, ajoute le domaine où l'appli est hébergée (ex. `ton-pseudo.github.io`).
3. *Build → Firestore Database → Créer une base de données* (mode production, région Europe).
   Onglet *Règles* : colle le contenu du fichier `firestore.rules` et publie.
4. *Paramètres du projet → Vos applications → Web (</>)* : enregistre une appli et copie l'objet `firebaseConfig`.
5. Colle-le dans `src/firebase-config.js` à la place de `null`, puis republie l'appli.

Le bouton *Continuer avec Google* apparaît alors dans les Réglages. Ce qui est synchronisé :
l'historique des exercices (le planning et les flammes sont recalculés à l'identique sur chaque
appareil), les réglages, les matières et les PDF eux-mêmes (re-découpés localement).
Le forfait gratuit de Firebase suffit largement pour un usage personnel.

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
  lib/shop.js       boutique : catalogue, gains de HW
  scripts/fetch-news.mjs  récupère les articles d'actualité (GitHub Actions, chaque matin)
  screens/          Aujourd'hui, Séance, Bibliothèque, Cartes, Anglais, Colle, Stats, Réglages
  components/       Flamme, étoiles, anneau de progression, découpe PDF…
```

Stack : Preact + Vite, pdf.js, IndexedDB, PWA (Workbox), Firebase (optionnel).

## Pistes pour la suite

- Rappels quotidiens (notifications), widget de série.
- Applis dans les stores (Capacitor pour Android/iOS, ou Tauri pour PC) à partir du même code.
- Outil de découpage manuel pour les fiches au format différent.
- Colles de maths / physique : tirage d'exercices chronométré.
