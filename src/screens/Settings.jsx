import { useRef, useState } from 'preact/hooks';
import { useStore, updateSettings, signIn, signOut, syncNow, exportBackup, importBackup, resetAll, toast, removeSubject } from '../lib/store.js';
import { syncAvailable } from '../lib/sync.js';
import { Icon } from '../components/Icon.jsx';
import { InstallPrompt } from '../components/Install.jsx';
import { reminderSupport, askPermission } from '../lib/reminder.js';

export function Settings() {
  const s = useStore();
  const st = s.kv.settings;
  const file = useRef(null);
  const syncLabel = { idle: 'Prêt', syncing: 'Synchronisation…', ok: 'À jour', error: 'Erreur', loading: 'Chargement…', signedout: 'Non connecté' }[s.sync.status];

  return (
    <div>
      <div class="page-head">
        <div>
          <div class="eyebrow">Réglages</div>
          <h1>Ton espace</h1>
        </div>
      </div>

      <div class="section-title" style={{ marginTop: 6 }}><h2>Compte</h2></div>
      <div class="card">
        {!syncAvailable ? (
          <div class="row" style={{ alignItems: 'flex-start' }}>
            <span style={{ fontSize: 26 }}>☁️</span>
            <div class="grow small">
              <b>Tes données restent sur cet appareil.</b>
              <div class="muted">La connexion Google (pour retrouver ta progression sur téléphone et ordinateur) s’active en reliant l’appli à un projet Firebase gratuit — voir le fichier README. En attendant, tu peux exporter une sauvegarde ci-dessous.</div>
            </div>
          </div>
        ) : s.user ? (
          <>
            <div class="row">
              {s.user.photo ? <img class="avatar" src={s.user.photo} alt="" referrerpolicy="no-referrer" /> : <span class="avatar">{(s.user.name || '?')[0]}</span>}
              <div class="grow">
                <b>{s.user.name}</b>
                <div class="small muted">{s.user.email}</div>
              </div>
              <button class="btn small outline" onClick={signOut}>Déconnexion</button>
            </div>
            <div class="set-row" style={{ marginTop: 8 }}>
              <span class="small"><Icon name="cloud" size={16} /> {syncLabel}{s.sync.at ? ` · ${new Date(s.sync.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}{s.sync.error ? ` — ${s.sync.error}` : ''}</span>
              <button class="btn small" onClick={syncNow} disabled={s.sync.status === 'syncing'}><Icon name="refresh" size={16} /> Synchroniser</button>
            </div>
          </>
        ) : (
          <div class="stack">
            <div class="small muted">Connecte-toi pour retrouver tes fiches et ta progression sur tous tes appareils.</div>
            <button class="btn google-btn big" onClick={signIn}>
              <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              Continuer avec Google
            </button>
          </div>
        )}
      </div>

      <div class="section-title"><h2>Appli sur l’écran d’accueil</h2></div>
      <div class="card">
        <InstallPrompt variant="row" />
        <details class="help">
          <summary>L’icône sur l’écran d’accueil n’a pas changé ?</summary>
          <ol class="small muted">
            <li>Chrome met l’icône à jour tout seul, au plus une fois par jour : ouvre Braise depuis l’écran d’accueil, avec internet, puis réessaie le lendemain.</li>
            <li>Pour l’avoir tout de suite : <b>exporte d’abord une sauvegarde</b> (en bas de cette page, par prudence), appuie longuement sur l’icône → <i>Désinstaller</i> ou <i>Retirer</i>, puis ouvre <b>maxenceplagnes.github.io/Braise</b> dans Chrome → menu ⋮ → <i>Installer l’application</i>. Tes données restent dans Chrome.</li>
            <li>Sur Xiaomi : si l’icône n’apparaît pas, autorise Chrome à créer des raccourcis (Paramètres → Applications → Chrome → Autorisations → <i>Raccourcis sur l’écran d’accueil</i>).</li>
          </ol>
        </details>
      </div>

      <a class="card click row" style={{ gap: 12, marginTop: 18 }} href="#/shop"><img src="./hx-coin.png" width="34" height="34" alt="" /><div class="grow"><b>Boutique</b><div class="small muted">Couleurs, flammes, fonds, titres… avec tes HX</div></div><Icon name="back" size={18} style={{ transform: "rotate(180deg)" }} /></a>
      <div class="section-title"><h2>Rythme</h2></div>
      <div class="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
        <div class="set-row">
          <div>
            <b>Objectif quotidien</b>
            <div class="small muted">exercices proposés par jour</div>
          </div>
          <div class="stepper">
            <button onClick={() => updateSettings({ dailyGoal: Math.max(1, st.dailyGoal - 1) })}>−</button>
            <b>{st.dailyGoal}</b>
            <button onClick={() => updateSettings({ dailyGoal: Math.min(12, st.dailyGoal + 1) })}>+</button>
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
            <b>Thème</b>
            <div class="small muted">« Auto » suit le réglage du téléphone</div>
          </div>
          <div class="seg">
            {[['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(([k, l]) => (
              <button class={st.theme === k ? 'on' : ''} onClick={() => updateSettings({ theme: k })}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      <Reminder st={st} />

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
            <div><b>Programmes masqués</b><div class="small muted">{Object.keys(st.hiddenProgrammes).length} programme(s) de colle</div></div>
            <button class="btn small outline" onClick={() => updateSettings({ hiddenProgrammes: {} })}>Réafficher</button>
          </div>
        )}
      </div>

      <div class="section-title"><h2>Matières</h2></div>
      <div class="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
        {s.kv.subjects.map((x) => {
          const n = s.docs.filter((d) => d.subjectId === x.id).length;
          return (
            <div class="set-row">
              <span class="row"><span style={{ width: 12, height: 12, borderRadius: '50%', background: x.color }} /> <b>{x.name}</b></span>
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
        <button class="btn danger ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => confirm('Effacer toutes les données de cet appareil ?') && resetAll()}>
          <Icon name="trash" size={16} /> Tout effacer sur cet appareil
        </button>
      </div>
      <p class="tiny faint center" style={{ marginTop: 26 }}>Braise · v0.5 · fonctionne hors-ligne · aucune donnée envoyée sans connexion à ton compte</p>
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
      if (p !== 'granted') { toast({ icon: '🔕', title: 'Notifications refusées', text: 'Autorise les notifications de Braise dans les réglages du téléphone.' }); return; }
    }
    updateSettings({ reminder: { ...r, on: !r.on } });
  };
  const setHour = (h) => updateSettings({ reminder: { ...r, hour: (h + 24) % 24 } });
  return (
    <>
      <div class="section-title"><h2>Rappel quotidien</h2></div>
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
            <li>Une appli web n’a pas de serveur pour envoyer des notifications à heure fixe. Sur Android, quand Braise est <b>installée</b>, Chrome la réveille de temps en temps en arrière-plan (en général une à deux fois par jour, au moment qu’il choisit) : si tu n’as pas encore travaillé après l’heure choisie, tu reçois le rappel.{sup.periodic ? '' : ' Ce navigateur ne le permet pas : le rappel ne marchera que si l’appli est ouverte.'}</li>
            <li>Le rappel part aussi à l’heure pile si Braise est ouverte ou en arrière-plan récent.</li>
            <li>Sur Xiaomi, pour qu’il ne soit pas bloqué : Paramètres → Applications → Chrome → Économiseur de batterie → <i>Aucune restriction</i>, et autorise les notifications de Chrome.</li>
            <li>Pour un rappel à l’heure exacte à coup sûr, ajoute aussi une alarme dans l’appli Horloge.</li>
          </ul>
        </details>
        <details class="help">
          <summary>Et un widget sur l’écran d’accueil ?</summary>
          <ul class="small muted">
            <li>Les applis web installées ne peuvent pas (encore) créer de widget Android : seules les applis du Play Store le peuvent.</li>
            <li>À la place : {sup.badge ? 'une pastille sur l’icône indique ce qu’il reste à faire aujourd’hui, et ' : ''}un <b>appui long sur l’icône</b> Braise ouvre des raccourcis : séance du jour, cartes, colle de la semaine, boutique.</li>
          </ul>
        </details>
      </div>
    </>
  );
}
