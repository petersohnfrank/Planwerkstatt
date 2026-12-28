# AGENTS.md - Planwerkstatt (Vertretungsplan-Generator & SPH-Uploader)

## Projekt-Überblick
Entwicklung einer rein clientseitigen Webanwendung zur Erstellung, Verwaltung und zum Export von Vertretungsplänen für Schulen. Die Anwendung ermöglicht den direkten Upload der generierten Daten in das Schulportal Hessen (SPH).

## Strenge Technologie-Regeln (Constraints)
1. **Single-File-Auslieferung:** Ausgeliefert wird **exakt eine HTML-Datei** (`planwerkstatt.html`) mit eingebettetem HTML, CSS und JavaScript. Der Quellcode liegt aufgeteilt in `src/` und wird mit `node build.mjs` zusammengesetzt. **`planwerkstatt.html` nie von Hand ändern.**
2. **Keine externen Abhängigkeiten:** Es dürfen KEINE externen CDNs genutzt werden. Alles muss mit nativem HTML5, Vanilla JS (ES6+) und modernem CSS3 (Custom Properties, Grid, Flexbox) umgesetzt werden.
3. **Datensouveränität & Privacy:** Die App verarbeitet alle Daten ausschließlich lokal im Browser. Es gibt keine Telemetrie, keine externen Tracking-Scripts und keine Backend-Server. Einzige Abfrage nach außen neben dem SPH-Upload ist die Suche nach Updates bei GitHub, nur auf Knopfdruck oder nach Zustimmung und ohne Schuldaten.
4. **Speicherung:** Persistenz erfolgt ausschließlich über den Download/Upload einer lokalen JSON-Datei oder via `localStorage` / `IndexedDB` (für Zwischenspeicherung). Die Daten lassen sich mit einem gemeinsamen Passwort **verschlüsseln** (freiwillig, siehe „Verschlüsselung“). Nur mit der im Browser eingebauten Web Crypto API, keine eigenen oder fremden Verfahren. Keine Benutzerverwaltung.

## Datenmodelle (Stammdaten)
Die Anwendung verwaltet folgende Stammdaten (CRUD-Operationen):
- **Schule:** Name, Schulnummer, SPH-API-Key, Adresse des Webmail-Postfachs (ohne Voreinstellung).
- **Lehrkräfte:** Vorname, Nachname, Kürzel (eindeutig), E-Mail.
- **Fächer:** Fachbezeichnung, Kürzel.
- **Stundentafel (Zeitraster):** Kurzbezeichnung, Bezeichnung, Beginn (Uhrzeit), Ende (Uhrzeit).
- **Klassen:** Bezeichnung.
- **Lerngruppen:** Bezeichnung (LUSD-Name), Beschreibung, Lehrkräfte (Kürzel, durch Komma getrennt), zugeordnete Klasse(n).
- **Räume:** Bezeichnung (eindeutig, z.B. "Nr. 28 (Bauteil C)").
- **Hinweisvorlagen:** Hinweistext (eindeutig), wird im Eintragsformular als Vorschlag für `Hinweis` und `Hinweis2` angeboten.
- **Arten:** Bezeichnung (eindeutig), ergänzt die fest eingebauten SPH-Arten als Vorschlag für `Art`.
- **Bemerkungsvorlagen:** Bemerkung (eindeutig), gilt für Lehrkraft, Klasse und/oder Raum (ohne Auswahl für alle). Vorschläge für die Bemerkung bei Fehlzeiten, gefiltert nach der gewählten Kategorie.

## Import-Optionen für Stammdaten

### 1. CSV-Import: Stundentafel (`tableExport.csv`)
- **Trennzeichen:** Komma (`,`)
- **Spalten:** `Stunde`, `Kurzform`, `Von`, `Bis`
- **Beispiel:** `1.,1.,07:40:00,08:25:00,` oder `"2/3 Pause",2/3,09:10:00,09:30:00,`
- **Mapping:** 
  - `Stunde` → Bezeichnung (z.B. "1." oder "2/3 Pause")
  - `Kurzform` → Kurzbezeichnung (z.B. "1." oder "2/3")
  - `Von` → Beginn (z.B. "07:40:00")
  - `Bis` → Ende (z.B. "08:25:00")
- **Parser-Hinweis:** Der CSV-Parser muss mit Komma als Trennzeichen umgehen können, ignoriert ein eventuelles trailing comma am Ende der Zeile und muss korrekt mit in Anführungszeichen gesetzten Werten (z.B. `"2/3 Pause"`) umgehen.

