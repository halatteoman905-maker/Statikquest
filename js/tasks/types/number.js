/**
 * Zahlenaufgaben: ein oder mehrere Felder mit Einheit und Toleranz.
 * Fehlerhinweise je Feld (Vorzeichen, Einheit, Faktor, Winkelbezug, typische Fehlantworten).
 */
import { h } from '../../ui/dom.js';
import { numField } from '../../ui/numinput.js';
import { checkField, fmtSoll } from '../check.js';
import { fmt, autoDigits } from '../../ui/format.js';

export function createZahl(task, ctx) {
  const fields = task.felder.map((f) => ({ f, ui: numField(f, { onEnter: ctx.onEnter }) }));
  const okSet = new Set();
  const el = h('div', { class: 'fields' }, fields.map((x) => x.ui.el));
  return {
    el,
    check() {
      const errs = []; const msgs = [];
      let incomplete = null;
      for (const { f, ui } of fields) {
        if (okSet.has(f.id)) continue;
        const r = ui.read();
        if (!r.ok) { ui.setState('err', r.msg); incomplete = incomplete || r.msg; }
      }
      if (incomplete) return { status: 'incomplete', msg: incomplete };
      let right = 0;
      for (const { f, ui } of fields) {
        if (okSet.has(f.id)) { right++; continue; }
        const r = ui.read();
        const res = checkField(f, r.value, r.unit);
        if (res.ok) { right++; okSet.add(f.id); ui.setState('ok', 'Richtig.'); if (!ctx.boss) ui.lock(); }
        else { ui.setState('err', res.msg); errs.push(res.typ); msgs.push(res.msg); }
      }
      if (right === fields.length) return { status: 'ok', fraction: 1, errs: [], msg: fields.length > 1 ? 'Alle Werte richtig.' : 'Richtig.' };
      const msg = fields.length > 1 ? `${right} von ${fields.length} Werten richtig.` : msgs[0];
      return { status: 'err', fraction: right / fields.length, errs, msg };
    },
    reveal() {
      for (const { f, ui } of fields) {
        if (!okSet.has(f.id)) {
          ui.input.value = fmt(f.wert, f.stellen ?? autoDigits(f.wert));
          ui.setState('ok', `Lösung: ${fmtSoll(f)}`);
        }
        ui.lock();
      }
    },
    lock() { fields.forEach((x) => x.ui.lock()); },
    focus() { fields.find((x) => !okSet.has(x.f.id))?.ui.focus(); },
  };
}
