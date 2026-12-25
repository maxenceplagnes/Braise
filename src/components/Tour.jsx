// Visite guidée : fait le tour de toutes les fonctionnalités en mettant en
// lumière l'endroit concerné, page par page. On peut la passer à tout moment
// et la relancer depuis les Réglages (ou la recherche). Elle se lance seule au
// premier lancement de l’appli installée, pas sur le site dans le navigateur.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isStandalone } from '../lib/install.js';
import { getState } from '../lib/store.js';
import { syncAvailable } from '../lib/sync.js';
import { Icon } from './Icon.jsx';

const KEY = 'braise-tour';
// Lancement automatique : seulement au premier lancement de l'appli installée
// (écran d'accueil, plein écran), jamais sur le site ouvert dans le navigateur.
const APP_KEY = 'braise-tour-app';
const subs = new Set();
/** Lance la visite guidée depuis n'importe où. */
export const startTour = () => subs.forEach((f) => f(0));
export const tourDone = () => !!localStorage.getItem(KEY);

const STEPS = [
  { route: '#/', icon: '🔥', title: 'Bienvenue sur Epsilon !',
    text: 'Petit tour de l’appli en 3 minutes pour découvrir tout ce qu’elle sait faire. Tu peux passer à tout moment, et revoir ce tutoriel dans les Réglages.' },
  { route: '#/', sel: ['.hero'], icon: '🔥', title: 'Ta flamme', skipIf: () => document.documentElement.dataset.sober === '1',
    text: 'Fais au moins un exercice ou 5 cartes chaque jour pour entretenir ta série : la flamme change de couleur avec le temps. Les gels ❄️ la protègent si tu rates un jour ; les HX 🪙 se gagnent en travaillant.' },
  { route: '#/', sel: ['.mascot-card'], icon: '✨', title: 'Epsi, ta mascotte', skipIf: () => document.documentElement.dataset.sober === '1',
    text: 'Il t’encourage, réagit à ton travail et grandit avec ton niveau : Étincelle, Flammèche, Flamme… jusqu’au Phénix. Touche-le pour le voir de près et changer son nom ; habille-le dans la boutique.' },
  { route: '#/', sel: ['.goal-card'], icon: '▶️', title: 'La séance du jour',
    text: 'Chaque jour, matière par matière, Epsilon te propose les exercices à revoir puis de nouveaux exercices des chapitres « au programme ». L’objectif n’est pas une limite : « Un de plus » en ajoute à volonté.' },
  { route: '#/library', sel: ['.page-head .btn.primary', '.nav a[href="#/library"]'], icon: '📚', title: 'Tes fiches',
    text: 'Importe les PDF de tes cours, fiches de TD et corrigés : Epsilon découpe tout seul les exercices, leurs étoiles, les indications, les corrections et les encadrés du cours. Sur ordinateur, tu peux aussi glisser-déposer les PDF n’importe où.' },
  { route: '#/library', sel: ['.chapter-grid', '.nav a[href="#/library"]'], icon: '🧠', title: 'Dans chaque chapitre',
    text: 'Exercices avec étoiles et statut, encadrés du cours, carte mentale, impression en A4, et un bouton Gemini pour obtenir un corrigé quand ta fiche n’en a pas. Sous chaque exercice, « Photo de ma copie » te permet de comparer ta rédaction au corrigé.' },
  { route: '#/outils?s=maths', sel: ['.nav a[href="#/outils"]', '.ol-tabs'], icon: '🧰', title: 'Outils par matière',
    text: 'Au centre de la barre : tout ce qu’il faut pour travailler, rangé par matière (tes cartes de révision en tête de chaque matière) : épreuves chronométrées, concours blanc, QCM, gammes, méthodes déclic, thème et synthèse d’anglais, dissertation, Python… Choisis la matière en haut (la pastille compte les cartes à revoir) ; l’onglet « Tout » regroupe planning, notes et jeux.' },
  { route: '#/outils?s=maths', sel: ['.ol-decks', '.ol-tabs button.on'], icon: '🃏', title: 'Cartes de révision',
    text: 'En haut de chaque matière dans Outils : les définitions, théorèmes et lois de tes cours deviennent des questions précises, reproposées juste avant que tu les oublies (répétition espacée). Avec en plus tout le vocabulaire et la grammaire d’anglais.' },
  { route: '#/outils?s=maths', sel: ['.main a[href="#/qcm"]'], icon: '☑️', title: 'QCM de cours',
    text: 'Des sujets au format des QCM du prof, avec des questions inédites à chaque fois : 10 questions par chapitre (et pour chaque chapitre que tu importes, même sans QCM du prof), une seule bonne réponse sur quatre, barème +2 / −2/3, note sur 20 et corrigé commenté. Chrono facultatif.' },
  { route: '#/outils?s=maths', sel: ['.main a[href^="#/gammes"]'], icon: '⚡', title: 'Gammes de calcul',
    text: 'Des séries chronométrées de calculs générés à l’infini (dérivées, primitives, limites, DL, complexes…) et, côté physique, unités, ordres de grandeur et constantes. Idéal pour 5 minutes entre deux cours.' },
  { route: '#/colles', sel: ['.nav a[href="#/colles"]'], icon: '🎤', title: 'Colles',
    text: 'Maths : le programme de la semaine et ses démonstrations (il passe à la semaine suivante dès le samedi). Physique-chimie : de vraies questions de cours et des exercices de tes fiches. Anglais : un article du jour et sa fiche de colle. Français : un texte et sa question. Tu peux t’enregistrer et simuler la colle chronométrée.' },
  { route: '#/planning', sel: ['.nav a[href="#/planning"]', '.main .page-head'], icon: '📅', title: 'Planning',
    text: 'Ton colloscope, les DS et tes propres tâches, semaine par semaine. « Ajouter à mon agenda » les envoie dans Google Agenda ou le Calendrier de ton téléphone. Sur l’accueil, le bouton calendrier montre ce qui t’attend aujourd’hui.' },
  { route: '#/planning', sel: ['.plan-chips a[href="#/edt"]'], icon: '🗓️', title: 'Ton emploi du temps',
    text: 'Ajoute tes cours une fois pour toutes, à la main ou d’une simple photo (lue par Gemini), avec les semaines A et B. Ils s’affichent ensuite chaque semaine dans le planning, sauf pendant les vacances et les jours fériés.' },
  { route: '#/classe', sel: ['.nav a[href="#/classe"]', '.chat-head'], icon: '🎒', title: 'Ta classe', skipIf: () => !getState().kv.settings.classCode,
    text: 'Une fois dans une classe : la discussion (réponses, réactions, @mentions, formules, fiches, sondages), le classement de la semaine et la saison du mois, et les membres. Touche le nom de la classe pour son code et l’invitation ; touche la photo de quelqu’un pour voir son profil.' },
  { route: '#/classe', sel: ['.nav a[href="#/classe"]', '.join-card', '.main h1'], icon: '🎒', title: 'Rejoins ta classe', skipIf: () => !!getState().kv.settings.classCode,
    text: 'L’onglet Classe : connecte-toi avec Google, puis entre le code de ta classe ou scanne son QR code avec la caméra (tu peux aussi la créer). Tu auras alors la discussion, le classement de la semaine, les fiches partagées et les défis entre camarades. ' },
  { route: '#/jeux', sel: ['.g-daily'], icon: '🎮', title: 'Les jeux',
    text: 'Le défi du jour (les mêmes 10 questions pour toute la classe), le quiz en direct où chacun joue sur son téléphone, et des jeux solo : vrai ou faux, memory et pluie de calculs, avec les records de la classe.' },
  { route: '#/stats?tab=weak', sel: ['.subtabs button.on', '.nav a[href="#/stats"]', '.stats-btn'], icon: '🎯', title: 'Points faibles',
    text: 'Epsilon croise tes exercices ratés, tes cartes oubliées et tes colles pour te montrer les 5 notions à retravailler en priorité, avec un bouton pour t’y mettre tout de suite. En dessous, la carte de tous tes chapitres.' },
  { route: '#/stats?tab=grades', sel: ['.subtabs button.on', '.nav a[href="#/stats"]', '.stats-btn'], icon: '📝', title: 'Tes notes',
    text: 'Note tes DS, DM, colles et interros pour suivre tes moyennes par matière et leur évolution. Tes notes restent sur ton compte : elles ne sont jamais montrées à la classe.' },
  { route: '#/stats', sel: ['.nav a[href="#/stats"]', '.main .page-head'], icon: '📈', title: 'Statistiques et trophées',
    text: 'Sur téléphone, on les ouvre avec le bouton graphique en haut de l’accueil. Activité, temps de travail et de concentration, maîtrise par chapitre, historique complet, niveaux et badges.' },
  { route: '#/focus', sel: ['.focus-dial', '.focus-nav'], icon: '🍅', title: 'Mode concentration',
    text: 'Un minuteur Pomodoro (25/5, 45/10, 50/10 ou ta propre durée avec « Perso ») qui continue pendant que tu navigues, avec des ambiances sonores (pluie, orage, feu de cheminée, vagues…). Le temps est compté dans tes stats et rapporte 1 HX toutes les 5 minutes.' },
  { route: '#/', sel: ['.nav-search', '.m-search'], icon: '🔍', title: 'Rechercher partout',
    text: 'Un chapitre, un exercice (« 3.4 »), un théorème, un mot d’anglais, une date de DS… Tout se retrouve ici. Sur ordinateur : Ctrl+K ou la touche /.' },
  { route: '#/shop', sel: ['.nav a[href="#/shop"]', '.main .page-head'], icon: '🛍️', title: 'La boutique',
    text: 'Dépense tes HX en couleurs, flammes, titres, tenues pour Epsi et gels de série ; chaque mois, des objets de saison n’apparaissent que quelques semaines. Les HX se gagnent uniquement en travaillant.' },
  { route: '#/settings', sel: ['.nav a[href="#/settings"]', '.main .page-head'], icon: '⚙️', title: 'Réglages',
    text: 'Connecte ton compte Google pour retrouver ta progression sur tous tes appareils, règle tes objectifs par matière, ajoute ta clé Gemini et choisis le thème clair ou sombre. C’est aussi ici que tu peux revoir ce tutoriel, et donner ton avis ou signaler un bug.' },
  { route: '#/', icon: '📲', title: 'Installe Epsilon', skipIf: () => isStandalone(),
    text: 'Installe l’appli sur ton téléphone et ton ordinateur : elle marche hors connexion, avec son icône et en plein écran. Le lien « Installer l’appli » est en bas de la barre latérale, ou dans le menu du navigateur.' },
  { route: '#/', icon: '🚀', title: 'À toi de jouer !',
    text: 'Commence par importer les fiches d’un chapitre, puis lance ta première séance. Bon courage pour la prépa !', last: true },
];

