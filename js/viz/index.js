/**
 * Interaktive Visualisierungen für Lektionen (Schieberegler → Skizze ändert sich live).
 *   kraftzerlegung – Kraft R, Winkel α zur z-Achse (Skript Abb. 1-16) → R_x, R_z mit Vorzeichen
 *   kraefteplan    – 2–3 Kräfte: Lageplan und Kräfteplan, Reihenfolge wählbar
 *   zerlegung      – Kraft F in zwei vorgegebene Richtungen zerlegen (Parallelogramm)
 *   kippen         – lose aufgelegtes Brett: Last P und Hebelarm ändern → A, B, Lage von R, Kippen
 *   balance        – Stab aus vier Teilen auf dem Finger: Schwerpunkt, Moment um den Finger (Abb. 4-1/4-2)
 *   auflager       – wandernde Einzellast auf dem Einfeldträger → A_z, B_z
 *   zustandslinien – Einzellast, Streckenlast mit Kragarm oder Einzelmoment → V- und M-Linie live (Kap. 6)
 *   dreigelenk     – Rahmen unter Gleichlast: Gelenk in Riegelmitte, in der Ecke oder Fest-/Loslager; Höhe h → M-Linie (Kap. 7)
 *   spannung       – Rechteckquerschnitt unter N und M: Spannungsverlauf und Nulllinie; Fundament: Kern und klaffende Fuge (Kap. 8)
 */
import { h } from '../ui/dom.js';
import { renderSketch } from '../ui/sketch.js';
import { fmt } from '../ui/format.js';
import { texHtml } from '../ui/rich.js';
import { analysiere } from '../statik/balken.js';
import { zustandslinienSkizze } from '../statik/zeichnen.js';
import { analysiereRahmen } from '../statik/rahmen.js';
import { rahmenLayout, systemElemente, linieElemente } from '../statik/rahmenzeichnen.js';
import { bodenpressung } from '../statik/spannung.js';
import { querschnittSkizze, fugeSkizze } from '../statik/spannungzeichnen.js';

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

