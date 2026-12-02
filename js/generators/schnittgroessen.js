/**
 * Generatoren für Kapitel 6 (Schnittgrößen):
 *   G9  – Schnittgrößen am Einfeldträger: V und M an Unstetigkeitsstellen, Querkraftnullstelle x₀, max M,
 *         Stützmoment am Kragarm (K6.5–K6.7)
 *   G10 – Normalkraftverlauf in Stützen mit Einzellasten und Längslast n (Eigengewicht) (K6.9)
 *
 * Konventionen wie Skript Kap. 6: Bezugsfaser unten, N Zug +, V positiv als Kräftepaar im Uhrzeigersinn,
 * M positiv bei Zug an der Bezugsfaser. Auflagerkräfte wie Tab. 5-2.
 * Werte werden mit Handformeln berechnet; die Probe vergleicht sie mit dem unabhängigen Schnittgrößen-Modul
 * (js/statik/balken.js) und prüft Gleichgewicht.
 */
import { pick, step } from './rng.js';
import { tex, fmt } from '../ui/format.js';
import { traeger } from './auflager.js';
import { analysiere } from '../statik/balken.js';
import { zustandslinienSkizze } from '../statik/zeichnen.js';

const t2 = (x) => tex(x, 2);
const t1 = (x) => tex(x, 1);
export const KS6 = 'x von links nach rechts, z nach unten; Bezugsfaser unten (gestrichelt). Schnittgrößen: $N$ Zug positiv, $V$ positiv als Kräftepaar im Uhrzeigersinn, $M$ positiv, wenn die Bezugsfaser gezogen wird. Auflagerkräfte $A_z$, $B_z$ **↑** positiv; Momentengleichungen ↷ positiv.';
export const KS6N = 'Stabachse x von oben (1) nach unten, Lasten nach unten positiv angegeben. $N$ positiv = Zug, negativ = Druck. Auflagerkraft unten **↑** positiv.';

/** n Stellen im 0,5-m-Raster, paarweise ≥ 1 m auseinander */
function spaced(rnd, n, a, b) {
  for (;;) {
    const xs = [];
    for (let k = 0; k < 60 && xs.length < n; k++) { const x = step(rnd, a, b, 0.5); if (xs.every((v) => Math.abs(v - x) >= 1)) xs.push(x); }
    if (xs.length === n) return xs.sort((p, q) => p - q);
  }
}

const loesungsSkizze = (sys, titel) => zustandslinienSkizze(sys, { groessen: ['V', 'M'], titel });

/** typische Fehlantworten entfernen, die (zufällig) mit dem Sollwert zusammenfallen */
function bereinigt(t) {
  for (const f of t.felder || []) {
    if (!f.fehler) continue;
    f.fehler = f.fehler.filter((e) => Math.abs(e.wert - f.wert) > 0.02 * Math.max(1, Math.abs(f.wert)));
    if (!f.fehler.length) delete f.fehler;
  }
  return t;
}

export const G9 = {
  id: 'G9', kapitel: 6, kompetenzen: ['K6.5', 'K6.6', 'K6.7'], diffs: [1, 2, 3],
  titel: 'Schnittgrößen am Träger',
  beschreibung: 'V und M an den Unstetigkeitsstellen, Querkraftnullstelle, größtes Feldmoment, Stützmoment am Kragarm.',
  generate(rnd, diff) {
    if (diff === 1) return bereinigt(einzellasten(rnd));
    if (diff === 2) return bereinigt(rnd() < 0.5 ? teilstreckenlast(rnd) : streckenlastUndEinzellast(rnd));
    return bereinigt(kragarm(rnd));
  },
};

