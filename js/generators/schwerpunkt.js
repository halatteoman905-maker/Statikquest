/**
 * Generator für Kapitel 4 (Schwerpunkt zusammengesetzter Flächen).
 * Bezugssystem wie im Skript-Beispiel (Abb. 4-5) an der Oberkante: z̄ nach unten; ȳ hier von der
 * linken Kante nach rechts. Ausschnitte werden als negative Fläche bilanziert (Skript S. 38).
 * Probe: Die Flächenmomente um den berechneten Schwerpunkt verschwinden.
 */
import { pick } from './rng.js';
import { tex, fmt } from '../ui/format.js';

const t2 = (x) => tex(x, 2);
const KS = 'Bezugssystem an der **Oberkante**: $\\bar z$ nach unten; $\\bar y$ von der **linken Kante** nach rechts. Maße in cm. Ausschnitte zählen als **negative Fläche**.';

/** Skizze einer zusammengesetzten Fläche: teile = [{y, z, b, h, loch}] in cm (y nach rechts, z nach unten) */
export function flaeche({ teile, B, H, titel, massOben = [], massRechts = [], umriss = null, trenn = [] }) {
  const k = Math.min(260 / B, 200 / H);
  const x0 = 90, y0 = 70;
  const X = (y) => x0 + y * k, Y = (z) => y0 + z * k;
  const el = [];
  // Umriss als eine Fläche (Zerlegung nur gestrichelt) oder einzelne Rechtecke
  if (umriss) el.push({ t: 'koerper', punkte: umriss.map(([y, z]) => [X(y), Y(z)]) });
  else for (const t of teile.filter((p) => !p.loch)) el.push({ t: 'rechteck', x: X(t.y), y: Y(t.z), b: t.b * k, h: t.h * k });
  for (const [a, b] of trenn) el.push({ t: 'linie', von: [X(a[0]), Y(a[1])], nach: [X(b[0]), Y(b[1])], stil: 'hilf' });
  for (const t of teile.filter((p) => p.loch)) el.push({ t: 'rechteck', x: X(t.y), y: Y(t.z), b: t.b * k, h: t.h * k, loch: true });
  // Bezugssystem links neben der Oberkante (Ursprung auf Höhe der Oberkante, ȳ ab der linken Kante)
  const O = [X(0) - 56, Y(0)];
  el.push({ t: 'linie', von: O, nach: [X(0), Y(0)], stil: 'hilf' });
  el.push({ t: 'kraft', an: O, winkel: 0, laenge: 30, modus: 'weg', art: 'neutral', label: 'ȳ', lpos: [O[0] + 36, O[1] - 10] });
  el.push({ t: 'kraft', an: O, winkel: 90, laenge: 30, modus: 'weg', art: 'neutral', label: 'z̄', lpos: [O[0] - 12, O[1] + 34] });
  // Maßketten: oben (Breiten) und rechts (Höhen)
  for (let i = 0; i + 1 < massOben.length; i++) {
    el.push({ t: 'mass', von: [X(massOben[i]), Y(0) - 16], nach: [X(massOben[i + 1]), Y(0) - 16], abstand: 0, text: fmt(massOben[i + 1] - massOben[i], 1), hilfslinien: false });
  }
  for (let i = 0; i + 1 < massRechts.length; i++) {
    el.push({ t: 'mass', von: [X(B) + 22, Y(massRechts[i])], nach: [X(B) + 22, Y(massRechts[i + 1])], abstand: 0, text: fmt(massRechts[i + 1] - massRechts[i], 1), hilfslinien: false });
  }
  return { breite: 470, hoehe: Math.round(Y(H) + 40), titel, elemente: el };
}

