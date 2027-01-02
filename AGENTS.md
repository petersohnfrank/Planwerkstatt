# AGENTS.md - Planwerkstatt (Vertretungsplan-Generator & SPH-Uploader)

## Projekt-Überblick
Entwicklung einer rein clientseitigen Webanwendung zur Erstellung, Verwaltung und zum Export von Vertretungsplänen für Schulen. Die Anwendung ermöglicht den direkten Upload der generierten Daten in das Schulportal Hessen (SPH).

## Strenge Technologie-Regeln (Constraints)
1. **Single-File-Auslieferung:** Ausgeliefert wird **exakt eine HTML-Datei** (`planwerkstatt.html`) mit eingebettetem HTML, CSS und JavaScript. Der Quellcode liegt aufgeteilt in `src/` und wird mit `node build.mjs` zusammengesetzt. **`planwerkstatt.html` nie von Hand ändern.**
2. **Keine externen Abhängigkeiten:** Es dürfen KEINE externen CDNs genutzt werden. Alles muss mit nativem HTML5, Vanilla JS (ES6+) und modernem CSS3 (Custom Properties, Grid, Flexbox) umgesetzt werden.
3. **Datensouveränität & Privacy:** Die App verarbeitet alle Daten ausschließlich lokal im Browser. Es gibt keine Telemetrie, keine externen Tracking-Scripts und keine Backend-Server. Abfragen nach außen neben dem SPH-Upload, jeweils ohne Schuldaten: die Suche nach Updates bei GitHub (auf Knopfdruck oder nach Zustimmung) und der Abruf von Ferien und Feiertagen bei der OpenHolidays API (nur auf Knopfdruck).
4. **Speicherung:** Persistenz erfolgt ausschließlich über den Download/Upload einer lokalen JSON-Datei oder via `localStorage` / `IndexedDB` (für Zwischenspeicherung). Die Daten lassen sich mit einem gemeinsamen Passwort **verschlüsseln** (freiwillig, siehe „Verschlüsselung“). Nur mit der im Browser eingebauten Web Crypto API, keine eigenen oder fremden Verfahren. Keine Benutzerverwaltung.

## Datenmodelle (Stammdaten)
Die Anwendung verwaltet folgende Stammdaten (CRUD-Operationen):
- **Schule:** Name, Schulnummer, SPH-API-Key, Adresse des Webmail-Postfachs (ohne Voreinstellung).
- **Lehrkräfte:** Vorname, Nachname, Kürzel (eindeutig), E-Mail.
- **Fächer:** Fachbezeichnung, Kürzel.
- **Stundentafel (Zeitraster):** Kurzbezeichnung, Bezeichnung, Beginn (Uhrzeit), Ende (Uhrzeit).
- **Perioden** (`cycles`, denn `periods` ist die Stundentafel): Kürzel (eindeutig), Bezeichnung, Kalenderwochen (`weeks`, z. B. `2026-W32`), Faktor (Text mit drei Nachkommastellen, 0.001 bis 1.000). Der wöchentliche Unterricht mit Faktor 1,000 ist der Standard und steht nicht in der Liste. Einzelheiten in `docs/geplant.md`.
- **Klassen:** Bezeichnung.
- **Lerngruppen:** Bezeichnung (LUSD-Name), Fach (Kürzel), Beschreibung, Lehrkräfte (Kürzel, durch Komma getrennt), zugeordnete Klasse(n).
- **Räume:** Bezeichnung (eindeutig, z.B. "Nr. 28 (Bauteil C)").
- **Aufsichtsbereiche** (`supervisionAreas`): Kürzel (eindeutig), Bezeichnung (gilt im Feld `Raum` als bekannt), Anzahl der benötigten Lehrkräfte (`staff`), besetzte Zeiten der Stundentafel (`periodIds`).

Im eigenen Reiter „Vorlagen“ (vom User so gewünscht, weil die Stammdaten mit dem Stundenplanmodul wachsen; `view: 'vorlagen'` in `LISTS`). Aufbau, Speicherung und JSON-Import sind dieselben wie bei den Stammdaten:
- **Hinweisvorlagen:** Hinweistext (eindeutig), wird im Eintragsformular als Vorschlag für `Hinweis` und `Hinweis2` angeboten.
- **Arten:** Bezeichnung (eindeutig), ergänzt die fest eingebauten SPH-Arten als Vorschlag für `Art`.
- **Bemerkungsvorlagen:** Bemerkung (eindeutig), gilt für Lehrkraft, Klasse und/oder Raum (ohne Auswahl für alle). Vorschläge für die Bemerkung bei Ausnahmen, gefiltert nach der gewählten Kategorie.

