// À l'ouverture après une mise à jour : ce qui a changé depuis la dernière visite (une fois par version, jamais à un nouveau venu).
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useStore, getState } from '../lib/store.js';
import { APP_VERSION } from '../lib/version.js';
import { newsSince } from '../data/nouveautes.js';
import { Icon } from './Icon.jsx';

const KEY = 'braise-nouveautes';
export const newsSeen = () => { try { localStorage.setItem(KEY, APP_VERSION); } catch { /* stockage plein ou bloqué */ } };
const BUSY = '.welcome-screen, .sheet, .m-evolve, .ask-bg, .tour, [role="dialog"], [role="alertdialog"]';

export function NewsPop() {
  const ready = useStore((s) => s.ready);
  const [news, setNews] = useState(null);
  const box = useRef(null);
  useEffect(() => {
    if (!ready) return;
    const seen = localStorage.getItem(KEY);
    if (seen === APP_VERSION) return;
    const list = newsSince(seen);
    const { logs, docs } = getState();
    if (!list.length || (!logs.length && !docs.length)) { newsSeen(); return; }
    // seulement sur une page principale et quand rien d'autre n'est ouvert : jamais au milieu d'un exercice
    const show = () => {
      if (localStorage.getItem(KEY) === APP_VERSION) { clearInterval(id); return; } // page « Quoi de neuf » ouverte entre-temps
      if (!document.documentElement.classList.contains('tab-root') || document.body.classList.contains('session-mode') || document.querySelector(BUSY)) return;
      clearInterval(id); setNews(list);
    };
    const id = setInterval(show, 400); show();
    return () => clearInterval(id);
  }, [ready]);
  const close = () => { newsSeen(); setNews(null); };
  // « layout » : les écouteurs partent au moment même de la fermeture, pas quelques millisecondes après
  useLayoutEffect(() => {
    if (!news) return;
    box.current.focus({ preventScroll: true }); // la fenêtre, pas le bouton : pas de contour noir à l'ouverture
    const onKey = (e) => {
      if (e.key === 'Escape' || (e.key === 'Enter' && document.activeElement === box.current)) { e.preventDefault(); e.stopImmediatePropagation(); close(); } else if (e.key === 'Tab') { // le clavier reste dans la fenêtre
        const l = [...box.current.querySelectorAll('button, a')], i = l.indexOf(document.activeElement);
        e.preventDefault(); l[i < 0 ? (e.shiftKey ? l.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus();
      }
    };
    window.addEventListener('keydown', onKey, true);
    // l'événement du changement de page qui vient de l'ouvrir peut arriver après elle : seule une autre page la ferme
    const at = location.hash, leave = () => location.hash !== at && close();
    window.addEventListener('hashchange', leave);
    return () => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('hashchange', leave); };
  }, [news]);
  if (!news) return null;
  return (
    <div class="ask-bg" onClick={(e) => e.target === e.currentTarget && close()}>
      <div class="ask news-pop" role="dialog" aria-modal="true" aria-labelledby="news-t" tabIndex={-1} ref={box}>
        <header>
          <div><div class="eyebrow">Mise à jour · v{APP_VERSION}</div><h2 id="news-t">Ce qui a changé</h2></div>
          <button class="btn icon ghost news-x" aria-label="Fermer" onClick={close}><Icon name="close" size={20} /></button>
        </header>
        <div class="news-list" tabIndex={-1}>
          {news.flatMap((n) => n.items).slice(0, 8).map(([ic, t, text]) => (
            <div><span class="tile-ic"><Icon name={ic} size={20} /></span><span><b class="small">{t}</b><span class="small muted news-d">{text}</span></span></div>
          ))}
        </div>
        <button class="btn primary ask-ok" onClick={close}>OK</button>
        <a class="news-all" href="#/nouveautes">Voir toutes les mises à jour</a>
      </div>
    </div>
  );
}
