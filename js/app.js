/**
 * Gemeinsamer App-Zustand: Fortschritts-Cache, Aufgabenauswahl, Empfehlungen.
 */
import { store, setSetting } from './state/store.js';
import { computeProgress } from './state/progress.js';
import { course, tasksOfChapter, generatorsOfChapter, generatorsOfCompetence, tasksOfCompetence, getChapter } from './content/course.js';
import { instantiate } from './generators/index.js';
import { newSeed } from './generators/rng.js';
import { dayKey } from './ui/format.js';
import { shuffle } from './ui/dom.js';
import { GAME } from './config.js';

let cache = null;
let cacheKey = '';

/** Fortschritt (zwischengespeichert, neu berechnet bei neuen Ereignissen/Tageswechsel) */
export function progress() {
  const key = `${store.events.length}|${dayKey()}|${store.settings.unlockAll}|${store.settings.dailyGoalType}|${store.settings.dailyGoalXp}|${store.settings.dailyGoalMin}|${course.tasks.size}`;
  if (!cache || key !== cacheKey) {
    cache = computeProgress(store.events, course, store.settings);
    cacheKey = key;
  }
  return cache;
}

/** Letzter Lösungszeitpunkt je Aufgabe */
function lastSolved() {
  const m = new Map();
  for (const e of store.events) if (e.type === 'attempt' && e.correct) m.set(e.task, e.t);
  return m;
}

/** Ereignisse einer Aufgabe */
export function taskStatus(id) {
  let solved = false, tried = false;
  for (const e of store.events) {
    if (e.type !== 'attempt' || e.task !== id) continue;
    tried = true;
    if (e.correct) solved = true;
  }
  return { solved, tried };
}

/**
 * Aufgaben für eine Übungsrunde wählen.
 * Bevorzugt: noch nicht gelöste bzw. lange nicht gelöste Aufgaben; Generatoren liefern stets neue Werte.
 * @returns Array von Aufgaben-IDs (Generator-Instanzen als gen:Gx:seed:diff)
 */
export function pickTasks({ chapter = null, comps = null, n = 5, sources = null, genShare = 0.4, minDiff = 1 } = {}) {
  const last = lastSolved();
  let pool = chapter ? tasksOfChapter(chapter) : [...course.tasks.values()];
  if (comps) pool = pool.filter((t) => t.kompetenzen.some((c) => comps.includes(c)));
  if (sources) pool = pool.filter((t) => sources.includes(t.quelle.art));
  pool = pool.filter((t) => t.schwierigkeit >= minDiff);
  pool = shuffle(pool).sort((a, b) => (last.get(a.id) || 0) - (last.get(b.id) || 0));
  let gens = [];
  if (!sources || sources.includes('generator')) {
    gens = comps ? [...new Set(comps.flatMap((c) => generatorsOfCompetence(c)))] : chapter ? generatorsOfChapter(chapter) : [];
  }
  const nGen = gens.length ? Math.max(pool.length ? Math.round(n * genShare) : n, 0) : 0;
  const ids = pool.slice(0, n - Math.min(nGen, n)).map((t) => t.id);
  let gi = 0;
  while (ids.length < n && gens.length) {
    const g = gens[gi++ % gens.length];
    const d = g.diffs.filter((x) => x >= minDiff);
    ids.push(instantiate(g.id, newSeed(), d.length ? d[Math.floor(Math.random() * d.length)] : undefined).id);
  }
  // falls immer noch zu wenig (kleiner Pool, keine Generatoren): auffüllen
  for (const t of pool) { if (ids.length >= n) break; if (!ids.includes(t.id)) ids.push(t.id); }
  return shuffle(ids);
}

