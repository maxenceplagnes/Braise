// Culture générale (colle de français), en trois parties :
//   Apprendre : des fiches d'œuvres rangées par thème, que l'on marque « apprises » (les secondaires viennent après) ;
//   Carte : les sujets de colle et les œuvres reliées à chacun (CultureMap.jsx) ;
//   Se tester : des questions sur les œuvres apprises, qui reviennent tant qu'elles ne sont pas sues,
//               plus deux entraînements à l'oral (raconter une œuvre, trouver des références).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, setCultureLearned, answerCulture } from '../lib/store.js';
import { CULTURE_THEMES } from '../data/culture.js';
import { MAIN, BONUS, WORKS, BY_ID, LINKS } from '../data/cultureAll.js';
import { CULTURE_QUIZ } from '../data/cultureQuiz.js';
import { CULTURE_PB, CULTURE_CIT, CULTURE_VOC } from '../data/culturePb.js';
import { CultureMap } from './CultureMap.jsx';
import { KINDS, kindOf, tagsOf, learnedCulture, dueCulture, isSolid, makeQuiz, norm, author } from '../lib/culture.js';
import { useFull } from '../lib/cultureFull.js';
import { dayKey } from '../lib/dates.js';
import { plural } from '../lib/recap.js';
import { Icon, Back } from '../components/Icon.jsx';

export { WORKS };
const HAY = new Map(WORKS.map((w) => [w.id, norm([w.t, w.sub, w.a, w.g, w.s, CULTURE_THEMES[w.th - 1][0], ...LINKS.of.get(w.id).map((s) => s.name)].join(' '))]));
const KIND_ICON = { idees: 'bulb', recit: 'book', theatre: 'feather', ecran: 'play', art: 'palette' };
const href = (w) => `#/culture/o/${w.id}`;
const session = { th: 0, q: '', kind: '', state: '' }; // la liste reste comme on l'a laissée en revenant d'une fiche
const BACK = <Back href="#/culture">Culture générale</Back>;
const BACK_TEST = <Back href="#/culture/test">Se tester</Back>;

export function Culture({ arg, sub, query }) {
  if (arg === 'o' && BY_ID[sub]) return <Sheet w={BY_ID[sub]} from={LINKS.subjects.find((s) => s.id === query?.get('de'))} />;
  if (arg === 'carte') return <CultureMap id={sub} from={query?.get('o')} />;
  if (arg === 'quiz') return <Quiz scope={sub || 'appris'} />;
  if (arg === 'raconter') return <Tell first={sub} />;
  if (arg === 'pb') return <Problems />;
  return <Hub test={arg === 'test'} />;
}

function Hub({ test }) {
  const kv = useStore((s) => s.kv);
  const due = dueCulture(kv).length;
  return (
    <div class="stack cu-page fit">
      <div class="page-head">
        <div>
          <Back href="#/outils?s=francais">Outils de français</Back>
          <div class="eyebrow">Colle de français</div>
          <h1>Culture générale</h1>
        </div>
      </div>
      <div class="seg ph-seg cu-tabs">
        <a class={test ? '' : 'on'} href="#/culture" aria-current={test ? undefined : 'page'}>Apprendre</a>
        <a href="#/culture/carte">Carte</a>
        <a class={test ? 'on' : ''} href="#/culture/test" aria-current={test ? 'page' : undefined}>Se tester{due > 0 && <span class="cu-count">{due}</span>}</a>
      </div>
      {test ? <Test kv={kv} /> : <Learn kv={kv} />}
    </div>
  );
}

/* ---------------------------------------------------------------- apprendre */
function Row({ w, st }) {
  return (
    <a class="cu-row" href={href(w)}>
      <span class={`cu-ic ${st ? 'ok' : ''}`}><Icon name={st ? 'check' : KIND_ICON[kindOf(w)]} size={16} /></span>
      <span class="grow" style={{ minWidth: 0 }}>
        <b>{w.t}</b>
        <span class="small muted">{author(w)} · {w.d}</span>
      </span>
      {isSolid(st) ? <span class="lt-pill mint">retenue</span> : st ? <span class="tiny muted">apprise</span> : w.x ? <span class="tiny faint">secondaire</span> : null}
    </a>
  );
}

