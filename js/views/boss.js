/**
 * Kapiteltest („Boss-Level“): gemischte Aufgaben des Kapitels, je eine Abgabe,
 * keine Tipps. Bestanden ab 80 % → nächstes Kapitel wird freigeschaltet.
 * Die Musterlösungen gibt es in der Auswertung.
 */
import { h, icon } from '../ui/dom.js';
import { getChapter, getTask } from '../content/course.js';
import { progress, pickBossTasks } from '../app.js';
import { renderTask, solutionView } from '../tasks/engine.js';
import { addEvent } from '../state/store.js';
import { play } from '../ui/sound.js';
import { page, backLink, lockedNote, progressBar } from './common.js';
import { GAME } from '../config.js';

const session = { nr: null, ids: [], i: 0, results: [], started: false };

export function bossView({ nr }) {
  const ch = getChapter(nr);
  const p = progress();
  const cs = p.chapters.get(ch.nr);
  if (!cs.unlocked) return page(backLink(`#/kapitel/${ch.nr}`), h('h1', `Kapiteltest ${ch.nr}`), lockedNote(ch.nr));
  if (!ch.available) return page(backLink(`#/kapitel/${ch.nr}`), h('p', 'Für dieses Kapitel gibt es noch keinen Test.'));

  if (session.nr !== ch.nr || !session.started) {
    return page(
      backLink(`#/kapitel/${ch.nr}`, `Kapitel ${ch.nr}`),
      h('h1', `Kapiteltest ${ch.nr}: ${ch.titel}`),
      h('div', { class: 'card' },
        h('ul', {},
          h('li', `${GAME.bossTaskCount} gemischte Aufgaben aus allen Teilkompetenzen des Kapitels (Skript-, eigene und Generator-Aufgaben).`),
          h('li', 'Pro Aufgabe genau eine Abgabe, keine Tipps. Der Skizzenblock ist erlaubt.'),
          h('li', `Bestanden ab ${Math.round(GAME.bossPassRatio * 100)} % – dann wird das nächste Kapitel freigeschaltet.`),
          h('li', 'Die Musterlösungen siehst du in der Auswertung.')),
        cs.bossBest ? h('p', { class: 'small muted' }, `Bisher bestes Ergebnis: ${Math.round(cs.bossBest * 100)} %${cs.bossPassed ? ' (bestanden)' : ''}`) : null,
        h('button', { class: 'btn primary', onclick: () => {
          Object.assign(session, { nr: ch.nr, ids: pickBossTasks(ch.nr), i: 0, results: [], started: true });
          location.hash = `#/boss/${ch.nr}?0`;
        } }, icon('trophy'), 'Test starten')));
  }

  if (session.i >= session.ids.length) return summary(ch);

  const id = session.ids[session.i];
  const t = getTask(id);
  if (!t) { session.i++; return bossView({ nr }); }
  const r = renderTask(t, {
    mode: 'boss',
    onComplete: (res) => { session.results[session.i] = res; },
    onNext: () => { session.i++; location.hash = `#/boss/${ch.nr}?${session.i}`; },
    nextLabel: session.i + 1 < session.ids.length ? 'Nächste Aufgabe' : 'Zur Auswertung',
  });
  return page(
    h('div', { class: 'row between' }, h('strong', `Kapiteltest ${ch.nr}`), h('span', { class: 'badge' }, `Aufgabe ${session.i + 1} / ${session.ids.length}`)),
    progressBar(session.i / session.ids.length, false, 'Fortschritt im Test'),
    r.el,
    h('button', { class: 'btn ghost small', onclick: () => { if (confirm('Test abbrechen? Das Ergebnis wird nicht gewertet.')) { session.started = false; location.hash = `#/kapitel/${ch.nr}`; } } }, 'Test abbrechen'));
}

let logged = null;
function summary(ch) {
  const res = session.ids.map((id, i) => session.results[i] || { correct: false, fraction: 0, task: getTask(id) });
  const score = res.reduce((s, r) => s + (r.correct ? 1 : Math.max(0, r.fraction || 0) * 0.5), 0) / res.length;
  const passed = score >= GAME.bossPassRatio - 1e-9;
  const key = session.ids.join('|');
  if (logged !== key) {
    logged = key;
    addEvent({ type: 'boss', chapter: ch.nr, score, passed, n: res.length });
    if (passed) play('level');
  }
  const again = () => { session.started = false; location.hash = `#/boss/${ch.nr}`; };
  return page(
    h('h1', `Auswertung Kapiteltest ${ch.nr}`),
    h('div', { class: ['card', passed ? 'accent' : ''] },
      h('h2', `${Math.round(score * 100)} % – ${passed ? 'bestanden!' : 'noch nicht bestanden'}`),
      h('p', {}, passed
        ? (ch.nr < 8 ? `Kapitel ${ch.nr + 1} ist jetzt freigeschaltet. Dein Brückenfeld ${ch.nr} hat seinen Bogen.` : 'Alle Kapitel geschafft!')
        : `Zum Bestehen sind ${Math.round(GAME.bossPassRatio * 100)} % nötig. Schau dir die Lösungen an, übe die markierten Kompetenzen und versuche es erneut.`),
      h('p', { class: 'small muted' }, 'Wertung: richtig = 1 Punkt; teilweise richtig (z. B. 1 von 2 Werten) = halbe Teilpunkte.'),
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: `#/kapitel/${ch.nr}` }, 'Zum Kapitel'), h('button', { class: 'btn', onclick: again }, 'Neuer Versuch'))),
    ...res.map((r, i) => h('details', { class: 'card' },
      h('summary', {}, h('strong', `${i + 1}. ${r.task?.titel || ''}`), ' – ', r.correct ? '✓ richtig' : r.fraction ? `teilweise (${Math.round(r.fraction * 100)} %)` : '✗ falsch'),
      r.task ? solutionView(r.task) : null)),
  );
}
