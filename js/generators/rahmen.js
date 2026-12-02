/**
 * Generatoren für Kapitel 7 (Rahmen):
 *   G11 – Rahmen auf Fest- und Loslager: Auflager, Eckmomente, Feldmoment im Riegel (K7.2, K7.3)
 *   G12 – Dreigelenkrahmen: Auflagerreaktionen über die Gelenkbedingung (K7.5), Eckmomente (K7.6)
 * Werte mit Handformeln; die Probe vergleicht mit dem unabhängigen Rahmen-Modul (js/statik/rahmen.js).
 */
import { pick, step } from './rng.js';
import { tex } from '../ui/format.js';
import { analysiereRahmen } from '../statik/rahmen.js';
import { rahmenSkizze, rahmenZustandslinien } from '../statik/rahmenzeichnen.js';

const t2 = (x) => tex(x, 2);
const t1 = (x) => tex(x, 1);
export const KS7 = 'x nach rechts, z nach unten. Jeder Stab hat seine eigene Bezugsfaser (gestrichelt, innen); $N$ Zug positiv, $V$ und $M$ wie in Kap. 6 bezogen auf die Faser – positive Werte auf der Faserseite. Auflagerkräfte $A_x$, $B_x$ **→** positiv, $A_z$, $B_z$ **↑** positiv; Momentengleichungen ↷ positiv.';

function bereinigt(t) {
  for (const f of t.felder || []) {
    if (!f.fehler) continue;
    f.fehler = f.fehler.filter((e) => Math.abs(e.wert - f.wert) > 0.02 * Math.max(1, Math.abs(f.wert)));
    if (!f.fehler.length) delete f.fehler;
  }
  return t;
}

/** Portalrahmen (1) unten links – (2) – (3) – (4) unten rechts; optional Knoten (4) in der rechten Stielhöhe c */
export function portal({ b, h, c = null, lagerRechts = 'los', gelenk = null }) {
  const knoten = { K1: [0, h], K2: [0, 0], K3: [b, 0] };
  const staebe = [{ id: 'S12', von: 'K1', bis: 'K2' }, { id: 'S23', von: 'K2', bis: 'K3' }];
  let rechts = 'K4';
  if (c !== null) {
    knoten.K4 = [b, h - c]; knoten.K5 = [b, h];
    staebe.push({ id: 'S34', von: 'K3', bis: 'K4' }, { id: 'S45', von: 'K4', bis: 'K5' });
    rechts = 'K5';
  } else { knoten.K4 = [b, h]; staebe.push({ id: 'S34', von: 'K3', bis: 'K4' }); }
  return { knoten, staebe, lager: [{ knoten: 'K1', art: 'fest', name: 'A' }, { knoten: rechts, art: lagerRechts, name: 'B' }], gelenke: gelenk ? [gelenk] : [], lasten: [] };
}

export const G11 = {
  id: 'G11', kapitel: 7, kompetenzen: ['K7.2', 'K7.3'], diffs: [1, 2, 3],
  titel: 'Rahmen auf Fest- und Loslager',
  beschreibung: 'Auflagerkräfte, Eckmomente und Feldmoment eines Portalrahmens mit Horizontal- und Streckenlast.',
  generate(rnd, diff) {
    if (diff === 1) return bereinigt(nurH(rnd));
    if (diff === 2) return bereinigt(qUndH(rnd));
    return bereinigt(qUndStiellast(rnd));
  },
};

