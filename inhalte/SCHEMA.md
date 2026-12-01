# Inhaltsschema von Statik-Quest

Alle Lerninhalte stehen in JSON-Dateien im Ordner `inhalte/`. Der Programmcode (`js/`) enthält
**keine** Inhalte. Neue Aufgaben, Lektionen oder Kapitel brauchen deshalb keine Programmänderung.

| Datei | Inhalt |
|---|---|
| `kurs.json` | Kapitelliste, Kompetenzen, Verweis auf die Kapiteldateien |
| `kapitel-01.json`, `kapitel-02.json`, … | Lektionen, eigene Aufgaben und Kapiteltest eines Kapitels |
| `kurspaket.enc.json` | **verschlüsselte** Originalaufgaben aus Übungs- und Vorlesungsskript (Quelle: `privat/kurspaket-quelle.json`, wird nie veröffentlicht) |

Geprüft wird alles mit `node tools/validate.mjs` (Abschnitt 11).

---

## 1 Textformat (in allen Textfeldern)

| Schreibweise | Ergebnis |
|---|---|
| `$F_x = F \sin\alpha$` | Formel im Text (KaTeX/LaTeX) |
| `$$ \sum F_z = 0 $$` | abgesetzte Formel |
| `**fett**`, `*kursiv*` | Hervorhebung |
| Leerzeile | neuer Absatz |
| `- Punkt` | Aufzählung |
| `1. Punkt` | nummerierte Liste |
| `\| a \| b \|` (je Zeile) | Tabelle, erste Zeile = Kopfzeile, Trennzeile `\|---\|---\|` optional |

Hinweise:
- In JSON muss jeder Backslash verdoppelt werden: `"$\\alpha$"`.
- Dezimalkomma in Formeln mit geschweiften Klammern: `$5{,}20\\,\\text{m}$` (sonst setzt KaTeX ein Leerzeichen nach dem Komma).
- Einheiten in Formeln mit `\\text{kN}`, Abstand davor `\\,`.
- HTML wird **nicht** ausgewertet (aus Sicherheitsgründen maskiert).

## 2 `kurs.json`

```json
{
  "version": "2026-12-01",
  "quelle": "Vorlesungsskript Baustatik 1 (GB-S1), FH Potsdam, Rev. 02 vom 01.09.2026",
  "kapitel": [
    {
      "nr": 1, "titel": "Grundlagen", "seiten": "S. 1–18", "datei": "kapitel-01.json",
      "kompetenzen": [ { "id": "K1.1", "titel": "Aufgaben und Nachweise … zuordnen (GZT/GZG)" } ]
    }
  ]
}
```

- `hilfsmittel` (oben): Titel, Stand und Anhänge des **Klausur-Hilfsmittels**
  (`"anhaenge": { "A8": "Zentrale und allgemeine Kräftesysteme", … }`).
- Kompetenzen können Verweise ins Hilfsmittel tragen (Abschnitt 5.4):
  `{ "id": "K2.1", "titel": "…", "hilfsmittel": [ { "anhang": "A8", "seite": "1", "inhalt": "Resultierende rechnerisch …" } ] }`
- `datei: null` → Kapitel ist angelegt, aber noch ohne Inhalte (die App zeigt „noch keine Lektionen enthalten“).
- Kompetenz-IDs `K<Kapitel>.<laufende Nr>` sind **dauerhaft**: Der Lernfortschritt hängt an ihnen.
  Niemals umbenennen oder neu vergeben, nur ergänzen.

## 3 Kapiteldatei `kapitel-XX.json`

```json
{
  "kapitel": 1,
  "lektionen": [ … ],
  "aufgaben":  [ … ],
  "boss": { "anzahl": 8, "pool": ["T1.1b", "T1.2e", "…"] }
}
```

- `boss.pool`: Aufgaben-IDs für den Kapiteltest. Gezogen werden `anzahl` Aufgaben (Standard 8), möglichst
  je Kompetenz eine; fehlt eine Kompetenz im Pool, springt ein Generator ein. Bestanden ab 80 % → nächstes Kapitel frei.

## 4 Lektion

