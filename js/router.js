/**
 * Hash-Router: #/start, #/pfad, #/kapitel/1, #/lektion/L1.2, #/aufgabe/<id>, …
 * Ansichten registrieren Aufräum-Funktionen (z. B. Tastatur-Listener) über onCleanup().
 */
const routes = [];
let cleanups = [];

export function route(pattern, render) {
  // "/kapitel/:nr" → RegExp mit benannten Gruppen
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (m, k) => { keys.push(k); return '([^/]+)'; }) + '$');
  routes.push({ re, keys, render, pattern });
}

export function onCleanup(fn) { cleanups.push(fn); }

function runCleanups() {
  const list = cleanups; cleanups = [];
  for (const fn of list) { try { fn(); } catch (e) { console.error(e); } }
}

/** Aktueller Pfad ohne Abfrageteil (#/runde?3 → /runde) */
export function currentPath() {
  return ((location.hash || '#/start').slice(1) || '/start').split('?')[0];
}

export function go(path) {
  if (currentPath() === path) render();
  else location.hash = '#' + path;
}

let renderToken = 0;
export async function render() {
  const path = currentPath();
  const view = document.getElementById('view');
  runCleanups();
  const token = ++renderToken;
  for (const r of routes) {
    const m = path.match(r.re);
    if (!m) continue;
    const params = {};
    r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
    try {
      const el = await r.render(params);
      if (token !== renderToken) return; // inzwischen weiter navigiert
      view.replaceChildren(el);
    } catch (err) {
      console.error(err);
      const p = document.createElement('div');
      p.className = 'card';
      p.textContent = 'Diese Seite konnte nicht angezeigt werden: ' + err.message;
      view.replaceChildren(p);
    }
    // Navigation hervorheben
    const top = path.split('/')[1];
    const navKey = { kapitel: 'pfad', lektion: 'pfad', boss: 'pfad', aufgabe: 'ueben', wiederholung: 'ueben' }[top] || top;
    document.querySelectorAll('.mainnav a').forEach((a) => a.classList.toggle('active', a.dataset.nav === navKey));
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
    return;
  }
  location.hash = '#/start';
}

export function startRouter() {
  window.addEventListener('hashchange', render);
  render();
}