## Stammdaten: Import und Erfassung
- Vor Arbeiten an CSV-, JSON- oder Lerngruppen-Import und an der Übernahme in die Stammdaten `docs/import.md` lesen (Spalten, Trennzeichen, Besonderheiten der Dateien).
- Unbekannte Werte nie ungefragt in die Stammdaten übernehmen, nur nach Klick auf den Button neben dem Feld. Beim Import von Lerngruppen nennt der Dialog vorher, welche Fächer und Lehrkräfte angelegt werden.
- Der Import „Nur Stammdaten“ lässt Planeinträge unverändert.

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
- **Menüband:** Alle Aktionen einer Ansicht stehen links beginnend in `src/html/ribbon.html` unter den Reitern, in benannten Gruppen und in der Reihenfolge des Arbeitsablaufs. `data-views` legt fest, in welchen Reitern ein Button erscheint, `data-primary`, wo er hervorgehoben ist. „Datei“ steht überall an erster Stelle. Keine doppelten Buttons in den Ansichten; einzige Ausnahme ist „+ Hinzufügen“ hinter dem Namen der Stammdaten-Liste (vom User gewünscht).
- **Reiter:** „Vertretungen“ (Hash weiterhin `#plan`) ist die zentrale Ansicht mit den meisten Aktionen, die anderen zeigen nur das Nötige. In den Einstellungen lassen sich die Reiter über (Standard) oder unter das Menüband legen, gespeichert wie die Darstellung nur im Browser (`vertretungsplan.tabs`).
- **Zentrale Ansicht:** Der Vertretungsplan wird primär in einer übersichtlichen Tabelle dargestellt, standardmäßig **sortiert nach Datum und Stunde**.
- **Filterbarkeit:** Die Tabelle muss nach Datum, Klasse, Lehrer, Raum und Lerngruppe filterbar sein.
- **Modern & Ergonomisch:** Nutzung von CSS Grid und Flexbox. Klare Typografie, ausreichend Whitespace, hohe Kontraste.
- **Theming:** Unterstützung von Light- und Dark-Mode via CSS Custom Properties (`var(--bg-color)`, etc.).
- **Responsiv:** Muss auf Desktop (Hauptarbeitsplatz Sekretariat) und Tablet (Lehrerzimmer) gut bedienbar sein.
- **Tastatur-Shortcuts:** Unterstützung für `Tab`, `Enter`, `Strg+S` (Speichern), `Strg+N` (Neuer Eintrag).
- **Datumswahl:** Nutzung eines nativen Datepickers (`<input type="date">`) für die Datumsauswahl. Leere Felder zeigen keinen Platzhalter „tt.mm.jjjj“, außer beim Eintippen (vom User so gewünscht; `js/ui/date-fields.js`).
- **Standard-Vertretungen:** Schnellauswahl-Buttons für häufige Fälle ("Vertretung" als häufigster zuerst, dazu z.B. "Raumtausch", "Entfall (f.a.)", "Selbstlernen", "Stunde vorgezogen"), die die Felder `Art` und `Hinweis` automatisch vorbelegen.
- **Lerngruppen der Lehrkraft:** Im Eintragsformular schlägt `Lerngruppe` nur die Lerngruppen der abwesenden Lehrkraft vor. Sind für sie keine hinterlegt, erscheinen alle. Freie Eingaben bleiben möglich.
- **Mehrere Werte:** Lehrer, Vertreter, Klasse, Raum sowie Klasse alt und Raum alt nehmen mehrere Werte auf, durch Komma getrennt (`isList` in `ADOPTABLE_FIELDS`). Neben dem Feld öffnet ein Button eine Liste zum Ankreuzen. Immer mit `splitList()` auswerten. Namen in den Stammdaten dürfen deshalb kein Komma enthalten.
- **Mehrere Einträge nacheinander:** „Speichern und schließen“ oder „Speichern und offen lassen“ (alle Angaben bleiben stehen; unverändert wird nicht doppelt gespeichert). „Kopieren“ in der Planzeile öffnet das Formular mit den Angaben des Eintrags, das Speichern legt einen neuen an.
- **Einträge markieren:** Kästchen je Eintrag, je Tag und für alle angezeigten. Die Leiste am unteren Rand löscht die markierten Einträge (mit Rückfrage und „Rückgängig“) oder kopiert sie auf einen anderen Tag, wenn alle vom selben Tag sind. Markiert sind nur angezeigte Einträge; Filter und Zeitraum heben die Markierung ausgeblendeter auf.
- **Markieren in Stammdaten und Ausnahmen:** wie im Plan, gemeinsame Logik in `js/ui/selection.js`, hier nur zum Löschen. In den Stammdaten markiert das Kästchen im Kopf die Seite, „Alle … markieren“ alle Treffer der Suche. Die Markierung bleibt beim Blättern erhalten, die Leiste nennt die Anzahl auf anderen Seiten.
- **Markieren mit Tasten:** In allen Tabellen mit Kästchen schaltet Strg + Klick auf eine Zeile um, Umschalt + Klick markiert ab der zuletzt angeklickten Zeile, nur auf der angezeigten Seite. Ein einfacher Klick auf eine Zeile bewirkt nichts.
- **Tabellen:** kompakt und nur so breit wie ihr Inhalt (vom User so gewünscht; Klasse `data-table`, `css/tables.css`). Zusatzangaben stehen neben dem Wert, Symbole haben keinen Rahmen, bei Bedienung mit dem Finger bleiben sie groß. Bereiche mit Filterleiste stehen in `.table-area`, damit der Zeitraum mittig über der Tabelle bleibt. „Jede zweite Tabellenzeile einfärben“ ist eine Einstellung nur für den Browser, Standard aus (`vertretungsplan.stripes`); je Tag oder Monat wird neu gezählt. Zeilenfarben immer über `--row-color` setzen.
- **Ausdruck:** „Drucken“ fragt nach der Gruppierung (Tage, Lehrkräfte, Klassen, Räume; `js/core/print-groups.js`). Lehrkräfte zählen als `Lehrer` und als `Vertreter`, Klassen und Räume jeweils neu und alt. Einträge mit mehreren Werten stehen in jeder Gruppe. Auf Wunsch beginnt jede Gruppe auf einer neuen Seite und wiederholt den Kopf. Die letzte Wahl gilt nur für den Browser (`vertretungsplan.printGroups`, `vertretungsplan.printPages`) und auch für Strg+P.
- **Stammdaten-Listen:** Jede Tabelle hat, unabhängig von ihrer Länge (vom User so gewünscht), eine Suche über alle Spalten und eine Seitenleiste am unteren Rand (25, 50, 100 oder alle Zeilen, Standard 50; `js/core/list-page.js`). Nach dem Speichern wird zur Seite des Eintrags geblättert. Die Zeilenzahl gilt nur für den Browser (`vertretungsplan.pageSize`).
- **Schutz vor Datenverlust:** Nach dem Löschen von Planeinträgen und Stammdaten bietet die Meldung „Rückgängig“ an. `Esc` verwirft geänderte Formulare erst nach Rückfrage.

