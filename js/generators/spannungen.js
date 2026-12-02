/**
 * Generatoren für Kapitel 8 (Spannungen und Verformungen):
 *   G13 Dehnstab (σ, Δl, η, A_erf, Temperatur, Zwang) · G14 Querschnittswerte mit Steiner · G15 Biegespannung,
 *   Nachweis, Bemessung · G16 N + M, Nulllinie, Doppelbiegung · G17 Kern und klaffende Fuge · G18 Durchbiegung
 * Werte mit Handformeln; Probe mit dem unabhängigen Modul js/statik/spannung.js bzw. alternativen Rechenwegen.
 */
import { pick, step } from './rng.js';
import { tex } from '../ui/format.js';
import { traeger } from './auflager.js';
import { querschnitt, steinerTabelle, bodenpressung, biegelinie } from '../statik/spannung.js';
import { querschnittSkizze, doppelbiegungSkizze, fugeSkizze, biegelinieSkizze } from '../statik/spannungzeichnen.js';
import { IPE, kleinstes, profilSeite } from '../statik/profile.js';

const t2 = (x) => tex(x, 2);
const t3 = (x) => tex(x, 3);
const t1 = (x) => tex(x, 1);
const E_ST = 210000; // N/mm²
const ALPHA_ST = 1.2e-5;
export const KS8 = 'Stabachse x, Querschnittsachsen y (nach links, ⊙-System) und z nach unten. Zug und Dehnung positiv, Druck negativ; $M_y$ positiv, wenn die Unterseite ($z > 0$) gezogen wird: $\\sigma = N/A + M_y/I_y\\cdot z$.';

function bereinigt(t) {
  for (const f of t.felder || []) {
    if (!f.fehler) continue;
    f.fehler = f.fehler.filter((e) => Math.abs(e.wert - f.wert) > 0.02 * Math.max(1, Math.abs(f.wert)));
    if (!f.fehler.length) delete f.fehler;
  }
  return t;
}
/** Dehnstab, links eingespannt (rechts: auch rechts); Zugkraft am freien Ende als Pfeil vom Stab weg */
function stab(L, rechts, label) {
  const sk = traeger({ L, lager: [{ x: 0, art: 'ein', label: '' }, ...(rechts ? [{ x: L, art: 'ein', label: '' }] : [])], titel: 'Stab', hoehe: 240 });
  if (label) sk.elemente.push({ t: 'kraft', an: [400, 130], winkel: 0, laenge: 50, modus: 'weg', label, lpos: [425, 114], lanker: 'middle' });
  return sk;
}

/* ======================= G13 Dehnstab ======================= */
export const G13 = {
  id: 'G13', kapitel: 8, kompetenzen: ['K8.1', 'K8.2', 'K8.3'], diffs: [1, 2, 3],
  titel: 'Dehnstab', beschreibung: 'Normalspannung, Auslastung, Längenänderung aus Kraft und Temperatur, Zwang.',
  generate(rnd, diff) {
    if (diff === 1) return bereinigt(dehn1(rnd));
    if (diff === 2) return bereinigt(rnd() < 0.5 ? dehnErf(rnd) : dehnTemp(rnd));
    return bereinigt(zwang(rnd));
  },
};

function dehn1(rnd) {
  const A = step(rnd, 100, 600, 50), F = step(rnd, 10, 80, 5), l0 = step(rnd, 2, 8, 0.5);
  const s = (F * 1000) / A, dl = (s * l0 * 1000) / E_ST, eta = s / 235;
  if (eta > 1.2) return dehn1(rnd);
  return {
    titel: 'Zugstab: Spannung und Verlängerung', kompetenzen: ['K8.1', 'K8.2'],
    text: `Ein Zugstab aus Stahl S235 ($\\sigma_{R,d} = 235\\,\\text{N/mm}^2$, $E = 210\\,000\\,\\text{N/mm}^2$) mit $A = ${A}\\,\\text{mm}^2$ und $l_0 = ${t1(l0)}\\,\\text{m}$ wird mit $N_{Ed} = ${F}\\,\\text{kN}$ gezogen. Berechne $\\sigma_{x,Ed}$, die Auslastung $\\eta$ und die Verlängerung $\\Delta l$.`,
    koordinaten: KS8,
    skizze: stab(l0, false, `N = ${F} kN`),
    typ: 'zahl',
    felder: [
      { id: 's', label: '\\sigma_{x,Ed}', dim: 'spannung', einheit: 'N/mm²', wert: s, fehler: [{ wert: F / A, typ: 'einheit', text: 'Einheiten: $1\\,\\text{kN} = 1000\\,\\text{N}$ – also $' + F + '\\,000\\,\\text{N}/' + A + '\\,\\text{mm}^2$.' }] },
      { id: 'eta', label: '\\eta', dim: 'ohne', einheit: '–', wert: eta },
      { id: 'dl', label: '\\Delta l', dim: 'laenge', einheit: 'mm', wert: dl, fehler: [{ wert: dl / 1000, typ: 'einheit', text: '$l_0$ in mm einsetzen: $' + t1(l0) + '\\,\\text{m} = ' + l0 * 1000 + '\\,\\text{mm}$.' }] },
    ],
    tipps: ['$\\sigma = N/A$ – Einheiten angleichen (N und mm²).', '$\\eta = \\sigma_{x,Ed}/\\sigma_{R,d}$', '$\\Delta l = \\sigma\\,l_0/E = N\\,l_0/(EA)$'],
    loesung: {
      schritte: [`$\\sigma_{x,Ed} = ${F}\\,000/${A} = ${t2(s)}\\,\\text{N/mm}^2$`, `$\\eta = ${t2(s)}/235 = ${t3(eta)}$`, `$\\Delta l = ${t2(s)}\\cdot ${l0 * 1000}/210\\,000 = ${t2(dl)}\\,\\text{mm}$`],
      ergebnis: `$\\sigma = ${t2(s)}\\,\\text{N/mm}^2$, $\\eta = ${t2(eta)}$, $\\Delta l = ${t2(dl)}\\,\\text{mm}$`,
    },
    skript: { abschnitt: '8.1.1–8.1.5', seite: '95–102' },
    probe: [dl - (F * 1000 * l0 * 1000) / (E_ST * A), eta * 235 - s],
  };
}

function dehnErf(rnd) {
  const stahl = pick(rnd, [235, 355]);
  const F = step(rnd, 20, 150, 5);
  const Aerf = (F * 1000) / stahl;
  const d = Math.ceil(Math.sqrt((4 * Aerf) / Math.PI) - 1e-9);
  const eta = (F * 1000) / ((Math.PI * d * d) / 4) / stahl;
  return {
    titel: 'Erforderlicher Durchmesser', kompetenzen: ['K8.1'],
    text: `Ein Zugstab (Rundstahl S${stahl}, $\\sigma_{R,d} = ${stahl}\\,\\text{N/mm}^2$) muss $N_{Ed} = ${F}\\,\\text{kN}$ übertragen. Berechne $A_{erf}$ und den kleinsten ganzzahligen Durchmesser $d$ in mm sowie die Auslastung mit diesem Durchmesser.`,
    koordinaten: KS8,
    typ: 'zahl',
    felder: [
      { id: 'A', label: 'A_{erf}', dim: 'flaeche', einheit: 'mm²', wert: Aerf },
      { id: 'd', label: 'd', dim: 'laenge', einheit: 'mm', wert: d, tol: { abs: 0.01 }, fehler: [{ wert: d - 1, typ: 'typisch', text: 'Abgerundet – damit ist $A < A_{erf}$. Immer **auf**runden.' }] },
      { id: 'eta', label: '\\eta', dim: 'ohne', einheit: '–', wert: eta },
    ],
    tipps: [R0`$A_{erf} \ge N_{Ed}/\sigma_{R,d}$`, R0`$d \ge \sqrt{4\,A_{erf}/\pi}$, auf ganze mm aufrunden`, R0`$\eta = N_{Ed}/(A\,\sigma_{R,d})$ mit $A = \pi d^2/4$`],
    loesung: {
      schritte: [`$A_{erf} = ${F}\\,000/${stahl} = ${t2(Aerf)}\\,\\text{mm}^2$`, `$d \\ge \\sqrt{4\\cdot ${t2(Aerf)}/\\pi} = ${t2(Math.sqrt((4 * Aerf) / Math.PI))}\\,\\text{mm}$ → gewählt $d = ${d}\\,\\text{mm}$`, `$A = \\pi\\cdot ${d}^2/4 = ${t2((Math.PI * d * d) / 4)}\\,\\text{mm}^2$, $\\eta = ${t3(eta)}$`],
      ergebnis: `$A_{erf} = ${t2(Aerf)}\\,\\text{mm}^2$, $d = ${d}\\,\\text{mm}$, $\\eta = ${t2(eta)}$`,
    },
    skript: { abschnitt: '8.1.2', seite: '97–98' },
    probe: [(Math.PI * d * d) / 4 >= Aerf ? 0 : 1, (Math.PI * (d - 1) ** 2) / 4 < Aerf ? 0 : 1],
  };
}