```json
{
  "id": "L1.2", "titel": "Vom Bauwerk zum statischen System", "dauer": 8,
  "skript": { "abschnitt": "1.1.2", "seite": "3–6" },
  "kernidee": { "text": "…", "skizze": { … }, "viz": { "id": "kraftzerlegung" } },
  "merke":    { "text": "…" },
  "beispiel": { "titel": "…", "text": "…", "skizze": { … }, "schritte": ["…", "…"], "ergebnis": "…" },
  "fehler":   [ { "falsch": "typischer Irrtum", "richtig": "Richtigstellung" } ],
  "aufgaben": ["T1.2a", "G1@1", "UE-1.1-A1", "T1.2b"]
}
```

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `id` | ja | `L<Kapitel>.<Nr>`, dauerhaft (Fortschritt „Lektion abgeschlossen“) |
| `dauer` | ja | geschätzte Minuten |
| `skript` | ja | Verweis `{abschnitt, seite}` ins Vorlesungsskript |
| `kernidee`, `merke`, `beispiel`, `fehler` | ja | die vier Lernabschnitte |
| `skizze` | nein | Skizze nach Abschnitt 9 |
| `viz` | nein | interaktive Visualisierung (Abschnitt 10) |
| `hilfsmittel` | nein | Verweise ins Klausur-Hilfsmittel (Abschnitt 5.4), erscheinen als „In der Klausur nachschlagen“ |
| `aufgaben` | ja | 3–5 Mini-Aufgaben (Verweise, Abschnitt 5.3) |

## 5 Aufgabe – gemeinsame Felder

```json
{
  "id": "T1.2b",
  "typ": "zahl",
  "kompetenzen": ["K1.2"],
  "schwierigkeit": 2,
  "quelle": { "art": "eigene", "loesung": "selbst berechnet" },
  "titel": "Stützweite bestimmen",
  "text": "Aufgabentext …",
  "koordinaten": "x nach rechts, z nach unten; positive Kräfte in Achsrichtung.",
  "skizze": { … },
  "tipps": ["Stufe 1: Ansatz", "Stufe 2: Gleichungen", "Stufe 3: Zwischenergebnis"],
  "loesung": { "text": "…", "schritte": ["…"], "ergebnis": "…", "skizze": { … } },
  "skript": { "abschnitt": "1.1.2, Abb. 1-4", "seite": "6" }
}
```

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `id` | ja | eindeutig und **dauerhaft** (Fortschritt hängt daran). Eigene: `T<Kap>.<Lektion><Buchstabe>` |
| `typ` | ja | `zahl`, `auswahl`, `mehrfach`, `wahrfalsch`, `zuordnen`, `sortieren`, `fkb`, `schritte`, `diagramm` |
| `kompetenzen` | ja | eine oder mehrere Kompetenz-IDs aus `kurs.json` |
| `schwierigkeit` | ja | 1 leicht … 4 schwer. Gewicht für die Beherrschung; „Gemeistert“ braucht eine Aufgabe ≥ 3 ohne Tipp |
| `quelle.art` | ja | `eigene` · `uebungsskript` · `vorlesungsskript` · (`generator` nur intern) |
| `quelle.ref` | bei Skript-Aufgaben | Originalnummer, z. B. `"Übungsskript 1.1 A.2"` |
| `quelle.loesung` | nein | Herkunft der Lösung, z. B. `"selbst berechnet"`, `"Ergebnis laut Skript"` |
| `koordinaten` | bei Rechen-/FKB-Aufgaben | Koordinatensystem bzw. positive Richtung – **immer angeben** |
| `skizze` | nein | Skizze neben dem Aufgabentext |
| `daten` | nein | Eingangswerte als Zahlen; werden vom Prüfer in `rechnung`/`probe` verwendet |
| `tipps` | ja | gestufte Tipps; empfohlen genau drei: Ansatz → Gleichungen → Zwischenergebnis |
| `loesung` | ja | Musterlösung: `text` und/oder `schritte` (Liste), optional `ergebnis`, `skizze` |
| `skript` | ja | Verweis `{abschnitt, seite}` |
| `feedbackRichtig` | nein | Zusatztext, wenn richtig gelöst |
| `hilfsmittel` | nein | Verweise ins Klausur-Hilfsmittel; ohne Angabe gelten die der Kompetenzen (Abschnitt 5.4) |

