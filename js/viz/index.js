/**
 * Interaktive Visualisierungen für Lektionen (Schieberegler → Skizze ändert sich live).
 *   kraftzerlegung – Kraft R, Winkel α zur z-Achse (Skript Abb. 1-16) → R_x, R_z mit Vorzeichen
 *   kraefteplan    – 2–3 Kräfte: Lageplan und Kräfteplan, Reihenfolge wählbar
 *   zerlegung      – Kraft F in zwei vorgegebene Richtungen zerlegen (Parallelogramm)
 */
import { h } from '../ui/dom.js';
import { renderSketch } from '../ui/sketch.js';
import { fmt } from '../ui/format.js';
import { texHtml } from '../ui/rich.js';

const RAD = Math.PI / 180;

function slider(label, min, max, stepv, value, unit, onInput) {
  const out = h('span', { class: 'readout' });
  const inp = h('input', { type: 'range', min, max, step: stepv, value, 'aria-label': label });
  const set = () => { out.textContent = `${fmt(Number(inp.value), 1)} ${unit}`; onInput(Number(inp.value)); };
  inp.addEventListener('input', set);
  const row = h('div', { class: 'ctrl' }, h('label', { html: texHtml(label) }), inp, out);
  return { row, init: set, input: inp };
}

function vizShell(title) {
  const fig = h('div', { class: 'task-figure' });
  const ctrls = h('div', { class: 'stack' });
  const read = h('div', { class: 'callout info small rich' });
  const el = h('div', { class: 'viz card flat' }, h('strong', title), fig, ctrls, read);
  return { el, fig, ctrls, read };
}

/* ---------- Kraftzerlegung ---------- */
function kraftzerlegung() {
  const v = vizShell('Ausprobieren: Kraft in Komponenten zerlegen');
  const st = { R: 50, a: 35 };
  const O = [260, 170];
  function draw() {
    const th = 90 - st.a; // Bildschirmwinkel; α von +z in Richtung +x
    const Rx = st.R * Math.sin(st.a * RAD), Rz = st.R * Math.cos(st.a * RAD);
    const k = 2.2;
    const tip = [O[0] + Rx * k, O[1] + Rz * k];
    const el = [
      { t: 'ks', bei: [40, 40] },
      { t: 'linie', von: [O[0] - 200, O[1]], nach: [O[0] + 200, O[1]], stil: 'hilf' },
      { t: 'linie', von: [O[0], O[1] - 150], nach: [O[0], O[1] + 150], stil: 'hilf' },
      { t: 'linie', von: [tip[0], O[1]], nach: tip, stil: 'hilf' },
      { t: 'linie', von: [O[0], tip[1]], nach: tip, stil: 'hilf' },
    ];
    if (Math.abs(Rx) > 1) el.push({ t: 'kraft', an: O, winkel: Rx > 0 ? 0 : 180, laenge: Math.abs(Rx) * k, modus: 'weg', art: 'neutral', label: `R_x = ${fmt(Rx, 1)}`, lan: 'spitze' });
    if (Math.abs(Rz) > 1) el.push({ t: 'kraft', an: O, winkel: Rz > 0 ? 90 : 270, laenge: Math.abs(Rz) * k, modus: 'weg', art: 'neutral', label: `R_z = ${fmt(Rz, 1)}`, lan: 'spitze' });
    el.push({ t: 'kraft', an: O, winkel: th, laenge: st.R * k, modus: 'weg', art: 'res', label: `R = ${fmt(st.R, 0)} kN`, lan: 'spitze' });
    if (st.a > 2 && st.a < 358) el.push({ t: 'winkel', bei: O, von: Math.min(90, th), bis: Math.max(90, th), r: 46, text: `α = ${fmt(st.a, 0)}°` });
    el.push({ t: 'punkt', bei: O });
    v.fig.replaceChildren(renderSketch({ breite: 520, hoehe: 340, titel: 'Kraftzerlegung', elemente: el }));
    v.read.innerHTML = `${texHtml(`R_x = R\\sin\\alpha = ${fmt(st.R, 0)}\\cdot\\sin ${fmt(st.a, 0)}° = ${fmt(Rx, 2).replace(',', '{,}')}\\,\\text{kN}`)}<br>${texHtml(`R_z = R\\cos\\alpha = ${fmt(st.R, 0)}\\cdot\\cos ${fmt(st.a, 0)}° = ${fmt(Rz, 2).replace(',', '{,}')}\\,\\text{kN}`)}<br>`
      + `Zeigt die Komponente nach rechts bzw. unten, ist sie positiv; nach links bzw. oben negativ. α wird wie im Skript (Abb. 1-16) von der z-Achse aus gemessen.`;
  }
  const s1 = slider('R\\;[\\text{kN}]', 10, 80, 1, st.R, 'kN', (x) => { st.R = x; draw(); });
  const s2 = slider('\\alpha\\;[°]', 0, 359, 1, st.a, '°', (x) => { st.a = x; draw(); });
  v.ctrls.append(s1.row, s2.row);
  s1.init(); s2.init();
  return v.el;
}

