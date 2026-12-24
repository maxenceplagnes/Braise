// Sciences de l'ingénieur : le dossier de la classe (pCloud) synchronisé tout seul, les sujets
// longs à travailler question par question avec leur corrigé, les cours devenus cartes et le
// formulaire de SI (fiche, cartes, quiz express).
import { useMemo, useState } from 'preact/hooks';
import { useStore, getState, syncSi, siLinkCode, siTopicsOn, updateSettings, toast } from '../lib/store.js';
import { siLinkUrl, linkCode, SI_LINK_CODE } from '../lib/siSource.js';
import { SI_TOPICS, SI_TOPIC, SI_FORMULA_COUNT } from '../data/si-formules.js';
import { statusOf } from '../lib/srs.js';
import { prettyDay } from '../lib/dates.js';
import { mathToHtml } from '../components/MathText.jsx';
import { Icon, Glyph, Back, Lab } from '../components/Icon.jsx';
import { Sheet, Confetti } from '../components/Toasts.jsx';
import { printNode } from '../lib/print.jsx';
import { ExercisePlayer } from './Session.jsx';
import { plural } from '../lib/recap.js';

const M = ({ t, class: c = '' }) => <span class={`mt ${c}`} dangerouslySetInnerHTML={{ __html: mathToHtml(t) }} />;
const ago = (ts) => {
  if (!ts) return 'jamais';
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'à l’instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`;
};

/** Sujets longs de SI : un groupe par sujet (numéro k), questions dans l'ordre. */
export function siSubjects(s) {
  const map = new Map();
  for (const ex of s.library.exercises.values()) {
    if (ex.subjectId !== 'si' || !ex.label) continue;
    const k = String(ex.num).split('.')[0];
    const id = `${ex.chapterKey}|${k}`;
    if (!map.has(id)) map.set(id, { id, chapterKey: ex.chapterKey, k, title: ex.section || 'Sujet', list: [], siDoc: null, siCorr: null });
    const g = map.get(id);
    g.list.push(ex);
    g.siDoc = g.siDoc || ex.siDoc || null;
    g.siCorr = g.siCorr || ex.siCorr || null;
  }
  const cmp = (a, b) => String(a.num).localeCompare(String(b.num), 'fr', { numeric: true });
  for (const g of map.values()) g.list.sort(cmp);
  return [...map.values()];
}

function subjectProgress(g, s) {
  let done = 0, ok = 0, due = 0;
  for (const ex of g.list) {
    const st = s.srs.get(ex.id);
    if (!st) continue;
    done++;
    if (st.lastRating >= 2) ok++;
    if (statusOf(st, s.today) === 'due') due++;
  }
  return { done, ok, due, total: g.list.length };
}