/* Stufe 1: zwei Einzellasten – V konstant je Feld, M linear, Knicke unter den Lasten */
function einzellasten(rnd) {
  const L = pick(rnd, [4, 5, 6, 8]);
  const [a1, a2] = spaced(rnd, 2, 1, L - 1);
  const F1 = step(rnd, 5, 40, 5), F2 = step(rnd, 5, 40, 5);
  const A = (F1 * (L - a1) + F2 * (L - a2)) / L;
  const B = F1 + F2 - A;
  const V23 = A - F1;
  const M2 = A * a1;
  const M3 = B * (L - a2);
  const sys = { L, lager: [{ x: 0, art: 'fest' }, { x: L, art: 'los' }], lasten: [{ typ: 'F', x: a1, Fz: F1, label: `F_1 = ${F1} kN` }, { typ: 'F', x: a2, Fz: F2, label: `F_2 = ${F2} kN` }] };
  const r = analysiere(sys);
  return {
    titel: 'Einfeldträger mit zwei Einzellasten', kompetenzen: ['K6.5', 'K6.6'],
    text: `Der Einfeldträger (Festlager A bei (1), Loslager B bei (4), $l = ${t1(L)}\\,\\text{m}$) trägt $F_1 = ${F1}\\,\\text{kN}$ bei (2) und $F_2 = ${F2}\\,\\text{kN}$ bei (3). Berechne $A_z$, die Querkraft $V_{23}$ im Feld zwischen den Lasten und die Biegemomente $M_2$ und $M_3$ unter den Lasten.`,
    koordinaten: KS6,
    skizze: traeger({ L, lager: [{ x: 0, art: 'fest', label: 'A (1)' }, { x: L, art: 'los', label: 'B (4)' }], kraefte: [{ x: a1, label: `F_1 = ${F1} kN` }, { x: a2, label: `F_2 = ${F2} kN` }], punkte: [{ x: a1, label: '(2)', lpos: [14, 18] }, { x: a2, label: '(3)', lpos: [14, 18] }], titel: 'Einfeldträger', faser: true }),
    typ: 'zahl',
    felder: [
      { id: 'Az', label: 'A_z', dim: 'kraft', einheit: 'kN', wert: A, fehler: [{ wert: B, typ: 'vertauscht', text: 'Das ist $B_z$. $A_z$ folgt aus $\\sum M_{(B)} = 0$.' }] },
      { id: 'V23', label: 'V_{23}', dim: 'kraft', einheit: 'kN', wert: V23, fehler: [{ wert: A, typ: 'typisch', text: 'Der Schnitt liegt rechts von $F_1$ – die Last $F_1$ gehört zum linken Teilsystem: $V_{23} = A_z - F_1$.' }] },
      { id: 'M2', label: 'M_2', dim: 'moment', einheit: 'kNm', wert: M2 },
      { id: 'M3', label: 'M_3', dim: 'moment', einheit: 'kNm', wert: M3, fehler: [{ wert: A * a2, typ: 'typisch', text: `$F_1$ fehlt: Am linken Teilsystem gilt $M_3 = A_z\\cdot ${t1(a2)} - F_1\\cdot ${t1(a2 - a1)}$.` }] },
    ],
    tipps: [
      'Zuerst die Auflagerkräfte (Variante 2: je eine Momentengleichung um A und um B).',
      'Zwischen den Einzellasten ist $q = 0$: V ist dort konstant und springt unter jeder Last um ihren Betrag.',
      `Momente unter den Lasten mit Teilschnitten: $M_2 = A_z\\cdot ${t1(a1)}$, $M_3$ am einfachsten von rechts: $M_3 = B_z\\cdot ${t1(L - a2)}$.`,
    ],
    loesung: {
      skizze: loesungsSkizze(sys, 'Zustandslinien V und M'),
      schritte: [
        `$\\sum M_{(B)} = 0$ (↷): $A_z\\cdot ${t1(L)} - ${F1}\\cdot ${t1(L - a1)} - ${F2}\\cdot ${t1(L - a2)} = 0 \\Rightarrow A_z = ${t2(A)}\\,\\text{kN}$; ebenso $B_z = ${t2(B)}\\,\\text{kN}$ (Kontrolle $\\sum Z$: $${t2(A)} + ${t2(B)} - ${F1 + F2} = 0$ ✓)`,
        `Querkraft je Feld (konstant): $V_{12} = A_z = ${t2(A)}$, $V_{23} = A_z - F_1 = ${t2(V23)}$, $V_{34} = -B_z = ${t2(-B)}\\,\\text{kN}$`,
        `$M_2 = A_z\\cdot ${t1(a1)} = ${t2(M2)}\\,\\text{kNm}$`,
        `$M_3 = A_z\\cdot ${t1(a2)} - F_1\\cdot ${t1(a2 - a1)} = ${t2(M3)}\\,\\text{kNm}$ (Kontrolle von rechts: $B_z\\cdot ${t1(L - a2)} = ${t2(M3)}$ ✓)`,
        `M ist linear zwischen den Lasten und hat unter den Lasten einen Knick; das größte Moment liegt dort, wo V das Vorzeichen wechselt.`,
      ],
      ergebnis: `$A_z = ${t2(A)}\\,\\text{kN}$, $V_{23} = ${t2(V23)}\\,\\text{kN}$, $M_2 = ${t2(M2)}\\,\\text{kNm}$, $M_3 = ${t2(M3)}\\,\\text{kNm}$`,
    },
    skript: { abschnitt: '6.11, 6.17; Übungsskript 4.2.1', seite: '64–67, 79–80' },
    probe: [r.R.Az - A, r.R.Bz - B, r.werte(a1).M - M2, r.werte(a2).M - M3, r.werte((a1 + a2) / 2).V - V23, M3 - (A * a2 - F1 * (a2 - a1))],
  };
}

