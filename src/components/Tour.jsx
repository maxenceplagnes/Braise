// Visite guidée : fait le tour de toutes les fonctionnalités en mettant en
// lumière l'endroit concerné, page par page. On peut la passer à tout moment
// et la relancer depuis les Réglages (ou la recherche).
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { isStandalone } from '../lib/install.js';
import { Icon } from './Icon.jsx';

const KEY = 'braise-tour';
const subs = new Set();
/** Lance la visite guidée depuis n'importe où. */
export const startTour = () => subs.forEach((f) => f(0));
export const tourDone = () => !!localStorage.getItem(KEY);

const STEPS = [
  { route: '#/', icon: '🔥', title: 'Bienvenue sur Braise !',
    text: 'Petit tour de l’appli en 2 minutes pour découvrir tout ce qu’elle sait faire. Tu peux passer à tout moment, et revoir ce tutoriel dans les Réglages.' },
  { route: '#/', sel: ['.hero'], icon: '🔥', title: 'Ta flamme',
    text: 'Fais au moins un exercice ou quelques cartes chaque jour pour entretenir ta série. Les gels ❄️ la protègent si tu rates un jour ; les HX 🪙 se gagnent en travaillant.' },
  { route: '#/', sel: ['.goal-card'], icon: '▶️', title: 'La séance du jour',
    text: 'Chaque jour, matière par matière, Braise te propose les exercices à revoir puis de nouveaux exercices des chapitres « au programme ». L’objectif n’est pas une limite : « Encore un » en ajoute à volonté.' },
  { route: '#/library', sel: ['.page-head .btn.primary', '.nav a[href="#/library"]'], icon: '📚', title: 'Tes fiches',
    text: 'Importe les PDF de tes cours, fiches de TD et corrigés : Braise découpe tout seul les exercices, les indications, les corrections et les encadrés du cours. Sur ordinateur, tu peux aussi glisser-déposer les PDF n’importe où.' },
  { route: '#/library', sel: ['.chapter-grid', '.nav a[href="#/library"]'], icon: '🧠', title: 'Dans chaque chapitre',
    text: 'Exercices avec étoiles et statut, encadrés du cours, carte mentale du chapitre, et un bouton Gemini pour obtenir un corrigé quand ta fiche n’en a pas. Ta classe peut aussi partager ses fiches.' },
  { route: '#/cards', sel: ['.nav a[href="#/cards"]'], icon: '🃏', title: 'Cartes de révision',
    text: 'Les définitions, théorèmes et lois de tes cours deviennent des questions précises, reproposées juste avant que tu les oublies (répétition espacée). Avec en plus tout le vocabulaire et la grammaire d’anglais.' },
  { route: '#/colles', sel: ['.nav a[href="#/colles"]'], icon: '🎤', title: 'Colles',
    text: 'Maths : le programme de la semaine et ses démonstrations (il passe à la semaine suivante dès le samedi). Physique-chimie : de vraies questions de cours et des exercices de tes fiches. Anglais : un article du jour et sa fiche de colle. Tu peux t’enregistrer et faire des épreuves chronométrées.' },
  { route: '#/planning', sel: ['.nav a[href="#/planning"]', '.main .page-head'], icon: '📅', title: 'Planning',
    text: 'Ton colloscope, les DS et tes propres tâches, semaine par semaine. Sur l’accueil, le bouton calendrier montre ce qui t’attend aujourd’hui.' },
  { route: '#/classe', sel: ['.nav a[href="#/classe"]', '.chat-head'], icon: '🎒', title: 'Ta classe', skipIf: () => !document.querySelector('.nav a[href="#/classe"]'),
    text: 'Une fois dans une classe : la discussion (réponses, réactions, @mentions, formules, fiches, sondages), le classement de la semaine et la saison du mois, et les membres. Touche le nom de la classe pour son code et l’invitation ; touche la photo de quelqu’un pour voir son profil ; personnalise le tien dans la boutique.' },
  { route: '#/stats?tab=weak', sel: ['.subtabs button.on', '.nav a[href="#/stats"]'], icon: '🎯', title: 'Points faibles',
    text: 'Braise croise tes exercices ratés, tes cartes oubliées et tes colles pour te montrer les 5 notions à retravailler en priorité, avec un bouton pour t’y mettre tout de suite. En dessous, la carte de tous tes chapitres.' },
  { route: '#/stats', sel: ['.nav a[href="#/stats"]'], icon: '📈', title: 'Statistiques et trophées',
    text: 'Activité, temps de travail et de concentration, maîtrise par matière, historique complet, niveaux et badges.' },
  { route: '#/focus', sel: ['.focus-nav', '.focus-dial'], icon: '🍅', title: 'Mode concentration',
    text: 'Un minuteur Pomodoro (25/5, 45/10 ou 50/10) qui continue pendant que tu navigues. Le temps est compté dans tes stats et rapporte 1 HX toutes les 5 minutes.' },
  { route: '#/', sel: ['.nav-search', '.m-search'], icon: '🔍', title: 'Rechercher partout',
    text: 'Un chapitre, un exercice (« 3.4 »), un théorème, un mot d’anglais, une date de DS… Tout se retrouve ici. Sur ordinateur : Ctrl+K ou la touche /.' },
  { route: '#/shop', sel: ['.nav a[href="#/shop"]', '.main .page-head'], icon: '🛍️', title: 'La boutique',
    text: 'Dépense tes HX en couleurs, flammes, titres et gels de série. Ils se gagnent uniquement en travaillant : séances, cartes, colles, défis de la semaine.' },
  { route: '#/settings', sel: ['.nav a[href="#/settings"]', '.main .page-head'], icon: '⚙️', title: 'Réglages',
    text: 'Connecte ton compte Google pour retrouver ta progression sur tous tes appareils, règle tes objectifs par matière, ajoute ta clé Gemini et choisis le thème clair ou sombre.' },
  { route: '#/', icon: '📲', title: 'Installe Braise', skipIf: () => isStandalone(),
    text: 'Installe l’appli sur ton téléphone et ton ordinateur : elle marche hors connexion, avec son icône et en plein écran. Le lien « Installer l’appli » est en bas de la barre latérale, ou dans le menu du navigateur.' },
  { route: '#/', icon: '🚀', title: 'À toi de jouer !',
    text: 'Commence par importer les fiches d’un chapitre, puis lance ta première séance. Bon courage pour la prépa !', last: true },
];