/** Kapiteltest: deckt möglichst jede Kompetenz des Kapitels ab */
export function pickBossTasks(nr) {
  const ch = getChapter(nr);
  const want = ch.boss?.anzahl || GAME.bossTaskCount;
  const poolIds = (ch.boss?.pool || []).filter((id) => course.tasks.has(id));
  const pool = shuffle(poolIds.map((id) => course.tasks.get(id)));
  const gens = generatorsOfChapter(nr);
  const chosen = [];
  for (const cid of ch.competences) {
    const t = pool.find((x) => x.kompetenzen.includes(cid) && !chosen.includes(x.id));
    if (t) chosen.push(t.id);
    else {
      const g = gens.find((x) => x.kompetenzen.includes(cid));
      if (g) chosen.push(instantiate(g.id, newSeed(), Math.max(...g.diffs.filter((d) => d <= 3))).id);
    }
    if (chosen.length >= want) break;
  }
  for (const t of pool) { if (chosen.length >= want) break; if (!chosen.includes(t.id)) chosen.push(t.id); }
  let gi = 0;
  while (chosen.length < want && gens.length) { const g = gens[gi++ % gens.length]; chosen.push(instantiate(g.id, newSeed(), 2).id); }
  return shuffle(chosen);
}

/** Erste nicht abgeschlossene Lektion (in freigeschalteten Kapiteln) */
export function nextLesson() {
  const p = progress();
  for (const ch of course.chapters) {
    if (!ch.available || !p.chapters.get(ch.nr)?.unlocked) continue;
    for (const lid of ch.lessons) if (!p.lessonsDone.has(lid)) return course.lessons.get(lid);
  }
  return null;
}

/** Empfehlung „Als Nächstes“ */
export function recommendation() {
  const p = progress();
  if (p.due.length) {
    return { kind: 'review', title: 'Wiederholung', text: `${p.due.length} Kompetenz${p.due.length === 1 ? '' : 'en'} ${p.due.length === 1 ? 'ist' : 'sind'} fällig – eine kurze Runde frischt sie auf.`, href: '#/wiederholung' };
  }
  const l = nextLesson();
  if (l) return { kind: 'lesson', title: `Lektion ${l.id}: ${l.titel}`, text: `Kapitel ${l.kapitel} · ca. ${l.dauer || 8} min`, href: `#/lektion/${l.id}` };
  for (const ch of course.chapters) {
    const cs = p.chapters.get(ch.nr);
    if (ch.available && cs?.unlocked && !cs.bossPassed) {
      return { kind: 'boss', title: `Kapiteltest ${ch.nr}: ${ch.titel}`, text: `Alle Lektionen erledigt – mit 80 % schaltest du das nächste Kapitel frei.`, href: `#/boss/${ch.nr}` };
    }
  }
  const weak = p.weaknesses[0] || [...p.comp.values()].filter((c) => course.competences.get(c.id) && getChapter(course.competences.get(c.id).kapitel)?.available).sort((a, b) => a.M - b.M)[0];
  if (weak) {
    const c = course.competences.get(weak.id);
    return { kind: 'practice', title: `Üben: ${c.titel}`, text: 'Deine schwächste Kompetenz in den verfügbaren Kapiteln.', href: `#/ueben/kompetenz/${weak.id}` };
  }
  return { kind: 'none', title: 'Alles erledigt', text: 'Neue Kapitel folgen mit dem nächsten Inhaltspaket.', href: '#/uebersicht' };
}

/** „Weiterlernen“: zuletzt besuchter Ort, sonst nächste Lektion */
export function continueTarget() {
  const loc = store.settings.lastLocation;
  if (loc && loc.href && Date.now() - (loc.t || 0) < 30 * 86400000) return loc;
  const l = nextLesson();
  if (l) return { href: `#/lektion/${l.id}`, label: `Lektion ${l.id}: ${l.titel}` };
  return { href: '#/pfad', label: 'Lernpfad öffnen' };
}

export function rememberLocation(href, label) {
  setSetting('lastLocation', { href, label, t: Date.now() });
}

/* ---------- Übungsrunden (Warteschlange) ---------- */
export const round = { title: '', ids: [], i: 0, results: [], back: '#/ueben', mode: 'normal' };
export function startRound(title, ids, back = '#/ueben') {
  Object.assign(round, { title, ids, i: 0, results: [], back, mode: 'normal' });
  location.hash = '#/runde';
}
