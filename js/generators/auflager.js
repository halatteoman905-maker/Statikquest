/**
 * Generator für Kapitel 5 (Auflagerreaktionen) und gemeinsame Trägerskizze.
 * Vorzeichen wie Tab. 5-2: A_x → positiv, A_z und B_z ↑ positiv, Einspannmoment M_A ↷ positiv.
 * Momentengleichungen ↷ positiv (wie Skript S. 50/51). Kontrolle: ΣZ = 0 bzw. ΣM um einen dritten Punkt.
 */
import { pick, step } from './rng.js';
import { tex, fmt } from '../ui/format.js';

const t2 = (x) => tex(x, 2);
const RAD = Math.PI / 180;
export const KS5 = 'x nach rechts, z nach unten. Auflagerkräfte wie Tab. 5-2: $A_x$ **→** positiv, $A_z$ und $B_z$ **↑** positiv, Einspannmoment $M_A$ **↷** positiv. Momentengleichungen ↷ positiv.';
const f1 = (x) => { const r = Math.round(x * 100) / 100; return (Number.isInteger(r) ? r.toFixed(1) : String(r)).replace('.', ','); };

/**
 * Trägerskizze (Maße in m):
 *  lager:   [{x, art: 'fest'|'los'|'ein', label}]   ('ein' am linken oder rechten Ende)
 *  kraefte: [{x, winkel (Bildschirmgrad, 90 = nach unten), label, len}]
 *  lasten:  [{a, b, q0, q1, label}] Streckenlasten (q in kN/m; q1 für Trapez/Dreieck)
 *  momente: [{x, drehsinn: 'uhr'|'gegen', label}]
 *  faser:   Bezugsfaser (gestrichelt, unten) einzeichnen (Kap. 6)
 */
