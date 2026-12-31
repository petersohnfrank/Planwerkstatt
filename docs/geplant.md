# Geplante Projektziele (noch nicht umgesetzt)

## Kalender: nächste Abschnitte
**Status:** Abschnitt 1 (Liste, unterrichtsfreie Zeiten, Import, Ferienabruf) und 2 (Monatsansicht und Ausdruck) sind umgesetzt, siehe `docs/kalender.md`. Den dritten erst nach Freigabe durch den User beginnen.

3. **Verknüpfung** mit Vertretungen und Fehlzeiten, z. B. aus einer Klassenfahrt eine Fehlzeit anlegen.

- Offen: Soll sich der Kalender in den Einstellungen ausblenden lassen?
- Unterrichtsfreie Zeiten gemeinsam mit dem Stundenplanmodul nutzen.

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

Die Vorlagen (Hinweise, Arten, Bemerkungen) stehen inzwischen in einem eigenen Reiter. Die Entwürfe sind älter.

Drei Entwürfe lagen vor, entschieden ist nichts:
- **A (Empfehlung):** Bereiche als Felder im Menüband, davor „Hinzufügen“ und „Importieren“ an festen Plätzen (ausgegraut, wenn nicht möglich).
- **B:** Nur die Bereiche im Menüband, die Aktionen an der Tabelle.
- **C:** Bereiche als Liste links neben der Tabelle; bietet Platz für beliebig viele Bereiche.

Gruppen in allen Entwürfen: Schule (Schule, Stundentafel, Räume), Unterricht (Lehrkräfte, Fächer, Klassen, Lerngruppen), Vorlagen (Hinweise, Arten, Bemerkungen).
