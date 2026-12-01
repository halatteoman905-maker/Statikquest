/**
 * Register aller Aufgabentypen: typ → Erzeuger.
 * Jeder Erzeuger liefert {el, check(), reveal(), lock(), key?(e), focus?()}.
 */
import { createAuswahl, createMehrfach, createWahrFalsch } from './choice.js';
import { createZahl } from './number.js';
import { createZuordnen, createSortieren } from './match.js';
import { createFkb } from './fkb.js';
import { createDiagramm } from './diagram.js';
import { createSchritte } from './steps.js';

const FACTORIES = {
  zahl: createZahl,
  auswahl: createAuswahl,
  mehrfach: createMehrfach,
  wahrfalsch: createWahrFalsch,
  zuordnen: createZuordnen,
  sortieren: createSortieren,
  fkb: createFkb,
  diagramm: createDiagramm,
  schritte: createSchritte,
};

export function createBody(task, ctx = {}) {
  const f = FACTORIES[task.typ];
  if (!f) throw new Error(`Unbekannter Aufgabentyp: ${task.typ}`);
  return f(task, ctx);
}

export const TYPE_NAMES = {
  zahl: 'Rechenaufgabe', auswahl: 'Auswahl', mehrfach: 'Mehrfachauswahl', wahrfalsch: 'Wahr/Falsch',
  zuordnen: 'Zuordnen', sortieren: 'Sortieren', fkb: 'Freikörperbild', diagramm: 'Diagramm', schritte: 'Schritt für Schritt',
};
