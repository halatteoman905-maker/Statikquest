/**
 * Einfaches Textformat für Inhalte (Lektionen, Aufgaben):
 *   $…$       Formel im Text (KaTeX)        $$…$$   abgesetzte Formel
 *   **fett**  *kursiv*   Leerzeile = neuer Absatz
 *   - Punkt   Aufzählung        1. Punkt  nummerierte Liste
 *   | a | b | Tabelle (erste Zeile = Kopf)
 * Der Text wird zuerst maskiert; nur KaTeX-Ausgabe wird als HTML eingesetzt.
 */
import { esc } from './dom.js';

function katexHtml(tex, display) {
  const k = globalThis.katex;
  if (!k) return `<code>${esc(tex)}</code>`;
  try {
    return k.renderToString(tex, { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html' });
  } catch {
    return `<code>${esc(tex)}</code>`;
  }
}

function inline(s) {
  return s
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>');
}

/** Rich-Text → HTML-String */
export function richToHtml(src) {
  if (src === null || src === undefined) return '';
  const math = [];
  // Formeln herauslösen und durch Platzhalter ersetzen
  let t = String(src).replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (m, d, i) => {
    math.push(d !== undefined ? katexHtml(d.trim(), true) : katexHtml(i, false));
    return `\u0000${math.length - 1}\u0000`;
  });
  t = esc(t);
  // Blöcke (Leerzeile) → innerhalb eines Blocks Läufe gleicher Art: Text, Aufzählung, Nummernliste, Tabelle
  const kind = (l) => (/^\s*[-•]\s+/.test(l) ? 'ul' : /^\s*\d+\.\s+/.test(l) ? 'ol' : /^\s*\|.*\|\s*$/.test(l) ? 'table' : 'p');
  const renderRun = (k, lines) => {
    if (k === 'ul') return '<ul>' + lines.map((l) => `<li>${inline(l.replace(/^\s*[-•]\s+/, ''))}</li>`).join('') + '</ul>';
    if (k === 'ol') return '<ol>' + lines.map((l) => `<li>${inline(l.replace(/^\s*\d+\.\s+/, ''))}</li>`).join('') + '</ol>';
    if (k === 'table') {
      const rows = lines.filter((l) => !/^\s*\|[\s:|-]+\|\s*$/.test(l))
        .map((l) => l.trim().slice(1, -1).split('|').map((c) => inline(c.trim())));
      const [head, ...body] = rows;
      return '<table><thead><tr>' + head.map((c) => `<th>${c}</th>`).join('') + '</tr></thead><tbody>' +
        body.map((r) => '<tr>' + r.map((c) => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
    }
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  };
  const out = t.split(/\n\s*\n/).map((b) => {
    const lines = b.split('\n').filter((l) => l.trim() !== '');
    let html = '', run = [], rk = null;
    for (const l of lines) {
      const k = kind(l);
      if (k !== rk && run.length) { html += renderRun(rk, run); run = []; }
      rk = k; run.push(l);
    }
    if (run.length) html += renderRun(rk, run);
    return html;
  }).join('');
  return out.replace(/\u0000(\d+)\u0000/g, (m, i) => math[Number(i)]);
}

/**
 * Einzeiliger Rich-Text ohne Absatz-Umbruch (für kurze Hinweise, z. B. am Eingabefeld):
 * $…$-Formeln, **fett**, *kursiv*; Text wird maskiert.
 */
export function richInlineHtml(src) {
  if (src === null || src === undefined || src === '') return '';
  const math = [];
  let t = String(src).replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (m, d, i) => {
    math.push(katexHtml(d !== undefined ? d.trim() : i, false));
    return `\u0000${math.length - 1}\u0000`;
  });
  t = inline(esc(t)).replace(/\n/g, '<br>');
  return t.replace(/\u0000(\d+)\u0000/g, (m, i) => math[Number(i)]);
}

/** Nur eine Formel (für Feldbeschriftungen) */
export function texHtml(tex) { return katexHtml(tex, false); }

/** Element mit Rich-Text erzeugen */
export function rich(src, tag = 'div', cls = 'rich') {
  const el = document.createElement(tag);
  el.className = cls;
  el.innerHTML = richToHtml(src);
  return el;
}
