/**
 * Zentrale Konfiguration von Statik-Quest.
 * Alle Schwellen und Gewichte des Beherrschungsmodells stehen bewusst hier,
 * damit sie nachvollziehbar und leicht anpassbar sind.
 */

/** App-Version – wird von tools/release.mjs zusammen mit sw.js hochgezählt. */
export const APP_VERSION = '1.4.0';

/** Version des gespeicherten Datenformats (IndexedDB + Exportdatei). */
export const DATA_VERSION = 1;

/** Beherrschungsmodell */
export const MASTERY = {
  // Punkte je gelöster Aufgabe = Schwierigkeitsgewicht × Tipp-Faktor × Versuchs-Faktor
  diffWeight: { 1: 1, 2: 2, 3: 3, 4: 4 },
  hintFactor: [1, 0.75, 0.5, 0.25],       // 0, 1, 2, 3 genutzte Tipps
  tryFactor: (tries) => (tries <= 1 ? 1 : tries === 2 ? 0.7 : 0.5),
  // Punkte verfallen exponentiell: nach halfLifeDays zählt eine Lösung nur noch halb
  halfLifeDays: 30,
  // Stufen-Schwellen (Punkte nach Zerfall)
  levels: [
    { id: 0, name: 'Neu', min: 0 },
    { id: 1, name: 'Geübt', min: 2 },
    { id: 2, name: 'Sicher', min: 6 },
    { id: 3, name: 'Gemeistert', min: 12 },
  ],
  // „Gemeistert“ zusätzlich nur mit mind. einer Aufgabe ab dieser Schwierigkeit
  // ohne Tipp/Lösung innerhalb der letzten masteryProofDays Tage
  masteryProofDiff: 3,
  masteryProofDays: 60,
  // Gleiche Aufgabe zählt höchstens einmal pro Tag; Generator höchstens maxGenPerDay-mal
  maxGenPerDay: 3,
  // Wiederholung fällig, wenn Stufe gesunken ist oder seit reviewAfterDays nicht geübt
  // und die Punkte unter reviewDropFactor × Punktestand nach letzter Übung liegen
  reviewAfterDays: 7,
  reviewDropFactor: 0.8,
  // Klausurbereitschaft: Punkte je Kompetenz gedeckelt auf diesen Wert = 100 %
  readinessFull: 12,
};

/** Spielelemente */
export const GAME = {
  xpPerPoint: 10,          // XP = Punkte × 10
  xpLesson: 15,            // einmalig je abgeschlossener Lektion
  xpBossPass: 100,         // einmalig je bestandenem Kapiteltest
  bossPassRatio: 0.8,      // Kapiteltest bestanden ab 80 %
  bossTaskCount: 8,
  reviewTaskCount: 5,
  // Level n benötigt insgesamt 100·n·(n+1)/2 XP (1: 100, 2: 300, 3: 600 …)
  xpForLevel: (n) => 50 * n * (n + 1),
  ranks: [
    { level: 1, name: 'Erstsemester' },
    { level: 3, name: 'Kräfte-Kenner' },
    { level: 6, name: 'Gleichgewichts-Profi' },
    { level: 10, name: 'Tragwerksplanung (Junior)' },
    { level: 15, name: 'Tragwerksplanung' },
    { level: 21, name: 'Prüfstatik' },
  ],
};

/** Standard-Einstellungen */
export const DEFAULT_SETTINGS = {
  theme: 'auto',            // 'auto' | 'hell' | 'dunkel'
  fontScale: 1,             // 0.9 … 1.4
  sound: true,
  animations: true,
  unlockAll: false,
  dailyGoalType: 'xp',      // 'xp' | 'min'
  dailyGoalXp: 50,
  dailyGoalMin: 20,
  penOnly: false,           // Skizzenblock: nur Stift zeichnet (Handballen-Schutz)
  lastLocation: null,       // für „Weiterlernen“
  examDate: '',             // optional (für spätere Klausur-Countdown-Funktion)
};