/** Tabelle wie im Skript (Tabelle 4-1) als Rich-Text */
export function tabelle(rows, mitY) {
  const head = mitY ? '| Fläche | $A_i$ [cm²] | $\\bar y_{Si}$ [cm] | $A_i\\bar y_{Si}$ [cm³] | $\\bar z_{Si}$ [cm] | $A_i\\bar z_{Si}$ [cm³] |' : '| Fläche | $A_i$ [cm²] | $\\bar z_{Si}$ [cm] | $A_i\\bar z_{Si}$ [cm³] |';
  const sep = mitY ? '|---|---|---|---|---|---|' : '|---|---|---|---|';
  const lines = rows.map((r) => mitY
    ? `| ${r.name} | ${t2(r.A)} | ${t2(r.y)} | ${t2(r.A * r.y)} | ${t2(r.z)} | ${t2(r.A * r.z)} |`
    : `| ${r.name} | ${t2(r.A)} | ${t2(r.z)} | ${t2(r.A * r.z)} |`);
  const SA = rows.reduce((s, r) => s + r.A, 0), SAy = rows.reduce((s, r) => s + r.A * r.y, 0), SAz = rows.reduce((s, r) => s + r.A * r.z, 0);
  lines.push(mitY ? `| **Σ** | ${t2(SA)} | | ${t2(SAy)} | | ${t2(SAz)} |` : `| **Σ** | ${t2(SA)} | | ${t2(SAz)} |`);
  return [head, sep, ...lines].join('\n');
}

export const G7 = {
  id: 'G7', kapitel: 4, kompetenzen: ['K4.2'], diffs: [1, 2, 3],
  titel: 'Schwerpunkt zusammengesetzter Flächen',
  beschreibung: 'T-Querschnitt, Rechteck mit Ausschnitt, L-Fläche – tabellarisch mit dem Momentensatz.',
  generate(rnd, diff) {
    if (diff === 1) return tQuerschnitt(rnd);
    if (diff === 2) return mitAusschnitt(rnd);
    return lFlaeche(rnd);
  },
};

