// Chat de la classe : messages en temps réel, réponses, réactions, mentions @prénom,
// formules $…$, liens, fiches partagées, message épinglé, modération par les admins.
import { askDelete } from '../lib/ask.js';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, loadClassroom, addClassDoc, updateSettings, toast, classErrorText } from '../lib/store.js';
import { syncAvailable } from '../lib/sync.js';
import { allMessages, markRead, loadOlder, sendMessage, editMessage, deleteMessage, react, pinMessage, vote, closePoll, REACTIONS, firstName, mentionsMe } from '../lib/chat.js';
import { mathToHtml } from '../components/MathText.jsx';
import { Icon, Glyph, Lab } from '../components/Icon.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { GoogleButton, Avatar, JoinClassPanel } from './Account.jsx';
import { FramedAvatar, Name, openProfile } from '../components/Profile.jsx';
import { Skeleton } from '../components/Skeleton.jsx';

const KIND = { td: 'TD', cours: 'Cours', correction: 'Corrigé', hints: 'Indications' };
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hue = (t) => [...String(t || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

/** Texte d'un message en HTML : formules (KaTeX), liens cliquables, @mentions. */
function chatHtml(text, names) {
  const keep = [];
  const hold = (html) => `\u0001${keep.push(html) - 1}\u0001`;
  let t = String(text || '').replace(/\bhttps?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]]/g, (u) => hold(`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.length > 60 ? `${u.slice(0, 57)}…` : u)}</a>`));
  if (names.length) {
    const re = new RegExp(`@(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\d])`, 'giu');
    t = t.replace(re, (m) => hold(`<span class="mention">${esc(m)}</span>`));
  }
  t = t.replace(/\*\*([^*\n]+)\*\*/g, (_, b) => hold(`<b>${esc(b)}</b>`));
  return mathToHtml(t).replace(/\u0001(\d+)\u0001/g, (_, i) => keep[+i]);
}

const dayLabel = (ts) => {
  const d = new Date(ts), now = new Date();
  const k = (x) => x.toDateString();
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (k(d) === k(now)) return 'Aujourd’hui';
  if (k(d) === k(y)) return 'Hier';
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
};
const hhmm = (ts) => new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export function ClassGate() {
  const s = useStore();
  if (!syncAvailable) return <p class="muted">La classe n’est pas disponible sur cette version.</p>;
  // pas encore de classe : la rejoindre (code ou QR code) ou la créer
  if (!s.kv.settings.classCode) return <JoinClassPanel />;
  if (!s.user) return (
    <div class="stack chat-empty">
      <div style={{ fontSize: 46 }}><Glyph e="🎒" /></div>
      <h1>{s.kv.settings.className || 'Ta classe'}</h1>
      <p class="muted">Connecte-toi pour entrer dans ta classe : discussion, classement de la semaine, fiches partagées et profils de tes camarades.</p>
      <GoogleButton />
    </div>
  );
  return null;
}