/* ---------- Kräfteplan ---------- */
function kraefteplan(opts) {
  const v = vizShell('Ausprobieren: Lageplan und Kräfteplan');
  const forces = (opts.kraefte || [{ F: 30, w: -30 }, { F: 40, w: -60 }, { F: 20, w: 20 }]).map((f) => ({ ...f }));
  let order = forces.map((_, i) => i);
  const A = [130, 180], P = [370, 260];
  const k = 2.1;
  function draw() {
    let Rx = 0, Rz = 0;
    forces.forEach((f) => { Rx += f.F * Math.cos(f.w * RAD); Rz += f.F * Math.sin(f.w * RAD); });
    const R = Math.hypot(Rx, Rz), wR = Math.atan2(Rz, Rx) / RAD;
    const el = [
      { t: 'text', bei: [A[0], 24], text: 'Lageplan', klasse: 'klein' },
      { t: 'text', bei: [P[0], 24], text: 'Kräfteplan', klasse: 'klein' },
      { t: 'linie', von: [250, 30], nach: [250, 330], stil: 'hilf' },
    ];
    forces.forEach((f, i) => el.push({ t: 'kraft', an: A, winkel: f.w, laenge: f.F * k * 0.8, modus: 'weg', label: `F_${i + 1}`, lan: 'spitze' }));
    el.push({ t: 'punkt', bei: A, label: 'A', lpos: [-12, 12] });
    // Krafteck
    let cur = P;
    for (const i of order) {
      const f = forces[i];
      el.push({ t: 'kraft', an: cur, winkel: f.w, laenge: f.F * k * 0.8, modus: 'weg', label: `F_${i + 1}`, lan: 'mitte' });
      cur = [cur[0] + f.F * k * 0.8 * Math.cos(f.w * RAD), cur[1] + f.F * k * 0.8 * Math.sin(f.w * RAD)];
    }
    if (R > 1) el.push({ t: 'kraft', an: P, winkel: wR, laenge: R * k * 0.8, modus: 'weg', art: 'res', label: 'R', lan: 'mitte', lseite: 'andere' });
    el.push({ t: 'punkt', bei: P, label: '(A)', lpos: [-16, 12] }, { t: 'punkt', bei: cur, label: '(E)', lpos: [14, 4] });
    v.fig.replaceChildren(renderSketch({ breite: 600, hoehe: 340, titel: 'Lage- und Kräfteplan', elemente: el }));
    const beta = Math.atan2(-Rz, Rx) / RAD;
    v.read.innerHTML = `${texHtml(`R_x = \\Sigma F_{ix} = ${fmt(Rx, 2).replace(',', '{,}')}\\,\\text{kN},\\quad R_z = \\Sigma F_{iz} = ${fmt(Rz, 2).replace(',', '{,}')}\\,\\text{kN}`)}<br>${texHtml(`R = ${fmt(R, 2).replace(',', '{,}')}\\,\\text{kN}`)} · Richtung ${fmt(beta, 1)}° gegen die Horizontale (positiv = nach oben).<br>Die Resultierende geht im Kräfteplan vom Anfangspunkt (A) zum Endpunkt (E) – unabhängig von der Reihenfolge.`;
  }
  forces.forEach((f, i) => {
    const s1 = slider(`F_${i + 1}\\;[\\text{kN}]`, 0, 60, 1, f.F, 'kN', (x) => { f.F = x; draw(); });
    const s2 = slider(`\\text{Richtung } F_${i + 1}`, -180, 180, 5, -f.w, '° (zur Horizontalen, + = nach oben)', (x) => { f.w = -x; draw(); });
    v.ctrls.append(s1.row, s2.row);
  });
  const orders = [[0, 1, 2], [1, 0, 2], [2, 1, 0]].map((o) => o.filter((i) => i < forces.length));
  const seg = h('div', { class: 'seg' }, orders.map((o, j) => h('button', { class: j === 0 ? 'on' : '', onclick: (e) => {
    order = o; seg.querySelectorAll('button').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); draw();
  } }, 'Reihenfolge ' + o.map((i) => `F${i + 1}`).join(', '))));
  v.ctrls.append(seg);
  draw();
  return v.el;
}