function dehnTemp(rnd) {
  const A = step(rnd, 100, 500, 50), F = step(rnd, 10, 60, 5), l0 = step(rnd, 3, 8, 1), dT = step(rnd, 20, 60, 5);
  const EA = (E_ST * A) / 1000; // kN
  const dlF = ((F / EA) * l0) * 1000, dlT = ALPHA_ST * dT * l0 * 1000, dl = dlF + dlT;
  const dT0 = -F / (EA * ALPHA_ST);
  return {
    titel: 'Kraft und Temperatur', kompetenzen: ['K8.2'],
    text: `Ein Stahlstab ($E = 210\\,000\\,\\text{N/mm}^2$, $\\alpha_T = 1{,}2\\cdot 10^{-5}\\,\\text{K}^{-1}$, $A = ${A}\\,\\text{mm}^2$, $l_0 = ${l0}\\,\\text{m}$) ist einseitig gelagert, am freien Ende wirkt $N = ${F}\\,\\text{kN}$ (Zug); zusätzlich erwärmt er sich um $\\Delta T_s = ${dT}\\,\\text{K}$. Berechne die gesamte Längenänderung $\\Delta l$ und die Temperaturänderung, bei der die Kraft allein **keine** Verschiebung am Stabende ergäbe.`,
    koordinaten: KS8,
    skizze: stab(l0, false, `N = ${F} kN`),
    typ: 'zahl',
    felder: [
      { id: 'dl', label: '\\Delta l', dim: 'laenge', einheit: 'mm', wert: dl, fehler: [{ wert: dlF, typ: 'typisch', text: 'Der Temperaturanteil $\\alpha_T\\,\\Delta T_s\\,l_0$ fehlt.' }, { wert: dlT, typ: 'typisch', text: 'Der Anteil aus der Kraft $N\\,l_0/(EA)$ fehlt.' }] },
      { id: 'dT0', label: '\\Delta T_s', dim: 'temperatur', einheit: 'K', wert: dT0, fehler: [{ wert: -dT0, typ: 'vorzeichen', text: 'Die Kraft verlängert den Stab – die Temperatur muss ihn **verkürzen**: $\\Delta T_s < 0$.' }] },
    ],
    tipps: [R0`$\Delta l = (N/(EA) + \alpha_T\,\Delta T_s)\cdot l_0$`, R0`$EA = 210\,000\,\text{N/mm}^2\cdot A$ in kN umrechnen`, R0`Keine Verschiebung: $N/(EA) + \alpha_T\,\Delta T_s = 0$`],
    loesung: {
      schritte: [`$EA = 210\\,000\\cdot ${A} = ${t2(EA)}\\,\\text{kN}$`, `$\\Delta l_N = ${F}\\cdot ${l0 * 1000}/${t2(EA)} = ${t2(dlF)}\\,\\text{mm}$; $\\Delta l_T = 1{,}2\\cdot 10^{-5}\\cdot ${dT}\\cdot ${l0 * 1000} = ${t2(dlT)}\\,\\text{mm}$`, `$\\Delta l = ${t2(dl)}\\,\\text{mm}$`, `$\\Delta T_s = -N/(EA\\,\\alpha_T) = ${t2(dT0)}\\,\\text{K}$`],
      ergebnis: `$\\Delta l = ${t2(dl)}\\,\\text{mm}$, $\\Delta T_s = ${t2(dT0)}\\,\\text{K}$`,
    },
    skript: { abschnitt: '8.1.5–8.1.7', seite: '100–103' },
    probe: [F / EA + ALPHA_ST * dT0, dl - (F / EA + ALPHA_ST * dT) * l0 * 1000],
  };
}

function zwang(rnd) {
  const A = step(rnd, 100, 600, 50), l0 = step(rnd, 2, 8, 1), dT = pick(rnd, [-40, -30, -20, 20, 30, 40, 50]);
  const N = (-(E_ST * A) / 1000) * ALPHA_ST * dT; // kN
  const s = (N * 1000) / A, eta = Math.abs(s) / 235;
  return {
    titel: 'Zwang zwischen zwei Festpunkten', kompetenzen: ['K8.3'],
    text: `Ein Stahlstab S235 ($A = ${A}\\,\\text{mm}^2$, $l_0 = ${l0}\\,\\text{m}$, $E = 210\\,000\\,\\text{N/mm}^2$, $\\alpha_T = 1{,}2\\cdot 10^{-5}\\,\\text{K}^{-1}$) ist an beiden Enden unverschieblich gehalten und erfährt $\\Delta T_s = ${dT}\\,\\text{K}$. Berechne die Normalkraft $N$, die Spannung $\\sigma$ und die Auslastung $\\eta$ ($\\sigma_{R,d} = 235\\,\\text{N/mm}^2$).`,
    koordinaten: KS8,
    skizze: stab(l0, true, null),
    typ: 'zahl',
    felder: [
      { id: 'N', label: 'N', dim: 'kraft', einheit: 'kN', wert: N, fehler: [{ wert: 0, typ: 'typisch', text: 'Der Stab kann sich nicht frei dehnen (statisch unbestimmt) – es entsteht eine Zwangskraft.' }] },
      { id: 's', label: '\\sigma', dim: 'spannung', einheit: 'N/mm²', wert: s },
      { id: 'eta', label: '\\eta', dim: 'ohne', einheit: '–', wert: eta },
    ],
    tipps: [R0`Beidseitig fest: $\varepsilon_k = 0 = N/(EA) + \alpha_T\,\Delta T_s$`, R0`$N = -EA\,\alpha_T\,\Delta T_s$ – Erwärmung gibt Druck`, R0`$\sigma = N/A = -E\,\alpha_T\,\Delta T_s$ – unabhängig von $A$ und $l_0$!`],
    loesung: {
      schritte: [`$N = -210\\,000\\cdot ${A}\\cdot 1{,}2\\cdot 10^{-5}\\cdot (${dT}) = ${t2(N)}\\,\\text{kN}$ (${N < 0 ? 'Druck' : 'Zug'})`, `$\\sigma = N/A = ${t2(s)}\\,\\text{N/mm}^2$ $= -E\\,\\alpha_T\\,\\Delta T_s$`, `$\\eta = |\\sigma|/235 = ${t3(eta)}$`],
      ergebnis: `$N = ${t2(N)}\\,\\text{kN}$, $\\sigma = ${t2(s)}\\,\\text{N/mm}^2$, $\\eta = ${t2(eta)}$`,
    },
    skript: { abschnitt: '8.1.7', seite: '103' },
    probe: [s + E_ST * ALPHA_ST * dT, N * 1000 - s * A],
  };
}

