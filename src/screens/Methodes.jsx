// Méthodes « déclic » : la banque de réflexes de MPSI, rangée par thème, mise en
// avant selon tes chapitres et tes exercices ratés, plus les déclics que tu notes
// toi-même. Tout ce que tu suis revient en révision espacée.
import { useMemo, useState } from 'preact/hooks';
import { useStore, saveDeclic, deleteDeclic, undoable } from '../lib/store.js';
import { METHODES, METHODE_BY_ID } from '../data/methodes.js';
import { normRef } from '../lib/refCards.js';
import { dayKey } from '../lib/dates.js';
import { MethodCard, methodTopicsFor, Tx } from '../components/Declic.jsx';
import { Columns } from '../components/Columns.jsx';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { SubjIco } from '../components/Subject.jsx';

const DAY = 864e5;
const SUBJECTS = [['maths', 'Maths'], ['physique', 'Physique-chimie']];

/** Le contenu d'un déclic suivi : celui de la banque, ou celui noté par l'élève. */
export const declicContent = (d) => (d.ref ? METHODE_BY_ID[d.ref] : d.quand ? { id: d.id, quand: d.quand, declic: d.declic, detail: '' } : null);
export const dueDeclics = (kv, now = Date.now()) => (kv.declics || []).filter((d) => !d.deleted && (d.due || 0) <= now && declicContent(d));

export function Methodes({ arg, query }) {
  if (arg === 'rev') return <Review />;
  return <Hub subject={query?.get?.('s') === 'physique' ? 'physique' : 'maths'} />;
}

function Hub({ subject: s0 }) {
  const s = useStore();
  const [subject, setSubject] = useState(s0);
  const [q, setQ] = useState('');
  const due = dueDeclics(s.kv).length;
  const mine = (s.kv.declics || []).filter((d) => !d.deleted && !d.ref && (d.subject || 'maths') === subject);
  const followedN = (s.kv.declics || []).filter((d) => !d.deleted).length;

  // thèmes de tes chapitres, et ceux où tu as raté des exercices récemment
  const { yours, weak } = useMemo(() => {
    const yours = new Map(), weak = new Map();
    const since = dayKey(new Date(Date.now() - 30 * DAY));
    const failed = new Set();
    for (const [id, st] of s.srs) if (st.lastRating != null && st.lastRating <= 1 && (st.last || '') >= since) failed.add(id);
    const methodMistakes = new Set((s.kv.mistakes || []).filter((m) => !m.deleted && !m.solved && m.type === 'methode').map((m) => m.chapterKey));
    for (const c of s.library.chapters) {
      const groups = methodTopicsFor(c.subjectId, c.title).filter((g) => g.subject === subject);
      if (!groups.length) continue;
      const nFail = c.exercises.filter((e) => failed.has(e.id)).length + (methodMistakes.has(c.key) ? 2 : 0);
      for (const g of groups) {
        yours.set(g.topic, g);
        if (nFail) weak.set(g.topic, { g, n: (weak.get(g.topic)?.n || 0) + nFail, ch: c });
      }
    }
    return { yours, weak: [...weak.values()].sort((a, b) => b.n - a.n).slice(0, 3) };
  }, [s.library, s.srs, s.kv.mistakes, subject]);

  const groups = METHODES[subject];
  const nq = normRef(q);
  const match = (m) => !nq || normRef(`${m[1]} ${m[2]} ${m[3]}`).includes(nq);
  const ordered = [...groups.filter((g) => yours.has(g.topic)), ...groups.filter((g) => !yours.has(g.topic))];
  const shown = ordered.map((g) => ({ g, list: g.list.filter((x) => match(x)) })).filter((x) => x.list.length);

  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <Back href="#/outils?s=maths">Outils</Back>
          <div class="eyebrow">Réflexes d’exercice</div>
          <h1>Méthodes déclic</h1>
        </div>
      </div>
      <p class="small muted" style={{ marginTop: -6 }}>« Quand je vois ça, je pense à ça. » Les réflexes qui débloquent les exercices de MPSI, et ceux que tu notes toi-même en cherchant. Ajoute-les à tes révisions pour les avoir en tête le jour du DS.</p>
      <div class="card row wrap" style={{ gap: 10 }}>
        <div class="grow">
          <b>{due ? `${due} déclic${due > 1 ? 's' : ''} à réviser` : 'Révisions à jour'}</b>
          <div class="tiny faint">{followedN} déclic{followedN > 1 ? 's' : ''} suivi{followedN > 1 ? 's' : ''} en révision espacée</div>
        </div>
        <a class={`btn ${due ? 'primary' : 'outline'} small`} href="#/methodes/rev"><Icon name="flip" size={15} /> Réviser</a>
      </div>
      <div class="seg small-seg ph-seg">{SUBJECTS.map(([id, l]) => <button class={subject === id ? 'on' : ''} onClick={() => setSubject(id)}><SubjIco id={id} />{l}</button>)}</div>
      {weak.length > 0 && !q && (
        <div class="card tint">
          <h3 style={{ marginTop: 0 }}>À travailler en priorité</h3>
          <p class="tiny muted" style={{ marginTop: -4 }}>D’après tes exercices ratés ce mois-ci et ton carnet d’erreurs.</p>
          {weak.map(({ g, ch }) => (
            <div style={{ marginTop: 8 }}>
              <div class="eyebrow" style={{ marginBottom: 6 }}>{g.name} <span class="faint">· {ch.label}{ch.title ? ` ${ch.title}` : ''}</span></div>
              {g.list.slice(0, 3).map(([id, quand, declic, detail]) => <MethodCard m={{ id: `${subject}:${id}`, subject, quand, declic, detail }} />)}
            </div>
          ))}
        </div>
      )}
      <label class="field" style={{ margin: 0 }}><input type="search" value={q} onInput={(e) => setQ(e.target.value)} placeholder="Chercher : somme, récurrence, énergie…" aria-label="Chercher une méthode" /></label>
      {mine.length > 0 && (
        <div class="card">
          <h3 style={{ marginTop: 0 }}>Mes déclics</h3>
          {mine.filter((d) => !nq || normRef(`${d.quand} ${d.declic}`).includes(nq)).map((d) => (
            <div class="row" style={{ gap: 6, alignItems: 'flex-start' }}>
              <div class="grow"><MethodCard m={{ id: d.id, quand: d.quand, declic: d.declic }} compact /></div>
              <button class="btn icon ghost small" aria-label="Supprimer ce déclic" onClick={() => { undoable('Déclic supprimé', () => deleteDeclic(d.id)); }}><Icon name="trash" size={14} /></button>
            </div>
          ))}
        </div>
      )}
      <Columns weights={shown.map(({ list }) => 78 + 48 * list.length)}>{shown.map(({ g, list }) => (
          <div class="card">
            <div class="row between" style={{ gap: 8 }}>
              <h3 style={{ margin: 0 }}>{g.name}</h3>
              {yours.has(g.topic) && <span class="chip">tes chapitres</span>}
            </div>
            <div style={{ marginTop: 8 }}>{list.map(([id, quand, declic, detail]) => <MethodCard m={{ id: `${subject}:${id}`, subject, quand, declic, detail }} open={!!nq} />)}</div>
          </div>
      ))}</Columns>
      <p class="tiny faint center">Sur chaque exercice, le bouton « Méthodes déclic » montre celles de son chapitre et te permet de noter le tien.</p>
    </div>
  );
}

