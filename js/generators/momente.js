/**
 * Generatoren für Kapitel 3 (allgemeine Kräftesysteme).
 * Koordinaten wie im Skript: x nach rechts, z nach unten. Für Momentengleichungen wird der
 * positive Drehsinn jeweils angegeben (wie im Skript mit Pfeil: ↷ = im Uhrzeigersinn positiv).
 * Jeder Generator liefert eine Probe (Residuen ≈ 0), die beim Erzeugen geprüft wird.
 */
import { pick, step } from './rng.js';
import { tex, fmt } from '../ui/format.js';

const t2 = (x) => tex(x, 2);
const KS = 'x nach rechts, z nach unten (Kräfte nach unten positiv). Momente: **↷ (im Uhrzeigersinn) positiv**, wie im Skript beim Momentensatz.';

/** Skizze: Balken mit senkrechten Kräften, Auflagerkeilen und Maßkette */
function beamSketch({ L, forces, supports = [], ref = null, title, extraBelow = [] }) {
  const x0 = 60, W = 340, k = W / L, y = 120;
  const X = (x) => x0 + x * k;
  const el = [{ t: 'ks', bei: [24, 226], laenge: 30 }];
  el.push(supports.length ? { t: 'rechteck', x: X(0), y: y - 5, b: W, h: 10 } : { t: 'stab', von: [X(0), y], nach: [X(L), y] });
  // Beschriftungen abwechselnd hoch/tief, damit sie sich bei nahen Kräften nicht überdecken
  forces.forEach((f, i) => {
    const len = 42 + (i % 2) * 40;
    const top = supports.length ? y - 5 : y;
    if (f.F >= 0) el.push({ t: 'kraft', an: [X(f.x), top], winkel: 90, laenge: len, modus: 'zu', label: f.label, lan: 'start', art: f.art || 'last' });
    else el.push({ t: 'kraft', an: [X(f.x), top], winkel: 270, laenge: len, modus: 'weg', label: f.label, lan: 'spitze', art: f.art || 'last' });
  });
  for (const s of supports) {
    const sx = X(s.x), sy = y + 5;
    el.push({ t: 'koerper', punkte: [[sx, sy], [sx - 13, sy + 22], [sx + 13, sy + 22]], leer: true });
    if (s.label) el.push({ t: 'text', bei: [sx, sy + 40], text: s.label });
  }
  if (ref) el.push({ t: 'punkt', bei: [X(0), y], label: ref, lpos: [-4, 22] });
  // Maßkette unter dem Balken: alle relevanten Stellen
  const marks = [...new Set([0, L, ...forces.map((f) => f.x), ...supports.map((s) => s.x), ...extraBelow].map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
  const ym = y + 70;
  for (let i = 0; i + 1 < marks.length; i++) {
    el.push({ t: 'mass', von: [X(marks[i]), ym], nach: [X(marks[i + 1]), ym], abstand: 0, text: fmt(marks[i + 1] - marks[i], 2), hilfslinien: false });
  }
  el.push({ t: 'text', bei: [X(L) + 26, ym + 4], text: '[m]', klasse: 'klein' });
  return { breite: 500, hoehe: 282, titel: title, elemente: el };
}

/** n verschiedene Stellen im 0,5-m-Raster zwischen a und b, paarweise mindestens 1 m auseinander */
function spaced(rnd, n, a, b) {
  for (;;) {
    const xs = [];
    for (let k = 0; k < 50 && xs.length < n; k++) {
      const x = step(rnd, a, b, 0.5);
      if (xs.every((y) => Math.abs(y - x) >= 1)) xs.push(x);
    }
    if (xs.length === n) return xs.sort((p, q) => p - q);
  }
}

/* ------------------------------------------------------------------ */
/** G6 – Momentensatz, Gleichgewicht am Träger, Kippen (K3.3, K3.4) */
export const G6 = {
  id: 'G6', kapitel: 3, kompetenzen: ['K3.3', 'K3.4'], diffs: [1, 2, 3],
  titel: 'Momentensatz, Gleichgewicht und Kippen',
  beschreibung: 'Parallele Kräfte: Lage der Resultierenden, Auflagerkräfte eines Trägers, Kippen eines lose aufgelegten Bretts.',
  generate(rnd, diff) {
    if (diff === 1) return momentensatz(rnd);
    if (diff === 2) return traeger(rnd);
    return kippen(rnd);
  },
};

/** Stufe 1: Resultierende paralleler Kräfte und ihre Lage (Momentensatz) */
function momentensatz(rnd) {
  const L = pick(rnd, [4, 5, 6, 7, 8]);
  const n = pick(rnd, [2, 3, 3]);
  const pos = spaced(rnd, n, 0, L);
  const forces = pos.map((x, i) => ({ x, F: step(rnd, 1, 10, 0.5), label: '' }));
  forces.forEach((f, i) => { f.label = `F_${i + 1} = ${fmt(f.F, 1)} kN`; });
  const R = forces.reduce((s, f) => s + f.F, 0);
  const M = forces.reduce((s, f) => s + f.F * f.x, 0);
  const eR = M / R;
  const mean = pos.reduce((s, x) => s + x, 0) / n;
  const fehler = [];
  if (Math.abs(mean - eR) > 0.02 * eR + 0.02) fehler.push({ wert: mean, typ: 'typisch', text: 'Das ist der einfache Mittelwert der Abstände. Beim Momentensatz zählt jede Kraft mit ihrem **Betrag**: $e_R = \\sum F_i e_i / R$.' });
  if (Math.abs((L - eR) - eR) > 0.05) fehler.push({ wert: L - eR, typ: 'typisch', text: 'Du hast den Abstand vom **rechten** Ende angegeben. Gefragt ist der Abstand vom Bezugspunkt (1) am linken Ende.' });
  if (Math.abs(M - eR) > 0.05 * eR) fehler.push({ wert: M, typ: 'typisch', text: 'Das ist die Momentensumme $\\sum F_i e_i$ (in kNm). Teile noch durch $R$.' });
  const sum = forces.map((f) => `${tex(f.F, 1)}\\cdot ${tex(f.x, 1)}`).join(' + ');
  return {
    titel: 'Lage der Resultierenden',
    kompetenzen: ['K3.3'],
    text: `Auf einen Balken der Länge $${tex(L, 1)}\\,\\text{m}$ wirken ${n} parallele Kräfte senkrecht nach unten (siehe Skizze). Bestimme mit dem Momentensatz die Resultierende $R$ und ihren Abstand $e_R$ vom Bezugspunkt (1) am linken Ende.`,
    koordinaten: KS + ' Abstände $e$ von (1) aus nach rechts positiv.',
    skizze: beamSketch({ L, forces, ref: '(1)', title: 'Balken mit parallelen Kräften' }),
    typ: 'zahl',
    felder: [
      { id: 'R', label: 'R', dim: 'kraft', einheit: 'kN', wert: R },
      { id: 'eR', label: 'e_R', dim: 'laenge', einheit: 'm', wert: eR, fehler },
    ],
    tipps: [
      'Bei parallelen Kräften ist $R$ einfach die Summe der Kräfte. Für die Lage nimmst du den Momentensatz um (1).',
      '$R = \\sum F_i$ und $\\sum F_i\\, e_i = R\\cdot e_R$, also $e_R = \\dfrac{\\sum F_i\\, e_i}{R}$.',
      `$R = ${tex(R, 1)}\\,\\text{kN}$, $\\sum F_i e_i = ${t2(M)}\\,\\text{kNm}$`,
    ],
    loesung: {
      schritte: [
        `$R = \\sum F_i = ${forces.map((f) => tex(f.F, 1)).join(' + ')} = ${tex(R, 1)}\\,\\text{kN}$`,
        `Momentensatz um (1), ↷ positiv: $\\sum F_i\\, e_i = ${sum} = ${t2(M)}\\,\\text{kNm}$`,
        `$e_R = \\dfrac{${t2(M)}}{${tex(R, 1)}} = ${tex(eR, 3)}\\,\\text{m}$`,
        `Probe: Um den Angriffspunkt von $R$ heben sich die Momente auf: $\\sum F_i\\,(e_i - e_R) = 0$ ✓`,
      ],
      ergebnis: `$R = ${tex(R, 1)}\\,\\text{kN}$ im Abstand $e_R = ${tex(eR, 3)}\\,\\text{m}$ von (1)`,
    },
    skript: { abschnitt: '3.4', seite: '33' },
    probe: [forces.reduce((s, f) => s + f.F * (f.x - eR), 0), R - forces.reduce((s, f) => s + f.F, 0)],
  };
}

/** Stufe 2: Träger auf zwei Auflagern – Auflagerkräfte aus zwei Momentengleichungen, ΣZ als Kontrolle */
function traeger(rnd) {
  const L = pick(rnd, [4, 5, 6, 8]);
  const n = pick(rnd, [2, 2, 3]);
  const pos = spaced(rnd, n, 0.5, L - 0.5);
  const forces = pos.map((x, i) => ({ x, F: step(rnd, 2, 20, 1), label: '' }));
  forces.forEach((f, i) => { f.label = `F_${i + 1} = ${fmt(f.F, 1)} kN`; });
  const sumF = forces.reduce((s, f) => s + f.F, 0);
  const B = forces.reduce((s, f) => s + f.F * f.x, 0) / L;
  const A = forces.reduce((s, f) => s + f.F * (L - f.x), 0) / L;
  const m = L / 2;
  const fA = [{ wert: B, typ: 'vertauscht', text: 'Das ist die Auflagerkraft $B$. Für $A$ nimmst du die Momentengleichung um **B**.' }];
  const fB = [{ wert: A, typ: 'vertauscht', text: 'Das ist die Auflagerkraft $A$. Für $B$ nimmst du die Momentengleichung um **A**.' }];
  if (Math.abs(A - sumF / 2) > 0.02 * A) fA.push({ wert: sumF / 2, typ: 'typisch', text: 'Die Last verteilt sich nur bei symmetrischer Anordnung je zur Hälfte auf die Auflager. Stelle $\\sum M_{(B)} = 0$ auf.' });
  if (Math.abs(B - sumF / 2) > 0.02 * B) fB.push({ wert: sumF / 2, typ: 'typisch', text: 'Nur bei symmetrischer Last ist $B = \\sum F/2$. Stelle $\\sum M_{(A)} = 0$ auf.' });
  const termsA = forces.map((f) => `${tex(f.F, 1)}\\cdot ${tex(f.x, 1)}`).join(' + ');
  const termsB = forces.map((f) => `${tex(f.F, 1)}\\cdot ${tex(L - f.x, 1)}`).join(' + ');
  return {
    titel: 'Auflagerkräfte aus dem Gleichgewicht',
    kompetenzen: ['K3.4'],
    text: `Ein Träger der Länge $${tex(L, 1)}\\,\\text{m}$ liegt bei A (links) und B (rechts) auf. Berechne die senkrechten Auflagerkräfte $A$ und $B$ (nach oben positiv) aus den Gleichgewichtsbedingungen und kontrolliere mit der dritten Gleichung.`,
    koordinaten: KS + ' Auflagerkräfte $A$ und $B$ wirken nach oben.',
    skizze: beamSketch({ L, forces, supports: [{ x: 0, label: 'A' }, { x: L, label: 'B' }], title: 'Träger auf zwei Auflagern' }),
    typ: 'zahl',
    felder: [
      { id: 'A', label: 'A', dim: 'kraft', einheit: 'kN', wert: A, fehler: fA },
      { id: 'B', label: 'B', dim: 'kraft', einheit: 'kN', wert: B, fehler: fB },
    ],
    tipps: [
      'Wähle die Drehpunkte geschickt: Um A fällt $A$ heraus, es bleibt nur $B$ als Unbekannte – und umgekehrt.',
      `$\\sum M_{(A)} = 0$ (↷ positiv): $${termsA} - B\\cdot ${tex(L, 1)} = 0$`,
      `$B = ${t2(B)}\\,\\text{kN}$; die Kontrolle $\\sum Z = 0$ muss $A + B = ${tex(sumF, 1)}\\,\\text{kN}$ ergeben.`,
    ],
    loesung: {
      schritte: [
        `$\\sum M_{(A)} = 0$ (↷): $${termsA} - B\\cdot ${tex(L, 1)} = 0 \\Rightarrow B = ${t2(B)}\\,\\text{kN}$`,
        `$\\sum M_{(B)} = 0$ (↷): $A\\cdot ${tex(L, 1)} - (${termsB}) = 0 \\Rightarrow A = ${t2(A)}\\,\\text{kN}$`,
        `Kontrolle $\\sum Z = 0$: $${forces.map((f) => tex(f.F, 1)).join(' + ')} - ${t2(A)} - ${t2(B)} = 0$ ✓`,
      ],
      ergebnis: `$A = ${t2(A)}\\,\\text{kN}$, $B = ${t2(B)}\\,\\text{kN}$ (beide nach oben)`,
    },
    skript: { abschnitt: '3.5', seite: '34' },
    probe: [sumF - A - B, A * m - B * (L - m) + forces.reduce((s, f) => s + f.F * (f.x - m), 0)],
  };
}

/** Stufe 3: Lose aufgelegtes Brett – kippt es? Größte Last am Kragende */
function kippen(rnd) {
  // Geometrie und Last so wählen, dass die Kippgrenze im realistischen Bereich liegt (1,5 … 25 kN)
  let o1, s, g, c, o2, G, Pmax;
  do {
    o1 = pick(rnd, [0.5, 1.0, 1.5]);
    s = pick(rnd, [3, 3.5, 4, 4.5, 5, 6]);
    g = step(rnd, 0.5, s - 0.5, 0.5);
    c = pick(rnd, [1, 1.5, 2, 2.5, 3]);
    o2 = pick(rnd, [0.5, 1.0]);
    G = step(rnd, 4, 20, 1);
    Pmax = (G * (s - g)) / c;
  } while (Pmax < 1.5 || Pmax > 25);
  // P zufällig unter oder über der Kippgrenze (nicht zu knapp)
  let P;
  do { P = step(rnd, 1, Math.max(2, Math.ceil(Pmax * 1.8)), 0.5); } while (Math.abs(P - Pmax) < 0.1 * Pmax || P <= 0);
  const A = (G * (s - g) - P * c) / s;
  const B = (G * g + P * (s + c)) / s;
  const L = o1 + s + c + o2;
  const xA = o1, xB = o1 + s;
  const kippt = A < 0;
  const forces = [{ x: xA + g, F: G, label: `G = ${fmt(G, 1)} kN` }, { x: xB + c, F: P, label: `P = ${fmt(P, 1)} kN` }];
  return {
    titel: 'Kippt das Brett?',
    kompetenzen: ['K3.4'],
    text: `Ein Brett liegt **lose** auf zwei Auflagern A und B (siehe Skizze). Darauf wirken $G = ${tex(G, 1)}\\,\\text{kN}$ zwischen den Auflagern und $P = ${tex(P, 1)}\\,\\text{kN}$ auf dem rechten Überstand. Eigengewicht des Bretts nicht berücksichtigen.\n\n1. Berechne die Auflagerkraft $A$ aus $\\sum M_{(B)} = 0$ (nach oben positiv). Ein negativer Wert bedeutet: A müsste ziehen – das lose Brett **kippt** um B.\n2. Wie groß darf $P$ höchstens sein, damit das Brett nicht kippt?`,
    koordinaten: KS + ' Auflagerkraft $A$ nach oben positiv.',
    skizze: beamSketch({ L, forces, supports: [{ x: xA, label: 'A' }, { x: xB, label: 'B' }], title: 'Lose aufgelegtes Brett' }),
    typ: 'zahl',
    felder: [
      { id: 'A', label: 'A', dim: 'kraft', einheit: 'kN', wert: A, fehler: [
        { wert: (G * (s - g)) / s, typ: 'typisch', text: 'Du hast $P$ vergessen. $P$ dreht um B in die andere Richtung als $G$.' },
        { wert: (G * g + P * (s + c)) / s, typ: 'vertauscht', text: 'Das ist die Auflagerkraft $B$. Für $A$ brauchst du die Momentengleichung um **B**.' },
      ] },
      { id: 'Pmax', label: 'P_{max}', dim: 'kraft', einheit: 'kN', wert: Pmax, fehler: [
        { wert: (G * g) / c, typ: 'typisch', text: 'Hebelarm von $G$ falsch: Gekippt wird um **B** – also zählt der Abstand von $G$ zu B, nicht zu A.' },
      ] },
    ],
    tipps: [
      'Das Brett kippt um das Auflager B, sobald A „ziehen“ müsste. Grenzfall: $A = 0$.',
      `$\\sum M_{(B)} = 0$ (↷): $A\\cdot ${tex(s, 1)} - G\\cdot ${tex(s - g, 1)} + P\\cdot ${tex(c, 1)} = 0$`,
      `$A = ${t2(A)}\\,\\text{kN}$; Grenze $A = 0$: $P_{max}\\cdot ${tex(c, 1)} = G\\cdot ${tex(s - g, 1)}$`,
    ],
    loesung: {
      schritte: [
        `$\\sum M_{(B)} = 0$ (↷): $A\\cdot ${tex(s, 1)} - ${tex(G, 1)}\\cdot ${tex(s - g, 1)} + ${tex(P, 1)}\\cdot ${tex(c, 1)} = 0 \\Rightarrow A = ${t2(A)}\\,\\text{kN}$`,
        kippt ? `$A < 0$: Das Auflager müsste ziehen. Das lose Brett **kippt** um B (kippendes Moment $${t2(P * c)}$ > haltendes Moment $${t2(G * (s - g))}\\,\\text{kNm}$).`
              : `$A > 0$: Das Brett drückt bei A auf das Auflager – es **kippt nicht** (haltendes Moment $${t2(G * (s - g))}$ > kippendes Moment $${t2(P * c)}\\,\\text{kNm}$).`,
        `Kippgrenze $A = 0$: $P_{max}\\cdot ${tex(c, 1)} = ${tex(G, 1)}\\cdot ${tex(s - g, 1)} \\Rightarrow P_{max} = ${t2(Pmax)}\\,\\text{kN}$`,
        `Kontrolle mit $B$ aus $\\sum M_{(A)} = 0$: $B = ${t2(B)}\\,\\text{kN}$, $\\sum Z$: $${t2(A)} + ${t2(B)} - ${tex(G, 1)} - ${tex(P, 1)} = 0$ ✓`,
      ],
      ergebnis: `$A = ${t2(A)}\\,\\text{kN}$ (${kippt ? 'kippt' : 'kippt nicht'}), $P_{max} = ${t2(Pmax)}\\,\\text{kN}$`,
    },
    skript: { abschnitt: '3.5; Übungsskript 2.1', seite: '34' },
    probe: [A + B - G - P, G * (s - g) - Pmax * c],
  };
}
