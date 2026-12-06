// La mascotte : une petite flamme qui grandit avec ton niveau (6 stades), prend la
// couleur de ta flamme, porte les tenues de la boutique, et te parle à la fin de
// chaque exercice, série ou gamme.
import { useEffect, useState } from 'preact/hooks';
import { useStore, getState, updateSettings, equipItem } from '../lib/store.js';
import { levelFor } from '../lib/game.js';
import { ITEMS, ITEM_BY_ID, equipped } from '../lib/shop.js';
import { Sheet } from './Toasts.jsx';

export const STAGES = [
  { min: 1, name: 'Étincelle', s: 0.62, colors: ['#ffc15a', '#ff8a3d', '#fff0b8'] },
  { min: 3, name: 'Flammèche', s: 0.74, colors: ['#ffa64a', '#ff6a2b', '#ffe49a'] },
  { min: 6, name: 'Flamme', s: 0.86, colors: ['#ff8a3d', '#f0482b', '#ffd877'], arms: true },
  { min: 10, name: 'Brasier', s: 0.96, colors: ['#ff6a3a', '#d42a2a', '#ffbf57'], arms: true, sparks: true },
  { min: 15, name: 'Feu bleu', s: 1, colors: ['#7cc0ff', '#2b6fe0', '#eaf6ff'], arms: true, sparks: true },
  { min: 22, name: 'Phénix', s: 1, colors: ['#ffd25a', '#e8613c', '#fff5cc'], arms: true, sparks: true, wings: true },
];
export const stageFor = (level) => STAGES.reduce((b, st, i) => (level >= st.min ? i : b), 0);
export const mascotName = (settings = getState().kv.settings) => (settings.mascotName || 'Braisou').slice(0, 20);

const BODY = 'M50 92C27 92 18 77 20 62C22 51 29 45 33 37C35 31 34 25 31 19C39 21 44 27 45 33C47 24 52 14 61 8C60 17 63 24 68 30C73 36 77 41 79 49C82 58 82 66 80 72C76 85 64 92 50 92Z';
const CORE = 'M50 89C38 89 32 81 33 72C34 64 40 60 43 53C45 58 47 60 49 58C51 52 55 47 60 44C60 52 64 56 66 62C69 70 66 80 61 85C58 88 54 89 50 89Z';