/* ======================= G14 Querschnittswerte ======================= */
export const G14 = {
  id: 'G14', kapitel: 8, kompetenzen: ['K8.5', 'K8.8'], diffs: [1, 2, 3],
  titel: 'Querschnittswerte', beschreibung: 'Rechteck, T- und I-Querschnitt: Schwerpunkt, I_y mit Steiner, Widerstandsmoment.',
  generate(rnd, diff) {
    if (diff === 1) return bereinigt(qRechteck(rnd));
    if (diff === 2) return bereinigt(qT(rnd));
    return bereinigt(qI(rnd));
  },
};

function qRechteck(rnd) {
  const b = step(rnd, 8, 24, 2), h = step(rnd, 12, 36, 2);
  const A = b * h, Iy = (b * h ** 3) / 12, Wy = (b * h * h) / 6, iy = Math.sqrt(Iy / A);
  const q = querschnitt([{ y: 0, z: 0, b, h }]);
  return {
    titel: 'Rechteckquerschnitt', kompetenzen: ['K8.5'],
    text: `Berechne für den Rechteckquerschnitt $b/h = ${b}/${h}\\,\\text{cm}$ die Fläche $A$, das Flächenmoment $I_y$, das Widerstandsmoment $W_y$ und den Trägheitsradius $i_y$ (Biegung um die y-Achse).`,
    koordinaten: KS8,
    skizze: querschnittSkizze([{ y: 0, z: 0, b, h }], { titel: 'Rechteck' }),
    typ: 'zahl',
    felder: [
      { id: 'A', label: 'A', dim: 'flaeche', einheit: 'cm²', wert: A },
      { id: 'Iy', label: 'I_y', dim: 'traegheit', einheit: 'cm⁴', wert: Iy, fehler: [{ wert: (h * b ** 3) / 12, typ: 'vertauscht', text: 'Das ist $I_z$. Für $I_y$ steht die Höhe in der dritten Potenz: $b\\,h^3/12$.' }] },
      { id: 'Wy', label: 'W_y', dim: 'widerstand', einheit: 'cm³', wert: Wy, fehler: [{ wert: (b * h * h) / 12, typ: 'typisch', text: '$W_y = I_y/(h/2) = b\\,h^2/6$.' }] },
      { id: 'iy', label: 'i_y', dim: 'laenge', einheit: 'cm', wert: iy },
    ],
    tipps: ['Tab. 8-2: $I_y = b\\,h^3/12$', '$W_y = I_y/z_{Rand} = b\\,h^2/6$', '$i_y = \\sqrt{I_y/A} = h/\\sqrt{12}$'],
    loesung: { schritte: [`$A = ${A}\\,\\text{cm}^2$`, `$I_y = ${b}\\cdot ${h}^3/12 = ${t2(Iy)}\\,\\text{cm}^4$`, `$W_y = ${b}\\cdot ${h}^2/6 = ${t2(Wy)}\\,\\text{cm}^3$`, `$i_y = \\sqrt{${t2(Iy)}/${A}} = ${t2(iy)}\\,\\text{cm}$`], ergebnis: `$A = ${A}$, $I_y = ${t2(Iy)}$, $W_y = ${t2(Wy)}$, $i_y = ${t2(iy)}$` },
    skript: { abschnitt: '8.3, Tab. 8-2', seite: '108–115' },
    probe: [q.Iy - Iy, q.Wu - Wy, q.iy - iy],
  };
}

function qT(rnd) {
  const B = step(rnd, 16, 40, 2), t = step(rnd, 2, 6, 1), tw = step(rnd, 2, 6, 1), hw = step(rnd, 12, 30, 2);
  if (tw >= B / 2) return qT(rnd);
  const teile = [{ y: 0, z: 0, b: B, h: t }, { y: (B - tw) / 2, z: t, b: tw, h: hw }];
  const A1 = B * t, A2 = tw * hw;
  const zs = (A1 * (t / 2) + A2 * (t + hw / 2)) / (A1 + A2);
  const Iy = (B * t ** 3) / 12 + A1 * (t / 2 - zs) ** 2 + (tw * hw ** 3) / 12 + A2 * (t + hw / 2 - zs) ** 2;
  const zu = t + hw - zs, Wu = Iy / zu;
  const q = querschnitt(teile);
  return {
    titel: 'T-Querschnitt mit Steiner', kompetenzen: ['K8.8', 'K8.5'],
    text: `T-Querschnitt: Gurt $${B} \\times ${t}\\,\\text{cm}$ oben, Steg $${tw} \\times ${hw}\\,\\text{cm}$ darunter. Berechne die Schwerpunktlage $z_S$ (von der Oberkante), $I_y$ um die Schwerachse und das Widerstandsmoment $W_u$ für den gefährdeten unteren Rand.`,
    koordinaten: KS8 + ' $z_S$ von der Oberkante nach unten gemessen.',
    skizze: querschnittSkizze(teile, { titel: 'T-Querschnitt', massOben: [0, (B - tw) / 2, (B + tw) / 2, B], massLinks: [0, t, t + hw] }),
    typ: 'zahl',
    felder: [
      { id: 'zs', label: 'z_S', dim: 'laenge', einheit: 'cm', wert: zs, fehler: [{ wert: (t + hw) / 2, typ: 'typisch', text: 'Der Querschnitt ist nicht symmetrisch zur y-Achse – der Schwerpunkt liegt nicht in halber Höhe.' }] },
      { id: 'Iy', label: 'I_y', dim: 'traegheit', einheit: 'cm⁴', wert: Iy, fehler: [{ wert: (B * t ** 3) / 12 + (tw * hw ** 3) / 12, typ: 'typisch', text: 'Die Steiner-Anteile $A_i\\,z_{Si}^2$ fehlen – sie sind meist der größte Teil.' }] },
      { id: 'Wu', label: 'W_u', dim: 'widerstand', einheit: 'cm³', wert: Wu, fehler: [{ wert: Iy / zs, typ: 'typisch', text: 'Das ist $W_o$. Der gefährdete Rand ist der **weiter** entfernte – unten: $z_u = h - z_S$.' }] },
    ],
    tipps: [R0`$z_S = \sum A_i\,z_i/\sum A_i$`, R0`$I_y = \sum I_{y0,i} + \sum A_i\,(z_i - z_S)^2$`, R0`$W_u = I_y/z_u$ mit $z_u = h - z_S$`],
    loesung: {
      schritte: [`$A_1 = ${A1}$, $A_2 = ${A2}\\,\\text{cm}^2$; $z_S = (${A1}\\cdot ${t1(t / 2)} + ${A2}\\cdot ${t1(t + hw / 2)})/${A1 + A2} = ${t2(zs)}\\,\\text{cm}$`,
        `$I_y = ${t2((B * t ** 3) / 12)} + ${A1}\\cdot ${t2(t / 2 - zs)}^2 + ${t2((tw * hw ** 3) / 12)} + ${A2}\\cdot ${t2(t + hw / 2 - zs)}^2 = ${t2(Iy)}\\,\\text{cm}^4$`,
        `$z_u = ${t1(t + hw)} - ${t2(zs)} = ${t2(zu)}\\,\\text{cm}$; $W_u = ${t2(Wu)}\\,\\text{cm}^3$`],
      ergebnis: `$z_S = ${t2(zs)}\\,\\text{cm}$, $I_y = ${t2(Iy)}\\,\\text{cm}^4$, $W_u = ${t2(Wu)}\\,\\text{cm}^3$`,
    },
    skript: { abschnitt: '8.7 (Übungsaufgabe 3)', seite: '120–126' },
    probe: [q.zs - zs, q.Iy - Iy, steinerTabelle(teile).Iy - Iy],
  };
}