/* Stufe 1: Horizontallast an der Ecke (2) */
function nurH(rnd) {
  const b = pick(rnd, [3, 4, 5, 6]), h = pick(rnd, [3, 4, 5]);
  const H = step(rnd, 5, 30, 5);
  const sys = portal({ b, h });
  sys.lasten.push({ typ: 'F', knoten: 'K2', Fx: H, label: `H = ${H} kN` });
  const Bz = (H * h) / b, Az = -Bz, Ax = -H, M2 = H * h;
  const r = analysiereRahmen(sys);
  return {
    titel: 'Rahmen mit Horizontallast', kompetenzen: ['K7.2', 'K7.3'],
    text: `Der Rahmen (Breite $${t1(b)}\\,\\text{m}$, Höhe $${t1(h)}\\,\\text{m}$) steht links bei (1) auf einem Festlager und rechts bei (4) auf einem Loslager. An der Ecke (2) greift $H = ${H}\\,\\text{kN}$ (→) an. Berechne $A_z$, $B_z$ und das Moment $M_2$ in der Ecke (2).`,
    koordinaten: KS7,
    skizze: rahmenSkizze(sys, { titel: 'Portalrahmen' }),
    typ: 'zahl',
    felder: [
      { id: 'Az', label: 'A_z', dim: 'kraft', einheit: 'kN', wert: Az, fehler: [{ wert: 0, typ: 'typisch', text: 'Die Horizontalkraft erzeugt ein Moment um (1): $H\\cdot h$. Das müssen die vertikalen Auflagerkräfte als Kräftepaar aufnehmen.' }] },
      { id: 'Bz', label: 'B_z', dim: 'kraft', einheit: 'kN', wert: Bz },
      { id: 'M2', label: 'M_2', dim: 'moment', einheit: 'kNm', wert: M2, fehler: [{ wert: 0, typ: 'typisch', text: 'Im Festlager (1) wirkt $A_x = -H$ – mit Hebelarm $h$ bis zur Ecke.' }] },
    ],
    tipps: [R0`$\sum X = 0$: $A_x = -H$`, R0`$\sum M_{(1)}$ (↷): $H\cdot h - B_z\cdot b = 0$`, R0`Linker Stiel von unten: $M_2 = -h\cdot A_x$`],
    loesung: {
      skizze: rahmenZustandslinien(sys),
      schritte: [
        `$\\sum X = 0$: $A_x = -${H}\\,\\text{kN}$ (←)`,
        `$\\sum M_{(1)}$ (↷): $${H}\\cdot ${t1(h)} - B_z\\cdot ${t1(b)} = 0 \\Rightarrow B_z = ${t2(Bz)}\\,\\text{kN}$; $\\sum Z$: $A_z = ${t2(Az)}\\,\\text{kN}$ (nach unten)`,
        `Linker Stiel (Teilsystem bis (2)): $M_2 = -${t1(h)}\\cdot A_x = ${t2(M2)}\\,\\text{kNm}$ (Faser innen gezogen)`,
        `Das Moment geht um die Ecke und fällt im Riegel linear auf $0$ bei (3); im rechten Stiel ist $M = 0$ (Loslager, keine Horizontalkraft).`,
      ],
      ergebnis: `$A_z = ${t2(Az)}\\,\\text{kN}$, $B_z = ${t2(Bz)}\\,\\text{kN}$, $M_2 = ${t2(M2)}\\,\\text{kNm}$`,
    },
    skript: { abschnitt: '7.1, 7.2', seite: '83–85' },
    probe: [r.R.A_z - Az, r.R.B_z - Bz, r.R.A_x - Ax, r.werte('S12', h, -1).M - M2, r.werte('S23', 0, 1).M - M2],
  };
}

