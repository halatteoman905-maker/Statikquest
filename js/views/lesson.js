/**
 * Lektion: Kernidee (mit Skizze/Visualisierung) → Merke → Beispiel → typische Fehler
 *          → 3–5 Mini-Aufgaben → Skriptverweis.
 * Die Lektion gilt als abgeschlossen, wenn alle Mini-Aufgaben bearbeitet sind
 * (gelöst oder Lösung angesehen). Beherrschung entsteht nur durch gelöste Aufgaben.
 */
import { h, icon } from '../ui/dom.js';
import { rich } from '../ui/rich.js';
import { renderSketch, sketchLegend } from '../ui/sketch.js';
import { course, getTask, isKurspaketRef, getChapter, hilfsmittelRefs } from '../content/course.js';
import { progress, rememberLocation } from '../app.js';
import { renderTask } from '../tasks/engine.js';
import { addEvent } from '../state/store.js';
import { instantiate } from '../generators/index.js';
import { page, backLink, lockedNote } from './common.js';
import { createViz } from '../viz/index.js';
import { onCleanup } from '../router.js';

function figure(spec) {
  const f = h('figure', { class: 'task-figure', style: { margin: '8px 0' } }, renderSketch(spec));
  const lg = sketchLegend(spec);
  if (lg) f.appendChild(lg);
  if (spec.unterschrift) f.appendChild(h('figcaption', { class: 'small muted', style: { padding: '4px 6px' } }, spec.unterschrift));
  return f;
}

/** Aufgaben-Referenz auflösen: ID, oder "G1@2" = Generator G1, Schwierigkeit 2 (neue Werte) */
function resolveTask(ref) {
  const m = /^(G\d+)@(\d)$/.exec(ref);
  if (m) return instantiate(m[1], undefined, Number(m[2]));
  return getTask(ref);
}

