# Kurzanleitung: neue Aufgaben ergänzen

Inhalte und Programmcode sind getrennt. Für neue Aufgaben änderst du nur JSON-Dateien im Ordner
`inhalte/`. Alle Felder sind in [`inhalte/SCHEMA.md`](inhalte/SCHEMA.md) beschrieben.

Am schnellsten geht es, wenn du Claude in einer neuen Sitzung bittest („Ergänze in Kapitel 2 eine
Aufgabe zu …“) und die Sicherung bzw. das GitHub-Repository mitgibst. Selbst machen geht so:

## Was du brauchst
- einen Texteditor, der JSON hervorhebt (z. B. Visual Studio Code, kostenlos)
- **Node.js** (LTS-Version von <https://nodejs.org>) für Prüfung und Release
- das komplette Projekt (Sicherungs-ZIP oder GitHub-Repository)

## Eigene Aufgabe hinzufügen (5 Schritte)

1. **Vorlage kopieren**: In `inhalte/kapitel-0X.json` im Abschnitt `"aufgaben"` eine Aufgabe vom
   gleichen Typ kopieren und direkt dahinter einfügen (Komma zwischen den Aufgaben nicht vergessen).
2. **Anpassen**:
   - `id`: neu und eindeutig, z. B. `T2.3d`. **Bestehende IDs nie ändern**, der Fortschritt hängt daran.
   - `kompetenzen`, `schwierigkeit` (1–4), `titel`, `text`, `skript` (Abschnitt und Seite)
   - `quelle`: `{ "art": "eigene", "loesung": "selbst berechnet" }`
   - `koordinaten`: Koordinatensystem bzw. positive Richtung (bei Rechen- und FKB-Aufgaben Pflicht)
   - drei `tipps`: 1. Ansatz, 2. Gleichungen, 3. Zwischenergebnis
   - `loesung`: Lösungsweg in `schritte`, Ergebnis in `ergebnis`
3. **Bei Zahlenaufgaben**: Eingangswerte in `daten`, je Feld den Rechenweg als `rechnung`
   (z. B. `"F*sind(alpha)"`) und mindestens eine unabhängige `probe` (Ausdruck, der 0 ergeben muss).
   Typische Fehlantworten mit Hinweistext unter `fehler`.
4. **Einbinden** (optional): Die ID in eine Lektion (`"aufgaben"`, 3–5 Stück) oder in den
   Kapiteltest (`"boss" → "pool"`) eintragen. Ohne Eintrag erscheint die Aufgabe beim Üben.
5. **Prüfen und Release** im Projektordner (Eingabeaufforderung bzw. Terminal):
   ```
   node tools/validate.mjs
   node tools/release.mjs
   ```
   `validate` meldet Tippfehler, falsche Verweise, Rechenfehler und fehlgeschlagene Proben.
   Erst bei **0 Fehlern** weitermachen. `release` setzt eine neue Version, damit installierte
   Apps das Update bemerken. Danach hochladen (ANLEITUNG.md, Abschnitt 7).

## Lokal ausprobieren (optional)
```
python -m http.server 8000      # oder: npx serve
```
Dann im Browser `http://localhost:8000` öffnen. Für den Test am besten in einem privaten Fenster,
damit kein alter Offline-Stand angezeigt wird.

## Originalaufgaben (Kurspaket)
Aufgaben aus Übungs- oder Vorlesungsskript gehören **nicht** in die Kapiteldateien, sondern nach
`privat/kurspaket-quelle.json` (wird nie hochgeladen). Danach:
```
node tools/validate.mjs privat/kurspaket-quelle.json
node tools/kurspaket.mjs verschluesseln
node tools/release.mjs
```
Das Passwort wird aus `privat/PASSWORT.txt` gelesen. Es bleibt gleich, deshalb müssen die Geräte
nach dem Update nichts neu eingeben. IDs: `UE-<Abschnitt>-A<Nr>` bzw. `VS-<Abschnitt>-B<Nr>`,
`quelle.ref` mit der Originalnummer. Wortlaut und Zahlen unverändert übernehmen.

Fehlt der Ordner `privat/` (z. B. in einem frischen GitHub-Klon), so stellst du ihn wieder her:
Passwort in `privat/PASSWORT.txt` schreiben, dann `node tools/kurspaket.mjs entschluesseln`.

## Neues Kapitel
1. In `inhalte/kurs.json` beim Kapitel `"datei": "kapitel-03.json"` eintragen.
   Die Kompetenzen stehen schon fest.
2. `inhalte/kapitel-03.json` mit `{ "kapitel": 3, "lektionen": [], "aufgaben": [], "boss": { "anzahl": 8, "pool": [] } }` anlegen und füllen.
3. Prüfen, Release, hochladen wie oben.

## Fachliche Checkliste je Aufgabe
- [ ] Inhalt steht so im Skript (Abschnitt und Seite im Feld `skript`), nichts dazuerfunden
- [ ] Lösung doppelt geprüft: `rechnung` und unabhängige `probe` stimmen, Validator meldet 0 Fehler
- [ ] Koordinatensystem bzw. positive Richtung angegeben, Vorzeichen passen dazu
- [ ] Einheiten im Text, in der Skizze und im Feld stimmen überein
- [ ] Quelle richtig gekennzeichnet (eigene, Übungsskript oder Vorlesungsskript mit Nummer)
