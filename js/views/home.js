/**
 * Startbildschirm: Weiterlernen, fällige Wiederholungen, Tagesziel, Empfehlung, Brücke.
 */
import { h, icon } from '../ui/dom.js';
import { progress, continueTarget, recommendation } from '../app.js';
import { course } from '../content/course.js';
import { bridgeSvg } from '../ui/bridge.js';
import { page, progressBar, kpi } from './common.js';
import { fmt, fmtMinutes } from '../ui/format.js';
import { store } from '../state/store.js';

export function homeView() {
  const p = progress();
  const st = p.stats;
  const cont = continueTarget();
  const rec = recommendation();
  const goalTxt = st.today.goalType === 'xp' ? `${st.today.xp} / ${st.today.goal} XP` : `${fmtMinutes(st.today.min)} / ${st.today.goal} min`;
  const goalFrac = st.today.value / st.today.goal;

  const chapters = course.chapters.map((c) => ({ nr: c.nr, ...p.chapters.get(c.nr) }));

  return page(
    h('h1', 'Statik-Quest'),
    store.memoryOnly ? h('div', { class: 'callout fehler' }, 'Dieser Browser erlaubt hier keinen dauerhaften Speicher – dein Fortschritt geht beim Schließen verloren. Bitte die App über die normale Adresse öffnen bzw. installieren.') : null,
    h('div', { class: 'grid two' },
      h('a', { class: 'card accent', href: cont.href, style: { textDecoration: 'none', color: 'inherit' } },
        h('div', { class: 'small muted' }, 'Weiterlernen'),
        h('h2', { style: { margin: '4px 0' } }, cont.label),
        h('span', { class: 'btn primary', style: { marginTop: '8px' } }, '▶ Weiter')),
      h('div', { class: 'card' },
        h('div', { class: 'row between' }, h('strong', 'Tagesziel'), h('span', { class: 'small muted' }, goalTxt)),
        h('div', { style: { margin: '10px 0' } }, progressBar(goalFrac, goalFrac >= 1, 'Tagesziel')),
        h('div', { class: 'row between small' },
          h('span', { class: 'stat flame' }, icon('flame', 18), ` ${st.streak} ${st.streak === 1 ? 'Tag' : 'Tage'} in Folge`),
          h('span', {}, `Level ${st.level} · ${st.rank}`)),
        goalFrac >= 1 ? h('p', { class: 'small', style: { color: 'var(--ok)', margin: '8px 0 0' } }, 'Tagesziel erreicht – stark!') : null)),
    h('div', { class: 'grid two' },
      h('div', { class: 'card' },
        h('div', { class: 'small muted' }, 'Fällige Wiederholungen'),
        h('h2', { style: { margin: '4px 0' } }, p.due.length ? `${p.due.length} Kompetenz${p.due.length === 1 ? '' : 'en'}` : 'Keine'),
        h('p', { class: 'small muted' }, p.due.length ? 'Diese Kompetenzen sind zuletzt abgesunken.' : 'Gelöste Kompetenzen verblassen langsam und tauchen dann hier auf.'),
        p.due.length ? h('a', { class: 'btn', href: '#/wiederholung' }, icon('refresh'), 'Wiederholung starten') : null),
      h('div', { class: 'card' },
        h('div', { class: 'small muted' }, 'Als Nächstes'),
        h('h2', { style: { margin: '4px 0' } }, rec.title),
        h('p', { class: 'small muted' }, rec.text),
        h('a', { class: 'btn', href: rec.href }, 'Los geht’s'))),
    course.kp.state === 'locked' ? h('div', { class: 'callout merke' },
      h('p', {}, h('strong', 'Kurspaket gesperrt: '), 'Die Originalaufgaben aus Vorlesungs- und Übungsskript sind verschlüsselt. Gib in den Einstellungen dein Kurspaket-Passwort ein.'),
      h('a', { class: 'btn small', href: '#/einstellungen' }, 'Zu den Einstellungen')) : null,
    h('div', { class: 'card' },
      h('div', { class: 'row between' }, h('strong', 'Deine Brücke'), h('a', { class: 'small', href: '#/uebersicht' }, 'Was kann ich schon? →')),
      h('div', { class: 'bridge' }, bridgeSvg(chapters)),
      h('p', { class: 'small muted', style: { margin: 0 } }, 'Jedes Kapitel baut ein Brückenfeld. Mit bestandenem Kapiteltest erhält es seinen Bogen.')),
    h('div', { class: 'card' },
      h('div', { class: 'grid three' },
        kpi(fmt(st.xp, 0), 'XP gesamt'),
        kpi(`${Math.round(st.readiness * 100)} %`, 'Klausurbereitschaft'),
        kpi(st.attempts ? `${Math.round(st.accuracy * 100)} %` : '–', 'Trefferquote (1. Versuch)'),
        kpi(fmtMinutes(st.studyMin), 'Lernzeit'))),
  );
}