/* Stufe 1: T-Querschnitt (symmetrisch) – nur z̄_S */
function tQuerschnitt(rnd) {
  const B = pick(rnd, [20, 24, 30, 36, 40]), t = pick(rnd, [4, 5, 6, 8, 10]);
  const b = pick(rnd, [4, 6, 8, 10].filter((x) => x <= B / 2.5)), h = pick(rnd, [12, 16, 20, 24, 30]);
  const umgedreht = rnd() < 0.3; // Flansch unten
  const H = t + h;
  const rows = umgedreht
    ? [{ name: '1 Steg', A: b * h, y: B / 2, z: h / 2 }, { name: '2 Flansch', A: B * t, y: B / 2, z: h + t / 2 }]
    : [{ name: '1 Flansch', A: B * t, y: B / 2, z: t / 2 }, { name: '2 Steg', A: b * h, y: B / 2, z: t + h / 2 }];
  const A = rows.reduce((s, r) => s + r.A, 0);
  const zS = rows.reduce((s, r) => s + r.A * r.z, 0) / A;
  const teile = umgedreht
    ? [{ y: (B - b) / 2, z: 0, b, h }, { y: 0, z: h, b: B, h: t }]
    : [{ y: 0, z: 0, b: B, h: t }, { y: (B - b) / 2, z: t, b, h }];
  const fehler = [];
  if (Math.abs(H / 2 - zS) > 0.02 * zS) fehler.push({ wert: H / 2, typ: 'typisch', text: 'Die halbe Gesamthöhe gilt nur, wenn die Fläche auch zur **waagerechten** Achse symmetrisch ist.' });
  const mean = (rows[0].z + rows[1].z) / 2;
  if (Math.abs(mean - zS) > 0.02 * zS && Math.abs(mean - H / 2) > 0.01) fehler.push({ wert: mean, typ: 'typisch', text: 'Einfacher Mittelwert der Teilschwerpunkte – gewichte mit den Flächen $A_i$.' });
  return {
    titel: umgedreht ? 'Umgekehrter T-Querschnitt' : 'T-Querschnitt',
    kompetenzen: ['K4.2'],
    text: `Bestimme die Gesamtfläche $A$ und den Schwerpunktabstand $\\bar z_S$ von der Oberkante. Flansch ${B} × ${t} cm, Steg ${b} × ${h} cm (mittig).`,
    koordinaten: KS + ' Die Fläche ist symmetrisch zur senkrechten Achse – $\\bar y_S$ liegt auf dieser Achse.',
    skizze: flaeche({
      teile, B, H, titel: 'T-Querschnitt', massOben: [0, (B - b) / 2, (B + b) / 2, B], massRechts: umgedreht ? [0, h, H] : [0, t, H],
      umriss: umgedreht
        ? [[(B - b) / 2, 0], [(B + b) / 2, 0], [(B + b) / 2, h], [B, h], [B, H], [0, H], [0, h], [(B - b) / 2, h]]
        : [[0, 0], [B, 0], [B, t], [(B + b) / 2, t], [(B + b) / 2, H], [(B - b) / 2, H], [(B - b) / 2, t], [0, t]],
      trenn: umgedreht ? [[[(B - b) / 2, h], [(B + b) / 2, h]]] : [[[(B - b) / 2, t], [(B + b) / 2, t]]],
    }),
    typ: 'zahl',
    felder: [
      { id: 'A', label: 'A', dim: 'flaeche', einheit: 'cm²', wert: A },
      { id: 'zS', label: '\\bar z_S', dim: 'laenge', einheit: 'cm', wert: zS, fehler },
    ],
    tipps: [
      'Zerlege in zwei Rechtecke (Flansch, Steg). Die senkrechte Symmetrieachse enthält den Schwerpunkt – gesucht ist nur $\\bar z_S$.',
      '$\\bar z_S = \\dfrac{\\sum A_i\\,\\bar z_{Si}}{\\sum A_i}$ – Teilschwerpunkte jeweils in der Rechteckmitte.',
      `$\\sum A_i = ${t2(A)}\\,\\text{cm}^2$, $\\sum A_i\\bar z_{Si} = ${t2(A * zS)}\\,\\text{cm}^3$`,
    ],
    loesung: {
      text: tabelle(rows, false),
      schritte: [
        `$\\bar z_S = \\dfrac{${t2(A * zS)}}{${t2(A)}} = ${tex(zS, 3)}\\,\\text{cm}$`,
        `Probe: $\\sum A_i(\\bar z_{Si} - \\bar z_S) = ${rows.map((r) => `${t2(r.A)}\\cdot(${t2(r.z)} - ${tex(zS, 2)})`).join(' + ')} \\approx 0$ ✓`,
      ],
      ergebnis: `$A = ${t2(A)}\\,\\text{cm}^2$, $\\bar z_S = ${tex(zS, 2)}\\,\\text{cm}$ unter der Oberkante`,
    },
    skript: { abschnitt: '4.5', seite: '38–40' },
    probe: [rows.reduce((s, r) => s + r.A * (r.z - zS), 0), A - rows.reduce((s, r) => s + r.A, 0)],
  };
}

