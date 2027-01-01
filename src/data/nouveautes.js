// Page « Quoi de neuf » : les versions qui changent quelque chose à l'écran, la plus récente d'abord.
// À compléter à chaque publication (un test vérifie que la version en cours y est).
export const NEWS = [
  { v: '1.82', d: '2027-01-01', t: 'La discussion de classe réparée', items: [
    ['chat', 'Elle défile de nouveau sur téléphone', 'Tu arrives sur le dernier message, et la zone d’écriture reste toujours à l’écran, même clavier ouvert.', '#/classe'],
  ] },
  { v: '1.81', d: '2027-01-01', t: 'Des fiches complètes pour chaque œuvre', items: [
    ['book', '260 fiches réécrites en entier', 'Le contexte, l’histoire racontée du début à la fin, l’idée expliquée, un passage à dire en colle et une objection : les 300 œuvres sont au même niveau.', '#/culture'],
    ['palette', 'La carte mène à de vraies fiches', 'Touche n’importe quelle œuvre de la carte : tu la connais assez pour en parler après l’avoir lue.', '#/culture/carte'],
  ] },
  { v: '1.80', d: '2026-12-31', t: 'La carte des thèmes', items: [
    ['palette', 'Une carte mentale de la culture générale', 'Une cinquantaine de sujets de colle, et les œuvres reliées à chacun. Touche une œuvre : sa fiche s’ouvre.', '#/culture/carte'],
    ['book', '35 grandes œuvres de plus', 'Phèdre, Le Père Goriot, Faust, Blade Runner, Le Radeau de la Méduse… : il y en a 210 à connaître.', '#/culture'],
    ['star', '90 œuvres pour aller plus loin', 'Elles restent à part, et rejoignent tes thèmes quand tu as appris les 210 premières.', '#/culture'],
  ] },
  { v: '1.79', d: '2026-12-31', t: 'Epsilon à la taille de ton écran', items: [
    ['check', 'Fini les trous sur ordinateur', 'Chaque page remplit la fenêtre et se range en plusieurs colonnes. Le texte grandit un peu sur les grands écrans.', '#/outils'],
    ['chat', 'La classe à côté de la discussion', 'Sur grand écran, tu vois le classement de la semaine et qui est en ligne sans quitter le chat.', '#/classe'],
  ] },
  { v: '1.78', d: '2026-12-31', t: 'Gemini en un seul collage', items: [
    ['sparkle', 'Sur ordinateur, tout est copié d’un coup', 'La consigne et l’énoncé partent dans une seule image : Ctrl+V dans Gemini, et c’est tout.', '#/session'],
    ['check', 'Avec une clé Gemini, plus rien à coller', 'Un appui sur le bouton, et la correction s’affiche toute seule dans Epsilon.', '#/settings'],
  ] },
  { v: '1.77', d: '2026-12-29', t: 'Culture générale', items: [
    ['palette', '175 œuvres à apprendre', 'Livres, films, tableaux, musique : une fiche claire pour chacune, rangée par thème de colle.', '#/culture'],
    ['target', 'Des questions pour les retenir', 'Une œuvre apprise entre dans ton test. Si tu te trompes, elle revient le lendemain.', '#/culture/test'],
    ['mic', 'S’entraîner à l’oral', 'Raconter une œuvre en une minute, ou trouver des références pour une question de colle.', '#/culture/test'],
  ] },
  { v: '1.76', d: '2026-12-28', t: 'Des chapitres plus variés', items: [
    ['refresh', 'Tous tes chapitres à tour de rôle', 'La séance du jour ne reste plus bloquée sur le même chapitre, même avec un DS ou une mauvaise note.', '#/session'],
    ['gear', 'À toi de choisir', '« Variés » ou « Récents d’abord », dans Réglages → Révisions et colles.', '#/settings?p=revisions'],
  ] },
  { v: '1.75', d: '2026-12-28', t: 'Des cartes à volonté', items: [
    ['cards', 'Continue autant que tu veux', 'Nouvelles cartes, déjà vues ou les deux : dans tous les paquets, même une fois les cartes du jour finies.', '#/deck/anglais'],
    ['check', 'Un compteur de cartes sues plus juste', 'Une carte est « sue » dès que ta dernière réponse est « Bien » ou « Facile ».'],
  ] },
  { v: '1.74', d: '2026-12-27', t: 'Moins d’exercices à refaire', items: [
    ['calendar', 'Des écarts bien plus longs', 'Réussi : retour dans 2 semaines environ, puis 6 semaines, puis 4 mois. Facile : 6 semaines, puis 6 mois. Raté : demain.'],
    ['refresh', 'Plus de nouveaux exercices', 'Les révisions ne prennent plus toute la séance du jour. Tes anciens exercices suivent déjà ce nouveau rythme.', '#/session'],
  ] },
  { v: '1.73', d: '2026-12-25', t: 'Les nouveautés à l’ouverture', items: [
    ['bell', 'Ce qui a changé, tout de suite', 'Après une mise à jour, cette fenêtre s’ouvre une seule fois. OK ou la croix, et c’est parti.'],
    ['home', 'Accueil plus harmonieux', '« À faire maintenant » a les mêmes couleurs que le reste de la page.', '#/'],
  ] },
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

const num = (v) => { const [a, b] = String(v).split('.').map(Number); return a * 1000 + (b || 0); };
/** Ce qui est arrivé après la version `seen` (sans version connue : depuis la 1.71, celle d'avant cette annonce). */
export const newsSince = (seen, news = NEWS) => news.filter((n) => num(n.v) > num(seen || '1.71'));
