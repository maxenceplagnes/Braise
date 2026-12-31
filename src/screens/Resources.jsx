// Ressources : tout ce qu'on consulte, au même endroit. Le site de la classe et les liens utiles,
// tous les documents importés (cours, TD, corrigés…) à lire tels quels, ceux que la classe
// partage, et les outils de référence de l'appli.
import { askDelete } from '../lib/ask.js';
import { CLASS_SITE } from '../lib/labels.js';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { SHARE_ID } from '../lib/pronoteMap.js';
import { useStore, getState, classDocs, addClassDoc, loadClassroom, setClassLinks, setMyLinks, toast, undoable } from '../lib/store.js';
import { uid } from '../lib/db.js';
import { syncAvailable } from '../lib/sync.js';
import { chapterLabel } from '../lib/library.js';
import { Tiles } from '../components/Columns.jsx';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { siLinkCode } from '../lib/store.js';
import { siLinkUrl } from '../lib/siSource.js';
import { SiSyncCard } from './SI.jsx';
import { safeHref } from '../lib/safe.js';
import { SubjIco } from '../components/Subject.jsx';
import { Skeleton } from '../components/Skeleton.jsx';

export const KINDS = [
  ['cours', 'Cours', '📘'],
  ['td', 'TD', '📝'],
  ['hints', 'Indications', '💡'],
  ['correction', 'Corrigés', '✅'],
];
const KIND = Object.fromEntries(KINDS.map(([k, l, i]) => [k, { label: l, ico: i }]));
const KIND_ONE = { cours: 'Cours', td: 'TD', hints: 'Indications', correction: 'Corrigé' };

/** Adresse web propre (https ajouté si besoin), ou null si ce n'en est pas une. */
export function normUrl(u) {
  let x = String(u || '').trim();
  if (!x) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(x)) x = `https://${x}`;
  try {
    const url = new URL(x);
    if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) return null;
    return url.href;
  } catch { return null; }
}
/** Site de la classe : affiché pour tout le monde, en premier. */
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
const fold = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const docTitle = (d) => (d.name || 'Document').replace(/\.pdf$/i, '');

const TOOLS = [
  ['#/colles', '🎤', 'Programmes de colle', 'Questions de cours et démonstrations'],
  ['#/planning', '📅', 'Planning', 'Colles, DS et emploi du temps'],
  ['#/erreurs', '📒', 'Carnet d’erreurs', 'À relire avant un DS'],
  ['#/gammes?tab=physique', '⚛️', 'Physique express', 'Unités, constantes, ordres de grandeur'],
  ['#/gammes', '⚡', 'Gammes de calcul', 'Dérivées, primitives, DL…'],
  ['#/si?tab=formules', '⚙️', 'Formulaire de SI', 'Cinématique, liaisons, automatique…'],
  ['#/deck/anglais', '🔤', 'Anglais', 'Vocabulaire, grammaire, verbes'],
];

function LinkRow({ l, onDelete, tag }) {
  return (
    <div class={`res-link ${tag === 'site' ? 'res-site' : ''}`}>
      <a class="res-link-a" href={safeHref(l.u, '#/resources')} target="_blank" rel="noopener noreferrer">
        <span class={`res-link-ico ${tag === 'site' ? 'site' : ''}`}><Glyph e={tag === 'site' ? '🏫' : tag === 'class' ? '🎒' : '🌐'} /></span>
        <span class="grow" style={{ minWidth: 0 }}>
          <b class="ellipsis">{l.t || host(l.u)}</b>
          <span class="tiny faint ellipsis">{host(l.u)}{l.sub ? ` · ${l.sub}` : tag === 'class' ? ' · pour toute la classe' : ''}</span>
        </span>
        <Icon name="external" size={17} />
      </a>
      {onDelete && <button class="btn ghost small res-del" onClick={onDelete} aria-label={`Retirer le lien ${l.t || host(l.u)}`}><Icon name="trash" size={16} /></button>}
    </div>
  );
}

