/**
 * Inhaltsprüfer: prüft alle Inhaltsdateien gegen das Schema und rechnet nach.
 *
 *  - Schema jeder Aufgabe (js/content/schema.js)
 *  - Kompetenzen existieren, Lektions-Verweise zeigen auf vorhandene Aufgaben
 *  - Zahlenfelder mit `rechnung`: Ausdruck wird mit `daten` neu berechnet und mit `wert` verglichen
 *  - `probe`: unabhängige Kontrollgleichungen (z. B. Momente um einen anderen Punkt) müssen ≈ 0 sein
 *  - jeder Sollwert besteht die eigene Prüfung (Toleranz), typische Fehlantworten werden NICHT als richtig erkannt
 *
 * Aufruf: node tools/validate.mjs [privat/kurspaket-quelle.json]
 */
import { readFileSync, existsSync } from 'node:fs';
import { validateTask } from '../js/content/schema.js';
import { checkField } from '../js/tasks/check.js';
import { evalExpr } from './expr.mjs';

const root = new URL('..', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));

let errors = 0, warnings = 0, checked = 0;
const err = (m) => { errors++; console.error('FEHLER  ' + m); };
const warn = (m) => { warnings++; console.warn('Hinweis ' + m); };

function checkNumeric(t, where, body = t) {
  const vals = {};
  for (const f of body.felder || []) vals[f.id] = f.wert;
  for (const f of body.felder || []) {
    checked++;
    if (f.rechnung) {
      if (f.rechnung.includes('^')) err(`${where} Feld ${f.id}: „^“ ist in Formeln XOR – Potenz mit ** oder pow() schreiben`);
      const v = evalExpr(f.rechnung, { ...(t.daten || {}), ...vals });
      if (!(Math.abs(v - f.wert) <= 1e-9 + 1e-9 * Math.abs(v))) err(`${where} Feld ${f.id}: rechnung ergibt ${v}, wert ist ${f.wert}`);
    } else if (t.quelle.art !== 'generator') warn(`${where} Feld ${f.id}: keine rechnung hinterlegt`);
    const self = checkField(f, f.wert, f.einheit);
    if (!self.ok) err(`${where} Feld ${f.id}: Sollwert besteht die Prüfung nicht`);
    for (const fe of f.fehler || []) {
      const r = checkField(f, fe.wert, f.einheit);
      if (r.ok) warn(`${where} Feld ${f.id}: typische Fehlantwort ${fe.wert} liegt in der Toleranz des Sollwerts (wird nie angezeigt)`);
    }
  }
  for (const p of body.probe || []) {
    if (p.includes('^')) err(`${where}: Probe enthält „^“ (XOR) – Potenz mit ** schreiben`);
    const r = evalExpr(p, { ...(t.daten || {}), ...vals });
    if (!(Math.abs(r) < 1e-6 * Math.max(1, ...Object.values(vals).map(Math.abs)))) err(`${where}: Probe "${p}" ergibt ${r}`);
  }
  if ((body.felder || []).length && !(body.probe || []).length && t.quelle.art !== 'generator') warn(`${where}: keine Probe hinterlegt`);
}

function checkTask(t, where, comps) {
  checkHm(t.hilfsmittel, `${where} ${t.id}`);
  const e = validateTask(t);
  if (e.length) { err(`${where} ${t.id}: ${e.join('; ')}`); return; }
  for (const c of t.kompetenzen) if (!comps.has(c)) err(`${where} ${t.id}: unbekannte Kompetenz ${c}`);
  if (t.typ === 'zahl' || (t.typ === 'diagramm' && t.felder)) checkNumeric(t, `${where} ${t.id}`);
  if (t.typ === 'schritte') t.schritte.forEach((s, i) => { if (s.aufgabe.typ === 'zahl') checkNumeric(t, `${where} ${t.id} Schritt ${i + 1}`, s.aufgabe); });
  if ((t.tipps || []).length < 3 && ['zahl', 'schritte'].includes(t.typ)) warn(`${where} ${t.id}: weniger als 3 Tipps`);
  if (!t.koordinaten && ['zahl', 'fkb', 'schritte'].includes(t.typ)) warn(`${where} ${t.id}: kein Koordinatensystem/positive Richtung angegeben`);
}

