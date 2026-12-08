// Boutique : la monnaie HX se gagne en travaillant et se dépense en cosmétiques.
// Les gains sont recalculés à partir de l'historique (comme l'XP) : rien à tricher,
// et tout reste cohérent entre appareils. Seuls les achats sont enregistrés.
import { isCard, isSuccess } from './game.js';
import { gamesHx, GAMES_HX_DAY } from './games.js';

export const CATEGORIES = [
  { id: 'accent', name: 'Couleurs de l’appli', desc: 'La couleur principale des boutons, liens et graphiques.' },
  { id: 'flame', name: 'Flammes', desc: 'Remplace la flamme de série (qui change d’habitude avec le nombre de jours).' },
  { id: 'bg', name: 'Fonds', desc: 'Un motif discret en fond d’écran.' },
  { id: 'card', name: 'Style des cartes', desc: 'L’apparence des cartes de révision.' },
  { id: 'confetti', name: 'Célébrations', desc: 'Ce qui pleut quand tu termines une séance.' },
  { id: 'title', name: 'Titres', desc: 'Affiché sous le bonjour, sur l’écran d’accueil, et sur ton profil.' },
  { id: 'mhat', name: 'Chapeaux de ta mascotte', desc: 'Ta mascotte les porte partout : accueil, fins de séance, et sur ton profil.', mascot: true },
  { id: 'macc', name: 'Accessoires de ta mascotte', desc: 'Lunettes, écharpe, nœud pap’… à combiner avec un chapeau.', mascot: true },
  { id: 'pbg', name: 'Fonds de profil', desc: 'La grande bannière en haut de ton profil, vue par toute la classe.', profile: true },
  { id: 'frame', name: 'Cadres d’avatar', desc: 'Autour de ta photo : sur ton profil, dans le chat et dans le classement.', profile: true },
  { id: 'namefx', name: 'Couleur du pseudo', desc: 'La couleur de ton nom dans le chat, le classement et sur ton profil.', profile: true },
  { id: 'showcase', name: 'Vitrines de succès', desc: 'Combien de badges tu exposes sur ton profil (tu choisis lesquels).', profile: true },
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

  // ---- profil (visible par la classe) ----
  { id: 'pbg:none', cat: 'pbg', name: 'Sobre', price: 0 },
  { id: 'pbg:dusk', cat: 'pbg', name: 'Crépuscule', price: 150 },
  { id: 'pbg:ocean', cat: 'pbg', name: 'Grand large', price: 150 },
  { id: 'pbg:forest', cat: 'pbg', name: 'Forêt', price: 150 },
  { id: 'pbg:chalk', cat: 'pbg', name: 'Tableau noir', price: 250, desc: 'Des formules à la craie, comme en amphi.' },
  { id: 'pbg:blueprint', cat: 'pbg', name: 'Plan d’ingénieur', price: 250 },
  { id: 'pbg:sakura', cat: 'pbg', name: 'Cerisiers', price: 300 },
  { id: 'pbg:nebula', cat: 'pbg', name: 'Nébuleuse', price: 450, desc: 'Une nébuleuse qui ondule lentement.' },
  { id: 'pbg:embers', cat: 'pbg', name: 'Braises', price: 600, desc: 'Des braises qui montent doucement.' },
  { id: 'pbg:aurum', cat: 'pbg', name: 'Salle du trône', price: 4500, gold: true, desc: 'Une bannière d’or et de velours, avec un reflet qui passe.' },

  { id: 'frame:none', cat: 'frame', name: 'Aucun', price: 0 },
  { id: 'frame:silver', cat: 'frame', name: 'Argent', price: 120 },
  { id: 'frame:mint', cat: 'frame', name: 'Menthe', price: 120 },
  { id: 'frame:ice', cat: 'frame', name: 'Givre', price: 200 },
  { id: 'frame:flame', cat: 'frame', name: 'Anneau de feu', price: 350, desc: 'Une couronne de flammes autour de ta photo.' },
  { id: 'frame:neon', cat: 'frame', name: 'Néon', price: 350 },
  { id: 'frame:laurel', cat: 'frame', name: 'Lauriers', price: 500, desc: 'Pour les vainqueurs du classement.' },
  { id: 'frame:rainbow', cat: 'frame', name: 'Prisme', price: 700, desc: 'Un anneau arc-en-ciel qui tourne.' },
  { id: 'frame:aurum', cat: 'frame', name: 'Couronne d’or', price: 5000, gold: true, desc: 'Un anneau d’or qui scintille, et une couronne.' },

  { id: 'name:default', cat: 'namefx', name: 'Par défaut', price: 0 },
  { id: 'name:flame', cat: 'namefx', name: 'Flamme', price: 150, color: '#e8613c' },
  { id: 'name:ocean', cat: 'namefx', name: 'Océan', price: 150, color: '#1688ad' },
  { id: 'name:emerald', cat: 'namefx', name: 'Émeraude', price: 150, color: '#17885f' },
  { id: 'name:violet', cat: 'namefx', name: 'Violet', price: 150, color: '#7656c9' },
  { id: 'name:sunset', cat: 'namefx', name: 'Coucher de soleil', price: 400, gradient: 'linear-gradient(90deg,#ff7a59,#d65f86,#7c68d4)' },
  { id: 'name:rainbow', cat: 'namefx', name: 'Arc-en-ciel', price: 600, gradient: 'linear-gradient(90deg,#e8613c,#e3a234,#2f9e74,#3a85cf,#7c68d4)' },
  { id: 'name:gold', cat: 'namefx', name: 'Lettres d’or', price: 3500, gold: true, desc: 'Ton nom en lettres d’or, partout dans la classe.' },

  // ---- mascotte ----
  { id: 'mhat:none', cat: 'mhat', name: 'Tête nue', price: 0 },
  { id: 'mhat:beret', cat: 'mhat', name: 'Béret', price: 120 },
  { id: 'mhat:cap', cat: 'mhat', name: 'Casquette', price: 120 },
  { id: 'mhat:flower', cat: 'mhat', name: 'Fleur', price: 150 },
  { id: 'mhat:chef', cat: 'mhat', name: 'Toque', price: 200 },
  { id: 'mhat:santa', cat: 'mhat', name: 'Bonnet de Noël', price: 200 },
  { id: 'mhat:grad', cat: 'mhat', name: 'Mortier de diplômé', price: 350, desc: 'Pour la remise des diplômes… dans quelques années.' },
  { id: 'mhat:wizard', cat: 'mhat', name: 'Chapeau de magicien', price: 450, desc: 'Les intégrales n’ont plus de secret.' },
  { id: 'mhat:crown', cat: 'mhat', name: 'Couronne royale', price: 2500, gold: true, desc: 'Une couronne d’or pour ta mascotte.' },
  { id: 'macc:none', cat: 'macc', name: 'Aucun', price: 0 },
  { id: 'macc:glasses', cat: 'macc', name: 'Lunettes rondes', price: 100 },
  { id: 'macc:bow', cat: 'macc', name: 'Nœud papillon', price: 100 },
  { id: 'macc:mustache', cat: 'macc', name: 'Moustache', price: 120 },
  { id: 'macc:scarf', cat: 'macc', name: 'Écharpe', price: 150 },
  { id: 'macc:headphones', cat: 'macc', name: 'Casque audio', price: 200 },
  { id: 'macc:goggles', cat: 'macc', name: 'Lunettes de labo', price: 250 },
  { id: 'macc:medal', cat: 'macc', name: 'Médaille', price: 400 },

  { id: 'showcase:3', cat: 'showcase', name: '3 badges', price: 0, slots: 3 },
  { id: 'showcase:6', cat: 'showcase', name: '6 badges', price: 300, slots: 6 },
  { id: 'showcase:all', cat: 'showcase', name: 'Tous les badges', price: 900, slots: 99, desc: 'Expose tous tes succès, avec ton record de flamme mis en avant.' },
];

