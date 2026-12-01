# Statik-Quest – Anleitung

Diese Anleitung erklärt Schritt für Schritt, wie du die App kostenlos online stellst, auf dem
Galaxy Tab und am PC installierst, deinen Fortschritt zwischen den Geräten überträgst und Updates
einspielst, ohne Fortschritt zu verlieren. Programmierkenntnisse brauchst du nicht.

**Inhalt**
1. Was du bekommst
2. App online stellen (einmalig)
3. Auf dem Galaxy Tab installieren
4. Am PC installieren
5. Kurspaket entsperren (einmal je Gerät)
6. Fortschritt zwischen Tablet und PC übertragen
7. Updates einspielen, ohne Fortschritt zu verlieren
8. Datensicherung: was du nie tun solltest
9. Probleme und Lösungen
10. Prüfliste für deine Geräte

---

## 1 Was du bekommst

| Datei | Wofür |
|---|---|
| `statik-quest-1.0.1-app.zip` | Die App. **Nur diese** wird online gestellt. |
| `statik-quest-1.0.1-sicherung-PRIVAT.zip` | Komplettes Projekt mit Werkzeugen, Tests und dem Ordner `privat/` (Passwort, unverschlüsselte Originalaufgaben und deine Unterlagen: IV-Skript, Übungsskript, Klausur-Hilfsmittel). **Nie hochladen oder weitergeben.** Gut aufbewahren: Für die nächsten Kapitel wird es wieder gebraucht. |

