/**
 * Zahlen- und Datumsformatierung (deutsch: Dezimalkomma).
 * Diese Datei ist DOM-frei und wird auch von Generatoren/Node-Tests genutzt.
 */

/** Zahl mit Dezimalkomma; digits = Nachkommastellen (max), fixed = feste Stellen */
export function fmt(x, digits = 2, fixed = false) {
  if (x === null || x === undefined || Number.isNaN(x)) return '–';
  if (Object.is(x, -0)) x = 0;
  const opts = fixed
    ? { minimumFractionDigits: digits, maximumFractionDigits: digits }
    : { maximumFractionDigits: digits };
  return x.toLocaleString('de-DE', { ...opts, useGrouping: false });
}

/** Zahl für KaTeX: Dezimalkomma als {,} damit kein Leerraum entsteht */
export function tex(x, digits = 2, fixed = false) {
  return fmt(x, digits, fixed).replace(',', '{,}');
}

/** Rundet auf signifikante Stellen (für Anzeige) */
export function roundSig(x, sig = 4) {
  if (x === 0 || !Number.isFinite(x)) return x;
  const d = Math.ceil(Math.log10(Math.abs(x)));
  const p = sig - d;
  const m = Math.pow(10, p);
  return Math.round(x * m) / m;
}

/** Sinnvolle Nachkommastellen für eine Größe */
export function autoDigits(x) {
  const a = Math.abs(x);
  if (a >= 1000) return 0;
  if (a >= 100) return 1;
  if (a >= 1) return 2;
  if (a >= 0.01) return 3;
  return 4;
}

/** Lokales Datum als Schlüssel JJJJ-MM-TT */
export function dayKey(t = Date.now()) {
  const d = new Date(t);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dd}`;
}

/** Datum lesbar (TT.MM.JJJJ) */
export function fmtDate(t) {
  return new Date(t).toLocaleDateString('de-DE');
}

/** Minuten lesbar */
export function fmtMinutes(min) {
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  return `${h} h ${Math.round(min - h * 60)} min`;
}