/* Stufe 2a: Streckenlast auf einem Teil der Stützweite (wie Skript 6.16.2) */
function teilstreckenlast(rnd) {
  const L = pick(rnd, [4, 5, 6, 8]);
  const c = step(rnd, Math.ceil(L * 0.3 * 2) / 2, Math.floor(L * 0.7 * 2) / 2, 0.5);
  const q = step(rnd, 2, 12, 1);
  const A = (q * c * (L - c / 2)) / L;
  const B = q * c - A;
  const x0 = A / q;
  const maxM = (A * A) / (2 * q);
  const sys = { L, lager: [{ x: 0, art: 'fest' }, { x: L, art: 'los' }], lasten: [{ typ: 'q', a: 0, b: c, q0: q, label: `q = ${q} kN/m` }] };
  const r = analysiere(sys);
  return {
    titel: 'Teilstreckenlast: Querkraftnullstelle und max M', kompetenzen: ['K6.7'],
    text: `Der Einfeldträger (Festlager A links, Loslager B rechts, $l = ${t1(L)}\\,\\text{m}$) trägt $q = ${q}\\,\\text{kN/m}$ auf den ersten $${t1(c)}\\,\\text{m}$. Berechne $A_z$, die Lage $x_0$ der Querkraftnullstelle (von A aus) und das größte Feldmoment $\\max M$.`,
    koordinaten: KS6,
    skizze: traeger({ L, lager: [{ x: 0, art: 'fest', label: 'A' }, { x: L, art: 'los', label: 'B' }], lasten: [{ a: 0, b: c, q0: q, label: `q = ${q} kN/m` }], titel: 'Einfeldträger mit Teilstreckenlast', faser: true }),
    typ: 'zahl',
    felder: [
      { id: 'Az', label: 'A_z', dim: 'kraft', einheit: 'kN', wert: A, fehler: [{ wert: B, typ: 'vertauscht', text: 'Das ist $B_z$.' }] },
      { id: 'x0', label: 'x_0', dim: 'laenge', einheit: 'm', wert: x0, fehler: [{ wert: c / 2, typ: 'typisch', text: 'Die Mitte der Last ist nicht die Nullstelle. Setze $V(x_0) = A_z - q\\,x_0 = 0$.' }] },
      { id: 'maxM', label: '\\max M', dim: 'moment', einheit: 'kNm', wert: maxM, fehler: [{ wert: (q * c * c) / 8, typ: 'typisch', text: '$q l^2/8$ gilt nur, wenn die Last über die ganze Stützweite reicht.' }, { wert: (q * L * L) / 8, typ: 'typisch', text: '$q l^2/8$ gilt nur für Volllast über die ganze Stützweite.' }] },
    ],
    tipps: [
      `Resultierende $Q = q\\cdot ${t1(c)} = ${t2(q * c)}\\,\\text{kN}$ im Schwerpunkt der Last ($${t2(c / 2)}\\,\\text{m}$ von A).`,
      'Im belasteten Bereich ist $V(x) = A_z - q\\,x$. Wo wird V null?',
      'Skript 6.16: $\\max M = M_{12} + V_{12}^2/(2q)$ – hier mit $M_{12} = 0$ am Lager: $\\max M = A_z^2/(2q)$.',
    ],
    loesung: {
      skizze: loesungsSkizze(sys, 'Zustandslinien V und M'),
      schritte: [
        `$\\sum M_{(B)} = 0$ (↷): $A_z\\cdot ${t1(L)} - ${t2(q * c)}\\cdot ${t2(L - c / 2)} = 0 \\Rightarrow A_z = ${t2(A)}\\,\\text{kN}$; $B_z = ${t2(q * c)} - ${t2(A)} = ${t2(B)}\\,\\text{kN}$`,
        `$V(x_0) = A_z - q\\,x_0 = 0 \\Rightarrow x_0 = A_z/q = ${t2(A)}/${q} = ${t2(x0)}\\,\\text{m}$ (liegt im belasteten Bereich)`,
        `$\\max M = A_z\\,x_0 - q\\,x_0^2/2 = A_z^2/(2q) = ${t2(maxM)}\\,\\text{kNm}$`,
        `Kontrolle von rechts: $M(c) = B_z\\cdot ${t1(L - c)} = ${t2(B * (L - c))}\\,\\text{kNm}$, dazu $V_{c}^2/(2q)$: $${t2(B * (L - c))} + ${t2(B)}^2/${2 * q} = ${t2(B * (L - c) + (B * B) / (2 * q))}$ ✓`,
      ],
      ergebnis: `$A_z = ${t2(A)}\\,\\text{kN}$, $x_0 = ${t2(x0)}\\,\\text{m}$, $\\max M = ${t2(maxM)}\\,\\text{kNm}$`,
    },
    skript: { abschnitt: '6.16', seite: '78–80' },
    probe: [r.R.Az - A, r.nullstellen[0] - x0, r.maxM.M - maxM, B * (L - c) + (B * B) / (2 * q) - maxM],
  };
}

/* Stufe 2b: Volllast q und Einzellast F – max M an der Querkraftnullstelle oder unter der Last */
function streckenlastUndEinzellast(rnd) {
  const L = pick(rnd, [4, 5, 6, 8]);
  const a = step(rnd, 1, L - 1, 0.5);
  const q = step(rnd, 2, 10, 1);
  const F = step(rnd, 5, 40, 5);
  const A = (q * L) / 2 + (F * (L - a)) / L;
  const B = q * L + F - A;
  const Vl = A - q * a, Vr = Vl - F;
  let x0, maxM, fall;
  if (Vl <= 0) { x0 = A / q; maxM = (A * A) / (2 * q); fall = 'vor'; }
  else if (Vr >= 0) { x0 = (A - F) / q; maxM = A * x0 - (q * x0 * x0) / 2 - F * (x0 - a); fall = 'nach'; }
  else { x0 = a; maxM = A * a - (q * a * a) / 2; fall = 'unter'; }
  const sys = { L, lager: [{ x: 0, art: 'fest' }, { x: L, art: 'los' }], lasten: [{ typ: 'q', a: 0, b: L, q0: q, label: `q = ${q} kN/m` }, { typ: 'F', x: a, Fz: F, label: `F = ${F} kN` }] };
  const r = analysiere(sys);
  const erkl = {
    vor: `$V$ wird schon vor der Last null: $V(a^-) = ${t2(Vl)} \\le 0$. Also $x_0 = A_z/q = ${t2(x0)}\\,\\text{m}$, $\\max M = A_z^2/(2q)$.`,
    nach: `$V$ bleibt auch rechts der Last positiv ($V(a^+) = ${t2(Vr)}$). Nullstelle danach: $A_z - F - q\\,x_0 = 0 \\Rightarrow x_0 = ${t2(x0)}\\,\\text{m}$.`,
    unter: `$V$ springt unter der Last von $${t2(Vl)}$ auf $${t2(Vr)}$ – der Vorzeichenwechsel liegt **im Sprung**. Das größte Moment liegt also unter der Last: $x_0 = a = ${t1(a)}\\,\\text{m}$.`,
  }[fall];
  return {
    titel: 'Volllast und Einzellast: größtes Feldmoment', kompetenzen: ['K6.7'],
    text: `Der Einfeldträger (Festlager A links, Loslager B rechts, $l = ${t1(L)}\\,\\text{m}$) trägt $q = ${q}\\,\\text{kN/m}$ über die ganze Länge und $F = ${F}\\,\\text{kN}$ im Abstand $a = ${t1(a)}\\,\\text{m}$ von A. Berechne $A_z$, die Stelle $x_0$ des größten Feldmoments (dort wechselt V das Vorzeichen) und $\\max M$.`,
    koordinaten: KS6,
    skizze: traeger({ L, lager: [{ x: 0, art: 'fest', label: 'A' }, { x: L, art: 'los', label: 'B' }], lasten: [{ a: 0, b: L, q0: q, label: `q = ${q} kN/m` }], kraefte: [{ x: a, label: `F = ${F} kN`, len: 78 }], titel: 'Einfeldträger', faser: true }),
    typ: 'zahl',
    felder: [
      { id: 'Az', label: 'A_z', dim: 'kraft', einheit: 'kN', wert: A, fehler: [{ wert: B, typ: 'vertauscht', text: 'Das ist $B_z$.' }] },
      { id: 'x0', label: 'x_0', dim: 'laenge', einheit: 'm', wert: x0, ...(Math.abs(x0 - L / 2) > 0.05 ? { fehler: [{ wert: L / 2, typ: 'typisch', text: 'Die Feldmitte ist nur ohne Einzellast (oder bei mittiger Last) die Stelle von max M. Suche den Vorzeichenwechsel von V.' }] } : {}) },
      { id: 'maxM', label: '\\max M', dim: 'moment', einheit: 'kNm', wert: maxM, fehler: [{ wert: (q * L * L) / 8 + (F * a * (L - a)) / L, typ: 'typisch', text: 'Die beiden Maxima ($q l^2/8$ und $F a b/l$) liegen an verschiedenen Stellen – man darf sie nicht einfach addieren.' }] },
    ],
    tipps: [
      `$A_z = q l/2 + F\\,(l - a)/l$ (Superposition der beiden Lastfälle).`,
      'Prüfe V links und rechts der Einzellast: $V(a^-) = A_z - q\\,a$, $V(a^+) = V(a^-) - F$.',
      'Wechselt V im Sprung das Vorzeichen, liegt max M unter der Last; sonst an der Nullstelle im q-Bereich.',
    ],
    loesung: {
      skizze: loesungsSkizze(sys, 'Zustandslinien V und M'),
      schritte: [
        `$A_z = ${q}\\cdot ${t1(L)}/2 + ${F}\\cdot ${t1(L - a)}/${t1(L)} = ${t2(A)}\\,\\text{kN}$, $B_z = ${t2(B)}\\,\\text{kN}$`,
        `$V(a^-) = ${t2(A)} - ${q}\\cdot ${t1(a)} = ${t2(Vl)}\\,\\text{kN}$, $V(a^+) = ${t2(Vl)} - ${F} = ${t2(Vr)}\\,\\text{kN}$`,
        erkl,
        `$\\max M = M(x_0) = ${t2(maxM)}\\,\\text{kNm}$`,
      ],
      ergebnis: `$A_z = ${t2(A)}\\,\\text{kN}$, $x_0 = ${t2(x0)}\\,\\text{m}$, $\\max M = ${t2(maxM)}\\,\\text{kNm}$`,
    },
    skript: { abschnitt: '6.14.2, 6.16, 6.17', seite: '74–80' },
    probe: [r.R.Az - A, r.maxM.M - maxM, r.werte(x0).M - maxM, A + B - q * L - F],
  };
}

