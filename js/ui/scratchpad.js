/**
 * Skizzenblock: einblendbare Zeichenfläche je Aufgabe (S Pen, Finger, Maus).
 *  - Pointer Events mit Druckstärke (S Pen)
 *  - „Nur Stift“: Berührungen mit dem Handballen werden ignoriert
 *  - Striche werden als Vektordaten gespeichert (klein, beliebig skalierbar)
 */
import { h, icon } from './dom.js';
import { store, getSketch, saveSketch, setSetting } from '../state/store.js';

const COLORS = ['#16202b', '#1d4ed8', '#c2410c', '#15803d'];
let current = null; // nur ein Skizzenblock gleichzeitig

export function isScratchOpen() { return !!current; }

export function closeScratch() {
  if (current) current.close();
}

export function openScratch(taskId, title = '') {
  if (current) { const same = current.taskId === taskId; current.close(); if (same) return; }
  const rec = getSketch(taskId);
  let strokes = rec ? structuredClone(rec.strokes) : [];
  let color = COLORS[0];
  let eraser = false;
  let penSeen = false;
  let drawing = null;

  const canvas = h('canvas', { 'aria-label': 'Zeichenfläche' });
  const tools = h('div', { class: 'scratch-tools' });
  const panel = h('div', { class: 'scratch', role: 'dialog', 'aria-label': 'Skizzenblock' }, tools, canvas);
  const ctx = canvas.getContext('2d');

  const btn = (name, label, fn, on = false) => {
    const b = h('button', { class: ['icon-btn', on && 'on'], title: label, 'aria-label': label, onclick: fn }, icon(name, 22));
    return b;
  };
  const colorBtns = COLORS.map((c, i) => {
    const b = h('button', { class: ['icon-btn', i === 0 && 'on'], title: 'Farbe', 'aria-label': `Farbe ${i + 1}`, onclick: () => {
      color = c; eraser = false; colorBtns.forEach((x) => x.classList.remove('on')); b.classList.add('on'); eraserBtn.classList.remove('on');
    } }, h('span', { class: 'color', style: { background: c } }));
    return b;
  });
  const eraserBtn = btn('eraser', 'Radierer', () => { eraser = !eraser; eraserBtn.classList.toggle('on', eraser); });
  const penBox = h('input', { type: 'checkbox', checked: store.settings.penOnly, onchange: (e) => setSetting('penOnly', e.target.checked) });
  tools.append(
    h('strong', { class: 'small', style: { marginRight: '6px' } }, 'Skizzenblock'),
    ...colorBtns, eraserBtn,
    btn('undo', 'Rückgängig', () => { strokes.pop(); redraw(); persist(); }),
    btn('trash', 'Alles löschen', () => { if (confirm('Skizze dieser Aufgabe löschen?')) { strokes = []; redraw(); persist(); } }),
    h('label', { class: 'small row', style: { gap: '4px', minHeight: '48px' } }, penBox, 'nur Stift'),
    h('span', { class: 'sep' }),
    h('span', { class: 'small muted' }, title),
    btn('close', 'Skizzenblock schließen', () => close()),
  );

  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redraw();
  }
  function drawStroke(st) {
    if (!st.p.length) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = st.e ? 'destination-out' : 'source-over';
    ctx.strokeStyle = st.c;
    for (let i = 1; i < st.p.length; i++) {
      const [x0, y0, p0] = st.p[i - 1], [x1, y1, p1] = st.p[i];
      ctx.lineWidth = st.e ? 22 : 1.2 + 2.8 * ((p0 + p1) / 2);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    if (st.p.length === 1) { const [x, y] = st.p[0]; ctx.fillStyle = st.c; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
  }
  function redraw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const st of strokes) drawStroke(st);
  }
  let saveTimer = null;
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveSketch(taskId, strokes), 300);
  }
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pressure && e.pressure > 0 ? e.pressure : 0.5]; };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'pen') penSeen = true;
    if (e.pointerType === 'touch' && (store.settings.penOnly || penSeen)) return; // Handballen
    canvas.setPointerCapture(e.pointerId);
    drawing = { id: e.pointerId, st: { c: color, e: eraser, p: [pos(e)] } };
    strokes.push(drawing.st);
    drawStroke(drawing.st);
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing || drawing.id !== e.pointerId) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ce of evs) drawing.st.p.push(pos(ce));
    const p = drawing.st.p;
    drawStroke({ ...drawing.st, p: p.slice(-evs.length - 1) });
    e.preventDefault();
  });
  const end = (e) => {
    if (!drawing || drawing.id !== e.pointerId) return;
    // Koordinaten auf eine Nachkommastelle runden (Speichergröße)
    drawing.st.p = drawing.st.p.map(([x, y, p]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(p * 100) / 100]);
    drawing = null;
    persist();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  const onKey = (e) => { if (e.key === 'Escape') close(); };
  function close() {
    clearTimeout(saveTimer);
    saveSketch(taskId, strokes);
    window.removeEventListener('resize', resize);
    document.removeEventListener('keydown', onKey);
    panel.remove();
    current = null;
  }

  document.getElementById('overlay-root').appendChild(panel);
  window.addEventListener('resize', resize);
  document.addEventListener('keydown', onKey);
  requestAnimationFrame(resize);
  current = { taskId, close };
  return current;
}