## Validierung (Nur als Warnung)
- **Keine harten Blocks:** Validierungsfehler dürfen das Speichern oder Erstellen nicht verhindern, sondern müssen als **visuelle Warnungen** (z.B. gelbe/rote Markierungen, Tooltip-Hinweise) dargestellt werden.
- **Prüfungen:** 
  - Fehlende Pflichtfelder (`Tag`, `Stunde`).
  - Doppelbuchungen (gleicher Lehrer oder gleicher Raum zur gleichen Zeit). Auch bei verschiedenen Lerngruppen derselben Lehrkraft wird gewarnt (vom User so gewünscht).
  - Ungültige Datumsformate oder Datumsangaben in der Vergangenheit.

## Ausnahmen
- Eigener Reiter „Ausnahmen“ (früher „Fehlzeiten“; vom User umbenannt, weil der Begriff zu negativ klang; `#fehlzeiten` leitet weiter) für abwesende Lehrkräfte, abwesende Klassen und gesperrte Räume. Gespeichert als `absences` in der JSON-Datei: `{ id, type: teacher|class|room, name, from, to, periodFrom, periodTo, note }`.
- Eine Ausnahme läuft durchgehend von (Tag, Stunde) bis (Tag, Stunde). Leere Stunden bedeuten ganztägig. Das Bis-Datum ist mit dem Von-Datum vorbelegt und wandert mit, solange beide gleich sind.
- **Zeitraumfilter:** Von/Bis mittig über der Tabelle wie im Plan. Es zählen alle Ausnahmen, die sich mit dem Zeitraum überschneiden. Standard ist ab heute ohne Ende, damit spätere Ausnahmen nicht übersehen werden.
- **Abgleich:** Je Schultag wird gezählt, wie viele Planeinträge die Ausnahme berücksichtigen (`Lehrer`, `Klasse`/`Klasse_alt`, `Raum_alt`). Ein Klick auf den Tag legt einen vorbelegten Eintrag an.
- **Warnungen im Plan:** fehlende Lehrkraft als Vertreter, abwesende Klasse (außer bei „Entfall“ und „Freisetzung“), gesperrter Raum.
- Die Ausnahmen werden nicht mit dem Stundenplan abgeglichen. Die App kann deshalb nicht prüfen, ob jede betroffene Stunde vertreten ist.
- Ausnahmen gehen weder an das SPH noch in Ausdruck oder E-Mails. Krankheitsangaben sollen nicht erfasst werden.