/* Stufe 3: Träger mit Kragarm (wie Skript 6.15.2), optional Einzellast am Kragende */
function kragarm(rnd) {
  for (;;) {
    const l = pick(rnd, [4, 5, 6]);
    const k = pick(rnd, [1, 1.5, 2]);
    const q = step(rnd, 2, 12, 1);
    const F = rnd() < 0.5 ? step(rnd, 5, 20, 5) : 0;
    const L = l + k;
    const B = ((q * L * L) / 2 + F * L) / l;
    const A = q * L + F - B;
    if (A < 0.5 * q) continue;
    const MB = (-q * k * k) / 2 - F * k;
    const x0 = A / q;
    const maxM = (A * A) / (2 * q);
    const lasten = [{ typ: 'q', a: 0, b: L, q0: q, label: `q = ${q} kN/m` }];
    if (F) lasten.push({ typ: 'F', x: L, Fz: F, label: `F = ${F} kN` });
    const sys = { L, lager: [{ x: 0, art: 'fest' }, { x: l, art: 'los' }], lasten };
    const r = analysiere(sys);
    const mitF = F ? ` und am Kragende $F = ${F}\\,\\text{kN}$` : '';
    return {
      titel: 'Träger mit Kragarm: Stützmoment und Feldmoment', kompetenzen: ['K6.5', 'K6.7'],
      text: `Der Träger (Festlager A bei 0, Loslager B bei $l = ${t1(l)}\\,\\text{m}$, Kragarm $${t1(k)}\\,\\text{m}$) trägt $q = ${q}\\,\\text{kN/m}$ über die ganze Länge${mitF}. Berechne $B_z$, das Stützmoment $M_B$, die Querkraftnullstelle $x_0$ im Feld und das größte Feldmoment $\\max M$.`,
      koordinaten: KS6,
      skizze: traeger({ L, lager: [{ x: 0, art: 'fest', label: 'A' }, { x: l, art: 'los', label: 'B' }], lasten: [{ a: 0, b: L, q0: q, label: `q = ${q} kN/m` }], kraefte: F ? [{ x: L, label: `F = ${F} kN`, len: 78 }] : [], titel: 'Träger mit Kragarm', faser: true }),
      typ: 'zahl',
      felder: [
        { id: 'Bz', label: 'B_z', dim: 'kraft', einheit: 'kN', wert: B, fehler: [{ wert: A, typ: 'vertauscht', text: 'Das ist $A_z$.' }] },
        { id: 'MB', label: 'M_B', dim: 'moment', einheit: 'kNm', wert: MB },
        { id: 'x0', label: 'x_0', dim: 'laenge', einheit: 'm', wert: x0, fehler: [{ wert: l / 2, typ: 'typisch', text: 'Wegen des Kragarms ist A weniger belastet – die Nullstelle liegt nicht in Feldmitte: $x_0 = A_z/q$.' }] },
        { id: 'maxM', label: '\\max M', dim: 'moment', einheit: 'kNm', wert: maxM, fehler: [{ wert: (q * l * l) / 8, typ: 'typisch', text: '$q l^2/8$ gilt für den Einfeldträger ohne Kragarm. Das Stützmoment verkleinert das Feldmoment.' }] },
      ],
      tipps: [
        `$\\sum M_{(A)} = 0$ (↷): $q\\cdot ${t1(L)}^2/2${F ? ` + F\\cdot ${t1(L)}` : ''} - B_z\\cdot ${t1(l)} = 0$`,
        `Stützmoment am Kragarm von rechts: $M_B = -q\\cdot ${t1(k)}^2/2${F ? ` - F\\cdot ${t1(k)}` : ''}$ (Zug oben → negativ).`,
        '$x_0 = A_z/q$ und $\\max M = A_z^2/(2q)$, weil am Festlager $M = 0$ ist.',
      ],
      loesung: {
        skizze: loesungsSkizze(sys, 'Zustandslinien V und M'),
        schritte: [
          `$\\sum M_{(A)} = 0$ (↷): $${q}\\cdot ${t1(L)}^2/2${F ? ` + ${F}\\cdot ${t1(L)}` : ''} - B_z\\cdot ${t1(l)} = 0 \\Rightarrow B_z = ${t2(B)}\\,\\text{kN}$`,
          `$\\sum Z = 0$: $A_z = ${q}\\cdot ${t1(L)}${F ? ` + ${F}` : ''} - ${t2(B)} = ${t2(A)}\\,\\text{kN}$`,
          `Kragarm von rechts: $M_B = -${q}\\cdot ${t1(k)}^2/2${F ? ` - ${F}\\cdot ${t1(k)}` : ''} = ${t2(MB)}\\,\\text{kNm}$ (Stützmoment, Zug oben)`,
          `$x_0 = A_z/q = ${t2(A)}/${q} = ${t2(x0)}\\,\\text{m}$; $\\max M = A_z^2/(2q) = ${t2(maxM)}\\,\\text{kNm}$`,
          `Kontrolle Einhängen (Skript 6.15): Parabel $q l^2/8 = ${t2((q * l * l) / 8)}$ an der Verbindungslinie von 0 nach $M_B$: in Feldmitte $${t2(MB / 2)} + ${t2((q * l * l) / 8)} = ${t2(MB / 2 + (q * l * l) / 8)} = M(l/2)$ ✓`,
        ],
        ergebnis: `$B_z = ${t2(B)}\\,\\text{kN}$, $M_B = ${t2(MB)}\\,\\text{kNm}$, $x_0 = ${t2(x0)}\\,\\text{m}$, $\\max M = ${t2(maxM)}\\,\\text{kNm}$`,
      },
      skript: { abschnitt: '6.15.2, 6.16', seite: '77–80' },
      probe: [r.R.Bz - B, r.werte(l).M - MB, r.nullstellen[0] - x0, r.maxM.M - maxM, r.werte(l / 2).M - (MB / 2 + (q * l * l) / 8)],
    };
  }
}

