/**
 * Generatoren für Kapitel 1 und 2 (Kräfte, zentrale Kräftesysteme).
 * Koordinaten wie im Skript: x nach rechts, z nach unten (positiv).
 * Jeder Generator liefert eine Probe (Residuen ≈ 0), die beim Erzeugen geprüft wird.
 */
import { pick, step, sind, cosd, atand, atan2d } from './rng.js';
import { tex, fmt } from '../ui/format.js';

const KS_NOTE = 'Koordinatensystem wie im Skript: **x nach rechts positiv, z nach unten positiv**. Eine Kraft nach oben hat also eine **negative** z-Komponente.';
const QUAD = {
  ro: { name: 'nach rechts oben', th: (b) => -b, arc: (b) => [-b, 0] },
  ru: { name: 'nach rechts unten', th: (b) => b, arc: (b) => [0, b] },
  lo: { name: 'nach links oben', th: (b) => 180 + b, arc: (b) => [180, 180 + b] },
  lu: { name: 'nach links unten', th: (b) => 180 - b, arc: (b) => [180 - b, 180] },
};
const ANGLES = [15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75];
const t1 = (x) => tex(x, 2);
const angDist = (a, b) => { const d = Math.abs((((a - b) % 360) + 540) % 360 - 180); return d; };

/** Skizze eines zentralen Kräftesystems */
function centralSketch(forces, { center = [230, 165], title, extra = [] } = {}) {
  const Fmax = Math.max(...forces.map((f) => f.F));
  const el = [
    { t: 'ks', bei: [36, 36] },
    { t: 'linie', von: [center[0] - 140, center[1]], nach: [center[0] + 140, center[1]], stil: 'hilf' },
  ];
  forces.forEach((f, i) => {
    const L = 60 + 55 * (f.F / Fmax);
    el.push({ t: 'kraft', an: center, winkel: f.th, laenge: L, modus: 'weg', art: f.art || 'last', label: f.label, lan: 'spitze', gestrichelt: f.gestrichelt });
    if (f.beta !== undefined && f.q) {
      const [a, b] = QUAD[f.q].arc(f.beta);
      el.push({ t: 'winkel', bei: center, von: a, bis: b, r: 30 + 13 * i, text: `${fmt(f.beta, 1)}°` });
    }
  });
  el.push({ t: 'punkt', bei: center, label: 'A', lpos: [-12, 14] }, ...extra);
  return { breite: 460, hoehe: 330, titel: title, elemente: el };
}