/* Stufe 2: Streckenlast auf dem Riegel und Horizontallast an (2) */
function qUndH(rnd) {
  for (;;) {
    const b = pick(rnd, [4, 5, 6]), h = pick(rnd, [3, 4]);
    const q = step(rnd, 4, 12, 1), H = step(rnd, 5, 20, 5);
    const Bz = (q * b) / 2 + (H * h) / b, Az = q * b - Bz;
    if (Az < 0.2 * q * b) continue;
    const M2 = H * h, x0 = Az / q, maxM = M2 + (Az * Az) / (2 * q);
    const sys = portal({ b, h });
    sys.lasten.push({ typ: 'q', stab: 'S23', q0: q, label: `q = ${q} kN/m` }, { typ: 'F', knoten: 'K2', Fx: H, label: `H = ${H} kN` });
    const r = analysiereRahmen(sys);
    return {
      titel: 'Rahmen mit Streckenlast und Horizontallast', kompetenzen: ['K7.3'],
      text: `Rahmen ($b = ${t1(b)}\\,\\text{m}$, $h = ${t1(h)}\\,\\text{m}$), Festlager (1) links, Loslager (4) rechts. Der Riegel trägt $q = ${q}\\,\\text{kN/m}$, an der Ecke (2) wirkt $H = ${H}\\,\\text{kN}$ (→). Berechne $B_z$, das Eckmoment $M_2$ und das größte Moment im Riegel mit seiner Lage $x_0$ (ab (2)).`,
      koordinaten: KS7,
      skizze: rahmenSkizze(sys, { titel: 'Portalrahmen' }),
      typ: 'zahl',
      felder: [
        { id: 'Bz', label: 'B_z', dim: 'kraft', einheit: 'kN', wert: Bz, fehler: [{ wert: (q * b) / 2, typ: 'typisch', text: 'Die Horizontalkraft vergrößert $B_z$ um $H\\,h/b$.' }] },
        { id: 'M2', label: 'M_2', dim: 'moment', einheit: 'kNm', wert: M2 },
        { id: 'x0', label: 'x_0', dim: 'laenge', einheit: 'm', wert: x0, fehler: [{ wert: b / 2, typ: 'typisch', text: 'Wegen $H$ ist $A_z \\neq B_z$ – die Nullstelle liegt nicht in Riegelmitte: $x_0 = A_z/q$.' }] },
        { id: 'maxM', label: '\\max M', dim: 'moment', einheit: 'kNm', wert: maxM, fehler: [{ wert: (Az * Az) / (2 * q), typ: 'typisch', text: 'Der Riegel beginnt nicht mit $M = 0$: Das Eckmoment $M_2$ geht um die Ecke. $\\max M = M_2 + A_z^2/(2q)$.' }] },
      ],
      tipps: [R0`$\sum M_{(1)}$ (↷): $q\,b^2/2 + H\,h - B_z\,b = 0$`, R0`$M_2 = H\cdot h$ (linker Stiel, $A_x = -H$)`, R0`Im Riegel: $V(x) = A_z - q\,x$, $\max M = M_2 + A_z^2/(2q)$`],
      loesung: {
        skizze: rahmenZustandslinien(sys),
        schritte: [
          `$A_x = -${H}\\,\\text{kN}$; $B_z = ${q}\\cdot ${t1(b)}/2 + ${H}\\cdot ${t1(h)}/${t1(b)} = ${t2(Bz)}\\,\\text{kN}$; $A_z = ${t2(Az)}\\,\\text{kN}$`,
          `$M_2 = ${H}\\cdot ${t1(h)} = ${t2(M2)}\\,\\text{kNm}$ (Moment geht um die Ecke: $M_{23} = M_{21}$)`,
          `Riegel: $x_0 = A_z/q = ${t2(x0)}\\,\\text{m}$, $\\max M = ${t2(M2)} + ${t2(Az)}^2/(2\\cdot ${q}) = ${t2(maxM)}\\,\\text{kNm}$`,
          `Bei (3): $M = 0$, weil der rechte Stiel auf dem Loslager keine Horizontalkraft bekommt.`,
        ],
        ergebnis: `$B_z = ${t2(Bz)}\\,\\text{kN}$, $M_2 = ${t2(M2)}\\,\\text{kNm}$, $\\max M = ${t2(maxM)}\\,\\text{kNm}$ bei $x_0 = ${t2(x0)}\\,\\text{m}$`,
      },
      skript: { abschnitt: '7.2; 6.16', seite: '84–85' },
      probe: [r.R.B_z - Bz, r.werte('S23', 0, 1).M - M2, r.nullstellen.S23[0] - x0, r.werte('S23', x0).M - maxM, r.werte('S34', 0, 1).M],
    };
  }
}

