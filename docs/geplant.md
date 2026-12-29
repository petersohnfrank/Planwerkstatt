# Geplante Projektziele (noch nicht umgesetzt)

## Nächstes Modul: Kalender und Terminverwaltung (in Planung)
**Status:** Wird gemeinsam mit dem User geplant. Noch nichts umsetzen, erst nach ausdrücklicher Freigabe.

- **Ziel:** Schultermine in der App führen und unterrichtsfreie Zeiten bei Fehlzeiten und Vertretungen berücksichtigen.

**Vom User festgelegt**
- **Zwei unabhängige Kalender:** App und Schulportal werden getrennt geführt. Es gibt **keinen Export** ins Schulportal, weil dort jeder erneute Import die Termine doppelt anlegt (vom User getestet).
- **Import aus dem Schulportal** über die CSV-Datei, die der Tooladmin exportiert. Schon vorhandene Termine ignoriert die App.
- **Feld „Unterrichtsfrei“** je Termin: Findet an diesem Termin Unterricht statt? Gedacht für Ferien, Feiertage und andere freie Zeiten. Es gilt immer für die ganze Schule, für ganze Tage oder von Stunde bis Stunde.
- **Wirkung:** In unterrichtsfreien Zeiten ist keine Vertretung nötig. Fehlt eine Lehrkraft eine Woche und liegt darin ein Feiertag, zählt dieser Tag im Abgleich der Fehlzeiten nicht als offen.
- **Ferien** lassen sich nach Bundesland importieren.
- **Reihenfolge:** Zuerst die Liste der Termine, die Monatsansicht im zweiten Abschnitt.

**Vorgaben und Prüfergebnisse**
- **CSV aus dem Schulportal** (an einem echten Export geprüft): UTF-8 mit BOM, Semikolon, Spalten `Titel;Art;Von_Datum;Von_Uhrzeit;Bis_Datum;Bis_Uhrzeit;Beschreibung;Ort;Zielgruppe;Verantwortlich`, Datum `TT.MM.JJJJ`, Uhrzeit `SS:MM`.
  - Ganztägige Termine stehen als `00:00` bis `23:59`. Leere Uhrzeiten (so erlaubt es der Import des SPH, Knowledgebase Art. 531) bedeuten dasselbe.
  - Zielgruppen stehen als `Ö, LuL, SuS`.
  - Die Terminart hilft nur, wenn die Schule sie passend pflegt: In der geprüften Datei hat auch Neujahr die Art „Termin“.
- **Kein Merkmal zum Wiedererkennen:** Die CSV-Datei enthält keine Kennung. Als gleich gilt ein Termin mit gleichem Titel, gleichem Beginn und gleichem Ende.
- **iCal aus dem Schulportal:** Kein direkter Abruf aus der App, das SPH erteilt keine CORS-Freigabe (geprüft). Zielgruppe und Verantwortlich fehlen darin. Der Link enthält einen Schlüssel und gehört nicht ins Repository. Da der CSV-Export mehr enthält, ist iCal nicht vorgesehen.
- **Ferien von schulferien.org:** Ferien (Hessen bis Januar 2030) und Feiertage. Kein direkter Abruf aus der App (keine CORS-Freigabe, geprüft). Die REST-API ist kostenpflichtig. iCal-Dateien je Bundesland und Jahr gibt es zum Herunterladen; ein automatischer Abruf wird auf die Übersichtsseite umgeleitet, ihr Aufbau ist noch nicht geprüft. Das Impressum untersagt Vervielfältigung, Weiterverbreitung und kommerzielle Nutzung ohne Zustimmung.
- **Ferien von OpenHolidays API** (`openholidaysapi.org`): Ferien und Feiertage je Bundesland als JSON, kostenlos und ohne Anmeldung, **direkt aus der App abrufbar** (geprüft in Chrome aus der lokalen Datei). Daten unter ODbL 1.0, Quelle nennen. Für Hessen sind Ferien bis Sommer 2028 enthalten. Alle hessischen Ferien von 2026 bis 2028 stimmen mit schulferien.org überein (verglichen).