function qI(rnd) {
  const Bo = step(rnd, 12, 24, 2), to = step(rnd, 2, 4, 1), Bu = step(rnd, 16, 30, 2), tu = step(rnd, 2, 4, 1), tw = step(rnd, 1, 3, 1), hw = step(rnd, 12, 24, 2);
  if (Bo === Bu && to === tu) return qI(rnd);
  const B = Math.max(Bo, Bu);
  const teile = [{ y: (B - Bo) / 2, z: 0, b: Bo, h: to }, { y: (B - tw) / 2, z: to, b: tw, h: hw }, { y: (B - Bu) / 2, z: to + hw, b: Bu, h: tu }];
  const st = steinerTabelle(teile), q = querschnitt(teile);
  const H = to + hw + tu, zs = st.zs, Iy = st.Iy, Wmin = Iy / Math.max(zs, H - zs);
  return {
    titel: 'Unsymmetrischer I-Querschnitt', kompetenzen: ['K8.8'],
    text: `I-Querschnitt aus drei Rechtecken: oberer Gurt $${Bo} \\times ${to}$, Steg $${tw} \\times ${hw}$, unterer Gurt $${Bu} \\times ${tu}\\,\\text{cm}$. Berechne – z. B. tabellarisch ohne vorherige Schwerpunktberechnung – $z_S$ (von der Oberkante), $I_y$ und das kleinere Widerstandsmoment $W_{min}$.`,
    koordinaten: KS8 + ' $z_S$ von der Oberkante.',
    skizze: querschnittSkizze(teile, { titel: 'I-Querschnitt', massLinks: [0, to, to + hw, H] }),
    typ: 'zahl',
    felder: [
      { id: 'zs', label: 'z_S', dim: 'laenge', einheit: 'cm', wert: zs },
      { id: 'Iy', label: 'I_y', dim: 'traegheit', einheit: 'cm⁴', wert: Iy, fehler: [{ wert: st.SI0 + st.SAz2, typ: 'typisch', text: 'Bezogen auf die Oberkante! Es fehlt die Korrektur $-(\\sum A_i\\bar z_i)^2/\\sum A_i$ (Skript S. 127).' }] },
      { id: 'W', label: 'W_{min}', dim: 'widerstand', einheit: 'cm³', wert: Wmin },
    ],
    tipps: [R0`Tabelle: $I_{y0,i}$, $A_i$, $\bar z_i$, $A_i\bar z_i$, $A_i\bar z_i^2$ (Bezug Oberkante)`, R0`$I_y = \sum I_{y0} + \sum A\bar z^2 - (\sum A\bar z)^2/\sum A$`, R0`$W_{min} = I_y/\max(z_o, z_u)$`],
    loesung: {
      schritte: [`$\\sum A = ${t2(st.SA)}\\,\\text{cm}^2$, $\\sum A\\bar z = ${t2(st.SAz)}\\,\\text{cm}^3$ → $z_S = ${t2(zs)}\\,\\text{cm}$`,
        `$I_y = ${t2(st.SI0)} + ${t2(st.SAz2)} - ${t2(st.SAz)}^2/${t2(st.SA)} = ${t2(Iy)}\\,\\text{cm}^4$`,
        `$z_o = ${t2(zs)}$, $z_u = ${t2(H - zs)}\\,\\text{cm}$ → $W_{min} = ${t2(Wmin)}\\,\\text{cm}^3$`],
      ergebnis: `$z_S = ${t2(zs)}\\,\\text{cm}$, $I_y = ${t2(Iy)}\\,\\text{cm}^4$, $W_{min} = ${t2(Wmin)}\\,\\text{cm}^3$`,
    },
    skript: { abschnitt: '8.7.6', seite: '127–129' },
    probe: [q.zs - zs, q.Iy - Iy],
  };
}

/* ======================= G15 Biegespannung ======================= */
export const G15 = {
  id: 'G15', kapitel: 8, kompetenzen: ['K8.6', 'K8.7'], diffs: [1, 2, 3],
  titel: 'Biegespannung und Bemessung', beschreibung: 'Randspannung und Auslastung, kleinstes IPE, aufnehmbare Last, Kräftepaar.',
  generate(rnd, diff) {
    if (diff === 1) return bereinigt(bHolz(rnd));
    if (diff === 2) return bereinigt(bIPE(rnd));
    return bereinigt(rnd() < 0.5 ? bLast(rnd) : bPaar(rnd));
  },
};

function bHolz(rnd) {
  const b = pick(rnd, [10, 12, 14, 16, 18]), h = pick(rnd, [20, 22, 24, 26, 28]), l = step(rnd, 3, 6, 0.5), q = step(rnd, 1, 5, 0.5);
  const M = (q * l * l) / 8, W = (b * h * h) / 6, s = (M * 100) / W, eta = s / 1.0;
  return {
    titel: 'Holzbalken: Spannungsnachweis', kompetenzen: ['K8.6'],
    text: `Ein Holzbalken $b/h = ${b}/${h}\\,\\text{cm}$ (Einfeldträger, $l = ${t1(l)}\\,\\text{m}$) trägt $q_d = ${t1(q)}\\,\\text{kN/m}$. Berechne das größte Moment, die Randspannung $\\sigma_{x,Ed}$ und die Auslastung bezüglich $\\sigma_{R,d} = 1{,}0\\,\\text{kN/cm}^2$.`,
    koordinaten: KS8,
    skizze: traeger({ L: l, lager: [{ x: 0, art: 'fest', label: 'A' }, { x: l, art: 'los', label: 'B' }], lasten: [{ a: 0, b: l, q0: q, label: `q_d = ${tex(q, 1).replace('{,}', ',')} kN/m` }], titel: 'Holzbalken', faser: true }),
    typ: 'zahl',
    felder: [
      { id: 'M', label: '\\max M', dim: 'moment', einheit: 'kNm', wert: M },
      { id: 's', label: '\\sigma_{x,Ed}', dim: 'spannung', einheit: 'kN/cm²', wert: s, fehler: [{ wert: M / W, typ: 'einheit', text: 'kNm in kNcm umrechnen: $\\cdot 100$.' }] },
      { id: 'eta', label: '\\eta', dim: 'ohne', einheit: '–', wert: eta },
    ],
    tipps: ['$\\max M = q\\,l^2/8$', `$W_y = b\\,h^2/6 = ${t2(W)}\\,\\text{cm}^3$`, '$\\sigma = M/W$ mit $M$ in kNcm'],
    loesung: { schritte: [`$\\max M = ${t1(q)}\\cdot ${t1(l)}^2/8 = ${t2(M)}\\,\\text{kNm}$`, `$W_y = ${b}\\cdot ${h}^2/6 = ${t2(W)}\\,\\text{cm}^3$`, `$\\sigma_{x,Ed} = ${t2(M * 100)}/${t2(W)} = ${t3(s)}\\,\\text{kN/cm}^2$`, `$\\eta = ${t3(eta)}$ ${eta <= 1 ? '≤ 1 ✓' : '> 1 – Nachweis nicht erfüllt'}`], ergebnis: `$\\max M = ${t2(M)}\\,\\text{kNm}$, $\\sigma = ${t3(s)}\\,\\text{kN/cm}^2$, $\\eta = ${t2(eta)}$` },
    skript: { abschnitt: '8.5, 8.6 (Beispiel 2)', seite: '115–117' },
    probe: [s - ((q * l * l) / 8) * 100 * 6 / (b * h * h), querschnitt([{ y: 0, z: 0, b, h }]).Wu - W],
  };
}