/* Stufe 2: Rechteck mit rechteckigem Ausschnitt (mittig) – z̄_S */
function mitAusschnitt(rnd) {
  const B = pick(rnd, [20, 24, 25, 30, 40]), H = pick(rnd, [20, 24, 30, 36, 40]);
  const b = pick(rnd, [6, 8, 10, 12].filter((x) => x <= B / 2)), h = pick(rnd, [6, 8, 10, 12].filter((x) => x <= H / 2));
  const lage = pick(rnd, ['unten', 'oben', 'innen']);
  const zc = lage === 'unten' ? H - h / 2 : lage === 'oben' ? h / 2 : pick(rnd, [h / 2 + 4, H / 2, H - h / 2 - 4].filter((z) => z - h / 2 >= 2 && z + h / 2 <= H - 2));
  const rows = [{ name: '1 Rechteck', A: B * H, y: B / 2, z: H / 2 }, { name: '2 Ausschnitt', A: -b * h, y: B / 2, z: zc }];
  const A = B * H - b * h;
  const zS = (B * H * H / 2 - b * h * zc) / A;
  const lageText = lage === 'unten' ? 'an der Unterkante' : lage === 'oben' ? 'an der Oberkante' : `im Inneren (Mitte ${fmt(zc, 1)} cm unter der Oberkante)`;
  const fehler = [{ wert: (B * H * H / 2 + b * h * zc) / (B * H + b * h), typ: 'vorzeichen', text: 'Den Ausschnitt **abziehen**: Er geht mit negativer Fläche $-b\\cdot h$ in beide Summen ein.' }];
  if (Math.abs(H / 2 - zS) > 0.02 * zS) fehler.push({ wert: H / 2, typ: 'typisch', text: 'Das ist der Schwerpunkt des vollen Rechtecks. Der Ausschnitt verschiebt den Schwerpunkt.' });
  return {
    titel: 'Rechteck mit Ausschnitt',
    kompetenzen: ['K4.2'],
    text: `Aus einem Rechteck ${B} × ${H} cm (Breite × Höhe) ist mittig ein Rechteck ${b} × ${h} cm ${lageText} ausgeschnitten. Bestimme die Fläche $A$ und den Schwerpunktabstand $\\bar z_S$ von der Oberkante.`,
    koordinaten: KS + ' Die Fläche ist symmetrisch zur senkrechten Achse.',
    skizze: flaeche({
      teile: [{ y: 0, z: 0, b: B, h: H }, { y: (B - b) / 2, z: zc - h / 2, b, h, loch: true }], B, H, titel: 'Rechteck mit Ausschnitt',
      massOben: [0, (B - b) / 2, (B + b) / 2, B], massRechts: [...new Set([0, zc - h / 2, zc + h / 2, H])].sort((p, q) => p - q),
    }),
    typ: 'zahl',
    felder: [
      { id: 'A', label: 'A', dim: 'flaeche', einheit: 'cm²', wert: A, fehler: [{ wert: B * H + b * h, typ: 'vorzeichen', text: 'Der Ausschnitt wird **abgezogen**.' }] },
      { id: 'zS', label: '\\bar z_S', dim: 'laenge', einheit: 'cm', wert: zS, fehler },
    ],
    tipps: [
      'Volles Rechteck als Fläche 1, Ausschnitt als Fläche 2 mit **negativer** Fläche (Skript S. 38/40).',
      `Fläche 1: $${B * H}\\,\\text{cm}^2$ bei $\\bar z = ${tex(H / 2, 1)}$; Fläche 2: $-${b * h}\\,\\text{cm}^2$ bei $\\bar z = ${tex(zc, 1)}\\,\\text{cm}$`,
      `$\\sum A_i = ${t2(A)}\\,\\text{cm}^2$, $\\sum A_i\\bar z_{Si} = ${t2(A * zS)}\\,\\text{cm}^3$`,
    ],
    loesung: {
      text: tabelle(rows, false),
      schritte: [`$\\bar z_S = \\dfrac{${t2(A * zS)}}{${t2(A)}} = ${tex(zS, 3)}\\,\\text{cm}$`, `Der Schwerpunkt rückt vom Ausschnitt **weg**: ${zS < H / 2 ? 'nach oben' : 'nach unten'} gegenüber $H/2 = ${tex(H / 2, 1)}\\,\\text{cm}$.`],
      ergebnis: `$A = ${t2(A)}\\,\\text{cm}^2$, $\\bar z_S = ${tex(zS, 2)}\\,\\text{cm}$`,
    },
    skript: { abschnitt: '4.5, Beispiel', seite: '38–40' },
    probe: [rows.reduce((s, r) => s + r.A * (r.z - zS), 0)],
  };
}