/** Tenues : dessinées dans le repère du corps (visage autour de y = 64). */
const HATS = {
  beret: <g><ellipse cx="47" cy="40" rx="20" ry="7" fill="#2c3550" /><path d="M29 40c2-9 12-14 20-14s17 4 19 12c-8 4-30 6-39 2z" fill="#36405f" /><circle cx="50" cy="25.5" r="2.4" fill="#36405f" /></g>,
  grad: <g><path d="M33 40c0-6 7-9 17-9s17 3 17 9v3H33z" fill="#1d2433" /><path d="M24 31 50 22l26 9-26 9z" fill="#2a3346" /><path d="M50 31l14 4v9" stroke="#f3c94f" stroke-width="1.6" fill="none" /><circle cx="64" cy="45" r="2.2" fill="#f3c94f" /></g>,
  wizard: <g><path d="M30 42 52 6l16 36z" fill="#4b3aa8" /><ellipse cx="49" cy="42" rx="23" ry="5" fill="#3a2c8a" /><path d="M45 24l1.5 3 3 .4-2.2 2 .6 3-2.9-1.5-2.8 1.5.5-3-2.2-2 3.1-.4z" fill="#ffe08a" /><circle cx="58" cy="33" r="1.4" fill="#ffe08a" /></g>,
  crown: <g><path d="M33 42l-2-15 9 7 10-12 10 12 9-7-2 15z" fill="#f3c94f" stroke="#c99a1e" stroke-width="1.2" stroke-linejoin="round" /><circle cx="50" cy="35" r="2.6" fill="#e8613c" /><circle cx="40" cy="38" r="1.7" fill="#3a85cf" /><circle cx="60" cy="38" r="1.7" fill="#2f9e74" /></g>,
  cap: <g><path d="M31 42c0-10 8-16 19-16s19 6 19 16z" fill="#e8613c" /><path d="M50 42h28c0 3-3 5-8 5H50z" fill="#c4472a" /><circle cx="50" cy="26.5" r="2" fill="#c4472a" /></g>,
  santa: <g><path d="M31 41c2-15 14-23 27-21 8 1 14 8 15 17-5-4-9-5-13-4z" fill="#d93a3a" /><ellipse cx="50" cy="42" rx="21" ry="5.5" fill="#fff" /><circle cx="73" cy="38" r="4.5" fill="#fff" /></g>,
  chef: <g><rect x="35" y="33" width="30" height="10" rx="2" fill="#fff" stroke="#dfe3ea" /><path d="M34 34c-6-2-6-12 2-12 1-6 9-8 13-4 4-5 12-3 13 3 8-1 9 10 3 13z" fill="#fff" stroke="#dfe3ea" /></g>,
  flower: <g>{[0, 72, 144, 216, 288].map((a) => <ellipse cx="62" cy="34" rx="3.2" ry="5.4" fill="#ff9ec4" transform={`rotate(${a} 62 39)`} />)}<circle cx="62" cy="39" r="3" fill="#ffd25a" /></g>,
};
const ACCS = {
  glasses: <g fill="none" stroke="#1d2433" stroke-width="2"><circle cx="41" cy="64" r="6.5" /><circle cx="59" cy="64" r="6.5" /><path d="M47.5 63.5c1.5-1.2 3.5-1.2 5 0M34.5 62.5l-6-2M65.5 62.5l6-2" /></g>,
  goggles: <g><rect x="31" y="57" width="38" height="14" rx="7" fill="#9fd8ff" fill-opacity=".45" stroke="#2b6fe0" stroke-width="2.2" /><path d="M50 58v12" stroke="#2b6fe0" stroke-width="2" /><path d="M24 62h7M69 62h7" stroke="#2b6fe0" stroke-width="3" stroke-linecap="round" /></g>,
  bow: <g><path d="M50 84l-10-6v12zM50 84l10-6v12z" fill="#d93a6a" /><circle cx="50" cy="84" r="2.6" fill="#b52a55" /></g>,
  scarf: <g><path d="M27 79c12 7 34 7 46 0l1 6c-13 7-35 7-48 0z" fill="#3a85cf" /><path d="M62 84l3 10 6-2-3-9z" fill="#2f6fb0" /><path d="M30 81l1 4M38 84l.5 4M46 85v4M54 85v4" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" /></g>,
  headphones: <g><path d="M24 64c0-18 11-28 26-28s26 10 26 28" fill="none" stroke="#2c3550" stroke-width="3.4" /><rect x="19" y="58" width="9" height="15" rx="4" fill="#e8613c" /><rect x="72" y="58" width="9" height="15" rx="4" fill="#e8613c" /></g>,
  mustache: <g><path d="M50 71c-3-3-9-4-12-1 2 0 3 2 5 3 3 1 6 0 7-2zM50 71c3-3 9-4 12-1-2 0-3 2-5 3-3 1-6 0-7-2z" fill="#4a2c1a" /></g>,
  medal: <g><path d="M45 76l5 8 5-8" fill="none" stroke="#3a85cf" stroke-width="3" /><circle cx="50" cy="87" r="4.5" fill="#f3c94f" stroke="#c99a1e" /></g>,
};

const EYE_Y = 64;
function Face({ mood }) {
  const eye = (x) => {
    if (mood === 'proud' || mood === 'love') return <path d={`M${x - 4.5} ${EYE_Y + 1.5}q4.5-6 9 0`} fill="none" stroke="#2a1608" stroke-width="2.6" stroke-linecap="round" />;
    if (mood === 'sleepy') return <path d={`M${x - 4} ${EYE_Y + 1}h8`} stroke="#2a1608" stroke-width="2.4" stroke-linecap="round" />;
    const r = mood === 'wow' ? 5 : 4.2;
    return (
      <g class="m-eye">
        <ellipse cx={x} cy={EYE_Y} rx={r * 0.85} ry={r * 1.1} fill="#2a1608" />
        <circle cx={x + 1.4} cy={EYE_Y - 1.8} r={1.5} fill="#fff" />
      </g>
    );
  };
  const mouth = {
    happy: <path d="M44 73q6 6 12 0" fill="none" stroke="#2a1608" stroke-width="2.4" stroke-linecap="round" />,
    proud: <path d="M42.5 72q7.5 9 15 0z" fill="#7a2a12" stroke="#2a1608" stroke-width="2" stroke-linejoin="round" />,
    love: <path d="M42.5 72q7.5 9 15 0z" fill="#7a2a12" stroke="#2a1608" stroke-width="2" stroke-linejoin="round" />,
    wow: <ellipse cx="50" cy="75" rx="3.4" ry="4" fill="#7a2a12" stroke="#2a1608" stroke-width="1.8" />,
    sad: <path d="M45 77q5-4 10 0" fill="none" stroke="#2a1608" stroke-width="2.4" stroke-linecap="round" />,
    think: <path d="M45 75q4 1.5 10-1" fill="none" stroke="#2a1608" stroke-width="2.4" stroke-linecap="round" />,
    sleepy: <ellipse cx="50" cy="75" rx="2.2" ry="1.6" fill="#7a2a12" />,
  }[mood] || null;
  return (
    <g>
      {mood === 'sad' && <path d="M35.5 58.5l7-2.5M64.5 58.5l-7-2.5" stroke="#2a1608" stroke-width="2" stroke-linecap="round" />}
      {mood === 'think' && <path d="M55 56.5q4-2.5 8 0" fill="none" stroke="#2a1608" stroke-width="2" stroke-linecap="round" />}
      {eye(41)}{eye(59)}
      <ellipse cx="35" cy="71" rx="4" ry="2.4" fill="#ff5f6d" opacity=".35" />
      <ellipse cx="65" cy="71" rx="4" ry="2.4" fill="#ff5f6d" opacity=".35" />
      {mouth}
      {mood === 'love' && <path d="M73 46c-1.5-3-6-2-5 1.5L73 52l5-4.5c1-3.5-3.5-4.5-5-1.5z" fill="#ff5f8a" class="m-heart" />}
    </g>
  );
}

