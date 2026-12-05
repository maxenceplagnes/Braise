# 🔥 Braise — tes exercices de prépa, un peu chaque jour

Braise est une application (mobile **et** ordinateur) pour travailler les feuilles de TD de prépa
en **répétition espacée** : tu importes les PDF de ton prof, l'appli découpe toute seule les
exercices, les indications et les corrections, puis te propose chaque jour quelques exercices et
te les représente au bon moment selon ta réussite.

- 100 % indépendante : aucune IA ni service externe nécessaire, tout tourne sur l'appareil.
- Fonctionne **hors-ligne** et s'installe comme une vraie appli (Android, iPhone, Windows, Mac, Linux).
- Connexion Google **facultative** pour retrouver sa progression sur tous ses appareils.

## Fonctionnalités (v0.1)

| | |
|---|---|
| **Import de PDF** | Fiche de TD (cours + exercices + indications) et corrigé, dans n'importe quel ordre. Le type, le numéro et le titre du chapitre sont détectés automatiquement. |
| **Découpage automatique** | Repère chaque « Exercice 3.17 », ses étoiles (★ à ★★★★★), sa section, son indication (même en 2 colonnes, même coupée entre deux colonnes ou deux pages) et sa correction (avec son titre). Les passages sont affichés comme des images du PDF : les formules restent parfaites. |
| **Séance du jour** | Révisions dues d'abord, puis nouveaux exercices des chapitres « au programme ». Objectif quotidien réglable. |
| **Auto-évaluation** | Pas trouvé / Avec de l'aide / Réussi / Facile → l'exercice revient demain… ou dans 3 semaines. |
| **Flammes** | Série de jours consécutifs. La flamme change de couleur : vive (1 j), rose (1 semaine), améthyste (1 mois), saphir (100 j), dorée (1 an). |
| **Gels de série** ❄️ | Gagnés en réussissant un exercice ★★★★★ (et à chaque semaine complète), jusqu'à 5 en réserve. Utilisés automatiquement si tu rates un jour. |
| **Récompenses** | XP et niveaux (plus d'étoiles = plus d'XP), 10 badges, calendrier d'activité, stats par difficulté. |
| **Bibliothèque** | Plusieurs matières (maths, physique, chimie, anglais…), chapitres, liste des exercices avec leur statut, lecture du cours en PDF, correction manuelle des étoiles. |
| **Données** | Stockage local (IndexedDB), sauvegarde/restauration en fichier, synchro Google optionnelle. |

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

- **ancres** : lignes qui commencent par `Exercice 3.17` (étoiles juste après) ;
- **titres de section** : lignes en police plus grande (`Calculs algébriques…`, `Indications`) ;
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
  screens/          Aujourd'hui, Séance, Bibliothèque, Chapitre, Progrès, Réglages, Lecteur
  components/       Flamme, étoiles, anneau de progression, découpe PDF…
```

Stack : Preact + Vite, pdf.js, IndexedDB, PWA (Workbox), Firebase (optionnel).

## Pistes pour la suite

- Rappels quotidiens (notifications), widget de série.
- Applis dans les stores (Capacitor pour Android/iOS, ou Tauri pour PC) à partir du même code.
- Outil de découpage manuel pour les fiches au format différent (anglais, physique…).
- Flashcards de cours (définitions, théorèmes) en plus des exercices.
- Mode « colle » : tirage aléatoire chronométré.