/** Cosmétiques de saison : un cadre et un titre par mois, réservés au podium de la saison. */
export const SEASON_COSMETICS = [
  { m: 1, frame: 'Couronne de givre', title: 'Roi·Reine du givre ❄️' },
  { m: 2, frame: 'Cœur de Cupidon', title: 'Cœur ardent 💘' },
  { m: 3, frame: 'Bourgeons', title: 'Pousse prometteuse 🌱' },
  { m: 4, frame: 'Fleurs de cerisier', title: 'Fleur de cerisier 🌸' },
  { m: 5, frame: 'Marguerites', title: 'Porte-bonheur de mai 🌼' },
  { m: 6, frame: 'Solstice', title: 'Enfant du soleil ☀️' },
  { m: 7, frame: 'Lagon', title: 'Roi·Reine de l’été 🏖️' },
  { m: 8, frame: 'Tournesols', title: 'Tournesol de la prépa 🌻' },
  { m: 9, frame: 'Feuilles de la rentrée', title: 'Major de la rentrée 🍂' },
  { m: 10, frame: 'Citrouille', title: 'Sorcier·e des intégrales 🎃' },
  { m: 11, frame: 'Érable', title: 'Gardien·ne de l’automne 🍁' },
  { m: 12, frame: 'Étoile du sapin', title: 'Étoile de décembre 🎄' },
];
const mm = (m) => String(m).padStart(2, '0');
export const seasonItemIds = (m) => [`frame:s${mm(m)}`, `title:s${mm(m)}`];
for (const c of SEASON_COSMETICS) {
  ITEMS.push({ id: `frame:s${mm(c.m)}`, cat: 'frame', name: c.frame, price: null, season: c.m });
  ITEMS.push({ id: `title:s${mm(c.m)}`, cat: 'title', name: c.title, price: null, season: c.m });
}
/** Mois (1–12) dont on a gagné les cosmétiques (podium de la saison, n'importe quelle année). */
export function seasonMonthsWon(seasons) {
  return new Set((seasons || []).filter((x) => !x.deleted && x.rank && x.rank <= 3 && x.month).map((x) => Number(x.month.slice(5, 7))));
}

