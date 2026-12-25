// Texte avec formules : $…$ (en ligne) et $$…$$ (centré), rendues par KaTeX.
// KaTeX pèse lourd : il est chargé à part, juste après le premier affichage de l'appli.
import { useEffect, useState } from 'preact/hooks';

let katex = null, loading = null;
const waiting = new Set();
/** Charge le moteur de formules (une seule fois). Ne rejette jamais : sans lui, le texte reste lisible. */
export function loadMath() {
  loading ||= Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(([k]) => {
    katex = k.default; memo.clear(); waiting.forEach((f) => f());
  }).catch((e) => { loading = null; console.warn('formules', e); });
  return loading;
}
/** Réaffiche le composant quand le moteur de formules arrive. */
function useMath() {
  const [, tick] = useState(0);
  useEffect(() => { if (katex) return; const f = () => tick((n) => n + 1); waiting.add(f); loadMath(); return () => waiting.delete(f); }, []);
}

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Formules venues d'autres élèves (chat, quiz) : pas de liens ni de HTML (trust), taille et
// macros bornées (un \rule géant ou une macro qui boucle ne doit pas bloquer l'écran).
const KATEX = { throwOnError: false, strict: 'ignore', output: 'html', trust: false, maxSize: 25, maxExpand: 400 };
// Les mêmes textes sont rendus des dizaines de fois (cartes, chat, listes) : on garde les derniers.
const memo = new Map();
const MEMO_MAX = 600;
export function mathToHtml(text = '') {
  text = String(text ?? '');
  if (text.length > 60_000) text = `${text.slice(0, 60_000)}…`;
  const hit = memo.get(text);
  if (hit !== undefined) { memo.delete(text); memo.set(text, hit); return hit; }
  const out = renderMath(text);
  if (!katex) return out; // provisoire : à refaire avec les formules
  memo.set(text, out);
  if (memo.size > MEMO_MAX) memo.delete(memo.keys().next().value);
  return out;
}
function renderMath(text) {
  let html = '';
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    html += esc(text.slice(last, m.index)).replace(/\n/g, '<br>');
    const display = m[1] != null;
    if (!katex) { loadMath(); html += `<span class="math-wait">${esc(display ? m[1] : m[2])}</span>`; last = re.lastIndex; continue; }
    try {
      html += katex.renderToString(display ? m[1] : m[2], { ...KATEX, displayMode: display });
    } catch {
      html += esc(m[0]);
    }
    last = re.lastIndex;
  }
  html += esc(text.slice(last)).replace(/\n/g, '<br>');
  return html;
}

export function MathText({ text, class: cls = '' }) {
  useMath();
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
  useMath();
  return <div class={`md ${cls}`} dangerouslySetInnerHTML={{ __html: mdToHtml(text) }} />;
}
