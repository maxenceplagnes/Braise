// Recherche globale (Ctrl+K, « / » ou la loupe) : pages, chapitres, exercices,
// encadrés du cours, cartes perso, programmes de colle, vocabulaire, planning.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { exName } from '../lib/library.js';
import { useStore, getState, programmes } from '../lib/store.js';
import { planningEvents } from '../lib/planning.js';
import { THEMATIC_LISTS } from '../data/vocab.js';
import { addDays } from '../lib/dates.js';
import { Icon } from './Icon.jsx';
import { startTour } from './Tour.jsx';
import { CourseBack } from './CourseBack.jsx';
import { Crop } from './Crop.jsx';
import { MathText } from './MathText.jsx';
import { plural } from '../lib/recap.js';

const subs = new Set();
export const openSearch = () => subs.forEach((f) => f(true));

export const norm = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ');

const PAGES = [
  ['Aujourd’hui', '#/', 'home', 'accueil maison'],
  ['Séance du jour', '#/session', 'play', 'exercices du jour seance commencer'],
  ['Fiches (bibliothèque)', '#/library', 'book', 'bibliotheque chapitres cours td'],
  ['Classe : discussion', '#/classe', 'chat', 'discussion messages classe camarades chat sondage'],
  ['Classement de la semaine', '#/classe?tab=rank', 'trophy', 'classement podium points semaine classe'],
  ['Membres de la classe', '#/classe?tab=members', 'gear', 'membres admins classe profils'],
  ['Importer des fiches (PDF)', '#/library?import=1', 'upload', 'ajouter pdf importer'],
  ['Cartes de révision (dans Outils, par matière)', '#/outils', 'cards', 'flashcards paquets reviser cartes'],
  ['Importer des cartes (CSV, Anki, Quizlet)', '#/cards?import=1', 'upload', 'importer csv anki quizlet tableur excel flashcards cartes fichier txt'],
  ['Colles', '#/colles', 'mic', 'oral kholle simulation'],
  ['Simuler une colle de maths', '#/colles?s=maths', 'mic', 'demonstrations'],
  ['Colles d’anglais', '#/colles?s=anglais', 'mic', 'article press review'],
  ['Épreuve chronométrée', '#/exam', 'clock', 'ds devoir examen'],
  ['Mode concentration (Pomodoro)', '#/focus', 'clock', 'pomodoro minuteur focus timer travail'],
  ['Ambiance sonore (pluie, feu, bruit blanc…)', '#/focus', 'clock', 'son musique pluie orage feu vagues vent bruit blanc rose brun ambiance concentration'],
  ['Outils par matière (boîte à outils)', '#/outils', 'tools', 'outils boite a outils matiere maths physique anglais francais info si epreuve concours qcm gammes methodes theme synthese dissertation python tout'],
  ['Outils de maths', '#/outils?s=maths', 'tools', 'outils maths cartes paquet flashcards epreuve concours qcm gammes methodes erreurs'],
  ['Outils de physique-chimie', '#/outils?s=physique', 'tools', 'outils physique chimie cartes paquet flashcards epreuve concours qcm express constantes tableau periodique'],
  ['Outils d’anglais', '#/outils?s=anglais', 'tools', 'outils anglais cartes paquet vocabulaire grammaire synthese theme concours'],
  ['Outils de français', '#/outils?s=francais', 'tools', 'outils francais philo dissertation citations concours'],
  ['QCM de cours (façon DS)', '#/qcm', 'check', 'qcm questions de cours physique chimie chapitres importes gemini bareme note sur 20 corrige chapitre logique trigonometrie complexes fonctions integrales equations differentielles'],
  ['Gammes de calcul', '#/gammes', 'bolt', 'calcul derivees primitives limites dl complexes matrices trigo sommes entrainement rapide'],
  ['Dissertation de français-philo (écrit)', '#/philo', 'book', 'dissertation francais philo philosophie ecrit arcanes creation platon zola woolf nature canguilhem verne haushofer citations problematique introduction plan'],
  ['Culture générale : apprendre des œuvres', '#/culture', 'palette', 'culture generale oeuvres fiches colle francais auteur livre film peinture tableau musique litterature philosophie apprendre'],
  ['Culture générale : carte des thèmes', '#/culture/carte', 'palette', 'culture generale carte mentale themes sujets colle oeuvres reliees francais liberte justice travail'],
  ['Culture générale : se tester', '#/culture/test', 'target', 'culture generale quiz test questions qui a ecrit oeuvres auteurs problematique'],
  ['Carnet de citations (français-philo)', '#/philo/cit', 'note', 'citations carnet francais philo reviser'],
  ['Informatique : Python & SQL (exercices corrigés)', '#/info', 'monitor', 'info informatique itc python sql algorithme tri recursivite graphe dijkstra programmation dynamique dictionnaire code'],
  ['Bac à sable Python', '#/info/bac', 'edit', 'python console executer programme code bac a sable'],
  ['Méthodes déclic (réflexes d’exercice)', '#/methodes', 'bulb', 'methodes methode declic reflexe astuce quand je vois exercice bloque maths physique chimie'],
  ['Concours blanc (épreuves de 1 h à 4 h, moyenne)', '#/concours', 'clock', 'concours blanc epreuve ds sujet bareme note moyenne coefficient maths physique info francais anglais'],
  ['Synthèse de documents (anglais, écrit)', '#/synthese', 'doc', 'synthese synthesis documents anglais english centrale ccinp x ens ecrit dossier'],
  ['Tournures C1 (anglais)', '#/tournures', 'sparkle', 'tournures c1 structures anglais english inversion rarely not only cleft subjonctif wish had were defi semaine paragraphe transformation grammaire avancee style'],
  ['Compréhension orale (anglais)', '#/ecoute', 'speaker', 'comprehension orale ecoute audio listening anglais english centrale restitution dictee dictation document audio podcast'],
  ['Thème anglais (traduction français → anglais)', '#/theme', 'note', 'theme version traduction traduire anglais english mines ponts ecrit faux amis grammaire'],
  ['Physique express : unités, ordres de grandeur', '#/gammes?tab=physique', 'bolt', 'physique unites si homogeneite dimension ordres de grandeur'],
  ['Sciences de l’ingénieur : sujets, cours, dossier de la classe', '#/si', 'gear', 'si sciences ingenieur sujets corriges cours cinematique automatique pcloud dossier'],
  ['Formulaire de SI : formules à apprendre', '#/si?tab=formules', 'bolt', 'formules si laplace torseur liaison varignon engrenage bode ordre second premier statique'],
  ['Constantes à connaître', '#/gammes/constantes', 'bolt', 'constantes physiques avogadro planck boltzmann c g e valeurs par coeur'],
  ['Ressources : tous les documents et liens', '#/ressources', 'folder', 'ressources documents pdf cours td corriges lire consulter liens site'],
  ['e-colle : mes notes de colles', '#/ecolle', 'mic', 'ecolle e-colle colle khole notes resultats bilan rang moyenne connexion identifiants'],
  ['Pronote : emploi du temps et notes', '#/pronote', 'calendar', 'pronote connexion qr code emploi du temps notes relais'],
  ['Site de la classe (mpsi2joffre.ovh)', '#/ressources', 'link', 'site web classe lien mpsi 2 joffre ovh cahier de textes'],
  ['Ajouter un lien (site, ENT…)', '#/ressources?lien=1', 'link', 'lien url site ent cahier de textes'],
  ['Qui est en ligne ?', '#/classe?tab=members', 'chat', 'en ligne connecte presence statut membres pastille'],
  ['Mode audio des cartes (écouter)', '#/cards', 'speaker', 'audio ecouter voix lire a voix haute transports marcher mains libres'],
  ['Veille de DS : plan de révision', '#/', 'calendar', 'ds revision veille plan preparer controle devoir surveille'],
  ['Mes résultats (DS, colles, moyennes, rang)', '#/resultats', 'chart', 'resultats notes moyenne rang bulletin progres baisse ds colles'],
  ['Quoi de neuf', '#/nouveautes', 'bolt', 'nouveautes version mise a jour changements'],
  ['Notes de DS', '#/stats?tab=grades', 'note', 'notes ds dm interro moyenne bulletin resultats'],
  ['Quiz en direct (Classe → Jeux)', '#/classe?tab=games', 'game', 'kahoot quiz jeu direct classe multijoueur survie elimination'],
  ['Jeux', '#/jeux', 'game', 'jeux jouer amusant records'],
  ['Défi du jour', '#/jeux?game=daily', 'game', 'defi jour quotidien classement 10 questions'],
  ['Vrai ou faux', '#/jeux?game=vf', 'game', 'vrai faux combo rapide 60 secondes'],
  ['Memory (dérivées, constantes, vocabulaire)', '#/jeux?game=memory', 'game', 'memory paires cartes memoire derivees constantes vocabulaire'],
  ['Pluie de calculs', '#/jeux?game=rain', 'game', 'pluie calcul mental gouttes tables carres'],
  ['Tableau périodique des éléments', '#/gammes/elements', 'game', 'tableau periodique elements mendeleiev chimie symbole configuration electronique klechkowski famille'],
  ['Plus grand ? (ordres de grandeur)', '#/jeux?game=duel', 'game', 'plus grand comparer nombres ordre grandeur duel estimation'],
  ['L’intrus', '#/jeux?game=intrus', 'game', 'intrus parite limites unites vocabulaire premier'],
  ['Lettres en vrac (anglais)', '#/jeux?game=anagram', 'game', 'lettres vrac anagramme mot anglais vocabulaire'],
  ['Mascotte', '#/shop?cat=mascot', 'sparkle', 'braisou mascotte chapeau accessoire tenue'],
  ['Cosmétiques de saison', '#/shop?cat=season', 'trophy', 'saison mois cadre titre podium'],
  ['Planning', '#/planning', 'calendar', 'agenda colloscope ds semaine'],
  ['Ajouter le planning à mon agenda', '#/planning?agenda=1', 'calendar', 'agenda google calendrier iphone outlook ics exporter synchroniser colles ds rappel'],
  ['Emploi du temps', '#/edt', 'calendar', 'emploi du temps edt cours horaires semaine a b salle prof importer'],
  ['Statistiques', '#/stats', 'chart', 'progression activite'],
  ['Bilan de la semaine', '#/bilan', 'image', 'resume semaine dimanche image partager recap'],
  ['Points faibles', '#/stats?tab=weak', 'bulb', 'lacunes revoir retravailler faiblesses difficultes carte des chapitres'],
  ['Historique', '#/stats?tab=history', 'history', 'journal'],
  ['Trophées et badges', '#/stats?tab=trophies', 'trophy', 'niveau badges'],
  ['Boutique', '#/shop', 'bag', 'hx cosmetiques gels couleurs'],
  ['Réglages', '#/settings', 'gear', 'parametres compte theme objectif'],
  ['Compte Google', '#/settings?p=compte', 'gear', 'connexion synchro compte'],
  ['Thème, taille du texte, mode sobre', '#/settings?p=affichage', 'gear', 'theme sombre clair taille texte police sobre affichage mascotte'],
  ['Voix de lecture (timbre, vitesse)', '#/settings?p=son', 'gear', 'voix lecture lire son timbre vitesse audio parler'],
  ['Objectifs et nouvelles cartes', '#/settings?p=revisions', 'gear', 'objectif quotidien nouvelles cartes rythme colle duree carnet erreurs'],
  ['Rappel quotidien', '#/settings?p=rappels', 'gear', 'rappel notification alarme'],
  ['Sauvegarde (exporter, importer)', '#/settings?p=donnees', 'gear', 'sauvegarde exporter importer effacer donnees matieres'],
  ['Infos de la classe (code, invitation)', '#/classe?info=1', 'link', 'classe invitation code inviter quitter partager fiches renommer'],
  ['Clé Gemini', '#/settings?p=ia', 'sparkle', 'gemini ia corrige'],
  ['QR code pour inviter dans ma classe', '#/classe?info=1&qr=1', 'qr', 'qr code qrcode inviter invitation classe partager scanner rejoindre camarades'],
  ['Changer mon pseudo et ma photo de profil', '#/settings?profil=1', 'edit', 'pseudo nom photo profil avatar image changer modifier surnom identite'],
  ['Carnet d’erreurs', '#/erreurs', 'edit', 'erreurs carnet fautes refaire ds revoir points vigilance oublis'],
  ['Simulateur de moyenne (objectif de note)', '#/stats?tab=grades&sim=1', 'chart', 'simulateur moyenne objectif note prochain ds combien faut il calcul'],
  ['Donner mon avis, signaler un bug', '#/avis', 'chat', 'avis bug probleme signaler idee suggestion ameliorer report contact createur retour'],
  ['Visite guidée (tutoriel)', '#/tour', 'sparkle', 'tutoriel aide decouvrir fonctionnalites visite guide'],
  ['Installer Epsilon (PC, Mac, iPhone…)', '#/telecharger', 'download', 'telecharger installer application'],
];

