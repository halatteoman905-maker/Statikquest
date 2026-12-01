/**
 * Fortschrittsberechnung – leitet ALLE Kennzahlen aus dem Lernprotokoll ab.
 * Dadurch bleibt das Zusammenführen zweier Geräte konfliktfrei: es genügt,
 * die Protokolle zu vereinigen; alle Werte werden neu berechnet.
 *
 * Diese Datei ist DOM-frei (auch in Node-Tests nutzbar).
 */
import { MASTERY, GAME } from '../config.js';
import { dayKey } from '../ui/format.js';

const DAY = 86400000;

/** Punkte einer gelösten Aufgabe (0, wenn Lösung angezeigt oder falsch) */
export function attemptPoints(ev) {
  if (!ev.correct || ev.solution) return 0;
  const w = MASTERY.diffWeight[ev.diff] ?? 1;
  const hf = MASTERY.hintFactor[Math.min(ev.hints || 0, 3)];
  const tf = MASTERY.tryFactor(ev.tries || 1);
  const fr = typeof ev.fraction === 'number' ? ev.fraction : 1;
  return w * hf * tf * fr;
}

/** Beherrschungsstufe aus Punktestand und Nachweis */
export function levelFor(points, hasProof) {
  let lvl = 0;
  for (const L of MASTERY.levels) if (points >= L.min) lvl = L.id;
  if (lvl === 3 && !hasProof) lvl = 2;
  return lvl;
}

export function levelName(id) { return MASTERY.levels[id]?.name ?? 'Neu'; }

const decay = (dtMs) => Math.pow(0.5, dtMs / (MASTERY.halfLifeDays * DAY));

/** XP → Level und Rang */
export function levelFromXp(xp) {
  let n = 0;
  while (GAME.xpForLevel(n + 1) <= xp) n++;
  const level = n + 1;
  const cur = n === 0 ? 0 : GAME.xpForLevel(n);
  const next = GAME.xpForLevel(level);
  let rank = GAME.ranks[0].name;
  for (const r of GAME.ranks) if (level >= r.level) rank = r.name;
  return { level, rank, cur, next, into: xp - cur, need: next - cur };
}

/**
 * Hauptfunktion.
 * @param {Array} events   Lernprotokoll (beliebige Reihenfolge)
 * @param {Object} course  {chapters:[{nr, competences:[id], lessons:[id]}], competences: Map}
 * @param {Object} settings Einstellungen (Tagesziel, alles freischalten)
 * @param {number} now     Zeitpunkt (ms)
 */
