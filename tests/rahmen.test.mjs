/**
 * Test des Rahmen-Moduls an den Beispielen des Skripts (Kap. 7) und des Übungsskripts (Kap. 5).
 * Aufruf: node tests/rahmen.test.mjs
 */
import { analysiereRahmen, unbestimmtheit } from '../js/statik/rahmen.js';

let ok = 0, fail = 0;
const near = (a, b, t = 1e-6) => Math.abs(a - b) <= t * Math.max(1, Math.abs(b));
function check(cond, msg) { if (cond) ok++; else { fail++; console.error('✗ ' + msg); } }
function eq(a, b, msg) { check(near(a, b), `${msg}: ${a} ≠ ${b}`); }

const portal = (h, b, extra = {}) => ({
  knoten: { K1: [0, h], K2: [0, 0], K3: [b, 0], K4: [b, h] },
  staebe: [{ id: 'S12', von: 'K1', bis: 'K2' }, { id: 'S23', von: 'K2', bis: 'K3' }, { id: 'S34', von: 'K3', bis: 'K4' }],
  ...extra,
});
const dreigelenk = (hl, hr, a, b, extra = {}) => ({
  knoten: { K1: [0, hl], K2: [0, 0], K3: [a, 0], K4: [a + b, 0], K5: [a + b, hr] },
  staebe: [{ id: 'S12', von: 'K1', bis: 'K2' }, { id: 'S23', von: 'K2', bis: 'K3' }, { id: 'S34', von: 'K3', bis: 'K4' }, { id: 'S45', von: 'K4', bis: 'K5' }],
  lager: [{ knoten: 'K1', art: 'fest', name: 'A' }, { knoten: 'K5', art: 'fest', name: 'B' }],
  ...extra,
});