### 2. CSV-Import: Lehrkräfte (Export aus dem Schulportal)
- **Trennzeichen:** Semikolon (`;`)
- **Zeichencodierung:** UTF-8 mit BOM (Byte Order Mark `` am Dateianfang) - **BOM muss vom Parser entfernt werden!**
- **Relevante Spalten (Header-basierte Zuordnung):**
  - `Nachname` → Nachname
  - `Lehrer_Kuerzel` → Kürzel (eindeutiger Schlüssel)
  - `Vorname` → Vorname
  - Alle anderen Spalten (Geburtsdatum, Geschlecht, Personalnummer, Klassenlehrer_*) → werden ignoriert
- **Beispiel-Zeile:** `02.05.1980;Lehrkraft 1;weiblich;LH1;;Test;;;;;;;;...`
- **Parser-Hinweise:**
  - Die Datei enthält **viele leere Spalten am Ende** (getrennt durch `;`) - der Parser muss diese robust ignorieren.
  - Die Spaltenzuordnung erfolgt **über den Header** (nicht über feste Positionen).
  - Der BOM `` am Dateianfang muss vor dem Parsen entfernt werden.
  - Nur Zeilen mit einem gefüllten `Lehrer_Kuerzel` werden importiert.

### 3. JSON-Import: Nur Stammdaten (ohne Planeinträge)
- **Zweck:** Ermöglicht das Übertragen der Stammdaten (Schule, Lehrkräfte, Fächer, Stundentafel, Klassen, Lerngruppen, Räume, Hinweisvorlagen, Arten, Bemerkungsvorlagen) aus einer vorherigen JSON-Datei in die aktuelle App, **ohne** die Vertretungsplan-Einträge zu übernehmen.
- **Format:** Die JSON-Datei hat die gleiche Struktur wie der vollständige App-Export, enthält aber das Feld `entries` (Planeinträge) als leeres Array `[]`.
- **Verhalten:** Beim Import werden nur die Stammdaten geladen und die bestehenden Stammdaten der aktuellen App **überschrieben**. Die aktuellen Planeinträge bleiben erhalten.
- **UI:** Ein separater Button "Stammdaten importieren (JSON)" im Stammdaten-Bereich.

### 4. CSV-Import: Lerngruppen
- **Trennzeichen:** Komma (`,`), Zuordnung über den Header
- **Mapping:** `LUSD-Name` → Bezeichnung (eindeutiger Schlüssel), `Name` → Beschreibung, `Klasse(n)` → zugeordnete Klassen (durch Komma getrennt), `Lehrkraft` → Kürzel der Lehrkräfte (in der Datei durch Leerzeichen getrennt). Alle anderen Spalten werden ignoriert, Zeilen ohne `LUSD-Name` übersprungen.
- **Voller Import:** Ersetzt alle gespeicherten Lerngruppen. Lerngruppen, die nicht in der Datei stehen, werden gelöscht.
- **Teilimport:** Ergänzt fehlende und aktualisiert vorhandene Lerngruppen, löscht nichts.
- Vor dem Import zeigt ein Dialog die Auswirkungen. Unbekannte Klassen werden nur nach ausdrücklicher Auswahl angelegt. Unbekannte Kürzel bleiben bei der Lerngruppe gespeichert, werden aber nicht als Lehrkraft angelegt.

### 5. Manuelle Erfassung: Fächer, Klassen, Räume, Hinweisvorlagen, Arten, Bemerkungsvorlagen
- Diese sechs Stammdaten-Typen werden **ausschließlich manuell** über die UI erfasst (kein CSV-Import).
- CRUD-Operationen (Erstellen, Bearbeiten, Löschen) müssen für alle Stammdaten-Typen verfügbar sein.
- **Übernahme nur nach Bestätigung:** Unbekannte Lehrkräfte (Kürzel), Fächer, Räume, Klassen, Lerngruppen, Hinweise und Arten werden nach dem Verlassen des Felds im Eintragsformular mit einem Icon-Button daneben angeboten. Nur ein Klick darauf übernimmt sie in die Stammdaten, das Speichern des Eintrags nicht. Für die Bemerkung bei Fehlzeiten gilt dasselbe.

## Datenmodell (Vertretungsplan-Eintrag)
Der Aufbau eines Vertretungsplan-Eintrags orientiert sich zwingend an der SPH-CSV-Struktur für den Export:
- **Trennzeichen:** Semikolon (`;`)
- **Zeichencodierung:** UTF-8
- **Spalten:** `Tag;Lehrer;Stunde;Klasse;Art;Vertreter;Fach;Raum;Hinweis;Raum_alt;Fach_alt;Klasse_alt;Hinweis2;Lerngruppe`
- **Beispiel:** `2015-02-06;Pa;2;1b;Vertretung;Li;Deu;Nr. 28 (Bauteil C);Stunde vorgezogen von Freitag 9. Stunde;;Deu;1b;;01DEU12-ÜG`

