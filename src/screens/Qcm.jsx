// QCM « façon DS » : sujet de 10 questions présenté comme une copie (cases à cocher,
// consignes, barème +2 / −2/3 / 0), chrono facultatif, puis corrigé commenté.
// Maths 1 à 7 : QCM intégré ; tout autre chapitre importé (maths, physique…) : sujet tiré
// de son cours, ou écrit par Gemini avec la clé de l'élève.
import { answer, ask, askDelete } from '../lib/ask.js';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, getState, addGammeResult, aiQcmChapter, dropAiQcm, toast } from '../lib/store.js';
import { buildQcm, qcmNote, qcmChapter, QCM_CHAPTERS, QCM_BILAN } from '../lib/qcm.js';
import { mathToHtml } from '../components/MathText.jsx';
import { Tiles } from '../components/Columns.jsx';
import { Icon, Glyph, Back, Lab } from '../components/Icon.jsx';
import { Confetti } from '../components/Toasts.jsx';
import { mascotSay } from '../components/Mascot.jsx';
import { printNode } from '../lib/print.jsx';
import { autoQcmChapters, autoQcmChapter, buildAutoQcm, MIN_AUTO } from '../lib/qcmAuto.js';
import { getGeminiKey } from '../lib/gemini.js';
import { plural } from '../lib/recap.js';

