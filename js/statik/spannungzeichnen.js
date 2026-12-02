/**
 * Skizzen für Kap. 8: Querschnitt mit Schwerachsen, Spannungsverlauf über die Höhe, Doppelbiegung,
 * Bodenpressung (Kern, klaffende Fuge) und Biegelinie.
 */
import { fmt } from '../ui/format.js';
import { querschnitt } from './spannung.js';
import { traeger } from '../generators/auflager.js';

const z2 = (v, d = 2) => fmt(v, d).replace('-', '−');

/** Querschnitt aus Rechtecken mit Schwerpunkt, y-/z-Achse und Maßen; optional Spannungsverlauf rechts daneben */
export function querschnittSkizze(teile, opts = {}) {
  const q = querschnitt(teile);
  const Bx = Math.max(...teile.map((t) => t.y + t.b)), Hz = Math.max(...teile.map((t) => t.z + t.h));
  const k = Math.min((opts.W ?? 170) / Bx, (opts.H ?? 190) / Hz);
  const x0 = opts.x0 ?? 110, y0 = opts.y0 ?? 60;
  const X = (y) => x0 + y * k, Y = (z) => y0 + z * k;
  const el = [];
  for (const t of teile.filter((p) => !p.loch)) el.push({ t: 'rechteck', x: X(t.y), y: Y(t.z), b: t.b * k, h: t.h * k });
  for (const t of teile.filter((p) => p.loch)) el.push({ t: 'rechteck', x: X(t.y), y: Y(t.z), b: t.b * k, h: t.h * k, loch: true });
  if (opts.trenn) for (const [a, b] of opts.trenn) el.push({ t: 'linie', von: [X(a[0]), Y(a[1])], nach: [X(b[0]), Y(b[1])], stil: 'hilf' });
  // Schwerachsen
  const S = [X(q.ys), Y(q.zs)];
  if (opts.achsen !== false) {
    el.push({ t: 'linie', von: [X(0) - 20, S[1]], nach: [X(Bx) + 20, S[1]], stil: 'strichpunkt' });
    el.push({ t: 'linie', von: [S[0], Y(0) - 16], nach: [S[0], Y(Hz) + 16], stil: 'strichpunkt' });
    el.push({ t: 'kraft', an: [X(0) - 18, S[1]], winkel: 180, laenge: 24, modus: 'weg', art: 'neutral', label: 'y', lpos: [X(0) - 40, S[1] - 12] });
    el.push({ t: 'kraft', an: [S[0], Y(Hz) + 14], winkel: 90, laenge: 26, modus: 'weg', art: 'neutral', label: 'z', lpos: [S[0] + 12, Y(Hz) + 44] });
    el.push({ t: 'punkt', bei: S, label: 'S', lpos: [10, -10] });
  }
  // Maße: Breite oben, Höhe links
  if (opts.mass !== false) {
    const mo = opts.massOben || [0, Bx], ml = opts.massLinks || [0, Hz];
    for (let i = 0; i + 1 < mo.length; i++) el.push({ t: 'mass', von: [X(mo[i]), Y(0) - 22], nach: [X(mo[i + 1]), Y(0) - 22], abstand: 0, text: fmt(mo[i + 1] - mo[i], 1), hilfslinien: false });
    for (let i = 0; i + 1 < ml.length; i++) el.push({ t: 'mass', von: [X(0) - 92, Y(ml[i])], nach: [X(0) - 92, Y(ml[i + 1])], abstand: 0, text: fmt(ml[i + 1] - ml[i], 1), hilfslinien: false });
    el.push({ t: 'text', bei: [X(Bx) + 4, Y(0) - 26], text: opts.einheitMass || '[cm]', anker: 'start', klasse: 'klein' });
  }
  // Spannungsverlauf σ(z) linear: opts.spannung = { o, u, einheit }
  if (opts.spannung) {
    const { o, u } = opts.spannung;
    const xb = X(Bx) + 90;
    const m = Math.max(1e-9, Math.abs(o), Math.abs(u));
    const ks = 60 / m;
    const yo = Y(0), yu = Y(Hz);
    const P = (s, yy) => [xb + s * ks, yy];
    el.push({ t: 'linie', von: [xb, yo - 10], nach: [xb, yu + 10], stil: 'duenn' });
    if (o * u < 0) {
      const t = o / (o - u), yn = yo + (yu - yo) * t;
      el.push({ t: 'flaeche', punkte: [[xb, yo], P(o, yo), [xb, yn]], klasse: o > 0 ? 'verlauf-pos' : 'verlauf-neg' });
      el.push({ t: 'flaeche', punkte: [[xb, yn], P(u, yu), [xb, yu]], klasse: u > 0 ? 'verlauf-pos' : 'verlauf-neg' });
      el.push({ t: 'linie', von: [X(0) - 10, yn], nach: [xb + 70, yn], stil: 'hilf' });
      el.push({ t: 'text', bei: [xb + 74, yn + 4], text: 'Nulllinie', anker: 'start', klasse: 'klein' });
    } else el.push({ t: 'flaeche', punkte: [[xb, yo], P(o, yo), P(u, yu), [xb, yu]], klasse: (o + u) / 2 >= 0 ? 'verlauf-pos' : 'verlauf-neg' });
    el.push({ t: 'pfad', punkte: [P(o, yo), P(u, yu)], stil: 'verlauf-linie' });
    el.push({ t: 'linie', von: [xb, yo], nach: P(o, yo), stil: 'duenn' }, { t: 'linie', von: [xb, yu], nach: P(u, yu), stil: 'duenn' });
    el.push({ t: 'text', bei: [P(o, yo)[0] + (o >= 0 ? 8 : -8), yo - 6], text: z2(o), anker: o >= 0 ? 'start' : 'end', klasse: 'klein' });
    el.push({ t: 'text', bei: [P(u, yu)[0] + (u >= 0 ? 8 : -8), yu + 14], text: z2(u), anker: u >= 0 ? 'start' : 'end', klasse: 'klein' });
    el.push({ t: 'text', bei: [xb, yo - 30], text: `σ_x [${opts.spannung.einheit || 'kN/cm²'}]`, klasse: 'klein' });
  }
  const breite = opts.spannung ? Math.max(480, X(Bx) + 210) : Math.max(380, X(Bx) + 70);
  return { breite, hoehe: Math.round(Y(Hz) + 60), titel: opts.titel, elemente: el };
}

