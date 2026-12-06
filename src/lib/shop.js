// Boutique : la monnaie HX se gagne en travaillant et se dépense en cosmétiques.
// Les gains sont recalculés à partir de l'historique (comme l'XP) : rien à tricher,
// et tout reste cohérent entre appareils. Seuls les achats sont enregistrés.
import { isCard, isSuccess } from './game.js';

export const CATEGORIES = [
  { id: 'accent', name: 'Couleurs de l’appli', desc: 'La couleur principale des boutons, liens et graphiques.' },
  { id: 'flame', name: 'Flammes', desc: 'Remplace la flamme de série (qui change d’habitude avec le nombre de jours).' },
  { id: 'bg', name: 'Fonds', desc: 'Un motif discret en fond d’écran.' },
  { id: 'card', name: 'Style des cartes', desc: 'L’apparence des cartes de révision.' },
  { id: 'confetti', name: 'Célébrations', desc: 'Ce qui pleut quand tu termines une séance.' },
  { id: 'title', name: 'Titres', desc: 'Affiché sous le bonjour, sur l’écran d’accueil.' },
];

/** Objets consommables (achetables plusieurs fois). */
export const FREEZE_ITEM = { id: 'freeze', cat: 'freeze', name: 'Gel de série', price: 200, desc: 'Protège ta flamme un jour où tu ne peux pas travailler. Utilisé automatiquement.' };

