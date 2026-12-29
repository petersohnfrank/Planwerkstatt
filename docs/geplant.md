# Geplante Projektziele (noch nicht umgesetzt)

## Nächstes Modul: Kalender und Terminverwaltung (in Planung)
**Status:** Wird gemeinsam mit dem User geplant. Noch nichts umsetzen, erst nach ausdrücklicher Freigabe.

- **Ziel:** Schultermine in der App verwalten und als CSV-Datei für den Schulkalender im Schulportal ausgeben.

**Vorgaben des Schulkalenders** (SPH-Knowledgebase Art. 531, 581, 605, 689, 701)
- **Kein automatischer Upload beschrieben:** Die CSV-Datei lädt ein Tooladmin von Hand im Schulkalender hoch („Einstellungen“, „Import“). Eine Schnittstelle wie beim Vertretungsplan nennt die Knowledgebase nicht.
- **Format:** UTF-8, Semikolon, Kopfzeile `Titel;Art;Von_Datum;Von_Uhrzeit;Bis_Datum;Bis_Uhrzeit;Beschreibung;Ort;Zielgruppe;Verantwortlich`
- **Datum** `TT.MM.JJJJ`, **Uhrzeit** `SS:MM`. Fehlt der Beginn, gilt 00:00, fehlt das Ende, gilt 23:59. Fehlen beide, ist der Termin ganztägig.
- **Alles oder nichts:** Bei einem einzigen Fehler wird kein Termin angelegt.
- **Art** muss im Schulkalender schon angelegt sein. „Ferien“ gilt auch für Feiertage und bewegliche Ferientage. „Abitur“, „Arbeiten“, „Klausuren“, „Pausenaufsicht“, „Schulwochen“, „Stundenplan“ und „Vertretungen“ nutzt das SPH für eigene Einblendungen.
- **Zielgruppe** (mehrere durch Komma): `alle`, `lul`, `sus`, `ö`, `Stufe 10`, `Klasse 10G3`, `KmL 10G3` (Klasse mit Lehrkräften; das Beispiel im Artikel schreibt abweichend „KuL“), manuelle Gruppen nur mit Abkürzung (`G-1`). Einzelne Lehrkräfte und Lerngruppen sind im Import nicht möglich.
- Nur `ö` zeigt den Termin auf der Homepage, nicht aber angemeldeten Personen. Eltern sehen immer, was die Lernenden sehen.
- **Verantwortlich:** Kürzel der Lehrkraft.
- Tooladmins können die Termine eines Schuljahres exportieren, anpassen und wieder importieren. Der Export hat dieselben Spalten wie der Import (Angabe des Users).
- Der Kalender lässt sich auch als iCal abrufen, über einen persönlichen Link mit Schulnummer und Schlüssel. An einer Testschule geprüft:
  - Enthalten sind Titel (`SUMMARY`), Beginn und Ende, `DESCRIPTION`, `LOCATION`, Terminart (vermutlich `CATEGORIES`, dort „Termin“), `UID` und `LAST-MODIFIED`. **Zielgruppe und Verantwortlich fehlen.**
  - Ganztägige Termine stehen als `VALUE=DATE`, das Ende ist der Tag **nach** dem letzten Termintag.
  - Die `UID` endet auf eine laufende Nummer des Termins. Ob sie bei Änderungen gleich bleibt, ist noch zu prüfen.
  - **Kein direkter Abruf aus der App:** Das SPH erteilt keine CORS-Freigabe, der Browser verweigert das Lesen (geprüft in Chrome aus der lokalen Datei).

**Vom User festgelegt**
- **Feld „Unterrichtsfrei“** je Termin: Findet an diesem Termin Unterricht statt? Gedacht für Ferien, Feiertage und andere freie Tage. Es gilt immer für die ganze Schule.
- Unterrichtsfrei können auch **einzelne Stunden** sein (von Stunde bis Stunde), nicht nur ganze Tage.
- **Wirkung:** An unterrichtsfreien Tagen ist keine Vertretung nötig. Fehlt eine Lehrkraft eine Woche und liegt darin ein Feiertag, zählt dieser Tag im Abgleich der Fehlzeiten nicht als offen.
- **Quellen für Termine:** CSV-Export des Tooladmins und iCal.

**Vorschlag, noch nicht entschieden**
- Eigener Reiter „Kalender“, abschaltbar in den Einstellungen. Termine als eigene Liste in der JSON-Datei, Terminarten und Zielgruppen als Stammdaten.
- **Stufe 1:** Termine erfassen, bearbeiten, kopieren und löschen, Liste mit Von/Bis-Filter und Suche, Warnungen nach den Regeln oben, CSV-Export und -Import im Format des Schulkalenders. Dazu „Unterrichtsfrei“ mit Wirkung auf Fehlzeiten und Plan.
- **Stufe 2:** Monatsansicht und Ausdruck.
- **Stufe 3:** iCal-Import, Termine ins neue Schuljahr übernehmen (auswählen, neue Daten vergeben).
- **Stufe 4:** Verknüpfung mit Vertretungen und Fehlzeiten, z. B. aus einer Klassenfahrt eine Fehlzeit anlegen.
- Exportierte Termine merken, damit die nächste Datei nur neue enthält. Auf geänderte und gelöschte weist die App hin, sie sind im SPH von Hand anzupassen.
- **Unterrichtsfrei und Schulportal:** Das CSV-Format hat dafür keine Spalte. Die App merkt sich die Angabe selbst und schlägt sie anhand der Terminart vor („Ferien“ und „Ferien & freie Tage“ vorausgewählt, weitere Arten einstellbar). Je Termin änderbar, ein erneuter Import überschreibt das nicht.
- **Abgleich der Fehlzeiten:** Freie Tage bleiben sichtbar, aber als frei gekennzeichnet, z. B. „Do., 03.10. frei (Feiertag)“. Planeinträge an freien Tagen erhalten eine Warnung, gesperrt wird nichts.
- **iCal als Datei:** Die App liest eine heruntergeladene `.ics`-Datei, da der direkte Abruf nicht möglich ist. Sie eignet sich für Ferien und freie Tage; für alles Weitere ist der CSV-Export vollständiger.
- **Stunden und Uhrzeiten:** Das SPH kennt nur Uhrzeiten. Termine erhalten in der App wahlweise Uhrzeiten oder Stunden; umgerechnet wird über die Stundentafel. Fehlt sie, weist die App darauf hin.
- **Teilweise freie Tage:** Betrifft die Fehlzeit an diesem Tag nur freie Stunden, zählt der Tag als frei. Sonst bleibt er offen, mit Hinweis wie „frei ab Stunde 5“. Die Warnung im Plan gilt nur für Einträge in den freien Stunden.
- Den iCal-Link speichert die App nicht. Er enthält einen Schlüssel und gehört nicht ins Repository.
- Unterrichtsfreie Tage gemeinsam mit dem Stundenplanmodul nutzen.

**Offene Fragen**
- Legt ein zweiter Import derselben Datei Termine doppelt an? Die Knowledgebase sagt dazu nichts, der User testet es.
- Ist die App oder das Schulportal die führende Stelle für Termine?
- Welche Ansicht ist die wichtigste: Liste, Monat oder Schuljahr?
- Stehen Ferien und Feiertage schon im Schulkalender, sodass der Import genügt?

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