**Wichtige SPH-Regeln (aus Knowledgebase Art. 477):**
- **Pflichtfelder:** `Tag` und `Stunde` müssen zwingend ausgefüllt sein, sonst scheitert der Upload.
- **Datumsformat:** `tt.mm.jjjj` oder `jjjj-mm-tt`. (Hinweis: SPH ignoriert Datumsangaben in der Vergangenheit).
- **Stunden:** Einzeln ("1") oder gebündelt ("1-2"). Pausenaufsichten als Bereich ("2/3" für Pause zwischen 2. und 3. Stunde).
- **Lerngruppe:** Bei klassenübergreifenden Kursen zwingend die LUSD-Bezeichnung samt Zweig (z.B. "01DEU12-ÜG"). Bei reinen Klassenkursen kann das Feld leer bleiben. **Nur eine Lerngruppe je Eintrag:** Mit zwei Lerngruppen übernimmt das SPH den Eintrag nicht (vom User geprüft). Die App warnt davor und bietet hier keine Mehrfachauswahl an. Mehrere Lehrkräfte, Klassen und Räume, durch Komma getrennt, übernimmt es (ebenfalls geprüft).
- **Art (Besonderheit):** "Entfall" nur nutzen, wenn die Klasse den ganzen Tag abwesend ist (Praktikum, Klassenfahrt). Weitere gebräuchliche Werte: "verlegt (von)", "Tausch", "Betreuung", "Sondereinsatz", "Freisetzung", "Teil-Vertretung", "Raumvertretung", "Pausenaufsichtsvertretung", "Lehrertausch", "Klausur/Arbeit", "Aufsicht", "Mitbetreuung".
- Komplett leere Zeilen werden vom SPH übersprungen.

## UI/UX Richtlinien
- **Zentrale Ansicht:** Der Vertretungsplan wird primär in einer übersichtlichen Tabelle dargestellt, standardmäßig **sortiert nach Datum und Stunde**.
- **Filterbarkeit:** Die Tabelle muss nach Datum, Klasse, Lehrer, Raum und Lerngruppe filterbar sein.
- **Modern & Ergonomisch:** Nutzung von CSS Grid und Flexbox. Klare Typografie, ausreichend Whitespace, hohe Kontraste.
- **Theming:** Unterstützung von Light- und Dark-Mode via CSS Custom Properties (`var(--bg-color)`, etc.).
- **Responsiv:** Muss auf Desktop (Hauptarbeitsplatz Sekretariat) und Tablet (Lehrerzimmer) gut bedienbar sein.
- **Tastatur-Shortcuts:** Unterstützung für `Tab`, `Enter`, `Strg+S` (Speichern), `Strg+N` (Neuer Eintrag).
- **Datumswahl:** Nutzung eines nativen Datepickers (`<input type="date">`) für die Datumsauswahl.
- **Standard-Vertretungen:** Schnellauswahl-Buttons für häufige Fälle ("Vertretung" als häufigster zuerst, dazu z.B. "Raumtausch", "Entfall (f.a.)", "Selbstlernen", "Stunde vorgezogen"), die die Felder `Art` und `Hinweis` automatisch vorbelegen.
- **Lerngruppen der Lehrkraft:** Im Eintragsformular schlägt `Lerngruppe` nur die Lerngruppen der abwesenden Lehrkraft vor. Sind für sie keine hinterlegt, erscheinen alle. Freie Eingaben bleiben möglich.
- **Mehrere Werte:** Lehrer, Vertreter, Klasse, Raum sowie Klasse alt und Raum alt nehmen mehrere Werte auf, durch Komma getrennt (`isList` in `ADOPTABLE_FIELDS`). Neben dem Feld öffnet ein Button eine Liste zum Ankreuzen. Immer mit `splitList()` auswerten. Namen in den Stammdaten dürfen deshalb kein Komma enthalten.
- **Mehrere Einträge nacheinander:** „Speichern und schließen“ oder „Speichern und offen lassen“ (alle Angaben bleiben stehen; unverändert wird nicht doppelt gespeichert). „Kopieren“ in der Planzeile öffnet das Formular mit den Angaben des Eintrags, das Speichern legt einen neuen an.
- **Einträge markieren:** Kästchen je Eintrag, je Tag und für alle angezeigten. Die Leiste am unteren Rand löscht die markierten Einträge (mit Rückfrage und „Rückgängig“) oder kopiert sie auf einen anderen Tag, wenn alle vom selben Tag sind. Markiert sind nur angezeigte Einträge; Filter und Zeitraum heben die Markierung ausgeblendeter auf.
- **Schutz vor Datenverlust:** Nach dem Löschen von Planeinträgen und Stammdaten bietet die Meldung „Rückgängig“ an. `Esc` verwirft geänderte Formulare erst nach Rückfrage.

