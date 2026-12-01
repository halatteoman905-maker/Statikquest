/**
 * Test des Schnittgrößen-Moduls an den Beispielen des Skripts (Kap. 6) und des Übungsskripts.
 * Aufruf: node tests/balken.test.mjs
 */
import { analysiere } from '../js/statik/balken.js';

let ok = 0, fail = 0;
const near = (a, b, t = 1e-3) => Math.abs(a - b) <= t * Math.max(1, Math.abs(b));
function check(cond, msg) { if (cond) ok++; else { fail++; console.error('✗ ' + msg); } }
function eq(a, b, msg) { check(near(a, b), `${msg}: ${a} ≠ ${b}`); }

// IV 6.15.2: Einfeldträger mit Auskragung, q = 10 kN/m auf 6 m, Lager bei 0 und 4 m
{
  const r = analysiere({ L: 6, lager: [{ x: 0, art: 'fest' }, { x: 4, art: 'los' }], lasten: [{ typ: 'q', a: 0, b: 6, q0: 10 }] });
  eq(r.R.Az, 15, '6.15.2 A_Z'); eq(r.R.Bz, 45, '6.15.2 B_Z');
  eq(r.werte(0, 1).V, 15, '6.15.2 V rechts von (1)'); eq(r.werte(4, -1).V, -25, '6.15.2 V links von (2)'); eq(r.werte(4, 1).V, 20, '6.15.2 V rechts von (2)');
  eq(r.werte(4).M, -20, '6.15.2 Stützmoment'); eq(r.nullstellen[0], 1.5, '6.15.2 x0'); eq(r.werte(1.5).M, 11.25, '6.15.2 M(x0)');
  eq(r.werte(6, -1).M, 0, '6.15.2 M am freien Ende');
}
// IV 6.16.2: q = 4,0 kN/m auf 0–2,40 m, l = 5,00 m (Skript rundet A_Z = 7,296 auf 7,30 und B_Z = 2,304 auf 2,30)
{
  const r = analysiere({ L: 5, lager: [{ x: 0, art: 'fest' }, { x: 5, art: 'los' }], lasten: [{ typ: 'q', a: 0, b: 2.4, q0: 4 }] });
  eq(r.R.Az, 7.296, '6.16.2 A_Z'); eq(r.R.Bz, 2.304, '6.16.2 B_Z'); eq(r.werte(2.4).V, -2.304, '6.16.2 V21'); eq(r.werte(2.4).M, 2.304 * 2.6, '6.16.2 M21');
  eq(r.nullstellen[0], 1.824, '6.16.2 x0'); eq(r.maxM.M, 7.296 ** 2 / 8, '6.16.2 max M');
}
// IV 6.11/6.13: schräge Einzellast und Einzelmoment (allgemein mit Zahlen)
{
  const r = analysiere({ L: 6, lager: [{ x: 0, art: 'fest' }, { x: 6, art: 'los' }], lasten: [{ typ: 'F', x: 2, Fz: 30, Fx: 12 }] });
  eq(r.R.Ax, -12, '6.11 A_X'); eq(r.R.Az, 20, '6.11 A_Z'); eq(r.R.Bz, 10, '6.11 B_Z');
  eq(r.werte(1).N, 12, '6.11 N Feld 1'); eq(r.werte(4).N, 0, '6.11 N Feld 2'); eq(r.werte(2).M, 40, '6.11 M unter Last');
  const m = analysiere({ L: 6, lager: [{ x: 0, art: 'fest' }, { x: 6, art: 'los' }], lasten: [{ typ: 'M', x: 2, M: 60 }] });
  eq(m.R.Az, -10, '6.13 A_Z'); eq(m.R.Bz, 10, '6.13 B_Z'); eq(m.werte(1).V, -10, '6.13 V');
  eq(m.werte(2, -1).M, -20, '6.13 M links (−Ma/l)'); eq(m.werte(2, 1).M, 40, '6.13 M rechts (Mb/l)');
}
// ÜS 4.1.1 a (Ü09): Kragarm 3 m, F_z = 100, F_x = 20 am Ende
{
  const r = analysiere({ L: 3, lager: [{ x: 0, art: 'ein' }], lasten: [{ typ: 'F', x: 3, Fz: 100, Fx: 20 }] });
  eq(r.R.Ax, -20, 'Ü09 A_x'); eq(r.R.Az, 100, 'Ü09 A_z'); eq(r.R.MA, -300, 'Ü09 M_A');
  eq(r.werte(1.5).N, 20, 'Ü09 N'); eq(r.werte(1.5).V, 100, 'Ü09 V'); eq(r.werte(0, 1).M, -300, 'Ü09 M(0)'); eq(r.werte(1.5).M, -150, 'Ü09 M(1,5)');
}
// ÜS 4.1.1 c (Ü11): Kragarm, M = 30 kNm ↷ bei 3 m, F_x = −40 bei 5 m
{
  const r = analysiere({ L: 5, lager: [{ x: 0, art: 'ein' }], lasten: [{ typ: 'M', x: 3, M: 30 }, { typ: 'F', x: 5, Fx: -40 }] });
  eq(r.R.MA, -30, 'Ü11 M_A'); eq(r.werte(1).N, -40, 'Ü11 N'); eq(r.werte(1).V, 0, 'Ü11 V'); eq(r.werte(1).M, -30, 'Ü11 M Feld 1'); eq(r.werte(4).M, 0, 'Ü11 M Feld 2');
}
// ÜS 4.2.1 Übung 1 (Ü14)
{
  const r = analysiere({ L: 6, lager: [{ x: 0, art: 'fest' }, { x: 6, art: 'los' }], lasten: [{ typ: 'q', a: 0, b: 2, q0: 3 }, { typ: 'q', a: 2, b: 4, q0: 6 }] });
  eq(r.R.Az, 11, 'Ü14 A'); eq(r.R.Bz, 7, 'Ü14 B'); eq(r.werte(2).M, 16, 'Ü14 M(2)'); eq(r.werte(4).M, 14, 'Ü14 M(3)');
  eq(r.nullstellen[0], 2 + 5 / 6, 'Ü14 x0'); eq(r.maxM.M, 16 + 25 / 12, 'Ü14 max M');
}
// ÜS 4.2.1 Übung 4 (Ü15): M_L = 6,0 kNm ↶ am freien Ende (1)
{
  const r = analysiere({ L: 10.3, lager: [{ x: 1.5, art: 'fest' }, { x: 8.5, art: 'los' }], lasten: [{ typ: 'M', x: 0, M: -6 }, { typ: 'F', x: 3.8, Fz: 15 }, { typ: 'q', a: 3.8, b: 10.3, q0: 10 }] });
  eq(r.R.Az, 170.75 / 7, 'Ü15 A'); eq(r.R.Bz, 389.25 / 7, 'Ü15 B'); eq(r.werte(1).M, -6, 'Ü15 M Kragende'); eq(r.werte(3.8).M, -6 + (170.75 / 7) * 2.3, 'Ü15 M(3)');
  eq(r.werte(8.5).M, -16.2, 'Ü15 Stützmoment'); eq(r.maxM.M, -6 + (170.75 / 7) * 2.3 + ((170.75 / 7 - 15) ** 2) / 20, 'Ü15 max M');
}
// Dreieckslast: 0 → 12 kN/m auf 6 m (Kap. 5, T5.4f)
{
  const r = analysiere({ L: 6, lager: [{ x: 0, art: 'fest' }, { x: 6, art: 'los' }], lasten: [{ typ: 'q', a: 0, b: 6, q0: 0, q1: 12 }] });
  eq(r.R.Az, 12, 'Dreieck A'); eq(r.R.Bz, 24, 'Dreieck B'); eq(r.nullstellen[0], 6 / Math.sqrt(3), 'Dreieck x0 = l/√3');
}
// Längslast (IV 6.18.1): n konstant, Fest links
{
  const r = analysiere({ L: 5, lager: [{ x: 0, art: 'fest' }, { x: 5, art: 'los' }], lasten: [{ typ: 'n', a: 0, b: 5, n: 4 }] });
  eq(r.R.Ax, -20, '6.18.1 A_X = −n l'); eq(r.werte(0, 1).N, 20, '6.18.1 N(0) = n l'); eq(r.werte(5, -1).N, 0, '6.18.1 N(l) = 0');
}
console.log(`${ok}/${ok + fail} bestanden`);
process.exit(fail ? 1 : 0);
