/**
 * Schritt-für-Schritt-Modus für größere Aufgaben, z. B.
 * Freikörperbild → Gleichgewichtsbedingungen → Auflösen → Probe.
 * Jeder Schritt wird einzeln geprüft; der nächste öffnet sich erst danach.
 */
import { h } from '../../ui/dom.js';
import { rich } from '../../ui/rich.js';
import { createBody } from './index.js';

export function createSchritte(task, ctx) {
  const steps = task.schritte.map((st, i) => {
    const body = createBody(st.aufgabe, { ...ctx, onEnter: ctx.onEnter });
    const sol = h('div', { class: 'solution hidden' });
    const revealBtn = h('button', { class: 'btn ghost small', type: 'button', onclick: () => revealStep(i) }, 'Schritt-Lösung zeigen');
    const card = h('section', { class: ['step', i > 0 && 'locked'] },
      h('h3', h('span', { class: 'step-no' }, String(i + 1)), st.titel),
      st.text ? rich(st.text) : null,
      body.el,
      h('div', { class: 'row', style: { marginTop: '8px' } }, ctx.boss ? null : revealBtn),
      sol);
    return { st, body, card, sol, revealBtn, done: false, firstTry: true };
  });
  let cur = 0;
  let revealedSteps = 0;

  function unlockNext() {
    steps[cur].done = true;
    steps[cur].card.classList.remove('locked');
    steps[cur].card.classList.add('done');
    steps[cur].body.lock();
    steps[cur].revealBtn.disabled = true;
    cur++;
    if (cur < steps.length) {
      steps[cur].card.classList.remove('locked');
      setTimeout(() => steps[cur].card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
      steps[cur].body.focus?.();
    }
  }
  function revealStep(i) {
    if (i !== cur || steps[i].done) return;
    const s = steps[i];
    s.body.reveal();
    if (s.st.loesung) { s.sol.replaceChildren(rich(s.st.loesung)); s.sol.classList.remove('hidden'); }
    s.firstTry = false;
    revealedSteps++;
    ctx.onHintUsed?.(); // zählt wie ein Tipp
    unlockNext();
    ctx.onProgress?.();
  }
  // Interaktion in gesperrten Schritten verhindern
  for (let i = 1; i < steps.length; i++) steps[i].card.addEventListener('pointerdown', (e) => { if (i > cur) e.stopPropagation(); }, true);

  return {
    el: h('div', { class: 'steps' }, steps.map((s) => s.card)),
    ownFigure: false,
    check() {
      if (cur >= steps.length) return { status: 'ok', fraction: fraction(), errs: [], msg: 'Alle Schritte erledigt.' };
      const s = steps[cur];
      const r = s.body.check();
      if (r.status === 'incomplete') return r;
      if (r.status === 'ok') {
        if (s.st.loesung) { s.sol.replaceChildren(rich(s.st.loesung)); s.sol.classList.remove('hidden'); }
        unlockNext();
        if (cur >= steps.length) return { status: 'ok', fraction: fraction(), errs: [], msg: 'Alle Schritte richtig – Aufgabe gelöst.' };
        return { status: 'partial', msg: `Schritt ${cur} richtig. Weiter mit Schritt ${cur + 1}.` };
      }
      s.firstTry = false;
      return { status: 'err', fraction: fraction(), errs: r.errs, msg: `Schritt ${cur + 1}: ${r.msg}` };
    },
    reveal() { while (cur < steps.length) revealStep(cur); },
    lock() { steps.forEach((s) => { s.body.lock(); s.revealBtn.disabled = true; }); },
    key(e) { return steps[cur]?.body.key ? steps[cur].body.key(e) : false; },
    focus() { steps[cur]?.body.focus?.(); },
    get revealedSteps() { return revealedSteps; },
    get stepCount() { return steps.length; },
    finished() { return cur >= steps.length; },
  };
  function fraction() { return steps.filter((s) => s.firstTry).length / steps.length; }
}