## Validierung (Nur als Warnung)
- **Keine harten Blocks:** Validierungsfehler dürfen das Speichern oder Erstellen nicht verhindern, sondern müssen als **visuelle Warnungen** (z.B. gelbe/rote Markierungen, Tooltip-Hinweise) dargestellt werden.
- **Prüfungen:** 
  - Fehlende Pflichtfelder (`Tag`, `Stunde`).
  - Doppelbuchungen (gleicher Lehrer oder gleicher Raum zur gleichen Zeit). Auch bei verschiedenen Lerngruppen derselben Lehrkraft wird gewarnt (vom User so gewünscht).
  - Ungültige Datumsformate oder Datumsangaben in der Vergangenheit.

## Fehlzeiten
- Eigener Reiter „Fehlzeiten“ für abwesende Lehrkräfte, abwesende Klassen und gesperrte Räume. Gespeichert als `absences` in der JSON-Datei: `{ id, type: teacher|class|room, name, from, to, periodFrom, periodTo, note }`.
- Eine Fehlzeit läuft durchgehend von (Tag, Stunde) bis (Tag, Stunde). Leere Stunden bedeuten ganztägig. Das Bis-Datum ist mit dem Von-Datum vorbelegt und wandert mit, solange beide gleich sind.
- **Abgleich:** Je Schultag wird gezählt, wie viele Planeinträge die Fehlzeit berücksichtigen (`Lehrer`, `Klasse`/`Klasse_alt`, `Raum_alt`). Ein Klick auf den Tag legt einen vorbelegten Eintrag an.
- **Warnungen im Plan:** fehlende Lehrkraft als Vertreter, abwesende Klasse (außer bei „Entfall“ und „Freisetzung“), gesperrter Raum.
- Die App kennt keinen Stundenplan und kann deshalb nicht prüfen, ob jede betroffene Stunde vertreten ist.
- Fehlzeiten gehen weder an das SPH noch in Ausdruck oder E-Mails. Krankheitsangaben sollen nicht erfasst werden.

## Einstellungen der App
- Eigener Reiter „Einstellungen“. Die Werte werden als `settings` in der JSON-Datei gespeichert und beim Öffnen übernommen; der Nur-Stammdaten-Import lässt sie unverändert.
- **Schriftgröße und Zoom** (`zoom`, in Prozent): skaliert Schrift und alle Elemente gemeinsam, nicht den Ausdruck.
- **E-Mail-Benachrichtigung** (`emailNotifications`): blendet die Benachrichtigung der Lehrkräfte ein oder aus.
- **Verschlüsselung:** Passwort einrichten oder ändern, Gerät merken, sperren, ausschalten.
- **Daten löschen:** Entfernt nach Rückfrage alle `localStorage`-Schlüssel mit dem Präfix `vertretungsplan.` und die Datenbank `vertretungsplan` in `IndexedDB`. Neue Schlüssel müssen dieses Präfix verwenden. Das Export-Log lässt sich unter „Export & Log“ einzeln löschen.

## Verschlüsselung
- **Freiwillig:** Ohne Passwort arbeitet die App unverschlüsselt. Bei vorhandenen Daten weist sie bei jedem Start darauf hin („Später“ gilt bis zum Neuladen). Gespeicherte Dateien enthalten den SPH-API-Key dann **nicht**.
- **Verfahren:** Ein zufälliger Datenschlüssel verschlüsselt die Daten (AES-256-GCM). Er liegt je Zugang (`password`, `recovery`) einmal verschlüsselt bei den Daten, abgeleitet mit PBKDF2-SHA256 und mindestens 600.000 Runden. Verfahren und Runden stehen im Format, damit sie sich später ändern lassen.
- **Unabhängig vom Speicherort:** `Vault.seal(text, context)` und `open()` verschlüsseln beliebige Texte. Heute ist das der ganze Datenbestand; bei einer Datenbank oder gemeinsamen Datei je Datensatz mit eigenem `context` (z. B. `entries:<id>`). ID und Änderungsstand bleiben dann zum Abgleich lesbar.
- **Dateiformat:** `{ app, encryption, appVersion, keyId, access: […], payload }`. `Vault.VERSION` (`encryption`) gilt für diese Hülle, `Migrations.VERSION` für den Inhalt darin.
- **Neues Passwort:** Erzeugt immer auch einen neuen Datenschlüssel und Wiederherstellungscode. Ältere Dateien behalten ihr altes Passwort.
- **Wiederherstellungscode:** Wird einmal angezeigt und nie gespeichert. Ohne Passwort und Code sind die Daten verloren.
- **„Auf diesem Gerät merken“:** Legt den nicht auslesbaren Schlüssel in `IndexedDB` ab, nie das Passwort. Wer das Benutzerkonto des Rechners nutzt, kommt dann an die Daten.
- **Speicherort im Browser:** Verschlüsselt unter `vertretungsplan.tresor`, sonst unter `vertretungsplan.data`. Den gesperrten Stand darf nichts überschreiben.
- **Grenzen:** CSV, Ausdruck, Mails und SPH-Upload sind lesbar. Ein entsperrter oder mit Schadsoftware befallener Rechner ist nicht geschützt.
- Passwort, Code und Schlüssel nie protokollieren oder in Meldungen anzeigen.