function bIPE(rnd) {
  for (;;) {
    const l = step(rnd, 3, 8, 0.5), q = step(rnd, 5, 40, 5), stahl = pick(rnd, [235, 355]);
    const M = (q * l * l) / 8, Werf = (M * 100) / (stahl / 10);
    const p = kleinstes('IPE', 'Wy', Werf);
    if (!p || p.nr < 120) continue;
    const s = (M * 100) / p.Wy, eta = s / (stahl / 10);
    return {
      titel: 'Kleinstes IPE-Profil', kompetenzen: ['K8.6'],
      text: `Ein Einfeldträger ($l = ${t1(l)}\\,\\text{m}$) aus S${stahl} ($\\sigma_{R,d} = ${stahl}\\,\\text{N/mm}^2$) trägt $q_d = ${q}\\,\\text{kN/m}$. Berechne $\\text{erf}\\,W_y$, wähle das kleinste IPE-Profil (Hilfsmittel BT S. 8.161 f.) und gib die Auslastung an. Gib als Profil die Nennhöhe ein (z. B. 240 für IPE 240).`,
      koordinaten: KS8,
      skizze: traeger({ L: l, lager: [{ x: 0, art: 'fest', label: 'A' }, { x: l, art: 'los', label: 'B' }], lasten: [{ a: 0, b: l, q0: q, label: `q_d = ${q} kN/m` }], titel: 'Stahlträger', faser: true }),
      typ: 'zahl',
      felder: [
        { id: 'W', label: '\\text{erf}\\,W_y', dim: 'widerstand', einheit: 'cm³', wert: Werf },
        { id: 'nr', label: '\\text{IPE}', dim: 'ohne', einheit: '–', wert: p.nr, tol: { abs: 0.5 } },
        { id: 'eta', label: '\\eta', dim: 'ohne', einheit: '–', wert: eta },
      ],
      tipps: ['$\\max M = q\\,l^2/8$ in kNcm', `$\\text{erf}\\,W_y = M_{Ed}/\\sigma_{R,d}$ mit $\\sigma_{R,d} = ${t1(stahl / 10)}\\,\\text{kN/cm}^2$`, 'In der Tabelle das erste Profil mit $W_y \\ge \\text{erf}\\,W_y$ suchen.'],
      loesung: { schritte: [`$\\max M = ${q}\\cdot ${t1(l)}^2/8 = ${t2(M)}\\,\\text{kNm}$`, `$\\text{erf}\\,W_y = ${t2(M * 100)}/${t1(stahl / 10)} = ${t2(Werf)}\\,\\text{cm}^3$`, `gewählt IPE ${p.nr} mit $W_y = ${tex(p.Wy, 1)}\\,\\text{cm}^3$ (BT S. ${profilSeite('IPE', p.nr)})`, `$\\sigma = ${t2(s)}\\,\\text{kN/cm}^2$, $\\eta = ${t3(eta)}$`], ergebnis: `IPE ${p.nr}, $\\eta = ${t2(eta)}$` },
      skript: { abschnitt: '8.5, 8.6', seite: '115–118' },
      probe: [p.Wy >= Werf ? 0 : 1, eta <= 1 ? 0 : 1, Object.values(IPE).filter((x) => x.Wy >= Werf && x.h < p.h).length],
    };
  }
}

function bLast(rnd) {
  const nr = pick(rnd, [160, 180, 200, 220, 240, 270, 300]), l = step(rnd, 3, 7, 0.5);
  const p = IPE[nr];
  const MRd = (p.Wy * 14.0) / 100, qd = (8 * MRd) / (l * l);
  return {
    titel: 'Aufnehmbare Last', kompetenzen: ['K8.6'],
    text: `Ein Einfeldträger IPE ${nr} ($W_y = ${tex(p.Wy, 1)}\\,\\text{cm}^3$), $l = ${t1(l)}\\,\\text{m}$, darf höchstens $\\sigma_{R,d} = 140\\,\\text{N/mm}^2$ erreichen. Berechne die Beanspruchbarkeit $M_{R,d}$ und die größte Gleichlast $q_d$.`,
    koordinaten: KS8,
    typ: 'zahl',
    felder: [
      { id: 'MRd', label: 'M_{R,d}', dim: 'moment', einheit: 'kNm', wert: MRd },
      { id: 'q', label: 'q_d', dim: 'streckenlast', einheit: 'kN/m', wert: qd, fehler: [{ wert: (8 * MRd) / l, typ: 'typisch', text: 'Die Stützweite geht quadratisch ein: $q = 8 M/l^2$.' }] },
    ],
    tipps: [R0`$M_{R,d} = W_y\cdot\sigma_{R,d}$`, R0`$140\,\text{N/mm}^2 = 14{,}0\,\text{kN/cm}^2$`, R0`$q_d = 8\,M_{R,d}/l^2$`],
    loesung: { schritte: [`$M_{R,d} = ${tex(p.Wy, 1)}\\cdot 14{,}0 = ${t2(MRd * 100)}\\,\\text{kNcm} = ${t2(MRd)}\\,\\text{kNm}$`, `$q_d = 8\\cdot ${t2(MRd)}/${t1(l)}^2 = ${t2(qd)}\\,\\text{kN/m}$`, 'Vorsicht beim Runden: Das Skript erhält in Beispiel 3 durch einen Rechenfehler 32,2 statt 33,3 kN/m (S. 118).'], ergebnis: `$M_{R,d} = ${t2(MRd)}\\,\\text{kNm}$, $q_d = ${t2(qd)}\\,\\text{kN/m}$` },
    skript: { abschnitt: '8.6 (Beispiel 3)', seite: '118' },
    probe: [(qd * l * l) / 8 - MRd],
  };
}

function bPaar(rnd) {
  const b = step(rnd, 8, 20, 2), h = step(rnd, 16, 36, 2), sR = step(rnd, 4, 12, 1); // N/mm²
  const Z = 0.5 * (sR / 10) * b * (h / 2); // kN
  const e = (2 / 3) * (h / 2); // cm
  const M = (Z * 2 * e) / 100; // kNm
  const W = (b * h * h) / 6;
  return {
    titel: 'Kräftepaar aus der Spannungsverteilung', kompetenzen: ['K8.7'],
    text: `Ein Rechteckquerschnitt $b/h = ${b}/${h}\\,\\text{cm}$ hat infolge Biegung die Randspannungen $\\pm${sR}\\,\\text{N/mm}^2$. Berechne die resultierende Zugkraft $Z$, den inneren Hebelarm $2e$ und das zugehörige Moment $M$.`,
    koordinaten: KS8,
    skizze: querschnittSkizze([{ y: 0, z: 0, b, h }], { titel: 'Spannungsverteilung', spannung: { o: -sR, u: sR, einheit: 'N/mm²' } }),
    typ: 'zahl',
    felder: [
      { id: 'Z', label: 'Z', dim: 'kraft', einheit: 'kN', wert: Z, fehler: [{ wert: 2 * Z, typ: 'typisch', text: 'Die Spannung ist dreieckförmig verteilt: $Z = \\tfrac12\\,\\sigma_R\\,b\\,h/2$.' }] },
      { id: 'he', label: '2e', dim: 'laenge', einheit: 'cm', wert: 2 * e, fehler: [{ wert: h / 2, typ: 'typisch', text: 'Z und D greifen in den Schwerpunkten der Spannungsdreiecke an: $e = \\tfrac23\\cdot h/2$.' }] },
      { id: 'M', label: 'M', dim: 'moment', einheit: 'kNm', wert: M },
    ],
    tipps: ['Zugzone: Dreieck mit Höhe $h/2$ und Grundseite $\\sigma_R$.', R0`$Z = D = \tfrac12\,\sigma_R\,b\,\tfrac h2$`, R0`Hebelarm $2e = \tfrac23\,h$; $M = Z\cdot 2e$`],
    loesung: { schritte: [`$Z = \\tfrac12\\cdot ${t1(sR / 10)}\\,\\text{kN/cm}^2\\cdot ${b}\\cdot ${h / 2} = ${t2(Z)}\\,\\text{kN} = D$`, `$e = \\tfrac23\\cdot ${h / 2} = ${t2(e)}\\,\\text{cm}$, $2e = ${t2(2 * e)}\\,\\text{cm}$`, `$M = ${t2(Z)}\\cdot ${t2(2 * e)} = ${t2(M * 100)}\\,\\text{kNcm} = ${t3(M)}\\,\\text{kNm}$`, `Kontrolle: $W = ${t2(W)}\\,\\text{cm}^3$, $M/W = ${t3((M * 100) / W)}\\,\\text{kN/cm}^2$ ✓`], ergebnis: `$Z = D = ${t2(Z)}\\,\\text{kN}$, $2e = ${t2(2 * e)}\\,\\text{cm}$, $M = ${t3(M)}\\,\\text{kNm}$` },
    skript: { abschnitt: '8.6 (Beispiel 4)', seite: '119' },
    probe: [(M * 100) / W - sR / 10],
  };
}

