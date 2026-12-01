/**
 * Zahlenfeld für Tablet und PC:
 *  - inputmode="decimal" (Ziffernblock auf dem Tablet), Komma UND Punkt erlaubt
 *  - eigene ±-Taste, weil die Samsung-Tastatur bei "decimal" oft kein Minus zeigt
 *  - Einheitenauswahl derselben Dimension (Umrechnung beim Prüfen)
 *  - Enter löst „Prüfen“ aus
 */
import { h } from './dom.js';
import { texHtml, richInlineHtml } from './rich.js';
import { unitsOf } from '../tasks/units.js';
import { parseNumber } from '../tasks/check.js';

export function numField(field, { onEnter } = {}) {
  const id = 'f-' + Math.random().toString(36).slice(2, 9);
  const input = h('input', {
    type: 'text', id, inputmode: 'decimal', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false',
    enterkeyhint: 'done', 'aria-label': field.labelText || field.id, placeholder: '0,00',
  });
  const pm = h('button', {
    class: 'btn pm', type: 'button', title: 'Vorzeichen wechseln', 'aria-label': 'Vorzeichen wechseln',
    onclick: () => {
      const v = input.value.trim();
      input.value = v.startsWith('-') || v.startsWith('−') ? v.slice(1) : '-' + v;
      input.focus();
    },
  }, '±');
  const units = unitsOf(field.dim);
  const sel = units.length > 1
    ? h('select', { 'aria-label': 'Einheit' }, units.map((u) => h('option', { value: u, selected: u === field.einheit }, u)))
    : h('span', { class: 'unit', style: { alignSelf: 'center', minWidth: '40px' } }, field.einheit);
  const fb = h('div', { class: 'fb', 'aria-live': 'polite' });
  const lbl = h('label', { class: 'lbl', for: id, html: field.label ? texHtml(field.label) : '' });
  const wrap = h('div', { class: 'field' }, lbl, h('div', { class: 'numrow' }, input, pm, sel), fb);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); onEnter?.(); }
  });
  return {
    el: wrap,
    input,
    read() {
      const unit = sel.tagName === 'SELECT' ? sel.value : field.einheit;
      return { ...parseNumber(input.value), unit, raw: input.value };
    },
    setState(state, msg) {
      wrap.classList.remove('ok', 'err');
      if (state) wrap.classList.add(state);
      fb.className = 'fb' + (state ? ' ' + state : '');
      // Hinweise können Formeln ($…$) enthalten – gesetzt statt als Rohtext
      fb.innerHTML = richInlineHtml(msg);
    },
    lock(on = true) {
      input.readOnly = on; pm.disabled = on;
      if (sel.tagName === 'SELECT') sel.disabled = on;
    },
    focus() { input.focus(); },
  };
}