/* ------------------------------------------------------------------ */
/** G1 – Kraft in Komponenten zerlegen / aus Komponenten zusammensetzen (K1.6) */
export const G1 = {
  id: 'G1', kapitel: 1, kompetenzen: ['K1.6'], diffs: [1, 2, 3],
  titel: 'Kraft und Komponenten',
  beschreibung: 'Zerlegung einer Kraft in x- und z-Komponente bzw. Betrag und Richtung aus den Komponenten.',
  generate(rnd, diff) {
    const F = pick(rnd, [10, 12, 15, 20, 25, 30, 40, 45, 50, 60, 75, 80]);
    if (diff === 1) {
      // Winkel α von der z-Achse wie Abb. 1-16; Kraft nach rechts unten
      const a = pick(rnd, ANGLES);
      const Fx = F * sind(a), Fz = F * cosd(a);
      const th = 90 - a;
      return {
        titel: 'Kraft in Komponenten zerlegen',
        text: `Die Kraft $F = ${F}\\,\\text{kN}$ wirkt unter dem Winkel $\\alpha = ${a}°$ **zur z-Achse** (siehe Skizze). Berechne die Komponenten $F_x$ und $F_z$.`,
        koordinaten: KS_NOTE + ' Der Winkel α wird – wie in Abb. 1-16 – von der z-Achse aus gemessen.',
        skizze: {
          breite: 380, hoehe: 300, titel: 'Kraft unter α zur z-Achse',
          elemente: [
            { t: 'ks', bei: [36, 36] },
            { t: 'linie', von: [170, 70], nach: [170, 285], stil: 'hilf' },
            { t: 'kraft', an: [170, 90], winkel: th, laenge: 175, modus: 'weg', label: `F = ${F} kN`, lan: 'spitze' },
            { t: 'winkel', bei: [170, 90], von: th, bis: 90, r: 70, text: `α = ${a}°` },
            { t: 'punkt', bei: [170, 90] },
          ],
        },
        typ: 'zahl',
        felder: [
          { id: 'Fx', label: 'F_x', dim: 'kraft', einheit: 'kN', wert: Fx, fehler: [{ wert: F * cosd(a), typ: 'sincos', text: 'Sinus und Kosinus vertauscht? α liegt an der z-Achse an – dann gilt $F_x = F\\cdot\\sin\\alpha$.' }] },
          { id: 'Fz', label: 'F_z', dim: 'kraft', einheit: 'kN', wert: Fz, fehler: [{ wert: F * sind(a), typ: 'sincos', text: 'Sinus und Kosinus vertauscht? Die Ankathete von α ist die z-Komponente: $F_z = F\\cdot\\cos\\alpha$.' }] },
        ],
        tipps: [
          'Zeichne das rechtwinklige Kräftedreieck: F ist die Hypotenuse, F_x und F_z sind die Katheten.',
          'Der Winkel α liegt an der z-Achse an: $F_z$ ist die Ankathete, $F_x$ die Gegenkathete. Also $F_x = F\\sin\\alpha$, $F_z = F\\cos\\alpha$.',
          `$F_x = ${F}\\cdot\\sin ${a}° \\approx ${t1(Fx)}\\,\\text{kN}$`,
        ],
        loesung: {
          schritte: [
            'Kraft zeigt nach rechts unten → beide Komponenten sind positiv.',
            `$F_x = F\\cdot\\sin\\alpha = ${F}\\cdot\\sin ${a}° = ${t1(Fx)}\\,\\text{kN}$`,
            `$F_z = F\\cdot\\cos\\alpha = ${F}\\cdot\\cos ${a}° = ${t1(Fz)}\\,\\text{kN}$`,
            `Probe: $\\sqrt{F_x^2+F_z^2} = \\sqrt{${t1(Fx)}^2+${t1(Fz)}^2} = ${t1(Math.hypot(Fx, Fz))}\\,\\text{kN} = F$ ✓`,
          ],
        },
        skript: { abschnitt: '1.4.5', seite: '17' },
        probe: [Math.hypot(Fx, Fz) - F, atand(Fx / Fz) - a],
      };
    }
    if (diff === 2) {
      const b = pick(rnd, ANGLES);
      const q = pick(rnd, ['ro', 'lo', 'lu', 'ru', 'ro', 'lo']);
      const th = QUAD[q].th(b);
      const Fx = F * cosd(th), Fz = F * sind(th);
      const [a0, a1] = QUAD[q].arc(b);
      return {
        titel: 'Komponenten mit Vorzeichen',
        text: `Die Kraft $F = ${F}\\,\\text{kN}$ zeigt **${QUAD[q].name}** und ist um $\\beta = ${b}°$ gegen die **Horizontale** geneigt. Berechne $F_x$ und $F_z$ **mit Vorzeichen**.`,
        koordinaten: KS_NOTE,
        skizze: {
          breite: 420, hoehe: 300, titel: 'Kraft unter β zur Horizontalen',
          elemente: [
            { t: 'ks', bei: [36, 36] },
            { t: 'linie', von: [80, 160], nach: [340, 160], stil: 'hilf' },
            { t: 'kraft', an: [210, 160], winkel: th, laenge: 120, modus: 'weg', label: `F = ${F} kN`, lan: 'spitze' },
            { t: 'winkel', bei: [210, 160], von: a0, bis: a1, r: 62, text: `β = ${b}°` },
            { t: 'punkt', bei: [210, 160] },
          ],
        },
        typ: 'zahl',
        felder: [
          { id: 'Fx', label: 'F_x', dim: 'kraft', einheit: 'kN', wert: Fx, fehler: [{ wert: Math.sign(Fx) * F * sind(b), typ: 'sincos', text: 'Sinus/Kosinus vertauscht: β liegt an der **Horizontalen** an, also ist $|F_x| = F\\cos\\beta$.' }, { wert: -Math.sign(Fx) * F * sind(b), typ: 'sincos', text: 'Sinus/Kosinus vertauscht und Vorzeichen prüfen: $|F_x| = F\\cos\\beta$.' }] },
          { id: 'Fz', label: 'F_z', dim: 'kraft', einheit: 'kN', wert: Fz, fehler: [{ wert: Math.sign(Fz) * F * cosd(b), typ: 'sincos', text: 'Sinus/Kosinus vertauscht: die z-Komponente ist die Gegenkathete von β, also $|F_z| = F\\sin\\beta$.' }, { wert: -Math.sign(Fz) * F * cosd(b), typ: 'sincos', text: 'Sinus/Kosinus vertauscht und Vorzeichen prüfen: $|F_z| = F\\sin\\beta$.' }] },
        ],
        tipps: [
          'Bestimme zuerst die Beträge über das Kräftedreieck, danach die Vorzeichen aus der Pfeilrichtung.',
          'β liegt an der Horizontalen an: $|F_x| = F\\cos\\beta$, $|F_z| = F\\sin\\beta$. Nach rechts: $F_x>0$; nach **oben**: $F_z<0$.',
          `$|F_x| = ${t1(Math.abs(Fx))}\\,\\text{kN}$, $|F_z| = ${t1(Math.abs(Fz))}\\,\\text{kN}$ – jetzt noch die Vorzeichen.`,
        ],
        loesung: {
          schritte: [
            `Beträge: $|F_x| = F\\cos\\beta = ${F}\\cdot\\cos ${b}° = ${t1(Math.abs(Fx))}\\,\\text{kN}$, $|F_z| = F\\sin\\beta = ${t1(Math.abs(Fz))}\\,\\text{kN}$`,
            `Vorzeichen: Die Kraft zeigt ${QUAD[q].name} → $F_x ${Fx > 0 ? '> 0' : '< 0'}$ (${Fx > 0 ? 'rechts' : 'links'}), $F_z ${Fz > 0 ? '> 0' : '< 0'}$ (${Fz > 0 ? 'unten' : 'oben'}).`,
            `Ergebnis: $F_x = ${t1(Fx)}\\,\\text{kN}$, $F_z = ${t1(Fz)}\\,\\text{kN}$`,
          ],
        },
        skript: { abschnitt: '1.4.5 / 2.2', seite: '17, 25' },
        probe: [Math.hypot(Fx, Fz) - F],
      };
    }
    // diff 3: aus Komponenten Betrag und Winkel
    const Fx0 = pick(rnd, [-40, -30, -24, -20, -15, -12, -9, -6, 6, 8, 9, 12, 15, 18, 20, 24, 30, 36]);
    let Fz0 = pick(rnd, [-40, -32, -24, -20, -16, -12, -8, 8, 10, 12, 16, 20, 24, 32, 40]);
    if (Math.abs(Fz0) === Math.abs(Fx0)) Fz0 = Fz0 * 1.5;
    const R = Math.hypot(Fx0, Fz0);
    const b = atand(Math.abs(Fz0) / Math.abs(Fx0)); // zur Horizontalen
    const q = Fx0 > 0 ? (Fz0 < 0 ? 'ro' : 'ru') : (Fz0 < 0 ? 'lo' : 'lu');
    return {
      titel: 'Betrag und Richtung aus Komponenten',
      text: `Von einer Kraft sind die Komponenten bekannt: $F_x = ${t1(Fx0)}\\,\\text{kN}$, $F_z = ${t1(Fz0)}\\,\\text{kN}$. Berechne den Betrag $F$ und den Winkel $\\beta$ der Kraft **zur Horizontalen** (0° bis 90°). In welche Richtung zeigt die Kraft? (Kontrolle: ${QUAD[q].name})`,
      koordinaten: KS_NOTE,
      skizze: {
        breite: 420, hoehe: 300, titel: 'Komponenten einer Kraft',
        elemente: [
          { t: 'ks', bei: [36, 36] },
          { t: 'kraft', an: [210, 160], winkel: Fx0 > 0 ? 0 : 180, laenge: 40 + 2.4 * Math.abs(Fx0), modus: 'weg', label: 'F_x', lan: 'spitze' },
          { t: 'kraft', an: [210, 160], winkel: Fz0 > 0 ? 90 : 270, laenge: 40 + 2.4 * Math.abs(Fz0), modus: 'weg', label: 'F_z', lan: 'spitze' },
          { t: 'punkt', bei: [210, 160] },
        ],
      },
      typ: 'zahl',
      felder: [
        { id: 'F', label: 'F', dim: 'kraft', einheit: 'kN', wert: R, fehler: [{ wert: Math.abs(Fx0) + Math.abs(Fz0), typ: 'pythagoras', text: 'Komponenten dürfen nicht einfach addiert werden – sie stehen senkrecht aufeinander (Pythagoras).' }] },
        { id: 'b', label: '\\beta', dim: 'winkel', einheit: '°', wert: b },
      ],
      tipps: [
        'Die Komponenten bilden mit F ein rechtwinkliges Dreieck.',
        '$F = \\sqrt{F_x^2 + F_z^2}$ und für den Winkel zur Horizontalen $\\tan\\beta = |F_z|/|F_x|$.',
        `$F = ${t1(R)}\\,\\text{kN}$`,
      ],
      loesung: {
        schritte: [
          `$F = \\sqrt{F_x^2+F_z^2} = \\sqrt{(${t1(Fx0)})^2+(${t1(Fz0)})^2} = ${t1(R)}\\,\\text{kN}$`,
          `$\\beta = \\arctan\\dfrac{|F_z|}{|F_x|} = \\arctan\\dfrac{${t1(Math.abs(Fz0))}}{${t1(Math.abs(Fx0))}} = ${tex(b, 1)}°$ (zur Horizontalen)`,
          `Richtung: $F_x ${Fx0 > 0 ? '>' : '<'} 0$ und $F_z ${Fz0 > 0 ? '>' : '<'} 0$ → Kraft zeigt ${QUAD[q].name}.`,
          `Hinweis: Im Skript (Abb. 1-16) wird der Winkel von der z-Achse gemessen: $\\alpha = \\arctan(R_x/R_z)$ – das wäre hier $90° - \\beta = ${tex(90 - b, 1)}°$.`,
        ],
      },
      skript: { abschnitt: '1.4.5', seite: '17' },
      probe: [R * cosd(b) - Math.abs(Fx0), R * sind(b) - Math.abs(Fz0)],
    };
  },
};