/* ======================= G16 N + M und Doppelbiegung ======================= */
export const G16 = {
  id: 'G16', kapitel: 8, kompetenzen: ['K8.9', 'K8.10'], diffs: [1, 2, 3],
  titel: 'Normalkraft und Biegung', beschreibung: 'Randspannungen aus N und M, Spannungsnulllinie, Doppelbiegung.',
  generate(rnd, diff) {
    if (diff === 1) return bereinigt(nm(rnd, false));
    if (diff === 2) return bereinigt(nm(rnd, true));
    return bereinigt(doppel(rnd));
  },
};

function nm(rnd, mitNull) {
  for (;;) {
    const b = step(rnd, 12, 30, 2), h = step(rnd, 20, 40, 2), N = -step(rnd, 20, 300, 10), M = step(rnd, 5, 40, 1);
    const A = b * h, W = (b * h * h) / 6, I = (b * h ** 3) / 12;
    const sN = N / A, sM = (M * 100) / W;
    const so = sN - sM, su = sN + sM;
    if (mitNull && Math.abs(sN) >= sM) continue;
    const z0 = (-sN * I) / (M * 100); // cm unter der Schwerachse (negativ: oberhalb)
    const felder = [
      { id: 'so', label: '\\sigma_o', dim: 'spannung', einheit: 'kN/cm²', wert: so, fehler: [{ wert: sN + sM, typ: 'vorzeichen', text: 'Oben (z < 0) wirkt das positive Moment als Druck: $\\sigma_o = N/A - M/W$.' }] },
      { id: 'su', label: '\\sigma_u', dim: 'spannung', einheit: 'kN/cm²', wert: su },
    ];
    if (mitNull) felder.push({ id: 'z0', label: 'z_0', dim: 'laenge', einheit: 'cm', wert: z0 });
    return {
      titel: mitNull ? 'Spannungsnulllinie' : 'Normalkraft und Biegemoment', kompetenzen: ['K8.9'],
      text: `Ein Rechteckquerschnitt $b/h = ${b}/${h}\\,\\text{cm}$ wird durch $N = ${N}\\,\\text{kN}$ und $M_y = ${M}\\,\\text{kNm}$ (Zug unten) beansprucht. Berechne die Randspannungen $\\sigma_o$ und $\\sigma_u$${mitNull ? ' sowie die Lage $z_0$ der Spannungsnulllinie (von der Schwerachse, positiv nach unten)' : ''}.`,
      koordinaten: KS8,
      skizze: querschnittSkizze([{ y: 0, z: 0, b, h }], { titel: 'Spannungsverlauf', spannung: { o: so, u: su } }),
      typ: 'zahl',
      felder,
      tipps: [R0`$\sigma_{o/u} = N/A \mp M/W_y$`, R0`$A = b\,h$, $W_y = b\,h^2/6$, $M$ in kNcm`, R0`Nulllinie: $N/A + M/I_y\cdot z_0 = 0$`],
      loesung: {
        schritte: [`$A = ${A}\\,\\text{cm}^2$, $W_y = ${t2(W)}\\,\\text{cm}^3$`, `$\\sigma_N = ${N}/${A} = ${t3(sN)}$, $\\sigma_M = ${M * 100}/${t2(W)} = ${t3(sM)}\\,\\text{kN/cm}^2$`, `$\\sigma_o = ${t3(so)}$, $\\sigma_u = ${t3(su)}\\,\\text{kN/cm}^2$`, ...(mitNull ? [`$z_0 = -\\sigma_N\\,I_y/M = ${t2(z0)}\\,\\text{cm}$ (unterhalb der Schwerachse)`] : [])],
        ergebnis: `$\\sigma_o = ${t3(so)}$, $\\sigma_u = ${t3(su)}\\,\\text{kN/cm}^2$${mitNull ? `, $z_0 = ${t2(z0)}\\,\\text{cm}$` : ''}`,
      },
      skript: { abschnitt: '8.8', seite: '132–134' },
      probe: [so - (N / A + ((M * 100) / I) * (-h / 2)), su - (N / A + ((M * 100) / I) * (h / 2)), N / A + ((M * 100) / I) * z0],
    };
  }
}

function doppel(rnd) {
  const b = step(rnd, 12, 24, 2), h = step(rnd, 20, 36, 2), l = step(rnd, 1.5, 4, 0.5), Fz = step(rnd, 2, 12, 1), Fy = step(rnd, 1, 6, 1);
  const My = -Fz * l, Mz = -Fy * l;
  const Iy = (b * h ** 3) / 12, Iz = (h * b ** 3) / 12;
  const smax = (Math.abs(My) * 100 * (h / 2)) / Iy + (Math.abs(Mz) * 100 * (b / 2)) / Iz;
  const beta = (Math.atan((Mz * Iy) / (My * Iz)) * 180) / Math.PI;
  const sig = (y, z) => ((My * 100) / Iy) * z - ((Mz * 100) / Iz) * y;
  return {
    titel: 'Doppelbiegung am Kragarm', kompetenzen: ['K8.10'],
    text: `Ein Kragarm ($l = ${t1(l)}\\,\\text{m}$, Rechteck $b/h = ${b}/${h}\\,\\text{cm}$, $b$ in y-Richtung) trägt am freien Ende $F_z = ${Fz}\\,\\text{kN}$ und $F_y = ${Fy}\\,\\text{kN}$. Berechne an der Einspannung den Betrag der größten Eckspannung und den Winkel $\\beta$ der Spannungsnulllinie ($\\tan\\beta = M_z I_y/(M_y I_z)$).`,
    koordinaten: KS8 + ' $\\sigma = M_y/I_y\\cdot z - M_z/I_z\\cdot y$.',
    skizze: doppelbiegungSkizze(b, h, sig, { titel: 'Querschnitt an der Einspannung' }),
    typ: 'zahl',
    felder: [
      { id: 's', label: '|\\sigma_{max}|', dim: 'spannung', einheit: 'kN/cm²', wert: smax, fehler: [{ wert: (Math.abs(My) * 100 * (h / 2)) / Iy, typ: 'typisch', text: 'Der Anteil aus $M_z$ fehlt – in der Ecke addieren sich beide.' }] },
      { id: 'beta', label: '\\beta', dim: 'winkel', einheit: '°', wert: beta },
    ],
    tipps: [R0`$M_y = -F_z\,l$, $M_z = -F_y\,l$ an der Einspannung`, R0`$|\sigma_{max}| = |M_y|/I_y\cdot h/2 + |M_z|/I_z\cdot b/2$`, R0`$I_y = b h^3/12$, $I_z = h b^3/12$`],
    loesung: {
      schritte: [`$M_y = ${t2(My)}\\,\\text{kNm}$, $M_z = ${t2(Mz)}\\,\\text{kNm}$`, `$I_y = ${t2(Iy)}$, $I_z = ${t2(Iz)}\\,\\text{cm}^4$`, `$|\\sigma_{max}| = ${t3((Math.abs(My) * 100 * h) / 2 / Iy)} + ${t3((Math.abs(Mz) * 100 * b) / 2 / Iz)} = ${t3(smax)}\\,\\text{kN/cm}^2$`, `$\\tan\\beta = ${t3((Mz * Iy) / (My * Iz))}$ → $\\beta = ${t1(beta)}°$`],
      ergebnis: `$|\\sigma_{max}| = ${t3(smax)}\\,\\text{kN/cm}^2$, $\\beta = ${t1(beta)}°$`,
    },
    skript: { abschnitt: '8.9 (Beispiel S. 139)', seite: '135–139' },
    probe: [Math.max(...[[-b / 2, -h / 2], [b / 2, -h / 2], [b / 2, h / 2], [-b / 2, h / 2]].map(([y, z]) => Math.abs(sig(y, z)))) - smax],
  };
}

