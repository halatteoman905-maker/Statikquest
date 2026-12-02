/**
 * Zustandslinien zeichnen: System oben, darunter N-, V- und M-Linie mit Werten (wie Skript Abb. 6-22, 6-39).
 * Positive Werte auf der Seite der Bezugsfaser (unten), Vorzeichen ⊕/⊖ in den Flächen.
 */
import { traeger } from '../generators/auflager.js';
import { analysiere, verlaufPunkte } from './balken.js';
import { fmt } from '../ui/format.js';

const RAD = Math.PI / 180;
const zahl = (v) => fmt(v, 2).replace('-', '−');

/** sys → Parameter der Trägerskizze */
export function systemParameter(sys, beschriftung = {}) {
  const lager = sys.lager.map((s, i) => ({ x: s.x, art: s.art, label: beschriftung.lager?.[i] ?? (i === 0 ? 'A' : 'B') }));
  const kraefte = [];
  for (const f of sys.lasten.filter((l) => l.typ === 'F')) {
    const Fz = f.Fz || 0, Fx = f.Fx || 0;
    const Fges = Math.hypot(Fz, Fx);
    const w = Math.atan2(Fz, Fx) / RAD; // Bildschirmwinkel (z nach unten)
    kraefte.push({ x: f.x, winkel: Math.round(((w % 360) + 360) % 360), label: f.label || `F = ${fmt(Fges, 1)} kN`, len: f.len });
  }
  const lasten = sys.lasten.filter((l) => l.typ === 'q').map((l) => ({ a: l.a, b: l.b, q0: l.q0, q1: l.q1, label: l.label || ((l.q1 ?? l.q0) === l.q0 ? `q = ${fmt(l.q0, 1)} kN/m` : `q = ${fmt(Math.max(l.q0, l.q1), 1)} kN/m`) }));
  const momente = sys.lasten.filter((l) => l.typ === 'M').map((m) => ({ x: m.x, drehsinn: m.M >= 0 ? 'uhr' : 'gegen', label: m.label || `M = ${fmt(Math.abs(m.M), 1)} kNm` }));
  return { L: sys.L, lager, kraefte, lasten, momente, punkte: beschriftung.punkte || [] };
}

/**
 * System und Zustandslinien in einer Skizze.
 * opts: { groessen: ['N','V','M'] (Standard: N nur wenn ≠ 0), W, titel, beschriftung }
 */
export function zustandslinienSkizze(sys, opts = {}) {
  const res = opts.res || analysiere(sys);
  const W = opts.W || 330;
  const top = traeger({ ...systemParameter(sys, opts.beschriftung), titel: opts.titel || 'System und Zustandslinien', W, faser: true });
  const el = [...top.elemente];
  const x0 = 70, L = sys.L;
  const X = (x) => x0 + (x * W) / L;
  const hatN = res.stellen.some((s) => Math.abs(res.werte(s, 1).N) > 1e-6 || Math.abs(res.werte(s, -1).N) > 1e-6);
  const groessen = opts.groessen || [...(hatN ? ['N'] : []), 'V', 'M'];
  const einheit = { N: 'kN', V: 'kN', M: 'kNm' };
  let y = top.hoehe + 10;
  for (const g of groessen) {
    linieZeichnen(el, res, g, { X, W, L, base: y + 62 });
    y += 146;
  }
  return { breite: 450, hoehe: y + 10, titel: top.titel, elemente: el };
}