const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom }; };
const findTarget = (sels = []) => { for (const s of sels) { const el = [...document.querySelectorAll(s)].find(visible); if (el) return el; } return null; };

export function Tour() {
  const [i, setI] = useState(null);
  const [rect, setRect] = useState(null);
  const [pos, setPos] = useState(null);
  const card = useRef(null);
  const steps = STEPS.filter((st) => !st.skipIf?.());

  // lancement manuel
  useEffect(() => { const f = (n) => setI(n); subs.add(f); return () => subs.delete(f); }, []);
  // lancement automatique au premier lancement de l'appli installée, une fois la question de la
  // connexion réglée : connecté (et la première synchro finie) ou « Plus tard » choisi sur l'écran de bienvenue
  useEffect(() => {
    if (!isStandalone() || localStorage.getItem(APP_KEY)) return;
    const id = setInterval(() => {
      if (localStorage.getItem(APP_KEY)) { clearInterval(id); return; }
      const route = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
      const st = getState();
      const authDone = !syncAvailable || (st.user ? ['ok', 'error'].includes(st.sync.status)
        : st.sync.status === 'signedout' && !!localStorage.getItem('braise-welcome'));
      const ready = st.ready && authDone && !document.querySelector('.welcome-screen, .sheet, .m-evolve, .ask-bg') && document.querySelector('.nav')
        && !document.body.classList.contains('session-mode') && !['telecharger', 'download', 'install', 'join'].includes(route);
      if (ready) { clearInterval(id); setI(0); }
    }, 800);
    return () => clearInterval(id);
  }, []);

  const step = i == null ? null : steps[i];
  // aller sur la page, trouver l'élément, le centrer
  useEffect(() => {
    if (!step) return;
    setRect(null); setPos(null);
    if (location.hash !== step.route && !(step.route === '#/' && (location.hash === '' || location.hash === '#'))) location.hash = step.route;
    let tries = 0, el = null;
    const t = setInterval(() => {
      el = step.sel ? findTarget(step.sel) : null;
      if (el || !step.sel || ++tries > 12) {
        clearInterval(t);
        if (el) {
          el.scrollIntoView({ block: 'center', behavior: 'instant' });
          setTimeout(() => setRect(box(el)), 60);
        } else { window.scrollTo({ top: 0 }); setRect(false); }
      }
    }, 120);
    const onResize = () => { if (el) setRect(box(el)); };
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, { passive: true });
    return () => { clearInterval(t); window.removeEventListener('resize', onResize); window.removeEventListener('scroll', onResize); };
  }, [i]);

  // placer la bulle à côté de l'élément
  useLayoutEffect(() => {
    if (!step || rect === null || !card.current) return;
    const vw = window.innerWidth, vh = window.innerHeight, ch = card.current.offsetHeight, cw = card.current.offsetWidth, m = 14;
    if (!rect) { setPos({ left: (vw - cw) / 2, top: Math.max(m, (vh - ch) / 2) }); return; }
    let top;
    if (rect.bottom + m + ch < vh - 8) top = rect.bottom + m;
    else if (rect.top - m - ch > 8) top = rect.top - m - ch;
    else top = Math.max(8, vh - ch - 8);
    let left = vw < 600 ? (vw - cw) / 2 : rect.left + rect.width / 2 - cw / 2;
    // à côté de la barre latérale (ordinateur)
    if (vw >= 920 && rect.right < 260) { left = rect.right + m; top = Math.min(Math.max(8, rect.top + rect.height / 2 - ch / 2), vh - ch - 8); }
    setPos({ left: Math.min(Math.max(8, left), vw - cw - 8), top });
  }, [rect, i]);

  const close = () => {
    const now = new Date().toISOString();
    localStorage.setItem(KEY, now);
    if (isStandalone()) localStorage.setItem(APP_KEY, now);
    setI(null); setRect(null);
  };
  const next = () => (i >= steps.length - 1 ? (close(), (location.hash = '#/')) : setI(i + 1));
  const prev = () => i > 0 && setI(i - 1);
  useEffect(() => {
    if (i == null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [i]);

  if (!step) return null;
  const pad = 6;
  return (
    <div class="tour" role="dialog" aria-modal="true" aria-label="Visite guidée">
      <div class={`tour-shade ${rect ? 'clear' : ''}`} onClick={(e) => e.stopPropagation()} />
      {rect && <div class="tour-spot" style={{ left: `${rect.left - pad}px`, top: `${rect.top - pad}px`, width: `${rect.width + 2 * pad}px`, height: `${rect.height + 2 * pad}px` }} />}
      <div class={`tour-card ${pos ? 'in' : ''}`} ref={card} style={pos ? { left: `${pos.left}px`, top: `${pos.top}px` } : { left: '-9999px', top: '0px' }}>
        <div class="row between" style={{ alignItems: 'center' }}>
          <span class="tour-count tiny">{i + 1} / {steps.length}</span>
          {!step.last && <button class="btn ghost small" onClick={close}>Passer le tutoriel</button>}
        </div>
        <div class="tour-title"><span class="tour-ic">{step.icon}</span><h3>{step.title}</h3></div>
        <p class="small">{step.text}</p>
        <div class="tour-bar"><i style={{ width: `${((i + 1) / steps.length) * 100}%` }} /></div>
        <div class="row" style={{ gap: 8, marginTop: 12 }}>
          {i > 0 && <button class="btn outline" onClick={prev} aria-label="Étape précédente"><Icon name="back" size={16} /></button>}
          <button class="btn primary grow" onClick={next}>{step.last ? 'Terminer' : i === 0 ? 'C’est parti' : 'Suivant'}{!step.last && <Icon name="back" size={16} style={{ transform: 'rotate(180deg)' }} />}</button>
        </div>
        {i === 0 && <div class="tiny faint center desk-kbd" style={{ marginTop: 8 }}>Flèches ← → pour naviguer · Échap pour quitter</div>}
      </div>
    </div>
  );
}