### 5.1 Herkunft und Kennzeichnung
- `eigene` → Abzeichen „Eigene Aufgabe“ (in `kapitel-XX.json`).
- `uebungsskript`, `vorlesungsskript` → Abzeichen mit Originalnummer. Diese Aufgaben stehen
  **nur** in `privat/kurspaket-quelle.json` und werden verschlüsselt ausgeliefert.
- Generator-Aufgaben entstehen im Code (`js/generators/`), Abzeichen „Generator“.

### 5.2 ID-Regeln
- Eigene Aufgaben: `T1.2b` (Kapitel 1, Lektion 2, Aufgabe b).
- Kurspaket: `UE-<Abschnitt>-A<Nr>` (Übungsskript), `VS-<Abschnitt>-B<Nr>` (Vorlesungsskript).
  Das Präfix `UE-`/`VS-` kennzeichnet sie als Kurspaket-Aufgaben (gesperrt ohne Passwort).

### 5.3 Verweise in Lektionen
| Verweis | Bedeutung |
|---|---|
| `"T1.2b"` | eigene Aufgabe |
| `"UE-1.1-A2"` | Kurspaket-Aufgabe (ohne Passwort als „gesperrt“ angezeigt und übersprungen) |
| `"G3@2"` | Generator G3 mit Schwierigkeit 2 – bei jedem Aufruf neue Zahlen |

### 5.4 Verweise ins Klausur-Hilfsmittel
```json
"hilfsmittel": [ { "anhang": "A8", "seite": "2", "inhalt": "orthogonale Zerlegung: $F_x = R\\sin\\alpha$ …" } ]
```
- `anhang`: Schlüssel aus `kurs.json` → `hilfsmittel.anhaenge` (`A1` … `A10`, `BT` = Bautabellen-Auszüge).
- `seite`: Seitenzahl **innerhalb des Anhangs** (im Hilfsmittel unten rechts), als Text.
- `inhalt`: kurz, was dort steht (Textformat, Formeln erlaubt).
- Reihenfolge der Auswahl: Angabe an der Aufgabe bzw. Lektion → sonst die Verweise ihrer Kompetenzen.
  Generator- und Kurspaket-Aufgaben bekommen ihre Verweise so automatisch.
- Aufgaben zeigen den Kurzverweis „Hilfsmittel A8 S. 2“, Lektionen die ausführliche Liste.

## 6 Aufgabentypen

### 6.1 `zahl` – Zahlenwert mit Einheit
```json
"felder": [
  {
    "id": "leff", "label": "l_{eff}", "dim": "laenge", "einheit": "m",
    "wert": 5.5,
    "rechnung": "ln + 2*min(0.5*h, 0.5*t)",
    "tol": { "rel": 0.01, "abs": 0.005 },
    "stellen": 2,
    "fehler": [
      { "wert": 5.2, "typ": "typisch", "text": "Das ist die lichte Weite …" }
    ]
  }
],
"probe": ["leff - ln - 0.15 - 0.15"]
```

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `id` | ja | eindeutig in der Aufgabe; Name in `rechnung`/`probe` |
| `label` | ja | Beschriftung als LaTeX (ohne `$`) |
| `dim` | ja | Größenart (Tabelle unten) – bestimmt die wählbaren Einheiten |
| `einheit` | ja | Einheit von `wert` |
| `wert` | ja | Sollwert (Zahl, Punkt als Dezimaltrenner) |
| `rechnung` | empfohlen | Rechenweg als Ausdruck mit `daten` und früheren Feldern; der Prüfer rechnet nach |
| `tol` | nein | Toleranz. Standard: `rel` 1 %; nahe null absolut (Winkel 0,5°, Wert 0 → 0,01, sonst höchstens 1 % des Werts) |
| `stellen` | nein | Nachkommastellen in der Lösungsanzeige (sonst automatisch) |
| `fehler` | nein | typische Fehlantworten mit gezieltem Hinweis; `typ` für die Fehlerstatistik (Abschnitt 7) |

`probe`: Liste unabhängiger Kontrollen (Ausdrücke, die **0** ergeben müssen), z. B. Momente um einen
anderen Punkt. Sie werden nur vom Prüfer ausgewertet, nicht in der App angezeigt.

Ausdrücke (`rechnung`, `probe`) in JavaScript-Schreibweise: `+ - * /`, Potenz `**` (nicht `^`), Klammern,
`sqrt`, `abs`, `min`, `max`, `pow`, `hypot`, `PI`, Winkelfunktionen in Grad `sind`, `cosd`, `tand`,
`asind`, `acosd`, `atand`, `atan2d(y, x)`.

