/**
 * G4 – Gewichtskräfte, Wichte, Linienlasten und Einheiten (Kapitel 1, K1.4).
 * Werte und Wichten wie im Skript (Tab. 1-2, 1-3): g = 10 m/s² im Bauwesen,
 * Stahlbeton γ = 25 kN/m³, Stahl γ = 78,5 kN/m³, Wasser γ = 10 kN/m³.
 */
import { pick } from './rng.js';
import { tex, fmt } from '../ui/format.js';

const t2 = (x) => tex(x, 3);
const MAT = [
  { name: 'Stahlbeton', gamma: 25, rho: 2500 },
  { name: 'Stahl', gamma: 78.5, rho: 7850 },
  { name: 'Wasser', gamma: 10, rho: 1000 },
];

export const G4 = {
  id: 'G4', kapitel: 1, kompetenzen: ['K1.4'], diffs: [1, 2, 3],
  titel: 'Gewichtskraft und Einheiten',
  beschreibung: 'Gewichtskraft aus Masse (g = 10 m/s²), Eigengewicht aus Volumen und Wichte, Linienlast aus Querschnittsfläche.',
  generate(rnd, diff) {
    if (diff === 1) {
      const variant = pick(rnd, ['kg', 't', 'g']);
      const m = variant === 'kg' ? pick(rnd, [25, 40, 75, 80, 120, 250, 500, 850]) : variant === 't' ? pick(rnd, [0.5, 1.2, 1.5, 2, 3.5, 7.5, 12]) : pick(rnd, [100, 250, 500, 750]);
      const mkg = variant === 'kg' ? m : variant === 't' ? m * 1000 : m / 1000;
      const G = mkg * 10 / 1000; // kN
      return {
        titel: 'Gewichtskraft aus der Masse',
        text: `Ein Körper hat die Masse $m = ${fmt(m, 3)}\\,\\text{${variant}}$. Wie groß ist seine Gewichtskraft $G$? Rechne wie im Bauwesen üblich mit $g = 10\\,\\text{m/s}^2$.`,
        koordinaten: 'Die Einheit des Ergebnisses kannst du im Feld umstellen (N oder kN).',
        typ: 'zahl',
        felder: variant === 'g'
          ? [{ id: 'G', label: 'G', dim: 'kraft', einheit: 'N', wert: G * 1000, fehler: [{ wert: mkg * 9.81, typ: 'g981', text: 'Fast richtig – im Bauwesen wird vereinfachend mit $g = 10\\,\\text{m/s}^2$ statt 9,81 gerechnet (Skript S. 10).' }] }]
          : [{ id: 'G', label: 'G', dim: 'kraft', einheit: 'kN', wert: G, fehler: [{ wert: mkg * 9.81 / 1000, typ: 'g981', text: 'Fast richtig – im Bauwesen wird vereinfachend mit $g = 10\\,\\text{m/s}^2$ statt 9,81 gerechnet (Skript S. 10).' }] }],
        tipps: [
          'Axiom 2: $G = m\\cdot g$. Rechne die Masse zuerst in kg um.',
          '$1\\,\\text{kg}\\cdot 10\\,\\text{m/s}^2 = 10\\,\\text{N}$, also $100\\,\\text{kg} \\hat{=} 1\\,\\text{kN}$.',
          `$m = ${fmt(mkg, 3)}\\,\\text{kg}$`,
        ],
        loesung: { schritte: [
          `$m = ${fmt(m, 3)}\\,\\text{${variant}} = ${fmt(mkg, 3)}\\,\\text{kg}$`,
          `$G = m\\cdot g = ${fmt(mkg, 3)}\\,\\text{kg}\\cdot 10\\,\\text{m/s}^2 = ${fmt(mkg * 10, 2)}\\,\\text{N} = ${t2(G)}\\,\\text{kN}$`,
          'Merkhilfe (Skript S. 15): 100 g ≙ 1 N, 100 kg ≙ 1 kN, 1 t ≙ 10 kN.',
        ] },
        skript: { abschnitt: '1.3, 1.4.5', seite: '10, 15' },
        probe: [G - mkg / 100],
      };
    }
    if (diff === 2) {
      const mat = pick(rnd, MAT.slice(0, 2));
      const b = pick(rnd, [0.2, 0.24, 0.25, 0.3, 0.4, 0.5]);
      const h = pick(rnd, [0.3, 0.4, 0.5, 0.6, 0.8]);
      const A = mat.name === 'Stahl' ? pick(rnd, [0.002, 0.004, 0.005, 0.008]) : b * h;
      const gk = mat.gamma * A;
      const text = mat.name === 'Stahl'
        ? `Ein Stahlträger hat die Querschnittsfläche $A = ${fmt(A * 1e4, 1)}\\,\\text{cm}^2$. Berechne die Linienlast $g_k$ aus Eigengewicht ($\\gamma = 78{,}5\\,\\text{kN/m}^3$).`
        : `Ein Stahlbetonbalken hat den Querschnitt $b/h = ${fmt(b * 100, 0)}/${fmt(h * 100, 0)}\\,\\text{cm}$. Berechne die Linienlast $g_k$ aus Eigengewicht ($\\gamma = 25\\,\\text{kN/m}^3$).`;
      return {
        titel: 'Linienlast aus Eigengewicht',
        text,
        koordinaten: 'Linienlast in kN/m (Kraft je Länge).',
        typ: 'zahl',
        felder: [{ id: 'gk', label: 'g_k', dim: 'streckenlast', einheit: 'kN/m', wert: gk }],
        tipps: [
          'Eine Linienlast ist Kraft je Länge: Wichte × Querschnittsfläche (Skript Tab. 1-5).',
          '$g_k = \\gamma\\cdot A$ – die Fläche muss in m² eingesetzt werden.',
          `$A = ${tex(A, 4)}\\,\\text{m}^2$`,
        ],
        loesung: { schritte: [
          mat.name === 'Stahl' ? `$A = ${fmt(A * 1e4, 1)}\\,\\text{cm}^2 = ${tex(A, 4)}\\,\\text{m}^2$` : `$A = b\\cdot h = ${tex(b, 2)}\\,\\text{m}\\cdot ${tex(h, 2)}\\,\\text{m} = ${tex(A, 4)}\\,\\text{m}^2$`,
          `$g_k = \\gamma\\cdot A = ${tex(mat.gamma, 1)}\\,\\text{kN/m}^3\\cdot ${tex(A, 4)}\\,\\text{m}^2 = ${t2(gk)}\\,\\text{kN/m}$`,
        ] },
        skript: { abschnitt: '1.4.3, Tab. 1-5', seite: '13, 18' },
        probe: [gk - (mat.rho * 10 / 1000) * A],
      };
    }
    // diff 3: Stütze – Gesamtgewicht und Linienlast, gemischte Einheiten
    const b = pick(rnd, [24, 25, 30, 35, 40, 50]);
    const h = pick(rnd, [24, 30, 40, 50, 60, 80]);
    const L = pick(rnd, [2.5, 2.75, 3.0, 3.5, 4.0, 4.5]);
    const A = (b / 100) * (h / 100);
    const gk = 25 * A;
    const G = gk * L;
    return {
      titel: 'Eigengewicht einer Stahlbetonstütze',
      text: `Eine Stahlbetonstütze hat den Querschnitt $b/h = ${b}/${h}\\,\\text{cm}$ und die Höhe $l = ${fmt(L, 2)}\\,\\text{m}$. Berechne die Linienlast $g_k$ in Stablängsrichtung und das gesamte Eigengewicht $G_k$ ($\\gamma = 25\\,\\text{kN/m}^3$).`,
      koordinaten: 'Vergleiche Skript Kap. 6.18, Beispiel 2 (dort ist die Normalkraft am Stützenfuß gleich dem Gesamtgewicht).',
      skizze: {
        breite: 300, hoehe: 280, titel: 'Stahlbetonstütze',
        elemente: [
          { t: 'rechteck', x: 125, y: 30, b: 50, h: 210 },
          { t: 'wand', von: [95, 240], nach: [205, 240], richtung: 90 },
          { t: 'mass', von: [125, 30], nach: [125, 240], abstand: 30, text: `l = ${fmt(L, 2)} m` },
          { t: 'text', bei: [150, 20], text: `b/h = ${b}/${h} cm` },
        ],
      },
      typ: 'zahl',
      felder: [
        { id: 'gk', label: 'g_k', dim: 'streckenlast', einheit: 'kN/m', wert: gk, fehler: [{ wert: 25 * b * h, typ: 'einheit', text: 'Die Querschnittsmaße müssen in **Metern** eingesetzt werden (cm → m).' }] },
        { id: 'G', label: 'G_k', dim: 'kraft', einheit: 'kN', wert: G },
      ],
      tipps: [
        'Rechne alle Maße in Meter um. Linienlast = Wichte × Fläche, Gesamtgewicht = Linienlast × Länge.',
        '$g_k = \\gamma\\cdot b\\cdot h$ und $G_k = g_k\\cdot l$.',
        `$A = ${tex(A, 4)}\\,\\text{m}^2$`,
      ],
      loesung: { schritte: [
        `$A = ${tex(b / 100, 2)}\\,\\text{m}\\cdot ${tex(h / 100, 2)}\\,\\text{m} = ${tex(A, 4)}\\,\\text{m}^2$`,
        `$g_k = \\gamma\\cdot A = 25\\cdot ${tex(A, 4)} = ${t2(gk)}\\,\\text{kN/m}$`,
        `$G_k = g_k\\cdot l = ${t2(gk)}\\cdot ${tex(L, 2)} = ${t2(G)}\\,\\text{kN}$`,
        `Probe über die Masse: $m = \\rho\\cdot V = 2500\\cdot ${tex(A * L, 4)} = ${fmt(2500 * A * L, 1)}\\,\\text{kg}$ → $G = m\\cdot g = ${t2(2500 * A * L * 10 / 1000)}\\,\\text{kN}$ ✓`,
      ] },
      skript: { abschnitt: '1.4.3, 6.18', seite: '13, 81' },
      probe: [G - 2500 * A * L * 10 / 1000],
    };
  },
};