/* ---------- Kippen eines lose aufgelegten Bretts (Skript 3.4/3.5, Übungsskript 2.1 Bsp. 2) ---------- */
function kippen(opts = {}) {
  const v = vizShell('Ausprobieren: Wann kippt das Brett?');
  const G = opts.G ?? 10, g = opts.g ?? 2, sp = opts.s ?? 4, o1 = 1, o2 = 3.2;
  const st = { P: 4, c: 2.5 };
  const k = 52, x0 = 40, y0 = 150;
  const X = (x) => x0 + x * k;
  function draw() {
    const A = (G * (sp - g) - st.P * st.c) / sp;
    const B = G + st.P - A;
    const R = G + st.P, eR = (G * g + st.P * (sp + st.c)) / R; // ab A
    const kippt = A < -1e-9;
    // beim Kippen das Brett sichtbar um B drehen
    const th = kippt ? 6 * RAD : 0;
    const Bp = [X(o1 + sp), y0];
    const rot = (x, y) => [Bp[0] + (x - Bp[0]) * Math.cos(th) - (y - Bp[1]) * Math.sin(th), Bp[1] + (x - Bp[0]) * Math.sin(th) + (y - Bp[1]) * Math.cos(th)];
    const L = o1 + sp + o2;
    const board = [rot(X(0), y0 - 8), rot(X(L), y0 - 8), rot(X(L), y0), rot(X(0), y0)];
    const at = (x) => rot(X(x), y0 - 8);
    const el = [
      { t: 'koerper', punkte: board },
      { t: 'koerper', punkte: [[X(o1), y0], [X(o1) - 13, y0 + 22], [X(o1) + 13, y0 + 22]], leer: true },
      { t: 'koerper', punkte: [[X(o1 + sp), y0], [X(o1 + sp) - 13, y0 + 22], [X(o1 + sp) + 13, y0 + 22]], leer: true },
      { t: 'text', bei: [X(o1), y0 + 40], text: 'A' }, { t: 'text', bei: [X(o1 + sp), y0 + 40], text: 'B' },
      { t: 'kraft', an: at(o1 + g), winkel: 90, laenge: 70, modus: 'zu', label: `G = ${fmt(G, 0)} kN`, lan: 'start' },
    ];
    if (st.P > 0) el.push({ t: 'kraft', an: at(o1 + sp + st.c), winkel: 90, laenge: 30 + st.P * 3, modus: 'zu', label: `P = ${fmt(st.P, 1)} kN`, lan: 'start' });
    // Abstand c der Last P von B (Kippkante) und Abstand von G zu B
    if (st.c > 0.05) el.push({ t: 'mass', von: [X(o1 + sp), y0 + 52], nach: [X(o1 + sp + st.c), y0 + 52], abstand: 0, text: `c = ${fmt(st.c, 1)} m`, hilfslinien: false });
    el.push({ t: 'mass', von: [X(o1 + g), y0 + 52], nach: [X(o1 + sp), y0 + 52], abstand: 0, text: `${fmt(sp - g, 1)} m`, hilfslinien: false });
    el.push({ t: 'linie', von: [X(o1 + eR), 20], nach: [X(o1 + eR), y0 + 60], stil: 'hilf' });
    el.push({ t: 'text', bei: [X(o1 + eR) + 4, y0 + 74], text: 'Wirkungslinie von R', klasse: 'klein', anker: 'middle' });
    v.fig.replaceChildren(renderSketch({ breite: 520, hoehe: 250, titel: 'Lose aufgelegtes Brett', elemente: el }));
    const tx = (x) => fmt(x, 2).replace(',', '{,}');
    v.read.innerHTML = `${texHtml(`\\sum M_{(B)} = 0\\ (\\curvearrowright):\\ A\\cdot ${tx(sp)} - ${tx(G)}\\cdot ${tx(sp - g)} + ${tx(st.P)}\\cdot ${tx(st.c)} = 0 \\Rightarrow A = ${tx(A)}\\,\\text{kN}`)}<br>`
      + `${texHtml(`B = G + P - A = ${tx(B)}\\,\\text{kN}`)} · Resultierende ${texHtml(`R = ${tx(R)}\\,\\text{kN}`)} im Abstand ${texHtml(`e_R = ${tx(eR)}\\,\\text{m}`)} rechts von A<br>`
      + (kippt ? '<strong>Das Brett kippt um B:</strong> A müsste ziehen (A &lt; 0), die Resultierende liegt rechts von B.'
        : (A < 0.05 ? '<strong>Grenzfall:</strong> A ≈ 0 – die Resultierende liegt genau über B.' : 'Das Brett liegt sicher: A drückt (A &gt; 0), die Resultierende liegt zwischen den Auflagern.'));
  }
  const s1 = slider('P\\;[\\text{kN}]', 0, 20, 0.5, st.P, 'kN', (x) => { st.P = x; draw(); });
  const s2 = slider('c\\;[\\text{m}]', 0, 3, 0.1, st.c, 'm', (x) => { st.c = x; draw(); });
  v.ctrls.append(s1.row, s2.row);
  s1.init(); s2.init();
  return v.el;
}