const TYPE = {
  page: { label: 'Pages', icon: 'home', max: 5 },
  chapter: { label: 'Chapitres', icon: 'book', max: 6 },
  ex: { label: 'Exercices', icon: 'doc', max: 8 },
  card: { label: 'Cours et cartes', icon: 'cards', max: 8 },
  prog: { label: 'Colles', icon: 'mic', max: 5 },
  event: { label: 'Planning', icon: 'calendar', max: 4 },
  vocab: { label: 'Vocabulaire anglais', icon: 'globe', max: 6 },
};

function buildIndex(s) {
  const out = [];
  const subjName = (id) => s.kv.subjects.find((x) => x.id === id)?.short || s.kv.subjects.find((x) => x.id === id)?.name || id;
  for (const [title, href, icon, kw] of PAGES) out.push({ type: 'page', title, href, icon, text: kw });
  for (const ch of s.library.chapters) {
    const sub = `${subjName(ch.subjectId)} · ${plural(ch.exercises.filter((e) => e.statement).length, 'exercice')} · ${ch.cards.length} cartes`;
    out.push({ type: 'chapter', title: `${ch.label}${ch.title ? ` · ${ch.title}` : ''}`, sub, href: `#/chapter/${encodeURIComponent(ch.key)}`, text: subjName(ch.subjectId) });
    if (ch.subjectId !== 'anglais' && ch.cards.some((c) => c.auto)) out.push({ type: 'chapter', title: `Carte mentale · ${ch.title || ch.label}`, sub: ch.label, href: `#/mindmap/${encodeURIComponent(ch.key)}`, text: 'carte mentale mindmap', icon: 'mindmap' });
  }
  for (const ex of s.library.exercises.values()) {
    if (!ex.statement) continue;
    const ch = s.library.chapterMap.get(ex.chapterKey);
    out.push({
      type: 'ex', num: String(ex.num), title: ex.label ? exName(ex) : `Exercice ${ex.num}${ex.title ? ` · ${ex.title}` : ''}`,
      sub: [subjName(ex.subjectId), ch?.label, ex.section, ex.correction ? 'corrigé' : 'sans corrigé'].filter(Boolean).join(' · '),
      href: `#/ex/${encodeURIComponent(ex.id)}`, text: `${ch?.title || ''} ${ex.section || ''}`,
    });
  }
  for (const c of s.cards.values()) {
    if (c.vocab || c.gram) continue;
    const ch = c.chapterKey && s.library.chapterMap.get(c.chapterKey);
    const title = c.auto ? `${c.label}${c.title ? ` · ${c.title}` : ''}` : (c.front || '').replace(/\$/g, '').slice(0, 90);
    out.push({ type: 'card', title, sub: [subjName(c.subjectId), ch?.label, c.auto ? c.context : 'carte perso'].filter(Boolean).join(' · '), card: c, text: `${c.snippet || ''} ${c.back || ''} ${c.context || ''}` });
  }
  for (const p of [...programmes('maths'), ...programmes('physique')]) {
    out.push({ type: 'prog', title: `${p.num ? `Colle ${p.num} · ` : ''}${p.title}`, sub: `${p.subject === 'physique' ? 'Physique' : 'Maths'} · programme de colle`, href: `#/prog/${encodeURIComponent(p.id)}`, text: (p.demos || []).map((d) => (d.title || '').replace(/\$/g, '')).join(' ') });
  }
  try {
    for (const e of planningEvents(s.kv, s.today, addDays(s.today, 120))) {
      if (e.kind !== 'ds' && e.kind !== 'colle' && e.kind !== 'task') continue;
      out.push({ type: 'event', title: e.title, sub: `${new Date(e.date + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}${e.start ? ` · ${e.start.replace(':', 'h')}` : ''}${e.who ? ` · ${e.who}` : ''}`, href: `#/planning?d=${e.date}`, text: `${e.who || ''} ${e.room || ''}`, date: e.date });
    }
  } catch { /* planning indisponible */ }
  for (const t of THEMATIC_LISTS) for (const [en, fr] of t.words) out.push({ type: 'vocab', title: en, sub: `${fr} · ${t.emoji} ${t.name}`, href: '#/deck/anglais', text: fr });
  for (const o of out) { o.nt = norm(o.title); o.ns = norm(`${o.sub || ''} ${o.text || ''}`); }
  return out;
}