function Learn({ kv }) {
  const [f, setF] = useState({ ...session });
  const put = (p) => { Object.assign(session, p); setF({ ...session }); };
  const st = new Map(learnedCulture(kv).map((x) => [x.id, x]));
  const n = MAIN.filter((w) => st.has(w.id)).length, all = n === MAIN.length, nx = BONUS.filter((w) => st.has(w.id)).length;
  // les secondaires rejoignent les thèmes quand les principales sont apprises (ou une par une, si on en apprend avant)
  const here = WORKS.filter((w) => all || !w.x || st.has(w.id));
  const q = norm(f.q.trim()).split(/\s+/).filter(Boolean);
  const filtering = q.length > 0 || f.kind || f.state;
  const shown = (q.length ? WORKS : here).filter((w) => q.every((x) => HAY.get(w.id).includes(x)) && (!f.kind || kindOf(w) === f.kind) && (!f.state || (f.state === 'ok') === st.has(w.id)));
  // une œuvre proposée par jour
  const full = useFull(), pool = (all ? BONUS : MAIN).filter((w) => !st.has(w.id));
  const idea = pool.length ? pool[[...dayKey()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % pool.length] : null;
  return (
    <>
      <div class="card">
        <div class="row between"><b>{n} / {MAIN.length} œuvres apprises</b><span class="tiny faint">{all ? `et ${nx} / ${BONUS.length} secondaires` : 'une dizaine bien sues suffit pour commencer'}</span></div>
        <div class="bar cu-bar"><span style={{ width: `${(all ? nx / BONUS.length : n / MAIN.length) * 100}%` }} /></div>
        {idea && (
          <a class="cu-idea" href={href(idea)}>
            <span class="grow" style={{ minWidth: 0 }}>
              <span class="eyebrow">À découvrir aujourd’hui</span>
              <b>{idea.t}</b>
              <span class="small muted">{idea.u || full?.[idea.id]?.u || idea.o}</span>
            </span>
            <Icon name="chevron" size={18} />
          </a>
        )}
      </div>
      <label class="field" style={{ margin: 0 }}><input type="search" value={f.q} onInput={(e) => put({ q: e.target.value })} placeholder="Titre, auteur ou sujet : liberté, Camus…" aria-label="Chercher une œuvre" /></label>
      <div class="cu-filters">
        {[['', 'Tous les genres'], ...KINDS].map(([k, l]) => <button class={`chip-btn ${f.kind === k ? 'on' : ''}`} aria-pressed={f.kind === k} onClick={() => put({ kind: k })}>{l}</button>)}
      </div>
      <div class="seg small-seg ph-seg">
        {[['', 'Toutes'], ['new', 'À apprendre'], ['ok', 'Apprises']].map(([k, l]) => <button class={f.state === k ? 'on' : ''} aria-pressed={f.state === k} onClick={() => put({ state: k })}>{l}</button>)}
      </div>
      {CULTURE_THEMES.map(([name, ask], i) => {
        const list = shown.filter((w) => w.th === i + 1);
        if (!list.length) return null;
        const mine = here.filter((w) => w.th === i + 1), open = !!filtering || f.th === i + 1;
        return (
          <div class="card cu-theme">
            <button class="cu-th" aria-expanded={open} disabled={!!filtering} onClick={() => put({ th: open ? 0 : i + 1 })}>
              <span class="grow"><b>{name}</b><span class="tiny muted">{mine.filter((w) => st.has(w.id)).length}/{mine.length} apprises</span></span>
              {!filtering && <Icon name="chevron" size={17} />}
            </button>
            {open && (
              <div>
                {!filtering && <p class="small muted cu-ask">{ask}</p>}
                {list.map((w) => <Row w={w} st={st.get(w.id)} />)}
              </div>
            )}
          </div>
        );
      })}
      {!shown.length && <p class="muted center">Aucune œuvre ne correspond.</p>}
      {!all && !filtering && (
        <details class="card cu-more cu-bonus"><summary><span class="grow"><b>Pour aller plus loin</b><span class="tiny muted" style={{ display: 'block' }}>{plural(BONUS.length, 'œuvre')} secondaires, quand tu auras appris les {MAIN.length} principales</span></span><Icon name="lock" size={17} /></summary>
          <p class="small muted">Elles rejoindront les thèmes ci-dessus à ce moment-là : il t’en reste {MAIN.length - n}. Rien ne t’empêche d’en lire une avant.</p>
          {BONUS.map((w) => <Row w={w} st={st.get(w.id)} />)}
        </details>
      )}
      <details class="card cu-more"><summary><b>Citations courtes</b><span class="tiny faint">{CULTURE_CIT.length}</span></summary>
        <p class="small muted">Cinq ou six bien expliquées suffisent.</p>
        {CULTURE_CIT.map(([, src, c, note, th]) => <div class="cu-cit"><b>{c}</b><div class="small muted">{src}{note && ` (${note})`} · {th}</div></div>)}
      </details>
      <details class="card cu-more"><summary><b>Vocabulaire utile</b><span class="tiny faint">{CULTURE_VOC.length}</span></summary>
        {CULTURE_VOC.map(([m, d]) => <div class="cu-cit"><b>{m}</b><div class="small muted">{d}</div></div>)}
      </details>
      <p class="tiny faint center">Ne dis pas à l’oral que tu as lu une œuvre si tu n’en connais que la fiche : présente l’idée, sans plus.</p>
    </>
  );
}

/* ---------------------------------------------------------------- fiche */
const Text = ({ t }) => t.split('\n').map((p) => <p>{p}</p>);
/** Le contenu d'une fiche. Le texte complet arrive à part ; sans lui, on montre la version courte. */
function Body({ w }) {
  const full = useFull(), x = w.u ? w : full?.[w.id];
  if (!x && !full) return <p class="muted cu-wait" role="status">La fiche arrive…</p>;
  const parts = x
    ? [['En une phrase', x.u, 'cu-key'], ['Le contexte', x.ctx], [x.hl, x.h], ['L’idée, simplement', x.idee || w.i], ...(w.c ? [['Un détail à citer', w.c]] : []), ['À dire en colle', x.dire, 'cu-say'], ['Une objection', w.n]]
    : [['L’œuvre', w.o], ['L’idée', w.i, 'cu-key'], ['À citer', w.c, 'cu-say'], ['Nuance', w.n]];
  return parts.map(([h, t, cls]) => <section class={`cu-sec ${cls || ''}`}><h3>{h}</h3><Text t={t} /></section>);
}

function Sheet({ w, from }) {
  const kv = useStore((s) => s.kv);
  const st = new Map(learnedCulture(kv).map((x) => [x.id, x])), me = st.get(w.id);
  const todo = (l) => l.find((x) => x.id !== w.id && !st.has(x.id));
  // depuis la carte, on continue dans le même sujet ; sinon dans le même thème, les principales d'abord
  const list = [...MAIN, ...(w.x || MAIN.every((x) => st.has(x.id)) ? BONUS : [])], after = list.slice(list.indexOf(w) + 1);
  const next = (from && todo(from.works.filter((x) => !x.x || w.x))) || todo(after.filter((x) => x.th === w.th)) || todo(list.filter((x) => x.th === w.th)) || todo([...after, ...list]);
  const link = (x) => (from?.works.includes(x) ? `${href(x)}?de=${from.id}` : href(x));
  return (
    <div class="stack cu-page cu-open">
      <div class="page-head">
        <div>
          {from ? <Back href={`#/culture/carte/${from.id}?o=${w.id}`}>Carte des thèmes</Back> : BACK}
          <div class="eyebrow">{CULTURE_THEMES[w.th - 1][0]}</div>
          <h1>{w.t}</h1>
          {w.sub && <div class="muted">{w.sub}</div>}
        </div>
      </div>
      <div class="cu-meta"><b>{w.a}</b><span>{w.d}</span><span>{w.g}</span></div>
      <article class="card cu-sheet">
        <Body w={w} />
        <div class="cu-tags"><span class="tiny faint">Sert pour</span>{tagsOf(w).map((x) => <span class="chip">{x}</span>)}</div>
        <div class="cu-tags cu-links"><span class="tiny faint">Sur la carte</span>{LINKS.of.get(w.id).map((x) => <a class="chip" href={`#/culture/carte/${x.id}?o=${w.id}`}>{x.name}</a>)}</div>
      </article>
      {me ? (
        <div class="card cu-done">
          <div class="row" style={{ gap: 10 }}>
            <span class="cu-ic ok"><Icon name="check" size={16} /></span>
            <span class="grow"><b>{isSolid(me) ? 'Bien retenue' : 'Œuvre apprise'}</b><span class="small muted" style={{ display: 'block' }}>{me.n ? `${me.ok} bonne${me.ok > 1 ? 's' : ''} réponse${me.ok > 1 ? 's' : ''} sur ${me.n}` : 'Elle fait maintenant partie de tes tests.'}</span></span>
          </div>
          <div class="row wrap" style={{ gap: 8, marginTop: 12 }}>
            <a class="btn primary" href={`#/culture/quiz/${w.id}`}><Icon name="target" size={16} /> Me tester dessus</a>
            {next && <a class="btn outline" href={link(next)}>Œuvre suivante</a>}
            <button class="btn ghost" onClick={() => setCultureLearned(w.id, false)}>Je ne la sais plus</button>
          </div>
        </div>
      ) : (
        <div class="cu-act">
          <button class="btn primary block" onClick={() => setCultureLearned(w.id, true)}><Icon name="check" size={17} /> J’ai appris cette œuvre</button>
          <p class="tiny muted center">Cache la fiche et raconte l’œuvre à voix haute : si tu y arrives, elle est apprise.</p>
          {next && <a class="btn ghost block" href={link(next)}>Passer à la suivante</a>}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- se tester */
function Test({ kv }) {
  const items = learnedCulture(kv).filter((x) => BY_ID[x.id]);
  const [th, setTh] = useState('');
  const due = dueCulture(kv).filter((x) => BY_ID[x.id]).length;
  const themes = CULTURE_THEMES.map(([name], i) => [i + 1, name, items.filter((x) => BY_ID[x.id].th === i + 1).length]).filter((x) => x[2]);
  const pool = MAIN.every((w) => items.some((x) => x.id === w.id)) ? WORKS : MAIN;
  const weak = items.filter((x) => x.n && x.ivl <= 1).sort((a, b) => (b.last || 0) - (a.last || 0)).slice(0, 6);
  return (
    <>
      {items.length ? (
        <div class="card">
          <b>{due ? `${plural(due, 'œuvre')} à revoir` : 'Tout est à jour'}</b>
          <p class="small muted" style={{ margin: '4px 0 12px' }}>{due ? 'Dix questions sur les œuvres que tu as apprises : qui, quand, de quoi ça parle.' : `Tes ${items.length} œuvres reviendront plus tard, mais tu peux t’entraîner quand tu veux.`}</p>
          {themes.length > 1 && (
            <label class="field"><span class="small">Thème</span>
              <select value={th} onChange={(e) => setTh(e.target.value)}>
                <option value="">Toutes mes œuvres ({items.length})</option>
                {themes.map(([i, name, n]) => <option value={`th-${i}`}>{name} ({n})</option>)}
              </select>
            </label>
          )}
          <a class="btn primary block cu-go" href={`#/culture/quiz/${th || 'appris'}`}><Icon name="play" size={16} /> Lancer le test</a>
        </div>
      ) : (
        <div class="card cu-empty">
          <b>Apprends d’abord une œuvre</b>
          <p class="small muted">Ouvre une fiche, lis-la, puis touche « J’ai appris cette œuvre ». Les questions porteront sur celles que tu as validées.</p>
          <a class="btn primary" href="#/culture">Choisir une œuvre</a>
        </div>
      )}
      <div class="tn-actions cu-actions">
        <a class="card tn-action" href="#/culture/raconter"><b>Raconter une œuvre</b><span class="small muted">Une minute à voix haute, puis tu compares avec la fiche</span></a>
        <a class="card tn-action" href="#/culture/pb"><b>Trouver des références</b><span class="small muted">Quelles œuvres citer sur une question de colle</span></a>
        <a class="card tn-action" href="#/culture/quiz/tout"><b>Test surprise</b><span class="small muted">Sur {pool === MAIN ? 'les' : 'toutes les'} {pool.length} œuvres{pool === MAIN ? ' principales' : ''}, même celles que tu n’as pas apprises</span></a>
      </div>
      {weak.length > 0 && (
        <div class="card cu-theme">
          <div class="cu-th"><span class="grow"><b>À relire</b><span class="tiny muted">tu as eu une erreur dessus</span></span></div>
          {weak.map((x) => <Row w={BY_ID[x.id]} st={x} />)}
        </div>
      )}
    </>
  );
}

function Quiz({ scope }) {
  const kv = useStore((s) => s.kv);
  const one = BY_ID[scope], all = scope === 'tout';
  const draw = () => {
    const items = learnedCulture(kv);
    const ids = one ? [scope] : all ? (MAIN.every((w) => items.some((x) => x.id === w.id)) ? WORKS : MAIN).map((w) => w.id) : items.map((x) => x.id).filter((id) => BY_ID[id] && (!scope.startsWith('th-') || BY_ID[id].th === Number(scope.slice(3))));
    return makeQuiz(ids, WORKS, { n: one ? 5 : 10, items, quiz: CULTURE_QUIZ, cits: CULTURE_CIT });
  };
  const [qs, setQs] = useState(draw);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [res, setRes] = useState([]); // premières réponses seulement : { id, good }
  const nextRef = useRef(null);
  const q = qs[i], total = qs.filter((x) => !x.again).length;
  const choose = (o) => {
    if (pick != null || !q) return;
    setPick(o);
    const good = o === q.good;
    if (!q.again) { setRes([...res, { id: q.id, good }]); answerCulture(q.id, good); }
    if (!good && (q.again || 0) < 2) setQs([...qs, { ...q, again: (q.again || 0) + 1 }]); // ratée : elle revient à la fin, deux fois au plus
  };
  const next = () => { setPick(null); setI(i + 1); scrollTo(0, 0); };
  useEffect(() => { if (pick != null) nextRef.current?.focus({ preventScroll: true }); }, [pick]);
  useEffect(() => {
    const key = (e) => { const n = Number(e.key); if (pick == null && q && n >= 1 && n <= q.opts.length && !e.ctrlKey && !e.metaKey) choose(q.opts[n - 1]); };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  });
  const back = one ? <Back href={href(one)}>{one.t}</Back> : BACK_TEST;
  if (!qs.length) return <div class="stack cu-page">{back}<div class="card cu-empty"><b>Aucune œuvre apprise ici</b><p class="small muted">Valide d’abord une fiche dans la partie « Apprendre ».</p><a class="btn primary" href="#/culture">Choisir une œuvre</a></div></div>;
  if (!q) {
    const ok = res.filter((r) => r.good).length, bad = [...new Set(res.filter((r) => !r.good).map((r) => r.id))];
    return (
      <div class="stack cu-page">
        {back}
        <div class="card cu-end">
          <div class="cu-score">{ok}<span>/{res.length}</span></div>
          <b>{ok === res.length ? 'Tout est juste' : bad.length ? `${plural(bad.length, 'œuvre')} à relire` : ''}</b>
          <p class="small muted">{all ? 'Ouvre les fiches qui t’ont donné envie : une fois apprises, elles reviendront dans tes tests.' : ok === res.length ? 'Ces œuvres reviendront dans quelques jours, puis de plus en plus tard.' : 'Les œuvres ratées reviennent demain.'}</p>
          <div class="row wrap center-row" style={{ gap: 8 }}>
            <button class="btn primary" onClick={() => { setQs(draw()); setI(0); setRes([]); setPick(null); }}><Icon name="refresh" size={16} /> {one ? 'Recommencer' : 'Encore dix questions'}</button>
            <a class="btn outline" href={one ? '#/culture' : '#/culture/test'}>Terminer</a>
          </div>
        </div>
        {bad.length > 0 && <div class="card cu-theme">{bad.map((id) => <Row w={BY_ID[id]} st={learnedCulture(kv).find((x) => x.id === id)} />)}</div>}
      </div>
    );
  }
  const w = BY_ID[q.id];
  return (
    <div class="stack cu-page">
      {back}
      <div class="row between small muted"><span>{q.again ? 'On revoit une question ratée' : `Question ${i + 1} sur ${total}`}</span><span>{plural(res.filter((r) => r.good).length, 'juste')}</span></div>
      <div class="bar cu-bar"><span style={{ width: `${(Math.min(i, total) / total) * 100}%` }} /></div>
      <div class="card cu-q" key={i}>
        {(q.kind === 'contenu') && <div class="eyebrow">{w.t}</div>}
        <h2>{q.q}</h2>
        {q.text && <blockquote>{q.text}</blockquote>}
        <div class="cu-opts">
          {q.opts.map((o) => {
            const cls = pick == null ? '' : o === q.good ? 'good' : o === pick ? 'bad' : 'off';
            return <button class={`cu-opt ${cls}`} disabled={pick != null} onClick={() => choose(o)}><span class="grow">{o}</span>{cls === 'good' && <Icon name="check" size={17} />}{cls === 'bad' && <Icon name="close" size={17} />}</button>;
          })}
        </div>
      </div>
      {pick != null && (
        <div class={`card cu-fb ${pick === q.good ? 'good' : 'bad'}`} role="status">
          <b>{pick === q.good ? 'Juste' : q.good.length > 60 ? 'Non' : `Non\u00a0: ${q.good}`}</b>
          <p class="small"><b>{w.t}</b>, {author(w)}, {w.d.replace(/\.$/, '')}. {w.u || w.i}</p>
          <details><summary class="small">Relire la fiche</summary><div class="cu-sheet"><Body w={w} /></div></details>
          <button class="btn primary block" ref={nextRef} onClick={next}>{i + 1 < qs.length ? 'Continuer' : 'Voir le résultat'}</button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- à l'oral */
const STEPS = [['Situer', 'le type d’œuvre, l’auteur, l’époque'], ['Raconter', 'la situation et ce qui se passe'], ['Expliquer', '« cette histoire montre que… »'], ['Revenir au sujet', 'le lien avec la question posée']];
function Tell({ first }) {
  const kv = useStore((s) => s.kv);
  const ids = learnedCulture(kv).map((x) => x.id).filter((id) => BY_ID[id]);
  const pickOne = (not) => { const l = ids.filter((id) => id !== not); const p = l.length ? l : ids; return p[Math.floor(Math.random() * p.length)]; };
  const [id, setId] = useState(() => (BY_ID[first] ? first : pickOne()));
  const [t0, setT0] = useState(null);
  const [sec, setSec] = useState(0);
  const [shown, setShown] = useState(false);
  useEffect(() => { if (!t0 || shown) return undefined; const k = setInterval(() => setSec(Math.floor((Date.now() - t0) / 1000)), 500); return () => clearInterval(k); }, [t0, shown]);
  const w = BY_ID[id];
  if (!w) return <div class="stack cu-page">{BACK_TEST}<div class="card cu-empty"><b>Apprends d’abord une œuvre</b><p class="small muted">Tu pourras ensuite t’entraîner à la raconter.</p><a class="btn primary" href="#/culture">Choisir une œuvre</a></div></div>;
  const grade = (good) => { answerCulture(id, good); setId(pickOne(id)); setT0(null); setSec(0); setShown(false); scrollTo(0, 0); };
  return (
    <div class="stack cu-page">
      <div class="page-head"><div>{BACK_TEST}<div class="eyebrow">À voix haute, environ une minute</div><h1>{w.t}</h1><div class="muted">{author(w)}</div></div></div>
      {!shown ? (
        <div class="card">
          <p class="small muted" style={{ marginTop: 0 }}>Présente-la à quelqu’un qui ne la connaît pas.</p>
          <ol class="cu-steps">{STEPS.map(([a, b]) => <li><b>{a}</b> <span class="muted">{b}</span></li>)}</ol>
          {t0 ? <div class={`cu-clock ${sec >= 60 ? 'over' : ''}`} role="timer">{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}</div> : null}
          <button class="btn primary block" onClick={() => (t0 ? setShown(true) : setT0(Date.now()))}>{t0 ? 'J’ai fini, comparer' : <><Icon name="mic" size={17} /> Je commence</>}</button>
          {!t0 && <button class="btn ghost block" onClick={() => setShown(true)}>Voir la fiche</button>}
        </div>
      ) : (
        <>
          {t0 && <p class="small muted" style={{ margin: 0 }}>Tu as parlé {sec < 60 ? plural(sec, 'seconde') : `${Math.floor(sec / 60)} min ${sec % 60} s`}.</p>}
          <article class="card cu-sheet"><Body w={w} /></article>
          <div class="card">
            <b>As-tu dit l’essentiel ?</b>
            <div class="row" style={{ gap: 8, marginTop: 10 }}>
              <button class="btn outline grow" onClick={() => grade(false)}>À revoir</button>
              <button class="btn primary grow" onClick={() => grade(true)}>Oui, bien racontée</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Problems() {
  const kv = useStore((s) => s.kv);
  const known = new Map(learnedCulture(kv).map((x) => [x.id, x]));
  const order = useMemo(() => CULTURE_PB.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), []);
  const [th, setTh] = useState(0);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const list = order.filter((k) => !th || CULTURE_PB[k][0] === th), [t, says, ask, refs] = CULTURE_PB[list[i % list.length]];
  const mine = WORKS.filter((w) => w.th === t && known.has(w.id) && !refs.includes(w.id));
  return (
    <div class="stack cu-page">
      <div class="page-head"><div>{BACK_TEST}<div class="eyebrow">Problématiques</div><h1>Trouver des références</h1></div></div>
      <label class="field" style={{ margin: 0 }}><select value={th} aria-label="Thème" onChange={(e) => { setTh(Number(e.target.value)); setI(0); setShown(false); }}>
        <option value={0}>Tous les thèmes</option>
        {CULTURE_THEMES.map(([name], k) => <option value={k + 1}>{name}</option>)}
      </select></label>
      <div class="card cu-q">
        <div class="eyebrow">{CULTURE_THEMES[t - 1][0]}</div>
        <p class="small muted">Le texte affirme : « {says.replace(/\.$/, '')} »</p>
        <h2>{ask}</h2>
        <p class="small">Cherche trois œuvres à citer, et ce que chacune apporte : une pour, une contre, une pour dépasser.</p>
        {!shown && <button class="btn primary block" onClick={() => setShown(true)}>Voir des œuvres possibles</button>}
      </div>
      {shown && (
        <>
          <div class="card cu-theme"><div class="cu-th"><b>Œuvres possibles</b></div>{refs.map((id) => <Row w={BY_ID[id]} st={known.get(id)} />)}</div>
          {mine.length > 0 && <div class="card cu-theme"><div class="cu-th"><b>Dans tes œuvres apprises, sur ce thème</b></div>{mine.map((w) => <Row w={w} st={known.get(w.id)} />)}</div>}
          <button class="btn primary block" onClick={() => { setShown(false); setI(i + 1); scrollTo(0, 0); }}>Autre question</button>
        </>
      )}
    </div>
  );
}