/* ---------- Schwerpunkt: Stab auf dem Finger (Skript Abb. 4-1/4-2) ---------- */
function balance() {
  const v = vizShell('Ausprobieren: Wo liegt der Schwerpunkt?');
  const seg = 4; // cm je Teil
  const st = { xF: 6, G4: 3 };
  const k = 22, x0 = 82, y0 = 120;
  const X = (x) => x0 + x * k;
  function draw() {
    const G = [2, 1, 1, st.G4];
    const xi = G.map((_, i) => seg * i + seg / 2);
    const Gs = G.reduce((s, g) => s + g, 0);
    const xs = G.reduce((s, g, i) => s + g * xi[i], 0) / Gs;
    const M = Gs * (xs - st.xF); // ↷ positiv: Schwerpunkt rechts vom Finger → kippt nach rechts
    const lage = Math.abs(xs - st.xF) < 0.15 ? 0 : Math.sign(M);
    const th = lage * 5 * RAD;
    const F = [X(st.xF), y0 + 10];
    const rot = (p) => [F[0] + (p[0] - F[0]) * Math.cos(th) - (p[1] - F[1]) * Math.sin(th), F[1] + (p[0] - F[0]) * Math.sin(th) + (p[1] - F[1]) * Math.cos(th)];
    const el = [];
    G.forEach((g, i) => {
      const a = X(seg * i), b = X(seg * (i + 1));
      el.push({ t: 'koerper', punkte: [rot([a, y0 - 10]), rot([b, y0 - 10]), rot([b, y0 + 10]), rot([a, y0 + 10])] });
      if (g > 0) el.push({ t: 'kraft', an: rot([X(xi[i]), y0 - 10]), winkel: 90, laenge: 22 + g * 8, modus: 'zu', label: `${fmt(g, 1)} N`, lan: 'start' });
    });
    el.push({ t: 'kraft', an: rot([X(xs), y0 + 10]), winkel: 90, laenge: 46, modus: 'weg', art: 'res', label: `G = ${fmt(Gs, 1)} N`, lan: 'spitze' });
    el.push({ t: 'punkt', bei: rot([X(xs), y0]), label: 'S', lpos: [0, -16] });
    el.push({ t: 'kraft', an: F, winkel: 270, laenge: 54, modus: 'zu', art: 'reakt', label: 'Finger', lan: 'start', lseite: 'andere' });
    el.push({ t: 'mass', von: [X(0), 226], nach: [X(xs), 226], abstand: 0, text: `x_S = ${fmt(xs, 2)} cm`, hilfslinien: false });
    v.fig.replaceChildren(renderSketch({ breite: 520, hoehe: 250, titel: 'Stab aus vier Teilen auf dem Finger', elemente: el }));
    const tx = (x) => fmt(x, 2).replace(',', '{,}');
    v.read.innerHTML = `${texHtml(`x_S = \\dfrac{\\sum G_i x_i}{\\sum G_i} = \\dfrac{${G.map((g, i) => `${tx(g)}\\cdot ${tx(xi[i])}`).join(' + ')}}{${tx(Gs)}} = ${tx(xs)}\\,\\text{cm}`)}<br>`
      + `Moment um den Finger: ${texHtml(`M = G\\cdot(x_S - x_F) = ${tx(Gs)}\\cdot(${tx(xs)} - ${tx(st.xF)}) = ${tx(M)}\\,\\text{N cm}`)}<br>`
      + (lage === 0 ? '<strong>Der Stab balanciert:</strong> Finger und Gewichtskraft liegen auf einer Wirkungslinie – ein zentrales Kräftesystem.'
        : `<strong>Der Stab kippt nach ${lage > 0 ? 'rechts' : 'links'}:</strong> Gewichtskraft und Fingerkraft liegen nicht auf einer Wirkungslinie (allgemeines Kräftesystem) – das Moment kann der Finger nicht aufnehmen.`);
  }
  const s1 = slider('x_F\\;[\\text{cm}]', 0, 16, 0.1, st.xF, 'cm', (x) => { st.xF = x; draw(); });
  const s2 = slider('G_4\\;[\\text{N}]', 0, 5, 0.5, st.G4, 'N', (x) => { st.G4 = x; draw(); });
  v.ctrls.append(s1.row, s2.row);
  s1.init(); s2.init();
  return v.el;
}