**Vorschlag, noch nicht entschieden**
- Eigener Reiter „Kalender“, abschaltbar in den Einstellungen. Termine als eigene Liste in der JSON-Datei (`optional`), Bundesland als neue Angabe bei „Schule“.
- **Stufe 1:** Termine erfassen, bearbeiten, kopieren und löschen, Liste mit Von/Bis-Filter und Suche. „Unterrichtsfrei“ mit Wirkung auf Fehlzeiten und Plan. CSV-Import aus dem Schulportal. Ferien und Feiertage nach Bundesland abrufen.
- **Stufe 2:** Monatsansicht und Ausdruck.
- **Stufe 3:** Verknüpfung mit Vertretungen und Fehlzeiten, z. B. aus einer Klassenfahrt eine Fehlzeit anlegen.
- **Import mit Vorschau:** nennt neue, schon vorhandene und möglicherweise geänderte Termine (gleicher Titel am selben Tag, andere Uhrzeit). Letztere sind nicht vorausgewählt. Danach „Rückgängig“. Im Schulportal gelöschte Termine bleiben in der App.
- **Unterrichtsfrei beim Import:** Das CSV-Format hat dafür keine Spalte. In der Vorschau lässt sich je Termin ein Haken setzen. Vorausgewählt sind die Terminarten „Ferien“ und „Ferien & freie Tage“. Abgerufene Ferien und Feiertage sind immer unterrichtsfrei.
- **Ferienabruf:** Nur auf Knopfdruck, übertragen werden nur Bundesland und Zeitraum, keine Schuldaten. Technologie-Regel 3 ist dafür zu ergänzen. Ohne Internet lassen sich Ferien von Hand eintragen. Antworten nur als Text behandeln.
- **Abgleich der Fehlzeiten:** Freie Tage bleiben sichtbar, aber als frei gekennzeichnet, z. B. „Do., 03.10. frei (Feiertag)“. Planeinträge in freien Zeiten erhalten eine Warnung, gesperrt wird nichts.
- **Stunden und Uhrzeiten:** Termine erhalten wahlweise Uhrzeiten oder Stunden, umgerechnet wird über die Stundentafel. Fehlt sie, weist die App darauf hin.
- **Teilweise freie Tage:** Betrifft die Fehlzeit an diesem Tag nur freie Stunden, zählt der Tag als frei. Sonst bleibt er offen, mit Hinweis wie „frei ab Stunde 5“.
- Unterrichtsfreie Zeiten gemeinsam mit dem Stundenplanmodul nutzen.

**Offene Fragen**
- Ferien über die OpenHolidays API abrufen (empfohlen), zusätzlich heruntergeladene iCal-Dateien öffnen?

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
- **Platz in der App:** Eigener Reiter „Stundenplan“ vor „Vertretungen“, mit eigenen Gruppen im Menüband.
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

## Offene Idee: Stammdaten im Menüband
**Status:** Vom User zurückgestellt, bis alle Stammdaten und Funktionen vollständig sind. Bis dahin bleibt die zweite Reiterleiste.

Die Bereiche der Stammdaten sind bereits zahlreich. Zu klären ist, ob jeder Bereich ein eigenes Feld im Menüband bekommt, statt der zweiten Reiterleiste.

Drei Entwürfe lagen vor, entschieden ist nichts:
- **A (Empfehlung):** Bereiche als Felder im Menüband, davor „Hinzufügen“ und „Importieren“ an festen Plätzen (ausgegraut, wenn nicht möglich).
- **B:** Nur die Bereiche im Menüband, die Aktionen an der Tabelle.
- **C:** Bereiche als Liste links neben der Tabelle; bietet Platz für beliebig viele Bereiche.

Gruppen in allen Entwürfen: Schule (Schule, Stundentafel, Räume), Unterricht (Lehrkräfte, Fächer, Klassen, Lerngruppen), Vorlagen (Hinweise, Arten, Bemerkungen).