const kurs = read('inhalte/kurs.json');
const comps = new Set(kurs.kapitel.flatMap((k) => k.kompetenzen.map((c) => c.id)));
// Verweise ins Klausur-Hilfsmittel: Anhang muss in kurs.json → hilfsmittel.anhaenge stehen
const anhaenge = new Set(Object.keys(kurs.hilfsmittel?.anhaenge || {}));
function checkHm(refs, where) {
  if (refs === undefined) return;
  if (!Array.isArray(refs)) { err(`${where}: hilfsmittel muss eine Liste sein`); return; }
  for (const r of refs) {
    if (!r || !anhaenge.has(r.anhang)) err(`${where}: unbekannter Hilfsmittel-Anhang ${r?.anhang}`);
    if (r && r.seite !== undefined && typeof r.seite !== 'string') err(`${where}: hilfsmittel.seite als Text angeben`);
  }
}
for (const k of kurs.kapitel) for (const c of k.kompetenzen) checkHm(c.hilfsmittel, `kurs.json ${c.id}`);
const allIds = new Set();
const lessonRefs = [];
for (const k of kurs.kapitel) {
  if (!k.datei) continue;
  const data = read('inhalte/' + k.datei);
  for (const t of data.aufgaben) {
    if (allIds.has(t.id)) err(`doppelte Aufgaben-ID ${t.id}`);
    allIds.add(t.id);
    checkTask({ ...t, kapitel: k.nr }, k.datei, comps);
  }
  for (const l of data.lektionen) {
    checkHm(l.hilfsmittel, `${k.datei} Lektion ${l.id}`);
    if (!l.kernidee?.text || !l.merke?.text || !l.beispiel?.schritte || !l.fehler?.length || !l.skript) err(`${k.datei} Lektion ${l.id}: Abschnitt fehlt`);
    if (l.aufgaben.length < 3 || l.aufgaben.length > 5) warn(`${k.datei} Lektion ${l.id}: ${l.aufgaben.length} Mini-Aufgaben (empfohlen 3–5)`);
    for (const r of l.aufgaben) lessonRefs.push([k.datei, l.id, r]);
  }
  for (const id of data.boss?.pool || []) lessonRefs.push([k.datei, 'Boss', id]);
  // Abdeckung: jede Kompetenz hat Aufgaben, mind. eine mit Schwierigkeit ≥ 3
  for (const c of k.kompetenzen) {
    const ts = data.aufgaben.filter((t) => t.kompetenzen.includes(c.id));
    if (!ts.length) warn(`${k.datei}: Kompetenz ${c.id} hat keine eigene Aufgabe`);
    if (!ts.some((t) => t.schwierigkeit >= 3)) warn(`${k.datei}: Kompetenz ${c.id} hat keine Aufgabe mit Schwierigkeit ≥ 3 (Generatoren können das abdecken)`);
  }
}

// Kurspaket (Klartext-Quelle, falls vorhanden)
const kpPath = process.argv[2] || 'privat/kurspaket-quelle.json';
if (existsSync(new URL(kpPath, root))) {
  const kp = read(kpPath);
  for (const t of kp.aufgaben) {
    if (allIds.has(t.id)) err(`doppelte Aufgaben-ID ${t.id}`);
    allIds.add(t.id);
    checkTask(t, 'Kurspaket', comps);
  }
  console.log(`Kurspaket: ${kp.aufgaben.length} Aufgaben geprüft`);
} else {
  console.log('Kurspaket-Quelle nicht vorhanden – Verweise auf UE-/VS-Aufgaben werden nur auf das Format geprüft.');
}
for (const [f, l, r] of lessonRefs) {
  if (/^G\d+@\d$/.test(r)) continue;
  if (!allIds.has(r) && !/^(UE|VS)-/.test(r)) err(`${f} ${l}: Verweis auf unbekannte Aufgabe ${r}`);
}
console.log(`${allIds.size} Aufgaben, ${checked} Zahlenfelder geprüft · ${errors} Fehler · ${warnings} Hinweise`);
process.exit(errors ? 1 : 0);
