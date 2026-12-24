import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, toast } from '../lib/store.js';
import { weekRecap, weekLabel, plural, fmtMin } from '../lib/recap.js';
import { mondayOf } from '../lib/planning.js';
import { addDays, dayKey } from '../lib/dates.js';
import { subjColor } from '../components/Subject.jsx';
import { Icon, Back } from '../components/Icon.jsx';

const W = 1080, H = 1350, L = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); }
const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

/** Dessine la semaine en image (1080 × 1350, format d'une publication). */
async function draw(cv, r, prev, { streak, sober }) {
  const serif = (s, w = 700) => `${w} ${s}px Fraunces, Georgia, serif`, sans = (s, w = 700) => `${w} ${s}px Nunito, system-ui, sans-serif`;
  await Promise.all([document.fonts?.load(serif(80)), document.fonts?.load(sans(30)), document.fonts?.load(sans(30, 800))].map((p) => Promise.resolve(p).catch(() => {})));
  const logo = await loadImg('./logo-mark.png');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const ink = '#ffffff', soft = sober ? '#b9b9b9' : '#b7c6ee', gold = sober ? '#ffffff' : '#ffc46b', panel = sober ? '#1d1d1d' : '#17295c';
  const bg = g.createLinearGradient(0, 0, W * .5, H);
  if (sober) { bg.addColorStop(0, '#141414'); bg.addColorStop(1, '#000'); } else { bg.addColorStop(0, '#16296a'); bg.addColorStop(1, '#050f2b'); }
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.textBaseline = 'alphabetic';
  // en-tête
  if (logo) g.drawImage(logo, 72, 70, 84, 84);
  g.fillStyle = ink; g.font = serif(44); g.fillText('Epsilon', 178, 128);
  g.fillStyle = soft; g.font = sans(32, 800); g.textAlign = 'right'; g.fillText(weekLabel(r.monday), W - 72, 126); g.textAlign = 'left';
  // temps de travail
  g.fillStyle = soft; g.font = sans(36, 800); g.fillText('Ma semaine de travail', 72, 262);
  g.fillStyle = ink; g.font = serif(168); g.fillText(fmtMin(r.min), 64, 420);
  const diff = prev && !prev.empty ? r.min - prev.min : null;
  // semaine en cours : pas de comparaison décourageante
  if (diff > 0 || (diff && r.end < dayKey())) { g.fillStyle = diff > 0 ? gold : soft; g.font = sans(34, 800); g.fillText(diff > 0 ? `${fmtMin(diff)} de plus que la semaine d’avant` : `${fmtMin(-diff)} de moins que la semaine d’avant`, 72, 482); }
  // les 7 jours
  const top = 545, bh = 230, max = Math.max(20, ...r.days.map((d) => d.min)), step = (W - 144) / 7;
  r.days.forEach((d, i) => {
    const x = 72 + i * step + 14, w = step - 28, h = d.n ? Math.max(14, (d.min / max) * bh) : 10;
    g.fillStyle = d.n ? gold : panel; rr(g, x, top + bh - h, w, h, 14);
    g.textAlign = 'center';
    if (d.n) { g.fillStyle = ink; g.font = sans(26, 800); g.fillText(String(d.min || '<1'), x + w / 2, top + bh - h - 14); }
    g.fillStyle = soft; g.font = sans(30, 800); g.fillText(L[i], x + w / 2, top + bh + 46); g.textAlign = 'left';
  });
  // quatre chiffres
  const tiles = [...(r.ex ? [[String(r.ex), r.ex > 1 ? 'exercices' : 'exercice'], [r.rate == null ? '—' : `${r.rate} %`, 'réussis']] : []), [String(r.cards), r.cards > 1 ? 'cartes' : 'carte'], streak == null ? [`${r.active}/7`, 'jours'] : [String(streak), streak > 1 ? 'jours d’affilée' : 'jour d’affilée']];
  const tw = (W - 144 - (tiles.length - 1) * 20) / tiles.length;
  tiles.forEach(([v, l], i) => {
    const x = 72 + i * (tw + 20);
    g.fillStyle = panel; rr(g, x, 880, tw, 156, 30);
    g.fillStyle = ink; g.font = serif(58); g.textAlign = 'center'; g.fillText(v, x + tw / 2, 958);
    g.fillStyle = soft; g.font = sans(26, 800); g.fillText(l, x + tw / 2, 1005); g.textAlign = 'left';
  });
  // matières
  const tot = r.subjects.reduce((a, x) => a + x.min, 0) || 1;
  let x = 72; const bw = W - 144;
  if (r.subjects.length) {
    g.save(); g.beginPath(); g.roundRect ? g.roundRect(72, 1088, bw, 30, 15) : g.rect(72, 1088, bw, 30); g.clip();
    r.subjects.forEach((m, i) => { const w = i === r.subjects.length - 1 ? 72 + bw - x : (m.min / tot) * bw; g.fillStyle = sober ? ['#fff', '#aaa', '#777', '#555'][i] : subjColor(m.subj.id, m.subj.color); g.fillRect(x, 1088, w - 4, 30); x += w; });
    g.restore();
    const cw = bw / Math.max(2, r.subjects.length);
    r.subjects.forEach((m, i) => {
      const cx = 72 + i * cw;
      g.fillStyle = sober ? ['#fff', '#aaa', '#777', '#555'][i] : subjColor(m.subj.id, m.subj.color); rr(g, cx, 1152, 26, 26, 8);
      g.fillStyle = ink; g.font = sans(30, 800); g.fillText(String(m.subj.short || m.subj.name).slice(0, 13), cx + 40, 1176);
      g.fillStyle = soft; g.font = sans(26); g.fillText(m.min ? fmtMin(m.min) : '< 1 min', cx + 40, 1212);
    });
  }
  g.fillStyle = soft; g.font = sans(26, 700); g.textAlign = 'center';
  g.fillText(r.focus ? `dont ${fmtMin(r.focus)} en mode concentration` : `${plural(r.active, 'jour')} de travail sur 7`, W / 2, 1290); g.textAlign = 'left';
}

