# MISTRAL NOIR

Jeu d'action en monde ouvert pour PC. Une ville portuaire, une trahison, onze minutes à rattraper.

Elias Marchetti sort de prison. Cinq ans plus tôt, un braquage a duré onze minutes et quelqu'un l'a vendu. Huit chapitres, trois fins.

## Jouer

1. Décompresser le dossier **MistralNoir** (garder `MistralNoir.exe` et `MistralNoir.pck` côte à côte).
2. Lancer `MistralNoir.exe`. Windows peut afficher « Windows a protégé votre ordinateur », car le jeu n'est pas signé : *Informations complémentaires*, puis *Exécuter quand même*.
3. Pilotes AMD Adrenalin à jour conseillés : le ray tracing passe par Vulkan.

Une manette Xbox ou PlayStation est reconnue sans réglage. Au clavier, les touches suivent la disposition du PC (ZQSD en AZERTY).

| Action | Clavier (AZERTY) | Manette Xbox |
|---|---|---|
| Se déplacer, conduire | Z Q S D | Stick gauche, RT / LT |
| Monter, descendre de voiture | F | Y |
| Courir / sauter / s'accroupir | Maj / Espace / C | A / X / B |
| Viser / tirer | Clic droit / clic gauche | LT / RT |
| Recharger / changer d'arme | R / molette | B / LB, RB |
| Frein à main | Espace | RB |
| Sang-froid (ralenti) | X | LB |
| Action | E | Croix droite |
| Radio / klaxon / phares | T / H / L | Croix gauche / L3 / croix bas |
| Vue / plan / pause | V / M / Échap | Vue / croix haut / Menu |
| Mode photo | P | |

Une voiture coincée ou tombée à l'eau pendant une course est remise en piste toute seule. La difficulté des combats se règle dans *Réglages > Jeu et commandes*.

La page *Commandes* du menu affiche les touches exactes de votre clavier.

## Technique

- **Moteur** : Godot 4.8, rendu Forward+ sous Vulkan.
- **Ray tracing matériel** écrit pour ce jeu : lumière indirecte et reflets calculés par requêtes de rayons, débruitage temporel et spatial. Sans carte compatible, le jeu bascule sur l'éclairage global du moteur.
- **FSR 2.2** pour la mise à l'échelle, TAA, brouillard volumétrique, nuages volumétriques, océan, mouillage des surfaces, cycle jour et nuit, orage.
- **Ville** : une carte de 2,4 km sur 1,6 générée par les scripts du dossier `tools/`, avec matières photo (Poly Haven), façades en relief, intérieurs visibles derrière les vitres, port, docks, corniche et phare.
- **Simulation** : véhicules sur Jolt Physics (suspension, transfert de masse, dérive, tôle froissée), circulation avec feux, piétons, police à cinq niveaux, ennemis qui se couvrent et contournent.
- **Son** : 14 morceaux, 3 stations de radio, moteurs en couches, 241 répliques françaises avec synchronisation des lèvres.

## Réglages conseillés, RX 9070 XT

| Écran | Qualité | Ray tracing | FSR |
|---|---|---|---|
| 1440p | Ultra | Pleine résolution | Désactivé ou Ultra qualité |
| 4K | Ultra | Demi-résolution | Qualité |

Par défaut, *Réglage automatique* mesure le temps de calcul de la carte et ajuste la qualité tout seul ; le désactiver pour choisir à la main.

Ces réglages sont une estimation : le jeu a été construit sans carte graphique, rien n'a été chronométré sur une vraie 9070 XT. *Réglages > Image > Afficher les performances* donne la mesure réelle.

## Ouvrir le projet

Installer [Godot 4.8](https://godotengine.org/download), importer `project.godot`, puis F5. La sortie Windows se fabrique par *Projet > Exporter > Windows*.

- `src/` : code du jeu et shaders. `src/render/rt/` contient le ray tracing.
- `assets/` : données prêtes à l'emploi.
- `tools/` : scripts Python qui fabriquent la ville, les textures, la musique et les voix. `tools/scenario.txt` est le script complet.

Les crédits et licences sont dans [CREDITS.md](CREDITS.md).
