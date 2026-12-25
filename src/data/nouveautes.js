// Page « Quoi de neuf » : les versions qui changent quelque chose à l'écran, la plus récente d'abord.
// À compléter à chaque publication (un test vérifie que la version en cours y est).
export const NEWS = [
  { v: '1.72', d: '2026-12-25', t: 'Un accueil plus clair et tes résultats réunis', items: [
    ['home', 'Nouvel accueil', 'Ce qu’il te reste à faire est tout en haut, avec le temps estimé. Les rappels tiennent sur une ligne.', '#/'],
    ['chart', 'Mes résultats', 'DS, colles, moyennes et rang au même endroit, avec les matières qui montent ou qui baissent.', '#/resultats'],
    ['refresh', 'Après une mauvaise note', 'Des exercices et des cartes du chapitre concerné, pour les DS comme pour les colles.', '#/resultats'],
    ['trash', 'Suppressions annulables', 'Un bouton « Annuler » pendant 5 secondes, et des fenêtres de confirmation aux couleurs d’Epsilon.'],
    ['bolt', 'Ouverture plus rapide', 'L’appli charge moins de choses au démarrage.'],
  ] },
  { v: '1.70', d: '2026-12-25', t: 'e-colle', items: [
    ['mic', 'Tes notes de colles arrivent toutes seules', 'Avec les commentaires, tes moyennes et ton rang.', '#/ecolle'],
  ] },
  { v: '1.67', d: '2026-12-24', t: 'Pronote', items: [
    ['calendar', 'Emploi du temps et notes', 'Un QR code à scanner, puis tout se met à jour. Un admin peut partager son relais avec la classe.', '#/pronote'],
  ] },
  { v: '1.65', d: '2026-12-24', t: 'Navigation', items: [
    ['home', 'Glisse d’un onglet à l’autre', 'Une bulle de verre suit ton doigt dans la barre du bas.'],
  ] },
  { v: '1.63', d: '2026-12-24', t: 'Gestes et bilans', items: [
    ['cards', 'Cartes à glisser', 'À droite pour « Bien », à gauche pour « À revoir ».', '#/outils'],
    ['image', 'Bilan de la semaine', 'Une image à partager, sans tes notes ni ton nom.', '#/bilan'],
  ] },
  { v: '1.58', d: '2026-12-18', t: 'Jeux', items: [
    ['game', 'Duel de courbes', 'Trouve la fonction qui touche l’adversaire, contre Epsi ou un camarade.', '#/jeux?game=courbes'],
  ] },
];