export function ChatRoom({ c }) {
  const s = useStore();
  const me = s.user.uid;
  const cls = s.classroom || {};
  const isAdmin = !!cls.me?.admin;
  const msgs = useMemo(() => allMessages(c), [c.live, c.older]);
  const byId = useMemo(() => new Map(msgs.map((m) => [m.id, m])), [msgs]);
  const [tipSeen, setTipSeen] = useState(() => !!localStorage.getItem('braise-chat-tip'));
  const members = cls.members?.filter((m) => !(cls.banned || []).includes(m.uid)) || [];
  const names = useMemo(() => [...new Set(members.map((m) => firstName(m.name)).filter(Boolean))], [cls.members]);
  const [sel, setSel] = useState(null);
  const [reply, setReply] = useState(null);
  const [editing, setEditing] = useState(null);
  const [poll, setPoll] = useState(false);
  const [attach, setAttach] = useState(false);
  const [flash, setFlash] = useState(null);
  const [below, setBelow] = useState(0);
  const box = useRef(null);
  const atBottom = useRef(true);
  const boxH = useRef(0);
  const firstUnread = useRef(undefined);
  const lastCount = useRef(0);
  const prevHeight = useRef(null);

  useEffect(() => { loadClassroom(); }, []);
  // repère « nouveaux messages » : fixé à l'ouverture
  if (firstUnread.current === undefined && c.ready) {
    // pas de repère pour un nouveau venu (tout est nouveau) ni quand il y a trop de messages en retard
    const unread = msgs.filter((m) => m.at > c.lastRead && m.by !== me);
    firstUnread.current = c.lastRead && unread.length && unread.length <= 40 ? unread[0].id : null;
  }

  // défilement : en bas à l'ouverture et quand on y est déjà ; position gardée quand on charge l'historique
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (prevHeight.current != null) { el.scrollTop += el.scrollHeight - prevHeight.current; prevHeight.current = null; lastCount.current = msgs.length; return; }
    const grew = msgs.length > lastCount.current;
    const mine = grew && msgs[msgs.length - 1]?.by === me;
    if (lastCount.current === 0 && msgs.length) {
      const target = firstUnread.current && el.querySelector(`[data-id="${firstUnread.current}"]`);
      if (target) { el.scrollTop = target.offsetTop - 80; atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; } else el.scrollTop = el.scrollHeight;
    } else if (grew && (atBottom.current || mine)) el.scrollTop = el.scrollHeight;
    else if (grew) setBelow((n) => n + (msgs.length - lastCount.current));
    lastCount.current = msgs.length;
  }, [msgs.length, c.ready]);

  // le cadre change de taille (clavier, message épinglé, écran tourné) : si on était en bas, on y reste
  useEffect(() => {
    const el = box.current;
    if (!el || !window.ResizeObserver) return undefined;
    const ro = new ResizeObserver(() => { boxH.current = el.clientHeight; if (atBottom.current) el.scrollTop = el.scrollHeight; });
    ro.observe(el); return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (atBottom.current && document.visibilityState === 'visible') markRead();
  }, [c.live]);
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'visible' && atBottom.current) markRead(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { document.removeEventListener('visibilitychange', onVis); markRead(); };
  }, []);

  const onScroll = () => {
    const el = box.current;
    if (boxH.current && el.clientHeight !== boxH.current) return; // le cadre change de taille : ce n'est pas l'élève qui défile
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (atBottom.current) { setBelow(0); markRead(); }
    if (el.scrollTop < 60 && c.hasMore && !c.loadingOlder && msgs.length >= 20) older();
  };
  const older = () => { prevHeight.current = box.current?.scrollHeight ?? null; loadOlder().then(() => { if (prevHeight.current != null && !c.loadingOlder) { /* rien de plus */ } }); };
  const toBottom = () => { const el = box.current; el.scrollTop = el.scrollHeight; setBelow(0); };
  const jump = (id) => {
    const el = box.current?.querySelector(`[data-id="${id}"]`);
    if (!el) { toast({ icon: '🔎', title: 'Message trop ancien', text: 'Remonte dans la conversation pour le retrouver.' }); return; }
    box.current.scrollTop = el.offsetTop - 120;
    setFlash(id); setTimeout(() => setFlash(null), 1600);
  };

  const pinned = cls.pinned;
  return (
    <div class="chat">
      {pinned && (
        <button class="chat-pin" onClick={() => jump(pinned.id)}>
          <span><Glyph e="📌" /></span>
          <span class="grow" style={{ minWidth: 0 }}><b class="tiny">Épinglé · {pinned.name}</b><span class="small chat-pin-t">{pinned.text}</span></span>
          {isAdmin && <span class="chat-pin-x" role="button" aria-label="Désépingler" onClick={(e) => { e.stopPropagation(); pinMessage(null); }}><Icon name="close" size={15} /></span>}
        </button>
      )}
      <div class="chat-scroll" ref={box} onScroll={onScroll}>
        {!c.ready && <Skeleton kind="chat" />}
        {c.error && (c.error === 'quota' || c.error === 'lent'
          ? <div class="card tint small class-down" style={{ margin: '12px 0' }}><Glyph e="⏳" /> {classErrorText(c.error)}{msgs.length > 0 && ' En attendant, voici les derniers messages enregistrés sur ton appareil.'}</div>
          : <div class="card tint small" style={{ margin: '20px 0' }}>Chat indisponible pour le moment ({c.error}). Si ça dure, demande au créateur de l’appli de mettre à jour les règles Firebase.</div>)}
        {c.ready && !c.error && c.hasMore && msgs.length >= 20 && <div class="center"><button class="btn ghost small" onClick={older} disabled={c.loadingOlder}>{c.loadingOlder ? 'Chargement…' : 'Messages plus anciens'}</button></div>}
        {c.ready && !c.error && !msgs.length && (
          <div class="chat-hello">
            <div style={{ fontSize: 40 }}>👋</div>
            <b>Lance la conversation !</b>
            <p class="small muted">Pose une question sur un exercice, partage une fiche avec le trombone, écris une formule entre $ (ex. $\int_0^1 x\,dx$) ou mentionne quelqu’un avec @.</p>
          </div>
        )}
        {c.ready && !c.error && msgs.length > 0 && !tipSeen && (
          <div class="chat-tip">
            <span><Glyph e="💡" /> Touche un message (ou garde le doigt dessus) pour répondre, réagir, le <b>modifier</b> ou le <b>supprimer</b>.</span>
            <button class="btn ghost small icon" aria-label="J’ai compris" onClick={() => { localStorage.setItem('braise-chat-tip', '1'); setTipSeen(true); }}><Icon name="close" size={15} /></button>
          </div>
        )}
        {msgs.map((m, i) => {
          const prev = msgs[i - 1];
          const newDay = !prev || new Date(prev.at).toDateString() !== new Date(m.at).toDateString();
          const grouped = !newDay && prev && prev.by === m.by && m.at - prev.at < 5 * 60000 && !prev.deleted;
          return (
            <>
              {newDay && <div class="chat-day"><span>{dayLabel(m.at)}</span></div>}
              {firstUnread.current === m.id && <div class="chat-new"><span>Nouveaux messages</span></div>}
              <Message m={m} mine={m.by === me} grouped={grouped} names={names} isAdmin={isAdmin} selected={sel === m.id} flash={flash === m.id}
                quoted={m.replyTo ? byId.get(m.replyTo.id) : null}
                onSelect={() => setSel(sel === m.id ? null : m.id)}
                onReply={() => { setReply(m); setEditing(null); setSel(null); }}
                onEdit={() => { setEditing(m); setReply(null); setSel(null); }}
                onJump={jump} pinnedId={pinned?.id} />
            </>
          );
        })}
      </div>
      {below > 0 && <button class="chat-below" onClick={toBottom}>↓ {below} nouveau{below > 1 ? 'x' : ''} message{below > 1 ? 's' : ''}</button>}
      <Composer reply={reply} editing={editing} members={members} onCancel={() => { setReply(null); setEditing(null); }} onAttach={() => setAttach(true)} onPoll={() => setPoll(true)} onSent={() => { setReply(null); setEditing(null); atBottom.current = true; }} />
      {poll && <PollSheet onClose={() => setPoll(false)} onSend={async (p) => { const ok = await sendMessage({ text: p.q, poll: { options: p.options, multi: p.multi } }); if (ok) { setPoll(false); atBottom.current = true; } }} />}
      {attach && <AttachSheet onClose={() => setAttach(false)} onPick={async (doc) => { setAttach(false); const ok = await sendMessage({ text: '', doc, replyTo: reply }); if (ok) { setReply(null); atBottom.current = true; } }} />}
    </div>
  );
}