Automatisch erkannte Fehler (ohne Eintrag in `fehler`): falsches Vorzeichen, Komplementwinkel
bzw. 180°-Fehler, Einheitenfehler um Faktor 10ⁿ, Faktor 2.

Größenarten (`dim`) und Einheiten:

| `dim` | Einheiten |
|---|---|
| `kraft` | N, kN, MN |
| `laenge` | mm, cm, m |
| `moment` | Nmm, Nm, kNcm, kNm |
| `spannung` | N/mm², MPa, kN/cm² |
| `streckenlast` | N/m, kN/m |
| `flaechenlast` | N/m², kN/m² |
| `flaeche` | mm², cm², m² |
| `volumen` | cm³, dm³, m³ |
| `masse` | g, kg, t |
| `dichte` | kg/m³, g/cm³, t/m³ |
| `wichte` | N/m³, kN/m³ |
| `beschleunigung` | m/s² |
| `winkel` | ° |
| `temperatur` | K |
| `traegheit` | mm⁴, cm⁴, m⁴ |
| `widerstand` | mm³, cm³, m³ |
| `prozent` | % |
| `ohne`, `anzahl` | – |

### 6.2 `auswahl` – eine richtige Antwort (Tasten 1–4)
```json
"optionen": [
  { "text": "Leistungsphasen 1 bis 5", "richtig": true },
  { "text": "Leistungsphasen 1 bis 9", "feedback": "LPH 6–9 sind nicht markiert.", "fehlertyp": "auswahl" }
],
"mischen": true
```
Genau eine Option mit `richtig: true`. `feedback` erscheint, wenn diese falsche Option gewählt wird.
`mischen: false` hält die Reihenfolge fest (z. B. bei „alle oben genannten“).

### 6.3 `mehrfach` – mehrere richtige Antworten
Wie `auswahl`, aber beliebig viele `richtig: true` (mindestens eine). Teilpunkte nach Anteil.

### 6.4 `wahrfalsch` – wahr/falsch mit Begründung (Tasten W/F, 1–4)
```json
"aussage": "Der Nachweis der Durchbiegung gehört zum GZT.",
"richtig": false,
"begruendungen": [
  { "text": "Verformungen gehören zum GZG.", "richtig": true },
  { "text": "Große Durchbiegungen führen immer zum Einsturz.", "feedback": "…" }
],
"feedbackFalsch": "optional: Text bei falscher wahr/falsch-Wahl"
```

### 6.5 `zuordnen` – Paare bilden (Tippen links, dann rechts)
```json
"paare": [ { "links": "Bauherr/in", "rechts": "Aufgabenstellung" } ]
```
Mindestens 2 Paare; die rechte Spalte wird gemischt.

### 6.6 `sortieren` – Reihenfolge herstellen (ziehen oder ▲/▼)
```json
"elemente": ["Grundlagenermittlung", "Vorplanung", "Entwurfsplanung"]
```
In der **richtigen** Reihenfolge angeben; die App mischt.

### 6.7 `fkb` – Freikörperbild-Baukasten
```json
"szene": { "breite": 460, "hoehe": 280, "elemente": [ … ] },
"punkte":  [ { "id": "S", "bei": [230, 155], "name": "Schwerpunkt S" } ],
"palette": [
  { "id": "G", "label": "G", "art": "last", "modus": "weg" },
  { "id": "N", "label": "N (Boden auf Kiste)", "art": "reakt", "modus": "zu" },
  { "id": "K", "label": "K (Kiste auf Boden)", "art": "neutral", "modus": "weg" }
],
"erwartet": [
  { "punkt": "S", "labels": ["G"], "winkel": 90,
    "hinweis": "Es fehlt die Gewichtskraft …", "richtungText": "G wirkt senkrecht nach unten." },
  { "punkt": "A", "labels": ["Ah"], "winkel": 0, "achse": true }
],
"richtungen": [210],
"extraText": "Erklärung, warum überzählige Kräfte nicht dazugehören."
```
- `szene`: Skizze (Abschnitt 9) **ohne** die gesuchten Kräfte; `punkte` = antippbare Angriffspunkte.
- `palette`: Kräfte zum Platzieren (Farbe nach `art`, Abschnitt 9.1); Ablenker sind erlaubt.
- `erwartet`: Was richtig ist. `winkel` in Bildschirmgrad (0° rechts, 90° unten, 180° links,
  270° oben), Toleranz ±10°. `achse: true` = nur die Wirkungslinie zählt (unbekannte Reaktion, Richtungssinn frei).
