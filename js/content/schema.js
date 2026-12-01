/**
 * Prüfung des Aufgabenschemas (siehe inhalte/SCHEMA.md).
 * DOM-frei: wird in der App beim Laden und von tools/validate.mjs genutzt.
 */
import { DIMENSIONS } from '../tasks/units.js';

export const TYPES = ['zahl', 'auswahl', 'mehrfach', 'wahrfalsch', 'zuordnen', 'sortieren', 'fkb', 'schritte', 'diagramm'];
export const SOURCES = ['uebungsskript', 'vorlesungsskript', 'eigene', 'generator'];

function checkFields(felder, errs, pre = '') {
  if (!Array.isArray(felder) || !felder.length) { errs.push(pre + 'felder fehlen'); return; }
  const ids = new Set();
  for (const f of felder) {
    if (!f.id) errs.push(pre + 'Feld ohne id');
    if (ids.has(f.id)) errs.push(pre + `Feld-id doppelt: ${f.id}`);
    ids.add(f.id);
    if (!DIMENSIONS[f.dim]) errs.push(pre + `Feld ${f.id}: unbekannte Dimension ${f.dim}`);
    else if (!(f.einheit in DIMENSIONS[f.dim].units)) errs.push(pre + `Feld ${f.id}: Einheit ${f.einheit} passt nicht zu ${f.dim}`);
    if (typeof f.wert !== 'number' || !Number.isFinite(f.wert)) errs.push(pre + `Feld ${f.id}: wert fehlt/ungültig`);
  }
}

/** Typ-spezifischer Teil (auch für Teilaufgaben im Schritt-Modus) */
export function validateBody(t, errs, pre = '') {
  if (!TYPES.includes(t.typ)) { errs.push(pre + `unbekannter typ ${t.typ}`); return; }
  switch (t.typ) {
    case 'zahl': checkFields(t.felder, errs, pre); break;
    case 'auswahl': {
      if (!Array.isArray(t.optionen) || t.optionen.length < 2) errs.push(pre + 'mind. 2 Optionen');
      else if (t.optionen.filter((o) => o.richtig).length !== 1) errs.push(pre + 'genau eine richtige Option nötig');
      break;
    }
    case 'mehrfach': {
      if (!Array.isArray(t.optionen) || t.optionen.length < 2) errs.push(pre + 'mind. 2 Optionen');
      else if (!t.optionen.some((o) => o.richtig)) errs.push(pre + 'mind. eine richtige Option nötig');
      break;
    }
    case 'wahrfalsch': {
      if (typeof t.richtig !== 'boolean') errs.push(pre + 'richtig (true/false) fehlt');
      if (t.begruendungen && t.begruendungen.filter((b) => b.richtig).length !== 1) errs.push(pre + 'genau eine richtige Begründung nötig');
      break;
    }
    case 'zuordnen': if (!Array.isArray(t.paare) || t.paare.length < 2) errs.push(pre + 'mind. 2 Paare'); break;
    case 'sortieren': if (!Array.isArray(t.elemente) || t.elemente.length < 2) errs.push(pre + 'mind. 2 Elemente'); break;
    case 'fkb': {
      if (!t.szene) errs.push(pre + 'szene fehlt');
      if (!Array.isArray(t.punkte) || !t.punkte.length) errs.push(pre + 'punkte fehlen');
      if (!Array.isArray(t.palette) || !t.palette.length) errs.push(pre + 'palette fehlt');
      if (!Array.isArray(t.erwartet) || !t.erwartet.length) errs.push(pre + 'erwartet fehlt');
      const pids = new Set((t.punkte || []).map((p) => p.id));
      const lids = new Set((t.palette || []).map((p) => p.id));
      for (const e of t.erwartet || []) {
        if (!pids.has(e.punkt)) errs.push(pre + `erwartet: unbekannter Punkt ${e.punkt}`);
        for (const l of e.labels || []) if (!lids.has(l)) errs.push(pre + `erwartet: unbekanntes Label ${l}`);
      }
      break;
    }
    case 'schritte': {
      if (!Array.isArray(t.schritte) || t.schritte.length < 2) { errs.push(pre + 'mind. 2 Schritte'); break; }
      t.schritte.forEach((st, i) => {
        if (!st.titel) errs.push(pre + `Schritt ${i + 1}: titel fehlt`);
        if (!st.aufgabe) errs.push(pre + `Schritt ${i + 1}: aufgabe fehlt`);
        else validateBody(st.aufgabe, errs, `${pre}Schritt ${i + 1}: `);
      });
      break;
    }
    case 'diagramm': {
      if (!Array.isArray(t.kandidaten) || t.kandidaten.length < 2) errs.push(pre + 'mind. 2 Kandidaten');
      if (typeof t.richtig !== 'number' || !t.kandidaten?.[t.richtig]) errs.push(pre + 'richtig (Index) fehlt');
      if (t.felder) checkFields(t.felder, errs, pre);
      break;
    }
    default: break;
  }
}

/** Vollständige Aufgabe prüfen → Liste von Fehlern (leer = gültig) */
export function validateTask(t) {
  const errs = [];
  if (!t || typeof t !== 'object') return ['keine Aufgabe'];
  if (!t.id || typeof t.id !== 'string') errs.push('id fehlt');
  if (!Array.isArray(t.kompetenzen) || !t.kompetenzen.length) errs.push('kompetenzen fehlen');
  if (![1, 2, 3, 4].includes(t.schwierigkeit)) errs.push('schwierigkeit 1–4 fehlt');
  if (!t.quelle || !SOURCES.includes(t.quelle.art)) errs.push('quelle.art fehlt/ungültig');
  if (t.quelle && ['uebungsskript', 'vorlesungsskript'].includes(t.quelle.art) && !t.quelle.ref) errs.push('quelle.ref (Originalnummer) fehlt');
  if (!t.titel) errs.push('titel fehlt');
  if (!t.text) errs.push('text fehlt');
  if (!Array.isArray(t.tipps) || !t.tipps.length) errs.push('tipps fehlen');
  if (!t.loesung || (!t.loesung.text && !t.loesung.schritte)) errs.push('loesung fehlt');
  if (!t.skript) errs.push('skript (Verweis) fehlt');
  validateBody(t, errs);
  return errs;
}