function search(index, q) {
  const nq = norm(q).trim();
  if (!nq) return [];
  const toks = nq.split(/\s+/).filter(Boolean);
  const res = [];
  for (const it of index) {
    let score = 0, ok = true;
    for (const t of toks) {
      const i = it.nt.indexOf(t);
      if (i === 0) score += 30;
      else if (i > 0) score += /[\s·(«-]/.test(it.nt[i - 1]) ? 20 : 10;
      else if (it.ns.includes(t)) score += 3;
      else { ok = false; break; }
    }
    if (!ok) continue;
    if (it.type === 'ex' && it.num === nq) score += 60;
    if (it.type === 'page') score += 4;
    if (it.type === 'vocab') score -= 6;
    res.push({ it, score });
  }
  res.sort((a, b) => b.score - a.score);
  // groupes, dans l'ordre du meilleur résultat de chaque type
  const groups = new Map();
  for (const r of res) {
    const g = groups.get(r.it.type) || [];
    if (g.length < TYPE[r.it.type].max) g.push(r.it);
    groups.set(r.it.type, g);
  }
  return [...groups.entries()].map(([type, items]) => ({ type, items }));
}

export function SearchPalette() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const f = (v) => setOpen(v);
    subs.add(f);
    const onKey = (e) => {
      const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); setOpen((o) => !o); }
      else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => { subs.delete(f); window.removeEventListener('keydown', onKey); };
  }, []);
  if (!open) return null;
  return <Palette onClose={() => setOpen(false)} />;
}