export const ITEMS = [
  // couleurs : [clair, clair 2, doux clair, sombre, sombre 2, doux sombre]
  { id: 'accent:night', cat: 'accent', name: 'Bleu nuit', price: 0, colors: ['#1f3a7a', '#3a5fb0', '#e2e8f5', '#8fb0f5', '#b9cdfa', '#1e3266'] },
  { id: 'accent:emerald', cat: 'accent', name: 'Émeraude', price: 150, colors: ['#17694f', '#25906d', '#dcf1e8', '#6fd3a8', '#a5e8cb', '#143f34'] },
  { id: 'accent:ocean', cat: 'accent', name: 'Océan', price: 150, colors: ['#0b5f7d', '#1688ad', '#dbeff6', '#7fd0ec', '#b3e5f6', '#123d52'] },
  { id: 'accent:amethyst', cat: 'accent', name: 'Améthyste', price: 150, colors: ['#53359c', '#7656c9', '#ebe5f8', '#b9a3f5', '#d6c9fb', '#2f2560'] },
  { id: 'accent:coral', cat: 'accent', name: 'Corail', price: 150, colors: ['#a63d28', '#cf5a40', '#f9e3dc', '#ff9e85', '#ffc5b5', '#4a2421'] },
  { id: 'accent:raspberry', cat: 'accent', name: 'Framboise', price: 200, colors: ['#97234f', '#c13a6d', '#f8e0ea', '#f59ac0', '#f9c3da', '#4a1f36'] },
  { id: 'accent:graphite', cat: 'accent', name: 'Graphite', price: 200, colors: ['#2b313c', '#4a5263', '#e6e8ec', '#c8ced8', '#e1e5eb', '#2a3142'] },
  { id: 'accent:aurum', cat: 'accent', name: 'Or massif', price: 3000, gold: true, desc: 'Boutons et liens en or véritable (ou presque), avec un reflet qui passe de temps en temps.', colors: ['#8a6410', '#b8860b', '#f7ecc8', '#f3c94f', '#ffe08a', '#4d3c10'] },
  { id: 'accent:gold', cat: 'accent', name: 'Moutarde', price: 300, colors: ['#7d5a0c', '#a87b16', '#f5ecd4', '#f0c35a', '#f7da94', '#4a3a14'] },

  { id: 'flame:default', cat: 'flame', name: 'Évolutive', price: 0, desc: 'Change de couleur avec ta série.' },
  { id: 'flame:blue', cat: 'flame', name: 'Flamme bleue', price: 250, colors: ['#62b0ff', '#1e5fd6', '#d6ebff'] },
  { id: 'flame:green', cat: 'flame', name: 'Flamme émeraude', price: 250, colors: ['#5ee6a8', '#12936a', '#dcfff0'] },
  { id: 'flame:purple', cat: 'flame', name: 'Flamme améthyste', price: 300, colors: ['#cfa6ff', '#7a3fe0', '#f2e7ff'] },
  { id: 'flame:ice', cat: 'flame', name: 'Flamme de glace', price: 350, colors: ['#c9f6ff', '#4aa9e0', '#ffffff'] },
  { id: 'flame:gold', cat: 'flame', name: 'Flamme ambrée', price: 500, colors: ['#ffe28f', '#de9b14', '#fff7d9'] },
  { id: 'flame:aurum', cat: 'flame', name: 'Flamme d’or pur', price: 5000, gold: true, desc: 'Une flamme en or fondu qui scintille.', colors: ['#fff1a8', '#d79a00', '#fffbe6'], sparkle: true },
  { id: 'flame:rainbow', cat: 'flame', name: 'Flamme arc-en-ciel', price: 800, colors: ['#ff7ab8', '#7a5cff', '#ffe9a8'], rainbow: true },

  { id: 'bg:none', cat: 'bg', name: 'Uni', price: 0 },
  { id: 'bg:graph', cat: 'bg', name: 'Papier quadrillé', price: 120 },
  { id: 'bg:lined', cat: 'bg', name: 'Copie double', price: 120 },
  { id: 'bg:stars', cat: 'bg', name: 'Ciel étoilé', price: 200 },
  { id: 'bg:aurora', cat: 'bg', name: 'Aurore', price: 250 },
  { id: 'bg:blueprint', cat: 'bg', name: 'Plan d’ingénieur', price: 300 },
  { id: 'bg:gilded', cat: 'bg', name: 'Feuille d’or', price: 4000, gold: true, desc: 'Un fond doré, comme une page enluminée.' },

  { id: 'card:default', cat: 'card', name: 'Classique', price: 0 },
  { id: 'card:notebook', cat: 'card', name: 'Cahier', price: 150 },
  { id: 'card:kraft', cat: 'card', name: 'Papier kraft', price: 150 },
  { id: 'card:slate', cat: 'card', name: 'Ardoise', price: 200 },
  { id: 'card:neon', cat: 'card', name: 'Néon', price: 300 },
  { id: 'card:gold', cat: 'card', name: 'Carte d’or', price: 3500, gold: true, desc: 'Cartes de révision bordées d’or, avec un reflet quand tu les retournes.' },

  { id: 'confetti:default', cat: 'confetti', name: 'Confettis', price: 0 },
  { id: 'confetti:stars', cat: 'confetti', name: 'Étoiles', price: 150, emojis: ['⭐', '✨', '🌟'] },
  { id: 'confetti:snow', cat: 'confetti', name: 'Flocons', price: 150, emojis: ['❄️', '❅', '❆'] },
  { id: 'confetti:hearts', cat: 'confetti', name: 'Cœurs', price: 150, emojis: ['💖', '💜', '💙', '🧡'] },
  { id: 'confetti:uk', cat: 'confetti', name: 'God save the colle', price: 200, emojis: ['🇬🇧', '🇺🇸', '☕', '💂'] },
  { id: 'confetti:rockets', cat: 'confetti', name: 'Fusées', price: 200, emojis: ['🚀', '🛰️', '🪐'] },
  { id: 'confetti:maths', cat: 'confetti', name: 'Pluie de maths', price: 250, symbols: ['∑', '∫', 'π', '√', '∞', '∂', 'λ', 'ε', '∀', '∃'] },
  { id: 'confetti:gold', cat: 'confetti', name: 'Pluie d’or', price: 3000, gold: true, desc: 'Des pièces d’or et des paillettes à chaque séance terminée.', emojis: ['🪙', '✨', '🏆', '👑', '💛'] },

  { id: 'title:none', cat: 'title', name: 'Aucun', price: 0 },
  { id: 'title:taupin', cat: 'title', name: 'Taupin·e', price: 80 },
  { id: 'title:engineer', cat: 'title', name: 'Ingénieur·e en herbe', price: 120 },
  { id: 'title:khube', cat: 'title', name: 'Khûbe en devenir', price: 150 },
  { id: 'title:colle', cat: 'title', name: 'Star des colles', price: 200 },
  { id: 'title:integrals', cat: 'title', name: 'Maître·sse des intégrales', price: 250 },
  { id: 'title:polyglot', cat: 'title', name: 'Polyglotte', price: 250 },
  { id: 'title:keeper', cat: 'title', name: 'Gardien·ne de la flamme', price: 400 },
  { id: 'title:legend', cat: 'title', name: 'Légende de la prépa', price: 1000 },
  { id: 'title:golden', cat: 'title', name: 'Taupin·e en or', price: 6000, gold: true },
  { id: 'title:x', cat: 'title', name: 'Future recrue de l’X', price: 8000, gold: true },
  { id: 'title:emperor', cat: 'title', name: 'Empereur·rice des colles', price: 12000, gold: true },
];

