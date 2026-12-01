/**
 * Generator-Test: jeder Generator × jede Schwierigkeit × viele Startwerte.
 * Prüft Schema, Probe (Residuen), endliche Werte, Text ohne NaN/undefined,
 * und dass der Sollwert die eigene Prüfung besteht.
 * Aufruf: node tests/generators.test.mjs [Anzahl]
 */
import { GENERATORS, instantiate, probeOk } from '../js/generators/index.js';
import { validateTask } from '../js/content/schema.js';
import { checkField } from '../js/tasks/check.js';

const N = Number(process.argv[2] || 3000);
let fails = 0, total = 0;
const ranges = {};
for (const g of Object.values(GENERATORS)) {
  for (const d of g.diffs) {
    for (let i = 0; i < N; i++) {
      const seed = 1000 + i * 7919;
      total++;
      let t;
      try { t = instantiate(g.id, seed, d); } catch (e) { fails++; console.error(g.id, d, seed, e.message); continue; }
      const errs = validateTask(t);
      if (errs.length) { fails++; console.error(g.id, d, seed, 'Schema:', errs); continue; }
      if (!probeOk(t)) { fails++; console.error(g.id, d, seed, 'Probe', t.probe); continue; }
      const txt = JSON.stringify([t.text, t.tipps, t.loesung, t.titel]);
      if (/NaN|undefined|Infinity/.test(txt)) { fails++; console.error(g.id, d, seed, 'Text enthält NaN/undefined'); continue; }
      for (const f of t.felder || []) {
        const r = checkField(f, f.wert, f.einheit);
        if (!r.ok) { fails++; console.error(g.id, d, seed, 'Sollwert besteht Prüfung nicht', f); }
        const k = `${g.id}/${d}/${f.id}`;
        ranges[k] = ranges[k] || [Infinity, -Infinity];
        ranges[k][0] = Math.min(ranges[k][0], f.wert); ranges[k][1] = Math.max(ranges[k][1], f.wert);
        if (Math.abs(f.wert) > 1e5) { fails++; console.error(g.id, d, seed, 'unplausibel großer Wert', f.id, f.wert); }
      }
    }
  }
}
console.log('Wertebereiche:');
for (const [k, [a, b]] of Object.entries(ranges)) console.log(`  ${k.padEnd(14)} ${a.toFixed(3)} … ${b.toFixed(3)}`);
console.log(`${total} Aufgaben erzeugt, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
