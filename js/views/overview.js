/**
 * Übersicht „Was kann ich schon?“: Kompetenzkarte, Kennzahlen, Fehlertypen,
 * Schwächen, Empfehlung, Klausurbereitschaft, Abzeichen.
 */
import { h, icon } from '../ui/dom.js';
import { course } from '../content/course.js';
import { progress, recommendation } from '../app.js';
import { page, progressBar, levelBadge, legend, kpi } from './common.js';
import { gaugeSvg, bridgeSvg } from '../ui/bridge.js';
import { fmt, fmtMinutes } from '../ui/format.js';

export const ERROR_NAMES = {
  vorzeichen: 'Vorzeichen (Betrag stimmt)',
  einheit: 'Einheitenfehler (Faktor 10ⁿ)',
  faktor: 'Faktorfehler (×2 / ÷2)',
  sincos: 'Sinus/Kosinus vertauscht',
  winkelbezug: 'Winkel zur falschen Achse',
  richtungssinn: 'Richtungssinn umgekehrt',
  vertauscht: 'Werte vertauscht',
  projektion: 'Projektion statt Parallelogramm',
  skalar: 'Beträge addiert statt Vektoren',
  pythagoras: 'Komponenten addiert statt Pythagoras',
  g981: 'g = 9,81 statt 10',
  fkb_fehlend: 'Kraft im Freikörperbild vergessen',
  fkb_richtung: 'Kraftrichtung im Freikörperbild',
  fkb_extra: 'Überzählige Kraft im Freikörperbild',
  auswahl: 'Verständnisfrage falsch',
  zuordnung: 'Zuordnung falsch',
  reihenfolge: 'Reihenfolge falsch',
  diagramm: 'Falscher Verlauf gewählt',
  typisch: 'Typische Fehlantwort',
  falsch: 'Sonstiger Rechenfehler',
};

export function overviewView() {
  const p = progress();
  const st = p.stats;
  const rec = recommendation();
  const errs = Object.entries(st.errorCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxErr = errs.length ? errs[0][1] : 1;

  const compMap = course.chapters.map((ch) => {
    const cs = p.chapters.get(ch.nr);
    return h('section', { class: 'card' },
      h('div', { class: 'row between' },
        h('h3', { style: { margin: 0 } }, `${ch.nr} ${ch.titel}`),
        h('span', { class: 'small muted' }, ch.available ? `${cs.lessonsDone}/${cs.lessonsTotal} Lektionen · ${Math.round(cs.mastery * 100)} %${cs.bossPassed ? ` · Test ${Math.round(cs.bossBest * 100)} % ✓` : ''}` : 'Inhalt folgt')),
      h('div', { class: 'comp-grid', style: { marginTop: '8px' } }, ch.competences.map((id) => {
        const c = course.competences.get(id); const cst = p.comp.get(id);
        return h('a', { class: ['comp', `l${cst.level}`], href: ch.available ? `#/ueben/kompetenz/${id}` : null, title: `${cst.M.toFixed(1)} Punkte` },
          h('span', { class: 'sw' }),
          h('span', {}, h('div', { class: 't' }, `${id} ${c.titel}`), h('div', { class: 'm' }, levelBadge(cst.level), cst.due ? ' · fällig' : '', cst.attempts ? ` · ${cst.attempts} Vers.` : '')));
      })));
  });

  return page(
    h('h1', 'Was kann ich schon?'),
    h('div', { class: 'grid two' },
      h('div', { class: 'card row', style: { gap: '18px' } },
        h('div', { class: 'gauge' }, gaugeSvg(st.readiness, 'Klausurbereitschaft'), h('div', { class: 'v' }, `${Math.round(st.readiness * 100)} %`)),
        h('div', {}, h('h2', { style: { margin: 0 } }, 'Klausurbereitschaft'),
          h('p', { class: 'small muted' }, 'Mittelwert der Beherrschung aller Teilkompetenzen des gesamten Skripts (Kap. 1–8). 100 % je Kompetenz = Stufe „Gemeistert“ und frisch geübt.'))),
      h('div', { class: 'card' },
        h('div', { class: 'small muted' }, 'Empfehlung „Als Nächstes“'),
        h('h2', { style: { margin: '4px 0' } }, rec.title),
        h('p', { class: 'small muted' }, rec.text),
        h('a', { class: 'btn primary', href: rec.href }, 'Starten'))),
    h('div', { class: 'card' }, h('div', { class: 'grid three' },
      kpi(`Level ${st.level}`, `${st.rank} · ${st.into}/${st.need} XP bis Level ${st.level + 1}`),
      kpi(fmt(st.xp, 0), 'XP gesamt'),
      kpi(`${st.streak}`, 'Tage in Folge (Streak)'),
      kpi(st.attempts ? `${Math.round(st.accuracy * 100)} %` : '–', `Trefferquote 1. Versuch (${st.attempts} Aufgaben)`),
      kpi(fmtMinutes(st.studyMin), 'Lernzeit gesamt'),
      kpi(`${st.goalDays}`, 'Tage mit erreichtem Tagesziel'))),
    h('div', { class: 'card' }, h('div', { class: 'bridge' }, bridgeSvg(course.chapters.map((c) => ({ nr: c.nr, ...p.chapters.get(c.nr) }))))),
    h('div', { class: 'grid two' },
      h('div', { class: 'card' },
        h('h2', 'Häufigste Fehlertypen'),
        errs.length ? h('div', { class: 'bars' }, errs.map(([k, n]) => h('div', { class: 'bar' },
          h('span', {}, ERROR_NAMES[k] || k), progressBar(n / maxErr, false, ERROR_NAMES[k] || k), h('span', { class: 'small' }, String(n)))))
          : h('p', { class: 'small muted' }, 'Noch keine Fehler erfasst.')),
      h('div', { class: 'card' },
        h('h2', 'Schwächen'),
        p.weaknesses.length ? h('ul', { class: 'lesson-list' }, p.weaknesses.map((w) => {
          const c = course.competences.get(w.id);
          return h('li', {}, h('a', { class: 'lesson-item', href: `#/ueben/kompetenz/${w.id}` },
            h('span', { style: { flex: 1 } }, h('strong', `${w.id} ${c.titel}`), h('div', { class: 'small muted' }, `Fehlerquote ${Math.round(w.rate * 100)} % · ${w.attempts} Versuche`)),
            levelBadge(w.level)));
        })) : h('p', { class: 'small muted' }, 'Noch keine Schwächen erkennbar (dafür braucht es ein paar Versuche je Kompetenz).'))),
    h('div', { class: 'row between' }, h('h2', { style: { margin: 0 } }, 'Kompetenzkarte'), legend()),
    ...compMap,
    h('div', { class: 'card' },
      h('h2', 'Abzeichen'),
      h('div', { class: 'badges' }, p.badges.map((b) => h('div', { class: ['badge-tile', b.on && 'on'], title: b.desc },
        icon(b.on ? 'star' : 'lock', 28), h('div', {}, h('strong', b.name)), h('div', {}, b.desc))))),
    h('p', { class: 'small muted' }, h('a', { href: '#/einstellungen' }, 'Fortschritt exportieren/importieren (Tablet ↔ PC) →')),
  );
}
