import { useEffect, useRef, useState } from 'preact/hooks';
import { openPdf, renderPage } from '../lib/pdf.js';
import { useStore } from '../lib/store.js';
import { Icon } from '../components/Icon.jsx';

function Page({ pdf, num, width }) {
  const el = useRef(null);
  useEffect(() => {
    let done = false;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting || done) return;
      done = true;
      const c = await renderPage(pdf, num, width);
      el.current.replaceChildren(c);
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
  useEffect(() => { openPdf(docId).then(setPdf); }, [docId]);
  useEffect(() => { setWidth(Math.min(820, box.current.clientWidth)); }, []);
  return (
    <div ref={box}>
      <div class="row" style={{ marginBottom: 14 }}>
        <button class="btn ghost small" style={{ marginLeft: -10 }} onClick={() => history.back()}><Icon name="back" size={18} /> Retour</button>
        <div class="grow small muted" style={{ textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc?.name}</div>
      </div>
      {pdf && width > 0 && Array.from({ length: pdf.numPages }, (_, i) => <Page pdf={pdf} num={i + 1} width={width} />)}
    </div>
  );
}