/** Bilan de la semaine : une image à garder ou à partager. Rien n'est envoyé : elle est dessinée sur l'appareil. */
export function Bilan({ query }) {
  const s = useStore();
  const thisWeek = mondayOf(dayKey());
  const q = query.get('w');
  const [monday, setMonday] = useState(DAY.test(q || '') ? mondayOf(q) : thisWeek);
  const r = useMemo(() => weekRecap(s, monday), [s.logs, monday]);
  const prev = useMemo(() => weekRecap(s, addDays(monday, -7)), [s.logs, monday]);
  const cv = useRef(null);
  const sober = !!s.kv.settings.sober;
  useEffect(() => { if (!r.empty && cv.current) draw(cv.current, r, prev, { streak: sober || monday < addDays(thisWeek, -7) ? null : s.game.streak, sober }); }, [r, prev, sober, s.game.streak]);
  useEffect(() => { try { localStorage.setItem('braise-bilan', monday); } catch { /* rien */ } }, [monday]);
  const best = [...r.days].sort((a, b) => b.min - a.min)[0];

  const file = () => new Promise((ok) => cv.current.toBlob((b) => ok(new File([b], `epsilon-semaine-${monday}.png`, { type: 'image/png' })), 'image/png'));
  const save = async (f) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast({ icon: '🖼️', title: 'Image enregistrée', text: 'Dans tes téléchargements.' });
  };
  const share = async () => {
    const f = await file();
    if (!navigator.canShare?.({ files: [f] })) return save(f);
    try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') save(f); }
  };
  return (
    <div>
      <Back href="#/stats">Statistiques</Back>
      <div class="page-head">
        <div><div class="eyebrow">Bilan de la semaine</div><h1>{weekLabel(monday)}</h1></div>
        <div class="row" style={{ gap: 6 }}>
          <button class="btn icon theme-btn" onClick={() => setMonday(addDays(monday, -7))} aria-label="Semaine précédente"><Icon name="back" size={18} /></button>
          <button class="btn icon theme-btn" onClick={() => setMonday(addDays(monday, 7))} disabled={monday >= thisWeek} aria-label="Semaine suivante"><Icon name="chevron" size={18} /></button>
        </div>
      </div>
      {r.empty ? (
        <div class="card welcome">
          <h2>{monday === thisWeek ? 'Ta semaine commence' : 'Une semaine de repos'}</h2>
          <p class="muted">{monday === thisWeek ? 'Fais un exercice ou révise quelques cartes : ton bilan se remplira tout seul.' : 'Aucun exercice ni carte cette semaine-là.'}</p>
          {monday === thisWeek && <a class="btn primary" href="#/session"><Icon name="play" size={16} /> Commencer une séance</a>}
        </div>
      ) : (
        <>
          <canvas class="bilan-img rise" ref={cv} width={W} height={H} role="img"
            aria-label={`${fmtMin(r.min)} de travail, ${plural(r.ex, 'exercice')}, ${plural(r.cards, 'carte')}, ${plural(r.active, 'jour')} sur 7`} />
          <div class="row" style={{ gap: 10, marginTop: 16 }}>
            <button class="btn primary grow" onClick={share}><Icon name="share" size={17} /> Partager</button>
            <button class="btn outline grow" onClick={async () => save(await file())}><Icon name="download" size={17} /> Enregistrer</button>
          </div>
          <p class="small muted center" style={{ marginTop: 14 }}>
            {best.min > 0 && `Ta plus grosse journée : ${new Date(`${best.day}T12:00`).toLocaleDateString('fr-FR', { weekday: 'long' })}, ${fmtMin(best.min)}. `}
            L’image ne contient ni notes ni nom : rien n’est envoyé sans toi.
          </p>
        </>
      )}
    </div>
  );
}