/* ------------------------------------------------------------------ */
/** Kräfte mit Richtung zufällig wählen, ausreichend unterschiedliche Richtungen */
function randomForces(rnd, n) {
  for (let tries = 0; tries < 100; tries++) {
    const fs = [];
    for (let i = 0; i < n; i++) {
      const F = step(rnd, 10, 60, 5);
      const beta = pick(rnd, [0, 15, 20, 30, 35, 40, 45, 50, 60, 70, 90]);
      const q = pick(rnd, ['ro', 'ru', 'lo', 'lu']);
      let th = QUAD[q].th(beta);
      th = ((th % 360) + 360) % 360;
      fs.push({ F, beta, q, th, label: `F_${i + 1} = ${F} kN` });
    }
    let ok = true;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (angDist(fs[i].th, fs[j].th) < 30) ok = false;
    const Rx = fs.reduce((s, f) => s + f.F * cosd(f.th), 0);
    const Rz = fs.reduce((s, f) => s + f.F * sind(f.th), 0);
    if (Math.hypot(Rx, Rz) < 8) ok = false;
    if (Math.abs(Rx) < 1 || Math.abs(Rz) < 1) ok = false; // Winkel eindeutig
    const bR = atand(Math.abs(Rz) / Math.abs(Rx));
    if (bR < 5 || bR > 85) ok = false; // gut ablesbarer Winkel der Resultierenden
    if (ok) return { fs, Rx, Rz };
  }
  // Rückfall (sollte nicht eintreten)
  const fs = [{ F: 30, beta: 30, q: 'ro', th: 330, label: 'F_1 = 30 kN' }, { F: 40, beta: 60, q: 'ro', th: 300, label: 'F_2 = 40 kN' }];
  return { fs, Rx: 30 * cosd(330) + 40 * cosd(300), Rz: 30 * sind(330) + 40 * sind(300) };
}

