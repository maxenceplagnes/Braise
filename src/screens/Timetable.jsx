// Emploi du temps : grille de la semaine (semaines A / B), ajout et modification
// des cours, import depuis une photo ou un PDF (lu par Gemini). Les cours
// s'affichent ensuite dans le planning, sauf pendant les vacances.
import { useMemo, useRef, useState } from 'preact/hooks';
import { useStore, updateSettings, saveSlot, deleteSlot, addSlots, toast, undoable } from '../lib/store.js';
import { TT_SUBJECTS, TT_KINDS, TT_DAYS, subjectOf, kindOf, slotTitle, weekLetter, hasAB, activeSlots, parseSlotsJson, GEMINI_TT_PROMPT } from '../lib/timetable.js';
import { addDays, parseDay } from '../lib/dates.js';
import { getGeminiKey, askGemini, shareToGemini, onePng, copyImage, savePng, openGeminiWeb, isMobile } from '../lib/gemini.js';
import { loadPdfFromBuffer, renderPage } from '../lib/pdf.js';
import { Icon, Glyph, Back } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { hhmm } from '../components/Upcoming.jsx';
import { SubjIco } from '../components/Subject.jsx';

const mondayOf = (day) => addDays(day, -((parseDay(day).getDay() + 6) % 7));
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const H = 50; // pixels par heure

