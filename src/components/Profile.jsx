// Profils : avatar avec cadre, pseudo en couleur, et fiche de profil (à la Steam)
// qu'on ouvre en touchant la photo ou le nom de quelqu'un.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, getState, updateSettings, equipItem, loadClassroom, toast, PSEUDO_MAX, setPseudo as claimMyPseudo } from '../lib/store.js';
import { ITEM_BY_ID, ITEMS, CATEGORIES, DEFAULT_EQUIP } from '../lib/shop.js';
import { BADGES, levelFor } from '../lib/game.js';
import { myPublic, weekOf, weekKey, publishNow, periodOf, monthKey, seasonName, monthName, seasonEmoji } from '../lib/social.js';
import { Mascot } from './Mascot.jsx';
import { Flame } from './Flame.jsx';
import { Sheet } from './Toasts.jsx';
import { Icon, Glyph } from './Icon.jsx';
import { PRESENCE, usePresence, presenceText } from '../lib/presence.js';
import { safeImg } from '../lib/safe.js';

const hue = (t) => [...String(t || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const item = (cat, id) => ITEM_BY_ID[id] || ITEM_BY_ID[DEFAULT_EQUIP[cat]];
const cos = (m, cat) => item(cat, m?.profile?.cosmetics?.[cat]);

/** Style du pseudo selon la couleur achetée. */
// jaunes et verts plus foncés : l'initiale blanche reste lisible
const avColor = (h) => `hsl(${h} 55% ${h > 40 && h < 200 ? 33 : 42}%)`;

export function nameStyle(m) {
  const it = cos(m, 'namefx');
  if (!it || it.id === 'name:default') return null;
  if (it.color) return { color: it.color };
  return null;
}
export const nameClass = (m) => {
  const id = cos(m, 'namefx')?.id;
  return id === 'name:gold' ? 'name-gold' : cos(m, 'namefx')?.gradient ? 'name-grad' : '';
};
export function Name({ m, class: cls = '' }) {
  const it = cos(m, 'namefx');
  const style = it?.gradient ? { backgroundImage: it.gradient } : nameStyle(m);
  return <span class={`uname ${nameClass(m)} ${cls}`} style={style}>{m?.name || 'Élève'}</span>;
}

/** Pastille de présence (en ligne, absent, concentration, hors ligne). */
export function PresenceDot({ st, size = 36 }) {
  if (!st) return null;
  const p = PRESENCE[st] || PRESENCE.off;
  const d = Math.max(10, Math.round(size * 0.3));
  return <span class={`pres pres-${st}`} style={{ '--pd': `${d}px` }} title={p.label} role="img" aria-label={p.label} />;
}

/** Avatar avec le cadre équipé. `m` : { uid, name, photo, profile }. `status` : pastille de présence. */
export function FramedAvatar({ m, size = 36, onClick, status }) {
  const frame = cos(m, 'frame')?.id?.split(':')[1] || 'none';
  const st = { width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.42)}px` };
  const photo = safeImg(m?.photo);
  const inner = photo
    ? <img class="avatar" style={st} src={photo} alt="" referrerpolicy="no-referrer" loading="lazy" />
    : <span class="avatar initial" style={{ ...st, '--av': avColor(hue(m?.uid || m?.name)) }}>{(m?.name || '?')[0].toUpperCase()}</span>;
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag class={`fav frame-${frame} ${onClick ? 'fav-btn' : ''} ${status ? 'has-pres' : ''}`} style={{ '--fs': `${size}px` }} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined} aria-label={onClick ? `Profil de ${m?.name || ''}` : undefined}>
      {inner}
      {frame === 'aurum' && size >= 30 && <span class="fav-crown"><Glyph e="👑" /></span>}
      {frame === 'laurel' && size >= 30 && <span class="fav-laurel" />}
      {/^s\d\d$/.test(frame) && size >= 30 && <span class="fav-orn">{seasonEmoji(`2000-${frame.slice(1)}`)}</span>}
      <PresenceDot st={status} size={size} />
    </Tag>
  );
}

// ------------------------------------------------------------ ouverture globale
const subs = new Set();
/** Ouvre le profil d'un membre (uid) depuis n'importe où. */
export const openProfile = (uid) => subs.forEach((f) => f(uid));

export function ProfileHost() {
  const [uid, setUid] = useState(null);
  useEffect(() => { const f = (u) => setUid(u); subs.add(f); return () => subs.delete(f); }, []);
  if (!uid) return null;
  return <ProfileSheet uid={uid} onClose={() => setUid(null)} />;
}

/** Données d'un membre : les miennes sont calculées en direct, les autres viennent de la classe. */
export function memberData(uid, s = getState()) {
  if (uid === s.user?.uid || uid === 'me') {
    const pub = myPublic(s);
    const fromClass = s.classroom?.members?.find((m) => m.uid === s.user?.uid);
    const st = s.kv.settings;
    return { uid: s.user?.uid || 'me', name: s.user?.name || st.displayName?.trim() || 'Moi', photo: s.user ? s.user.photo || null : (st.avatar !== 'none' && st.avatar) || null, joinedAt: fromClass?.joinedAt, ...pub, stats: pub.stats || myPublic({ ...s, kv: { ...s.kv, settings: { ...s.kv.settings, profile: { ...(s.kv.settings.profile || {}), hidden: false } } } }).stats, me: true };
  }
  return s.classroom?.members?.find((m) => m.uid === uid) || null;
}

const fmt = (n) => Number(n || 0).toLocaleString('fr-FR');
function rankOf(uid, members) {
  const wk = weekKey();
  const list = members.filter((m) => m.stats && !m.profile?.hidden).map((m) => ({ uid: m.uid, p: weekOf(m, wk).points })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p);
  const i = list.findIndex((x) => x.uid === uid);
  return i >= 0 ? { rank: i + 1, of: list.length } : null;
}

export function ProfileSheet({ uid, onClose }) {
  const s = useStore();
  const [edit, setEdit] = useState(false);
  useEffect(() => { if (uid !== s.user?.uid && !s.classroom?.members) loadClassroom(); }, []);
  const m = memberData(uid, s);
  if (!m) return <Sheet onClose={onClose}><p class="muted">Profil introuvable.</p></Sheet>;
  if (edit) return <ProfileEditor onClose={() => setEdit(false)} />;
  const st = m.stats;
  const hiddenForOthers = m.profile?.hidden && !m.me;
  const pbg = cos(m, 'pbg')?.id?.split(':')[1] || 'none';
  const title = cos(m, 'title');
  const flame = cos(m, 'flame');
  const slots = cos(m, 'showcase')?.slots || 3;
  const owned = new Set(st?.badges || []);
  const chosen = (m.profile?.showcase || []).filter((id) => owned.has(id));
  const show = slots >= 99 ? BADGES.filter((b) => owned.has(b.id)) : (chosen.length ? chosen : [...owned]).slice(0, slots).map((id) => BADGES.find((b) => b.id === id)).filter(Boolean);
  const lvl = st ? levelFor(st.xp || 0) : null;
  const wk = st ? weekOf(m) : null;
  const presence = usePresence();
  const inClass = !!(s.user && s.kv.settings.classCode && (m.me || s.classroom?.members?.some((x) => x.uid === m.uid)));
  const pres = inClass ? presence(m.uid) : null;
  const rank = st && s.classroom?.members ? rankOf(m.uid, m.me ? (s.classroom.members.map((x) => (x.uid === m.uid ? m : x))) : s.classroom.members) : null;
  return (
    <Sheet onClose={onClose}>
      <div class={`prof-banner pbg-${pbg}`}>
        {pbg === 'embers' && <span class="embers">{Array.from({ length: 14 }, (_, i) => <i style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.37) % 3}s` }} />)}</span>}
        {lvl && <span class="prof-level" title={`Niveau ${lvl.level}`}><b>{lvl.level}</b><span>niv.</span></span>}
        {lvl && !hiddenForOthers && <span class="prof-mascot"><Mascot size={70} kind={m.profile?.mascot || 'flamme'} level={lvl.level} hat={cos(m, 'mhat')?.id || ''} acc={cos(m, 'macc')?.id || ''} skin={flame?.colors ? flame : null} mood="happy" /></span>}
      </div>
      <div class="prof-head">
        <FramedAvatar m={m} size={84} status={pres?.st} />
        <div class="grow" style={{ minWidth: 0 }}>
          <h2 class="prof-name"><Name m={m} /></h2>
          {pres && <div class={`pres-line pres-l-${pres.st}`}><span class={`pres pres-${pres.st} inline`} style={{ '--pd': '10px' }} />{presenceText(pres, m.lastSeen)}</div>}
          {title && title.id !== 'title:none' && <div class={`prof-title ${title.gold ? 'gold-text' : ''} ${title.season ? 'season-text' : ''}`}>{title.name}</div>}
          {m.joinedAt && <div class="tiny faint">Dans la classe depuis le {new Date(m.joinedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</div>}
        </div>
      </div>
      {m.profile?.bio && <p class="prof-bio">{m.profile.bio}</p>}
      {m.me && m.profile?.hidden && <div class="card tint small" style={{ marginTop: 10 }}><Glyph e="🔒" /> Ton profil est privé : la classe ne voit que ton nom, ta photo et ta personnalisation.</div>}
      {hiddenForOthers || !st ? (
        <div class="card tint small center" style={{ marginTop: 14 }}><Glyph e="🔒" /> {hiddenForOthers ? 'Ce profil est privé.' : 'Pas encore de statistiques publiées.'}</div>
      ) : (
        <>
          <div class="prof-stats">
            <div class="pstat flame"><Flame streak={Math.max(1, st.streak)} size={30} animate={false} skin={flame?.colors ? flame : undefined} dim={!st.streak} /><b>{st.streak}</b><span>jour{st.streak > 1 ? 's' : ''} de flamme</span></div>
            <div class="pstat"><span class="pi"><Glyph e="🏅" /></span><b>{st.best}</b><span>record</span></div>
            <div class="pstat"><img class="coin" src="./hx-coin.png" alt="" width="26" height="26" /><b>{fmt(st.hx)}</b><span>HX ({fmt(st.earned)} gagnés)</span></div>
            <div class="pstat"><span class="pi"><Glyph e="⭐" /></span><b>{fmt(st.xp)}</b><span>XP · niveau {lvl.level}</span></div>
            <div class="pstat"><span class="pi"><Glyph e="📝" /></span><b>{fmt(st.ex)}</b><span>exercices{st.ex ? ` · ${Math.round((st.ok / st.ex) * 100)} % réussis` : ''}</span></div>
            <div class="pstat"><span class="pi"><Glyph e="🃏" /></span><b>{fmt(st.cards)}</b><span>cartes révisées</span></div>
            <div class="pstat"><span class="pi"><Icon name="clock" class="gl" /></span><b>{st.focusMin >= 60 ? `${Math.floor(st.focusMin / 60)} h ${String(st.focusMin % 60).padStart(2, '0')}` : `${st.focusMin} min`}</b><span>de concentration</span></div>
            <div class="pstat"><span class="pi"><Glyph e="📅" /></span><b>{fmt(st.days)}</b><span>jours de travail</span></div>
          </div>
          <div class="prof-week">
            <div><span class="tiny faint">Cette semaine</span><b>{fmt(wk.points)} points</b></div>
            <div class="tiny muted">{wk.ex} exercice{wk.ex > 1 ? 's' : ''} · {wk.cards} carte{wk.cards > 1 ? 's' : ''} · {wk.focus} min · {wk.days} jour{wk.days > 1 ? 's' : ''}</div>
            {rank && <span class="prof-rank">{rank.rank === 1 ? '🥇' : rank.rank === 2 ? '🥈' : rank.rank === 3 ? '🥉' : `#${rank.rank}`} <span class="tiny">sur {rank.of}</span></span>}
          </div>
          {(() => {
            const mk = monthKey(s.today);
            const mp = periodOf(m, 'month', mk).points;
            const meds = (st.seasons || []).slice(-8).reverse();
            return (mp > 0 || meds.length > 0) && (
              <div class="prof-season">
                <span class="small"><span class="faint">{seasonName(mk)} :</span> <b>{fmt(mp)} pts</b></span>
                {meds.length > 0 && <span class="prof-meds" title="Podiums des saisons passées">{meds.map((x) => <span class="prof-med">{['🥇', '🥈', '🥉'][x.r - 1]}<span class="tiny">{monthName(x.m).slice(0, 4)}{monthName(x.m).length > 4 ? '.' : ''}</span></span>)}</span>}
              </div>
            );
          })()}
          {st.top && <div class="small muted" style={{ marginTop: 10 }}>Matière la plus travaillée : <span class="sw" style={{ background: st.top.color }} /> <b>{st.top.name}</b></div>}
          <div class="section-title" style={{ marginTop: 18 }}><h3>Vitrine de succès</h3><span class="tiny faint">{owned.size} / {BADGES.length} badges</span></div>
          {show.length ? (
            <div class={`showcase ${slots >= 99 ? 'all' : ''}`}>
              {show.map((b) => <div class="sc-badge" title={b.desc}><span>{b.icon}</span><b>{b.name}</b></div>)}
              {slots < 99 && Array.from({ length: Math.max(0, Math.min(slots, owned.size ? slots : 3) - show.length) }, () => <div class="sc-badge empty"><span>·</span></div>)}
            </div>
          ) : <p class="small muted">Aucun badge pour l’instant.</p>}
        </>
      )}
      {m.me && <button class="btn primary big" style={{ width: '100%', marginTop: 16 }} onClick={() => setEdit(true)}>Personnaliser mon profil</button>}
    </Sheet>
  );
}