export const ITEM_BY_ID = Object.fromEntries([...ITEMS, FREEZE_ITEM].map((i) => [i.id, i]));

/** Jours d'achat des gels de série (pris en compte dans le calcul de la flamme). */
export const boughtFreezeDays = (purchases) => (purchases || []).filter((p) => !p.deleted && p.item === 'freeze').map((p) => p.day).filter(Boolean);
export const DEFAULT_EQUIP = { accent: 'accent:night', flame: 'flame:default', bg: 'bg:none', card: 'card:default', confetti: 'confetti:default', title: 'title:none' };

export const WELCOME_HX = 50;
/** Mode concentration : 1 HX toutes les 5 minutes (cumulées, même les séances interrompues). */
export const FOCUS_MIN_PER_HX = 5;
export const focusMinutes = (focus) => (focus || []).reduce((a, f) => a + (f.deleted ? 0 : f.min || 0), 0);
export const focusHx = (focus) => Math.floor(focusMinutes(focus) / FOCUS_MIN_PER_HX);

/** Gains (détaillés) à partir de l'historique, des séries, des badges et des colles. */
export function hxEarnings({ logs, game, badges, colles, challenges, focus }) {
  let ex = 0, cards = 0;
  for (const l of logs) {
    if (isCard(l)) cards++;
    else ex += isSuccess(l) ? ((l.stars || 0) >= 4 ? 3 : 2) : 1;
  }
  const rows = [
    { label: 'Cadeau de bienvenue', hx: WELCOME_HX },
    { label: 'Exercices (2 par réussite, 3 si ★★★★, 1 sinon)', hx: ex },
    { label: 'Cartes révisées (1 pour 5 cartes)', hx: Math.floor(cards / 5) },
    { label: 'Jours de flamme (2 par jour)', hx: (game?.active?.size || 0) * 2 },
    { label: 'Semaines complètes (10 chacune)', hx: (game?.milestones || 0) * 10 },
    { label: 'Badges (15 chacun)', hx: (badges?.length || 0) * 15 },
    { label: 'Colles (10 par simulation, 5 par colle notée)', hx: (colles || []).filter((c) => !c.deleted && c.kind !== 'exam' && c.kind !== 'demo').reduce((a, c) => a + (c.kind === 'real' ? 5 : 10), 0) },
    { label: 'Épreuves chronométrées (10 chacune)', hx: (colles || []).filter((c) => !c.deleted && c.kind === 'exam').length * 10 },
    { label: 'Mode concentration (1 toutes les 5 minutes)', hx: focusHx(focus) },
    { label: `Défis de la semaine (${challenges?.completed || 0} réussis)`, hx: challenges?.earned || 0 },
  ];
  return { rows, total: rows.reduce((a, r) => a + r.hx, 0) };
}

export function hxState({ logs, game, badges, kv, challenges }) {
  const earned = hxEarnings({ logs, game, badges, colles: kv.colles, challenges, focus: kv.focus });
  const purchases = (kv.purchases || []).filter((p) => !p.deleted);
  const spent = purchases.reduce((a, p) => a + (p.price || 0), 0);
  const owned = new Set([...ITEMS.filter((i) => i.price === 0).map((i) => i.id), ...purchases.filter((p) => p.item !== 'freeze').map((p) => p.item)]);
  return { earned: earned.total, rows: earned.rows, spent, balance: earned.total - spent, owned };
}

export function equipped(settings, cat) {
  const id = settings?.cosmetics?.[cat];
  return ITEM_BY_ID[id] || ITEM_BY_ID[DEFAULT_EQUIP[cat]];
}
