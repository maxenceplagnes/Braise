import { useEffect, useRef, useState } from 'preact/hooks';
import { openPdf, renderPage } from '../lib/pdf.js';
import { useStore } from '../lib/store.js';
import { Icon, Glyph } from '../components/Icon.jsx';

function Page({ pdf, num, width }) {
  const el = useRef(null);
  useEffect(() => {
    let done = false;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting || done) return;
      done = true;
      const c = await renderPage(pdf, num, width).catch(() => null);
      if (c && el.current) el.current.replaceChildren(c);
    }, { rootMargin: '600px' });
    io.observe(el.current);
    return () => io.disconnect();
  }, [pdf, width]);
  return <div class="reader-page" ref={el} style={{ width, height: width * 1.414 }} />;
}

export function Reader({ docId }) {
  const doc = useStore((s) => s.docs.find((d) => d.id === docId));
  const [pdf, setPdf] = useState(null);
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  const [err, setErr] = useState('');
  useEffect(() => { openPdf(docId).then(setPdf, (e) => setErr(e.message || 'PDF illisible')); }, [docId]);
  useEffect(() => { setWidth(Math.min(820, box.current.clientWidth)); }, []);
  return (
    <div ref={box}>
      <div class="row" style={{ marginBottom: 14 }}>
        <button class="btn ghost small" style={{ marginLeft: -10 }} onClick={() => history.back()}><Icon name="back" size={18} /> Retour</button>
        <div class="grow small muted" style={{ textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc?.name}</div>
      </div>
      {err && (
        <div class="card center" style={{ padding: 28 }}>
          <div style={{ fontSize: 34 }}><Glyph e="📄" /></div>
          <h3 style={{ margin: '8px 0 4px' }}>{doc ? 'PDF absent de cet appareil' : 'Document introuvable'}</h3>
          <p class="small muted">{doc ? 'Ce document a été importé sur un autre appareil. Importe le PDF ici pour le lire.' : 'Il a peut-être été supprimé.'}</p>
          <a class="btn outline" href="#/library" style={{ marginTop: 8 }}>Bibliothèque</a>
        </div>
      )}
      {pdf && width > 0 && Array.from({ length: pdf.numPages }, (_, i) => <Page pdf={pdf} num={i + 1} width={width} />)}
    </div>
  );
}