/** État de la synchronisation avec le dossier de SI, et le bouton pour la relancer. */
export function SiSyncCard({ compact = false }) {
  const s = useStore();
  const st = s.siSync || {};
  const [editing, setEditing] = useState(false);
  const auto = s.kv.settings.siAuto !== false;
  const busy = st.status === 'checking' || st.status === 'downloading';
  const nDocs = s.docs.filter((d) => d.si).length;
  let line;
  if (st.status === 'downloading') line = `Téléchargement ${Math.min((st.done || 0) + 1, st.total || 1)}/${st.total || 1}${st.current ? ` : ${st.current.replace(/\.pdf$/i, '')}` : ''}`;
  else if (st.status === 'checking') line = 'Vérification du dossier…';
  else if (st.status === 'error') line = `Dossier injoignable pour l’instant${navigator.onLine ? '' : ' (hors ligne)'} : on réessaiera tout seul.`;
  else if (st.status === 'offline') line = 'Hors ligne : la mise à jour se fera au retour du réseau.';
  else if (st.status === 'pending') line = `${st.pending} document${st.pending > 1 ? 's' : ''} à télécharger (économiseur de données activé).`;
  else if (!auto) line = 'Mise à jour automatique coupée.';
  else line = `${nDocs ? `${nDocs} document${nDocs > 1 ? 's' : ''} · ` : ''}vérifié ${ago(st.lastOk)}${st.failed ? ` · ${st.failed} en attente` : ''}`;
  return (
    <div class={`card si-sync ${compact ? 'compact' : ''}`}>
      <div class="row" style={{ gap: 12, alignItems: 'center' }}>
        <span class={`si-sync-ico ${busy ? 'spin' : ''}`} aria-hidden="true"><Icon name={busy ? 'refresh' : 'cloud'} size={20} /></span>
        <div class="grow" style={{ minWidth: 0 }}>
          <b>Dossier de SI de la classe</b>
          <div class="tiny faint" aria-live="polite">{line}</div>
          {st.status === 'downloading' && st.total > 0 && <div class="si-bar"><i style={{ width: `${Math.round(((st.done || 0) / st.total) * 100)}%` }} /></div>}
        </div>
        <button class="btn small" disabled={busy} onClick={(e) => { e.preventDefault(); e.stopPropagation(); syncSi({ manual: true }); }} title="Chercher les nouveautés maintenant"><Icon name="refresh" size={16} /> {compact ? '' : 'Mettre à jour'}</button>
      </div>
      {!compact && (
        <div class="row wrap si-sync-foot">
          <a class="btn ghost small" href={siLinkUrl(siLinkCode())} target="_blank" rel="noopener noreferrer"><Icon name="external" size={15} /> Ouvrir le dossier</a>
          <label class="row small" style={{ gap: 8 }}>
            <button class={`switch ${auto ? 'on' : ''}`} onClick={() => updateSettings({ siAuto: !auto })} aria-pressed={auto} aria-label="Mise à jour automatique" />
            Tout seul (au lancement, puis toutes les 3 h)
          </label>
          <button class="btn ghost small" onClick={() => setEditing(true)}>Changer de lien</button>
        </div>
      )}
      {editing && <LinkSheet onClose={() => setEditing(false)} />}
    </div>
  );
}