## Updatekonzept
### Teil A: Datenformat (umgesetzt)
- Jede Datei enthält `version` (Datenformat, entscheidet über die Umwandlung) und `appVersion` (Release, nur für Meldungen).
- **Neue Felder und Listen:** Formatnummer nicht erhöhen, neue Listen in `LISTS` mit `optional: true` anlegen. Unbekannte Felder neuerer Versionen bleiben beim Lesen und Speichern erhalten (`Migrations.getUnknown`). Neue Bereiche in `JSON_Handler.parse` müssen das ebenso tun.
- **Umbauten,** die ältere Versionen nicht verstehen: einen Schritt an `Migrations.STEPS` anhängen, die Formatnummer steigt dadurch von selbst. Schritte nie löschen, umsortieren oder nach einer Veröffentlichung ändern. So bleiben Dateien auch über viele übersprungene Versionen lesbar.
- Alle Wege laufen durch `JSON_Handler.parse()`: Browserdaten, Dateien, Stammdaten-Import und Entschlüsseltes. Künftige Speicherorte (z. B. SQLite) müssen dieselbe Umwandlung nutzen.
- **Sicherung:** Vor der Umstellung des Browserstands wird das Original unter `vertretungsplan.sicherung` abgelegt, verschlüsselt wie zuvor. Es lässt sich unter „Einstellungen“ als Datei speichern. Geöffnete Dateien bleiben unverändert.
- **Neuere Daten in älterer App:** `NewerVersionError`. Die App bleibt gesperrt, fordert zum Aktualisieren auf und überschreibt nichts.
- **0.9.0 und 0.10.0** haben diesen Schutz noch nicht, waren aber laut User nicht an Schulen im Einsatz. Darauf ist keine Rücksicht nötig.
- **Tests:** `tests/files/` enthält je veröffentlichter Version Beispieldateien, die jede neue Version lesen können muss (Test `formats`). Vorhandene Beispieldateien nie ändern.

### Teil B: Updates finden und einspielen (umgesetzt)
- Button „Nach Updates suchen“ unter „Einstellungen“. Dazu eine automatische Prüfung einmal pro Woche, die beim ersten Start angeboten wird und **nur nach Zustimmung** läuft. Zustimmung und letztes Ergebnis gelten je Browser (`vertretungsplan.updates`) und stehen nicht in der App-Datei.
- Es erscheint höchstens eine Hinweisleiste: verfügbares Update, dann fehlender Passwortschutz, dann die Frage nach der Zustimmung.
- Abfrage: `https://api.github.com/repos/petersohnfrank/Planwerkstatt/releases/latest` (aus der lokal geöffneten Datei möglich, geprüft in Chrome und Firefox; höchstens 60 Abfragen je Stunde und IP-Adresse). Übertragen werden keine Schuldaten. Ohne Internet bleibt die App ohne Fehlermeldung nutzbar.
- „Daten sichern und Update laden“ speichert die Daten als Datei und lädt die neue `planwerkstatt.html`, die jedem Release als Anhang beiliegt. Das Ersetzen der alten Datei bleibt Handarbeit und wird erklärt.
- **Release:** `.github/workflows/release.yml` legt zu jeder hochgeladenen Kennzeichnung `vx.y.z` das Release an, mit `planwerkstatt.html` als Anhang und dem Abschnitt aus `CHANGELOG.md`. Dieser Text erscheint in der App und richtet sich an Schulen.
- Fehlt der Anhang, führt der Dialog nur zur Projektseite.
- Nach dem Wechsel bestätigt die App beim ersten Start die neue Version. Die vorherige steht als `appVersion` im gespeicherten Stand.
- **Sicherheit:** Die App lädt nie Programmcode nach und führt keinen aus. Antworten nur als Text anzeigen, Links fest auf das eigene GitHub-Projekt setzen.
- Tests bilden die Antwort von GitHub nach und fragen nie das echte GitHub ab.

## Benachrichtigung der Lehrkräfte
- Die App versendet selbst keine E-Mails. Sie öffnet je Vertretungslehrkraft einen fertigen Entwurf im Webmail-Postfach: `<Webmail-Adresse>?path=/mail/action/compose&to=…&subject=…&body=…`.
- Jede Lehrkraft erhält nur ihre eigenen Vertretungen, ohne Namen der abwesenden Person.
- Der Inhalt der letzten Mail wird als `notifications` in der JSON-Datei gespeichert, um neue, geänderte und entfallene Vertretungen zu kennzeichnen.

