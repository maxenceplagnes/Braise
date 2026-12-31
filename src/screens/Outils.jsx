// Boîte à outils : tous les outils d'entraînement rangés par matière (oral, écrit
// et épreuves, entraînement, cours et mémoire, jeux), pour que l'onglet Colle ne
// garde que les colles. Chaque matière y affiche aussi ses paquets de cartes.
import { useTabBar } from '../lib/tabBar.js';
import { useEffect, useState } from 'preact/hooks';
import { useStore, deckStats } from '../lib/store.js';
import { SubjectDecks } from './Cards.jsx';
import { CardImportSheet } from '../components/CardImport.jsx';
import { Icon, Glyph } from '../components/Icon.jsx';
import { TOOL_SUBJECTS } from '../components/ToolsLink.jsx';
import { weekId } from '../lib/tournures.js';
import { dueCulture } from '../lib/culture.js';
import { SubjIco, subjColor } from '../components/Subject.jsx';

const DAY = 864e5;
const todo = (id, sub) => { try { return deckStats(id, null, sub ? { sub } : {}).todo || null; } catch { return null; } };
/** Paquets de cartes affichés dans chaque onglet ; « Tout » reprend les matières ajoutées à la main. */
const DECKS = { maths: ['maths'], physique: ['physique', 'chimie'], anglais: ['anglais'], francais: ['francais'], info: ['info'], si: ['si'] };
const KNOWN = Object.values(DECKS).flat();
const deckIds = (tab, subjects) => (tab === 'tout' ? subjects.map((x) => x.id).filter((id) => !KNOWN.includes(id)) : DECKS[tab] || []);
const dueOf = (list) => (list || []).filter((x) => !x.deleted && (x.due || 0) <= Date.now()).length;