// ------------------------------------------------------------ pseudo et photo
/** Recadre une image au centre en carré et la réduit (JPEG léger, quelques Ko). */
async function squareJpeg(file, size = 160) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Image illisible')); i.src = url; });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (!side) throw new Error('Image illisible');
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, size, size);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    let q = 0.85;
    let out = c.toDataURL('image/jpeg', q);
    while (out.length > 40_000 && q > 0.4) { q -= 0.15; out = c.toDataURL('image/jpeg', q); }
    return out;
  } finally { URL.revokeObjectURL(url); }
}

/** Choisir son pseudo et sa photo de profil (visibles par la classe). */
export function IdentityEditor() {
  const s = useStore();
  const st = s.kv.settings;
  const u = s.user;
  const [pseudo, setPseudo] = useState(st.displayName || u?.name || '');
  const [busy, setBusy] = useState(false);
  const file = useRef(null);
  useEffect(() => { setPseudo(st.displayName || u?.name || ''); }, [st.displayName, u?.googleName]);
  const republish = () => setTimeout(publishNow, 50);
  const clean = (t) => t.replace(/\s+/g, ' ').trim().slice(0, PSEUDO_MAX);
  const [err, setErr] = useState('');
  const [checking, setChecking] = useState(false);
  const savePseudo = async () => {
    const v = clean(pseudo);
    const next = v && v !== u?.googleName ? v : '';
    if (!v) setPseudo(u?.googleName || '');
    if (next === (st.displayName || '')) { setErr(''); return; }
    setChecking(true);
    const r = await claimMyPseudo(next).catch(() => ({ ok: false }));
    setChecking(false);
    if (r.taken) { setErr(`« ${next} » est déjà pris par un autre élève : choisis-en un autre.`); return; }
    if (!r.ok) { setErr('Pseudo non enregistré, réessaie.'); return; }
    setErr('');
    republish();
    toast({ icon: '✏️', title: next ? `Tu t’appelles maintenant « ${next} »` : 'Nom Google rétabli' });
  };
  const pickPhoto = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setBusy(true);
    try {
      updateSettings({ avatar: await squareJpeg(f) });
      republish();
      toast({ icon: '📸', title: 'Photo de profil changée' });
    } catch (err) { toast({ icon: '⚠️', title: 'Photo impossible', text: err.message }); }
    setBusy(false);
  };
  const setAvatar = (v) => { updateSettings({ avatar: v }); republish(); };
  const me = memberData('me', s);
  const custom = st.avatar && st.avatar !== 'none';
  return (
    <div class="id-edit">
      <button class="id-photo" onClick={() => file.current?.click()} disabled={busy} aria-label="Changer ma photo de profil">
        <FramedAvatar m={me} size={76} />
        <span class="id-cam"><Icon name="camera" size={15} /></span>
      </button>
      <input ref={file} type="file" accept="image/*" hidden onChange={pickPhoto} />
      <div class="grow" style={{ minWidth: 0 }}>
        <label class="field" style={{ margin: 0 }}>
          <span>Pseudo <span class="tiny faint">({clean(pseudo).length}/{PSEUDO_MAX})</span></span>
          <input value={pseudo} maxLength={PSEUDO_MAX + 10} placeholder={u?.googleName || 'Ton pseudo'} aria-label="Pseudo"
            aria-invalid={err ? 'true' : undefined} onInput={(e) => { setPseudo(e.target.value); if (err) setErr(''); }} onBlur={savePseudo} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </label>
        {checking && <p class="tiny faint" style={{ margin: '4px 0 0' }}>Vérification du pseudo…</p>}
        {err && <p class="tiny pseudo-err" role="alert">{err}</p>}
        <div class="row wrap id-actions">
          <button class="btn outline small" onClick={() => file.current?.click()} disabled={busy}><Icon name="image" size={14} /> {busy ? 'Photo…' : 'Changer la photo'}</button>
          {custom && u?.googlePhoto && <button class="btn ghost small" onClick={() => setAvatar('')}>Photo Google</button>}
          {me.photo && <button class="btn ghost small" onClick={() => setAvatar('none')}>Retirer la photo</button>}
          {st.avatar === 'none' && u?.googlePhoto && <button class="btn ghost small" onClick={() => setAvatar('')}>Remettre ma photo Google</button>}
          {st.displayName && u?.googleName && <button class="btn ghost small" onClick={async () => { await claimMyPseudo(''); setErr(''); republish(); }}>Reprendre « {u.googleName} »</button>}
        </div>
      </div>
      <p class="tiny faint id-note">Visibles par ta classe : discussion, classement, jeux. Ton compte Google ne change pas.</p>
    </div>
  );
}