export function traeger({ L, lager = [], kraefte = [], lasten = [], momente = [], punkte = [], mass = null, titel, hoehe = 290, W = 330, faser = false }) {
  const x0 = 70, y = 130;
  const k = W / L;
  const X = (x) => x0 + x * k;
  const el = [{ t: 'ks', bei: [24, hoehe - 56], laenge: 30 }];
  // Streckenlasten zuerst (liegen hinter den Kraftpfeilen)
  const qmax = Math.max(1, ...lasten.map((l) => Math.max(l.q0, l.q1 ?? l.q0)));
  for (const l of lasten) {
    const h0 = 8 + 26 * (l.q0 / qmax), h1 = 8 + 26 * ((l.q1 ?? l.q0) / qmax);
    el.push({ t: 'streckenlast', von: [X(l.a), y], nach: [X(l.b), y], hoehe: [l.q0 === 0 ? 0 : h0, (l.q1 ?? l.q0) === 0 ? 0 : h1], label: l.label, lpos: [(X(l.a) + X(l.b)) / 2, y - 4 - Math.max(h0, h1) - 14] });
  }
  el.push({ t: 'stab', von: [X(0), y], nach: [X(L), y] });
  if (faser) el.push({ t: 'faser', von: [X(0), y], nach: [X(L), y], abstand: 7 });
  kraefte.forEach((f, i) => {
    const w = f.winkel ?? 90;
    const len = f.len || 46 + (i % 2) * 30;
    if (w === 90 || w === 270) { el.push({ t: 'kraft', an: [X(f.x), y], winkel: w, laenge: len, modus: 'zu', label: f.label, lan: 'start' }); return; }
    // schräge Kraft: Pfeilende (Schaftanfang) liegt entgegen der Kraftrichtung; Beschriftung dort, Winkelbogen zur Horizontalen
    const tip = [X(f.x), y];
    const tail = [tip[0] - Math.cos(w * RAD) * len, tip[1] - Math.sin(w * RAD) * len];
    const rechts = Math.cos(w * RAD) < 0; // Pfeil kommt von rechts oben
    if (w === 0 || w === 180) { // waagerechte Kraft: Beschriftung über dem Schaft
      el.push({ t: 'kraft', an: tip, winkel: w, laenge: len, modus: 'zu', label: f.label, lpos: [(tip[0] + tail[0]) / 2, y - 16], lanker: 'middle' });
      return;
    }
    el.push({ t: 'kraft', an: tip, winkel: w, laenge: len, modus: 'zu', label: f.label, lpos: [tail[0] + (rechts ? 8 : -8), tail[1] - 12], lanker: rechts ? 'start' : 'end' });
    if (f.alpha) {
      const back = (w + 180) % 360; // Richtung vom Angriffspunkt zum Pfeilende
      const hor = rechts ? 0 : 180;
      el.push({ t: 'linie', von: tip, nach: [tip[0] + (rechts ? 60 : -60), tip[1]], stil: 'hilf' });
      const a0 = rechts ? back - 360 : hor, a1 = rechts ? hor : back;
      el.push({ t: 'winkel', bei: tip, von: Math.min(a0, a1), bis: Math.max(a0, a1), r: 34, text: `${f.alpha}°` });
    }
  });
  for (const m of momente) el.push({ t: 'moment', bei: [X(m.x), y], r: 20, drehsinn: m.drehsinn || 'uhr', label: m.label, lpos: m.unten ? [0, 40] : undefined });
  for (const s of lager) {
    const p = [X(s.x), y];
    if (s.art === 'fest') el.push({ t: 'festlager', bei: p });
    else if (s.art === 'los') el.push({ t: 'loslager', bei: p });
    else el.push({ t: 'einspannung', bei: p, richtung: s.x < L / 2 ? 180 : 0, laenge: 56 });
    if (s.label) el.push({ t: 'text', bei: s.art === 'ein' ? [p[0] + (s.x < L / 2 ? -30 : 30), y + 44] : [p[0], y + 50], text: s.label });
  }
  for (const pnt of punkte) el.push({ t: 'punkt', bei: [X(pnt.x), y], label: pnt.label, lpos: pnt.lpos || [0, -14] });
  const marks = mass || [...new Set([0, L, ...lager.map((s) => s.x), ...kraefte.map((f) => f.x), ...lasten.flatMap((l) => [l.a, l.b]), ...momente.map((m) => m.x)].map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
  const ym = y + 84;
  for (let i = 0; i + 1 < marks.length; i++) {
    el.push({ t: 'mass', von: [X(marks[i]), ym], nach: [X(marks[i + 1]), ym], abstand: 0, text: f1(marks[i + 1] - marks[i]), hilfslinien: false });
  }
  el.push({ t: 'text', bei: [X(L) + 28, ym + 4], text: '[m]', klasse: 'klein' });
  return { breite: 500, hoehe, titel, elemente: el };
}

/** n Stellen im 0,5-m-Raster, paarweise ≥ 1 m auseinander */
function spaced(rnd, n, a, b) {
  for (;;) {
    const xs = [];
    for (let k = 0; k < 60 && xs.length < n; k++) { const x = step(rnd, a, b, 0.5); if (xs.every((v) => Math.abs(v - x) >= 1)) xs.push(x); }
    if (xs.length === n) return xs.sort((p, q) => p - q);
  }
}

export const G8 = {
  id: 'G8', kapitel: 5, kompetenzen: ['K5.4'], diffs: [1, 2, 3],
  titel: 'Auflagerreaktionen berechnen',
  beschreibung: 'Einfeldträger, Kragarm, Träger mit Kragarm: Auflagerreaktionen mit Momentengleichungen, Kontrolle mit ΣZ.',
  generate(rnd, diff) {
    if (diff === 1) return einzellasten(rnd);
    if (diff === 2) return rnd() < 0.5 ? streckenlastMoment(rnd) : kragarm(rnd);
    return mitKragarm(rnd);
  },
};

/* Stufe 1: Einfeldträger mit Einzellasten */
function einzellasten(rnd) {
  const L = pick(rnd, [4, 5, 6, 8]);
  const n = pick(rnd, [1, 2, 2]);
  const xs = spaced(rnd, n, 0.5, L - 0.5);
  const F = xs.map(() => step(rnd, 5, 40, 5));
  const B = F.reduce((s, f, i) => s + f * xs[i], 0) / L;
  const A = F.reduce((s, f, i) => s + f * (L - xs[i]), 0) / L;
  const sumF = F.reduce((s, f) => s + f, 0);
  const tA = F.map((f, i) => `${f}\\cdot ${tex(L - xs[i], 1)}`).join(' + ');
  const tB = F.map((f, i) => `${f}\\cdot ${tex(xs[i], 1)}`).join(' + ');
  return {
    titel: 'Einfeldträger mit Einzellasten', kompetenzen: ['K5.4'],
    text: `Der Träger (Festlager A, Loslager B, $l = ${tex(L, 1)}\\,\\text{m}$) trägt ${n === 1 ? 'eine Einzellast' : 'zwei Einzellasten'}. Berechne die Auflagerkräfte $A_z$ und $B_z$. (Es gibt keine waagerechten Lasten, also $A_x = 0$.)`,
    koordinaten: KS5,
    skizze: traeger({ L, lager: [{ x: 0, art: 'fest', label: 'A' }, { x: L, art: 'los', label: 'B' }], kraefte: xs.map((x, i) => ({ x, label: `F_${n === 1 ? '' : i + 1} = ${F[i]} kN`.replace('F_ =', 'F =') })), titel: 'Einfeldträger' }),
    typ: 'zahl',
    felder: [
      { id: 'Az', label: 'A_z', dim: 'kraft', einheit: 'kN', wert: A, fehler: [{ wert: B, typ: 'vertauscht', text: 'Das ist $B_z$. $A_z$ folgt aus $\\sum M_{(B)} = 0$.' }] },
      { id: 'Bz', label: 'B_z', dim: 'kraft', einheit: 'kN', wert: B, fehler: [{ wert: A, typ: 'vertauscht', text: 'Das ist $A_z$. $B_z$ folgt aus $\\sum M_{(A)} = 0$.' }] },
    ],
    tipps: ['Variante 2 des Skripts: Jede Momentengleichung enthält nur eine Unbekannte.', `$\\sum M_{(A)} = 0$ (↷): $${tB} - B_z\\cdot ${tex(L, 1)} = 0$`, `$B_z = ${t2(B)}\\,\\text{kN}$`],
    loesung: {
      schritte: [
        `$\\sum X = 0$: $A_x = 0$`,
        `$\\sum M_{(A)} = 0$ (↷): $${tB} - B_z\\cdot ${tex(L, 1)} = 0 \\Rightarrow B_z = ${t2(B)}\\,\\text{kN}$`,
        `$\\sum M_{(B)} = 0$ (↷): $A_z\\cdot ${tex(L, 1)} - (${tA}) = 0 \\Rightarrow A_z = ${t2(A)}\\,\\text{kN}$`,
        `Kontrolle $\\sum Z = 0$: $${t2(A)} - ${sumF} + ${t2(B)} = 0$ ✓`,
      ],
      ergebnis: `$A_x = 0$, $A_z = ${t2(A)}\\,\\text{kN}$, $B_z = ${t2(B)}\\,\\text{kN}$`,
    },
    skript: { abschnitt: '5.5', seite: '49–51' },
    probe: [A + B - sumF, A * (L / 2) - B * (L / 2) + F.reduce((s, f, i) => s + f * (xs[i] - L / 2), 0)],
  };
}

/* Stufe 2a: Einfeldträger mit Streckenlast auf Teilbereich und Einzelmoment */
function streckenlastMoment(rnd) {
  const L = pick(rnd, [4, 5, 6, 8]);
  const a = step(rnd, 0, L / 2, 0.5);
  const b = Math.min(L - 1, a + step(rnd, 1.5, L - a, 0.5));
  const q = step(rnd, 2, 12, 1);
  const Q = q * (b - a), xq = (a + b) / 2;
  const M = step(rnd, 5, 40, 5);
  const cw = rnd() < 0.5;
  const Mcw = cw ? M : -M;
  // Einzelmoment außerhalb des belasteten Bereichs (sonst überdecken sich die Symbole)
  const frei = []; for (let x = 0.5; x <= L - 0.5 + 1e-9; x += 0.5) if (x < a - 0.25 || x > b + 0.25) frei.push(x);
  const xm = pick(rnd, frei);
  const B = (Q * xq + Mcw) / L;
  const A = (Q * (L - xq) - Mcw) / L;
  return {
    titel: 'Streckenlast und Einzelmoment', kompetenzen: ['K5.4'],
    text: `Auf den Einfeldträger (Festlager A, Loslager B, $l = ${tex(L, 1)}\\,\\text{m}$) wirken eine Streckenlast $q = ${q}\\,\\text{kN/m}$ von $x = ${tex(a, 1)}$ bis $${tex(b, 1)}\\,\\text{m}$ und ein Einzelmoment $M = ${M}\\,\\text{kNm}$ (${cw ? '↷' : '↶'}). Berechne $A_z$ und $B_z$.`,
    koordinaten: KS5,
    skizze: traeger({ L, lager: [{ x: 0, art: 'fest', label: 'A' }, { x: L, art: 'los', label: 'B' }], lasten: [{ a, b, q0: q, label: `q = ${q} kN/m` }], momente: [{ x: xm, drehsinn: cw ? 'uhr' : 'gegen', label: `M = ${M} kNm` }], titel: 'Einfeldträger mit Streckenlast und Moment' }),
    typ: 'zahl',
    felder: [
      { id: 'Az', label: 'A_z', dim: 'kraft', einheit: 'kN', wert: A, fehler: [{ wert: (Q * (L - xq) + Mcw) / L, typ: 'richtungssinn', text: 'Prüfe den Drehsinn des Einzelmoments in $\\sum M_{(B)}$.' }, { wert: (q * (L - xq) - Mcw) / L, typ: 'typisch', text: 'Die Resultierende der Streckenlast ist $Q = q\\cdot$ Belastungslänge – nicht $q$ allein.' }] },
      { id: 'Bz', label: 'B_z', dim: 'kraft', einheit: 'kN', wert: B, fehler: [{ wert: (Q * xq - Mcw) / L, typ: 'richtungssinn', text: 'Prüfe den Drehsinn des Einzelmoments in $\\sum M_{(A)}$.' }] },
    ],
    tipps: [
      'Ersetze die Streckenlast durch ihre Resultierende $Q = q\\cdot(b - a)$ im Schwerpunkt (Mitte des belasteten Bereichs). Die **Lage** des Einzelmoments spielt für die Auflagerkräfte keine Rolle.',
      `$Q = ${q}\\cdot ${tex(b - a, 1)} = ${tex(Q, 1)}\\,\\text{kN}$ bei $x = ${tex(xq, 2)}\\,\\text{m}$; $\\sum M_{(A)}$ (↷): $Q\\cdot ${tex(xq, 2)} ${cw ? '+' : '-'} ${M} - B_z\\cdot ${tex(L, 1)} = 0$`,
      `$B_z = ${t2(B)}\\,\\text{kN}$`,
    ],
    loesung: {
      schritte: [
        `Resultierende: $Q = ${tex(Q, 1)}\\,\\text{kN}$ bei $x = ${tex(xq, 2)}\\,\\text{m}$`,
        `$\\sum M_{(A)} = 0$ (↷): $${tex(Q, 1)}\\cdot ${tex(xq, 2)} ${cw ? '+' : '-'} ${M} - B_z\\cdot ${tex(L, 1)} = 0 \\Rightarrow B_z = ${t2(B)}\\,\\text{kN}$`,
        `$\\sum M_{(B)} = 0$ (↷): $A_z\\cdot ${tex(L, 1)} - ${tex(Q, 1)}\\cdot ${tex(L - xq, 2)} ${cw ? '+' : '-'} ${M} = 0 \\Rightarrow A_z = ${t2(A)}\\,\\text{kN}$`,
        `Kontrolle $\\sum Z = 0$: $${t2(A)} + ${t2(B)} - ${tex(Q, 1)} = 0$ ✓ (das Moment geht in $\\sum Z$ nicht ein)`,
      ],
      ergebnis: `$A_z = ${t2(A)}\\,\\text{kN}$, $B_z = ${t2(B)}\\,\\text{kN}$${A < 0 || B < 0 ? ' (negativ = wirkt nach unten)' : ''}`,
    },
    skript: { abschnitt: '5.5', seite: '49–51' },
    probe: [A + B - Q, A * L - Q * (L - xq) + Mcw],
  };
}

/* Stufe 2b: Kragarm (Einspannung links) mit Streckenlast und Einzellast am Ende */
function kragarm(rnd) {
  const L = pick(rnd, [2, 2.5, 3, 4]);
  const q = step(rnd, 2, 10, 1);
  const F = step(rnd, 5, 30, 5);
  const Q = q * L, xq = L / 2;
  const Az = Q + F;
  const MA = -(Q * xq + F * L);
  return {
    titel: 'Eingespannter Kragarm', kompetenzen: ['K5.4'],
    text: `Ein Kragarm ($l = ${tex(L, 1)}\\,\\text{m}$) ist links bei A eingespannt. Er trägt die Streckenlast $q = ${q}\\,\\text{kN/m}$ über die ganze Länge und am freien Ende $F = ${F}\\,\\text{kN}$. Berechne $A_z$ und das Einspannmoment $M_A$.`,
    koordinaten: KS5 + ' Ein negatives $M_A$ wirkt also gegen den Uhrzeigersinn.',
    skizze: traeger({ L, lager: [{ x: 0, art: 'ein', label: 'A' }], lasten: [{ a: 0, b: L, q0: q, label: `q = ${q} kN/m` }], kraefte: [{ x: L, label: `F = ${F} kN`, len: 70 }], titel: 'Kragarm' }),
    typ: 'zahl',
    felder: [
      { id: 'Az', label: 'A_z', dim: 'kraft', einheit: 'kN', wert: Az, fehler: [{ wert: q + F, typ: 'typisch', text: 'Die Streckenlast zählt mit ihrer Resultierenden $Q = q\\cdot l$.' }] },
      { id: 'MA', label: 'M_A', dim: 'moment', einheit: 'kNm', wert: MA, fehler: [{ wert: -(Q * L + F * L), typ: 'typisch', text: 'Die Resultierende der Streckenlast greift in der **Mitte** an: Hebelarm $l/2$.' }, { wert: -(q * L * L + F * L), typ: 'typisch', text: 'Das Moment der Streckenlast ist $q\\,l^2/2$ (Resultierende $q l$ mal Hebelarm $l/2$).' }] },
    ],
    tipps: ['Die Einspannung liefert $A_x$, $A_z$ und $M_A$. Ohne waagerechte Lasten ist $A_x = 0$.', `$\\sum Z$: $A_z = Q + F$; $\\sum M_{(A)}$ (↷): $M_A + Q\\cdot\\tfrac{l}{2} + F\\cdot l = 0$`, `$Q = ${tex(Q, 1)}\\,\\text{kN}$`],
    loesung: {
      schritte: [
        `$Q = ${q}\\cdot ${tex(L, 1)} = ${tex(Q, 1)}\\,\\text{kN}$ bei $x = ${tex(xq, 2)}\\,\\text{m}$`,
        `$\\sum Z = 0$: $-A_z + ${tex(Q, 1)} + ${F} = 0 \\Rightarrow A_z = ${t2(Az)}\\,\\text{kN}$ (↑)`,
        `$\\sum M_{(A)} = 0$ (↷): $M_A + ${tex(Q, 1)}\\cdot ${tex(xq, 2)} + ${F}\\cdot ${tex(L, 1)} = 0 \\Rightarrow M_A = ${t2(MA)}\\,\\text{kNm}$`,
        `Das Minus bedeutet: Die Einspannung hält mit $${t2(-MA)}\\,\\text{kNm}$ **gegen** den Uhrzeigersinn dagegen.`,
      ],
      ergebnis: `$A_x = 0$, $A_z = ${t2(Az)}\\,\\text{kN}$, $M_A = ${t2(MA)}\\,\\text{kNm}$ (↷ positiv)`,
    },
    skript: { abschnitt: '5.2, 5.5, Tab. 5-2', seite: '43–51' },
    probe: [Az - Q - F, MA + Q * xq + F * L],
  };
}

/* Stufe 3: Einfeldträger mit Kragarm, Streckenlast im Feld, schräge Last am Kragende (wie Übung 3) */
function mitKragarm(rnd) {
  const L1 = pick(rnd, [4, 5, 6]), L2 = pick(rnd, [1.5, 2, 2.5]);
  const q = step(rnd, 4, 12, 2);
  const F = step(rnd, 10, 40, 5);
  const al = pick(rnd, [30, 45, 60]);
  const links = rnd() < 0.5; // Kraft zeigt nach links unten (wie Übung 3) oder rechts unten
  const Fx = (links ? -1 : 1) * F * Math.cos(al * RAD), Fz = F * Math.sin(al * RAD);
  const Q = q * L1, xq = L1 / 2;
  const L = L1 + L2;
  const Ax = -Fx;
  const Bz = (Q * xq + Fz * L) / L1;
  const Az = (Q * (L1 - xq) - Fz * L2) / L1;
  const w = links ? 180 - al : al; // Bildschirmwinkel der Kraftrichtung
  return {
    titel: 'Träger mit Kragarm und schräger Last', kompetenzen: ['K5.4', 'K1.6'],
    text: `Der Träger liegt auf dem Festlager A ($x = 0$) und dem Loslager B ($x = ${tex(L1, 1)}\\,\\text{m}$) und kragt $${tex(L2, 1)}\\,\\text{m}$ aus. Im Feld wirkt $q = ${q}\\,\\text{kN/m}$, am Kragende $F = ${F}\\,\\text{kN}$ unter $${al}°$ zur Horizontalen nach **${links ? 'links' : 'rechts'} unten**. Berechne $A_x$, $A_z$ und $B_z$.`,
    koordinaten: KS5,
    skizze: traeger({ L, lager: [{ x: 0, art: 'fest', label: 'A' }, { x: L1, art: 'los', label: 'B' }], lasten: [{ a: 0, b: L1, q0: q, label: `q = ${q} kN/m` }], kraefte: [{ x: L, winkel: w, label: `F = ${F} kN`, len: 70, alpha: al }], titel: 'Träger mit Kragarm', W: 280 }),
    typ: 'zahl',
    felder: [
      { id: 'Ax', label: 'A_x', dim: 'kraft', einheit: 'kN', wert: Ax, fehler: [{ wert: (links ? 1 : -1) * F * Math.sin(al * RAD), typ: 'sincos', text: 'Der Winkel liegt an der **Horizontalen**: waagerechte Komponente $F\\cos\\alpha$.' }] },
      { id: 'Az', label: 'A_z', dim: 'kraft', einheit: 'kN', wert: Az, fehler: [{ wert: (Q * (L1 - xq) - F * L2) / L1, typ: 'typisch', text: 'Nur die **senkrechte** Komponente $F\\sin\\alpha$ erzeugt ein Moment um B (die waagerechte liegt auf der Stabachse).' }, { wert: (Q * (L1 - xq) + Fz * L2) / L1, typ: 'richtungssinn', text: 'Die Last am Kragende dreht um B **entgegengesetzt** zur Feldlast – sie hebt A an.' }] },
      { id: 'Bz', label: 'B_z', dim: 'kraft', einheit: 'kN', wert: Bz, fehler: [{ wert: (Q * xq + F * L) / L1, typ: 'typisch', text: 'Mit der ganzen Kraft gerechnet – nur $F\\sin\\alpha$ wirkt senkrecht.' }] },
    ],
    tipps: [
      `Zerlege $F$: $F_x = ${links ? '-' : ''}F\\cos ${al}°$, $F_z = F\\sin ${al}°$. Ersetze $q$ durch $Q = q\\cdot ${tex(L1, 1)}$ in Feldmitte.`,
      `$\\sum X$: $A_x + F_x = 0$; $\\sum M_{(A)}$ (↷): $Q\\cdot ${tex(xq, 2)} + F_z\\cdot ${tex(L, 1)} - B_z\\cdot ${tex(L1, 1)} = 0$; $\\sum M_{(B)}$: $A_z\\cdot ${tex(L1, 1)} - Q\\cdot ${tex(L1 - xq, 2)} + F_z\\cdot ${tex(L2, 1)} = 0$`,
      `$F_x = ${t2(Fx)}\\,\\text{kN}$, $F_z = ${t2(Fz)}\\,\\text{kN}$, $Q = ${tex(Q, 1)}\\,\\text{kN}$`,
    ],
    loesung: {
      schritte: [
        `$F_x = ${t2(Fx)}\\,\\text{kN}$, $F_z = ${t2(Fz)}\\,\\text{kN}$; $Q = ${tex(Q, 1)}\\,\\text{kN}$ bei $x = ${tex(xq, 2)}\\,\\text{m}$`,
        `$\\sum X = 0$: $A_x + (${t2(Fx)}) = 0 \\Rightarrow A_x = ${t2(Ax)}\\,\\text{kN}$`,
        `$\\sum M_{(A)} = 0$ (↷): $${tex(Q, 1)}\\cdot ${tex(xq, 2)} + ${t2(Fz)}\\cdot ${tex(L, 1)} - B_z\\cdot ${tex(L1, 1)} = 0 \\Rightarrow B_z = ${t2(Bz)}\\,\\text{kN}$`,
        `$\\sum M_{(B)} = 0$ (↷): $A_z\\cdot ${tex(L1, 1)} - ${tex(Q, 1)}\\cdot ${tex(L1 - xq, 2)} + ${t2(Fz)}\\cdot ${tex(L2, 1)} = 0 \\Rightarrow A_z = ${t2(Az)}\\,\\text{kN}$`,
        `Kontrolle $\\sum Z = 0$: $${tex(Q, 1)} + ${t2(Fz)} - ${t2(Az)} - ${t2(Bz)} = 0$ ✓`,
      ],
      ergebnis: `$A_x = ${t2(Ax)}\\,\\text{kN}$, $A_z = ${t2(Az)}\\,\\text{kN}$, $B_z = ${t2(Bz)}\\,\\text{kN}$`,
    },
    skript: { abschnitt: '5.5; Übungsskript 3.1.3', seite: '49–51' },
    probe: [Ax + Fx, Q + Fz - Az - Bz],
  };
}