## Stundenplan
- Vor Arbeiten am Stundenplan den Abschnitt „Stundenplanmodul“ in `docs/geplant.md` lesen. Umgesetzt sind alle Schritte 1 bis 6: eigener Reiter `#stundenplan` vor „Vertretungen“ mit Planverwaltung, UVs (`js/core/courses.js`), Sperrzeiten (`js/core/locks.js`) und Wochenplan (`js/core/week-plan.js`, Oberfläche in `week.js`, `week-edit.js`, `week-drag.js`), Auswahl zum Ziehen (`js/core/course-drop.js`, `palette.js`, `palette-drop.js`), Aufsichten (`js/core/supervisions.js`, `js/ui/supervisions.js`), Übersicht der Konflikte (`js/core/conflicts.js`, `js/ui/conflicts.js`) und zweiter Plan (`week-panes.js`), Ausdruck (`js/core/timetable-print.js`, `js/ui/timetable-print.js`), Datenmodell in `js/core/timetables.js`, gespeichert als `timetables`.
- **Änderungen am Inhalt eines Plans** laufen immer über `Store.changeTimetable()`. Es liefert auch das „Rückgängig“, das nur die betroffenen Datensätze zurücknimmt, und füllt den Verlauf für „Rückgängig“ und „Wiederholen“ im Menüband (je Plan, nur bis zum Neuladen).
- **UV-Tabelle:** direkt bearbeitbar. Nach einer Änderung werden die Zeilen nur aktualisiert, nicht neu aufgebaut, sonst gehen Fokus und Klicks verloren. Felder mit Stammdaten nutzen `createChoiceButton()` (`js/ui/choice.js`).
- **Wochenplan:** `WeekPlan` ist eine Sicht auf den Plan und wird nach jeder Änderung neu angelegt (`updateCourses()`). Alles, was Ziehen kann, muss auch mit Klick und Tastatur gehen. Zeilenhöhe und Breite der UV-Box gelten nur für den Browser (`ViewSettings`, `vertretungsplan.timetable.…`).
- **Zwei Pläne:** `weekView`, `weekGrid` und `weekScroll` gehören immer zum zuletzt benutzten Plan. Wer einen bestimmten meint, nutzt `setPane()` oder `withPane()`. Was eine Box zeigt, wird in ihrem Kopf umgeschaltet; im Menüband blenden „Links“ und „Rechts“ die Boxen ein und aus, „Zwei Pläne“ und „Konflikte“ führen direkt dorthin.
- **Oberfläche wie im Entwurf** (vom User so gewünscht): Aufbau, Reihenfolge, Farben und Texte des Stundenplans richten sich nach dem gemeinsam erarbeiteten Entwurf, auch bei weiteren Schritten; vor dem Abschluss im Bild vergleichen. Auf breiten Fenstern füllen die drei Boxen das Fenster, gescrollt wird nur in ihnen (`css/week.css`, Test `layout`). Ergänzt sind nur „Alle Pläne“, die Kästchen in der UV-Tabelle, die Auswahl im Dialog „Sperrzeiten“ und auf Wunsch des Users getrennte Karten vor und nach einer Pause (`createWeekCards()`), freie Werte und das Zuordnen per Doppelklick in der Auswahl (`js/ui/assign.js`; die Ansicht wechselt er nur, wenn im Plan nichts ausgewählt ist) und „Duplizieren“ (Test `assign`).
- **Mitwachsende Dauer:** `isAuto` kennzeichnet UVs, die durch Ablegen entstanden sind. Dauer und Verteilung folgen ihrer einzigen Stunde, bis sie von Hand geändert werden.
- **Ausdruck:** Vorschau und Ausdruck erzeugt derselbe Code (`createTimetablePage()`). Gedruckt wird die im Wochenplan gewählte Woche oder alle Wochen, Strg+P druckt nur den angezeigten Plan. Aufsichten stehen nie in Plänen von Klassen und Räumen.
- **Verweise** laufen immer über die `id`, auch auf die Zeiten der Stundentafel. Fehlt das Ziel, bleibt der Verweis stehen. Vor dem Löschen verwendeter Stammdaten nennt `Store.describeUses()` die betroffenen Stellen, entfernt wird dort nichts (vom User so entschieden).
- **Gültigkeit:** Es gilt der Plan mit dem jüngsten erreichten „gültig ab“. Entwürfe gelten nie, eine Kopie ist zunächst ein Entwurf. Bei gleichem Datum gilt der zuletzt angelegte, mit Warnung.
- Der letzte Plan lässt sich nicht löschen. Der Import „Nur Stammdaten“ lässt die Pläne unverändert.