export function ProfileEditor({ onClose }) {
  const s = useStore();
  const prof = s.kv.settings.profile || {};
  const [bio, setBio] = useState(prof.bio || '');
  const [pick, setPick] = useState(prof.showcase || []);
  const slots = item('showcase', s.kv.settings.cosmetics?.showcase)?.slots || 3;
  const save = (patch) => { updateSettings({ profile: { ...(getState().kv.settings.profile || {}), ...patch } }); setTimeout(publishNow, 50); };
  const toggle = (id) => {
    const next = pick.includes(id) ? pick.filter((x) => x !== id) : [...pick, id].slice(-Math.min(slots, 40));
    setPick(next); save({ showcase: next });
  };
  const cats = CATEGORIES.filter((c) => c.profile);
  return (
    <Sheet onClose={onClose}>
      <h2>Personnaliser mon profil</h2>
      <IdentityEditor />
      <label class="field"><span>Bio <span class="tiny faint">({bio.length}/160)</span></span>
        <textarea rows={2} maxLength={160} value={bio} placeholder="Ex. : MPSI 2 · vise Centrale · fan d’optique" onInput={(e) => setBio(e.target.value)} onBlur={() => save({ bio: bio.trim() })} />
      </label>
      <div class="section-title" style={{ marginTop: 16 }}><h3>Badges exposés</h3><span class="tiny faint">{slots >= 99 ? 'tous' : `${Math.min(pick.length, slots)} / ${slots}`}</span></div>
      {slots >= 99 ? <p class="small muted">Ta vitrine expose tous tes badges.</p> : (
        <div class="badge-pick">
          {BADGES.map((b) => {
            const has = s.badges.includes(b.id);
            return <button class={`bp ${pick.includes(b.id) ? 'on' : ''}`} disabled={!has} onClick={() => toggle(b.id)} title={b.desc}><span><Glyph e={has ? b.icon : '🔒'} /></span><b>{b.name}</b></button>;
          })}
        </div>
      )}
      {cats.map((c) => {
        const mine = ITEMS.filter((i) => i.cat === c.id && s.hx.owned.has(i.id));
        const cur = item(c.id, s.kv.settings.cosmetics?.[c.id])?.id;
        return (
          <div>
            <div class="section-title" style={{ marginTop: 16 }}><h3>{c.name}</h3><a class="link small" href="#/shop?cat=profile" onClick={onClose}>Boutique</a></div>
            <div class="row wrap" style={{ gap: 6 }}>
              {mine.map((i) => <button class={`chip-btn ${cur === i.id ? 'on' : ''}`} onClick={() => { equipItem(i.id); setTimeout(publishNow, 50); }}>{cur === i.id ? '✓ ' : ''}{i.name}</button>)}
            </div>
          </div>
        );
      })}
      <div class="set-row" style={{ marginTop: 18 }}>
        <span class="small"><b>Profil privé</b><br /><span class="tiny faint">La classe ne voit plus tes statistiques et tu n’apparais plus dans le classement.</span></span>
        <button class={`switch ${prof.hidden ? 'on' : ''}`} onClick={() => save({ hidden: !prof.hidden })} aria-label="Profil privé" />
      </div>
      <button class="btn primary big" style={{ width: '100%', marginTop: 16 }} onClick={() => { save({ bio: bio.trim() }); onClose(); }}>Terminé</button>
    </Sheet>
  );
}