/* ---------- Auflagerkräfte bei wandernder Einzellast (Skript 5.5) ---------- */
function auflager() {
  const v = vizShell('Ausprobieren: Wie verteilt sich die Last auf die Auflager?');
  const L = 6;
  const st = { F: 50, x: 3 };
  const x0 = 130, W = 280, y = 100;
  const X = (x) => x0 + (x * W) / L;
  function draw() {
    const B = (st.F * st.x) / L, A = st.F - B;
    const sc = 0.85;
    const el = [
      { t: 'stab', von: [X(0), y], nach: [X(L), y] },
      { t: 'festlager', bei: [X(0), y] }, { t: 'loslager', bei: [X(L), y] },
      { t: 'text', bei: [X(0), y - 18], text: '(A)' }, { t: 'text', bei: [X(L), y - 18], text: '(B)' },
      { t: 'kraft', an: [X(st.x), y], winkel: 90, laenge: 40 + st.F * 0.6, modus: 'zu', label: `F = ${fmt(st.F, 0)} kN`, lan: 'start' },
    ];
    // Reaktionen unter den Lagern, Pfeilspitze am Lager; Beschriftung seitlich
    if (A > 0.5) el.push({ t: 'kraft', an: [X(0), y + 34], winkel: 270, laenge: 12 + A * sc, modus: 'zu', art: 'reakt', label: `A_z = ${fmt(A, 1)} kN`, lpos: [X(0) - 62, y + 40 + A * sc / 2] });
    if (B > 0.5) el.push({ t: 'kraft', an: [X(L), y + 34], winkel: 270, laenge: 12 + B * sc, modus: 'zu', art: 'reakt', label: `B_z = ${fmt(B, 1)} kN`, lpos: [X(L) + 62, y + 40 + B * sc / 2] });
    el.push({ t: 'mass', von: [X(0), y + 140], nach: [X(st.x), y + 140], abstand: 0, text: `x = ${fmt(st.x, 1)} m`, hilfslinien: false });
    v.fig.replaceChildren(renderSketch({ breite: 540, hoehe: 270, titel: 'Einfeldträger mit wandernder Last', elemente: el }));
    const tx = (x) => fmt(x, 2).replace(',', '{,}');
    v.read.innerHTML = `${texHtml(`\\sum M_{(A)} = 0\\ (\\curvearrowright):\\ ${tx(st.F)}\\cdot ${tx(st.x)} - B_z\\cdot 6 = 0 \\Rightarrow B_z = ${tx(B)}\\,\\text{kN}`)}<br>`
      + `${texHtml(`\\sum M_{(B)} = 0\\ (\\curvearrowright):\\ A_z\\cdot 6 - ${tx(st.F)}\\cdot ${tx(L - st.x)} = 0 \\Rightarrow A_z = ${tx(A)}\\,\\text{kN}`)}<br>`
      + `Kontrolle ${texHtml(`\\sum Z:\\ ${tx(A)} + ${tx(B)} - ${tx(st.F)} = 0`)} ✓ – je näher die Last an einem Auflager steht, desto mehr trägt dieses Auflager.`;
  }
  const s1 = slider('x\\;[\\text{m}]', 0, 6, 0.1, st.x, 'm', (x) => { st.x = x; draw(); });
  const s2 = slider('F\\;[\\text{kN}]', 10, 80, 5, st.F, 'kN', (x) => { st.F = x; draw(); });
  v.ctrls.append(s1.row, s2.row);
  s1.init(); s2.init();
  return v.el;
}

