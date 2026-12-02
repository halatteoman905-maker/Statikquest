# Arbeitsstand Statik-Quest

Live: <https://halatteoman905-maker.github.io/Statikquest/> · Repository-Zweig `main` = live

Diese Datei steuert das selbstständige Weiterarbeiten (auch nach einer Unterbrechung durch das
Nutzungslimit). Sie enthält keine Inhalte der Originalaufgaben, nur deren Nummern.

## Regeln

- **`main` = live.** Nur vollständige, geprüfte Kapitel. Jeder Push nach `main` aktualisiert die App
  auf den Geräten (Hinweis „Neue Version verfügbar“, Fortschritt bleibt).
- **`arbeit` = Zwischenstände.** Nach jedem fertigen Teilschritt: `node tools/tresor.mjs sichern`,
  Commit auf `arbeit`, Push. So geht bei einer Unterbrechung nichts verloren.
- **Vor jedem Push nach `main`:** `node tools/validate.mjs` (0 Fehler) → ggf.
  `node tools/kurspaket.mjs verschluesseln` → `APP_VERSION` erhöhen → `node tools/release.mjs` →
  `node tests/progress.test.mjs`, `node tests/generators.test.mjs`, `node tests/smoke.mjs`,
  `node tests/e2e.mjs` alle grün → Push → Live-Seite prüfen.
- **Nie** `privat/` oder `docs/analyse.md` unverschlüsselt committen (`.gitignore`).
- Fachlich: Skript ist maßgeblich, nichts dazuerfinden, jede Lösung doppelt prüfen (`rechnung` +
  unabhängige `probe`), Koordinatensystem in jeder Aufgabe, Hilfsmittel-Verweise eintragen.

## Wiederaufnahme in einer neuen Arbeitsumgebung

1. Repository nach `/home/user/statikquest` klonen (falls nicht vorhanden), `git checkout arbeit`.
2. Kurspaket-Passwort nach `privat/PASSWORT.txt` schreiben (steht in der Unterhaltung; sonst den
   Nutzer fragen und bis dahin nur eigene Inhalte und Generatoren bauen).
3. `node tools/tresor.mjs wiederherstellen` (Analyse, Kurspaket-Quelle, Autorenskripte, Notizen).
4. Die Skript-PDFs liegen als Sitzungs-Uploads unter `/root/.claude/uploads/<Sitzung>/`; nach
   `privat/quellen/` kopieren und mit `pdftotext -layout` bzw. `pdftoppm` lesen.
5. Beim ersten offenen Punkt im Fahrplan weitermachen.

## Fahrplan

> **Auftrag (Nutzer, 02.12.2026):** „Schließe das gesamte Spiel ab“ – Kap. 7 und Kap. 8 bauen, dann Abschluss
> (Bericht, geplante Aufgabe löschen). Kein Haltepunkt mehr.

Version je Kapitelpaket: Kap. 3 → 1.1.0, Kap. 4 → 1.2.0, Kap. 5 → 1.3.0, Kap. 6 → 1.4.0,
Kap. 7 → 1.5.0, Kap. 8 → 1.6.0.

Generator-Nummern (vergeben: G1–G5): G6 Momentensatz/Kippen (K3.3, K3.4) · G7 Schwerpunkt mit
Ausschnitt (K4.2) · G8 Auflagerreaktionen (K5.4) · G9 Schnittgrößen-Kennwerte, x₀, max M
(K6.5–K6.7) · G10 N-Verlauf Stützen (K6.9) · G11 Rahmen auf Fest-/Loslager (K7.3) ·
G12 Dreigelenkrahmen (K7.5) · G13 Dehnstab (K8.1–K8.3) · G14 Querschnittswerte mit Steiner
(K8.5, K8.8) · G15 Biegespannung, Nachweis, Bemessung (K8.6) · G16 N + M mit Nulllinie (K8.9) ·
G17 Doppelbiegung (K8.10) · G18 Kern/klaffende Fuge (K8.11) · G19 Durchbiegung (K8.13)

- [x] **V1.0.1** Gerüst, Kap. 1, Kap. 2, Hilfsmittel-Verweise, live auf GitHub Pages
- [x] **Kap. 3 Allgemeine Kräftesysteme** (IV S. 28–34; Originale Ü04, Ü05, V03, V04, V05)
  - [x] Skript gelesen, Notizen in `privat/notizen/kap3.md` (im Tresor)
  - [x] Lektionen L3.1–L3.4 (Autorenskript `privat/autor/k3.mjs`, bauen: `node privat/autor/bauen.mjs 3`)
  - [x] eigene Aufgaben (23)
  - [x] Generator G6 (`js/generators/momente.js`), Visualisierung „kippen“
  - [x] Originale ins Kurspaket (`privat/autor/kp3.mjs`; IDs VS-3.2-B1, VS-3.2-B2, VS-3.4-B1, UE-2.1-B1, UE-2.1-B2)
  - [x] Hilfsmittel-Verweise (A8 S. 3), Kapiteltest-Pool
  - [x] Sichtprüfung im Browser, E2E-Prüfungen (107 bestanden)
  - [x] Release 1.1.0 live