/* Stufe 3: Streckenlast auf dem Riegel und waagerechte Last am rechten Stiel (wie Übungsskript 5.1) */
function qUndStiellast(rnd) {
  for (;;) {
    const b = pick(rnd, [4, 5, 6]), h = pick(rnd, [3, 4, 5]);
    const c = step(rnd, 1, h - 1, 0.5);
    const q = step(rnd, 4, 12, 1), F = step(rnd, 5, 30, 5);
    const Bz = ((q * b * b) / 2 - F * c) / b, Az = q * b - Bz;
    if (Bz < 0.1 * q * b || Az > 0.95 * q * b) continue;
    const M2 = -F * h, M3 = -F * (h - c), x0 = Az / q, maxM = M2 + (Az * Az) / (2 * q);
    if (maxM < 2) continue; // positives Feldmoment im Riegel
    const sys = portal({ b, h, c });
    sys.lasten.push({ typ: 'q', stab: 'S23', q0: q, label: `q = ${q} kN/m` }, { typ: 'F', knoten: 'K4', Fx: -F, label: `F = ${F} kN` });
    const r = analysiereRahmen(sys);
    return {
      titel: 'Rahmen mit Last am Stiel', kompetenzen: ['K7.2', 'K7.3'],
      text: `Rahmen ($b = ${t1(b)}\\,\\text{m}$, $h = ${t1(h)}\\,\\text{m}$), Festlager (1) links, Loslager (5) rechts. Der Riegel trägt $q = ${q}\\,\\text{kN/m}$; am rechten Stiel greift $${t1(c)}\\,\\text{m}$ über (5) bei (4) die Kraft $F = ${F}\\,\\text{kN}$ (←) an. Berechne $B_z$, die Eckmomente $M_2$ und $M_3$ sowie das größte Riegelmoment.`,
      koordinaten: KS7,
      skizze: rahmenSkizze(sys, { titel: 'Portalrahmen mit Stiellast' }),
      typ: 'zahl',
      felder: [
        { id: 'Bz', label: 'B_z', dim: 'kraft', einheit: 'kN', wert: Bz, fehler: [{ wert: (q * b) / 2, typ: 'typisch', text: 'Die Stiellast erzeugt um (1) das Moment $F\\cdot c$ – sie entlastet B.' }] },
        { id: 'M2', label: 'M_2', dim: 'moment', einheit: 'kNm', wert: M2 },
        { id: 'M3', label: 'M_3', dim: 'moment', einheit: 'kNm', wert: M3, fehler: [{ wert: -F * h, typ: 'typisch', text: 'Rechter Stiel von unten: Unterhalb von (4) wirkt keine Horizontalkraft (Loslager). Hebelarm von F bis (3) ist $h - c$.' }] },
        { id: 'maxM', label: '\\max M', dim: 'moment', einheit: 'kNm', wert: maxM },
      ],
      tipps: [R0`$\sum X$: $A_x = F$; $\sum M_{(1)}$ (↷): $q\,b^2/2 - F\,c - B_z\,b = 0$`, R0`$M_2 = -h\cdot A_x$; $M_3$ aus dem rechten Stiel: Hebelarm von F bis (3)`, R0`$\max M = M_2 + A_z^2/(2q)$`],
      loesung: {
        skizze: rahmenZustandslinien(sys),
        schritte: [
          `$A_x = ${F}\\,\\text{kN}$; $B_z = (${q}\\cdot ${t1(b)}^2/2 - ${F}\\cdot ${t1(c)})/${t1(b)} = ${t2(Bz)}\\,\\text{kN}$; $A_z = ${t2(Az)}\\,\\text{kN}$`,
          `$M_2 = -${t1(h)}\\cdot ${F} = ${t2(M2)}\\,\\text{kNm}$; $M_3 = -${F}\\cdot ${t1(h - c)} = ${t2(M3)}\\,\\text{kNm}$; unterhalb von (4) ist $M = 0$`,
          `Riegel: $x_0 = ${t2(x0)}\\,\\text{m}$, $\\max M = ${t2(M2)} + ${t2(Az)}^2/(2\\cdot ${q}) = ${t2(maxM)}\\,\\text{kNm}$`,
        ],
        ergebnis: `$B_z = ${t2(Bz)}\\,\\text{kN}$, $M_2 = ${t2(M2)}$, $M_3 = ${t2(M3)}$, $\\max M = ${t2(maxM)}\\,\\text{kNm}$`,
      },
      skript: { abschnitt: '7.2; Übungsskript 5.1', seite: '84–85' },
      probe: [r.R.B_z - Bz, r.werte('S12', h, -1).M - M2, r.werte('S23', b, -1).M - M3, r.werte('S23', x0).M - maxM, r.werte('S45', 0, 1).M],
    };
  }
}

