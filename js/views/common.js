/**
 * Gemeinsame Bausteine der Ansichten.
 */
import { h, icon } from '../ui/dom.js';
import { levelName } from '../state/progress.js';

export function page(...children) {
  return h('div', { class: 'stack' }, ...children);
}

export function backLink(href, label = 'Zurück') {
  return h('a', { class: 'btn ghost small', href }, '← ', label);
}

export function progressBar(frac, ok = false, label = '') {
  const p = Math.max(0, Math.min(1, frac || 0));
  return h('div', { class: ['progress', ok && 'ok'], role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(p * 100), 'aria-label': label },
    h('span', { style: { width: `${p * 100}%` } }));
}

export function levelBadge(lvl) {
  return h('span', { class: `badge lvl${lvl}` }, levelName(lvl));
}

export function kpi(value, label) {
  return h('div', { class: 'kpi' }, h('span', { class: 'v' }, value), h('span', { class: 'l' }, label));
}

export function legend() {
  return h('div', { class: 'legend' },
    ...[0, 1, 2, 3].map((l) => h('span', {}, h('i', { style: { background: `var(--lvl${l})` } }), levelName(l))));
}

export function emptyNote(text) {
  return h('div', { class: 'callout info' }, h('p', {}, text));
}

export function lockedNote(nr) {
  return h('div', { class: 'callout info' }, icon('lock', 18), ' ',
    `Kapitel ${nr} wird freigeschaltet, sobald der Kapiteltest des vorherigen Kapitels mit mindestens 80 % bestanden ist. In den Einstellungen kannst du alles sofort freischalten.`);
}