/** La mascotte. `level` : niveau (sinon le tien), `hat`/`acc` : identifiants d'objets. */
export function Mascot({ size = 96, mood = 'happy', level, hat, acc, skin, animate = true, dim = false, stage: forceStage }) {
  const s = useStore();
  const lv = level ?? levelFor(s.game?.xp || 0).level;
  const si = forceStage ?? stageFor(lv);
  const st = STAGES[si];
  const set = s.kv.settings;
  const flame = skin !== undefined ? skin : equipped(set, 'flame');
  const colors = flame?.colors && si < 4 ? flame.colors : st.colors;
  const hatId = (hat ?? equipped(set, 'mhat')?.id ?? '').split(':')[1];
  const accId = (acc ?? equipped(set, 'macc')?.id ?? '').split(':')[1];
  const uid = `m${si}${colors[0].slice(1)}`;
  const arms = st.arms;
  const up = mood === 'proud' || mood === 'love';
  return (
    <svg class={`mascot ${animate ? 'anim' : ''} ${dim ? 'dim' : ''} st-${si}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}b`} cx="50%" cy="72%" r="70%">
          <stop offset="0" stop-color={colors[2]} />
          <stop offset=".45" stop-color={colors[0]} />
          <stop offset="1" stop-color={colors[1]} />
        </radialGradient>
        <linearGradient id={`${uid}c`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="#fff" stop-opacity=".9" />
          <stop offset="1" stop-color={colors[2]} stop-opacity=".2" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="95" rx={26 * st.s} ry="3" fill="#000" opacity=".1" class="m-shadow" />
      <g class="m-bob">
        <g transform={`translate(50 92) scale(${st.s}) translate(-50 -92)`}>
          {st.wings && (
            <g class="m-wings">
              <path d="M24 66C8 60 2 44 6 32c6 8 12 10 20 12-6 3-7 9-2 22z" fill="#ffb347" stroke="#e8613c" stroke-width="1.5" />
              <path d="M76 66c16-6 22-22 18-34-6 8-12 10-20 12 6 3 7 9 2 22z" fill="#ffb347" stroke="#e8613c" stroke-width="1.5" />
            </g>
          )}
          {arms && (
            <g stroke={colors[1]} stroke-width="6" stroke-linecap="round" fill="none">
              <path d={up ? 'M24 70q-8-6-9-16' : 'M24 72q-7 3-8 10'} />
              <path d={up ? 'M76 70q8-6 9-16' : 'M76 72q7 3 8 10'} />
            </g>
          )}
          <path d={BODY} fill={`url(#${uid}b)`} class="m-body" />
          <path d={CORE} fill={`url(#${uid}c)`} opacity=".55" class="m-core" />
          {accId === 'scarf' || accId === 'bow' || accId === 'medal' ? ACCS[accId] : null}
          <Face mood={dim ? 'sleepy' : mood} />
          {accId && !['scarf', 'bow', 'medal'].includes(accId) ? ACCS[accId] : null}
          {hatId && HATS[hatId]}
        </g>
        {st.sparks && animate && <g class="m-sparks">{[[18, 30], [84, 24], [80, 60], [14, 58]].map(([x, y], i) => <circle cx={x} cy={y} r="1.8" fill={colors[0]} style={{ animationDelay: `${i * 0.6}s` }} />)}</g>}
        {dim && <text x="72" y="30" class="m-z" font-size="12" font-weight="800" fill="var(--ink-3)">z</text>}
      </g>
    </svg>
  );
}

// ------------------------------------------------------------------ messages
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const LINES = {
  'ex-easy': [['proud', 'Facile ! Tu l’as plié en deux temps trois mouvements.'], ['proud', 'Trop simple pour toi, celui-là 😎'], ['love', 'Propre. Le colleur n’aurait rien eu à redire.']],
  'ex-good': [['happy', 'Réussi ! Ça rentre, je le sens.'], ['proud', 'Bien joué, ma flamme grandit 🔥'], ['happy', 'Un de plus dans la poche.'], ['happy', 'Joli. On enchaîne ?']],
  'ex-help': [['think', 'Avec un coup de pouce, c’est déjà bien. Je te le ressors bientôt.'], ['happy', 'L’indication, c’est fait pour ça. La prochaine fois, sans !'], ['think', 'Relis la méthode du corrigé : c’est elle qu’il faut retenir.']],
  'ex-fail': [['sad', 'Pas grave : c’est en ratant qu’on apprend. Je te le repropose demain.'], ['think', 'Bloquer, ça arrive à tout le monde. Note l’idée clé du corrigé.'], ['happy', 'On le retentera à tête reposée 💪']],
  'ex-hard': [['wow', 'Un exercice ★★★★ réussi ?! Respect.'], ['proud', 'Les plus durs, c’est là que tout se joue. Bravo !']],
  'series-done': [['proud', 'Séance terminée ! Je me sens grandir 🔥'], ['love', 'Voilà ce que j’appelle une séance. Fier·e de toi !'], ['proud', 'Objectif du jour : rempli. Repose-toi bien.']],
  'series-big': [['wow', 'Quelle séance ! Tu ne t’arrêtes plus.'], ['love', 'Tu m’as nourri pour la semaine 😄']],
  record: [['wow', 'Nouveau record ! Tu calcules plus vite que ton ombre.'], ['proud', 'Record battu. La calculatrice peut prendre sa retraite.']],
  great: [['proud', 'Presque sans faute, impressionnant !'], ['love', 'Des réflexes de concours, ça.']],
  ok: [['happy', 'Pas mal ! Refais une série demain, tu iras plus vite.'], ['think', 'Regarde bien les erreurs : ce sont toujours les mêmes pièges.']],
  tough: [['think', 'Dur aujourd’hui. Revois les « À revoir », puis retente.'], ['sad', 'Ça viendra : c’est à force de gammes qu’on devient virtuose.']],
  'cards-done': [['happy', 'Cartes révisées, ta mémoire te remercie.'], ['proud', 'Toutes les cartes du jour : check ✓']],
  'quiz-win': [['love', 'Victoire ! Toute la classe s’en souviendra.'], ['proud', 'Premier du quiz, rien que ça 👑']],
  'quiz-done': [['happy', 'Bien joué ! La prochaine, c’est la tienne.']],
  levelup: [['wow', 'Je change d’apparence ! Regarde-moi ça ✨']],
};
const subs = new Set();
/** Fait parler la mascotte (bulle en bas de l'écran). */
export function mascotSay(kind, ctx = {}) {
  const set = getState().kv.settings;
  if (set.mascot === false) return;
  const [mood, text] = ctx.text ? [ctx.mood || 'happy', ctx.text] : pickOne(LINES[kind] || LINES['ex-good']);
  subs.forEach((f) => f({ id: Date.now(), mood, text: text.replace('{n}', mascotName(set)), ms: ctx.ms || 3600 }));
}
export const mascotLine = (kind) => pickOne(LINES[kind] || LINES['ex-good']);

/** Bulle de la mascotte (globale). */
export function MascotHost() {
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    let t;
    const f = (m) => { setMsg(m); clearTimeout(t); t = setTimeout(() => setMsg(null), m.ms); };
    subs.add(f);
    return () => { subs.delete(f); clearTimeout(t); };
  }, []);
  if (!msg) return null;
  return (
    <div class="mascot-pop" key={msg.id} onClick={() => setMsg(null)} role="status">
      <Mascot size={58} mood={msg.mood} />
      <div class="mascot-bubble">{msg.text}</div>
    </div>
  );
}

