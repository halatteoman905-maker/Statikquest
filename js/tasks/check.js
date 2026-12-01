/**
 * Prüfung von Zahlenantworten mit Toleranz und Erkennung typischer Fehler.
 * DOM-frei (Node-Tests, Validator).
 */
import { convert } from './units.js';
import { fmt, autoDigits } from '../ui/format.js';

/**
 * Eingabe in Zahl umwandeln. Akzeptiert Komma ODER Punkt als Dezimaltrennzeichen,
 * Minus als "-", "−" (U+2212) oder "–", optional Exponent (1,2e3).
 * Tausendertrennzeichen sind bewusst nicht erlaubt (mehrdeutig).
 * @returns {{ok:boolean, value?:number, msg?:string}}
 */
export function parseNumber(raw) {
  if (raw === null || raw === undefined) return { ok: false, msg: 'Bitte einen Wert eingeben.' };
  let s = String(raw).trim().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/^\+/, '');
  if (s === '') return { ok: false, msg: 'Bitte einen Wert eingeben.' };
  const commas = (s.match(/,/g) || []).length;
  const dots = (s.match(/\./g) || []).length;
  if (commas + dots > 1) return { ok: false, msg: 'Bitte nur ein Dezimaltrennzeichen und keine Tausenderpunkte verwenden.' };
  s = s.replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return { ok: false, msg: 'Das ist keine gültige Zahl.' };
  return { ok: true, value: parseFloat(s) };
}

/** Toleranz eines Feldes (in Feld-Einheit) */
export function tolerance(field) {
  const rel = field.tol?.rel ?? 0.01;
  // Absolute Toleranz (in Feld-Einheit): angegeben oder Standard für Werte nahe null
  // (bei sehr kleinen Sollwerten höchstens 1 % des Sollwerts, damit 0 nicht als richtig gilt)
  const absDefault = field.dim === 'winkel' ? 0.5 : field.wert === 0 ? 0.01 : Math.min(0.01, Math.abs(field.wert) * 0.01);
  const abs = field.tol?.abs ?? absDefault;
  return Math.max(rel * Math.abs(field.wert), abs);
}

const near = (a, b, tol) => Math.abs(a - b) <= tol;

/**
 * Feldantwort prüfen.
 * @param field  {wert, dim, einheit, tol, fehler:[{wert, text, typ}]}
 * @param value  eingegebene Zahl
 * @param unit   gewählte Einheit
 * @returns {{ok, typ, msg}}  typ = Fehlertyp für die Statistik
 */
export function checkField(field, value, unit) {
  const v = convert(value, field.dim, unit || field.einheit, field.einheit);
  const soll = field.wert;
  const tol = tolerance(field);
  if (near(v, soll, tol)) return { ok: true, typ: null, msg: 'Richtig.' };

  // 1) Aufgabenspezifische typische Fehlantworten
  for (const f of field.fehler || []) {
    const ft = Math.max((field.tol?.rel ?? 0.01) * Math.abs(f.wert), field.tol?.abs ?? 0.01);
    if (near(v, f.wert, ft)) return { ok: false, typ: f.typ || 'typisch', msg: f.text };
  }
  // 2) Vorzeichen falsch, Betrag stimmt
  if (Math.abs(soll) > tol && near(-v, soll, tol)) {
    return { ok: false, typ: 'vorzeichen', msg: 'Der Betrag stimmt, aber das Vorzeichen nicht. Prüfe die positive Richtung (Koordinatensystem bzw. eingezeichneter Pfeil).' };
  }
  if (field.dim === 'winkel') {
    if (near(v, 90 - soll, tol) || near(v, soll - 90, tol)) {
      return { ok: false, typ: 'winkelbezug', msg: 'Das ist der Komplementwinkel (90° − α). Auf welche Achse bezieht sich der gesuchte Winkel?' };
    }
    if (near(v, soll + 180, tol) || near(v, soll - 180, tol) || near(v, 180 - soll, tol)) {
      return { ok: false, typ: 'richtungssinn', msg: 'Die Wirkungslinie stimmt, aber der Richtungssinn ist umgekehrt (180° versetzt).' };
    }
  }
  // 3) Faktor 10^k → Einheitenfehler
  if (Math.abs(soll) > tol && v !== 0) {
    for (const k of [1, 2, 3, 4, 6]) {
      for (const f of [Math.pow(10, k), Math.pow(10, -k)]) {
        if (near(v, soll * f, Math.abs(soll * f) * 0.011)) {
          return { ok: false, typ: 'einheit', msg: `Die Ziffern stimmen, aber der Wert ist um den Faktor ${fmt(f >= 1 ? f : 1 / f, 0)} ${f >= 1 ? 'zu groß' : 'zu klein'}. Prüfe die Einheiten (gefragt: ${field.einheit}).` };
        }
      }
    }
    // 4) Faktor 2
    if (near(v, soll * 2, Math.abs(soll) * 0.02) || near(v, soll / 2, Math.abs(soll) * 0.01)) {
      return { ok: false, typ: 'faktor', msg: `Der Wert ist um den Faktor 2 ${Math.abs(v) > Math.abs(soll) ? 'zu groß' : 'zu klein'}. Hast du etwas doppelt gezählt oder halbiert?` };
    }
  }
  return { ok: false, typ: 'falsch', msg: 'Das stimmt noch nicht.' };
}

/** Sollwert lesbar ausgeben */
export function fmtSoll(field) {
  const d = field.stellen ?? autoDigits(field.wert);
  return `${fmt(field.wert, d)} ${field.einheit}`.trim();
}