export function NotifyToggle() {
  const s = useStore();
  const on = s.kv.settings.chatNotify !== false;
  const toggle = async () => {
    if (!on) {
      updateSettings({ chatNotify: true });
      if ('Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch { /* refusé */ } }
      toast({ icon: '🔔', title: 'Notifications du chat activées' });
    } else { updateSettings({ chatNotify: false }); toast({ icon: '🔕', title: 'Notifications du chat coupées', text: 'Le compteur de messages non lus reste affiché.' }); }
  };
  return <button class="btn ghost small chat-bell" onClick={toggle} title={on ? 'Couper les notifications' : 'Activer les notifications'} aria-pressed={on}><Glyph e={on ? '🔔' : '🔕'} /></button>;
}

/** Appui long (téléphone) : ouvre les actions du message, sans attendre le relâchement. */
function useLongPress(fn, ms = 450) {
  const t = useRef(null);
  const fired = useRef(false);
  const clear = () => { clearTimeout(t.current); t.current = null; };
  return {
    onTouchStart: () => { fired.current = false; clear(); t.current = setTimeout(() => { fired.current = true; navigator.vibrate?.(15); fn(); }, ms); },
    onTouchMove: clear, onTouchEnd: clear, onTouchCancel: clear,
    onContextMenu: (e) => { e.preventDefault(); if (!fired.current) fn(); fired.current = false; },
    wasLong: () => { const f = fired.current; fired.current = false; return f; },
  };
}

function Message({ m, mine, grouped, names, isAdmin, selected, flash, quoted, onSelect, onReply, onEdit, onJump, pinnedId }) {
  const s = useStore();
  const me = s.user.uid;
  const html = useMemo(() => (m.deleted ? '' : chatHtml(m.text, names)), [m.text, m.deleted, names.join('|')]);
  const reacts = Object.entries(m.reactions || {}).filter(([, u]) => u?.length);
  const ment = !mine && mentionsMe(m);
  const member = s.classroom?.members?.find((x) => x.uid === m.by);
  const who = { uid: m.by, name: member?.name || m.name, photo: member?.photo ?? m.photo, profile: member?.profile };
  const lp = useLongPress(() => { if (!selected) onSelect(); });
  const { wasLong, ...lpHandlers } = lp;
  // citation à jour : si le message cité a été modifié ou supprimé depuis
  const quoteText = m.replyTo ? (quoted?.deleted ? null : quoted ? (quoted.text || (quoted.doc ? `📎 ${quoted.doc.name}` : '')) : m.replyTo.text) : '';
  const copy = async () => { try { await navigator.clipboard.writeText(m.text || ''); toast({ icon: '📋', title: 'Copié' }); } catch { /* refusé */ } onSelect(); };
  return (
    <div class={`msg ${mine ? 'mine' : ''} ${grouped ? 'grouped' : ''} ${ment ? 'ment' : ''} ${flash ? 'flash' : ''} ${m.pending ? 'pending' : ''}`} data-id={m.id}>
      {!mine && <div class="msg-av">{!grouped && <FramedAvatar m={who} size={32} onClick={() => openProfile(m.by)} />}</div>}
      <div class="msg-col">
        {!mine && !grouped && <button class="msg-name" style={nameStyleFor(who) || { color: `hsl(${hue(m.by)} 50% 42%)` }} onClick={() => openProfile(m.by)}><Name m={who} /></button>}
        <div class="msg-line">
        <div class={`msg-bubble ${m.deleted ? 'deleted' : ''}`} onClick={m.deleted ? undefined : () => { if (!wasLong()) onSelect(); }} {...(m.deleted ? {} : lpHandlers)}
          role={m.deleted ? undefined : 'button'} tabIndex={m.deleted ? undefined : 0} onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onSelect()}>
          {m.deleted ? (
            <span class="msg-del"><Glyph e="🗑️" /> <i>{m.deletedBy && m.deletedBy !== m.by ? 'Message supprimé par un admin' : mine ? 'Tu as supprimé ce message' : 'Message supprimé'}</i><span class="msg-meta inline">{hhmm(m.at)}</span></span>
          ) : (
            <>
              {m.replyTo && <span class={`msg-quote ${quoted?.deleted ? 'gone' : ''}`} onClick={(e) => { e.stopPropagation(); onJump(m.replyTo.id); }}><b>{m.replyTo.name}</b><span>{quoteText == null ? 'Message supprimé' : quoteText}</span></span>}
              {m.doc && <DocCard d={m.doc} />}
              {m.poll ? <PollCard m={m} isAdmin={isAdmin} html={html} /> : m.text && <div class="msg-text math-text" dangerouslySetInnerHTML={{ __html: html }} />}
              <span class="msg-meta">{pinnedId === m.id && <><Glyph e="📌" /> </>}{m.editedAt ? <span class="msg-edited" title={`Modifié à ${hhmm(m.editedAt)}`}>(modifié) · </span> : ''}{m.pending ? 'envoi…' : hhmm(m.at)}</span>
            </>
          )}
        </div>
        {!m.deleted && <button class="msg-more" onClick={onSelect} aria-label="Actions du message" title="Répondre, réagir, modifier, supprimer…">⋯</button>}
        </div>
        {reacts.length > 0 && (
          <div class="msg-reacts">
            {reacts.map(([e, u]) => <button class={`react ${u.includes(me) ? 'on' : ''}`} onClick={() => react(m, e)} title={`${u.length} réaction${u.length > 1 ? 's' : ''}`}>{e} {u.length}</button>)}
          </div>
        )}
        {selected && (
          <div class="msg-actions" ref={(el) => el && requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))}>
            <div class="msg-emojis">{REACTIONS.map((e) => <button onClick={() => { react(m, e); onSelect(); }} aria-label={`Réagir ${e}`}>{e}</button>)}</div>
            <div class="row wrap" style={{ gap: 6 }}>
              <button class="btn small outline" onClick={onReply}>↩︎ Répondre</button>
              {m.text && <button class="btn small ghost" onClick={copy}>Copier</button>}
              {mine && m.text && !m.poll && <button class="btn small ghost" onClick={onEdit}>Modifier</button>}
              {!mine && <button class="btn small ghost" onClick={() => { openProfile(m.by); onSelect(); }}>Profil</button>}
              {isAdmin && <button class="btn small ghost" onClick={() => { pinMessage(pinnedId === m.id ? null : m); onSelect(); }}><Lab t={pinnedId === m.id ? 'Désépingler' : '📌 Épingler'} /></button>}
              {(mine || isAdmin) && <button class="btn small ghost danger" onClick={() => { askDelete(mine ? 'Supprimer ce message ?' : `Supprimer le message de ${m.name} ?`, () => deleteMessage(m)); onSelect(); }}>Supprimer</button>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DocCard({ d }) {
  const s = useStore();
  const [busy, setBusy] = useState(false);
  const have = s.docs.some((x) => x.id === d.id);
  const add = async (e) => {
    e.stopPropagation();
    setBusy(true);
    try {
      const r = await addClassDoc({ id: d.id, name: d.name, kind: d.kind, subjectId: d.subjectId || 'maths' });
      if (r?.status === 'error') throw new Error(r.error);
      toast({ icon: '📚', title: 'Fiche ajoutée', text: d.name });
    } catch (err) { toast({ icon: '⚠️', title: 'Ajout impossible', text: /absent/.test(err.message) ? 'Le PDF n’est pas encore dans le cloud : réessaie dans un moment.' : err.message }); }
    setBusy(false);
  };
  const subj = s.kv.subjects.find((x) => x.id === d.subjectId);
  return (
    <span class="msg-doc" onClick={(e) => e.stopPropagation()}>
      <span class="msg-doc-ic"><Glyph e="📄" /></span>
      <span class="grow" style={{ minWidth: 0 }}>
        <b class="small">{d.name}</b>
        <span class="tiny faint">{[KIND[d.kind], subj?.short || subj?.name || d.subjectId, d.chapter ? `chap. ${d.chapter}` : null].filter(Boolean).join(' · ')}</span>
      </span>
      {have ? <a class="btn small outline" href={`#/read/${encodeURIComponent(d.id)}`}>Ouvrir</a>
        : <button class="btn small primary" disabled={busy} onClick={add}>{busy ? '…' : 'Ajouter'}</button>}
    </span>
  );
}

const nameStyleFor = (m) => { const c = m?.profile?.cosmetics?.namefx; return c && c !== 'name:default' ? {} : null; };

function PollCard({ m, isAdmin, html }) {
  const s = useStore();
  const me = s.user.uid;
  const [who, setWho] = useState(null);
  const opts = m.poll.options || [];
  const votes = opts.map((_, i) => m.votes?.[i] || []);
  const voters = new Set(votes.flat());
  const max = Math.max(1, ...votes.map((v) => v.length));
  const mineVoted = voters.has(me);
  const closed = !!m.closed;
  const members = s.classroom?.members || [];
  const nameOf = (uid) => (uid === me ? 'toi' : members.find((x) => x.uid === uid)?.name || 'quelqu’un');
  return (
    <div class="poll" onClick={(e) => e.stopPropagation()}>
      <div class="poll-q"><span class="poll-ic"><Icon name="poll" size={16} stroke={2.2} /></span><div class="math-text" dangerouslySetInnerHTML={{ __html: html }} /></div>
      <div class="tiny poll-sub">{closed ? 'Sondage clôturé' : m.poll.multi ? 'Plusieurs choix possibles' : 'Un seul choix'}</div>
      {opts.map((o, i) => {
        const n = votes[i].length, on = votes[i].includes(me);
        const pct = voters.size ? Math.round((n / voters.size) * 100) : 0;
        return (
          <button class={`poll-opt ${on ? 'on' : ''} ${n === max && n > 0 && (closed || mineVoted) ? 'lead' : ''}`} disabled={closed} onClick={() => vote(m, i)}>
            <i style={{ width: `${mineVoted || closed ? pct : 0}%` }} />
            <span class="poll-check">{on ? '✓' : ''}</span>
            <span class="grow">{o}</span>
            {(mineVoted || closed) && <b>{pct} %</b>}
          </button>
        );
      })}
      <div class="row between" style={{ marginTop: 6, alignItems: 'center' }}>
        <button class="link tiny poll-count" onClick={() => setWho(who ? null : 1)}>{voters.size} votant{voters.size > 1 ? 's' : ''}{voters.size ? ' · voir' : ''}</button>
        {!closed && (m.by === me || isAdmin) && <button class="btn ghost small" onClick={() => closePoll(m)}>Clôturer</button>}
      </div>
      {who && voters.size > 0 && (
        <div class="poll-who tiny">
          {opts.map((o, i) => votes[i].length ? <div><b>{o}</b> : {votes[i].map(nameOf).join(', ')}</div> : null)}
        </div>
      )}
    </div>
  );
}

function PollSheet({ onClose, onSend }) {
  const [q, setQ] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [multi, setMulti] = useState(false);
  const clean = options.map((o) => o.trim()).filter(Boolean);
  const okToSend = q.trim() && clean.length >= 2;
  return (
    <Sheet onClose={onClose}>
      <h2>Nouveau sondage</h2>
      <label class="field"><span>Question</span><input value={q} maxLength={200} placeholder="Ex. : On révise ensemble mardi soir ?" onInput={(e) => setQ(e.target.value)} /></label>
      <div class="stack" style={{ gap: 8, marginTop: 10 }}>
        {options.map((o, i) => (
          <div class="row" style={{ gap: 6 }}>
            <input class="grow poll-in" value={o} maxLength={80} placeholder={`Choix ${i + 1}`} onInput={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} />
            {options.length > 2 && <button class="btn ghost small" onClick={() => setOptions(options.filter((_, j) => j !== i))} aria-label="Retirer ce choix"><Icon name="close" size={14} /></button>}
          </div>
        ))}
        {options.length < 6 && <button class="btn outline small" onClick={() => setOptions([...options, ''])}><Icon name="plus" size={14} /> Ajouter un choix</button>}
      </div>
      <div class="set-row" style={{ marginTop: 12 }}>
        <span class="small">Plusieurs réponses possibles</span>
        <button class={`switch ${multi ? 'on' : ''}`} onClick={() => setMulti(!multi)} aria-label="Plusieurs réponses" />
      </div>
      <button class="btn primary big" style={{ width: '100%', marginTop: 14 }} disabled={!okToSend} onClick={() => onSend({ q: q.trim(), options: clean, multi })}>Publier le sondage</button>
    </Sheet>
  );
}

const coarse = () => window.matchMedia?.('(pointer: coarse)').matches;

function Composer({ reply, editing, members, onCancel, onAttach, onPoll, onSent }) {
  const [text, setText] = useState('');
  const [mention, setMention] = useState(null); // { q, start }
  const ta = useRef(null);
  useEffect(() => { if (editing) { setText(editing.text || ''); ta.current?.focus(); } }, [editing?.id]);
  useEffect(() => { if (reply) ta.current?.focus(); }, [reply?.id]);
  useLayoutEffect(() => { const el = ta.current; if (!el) return; el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 140)}px`; }, [text]);

  const detect = (val, caret) => {
    const before = val.slice(0, caret);
    const m = before.match(/(^|\s)@([\p{L}\d-]*)$/u);
    setMention(m ? { q: m[2].toLowerCase(), start: caret - m[2].length - 1 } : null);
  };
  const cands = mention ? members.filter((m) => firstName(m.name).toLowerCase().startsWith(mention.q)).slice(0, 6) : [];
  const pick = (m) => {
    const el = ta.current;
    const caret = el.selectionStart;
    const ins = `@${firstName(m.name)} `;
    const val = text.slice(0, mention.start) + ins + text.slice(caret);
    setText(val); setMention(null);
    requestAnimationFrame(() => { el.focus(); const p = mention.start + ins.length; el.setSelectionRange(p, p); });
  };
  const submit = async () => {
    const t = text.trim();
    if (!t) return;
    if (editing) { await editMessage(editing, t); setText(''); onSent(); return; }
    const ok = await sendMessage({ text: t, replyTo: reply });
    if (ok) { setText(''); setMention(null); onSent(); }
  };
  const onKey = (e) => {
    if (cands.length && (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey))) { e.preventDefault(); pick(cands[0]); return; }
    if (e.key === 'Escape') { if (mention) setMention(null); else if (reply || editing) { onCancel(); setText(editing ? '' : text); } return; }
    if (e.key === 'Enter' && !e.shiftKey && !coarse()) { e.preventDefault(); submit(); }
  };
  const focus = (on) => document.body.classList.toggle('chat-typing', on && coarse());
  useEffect(() => () => document.body.classList.remove('chat-typing'), []);
  return (
    <div class="chat-compose">
      {(reply || editing) && (
        <div class="compose-ctx">
          <span class="grow" style={{ minWidth: 0 }}>
            <b class="tiny">{editing ? 'Modifier le message' : `Répondre à ${reply.name}`}</b>
            {!editing && <span class="tiny faint compose-ctx-t">{reply.text || (reply.doc ? `📎 ${reply.doc.name}` : '')}</span>}
          </span>
          <button class="btn ghost small" onClick={() => { onCancel(); if (editing) setText(''); }} aria-label="Annuler"><Icon name="close" size={15} /></button>
        </div>
      )}
      {cands.length > 0 && (
        <div class="mention-pop">
          {cands.map((m) => <button onMouseDown={(e) => e.preventDefault()} onClick={() => pick(m)}><Avatar m={m} size={24} /> <b>{firstName(m.name)}</b> <span class="tiny faint">{m.name}</span></button>)}
        </div>
      )}
      <div class="compose-row">
        {!editing && <button class="compose-btn" onClick={onAttach} title="Partager une fiche" aria-label="Partager une fiche"><Icon name="clip" size={19} stroke={2.1} /></button>}
        {!editing && <button class="compose-btn" onClick={onPoll} title="Créer un sondage" aria-label="Créer un sondage"><Icon name="poll" size={19} stroke={2.1} /></button>}
        <textarea ref={ta} rows={1} maxLength={2000} value={text} placeholder="Écrire un message…"
          onInput={(e) => { setText(e.target.value); detect(e.target.value, e.target.selectionStart); }}
          onKeyDown={onKey} onFocus={() => focus(true)} onBlur={() => { focus(false); setTimeout(() => setMention(null), 150); }} aria-label="Message" />
        {/* mousedown sans perte du focus : sinon le clavier se ferme, la page bouge et le toucher peut rater le bouton */}
        <button class="btn primary compose-send" onMouseDown={(e) => e.preventDefault()} onClick={submit} disabled={!text.trim()} aria-label="Envoyer"><Icon name="back" size={18} style={{ transform: 'rotate(180deg)' }} /></button>
      </div>
      {text.length > 1800 && <div class="tiny faint" style={{ textAlign: 'right' }}>{text.length} / 2000</div>}
    </div>
  );
}

function AttachSheet({ onClose, onPick }) {
  const s = useStore();
  const [q, setQ] = useState('');
  const docs = s.docs.filter((d) => !q || d.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
  return (
    <Sheet onClose={onClose}>
      <h2>Partager une fiche</h2>
      <p class="small muted">Tes camarades pourront l’ajouter à leur bibliothèque d’un appui.</p>
      {s.docs.length > 6 && <input class="search" type="search" placeholder="Chercher une fiche…" value={q} onInput={(e) => setQ(e.target.value)} />}
      {!s.docs.length && <p class="small muted">Tu n’as encore importé aucune fiche.</p>}
      <div class="list" style={{ marginTop: 6 }}>
        {docs.slice(0, 80).map((d) => {
          const subj = s.kv.subjects.find((x) => x.id === d.subjectId);
          return (
            <button class="list-item as-btn" onClick={() => onPick(d)}>
              <span class="chip">{KIND[d.kind] || 'PDF'}</span>
              <span class="grow small" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
              <span class="tiny faint">{subj?.short || ''}</span>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
