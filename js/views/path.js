/**
 * Lernpfad (alle Kapitel des Skripts) und Kapitelansicht (Lektionen + Kapiteltest).
 */
import { h, icon } from '../ui/dom.js';
import { course, getChapter } from '../content/course.js';
import { progress, startRound, pickTasks } from '../app.js';
import { page, progressBar, levelBadge, legend, lockedNote, backLink } from './common.js';
import { GAME } from '../config.js';

export function pathView() {
  const p = progress();
  return page(
    h('h1', 'Lernpfad'),
    h('p', { class: 'muted' }, 'Kapitel für Kapitel durch das Skript „Baustatik 1“. Jedes Kapitel endet mit einem Kapiteltest; ab 80 % wird das nächste Kapitel freigeschaltet.'),
    h('div', { class: 'chapter-list' }, course.chapters.map((c) => {
      const cs = p.chapters.get(c.nr);
      const locked = !cs.unlocked;
      const avail = c.available;
      return h('a', { class: ['card', 'chapter', locked && 'locked', cs.bossPassed && 'done'], href: `#/kapitel/${c.nr}` },
        h('span', { class: 'num' }, locked ? icon('lock', 20) : String(c.nr)),
        h('div', {},
          h('strong', `${c.nr} ${c.titel}`),
          h('div', { class: 'small muted' }, `${c.seiten} · ${avail ? `${cs.lessonsDone}/${cs.lessonsTotal} Lektionen` : 'Inhalt folgt mit einem späteren Paket'}`),
          avail ? h('div', { style: { marginTop: '6px', maxWidth: '360px' } }, progressBar(cs.mastery, cs.bossPassed, 'Beherrschung')) : null),
        h('span', { class: 'small muted' }, cs.bossPassed ? `Test ${Math.round(cs.bossBest * 100)} %` : avail ? `${Math.round(cs.mastery * 100)} %` : ''));
    })),
  );
}

export function chapterView({ nr }) {
  const ch = getChapter(nr);
  if (!ch) return page(h('p', 'Kapitel nicht gefunden.'));
  const p = progress();
  const cs = p.chapters.get(ch.nr);
  const locked = !cs.unlocked;
  const lessons = ch.lessons.map((id) => course.lessons.get(id));
  const comps = ch.competences.map((id) => ({ ...course.competences.get(id), st: p.comp.get(id) }));
  return page(
    backLink('#/pfad', 'Lernpfad'),
    h('h1', `Kapitel ${ch.nr}: ${ch.titel}`),
    h('p', { class: 'muted' }, `Skript ${ch.seiten}`),
    locked ? lockedNote(ch.nr) : null,
    !ch.available ? h('div', { class: 'callout info' }, h('p', {}, 'Für dieses Kapitel sind noch keine Lektionen enthalten. Die Teilkompetenzen stehen schon fest (siehe unten); die Inhalte folgen mit dem nächsten Inhaltspaket.')) : null,
    ch.available ? h('section', { class: 'card' },
      h('h2', 'Lektionen'),
      h('ul', { class: 'lesson-list' },
        lessons.map((l) => {
          const done = p.lessonsDone.has(l.id);
          return h('li', {}, h('a', { class: ['lesson-item', done && 'done'], href: locked ? null : `#/lektion/${l.id}`, 'aria-disabled': locked ? 'true' : null },
            h('span', { class: 'dot' }, done ? icon('check', 16) : l.id.split('.')[1]),
            h('span', { style: { flex: 1 } }, h('strong', `${l.id} ${l.titel}`), h('div', { class: 'small muted' }, `ca. ${l.dauer || 8} min · Skript ${l.skript?.abschnitt ? 'Abschn. ' + l.skript.abschnitt + ', ' : ''}S. ${l.skript?.seite || ''}`))));
        }),
        h('li', {}, h('a', { class: ['lesson-item', 'boss', cs.bossPassed && 'done'], href: locked ? null : `#/boss/${ch.nr}` },
          h('span', { class: 'dot' }, icon('trophy', 16)),
          h('span', { style: { flex: 1 } }, h('strong', `Kapiteltest (Boss-Level)`),
            h('div', { class: 'small muted' }, `${GAME.bossTaskCount} gemischte Aufgaben, ohne Tipps · bestanden ab ${Math.round(GAME.bossPassRatio * 100)} %${cs.bossBest ? ` · bisher bestes Ergebnis ${Math.round(cs.bossBest * 100)} %` : ''}`)))))) : null,
    h('section', { class: 'card' },
      h('div', { class: 'row between' }, h('h2', { style: { margin: 0 } }, 'Teilkompetenzen'), legend()),
      h('div', { class: 'comp-grid', style: { marginTop: '10px' } }, comps.map((c) => h('a', { class: ['comp', `l${c.st.level}`], href: ch.available && !locked ? `#/ueben/kompetenz/${c.id}` : null },
        h('span', { class: 'sw' }),
        h('span', {}, h('div', { class: 't' }, `${c.id} ${c.titel}`), h('div', { class: 'm' }, levelBadge(c.st.level), c.st.due ? ' · fällig' : ''))))),
      ch.available && !locked ? h('div', { class: 'row', style: { marginTop: '12px' } },
        h('button', { class: 'btn', onclick: () => startRound(`Kapitel ${ch.nr} gemischt`, pickTasks({ chapter: ch.nr, n: 6 }), `#/kapitel/${ch.nr}`) }, icon('pencil'), 'Gemischt üben (6 Aufgaben)')) : null),
  );
}