/* ======================================================================== */
export function dreigelenkSys({ a, b, hl, hr, q, H = 0 }) {
  const l = a + b;
  const sys = {
    knoten: { K1: [0, hl], K2: [0, 0], K3: [a, 0], K4: [l, 0], K5: [l, hr] },
    staebe: [{ id: 'S12', von: 'K1', bis: 'K2' }, { id: 'S23', von: 'K2', bis: 'K3' }, { id: 'S34', von: 'K3', bis: 'K4' }, { id: 'S45', von: 'K4', bis: 'K5' }],
    lager: [{ knoten: 'K1', art: 'fest', name: 'A' }, { knoten: 'K5', art: 'fest', name: 'B' }],
    gelenke: [{ stab: 'S23', ende: 'bis', art: 'M' }],
    lasten: [{ typ: 'q', stab: 'S23', q0: q, label: `q = ${q} kN/m` }, { typ: 'q', stab: 'S34', q0: q }],
  };
  if (H) sys.lasten.push({ typ: 'F', knoten: 'K2', Fx: H, label: `H = ${H} kN` });
  return sys;
}

/** Handformeln Dreigelenkrahmen (Gelenk bei a, Volllast q, H an (2), Fußpunkte hl / hr unter dem Riegel) */
export function dreigelenkHand({ a, b, hl, hr, q, H = 0 }) {
  const l = a + b;
  const Bx = ((q * l * (b - l)) / 2 - H * hl) / ((l * hr) / b - hr + hl);
  const Bz = ((q * b * b) / 2 - hr * Bx) / b;
  const Az = q * l - Bz, Ax = -H - Bx;
  return { Ax, Az, Bx, Bz, M2: -hl * Ax, M4: hr * Bx };
}

export const G12 = {
  id: 'G12', kapitel: 7, kompetenzen: ['K7.5', 'K7.6'], diffs: [1, 2, 3],
  titel: 'Dreigelenkrahmen',
  beschreibung: 'Auflagerreaktionen über die Gelenkbedingung M = 0, Eckmomente.',
  generate(rnd, diff) {
    if (diff === 1) {
      const a = pick(rnd, [2, 2.5, 3]), h = pick(rnd, [2, 3, 4]), q = step(rnd, 4, 12, 1);
      return bereinigt(dreigelenkAufgabe({ a, b: a, hl: h, hr: h, q, H: 0 }, 1));
    }
    if (diff === 2) {
      const a = pick(rnd, [2, 3]), b = pick(rnd, [3, 4]), h = pick(rnd, [3, 4]), q = step(rnd, 4, 10, 1), H = step(rnd, 0, 10, 2);
      return bereinigt(dreigelenkAufgabe({ a, b, hl: h, hr: h, q, H }, 2));
    }
    const a = pick(rnd, [2, 3]), b = pick(rnd, [2, 3]), hl = pick(rnd, [3, 4]), hr = pick(rnd, [1.5, 2]), q = step(rnd, 4, 10, 1);
    return bereinigt(dreigelenkAufgabe({ a, b, hl, hr, q, H: 0 }, 3));
  },
};

