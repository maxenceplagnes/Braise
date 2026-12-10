// Documents A4 imprimables : article de colle d'anglais (+ fiche), programme de
// colle (démonstrations), sujet d'épreuve chronométrée (+ corrigé).
import { MathText } from './MathText.jsx';
import { printNode, partImages, PrintImgs } from '../lib/print.jsx';
import { getState } from '../lib/store.js';

const today = () => new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const Foot = () => <p class="pr-foot">Imprimé depuis Epsilon · {today()}</p>;

/** Texte de colle de français : une page, lignes numérotées de 5 en 5 (mêmes numéros qu'à l'écran). */
export function printFrText(text, lines) {
  return printNode(
    <div class="pr-doc pr-fr">
      <p class="pr-kicker">Colle de français · préparation 30 min</p>
      <h1>{text.title}</h1>
      <p class="pr-sub">{text.fr ? text.author || '' : 'Texte d’entraînement Epsilon'}</p>
      <div class="pr-frlines">
        {lines.map((l) => <div class={`pr-frl ${l.first && l.p ? 'para' : ''}`}><span class="pr-frn">{l.n % 5 === 0 ? l.n : ''}</span>{l.text}</div>)}
      </div>
      <Foot />
    </div>,
    text.title,
  );
}

export function printArticle(article, { fiche = null, title } = {}) {
  return printNode(
    <div class="pr-doc pr-article">
      <p class="pr-kicker">{[article.source, article.date && new Date(article.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(' · ')}</p>
      <h1>{article.title}</h1>
      {article.authors?.length > 0 && <p class="pr-sub">By {article.authors.join(', ')}</p>}
      <div class="pr-text">
        {article.paragraphs.map((p, i) => (p.startsWith('## ') ? <h3>{p.slice(3)}</h3> : <p><span class="pr-pn">{i + 1}</span>{p}</p>))}
        {article.excerpt && <p class="pr-cut">[…]</p>}
      </div>
      {article.licence && <p class="pr-lic">© {article.authors?.join(', ') || article.source}. {article.source}, licence {article.licence}{article.excerpt ? ', extrait non modifié' : ''}.{article.url ? ` ${article.url}` : ''}</p>}
      {fiche && <div class="pr-break">{fiche}</div>}
      <Foot />
    </div>,
    title || article.title,
  );
}

export function printProgramme(prog, label) {
  return printNode(
    <div class="pr-doc">
      <p class="pr-kicker">{label}</p>
      <h1>{prog.title}</h1>
      {prog.notions?.length > 0 && <p class="pr-sub">{prog.notions.join(' · ')}</p>}
      <h2>Démonstrations à connaître ({prog.demos.length})</h2>
      <ol class="pr-demos">
        {prog.demos.map((d) => (
          <li>
            <MathText text={d.title} class="pr-demo-t" />
            {d.statement && d.statement !== d.title && <MathText text={d.statement} class="pr-demo-s" />}
          </li>
        ))}
      </ol>
      <Foot />
    </div>,
    prog.title,
  );
}

/** Sujet d'épreuve : énoncés (et corrigés à la fin, sur une nouvelle page). */
export function printExam(exs, { dur, subject, withCorr = false }) {
  const s = getState();
  return printNode(async () => {
    const parts = [];
    for (const ex of exs) {
      parts.push({ ex, ch: s.library.chapterMap.get(ex.chapterKey), st: await partImages(ex.statement), co: withCorr && ex.correction ? await partImages(ex.correction) : [] });
    }
    return (
      <div class="pr-doc">
        <div class="pr-exam-head">
          <div><p class="pr-kicker">Épreuve chronométrée · {subject}</p><h1>Durée : {dur} min</h1></div>
          <div class="pr-name">Nom : ………………………………<br />Date : {today()}</div>
        </div>
        <p class="pr-sub">Calculatrice interdite sauf mention contraire. La qualité de la rédaction et la rigueur des raisonnements entreront pour une part importante dans l’appréciation des copies.</p>
        {parts.map(({ ex, ch, st }, i) => (
          <section class="pr-ex">
            <h2>Exercice {i + 1}{ch?.title ? <span class="pr-ch"> · {ch.title}</span> : null}</h2>
            {st.length ? <PrintImgs imgs={st} /> : <p class="pr-sub">(énoncé indisponible sur cet appareil)</p>}
          </section>
        ))}
        {withCorr && parts.some((p) => p.co.length) && (
          <div class="pr-break">
            <h1>Corrigé</h1>
            {parts.map(({ co }, i) => co.length > 0 && <section class="pr-ex"><h2>Exercice {i + 1}</h2><PrintImgs imgs={co} /></section>)}
          </div>
        )}
        <Foot />
      </div>
    );
  }, `Épreuve ${subject} · ${dur} min`);
}
