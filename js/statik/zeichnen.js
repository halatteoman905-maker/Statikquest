/**
 * Zustandslinien zeichnen: System oben, darunter N-, V- und M-Linie mit Werten (wie Skript Abb. 6-22, 6-39).
 * Positive Werte auf der Seite der Bezugsfaser (unten), Vorzeichen ⊕/⊖ in den Flächen.
 */
import { traeger } from '../generators/auflager.js';
import { analysiere, verlaufPunkte } from './balken.js';
import { fmt } from '../ui/format.js';

const RAD = Math.PI / 180;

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
  const top = traeger({ ...systemParameter(sys, opts.beschriftung), titel: opts.titel || 'System und Zustandslinien', W });
  const el = [...top.elemente];
  const x0 = 70, L = sys.L;
  const X = (x) => x0 + (x * W) / L;
  const hatN = res.stellen.some((s) => Math.abs(res.werte(s, 1).N) > 1e-6 || Math.abs(res.werte(s, -1).N) > 1e-6);
  const groessen = opts.groessen || [...(hatN ? ['N'] : []), 'V', 'M'];
  const einheit = { N: 'kN', V: 'kN', M: 'kNm' };
  let y = top.hoehe + 10;
  for (const g of groessen) {
    const pts = verlaufPunkte(res, g);
    const maxAbs = Math.max(1e-9, ...pts.map(([, v]) => Math.abs(v)));
    const k = 48 / maxAbs;
    const base = y + 62;
    el.push({ t: 'text', bei: [18, base - 54], text: `${g} [${einheit[g]}]`, anker: 'start' });
    if (maxAbs < 1e-6) {
      el.push({ t: 'linie', von: [X(0), base], nach: [X(L), base], stil: 'stab' });
      el.push({ t: 'text', bei: [X(L / 2), base - 10], text: '0', klasse: 'klein' });
    } else {
      el.push({ t: 'verlauf', start: [X(0), base], laenge: W, skala: k, werte: pts.map(([x, v]) => [x / L, v]) });
      // Werte an Unstetigkeitsstellen (links/rechts bei Sprüngen)
      const gesetzt = [];
      const setze = (x, v, dx = 0) => {
        if (Math.abs(v) < 1e-6) return;
        const px = X(x) + dx, py = base + v * k + (v >= 0 ? 15 : -8);
        if (gesetzt.some(([a, b]) => Math.abs(a - px) < 34 && Math.abs(b - py) < 12)) return;
        gesetzt.push([px, py]);
        el.push({ t: 'text', bei: [px, py], text: fmt(v, 2), klasse: 'klein' });
      };
      for (const s of res.stellen) {
        const l = res.werte(s, -1)[g], r = res.werte(s, 1)[g];
        if (Math.abs(l - r) > 1e-6) { if (s > 0) setze(s, l, -16); if (s < L) setze(s, r, 16); } else setze(s, r);
      }
      if (g === 'M') for (const x0n of res.nullstellen) setze(x0n, res.werte(x0n).M);
      // Vorzeichen je Bereich (in der Mitte des größten Ausschlags)
      for (let i = 0; i + 1 < res.stellen.length; i++) {
        const a = res.stellen[i], b = res.stellen[i + 1], m = (a + b) / 2;
        const v = res.werte(m)[g];
        if (Math.abs(v) * k > 14 && (b - a) * W / L > 30) el.push({ t: 'text', bei: [X(m), base + (v * k) / 2 + 5], text: v > 0 ? '⊕' : '⊖', klasse: 'klein' });
      }
    }
    // gestrichelte Hilfslinien an den Unstetigkeitsstellen
    for (const s of res.stellen) el.push({ t: 'linie', von: [X(s), base - 52], nach: [X(s), base + 52], stil: 'hilf' });
    y += 130;
  }
  return { breite: top.breite, hoehe: y + 10, titel: top.titel, elemente: el };
}
