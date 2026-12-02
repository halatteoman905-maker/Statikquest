/**
 * Schnittgrößen gerader Balken (Theorie I. Ordnung), DOM-frei – für Generatoren, Lösungsskizzen und Visualisierungen.
 *
 * Konventionen wie im Skript (Kap. 5/6): x von links nach rechts, Bezugsfaser unten.
 *  Lasten:   F: Fz ↓ positiv, Fx → positiv · q: Streckenlast ↓ positiv (linear von q0 bei a bis q1 bei b)
 *            M: Lastmoment ↷ positiv · n: Längslast → positiv (konstant von a bis b)
 *  Lager:    'fest' (A_x, A_z), 'los' (B_z), 'ein' (A_x, A_z, M_A) – Reaktionen wie Tab. 5-2: A_x →, A_z/B_z ↑, M_A ↷
 *  Schnittgrößen am positiven Schnittufer (linkes Teilsystem): N Zug +, V Kräftepaar im Uhrzeigersinn +,
 *  M positiv, wenn die Bezugsfaser (unten) gezogen wird.
 *
 * sys = { L, lager: [{ x, art }], lasten: [{ typ: 'F', x, Fz, Fx } | { typ: 'q', a, b, q0, q1 } | { typ: 'M', x, M } | { typ: 'n', a, b, n }] }
 */
const EPS = 1e-9;

/** Integrale einer linearen Streckenlast über [a, xe]: Kraft und Moment um die Stelle x */
function qTeil(l, x) {
  const xe = Math.min(x, l.b);
  if (xe <= l.a) return { Q: 0, Mx: 0 };
  const s = xe - l.a;
  const q1 = l.q1 ?? l.q0;
  const k = (q1 - l.q0) / (l.b - l.a);
  const Q = l.q0 * s + (k * s * s) / 2;
  const Mx = (x - l.a) * Q - (l.q0 * s * s) / 2 - (k * s * s * s) / 3; // ∫ q(ξ)(x − ξ) dξ
  return { Q, Mx };
}

/** Resultierende und Lage einer Streckenlast (für Auflagerberechnung und Texte) */
export function resultierende(l) {
  const q1 = l.q1 ?? l.q0;
  const len = l.b - l.a;
  const R = ((l.q0 + q1) / 2) * len;
  if (Math.abs(R) < EPS) return { R: 0, x: (l.a + l.b) / 2 };
  // Schwerpunkt Trapez: von a aus  len·(q0 + 2 q1) / (3 (q0 + q1))
  return { R, x: l.a + (len * (l.q0 + 2 * q1)) / (3 * (l.q0 + q1)) };
}

