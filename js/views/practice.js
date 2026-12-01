/**
 * Üben: Aufgabenübersicht nach Kapitel/Kompetenz/Quelle, Übungsrunden,
 * Einzelaufgabe und Wiederholungsrunde.
 */
import { h, icon } from '../ui/dom.js';
import { course, getChapter, getTask, tasksOfChapter, generatorsOfChapter, generatorsOfCompetence, tasksOfCompetence } from '../content/course.js';
import { progress, startRound, pickTasks, round, taskStatus, rememberLocation } from '../app.js';
import { renderTask, sourceBadge, diffDots, SOURCE_LABEL } from '../tasks/engine.js';
import { TYPE_NAMES } from '../tasks/types/index.js';
import { instantiate } from '../generators/index.js';
import { page, backLink, levelBadge, emptyNote } from './common.js';
import { GAME } from '../config.js';

let filter = { src: 'alle' };

export function practiceView() {
  const p = progress();
  const avail = course.chapters.filter((c) => c.available);
  return page(
    h('h1', 'Üben'),
    p.due.length ? h('div', { class: 'callout merke' }, h('p', {}, `${p.due.length} Kompetenz${p.due.length === 1 ? ' ist' : 'en sind'} zur Wiederholung fällig.`), h('a', { class: 'btn', href: '#/wiederholung' }, icon('refresh'), 'Wiederholung starten')) : null,
    h('div', { class: 'grid two' }, avail.map((c) => {
      const cs = p.chapters.get(c.nr);
      return h('div', { class: 'card' },
        h('h2', `Kapitel ${c.nr}: ${c.titel}`),
        !cs.unlocked ? h('p', { class: 'small muted' }, icon('lock', 16), ' noch gesperrt') : null,
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', disabled: !cs.unlocked, onclick: () => startRound(`Kapitel ${c.nr} gemischt`, pickTasks({ chapter: c.nr, n: 6 }), '#/ueben') }, 'Gemischte Runde'),
          h('a', { class: 'btn', href: cs.unlocked ? `#/ueben/kapitel/${c.nr}` : null }, 'Alle Aufgaben')));
    })),
    h('div', { class: 'card' },
      h('h2', 'Zufallsgeneratoren'),
      h('p', { class: 'small muted' }, 'Bei jedem Versuch neue Zahlenwerte. Die Lösung wird im Code berechnet und mit einer zusätzlichen Gleichung kontrolliert.'),
      h('div', { class: 'stack' }, avail.flatMap((c) => generatorsOfChapter(c.nr).map((g) => h('div', { class: 'row between' },
        h('span', {}, h('strong', `${g.id} ${g.titel}`), h('div', { class: 'small muted' }, `Kapitel ${g.kapitel} · ${g.beschreibung}`)),
        h('span', { class: 'row' }, g.diffs.map((d) => h('button', { class: 'btn small', disabled: !p.chapters.get(c.nr).unlocked, onclick: () => startRound(`${g.titel} (Stufe ${d})`, Array.from({ length: 5 }, () => instantiate(g.id, undefined, d).id), '#/ueben') }, `Stufe ${d}`)))))))),
  );
}

function taskRow(t) {
  const s = taskStatus(t.id);
  return h('a', { class: 'lesson-item', href: `#/aufgabe/${encodeURIComponent(t.id)}` },
    h('span', { class: 'dot' }, s.solved ? icon('check', 16) : s.tried ? '…' : ''),
    h('span', { style: { flex: 1 } }, h('strong', t.titel), h('div', { class: 'row small muted', style: { gap: '6px', marginTop: '2px' } }, sourceBadge(t), h('span', {}, TYPE_NAMES[t.typ]), diffDots(t.schwierigkeit))));
}

export function chapterTasksView({ nr }) {
  const ch = getChapter(nr);
  const all = tasksOfChapter(ch.nr);
  const srcs = ['alle', 'uebungsskript', 'vorlesungsskript', 'eigene'];
  const list = h('ul', { class: 'lesson-list' });
  const seg = h('div', { class: 'seg', role: 'tablist' });
  function paint() {
    seg.replaceChildren(...srcs.map((s) => h('button', { class: filter.src === s ? 'on' : '', onclick: () => { filter.src = s; paint(); } }, s === 'alle' ? 'Alle' : SOURCE_LABEL[s])));
    const items = all.filter((t) => filter.src === 'alle' || t.quelle.art === filter.src)
      .sort((a, b) => a.schwierigkeit - b.schwierigkeit);
    list.replaceChildren(...(items.length ? items.map((t) => h('li', {}, taskRow(t))) : [h('li', {}, emptyNote(filter.src === 'uebungsskript' || filter.src === 'vorlesungsskript' ? (course.kp.state === 'locked' ? 'Diese Aufgaben sind im Kurspaket – bitte in den Einstellungen entsperren.' : 'Zu diesem Kapitel gibt es keine Aufgaben aus dieser Quelle.') : 'Keine Aufgaben.'))]));
  }
  paint();
  return page(backLink('#/ueben', 'Üben'), h('h1', `Aufgaben Kapitel ${ch.nr}: ${ch.titel}`), seg, list);
}