## Lokaler Export-Log
- Ein einfaches Protokoll (Array von Objekten mit Zeitstempel, Aktion, Dateiname/Zeitraum, Status), das in der Haupt-JSON-Datei mitgespeichert wird. Dies dient der Nachverfolgung, wann welche Exporte oder Uploads durchgeführt wurden.

## Architektur (Vanilla JS)
Aufbau von `src/` (Einzelheiten in `README.md`):
- `src/index.html` bindet alle Teile per `@include` in fester Reihenfolge ein. `import`/`export` sind nicht möglich, weil Browser Module aus lokalen Dateien nicht laden.
- `js/data/` Beschreibungen, `js/core/` Fachlogik ohne DOM-Zugriff, `js/ui/` eine Datei je Ansicht oder Dialog, `html/` und `css/` entsprechend.
- Neue Ansichten melden sich mit `UI.addPart({ view, setup, start, render, create }, class { … })` an, Formulare in Dialogen mit `registerForm()` (Strg+S und `Esc`-Schutz).
- Dateien klein halten; wächst eine über etwa 400 Zeilen, aufteilen. Neue Fachlogik gehört nicht in `js/ui/`.

Wichtige Klassen:
- `Store`: Zentraler State-Manager für Stammdaten, den aktuellen Plan und den Export-Log.
- `Vault`: Verschlüsselung ohne Kenntnis des Speicherorts. `BrowserStorage`: Zwischenstand in `localStorage`, mit oder ohne `Vault`. `DeviceKey`: gemerkter Schlüssel in `IndexedDB`.
- `Migrations`: stellt ältere Datenformate schrittweise um und bewahrt unbekannte Felder.
- `Updater`: fragt die neueste Version ab und merkt sich Zustimmung und Ergebnis.
- `UI`: Renderer für die verschiedenen Views (Stammdaten-Formulare, zentrale Plan-Tabelle, Filter).
- `CSV_Parser`: Robuster Parser, der mit folgenden Besonderheiten umgehen kann:
  - Trennzeichen: `,` (Stundentafel) oder `;` (Lehrkräfte, Vertretungsplan)
  - BOM-Erkennung und -Entfernung am Dateianfang
  - Quoted Strings (z.B. `"2/3 Pause"`)
  - Viele leere Spalten am Ende einer Zeile (tolerant)
  - Header-basierte Spaltenzuordnung (nicht positionsbasiert)
- `JSON_Handler`: Logik für Speichern/Laden der gesamten App als JSON (inkl. Export-Log) sowie den separaten "Nur-Stammdaten"-Import.
- `SPH_API`: Wrapper für die Upload-Logik zum Schulportal Hessen (wird schrittweise implementiert).

## Name, Lizenz und Version
- Die App heißt **Planwerkstatt**, auf GitHub `petersohnfrank/Planwerkstatt`. „Vertretungsplan“ bezeichnet nur noch den Plan selbst (Ausdruck, Mails, Dateinamen).
- `localStorage`-Schlüssel (`vertretungsplan.`) und Kennung `app: 'vertretungsplan'` in der JSON-Datei **nicht umbenennen**, sonst gehen Daten verloren.
- Lizenz: GPL-3.0-only (`LICENSE`). Übernommener Fremdcode muss damit vereinbar sein.
- `APP_VERSION` in `src/js/data/version.js` ist die einzige Stelle für die Versionsnummer (`Haupt.Neben.Fehler`). Erhöht wird sie nur bei einer Veröffentlichung, zusammen mit `CHANGELOG.md`; bis dahin Neuerungen dort unter `## Unveröffentlicht` sammeln.
- `Migrations.VERSION` ist die Version des Datenformats, siehe „Updatekonzept“.

## Versionsverwaltung und Tests
- Ausgeliefert wird nur `planwerkstatt.html`. Sie bleibt trotz Erzeugung im Repository, damit auch die ZIP-Datei direkt nutzbar ist. Anwendern wird nur die einzelne `planwerkstatt.html` aus dem Release empfohlen. Nach jeder Änderung in `src/` neu erzeugen und mit committen; der Test `html` prüft das.
- Vor jedem Commit `node tests/run.mjs` ausführen (braucht Node.js 22 oder neuer und einen Chromium-basierten Browser, keine Zusatzpakete). Einzelne Tests: `node tests/run.mjs plan mail`.
- Tests laufen nur gegen lokale Nachbildungen, nie gegen das echte Schulportal oder die echte Dienstmail.
- **Öffentliches Repository:** Keine echten Namen, Kürzel, Schulnummern, API-Keys, Postfach- oder Serveradressen einzelner Schulen und keine Namen fremder Produkte aufnehmen, soweit sie nicht technisch nötig sind.
- Gespeicherte Pläne, CSV- und PDF-Dateien gehören nicht ins Repository (`.gitignore`). In Tests nur erfundene Namen und Kürzel verwenden. Einzige Ausnahme sind die Beispieldateien mit erfundenen Daten in `tests/files/`.