/* ---------- Zustandslinien (Kap. 6) ---------- */
function zustandslinien(opts = {}) {
  const v = vizShell('Ausprobieren: Wie ändern sich V- und M-Linie mit der Belastung?');
  const L = 6;
  const st = { modus: opts.modus || 'F', F: 30, a: 2, q: 10, b: 4.5, M: 30 };
  const tx = (x) => fmt(x, 2).replace(',', '{,}').replace('-', '−');
  const sysVon = () => {
    if (st.modus === 'q') return { L, lager: [{ x: 0, art: 'fest' }, { x: st.b, art: 'los' }], lasten: [{ typ: 'q', a: 0, b: L, q0: st.q }] };
    if (st.modus === 'M') return { L, lager: [{ x: 0, art: 'fest' }, { x: L, art: 'los' }], lasten: [{ typ: 'M', x: st.a, M: st.M }] };
    return { L, lager: [{ x: 0, art: 'fest' }, { x: L, art: 'los' }], lasten: [{ typ: 'F', x: st.a, Fz: st.F }] };
  };
  function draw() {
    const sys = sysVon();
    const res = analysiere(sys);
    v.fig.replaceChildren(renderSketch(zustandslinienSkizze(sys, { res, titel: 'System, V- und M-Linie', groessen: ['V', 'M'] })));
    const { Az, Bz } = res.R;
    let txt = `${texHtml(`A_z = ${tx(Az)}\\,\\text{kN},\\quad B_z = ${tx(Bz)}\\,\\text{kN}`)}<br>`;
    if (st.modus === 'F') {
      txt += `Unter der Last springt V um ${texHtml(`F = ${tx(st.F)}\\,\\text{kN}`)}, die M-Linie hat dort einen **Knick**: ${texHtml(`\\max M = A_z\\cdot a = ${tx(res.maxM.M)}\\,\\text{kNm}`)}. Steht die Last in der Mitte, ist ${texHtml('\\max M = F l/4')} am größten.`;
    } else if (st.modus === 'M') {
      txt += `V ist überall gleich ${texHtml(`-M/l = ${tx(-st.M / L)}\\,\\text{kN}`)} – unabhängig von der Lage. Die M-Linie **springt** an der Stelle des Moments um ${texHtml(`M = ${tx(st.M)}\\,\\text{kNm}`)}; links ${texHtml(`-M a/l = ${tx(res.werte(st.a, -1).M)}`)}, rechts ${texHtml(`M b/l = ${tx(res.werte(st.a, 1).M)}`)}.`;
    } else {
      const x0 = res.nullstellen[0];
      const kr = L - st.b;
      txt += `Querkraftnullstelle ${texHtml(`x_0 = A_z/q = ${tx(x0)}\\,\\text{m}`)}, dort ${texHtml(`\\max M = ${tx(res.werte(x0).M)}\\,\\text{kNm}`)}.`;
      txt += kr > 0.01 ? ` Stützmoment über B: ${texHtml(`M_B = -q\\,${tx(kr)}^2/2 = ${tx(res.werte(st.b).M)}\\,\\text{kNm}`)} – je länger der Kragarm, desto kleiner das Feldmoment.` : ' Ohne Kragarm: ' + texHtml(`q l^2/8 = ${tx(st.q * L * L / 8)}\\,\\text{kNm}`) + '.';
    }
    v.read.innerHTML = txt.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }
  const sa = slider('a\\;[\\text{m}]', 0.5, 5.5, 0.1, st.a, 'm', (x) => { st.a = x; draw(); });
  const sF = slider('F\\;[\\text{kN}]', 10, 60, 5, st.F, 'kN', (x) => { st.F = x; draw(); });
  const sM = slider('M\\;[\\text{kNm}]', -60, 60, 5, st.M, 'kNm', (x) => { st.M = x; draw(); });
  const sb = slider('\\text{Lager B bei}\\;[\\text{m}]', 3, 6, 0.1, st.b, 'm', (x) => { st.b = x; draw(); });
  const sq = slider('q\\;[\\text{kN/m}]', 2, 20, 1, st.q, 'kN/m', (x) => { st.q = x; draw(); });
  const sichtbar = () => {
    const m = st.modus;
    const zeig = (r, an) => { r.row.style.display = an ? '' : 'none'; };
    zeig(sa, m !== 'q'); zeig(sF, m === 'F'); zeig(sM, m === 'M'); zeig(sb, m === 'q'); zeig(sq, m === 'q');
  };
  const modi = [['F', 'Einzellast'], ['q', 'Streckenlast'], ['M', 'Einzelmoment']];
  const seg = h('div', { class: 'seg' }, modi.map(([id, name]) => h('button', { type: 'button', class: id === st.modus ? 'on' : '', onclick: (e) => {
    st.modus = id; seg.querySelectorAll('button').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); sichtbar(); draw();
  } }, name)));
  v.ctrls.append(seg, sa.row, sF.row, sM.row, sb.row, sq.row);
  sa.init(); sF.init(); sM.init(); sb.init(); sq.init();
  sichtbar(); draw();
  return v.el;
}