- `richtungen`: zusätzliche Richtungen in Bildschirmgrad, z. B. parallel zu einem schrägen Seil
  (Standard: 8 Richtungen im 45°-Raster).

### 6.8 `schritte` – Schritt-für-Schritt-Modus
```json
"schritte": [
  { "titel": "Beträge der Komponenten", "text": "Berechne zuerst …",
    "aufgabe": { "typ": "zahl", "felder": [ … ], "probe": [ … ] },
    "loesung": "Kurze Lösung dieses Schritts" },
  { "titel": "Vorzeichen", "aufgabe": { "typ": "auswahl", "optionen": [ … ] }, "loesung": "…" }
]
```
Jeder Schritt enthält eine Teilaufgabe beliebigen Typs (außer `schritte`). Schritt-Lösung
aufdecken zählt wie ein Tipp. Mindestens 2 Schritte.

### 6.9 `diagramm` – Verlauf auswählen (ab Kap. 6: N-, V-, M-Linien)
```json
"kandidaten": [
  { "skizze": { "breite": 300, "hoehe": 140, "elemente": [ { "t": "verlauf", … } ] }, "feedback": "…" },
  { "skizze": { … } }
],
"richtig": 0,
"felder": [ { "id": "Mmax", "label": "M_{max}", "dim": "moment", "einheit": "kNm", "wert": 12.5 } ]
```
`richtig` = Index des richtigen Kandidaten; `felder` optional für Kennwerte (wie bei `zahl`).

## 7 Fehlertypen (`typ` in `fehler`, `fehlertyp` in Optionen)

`vorzeichen`, `einheit`, `faktor`, `sincos`, `winkelbezug`, `richtungssinn`, `vertauscht`, `projektion`,
`skalar`, `pythagoras`, `g981`, `typisch`, `falsch`, `auswahl` – sie erscheinen in der Übersicht unter
„Häufige Fehler“. Neue Typen in `js/views/overview.js` (`ERROR_NAMES`) benennen.

## 8 Koordinatensystem und Vorzeichen (verbindlich, wie im Skript)

- x nach rechts, z nach **unten**, y aus der Zeichenebene heraus (⊙).
- Kraftwinkel in Aufgabentexten wie im Skript: α von der z-Achse aus (`R_x = R sin α`, `R_z = R cos α`)
  bzw. ausdrücklich angegeben („β zur Horizontalen“).
- Reaktionen wie Tab. 5-2; Schnittgrößen über die Bezugsfaser (gestrichelt).
- In jeder Rechenaufgabe `koordinaten` ausfüllen.

## 9 Skizzen

Eine Skizze ist ein Objekt `{ "breite": 460, "hoehe": 280, "titel": "…", "elemente": [ … ] }`.
Koordinaten in Pixeln der Skizze, Ursprung oben links, **y nach unten** (passt zu z nach unten).
Richtungswinkel: 0° rechts, 90° unten, 180° links, 270° oben.
Labels: `F_1`, `l_{eff}`, `x^2` werden tiefgestellt bzw. hochgestellt.

### 9.1 Farbcode (fest)
| `art` | Farbe | Verwendung |
|---|---|---|
| `last` (Standard) | blau | eingeprägte Lasten |
| `reakt` | orange | Lagerreaktionen |
| `schnitt` | grün | Schnittgrößen |
| `res` | magenta | Resultierende |
| `neutral`, `hilf` | Textfarbe | sonstige Pfeile |