export const ITEM_BY_ID = Object.fromEntries([...ITEMS, FREEZE_ITEM].map((i) => [i.id, i]));

/** Jours d'achat des gels de série (pris en compte dans le calcul de la flamme). */
export const boughtFreezeDays = (purchases) => (purchases || []).filter((p) => !p.deleted && p.item === 'freeze').map((p) => p.day).filter(Boolean);
export const DEFAULT_EQUIP = { accent: 'accent:night', flame: 'flame:default', bg: 'bg:none', card: 'card:default', confetti: 'confetti:default', title: 'title:none', pbg: 'pbg:none', frame: 'frame:none', namefx: 'name:default', showcase: 'showcase:3', mhat: 'mhat:none', macc: 'macc:none' };
/** Cosmétiques visibles sur le profil (publiés pour la classe). */
export const PROFILE_CATS = ['pbg', 'frame', 'namefx', 'showcase', 'title', 'flame', 'mhat', 'macc'];

export const WELCOME_HX = 50;
/** Mode concentration : 1 HX toutes les 5 minutes (cumulées, même les séances interrompues). */
export const FOCUS_MIN_PER_HX = 5;
export const focusMinutes = (focus) => (focus || []).reduce((a, f) => a + (f.deleted ? 0 : f.min || 0), 0);
export const focusHx = (focus) => Math.floor(focusMinutes(focus) / FOCUS_MIN_PER_HX);

/** Gains (détaillés) à partir de l'historique, des séries, des badges et des colles. */
/** Gammes et quiz express : 1 HX pour 5 bonnes réponses, au plus 20 HX par jour. */
export const GAMME_HX_DAY = 20;
export function gammesHx(gammes) {
  const perDay = new Map();
  for (const g of gammes || []) if (!g.deleted) perDay.set(g.day, (perDay.get(g.day) || 0) + (g.ok || 0));
  let hx = 0;
  for (const ok of perDay.values()) hx += Math.min(GAMME_HX_DAY, Math.floor(ok / 5));
  return hx;
}

