import { askDelete } from '../lib/ask.js';
import { mascotName } from '../components/Mascot.jsx';
import { SyncFiles } from '../components/SyncFiles.jsx';
import { useEffect, useRef, useState } from 'preact/hooks';
import { SignOutSheet } from '../components/AccountGuard.jsx';
import { useStore, updateSettings, TEXT_SIZES, exerciseSubjects, subjectGoal, setSubjectGoal, syncNow, exportBackup, importBackup, resetAll, toast, removeSubject, runAiCards, aiCardsOf, hasCourse, getState } from '../lib/store.js';
import { syncAvailable } from '../lib/sync.js';
import { GoogleButton } from './Account.jsx';
import { openProfile, IdentityEditor } from '../components/Profile.jsx';
import { Sheet } from '../components/Toasts.jsx';
import { Tiles } from '../components/Columns.jsx';
import { Icon, Glyph, Lab, Back } from '../components/Icon.jsx';
import { InstallPrompt } from '../components/Install.jsx';
import { APP_VERSION } from '../lib/version.js';
import { startTour } from '../components/Tour.jsx';
import { GeminiKeyForm } from '../components/Gemini.jsx';
import { VoiceSettings } from '../components/VoiceHelp.jsx';
import { getGeminiKey } from '../lib/gemini.js';
import { reminderSupport, askPermission } from '../lib/reminder.js';
import { safeImg } from '../lib/safe.js';
import { SubjIco } from '../components/Subject.jsx';
import { navReplace } from '../lib/nav.js';
import { feel, canVibrate } from '../lib/feel.js';
import { plural } from '../lib/recap.js';

// Réglages : une page d'accueil (catégories) et une sous-page par catégorie (#/settings?p=…).
const PAGES = [
  { id: 'compte', icon: '👤', title: 'Compte et classe', sub: 'Connexion Google, synchronisation, profil' },
  { id: 'affichage', icon: '🎨', title: 'Affichage', sub: 'Thème, taille du texte, mode sobre, mascotte' },
  { id: 'son', icon: '🔊', title: 'Son et voix', sub: 'Petits sons, vibrations, lecture à voix haute' },
  { id: 'revisions', icon: '📚', title: 'Révisions et colles', sub: 'Objectifs du jour, nouvelles cartes, carnet d’erreurs, colles' },
  { id: 'rappels', icon: '🔔', title: 'Rappel quotidien', sub: 'Notification pour ne pas oublier de travailler' },
  { id: 'ia', icon: '✨', title: 'Gemini (IA)', sub: 'Clé gratuite : corrigés, découpage, voix' },
  { id: 'appli', icon: '📲', title: 'Installer l’appli', sub: 'Écran d’accueil, autres appareils' },
  { id: 'donnees', icon: '🗂️', title: 'Matières et données', sub: 'Matières, sauvegarde, tout effacer' },
];
const ALIASES = { voix: 'son', gemini: 'ia', theme: 'affichage', profil: 'compte' };