export function computeProgress(events, course, settings = {}, now = Date.now()) {
  const evs = [...events].sort((a, b) => a.t - b.t);
  const comp = new Map();
  for (const id of course.competences.keys()) {
    comp.set(id, {
      id, S: 0, tLast: 0, M: 0, Mlast: 0, level: 0, peak: 0, due: false,
      attempts: 0, firstTry: 0, errors: 0, proofTimes: [],
    });
  }
  const counted = new Map(); // Schlüssel (Aufgabe/Tag) -> Anzahl gezählter Lösungen
  const daysXp = new Map();
  const daysMin = new Map();
  const solvedDays = new Set();
  const lessonsDone = new Set();
  const bossBest = new Map();
  const bossPassed = new Set();
  const errorCounts = {};
  let xp = 0, attempts = 0, firstTry = 0, studyMin = 0, solvedTotal = 0;
  let solvedNoHint = 0, genSolved = 0, conceptSolved = 0, bossPerfect = false;

  const addDay = (map, d, v) => map.set(d, (map.get(d) || 0) + v);

  for (const ev of evs) {
    const d = dayKey(ev.t);
    if (ev.type === 'attempt') {
      attempts++;
      const ok1 = ev.correct && !ev.solution && (ev.tries || 1) === 1;
      if (ok1) firstTry++;
      for (const e of ev.errs || []) errorCounts[e] = (errorCounts[e] || 0) + 1;
      const mins = Math.min(ev.dur || 0, 10 * 60000) / 60000;
      studyMin += mins; addDay(daysMin, d, mins);
      if (ev.correct && !ev.solution) {
        solvedTotal++; solvedDays.add(d);
        if (!ev.hints) solvedNoHint++;
        if (ev.gen) genSolved++;
        if (['auswahl', 'mehrfach', 'wahrfalsch', 'zuordnen', 'sortieren'].includes(ev.ttype)) conceptSolved++;
      }
      // Zählregel: gleiche Aufgabe höchstens 1×/Tag, Generator höchstens maxGenPerDay×/Tag
      const key = (ev.gen ? 'gen:' + ev.gen : ev.task) + '|' + d;
      const limit = ev.gen ? MASTERY.maxGenPerDay : 1;
      const p = attemptPoints(ev);
      let counts = false;
      if (p > 0 && (counted.get(key) || 0) < limit) {
        counted.set(key, (counted.get(key) || 0) + 1);
        counts = true;
        const gx = Math.round(p * GAME.xpPerPoint);
        xp += gx; addDay(daysXp, d, gx);
      }
      for (const cid of ev.comps || []) {
        const c = comp.get(cid);
        if (!c) continue;
        c.attempts++;
        if (ok1) c.firstTry++;
        if (!ev.correct || ev.solution || (ev.tries || 1) > 1) c.errors++;
        if (counts) {
          c.S = c.S * (c.tLast ? decay(ev.t - c.tLast) : 1) + p;
          c.tLast = ev.t;
          c.Mlast = c.S;
          if ((ev.diff || 1) >= MASTERY.masteryProofDiff && !ev.hints && !ev.solution) c.proofTimes.push(ev.t);
          const proof = c.proofTimes.some((pt) => ev.t - pt <= MASTERY.masteryProofDays * DAY);
          c.peak = Math.max(c.peak, levelFor(c.S, proof));
        }
      }
    } else if (ev.type === 'lesson') {
      if (!lessonsDone.has(ev.lesson)) {
        lessonsDone.add(ev.lesson);
        xp += GAME.xpLesson; addDay(daysXp, d, GAME.xpLesson);
      }
    } else if (ev.type === 'boss') {
      bossBest.set(ev.chapter, Math.max(bossBest.get(ev.chapter) || 0, ev.score));
      if (ev.score >= 0.999) bossPerfect = true;
      if (ev.passed && !bossPassed.has(ev.chapter)) {
        bossPassed.add(ev.chapter);
        xp += GAME.xpBossPass; addDay(daysXp, d, GAME.xpBossPass);
      }
    } else if (ev.type === 'study') {
      studyMin += ev.min || 0; addDay(daysMin, d, ev.min || 0);
    }
  }

  // Aktueller Stand je Kompetenz
  for (const c of comp.values()) {
    c.M = c.tLast ? c.S * decay(now - c.tLast) : 0;
    const proof = c.proofTimes.some((pt) => now - pt <= MASTERY.masteryProofDays * DAY);
    c.level = levelFor(c.M, proof);
    c.hasProof = proof;
    const stale = c.tLast && (now - c.tLast >= MASTERY.reviewAfterDays * DAY) && c.M < MASTERY.reviewDropFactor * c.Mlast;
    c.due = c.peak > c.level || (c.level >= 1 && !!stale);
    c.share = Math.min(1, c.M / MASTERY.readinessFull);
  }

  // Kapitel
  const chapters = new Map();
  let prevPassed = true;
  for (const ch of course.chapters) {
    const cs = ch.competences.map((id) => comp.get(id)).filter(Boolean);
    const mastery = cs.length ? cs.reduce((s, c) => s + c.share, 0) / cs.length : 0;
    const done = ch.lessons.filter((l) => lessonsDone.has(l)).length;
    const unlocked = settings.unlockAll || ch.nr === course.chapters[0].nr || prevPassed;
    chapters.set(ch.nr, {
      nr: ch.nr, mastery, lessonsDone: done, lessonsTotal: ch.lessons.length,
      bossBest: bossBest.get(ch.nr) || 0, bossPassed: bossPassed.has(ch.nr), unlocked,
      levels: [0, 1, 2, 3].map((l) => cs.filter((c) => c.level === l).length),
    });
    prevPassed = bossPassed.has(ch.nr);
  }

  // Tagesziel und Serie
  const today = dayKey(now);
  const goalType = settings.dailyGoalType || 'xp';
  const goal = goalType === 'xp' ? (settings.dailyGoalXp || 50) : (settings.dailyGoalMin || 20);
  const dayValue = (d) => (goalType === 'xp' ? daysXp.get(d) || 0 : daysMin.get(d) || 0);
  let goalDays = 0;
  for (const d of new Set([...daysXp.keys(), ...daysMin.keys()])) if (dayValue(d) >= goal) goalDays++;
  let streak = 0;
  {
    let t = now;
    if (!solvedDays.has(dayKey(t))) t -= DAY; // heute noch nichts – Serie läuft bis gestern
    while (solvedDays.has(dayKey(t))) { streak++; t -= DAY; }
  }

  const all = [...comp.values()];
  const readiness = all.length ? all.reduce((s, c) => s + c.share, 0) / all.length : 0;
  const weaknesses = all
    .filter((c) => c.attempts >= 2)
    .map((c) => ({ ...c, rate: c.errors / c.attempts }))
    .filter((c) => c.rate > 0.25 || c.level < 2)
    .sort((a, b) => b.rate - a.rate || a.M - b.M)
    .slice(0, 5);
  const due = all.filter((c) => c.due);

  const lv = levelFromXp(xp);
  const stats = {
    xp, ...lv, attempts, firstTry, accuracy: attempts ? firstTry / attempts : 0,
    studyMin, solvedTotal, solvedNoHint, genSolved, conceptSolved, streak, goalDays, bossPerfect,
    errorCounts, readiness,
    today: { xp: daysXp.get(today) || 0, min: daysMin.get(today) || 0, goal, goalType, value: dayValue(today) },
  };
  return { comp, chapters, lessonsDone, bossPassed, due, weaknesses, stats, badges: computeBadges(stats, bossPassed) };
}

