/**
 * Kap. 8: Querschnittswerte, Spannungen und Verformungen (DOM-frei).
 * Querschnitte aus Rechtecken: teile [{ y, z, b, h, loch }] – y nach rechts, z nach unten ab der linken oberen Ecke [cm].
 */

/** Querschnittswerte eines aus Rechtecken zusammengesetzten Querschnitts */
export function querschnitt(teile) {
  let A = 0, Sy = 0, Sz = 0;
  for (const t of teile) {
    const s = t.loch ? -1 : 1, a = s * t.b * t.h;
    A += a; Sz += a * (t.y + t.b / 2); Sy += a * (t.z + t.h / 2);
  }
  const ys = Sz / A, zs = Sy / A;
  let Iy = 0, Iz = 0;
  for (const t of teile) {
    const s = t.loch ? -1 : 1, a = s * t.b * t.h;
    Iy += s * (t.b * t.h ** 3) / 12 + a * (t.z + t.h / 2 - zs) ** 2;
    Iz += s * (t.h * t.b ** 3) / 12 + a * (t.y + t.b / 2 - ys) ** 2;
  }
  const zmin = Math.min(...teile.filter((t) => !t.loch).map((t) => t.z)), zmax = Math.max(...teile.filter((t) => !t.loch).map((t) => t.z + t.h));
  const ymin = Math.min(...teile.filter((t) => !t.loch).map((t) => t.y)), ymax = Math.max(...teile.filter((t) => !t.loch).map((t) => t.y + t.b));
  const zo = zs - zmin, zu = zmax - zs;
  return { A, ys, zs, Iy, Iz, zo, zu, Wo: Iy / zo, Wu: Iy / zu, Wz: Iz / Math.max(ys - ymin, ymax - ys), iy: Math.sqrt(Iy / A), iz: Math.sqrt(Iz / A), H: zmax - zmin, B: ymax - ymin };
}

/** Steiner-Tabelle ohne vorherige Schwerpunktberechnung (Skript S. 127): I = ΣI0 + ΣA z̄² − (ΣA z̄)²/ΣA */
export function steinerTabelle(teile) {
  const rows = teile.map((t, i) => {
    const s = t.loch ? -1 : 1;
    const A = s * t.b * t.h, z = t.z + t.h / 2;
    return { nr: i + 1, I0: (s * t.b * t.h ** 3) / 12, A, z, Az: A * z, Az2: A * z * z };
  });
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  const SA = sum('A'), SAz = sum('Az');
  return { rows, SI0: sum('I0'), SA, SAz, SAz2: sum('Az2'), zs: SAz / SA, Iy: sum('I0') + sum('Az2') - (SAz * SAz) / SA };
}

/** Normalspannung σ = N/A + My/Iy·z − Mz/Iz·y (Einheiten passend wählen, z. B. kN, cm) */
export const sigma = ({ N = 0, My = 0, Mz = 0, A = 1, Iy = 1, Iz = 1 }, y, z) => N / A + (My / Iy) * z - (Mz / Iz) * y;

/** Randspannungen ohne Zugfestigkeit (Tab. 8-3): Rechteck b × d, Resultierende R (Druck, Betrag) mit Exzentrizität e ≥ 0 */
export function bodenpressung(R, e, b, d) {
  const A = b * d;
  if (e <= d / 6 + 1e-12) {
    const s1 = (R / A) * (1 - (6 * e) / d), s2 = (R / A) * (1 + (6 * e) / d);
    return { fall: e < 1e-12 ? 'mittig' : Math.abs(e - d / 6) < 1e-9 ? 'kernrand' : 'kern', s1, s2, c: null, druckzone: d };
  }
  if (e >= d / 2) return { fall: 'kippt', s1: 0, s2: Infinity, c: 0, druckzone: 0 };
  const c = d / 2 - e;
  return { fall: 'fuge', s1: 0, s2: (2 * R) / (3 * c * b), c, druckzone: 3 * c };
}

/** Durchbiegung w(x) von Standardfällen (EI in kNm², Lasten in kN bzw. kN/m, x und l in m) → m */
export const biegelinie = {
  einfeldQ: (q, l, EI) => (x) => (q / (24 * EI)) * (x ** 4 - 2 * l * x ** 3 + l ** 3 * x),
  einfeldF: (F, l, a, EI) => (x) => { const b = l - a; return x <= a ? (F * b * x * (l * l - b * b - x * x)) / (6 * EI * l) : (F * a * (l - x) * (l * l - a * a - (l - x) ** 2)) / (6 * EI * l); },
  kragF: (F, l, EI) => (x) => (F * x * x * (3 * l - x)) / (6 * EI),
  kragQ: (q, l, EI) => (x) => (q * x * x * (6 * l * l - 4 * l * x + x * x)) / (24 * EI),
  kragM: (M, l, EI) => (x) => (M * x * x) / (2 * EI),
};