export function Settings({ query }) {
  const s = useStore();
  const st = s.kv.settings;
  const file = useRef(null);
  const [, force] = useState(0);
  const [idEdit, setIdEdit] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const wantId = query?.get('profil') === '1';
  const raw = query?.get('p') || (wantId ? 'compte' : '');
  const page = PAGES.find((x) => x.id === (ALIASES[raw] || raw));
  useEffect(() => { if (wantId && s.user) setIdEdit(true); }, [wantId, !!s.user]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [page?.id]);
  const closeId = () => { document.activeElement?.blur?.(); setIdEdit(false); if (wantId) navReplace('#/settings?p=compte'); };
  const syncLabel = { idle: 'Prêt', syncing: 'Synchronisation…', ok: 'À jour', error: 'Erreur', loading: 'Chargement…', signedout: 'Non connecté' }[s.sync.status];

  if (!page) {
    return (
      <div>
        <div class="page-head">
          <div>
            <Back href="#/" mobile>Aujourd’hui</Back>
            <div class="eyebrow">Réglages</div>
            <h1>Ton espace</h1>
          </div>
        </div>
        <Tiles class="set-menu" min={350}>
          {PAGES.map((x) => (
            <a class="card click row set-menu-item" href={`#/settings?p=${x.id}`} data-page={x.id}>
              <span class="ti-ic"><Glyph e={x.icon} /></span>
              <div class="grow" style={{ minWidth: 0 }}><b>{x.title}</b><div class="small muted">{x.id === 'compte' && s.user ? `${s.user.name} · ${syncLabel}` : x.sub}</div></div>
              <Icon name="back" size={18} style={{ transform: 'rotate(180deg)' }} />
            </a>
          ))}
        </Tiles>
        <Tiles class="set-menu" min={350} style={{ marginTop: 18 }}>
      <a class="card click row pn-link" style={{ gap: 12 }} href="#/pronote"><span class="ti-ic"><Glyph e="🏫" /></span><div class="grow"><b>Pronote</b> <span class="chip new">bêta</span><div class="small muted">Emploi du temps et notes, avec le QR code</div></div></a>
      <a class="card click row pn-link" style={{ gap: 12 }} href="#/ecolle"><span class="ti-ic"><Glyph e="🎤" /></span><div class="grow"><b>e-colle</b> <span class="chip new">bêta</span><div class="small muted">Tes notes de colles, avec les commentaires et ton rang</div></div></a>
      <button class="card click row tour-invite" style={{ gap: 12, width: '100%', textAlign: 'left', font: 'inherit', color: 'inherit' }} onClick={startTour}><span class="ti-ic"><Glyph e="🧭" /></span><div class="grow"><b>Revoir le tutoriel</b><div class="small muted">La visite guidée de toutes les fonctionnalités</div></div><Icon name="play" size={16} fill stroke={0} /></button>
      <a class="card click row fb-link" style={{ gap: 12 }} href="#/avis"><span class="ti-ic"><Glyph e="💬" /></span><div class="grow"><b>Donner mon avis · signaler un bug</b><div class="small muted">Ton message arrive directement chez le créateur d’Epsilon</div></div><Icon name="back" size={18} style={{ transform: "rotate(180deg)" }} /></a>
      <a class="card click row" style={{ gap: 12 }} href="#/shop"><img src="./hx-coin.png" width="34" height="34" alt="" /><div class="grow"><b>Boutique</b><div class="small muted">Couleurs, flammes, fonds, titres… avec tes HX</div></div><Icon name="back" size={18} style={{ transform: "rotate(180deg)" }} /></a>
        </Tiles>
        <p class="tiny faint center" style={{ marginTop: 26 }}><a href="#/nouveautes">Quoi de neuf</a><br />Epsilon · v{APP_VERSION} · fonctionne hors-ligne · aucune donnée envoyée sans connexion à ton compte</p>
      </div>
    );
  }

  return (
    <div class="set-page">
      <div class="page-head">
        <div class="grow">
          <Back href="#/settings">Réglages</Back>
          <h1>{page.title}</h1>
        </div>
      </div>

      {page.id === 'compte' && (
        <>
      <div class="card">
        {!syncAvailable ? (
          <div class="row" style={{ alignItems: 'flex-start' }}>
            <span style={{ fontSize: 'var(--fs-xl)' }}><Glyph e="☁️" /></span>
            <div class="grow small">
              <b>Tes données restent sur cet appareil.</b>
              <div class="muted">La connexion Google (pour retrouver ta progression sur téléphone et ordinateur) s’active en reliant l’appli à un projet Firebase gratuit — voir le fichier README. En attendant, tu peux exporter une sauvegarde ci-dessous.</div>
            </div>
          </div>
        ) : s.user ? (
          <>
            <div class="row">
              <button class="set-av" onClick={() => setIdEdit(true)} aria-label="Changer ma photo de profil">
                {safeImg(s.user.photo) ? <img class="avatar" src={safeImg(s.user.photo)} alt="" referrerpolicy="no-referrer" /> : <span class="avatar">{(s.user.name || '?')[0].toUpperCase()}</span>}
                <span class="id-cam"><Icon name="edit" size={11} /></span>
              </button>
              <div class="grow" style={{ minWidth: 0 }}>
                <b>{s.user.name}</b>
                <div class="small muted ellipsis">{s.user.email}</div>
              </div>
              <button class="btn small outline" onClick={() => setLeaving(true)}>Déconnexion</button>
            </div>
            <div class="row" style={{ gap: 8, marginTop: 10 }}>
              <button class="btn outline grow" onClick={() => setIdEdit(true)}><Icon name="edit" size={15} /> Pseudo et photo</button>
              <button class="btn outline grow" onClick={() => openProfile(s.user.uid)}><Glyph e="👤" /> Mon profil</button>
            </div>
            {leaving && <SignOutSheet onClose={() => setLeaving(false)} />}
            {idEdit && (
              <Sheet onClose={closeId}>
                <h2>Pseudo et photo de profil</h2>
                <IdentityEditor />
                <button class="btn primary big" style={{ width: '100%', marginTop: 14 }} onClick={closeId}>Terminé</button>
              </Sheet>
            )}
            {st.classCode && (
              <div class="set-row" style={{ marginTop: 8 }}>
                <span class="small"><span class={`pres pres-${st.showOnline !== false ? 'on' : 'off'} inline`} style={{ '--pd': '10px' }} /> <b>Montrer quand je suis en ligne</b><br /><span class="tiny faint">{st.showOnline !== false ? 'Ta classe voit une pastille verte quand tu es dans l’appli' : 'Invisible : tu apparais hors ligne pour la classe'}</span></span>
                <button class={`switch ${st.showOnline !== false ? 'on' : ''}`} role="switch" aria-checked={st.showOnline !== false} aria-label="Montrer quand je suis en ligne" onClick={() => updateSettings({ showOnline: st.showOnline === false })} />
              </div>
            )}
            <div class="set-row" style={{ marginTop: 8 }}>
              <span class="small"><Icon name="cloud" size={16} /> {syncLabel}{s.sync.at ? ` · ${new Date(s.sync.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}{s.sync.error ? ` — ${s.sync.error}` : ''}</span>
              <button class="btn small" onClick={syncNow} disabled={s.sync.status === 'syncing'}><Icon name="refresh" size={16} /> Synchroniser</button>
            </div>
            <SyncFiles />
          </>
        ) : (
          <div class="stack">
            <div class="small muted">Connecte-toi avec ton compte Google pour retrouver tes fiches et ta progression sur tous tes appareils (et accéder aux fiches de ta classe).</div>
            <GoogleButton />
          </div>
        )}
      </div>

      {syncAvailable && (
        <a class="card click row set-link" style={{ marginTop: 12 }} href={st.classCode ? '#/classe?info=1' : '#/classe'}>
          <span class="tile-ic"><Glyph e="🎒" /></span>
          <div class="grow"><b>{st.classCode ? (st.className || 'Ma classe') : 'Ma classe'}</b><div class="small muted">{st.classCode ? 'Code, invitation, partage des fiches : dans l’onglet Classe' : 'Rejoindre ou créer ta classe'}</div></div>
          <Icon name="back" size={18} style={{ transform: 'rotate(180deg)' }} />
        </a>
      )}

        </>
      )}

      {page.id === 'affichage' && (
        <>
      <div class="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
        <div class="set-row">
          <div>
            <b>Thème</b>
            <div class="small muted">« Auto » suit le réglage du téléphone</div>
          </div>
          <div class="seg">
            {[['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(([k, l]) => (
              <button class={st.theme === k ? 'on' : ''} onClick={() => updateSettings({ theme: k })}>{l}</button>
            ))}
          </div>
        </div>
        <div class="set-row set-ts">
          <div>
            <b>Taille du texte</b>
            <div class="small muted">Pour lire les fiches et les énoncés plus confortablement</div>
          </div>
          <div class="seg ts-seg" role="radiogroup" aria-label="Taille du texte">
            {TEXT_SIZES.map(([k, l, z]) => (
              <button role="radio" aria-checked={(st.textSize || 'm') === k} class={(st.textSize || 'm') === k ? 'on' : ''} onClick={() => updateSettings({ textSize: k })} title={l} aria-label={l}>
                <span style={{ fontSize: `${Math.round(15 * z)}px`, fontWeight: 800 }}>A</span><span class="ts-l">{l}</span>
              </button>
            ))}
          </div>
        </div>
        <div class="set-row">
          <div>
            <b>Mode sobre</b>
            <div class="small muted">Noir et blanc, sans animations, flammes, mascotte ni récompenses : juste l’essentiel pour travailler. Marche en clair comme en sombre.</div>
          </div>
          <button class={`switch ${st.sober ? 'on' : ''}`} role="switch" aria-checked={!!st.sober} aria-label="Mode sobre" onClick={() => updateSettings({ sober: !st.sober })} />
        </div>
        <div class="set-row">
          <div><b>Messages de {mascotName(st)}</b><div class="small muted">félicitations et remarques à la fin des exercices et des séries</div></div>
          <button class={`switch ${st.mascot !== false ? 'on' : ''}`} onClick={() => updateSettings({ mascot: st.mascot === false })} aria-label="Messages de la mascotte" />
        </div>
      </div>
        </>
      )}

      {page.id === 'son' && (
        <>
          <div class="card" style={{ paddingTop: 4, paddingBottom: 4, marginBottom: 12 }}>
            <div class="set-row">
              <div><b>Petits sons</b><div class="small muted">{st.sober ? 'Coupés en mode sobre' : 'Bonne réponse, fin de séance, badge'}</div></div>
              <button class={`switch ${st.sounds !== false && !st.sober ? 'on' : ''}`} role="switch" aria-checked={st.sounds !== false && !st.sober} aria-label="Petits sons" disabled={!!st.sober} onClick={() => { updateSettings({ sounds: st.sounds === false }); if (st.sounds === false) feel('good'); }} />
            </div>
            {canVibrate() && (
              <div class="set-row">
                <div><b>Vibrations</b><div class="small muted">{st.sober ? 'Coupées en mode sobre' : 'Légères, quand tu réponds ou changes d’onglet'}</div></div>
                <button class={`switch ${st.haptics !== false && !st.sober ? 'on' : ''}`} role="switch" aria-checked={st.haptics !== false && !st.sober} aria-label="Vibrations" disabled={!!st.sober} onClick={() => updateSettings({ haptics: st.haptics === false })} />
              </div>
            )}
          </div>
          <VoiceSettings />
        </>
      )}

      {page.id === 'revisions' && (
        <>
      <div class="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
        {(exerciseSubjects().length ? exerciseSubjects() : [{ id: null, name: 'Exercices' }]).map((subj) => (
          <div class="set-row">
            <div>
              <b>Objectif quotidien{subj.id ? ` · ${subj.short || subj.name}` : ''}</b>
              <div class="small muted">exercices proposés par jour (tu peux toujours en faire plus)</div>
            </div>
            <div class="stepper">
              <button onClick={() => (subj.id ? setSubjectGoal(subj.id, subjectGoal(subj.id) - 1) : updateSettings({ dailyGoal: Math.max(1, st.dailyGoal - 1) }))}>−</button>
              <b>{subj.id ? subjectGoal(subj.id) : st.dailyGoal}</b>
              <button onClick={() => (subj.id ? setSubjectGoal(subj.id, subjectGoal(subj.id) + 1) : updateSettings({ dailyGoal: Math.min(12, st.dailyGoal + 1) }))}>+</button>
            </div>
          </div>
        ))}
        <div class="set-row">
          <div>
            <b>Rythme des exercices</b>
            <div class="small muted">Pas trouvé : demain. Avec de l’aide : 2 jours après. Réussi : environ 2 semaines, puis 6 semaines, puis 4 mois. Facile : environ 6 semaines, puis 6 mois. Un exercice ★ attend plus longtemps qu’un ★★★★★, et un DS qui approche fait revenir ses chapitres plus tôt.</div>
          </div>
        </div>
        <div class="set-row">
          <div>
            <b>Chapitres des exercices</b>
            <div class="small muted">{st.chapterMix === 'recent' ? 'Surtout les deux derniers chapitres. Un DS qui approche ou une mauvaise note peut prendre toute la séance.' : 'Tous tes chapitres à tour de rôle. Un DS qui approche prend la moitié de la séance au plus, un chapitre à rattraper un tiers.'}</div>
          </div>
          <div class="seg">
            {[['varied', 'Variés'], ['recent', 'Récents d’abord']].map(([k, l]) => (
              <button class={(st.chapterMix === 'recent' ? 'recent' : 'varied') === k ? 'on' : ''} aria-pressed={(st.chapterMix === 'recent' ? 'recent' : 'varied') === k} onClick={() => updateSettings({ chapterMix: k })}>{l}</button>
            ))}
          </div>
        </div>
        <div class="set-row">
          <div>
            <b>Nouvelles cartes</b>
            <div class="small muted">par jour et par matière</div>
          </div>
          <div class="stepper">
            <button onClick={() => updateSettings({ newCardsPerDay: Math.max(0, (st.newCardsPerDay ?? 10) - 5) })}>−</button>
            <b>{st.newCardsPerDay ?? 10}</b>
            <button onClick={() => updateSettings({ newCardsPerDay: Math.min(60, (st.newCardsPerDay ?? 10) + 5) })}>+</button>
          </div>
        </div>
        <div class="set-row">
          <div>
            <b>Base de cours MPSI</b>
            <div class="small muted">Cartes de maths : question précise et réponse rédigée pour chaque encadré reconnu, même à trous, et les notions du programme qui manquent. Sans IA, hors ligne.</div>
          </div>
          <button class={`switch ${st.refCards !== false ? 'on' : ''}`} role="switch" aria-checked={st.refCards !== false} aria-label="Base de cours MPSI" onClick={() => updateSettings({ refCards: st.refCards === false })} />
        </div>
        <div class="set-row">
          <div>
            <b>Nouveaux exercices</b>
            <div class="small muted">dans quel ordre les découvrir</div>
          </div>
          <div class="seg">
            {[['easy', 'Facile → dur'], ['sheet', 'Ordre de la fiche']].map(([k, l]) => (
              <button class={st.newOrder === k ? 'on' : ''} onClick={() => updateSettings({ newOrder: k })}>{l}</button>
            ))}
          </div>
        </div>
        <div class="set-row">
          <div>
            <b>Carnet d’erreurs</b>
            <div class="small muted">Après un exercice raté, proposer de noter ce qui a coincé</div>
          </div>
          <button class={`switch ${st.mistakePrompt !== false ? 'on' : ''}`} role="switch" aria-checked={st.mistakePrompt !== false} aria-label="Proposer de noter mes erreurs" onClick={() => updateSettings({ mistakePrompt: st.mistakePrompt === false })} />
        </div>
      </div>
      <div class="section-title"><h2>Colles</h2></div>
      <div class="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
        <div class="set-row">
          <div>
            <b>Durée d’une colle de sciences</b>
            <div class="small muted">temps de passage au tableau visé</div>
          </div>
          <div class="stepper">
            <button onClick={() => updateSettings({ colleMin: Math.max(10, (st.colleMin || 20) - 5) })}>−</button>
            <b>{st.colleMin || 20} min</b>
            <button onClick={() => updateSettings({ colleMin: Math.min(60, (st.colleMin || 20) + 5) })}>+</button>
          </div>
        </div>
        {st.hiddenProgrammes && Object.keys(st.hiddenProgrammes).length > 0 && (
          <div class="set-row">
            <div><b>Programmes masqués</b><div class="small muted">{plural(Object.keys(st.hiddenProgrammes).length, 'programme')} de colle</div></div>
            <button class="btn small outline" onClick={() => updateSettings({ hiddenProgrammes: {} })}>Réafficher</button>
          </div>
        )}
      </div>

        </>
      )}

      {page.id === 'rappels' && <Reminder st={st} />}

      {page.id === 'ia' && (
        <>
      <div class="card stack" style={{ gap: 10 }}>
        <div class="small muted">Quand un exercice n’a pas de corrigé, le bouton <b>Corrigé par Gemini</b> ouvre l’app ou le site Gemini avec l’énoncé. Avec une clé gratuite, la correction s’affiche directement dans Epsilon.</div>
        <div class="small"><Lab t={getGeminiKey() ? '✅ Réponse dans Epsilon activée sur cet appareil.' : 'Réponse dans Epsilon : pas encore activée.'} /></div>
        <details class="help">
          <summary>{getGeminiKey() ? 'Changer la clé' : 'Activer (2 minutes, gratuit)'}</summary>
          <div style={{ marginTop: 8 }}><GeminiKeyForm onSaved={() => force((x) => x + 1)} /></div>
        </details>
        <div class="tiny faint">La clé reste sur cet appareil, elle n’est jamais synchronisée. L’énoncé est envoyé directement à Google.</div>
      </div>
      <AiCardsSettings key={getGeminiKey() ? 'k' : 'n'} />

        </>
      )}

      {page.id === 'appli' && (
        <>
      <div class="card">
        <InstallPrompt variant="row" />
        <a class="btn outline small" style={{ marginTop: 10, whiteSpace: "normal", maxWidth: "100%", textAlign: "center" }} href="#/telecharger"><Icon name="monitor" size={16} /> Installer sur un autre appareil (PC, Mac, iPhone…)</a>
        <details class="help">
          <summary>L’icône sur l’écran d’accueil n’a pas changé ?</summary>
          <ol class="small muted">
            <li>Chrome met l’icône à jour tout seul, au plus une fois par jour : ouvre Epsilon depuis l’écran d’accueil, avec internet, puis réessaie le lendemain.</li>
            <li>Pour l’avoir tout de suite : <b>exporte d’abord une sauvegarde</b> (Réglages → Matières et données, par prudence), appuie longuement sur l’icône → <i>Désinstaller</i> ou <i>Retirer</i>, puis ouvre <b>maxenceplagnes.github.io/Epsilon</b> dans Chrome → menu ⋮ → <i>Installer l’application</i>. Tes données restent dans Chrome.</li>
            <li>Sur Xiaomi : si l’icône n’apparaît pas, autorise Chrome à créer des raccourcis (Paramètres → Applications → Chrome → Autorisations → <i>Raccourcis sur l’écran d’accueil</i>).</li>
          </ol>
        </details>
      </div>

        </>
      )}

      {page.id === 'donnees' && (
        <>
      <div class="section-title"><h2>Matières</h2></div>
      <div class="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
        {s.kv.subjects.map((x) => {
          const n = s.docs.filter((d) => d.subjectId === x.id).length;
          return (
            <div class="set-row">
              <span class="row"><SubjIco subj={x} size={26} /> <b>{x.name}</b></span>
              <span class="row small muted">{n} document{n > 1 ? 's' : ''}
                {n === 0 && x.id !== 'maths' && <button class="btn icon ghost" onClick={() => removeSubject(x.id)} aria-label="Retirer"><Icon name="trash" size={16} /></button>}
              </span>
            </div>
          );
        })}
      </div>

      <div class="section-title"><h2>Données</h2></div>
      <div class="card stack">
        <div class="small muted">Tout est stocké sur cet appareil. La sauvegarde contient tes PDF et ton historique : tu peux la réimporter sur un autre appareil.</div>
        <div class="row wrap">
          <button class="btn" onClick={exportBackup}><Icon name="upload" size={18} style={{ transform: 'rotate(180deg)' }} /> Exporter</button>
          <button class="btn" onClick={() => file.current.click()}><Icon name="upload" size={18} /> Importer une sauvegarde</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => {
            try { await importBackup(e.target.files[0]); toast({ icon: '✅', title: 'Sauvegarde importée' }); }
            catch (err) { toast({ icon: '⚠️', title: 'Import impossible', text: err.message }); }
          }} />
        </div>
        <button class="btn danger ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => askDelete('Effacer toutes les données de cet appareil ? Fiches, cartes, notes et progression : ce qui n’est pas sur ton compte sera perdu.', resetAll, 'Tout effacer')}>
          <Icon name="trash" size={16} /> Tout effacer sur cet appareil
        </button>
      </div>
        </>
      )}
    </div>
  );
}

function Reminder({ st }) {
  const sup = reminderSupport();
  const r = st.reminder || { on: false, hour: 19 };
  const [perm, setPerm] = useState(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'));
  const toggle = async () => {
    if (!r.on) {
      const p = await askPermission();
      setPerm(p);
      if (p !== 'granted') { toast({ icon: '🔕', title: 'Notifications refusées', text: 'Autorise les notifications d’Epsilon dans les réglages du téléphone.' }); return; }
    }
    updateSettings({ reminder: { ...r, on: !r.on } });
  };
  const setHour = (h) => updateSettings({ reminder: { ...r, hour: (h + 24) % 24 } });
  return (
    <>
      <div class="card" style={{ paddingTop: 4, paddingBottom: 8 }}>
        <div class="set-row">
          <div>
            <b>Me rappeler de travailler</b>
            <div class="small muted">seulement si la journée ne compte pas encore</div>
          </div>
          <button class={`switch ${r.on && perm === 'granted' ? 'on' : ''}`} disabled={!sup.notifications} onClick={toggle} aria-label="Rappel quotidien" />
        </div>
        {r.on && (
          <div class="set-row">
            <div><b>À partir de</b><div class="small muted">heure du rappel</div></div>
            <div class="stepper">
              <button onClick={() => setHour((r.hour ?? 19) - 1)}>−</button>
              <b>{r.hour ?? 19} h</b>
              <button onClick={() => setHour((r.hour ?? 19) + 1)}>+</button>
            </div>
          </div>
        )}
        <details class="help">
          <summary>Comment ça marche (et ses limites)</summary>
          <ul class="small muted">
            <li>Une appli web n’a pas de serveur pour envoyer des notifications à heure fixe. Sur Android, quand Epsilon est <b>installé</b>, Chrome le réveille de temps en temps en arrière-plan (en général une à deux fois par jour, au moment qu’il choisit) : si tu n’as pas encore travaillé après l’heure choisie, tu reçois le rappel.{sup.periodic ? '' : ' Ce navigateur ne le permet pas : le rappel ne marchera que si l’appli est ouverte.'}</li>
            <li>Le rappel part aussi à l’heure pile si Epsilon est ouvert ou en arrière-plan récent.</li>
            <li>Sur Xiaomi, pour qu’il ne soit pas bloqué : Paramètres → Applications → Chrome → Économiseur de batterie → <i>Aucune restriction</i>, et autorise les notifications de Chrome.</li>
            <li>Pour un rappel à l’heure exacte à coup sûr, ajoute aussi une alarme dans l’appli Horloge.</li>
          </ul>
        </details>
        <details class="help">
          <summary>Et un widget sur l’écran d’accueil ?</summary>
          <ul class="small muted">
            <li>Les applis web installées ne peuvent pas (encore) créer de widget Android : seules les applis du Play Store le peuvent.</li>
            <li>À la place : {sup.badge ? 'une pastille sur l’icône indique ce qu’il reste à faire aujourd’hui, et ' : ''}un <b>appui long sur l’icône</b> Epsilon ouvre des raccourcis : séance du jour, cartes, colle de la semaine, boutique.</li>
          </ul>
        </details>
      </div>
    </>
  );
}

/** Cartes de cours rédigées par Gemini : interrupteur et rédaction de tous les cours. */
function AiCardsSettings() {
  const s = useStore();
  const [busy, setBusy] = useState(false);
  const docs = s.docs.filter(hasCourse);
  const done = docs.filter((d) => aiCardsOf(d.id)).length;
  const key = !!getGeminiKey();
  const on = s.kv.settings.aiCards !== false;
  const all = async () => {
    setBusy(true);
    const n = await runAiCards({ force: true, only: docs.filter((d) => !aiCardsOf(d.id)).map((d) => d.id) });
    setBusy(false);
    toast(n ? { icon: '✨', title: `Cartes rédigées pour ${n} cours` } : { icon: '⚠️', title: 'Rien de rédigé', text: getState().aiCards?.error || 'Réessaie dans un moment.' });
  };
  return (
    <div class="card stack ai-settings" style={{ gap: 10, marginTop: 12 }}>
      <div class="set-row" style={{ padding: 0 }}>
        <div class="grow">
          <b>Cartes de cours rédigées par Gemini</b>
          <div class="small muted">Pour chaque cours importé (maths, physique…), Gemini lit le PDF et écrit une question claire et la réponse de chaque encadré, formules comprises. Automatique à chaque nouveau cours.</div>
        </div>
        <button class={`switch ${on ? 'on' : ''}`} onClick={() => updateSettings({ aiCards: !on })} aria-label="Cartes rédigées par Gemini" aria-pressed={on} />
      </div>
      {docs.length > 0 && <div class="small">{done} cours sur {docs.length} {done > 1 ? 'ont leurs' : 'a ses'} cartes rédigées.{s.aiCards?.busy ? ' Rédaction en cours…' : ''}</div>}
      {key && docs.length > done && (
        <button class="btn small primary" disabled={busy || !!s.aiCards?.busy} onClick={all}>{busy || s.aiCards?.busy ? 'Rédaction en cours…' : `Rédiger les cartes de ${docs.length - done} cours`}</button>
      )}
      {!key && <div class="small muted">Il faut une clé Gemini (ci-dessus). Sans clé, Epsilon reprend les cartes rédigées par un camarade de ta classe qui a le même cours.</div>}
      <div class="tiny faint">Le PDF du cours est envoyé à Google avec ta clé (quota gratuit : environ une minute par cours). Les cartes sont gardées dans ton compte et partagées avec ta classe ; tes révisions sont conservées.</div>
    </div>
  );
}