const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom }; };
const findTarget = (sels = []) => { for (const s of sels) { const el = [...document.querySelectorAll(s)].find(visible); if (el) return el; } return null; };

export function Tour() {
  const s = useStore();
  const [i, setI] = useState(null);
  const [rect, setRect] = useState(null);
  const [pos, setPos] = useState(null);
  const card = useRef(null);
  const steps = STEPS.filter((st) => !st.skipIf?.());

  // lancement manuel
  useEffect(() => { const f = (n) => setI(n); subs.add(f); return () => subs.delete(f); }, []);
  // lancement automatique pour un nouvel utilisateur, une fois l'écran de bienvenue passé
  useEffect(() => {
    if (tourDone()) return;
    const isNew = !s.logs.length && !s.library.chapters.length;
    if (!isNew) return;
    const id = setInterval(() => {
      if (tourDone()) { clearInterval(id); return; }
      if (!document.querySelector('.welcome-screen') && document.querySelector('.nav') && !document.body.classList.contains('session-mode')) { clearInterval(id); setI(0); }
    }, 800);
    return () => clearInterval(id);
  }, [s.logs.length === 0 && s.library.chapters.length === 0]);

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

  const close = () => { localStorage.setItem(KEY, new Date().toISOString()); setI(null); setRect(null); };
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