/* ---------- Dreigelenkrahmen (Kap. 7, Abb. 7-10) ---------- */
function dreigelenk(opts = {}) {
  const v = vizShell('Ausprobieren: Wie verteilt der Rahmen die Last?');
  const l = 4, q = 8;
  const st = { modus: opts.modus || 'mitte', h: 3 };
  const tx = (x) => fmt(x, 2).replace(',', '{,}').replace('-', '−');
  const sysVon = () => {
    const h = st.h;
    const sys = {
      knoten: { K1: [0, h], K2: [0, 0], K3: [l / 2, 0], K4: [l, 0], K5: [l, h] },
      staebe: [{ id: 'S12', von: 'K1', bis: 'K2' }, { id: 'S23', von: 'K2', bis: 'K3' }, { id: 'S34', von: 'K3', bis: 'K4' }, { id: 'S45', von: 'K4', bis: 'K5' }],
      lager: [{ knoten: 'K1', art: 'fest', name: 'A' }, { knoten: 'K5', art: st.modus === 'balken' ? 'los' : 'fest', name: 'B' }],
      gelenke: st.modus === 'mitte' ? [{ stab: 'S23', ende: 'bis', art: 'M' }] : st.modus === 'ecke' ? [{ stab: 'S34', ende: 'bis', art: 'M' }] : [],
      lasten: [{ typ: 'q', stab: 'S23', q0: q, label: 'q = 8 kN/m' }, { typ: 'q', stab: 'S34', q0: q }],
    };
    return sys;
  };
  function draw() {
    const sys = sysVon();
    const res = analysiereRahmen(sys);
    const L1 = rahmenLayout(sys, { W: 150, H: 150, ox: 50, oy: 70 });
    const L2 = rahmenLayout(sys, { W: 150, H: 150, ox: 320, oy: 70 });
    const lab = { K3: st.modus === 'mitte' ? undefined : null };
    const el = [
      { t: 'text', bei: [20, 24], text: 'System', anker: 'start', klasse: 'klein' },
      { t: 'text', bei: [290, 24], text: 'M [kNm]', anker: 'start', klasse: 'klein' },
      ...systemElemente(sys, L1, { labels: lab }),
      ...systemElemente(sys, L2, { ohneLasten: true, faser: false, labels: lab }).filter((e) => e.t !== 'stab' && e.t !== 'koerper'),
      ...linieElemente(res, 'M', L2),
    ];
    v.fig.replaceChildren(renderSketch({ breite: 540, hoehe: 270, titel: 'Rahmen unter Gleichlast', elemente: el }));
    const AH = res.R.A_x || 0;
    const M2 = res.werte('S12', st.h, -1).M;
    const Mm = res.werte('S23', l / 2, -1).M;
    let txt = `${texHtml(`A_V = B_V = ${tx(res.R.A_z)}\\,\\text{kN},\\quad A_H = ${tx(AH)}\\,\\text{kN}`)}<br>`;
    if (st.modus === 'mitte') txt += `Das Gelenk erzwingt ${texHtml('M = 0')} in Riegelmitte. Die Horizontalkräfte ${texHtml(`A_H = q\\,l^2/(8h) = ${tx(AH)}\\,\\text{kN}`)} werden mit wachsender Höhe kleiner – das Eckmoment ${texHtml(`M_2 = -A_H\\cdot h = ${tx(M2)}\\,\\text{kNm} = -q\\,l^2/8`)} bleibt gleich.`;
    else if (st.modus === 'ecke') txt += `Mit dem Gelenk in der rechten Ecke wird der rechte Stiel zum **Pendelstab**: keine Horizontalkraft, kein Moment in den Stielen. Der Riegel trägt wie ein Balken auf zwei Stützen: ${texHtml(`\\max M = q\\,l^2/8 = ${tx(Mm)}\\,\\text{kNm}`)}.`;
    else txt += `Auf Fest- und Loslager gibt es keine Horizontalkraft: Stiele momentenfrei, Riegel wie ein Einfeldträger mit ${texHtml(`\\max M = ${tx(Mm)}\\,\\text{kNm}`)}.`;
    v.read.innerHTML = txt.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }
  const sh = slider('h\\;[\\text{m}]', 1, 5, 0.5, st.h, 'm', (x) => { st.h = x; draw(); });
  const modi = [['mitte', 'Gelenk in Riegelmitte'], ['ecke', 'Gelenk in der Ecke'], ['balken', 'Fest- und Loslager']];
  const seg = h('div', { class: 'seg' }, modi.map(([id, name]) => h('button', { type: 'button', class: id === st.modus ? 'on' : '', onclick: (e) => {
    st.modus = id; seg.querySelectorAll('button').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); draw();
  } }, name)));
  v.ctrls.append(seg, sh.row);
  sh.init();
  return v.el;
}