/* ======================= G17 Kern und klaffende Fuge ======================= */
export const G17 = {
  id: 'G17', kapitel: 8, kompetenzen: ['K8.11'], diffs: [1, 2, 3],
  titel: 'Bodenpressung ohne Zugspannungen', beschreibung: 'Kern d/6, Randspannungen, klaffende Fuge (Tab. 8-3).',
  generate(rnd, diff) {
    const b = step(rnd, 1, 3, 0.5), d = step(rnd, 1.5, 4, 0.5), R = step(rnd, 100, 800, 50);
    let e;
    if (diff === 1) e = step(rnd, 0.05, d / 6 - 0.05, 0.05);
    else if (diff === 2) e = step(rnd, d / 6 + 0.05, d / 3, 0.05);
    else e = step(rnd, 0.05, d / 3, 0.05);
    e = Math.round(e * 100) / 100;
    const M = R * e;
    const p = bodenpressung(R, e, b, d);
    const imKern = p.fall !== 'fuge';
    const felder = imKern ? [
      { id: 's1', label: '\\sigma_1', dim: 'flaechenlast', einheit: 'kN/m²', wert: p.s1, tol: { abs: 0.5 } },
      { id: 's2', label: '\\sigma_2', dim: 'flaechenlast', einheit: 'kN/m²', wert: p.s2 },
    ] : [
      { id: 'c', label: 'c', dim: 'laenge', einheit: 'm', wert: p.c },
      { id: 's2', label: '\\sigma_2', dim: 'flaechenlast', einheit: 'kN/m²', wert: p.s2, fehler: [{ wert: (R / (b * d)) * (1 + (6 * e) / d), typ: 'typisch', text: 'Die Resultierende liegt außerhalb des Kerns ($e > d/6$): Die Fuge klafft, die Formel mit $1 \\pm 6e/d$ gilt nicht mehr.' }] },
    ];
    return bereinigt({
      titel: diff === 3 ? 'Fundament: Kern oder klaffende Fuge?' : imKern ? 'Resultierende im Kern' : 'Klaffende Fuge', kompetenzen: ['K8.11'],
      text: `Ein Fundament ($b = ${t1(b)}\\,\\text{m}$ quer, $d = ${t1(d)}\\,\\text{m}$ in Lastebene) erhält ${diff === 3 ? `$N = ${R}\\,\\text{kN}$ und $M = ${t2(M)}\\,\\text{kNm}$` : `eine Resultierende $R = ${R}\\,\\text{kN}$ mit der Exzentrizität $e = ${t2(e)}\\,\\text{m}$`}. Der Boden nimmt keine Zugspannungen auf. Berechne ${imKern ? 'die Randspannungen $\\sigma_1$ und $\\sigma_2$' : 'den Abstand $c$ der Resultierenden vom gedrückten Rand und die größte Pressung $\\sigma_2$'}${diff === 3 ? ' (zuerst entscheiden, welcher Fall vorliegt)' : ''}.`,
      koordinaten: 'Pressungen als Beträge (Druck); $e$ von der Mitte zur stärker gedrückten Seite.',
      skizze: fugeSkizze(d, e, p.s1, p.s2, p.druckzone, { titel: imKern ? 'Bodenpressung' : 'Bodenpressung mit klaffender Fuge' }),
      typ: 'zahl',
      felder,
      tipps: [`Kernweite beim Rechteck: $d/6 = ${t3(d / 6)}\\,\\text{m}$${diff === 3 ? `; $e = M/N = ${t3(e)}\\,\\text{m}$` : ''}`, R0`Im Kern: $\sigma_{1,2} = R/(bd)\,(1 \mp 6e/d)$`, R0`Außerhalb: $c = d/2 - e$, $\sigma_2 = 2R/(3\,c\,b)$`],
      loesung: {
        schritte: [...(diff === 3 ? [`$e = M/N = ${t2(M)}/${R} = ${t3(e)}\\,\\text{m}$`] : []), `$d/6 = ${t3(d / 6)}\\,\\text{m}$ → ${imKern ? 'R liegt im Kern' : 'R liegt außerhalb des Kerns (klaffende Fuge)'}`,
          ...(imKern ? [`$\\sigma_{1,2} = ${R}/(${t1(b)}\\cdot ${t1(d)})\\cdot(1 \\mp 6\\cdot ${t2(e)}/${t1(d)})$ → $\\sigma_1 = ${t1(p.s1)}$, $\\sigma_2 = ${t1(p.s2)}\\,\\text{kN/m}^2$`]
            : [`$c = ${t2(d / 2)} - ${t2(e)} = ${t3(p.c)}\\,\\text{m}$; Druckzone $3c = ${t3(3 * p.c)}\\,\\text{m}$`, `$\\sigma_2 = 2\\cdot ${R}/(3\\cdot ${t3(p.c)}\\cdot ${t1(b)}) = ${t1(p.s2)}\\,\\text{kN/m}^2$`])],
        ergebnis: imKern ? `$\\sigma_1 = ${t1(p.s1)}$, $\\sigma_2 = ${t1(p.s2)}\\,\\text{kN/m}^2$` : `$c = ${t3(p.c)}\\,\\text{m}$, $\\sigma_2 = ${t1(p.s2)}\\,\\text{kN/m}^2$`,
      },
      skript: { abschnitt: '8.9.5, Tab. 8-3', seite: '140–141' },
      probe: imKern ? [((p.s1 + p.s2) / 2) * b * d - R, ((p.s2 - p.s1) / 2) * (b * d * d) / 6 - R * e] : [0.5 * p.s2 * 3 * p.c * b - R],
    });
  },
};

/* ======================= G18 Durchbiegung ======================= */
export const G18 = {
  id: 'G18', kapitel: 8, kompetenzen: ['K8.12', 'K8.13'], diffs: [1, 2, 3],
  titel: 'Durchbiegung', beschreibung: 'Biegelinie von Standardfällen, Superposition am Kragarm, Bemessung auf l/300.',
  generate(rnd, diff) {
    if (diff === 1) return bereinigt(wEinfeld(rnd));
    if (diff === 2) return bereinigt(wKrag(rnd));
    return bereinigt(wBemessung(rnd));
  },
};

function wEinfeld(rnd) {
  const l = step(rnd, 3, 8, 0.5), EI = step(rnd, 5000, 40000, 1000), mitF = rnd() < 0.5;
  const P = mitF ? step(rnd, 5, 50, 5) : step(rnd, 2, 15, 1);
  const w = mitF ? (P * l ** 3) / (48 * EI) : (5 * P * l ** 4) / (384 * EI);
  const f = mitF ? biegelinie.einfeldF(P, l, l / 2, EI) : biegelinie.einfeldQ(P, l, EI);
  return {
    titel: mitF ? 'Durchbiegung unter mittiger Einzellast' : 'Durchbiegung unter Gleichlast', kompetenzen: ['K8.13', 'K8.12'],
    text: `Einfeldträger $l = ${t1(l)}\\,\\text{m}$, Biegesteifigkeit $EI = ${EI}\\,\\text{kNm}^2$, ${mitF ? `Einzellast $F = ${P}\\,\\text{kN}$ in Feldmitte` : `Gleichlast $q = ${P}\\,\\text{kN/m}$`}. Berechne die größte Durchbiegung $w_{max}$ in cm und vergleiche mit $l/300$.`,
    koordinaten: KS8 + ' Durchbiegung $w$ positiv nach unten.',
    skizze: biegelinieSkizze({ L: l, lager: [{ x: 0, art: 'fest', label: 'A' }, { x: l, art: 'los', label: 'B' }], ...(mitF ? { kraefte: [{ x: l / 2, label: `F = ${P} kN` }] } : { lasten: [{ a: 0, b: l, q0: P, label: `q = ${P} kN/m` }] }), titel: 'Einfeldträger' }, f, { label: 'w(x)' }),
    typ: 'zahl',
    felder: [
      { id: 'w', label: 'w_{max}', dim: 'laenge', einheit: 'cm', wert: w * 100, fehler: [{ wert: w, typ: 'einheit', text: 'Das Ergebnis der Formel ist in m – in cm umrechnen.' }] },
      { id: 'grenz', label: 'l/300', dim: 'laenge', einheit: 'cm', wert: (l * 100) / 300 },
    ],
    tipps: [mitF ? R0`$w_{max} = F\,l^3/(48\,EI)$` : R0`$w_{max} = 5\,q\,l^4/(384\,EI)$`, 'Einheiten: kN, m, kNm² → Ergebnis in m', 'Grenzwert $l/300$ in cm'],
    loesung: { schritte: [mitF ? `$w_{max} = ${P}\\cdot ${t1(l)}^3/(48\\cdot ${EI}) = ${t3(w * 100)}\\,\\text{cm}$` : `$w_{max} = 5\\cdot ${P}\\cdot ${t1(l)}^4/(384\\cdot ${EI}) = ${t3(w * 100)}\\,\\text{cm}$`, `$l/300 = ${t3((l * 100) / 300)}\\,\\text{cm}$ → ${w * 100 <= (l * 100) / 300 ? 'eingehalten ✓' : 'überschritten'}`], ergebnis: `$w_{max} = ${t3(w * 100)}\\,\\text{cm}$` },
    skript: { abschnitt: '8.10, 8.10.5', seite: '142–152' },
    probe: [f(l / 2) - w],
  };
}