export function hxEarnings({ logs, game, badges, colles, challenges, focus, seasons, gammes, games, fair }) {
  let ex = 0, cards = 0;
  if (fair) ({ exHx: ex, cardsOk: cards } = fair);
  else for (const l of logs) {
    if (isCard(l)) cards++;
    else ex += isSuccess(l) ? ((l.stars || 0) >= 4 ? 3 : 2) : 1;
  }
  const live = (colles || []).filter((c) => !c.deleted);
  const rows = [
    { label: 'Cadeau de bienvenue', hx: WELCOME_HX },
    { label: 'Exercices (2 par réussite, 3 si ★★★★, 1 sinon)', hx: ex },
    { label: 'Cartes révisées (1 pour 5 cartes)', hx: Math.floor(cards / 5) },
    { label: 'Jours de flamme (2 par jour)', hx: (game?.active?.size || 0) * 2 },
    { label: 'Semaines complètes (10 chacune)', hx: (game?.milestones || 0) * 10 },
    { label: 'Badges (15 chacun)', hx: (badges?.length || 0) * 15 },
    { label: 'Colles (10 par simulation, 5 par colle notée)', hx: fair ? fair.colleHx : live.filter((c) => c.kind !== 'exam' && c.kind !== 'demo').reduce((a, c) => a + (c.kind === 'real' ? 5 : 10), 0) },
    { label: 'Épreuves chronométrées (10 chacune)', hx: fair ? fair.examHx : live.filter((c) => c.kind === 'exam').length * 10 },
    { label: 'Mode concentration (1 toutes les 5 minutes)', hx: fair ? Math.floor(fair.focusMin / FOCUS_MIN_PER_HX) : focusHx(focus) },
    { label: `Défis de la semaine (${challenges?.completed || 0} réussis)`, hx: challenges?.earned || 0 },
    { label: `Gammes et quiz express (1 pour 5 bonnes réponses, ${GAMME_HX_DAY} max par jour)`, hx: gammesHx(gammes) },
    { label: `Jeux (défi du jour, jeux solo : ${GAMES_HX_DAY} max par jour)`, hx: gamesHx(games) },
    { label: 'Saisons de la classe (podium et participation)', hx: (seasons || []).filter((x) => !x.deleted).reduce((a, x) => a + (x.hx || 0), 0) },
  ];
  if (fair?.hxPenalty) rows.push({ label: `Pénalités fair-play (${fair.penalties.length} journée${fair.penalties.length > 1 ? 's' : ''} suspecte${fair.penalties.length > 1 ? 's' : ''})`, hx: -fair.hxPenalty, penalty: true });
  return { rows, total: rows.reduce((a, r) => a + r.hx, 0) };
}

export function hxState({ logs, game, badges, kv, challenges, fair = null }) {
  const earned = hxEarnings({ logs, game, badges, colles: kv.colles, challenges, focus: kv.focus, seasons: kv.seasons, gammes: kv.gammes, games: kv.games, fair });
  const purchases = (kv.purchases || []).filter((p) => !p.deleted);
  const spent = purchases.reduce((a, p) => a + (p.price || 0), 0);
  const owned = new Set([...ITEMS.filter((i) => i.price === 0).map((i) => i.id), ...purchases.filter((p) => p.item !== 'freeze').map((p) => p.item)]);
  for (const m of seasonMonthsWon(kv.seasons)) seasonItemIds(m).forEach((id) => owned.add(id));
  return { earned: earned.total, rows: earned.rows, spent, balance: earned.total - spent, owned };
}

export function equipped(settings, cat) {
  const id = settings?.cosmetics?.[cat];
  return ITEM_BY_ID[id] || ITEM_BY_ID[DEFAULT_EQUIP[cat]];
}