// IV 7.2.1 Übung 1 (V07): Rahmen 4 × 4 m, Festlager (1), Loslager (4), F = 10 kN ← an (4)
{
  const r = analysiereRahmen(portal(4, 4, { lager: [{ knoten: 'K1', art: 'fest', name: 'A' }, { knoten: 'K4', art: 'los', name: 'B' }], lasten: [{ typ: 'F', knoten: 'K4', Fx: -10 }] }));
  eq(r.R.A_x, 10, 'V07 A_x'); eq(r.R.A_z, 0, 'V07 A_z'); eq(r.R.B_z, 0, 'V07 B_z');
  eq(r.werte('S12', 4, -1).M, -40, 'V07 M_21'); eq(r.werte('S23', 2).M, -40, 'V07 M Riegel'); eq(r.werte('S34', 0, 1).M, -40, 'V07 M_34');
  eq(r.werte('S34', 4, -1).M, 0, 'V07 M_43'); eq(r.werte('S23', 2).N, -10, 'V07 N Riegel'); eq(r.werte('S12', 2).V, -10, 'V07 V Stiel links');
  eq(r.werte('S34', 2).V, 10, 'V07 V Stiel rechts'); eq(r.werte('S12', 2).N, 0, 'V07 N Stiel');
  // Eckregel ohne äußere Last (S. 84): M23 = M21, N23 = V21, V23 = −N21
  const s21 = r.werte('S12', 4, -1), s23 = r.werte('S23', 0, 1);
  eq(s23.M, s21.M, 'Ecke M23 = M21'); eq(s23.N, s21.V, 'Ecke N23 = V21'); eq(s23.V, -s21.N, 'Ecke V23 = −N21');
  check(unbestimmtheit(portal(4, 4, { lager: [{ knoten: 'K1', art: 'fest' }, { knoten: 'K4', art: 'los' }] })) === 0, 'V07 statisch bestimmt');
  check(unbestimmtheit(portal(4, 4, { lager: [{ knoten: 'K1', art: 'fest' }, { knoten: 'K4', art: 'fest' }] })) === 1, 'Zweigelenkrahmen 1-fach unbestimmt (S. 83)');
}
// IV 7.3.4 Beispiel 1: Dreigelenkrahmen q = 6 kN/m, 2 + 2 m, h = 3,0 bzw. 1,5 m
for (const [h, AH] of [[3, 4], [1.5, 8]]) {
  const r = analysiereRahmen(dreigelenk(h, h, 2, 2, { gelenke: [{ stab: 'S23', ende: 'bis', art: 'M' }], lasten: [{ typ: 'q', stab: 'S23', q0: 6 }, { typ: 'q', stab: 'S34', q0: 6 }] }));
  eq(r.R.A_z, 12, `Bsp. 1 h=${h} A_V`); eq(r.R.B_z, 12, `Bsp. 1 h=${h} B_V`); eq(r.R.A_x, AH, `Bsp. 1 h=${h} A_H`); eq(r.R.B_x, -AH, `Bsp. 1 h=${h} B_H`);
  eq(r.werte('S12', h, -1).M, -12, `Bsp. 1 h=${h} Eckmoment`); eq(r.werte('S23', 2, -1).M, 0, `Bsp. 1 h=${h} M im Gelenk`);
  eq(r.werte('S23', 1).N, -AH, `Bsp. 1 h=${h} N Riegel`); eq(r.werte('S12', 1).N, -12, `Bsp. 1 h=${h} N Stiel`); eq(r.werte('S12', 1).V, -AH, `Bsp. 1 h=${h} V Stiel`);
  eq(r.werte('S23', 0, 1).V, 12, `Bsp. 1 h=${h} V Riegel links`);
}
// IV 7.3.3 Vergleich (Abb. 7-10): q = 8 kN/m, l = 3 m, h = 3 m
{
  const sys = dreigelenk(3, 3, 1.5, 1.5, { gelenke: [{ stab: 'S23', ende: 'bis', art: 'M' }], lasten: [{ typ: 'q', stab: 'S23', q0: 8 }, { typ: 'q', stab: 'S34', q0: 8 }] });
  const r = analysiereRahmen(sys);
  eq(r.R.A_x, 3, 'Vergleich A_H = 3 kN'); eq(r.werte('S12', 3, -1).M, -9, 'Vergleich Eckmoment −9');
  // Gelenk in der rechten Ecke: rechter Stiel = Pendelstab, A_H = 0, Feldmoment wie Einfeldträger
  const p = analysiereRahmen(portal(3, 3, { lager: [{ knoten: 'K1', art: 'fest', name: 'A' }, { knoten: 'K4', art: 'fest', name: 'B' }], gelenke: [{ stab: 'S23', ende: 'bis', art: 'M' }], lasten: [{ typ: 'q', stab: 'S23', q0: 8 }] }));
  eq(p.R.A_x, 0, 'Vergleich Gelenk in der Ecke A_H = 0'); eq(p.werte('S23', 1.5).M, 9, 'Vergleich ql²/8 = 9'); eq(p.werte('S34', 1.5).M, 0, 'Pendelstab M = 0');
}
// IV Beispiel 4 = ÜS 5.2.1 Beispiel 3 (Ü23): unterschiedliche Fußpunkthöhe 3,0 / 1,5 m
{
  const r = analysiereRahmen(dreigelenk(3, 1.5, 2, 2, { gelenke: [{ stab: 'S23', ende: 'bis', art: 'M' }], lasten: [{ typ: 'q', stab: 'S23', q0: 6 }, { typ: 'q', stab: 'S34', q0: 6 }] }));
  eq(r.R.B_z, 10, 'Ü23 B_V'); eq(r.R.A_z, 14, 'Ü23 A_V'); eq(r.R.A_x, 16 / 3, 'Ü23 A_H'); eq(r.R.B_x, -16 / 3, 'Ü23 B_H');
  eq(r.werte('S12', 3, -1).M, -16, 'Ü23 M_2'); eq(r.werte('S45', 0, 1).M, -8, 'Ü23 M_4'); eq(r.werte('S23', 2, -1).M, 0, 'Ü23 M_3 = 0');
}
// IV Beispiel 2 (V09): Querkraftgelenk bei (3), F = 10 kN an (3) links vom Gelenk, q = 20 kN/m auf (3)–(4)
{
  const r = analysiereRahmen(dreigelenk(4, 2, 3, 2, { gelenke: [{ stab: 'S34', ende: 'von', art: 'V' }], lasten: [{ typ: 'F', knoten: 'K3', Fz: 10 }, { typ: 'q', stab: 'S34', q0: 20 }] }));
  eq(r.R.B_z, 40, 'V09 B_V'); eq(r.R.A_z, 10, 'V09 A_V'); eq(r.R.B_x, 5, 'V09 B_H'); eq(r.R.A_x, -5, 'V09 A_H');
  eq(r.werte('S34', 0, 1).V, 0, 'V09 V im Gelenk');
}
// IV Beispiel 3 (V10): Normalkraftgelenk bei (3), F = 10 kN → an (3), p = 20 kN/m → auf dem linken Stiel
{
  const r = analysiereRahmen(dreigelenk(4, 4, 3, 2, { gelenke: [{ stab: 'S34', ende: 'von', art: 'N' }], lasten: [{ typ: 'q', stab: 'S12', q0: 20, richtung: 'x' }, { typ: 'F', knoten: 'K3', Fx: 10 }] }));
  eq(r.R.B_x, 0, 'V10 B_H'); eq(r.R.B_z, 40, 'V10 B_V'); eq(r.R.A_z, -40, 'V10 A_V'); eq(r.R.A_x, -90, 'V10 A_H');
  eq(r.werte('S34', 0, 1).N, 0, 'V10 N im Gelenk');
}
// ÜS 5.1 Übung (Ü20): Festlager (1), Loslager (5), q = 10 kN/m auf dem Riegel, F = 20 kN ← in halber Stielhöhe (4)
{
  const r = analysiereRahmen({
    knoten: { K1: [0, 4], K2: [0, 0], K3: [4, 0], K4: [4, 2], K5: [4, 4] },
    staebe: [{ id: 'S12', von: 'K1', bis: 'K2' }, { id: 'S23', von: 'K2', bis: 'K3' }, { id: 'S34', von: 'K3', bis: 'K4' }, { id: 'S45', von: 'K4', bis: 'K5' }],
    lager: [{ knoten: 'K1', art: 'fest', name: 'A' }, { knoten: 'K5', art: 'los', name: 'B' }],
    lasten: [{ typ: 'q', stab: 'S23', q0: 10 }, { typ: 'F', knoten: 'K4', Fx: -20 }],
  });
  eq(r.R.A_x, 20, 'Ü20 A_x'); eq(r.R.A_z, 30, 'Ü20 A_z'); eq(r.R.B_z, 10, 'Ü20 B_z');
  eq(r.werte('S12', 4, -1).M, -80, 'Ü20 M_2'); eq(r.werte('S45', 0, 1).M, 0, 'Ü20 M_4 = 0'); eq(r.werte('S34', 0, 1).M, -40, 'Ü20 M_3');
  eq(r.werte('S23', 0, 1).V, 30, 'Ü20 V_23'); eq(r.werte('S23', 4, -1).V, -10, 'Ü20 V_32'); eq(r.nullstellen.S23[0], 3, 'Ü20 x0 = 3 m');
  eq(r.werte('S23', 3).M, -80 + 30 * 3 - 45, 'Ü20 max M im Riegel'); eq(r.werte('S23', 2).N, -20, 'Ü20 N Riegel');
}
// ÜS 5.2.1 Übungsbeispiel (Ü21): Gelenk in der rechten Ecke (3), rechter Stiel Pendelstab
{
  const r = analysiereRahmen(portal(3, 4, { lager: [{ knoten: 'K1', art: 'fest', name: 'A' }, { knoten: 'K4', art: 'fest', name: 'B' }], gelenke: [{ stab: 'S23', ende: 'bis', art: 'M' }], lasten: [{ typ: 'q', stab: 'S23', q0: 10 }, { typ: 'F', knoten: 'K2', Fx: 20 }] }));
  eq(r.R.B_z, 35, 'Ü21 B_z'); eq(r.R.A_z, 5, 'Ü21 A_z'); eq(r.R.A_x, -20, 'Ü21 A_x'); eq(r.R.B_x, 0, 'Ü21 B_x');
  eq(r.werte('S12', 3, -1).M, 60, 'Ü21 M_21'); eq(r.werte('S34', 1).N, -35, 'Ü21 N Pendelstab'); eq(r.werte('S34', 1).M, 0, 'Ü21 M Pendelstab');
}
// ÜS 5.2.1 Beispiel 2 (Ü22): Gelenk bei 2,0 m, q = 6 kN/m auf (3)–(4), H = 2 kN an (2)
{
  const r = analysiereRahmen(dreigelenk(3, 3, 2, 4, { gelenke: [{ stab: 'S23', ende: 'bis', art: 'M' }], lasten: [{ typ: 'q', stab: 'S34', q0: 6 }, { typ: 'F', knoten: 'K2', Fx: 2 }] }));
  eq(r.R.B_z, 17, 'Ü22 B_V'); eq(r.R.A_z, 7, 'Ü22 A_V'); eq(r.R.A_x, 14 / 3, 'Ü22 A_H'); eq(r.R.B_x, -20 / 3, 'Ü22 B_H');
  eq(r.werte('S12', 3, -1).M, -14, 'Ü22 M_2'); eq(r.werte('S45', 0, 1).M, -20, 'Ü22 M_4');
}
// ÜS 5.2.2 (Ü24): Normalkraftgelenk (3), p = 5 kN/m, q = 10 kN/m auf (2)–(3), F = 10 kN → an (3), F = 20 kN ← an (4)
{
  const r = analysiereRahmen(dreigelenk(4, 2, 3, 2, { gelenke: [{ stab: 'S34', ende: 'von', art: 'N' }], lasten: [{ typ: 'q', stab: 'S12', q0: 5, richtung: 'x' }, { typ: 'q', stab: 'S23', q0: 10 }, { typ: 'F', knoten: 'K3', Fx: 10 }, { typ: 'F', knoten: 'K4', Fx: -20 }] }));
  eq(r.R.B_x, 20, 'Ü24 B_H'); eq(r.R.B_z, 17, 'Ü24 B_V'); eq(r.R.A_z, 13, 'Ü24 A_V'); eq(r.R.A_x, -30, 'Ü24 A_H');
  eq(r.werte('S34', 0, 1).N, 0, 'Ü24 N im Gelenk'); eq(r.werte('S12', 4, -1).M, 30 * 4 - 40, 'Ü24 M_21');
}
// IV Abb. 7-9 (V08): Pendelstäbe (1)–(2), (3)–(4), (3)–(5)
{
  const r = analysiereRahmen({
    knoten: { K1: [0, 4], K2: [0, 0], K3: [4, 0], K4: [4, 4], K5: [8, 4] },
    staebe: [{ id: 'S12', von: 'K1', bis: 'K2' }, { id: 'S23', von: 'K2', bis: 'K3' }, { id: 'S34', von: 'K3', bis: 'K4' }, { id: 'S35', von: 'K3', bis: 'K5' }],
    lager: [{ knoten: 'K1', art: 'fest', name: 'A' }, { knoten: 'K4', art: 'fest', name: 'B' }, { knoten: 'K5', art: 'fest', name: 'C' }],
    gelenke: [{ stab: 'S12', ende: 'bis', art: 'M' }, { stab: 'S23', ende: 'bis', art: 'M' }, { stab: 'S34', ende: 'von', art: 'M' }],
    lasten: [{ typ: 'q', stab: 'S23', q0: 10 }, { typ: 'F', knoten: 'K2', Fx: 50 }],
  });
  for (const s of ['S12', 'S34', 'S35']) { eq(r.werte(s, 1).M, 0, `V08 ${s} M = 0`); eq(r.werte(s, 1).V, 0, `V08 ${s} V = 0`); }
  eq(r.werte('S23', 2).M, 20, 'V08 Riegel ql²/8'); eq(r.werte('S12', 2).N, -20, 'V08 Pendelstab (1)–(2) Druck');
  eq(r.werte('S35', 1).N, -50 * Math.SQRT2, 'V08 Diagonale N'); eq(r.werte('S34', 1).N, 30, 'V08 Stiel (3)–(4) Zug');
}
console.log(`${ok}/${ok + fail} bestanden`);
process.exit(fail ? 1 : 0);