export function Timetable({ query }) {
  const s = useStore();
  const { kv, today } = s;
  const st = kv.settings;
  const slots = activeSlots(kv);
  const ab = hasAB(kv);
  const cur = weekLetter(kv, mondayOf(today));
  const [view, setView] = useState(cur);
  const [edit, setEdit] = useState(null);
  const [imp, setImp] = useState(query.get('import') === '1');
  const shown = slots.filter((sl) => !ab || !sl.weeks || sl.weeks === 'all' || sl.weeks === view);
  const nDays = slots.some((sl) => sl.day === 5) ? 6 : 5;
  const minH = Math.min(8, ...slots.map((sl) => Math.floor(toMin(sl.start) / 60)));
  const maxH = Math.max(18, ...slots.map((sl) => Math.ceil(toMin(sl.end) / 60)));
  const hours = Array.from({ length: maxH - minH + 1 }, (_, i) => minH + i);
  const total = shown.reduce((a, sl) => a + toMin(sl.end) - toMin(sl.start), 0);
  const narrow = typeof innerWidth !== 'undefined' && innerWidth < 620;
  const flip = () => updateSettings({ ttRefA: cur === 'A' ? addDays(mondayOf(today), 7) : mondayOf(today) });
  const addAt = (day, e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const m = Math.max(minH * 60, Math.min((maxH - 1) * 60, Math.floor(((e.clientY - r.top) / H) * 2) * 30 + minH * 60));
    setEdit({ new: true, day, start: toTime(m), end: toTime(m + 60), weeks: ab ? view : 'all' });
  };

  return (
    <div class="stack tt">
      <div class="page-head">
        <div>
          <Back href="#/planning">Planning</Back>
          <h1>Emploi du temps</h1>
        </div>
      </div>
      {(kv.pronote || []).some((w) => !w.deleted && w.ev?.length) && (
        <a class="card click row small pn-link" href="#/planning"><span class="ti-ic"><Glyph e="🏫" /></span><span class="grow"><b>Pronote remplit ton planning</b><br /><span class="muted">Les semaines reçues remplacent cet emploi du temps, qui sert pour les autres.</span></span></a>
      )}
      {!slots.length && (
        <div class="card tt-empty">
          <div class="tt-empty-ic"><Glyph e="🗓️" /></div>
          <b>Ajoute tes cours une fois pour toutes</b>
          <p class="small muted">Ils apparaîtront chaque semaine dans ton planning, avec la salle et le professeur, sauf pendant les vacances et les jours fériés. Les semaines A / B sont gérées.</p>
          <div class="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
            <button class="btn primary" onClick={() => setImp(true)}><Icon name="image" size={17} /> Importer une photo ou un PDF</button>
            <button class="btn outline" onClick={() => setEdit({ new: true, day: 0, start: '08:00', end: '10:00', weeks: 'all' })}><Icon name="plus" size={17} /> Saisir à la main</button>
            <a class="btn outline" href="#/pronote"><Glyph e="🏫" /> Depuis Pronote</a>
          </div>
        </div>
      )}
      {slots.length > 0 && (
        <>
          <div class="row between wrap" style={{ gap: 8 }}>
            {ab ? (
              <div class="seg small-seg">{['A', 'B'].map((L) => <button class={view === L ? 'on' : ''} onClick={() => setView(L)}>Semaine {L}{L === cur ? ' · cette sem.' : ''}</button>)}</div>
            ) : <span class="small muted">{shown.length} cours · {Math.round(total / 60)} h par semaine</span>}
            <div class="row" style={{ gap: 6 }}>
              <button class="btn small outline" onClick={() => setImp(true)}><Icon name="image" size={15} /> Importer</button>
              <button class="btn small primary" onClick={() => setEdit({ new: true, day: 0, start: '08:00', end: '10:00', weeks: ab ? view : 'all' })}><Icon name="plus" size={15} /> Cours</button>
            </div>
          </div>
          <div class="tt-scroll">
            <div class="tt-grid" style={{ '--days': nDays, '--h': `${H}px` }}>
              <div class="tt-corner" />
              {TT_DAYS.slice(0, nDays).map((d, i) => <div class={`tt-dh ${((parseDay(today).getDay() + 6) % 7) === i ? 'today' : ''}`}>{d.slice(0, 3)}</div>)}
              <div class="tt-times" style={{ height: `${(maxH - minH) * H}px` }}>
                {hours.slice(0, -1).map((h, i) => <span style={{ top: `${i * H}px` }}>{h}h</span>)}
              </div>
              {Array.from({ length: nDays }, (_, day) => (
                <div class="tt-col" style={{ height: `${(maxH - minH) * H}px` }} onClick={(e) => e.target === e.currentTarget && addAt(day, e)}>
                  {hours.slice(1, -1).map((h, i) => <i class="tt-line" style={{ top: `${(i + 1) * H}px` }} />)}
                  {shown.filter((sl) => sl.day === day).map((sl) => {
                    const top = ((toMin(sl.start) - minH * 60) / 60) * H, h = ((toMin(sl.end) - toMin(sl.start)) / 60) * H;
                    const sj = subjectOf(sl.subject);
                    return (
                      <button class={`tt-slot s-${sl.subject || 'autre'} ${h < 46 ? 'short' : ''}`} style={{ top: `${top}px`, height: `${h - 3}px` }} onClick={() => setEdit(sl)} title={`${slotTitle(sl)} · ${hhmm(sl.start)}–${hhmm(sl.end)}`}>
                        <b>{sl.title || (narrow ? sj.short || sj.label : sj.label)}</b>
                        {sl.kind && sl.kind !== 'cours' && <span class="tt-kind">{kindOf(sl.kind).label}</span>}
                        {h >= 46 && <span class="tt-sub">{hhmm(sl.start)}{sl.room ? ` · ${sl.room}` : ''}</span>}
                        {ab && sl.weeks && sl.weeks !== 'all' && <span class="tt-ab">{sl.weeks}</span>}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <p class="tiny faint center" style={{ margin: 0 }}>Touche une case vide pour ajouter un cours, un cours pour le modifier.</p>
        </>
      )}

      <div class="card">
        <h3>Réglages</h3>
        <div class="list">
          <div class="list-item">
            <span class="grow small"><b>Afficher mes cours dans le planning</b><br /><span class="tiny faint">Ils restent discrets à côté des colles et des DS</span></span>
            <button class={`switch ${st.ttShow !== false ? 'on' : ''}`} onClick={() => updateSettings({ ttShow: st.ttShow === false })} aria-label="Afficher mes cours dans le planning" />
          </div>
          <div class="list-item">
            <span class="grow small"><b>Cette semaine est une semaine {cur}</b><br /><span class="tiny faint">Pour les cours une semaine sur deux (A / B)</span></span>
            <button class="btn outline small" onClick={flip}>Passer en {cur === 'A' ? 'B' : 'A'}</button>
          </div>
          <div class="list-item">
            <span class="grow small"><b>Les vacances comptent dans l’alternance</b><br /><span class="tiny faint">Désactivé : l’alternance A / B reprend là où elle s’était arrêtée</span></span>
            <button class={`switch ${st.ttCountVacations ? 'on' : ''}`} onClick={() => updateSettings({ ttCountVacations: !st.ttCountVacations })} aria-label="Les vacances comptent dans l’alternance" />
          </div>
          {slots.length > 0 && (
            <div class="list-item">
              <span class="grow small"><b>Tout effacer</b><br /><span class="tiny faint">{slots.length} créneau{slots.length > 1 ? 'x' : ''}</span></span>
              <button class="btn ghost small danger" onClick={() => { undoable('Emploi du temps effacé', () => addSlots([], { replace: true })); }}><Icon name="trash" size={16} /></button>
            </div>
          )}
        </div>
      </div>
      {edit && <SlotSheet init={edit} ab={ab || edit.weeks === 'A' || edit.weeks === 'B'} onClose={() => setEdit(null)} />}
      {imp && <ImportSheet onClose={() => setImp(false)} hasSlots={slots.length > 0} />}
    </div>
  );
}

function SlotSheet({ init, onClose }) {
  const isNew = !!init.new;
  const [f, setF] = useState(() => ({ subject: init.subject || 'maths', kind: init.kind || 'cours', title: init.title || '', days: [init.day ?? 0], start: init.start || '08:00', end: init.end || '10:00', room: init.room || '', who: init.who || '', weeks: init.weeks || 'all' }));
  const up = (p) => setF((x) => ({ ...x, ...p }));
  const ok = f.days.length && f.start && f.end && f.end > f.start && (f.subject !== 'autre' || f.title.trim());
  const toggleDay = (d) => up({ days: isNew ? (f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d].sort()) : [d] });
  const save = () => {
    const base = { subject: f.subject, kind: f.kind, title: f.title.trim().slice(0, 40), start: f.start, end: f.end, room: f.room.trim().slice(0, 20), who: f.who.trim().slice(0, 40), weeks: f.weeks };
    if (isNew) f.days.forEach((day) => saveSlot({ ...base, day }));
    else saveSlot({ ...init, ...base, day: f.days[0] });
    toast({ icon: '🗓️', title: isNew ? (f.days.length > 1 ? `${f.days.length} cours ajoutés` : 'Cours ajouté') : 'Cours modifié', text: `${slotTitle(base)} · ${f.days.map((d) => TT_DAYS[d].toLowerCase()).join(', ')} ${hhmm(f.start)}–${hhmm(f.end)}` });
    onClose();
  };
  const dur = (m) => { const [h, mm] = f.start.split(':').map(Number); const t = h * 60 + mm + m; return toTime(Math.min(23 * 60 + 59, t)); };
  return (
    <Sheet onClose={onClose}>
      <h2>{isNew ? 'Ajouter un cours' : 'Modifier le cours'}</h2>
      <div class="tt-subjects">
        {TT_SUBJECTS.map((x) => <button class={`chip-btn s-${x.id} ${f.subject === x.id ? 'on' : ''}`} onClick={() => up({ subject: x.id })}><SubjIco id={x.id} /> {x.label}</button>)}
      </div>
      <div class="seg" style={{ marginTop: 10 }}>{TT_KINDS.map((k) => <button class={f.kind === k.id ? 'on' : ''} onClick={() => up({ kind: k.id })}>{k.label}</button>)}</div>
      {f.subject === 'autre' && <label class="field"><span>Intitulé</span><input value={f.title} onInput={(e) => up({ title: e.target.value })} placeholder="ex. Chimie, Soutien, Khôlle blanche" maxLength={40} /></label>}
      <div class="field"><span>{isNew ? 'Jour(s)' : 'Jour'}</span>
        <div class="tt-days">{TT_DAYS.map((d, i) => <button class={`chip-btn ${f.days.includes(i) ? 'on' : ''}`} onClick={() => toggleDay(i)}>{d.slice(0, 3)}</button>)}</div>
      </div>
      <div class="row" style={{ gap: 10 }}>
        <label class="field grow"><span>Début</span><input type="time" value={f.start} onInput={(e) => { const d = toMin(f.end) - toMin(f.start); const v = e.target.value; up({ start: v, end: v ? toTime(Math.min(23 * 60 + 59, toMin(v) + (d > 0 ? d : 60))) : f.end }); }} /></label>
        <label class="field grow"><span>Fin</span><input type="time" value={f.end} onInput={(e) => up({ end: e.target.value })} /></label>
      </div>
      <div class="row wrap" style={{ gap: 6, marginTop: -2 }}>{[[60, '1 h'], [90, '1 h 30'], [120, '2 h'], [180, '3 h'], [240, '4 h']].map(([m, l]) => <button class={`chip-btn ${toMin(f.end) - toMin(f.start) === m ? 'on' : ''}`} onClick={() => up({ end: dur(m) })}>{l}</button>)}</div>
      <div class="row" style={{ gap: 10 }}>
        <label class="field grow"><span>Professeur</span><input value={f.who} onInput={(e) => up({ who: e.target.value })} placeholder="facultatif" /></label>
        <label class="field" style={{ width: 110 }}><span>Salle</span><input value={f.room} onInput={(e) => up({ room: e.target.value })} placeholder="B12" /></label>
      </div>
      <div class="field"><span>Semaines</span>
        <div class="seg">{[['all', 'Toutes'], ['A', 'Semaine A'], ['B', 'Semaine B']].map(([v, l]) => <button class={f.weeks === v ? 'on' : ''} onClick={() => up({ weeks: v })}>{l}</button>)}</div>
      </div>
      <div class="row" style={{ gap: 8, marginTop: 16 }}>
        {!isNew && <button class="btn outline danger" onClick={() => { deleteSlot(init.id); toast({ icon: '🗑️', title: 'Cours supprimé' }); onClose(); }} aria-label="Supprimer"><Icon name="trash" size={16} /></button>}
        <button class="btn outline" onClick={onClose}>Annuler</button>
        <button class="btn primary grow" disabled={!ok} onClick={save}>{isNew ? (f.days.length > 1 ? `Ajouter ${f.days.length} cours` : 'Ajouter') : 'Enregistrer'}</button>
      </div>
    </Sheet>
  );
}

/** Photo ou PDF → image PNG (au plus 2000 px), pour Gemini. */
async function fileToPng(file) {
  let canvas;
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    const pdf = await loadPdfFromBuffer(await file.arrayBuffer());
    canvas = await renderPage(pdf, 1, 1400 / Math.min(2, window.devicePixelRatio || 1));
  } else {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * k); canvas.height = Math.round(bmp.height * k);
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  }
  return new Promise((res) => canvas.toBlob(res, 'image/png'));
}

function ImportSheet({ onClose, hasSlots }) {
  const input = useRef(null);
  const [png, setPng] = useState(null);
  const [url, setUrl] = useState(null);
  const [busy, setBusy] = useState(false);
  const [paste, setPaste] = useState('');
  const [found, setFound] = useState(null);
  const [err, setErr] = useState('');
  const [replace, setReplace] = useState(true);
  const [pasteOnly, setPasteOnly] = useState(false);
  const key = getGeminiKey();
  const pick = async (file) => {
    if (!file) return;
    setBusy(true); setErr(''); setFound(null);
    try { const b = await fileToPng(file); setPng(b); setUrl(URL.createObjectURL(b)); } catch (e) { console.error(e); setErr('Impossible de lire ce fichier. Essaie une photo nette ou une capture d’écran.'); }
    setBusy(false);
  };
  const viaApi = async () => {
    setBusy(true); setErr('');
    try { const { text } = await askGemini({ png, prompt: GEMINI_TT_PROMPT }); setFound(parseSlotsJson(text)); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const viaApp = async () => {
    setErr('');
    if (isMobile()) {
      const r = await shareToGemini(png, GEMINI_TT_PROMPT);
      if (r === 'shared') return toast({ icon: '✨', title: 'Choisis Gemini', text: 'Puis recopie sa réponse ici.' });
      if (r === 'blocked') return setErr('Appuie de nouveau sur le bouton.');
      if (r === 'cancelled') return;
    }
    // consigne et emploi du temps en une seule image : un seul collage
    let one;
    try { one = await onePng(GEMINI_TT_PROMPT, [{ title: 'Emploi du temps', blob: png }]); } catch (e) { return setErr(e.message); }
    const copied = await copyImage(one);
    if (!copied) savePng(one, 'emploi-du-temps.png');
    openGeminiWeb();
    toast({ icon: '✨', title: copied ? 'Tout est copié' : 'Image enregistrée', text: `${copied ? 'Colle dans Gemini (Ctrl+V)' : 'Glisse-la dans Gemini'}, envoie, puis recopie sa réponse ici.`, duration: 7000 });
  };
  const fromPaste = () => { setErr(''); try { setFound(parseSlotsJson(paste)); } catch (e) { setErr(e.message); } };
  const apply = () => {
    addSlots(found, { replace: hasSlots && replace });
    toast({ icon: '🗓️', title: `${found.length} cours ajoutés`, text: 'Ils sont dans ton planning. Vérifie-les, tu peux tout modifier.' });
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <h2>Importer mon emploi du temps</h2>
      {!found && (
        <>
          <p class="small muted">Prends en photo ton emploi du temps (ou choisis la capture d’écran / le PDF). Gemini le lit et Epsilon crée les cours : tu pourras tout vérifier avant de valider.</p>
          {url ? <img class="tt-preview" src={url} alt="Emploi du temps" /> : (
            <button class="tt-drop" disabled={busy} onClick={() => input.current.click()}>
              <Icon name="image" size={28} /><b>{busy ? 'Lecture…' : 'Choisir une photo ou un PDF'}</b><span class="tiny faint">JPG, PNG, capture d’écran ou PDF</span>
            </button>
          )}
          <input ref={input} type="file" accept="image/*,application/pdf" hidden onChange={(e) => pick(e.target.files[0])} />
          {(png || pasteOnly) && (
            <div class="stack" style={{ gap: 8, marginTop: 12 }}>
              {!png ? null : key ? <button class="btn primary big" disabled={busy} onClick={viaApi}>{busy ? <><span class="spinner sm" /> Gemini lit ton emploi du temps…</> : <><Glyph e="✨" /> Lire avec Gemini</>}</button>
                : <button class="btn primary big" onClick={viaApp}><Glyph e="✨" /> Envoyer à Gemini</button>}
              {png && <button class="btn ghost small" onClick={() => { setPng(null); setUrl(null); }}>Changer d’image</button>}
              {!key && (
                <>
                  <label class="field"><span>Réponse de Gemini</span><textarea rows={4} value={paste} onInput={(e) => setPaste(e.target.value)} placeholder='Colle ici la réponse : [{"day":"lundi", …}]' /></label>
                  <button class="btn outline" disabled={!paste.trim()} onClick={fromPaste}>Créer les cours</button>
                  <p class="tiny faint" style={{ margin: 0 }}>Astuce : avec une clé Gemini gratuite (Réglages), la lecture se fait directement ici.</p>
                </>
              )}
            </div>
          )}
          {!png && !pasteOnly && !key && <p class="tiny faint" style={{ marginTop: 10 }}>Tu as déjà la réponse de Gemini ? <button class="link" onClick={() => setPasteOnly(true)}>La coller</button></p>}
        </>
      )}
      {err && <div class="card tint small" style={{ marginTop: 10 }}><Glyph e="⚠️" /> {err}</div>}
      {found && (
        <>
          <p class="small muted">{found.length} cours trouvés. Vérifie-les : tu pourras les corriger ensuite dans la grille.</p>
          <div class="tt-found">
            {TT_DAYS.map((d, i) => {
              const list = found.filter((x) => x.day === i).sort((a, b) => a.start.localeCompare(b.start));
              if (!list.length) return null;
              return (
                <div><div class="tiny faint" style={{ fontWeight: 800, margin: '8px 0 4px' }}>{d}</div>
                  {list.map((x) => <div class={`tt-frow s-${x.subject}`}><span class="ev-bar" /><span class="small grow"><b>{slotTitle(x)}</b>{x.weeks !== 'all' ? <span class="chip new" style={{ marginLeft: 6 }}>sem. {x.weeks}</span> : null}<br /><span class="tiny faint">{hhmm(x.start)}–{hhmm(x.end)}{x.room ? ` · ${x.room}` : ''}{x.who ? ` · ${x.who}` : ''}</span></span></div>)}
                </div>
              );
            })}
          </div>
          {hasSlots && <label class="check" style={{ marginTop: 10 }}><input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} /> Remplacer mon emploi du temps actuel</label>}
          <div class="row" style={{ gap: 8, marginTop: 14 }}>
            <button class="btn outline" onClick={() => setFound(null)}>Retour</button>
            <button class="btn primary grow" onClick={apply}>Ajouter {found.length} cours</button>
          </div>
        </>
      )}
    </Sheet>
  );
}