/* ======================================================================== */
/**
 * Stützenskizze (senkrecht, (1) oben). Maße in m, x von oben.
 *  lager: [{x, art: 'fest'|'los'|'ein', dreh}] ('los' = seitliche Halterung), kraefte: [{x, F (↓ +), label}], n: [{a, b, label}]
 *  mass: Stellen der Maßkette (Standard: alle Unstetigkeitsstellen)
 */
export function stuetze({ H, lager = [], kraefte = [], n = [], knoten = [], titel, hoehe = 330, nVerlauf = null, mass = null }) {
  const xs = 200, y0 = kraefte.some((f) => f.x === 0 && f.F < 0) ? 70 : 50, k = (hoehe - (kraefte.some((f) => f.x === H) ? 120 : 100)) / H;
  const Y = (x) => y0 + x * k;
  const el = [];
  el.push({ t: 'stab', von: [xs, Y(0)], nach: [xs, Y(H)] });
  for (const l of n) {
    const cnt = Math.max(2, Math.round(((l.b - l.a) * k) / 24));
    for (let i = 0; i < cnt; i++) {
      const ya = Y(l.a) + ((i + 0.2) * (l.b - l.a) * k) / cnt;
      el.push({ t: 'kraft', an: [xs + 14, ya + 14], winkel: 90, laenge: 14, modus: 'zu' });
    }
    el.push({ t: 'text', bei: [xs + 32, (Y(l.a) + Y(l.b)) / 2 + 20], text: l.label, anker: 'start', klasse: 'lbl-last' });
  }
  kraefte.forEach((f) => {
    const up = f.F < 0;
    if (f.x === 0 && !up) el.push({ t: 'kraft', an: [xs, Y(0)], winkel: 90, laenge: 40, modus: 'zu', label: f.label, lpos: [xs - 12, Y(0) - 30], lanker: 'end' });
    else if (f.x === 0 && up) el.push({ t: 'kraft', an: [xs, Y(0)], winkel: 270, laenge: 40, modus: 'weg', label: f.label, lpos: [xs - 12, Y(0) - 30], lanker: 'end' });
    else if (f.x === H && !up) el.push({ t: 'kraft', an: [xs, Y(H)], winkel: 90, laenge: 40, modus: 'weg', label: f.label, lpos: [xs - 12, Y(H) + 30], lanker: 'end' });
    else if (f.x === H && up) el.push({ t: 'kraft', an: [xs, Y(H)], winkel: 270, laenge: 40, modus: 'zu', label: f.label, lpos: [xs - 12, Y(H) + 30], lanker: 'end' });
    else el.push({ t: 'kraft', an: [xs - 10, Y(f.x) + (up ? -4 : 4)], winkel: up ? 270 : 90, laenge: 36, modus: 'zu', label: f.label, lpos: [xs - 18, Y(f.x) - 16], lanker: 'end' });
  });
  for (const s of lager) {
    const p = [xs, Y(s.x)];
    if (s.art === 'fest') el.push({ t: 'festlager', bei: p, dreh: s.dreh ?? (s.x === 0 ? 180 : 0) }); // oben: hängend (Decke)
    else if (s.art === 'los') el.push({ t: 'loslager', bei: p, dreh: 90 });
    else el.push({ t: 'einspannung', bei: p, richtung: 90, laenge: 60 });
  }
  for (const kn of knoten) el.push({ t: 'knoten', nr: kn.nr, bei: [xs, Y(kn.x)], dx: -30, dy: kn.dy ?? 14 });
  // N-Linie neben der Stütze (Lösung): nVerlauf = [[x, N], …] mit Sprüngen als doppelte x-Werte
  if (nVerlauf) {
    const xb = xs + 215;
    const maxAbs = Math.max(1e-9, ...nVerlauf.map(([, v]) => Math.abs(v)));
    const kN = 70 / maxAbs;
    const P = nVerlauf.map(([x, v]) => [xb + v * kN, Y(x)]);
    el.push({ t: 'flaeche', punkte: [[xb, Y(nVerlauf[0][0])], ...P, [xb, Y(nVerlauf[nVerlauf.length - 1][0])]], klasse: nVerlauf.some(([, v]) => v > 1e-9) ? 'verlauf-pos' : 'verlauf-neg' });
    el.push({ t: 'linie', von: [xb, Y(0)], nach: [xb, Y(H)], stil: 'duenn' });
    el.push({ t: 'text', bei: [xb, Y(0) - 22], text: 'N [kN]', klasse: 'klein' });
    const gesetzt = [];
    nVerlauf.forEach(([x, v], i) => {
      const sprungOben = nVerlauf[i + 1]?.[0] === x, sprungUnten = nVerlauf[i - 1]?.[0] === x;
      const py = Y(x) + (sprungOben ? -8 : sprungUnten ? 11 : i === 0 ? 11 : -8);
      if (Math.abs(v) < 1e-9 || gesetzt.some((q) => Math.abs(q - py) < 12)) return;
      gesetzt.push(py);
      el.push({ t: 'text', bei: [xb + v * kN + (v < 0 ? -6 : 6), py], text: fmt(v, 2).replace('-', '−'), anker: v < 0 ? 'end' : 'start', klasse: 'klein' });
    });
    const mitte = nVerlauf[Math.floor(nVerlauf.length / 2)];
    el.push({ t: 'text', bei: [xb + (mitte[1] * kN) / 2, Y(mitte[0]) + 4], text: mitte[1] < 0 ? '⊖' : '⊕', klasse: 'klein' });
  }
  // Maßkette rechts
  const marks = mass || [...new Set([0, H, ...lager.map((s) => s.x), ...kraefte.map((f) => f.x), ...n.flatMap((l) => [l.a, l.b])])].sort((a, b) => a - b);
  const xm = xs + (nVerlauf ? 310 : 170);
  for (let i = 0; i + 1 < marks.length; i++) el.push({ t: 'mass', von: [xm, Y(marks[i])], nach: [xm, Y(marks[i + 1])], abstand: 0, text: fmt(marks[i + 1] - marks[i], 2).replace(/^(\d+)$/, '$1,0'), hilfslinien: false });
  el.push({ t: 'text', bei: [xm, Y(H) + 22], text: '[m]', klasse: 'klein' });
  // lokale Achse x nach unten
  el.push({ t: 'kraft', an: [60, Y(0) + 50], winkel: 90, laenge: 40, modus: 'weg', art: 'neutral', label: 'x', lpos: [48, Y(0) + 74] });
  return { breite: nVerlauf ? 590 : 470, hoehe, titel, elemente: el };
}

