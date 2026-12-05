// Texte avec formules : $…$ (en ligne) et $$…$$ (centré), rendues par KaTeX.
import katex from 'katex';
import 'katex/dist/katex.min.css';

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function mathToHtml(text = '') {
  let html = '';
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    html += esc(text.slice(last, m.index)).replace(/\n/g, '<br>');
    const display = m[1] != null;
    try {
      html += katex.renderToString(display ? m[1] : m[2], { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html' });
    } catch {
      html += esc(m[0]);
    }
    last = re.lastIndex;
  }
  html += esc(text.slice(last)).replace(/\n/g, '<br>');
  return html;
}

export function MathText({ text, class: cls = '' }) {
  return <div class={`math-text ${cls}`} dangerouslySetInnerHTML={{ __html: mathToHtml(text) }} />;
}