/** Auflagerreaktionen und Schnittgrößenfunktionen */
export function analysiere(sys) {
  const { L, lager, lasten } = sys;
  const F = lasten.filter((l) => l.typ === 'F');
  const Q = lasten.filter((l) => l.typ === 'q');
  const Mo = lasten.filter((l) => l.typ === 'M');
  const Nn = lasten.filter((l) => l.typ === 'n');
  const sumFz = F.reduce((s, f) => s + (f.Fz || 0), 0) + Q.reduce((s, l) => s + resultierende(l).R, 0);
  const sumFx = F.reduce((s, f) => s + (f.Fx || 0), 0) + Nn.reduce((s, l) => s + l.n * (l.b - l.a), 0);
  /** Moment aller Lasten um x0, ↷ positiv */
  const lastMoment = (x0) => F.reduce((s, f) => s + (f.Fz || 0) * (f.x - x0), 0)
    + Q.reduce((s, l) => { const r = resultierende(l); return s + r.R * (r.x - x0); }, 0)
    + Mo.reduce((s, m) => s + m.M, 0);

  const ein = lager.find((s) => s.art === 'ein');
  const fest = lager.find((s) => s.art === 'fest');
  const los = lager.find((s) => s.art === 'los');
  const R = { Ax: -sumFx, Az: 0, Bz: 0, MA: 0, xA: 0, xB: null };
  if (ein) {
    R.xA = ein.x; R.Az = sumFz; R.MA = -lastMoment(ein.x);
  } else if (fest && los) {
    R.xA = fest.x; R.xB = los.x;
    R.Bz = lastMoment(fest.x) / (los.x - fest.x);
    R.Az = sumFz - R.Bz;
  } else throw new Error('Lagerung nicht unterstützt');

  // Alle punktförmigen Einwirkungen: Pd = Kraft nach unten (+), H = waagerecht (+ →), Mc = Moment ↷
  const punkte = [
    ...F.map((f) => ({ x: f.x, Pd: f.Fz || 0, H: f.Fx || 0, Mc: 0 })),
    ...Mo.map((m) => ({ x: m.x, Pd: 0, H: 0, Mc: m.M })),
    { x: R.xA, Pd: -R.Az, H: R.Ax, Mc: ein ? R.MA : 0 },
  ];
  if (R.xB !== null) punkte.push({ x: R.xB, Pd: -R.Bz, H: 0, Mc: 0 });

  /** Auswertung am linken Teilsystem; seite −1 = links von x, +1 = rechts von x */
  function werte(x, seite = 1) {
    const xs = x + seite * EPS;
    let V = 0, N = 0, M = 0;
    for (const p of punkte) {
      if (p.x < xs) { V -= p.Pd; N -= p.H; M += -p.Pd * (x - p.x) + p.Mc; }
    }
    for (const l of Q) { const t = qTeil(l, xs); V -= t.Q; M -= t.Mx + t.Q * (x - xs); }
    for (const l of Nn) { const xe = Math.min(xs, l.b); if (xe > l.a) N -= l.n * (xe - l.a); }
    return { N, V, M };
  }

  // Unstetigkeitsstellen
  const st = new Set([0, L, R.xA, ...(R.xB !== null ? [R.xB] : []), ...F.map((f) => f.x), ...Mo.map((m) => m.x), ...Q.flatMap((l) => [l.a, l.b]), ...Nn.flatMap((l) => [l.a, l.b])]);
  const stellen = [...st].map((v) => Math.round(v * 1e6) / 1e6).filter((v) => v >= 0 && v <= L).sort((a, b) => a - b);

  // Querkraftnullstellen und Momentenextrema je Stetigkeitsbereich
  const nullstellen = [];
  for (let i = 0; i + 1 < stellen.length; i++) {
    const a = stellen[i], b = stellen[i + 1];
    const n = 60;
    let xp = a, vp = werte(a, 1).V;
    for (let k = 1; k <= n; k++) {
      const xk = a + ((b - a) * k) / n;
      const vk = k === n ? werte(b, -1).V : werte(xk, 1).V;
      if (Math.abs(vk) < 1e-9) { if (Math.abs(vp) > 1e-9 && k < n) nullstellen.push(xk); }
      else if (vp * vk < 0) {
        let lo = xp, hi = xk;
        for (let it = 0; it < 60; it++) { const m = (lo + hi) / 2; if (werte(m).V * vp > 0) lo = m; else hi = m; }
        nullstellen.push((lo + hi) / 2);
      }
      xp = xk; vp = vk;
    }
  }
  const kandidaten = [...stellen.flatMap((s) => [{ x: s, M: werte(s, -1).M }, { x: s, M: werte(s, 1).M }]), ...nullstellen.map((x) => ({ x, M: werte(x).M }))];
  const maxM = kandidaten.reduce((m, c) => (c.M > m.M ? c : m), { x: 0, M: -Infinity });
  const minM = kandidaten.reduce((m, c) => (c.M < m.M ? c : m), { x: 0, M: Infinity });
  return { sys, R, werte, stellen, nullstellen, maxM, minM };
}

/** Stützpunkte eines Verlaufs (für Zeichnungen): [[x, wert], …] mit Sprüngen als doppelte x-Werte */
export function verlaufPunkte(res, groesse = 'M', proBereich = 24) {
  const pts = [];
  const { stellen, werte } = res;
  for (let i = 0; i + 1 < stellen.length; i++) {
    const a = stellen[i], b = stellen[i + 1];
    for (let k = 0; k <= proBereich; k++) {
      const x = a + ((b - a) * k) / proBereich;
      const s = k === 0 ? 1 : k === proBereich ? -1 : 1;
      pts.push([x, werte(x, s)[groesse]]);
    }
  }
  return pts;
}