/** Eine Zustandslinie (Größe g) in die Elementliste zeichnen: Verlauf, Werte, ⊕/⊖, Hilfslinien */
function linieZeichnen(el, res, g, { X, W, L, base, hoehe = 48, knoten = [] }) {
  const einheit = { N: 'kN', V: 'kN', M: 'kNm' };
  const pts = verlaufPunkte(res, g);
  const maxAbs = Math.max(1e-9, ...pts.map(([, v]) => Math.abs(v)));
  const k = hoehe / maxAbs;
  el.push({ t: 'text', bei: [6, base], text: `${g} [${einheit[g]}]`, anker: 'start', klasse: 'klein' });
  if (maxAbs < 1e-6) {
    el.push({ t: 'linie', von: [X(0), base], nach: [X(L), base], stil: 'stab' });
    el.push({ t: 'text', bei: [X(L / 2), base - 10], text: '0', klasse: 'klein' });
  } else {
    el.push({ t: 'verlauf', start: [X(0), base], laenge: W, skala: k, werte: pts.map(([x, v]) => [x / L, v]) });
    // Werte an Unstetigkeitsstellen (links/rechts bei Sprüngen)
    const gesetzt = [];
    const setze = (x, v, dx = 0) => {
      if (Math.abs(v) < 1e-6) return;
      const px = X(x) + dx;
      let py = base + v * k + (v >= 0 ? 15 : -8);
      const frei = (yy) => !gesetzt.some(([a, b]) => Math.abs(a - px) < 30 && Math.abs(b - yy) < 12);
      const d0 = v >= 0 ? 13 : -13;
      const alt = [py, py + d0, py + 2 * d0, py - d0].find(frei);
      if (alt === undefined) return;
      py = alt;
      gesetzt.push([px, py]);
      el.push({ t: 'text', bei: [px, py], text: zahl(v), klasse: 'klein' });
    };
    const d = L * 1e-4;
    for (const s of res.stellen) {
      const l = res.werte(s, -1)[g], r = res.werte(s, 1)[g];
      if (Math.abs(l - r) > 1e-6) { if (s > 0) setze(s, l, -16); if (s < L) setze(s, r, 16); continue; }
      // stetig: nur beschriften, wenn der Verlauf hier nicht auf beiden Seiten konstant ist (sonst doppelt)
      const links = s > 0 ? res.werte(s - d)[g] : NaN, rechts = s < L ? res.werte(s + d)[g] : NaN;
      const konstant = Math.abs(links - r) < 1e-9 && Math.abs(rechts - r) < 1e-9;
      if (!konstant) setze(s, r);
    }
    if (g === 'M') for (const x0n of res.nullstellen) setze(x0n, res.werte(x0n).M);
    // Vorzeichen je Vorzeichenbereich: im Flächenschwerpunkt (x) auf halber Höhe des Werts
    for (let i = 0; i + 1 < res.stellen.length; i++) {
      const a = res.stellen[i], b = res.stellen[i + 1];
      const n = 40, sm = [];
      for (let j = 0; j <= n; j++) { const x = a + ((b - a) * j) / n; sm.push([x, res.werte(x, j === n ? -1 : 1)[g]]); }
      let teil = [];
      const flush = () => {
        if (teil.length < 2) { teil = []; return; }
        const A = teil.reduce((s2, [, v]) => s2 + Math.abs(v), 0);
        const xs = teil.reduce((s2, [x, v]) => s2 + x * Math.abs(v), 0) / A;
        const v = res.werte(xs)[g];
        if (Math.abs(v) * k > 22 && (teil[teil.length - 1][0] - teil[0][0]) * W / L > 26) el.push({ t: 'text', bei: [X(xs), base + (v * k) / 2], text: v > 0 ? '⊕' : '⊖', klasse: 'klein' });
        teil = [];
      };
      for (const [x, v] of sm) {
        if (teil.length && Math.sign(v) !== Math.sign(teil[teil.length - 1][1])) flush();
        if (Math.abs(v) > 1e-9) teil.push([x, v]); else flush();
      }
      flush();
    }
  }
  // gestrichelte Hilfslinien an den Unstetigkeitsstellen, Knotennummern darunter
  for (const s of res.stellen) el.push({ t: 'linie', von: [X(s), base - hoehe - 4], nach: [X(s), base + hoehe + 4], stil: 'hilf' });
  for (const [x, nr] of knoten) el.push({ t: 'text', bei: [X(x), base - hoehe - 24], text: nr, klasse: 'klein' });
}

/**
 * Einzelne Zustandslinie ohne System (z. B. Kandidat in Diagramm-Aufgaben).
 * res: Ergebnis von analysiere() oder verändert mit veraendert(); opts: { groesse, titel, knoten: [[x, '(1)']], W }
 */
export function linienSkizze(res, opts = {}) {
  const W = opts.W || 300, L = res.sys.L, x0 = 70;
  const X = (x) => x0 + (x * W) / L;
  const el = [];
  const kn = opts.knoten || [];
  linieZeichnen(el, res, opts.groesse || 'M', { X, W, L, base: kn.length ? 92 : 68, knoten: kn });
  return { breite: 400, hoehe: kn.length ? 162 : 136, titel: opts.titel, elemente: el };
}

/** Ergebnis mit veränderten Werten (für falsche Kandidaten): f({N,V,M}, x, seite) → {N,V,M}; Sprünge über die echten Werte oder die Seite (−1/+1) unterscheiden */
export function veraendert(res, f, extra = {}) {
  return { ...res, ...extra, werte: (x, s = 1) => f(res.werte(x, s), x, s), nullstellen: extra.nullstellen ?? res.nullstellen };
}