export function lessonView({ id }) {
  const l = course.lessons.get(id);
  if (!l) return page(h('p', 'Lektion nicht gefunden.'));
  const ch = getChapter(l.kapitel);
  const p = progress();
  if (!p.chapters.get(ch.nr).unlocked) return page(backLink(`#/kapitel/${ch.nr}`, `Kapitel ${ch.nr}`), h('h1', l.titel), lockedNote(ch.nr));
  rememberLocation(`#/lektion/${l.id}`, `Lektion ${l.id}: ${l.titel}`);
  const t0 = Date.now();
  const wasDone = p.lessonsDone.has(l.id);

  const steps = ['Kernidee', 'Merke', 'Beispiel', 'Typische Fehler', 'Aufgaben', 'Skript'];
  const nav = h('div', { class: 'lesson-steps', 'aria-hidden': 'true' }, steps.map((s, i) => h('span', { class: i === 0 ? 'on' : '' }, s)));

  const sec = (key, title, ...content) => h('section', { class: 'card lesson-section', id: `sec-${key}`, dataset: { step: key } }, h('h2', title), ...content);

  // Kernidee
  const kern = sec('kern', 'Kernidee',
    rich(l.kernidee.text),
    l.kernidee.skizze ? figure(l.kernidee.skizze) : null,
    l.kernidee.viz ? createViz(l.kernidee.viz.id, l.kernidee.viz.optionen || {}) : null);

  // Merke
  const merke = sec('merke', 'Merke', h('div', { class: 'callout merke' }, rich(l.merke.text)));

  // Beispiel
  const b = l.beispiel;
  const bsp = sec('bsp', `Beispiel: ${b.titel}`,
    rich(b.text),
    b.skizze ? figure(b.skizze) : null,
    h('ol', { class: 'example-steps' }, (b.schritte || []).map((s) => h('li', {}, rich(s)))),
    b.ergebnis ? h('div', { class: 'callout ok' }, rich(b.ergebnis)) : null);

  // Typische Fehler
  const fehler = sec('fehler', 'Typische Fehler',
    h('div', { class: 'stack' }, (l.fehler || []).map((f) => h('div', { class: 'callout fehler' }, rich(typeof f === 'string' ? f : `**Falsch:** ${f.falsch}\n\n**Richtig:** ${f.richtig}`)))));

  // Mini-Aufgaben
  const done = new Set();
  const total = l.aufgaben.length;
  const counter = h('span', { class: 'badge' }, `0 / ${total} bearbeitet`);
  const finishBtn = h('button', { class: 'btn primary', disabled: !wasDone, onclick: () => finishLesson() }, icon('check'), wasDone ? 'Lektion bereits abgeschlossen – zurück zum Kapitel' : 'Lektion abschließen');
  const taskBox = h('div', { class: 'stack' });
  l.aufgaben.forEach((ref, i) => {
    if (isKurspaketRef(ref)) {
      done.add(i);
      taskBox.appendChild(h('div', { class: 'callout info' }, icon('lock', 18), ' ', `Aufgabe ${i + 1} stammt aus deinem Skript (Kurspaket) und ist gesperrt. `, h('a', { href: '#/einstellungen' }, 'Kurspaket entsperren')));
      return;
    }
    const t = resolveTask(ref);
    if (!t) { done.add(i); return; }
    const r = renderTask(t, { mode: 'normal', onComplete: () => { done.add(i); update(); } });
    taskBox.appendChild(h('div', {}, h('div', { class: 'small muted', style: { margin: '0 0 4px 4px' } }, `Mini-Aufgabe ${i + 1} von ${total}`), r.el));
  });
  function update() {
    counter.textContent = `${done.size} / ${total} bearbeitet`;
    if (done.size >= total) finishBtn.disabled = false;
  }
  update();
  const aufg = sec('aufg', 'Mini-Aufgaben', h('div', { class: 'row', style: { marginBottom: '8px' } }, counter,
    h('span', { class: 'small muted' }, 'Beherrschung entsteht nur durch selbst gelöste Aufgaben (mit Tipp zählt es etwas weniger).')), taskBox);

  // Skriptverweis
  // Verweise ins Klausur-Hilfsmittel (dort stehen die Formeln – finden und anwenden üben)
  const hm = hilfsmittelRefs(l);
  const hmInfo = course.meta?.hilfsmittel;
  const hmBox = hm.length ? h('div', { class: 'callout hm' },
    h('p', {}, icon('clip', 18), ' ', h('strong', 'In der Klausur nachschlagen'),
      hmInfo ? h('span', { class: 'small muted' }, ` · ${hmInfo.titel}, ${hmInfo.stand}`) : null),
    h('ul', {}, hm.map((r) => h('li', {}, rich(`**Anhang ${r.anhang}${r.titel ? ' – ' + r.titel : ''}${r.seite ? ', S. ' + r.seite : ''}**${r.inhalt ? ': ' + r.inhalt : ''}`)))),
    h('p', { class: 'small muted' }, 'Diese Formeln musst du nicht auswendig können – aber in der Klausur schnell finden und richtig anwenden.')) : null;
  const sk = sec('skript', 'Im Skript nachlesen',
    h('p', {}, icon('book', 18), ' ', `Vorlesungsskript Baustatik 1, Abschnitt ${l.skript.abschnitt}, S. ${l.skript.seite}`),
    l.skriptHinweis ? rich(l.skriptHinweis) : null,
    hmBox,
    h('div', { class: 'row' }, finishBtn));

  async function finishLesson() {
    if (!progress().lessonsDone.has(l.id)) {
      const min = Math.min(30, (Date.now() - t0) / 60000);
      await addEvent({ type: 'study', min, ctx: l.id });
      await addEvent({ type: 'lesson', lesson: l.id, chapter: l.kapitel });
    }
    // nächste Lektion
    const idx = ch.lessons.indexOf(l.id);
    const next = ch.lessons[idx + 1];
    location.hash = next ? `#/lektion/${next}` : `#/kapitel/${ch.nr}`;
  }

  const root = page(
    backLink(`#/kapitel/${ch.nr}`, `Kapitel ${ch.nr}`),
    h('h1', `Lektion ${l.id}: ${l.titel}`),
    h('p', { class: 'muted small' }, `ca. ${l.dauer || 8} min · Skript Abschnitt ${l.skript.abschnitt}, S. ${l.skript.seite}`),
    nav, kern, merke, bsp, fehler, aufg, sk);

  // Abschnittsanzeige oben beim Scrollen mitführen
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const k = ['kern', 'merke', 'bsp', 'fehler', 'aufg', 'skript'].indexOf(e.target.dataset.step);
      [...nav.children].forEach((x, i) => x.classList.toggle('on', i === k));
    }
  }, { rootMargin: '-40% 0px -55% 0px' }) : null;
  if (io) { [kern, merke, bsp, fehler, aufg, sk].forEach((s) => io.observe(s)); onCleanup(() => io.disconnect()); }
  return root;
}