## Kalender
- Vor Arbeiten am Kalender, an unterrichtsfreien Zeiten, am Terminimport oder Ferienabruf `docs/kalender.md` lesen.
- Eigener Reiter „Kalender“ mit Schulterminen (`events` in der JSON-Datei). „Unterrichtsfrei“ gilt für die ganze Schule, ganztägig oder für Teile des Tages. Dort zählt der Abgleich der Ausnahmen keine offenen Tage, und Planeinträge erhalten eine Warnung.
- App und Schulportal führen getrennte Kalender: Import aus dem Schulportal ja, **Export nein** (vom User so entschieden). Vorhandene Termine werden beim Import übersprungen.
- Anzeige als Liste oder Monat (`vertretungsplan.calendarView`, gilt nur für den Browser). „Drucken“ und Strg+P drucken im Kalender, was gerade angezeigt wird.

## Einstellungen der App
- Eigener Reiter „Einstellungen“. Die Werte werden als `settings` in der JSON-Datei gespeichert und beim Öffnen übernommen; der Nur-Stammdaten-Import lässt sie unverändert.
- **Bereiche** (vom User so gewünscht): Darstellung, Planung, Funktionen, Sicherheit, Daten, Über die App. Eigene Adressen, z. B. `#einstellungen/daten`. Neue Bereiche in `src/html/settings.html` ergänzen (Link und Element mit `data-settings`), erst wenn es dort etwas einzustellen gibt. Module zum Ein- und Ausschalten gehören zu „Funktionen“. Bei jeder Einstellung angeben, ob sie nur für den Browser gilt oder in der Datei steht.
- **Schriftgröße und Zoom** (`zoom`, in Prozent): skaliert Schrift und alle Elemente gemeinsam, nicht den Ausdruck.
- **Schuljahr** (`schoolYearFrom`, `schoolYearTo`, `secondHalfFrom`, Bereich „Planung“): Beginn, Ende und Beginn des 2. Halbjahres, ohne Voreinstellung. `SchoolYear` (`js/core/school-year.js`) teilt es in Kalenderwochen ein, Grundlage für die Perioden.
- **Unterrichtstage** (`schoolDays`, 1 = Montag bis 7 = Sonntag, Standard Montag bis Freitag): Wochentage immer mit `isSchoolDay()` prüfen, nie Samstag und Sonntag fest annehmen (vom User so gewünscht).
- **E-Mail-Benachrichtigung** (`emailNotifications`): blendet die Benachrichtigung der Lehrkräfte ein oder aus.
- **Stundenplan** (`timetable`): blendet den Reiter „Stundenplan“ ein (Standard) oder aus, vorhandene Pläne bleiben erhalten.
- **Verschlüsselung:** Passwort einrichten oder ändern, Gerät merken, sperren, ausschalten.
- **Einzelne Listen leeren:** Kalender und jede Stammdaten-Liste (`Store.clearList()`), mit Rückfrage und „Rückgängig“. Vertretungen und Ausnahmen bleiben unverändert. Beim Leeren der Klassen entfallen die Zuordnungen in den Lerngruppen.
- **Daten löschen:** Entfernt nach Rückfrage alle `localStorage`-Schlüssel mit dem Präfix `vertretungsplan.` und die Datenbank `vertretungsplan` in `IndexedDB`. Neue Schlüssel müssen dieses Präfix verwenden. Das Export-Log lässt sich unter „Export & Log“ einzeln löschen.