/** Doppelbiegung am Rechteck b (y) × h (z): Eckspannungen und Spannungsnulllinie */
export function doppelbiegungSkizze(b, h, sig, opts = {}) {
  const k = Math.min(200 / b, 200 / h);
  const x0 = 150, y0 = 60;
  const X = (y) => x0 + (b / 2 - y) * k, Y = (z) => y0 + (z + h / 2) * k; // y nach links (⊙-System)
  const el = [{ t: 'rechteck', x: X(b / 2), y: Y(-h / 2), b: b * k, h: h * k }];
  el.push({ t: 'linie', von: [X(b / 2) - 20, Y(0)], nach: [X(-b / 2) + 20, Y(0)], stil: 'strichpunkt' }, { t: 'linie', von: [X(0), Y(-h / 2) - 16], nach: [X(0), Y(h / 2) + 16], stil: 'strichpunkt' });
  el.push({ t: 'kraft', an: [X(b / 2) - 18, Y(0)], winkel: 180, laenge: 24, modus: 'weg', art: 'neutral', label: 'y', lpos: [X(b / 2) - 40, Y(0) - 12] });
  el.push({ t: 'kraft', an: [X(0), Y(h / 2) + 14], winkel: 90, laenge: 24, modus: 'weg', art: 'neutral', label: 'z', lpos: [X(0) + 12, Y(h / 2) + 42] });
  const ecken = [[-b / 2, -h / 2], [b / 2, -h / 2], [b / 2, h / 2], [-b / 2, h / 2]];
  for (const [y, z] of ecken) {
    const v = sig(y, z);
    el.push({ t: 'text', bei: [X(y) + (y > 0 ? -8 : 8), Y(z) + (z < 0 ? -8 : 16)], text: z2(v), anker: y > 0 ? 'end' : 'start', klasse: 'klein' });
  }
  // Nulllinie: Schnittpunkte mit dem Rand
  const pts = [];
  const seg = (a, c) => { const va = sig(...a), vc = sig(...c); if (va * vc < 0) { const t = va / (va - vc); pts.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); } };
  for (let i = 0; i < 4; i++) seg(ecken[i], ecken[(i + 1) % 4]);
  if (pts.length === 2) {
    const [p, q2] = pts; const d = [q2[0] - p[0], q2[1] - p[1]];
    el.push({ t: 'linie', von: [X(p[0] - 0.25 * d[0]), Y(p[1] - 0.25 * d[1])], nach: [X(q2[0] + 0.25 * d[0]), Y(q2[1] + 0.25 * d[1])], stil: 'hilf' });
    // Beschriftung innen auf der oberen Hälfte der Nulllinie (die Eckwerte stehen außen an den Ecken)
    const oben = Y(p[1]) < Y(q2[1]) ? p : q2, mid = [(p[0] + q2[0]) / 2, (p[1] + q2[1]) / 2];
    const L = [X(mid[0] + 0.7 * (oben[0] - mid[0])), Y(mid[1] + 0.7 * (oben[1] - mid[1]))];
    el.push({ t: 'text', bei: [L[0] + 8, L[1] + 12], text: 'Nulllinie', anker: 'start', klasse: 'klein' });
  }
  el.push({ t: 'text', bei: [x0 + b * k / 2, y0 - 30], text: `Eckspannungen σ_x [${opts.einheit || 'kN/cm²'}]`, klasse: 'klein' });
  return { breite: 520, hoehe: Math.round(y0 + h * k + 60), titel: opts.titel || 'Doppelbiegung', elemente: el };
}