export function competenceView({ id }) {
  const c = course.competences.get(id);
  if (!c) return page(h('p', 'Kompetenz nicht gefunden.'));
  const st = progress().comp.get(id);
  const tasks = tasksOfCompetence(id).sort((a, b) => a.schwierigkeit - b.schwierigkeit);
  const gens = generatorsOfCompetence(id);
  return page(
    backLink(`#/kapitel/${c.kapitel}`, `Kapitel ${c.kapitel}`),
    h('h1', `${c.id} ${c.titel}`),
    h('p', {}, levelBadge(st.level), ' ', h('span', { class: 'small muted' }, `Punkte: ${st.M.toFixed(1)} · ${st.attempts} Versuche${st.due ? ' · zur Wiederholung fällig' : ''}`)),
    h('div', { class: 'row' },
      h('button', { class: 'btn primary', onclick: () => startRound(`Üben: ${c.titel}`, pickTasks({ comps: [id], n: 5 }), `#/ueben/kompetenz/${id}`) }, 'Runde mit 5 Aufgaben'),
      ...gens.map((g) => h('button', { class: 'btn', onclick: () => startRound(g.titel, Array.from({ length: 5 }, () => instantiate(g.id).id), `#/ueben/kompetenz/${id}`) }, `Generator ${g.id}`))),
    h('ul', { class: 'lesson-list' }, tasks.map((t) => h('li', {}, taskRow(t)))),
  );
}

/** Einzelaufgabe */
export function taskView({ id }) {
  const t = getTask(id);
  if (!t) return page(backLink('#/ueben', 'Üben'), emptyNote(id.startsWith('UE-') || id.startsWith('VS-') ? 'Diese Aufgabe ist im Kurspaket – bitte in den Einstellungen entsperren.' : 'Aufgabe nicht gefunden.'));
  rememberLocation(`#/aufgabe/${encodeURIComponent(id)}`, `Aufgabe: ${t.titel}`);
  const next = () => {
    const ids = pickTasks({ comps: t.kompetenzen, n: 1 });
    location.hash = `#/aufgabe/${encodeURIComponent(ids[0])}`;
  };
  const r = renderTask(t, { onNext: next, nextLabel: 'Nächste Aufgabe' });
  return page(backLink(`#/ueben/kapitel/${t.kapitel}`, 'Aufgabenliste'), r.el);
}

/** Übungsrunde (Warteschlange) */
export function roundView() {
  if (!round.ids.length) { location.hash = '#/ueben'; return page(h('p', 'Keine Runde aktiv.')); }
  if (round.i >= round.ids.length) return roundSummary();
  const id = round.ids[round.i];
  const t = getTask(id);
  const head = h('div', { class: 'row between' },
    h('strong', round.title),
    h('span', { class: 'badge' }, `Aufgabe ${round.i + 1} / ${round.ids.length}`));
  if (!t) { round.i++; return roundView(); }
  const r = renderTask(t, {
    onComplete: (res) => { round.results[round.i] = res; },
    onNext: () => { round.i++; location.hash = '#/runde?' + round.i; },
    nextLabel: round.i + 1 < round.ids.length ? 'Nächste Aufgabe' : 'Auswertung',
  });
  return page(backLink(round.back, 'Runde beenden'), head, r.el);
}

function roundSummary() {
  const res = round.results.filter(Boolean);
  const ok = res.filter((r) => r.correct).length;
  return page(
    h('h1', 'Runde beendet'),
    h('div', { class: 'card' },
      h('h2', `${ok} von ${round.ids.length} gelöst`),
      h('ul', {}, res.map((r) => h('li', {}, `${r.task.titel}: ${r.correct ? (r.hints ? `gelöst mit ${r.hints} Tipp${r.hints > 1 ? 's' : ''}` : r.tries > 1 ? `gelöst im ${r.tries}. Versuch` : 'auf Anhieb gelöst') : r.solution ? 'Lösung angesehen' : 'nicht gelöst'}`))),
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: round.back }, 'Zurück'), h('a', { class: 'btn', href: '#/uebersicht' }, 'Zur Übersicht'))));
}

/** Wiederholungsrunde aus fälligen Kompetenzen */
export function reviewView() {
  const p = progress();
  const due = p.due.map((c) => c.id);
  if (!due.length) {
    return page(h('h1', 'Wiederholung'), emptyNote('Gerade ist nichts fällig. Gelöste Kompetenzen verblassen mit der Zeit (Halbwertszeit 30 Tage) und erscheinen dann hier.'), h('a', { class: 'btn', href: '#/ueben' }, 'Zum Üben'));
  }
  const ids = pickTasks({ comps: due, n: GAME.reviewTaskCount, genShare: 0.5 });
  startRound(`Wiederholung (${due.length} Kompetenz${due.length === 1 ? '' : 'en'})`, ids, '#/start');
  return page(h('p', 'Wiederholung wird gestartet …'));
}