export const G10 = {
  id: 'G10', kapitel: 6, kompetenzen: ['K6.9'], diffs: [1, 2, 3],
  titel: 'Normalkraft in Stützen',
  beschreibung: 'Normalkraftverlauf aus Einzellasten und Eigengewicht (Längslast n): Sprünge und lineare Abschnitte.',
  generate(rnd, diff) {
    if (diff === 1) return bereinigt(stuetzeEinzellasten(rnd));
    if (diff === 2) return bereinigt(eigengewicht(rnd));
    return bereinigt(stuetzeKombiniert(rnd));
  },
};

/** Stütze im Balkenmodul: x von oben, Längslasten in +x (nach unten) positiv */
function stuetzenSystem(H, F, n, lagerArt = 'fest') {
  const lager = lagerArt === 'ein' ? [{ x: H, art: 'ein' }] : [{ x: 0, art: 'los' }, { x: H, art: 'fest' }];
  return analysiere({ L: H, lager, lasten: [...F.map((f) => ({ typ: 'F', x: f.x, Fx: f.F })), ...n.map((l) => ({ typ: 'n', a: l.a, b: l.b, n: l.n }))] });
}

/* Stufe 1: Kopflast und Zwischenlast */
function stuetzeEinzellasten(rnd) {
  const h1 = step(rnd, 2, 4, 0.5), h2 = step(rnd, 2, 4, 0.5);
  const H = h1 + h2;
  const F1 = step(rnd, 50, 400, 50), F2 = step(rnd, 20, 200, 10);
  const N12 = -F1, N23 = -F1 - F2, A = F1 + F2;
  const r = stuetzenSystem(H, [{ x: 0, F: F1 }, { x: h1, F: F2 }], []);
  return {
    titel: 'Stütze mit Einzellasten', kompetenzen: ['K6.9'],
    text: `Eine Stütze ist unten (3) auf einem Festlager gelagert und oben (1) seitlich gehalten. Sie trägt am Kopf $F_1 = ${F1}\\,\\text{kN}$ und bei (2) eine Deckenlast $F_2 = ${F2}\\,\\text{kN}$ (beide nach unten, in der Stabachse). Berechne die Normalkräfte $N_{12}$ und $N_{23}$ sowie die Auflagerkraft $A$.`,
    koordinaten: KS6N,
    skizze: stuetze({ H, lager: [{ x: 0, art: 'los' }, { x: H, art: 'fest' }], kraefte: [{ x: 0, F: F1, label: `F_1 = ${F1} kN` }, { x: h1, F: F2, label: `F_2 = ${F2} kN` }], knoten: [{ nr: 1, x: 0, dy: 34 }, { nr: 2, x: h1 }, { nr: 3, x: H, dy: -12 }], titel: 'Stütze' }),
    typ: 'zahl',
    felder: [
      { id: 'N12', label: 'N_{12}', dim: 'kraft', einheit: 'kN', wert: N12 },
      { id: 'N23', label: 'N_{23}', dim: 'kraft', einheit: 'kN', wert: N23, fehler: [{ wert: -F2, typ: 'typisch', text: 'Die Kopflast $F_1$ wird durch die ganze Stütze nach unten weitergeleitet – sie gehört zum oberen Teilsystem dazu.' }] },
      { id: 'A', label: 'A', dim: 'kraft', einheit: 'kN', wert: A },
    ],
    tipps: [
      'Schneide die Stütze im jeweiligen Abschnitt und betrachte das obere Teilsystem.',
      'Ohne Längslast ($n = 0$) ist N abschnittsweise konstant und springt an jeder Einzellast um ihren Betrag (Tab. 6-4).',
      'Druck ist negativ.',
    ],
    loesung: {
      skizze: stuetze({ H, lager: [{ x: 0, art: 'los' }, { x: H, art: 'fest' }], kraefte: [{ x: 0, F: F1, label: 'F_1' }, { x: h1, F: F2, label: 'F_2' }], knoten: [{ nr: 1, x: 0, dy: 34 }, { nr: 2, x: h1 }, { nr: 3, x: H, dy: -12 }], titel: 'Normalkraftlinie', nVerlauf: [[0, N12], [h1, N12], [h1, N23], [H, N23]] }),
      schritte: [
        `Schnitt zwischen (1) und (2), oberes Teilsystem: $N_{12} + ${F1} = 0 \\Rightarrow N_{12} = ${-F1}\\,\\text{kN}$ (Druck)`,
        `Schnitt zwischen (2) und (3): $N_{23} + ${F1} + ${F2} = 0 \\Rightarrow N_{23} = ${N23}\\,\\text{kN}$`,
        `Gleichgewicht der ganzen Stütze: $A = ${F1} + ${F2} = ${A}\\,\\text{kN}$ (↑) – am Lager ist $N = -A$.`,
      ],
      ergebnis: `$N_{12} = ${N12}\\,\\text{kN}$, $N_{23} = ${N23}\\,\\text{kN}$, $A = ${A}\\,\\text{kN}$`,
    },
    skript: { abschnitt: '6.18 (Beispiel 3)', seite: '81–82' },
    probe: [r.werte(h1 / 2).N - N12, r.werte(h1 + h2 / 2).N - N23, -r.R.Ax - A],
  };
}