/** Grande mascotte avec bulle (écrans de fin). */
export function MascotSpeech({ kind, mood, text, size = 120 }) {
  const [line] = useState(() => (text ? [mood || 'happy', text] : mascotLine(kind)));
  const on = useStore((st) => st.kv.settings.mascot !== false);
  if (!on) return null;
  return (
    <div class="mascot-speech pop">
      <Mascot size={size} mood={line[0]} />
      <div class="mascot-bubble big">{line[1]}</div>
    </div>
  );
}

/** Message du jour sur l'accueil, selon ce qui t'attend. */
export function dailyLine(s) {
  const g = s.game;
  const h = new Date().getHours();
  if (!g) return ['happy', 'Salut !'];
  if (g.doneToday > 0 && g.doneToday >= (s.kv.settings.dailyGoal || 3)) return pickOne([['proud', 'Objectif du jour atteint. Le reste, c’est du bonus !'], ['love', 'Journée validée. Tu peux être fier·e.']]);
  if (g.doneToday > 0) return ['happy', `Bien parti ! Encore un peu et ma flamme sera au top.`];
  if (g.streak > 0) return h >= 20 ? ['sad', `Ne me laisse pas m’éteindre ce soir : ${g.streak} jour${g.streak > 1 ? 's' : ''} d’affilée en jeu !`] : ['think', `${g.streak} jour${g.streak > 1 ? 's' : ''} d’affilée. Un exercice pour continuer ?`];
  if (h < 12) return ['happy', 'Bonjour ! Une petite gamme de calcul pour se réveiller ?'];
  return ['happy', 'On allume la flamme ? Un exercice suffit pour commencer.'];
}

