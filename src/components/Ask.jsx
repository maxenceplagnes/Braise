// Fenêtre de confirmation (lib/ask.js) : au-dessus de tout, Échap ou à côté = non.
import { useEffect, useRef, useState } from 'preact/hooks';
import { watchAsk, answer } from '../lib/ask.js';

export function AskHost() {
  const [q, setQ] = useState(null);
  const box = useRef(null);
  useEffect(() => watchAsk(setQ), []);
  useEffect(() => {
    if (!q) return;
    const before = document.activeElement;
    box.current.querySelector(q.danger ? '.ask-no' : '.ask-yes').focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); answer(false); } else if (e.key === 'Tab') { // le clavier reste dans la fenêtre
        const [a, b] = box.current.querySelectorAll('button');
        e.preventDefault(); (document.activeElement === a ? b : a).focus();
      }
    };
    const leave = () => answer(false);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('hashchange', leave);
    return () => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('hashchange', leave); if (before?.isConnected) before.focus?.({ preventScroll: true }); };
  }, [q]);
  if (!q) return null;
  return (
    <div class="ask-bg" onClick={(e) => e.target === e.currentTarget && answer(false)}>
      <div class="ask" role="alertdialog" aria-modal="true" aria-labelledby="ask-t" aria-describedby={q.body ? 'ask-b' : undefined} ref={box}>
        <h2 id="ask-t">{q.title}</h2>
        {q.body && <p id="ask-b">{q.body}</p>}
        <div class="ask-row">
          <button class="btn outline ask-no" onClick={() => answer(false)}>{q.no}</button>
          <button class={`btn ask-yes ${q.danger ? 'ask-danger' : 'primary'}`} onClick={() => answer(true)}>{q.yes}</button>
        </div>
      </div>
    </div>
  );
}