## Verschlüsselung
- Vor Arbeiten an `Vault`, `BrowserStorage`, `DeviceKey`, Passwort oder Dateiformat `docs/verschluesselung.md` lesen.
- Freiwillig. Ohne Passwort enthalten gespeicherte Dateien den SPH-API-Key **nicht**.
- Den gesperrten Stand im Browser darf nichts überschreiben.
- Passwort, Code und Schlüssel nie protokollieren, speichern oder in Meldungen anzeigen (der Wiederherstellungscode wird genau einmal gezeigt).

## Updatekonzept
- Vor Änderungen am Datenformat, an der Update-Suche oder am Release `docs/updates.md` lesen.
- Neue Felder und Listen erhöhen die Formatnummer nicht; Listen mit `optional: true` anlegen. Unbekannte Felder neuerer Versionen müssen erhalten bleiben.
- Schritte in `Migrations.STEPS` nie löschen, umsortieren oder nach einer Veröffentlichung ändern. Vorhandene Beispieldateien in `tests/files/` nie ändern.
- Alle Wege, auf denen Daten in die App kommen, laufen durch `JSON_Handler.parse()`.
- Die App lädt nie Programmcode nach und führt keinen aus. Antworten von GitHub nur als Text anzeigen. Automatisch gesucht wird nur nach Zustimmung.

## Benachrichtigung der Lehrkräfte
- Die App versendet selbst keine E-Mails. Sie öffnet je Vertretungslehrkraft einen fertigen Entwurf im Webmail-Postfach: `<Webmail-Adresse>?path=/mail/action/compose&to=…&subject=…&body=…`.
- Jede Lehrkraft erhält nur ihre eigenen Vertretungen, ohne Namen der abwesenden Person.
- Der Inhalt der letzten Mail wird als `notifications` in der JSON-Datei gespeichert, um neue, geänderte und entfallene Vertretungen zu kennzeichnen.

## Architektur (Vanilla JS)
Aufbau von `src/` (Einzelheiten in `README.md`):
- `src/index.html` bindet alle Teile per `@include` in fester Reihenfolge ein. `import`/`export` sind nicht möglich, weil Browser Module aus lokalen Dateien nicht laden.
- `js/data/` Beschreibungen, `js/core/` Fachlogik ohne DOM-Zugriff, `js/ui/` eine Datei je Ansicht oder Dialog, `html/` und `css/` entsprechend.
- Neue Ansichten melden sich mit `UI.addPart({ view, setup, start, render, create }, class { … })` an, Formulare in Dialogen mit `registerForm()` (Strg+S und `Esc`-Schutz).
- Dateien klein halten; wächst eine über etwa 400 Zeilen, aufteilen. Neue Fachlogik gehört nicht in `js/ui/`.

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

## Geplante Projektziele (noch nicht umgesetzt)
- **Kalender:** Verknüpfung mit Ausnahmen (`docs/geplant.md`).
- **Gemeinsame Plandatei** (zurückgestellt), **Server im Schulnetz** (später, freiwillig) und **Stundenplanmodul** (geplant, zuerst für Grundschulen): Beschreibung in `docs/geplant.md`.
- Alle erst nach ausdrücklicher Freigabe durch den User beginnen, das Stundenplanmodul Stufe für Stufe mit Bestätigung. Umgesetzt sind Stufe 1 (Perioden), Stufe 2 (Schritte 1 und 2: Grundlage, UVs und Sperrzeiten) und von Stufe 3 die Schritte 3 (Wochenplan), 4 (Ziehbereich und Aufsichten), 5 (Übersicht, zweiter Plan) und 6 (Ausdruck).

## Anweisungen für die KI
- Achte penibel darauf, dass der Code in `src/` und die erzeugte `planwerkstatt.html` nicht durch fehlende schließende Tags oder Syntaxfehler zerstört wird.
- Nutze für Tabellen (`<table>`) sauberes, barrierefreies HTML.
- Wenn du Bibliotheken für PDF/Excel-Export vorschlägst, müssen diese als **minified Inline-Script** in die HTML-Datei kopiert werden können. (Alternativ: Nutze native Browser-Print-Funktionen für PDF und reine String-Manipulation für CSV/Excel).
- Antworte auf Deutsch.
- Nach jeder fertigen Änderung in `src/` den Subagenten code-pruefer aufrufen und seine Funde klären, bevor der handbuch-pfleger läuft und committet wird.
- Nach jeder fertigen Änderung, die Nutzer sehen oder bedienen, den Subagenten handbuch-pfleger aufrufen, bevor committet wird.