/** Abzeichen – rein aus Kennzahlen abgeleitet */
export const BADGES = [
  { id: 'erste', name: 'Erste Lösung', desc: 'Erste Aufgabe gelöst', test: (s) => s.solvedTotal >= 1 },
  { id: 'zehn-ohne-tipp', name: 'Ohne Netz', desc: '10 Aufgaben ohne Tipp gelöst', test: (s) => s.solvedNoHint >= 10 },
  { id: 'fuenfzig', name: 'Fleißig', desc: '50 Aufgaben gelöst', test: (s) => s.solvedTotal >= 50 },
  { id: 'serie-3', name: 'Dranbleiben', desc: '3 Tage in Folge geübt', test: (s) => s.streak >= 3 },
  { id: 'serie-7', name: 'Eine Woche', desc: '7 Tage in Folge geübt', test: (s) => s.streak >= 7 },
  { id: 'ziel-5', name: 'Zielstrebig', desc: 'Tagesziel an 5 Tagen erreicht', test: (s) => s.goalDays >= 5 },
  { id: 'generator-25', name: 'Zahlenmühle', desc: '25 Generator-Aufgaben gelöst', test: (s) => s.genSolved >= 25 },
  { id: 'konzept-20', name: 'Verstanden', desc: '20 Verständnisfragen gelöst', test: (s) => s.conceptSolved >= 20 },
  { id: 'boss-1', name: 'Erster Kapiteltest', desc: 'Einen Kapiteltest bestanden', test: (s, b) => b.size >= 1 },
  { id: 'boss-perfekt', name: 'Fehlerfrei', desc: 'Einen Kapiteltest mit 100 % abgeschlossen', test: (s) => s.bossPerfect },
];

function computeBadges(stats, bossPassed) {
  return BADGES.map((b) => ({ ...b, on: !!b.test(stats, bossPassed) }));
}