const disp = (t) => (t.includes('$$') ? t : t.replace(/\$([^$]+)\$/g, (_, x) => `$\\displaystyle ${x}$`));
// Espace insécable avant ? ! : ; (typographie française) : jamais de « ? » seul en début de ligne.
const nb = (t) => (String(t).includes('$$') ? String(t) : String(t).split('$').map((x, i) => (i % 2 ? x : x.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'))).join('$'));
const M = ({ t, d, class: c = '' }) => <span class={`mt ${c}`} dangerouslySetInnerHTML={{ __html: mathToHtml(nb(d ? disp(t) : t)) }} />;
const fmtNote = (n) => String(n).replace('.', ',');
const SAVE = 'braise-qcm-current';
const plain = (t) => t.replace(/\$[^$]*\$/g, 'xxxxxx');
/** Choix courts : deux colonnes, comme sur les sujets. */
const twoCols = (q) => q.choices.every((c) => plain(c).length <= 34 && !/\\frac|\\int|\\sum|\\dfrac|\\begin/.test(c) || plain(c).length <= 16);

/** Liste des QCM faits (stockés avec les gammes, source « q:chapitre »). */
function qcmHistory(s) {
  return (s.kv.gammes || []).filter((g) => !g.deleted && g.mode === 'qcm' && g.src?.startsWith('q:')).sort((a, b) => b.ts - a.ts);
}

/** Chapitre intégré (« 3 », « bilan ») ou importé (« a:maths:8 »). */
const chapterOf = (id, s) => qcmChapter(id) || autoQcmChapter(id, s);

export function Qcm({ query }) {
  const s = useStore();
  const ch = query.get('ch');
  if (ch && chapterOf(ch, s)) return <Sheet ch={ch} key={query.get('r') || ch} token={query.get('r') || ''} />;
  if (ch?.startsWith('a:') && !s.ready) return null;
  return <Hub />;
}

function Hub() {
  const s = useStore();
  const hist = qcmHistory(s);
  const [rappels, setRappels] = useState(() => localStorage.getItem('braise-qcm-rappels') !== '0');
  const [chrono, setChrono] = useState(() => localStorage.getItem('braise-qcm-chrono') === '1');
  const [n, setN] = useState(() => Number(localStorage.getItem('braise-qcm-n')) || 10);
  const set = (k, v, f) => { f(v); localStorage.setItem(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v)); };
  const stat = (id) => { const l = hist.filter((g) => g.src === `q:${id}`); return l.length ? { best: Math.max(...l.map((g) => g.note || 0)), last: l[0].note, count: l.length } : null; };
  const go = (id) => { sessionStorage.removeItem(SAVE); location.hash = `#/qcm?ch=${id}&r=${Date.now()}`; };
  const pending = (() => { try { return JSON.parse(sessionStorage.getItem(SAVE) || 'null'); } catch { return null; } })();
  const pendingCh = pending && !pending.done && chapterOf(pending.ch, s);
  const autos = useMemo(() => autoQcmChapters(s), [s.library, s.kv.qcmAi]);
  const hasKey = !!getGeminiKey();
  const [busy, setBusy] = useState(null);
  const writeAi = async (c) => {
    if (busy) return;
    setBusy(c.key);
    try {
      const n = await aiQcmChapter(c.key);
      toast({ icon: '✨', title: 'Sujet écrit par Gemini', text: `${n} questions sur « ${c.name} », gardées dans ton compte.` });
    } catch (e) {
      toast({ icon: '⚠️', title: 'Gemini', text: e.message || String(e) });
    } finally { setBusy(null); }
  };
  return (
    <div class="stack">
      <div class="page-head"><div><Back href="#/outils?s=maths">Outils</Back><div class="eyebrow">Façon DS</div><h1>QCM de cours</h1></div></div>
      <div class="card tint row qcm-intro" style={{ gap: 12 }}>
        <span class="qcm-intro-ic"><Glyph e="☑️" /></span>
        <div class="grow small">
          <b>Comme les QCM du prof, avec des questions inédites</b>
          <div class="tiny muted">10 questions, une seule bonne réponse sur quatre. Barème : juste +2, faux −2/3, blanc 0. Note sur 20 et corrigé commenté.</div>
        </div>
      </div>
      {pendingCh && (
        <a class="card click row" href={`#/qcm?ch=${pending.ch}`} style={{ gap: 12 }}>
          <span class="tile-ic"><Glyph e="✏️" /></span>
          <div class="grow"><b>Reprendre ton QCM en cours</b><div class="tiny muted">{pendingCh.name} · {Object.keys(pending.answers || {}).length}/{pending.questions.length} cochées</div></div>
          <Icon name="chevron" size={18} />
        </a>
      )}
      <div class="card qcm-opts">
        <div class="row between" style={{ gap: 12 }}><span class="small"><b>Rappels des chapitres précédents</b><br /><span class="tiny muted">3 questions sur 10, comme sur les sujets</span></span><button class={`switch ${rappels ? 'on' : ''}`} aria-label="Rappels des chapitres précédents" onClick={() => set('braise-qcm-rappels', !rappels, setRappels)} /></div>
        <div class="row between" style={{ gap: 12 }}><span class="small"><b>Chronométré</b><br /><span class="tiny muted">{n === 10 ? '15' : '30'} minutes, la copie est ramassée à la fin</span></span><button class={`switch ${chrono ? 'on' : ''}`} aria-label="Chronométré" onClick={() => set('braise-qcm-chrono', !chrono, setChrono)} /></div>
        <div class="row between"><b class="small">Questions</b><div class="seg small-seg">{[10, 20].map((x) => <button class={n === x ? 'on' : ''} onClick={() => set('braise-qcm-n', x, setN)}>{x}</button>)}</div></div>
      </div>
      <Tiles class="qcm-chapters" min={330}>
        {[...QCM_CHAPTERS, QCM_BILAN].map((c) => {
          const st = stat(c.id);
          return (
            <button class={`card click qcm-ch ${c.id === 'bilan' ? 'bilan' : ''}`} onClick={() => go(c.id)}>
              <span class="qcm-ch-ic"><Glyph e={c.icon} /></span>
              <span class="grow" style={{ minWidth: 0, textAlign: 'left' }}>
                <span class="tiny faint">{c.n ? `Chapitre ${c.n}` : 'Tous les chapitres'}</span>
                <b class="qcm-ch-name">{c.name}</b>
                <span class="tiny muted">{st ? `meilleure note ${fmtNote(st.best)}/20 · dernière ${fmtNote(st.last)}/20 · ${st.count} fait${st.count > 1 ? 's' : ''}` : 'pas encore fait'}</span>
              </span>
              {st && <span class={`qcm-pill ${st.best >= 14 ? 'good' : st.best >= 10 ? 'mid' : 'low'}`}>{fmtNote(st.best)}</span>}
            </button>
          );
        })}
      </Tiles>
      {autos.length > 0 && (
        <>
          <div class="section-title"><h2>Tes autres chapitres</h2></div>
          <p class="tiny muted qcm-auto-note">Pas besoin d’attendre le QCM du prof : les questions sont tirées de tes cours importés{hasKey ? ', et Gemini peut écrire un sujet plus varié.' : '. Avec ta clé Gemini (Réglages), il peut aussi en écrire un plus varié.'}</p>
          <Tiles class="qcm-chapters" min={330}>
            {autos.map((c) => {
              const st = stat(c.id);
              const ready = c.count >= MIN_AUTO;
              return (
                <div class={`card qcm-ch auto ${ready ? 'click' : 'off'}`} role={ready ? 'button' : undefined} tabIndex={ready ? 0 : undefined}
                  onClick={() => ready && go(c.id)} onKeyDown={(e) => ready && e.key === 'Enter' && go(c.id)}>
                  <span class="qcm-ch-ic"><Glyph e={c.icon} /></span>
                  <span class="grow" style={{ minWidth: 0, textAlign: 'left' }}>
                    <span class="tiny faint">{c.subject} · {c.label}</span>
                    <b class="qcm-ch-name">{c.name}</b>
                    <span class="tiny muted">
                      {!ready ? (hasKey ? 'Pas assez de questions tirées du cours : fais écrire le sujet par Gemini' : 'Pas assez de questions tirées du cours pour l’instant')
                        : `${plural(c.count, 'question')}${c.ai ? ' · Gemini' : ''} · ${st ? `meilleure note ${fmtNote(st.best)}/20` : 'pas encore fait'}`}
                    </span>
                    {hasKey && (
                      <span class="qcm-ai-row">
                        <button class={`btn small ${ready ? 'ghost' : 'outline'} qcm-ai`} disabled={!!busy}
                          title={c.ai ? 'Gemini réécrit le sujet de ce chapitre (le texte du cours est envoyé à Google)' : 'Gemini écrit un sujet à partir de ton cours (le texte du cours est envoyé à Google)'}
                          onClick={(e) => { e.stopPropagation(); writeAi(c); }}>
                          <Lab t={busy === c.key ? '✨ Gemini écrit le sujet…' : c.ai ? '✨ Nouveau sujet Gemini' : '✨ Sujet écrit par Gemini'} />
                        </button>
                        {c.ai > 0 && !busy && (
                          <button class="btn small ghost" title="Oublier le sujet Gemini" aria-label="Oublier le sujet Gemini" onClick={(e) => { e.stopPropagation(); askDelete('Oublier le sujet écrit par Gemini pour ce chapitre ?', () => dropAiQcm(c.key), 'Oublier'); }}>
                            Oublier
                          </button>
                        )}
                      </span>
                    )}
                  </span>
                  {st && <span class={`qcm-pill ${st.best >= 14 ? 'good' : st.best >= 10 ? 'mid' : 'low'}`}>{fmtNote(st.best)}</span>}
                </div>
              );
            })}
          </Tiles>
        </>
      )}
      {hist.length > 0 && (
        <>
          <div class="section-title"><h2>Tes derniers QCM</h2></div>
          <div class="card">
            {hist.slice(0, 6).map((g) => (
              <div class="row between qcm-hrow">
                <span class="small">{chapterOf(g.src.slice(2), s)?.short || 'QCM'} <span class="tiny faint">· {new Date(g.ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} · {g.ok}/{g.total}</span></span>
                <b class="small">{fmtNote(g.note)}/20</b>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Sheet({ ch, token }) {
  const c = useMemo(() => chapterOf(ch, getState()), [ch]);
  const opts = useMemo(() => ({ n: Number(localStorage.getItem('braise-qcm-n')) || 10, rappels: localStorage.getItem('braise-qcm-rappels') !== '0', chrono: localStorage.getItem('braise-qcm-chrono') === '1' }), []);
  // Le sujet en cours survit à un rechargement ou à un détour par une autre page.
  const [st, setSt] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SAVE) || 'null');
      // Un nouveau jeton r = nouveau sujet ; le même jeton (rechargement) = la même copie.
      if (saved?.ch === ch && saved.questions?.length && (!token || saved.token === token)) return saved;
    } catch { /* */ }
    return { ch, token, questions: c.auto ? buildAutoQcm(c.key, getState(), opts) : buildQcm(ch, opts), answers: {}, start: Date.now(), limit: opts.chrono ? (opts.n === 10 ? 15 : 30) * 60 : 0, done: false, num: Math.floor(Math.random() * 90) + 10 };
  });
  useEffect(() => { sessionStorage.setItem(SAVE, JSON.stringify(st)); }, [st]);
  useEffect(() => {
    document.body.classList.add('session-mode');
    return () => document.body.classList.remove('session-mode');
  }, []);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (st.done || !st.limit) return; const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, [st.done, st.limit]);
  const left = st.limit ? Math.max(0, st.limit - Math.round((now - st.start) / 1000)) : null;
  useEffect(() => { if (left === 0 && !st.done) submit(true); }, [left]);
  const top = useRef(null);
  const qs = st.questions;
  const answered = Object.keys(st.answers).length;
  const pick = (i, k) => { if (st.done) return; setSt((x) => { const a = { ...x.answers }; if (a[i] === k) delete a[i]; else a[i] = k; return { ...x, answers: a }; }); };
  const submitRef = useRef(null);
  const submit = (forced = false) => {
    if (st.done) return;
    if (forced) answer(false);
    const blanks = qs.length - Object.keys(st.answers).length;
    if (!forced && blanks > 0) { ask(`Rendre ta copie quand même ? Tu laisses ${blanks} question${blanks > 1 ? 's' : ''} sans réponse (0 point).`, { yes: 'Rendre', no: 'Continuer' }, () => submitRef.current(true)); return; }
    const arr = qs.map((_, i) => st.answers[i] ?? null);
    const r = qcmNote(arr, qs);
    const sec = Math.round((Date.now() - st.start) / 1000);
    const prev = qcmHistory(getState()).filter((g) => g.src === `q:${ch}`);
    const best = prev.length ? Math.max(...prev.map((g) => g.note || 0)) : null;
    addGammeResult({ src: `q:${ch}`, mode: 'qcm', ok: r.ok, total: qs.length, ko: r.ko, blank: r.blank, note: r.note, sec });
    setSt((x) => ({ ...x, done: true, result: { ...r, sec, record: best != null && r.note > best, forced } }));
    top.current?.scrollIntoView({ behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    mascotSay(null, r.note >= 16 ? { mood: 'cheer', text: `${fmtNote(r.note)}/20 ! Le prof n’a qu’à bien se tenir.` } : r.note >= 12 ? { mood: 'proud', text: `${fmtNote(r.note)}/20, c’est solide. Lis le corrigé des questions ratées.` } : r.ko > r.ok ? { mood: 'think', text: 'Attention au barème : une réponse fausse coûte des points. Dans le doute, laisse blanc !' } : { mood: 'happy', text: `${fmtNote(r.note)}/20. Revois les explications, puis retente un nouveau sujet.` });
  };  submitRef.current = submit;

  const again = () => { sessionStorage.removeItem(SAVE); location.hash = `#/qcm?ch=${ch}&r=${Date.now()}`; };
  const full = c.auto ? `${c.label}${c.title ? ` — ${c.title}` : ''}` : c.n ? `Chapitre ${c.n} — ${c.name}` : c.name;
  const title = `QCM ${st.num} — ${full}`;
  const r = st.result;
  return (
    <div class="qcm-wrap" ref={top}>
      <div class="session-top qcm-top">
        <a class="btn icon ghost" href="#/qcm" aria-label="Quitter"><Icon name="close" size={22} /></a>
        <b class="small">QCM · {c.short}</b>
        <span class="grow" />
        {left != null && !st.done && <span class={`quiz-meta ${left <= 60 ? 'g-hurry' : ''}`}><Glyph e="⏱" /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}
        {!st.done && <span class="tiny faint">{answered}/{qs.length}</span>}
        <button class="btn icon ghost" title="Imprimer" aria-label="Imprimer" onClick={() => printNode(<QcmPrint title={title} qs={qs} answers={st.done ? st.answers : null} />, title)}><Icon name="print" size={20} /></button>
      </div>
      {st.done && r && (
        <div class={`card qcm-result ${r.note >= 14 ? 'good' : r.note >= 10 ? 'mid' : 'low'}`}>
          {r.record && <Confetti />}
          <div class="qcm-note"><b>{fmtNote(r.note)}</b><span>/20</span></div>
          <div class="grow">
            <b>{r.record ? 'Nouveau record sur ce chapitre !' : r.note >= 16 ? 'Excellent !' : r.note >= 12 ? 'Bien joué' : r.note >= 8 ? 'Peut mieux faire' : 'À retravailler'}</b>
            <div class="small muted">{r.ok} juste{r.ok > 1 ? 's' : ''} · {r.ko} faux · {r.blank} blanc{r.blank > 1 ? 's' : ''} · {Math.floor(r.sec / 60)} min {String(r.sec % 60).padStart(2, '0')}{r.forced ? ' · copie ramassée' : ''}</div>
            <div class="tiny faint">Note brute {fmtNote(Math.round(r.raw * 100) / 100)}, arrondie au demi-point.</div>
          </div>
        </div>
      )}
      <div class="qcm-paper">
        <div class="qcm-head">
          {st.done && <div class="qcm-stamp">CORRECTION</div>}
          <h2>{`QCM ${st.num} — ${c.n ? 'Questions de cours' : 'Bilan'}`}</h2>
          <div class="small">{c.auto ? `${c.subject} · ` : ''}{full}{opts.rappels && qs.some((q) => q.ch !== ch) && ch !== 'bilan' ? ' · avec rappels des chapitres précédents' : ''}</div>
        </div>
        <p class="qcm-rules"><b>Consignes.</b> Pour chaque question, une seule des quatre propositions est correcte. Coche la case choisie ; touche-la à nouveau pour la décocher.<br /><b>Barème :</b> réponse juste : +2 ; fausse : −2/3 ; blanche : 0.</p>
        {qs.map((q, i) => {
          const mine = st.answers[i];
          const good = q.choices.indexOf(q.a);
          const status = !st.done ? null : mine == null ? 'blank' : mine === good ? 'ok' : 'ko';
          return (
            <div class={`qcm-q ${status || ''}`}>
              <div class="qcm-qt"><b>Question {i + 1}</b>{st.done && <span class={`qcm-tag ${status}`}>{status === 'ok' ? '+2' : status === 'ko' ? '−2/3' : '0'}</span>}{q.ch !== ch && ch !== 'bilan' && <span class="tiny faint qcm-rappel">rappel</span>}</div>
              <div class="qcm-st"><M t={q.q} /></div>
              <div class={`qcm-choices ${twoCols(q) ? 'two' : ''}`}>
                {q.choices.map((ch2, k) => {
                  const cls = st.done ? (k === good ? 'right' : k === mine ? 'wrong' : '') : (k === mine ? 'on' : '');
                  return (
                    <button class={`qcm-choice ${cls}`} disabled={st.done} onClick={() => pick(i, k)} aria-pressed={k === mine}>
                      <span class={`qcm-box ${k === mine ? 'on' : ''}`}>{st.done && k === good ? '✓' : st.done && k === mine ? '✗' : ''}</span>
                      <M t={ch2} d />
                    </button>
                  );
                })}
              </div>
              {st.done && q.x && <div class="qcm-x"><b>Explication :</b> <M t={q.x} /></div>}
            </div>
          );
        })}
      </div>
      {!st.done ? (
        <div class="qcm-submit">
          <button class="btn primary big" onClick={() => submit(false)}>Rendre ma copie</button>
          <span class="tiny faint">{answered}/{qs.length} réponses cochées</span>
        </div>
      ) : (
        <div class="stack" style={{ maxWidth: 420, margin: '18px auto 30px' }}>
          <button class="btn primary big" onClick={again}>Nouveau sujet ({c.short})</button>
          <a class="btn outline" href="#/qcm">Autres chapitres</a>
        </div>
      )}
    </div>
  );
}

/** Version A4 : le sujet (cases vides) ou le corrigé (avec explications). */
function QcmPrint({ title, qs, answers }) {
  return (
    <div class="pr-doc pr-qcm">
      <h1>{title}</h1>
      <p class="pr-sub">{answers ? 'Corrigé commenté' : 'Nom : ……………………………… Prénom : ………………………………'} · Barème : juste +2, fausse −2/3, blanche 0</p>
      {qs.map((q, i) => {
        const good = q.choices.indexOf(q.a);
        return (
          <div class="pr-qcm-q">
            <div><b>Question {i + 1}</b> <M t={q.q} /></div>
            <div class={`pr-qcm-ch ${twoCols(q) ? 'two' : ''}`}>
              {q.choices.map((c, k) => <div><span class={`pr-box ${answers && k === good ? 'on' : ''}`} /> <M t={c} d /></div>)}
            </div>
            {answers && q.x && <div class="pr-qcm-x"><i>Explication :</i> <M t={q.x} /></div>}
          </div>
        );
      })}
    </div>
  );
}