function LinkSheet({ onClose }) {
  const cur = siLinkCode();
  const [v, setV] = useState(cur === SI_LINK_CODE ? '' : siLinkUrl(cur));
  const code = linkCode(v);
  const save = (c) => { updateSettings({ siLink: c }); onClose(); toast({ icon: '🔗', title: 'Lien du dossier de SI changé', text: 'Les documents arrivent.' }); setTimeout(() => syncSi({ manual: true }), 300); };
  return (
    <Sheet onClose={onClose}>
      <h2>Lien du dossier de SI</h2>
      <p class="small muted">Colle le lien public pCloud donné par ton professeur (il commence par <code>https://u.pcloud.link/publink/show?code=</code>). Pas de compte ni de mot de passe : l’appli lit le dossier et récupère chaque nouveau document.</p>
      <label class="field"><span>Lien</span>
        <input type="url" value={v} placeholder={siLinkUrl(SI_LINK_CODE)} onInput={(e) => setV(e.target.value)} aria-label="Lien du dossier pCloud" />
      </label>
      {v.trim() && !code && <div class="tiny" style={{ color: 'var(--danger, #c0392b)', marginTop: 4 }}>Ce n’est pas un lien pCloud public.</div>}
      <div class="row" style={{ gap: 8, marginTop: 14 }}>
        <button class="btn primary grow" disabled={!code} onClick={() => save(code)}>Utiliser ce lien</button>
        {cur !== SI_LINK_CODE && <button class="btn outline" onClick={() => save(null)}>Lien de la classe</button>}
      </div>
    </Sheet>
  );
}

export function SI({ arg, sub, query }) {
  if (arg === 'sujet') return <SubjectRun id={sub} query={query} key={sub} />;
  if (arg === 'fiche') return <FormulaSheet topicId={sub} key={sub} />;
  return <Hub query={query} />;
}

function Hub({ query }) {
  const s = useStore();
  const [tab, setTab] = useState(['sujets', 'cours', 'formules'].includes(query.get('tab')) ? query.get('tab') : 'sujets');
  const go = (t) => { setTab(t); history.replaceState(history.state, '', `#/si?tab=${t}`); };
  const chapters = s.library.chapters.filter((c) => c.subjectId === 'si');
  const subjects = useMemo(() => siSubjects(s), [s.library]);
  const formulasDue = useMemo(() => {
    let n = 0;
    for (const c of s.cards.values()) if (c.siFormula && (!s.cardSrs.get(c.id) || s.cardSrs.get(c.id).due <= s.today)) n++;
    return n;
  }, [s.cards, s.cardSrs, s.today]);
  return (
    <div class="stack si-page">
      <div class="page-head">
        <div>
          <Back href="#/library">Fiches</Back>
          <div class="eyebrow">Matière</div>
          <h1>Sciences de l’ingénieur</h1>
        </div>
      </div>
      <SiSyncCard />
      <div class="seg" role="tablist" aria-label="Sciences de l’ingénieur">
        {[['sujets', '📐 Sujets'], ['cours', '📘 Cours'], ['formules', 'ƒ Formules']].map(([id, l]) => (
          <button role="tab" aria-selected={tab === id} class={tab === id ? 'on' : ''} onClick={() => go(id)}><Lab t={l} /></button>
        ))}
      </div>
      {tab === 'sujets' && <SubjectsTab s={s} chapters={chapters} subjects={subjects} />}
      {tab === 'cours' && <CoursesTab s={s} chapters={chapters} />}
      {tab === 'formules' && <FormulasTab s={s} due={formulasDue} />}
    </div>
  );
}

function Empty({ s }) {
  const st = s.siSync || {};
  const busy = st.status === 'checking' || st.status === 'downloading';
  return (
    <div class="card welcome">
      <div style={{ fontSize: 40 }}><Glyph e={busy ? '⏳' : '📂'} /></div>
      <h2>{busy ? 'Les documents arrivent…' : 'Rien pour l’instant'}</h2>
      <p class="muted small">{busy ? 'Le dossier de SI de la classe est en train d’être récupéré. Tu peux continuer à utiliser l’appli.' : 'Dès que le professeur dépose un cours, un sujet ou un corrigé dans le dossier de la classe, il apparaît ici tout seul.'}</p>
    </div>
  );
}

function SubjectsTab({ s, chapters, subjects }) {
  if (!subjects.length) return <Empty s={s} />;
  return (
    <>
      <p class="small muted" style={{ margin: '2px 2px 0' }}>Les sujets de SI sont longs : fais-les dans l’ordre, question par question. La mise en situation reste à portée de main, et le corrigé de chaque question s’affiche à part.</p>
      {chapters.map((ch) => {
        const list = subjects.filter((g) => g.chapterKey === ch.key);
        if (!list.length) return null;
        return (
          <div>
            <div class="section-title"><h2>{ch.title}</h2></div>
            <div class="stack" style={{ gap: 10 }}>
              {list.map((g) => {
                const p = subjectProgress(g, s);
                const hasCorr = g.list.some((x) => x.correction);
                const hasStatement = g.list.some((x) => x.statement);
                return (
                  <div class="card si-subj">
                    <a class="row si-subj-main" href={`#/si/sujet/${encodeURIComponent(g.id)}`}>
                      <span class="si-subj-ring" style={{ '--p': `${Math.round((p.done / p.total) * 100)}%` }}><b>{p.done}</b><small>/{p.total}</small></span>
                      <span class="grow" style={{ minWidth: 0 }}>
                        <b class="ellipsis" style={{ display: 'block' }}>{g.title}</b>
                        <span class="tiny faint">{p.total} question{p.total > 1 ? 's' : ''} · {hasStatement ? '' : 'corrigé seul · '}{hasCorr ? 'corrigé ✓' : 'corrigé pas encore en ligne'}{p.due ? ` · ${p.due} à revoir` : ''}</span>
                      </span>
                      <span class="btn small primary">{p.done === 0 ? 'Commencer' : p.done < p.total ? 'Continuer' : 'Refaire'}</span>
                    </a>
                    <div class="row wrap si-subj-links">
                      {g.siDoc && <a class="btn ghost small" href={`#/read/${g.siDoc}`}><Icon name="read" size={15} /> Sujet</a>}
                      {g.siCorr && <a class="btn ghost small" href={`#/read/${g.siCorr}`}><Icon name="key" size={15} /> Corrigé</a>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

function CoursesTab({ s, chapters }) {
  const courses = s.docs.filter((d) => d.si && d.kind === 'cours');
  if (!courses.length) return <Empty s={s} />;
  return (
    <>
      {chapters.map((ch) => {
        const docs = courses.filter((d) => d.si.chapter === ch.num).sort((a, b) => (a.si.k || 0) - (b.si.k || 0));
        if (!docs.length) return null;
        const nCards = ch.cards.length;
        return (
          <div>
            <div class="section-title row between"><h2>{ch.title}</h2>{nCards > 0 && <a class="btn small primary" href={`#/review/si?chapter=${encodeURIComponent(ch.key)}&back=${encodeURIComponent('#/si?tab=cours')}`}><Icon name="cards" size={15} /> {plural(nCards, 'carte')}</a>}</div>
            <div class="card" style={{ padding: '4px 14px' }}>
              <div class="list">
                {docs.map((d) => {
                  const n = (d.parsed?.items || []).filter((it) => it.role === 'card').length;
                  return (
                    <a class="list-item" href={`#/read/${d.id}`}>
                      <span class="res-link-ico"><Glyph e="📘" /></span>
                      <div class="grow" style={{ minWidth: 0 }}>
                        <div class="small ellipsis" style={{ fontWeight: 700 }}>{d.si.title || d.name}</div>
                        <div class="tiny faint">{plural(d.parsed?.pages || 0, 'page')}{n ? ` · ${n} parties en cartes` : ' · à lire'}</div>
                      </div>
                      <Icon name="chevron" size={16} />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

function FormulasTab({ s, due }) {
  const on = new Set(siTopicsOn(s).map((t) => t.topic.id));
  const pref = s.kv.settings.siFormulas || {};
  const toggle = (id) => updateSettings({ siFormulas: { ...pref, [id]: !on.has(id) } });
  return (
    <>
      <div class="card tint si-form-head">
        <div class="grow">
          <b>Formulaire de SI : {SI_FORMULA_COUNT} formules</b>
          <div class="tiny faint">À relire sur la fiche, à réciter avec les cartes (révision espacée), à vérifier en quiz express.</div>
        </div>
        <div class="row wrap" style={{ gap: 8 }}>
          <a class={`btn small ${due ? 'primary' : 'outline'}`} href={`#/review/si?sub=formules&back=${encodeURIComponent('#/si?tab=formules')}`}><Icon name="cards" size={15} /> Cartes{due ? ` · ${due}` : ''}</a>
          <a class="btn small outline" href="#/gammes/run?src=s:mix&n=10"><Icon name="bolt" size={15} /> Quiz mélangé</a>
        </div>
      </div>
      <div class="si-topics">
        {SI_TOPICS.map((t) => {
          const best = Math.max(0, ...(s.kv.gammes || []).filter((g) => !g.deleted && g.src === `s:${t.id}`).map((g) => g.ok || 0));
          return (
            <div class="card si-topic">
              <div class="row" style={{ gap: 10 }}>
                <span class="gm-ic">{t.icon}</span>
                <div class="grow" style={{ minWidth: 0 }}>
                  <b>{t.name}</b>
                  <div class="tiny faint">{t.items.length} formules{best ? ` · record ${best}/10` : ''}</div>
                </div>
                <button class={`switch ${on.has(t.id) ? 'on' : ''}`} onClick={() => toggle(t.id)} aria-pressed={on.has(t.id)} aria-label={`${t.name} dans mes cartes`} title={on.has(t.id) ? 'Dans tes cartes de révision' : 'Pas encore dans tes cartes'} />
              </div>
              <div class="row" style={{ gap: 8, marginTop: 10 }}>
                <a class="btn small outline grow" href={`#/si/fiche/${t.id}`}>Fiche</a>
                <a class="btn small grow" href={`#/gammes/run?src=s:${t.id}&n=10`}>Quiz</a>
              </div>
            </div>
          );
        })}
      </div>
      <p class="tiny faint" style={{ margin: '0 2px' }}>Un thème entre tout seul dans tes cartes dès qu’un chapitre du dossier de SI en parle ; l’interrupteur te laisse l’ajouter avant ou le retirer.</p>
    </>
  );
}

/** Fiche d'un thème du formulaire : formules cachables pour se tester, impression A4. */
function FormulaSheet({ topicId }) {
  const t = SI_TOPIC[topicId];
  const [hide, setHide] = useState(false);
  const [shown, setShown] = useState(() => new Set());
  if (!t) return <p class="muted">Thème introuvable. <a href="#/si?tab=formules">Retour au formulaire</a></p>;
  const reveal = (id) => setShown((x) => { const n = new Set(x); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const print = () => printNode(
    <div class="pr-si">
      <h1>Formulaire de SI · {t.name}</h1>
      {t.items.map(([id, q, f, , note]) => <div class="pr-si-row"><div class="pr-si-q"><M t={q} /></div><div class="pr-si-f"><M t={`$\\displaystyle ${f}$`} /></div>{note && <div class="pr-si-n"><M t={note} /></div>}</div>)}
    </div>, `Formulaire de SI · ${t.name}`);
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/si?tab=formules">Formulaire de SI</Back>
          <h1>{t.name}</h1>
        </div>
      </div>
      <div class="row wrap" style={{ gap: 8 }}>
        <button class={`chip-btn ${hide ? 'on' : ''}`} onClick={() => { setHide(!hide); setShown(new Set()); }}><Glyph e="🙈" /> Cacher les formules</button>
        <span class="grow" />
        <button class="btn ghost small" onClick={print}><Icon name="print" size={16} /> Imprimer</button>
        <a class="btn primary small" href={`#/gammes/run?src=s:${t.id}&n=10`}>Me tester</a>
      </div>
      {hide && <p class="tiny faint" style={{ margin: 0 }}>Récite la formule, puis touche la ligne pour vérifier.</p>}
      <div class="card si-sheet">
        {t.items.map(([id, q, f, , note]) => {
          const masked = hide && !shown.has(id);
          return (
            <button class={`si-row ${masked ? 'masked' : ''}`} onClick={() => hide && reveal(id)} aria-expanded={hide ? !masked : undefined}>
              <div class="si-q"><M t={q} /></div>
              <div class="si-f">{masked ? <span class="si-hidden">?</span> : <M t={`$\\displaystyle ${f}$`} />}</div>
              {note && !masked && <div class="si-n tiny"><M t={note} /></div>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Un sujet long, question après question, dans l'ordre. */
function SubjectRun({ id, query }) {
  const s = useStore();
  const g = useMemo(() => siSubjects(getState()).find((x) => x.id === id), [id, s.library]);
  const startAt = () => {
    if (!g) return 0;
    const q = query.get('q') ? Number(query.get('q')) : -1; // sans « q » : première question pas encore faite
    if (q >= 0 && q < g.list.length) return q;
    const i = g.list.findIndex((ex) => !getState().srs.get(ex.id));
    return i < 0 ? 0 : i;
  };
  const [idx, setIdx] = useState(startAt);
  const [done, setDone] = useState([]);
  if (!g) return <div class="card welcome"><h2>Sujet introuvable</h2><p class="muted small">Il a peut-être été retiré du dossier de SI.</p><a class="btn" href="#/si">Retour</a></div>;
  const ex = g.list[idx];
  const finished = idx >= g.list.length;
  const ch = s.library.chapterMap.get(g.chapterKey);
  const onRated = (res) => { setDone((d) => [...d, { id: ex.id, r: res.log?.rating ?? 2 }]); setIdx((i) => i + 1); };
  if (finished) {
    const ok = done.filter((d) => d.r >= 2).length;
    return (
      <div class="celebrate">
        {done.length > 0 && <Confetti />}
        <h1>Sujet terminé !</h1>
        <p class="muted">{g.title}{done.length ? ` · ${ok}/${done.length} question${done.length > 1 ? 's' : ''} réussie${ok > 1 ? 's' : ''}` : ''}</p>
        <p class="small muted">Les questions ratées reviendront dans tes séances, au bon moment.</p>
        <div class="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
          <a class="btn primary" href="#/si">Autres sujets</a>
          <button class="btn outline" onClick={() => { setIdx(0); setDone([]); }}>Recommencer</button>
        </div>
      </div>
    );
  }
  return (
    <div class="si-run">
      <div class="row between si-run-top">
        <Back href="#/si">{ch?.title || 'SI'}</Back>
        <span class="tiny faint">{idx + 1} / {g.list.length}</span>
      </div>
      <div class="si-qnav" role="tablist" aria-label="Questions du sujet">
        {g.list.map((x, i) => {
          const st = s.srs.get(x.id);
          const cls = !st ? '' : st.lastRating >= 2 ? 'ok' : 'ko';
          return <button role="tab" aria-selected={i === idx} class={`${cls} ${i === idx ? 'on' : ''}`} onClick={() => setIdx(i)} title={x.title || x.label}>{x.label.replace(/^Partie (\d+) · Q/, '$1.').replace(/^Q/, '')}</button>;
        })}
      </div>
      <ExercisePlayer ex={ex} onRated={onRated} key={ex.id} />
    </div>
  );
}