/* ---------- Spannungen aus N und M, Kern und klaffende Fuge (Kap. 8) ---------- */
function spannung(opts = {}) {
  const v = vizShell('Ausprobieren: Spannungsverlauf über die Querschnittshöhe');
  const st = { modus: opts.modus || 'nm', N: -120, M: 12, e: 0.2 };
  const b = 20, hq = 30, A = b * hq, W = (b * hq * hq) / 6, I = (b * hq ** 3) / 12;
  const d = 2.4, bf = 1.0, R = 480;
  const tx = (x, k = 2) => fmt(x, k).replace(',', '{,}').replace('-', '−');
  function draw() {
    if (st.modus === 'nm') {
      const sN = st.N / A, sM = (st.M * 100) / W, so = sN - sM, su = sN + sM;
      v.fig.replaceChildren(renderSketch(querschnittSkizze([{ y: 0, z: 0, b, h: hq }], { titel: 'Rechteck 20/30 cm unter N und M', spannung: { o: so, u: su } })));
      let t = `${texHtml(`\\sigma_N = N/A = ${tx(sN, 3)},\\quad \\sigma_M = M/W = ${tx(sM, 3)}\\,\\text{kN/cm}^2`)}<br>${texHtml(`\\sigma_o = ${tx(so, 3)},\\quad \\sigma_u = ${tx(su, 3)}\\,\\text{kN/cm}^2`)}<br>`;
      if (Math.abs(st.M) < 1e-9) t += 'Ohne Moment ist die Spannung über die ganze Höhe gleich: $\\sigma = N/A$.';
      else if (so * su < 0) t += `Die **Nulllinie** liegt bei ${texHtml(`z_0 = -\\sigma_N\\,I_y/M = ${tx((-sN * I) / (st.M * 100), 2)}\\,\\text{cm}`)} (ohne N in der Schwerachse).`;
      else t += 'Der ganze Querschnitt hat **dasselbe Vorzeichen** – die Nulllinie liegt außerhalb.';
      v.read.innerHTML = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\$([^$]+)\$/g, (m0, x) => texHtml(x));
    } else {
      const p = bodenpressung(R, st.e, bf, d);
      v.fig.replaceChildren(renderSketch(fugeSkizze(d, st.e, p.s1, p.s2, p.druckzone, { titel: 'Fundament d = 2,4 m, R = 480 kN' })));
      let t = `Kernweite ${texHtml('d/6 = 0{,}40\\,\\text{m}')}. `;
      if (p.fall === 'fuge') t += `**Klaffende Fuge:** ${texHtml(`c = d/2 - e = ${tx(p.c)}\\,\\text{m}`)}, Druckzone ${texHtml(`3c = ${tx(3 * p.c)}\\,\\text{m}`)}, ${texHtml(`\\sigma_2 = 2R/(3cb) = ${tx(p.s2, 1)}\\,\\text{kN/m}^2`)}.`;
      else t += `R liegt im Kern: ${texHtml(`\\sigma_{1,2} = R/(bd)\\,(1 \\mp 6e/d) = ${tx(p.s1, 1)} / ${tx(p.s2, 1)}\\,\\text{kN/m}^2`)}.`;
      v.read.innerHTML = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    }
  }
  const sN = slider('N\\;[\\text{kN}]', -400, 200, 10, st.N, 'kN', (x) => { st.N = x; draw(); });
  const sM = slider('M_y\\;[\\text{kNm}]', -40, 40, 1, st.M, 'kNm', (x) => { st.M = x; draw(); });
  const se = slider('e\\;[\\text{m}]', 0, 0.8, 0.02, st.e, 'm', (x) => { st.e = x; draw(); });
  const sichtbar = () => { for (const [r, an] of [[sN, st.modus === 'nm'], [sM, st.modus === 'nm'], [se, st.modus === 'fuge']]) r.row.style.display = an ? '' : 'none'; };
  const modi = [['nm', 'N + M am Rechteck'], ['fuge', 'Fundament: Kern']];
  const seg = h('div', { class: 'seg' }, modi.map(([id, name]) => h('button', { type: 'button', class: id === st.modus ? 'on' : '', onclick: (e) => {
    st.modus = id; seg.querySelectorAll('button').forEach((bb) => bb.classList.remove('on')); e.currentTarget.classList.add('on'); sichtbar(); draw();
  } }, name)));
  v.ctrls.append(seg, sN.row, sM.row, se.row);
  sN.init(); sM.init(); se.init(); sichtbar(); draw();
  return v.el;
}

const VIZ = { kraftzerlegung, kraefteplan, zerlegung, kippen, balance, auflager, zustandslinien, dreigelenk, spannung };

export function createViz(id, opts) {
  const f = VIZ[id];
  if (!f) return h('p', { class: 'small muted' }, `(Visualisierung ${id} nicht vorhanden)`);
  return f(opts);
}
