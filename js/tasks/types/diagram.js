/**
 * Diagramm-Aufgaben: richtigen Verlauf (z. B. N/V/M-Linie) aus Kandidaten wählen,
 * optional zusätzlich Kennwerte (Extremwerte, Sprünge, Nullstellen) eintragen.
 */
import { h } from '../../ui/dom.js';
import { renderSketch } from '../../ui/sketch.js';
import { shuffle } from '../../ui/dom.js';
import { createZahl } from './number.js';

export function createDiagramm(task, ctx) {
  const order = task.mischen === false ? task.kandidaten.map((_, i) => i) : shuffle(task.kandidaten.map((_, i) => i));
  let sel = -1;
  let locked = false;
  const cards = order.map((ki, j) => {
    const k = task.kandidaten[ki];
    const b = h('button', { class: 'opt diag-opt', type: 'button', 'aria-label': `Verlauf ${j + 1}`, onclick: () => pick(j) },
      h('span', { class: 'key' }, String(j + 1)), renderSketch(k.skizze));
    return b;
  });
  function pick(j) {
    if (locked) return;
    sel = j;
    cards.forEach((c, i) => c.classList.toggle('sel', i === j));
  }
  const num = task.felder ? createZahl({ felder: task.felder }, ctx) : null;
  const el = h('div', { class: 'stack' }, h('div', { class: 'diag-opts' }, cards),
    num ? h('div', {}, h('p', { class: 'small' }, h('strong', 'Kennwerte:')), num.el) : null);
  return {
    el,
    check() {
      if (sel < 0) return { status: 'incomplete', msg: 'Bitte einen Verlauf auswählen.' };
      const okSel = order[sel] === task.richtig;
      cards.forEach((c) => c.classList.remove('ok', 'err'));
      cards[sel].classList.add(okSel ? 'ok' : 'err');
      const fb = task.kandidaten[order[sel]].feedback;
      let nr = null;
      if (num) { nr = num.check(); if (nr.status === 'incomplete') return nr; }
      const okNum = !nr || nr.status === 'ok';
      if (okSel && okNum) return { status: 'ok', fraction: 1, errs: [], msg: 'Richtig.' };
      const msgs = [];
      if (!okSel) msgs.push(fb || 'Dieser Verlauf passt nicht zur Belastung.');
      if (!okNum) msgs.push(nr.msg);
      const fr = (okSel ? 0.5 : 0) + (num ? (nr.fraction || 0) * 0.5 : okSel ? 0.5 : 0);
      return { status: 'err', fraction: fr, errs: [...(okSel ? [] : ['diagramm']), ...((nr && nr.errs) || [])], msg: msgs.join(' ') };
    },
    reveal() { cards[order.indexOf(task.richtig)].classList.add('ok'); num?.reveal(); },
    lock() { locked = true; cards.forEach((c) => { c.disabled = true; }); num?.lock(); },
    key(e) { const n = Number(e.key); if (n >= 1 && n <= cards.length) { pick(n - 1); return true; } return false; },
  };
}