function LinkSheet({ canClass, forClass, onClose }) {
  const [t, setT] = useState('');
  const [u, setU] = useState('');
  const [scope, setScope] = useState(forClass && canClass ? 'class' : 'me');
  const url = normUrl(u);
  const save = async () => {
    if (!url) return;
    const link = { id: uid(), t: t.trim() || host(url), u: url };
    const s = getState();
    if (scope === 'class') {
      await setClassLinks([...(s.classroom?.links || []), link], { icon: '🔗', title: 'Lien ajouté pour toute la classe' });
    } else {
      setMyLinks([...(s.kv.settings.links || []), link]);
      toast({ icon: '🔗', title: 'Lien ajouté', text: 'Il est dans tes Ressources.' });
    }
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <h2>Ajouter un lien</h2>
      <label class="field"><span>Adresse</span>
        <input type="url" inputMode="url" autoFocus placeholder="https://…" value={u} onInput={(e) => setU(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} aria-label="Adresse du lien" />
      </label>
      {u.trim() && !url && <div class="tiny" style={{ color: 'var(--danger, #c0392b)', marginTop: 4 }}>Ce n’est pas une adresse web valable.</div>}
      <label class="field" style={{ marginTop: 10 }}><span>Nom</span>
        <input value={t} maxLength={60} placeholder={url ? host(url) : 'Site de la classe, cahier de textes…'} onInput={(e) => setT(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} aria-label="Nom du lien" />
      </label>
      {canClass && (
        <div class="seg" role="radiogroup" aria-label="Pour qui" style={{ marginTop: 12 }}>
          <button role="radio" aria-checked={scope === 'class'} class={scope === 'class' ? 'on' : ''} onClick={() => setScope('class')}><Glyph e="🎒" /> Toute la classe</button>
          <button role="radio" aria-checked={scope === 'me'} class={scope === 'me' ? 'on' : ''} onClick={() => setScope('me')}><Glyph e="👤" /> Juste moi</button>
        </div>
      )}
      <button class="btn primary big" style={{ width: '100%', marginTop: 14 }} disabled={!url} onClick={save}>Ajouter</button>
    </Sheet>
  );
}

export function Resources({ query }) {
  const s = useStore();
  const st = s.kv.settings;
  const inClass = !!(st.classCode && s.user && syncAvailable);
  const cls = s.classroom;
  const isAdmin = !!cls?.me?.admin;
  const classLinks = (inClass && cls?.links) || [];
  const myLinks = st.links || [];

  const [adding, setAdding] = useState(query?.get('lien') ? (query.get('lien') === 'classe' ? 'class' : 'me') : null);
  const [q, setQ] = useState('');
  const [subj, setSubj] = useState(query?.get('s') || 'all');
  const [kind, setKind] = useState('all');
  const [shared, setShared] = useState(null);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    if (!inClass) return;
    loadClassroom();
    classDocs().then(setShared).catch(() => setShared([]));
  }, [inClass, st.classCode]);

  const subjects = s.kv.subjects;
  const subjName = (id) => subjects.find((x) => x.id === id)?.name || id;
  const subjColor = (id) => subjects.find((x) => x.id === id)?.color || 'var(--accent)';

  const docs = useMemo(() => [...s.docs].map((d) => ({
    id: d.id, name: d.name, kind: d.kind, subjectId: d.subjectId, chapter: d.parsed?.chapter ?? null,
    chapterTitle: d.parsed?.chapterTitle || null, pages: d.parsed?.pages || null, addedAt: d.addedAt || 0,
  })), [s.docs]);
  const mine = new Set(docs.map((d) => d.id));
  const deleted = new Set(s.kv.deletedDocs || []);
  const others = (shared || []).filter((d) => !mine.has(d.id) && !deleted.has(d.id)).map((d) => ({ ...d, shared: true }));

  const match = (d) => (subj === 'all' || d.subjectId === subj) && (kind === 'all' || d.kind === kind)
    && (!q.trim() || fold(`${d.name} ${d.chapterTitle || ''} ${d.chapter != null ? chapterLabel(d.chapter) : ''} ${KIND_ONE[d.kind] || ''} ${subjName(d.subjectId)}`).includes(fold(q.trim())));
  const kOrder = (k) => KINDS.findIndex((x) => x[0] === k);
  const sortDocs = (l) => l.sort((a, b) => (a.chapter ?? 999) - (b.chapter ?? 999) || kOrder(a.kind) - kOrder(b.kind) || a.name.localeCompare(b.name, 'fr', { numeric: true }));
  const groups = subjects.map((x) => ({ subj: x, list: sortDocs(docs.filter((d) => d.subjectId === x.id && match(d))) })).filter((g) => g.list.length);
  const orphan = sortDocs(docs.filter((d) => !subjects.some((x) => x.id === d.subjectId) && match(d)));
  if (orphan.length) groups.push({ subj: { id: '?', name: 'Autres', color: 'var(--muted)' }, list: orphan });
  const sharedShown = sortDocs(others.filter(match));
  const usedSubjects = subjects.filter((x) => docs.some((d) => d.subjectId === x.id) || others.some((d) => d.subjectId === x.id));

  const delClass = (l) => { askDelete(`Retirer « ${l.t} » des liens de la classe ?`, () => setClassLinks(classLinks.filter((x) => x.id !== l.id), { icon: '🗑️', title: 'Lien retiré' }), 'Retirer'); };
  const delMine = (l) => { undoable('Lien retiré', () => setMyLinks(myLinks.filter((x) => x.id !== l.id))); };
  const addShared = async (d) => {
    setBusy(d.id);
    try {
      const r = await addClassDoc(d);
      if (r?.status === 'error') throw new Error(r.error);
      toast({ icon: '📚', title: 'Document ajouté', text: docTitle(d) });
      location.hash = `#/read/${encodeURIComponent(r?.id || d.id)}`;
    } catch (e) {
      toast({ icon: '⚠️', title: 'Téléchargement impossible', text: e.message || 'Réessaie plus tard.' });
    }
    setBusy(null);
  };

  return (
    <div class="resources">
      <div class="page-head">
        <div>
          <Back href="#/library" mobile>Fiches</Back>
          <div class="eyebrow">Bibliothèque</div>
          <h1>Ressources</h1>
        </div>
        <button class="btn outline" onClick={() => setAdding('me')}><Icon name="link" size={17} /> Ajouter un lien</button>
      </div>

      <section class="res-sec">
        <h2 class="res-h">Liens</h2>
        <div class="list res-links">
          {!classLinks.some((l) => host(l.u) === host(CLASS_SITE.u)) && <LinkRow l={CLASS_SITE} tag="site" />}
          <LinkRow l={{ t: 'Dossier de SI (cours, sujets, corrigés)', u: siLinkUrl(siLinkCode()), sub: 'repris tout seul dans l’appli' }} tag="site" />
          {classLinks.some((l) => l.id === SHARE_ID) && <div class="res-link"><a class="res-link-a" href="#/pronote"><span class="res-link-ico"><Glyph e="🏫" /></span><span class="grow" style={{ minWidth: 0 }}><b>Connecter mon Pronote</b><span class="tiny faint">Emploi du temps et notes dans Epsilon</span></span><Icon name="chevron" size={17} /></a></div>}
          {classLinks.filter((l) => l.id !== SHARE_ID).map((l) => <LinkRow l={l} tag="class" onDelete={isAdmin ? () => delClass(l) : null} />)}
          {myLinks.map((l) => <LinkRow l={l} onDelete={() => delMine(l)} />)}
        </div>
        <a class="si-res" href="#/si"><SiSyncCard compact /></a>
        {!myLinks.length && !classLinks.length && (
          <button class="res-add" onClick={() => setAdding(isAdmin ? 'class' : 'me')}>
            <Icon name="plus" size={17} />
            <span class="small">{isAdmin ? 'Ajouter un lien pour toute la classe (cahier de textes, ENT, drive…)' : 'Ajouter un lien (cahier de textes, ENT…)'}</span>
          </button>
        )}
      </section>

      <section class="res-sec">
        <div class="row between wrap" style={{ gap: 8 }}>
          <h2 class="res-h">Documents <span class="faint small">{docs.length}</span></h2>
          <a class="btn ghost small" href="#/library?import=1"><Icon name="upload" size={16} /> Importer</a>
        </div>
        {(docs.length > 0 || others.length > 0) && (
          <>
            <label class="res-search">
              <Icon name="search" size={17} />
              <input type="search" placeholder="Chercher un document, un chapitre…" value={q} onInput={(e) => setQ(e.target.value)} aria-label="Chercher un document" />
            </label>
            <div class="chips res-chips" role="group" aria-label="Matière">
              <button class={`chip-btn ${subj === 'all' ? 'on' : ''}`} onClick={() => setSubj('all')}>Toutes</button>
              {usedSubjects.map((x) => <button class={`chip-btn ${subj === x.id ? 'on' : ''}`} onClick={() => setSubj(x.id)}><SubjIco subj={x} size={20} />{x.short || x.name}</button>)}
            </div>
            <div class="chips res-chips" role="group" aria-label="Type">
              <button class={`chip-btn ${kind === 'all' ? 'on' : ''}`} onClick={() => setKind('all')}>Tout</button>
              {KINDS.map(([k, l, i]) => <button class={`chip-btn ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}><Glyph e={i} /> {l}</button>)}
            </div>
          </>
        )}
        {docs.length === 0 && (
          <div class="card welcome" style={{ marginTop: 10 }}>
            <div style={{ fontSize: 36 }}><Glyph e="📄" /></div>
            <p class="small muted">Aucun document pour l’instant. Importe tes cours, TD et corrigés : ils seront tous ici, à lire tels quels.</p>
            <a class="btn primary" href="#/library?import=1"><Icon name="upload" size={17} /> Importer des PDF</a>
          </div>
        )}
        {groups.map((g) => (
          <div class="res-group">
            <div class="res-gh"><SubjIco subj={g.subj} />{g.subj.name}<span class="faint"> · {g.list.length}</span></div>
            <div class="list res-docs">
              {g.list.map((d) => (
                <a class="res-doc" href={`#/read/${encodeURIComponent(d.id)}`}>
                  <span class={`res-kind k-${d.kind}`} aria-hidden="true"><Glyph e={KIND[d.kind]?.ico || '📄'} /></span>
                  <span class="grow" style={{ minWidth: 0 }}>
                    <b class="ellipsis">{docTitle(d)}</b>
                    <span class="tiny faint ellipsis">{[KIND_ONE[d.kind], d.chapter != null && chapterLabel(d.chapter), d.chapterTitle, d.pages && `${d.pages} p.`].filter(Boolean).join(' · ')}</span>
                  </span>
                  <Icon name="read" size={18} />
                </a>
              ))}
            </div>
          </div>
        ))}
        {docs.length > 0 && !groups.length && !sharedShown.length && <p class="small muted">Aucun document ne correspond.</p>}
        {sharedShown.length > 0 && (
          <div class="res-group">
            <div class="res-gh"><Glyph e="🎒" /> Partagés par la classe<span class="faint"> · pas encore chez toi</span></div>
            <div class="list res-docs">
              {sharedShown.map((d) => (
                <div class="res-doc">
                  <span class={`res-kind k-${d.kind}`} aria-hidden="true"><Glyph e={KIND[d.kind]?.ico || '📄'} /></span>
                  <span class="grow" style={{ minWidth: 0 }}>
                    <b class="ellipsis">{docTitle(d)}</b>
                    <span class="tiny faint ellipsis">{[subjName(d.subjectId), KIND_ONE[d.kind], d.chapter != null && chapterLabel(d.chapter), d.chapterTitle].filter(Boolean).join(' · ')}</span>
                  </span>
                  <button class="btn small outline" disabled={!!busy} onClick={() => addShared(d)} style={{ borderColor: subjColor(d.subjectId) }}>{busy === d.id ? '…' : 'Ajouter et lire'}</button>
                </div>
              ))}
            </div>
          </div>
        )}
        {inClass && shared === null && <Skeleton kind="list" n={2} />}
      </section>

      <section class="res-sec">
        <h2 class="res-h">Outils et références</h2>
        <Tiles class="res-tools" min={230}>
          {TOOLS.map(([href, ico, t, sub]) => (
            <a class="card click res-tool" href={href}><span class="res-tool-ico"><Glyph e={ico} /></span><span><b>{t}</b><span class="tiny faint">{sub}</span></span></a>
          ))}
        </Tiles>
      </section>

      {adding && <LinkSheet canClass={inClass && isAdmin} forClass={adding === 'class'} onClose={() => { setAdding(null); if (query?.get('lien')) history.replaceState(history.state, '', '#/ressources'); }} />}
    </div>
  );
}