/** Les outils d'une matière, par rubrique : [rubrique, [{ href, ico | em, t, d, badge?, cls? }]]. */
function toolsFor(subject, s) {
  const declics = dueOf(s.kv.declics);
  const cit = dueOf(s.kv.citations);
  const run = (() => { try { return JSON.parse(localStorage.getItem('braise-concours-run') || 'null'); } catch { return null; } })();
  const cbBadge = (ep) => (run?.ep === ep ? 'en cours' : null);
  const mk = (id) => (s.kv.mistakes || []).filter((m) => !m.deleted && !m.solved && m.subjectId === id).length;
  const itcOk = (s.kv.itc || []).filter((x) => x.ok).length;
  const recentCb = (s.kv.concours || []).some((x) => !x.deleted && x.type === 'session' && !x.closed && Date.now() - x.start < 45 * DAY);
  switch (subject) {
    case 'maths': return [
      ['Oral', [
        { href: '#/colles?s=maths', ico: 'mic', t: 'Colle de maths', d: 'Programme de la semaine, démonstrations, simulation chronométrée', cls: 'big' },
      ]],
      ['Écrit et épreuves', [
        { href: '#/exam?subject=maths', ico: 'clock', t: 'Épreuve chronométrée', d: '1 à 3 exercices tirés au hasard, comme un DS' },
        { href: '#/concours/e/maths', em: '🏁', t: 'Concours blanc', d: 'Un sujet complet sur 20, de 2 à 4 h', badge: cbBadge('maths'), cls: 'cb-entry' },
        { href: '#/qcm', ico: 'check', t: 'QCM de cours', d: 'Façon QCM du prof, note sur 20' },
      ]],
      ['S’entraîner', [
        { href: '#/session?s=maths', ico: 'play', t: 'Séance de maths', d: 'Les exercices du jour, puis d’autres à volonté' },
        { href: '#/gammes?tab=maths', ico: 'bolt', t: 'Gammes de calcul', d: 'Dérivées, primitives, DL, complexes… chronométrés' },
        { href: '#/methodes?s=maths', ico: 'bulb', t: 'Méthodes déclic', d: '« Quand je vois ça, je pense à ça »', badge: declics || null, cls: 'dc-entry' },
        { href: '#/erreurs?s=maths', ico: 'note', t: 'Carnet d’erreurs', d: 'Tes erreurs de maths à relire avant le DS', badge: mk('maths') || null },
      ]],
      ['Cours et mémoire', [
        { href: '#/library?s=maths', ico: 'book', t: 'Fiches de maths', d: 'Chapitres, exercices, cours, cartes mentales' },
      ]],
      ['Pour jouer', [
        { href: '#/jeux?game=rain', ico: 'game', t: 'Pluie de calculs', d: 'Calcul mental contre la montre' },
        { href: '#/jeux?game=memory', ico: 'game', t: 'Memory', d: 'Dérivées et primitives par paires' },
      ]],
    ];
    case 'physique': return [
      ['Oral', [
        { href: '#/colles?s=physique', ico: 'mic', t: 'Colle de physique-chimie', d: 'Question de cours et exercices des chapitres de la semaine', cls: 'big' },
      ]],
      ['Écrit et épreuves', [
        { href: '#/exam?subject=physique', ico: 'clock', t: 'Épreuve chronométrée', d: '1 à 3 exercices tirés au hasard, comme un DS' },
        { href: '#/concours/e/physique', em: '🏁', t: 'Concours blanc', d: 'Un sujet complet sur 20, de 2 à 4 h', badge: cbBadge('physique'), cls: 'cb-entry' },
        { href: '#/qcm', ico: 'check', t: 'QCM de cours', d: 'Façon QCM du prof, note sur 20' },
      ]],
      ['S’entraîner', [
        { href: '#/session?s=physique', ico: 'play', t: 'Séance de physique', d: 'Les exercices du jour, puis d’autres à volonté' },
        { href: '#/gammes?tab=physique', ico: 'bolt', t: 'Physique express', d: 'Unités, homogénéité, ordres de grandeur' },
        { href: '#/methodes?s=physique', ico: 'bulb', t: 'Méthodes déclic', d: 'Les réflexes de physique et de chimie', badge: declics || null, cls: 'dc-entry' },
        { href: '#/erreurs?s=physique', ico: 'note', t: 'Carnet d’erreurs', d: 'Tes erreurs à relire avant le DS', badge: mk('physique') || null },
      ]],
      ['Cours et mémoire', [
        { href: '#/library?s=physique', ico: 'book', t: 'Fiches de physique', d: 'Chapitres, exercices, cours, cartes mentales' },
        { href: '#/gammes/constantes', ico: 'bolt', t: 'Constantes à connaître', d: 'Valeurs et unités, par cœur' },
        { href: '#/gammes/elements', em: '🧪', t: 'Tableau périodique', d: 'Éléments, configurations, familles' },
      ]],
      ['Pour jouer', [
        { href: '#/jeux?game=duel', ico: 'game', t: 'Plus grand ?', d: 'Ordres de grandeur en duel' },
      ]],
    ];
    case 'anglais': return [
      ['Oral', [
        { href: '#/colles?s=anglais', ico: 'mic', t: 'Colle d’anglais', d: 'Un article, 20 min de préparation, 10 min de présentation', cls: 'big' },
        { href: '#/ecoute', ico: 'speaker', t: 'Compréhension orale', d: 'Un document audio, deux écoutes, la restitution ; dictées', cls: 'ec-entry' },
      ]],
      ['Écrit et épreuves', [
        { href: '#/synthese', ico: 'doc', t: 'Synthèse de documents', d: 'Centrale, CCINP, X-ENS : dossier, chrono, correction', cls: 'syn-entry' },
        { href: '#/tournures', ico: 'sparkle', t: 'Tournures C1', d: 'Le défi de la semaine : un sujet, trois tournures à placer ; transformations', badge: (s.kv.tournures || []).some((x) => !x.deleted && x.mode === 'defi' && x.week === weekId()) ? null : 'défi', cls: 'tn-entry' },
        { href: '#/theme', ico: 'note', t: 'Thème', d: 'Traduction français → anglais, notée comme aux Mines', cls: 'th-entry' },
        { href: '#/concours/e/anglais', em: '🏁', t: 'Concours blanc', d: 'Ta synthèse compte dans la moyenne' },
      ]],
      ['Cours et mémoire', [
        { href: '#/erreurs?s=anglais', ico: 'note', t: 'Carnet d’erreurs', d: 'Tes fautes de langue à ne plus refaire', badge: mk('anglais') || null },
      ]],
      ['Pour jouer', [
        { href: '#/jeux?game=anagram', ico: 'game', t: 'Lettres en vrac', d: 'Retrouve le mot anglais' },
      ]],
    ];
    case 'francais': return [
      ['Oral', [
        { href: '#/colles?s=francais', ico: 'mic', t: 'Colle de français', d: 'Un texte de réflexion, 30 min de préparation, l’oral et l’entretien', cls: 'big' },
        { href: '#/culture', ico: 'palette', t: 'Culture générale', d: '300 œuvres à apprendre, une carte des thèmes et un test', badge: dueCulture(s.kv).length || null, cls: 'cu-entry' },
      ]],
      ['Écrit et épreuves', [
        { href: '#/philo', ico: 'book', t: 'Dissertation de français-philo', d: 'Œuvres, sujets, introduction et plan chronométrés', cls: 'ph-entry' },
        { href: '#/concours/e/francais', em: '🏁', t: 'Concours blanc', d: 'Une dissertation en 3 ou 4 h' },
      ]],
      ['Cours et mémoire', [
        { href: '#/philo/cit', ico: 'note', t: 'Carnet de citations', d: 'Tes citations des œuvres, révisées à trous', badge: cit || null },
        { href: '#/erreurs?s=francais', ico: 'note', t: 'Carnet d’erreurs', d: 'Ce qu’il ne faut plus refaire', badge: mk('francais') || null },
      ]],
    ];
    case 'info': return [
      ['S’entraîner', [
        { href: '#/info', ico: 'monitor', t: 'Python & SQL', d: `Cours et 65 exercices corrigés par des tests${itcOk ? ` · ${itcOk} réussis` : ''}`, cls: 'big itc-hero' },
        { href: '#/info/bac', ico: 'edit', t: 'Bac à sable Python', d: 'Écris et exécute ce que tu veux, même hors ligne' },
        { href: '#/info/sql', ico: 'doc', t: 'SQL', d: 'Requêtes sur une base d’exemple' },
      ]],
      ['Écrit et épreuves', [
        { href: '#/concours/e/info', em: '🏁', t: 'Concours blanc', d: '3 à 5 exercices, tests à la fin', badge: cbBadge('info') },
      ]],
    ];
    case 'si': return [
      ['S’entraîner', [
        { href: '#/si', ico: 'gear', t: 'Sciences de l’ingénieur', d: 'Sujets question par question, cours, dossier de la classe', cls: 'big' },
        { href: '#/session?s=si', ico: 'play', t: 'Séance de SI', d: 'Les questions du jour' },
      ]],
      ['Cours et mémoire', [
        { href: '#/si?tab=formules', ico: 'bolt', t: 'Formulaire de SI', d: 'Les formules à apprendre' },
        { href: '#/library?s=si', ico: 'book', t: 'Fiches de SI', d: 'Chapitres et documents' },
      ]],
    ];
    default: return [
      ['Épreuves', [
        { href: '#/concours', em: '🏁', t: 'Concours blanc complet', d: 'Les 5 épreuves et ta moyenne coefficientée', badge: run ? 'en cours' : recentCb ? 'ouvert' : null, cls: 'big cb-entry' },
      ]],
      ['Organisation', [
        { href: '#/session', ico: 'play', t: 'Séance du jour', d: 'Toutes les matières' },
        { href: '#/planning', ico: 'calendar', t: 'Planning', d: 'Colloscope, DS et tâches' },
        { href: '#/edt', ico: 'calendar', t: 'Emploi du temps', d: 'Semaines A et B' },
        { href: '#/focus', ico: 'clock', t: 'Concentration', d: 'Pomodoro et ambiances sonores' },
      ]],
      ['Cartes', [
        { act: 'import', href: '#/cards?import=1', ico: 'upload', t: 'Importer des cartes', d: 'Anki, Quizlet ou tableur (CSV), dans la matière de ton choix', cls: 'ol-import' },
      ]],
      ['Suivi', [
        { href: '#/erreurs', ico: 'note', t: 'Carnet d’erreurs', d: 'Toutes matières' },
        { href: '#/resultats', ico: 'trophy', t: 'Mes résultats', d: 'DS, colles, moyennes et rang' },
        { href: '#/stats?tab=grades', ico: 'chart', t: 'Notes de DS', d: 'Moyennes, simulateur, rattrapage' },
        { href: '#/stats?tab=weak', ico: 'bulb', t: 'Points faibles', d: 'Les chapitres à retravailler' },
        { href: '#/colles?s=suivi', ico: 'history', t: 'Suivi des colles', d: 'Tes colles passées' },
      ]],
      ['Documents et jeux', [
        { href: '#/ressources', ico: 'folder', t: 'Ressources', d: 'Documents et liens de la classe' },
        { href: '#/jeux', ico: 'game', t: 'Jeux', d: 'Défi du jour, vrai ou faux, memory…' },
      ]],
    ];
  }
}