## Schritt-für-Schritt Entwicklungsplan (Milestones)
Die KI muss die Entwicklung strikt in diesen Schritten vorantreiben und nach jedem Schritt auf Bestätigung warten:
1. **Schritt 1: Grundgerüst & Theming:** HTML5-Boilerplate, CSS Custom Properties für Light/Dark Mode, Grundlayout (Header, Nav, Main Content).
2. **Schritt 2: Stammdaten-Management & Import:** UI und Logik für Lehrer, Fächer, Stunden, Klassen, Lerngruppen, Räume, Hinweisvorlagen, Arten, Bemerkungsvorlagen (CRUD). **Inklusive der Import-Funktionen:**
   - CSV-Import für `tableExport.csv` (Stundentafel, Komma-getrennt)
   - CSV-Import für den Lehrkräfte-Export (Schulportal, Semikolon-getrennt, mit BOM und vielen leeren Spalten)
   - JSON-Import für "Nur Stammdaten" (ohne Planeinträge)
   - Speichern/Laden der gesamten App als JSON (inkl. Export-Log).
3. **Schritt 3: Zentrale Plan-Ansicht:** Tabelle mit Sortierung (Datum, Stunde) und Filtern. Formular zum Hinzufügen/Bearbeiten von Einträgen inkl. Datepicker und Standard-Vertretungs-Buttons.
4. **Schritt 4: Validierung & Warnungen:** Implementierung der weichen Validierung (Doppelbuchungen, Pflichtfelder) mit visuellen Hinweisen.
5. **Schritt 5: Export & Log:** CSV-Export gemäß SPH-Format (Semikolon, UTF-8), JSON-Export inkl. Export-Log, Print-CSS für PDF.
6. **Schritt 6: SPH-Upload:** Integration der spezifischen 3-Schritte-Upload-Logik (sobald vom User bereitgestellt).

## Geplantes Projektziel: Gemeinsame Plandatei (noch nicht umgesetzt)
**Status:** Zurückgestellt. Erst nach ausdrücklicher Freigabe durch den User beginnen.

- **Ziel:** Mehrere Personen arbeiten über eine gemeinsame JSON-Datei auf einer Dateifreigabe am selben Plan, ohne Server. Die Funktion ist optional und abschaltbar; ohne Verbindung arbeitet die App wie bisher.
- **Technik:** File System Access API. Chromium-basierte Browser bieten sie der lokal geöffneten App an (geprüft). Das Schreiben auf eine echte Netzwerkfreigabe ist noch zu testen. In Browsern ohne diese API bleibt die Option ausgeblendet.
- **Ablauf:**
  - Jede Person verbindet die App in den Einstellungen einmal mit der Datei. Der Dateizugriff wird in `IndexedDB` gemerkt und nach einem Neustart bei Bedarf neu bestätigt.
  - Änderungen werden automatisch gespeichert, fremde Änderungen durch regelmäßiges Nachsehen erkannt.
  - Vor jedem Speichern wird die Datei neu gelesen und **je Datensatz** (anhand der `id`) zusammengeführt. Nach dem Speichern wird das Ergebnis geprüft.
  - Haben zwei Personen denselben Datensatz geändert, fragt die App, welche Fassung gilt.
- **Dafür nötig:** Änderungsstand je Datensatz und Vermerke für Gelöschtes, damit es beim Zusammenführen nicht zurückkehrt. Ältere Dateien müssen lesbar bleiben.
- **Grenzen:** Eine Dateifreigabe bietet keine sichere Sperre; bei exakt gleichzeitigem Speichern kann eine Änderung verloren gehen. Gedacht für etwa zwei bis fünf Personen. Synchronisierte Ordner können Konfliktkopien erzeugen, ein Netzlaufwerk ist vorzuziehen.
- **Datenschutz:** Die Datei mit `Vault` je Datensatz verschlüsseln. Der SPH-API-Key gehört nicht in die gemeinsame Datei. Zugriff auf den Ordner nur für Berechtigte.
- **Bei der Umsetzung anpassen:** Technologie-Regel 4 (Speicherung) und „Daten löschen“, das dann auch den gemerkten Dateizugriff in `IndexedDB` entfernen muss.
- **Offene Fragen:** Gibt es ein Netzlaufwerk mit Schreibrecht für alle Beteiligten? Wie viele Personen arbeiten gleichzeitig? Welche Einstellungen gelten gemeinsam, welche je Arbeitsplatz (z. B. Zoom)?