function dreigelenkAufgabe(p, diff) {
  const { a, b, hl, hr, q, H } = p;
  const l = a + b;
  const w = dreigelenkHand(p);
  const sys = dreigelenkSys(p);
  const r = analysiereRahmen(sys);
  const sym = diff === 1;
  const lage = hl === hr ? `beide Fußpunkte $${t1(hl)}\\,\\text{m}$ unter dem Riegel` : `Fußpunkt (1) $${t1(hl)}\\,\\text{m}$, Fußpunkt (5) $${t1(hr)}\\,\\text{m}$ unter dem Riegel`;
  const felder = sym ? [
    { id: 'Az', label: 'A_z', dim: 'kraft', einheit: 'kN', wert: w.Az },
    { id: 'Ax', label: 'A_x', dim: 'kraft', einheit: 'kN', wert: w.Ax, fehler: [{ wert: 0, typ: 'typisch', text: 'Beim Dreigelenkrahmen gibt es Horizontalkräfte („Schub“) – die Gelenkbedingung $M_{(3)} = 0$ liefert sie.' }] },
    { id: 'M2', label: 'M_2', dim: 'moment', einheit: 'kNm', wert: w.M2 },
  ] : [
    { id: 'Bz', label: 'B_z', dim: 'kraft', einheit: 'kN', wert: w.Bz, fehler: [{ wert: (q * l) / 2, typ: 'typisch', text: 'Das System ist nicht symmetrisch – erst $\\sum M_{(1)}$ und die Gelenkbedingung aufstellen.' }] },
    { id: 'Bx', label: 'B_x', dim: 'kraft', einheit: 'kN', wert: w.Bx },
    { id: 'Ax', label: 'A_x', dim: 'kraft', einheit: 'kN', wert: w.Ax },
    { id: 'M2', label: 'M_2', dim: 'moment', einheit: 'kNm', wert: w.M2 },
  ];
  const hTxt = H ? `, an der Ecke (2) wirkt $H = ${H}\\,\\text{kN}$ (→)` : '';
  return {
    titel: diff === 3 ? 'Dreigelenkrahmen mit ungleichen Fußpunkten' : 'Dreigelenkrahmen', kompetenzen: diff === 1 ? ['K7.5', 'K7.6'] : ['K7.5'],
    text: `Dreigelenkrahmen mit Festlagern (1) und (5) und einem Momentengelenk (3) im Riegel, $${t1(a)}\\,\\text{m}$ von (2) (Riegellänge $${t1(l)}\\,\\text{m}$, ${lage}). Der Riegel trägt $q = ${q}\\,\\text{kN/m}$${hTxt}. Berechne ${sym ? '$A_z$, $A_x$ und das Eckmoment $M_2$' : '$B_z$, $B_x$, $A_x$ und das Eckmoment $M_2$'}.`,
    koordinaten: KS7,
    skizze: rahmenSkizze(sys, { titel: 'Dreigelenkrahmen' }),
    typ: 'zahl',
    felder,
    tipps: [
      R0`$\sum M_{(1)} = 0$ am Gesamtsystem (↷)`,
      R0`Gelenkbedingung: Teilsystem rechts von (3) – $\sum M_{(3)} = 0$`,
      R0`Linker Stiel von unten: $M_2 = -h_{(1)}\cdot A_x$`,
    ],
    loesung: {
      skizze: rahmenZustandslinien(sys),
      schritte: [
        `$\\sum M_{(1)}$ (↷): $${q}\\cdot ${t1(l)}^2/2${H ? ` + ${H}\\cdot ${t1(hl)}` : ''} - B_z\\cdot ${t1(l)}${hl !== hr ? ` - B_x\\cdot (${t1(hr)} - ${t1(hl)})` : ''} = 0$`,
        `Gelenk (3), rechtes Teilsystem: $${q}\\cdot ${t1(b)}^2/2 - B_z\\cdot ${t1(b)} - B_x\\cdot ${t1(hr)} = 0$`,
        `$\\Rightarrow B_z = ${t2(w.Bz)}\\,\\text{kN}$, $B_x = ${t2(w.Bx)}\\,\\text{kN}$; $A_z = ${t2(w.Az)}\\,\\text{kN}$, $A_x = ${t2(w.Ax)}\\,\\text{kN}$`,
        `$M_2 = -${t1(hl)}\\cdot (${t2(w.Ax)}) = ${t2(w.M2)}\\,\\text{kNm}$${sym ? ` $= -q\\,l^2/8$ – unabhängig von der Höhe` : ''}`,
      ],
      ergebnis: `$A_x = ${t2(w.Ax)}$, $A_z = ${t2(w.Az)}$, $B_x = ${t2(w.Bx)}$, $B_z = ${t2(w.Bz)}\\,\\text{kN}$, $M_2 = ${t2(w.M2)}\\,\\text{kNm}$`,
    },
    skript: { abschnitt: '7.3.3, 7.3.4', seite: '89–94' },
    probe: [r.R.A_x - w.Ax, r.R.A_z - w.Az, r.R.B_x - w.Bx, r.R.B_z - w.Bz, r.werte('S12', hl, -1).M - w.M2, r.werte('S23', a, -1).M, r.werte('S45', 0, 1).M - w.M4],
  };
}

/** String.raw für Tipps */
function R0(s, ...v) { return String.raw(s, ...v); }