### 9.2 Elemente (`t`)
| `t` | Eigenschaften | Beschreibung |
|---|---|---|
| `stab` | `von`, `nach` | Stab (dicke Linie) |
| `faser` | `von`, `nach`, `abstand` | gestrichelte Bezugsfaser, versetzt (+ = rechts der Laufrichtung) |
| `linie` | `von`, `nach`, `stil` (`duenn`, `hilf`, `strichpunkt`, `stab`) | Linie |
| `pfad` | `punkte`, `stil` | Polylinie |
| `seil` | `von`, `nach` | Seil (dünn) |
| `gelenk` | `bei`, `r` | Gelenkkreis |
| `punkt` | `bei`, `label`, `lpos` [dx,dy], `offen`, `r` | Punkt mit Beschriftung |
| `knoten` | `bei`, `nr`, `dx`, `dy` | Knotennummer „(1)“ |
| `festlager` | `bei`, `dreh` | Festlager (Gelenk, Dreieck, Schraffur), `dreh` in Grad |
| `loslager` | `bei`, `dreh` | Loslager (abgesetzte Doppellinie) |
| `einspannung` | `bei`, `richtung`, `laenge` | Einspannung; `richtung` = Seite der Schraffur |
| `wand` | `von`, `nach`, `richtung` | Wand/Boden mit Schraffur |
| `rechteck` | `x`, `y`, `b`, `h`, `leer`, `rx` | Körper (gefüllt; `leer` = nur Umriss) |
| `koerper` | `punkte`, `leer` | Polygon-Körper |
| `kreis` | `bei`, `r`, `leer` | Kreis |
| `schraube` | `bei` | Schraube in einer Wand |
| `kraft` | `an`, `winkel`, `laenge`, `modus` (`weg`/`zu`), `art`, `label`, `lan` (`start`/`mitte`/`spitze`), `lseite: "andere"`, `lpos`, `gestrichelt` | Kraftpfeil; `weg` = beginnt am Punkt, `zu` = Spitze am Punkt |
| `moment` | `bei`, `r`, `drehsinn` (`uhr`/`gegen`), `art`, `label`, `lpos` | Einzelmoment |
| `streckenlast` | `von`, `nach`, `hoehe` (Zahl oder [Anfang, Ende]), `seite`, `abstand`, `teilung`, `art`, `label`, `lpos` | Streckenlast (auch Trapez/Dreieck) |
| `mass` | `von`, `nach`, `abstand`, `text`, `hilfslinien`, `textseite` | Bemaßung mit Schrägstrichen |
| `winkel` | `bei`, `r`, `von`, `bis`, `text`, `pfeile`, `textabstand`, `lpos` | Winkelbogen (Bildschirmgrad) |
| `text` | `bei`, `text`, `anker`, `klasse` (`klein`), `groesse` | freier Text |
| `ks` | `bei`, `laenge`, `lang`, `phi` | Koordinatensystem x→, z↓, ⊙ y, optional φ-Pfeil |
| `verlauf` | `start`, `laenge`, `skala`, `werte` [[f, v], …], `marken`, `titel`, `positivOben`, `art` | Zustandslinie (N/V/M), positiv zur Bezugsfaser (unten) |

## 10 Interaktive Visualisierungen (`viz`)
| `id` | Optionen | Inhalt |
|---|---|---|
| `kraftzerlegung` | – | Kraft mit Schiebereglern für Betrag und Winkel, Komponenten live |
| `kraefteplan` | `kraefte: [{ "F": 30, "w": -30 }, …]` (w in Bildschirmgrad) | Lageplan und Kräfteplan, Reihenfolge umschaltbar |
| `zerlegung` | – | Zerlegung in zwei vorgegebene Richtungen (Parallelogramm) |

Neue Visualisierungen werden in `js/viz/index.js` programmiert und dort in `VIZ` eingetragen.

## 11 Prüfen und veröffentlichen
```
node tools/validate.mjs                                  # Schema, Verweise, Nachrechnen, Proben
node tools/validate.mjs privat/kurspaket-quelle.json     # zusätzlich das Kurspaket
node tools/kurspaket.mjs verschluesseln                  # Kurspaket neu verschlüsseln (gleiches Passwort)
node tools/release.mjs                                   # neue Version für die Offline-Funktion
```
Ohne `release.mjs` bemerken installierte Apps das Update nicht.

## 12 Kurspaket-Quelle `privat/kurspaket-quelle.json`
```json
{ "version": "2026-12-01", "hinweis": "…", "aufgaben": [ { "id": "UE-1.1-A1", "quelle": { "art": "uebungsskript", "ref": "Übungsskript 1.1 A.1" }, … } ] }
```
Aufgaben wie in Abschnitt 5/6. Der Ordner `privat/` wird nie hochgeladen (`.gitignore`).