## Geplantes Projektziel: Stundenplanmodul (noch nicht umgesetzt)
**Status:** Geplant. Erst nach ausdrücklicher Freigabe durch den User beginnen, Stufe für Stufe mit Bestätigung.

- **Ziel:** Einen kompletten Stundenplan von Grund auf aus den Stammdaten erstellen und damit Vertretungen gezielter planen.
- **Zielgruppe:** Kleine Schulen, für die sich ein kostenpflichtiges Planungsprogramm nicht lohnt. **Zuerst Grundschulen**, perspektivisch auch Berufsschulen und andere Schulformen.
- **Nicht vorgesehen:** Import aus anderen Planungsprogrammen (diese haben meist einen eigenen Vertretungsplan) und eine vollautomatische Berechnung des Stundenplans.
- **Optional:** Das Modul ist in den Einstellungen abschaltbar. Ohne Stundenplan arbeitet die App wie bisher.

**Stufen**
1. **Unterrichtsverteilung:** Festlegen, was unterrichtet wird: Klasse oder Lerngruppe, Fach, Lehrkraft (auch mehrere), Wochenstunden, Wunschraum. Dazu Zeiten, zu denen Lehrkräfte nicht verfügbar sind.
2. **Planen im Raster:** Offene Stunden von Hand in den Wochenplan setzen und verschieben, per Maus und per Tastatur. Die App zeigt freie, ungünstige und belegte Zeiten mit Begründung (nicht nur durch Farbe) sowie die noch offenen Stunden. Überschneidungen sind Warnungen, keine Sperren. Ansicht und Ausdruck je Klasse, Lehrkraft und Raum.
3. **Verknüpfung mit Fehlzeiten und Vertretung:** Betroffene Stunden einer Fehlzeit auflisten und als Planeinträge übernehmen, freie Lehrkräfte und Räume vorschlagen.
4. **Weitere Schulformen:** Funktionen für Berufsschulen und andere, siehe unten.

**Von Anfang an im Datenmodell vorsehen** (Bedienung dafür erst, wenn sie gebraucht wird)
- **Kurse aus verschiedenen Klassen:** Eine Stunde kann mehrere Klassen, Lerngruppen und Lehrkräfte haben (Doppelbesetzung, geteilte Klassen, parallele Kurse).
- **Frei definierbare Perioden:** Benannte Zeiträume mit Beginn und Ende, z. B. Halbjahr, Quartal oder Blockphase. Jeder Stundenplan gilt für eine Periode, mehrere Pläne können nebeneinander bestehen.
- **Wochenrhythmus:** jede Woche, A/B-Wochen oder längere, frei definierbare Rhythmen.
- **Blockunterricht:** Klassen sind nur in bestimmten Wochen oder Perioden anwesend.
- **Unterrichtstage und Zeitraster:** frei wählbare Wochentage, Doppelstunden und bei Bedarf unterschiedliche Zeitraster.
- **Ferien und Feiertage:** unterrichtsfreie Tage, auch für den Abgleich der Fehlzeiten.

**Umfang der ersten Version (Grundschule):** eine Periode, wöchentlich gleicher Plan, ein Zeitraster, überwiegend Klassenlehrkräfte, dazu klassenübergreifende Gruppen (z. B. Religion/Ethik, Förderunterricht).

**Voraussetzungen**
- Der Quellcode ist aufgeteilt (erledigt). Das Modul bekommt eigene Dateien in `src/`.
- Der Vertretungsteil sollte vorher im Alltag erprobt sein.
- Ältere JSON-Dateien müssen lesbar bleiben. Bei einer gemeinsamen Plandatei gehören die Stundenplandaten mit zum Abgleich.

**Offene Fragen:** Anforderungen einer konkreten Grundschule (Anfangszeiten, Betreuung, Förderstunden), Umgang mit Stundendeputaten und Anrechnungen, Form des Ausdrucks.

## Anweisungen für die KI
- Halte dich strikt an den Schritt-für-Schritt-Plan. Beginne mit Schritt 1 und frage nach Bestätigung, bevor du mit Schritt 2 fortfährst.
- Achte penibel darauf, dass der Code in `src/` und die erzeugte `planwerkstatt.html` nicht durch fehlende schließende Tags oder Syntaxfehler zerstört wird.
- Nutze für Tabellen (`<table>`) sauberes, barrierefreies HTML.
- Wenn du Bibliotheken für PDF/Excel-Export vorschlägst, müssen diese als **minified Inline-Script** in die HTML-Datei kopiert werden können. (Alternativ: Nutze native Browser-Print-Funktionen für PDF und reine String-Manipulation für CSV/Excel).
- Antworte auf Deutsch.