/** Fiche de la mascotte : nom, stades, tenues. */
export function MascotSheet({ onClose }) {
  const s = useStore();
  const lv = levelFor(s.game?.xp || 0);
  const si = stageFor(lv.level);
  const [name, setName] = useState(mascotName(s.kv.settings));
  const owned = s.hx.owned;
  const next = STAGES[si + 1];
  const saveName = () => { const n = name.trim().slice(0, 20); updateSettings({ mascotName: n || 'Braisou' }); };
  const row = (cat) => ITEMS.filter((i) => i.cat === cat).map((it) => {
    const has = owned.has(it.id), on = equipped(s.kv.settings, cat).id === it.id;
    return (
      <button class={`m-outfit ${on ? 'on' : ''} ${has ? '' : 'locked'}`} onClick={() => (has ? equipItem(it.id) : (location.hash = '#/shop?cat=mascot'))} title={it.name}>
        <Mascot size={52} animate={false} hat={cat === 'mhat' ? it.id : undefined} acc={cat === 'macc' ? it.id : undefined} />
        <span class="tiny">{has ? it.name : `🔒 ${it.price} HX`}</span>
      </button>
    );
  });
  return (
    <Sheet onClose={onClose}>
      <div class="center"><Mascot size={140} mood="love" /></div>
      <div class="row" style={{ gap: 8, marginTop: 6 }}>
        <input class="input grow" value={name} maxLength={20} onInput={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} aria-label="Nom de ta mascotte" />
      </div>
      <p class="small muted center" style={{ margin: '8px 0 0' }}>{STAGES[si].name} · niveau {lv.level}{next ? ` · devient ${next.name.toLowerCase()} au niveau ${next.min}` : ' · stade ultime !'}</p>
      <div class="m-stages">
        {STAGES.map((st, i) => (
          <div class={`m-stage ${i <= si ? 'got' : ''} ${i === si ? 'cur' : ''}`}>
            <Mascot size={44} stage={i} level={st.min} animate={false} mood="happy" skin={null} hat="" acc="" />
            <span class="tiny">{i <= si ? st.name : `niv. ${st.min}`}</span>
          </div>
        ))}
      </div>
      <div class="section-title"><h2>Chapeaux</h2><a class="small" href="#/shop?cat=mascot" onClick={onClose}>Boutique</a></div>
      <div class="m-outfits">{row('mhat')}</div>
      <div class="section-title"><h2>Accessoires</h2></div>
      <div class="m-outfits">{row('macc')}</div>
      <div class="set-row" style={{ marginTop: 14 }}>
        <div><b class="small">Messages de {mascotName(s.kv.settings)}</b><div class="tiny muted">Félicitations et remarques après les exercices</div></div>
        <button class={`switch ${s.kv.settings.mascot !== false ? 'on' : ''}`} onClick={() => updateSettings({ mascot: s.kv.settings.mascot === false })} aria-label="Messages de la mascotte" />
      </div>
      <button class="btn primary big" style={{ marginTop: 14, width: '100%' }} onClick={onClose}>Fermer</button>
    </Sheet>
  );
}

export const mascotItem = (id) => ITEM_BY_ID[id];