function dirWord(x, z) {
  return `${x >= 0 ? 'rechts' : 'links'} ${z >= 0 ? 'unten' : 'oben'}`;
}

/** G2 – Resultierende eines zentralen Kräftesystems (K2.1), Gleichgewichtskraft (K2.4) */
export const G2 = {
  id: 'G2', kapitel: 2, kompetenzen: ['K2.1', 'K2.4'], diffs: [1, 2, 3],
  titel: 'Resultierende zentraler Kräfte',
  beschreibung: '2–3 Kräfte mit gemeinsamem Angriffspunkt: Komponenten summieren, Betrag und Richtung der Resultierenden, ggf. Gleichgewichtskraft.',
  generate(rnd, diff) {
    const n = diff === 1 ? 2 : 3;
    const { fs, Rx, Rz } = randomForces(rnd, n);
    const R = Math.hypot(Rx, Rz);
    const bR = atand(Math.abs(Rz) / Math.abs(Rx));
    const list = fs.map((f, i) => `- $F_${i + 1} = ${f.F}\\,\\text{kN}$: ${f.beta === 0 ? 'horizontal nach ' + (f.th === 0 ? 'rechts' : 'links') : f.beta === 90 ? 'vertikal nach ' + (f.th === 90 ? 'unten' : 'oben') : QUAD[f.q].name + ', ' + f.beta + '° zur Horizontalen'}`).join('\n');
    const table = '| Kraft | $F_{ix}$ [kN] | $F_{iz}$ [kN] |\n|---|---|---|\n' + fs.map((f, i) => `| $F_${i + 1}$ | ${t1(f.F * cosd(f.th))} | ${t1(f.F * sind(f.th))} |`).join('\n') + `\n| $\\Sigma$ | **${t1(Rx)}** | **${t1(Rz)}** |`;
    const felder = [
      { id: 'Rx', label: 'R_x', dim: 'kraft', einheit: 'kN', wert: Rx },
      { id: 'Rz', label: 'R_z', dim: 'kraft', einheit: 'kN', wert: Rz },
      { id: 'R', label: 'R', dim: 'kraft', einheit: 'kN', wert: R, fehler: [{ wert: fs.reduce((s, f) => s + f.F, 0), typ: 'skalar', text: 'Kräfte sind Vektoren – ihre Beträge dürfen nicht einfach addiert werden.' }] },
      { id: 'bR', label: '\\beta_R', dim: 'winkel', einheit: '°', wert: bR },
    ];
    if (diff === 3) {
      felder.push(
        { id: 'Gx', label: 'G_x', dim: 'kraft', einheit: 'kN', wert: -Rx, fehler: [{ wert: Rx, typ: 'vorzeichen', text: 'Das ist $R_x$. Die Gleichgewichtskraft wirkt **entgegengesetzt** zur Resultierenden: $G = -R$.' }] },
        { id: 'Gz', label: 'G_z', dim: 'kraft', einheit: 'kN', wert: -Rz, fehler: [{ wert: Rz, typ: 'vorzeichen', text: 'Das ist $R_z$. Für Gleichgewicht gilt $\\Sigma F_{iz} + G_z = 0$.' }] },
      );
    }
    return {
      titel: diff === 3 ? 'Resultierende und Gleichgewichtskraft' : 'Resultierende zentraler Kräfte',
      kompetenzen: diff === 3 ? ['K2.1', 'K2.4'] : ['K2.1'],
      text: `Am Punkt A greifen ${n} Kräfte an (Wirkungslinien schneiden sich in A):\n\n${list}\n\nBerechne $R_x$, $R_z$, den Betrag $R$ und den Winkel $\\beta_R$ der Resultierenden zur Horizontalen.${diff === 3 ? ' Bestimme außerdem die Komponenten $G_x$, $G_z$ der Kraft G, die mit den gegebenen Kräften im Gleichgewicht steht.' : ''}`,
      koordinaten: KS_NOTE + ' Winkel β werden zur Horizontalen gemessen.',
      skizze: centralSketch(fs, { title: 'Zentrales Kräftesystem' }),
      typ: 'zahl',
      felder,
      tipps: [
        'Zerlege jede Kraft in x- und z-Komponente (mit Vorzeichen) und summiere getrennt: $R_x = \\Sigma F_{ix}$, $R_z = \\Sigma F_{iz}$.',
        'Für Kräfte unter β zur Horizontalen gilt $|F_{ix}| = F_i\\cos\\beta_i$, $|F_{iz}| = F_i\\sin\\beta_i$. Nach oben gerichtete Kräfte haben negative z-Komponenten.',
        `$R_x = ${t1(Rx)}\\,\\text{kN}$, $R_z = ${t1(Rz)}\\,\\text{kN}$`,
      ],
      loesung: {
        schritte: [
          'Tabellarische Zerlegung (wie Skript S. 21):\n\n' + table,
          `$R = \\sqrt{R_x^2 + R_z^2} = \\sqrt{(${t1(Rx)})^2 + (${t1(Rz)})^2} = ${t1(R)}\\,\\text{kN}$`,
          `$\\beta_R = \\arctan\\dfrac{|R_z|}{|R_x|} = ${tex(bR, 1)}°$ zur Horizontalen; R zeigt nach ${dirWord(Rx, Rz)}.`,
          ...(diff === 3 ? [`Gleichgewicht: $G = -R$ → $G_x = ${t1(-Rx)}\\,\\text{kN}$, $G_z = ${t1(-Rz)}\\,\\text{kN}$ (gleicher Betrag ${t1(R)} kN, gleiche Wirkungslinie, entgegengesetzt).`] : []),
        ],
      },
      skript: { abschnitt: diff === 3 ? '2.1, 2.3' : '2.1', seite: diff === 3 ? '19–21, 27' : '19–21' },
      probe: [
        fs.reduce((s, f) => s + f.F * cosd(f.th), 0) - Rx,
        fs.reduce((s, f) => s + f.F * sind(f.th), 0) - Rz,
        R * cosd(bR) - Math.abs(Rx),
        ...(diff === 3 ? [Rx + -Rx, Rz + -Rz] : []),
      ],
    };
  },
};