/* Stufe 3: L-Fläche – ȳ_S und z̄_S */
function lFlaeche(rnd) {
  const H = pick(rnd, [20, 24, 30, 40]), B = pick(rnd, [16, 20, 24, 30]);
  const a = pick(rnd, [4, 5, 6, 8]), t = pick(rnd, [4, 5, 6, 8].filter((x) => x < H / 2));
  const rows = [
    { name: '1 senkrechter Schenkel', A: a * H, y: a / 2, z: H / 2 },
    { name: '2 waagerechter Schenkel', A: (B - a) * t, y: a + (B - a) / 2, z: H - t / 2 },
  ];
  const A = rows[0].A + rows[1].A;
  const yS = rows.reduce((s, r) => s + r.A * r.y, 0) / A;
  const zS = rows.reduce((s, r) => s + r.A * r.z, 0) / A;
  return {
    titel: 'Winkel (L-Fläche)',
    kompetenzen: ['K4.2'],
    text: `Ein Winkel besteht aus einem senkrechten Schenkel ${a} × ${H} cm und einem waagerechten Schenkel, der unten rechts anschließt (Gesamtbreite ${B} cm, Dicke ${t} cm). Bestimme die Schwerpunktkoordinaten $\\bar y_S$ und $\\bar z_S$.`,
    koordinaten: KS + ' Keine Symmetrie – beide Koordinaten sind gesucht.',
    skizze: flaeche({
      teile: [{ y: 0, z: 0, b: a, h: H }, { y: a, z: H - t, b: B - a, h: t }], B, H, titel: 'L-Fläche', massOben: [0, a, B], massRechts: [0, H - t, H],
      umriss: [[0, 0], [a, 0], [a, H - t], [B, H - t], [B, H], [0, H]], trenn: [[[a, H - t], [a, H]]],
    }),
    typ: 'zahl',
    felder: [
      { id: 'yS', label: '\\bar y_S', dim: 'laenge', einheit: 'cm', wert: yS, fehler: [{ wert: zS, typ: 'vertauscht', text: 'Das ist $\\bar z_S$ – die beiden Koordinaten sind vertauscht.' }] },
      { id: 'zS', label: '\\bar z_S', dim: 'laenge', einheit: 'cm', wert: zS, fehler: [{ wert: yS, typ: 'vertauscht', text: 'Das ist $\\bar y_S$ – die beiden Koordinaten sind vertauscht.' }] },
    ],
    tipps: [
      'Zerlege in zwei Rechtecke, die sich **nicht überlappen** (senkrechter Schenkel über die volle Höhe, waagerechter Schenkel rechts daneben).',
      '$\\bar y_S = \\dfrac{\\sum A_i\\bar y_{Si}}{\\sum A_i}$, $\\bar z_S = \\dfrac{\\sum A_i\\bar z_{Si}}{\\sum A_i}$',
      `$\\sum A_i = ${t2(A)}\\,\\text{cm}^2$`,
    ],
    loesung: {
      text: tabelle(rows, true),
      schritte: [
        `$\\bar y_S = \\dfrac{${t2(A * yS)}}{${t2(A)}} = ${tex(yS, 3)}\\,\\text{cm}$, $\\bar z_S = \\dfrac{${t2(A * zS)}}{${t2(A)}} = ${tex(zS, 3)}\\,\\text{cm}$`,
        'Der Schwerpunkt liegt in der Ecke des Winkels – teils **außerhalb** des Materials. Das ist bei Winkeln normal.',
      ],
      ergebnis: `$\\bar y_S = ${tex(yS, 2)}\\,\\text{cm}$, $\\bar z_S = ${tex(zS, 2)}\\,\\text{cm}$`,
    },
    skript: { abschnitt: '4.5', seite: '38' },
    probe: [rows.reduce((s, r) => s + r.A * (r.y - yS), 0), rows.reduce((s, r) => s + r.A * (r.z - zS), 0)],
  };
}
