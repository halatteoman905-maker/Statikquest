/**
 * Register der Zufallsgeneratoren. Eine Generator-Instanz ist durch
 * (Generator-ID, Startwert, Schwierigkeit) eindeutig und reproduzierbar.
 *
 * Jede erzeugte Aufgabe enthält `probe`: Residuen unabhängiger Kontrollgleichungen.
 * instantiate() verwirft eine Aufgabe, deren Probe nicht aufgeht (Sicherheitsnetz),
 * und nimmt dann den nächsten Startwert.
 */
import { mulberry32, newSeed } from './rng.js';
import { G1, G2, G3, G5 } from './kraefte.js';
import { G4 } from './einheiten.js';
import { G6 } from './momente.js';
import { G7 } from './schwerpunkt.js';
import { G8 } from './auflager.js';
import { G9, G10 } from './schnittgroessen.js';
import { G11, G12 } from './rahmen.js';
import { G13, G14, G15, G16, G17, G18 } from './spannungen.js';

export const GENERATORS = { G1, G2, G3, G4, G5, G6, G7, G8, G9, G10, G11, G12, G13, G14, G15, G16, G17, G18 };

const PROBE_TOL = 1e-6;

export function probeOk(task) {
  if (!Array.isArray(task.probe) || !task.probe.length) return false;
  return task.probe.every((r) => Number.isFinite(r) && Math.abs(r) < PROBE_TOL * 1000) &&
    (task.felder || []).every((f) => Number.isFinite(f.wert));
}

export function instantiate(gid, seed = newSeed(), diff) {
  const g = GENERATORS[gid];
  if (!g) return null;
  for (let k = 0; k < 20; k++) {
    const sd = seed + k;
    const rnd = mulberry32(sd);
    const d = diff && g.diffs.includes(diff) ? diff : g.diffs[Math.floor(rnd() * g.diffs.length)];
    const body = g.generate(rnd, d);
    if (!probeOk(body)) { console.warn(`Generator ${gid}: Probe nicht erfüllt (Startwert ${sd}) – nächster Wert`); continue; }
    return {
      ...body,
      id: `gen:${gid}:${sd}:${d}`,
      gen: { id: gid, seed: sd, diff: d },
      kapitel: g.kapitel,
      kompetenzen: body.kompetenzen || g.kompetenzen,
      schwierigkeit: d,
      quelle: { art: 'generator', loesung: 'im Code berechnet und per Probe kontrolliert' },
    };
  }
  throw new Error(`Generator ${gid} liefert keine gültige Aufgabe`);
}
