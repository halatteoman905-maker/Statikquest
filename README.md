# Statik-Quest

Persönliches Lernspiel zur Vorlesung **Baustatik 1 (GB-S1)**, FH Potsdam
(Vorlesungsskript Rev. 02 vom 01.09.2026). Installierbare Web-App (PWA): läuft offline auf dem
Galaxy Tab und am PC, ohne Anmeldung, Server, Werbung oder Tracking.

- **Benutzung, Hosting, Installation, Updates:** [ANLEITUNG.md](ANLEITUNG.md)
- **Neue Aufgaben ergänzen:** [AUFGABEN-ERGAENZEN.md](AUFGABEN-ERGAENZEN.md)
- **Inhaltsschema:** [inhalte/SCHEMA.md](inhalte/SCHEMA.md)
- **Fachliche Analyse, offene Fragen:** `docs/analyse.md` – nur in der privaten Sicherung, nicht im öffentlichen Repository (enthält Angaben der Originalaufgaben)

## Aufbau

```
index.html, manifest.webmanifest, sw.js   App-Hülle, PWA, Offline-Cache (Version per tools/release.mjs)
css/app.css                               Gestaltung (hell/dunkel, Schriftgröße, Tablet/PC)
inhalte/                                  ALLE Inhalte als JSON (kurs.json, kapitel-XX.json, kurspaket.enc.json)
js/config.js                              Stellschrauben: Beherrschungsmodell, XP, Standard-Einstellungen
js/state/   db.js store.js progress.js sync.js   IndexedDB mit Migrationen · Ereignisprotokoll ·
                                          Auswertung (Kompetenzen, XP, Serie, Abzeichen) · Export/Import (Merge)
js/content/ course.js schema.js crypto.js Inhalte laden und prüfen · Kurspaket (AES-GCM, PBKDF2)
js/tasks/   engine.js check.js units.js types/   Aufgaben-Engine, Zahlenprüfung mit Fehlererkennung, Typen
js/generators/                            Aufgabengeneratoren G1–G5 mit Lösung und Probe im Code
js/ui/                                    DOM-Helfer, Formeln (KaTeX), Skizzen (SVG), Zahlenfeld, Skizzenblock
js/views/                                 Start, Lernpfad, Lektion, Üben, Kapiteltest, Übersicht, Einstellungen
js/viz/                                   interaktive Visualisierungen
vendor/katex/                             KaTeX 0.16 (lokal, MIT-Lizenz)
tools/                                    validate · release · kurspaket · icons
tests/                                    Unit-, Generator- und End-to-End-Tests
privat/                                   Passwort, Kurspaket-Quelle, Skript-PDFs – NIE veröffentlichen (.gitignore)
```

Grundsätze:
- **Inhalte getrennt vom Code.** Die App liest nur `inhalte/*.json`.
- **Fortschritt = Ereignisprotokoll.** Jeder Versuch ist ein Ereignis mit eindeutiger ID. Alles
  andere (Beherrschung, XP, Serie) wird daraus berechnet. Dadurch ist der Import ein verlustfreies
  Zusammenführen, und Updates können keine Daten zerstören.
- **Datenversion** (`DATA_VERSION` in `js/config.js`): Bei Formatänderungen eine Migration in
  `js/state/db.js` ergänzen. Vor jeder Migration wird automatisch gesichert.
- Keine Abhängigkeiten zur Laufzeit, kein Build-Schritt, keine externen Server.

## Befehle (Node.js ≥ 20)

```
node tools/validate.mjs [privat/kurspaket-quelle.json]   # Inhalte prüfen und nachrechnen
node tools/kurspaket.mjs verschluesseln|entschluesseln   # Kurspaket (Passwort: privat/PASSWORT.txt)
node tools/release.mjs                                   # Offline-Cache und Version aktualisieren
node tests/progress.test.mjs                             # Fortschrittsmodell
node tests/generators.test.mjs                           # Generatoren mit vielen Zufallswerten
node tests/smoke.mjs                                     # Laden aller Module und Inhalte
node tests/e2e.mjs                                       # Browser-Tests (Playwright/Chromium)
python3 -m http.server 8000                              # lokal starten: http://localhost:8000
```

Vor jeder Veröffentlichung: `validate` → ggf. `kurspaket verschluesseln` → `release` → Tests.
