/**
 * Kleine DOM-Hilfen ohne Framework.
 * h('div', {class: 'card', onclick: fn}, 'Text', kindElement)
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function applyAttrs(el, attrs) {
  if (!attrs) return;
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.setAttribute('class', Array.isArray(v) ? v.filter(Boolean).join(' ') : v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'html') el.innerHTML = v; // nur für eigene, bereits maskierte Inhalte (KaTeX)
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

/** HTML-Element erzeugen */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs instanceof Node || typeof attrs === 'string' || Array.isArray(attrs)) {
    children.unshift(attrs);
    attrs = null;
  }
  applyAttrs(el, attrs);
  append(el, children);
  return el;
}

/** SVG-Element erzeugen */
export function s(tag, attrs, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  if (attrs instanceof Node || typeof attrs === 'string' || Array.isArray(attrs)) {
    children.unshift(attrs);
    attrs = null;
  }
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else el.setAttribute(k, String(v));
    }
  }
  append(el, children);
  return el;
}

/** Symbol aus icons/sprite.svg */
export function icon(name, size = 20) {
  return s('svg', { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true' },
    s('use', { href: `icons/sprite.svg#${name}` }));
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

/** Text für HTML maskieren */
export function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Kurzmeldung unten einblenden */
export function toast(msg, ms = 2600) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  root.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

/** Einfacher modaler Dialog. buttons: [{label, value, primary}] → Promise<value> */
export function dialog(title, body, buttons = [{ label: 'OK', value: true, primary: true }]) {
  return new Promise((resolve) => {
    const root = document.getElementById('overlay-root');
    const close = (v) => { back.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') close(null); };
    const back = h('div', { class: 'dialog-back', onclick: (e) => { if (e.target === back) close(null); } },
      h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        h('h2', title),
        typeof body === 'string' ? h('p', body) : body,
        h('div', { class: 'row end', style: { marginTop: '14px' } },
          buttons.map((b) => h('button', { class: ['btn', b.primary && 'primary'], onclick: () => close(b.value) }, b.label)))));
    document.addEventListener('keydown', onKey);
    root.appendChild(back);
    const first = back.querySelector('.btn.primary') || back.querySelector('.btn');
    first?.focus();
  });
}

/** Zufällige ID (Ereignisse, Geräte) */
export function uid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

/** Array mischen (Fisher-Yates) mit optionalem Zufallsgenerator */
export function shuffle(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