/** Fundament (Breite d in Lastebene) mit exzentrischer Resultierender und Bodenpressung */
export function fugeSkizze(d, e, s1, s2, druckzone, opts = {}) {
  const k = 260 / d, x0 = 120, y0 = 116, hb = 60;
  const X = (x) => x0 + x * k;
  const el = [{ t: 'rechteck', x: X(0), y: y0, b: d * k, h: hb }];
  const xr = X(d / 2 + e);
  el.push({ t: 'kraft', an: [xr, y0], winkel: 90, laenge: 54, modus: 'zu', label: 'R', lpos: [xr + 10, y0 - 40], lanker: 'start' });
  el.push({ t: 'linie', von: [X(d / 2), y0 - 86], nach: [X(d / 2), y0 + hb + 90], stil: 'strichpunkt' });
  if (e > 0) el.push({ t: 'mass', von: [X(d / 2), y0 - 74], nach: [xr, y0 - 74], abstand: 0, text: `e = ${fmt(e, 2)}`, hilfslinien: false });
  // Kernweite d/6
  el.push({ t: 'linie', von: [X(d / 3), y0 + hb], nach: [X(d / 3), y0 + hb + 6], stil: 'duenn' }, { t: 'linie', von: [X((2 * d) / 3), y0 + hb], nach: [X((2 * d) / 3), y0 + hb + 6], stil: 'duenn' });
  const m = Math.max(s1, s2, 1e-9), ks = 70 / m, yb = y0 + hb;
  const xStart = d - druckzone;
  const poly = xStart > 0 ? [[X(xStart), yb], [X(d), yb], [X(d), yb + s2 * ks]] : [[X(0), yb], [X(d), yb], [X(d), yb + s2 * ks], [X(0), yb + s1 * ks]];
  el.push({ t: 'flaeche', punkte: poly, klasse: 'verlauf-neg' });
  el.push({ t: 'pfad', punkte: xStart > 0 ? [[X(xStart), yb], [X(d), yb + s2 * ks]] : [[X(0), yb + s1 * ks], [X(d), yb + s2 * ks]], stil: 'verlauf-linie' });
  el.push({ t: 'text', bei: [X(d) + 8, yb + s2 * ks], text: `σ₂ = ${fmt(s2, 1)}`, anker: 'start', klasse: 'klein' });
  if (xStart <= 0 && s1 > 1e-9) el.push({ t: 'text', bei: [X(0) - 8, yb + s1 * ks], text: `σ₁ = ${fmt(s1, 1)}`, anker: 'end', klasse: 'klein' });
  if (xStart > 0) el.push({ t: 'text', bei: [X(xStart / 2), yb + 18], text: 'klaffende Fuge', klasse: 'klein' });
  el.push({ t: 'mass', von: [X(0), yb + 110], nach: [X(d), yb + 110], abstand: 0, text: `d = ${fmt(d, 2)}`, hilfslinien: false });
  el.push({ t: 'text', bei: [X(d / 2), yb + 128], text: opts.einheit || '[m], σ in kN/m²', klasse: 'klein' });
  return { breite: 520, hoehe: yb + 145, titel: opts.titel || 'Bodenpressung', elemente: el };
}

/** Träger mit überhöht gezeichneter Biegelinie w(x) */
export function biegelinieSkizze(traegerOpts, w, opts = {}) {
  const sk = traeger({ ...traegerOpts, faser: true });
  const L = traegerOpts.L, W = traegerOpts.W ?? 330;
  const n = 40, pts = [];
  let wmax = 0;
  for (let i = 0; i <= n; i++) wmax = Math.max(wmax, Math.abs(w((L * i) / n)));
  const k = 34 / Math.max(wmax, 1e-12);
  for (let i = 0; i <= n; i++) { const x = (L * i) / n; pts.push([70 + (x * W) / L, 130 + w(x) * k]); }
  sk.elemente.push({ t: 'pfad', punkte: pts, stil: 'hilf' });
  if (opts.label) sk.elemente.push({ t: 'text', bei: [pts[opts.labelAn ?? n / 2][0], pts[opts.labelAn ?? n / 2][1] + 16], text: opts.label, klasse: 'klein' });
  return sk;
}