function Review() {
  const kv = useStore((s) => s.kv);
  const [queue] = useState(() => dueDeclics(kv).sort(() => Math.random() - 0.5).slice(0, 30).map((d) => d.id));
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [ok, setOk] = useState(0);
  const d = (kv.declics || []).find((x) => x.id === queue[i]);
  const m = d && declicContent(d);
  const grade = (good) => {
    const ivl = good ? Math.min(120, Math.max(2, Math.round((d.ivl || 1) * 2.5))) : 1;
    saveDeclic({ ...d, ivl, reps: (d.reps || 0) + 1, due: Date.now() + ivl * DAY - 3600000 });
    if (good) setOk((n) => n + 1);
    setShown(false); setI(i + 1);
  };
  return (
    <div class="stack">
      <div class="page-head"><div><Back href="#/methodes">Méthodes déclic</Back><div class="eyebrow">Révision</div><h1>Tes déclics</h1></div></div>
      {!m ? (
        <div class="card">
          <h3 style={{ margin: 0 }}>{queue.length ? 'Révision terminée' : 'Rien à réviser'}</h3>
          <p class="small muted">{queue.length ? `${ok}/${queue.length} réflexes sus.` : 'Ajoute des méthodes à tes révisions (bouton « À réviser »), ou note le déclic d’un exercice.'}</p>
          <a class="btn primary" href="#/methodes">Retour</a>
        </div>
      ) : (
        <div class="card">
          <div class="tiny faint">{i + 1}/{queue.length}{m.topicName ? ` · ${m.topicName}` : ' · ton déclic'}</div>
          <div class="dc-front"><span class="dc-when">Quand…</span> <Tx text={m.quand} /></div>
          {!shown ? <button class="btn primary block" onClick={() => setShown(true)}>Quel est le réflexe ?</button> : (
            <>
              <div class="dc-a rise">
                <div><b><Glyph e="💡" /> <Tx text={m.declic} /></b></div>
                {m.detail && <div class="small muted" style={{ marginTop: 6 }}><Tx text={m.detail} /></div>}
              </div>
              <div class="row" style={{ gap: 8, marginTop: 12 }}>
                <button class="btn outline grow" onClick={() => grade(false)}>À revoir</button>
                <button class="btn primary grow" onClick={() => grade(true)}>J’y avais pensé</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
