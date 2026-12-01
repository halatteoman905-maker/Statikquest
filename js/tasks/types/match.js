/**
 * Zuordnen (z. B. Lagertyp ↔ Wertigkeit) und Sortieren (z. B. Lösungsschritte ordnen).
 * Bedienung per Antippen (Finger/Stift/Maus); Sortieren zusätzlich per Ziehen oder ▲/▼.
 */
import { h, icon, shuffle } from '../../ui/dom.js';
import { richToHtml } from '../../ui/rich.js';

const TAG_COLORS = ['#1e4fbf', '#c2410c', '#15803d', '#7c3aed', '#b45309', '#0e7490', '#be185d', '#4d7c0f'];

export function createZuordnen(task) {
  const left = task.paare.map((p, i) => ({ text: p.links, i }));
  const right = shuffle(task.paare.map((p, i) => ({ text: p.rechts, i })));
  const pairs = new Map(); // linker Index -> Index in right[]
  let selLeft = null;
  let locked = false;
  const lBtns = left.map((l, li) => h('button', { class: 'chip', type: 'button', onclick: () => pickLeft(li) },
    h('span', { class: 'tag', style: { background: 'var(--line)' } }, String(li + 1)), h('span', { class: 'rich', html: richToHtml(l.text) })));
  const rBtns = right.map((r, ri) => h('button', { class: 'chip', type: 'button', onclick: () => pickRight(ri) },
    h('span', { class: 'tag', style: { background: 'transparent' } }, ''), h('span', { class: 'rich', html: richToHtml(r.text) })));
  function paint() {
    lBtns.forEach((b, li) => {
      b.classList.toggle('sel', selLeft === li);
      b.firstChild.style.background = pairs.has(li) ? TAG_COLORS[li % TAG_COLORS.length] : 'var(--line)';
    });
    rBtns.forEach((b, ri) => {
      const li = [...pairs.entries()].find(([, r]) => r === ri)?.[0];
      b.firstChild.textContent = li === undefined ? '' : String(li + 1);
      b.firstChild.style.background = li === undefined ? 'transparent' : TAG_COLORS[li % TAG_COLORS.length];
    });
  }
  function pickLeft(li) { if (locked) return; selLeft = selLeft === li ? null : li; paint(); }
  function pickRight(ri) {
    if (locked) return;
    if (selLeft === null) {
      // Ohne Auswahl links: nächstes freies linkes Element nehmen
      selLeft = left.findIndex((_, li) => !pairs.has(li));
      if (selLeft < 0) selLeft = null;
      if (selLeft === null) return;
    }
    for (const [l, r] of pairs) if (r === ri) pairs.delete(l);
    pairs.set(selLeft, ri);
    const next = left.findIndex((_, li) => !pairs.has(li));
    selLeft = next >= 0 ? next : null;
    paint();
  }
  const el = h('div', {},
    h('p', { class: 'small muted' }, 'Tippe links einen Begriff an und danach rechts das passende Gegenstück.'),
    h('div', { class: 'match' }, h('div', { class: 'col' }, lBtns), h('div', { class: 'col' }, rBtns)));
  selLeft = 0; paint();
  return {
    el,
    check() {
      if (pairs.size < left.length) return { status: 'incomplete', msg: 'Bitte alle Begriffe zuordnen.' };
      let right_ = 0;
      lBtns.forEach((b, li) => {
        const ok = right[pairs.get(li)].i === li;
        if (ok) right_++;
        b.classList.toggle('ok', ok); b.classList.toggle('err', !ok);
      });
      if (right_ === left.length) return { status: 'ok', fraction: 1, errs: [], msg: 'Alle Zuordnungen richtig.' };
      return { status: 'err', fraction: right_ / left.length, errs: ['zuordnung'], msg: `${right_} von ${left.length} Zuordnungen richtig. Rot markierte bitte neu zuordnen.` };
    },
    reveal() {
      left.forEach((_, li) => pairs.set(li, right.findIndex((r) => r.i === li)));
      paint(); lBtns.forEach((b) => { b.classList.add('ok'); b.classList.remove('err'); });
    },
    lock() { locked = true; [...lBtns, ...rBtns].forEach((b) => { b.disabled = true; }); },
  };
}

export function createSortieren(task) {
  let order = shuffle(task.elemente.map((t, i) => ({ t, i })));
  // nicht zufällig schon richtig
  if (order.every((o, k) => o.i === k)) order = [...order.slice(1), order[0]];
  let locked = false;
  const list = h('ol', { class: 'sortlist' });
  function move(from, to) {
    if (locked || to < 0 || to >= order.length) return;
    const [x] = order.splice(from, 1);
    order.splice(to, 0, x);
    paint();
  }
  function paint() {
    list.replaceChildren(...order.map((o, k) => {
      const li = h('li', { class: 'sortitem', dataset: { k } },
        h('span', { class: 'grip', 'aria-hidden': 'true' }, '⠿'),
        h('span', { class: 'txt rich', html: richToHtml(o.t) }),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'nach oben', onclick: () => move(k, k - 1) }, icon('arrow-up')),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'nach unten', onclick: () => move(k, k + 1) }, icon('arrow-down')));
      enableDrag(li, k);
      return li;
    }));
  }
  function enableDrag(li, k) {
    const grip = li.querySelector('.grip');
    grip.addEventListener('pointerdown', (e) => {
      if (locked) return;
      e.preventDefault();
      li.classList.add('dragging');
      grip.setPointerCapture(e.pointerId);
      const items = [...list.children];
      const y0 = e.clientY;
      // Neue Position = Anzahl der übrigen Einträge, deren Mitte oberhalb des Zeigers liegt
      const onMove = (ev) => {
        li.style.transform = `translateY(${ev.clientY - y0}px)`;
        let idx = 0;
        items.forEach((it, j) => {
          if (j === k) return;
          const r = it.getBoundingClientRect();
          if (ev.clientY > r.top + r.height / 2) idx++;
        });
        li.dataset.target = String(idx);
      };
      const onUp = () => {
        grip.removeEventListener('pointermove', onMove);
        grip.removeEventListener('pointerup', onUp);
        grip.removeEventListener('pointercancel', onUp);
        li.classList.remove('dragging');
        li.style.transform = '';
        const t = li.dataset.target !== undefined ? Number(li.dataset.target) : k;
        if (t !== k) move(k, t);
      };
      grip.addEventListener('pointermove', onMove);
      grip.addEventListener('pointerup', onUp);
      grip.addEventListener('pointercancel', onUp);
    });
  }
  paint();
  return {
    el: h('div', {}, h('p', { class: 'small muted' }, 'Bringe die Einträge in die richtige Reihenfolge (ziehen oder ▲/▼).'), list),
    check() {
      let right = 0;
      [...list.children].forEach((li, k) => {
        const ok = order[k].i === k;
        if (ok) right++;
        li.classList.toggle('ok', ok); li.classList.toggle('err', !ok);
      });
      if (right === order.length) return { status: 'ok', fraction: 1, errs: [], msg: 'Die Reihenfolge stimmt.' };
      return { status: 'err', fraction: right / order.length, errs: ['reihenfolge'], msg: `${right} von ${order.length} Einträgen stehen an der richtigen Stelle.` };
    },
    reveal() { order = task.elemente.map((t, i) => ({ t, i })); paint(); [...list.children].forEach((li) => li.classList.add('ok')); },
    lock() { locked = true; list.querySelectorAll('button').forEach((b) => { b.disabled = true; }); },
  };
}