function Palette({ onClose }) {
  const s = useStore();
  const index = useMemo(() => buildIndex(getState()), [s.library, s.cards, s.kv]);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [preview, setPreview] = useState(null);
  const input = useRef(null);
  const list = useRef(null);
  const groups = useMemo(() => search(index, q), [index, q]);
  const flat = groups.flatMap((g) => g.items);
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => { setSel(0); }, [q]);
  // le bouton cliqué disparaît : on rend le focus au champ (Échap, flèches)
  useEffect(() => { input.current?.focus({ preventScroll: true }); }, [preview]);
  useEffect(() => { list.current?.querySelector('.sr-item.on')?.scrollIntoView({ block: 'nearest' }); }, [sel]);

  const go = (it) => {
    if (!it) return;
    if (it.type === 'card') { setPreview(it.card); return; }
    if (it.href === '#/tour') { onClose(); startTour(); return; }
    location.hash = it.href;
    onClose();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); if (preview) setPreview(null); else onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((i) => Math.min(flat.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(flat[sel]); }
  };
  const suggestions = ['Planning', 'théorème', 'Exercice 3.1', 'concentration', 'DS', 'impédance'];
  let k = -1;

  return (
    <div class="overlay sr-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="sr-box" role="dialog" aria-label="Rechercher" onKeyDown={onKey}>
        <div class="sr-input">
          <Icon name="search" size={20} />
          <input ref={input} value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Chapitre, exercice, théorème, mot anglais, page…" aria-label="Rechercher" autocomplete="off" spellcheck={false} />
          <kbd class="desk-kbd">Échap</kbd>
          <button class="btn icon ghost mobile-only" onClick={onClose} aria-label="Fermer"><Icon name="close" size={18} /></button>
        </div>
        {preview ? (
          <CardPreview card={preview} onBack={() => setPreview(null)} onClose={onClose} />
        ) : (
          <div class="sr-list" ref={list}>
            {!q.trim() && (
              <div class="sr-empty">
                <div class="small muted">Essaie :</div>
                <div class="row wrap" style={{ gap: 6, marginTop: 8 }}>{suggestions.map((t) => <button class="chip-btn" onClick={() => setQ(t)}>{t}</button>)}</div>
              </div>
            )}
            {q.trim() && !flat.length && <div class="sr-empty small muted">Rien trouvé pour « {q} ».</div>}
            {groups.map((g) => (
              <div class="sr-group">
                <div class="sr-head">{TYPE[g.type].label}</div>
                {g.items.map((it) => {
                  k++;
                  const i = k;
                  return (
                    <button class={`sr-item ${i === sel ? 'on' : ''}`} onMouseMove={() => sel !== i && setSel(i)} onClick={() => go(it)}>
                      <span class="sr-ic"><Icon name={it.icon || TYPE[g.type].icon} size={17} /></span>
                      <span class="grow" style={{ minWidth: 0 }}>
                        <span class="sr-t">{it.title}</span>
                        {it.sub && <span class="sr-s">{it.sub}</span>}
                      </span>
                      {i === sel && <span class="sr-enter">↵</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
        <div class="sr-foot desk-kbd"><span><kbd>↑</kbd><kbd>↓</kbd> naviguer</span><span><kbd>↵</kbd> ouvrir</span><span><kbd>Ctrl</kbd>+<kbd>K</kbd> ou <kbd>/</kbd> pour rechercher partout</span></div>
      </div>
    </div>
  );
}

function CardPreview({ card, onBack, onClose }) {
  const ch = card.chapterKey && getState().library.chapterMap.get(card.chapterKey);
  const go = (h) => { location.hash = h; onClose(); };
  return (
    <div class="sr-preview">
      <button class="btn ghost small" onClick={onBack} style={{ marginLeft: -8 }}><Icon name="back" size={16} /> Résultats</button>
      <div class="eyebrow" style={{ marginTop: 6 }}>{card.context || ch?.label || 'Carte'}</div>
      <h3 style={{ margin: '4px 0 10px' }}>{card.auto ? `${card.label}${card.title ? ` · ${card.title}` : ''}` : 'Carte perso'}</h3>
      {card.aiA || card.part ? <CourseBack card={card} /> : (
        <div class="card tint">
          <MathText text={card.front || ''} />
          {card.back && <><hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '10px 0' }} /><MathText text={card.back} /></>}
        </div>
      )}
      <div class="row wrap" style={{ gap: 8, marginTop: 12 }}>
        {ch && <button class="btn outline small" onClick={() => go(`#/chapter/${encodeURIComponent(ch.key)}`)}><Icon name="book" size={15} /> Le chapitre</button>}
        {ch && card.auto && ch.subjectId !== 'anglais' && <button class="btn outline small" onClick={() => go(`#/mindmap/${encodeURIComponent(ch.key)}`)}><Icon name="mindmap" size={15} /> Carte mentale</button>}
        <button class="btn primary small" onClick={() => go(`#/deck/${encodeURIComponent(card.subjectId)}`)}><Icon name="cards" size={15} /> Le paquet</button>
      </div>
    </div>
  );
}
