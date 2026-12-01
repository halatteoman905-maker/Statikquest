/**
 * Aufgaben-Engine: stellt eine Aufgabe dar und steuert Prüfen, gestufte Tipps,
 * Musterlösung, Skizzenblock, Tastenkürzel und das Protokollieren des Versuchs.
 *
 * Modi:
 *   normal  – Üben/Lektion: beliebig viele Prüfungen, Tipps 1–3, Musterlösung
 *   boss    – Kapiteltest: eine Abgabe, keine Tipps/Lösung (Auswertung am Ende)
 */
import { h, icon, dialog } from '../ui/dom.js';
import { rich } from '../ui/rich.js';
import { renderSketch, sketchLegend } from '../ui/sketch.js';
import { openScratch, closeScratch, isScratchOpen } from '../ui/scratchpad.js';
import { play } from '../ui/sound.js';
import { addEvent } from '../state/store.js';
import { course, hilfsmittelRefs } from '../content/course.js';
import { createBody, TYPE_NAMES } from './types/index.js';
import { onCleanup } from '../router.js';
import { getSketch } from '../state/store.js';

export const SOURCE_LABEL = {
  uebungsskript: 'Übungsskript',
  vorlesungsskript: 'Vorlesungsskript',
  eigene: 'Eigene Aufgabe',
  generator: 'Generator',
};

export function sourceBadge(task) {
  const q = task.quelle;
  const txt = q.art === 'generator' ? 'Generator · neue Werte' : q.ref ? `${SOURCE_LABEL[q.art]} · ${q.ref}` : SOURCE_LABEL[q.art];
  return h('span', { class: `badge src-${q.art}`, title: 'Herkunft der Aufgabe' }, txt);
}

export function diffDots(d) {
  return h('span', { class: 'badge', title: `Schwierigkeit ${d} von 4`, 'aria-label': `Schwierigkeit ${d} von 4` }, '●'.repeat(d) + '○'.repeat(4 - d));
}

export function skriptRef(sk) {
  if (!sk) return null;
  const txt = typeof sk === 'string' ? sk : `Skript ${sk.abschnitt ? 'Abschnitt ' + sk.abschnitt + ', ' : ''}S. ${sk.seite}`;
  return h('span', { class: 'skriptref' }, icon('book', 16), txt);
}

/** Kurzverweis ins Klausur-Hilfsmittel, z. B. „Hilfsmittel A8 S. 1“ (Titel als Tooltip) */
export function hilfsmittelRef(refs) {
  if (!refs || !refs.length) return null;
  const txt = 'Hilfsmittel ' + refs.map((r) => `${r.anhang}${r.seite ? ' S. ' + r.seite : ''}`).join(', ');
  return h('span', { class: 'skriptref hmref', title: refs.map((r) => `${r.anhang} ${r.titel}`).join(' · ') }, icon('clip', 16), txt);
}

/**
 * @param task   Aufgabenobjekt (Schema) oder Generator-Instanz
 * @param opts   {mode, onComplete(result), onNext, nextLabel, compact}
 */