/* Stufe 2: Kragstütze aus Stahlbeton mit Eigengewicht (wie Skript 6.18 Beispiel 2) */
function eigengewicht(rnd) {
  const b = pick(rnd, [0.3, 0.4, 0.5]), d = pick(rnd, [0.4, 0.5, 0.6, 0.8]);
  const H = step(rnd, 3, 6, 0.5);
  const F = rnd() < 0.4 ? 0 : step(rnd, 50, 300, 50);
  const gamma = 25;
  const g = gamma * b * d;
  const Nu = -F - g * H;
  const r = stuetzenSystem(H, F ? [{ x: 0, F }] : [], [{ a: 0, b: H, n: g }], 'ein');
  const kopf = F ? ` und trägt am Kopf $F = ${F}\\,\\text{kN}$` : '';
  return {
    titel: 'Kragstütze mit Eigengewicht', kompetenzen: ['K6.9'],
    text: `Eine Kragstütze aus Stahlbeton ($\\gamma = 25\\,\\text{kN/m}^3$, Querschnitt $${tex(b, 2)} \\times ${tex(d, 2)}\\,\\text{m}$, Höhe $h = ${t1(H)}\\,\\text{m}$) ist unten eingespannt${kopf}. Berechne die Längslast $n = g_k$ aus Eigengewicht und die Normalkraft am Stützenfuß $N_{\\text{unten}}$.`,
    koordinaten: KS6N,
    skizze: stuetze({ H, lager: [{ x: H, art: 'ein' }], kraefte: F ? [{ x: 0, F, label: `F = ${F} kN` }] : [], n: [{ a: 0, b: H, label: 'n = g_k' }], knoten: [{ nr: 1, x: 0, dy: 34 }, { nr: 2, x: H, dy: -12 }], titel: 'Kragstütze mit Eigengewicht' }),
    typ: 'zahl',
    felder: [
      { id: 'g', label: 'n = g_k', dim: 'streckenlast', einheit: 'kN/m', wert: g, fehler: [{ wert: gamma * b * d * H, typ: 'typisch', text: 'Das ist schon das Gesamtgewicht $G$. Die Längslast je Meter ist $g_k = \\gamma\\cdot A$.' }] },
      { id: 'Nu', label: 'N_{\\text{unten}}', dim: 'kraft', einheit: 'kN', wert: Nu, ...(F ? { fehler: [{ wert: -g * H, typ: 'typisch', text: 'Die Kopflast $F$ fehlt.' }, { wert: -F, typ: 'typisch', text: 'Das Eigengewicht fehlt: Zum Fuß hin kommt $g_k\\cdot h$ hinzu.' }] } : {}) },
    ],
    tipps: [
      `Querschnittsfläche $A = ${tex(b, 2)}\\cdot ${tex(d, 2)} = ${tex(b * d, 3)}\\,\\text{m}^2$; $g_k = \\gamma\\cdot A$.`,
      'Bei konstanter Längslast ist N linear (Tab. 6-4): oben $N = -F$, nach unten wird der Druck um $g_k\\cdot h$ größer.',
    ],
    loesung: {
      skizze: stuetze({ H, lager: [{ x: H, art: 'ein' }], kraefte: F ? [{ x: 0, F, label: 'F' }] : [], knoten: [{ nr: 1, x: 0, dy: 34 }, { nr: 2, x: H, dy: -12 }], titel: 'Normalkraftlinie', nVerlauf: [[0, -F], [H, Nu]] }),
      schritte: [
        `$g_k = \\gamma\\cdot A = 25\\cdot ${tex(b * d, 3)} = ${t2(g)}\\,\\text{kN/m}$`,
        `oben: $N = ${F ? -F : 0}\\,\\text{kN}$; unten: $N = ${F ? `-${F} - ` : '-'}${t2(g)}\\cdot ${t1(H)} = ${t2(Nu)}\\,\\text{kN}$ (Druck)`,
        `Dazwischen verläuft N linear. Die Einspannung nimmt $A_z = ${t2(-Nu)}\\,\\text{kN}$ auf.`,
      ],
      ergebnis: `$g_k = ${t2(g)}\\,\\text{kN/m}$, $N_{\\text{unten}} = ${t2(Nu)}\\,\\text{kN}$`,
    },
    skript: { abschnitt: '6.18 (Beispiel 2)', seite: '81–82' },
    probe: [r.werte(H, -1).N - Nu, r.werte(0, 1).N + F, -r.R.Ax + Nu],
  };
}

