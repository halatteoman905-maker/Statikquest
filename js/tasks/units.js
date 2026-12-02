/**
 * Einheiten je physikalischer Größe (Dimension).
 * Faktor = Umrechnung in die Basiseinheit der Dimension.
 * DOM-frei – wird auch von Validator und Tests genutzt.
 */
export const DIMENSIONS = {
  kraft: { name: 'Kraft', units: { N: 1e-3, kN: 1, MN: 1e3 } },
  laenge: { name: 'Länge', units: { mm: 1e-3, cm: 1e-2, m: 1 } },
  moment: { name: 'Moment', units: { Nmm: 1e-6, Nm: 1e-3, kNcm: 1e-2, kNm: 1 } },
  spannung: { name: 'Spannung', units: { 'N/mm²': 1, MPa: 1, 'kN/cm²': 10 } },
  streckenlast: { name: 'Streckenlast', units: { 'N/m': 1e-3, 'kN/m': 1 } },
  flaechenlast: { name: 'Flächenlast', units: { 'N/m²': 1e-3, 'kN/m²': 1 } },
  flaeche: { name: 'Fläche', units: { 'mm²': 1e-2, 'cm²': 1, 'm²': 1e4 } },
  volumen: { name: 'Volumen', units: { 'cm³': 1e-6, 'dm³': 1e-3, 'm³': 1 } },
  masse: { name: 'Masse', units: { g: 1e-3, kg: 1, t: 1e3 } },
  dichte: { name: 'Dichte', units: { 'kg/m³': 1, 'g/cm³': 1e3, 't/m³': 1e3 } },
  wichte: { name: 'Wichte', units: { 'N/m³': 1e-3, 'kN/m³': 1 } },
  beschleunigung: { name: 'Beschleunigung', units: { 'm/s²': 1 } },
  winkel: { name: 'Winkel', units: { '°': 1 } },
  temperatur: { name: 'Temperaturdifferenz', units: { K: 1 } },
  ohne: { name: 'ohne Einheit', units: { '–': 1 } },
  prozent: { name: 'Prozent', units: { '%': 1 } },
  dehnung: { name: 'Dehnung', units: { '‰': 1, '%': 10 } },
  traegheit: { name: 'Flächenmoment 2. Grades', units: { 'mm⁴': 1e-4, 'cm⁴': 1, 'm⁴': 1e8 } },
  widerstand: { name: 'Widerstandsmoment', units: { 'mm³': 1e-3, 'cm³': 1, 'm³': 1e6 } },
  anzahl: { name: 'Anzahl', units: { '': 1 } },
};

/** Wert von Einheit `from` in Einheit `to` (gleiche Dimension) umrechnen */
export function convert(value, dim, from, to) {
  const u = DIMENSIONS[dim]?.units;
  if (!u || !(from in u) || !(to in u)) return value;
  return (value * u[from]) / u[to];
}

export function unitsOf(dim) {
  return Object.keys(DIMENSIONS[dim]?.units || {});
}
