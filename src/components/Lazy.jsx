// Écrans chargés à la demande : le démarrage n'embarque que l'accueil et l'essentiel. Une fois
// l'appli affichée, les autres écrans sont préchargés en arrière-plan (navigation instantanée,
// et tout reste disponible hors ligne grâce au service worker).
import { h } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Skeleton } from './Skeleton.jsx';
import { loadMath } from './MathText.jsx';

const all = [], tabs = [];

/** Composant qui charge `name` depuis `loader()` au premier affichage. */
export function lazyScreen(loader, name, tab = false) {
  let Comp = null, promise = null, failed = null;
  const load = () => {
    if (!promise) {
      promise = Promise.all([loader(), loadMath()]).then(([m]) => { Comp = m[name]; }, (e) => { failed = e; promise = null; throw e; });
    }
    return promise;
  };
  all.push(load); if (tab) tabs.push(load);
  function Lazy(props) {
    const [, setTick] = useState(0);
    const shown = !!Comp; // état au moment de l'affichage : l'écran peut arriver juste avant l'effet, il faut alors réafficher
    useEffect(() => {
      if (shown) return;
      let live = true;
      load().then(() => live && setTick((t) => t + 1), () => live && setTick((t) => t + 1));
      return () => { live = false; };
    }, []);
    if (Comp) return h(Comp, props);
    if (failed) {
      // nouvelle version mise en ligne entre-temps, ou réseau coupé : le filet (Guard) propose de recharger
      const e = failed; failed = null;
      throw new Error(`Écran indisponible (${e?.message || 'chargement impossible'}). Recharge l’appli.`);
    }
    return <Skeleton />;
  }
  Lazy.displayName = `Lazy(${name})`;
  return Lazy;
}

/** Précharge tous les écrans, un par un, quand le navigateur n'a rien d'autre à faire. */
export function preloadScreens() {
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
  let i = 0;
  loadMath();
  const next = () => { if (i >= all.length) return; const f = all[i++]; f().catch(() => {}).finally(() => idle(next)); };
  tabs.forEach((f) => f().catch(() => {})); // les onglets du bas d'abord : on peut y glisser tout de suite
  setTimeout(() => idle(next), 2500);
}