function wKrag(rnd) {
  const l = step(rnd, 1.5, 4, 0.5), EI = step(rnd, 5000, 40000, 1000), q = step(rnd, 1, 10, 1), F = step(rnd, 2, 20, 2);
  const wq = (q * l ** 4) / (8 * EI), wF = (F * l ** 3) / (3 * EI), w = wq + wF;
  const fq = biegelinie.kragQ(q, l, EI), fF = biegelinie.kragF(F, l, EI);
  return {
    titel: 'Kragarm: Superposition', kompetenzen: ['K8.13'],
    text: `Kragarm $l = ${t1(l)}\\,\\text{m}$, $EI = ${EI}\\,\\text{kNm}^2$, links eingespannt. Er trägt $q = ${q}\\,\\text{kN/m}$ und am freien Ende $F = ${F}\\,\\text{kN}$. Berechne die Durchbiegungen am freien Ende aus beiden Lastfällen und ihre Summe (in cm).`,
    koordinaten: KS8 + ' Durchbiegung $w$ positiv nach unten.',
    skizze: biegelinieSkizze({ L: l, lager: [{ x: 0, art: 'ein', label: 'A' }], lasten: [{ a: 0, b: l, q0: q, label: `q = ${q} kN/m` }], kraefte: [{ x: l, label: `F = ${F} kN`, len: 70 }], titel: 'Kragarm', hoehe: 250 }, (x) => fq(x) + fF(x), { label: 'w(x)', labelAn: 30 }),
    typ: 'zahl',
    felder: [
      { id: 'wq', label: 'w_q', dim: 'laenge', einheit: 'cm', wert: wq * 100, fehler: [{ wert: (5 * q * l ** 4) / (384 * EI) * 100, typ: 'typisch', text: '$5ql^4/(384EI)$ gilt für den Einfeldträger. Kragarm: $q\\,l^4/(8EI)$.' }] },
      { id: 'wF', label: 'w_F', dim: 'laenge', einheit: 'cm', wert: wF * 100, fehler: [{ wert: (F * l ** 3) / (48 * EI) * 100, typ: 'typisch', text: '$Fl^3/(48EI)$ gilt für den Einfeldträger. Kragarm: $F\\,l^3/(3EI)$.' }] },
      { id: 'w', label: 'w', dim: 'laenge', einheit: 'cm', wert: w * 100 },
    ],
    tipps: [R0`Kragarm, Gleichlast: $w = q\,l^4/(8EI)$`, R0`Kragarm, Endlast: $w = F\,l^3/(3EI)$`, 'Theorie I. Ordnung: Durchbiegungen addieren (Superposition).'],
    loesung: { schritte: [`$w_q = ${q}\\cdot ${t1(l)}^4/(8\\cdot ${EI}) = ${t3(wq * 100)}\\,\\text{cm}$`, `$w_F = ${F}\\cdot ${t1(l)}^3/(3\\cdot ${EI}) = ${t3(wF * 100)}\\,\\text{cm}$`, `$w = ${t3(w * 100)}\\,\\text{cm}$`], ergebnis: `$w = ${t3(w * 100)}\\,\\text{cm}$` },
    skript: { abschnitt: '8.10.4.2', seite: '148' },
    probe: [fq(l) - wq, fF(l) - wF],
  };
}

function wBemessung(rnd) {
  for (;;) {
    const l = step(rnd, 3, 8, 0.5), q = step(rnd, 3, 25, 1);
    const Ierf = (5 * q * l ** 3 * 300) / (384 * 2.1); // cm⁴ (EI = 2,1·I kNm² mit I in cm⁴)
    const p = kleinstes('IPE', 'Iy', Ierf);
    if (!p || p.nr < 120) continue;
    const w = ((5 * q * l ** 4) / (384 * 2.1 * p.Iy)) * 100;
    return {
      titel: 'Bemessung auf l/300', kompetenzen: ['K8.13'],
      text: `Ein Einfeldträger aus Stahl ($E = 210\\,000\\,\\text{N/mm}^2$), $l = ${t1(l)}\\,\\text{m}$, trägt $q = ${q}\\,\\text{kN/m}$ (Gebrauchslast). Die Durchbiegung darf $l/300$ nicht überschreiten. Berechne $\\text{erf}\\,I_y$, wähle das kleinste IPE-Profil (Nennhöhe eingeben) und berechne $w_{max}$.`,
      koordinaten: KS8 + ' Durchbiegung positiv nach unten.',
      typ: 'zahl',
      felder: [
        { id: 'I', label: '\\text{erf}\\,I_y', dim: 'traegheit', einheit: 'cm⁴', wert: Ierf },
        { id: 'nr', label: '\\text{IPE}', dim: 'ohne', einheit: '–', wert: p.nr, tol: { abs: 0.5 } },
        { id: 'w', label: 'w_{max}', dim: 'laenge', einheit: 'cm', wert: w },
      ],
      tipps: [R0`$5\,q\,l^4/(384\,EI) \le l/300$ nach $I$ auflösen`, R0`$E = 210\,000\,\text{N/mm}^2 = 2{,}1\cdot 10^8\,\text{kN/m}^2$; $EI = 2{,}1\cdot I\,[\text{cm}^4]$ in kNm²`, 'Kleinstes Profil mit $I_y \\ge \\text{erf}\\,I_y$ (BT S. 8.161 f.); gleiches Ergebnis liefert das Tabellenverfahren BT S. 4.25.'],
      loesung: { schritte: [`$\\text{erf}\\,I_y = \\dfrac{5\\cdot ${q}\\cdot ${t1(l)}^3\\cdot 300}{384\\cdot 2{,}1} = ${t2(Ierf)}\\,\\text{cm}^4$`, `gewählt IPE ${p.nr} mit $I_y = ${p.Iy}\\,\\text{cm}^4$`, `$w_{max} = 5\\cdot ${q}\\cdot ${t1(l)}^4/(384\\cdot 2{,}1\\cdot ${p.Iy}) = ${t3(w)}\\,\\text{cm} \\le ${t3((l * 100) / 300)}\\,\\text{cm}$ ✓`], ergebnis: `IPE ${p.nr}, $w_{max} = ${t3(w)}\\,\\text{cm}$` },
      skript: { abschnitt: '8.10.5', seite: '150–152' },
      probe: [w <= (l * 100) / 300 + 1e-9 ? 0 : 1, biegelinie.einfeldQ(q, l, 2.1 * p.Iy)(l / 2) * 100 - w],
    };
  }
}

function R0(s, ...v) { return String.raw(s, ...v); }