/** Écran #/outils (et l'ancien #/cards, qui y mène : ?import=1 ouvre l'import de cartes). */
export function Outils({ query, cards = false }) {
  const s = useStore();
  const [tab, setTab] = useState(() => {
    const v = (!cards && query.get('s')) || localStorage.getItem('braise-outils-tab') || 'maths';
    return TOOL_SUBJECTS.some(([id]) => id === v) ? v : 'maths';
  });
  useEffect(() => { const q = query.get('s'); if (q && q !== tab && TOOL_SUBJECTS.some(([id]) => id === q)) setTab(q); }, [query.get('s')]);
  useEffect(() => { try { localStorage.setItem('braise-outils-tab', tab); } catch { /* stockage plein */ } }, [tab]);
  const go = (t) => { setTab(t); history.replaceState(history.state, '', `#/outils?s=${t}`); };
  const bar = useTabBar(tab);
  const groups = toolsFor(tab, s).filter(([, list]) => list.length);
  const decks = deckIds(tab, s.kv.subjects);
  const dueIn = (t) => deckIds(t, s.kv.subjects).reduce((a, id) => a + (s.kv.subjects.some((x) => x.id === id) ? todo(id) || 0 : 0), 0);
  const [importing, setImporting] = useState(() => cards && query.get('import') === '1');
  const closeImport = () => { setImporting(false); if (cards) history.replaceState(history.state, '', `#/outils?s=${tab}`); };
  // #/cards?import=1 alors que l'écran est déjà ouvert (glisser-déposer, recherche) : on rouvre l'import
  useEffect(() => {
    const on = () => { if (/^#\/cards\?(.*&)?import=1/.test(location.hash)) setImporting(true); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return (
    <div class="subj-page" style={{ '--sc': subjColor(tab) }}>
      <div class="page-head">
        <div>
          <div class="eyebrow">Boîte à outils</div>
          <h1>Outils</h1>
        </div>
      </div>
      <div class="subtabs colle-tabs ol-tabs" ref={bar}>
        {TOOL_SUBJECTS.map(([id, label]) => <button class={tab === id ? 'on' : ''} onClick={() => go(id)}><SubjIco id={id} />{label}{dueIn(id) > 0 && <span class="ol-tab-n" title="Cartes à revoir">{dueIn(id)}</span>}</button>)}
      </div>
      <div class="stack ol-secs" style={{ marginTop: 14 }}>
        {s.kv.subjects.some((x) => decks.includes(x.id)) && (
          <section class="ol-decks">
            <h2 class="ol-h">Cartes de révision</h2>
            <SubjectDecks ids={decks} />
          </section>
        )}
        {groups.map(([title, list]) => (
          <section class={list.some((x) => /big/.test(x.cls || '')) ? 'full' : ''} style={{ '--n': list.length }}>
            <h2 class="ol-h">{title}</h2>
            <div class="ol-grid">
              {list.map((x) => (
                <a class={`ol-tile ${x.cls || ''}`} href={x.href} onClick={x.act === 'import' ? (e) => { e.preventDefault(); setImporting(true); } : undefined}>
                  <span class="ol-ic">{x.em ? <Glyph e={x.em} /> : <Icon name={x.ico} size={20} />}</span>
                  <span class="ol-txt">
                    <b>{x.t}</b>
                    <span class="tiny muted">{x.d}</span>
                  </span>
                  {x.badge != null && <span class="ol-badge">{x.badge}</span>}
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p class="tiny faint center" style={{ marginTop: 18 }}>Astuce : la recherche (loupe ou Ctrl+K) trouve aussi chaque outil par son nom.</p>
      {importing && <CardImportSheet onClose={closeImport} />}
    </div>
  );
}