export function renderTask(task, opts = {}) {
  const mode = opts.mode || 'normal';
  const boss = mode === 'boss';
  const st = { tries: 0, hints: 0, solution: false, done: false, errs: [], t0: Date.now(), revealing: false, fraction: 0 };

  const feedback = h('div', { class: 'feedback hidden', role: 'status', 'aria-live': 'polite' });
  const hintBox = h('div', { class: 'stack' });
  const solBox = h('div');
  const ctx = {
    mode, boss,
    onEnter: () => doCheck(),
    onHintUsed: () => { if (!st.revealing) { st.hints++; updateHintBtn(); } },
    onProgress: () => { if (!st.revealing && body.finished?.() && !st.done) finish(body.revealedSteps < body.stepCount); },
  };
  const body = createBody(task, ctx);

  // Kopf
  const comps = task.kompetenzen.map((c) => course.competences.get(c)?.titel || c);
  const head = h('div', { class: 'task-head' },
    h('h2', task.titel),
    sourceBadge(task),
    h('span', { class: 'badge' }, TYPE_NAMES[task.typ] || task.typ),
    diffDots(task.schwierigkeit));
  const meta = h('div', { class: 'row small muted' },
    h('span', {}, 'Kompetenz: ' + comps.join(' · ')),
    skriptRef(task.skript),
    hilfsmittelRef(hilfsmittelRefs(task)));

  // Skizze
  let figure = null;
  if (task.skizze && !body.ownFigure) {
    figure = h('figure', { class: 'task-figure', style: { margin: 0 } }, renderSketch(task.skizze));
    const lg = sketchLegend(task.skizze);
    if (lg) figure.appendChild(lg);
    if (task.koordinaten) figure.appendChild(h('div', { class: 'ks-note' }, rich(task.koordinaten)));
  }
  const ksNoteInline = !figure && task.koordinaten ? h('div', { class: 'callout info small' }, rich(task.koordinaten)) : null;

  // Bedienelemente
  const checkBtn = h('button', { class: 'btn primary', type: 'button', onclick: () => doCheck() }, icon('check'), boss ? 'Abgeben' : 'Prüfen');
  const hintBtn = h('button', { class: 'btn', type: 'button', onclick: () => showHint() }, icon('bulb'), 'Tipp');
  const solBtn = h('button', { class: 'btn ghost', type: 'button', onclick: () => showSolution(true) }, icon('eye'), 'Lösung');
  const scratchId = task.id;
  const scratchBtn = h('button', { class: 'btn ghost', type: 'button', title: 'Skizzenblock', onclick: () => openScratch(scratchId, task.titel) }, icon('sketch'), 'Skizzenblock');
  const nextBtn = opts.onNext ? h('button', { class: 'btn ok hidden', type: 'button', onclick: () => opts.onNext() }, opts.nextLabel || 'Weiter') : null;
  if (getSketch(scratchId)?.strokes?.length) scratchBtn.appendChild(h('span', { class: 'badge' }, '•'));
  const actions = h('div', { class: 'task-actions' },
    checkBtn, boss ? null : hintBtn, h('span', { class: 'spacer' }), scratchBtn, boss ? null : solBtn, nextBtn);
  function updateHintBtn() {
    const n = (task.tipps || []).length;
    hintBtn.lastChild.textContent = st.hints >= n ? 'Keine weiteren Tipps' : `Tipp ${st.hints + 1}/${n}`;
    hintBtn.disabled = st.hints >= n || st.done;
  }
  updateHintBtn();

  const main = h('div', { class: 'stack' }, rich(task.text), ksNoteInline, body.el, feedback, hintBox, actions, solBox);
  const layout = h('div', { class: ['task-layout', figure && 'has-figure'] }, figure, main);
  const el = h('article', { class: 'task card', dataset: { taskId: task.id } }, head, meta, layout);

  function setFeedback(kind, msg) {
    feedback.className = `feedback ${kind}`;
    feedback.replaceChildren(rich(msg));
  }

  function doCheck() {
    if (st.done) { if (nextBtn && !nextBtn.classList.contains('hidden')) opts.onNext(); return; }
    const r = body.check();
    if (r.status === 'incomplete') { setFeedback('info', r.msg); return; }
    if (r.status === 'partial') { setFeedback('ok', r.msg); play('tap'); return; }
    st.tries++;
    if (r.status === 'ok') {
      st.fraction = r.fraction ?? 1;
      setFeedback('ok', (task.feedbackRichtig ? task.feedbackRichtig + ' ' : '') + r.msg);
      play('ok');
      finish(true);
      return;
    }
    st.errs.push(...(r.errs || []));
    st.fraction = r.fraction ?? 0;
    setFeedback('err', r.msg + (boss ? '' : st.tries >= 2 && st.hints < (task.tipps || []).length ? ' Ein Tipp könnte helfen.' : ''));
    play('err');
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    if (boss) finish(false);
  }

  function showHint() {
    if (st.done || boss) return;
    const tips = task.tipps || [];
    if (st.hints >= tips.length) return;
    const n = st.hints + 1;
    const names = ['Ansatz', 'Gleichungen', 'Zwischenergebnis'];
    hintBox.appendChild(h('div', { class: 'hint' }, h('strong', `Tipp ${n}${tips.length === 3 ? ' – ' + names[n - 1] : ''}: `), rich(tips[n - 1], 'span')));
    st.hints = n;
    updateHintBtn();
  }

  async function showSolution(ask) {
    if (boss) return;
    if (ask && !st.done) {
      const ok = await dialog('Lösung anzeigen?', 'Mit angezeigter Lösung zählt diese Aufgabe nicht für deine Beherrschung. Du kannst sie später erneut lösen.', [
        { label: 'Weiter probieren', value: false }, { label: 'Lösung anzeigen', value: true, primary: true }]);
      if (!ok) return;
    }
    st.revealing = true;
    body.reveal();
    st.revealing = false;
    solBox.replaceChildren(solutionView(task));
    if (!st.done) { st.solution = true; finish(false); }
    solBtn.disabled = true;
  }

  function finish(correct) {
    if (st.done) return;
    st.done = true;
    body.lock();
    checkBtn.disabled = true;
    hintBtn.disabled = true;
    if (nextBtn) nextBtn.classList.remove('hidden');
    if (!boss && correct && !st.solution) {
      // Nach dem Lösen die Musterlösung zum Vergleich anbieten
      solBtn.lastChild.textContent = 'Musterlösung';
      solBtn.onclick = () => showSolution(false);
    }
    const ev = {
      type: 'attempt', task: task.gen ? `gen:${task.gen.id}` : task.id, gen: task.gen?.id || null,
      comps: task.kompetenzen, diff: task.schwierigkeit, src: task.quelle.art, ttype: task.typ, mode,
      chapter: task.kapitel, correct: !!correct && !st.solution, fraction: correct ? st.fraction || 1 : st.fraction,
      tries: Math.max(1, st.tries), hints: st.hints, solution: st.solution, errs: [...new Set(st.errs)],
      dur: Date.now() - st.t0,
    };
    addEvent(ev);
    opts.onComplete?.({ ...ev, task });
    nextBtn?.focus();
  }

  // Tastenkürzel: Enter = prüfen, 1–4 = Antwort wählen
  const onKey = (e) => {
    if (e.defaultPrevented || document.querySelector('.dialog-back')) return;
    if (!document.body.contains(el)) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'select', 'textarea'].includes(tag)) return; // Felder regeln Enter selbst
    if (isScratchOpen()) return;
    if (e.key === 'Enter' && !e.target.closest?.('button')) { e.preventDefault(); doCheck(); return; }
    if (!st.done && body.key && !e.ctrlKey && !e.metaKey && !e.altKey && body.key(e)) e.preventDefault();
  };
  document.addEventListener('keydown', onKey);
  const destroy = () => { document.removeEventListener('keydown', onKey); closeScratch(); };
  if (!opts.noCleanup) onCleanup(destroy);

  return { el, destroy, state: st, showSolution: () => showSolution(false), focus: () => body.focus?.() };
}

/** Musterlösung darstellen */
export function solutionView(task) {
  const l = task.loesung || {};
  const status = task.quelle.loesung || (task.quelle.art === 'generator' ? 'im Code berechnet und per Probe kontrolliert' : task.quelle.art === 'eigene' ? 'selbst berechnet' : 'selbst berechnet');
  return h('div', { class: 'solution' },
    h('h3', 'Musterlösung'),
    l.skizze ? h('figure', { class: 'task-figure', style: { margin: '0 0 10px' } }, renderSketch(l.skizze)) : null,
    l.text ? rich(l.text) : null,
    l.schritte ? h('ol', {}, l.schritte.map((s) => h('li', {}, rich(s)))) : null,
    l.ergebnis ? h('div', { class: 'callout ok' }, rich(l.ergebnis)) : null,
    h('p', { class: 'small muted' }, `Lösung: ${status}.`));
}
