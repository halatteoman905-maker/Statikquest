/**
 * Test des Beherrschungsmodells (DOM-frei): Punkte, Zerfall, Stufen, Nachweis für
 * „Gemeistert“, Wiederholung fällig, Serie, Zählregel je Tag, Kapitel-Freischaltung.
 * Aufruf: node tests/progress.test.mjs
 */
import { computeProgress, attemptPoints } from '../js/state/progress.js';

const DAY = 86400000;
const course = {
  chapters: [{ nr: 1, competences: ['A', 'B'], lessons: ['L1'] }, { nr: 2, competences: ['C'], lessons: ['L2'] }],
  competences: new Map([['A', {}], ['B', {}], ['C', {}]]),
};
let n = 0, fail = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const att = (t, o) => ({ id: 'e' + Math.random(), type: 'attempt', t, task: o.task || 'T' + Math.random(), comps: o.comps || ['A'], diff: o.diff || 2, correct: o.correct ?? true, tries: o.tries || 1, hints: o.hints || 0, solution: !!o.solution, gen: o.gen || null, errs: o.errs || [], fraction: 1, dur: 60000 });
const t0 = Date.UTC(2026, 10, 2, 10);

ok(attemptPoints(att(t0, { diff: 3 })) === 3, 'Schwierigkeit 3 ohne Tipp = 3 Punkte');
ok(attemptPoints(att(t0, { diff: 4, hints: 2 })) === 2, 'Schwierigkeit 4 mit 2 Tipps = 2 Punkte');
ok(attemptPoints(att(t0, { diff: 4, solution: true })) === 0, 'Lösung angezeigt = 0 Punkte');
ok(Math.abs(attemptPoints(att(t0, { diff: 2, tries: 2 })) - 1.4) < 1e-9, 'zweiter Versuch = 70 %');

// Stufen und Nachweis
let ev = [1, 2, 3, 4, 5].map((k) => att(t0 + k * 1000, { diff: 2 }));
let p = computeProgress(ev, course, {}, t0 + DAY);
ok(p.comp.get('A').level === 2, `5×2 Punkte → Stufe „Sicher“ (M=${p.comp.get('A').M.toFixed(2)})`);
ev = [...ev, att(t0 + 9000, { diff: 3 }), att(t0 + 9500, { diff: 2 })];
p = computeProgress(ev, course, {}, t0 + DAY);
ok(p.comp.get('A').level === 3, '≥ 12 Punkte + schwere Aufgabe ohne Tipp → „Gemeistert“');
const noProof = [1, 2, 3, 4, 5, 6, 7].map((k) => att(t0 + k, { diff: 2 }));
ok(computeProgress(noProof, course, {}, t0 + DAY).comp.get('A').level === 2, 'ohne schwere Aufgabe bleibt es bei „Sicher“');

// Zerfall und Wiederholung
p = computeProgress(ev, course, {}, t0 + 60 * DAY);
ok(p.comp.get('A').level < 3 && p.comp.get('A').due, `nach 60 Tagen abgesunken und zur Wiederholung fällig (M=${p.comp.get('A').M.toFixed(2)})`);
ok(p.due.some((c) => c.id === 'A'), 'fällige Kompetenz erscheint in der Liste');

// Zählregel: gleiche Aufgabe nur 1×/Tag
const same = [1, 2, 3].map((k) => att(t0 + k, { task: 'X', diff: 2 }));
ok(Math.abs(computeProgress(same, course, {}, t0 + 1000).comp.get('A').M - 2) < 0.01, 'dieselbe Aufgabe zählt nur einmal pro Tag');
const gens = [1, 2, 3, 4, 5].map((k) => att(t0 + k, { task: 'gen:G1', gen: 'G1', diff: 1 }));
ok(Math.abs(computeProgress(gens, course, {}, t0 + 1000).comp.get('A').M - 3) < 0.01, 'Generator zählt höchstens 3× pro Tag');

// Serie
const streakEv = [0, 1, 2].map((d) => att(t0 + d * DAY, {}));
ok(computeProgress(streakEv, course, {}, t0 + 2 * DAY + 3600000).stats.streak === 3, '3 Tage in Folge → Serie 3');
ok(computeProgress(streakEv, course, {}, t0 + 3 * DAY + 3600000).stats.streak === 3, 'heute noch nichts gelöst → Serie läuft bis gestern weiter');
ok(computeProgress(streakEv, course, {}, t0 + 5 * DAY).stats.streak === 0, 'Lücke → Serie 0');

// Freischaltung
const boss = { id: 'b', type: 'boss', t: t0, chapter: 1, score: 0.85, passed: true };
ok(!computeProgress([], course, {}, t0).chapters.get(2).unlocked, 'Kapitel 2 anfangs gesperrt');
ok(computeProgress([boss], course, {}, t0).chapters.get(2).unlocked, 'nach bestandenem Test 1 freigeschaltet');
ok(computeProgress([], course, { unlockAll: true }, t0).chapters.get(2).unlocked, 'Einstellung „alles freischalten“ wirkt');
ok(computeProgress([boss], course, {}, t0).stats.xp === 100, 'bestandener Kapiteltest gibt 100 XP');

// Zusammenführen: Reihenfolge der Ereignisse egal
const a = [att(t0, {}), att(t0 + DAY, { diff: 3 })];
const b1 = computeProgress([...a].reverse(), course, {}, t0 + 2 * DAY), b2 = computeProgress(a, course, {}, t0 + 2 * DAY);
ok(b1.stats.xp === b2.stats.xp && b1.comp.get('A').M === b2.comp.get('A').M, 'Ergebnis unabhängig von der Reihenfolge (wichtig für den Import)');

console.log(`${n - fail}/${n} bestanden`);
process.exit(fail ? 1 : 0);