Warum „online stellen“? Eine installierbare Web-App (PWA) muss einmal über eine sichere
Internetadresse (https://…) geöffnet werden. Danach läuft sie **offline**. Es gibt keine
Anmeldung, keine Werbung und kein Tracking. Deine Lerndaten bleiben nur auf deinen Geräten.

Die Originalaufgaben aus Übungs- und Vorlesungsskript sind in der App **verschlüsselt**
(Datei `inhalte/kurspaket.enc.json`). Wer die Adresse kennt, sieht nur die eigenen Aufgaben und
Lektionen, ohne Passwort keine Originale.

## 2 App online stellen (einmalig)

Wähle **einen** der beiden Wege. Am einfachsten geht das am **PC**.

### Weg A: GitHub Pages (empfohlen)

Vorteil: Wenn du das GitHub-Repository später in einer Claude-Sitzung verbindest, kann Claude
neue Kapitel direkt hochladen. Die App aktualisiert sich dann von selbst.

1. Öffne <https://github.com> und lege ein kostenloses Konto an („Sign up“).
2. Klicke oben rechts auf **+** → **New repository**.
   - *Repository name*: `statik-quest`
   - **Public** auswählen (GitHub Pages ist nur für öffentliche Repositories kostenlos)
   - Keinen Haken bei „Add a README file“
   - **Create repository**
3. Entpacke `statik-quest-1.0.1-app.zip` (Windows: Rechtsklick → *Alle extrahieren…*).
   Es entsteht ein Ordner `statik-quest-app`.
4. Klicke auf der Seite des neuen Repositorys auf den Link **uploading an existing file**.
5. Öffne den Ordner `statik-quest-app`, markiere **alles darin** (Strg + A) und ziehe es in das
   Browserfenster. Warte, bis alle Dateien aufgelistet sind (rund 80, inklusive der Ordner
   `css`, `icons`, `inhalte`, `js`, `vendor`).
6. Unten auf **Commit changes** klicken und warten, bis der Upload fertig ist.
7. Oben im Repository **Settings** → links **Pages**:
   - *Source*: **Deploy from a branch**
   - *Branch*: **main**, Ordner **/ (root)** → **Save**
8. Nach 1–2 Minuten steht oben auf derselben Seite:
   „Your site is live at `https://DEIN-NAME.github.io/statik-quest/`“.
   **Diese Adresse ist deine App.** Öffne sie einmal am PC zur Kontrolle.

### Weg B: Netlify Drop (ohne GitHub)

1. Öffne <https://app.netlify.com/signup> und lege ein kostenloses Konto an.
   (Ohne Konto wird die Seite nach kurzer Zeit wieder gelöscht.)
2. Öffne <https://app.netlify.com/drop>.
3. Entpacke `statik-quest-1.0.1-app.zip` und ziehe den **Ordner** `statik-quest-app` in das Feld.
4. Du bekommst eine Adresse wie `https://zufallsname-123.netlify.app`.
   Unter *Site configuration* → *Change site name* kannst du sie umbenennen
   (z. B. `statik-quest-deinname`). **Das macht man am besten jetzt, nicht später**:
   Der Fortschritt hängt an der Adresse (siehe Abschnitt 8).

## 3 Auf dem Galaxy Tab installieren

Nimm auf dem Tablet **immer denselben Browser**. Jeder Browser hat seinen eigenen Speicher.

**Mit Chrome**
1. Chrome öffnen und deine App-Adresse eingeben. Warten, bis die Startseite geladen ist.
2. Menü **⋮** (oben rechts) → **Zum Startbildschirm hinzufügen** → **Installieren**
   (je nach Version heißt der Eintrag auch **App installieren**).
3. Das Symbol „Statik-Quest“ erscheint auf dem Startbildschirm bzw. in der App-Übersicht.

**Mit Samsung Internet**
1. Samsung Internet öffnen und die Adresse eingeben.
2. Menü **≡** (unten rechts) → **Seite hinzufügen zu** → **Startbildschirm** → **Hinzufügen**.
   (Manchmal erscheint in der Adressleiste direkt ein Symbol zum Installieren.)

**Danach**
1. Die App einmal **mit Internet** über das neue Symbol starten und kurz warten. Dabei lädt sie
   alles für den Offline-Betrieb.
2. Test: Flugmodus einschalten, App schließen und wieder öffnen. Sie startet trotzdem.
3. In der App unter **Einstellungen → Über die App** sollte stehen: „Speicher ist als dauerhaft
   markiert“. Dann löscht der Browser deine Daten nicht von selbst.

## 4 Am PC installieren

**Chrome**: App-Adresse öffnen → rechts in der Adressleiste auf das Symbol **App installieren**
(kleiner Bildschirm mit Pfeil) → **Installieren**.
Alternativ: Menü **⋮** → **Streamen, speichern und teilen** → **Seite als App installieren…**

**Edge**: App-Adresse öffnen → Symbol **App verfügbar** in der Adressleiste → **Installieren**.
Alternativ: Menü **…** → **Apps** → **Diese Website als App installieren**.

Die App steht danach im Startmenü und lässt sich an die Taskleiste anheften.
Tastatur: **Enter** = prüfen, **1–4** = Antwort wählen, **W/F** = wahr/falsch.

## 5 Kurspaket entsperren (einmal je Gerät)

Die Originalaufgaben aus deinen Skripten sind mit einem Passwort geschützt. Du hast es mit der
Auslieferung bekommen. Es steht nur in deiner Sicherung im Ordner `privat/` und **nicht** in der App.

1. In der App **Einstellungen** → Abschnitt **Kurspaket (Originalaufgaben)**.
2. Passwort eingeben (Groß- und Kleinschreibung und Bindestriche genau beachten) → **Entsperren**.
3. Fertig: Die Originalaufgaben erscheinen in Lektionen und beim Üben, gekennzeichnet mit
   „Übungsskript“ bzw. „Vorlesungsskript“ und der Originalnummer.

Das Gerät merkt sich den Schlüssel. Auch nach Updates musst du das Passwort nicht erneut eingeben.

## 6 Fortschritt zwischen Tablet und PC übertragen

Die Geräte synchronisieren sich **nicht** automatisch (kein Server, keine Anmeldung).
Du überträgst eine kleine Datei. Beim Einlesen wird **zusammengeführt, nicht überschrieben**:
Was du auf beiden Geräten gelernt hast, bleibt vollständig erhalten.

**Vom Tablet zum PC**
1. Tablet: **Einstellungen** → **Fortschritt übertragen (Tablet ↔ PC)** → **Teilen …**
   → z. B. Gmail an dich selbst, Google Drive oder Quick Share.
   (Oder **Exportieren**: Die Datei `statik-quest-fortschritt-….json` landet im Ordner *Downloads*.)
2. PC: Datei speichern → in der App **Einstellungen** → **Importieren …** → Datei auswählen.
3. Meldung „Fortschritt zusammengeführt“: Der PC kennt jetzt alles, was auf dem Tablet gelernt wurde.

**Vom PC zum Tablet**: genauso, nur umgekehrt (am PC **Exportieren**, Datei aufs Tablet,
dort **Importieren …**).

Tipp: Feste Gewohnheit, z. B. „vor dem Gerätewechsel exportieren, auf dem anderen importieren“.
Doppeltes Importieren derselben Datei schadet nicht: Nichts wird doppelt gezählt.

Was übertragen wird: alle Lösungsversuche, Lektionen, Kapiteltests, XP, Serie, Abzeichen,
Skizzenblock-Notizen und die meisten Einstellungen (die jeweils neuere gewinnt).
Gerätebezogen bleiben Schriftgröße, „nur Stift zeichnet“ und die zuletzt geöffnete Stelle.

## 7 Updates einspielen, ohne Fortschritt zu verlieren

Dein Fortschritt liegt getrennt von den App-Dateien im Gerätespeicher (IndexedDB).
Ein Update tauscht nur die App-Dateien aus. **Der Fortschritt bleibt.** Ändert sich in einer
späteren Version das Speicherformat, wandelt die App die Daten automatisch um und legt vorher
eine Sicherung an.

**Neue Version online stellen**
- *Weg A (GitHub)*: Entweder lädt Claude das Update direkt hoch (Repository in der Sitzung
  verbunden), oder du machst es selbst: Repository öffnen → **Add file** → **Upload files** →
  den **Inhalt** des neuen Ordners `statik-quest-app` hineinziehen → **Commit changes**.
  Gleichnamige Dateien werden ersetzt.
- *Weg B (Netlify)*: Deine Seite in Netlify öffnen → **Deploys** → den neuen Ordner
  `statik-quest-app` in das Feld „Drag and drop your site output folder here“ ziehen.

**Auf den Geräten**
1. Die App mit Internet öffnen. Nach kurzer Zeit erscheint oben:
   „Eine neue Version ist verfügbar. Dein Fortschritt bleibt erhalten.“
2. **Jetzt aktualisieren** tippen. Die App lädt neu, fertig.
3. Kein Hinweis? **Einstellungen → Nach Update suchen**, oder die App ganz schließen und neu öffnen.
   Bei GitHub kann es nach dem Hochladen bis zu 10 Minuten dauern.

Die aktuelle Version steht unter **Einstellungen → Über die App**.

## 8 Datensicherung: was du nie tun solltest

Deine Lerndaten gibt es nur auf deinen Geräten. Deshalb:

- **Regelmäßig exportieren** (z. B. einmal pro Woche) und die Datei in deiner Cloud oder
  per Mail an dich selbst aufbewahren. Der Export ist gleichzeitig deine Sicherung.
- **Vor** diesen Aktionen immer erst exportieren:
  - „Browserdaten löschen“ oder „Website-Daten löschen“ im Browser
  - „Speicher löschen“ bei Chrome oder Samsung Internet in den Android-Einstellungen
  - die App deinstallieren (Android fragt teils, ob die Daten mitgelöscht werden sollen)
- **Adresse nicht wechseln**: Der Speicher hängt an der Internetadresse. Unter einer neuen Adresse
  (anderer Name, anderer Anbieter) startet die App leer. Dann alt exportieren und neu importieren.
- **Nicht im privaten bzw. Inkognito-Modus** lernen: Dort wird beim Schließen alles gelöscht.
- **Einstellungen → Daten zurücksetzen** löscht wirklich alles auf diesem Gerät.

## 9 Probleme und Lösungen

| Problem | Lösung |
|---|---|
| Kein „Installieren“ im Menü | Seite ganz laden lassen. Die Adresse muss mit `https://` beginnen. Bei Samsung Internet: ≡ → Seite hinzufügen zu → Startbildschirm. |
| App startet offline nicht | Sie muss einmal mit Internet geöffnet worden sein. Einmal online starten, kurz warten. |
| Alte Version wird angezeigt | App ganz schließen (auch aus „zuletzt verwendet“) und neu öffnen, oder Einstellungen → Nach Update suchen. |
| „Passwort falsch“ beim Kurspaket | Groß- und Kleinschreibung und Bindestriche genau wie angegeben eingeben. |
| Hinweis „Speicher noch nicht dauerhaft“ | App auf dem Startbildschirm installieren und von dort starten. |
| Fortschritt auf dem Tablet fehlt | Anderer Browser oder andere Adresse als sonst? Immer dieselbe App bzw. denselben Browser nutzen. Sonst Export vom anderen Gerät importieren. |
| Skizzenblock reagiert auf die Hand | Einstellungen → „Skizzenblock: nur Stift zeichnet“ einschalten. |
| Schrift zu klein oder zu groß | Einstellungen → Schriftgröße. |

## 10 Prüfliste für deine Geräte

Die App wurde automatisch in Chromium getestet (Tablet-Größe 800×1280 hoch und quer,
1920×1080, Touch und Maus, offline, Update, Export/Import). Auf echter Hardware konnte nicht
getestet werden. Bitte einmal durchgehen und Auffälligkeiten melden:

**Galaxy Tab**
- [ ] Installation klappt, Symbol erscheint, App öffnet ohne Adressleiste
- [ ] Hochformat, Querformat und geteilter Bildschirm (zwei Apps nebeneinander) sehen ordentlich aus
- [ ] Zahlenfeld: Die Tastatur zeigt Ziffern; `2,5` und `2.5` werden beide akzeptiert; die ±-Taste wechselt das Vorzeichen
- [ ] Skizzenblock mit S Pen: Linien folgen dem Stift, Druck verändert die Strichstärke
- [ ] „Nur Stift zeichnet“: Die aufgelegte Hand malt nicht mehr
- [ ] Freikörperbild (z. B. Lektion 1.3): Kraft wählen → Punkt antippen → Richtung wählen klappt mit Finger und S Pen
- [ ] Sortieraufgabe: Ziehen mit dem Finger funktioniert (sonst ▲/▼ nutzen)
- [ ] Flugmodus: App startet, eine Lektion mit Formeln wird korrekt angezeigt
- [ ] Kurspaket entsperren klappt
- [ ] „Teilen …“ bietet Mail, Drive oder Quick Share an

**PC**
- [ ] Installation in Chrome oder Edge, Start aus dem Startmenü
- [ ] Enter prüft, 1–4 wählt Antworten
- [ ] Import der Datei vom Tablet → „Fortschritt zusammengeführt“, XP und Kompetenzen stimmen
- [ ] Dunkelmodus und Schriftgröße

**Nach dem nächsten Update**
- [ ] Hinweis „Eine neue Version ist verfügbar“ erscheint, nach „Jetzt aktualisieren“ ist der Fortschritt unverändert da