/* Stufe 3: Kopflast, Zwischenlast und Längslast (wie Skript 6.18 Beispiel 3) */
function stuetzeKombiniert(rnd) {
  const h1 = step(rnd, 2, 5, 0.5), h2 = step(rnd, 2, 5, 0.5);
  const H = h1 + h2;
  const F1 = step(rnd, 50, 300, 50), F2 = step(rnd, 20, 150, 10);
  const nn = step(rnd, 2, 10, 1);
  const N21 = -F1 - nn * h1, N23 = N21 - F2, N32 = N23 - nn * h2;
  const r = stuetzenSystem(H, [{ x: 0, F: F1 }, { x: h1, F: F2 }], [{ a: 0, b: H, n: nn }]);
  return {
    titel: 'Stütze mit Einzellasten und Längslast', kompetenzen: ['K6.9'],
    text: `Die Stütze ist unten (3) auf einem Festlager gelagert und oben (1) seitlich gehalten. Am Kopf wirkt $F_1 = ${F1}\\,\\text{kN}$, bei (2) $F_2 = ${F2}\\,\\text{kN}$, dazu über die ganze Höhe die Längslast $n = ${nn}\\,\\text{kN/m}$. Berechne $N_{21}$ (direkt über (2)), $N_{23}$ (direkt unter (2)) und $N_{32}$ (am Fuß).`,
    koordinaten: KS6N,
    skizze: stuetze({ H, lager: [{ x: 0, art: 'los' }, { x: H, art: 'fest' }], kraefte: [{ x: 0, F: F1, label: `F_1 = ${F1} kN` }, { x: h1, F: F2, label: `F_2 = ${F2} kN` }], n: [{ a: 0, b: H, label: `n = ${nn} kN/m` }], knoten: [{ nr: 1, x: 0, dy: 34 }, { nr: 2, x: h1 }, { nr: 3, x: H, dy: -12 }], titel: 'Stütze mit Längslast' }),
    typ: 'zahl',
    felder: [
      { id: 'N21', label: 'N_{21}', dim: 'kraft', einheit: 'kN', wert: N21, fehler: [{ wert: -F1, typ: 'typisch', text: 'Das ist $N_{12}$ direkt unter dem Kopf. Bis (2) kommt die Längslast $n\\cdot h_1$ hinzu.' }] },
      { id: 'N23', label: 'N_{23}', dim: 'kraft', einheit: 'kN', wert: N23, fehler: [{ wert: N21, typ: 'typisch', text: 'Unter (2) springt N um $F_2$.' }] },
      { id: 'N32', label: 'N_{32}', dim: 'kraft', einheit: 'kN', wert: N32 },
    ],
    tipps: [
      'Oberes Teilsystem bis zum Schnitt: alle Lasten darüber (Einzellasten und $n\\cdot$Länge) aufsummieren.',
      'N ist linear zwischen den Einzellasten (n konstant) und springt an (2) um $F_2$.',
      'Kontrolle: Am Fuß ist $N_{32} = -A$.',
    ],
    loesung: {
      skizze: stuetze({ H, lager: [{ x: 0, art: 'los' }, { x: H, art: 'fest' }], kraefte: [{ x: 0, F: F1, label: 'F_1' }, { x: h1, F: F2, label: 'F_2' }], knoten: [{ nr: 1, x: 0, dy: 34 }, { nr: 2, x: h1 }, { nr: 3, x: H, dy: -12 }], titel: 'Normalkraftlinie', nVerlauf: [[0, -F1], [h1, N21], [h1, N23], [H, N32]] }),
      schritte: [
        `$N_{12} = -F_1 = ${-F1}\\,\\text{kN}$`,
        `$N_{21} = -${F1} - ${nn}\\cdot ${t1(h1)} = ${t2(N21)}\\,\\text{kN}$`,
        `$N_{23} = ${t2(N21)} - ${F2} = ${t2(N23)}\\,\\text{kN}$`,
        `$N_{32} = ${t2(N23)} - ${nn}\\cdot ${t1(h2)} = ${t2(N32)}\\,\\text{kN}$; Kontrolle $A = ${F1} + ${F2} + ${nn}\\cdot ${t1(H)} = ${t2(-N32)}\\,\\text{kN}$ ✓`,
      ],
      ergebnis: `$N_{21} = ${t2(N21)}\\,\\text{kN}$, $N_{23} = ${t2(N23)}\\,\\text{kN}$, $N_{32} = ${t2(N32)}\\,\\text{kN}$`,
    },
    skript: { abschnitt: '6.18 (Beispiel 3)', seite: '81–82' },
    probe: [r.werte(h1, -1).N - N21, r.werte(h1, 1).N - N23, r.werte(H, -1).N - N32, -r.R.Ax + N32],
  };
}