/* ---------- Zerlegung in zwei Richtungen ---------- */
function zerlegung() {
  const v = vizShell('Ausprobieren: Zerlegung in zwei Richtungen');
  const st = { F: 40, bF: 35, b1: 20, b2: 45 };
  const P = [150, 250];
  const k = 3;
  function draw() {
    const e1 = [Math.cos(-st.b1 * RAD), Math.sin(-st.b1 * RAD)], e2 = [Math.cos(-st.b2 * RAD), Math.sin(-st.b2 * RAD)];
    const Fv = [st.F * Math.cos(-st.bF * RAD), st.F * Math.sin(-st.bF * RAD)];
    const det = e1[0] * e2[1] - e1[1] * e2[0];
    const el = [
      { t: 'linie', von: P, nach: [P[0] + 300, P[1]], stil: 'hilf' },
      { t: 'linie', von: [P[0] - 120 * e1[0], P[1] - 120 * e1[1]], nach: [P[0] + 330 * e1[0], P[1] + 330 * e1[1]], stil: 'strichpunkt' },
      { t: 'linie', von: [P[0] - 120 * e2[0], P[1] - 120 * e2[1]], nach: [P[0] + 260 * e2[0], P[1] + 260 * e2[1]], stil: 'strichpunkt' },
    ];
    let txt = '';
    if (Math.abs(det) < 0.05) {
      txt = 'Die beiden Wirkungslinien sind (fast) parallel – dann ist die Zerlegung nicht möglich.';
    } else {
      const F1 = (Fv[0] * e2[1] - Fv[1] * e2[0]) / det;
      const F2 = (e1[0] * Fv[1] - e1[1] * Fv[0]) / det;
      const A1 = [P[0] + F1 * k * e1[0], P[1] + F1 * k * e1[1]];
      const tip = [P[0] + Fv[0] * k, P[1] + Fv[1] * k];
      el.push({ t: 'linie', von: A1, nach: tip, stil: 'hilf' });
      el.push({ t: 'linie', von: [P[0] + F2 * k * e2[0], P[1] + F2 * k * e2[1]], nach: tip, stil: 'hilf' });
      if (Math.abs(F1) > 0.5) el.push({ t: 'kraft', an: P, winkel: F1 >= 0 ? -st.b1 : 180 - st.b1, laenge: Math.abs(F1) * k, modus: 'weg', art: 'neutral', label: `F_1 = ${fmt(F1, 1)}`, lan: 'spitze' });
      if (Math.abs(F2) > 0.5) el.push({ t: 'kraft', an: P, winkel: F2 >= 0 ? -st.b2 : 180 - st.b2, laenge: Math.abs(F2) * k, modus: 'weg', art: 'neutral', label: `F_2 = ${fmt(F2, 1)}`, lan: 'spitze' });
      txt = `${texHtml(`F_1 = ${fmt(F1, 2).replace(',', '{,}')}\\,\\text{kN},\\quad F_2 = ${fmt(F2, 2).replace(',', '{,}')}\\,\\text{kN}`)}<br>` +
        (F1 < 0 || F2 < 0 ? 'Liegt F <strong>außerhalb</strong> des Winkels zwischen den Wirkungslinien, zeigt eine Teilkraft entgegen der angenommenen Richtung (negativer Wert).' : 'Liegt F zwischen den Wirkungslinien, sind beide Teilkräfte positiv. Die Seiten des Parallelogramms sind die Teilkräfte.');
    }
    el.push({ t: 'kraft', an: P, winkel: -st.bF, laenge: st.F * k, modus: 'weg', label: `F = ${fmt(st.F, 0)} kN`, lan: 'spitze' }, { t: 'punkt', bei: P });
    v.fig.replaceChildren(renderSketch({ breite: 560, hoehe: 320, titel: 'Zerlegung', elemente: el }));
    v.read.innerHTML = txt;
  }
  [['F\\;[\\text{kN}]', 'F', 10, 60, 1, 'kN'], ['\\beta_F', 'bF', 0, 170, 1, '°'], ['\\beta_1', 'b1', 0, 170, 1, '°'], ['\\beta_2', 'b2', 0, 170, 1, '°']].forEach(([l, key, a, b, s, u]) => {
    const sl = slider(l, a, b, s, st[key], u, (x) => { st[key] = x; draw(); });
    v.ctrls.append(sl.row);
    sl.init();
  });
  return v.el;
}

const VIZ = { kraftzerlegung, kraefteplan, zerlegung };

export function createViz(id, opts) {
  const f = VIZ[id];
  if (!f) return h('p', { class: 'small muted' }, `(Visualisierung ${id} nicht vorhanden)`);
  return f(opts);
}