/* ------------------------------------------------------------------ */
/** G3 – Zerlegung in zwei vorgegebene Richtungen (K2.3) */
export const G3 = {
  id: 'G3', kapitel: 2, kompetenzen: ['K2.3'], diffs: [1, 2, 3],
  titel: 'Zerlegung in zwei Richtungen',
  beschreibung: 'Eine Kraft wird in zwei vorgegebene Wirkungslinien zerlegt (Kräfteparallelogramm).',
  generate(rnd, diff) {
    let b1, b2, bF;
    for (let k = 0; k < 200; k++) {
      if (diff === 1) { b1 = pick(rnd, [0, 10, 15, 20, 25, 30]); b2 = b1 + 90; bF = b1 + step(rnd, 20, 70, 5); }
      else if (diff === 2) { b1 = pick(rnd, [0, 5, 10, 15, 20, 25, 30]); b2 = b1 + step(rnd, 35, 80, 5); bF = b1 + step(rnd, 10, b2 - b1 - 10, 5); }
      else { b1 = pick(rnd, [0, 10, 15, 20]); b2 = b1 + step(rnd, 30, 60, 5); bF = b2 + step(rnd, 15, 35, 5); }
      if (bF > b1 && b2 - b1 >= 25 && Math.abs(sind(b2 - b1)) > 0.45 && bF < 160) break;
    }
    const F = pick(rnd, [20, 30, 40, 50, 60, 80, 100]);
    // Bildschirmwinkel (nach rechts oben → negativ)
    const th1 = -b1, th2 = -b2, thF = -bF;
    const e1 = [cosd(th1), sind(th1)], e2 = [cosd(th2), sind(th2)];
    const Fv = [F * cosd(thF), F * sind(thF)];
    const det = e1[0] * e2[1] - e1[1] * e2[0];
    const F1 = (Fv[0] * e2[1] - Fv[1] * e2[0]) / det;
    const F2 = (e1[0] * Fv[1] - e1[1] * Fv[0]) / det;
    const proj1 = F * cosd(bF - b1);
    const P = [150, 230];
    const fehler1 = [{ wert: F2, typ: 'vertauscht', text: 'Das ist der Wert der anderen Teilkraft ($F_2$). Prüfe, welche Wirkungslinie zu welcher Teilkraft gehört.' }];
    if (diff !== 1) fehler1.push({ wert: proj1, typ: 'projektion', text: 'Das ist die senkrechte Projektion von F auf Richtung 1. Bei **nicht senkrechten** Richtungen gilt das nicht – nutze das Kräfteparallelogramm (Sinussatz oder Gleichungssystem).' });
    return {
      titel: diff === 1 ? 'Zerlegung in zwei senkrechte Richtungen' : 'Zerlegung in zwei schiefe Richtungen',
      text: `Die Kraft $F = ${F}\\,\\text{kN}$ (unter ${bF}° zur Horizontalen nach rechts oben) soll in zwei Teilkräfte zerlegt werden: $F_1$ entlang der Wirkungslinie unter ${b1}° und $F_2$ entlang der Wirkungslinie unter ${b2}° (beide zur Horizontalen, nach rechts oben). Berechne $F_1$ und $F_2$.${diff === 3 ? ' **Ein positiver Wert bedeutet: Die Teilkraft zeigt in die eingezeichnete Pfeilrichtung.**' : ''}`,
      koordinaten: 'Winkel zur Horizontalen. Positive Teilkräfte zeigen in die eingezeichnete Pfeilrichtung (nach rechts oben).',
      skizze: {
        breite: 440, hoehe: 300, titel: 'Zerlegung in zwei Richtungen',
        elemente: [
          { t: 'linie', von: P, nach: [P[0] + 250, P[1]], stil: 'hilf' },
          { t: 'linie', von: P, nach: [P[0] + 250 * cosd(th1), P[1] + 250 * sind(th1)], stil: 'strichpunkt' },
          { t: 'linie', von: P, nach: [P[0] + 230 * cosd(th2), P[1] + 230 * sind(th2)], stil: 'strichpunkt' },
          { t: 'kraft', an: P, winkel: th1, laenge: 95, modus: 'weg', art: 'neutral', label: 'F_1 = ?', lan: 'spitze', gestrichelt: true },
          { t: 'kraft', an: P, winkel: th2, laenge: 95, modus: 'weg', art: 'neutral', label: 'F_2 = ?', lan: 'spitze', gestrichelt: true },
          { t: 'kraft', an: P, winkel: thF, laenge: 165, modus: 'weg', label: `F = ${F} kN`, lan: 'spitze' },
          { t: 'winkel', bei: P, von: -b1, bis: 0, r: 120, text: `${b1}°`, pfeile: b1 > 0 },
          { t: 'winkel', bei: P, von: -bF, bis: 0, r: 75, text: `${bF}°` },
          { t: 'winkel', bei: P, von: -b2, bis: 0, r: 45, text: `${b2}°` },
          { t: 'punkt', bei: P },
        ].filter((e) => !(e.t === 'winkel' && e.von === 0 && e.bis === 0)),
      },
      typ: 'zahl',
      felder: [
        { id: 'F1', label: 'F_1', dim: 'kraft', einheit: 'kN', wert: F1, fehler: fehler1 },
        { id: 'F2', label: 'F_2', dim: 'kraft', einheit: 'kN', wert: F2, fehler: [{ wert: F1, typ: 'vertauscht', text: 'Das ist der Wert von $F_1$. Prüfe die Zuordnung der Wirkungslinien.' }] },
      ],
      tipps: [
        'Zeichne das Kräftedreieck: F schließt sich aus $F_1$ und $F_2$ (Kräfteparallelogramm, Abb. 2-6).',
        `Im Dreieck liegen den Teilkräften die Winkel ${bF - b1}° und ${Math.abs(b2 - bF)}° gegenüber, der Kraft F der Winkel ${180 - (b2 - b1)}°. Sinussatz: $\\dfrac{F_1}{\\sin(${b2}°-${bF}°)} = \\dfrac{F}{\\sin(${b2}°-${b1}°)}$`,
        `$F_1 \\approx ${t1(F1)}\\,\\text{kN}$`,
      ],
      loesung: {
        schritte: [
          'Ansatz: $\\vec F = F_1\\,\\vec e_1 + F_2\\,\\vec e_2$ – im Krafteck bilden F, F₁ und F₂ ein Dreieck.',
          `Sinussatz: $F_1 = F\\cdot\\dfrac{\\sin(\\beta_2-\\beta_F)}{\\sin(\\beta_2-\\beta_1)} = ${F}\\cdot\\dfrac{\\sin(${b2 - bF}°)}{\\sin(${b2 - b1}°)} = ${t1(F1)}\\,\\text{kN}$`,
          `$F_2 = F\\cdot\\dfrac{\\sin(\\beta_F-\\beta_1)}{\\sin(\\beta_2-\\beta_1)} = ${F}\\cdot\\dfrac{\\sin(${bF - b1}°)}{\\sin(${b2 - b1}°)} = ${t1(F2)}\\,\\text{kN}$`,
          ...(diff === 3 ? [`$F_1 < 0$: Die Teilkraft $F_1$ zeigt **entgegen** der eingezeichneten Pfeilrichtung (die Kraft F liegt außerhalb des Winkels zwischen den beiden Wirkungslinien).`] : []),
          `Probe (x-Richtung): $F_1\\cos ${b1}° + F_2\\cos ${b2}° = ${t1(F1 * cosd(b1) + F2 * cosd(b2))} = F\\cos ${bF}° = ${t1(F * cosd(bF))}$ ✓`,
        ],
      },
      skript: { abschnitt: '2.2', seite: '25–26' },
      probe: [F1 * e1[0] + F2 * e2[0] - Fv[0], F1 * e1[1] + F2 * e2[1] - Fv[1]],
    };
  },
};

