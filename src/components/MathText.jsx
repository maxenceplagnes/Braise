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

// ------------------------------------------------------------------
// Petit Markdown (réponses de Gemini) : titres, listes, gras, italique, code,
// citations, séparateurs ; les formules $…$, $$…$$, \(…\), \[…\] passent par KaTeX.
function inlineMd(src) {
  const math = [];
  let t = src.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (m) => `\u0000${math.push(m) - 1}\u0000`);
  t = esc(t)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/__([^_]+)__/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<i>$2</i>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => mathToHtml(math[+i]));
}

export function mdToHtml(md = '') {
  const text = String(md)
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => `$$${m}$$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => `$${m.trim()}$`);
  // les blocs $$…$$ sur plusieurs lignes restent d'un seul tenant
  const lines = text.replace(/\$\$([\s\S]+?)\$\$/g, (m) => m.replace(/\n/g, ' ')).split('\n');
  let html = '', list = null, para = [];
  const flushPara = () => { if (para.length) { html += `<p>${inlineMd(para.join(' '))}</p>`; para = []; } };
  const closeList = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of lines) {
    const l = raw.trimEnd();
    let m;
    if (!l.trim()) { flushPara(); closeList(); continue; }
    if ((m = l.match(/^\s*(#{1,4})\s+(.*)$/))) { flushPara(); closeList(); const n = Math.min(4, m[1].length + 2); html += `<h${n}>${inlineMd(m[2])}</h${n}>`; continue; }
    if (/^\s*([-*_])\1{2,}\s*$/.test(l)) { flushPara(); closeList(); html += '<hr>'; continue; }
    if ((m = l.match(/^\s*[-*•]\s+(.*)$/))) { flushPara(); if (list !== 'ul') { closeList(); html += '<ul>'; list = 'ul'; } html += `<li>${inlineMd(m[1])}</li>`; continue; }
    if ((m = l.match(/^\s*(\d+)[.)]\s+(.*)$/))) { flushPara(); if (list !== 'ol') { closeList(); html += `<ol start="${m[1]}">`; list = 'ol'; } html += `<li>${inlineMd(m[2])}</li>`; continue; }
    if ((m = l.match(/^\s*>\s?(.*)$/))) { flushPara(); closeList(); html += `<blockquote>${inlineMd(m[1])}</blockquote>`; continue; }
    if (/^\s*\$\$.*\$\$\s*$/.test(l)) { flushPara(); closeList(); html += `<div class="md-display">${mathToHtml(l.trim())}</div>`; continue; }
    if (list && /^\s{2,}\S/.test(raw)) { html = html.replace(/<\/li>$/, ` ${inlineMd(l.trim())}</li>`); continue; }
    closeList();
    para.push(l.trim());
  }
  flushPara(); closeList();
  return html;
}

export function Markdown({ text, class: cls = '' }) {
  return <div class={`md ${cls}`} dangerouslySetInnerHTML={{ __html: mdToHtml(text) }} />;
}