- [x] **Kap. 4 Schwerpunkt** (IV S. 35–40) → Release 1.2.0: 3 Lektionen, 18 Aufgaben, Original VS-4-B1, Generator G7, Visualisierung „balance“
- [x] **Kap. 5 Auflagerreaktionen** (IV S. 41–51) → Release 1.3.0: 4 Lektionen, 24 Aufgaben, Originale UE-3.1-U1–U3, Generator G8, Visualisierung „auflager“
- [x] **Kap. 6 Schnittgrößen** (IV S. 52–82) → Release 1.4.0: 8 Lektionen, 42 eigene Aufgaben (davon 3 Diagramm-Aufgaben), Originale Ü09–Ü19 (11, verschlüsselt), Generatoren G9/G10, Schnittgrößen-Modul `js/statik/balken.js`, Zustandslinien `js/statik/zeichnen.js`, Visualisierung „zustandslinien“
- [x] **Kap. 7 Rahmen** (IV S. 83–94) → Release 1.5.0: 5 Lektionen, 23 eigene Aufgaben, 10 Originale (V07–V10, Knotenbeispiel S. 84, Ü20–Ü24), Rahmen-Modul `js/statik/rahmen.js`, Rahmenzeichnung, G11/G12, Visualisierung „dreigelenk“. Offene Auslegung: IV Bsp. 2 (S. 92) – F links vom Querkraftgelenk angenommen.
- [x] **Kap. 8 Spannungen und Verformungen** (IV S. 95–152) → Release 1.6.0: 10 Lektionen, 38 eigene Aufgaben, 22 Originale (V12–V18, Ü25–Ü34, Ü36–Ü40; Ü35 ohne Aufgabenstellung ausgelassen), Module `js/statik/spannung.js` (Querschnittswerte, Steiner, Bodenpressung, Biegelinien), `js/statik/profile.js` (IPE/HEB), `js/statik/spannungzeichnen.js`, Generatoren G13–G18, Visualisierung „spannung“ (N + M, Kern/klaffende Fuge), Einheit ‰ für Dehnungen. Errata: E1 (S. 118 q_d 33,3 statt 32,2), E6 (S. 117 kN/m statt kN/m²), E7 (S. 129 cm⁴ statt cm³).
- [x] Abschluss: Bericht an den Nutzer (02.12.2026), geplante Aufgabe „Statik-Quest weiterbauen“ gelöscht. **Fahrplan vollständig** – alle 8 Kapitel live (43 Lektionen, 215 eigene Aufgaben, 57 Originale verschlüsselt, Generatoren G1–G18).

## Protokoll

- 2026-12-02: V1.6.1 – Fehlerbehebung iPad: Kurspaket ließ sich in Safari/iPadOS nicht entsperren (CryptoKey-Objekt nicht in IndexedDB speicherbar, DataCloneError). Schlüssel wird jetzt als Rohbytes gespeichert, alte Schlüssel bleiben gültig; Passwort-Eingabe toleriert Leerzeichen und typografische Bindestriche, „Passwort anzeigen“. E2E 210/210.
- 2026-12-02: Abschluss – Fahrplan vollständig, Abschlussbericht an den Nutzer, geplante Aufgabe gelöscht. Weitere Arbeit nur auf neuen Auftrag.
- 2026-12-02: V1.6.0 – Kap. 8 (10 Lektionen, 38 eigene Aufgaben, 22 Originale, G13–G18, Visualisierung Spannungen/Fuge). E2E 209/209.
- 2026-12-02: V1.5.0 – Kap. 7 (5 Lektionen, 23 eigene Aufgaben, 10 Originale, G11, G12, Rahmen-Zustandslinien im 2×2-Raster, Visualisierung Dreigelenkrahmen).
- 2026-12-02: V1.4.0 – Kap. 6 (8 Lektionen, 42 eigene Aufgaben, Übungen 4.1–4.2, G9, G10, Diagramm-Aufgaben „Welche Linie passt?“, Zustandslinien mit ⊕/⊖). Validator prüft jetzt „^“ in Formeln. **Haltepunkt:** geplante Aufgabe deaktiviert, Nutzer wird zu Kap. 7 gefragt.
- 2026-12-01: V1.0.1 live. Infrastruktur für selbstständiges Weiterarbeiten eingerichtet.
- 2026-12-01: V1.3.0 – Kap. 5 (4 Lektionen, 24 eigene Aufgaben, Übungen 1–3, G8, Visualisierung wandernde Last; Trägerskizze mit Lagersymbolen in `js/generators/auflager.js`).
- 2026-12-01: V1.2.0 – Kap. 4 (3 Lektionen, 18 eigene Aufgaben, Original VS-4-B1, G7, Visualisierung Schwerpunkt; Skizzen können Ausschnitte zeigen).
- 2026-12-01: V1.1.0 – Kap. 3 (4 Lektionen, 23 eigene Aufgaben, 5 Originale, G6, Visualisierung Kippen). Behoben: Formeln in Feldhinweisen wurden als Rohtext angezeigt.
