/**
 * Einstiegspunkt: Speicher öffnen, Einstellungen anwenden, Inhalte laden,
 * Service Worker registrieren (Offline + Updates), Router starten.
 */
import { initStore, store, subscribe } from './state/store.js';
import { loadCourse } from './content/course.js';
import { route, startRouter, render } from './router.js';
import { progress } from './app.js';
import { h, icon } from './ui/dom.js';
import { play } from './ui/sound.js';
import { homeView } from './views/home.js';
import { pathView, chapterView } from './views/path.js';
import { lessonView } from './views/lesson.js';
import { practiceView, chapterTasksView, competenceView, taskView, roundView, reviewView } from './views/practice.js';
import { bossView } from './views/boss.js';
import { overviewView } from './views/overview.js';
import { settingsView } from './views/settings.js';

/** Darstellungseinstellungen anwenden */
export function applySettings() {
  const S = store.settings;
  const root = document.documentElement;
  const dark = S.theme === 'dunkel' || (S.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dunkel' : 'hell';
  root.style.setProperty('--fs', String(S.fontScale || 1));
  root.classList.toggle('anim-off', !S.animations);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#17202a' : '#1e3a5f');
}

/** Kopfzeile: Serie, Tages-XP, Level */
function renderTopbar() {
  const el = document.getElementById('topbar-stats');
  if (!el || !store.ready) return;
  const st = progress().stats;
  el.replaceChildren(
    h('span', { class: 'stat flame', title: 'Tage in Folge' }, icon('flame', 18), String(st.streak)),
    h('span', { class: 'stat', title: 'Tagesziel' }, icon('star', 18), st.today.goalType === 'xp' ? `${st.today.xp}/${st.today.goal}` : `${Math.round(st.today.min)}/${st.today.goal} min`, h('span', { class: 'lbl' }, st.today.goalType === 'xp' ? ' XP' : '')),
    h('span', { class: 'stat', title: st.rank }, `Lv ${st.level}`));
}

/** XP-Anzeige und Level-Aufstieg nach neuen Ereignissen */
let lastXp = null, lastLevel = null;
function onProgressChange() {
  const st = progress().stats;
  if (lastXp !== null && st.xp > lastXp) {
    const pop = h('div', { class: 'xp-pop' }, `+${st.xp - lastXp} XP`);
    document.body.appendChild(pop);
    setTimeout(() => pop.remove(), 1700);
  }
  if (lastLevel !== null && st.level > lastLevel) {
    play('level');
    const b = h('div', { class: 'banner' }, icon('trophy'), h('span', { class: 'msg' }, `Level ${st.level} erreicht – ${st.rank}!`),
      h('button', { class: 'icon-btn', 'aria-label': 'Schließen', onclick: () => b.remove() }, icon('close')));
    document.getElementById('banner-root').appendChild(b);
    setTimeout(() => b.remove(), 6000);
  }
  lastXp = st.xp; lastLevel = st.level;
  renderTopbar();
}

/* ---------- Service Worker: Offline-Betrieb und Update-Hinweis ---------- */
function setupServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const showUpdate = (worker) => {
      const root = document.getElementById('banner-root');
      if (root.querySelector('.banner.update')) return;
      const b = h('div', { class: 'banner update' }, icon('refresh'),
        h('span', { class: 'msg' }, 'Eine neue Version ist verfügbar. Dein Fortschritt bleibt erhalten.'),
        h('button', { class: 'btn primary small', onclick: () => worker.postMessage({ type: 'SKIP_WAITING' }) }, 'Jetzt aktualisieren'),
        h('button', { class: 'icon-btn', 'aria-label': 'Später', onclick: () => b.remove() }, icon('close')));
      root.appendChild(b);
    };
    if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(w);
      });
    });
    // regelmäßig nach Updates schauen (z. B. wenn die App lange offen ist)
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  }).catch((e) => console.warn('Service Worker nicht registriert:', e));
  // Neu laden nur bei einem Update (es gab schon einen Service Worker). Beim allerersten
  // Besuch übernimmt der Service Worker die Seite ebenfalls – dann ist kein Neuladen nötig.
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !hadController) return;
    reloading = true;
    location.reload();
  });
}

async function boot() {
  try {
    await initStore();
  } catch (e) {
    document.getElementById('view').textContent = 'Speicher konnte nicht geöffnet werden: ' + e.message;
    return;
  }
  applySettings();
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applySettings);
  try {
    await loadCourse();
  } catch (e) {
    document.getElementById('view').replaceChildren(h('div', { class: 'card' }, h('h2', 'Inhalte konnten nicht geladen werden'), h('p', {}, String(e.message)),
      h('p', { class: 'small muted' }, 'Bist du offline und hast die App noch nie online geöffnet? Dann einmal mit Internetverbindung starten.')));
    return;
  }
  route('/start', homeView);
  route('/pfad', pathView);
  route('/kapitel/:nr', chapterView);
  route('/lektion/:id', lessonView);
  route('/ueben', practiceView);
  route('/ueben/kapitel/:nr', chapterTasksView);
  route('/ueben/kompetenz/:id', competenceView);
  route('/aufgabe/:id', taskView);
  route('/runde', roundView);
  route('/wiederholung', reviewView);
  route('/boss/:nr', bossView);
  route('/uebersicht', overviewView);
  route('/einstellungen', settingsView);
  subscribe((kind) => {
    if (kind === 'event' || kind === 'reset' || kind === 'settings') onProgressChange();
  });
  onProgressChange();
  startRouter();
  setupServiceWorker();
  // Für automatisierte Tests sichtbar machen, dass die App bereit ist
  document.documentElement.dataset.ready = '1';
}

boot();

// Fehler nicht verschlucken (hilft bei der Fehlersuche auf dem Tablet)
window.addEventListener('error', (e) => console.error('Fehler:', e.message));
export { render };