/* ------------------------------------------------------------------ */
/** G5 – Gleichgewicht am Seilknoten (K2.4) */
export const G5 = {
  id: 'G5', kapitel: 2, kompetenzen: ['K2.4'], diffs: [1, 2, 3],
  titel: 'Gleichgewicht am Seilknoten',
  beschreibung: 'Eine Last hängt an zwei Seilen: Seilkräfte aus ΣX = 0 und ΣZ = 0.',
  generate(rnd, diff) {
    let b1, b2, a = null, bb = null, hh = null;
    const G = pick(rnd, [5, 6, 8, 10, 12, 15, 20, 24, 25, 30, 40, 50]);
    if (diff === 1) { b1 = b2 = pick(rnd, [30, 35, 40, 45, 50, 60]); }
    else if (diff === 2) {
      do { b1 = pick(rnd, [20, 25, 30, 35, 40, 45, 50, 55, 60]); b2 = pick(rnd, [25, 30, 35, 40, 45, 50, 60, 65]); } while (Math.abs(b1 - b2) < 10);
    } else {
      // Geometrie: Aufhängepunkte in a und b links/rechts, Knoten h unter der Decke
      a = pick(rnd, [1.5, 2.0, 2.5, 3.0, 4.0]); bb = pick(rnd, [1.0, 1.5, 2.0, 3.0]); hh = pick(rnd, [1.0, 1.5, 2.0, 2.5]);
      if (a === bb) bb = bb + 0.5;
      b1 = atand(hh / a); b2 = atand(hh / bb);
    }
    const den = sind(b1 + b2);
    const S1 = G * cosd(b2) / den, S2 = G * cosd(b1) / den;
    const K = [220, 170];
    // Maßstab für die Geometrie-Variante so wählen, dass alles ins Bild passt
    const sc = diff === 3 ? Math.min(140 / Math.max(a, bb), 125 / hh) : 1;
    const A = diff === 3 ? [K[0] - a * sc, K[1] - hh * sc] : [K[0] - 150 * cosd(b1), K[1] - 150 * sind(b1)];
    const B = diff === 3 ? [K[0] + bb * sc, A[1]] : [K[0] + 150 * cosd(b2), K[1] - 150 * sind(b2)];
    const top = Math.min(A[1], B[1]);
    const el = [
      { t: 'ks', bei: [36, 250] },
      { t: 'seil', von: A, nach: K }, { t: 'seil', von: B, nach: K },
      { t: 'wand', von: [A[0] - 25, A[1]], nach: [A[0] + 25, A[1]], richtung: 270 },
      { t: 'wand', von: [B[0] - 25, B[1]], nach: [B[0] + 25, B[1]], richtung: 270 },
      { t: 'gelenk', bei: A }, { t: 'gelenk', bei: B },
      { t: 'seil', von: K, nach: [K[0], K[1] + 40] },
      { t: 'rechteck', x: K[0] - 22, y: K[1] + 40, b: 44, h: 30 },
      { t: 'kraft', an: [K[0], K[1] + 55], winkel: 90, laenge: 60, modus: 'weg', label: `G = ${G} kN`, lan: 'spitze' },
      { t: 'punkt', bei: K, label: 'K', lpos: [14, -6] },
      { t: 'text', bei: [(A[0] + K[0]) / 2 - 14, (A[1] + K[1]) / 2 - 8], text: 'Seil 1' },
      { t: 'text', bei: [(B[0] + K[0]) / 2 + 16, (B[1] + K[1]) / 2 - 8], text: 'Seil 2' },
    ];
    if (diff === 3) {
      el.push({ t: 'mass', von: [A[0], top], nach: [K[0], top], abstand: 26, text: `${fmt(a, 2)} m` });
      el.push({ t: 'mass', von: [K[0], top], nach: [B[0], top], abstand: 26, text: `${fmt(bb, 2)} m` });
      el.push({ t: 'mass', von: [B[0] + 40, top], nach: [B[0] + 40, K[1]], abstand: -10, text: `${fmt(hh, 2)} m` });
    } else {
      el.push({ t: 'linie', von: [K[0] - 90, K[1]], nach: [K[0] + 90, K[1]], stil: 'hilf' });
      el.push({ t: 'winkel', bei: K, von: 180, bis: 180 + b1, r: 48, text: `${fmt(b1, 1)}°` });
      el.push({ t: 'winkel', bei: K, von: -b2, bis: 0, r: 48, text: `${fmt(b2, 1)}°` });
    }
    return {
      titel: 'Last an zwei Seilen',
      text: diff === 3
        ? `Eine Last $G = ${G}\\,\\text{kN}$ hängt am Knoten K, der über zwei Seile an der Decke befestigt ist. Die Aufhängepunkte liegen ${fmt(a, 2)} m links bzw. ${fmt(bb, 2)} m rechts vom Knoten, der Knoten liegt ${fmt(hh, 2)} m unter der Decke. Berechne die Seilkräfte $S_1$ und $S_2$ (Zug positiv).`
        : `Eine Last $G = ${G}\\,\\text{kN}$ hängt am Knoten K. Seil 1 ist um ${fmt(b1, 1)}° und Seil 2 um ${fmt(b2, 1)}° gegen die Horizontale geneigt. Berechne die Seilkräfte $S_1$ und $S_2$ (Zug positiv). Eigengewicht der Seile vernachlässigen.`,
      koordinaten: KS_NOTE + ' Seilkräfte werden als Zugkräfte vom Knoten weg angetragen.',
      skizze: { breite: 440, hoehe: 290, titel: 'Seilknoten', elemente: el },
      typ: 'zahl',
      felder: [
        { id: 'S1', label: 'S_1', dim: 'kraft', einheit: 'kN', wert: S1, fehler: [{ wert: S2, typ: 'vertauscht', text: 'Das ist $S_2$. Tipp: Das **steilere** Seil trägt mehr.' }] },
        { id: 'S2', label: 'S_2', dim: 'kraft', einheit: 'kN', wert: S2, fehler: [{ wert: S1, typ: 'vertauscht', text: 'Das ist $S_1$. Das steilere Seil trägt den größeren Anteil.' }] },
      ],
      tipps: [
        'Schneide den Knoten K frei: G nach unten, $S_1$ und $S_2$ entlang der Seile vom Knoten weg. Es liegt ein zentrales Kräftesystem vor.',
        `$\\Sigma X = 0:\\; -S_1\\cos\\beta_1 + S_2\\cos\\beta_2 = 0$ und $\\Sigma Z = 0:\\; G - S_1\\sin\\beta_1 - S_2\\sin\\beta_2 = 0$${diff === 3 ? ' mit $\\tan\\beta_1 = h/a$, $\\tan\\beta_2 = h/b$' : ''}.`,
        `$S_1 = \\dfrac{G\\cos\\beta_2}{\\sin(\\beta_1+\\beta_2)} \\approx ${t1(S1)}\\,\\text{kN}$`,
      ],
      loesung: {
        schritte: [
          ...(diff === 3 ? [`Winkel aus der Geometrie: $\\beta_1 = \\arctan\\frac{${fmt(hh, 2)}}{${fmt(a, 2)}} = ${tex(b1, 2)}°$, $\\beta_2 = \\arctan\\frac{${fmt(hh, 2)}}{${fmt(bb, 2)}} = ${tex(b2, 2)}°$`] : []),
          'Freikörperbild des Knotens: $G$ ↓, $S_1$ nach links oben, $S_2$ nach rechts oben (Zug).',
          `$\\Sigma X = 0:\\; -S_1\\cos ${tex(b1, 1)}° + S_2\\cos ${tex(b2, 1)}° = 0$`,
          `$\\Sigma Z = 0:\\; ${G} - S_1\\sin ${tex(b1, 1)}° - S_2\\sin ${tex(b2, 1)}° = 0$`,
          `Auflösen: $S_1 = \\dfrac{G\\cos\\beta_2}{\\sin(\\beta_1+\\beta_2)} = ${t1(S1)}\\,\\text{kN}$, $S_2 = \\dfrac{G\\cos\\beta_1}{\\sin(\\beta_1+\\beta_2)} = ${t1(S2)}\\,\\text{kN}$`,
          `Probe ΣZ: $${t1(S1)}\\cdot\\sin ${tex(b1, 1)}° + ${t1(S2)}\\cdot\\sin ${tex(b2, 1)}° = ${t1(S1 * sind(b1) + S2 * sind(b2))}\\,\\text{kN} = G$ ✓`,
        ],
      },
      skript: { abschnitt: '2.3', seite: '27' },
      probe: [-S1 * cosd(b1) + S2 * cosd(b2), G - S1 * sind(b1) - S2 * sind(b2)],
    };
  },
};
