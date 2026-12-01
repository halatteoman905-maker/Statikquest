/**
 * Auswahl-Aufgaben: Single Choice (auswahl), Multiple Choice (mehrfach),
 * Wahr/Falsch mit Begründung (wahrfalsch).
 * Tastatur: 1–9 wählt eine Option; bei wahrfalsch W/F für die Aussage.
 */
import { h, shuffle } from '../../ui/dom.js';
import { richToHtml } from '../../ui/rich.js';

function optionButtons(options, { multi, onPick }) {
  const wrap = h('div', { class: 'opts', role: multi ? 'group' : 'radiogroup' });
  const btns = options.map((o, i) => {
    const b = h('button', {
      class: 'opt', type: 'button', role: multi ? 'checkbox' : 'radio', 'aria-checked': 'false',
      onclick: () => onPick(i),
    }, h('span', { class: 'key' }, String(i + 1)), h('span', { class: 'rich', html: richToHtml(o.text) }));
    wrap.appendChild(b);
    return b;
  });
  return { wrap, btns };
}

/** Optionen ggf. mischen (stabil je Aufgabeninstanz) */
function prepare(task) {
  const opts = task.optionen.map((o, i) => ({ ...o, _i: i }));
  return task.mischen === false ? opts : shuffle(opts);
}

export function createAuswahl(task) {
  const opts = prepare(task);
  let sel = -1;
  let locked = false;
  const { wrap, btns } = optionButtons(opts, { multi: false, onPick: pick });
  function pick(i) {
    if (locked) return;
    sel = i;
    btns.forEach((b, j) => { b.classList.toggle('sel', j === i); b.setAttribute('aria-checked', String(j === i)); });
  }
  return {
    el: wrap,
    check() {
      if (sel < 0) return { status: 'incomplete', msg: 'Bitte eine Antwort wählen.' };
      btns.forEach((b) => b.classList.remove('ok', 'err'));
      const o = opts[sel];
      if (o.richtig) { btns[sel].classList.add('ok'); return { status: 'ok', fraction: 1, errs: [], msg: o.feedback || 'Richtig.' }; }
      btns[sel].classList.add('err');
      return { status: 'err', fraction: 0, errs: [o.fehlertyp || 'auswahl'], msg: o.feedback || 'Diese Antwort ist nicht richtig.' };
    },
    reveal() { opts.forEach((o, j) => { if (o.richtig) btns[j].classList.add('ok'); }); },
    lock() { locked = true; btns.forEach((b) => { b.disabled = true; }); },
    key(e) {
      const n = Number(e.key);
      if (n >= 1 && n <= opts.length) { pick(n - 1); return true; }
      return false;
    },
  };
}

export function createMehrfach(task) {
  const opts = prepare(task);
  const on = new Set();
  let locked = false;
  const { wrap, btns } = optionButtons(opts, { multi: true, onPick: toggle });
  function toggle(i) {
    if (locked) return;
    if (on.has(i)) on.delete(i); else on.add(i);
    btns[i].classList.toggle('sel', on.has(i));
    btns[i].setAttribute('aria-checked', String(on.has(i)));
  }
  const hint = h('p', { class: 'small muted' }, 'Mehrere Antworten können richtig sein.');
  return {
    el: h('div', {}, hint, wrap),
    check() {
      if (!on.size) return { status: 'incomplete', msg: 'Bitte mindestens eine Antwort wählen.' };
      btns.forEach((b) => b.classList.remove('ok', 'err'));
      let right = 0; const msgs = [];
      opts.forEach((o, i) => {
        const chosen = on.has(i);
        if (chosen === !!o.richtig) right++;
        if (chosen && !o.richtig) { btns[i].classList.add('err'); if (o.feedback) msgs.push(o.feedback); }
        if (chosen && o.richtig) btns[i].classList.add('ok');
      });
      const ok = right === opts.length;
      const missing = opts.filter((o, i) => o.richtig && !on.has(i)).length;
      if (ok) return { status: 'ok', fraction: 1, errs: [], msg: 'Richtig – alle zutreffenden Antworten gewählt.' };
      let msg = msgs.join(' ');
      if (missing) msg += (msg ? ' ' : '') + `Es ${missing === 1 ? 'fehlt noch eine zutreffende Antwort' : `fehlen noch ${missing} zutreffende Antworten`}.`;
      return { status: 'err', fraction: right / opts.length, errs: ['auswahl'], msg: msg || 'Noch nicht ganz richtig.' };
    },
    reveal() { opts.forEach((o, j) => { btns[j].classList.toggle('ok', !!o.richtig); btns[j].classList.remove('err'); }); },
    lock() { locked = true; btns.forEach((b) => { b.disabled = true; }); },
    key(e) {
      const n = Number(e.key);
      if (n >= 1 && n <= opts.length) { toggle(n - 1); return true; }
      return false;
    },
  };
}

export function createWahrFalsch(task) {
  let wf = null; // true/false
  let locked = false;
  const bw = h('button', { class: 'btn', type: 'button', onclick: () => setWf(true) }, 'Wahr (W)');
  const bf = h('button', { class: 'btn', type: 'button', onclick: () => setWf(false) }, 'Falsch (F)');
  const seg = h('div', { class: 'row' }, bw, bf);
  const statement = h('div', { class: 'callout info rich', html: richToHtml(task.aussage || '') });
  let reason = null;
  let reasons = null;
  if (task.begruendungen) {
    reasons = createAuswahl({ optionen: task.begruendungen, mischen: task.mischen });
  }
  function setWf(v) {
    if (locked) return;
    wf = v;
    bw.classList.toggle('primary', v === true);
    bf.classList.toggle('primary', v === false);
  }
  const el = h('div', { class: 'stack' }, task.aussage ? statement : null, seg,
    reasons ? h('div', {}, h('p', { class: 'small' }, h('strong', 'Begründung:'), ' Wähle die passende Begründung.'), reasons.el) : null);
  return {
    el,
    check() {
      if (wf === null) return { status: 'incomplete', msg: 'Bitte „Wahr“ oder „Falsch“ wählen.' };
      let rr = null;
      if (reasons) {
        rr = reasons.check();
        if (rr.status === 'incomplete') return { status: 'incomplete', msg: 'Bitte auch eine Begründung wählen.' };
      }
      const okWf = wf === task.richtig;
      bw.classList.remove('ok', 'err'); bf.classList.remove('ok', 'err');
      (wf ? bw : bf).classList.add(okWf ? 'ok' : 'err');
      const okR = !rr || rr.status === 'ok';
      if (okWf && okR) return { status: 'ok', fraction: 1, errs: [], msg: task.feedbackRichtig || 'Richtig.' };
      const msgs = [];
      if (!okWf) msgs.push(task.feedbackFalsch || 'Die Einschätzung „wahr/falsch“ stimmt nicht.');
      if (!okR) msgs.push(rr.msg);
      return { status: 'err', fraction: (okWf ? 0.5 : 0) + (okR && rr ? 0.5 : 0), errs: ['auswahl'], msg: msgs.join(' ') };
    },
    reveal() {
      (task.richtig ? bw : bf).classList.add('ok');
      reasons?.reveal();
    },
    lock() { locked = true; bw.disabled = true; bf.disabled = true; reasons?.lock(); },
    key(e) {
      if (e.key === 'w' || e.key === 'W') { setWf(true); return true; }
      if (e.key === 'f' || e.key === 'F') { setWf(false); return true; }
      return reasons ? reasons.key(e) : false;
    },
  };
}
