# Kalender und Terminverwaltung

## Grundsätze (vom User festgelegt)
- **Zwei unabhängige Kalender:** App und Schulportal werden getrennt geführt. Es gibt **keinen Export** ins Schulportal, weil dort jeder erneute Import die Termine doppelt anlegt (vom User getestet).
- **Unterrichtsfrei** gilt immer für die ganze Schule, für ganze Tage oder für einen Teil des Tages (von Stunde bis Stunde oder nach Uhrzeit).
- In unterrichtsfreien Zeiten ist keine Vertretung nötig.

## Daten
- Liste `events` in der JSON-Datei: `{ id, title, kind, from, to, timeFrom, timeTo, periodFrom, periodTo, place, description, audience, responsible, isFree }`. Ein Termin läuft durchgehend vom Beginn bis zum Ende, leere Zeiten bedeuten ganztägig. Gespeichert sind entweder Uhrzeiten oder Stunden.
- `school.state`: zuletzt für den Ferienabruf gewähltes Bundesland (Kürzel wie `HE`).
- Der Import „Nur Stammdaten“ lässt Termine unverändert.

## Unterrichtsfreie Zeiten (`FreeTimes` in `js/core/calendar.js`)
- Uhrzeiten werden über die Stundentafel den Stunden zugeordnet. Frei ist eine Stunde nur, wenn sie ganz in der freien Zeit liegt. Ohne Uhrzeiten in der Stundentafel ist keine Zuordnung möglich, der Tag bleibt offen.
- **Fehlzeiten:** Tage, an denen die Fehlzeit nur freie Stunden betrifft, zählen nicht mit und stehen als „frei“ im Abgleich, aufeinanderfolgende zusammengefasst. Teilweise freie Tage bleiben offen, mit Hinweis.
- **Plan:** Warnung für Einträge in freien Stunden, keine Sperre.

## Monatsansicht und Ausdruck
- `js/core/calendar-month.js` verteilt die Termine auf Wochen (Montag bis Sonntag, Kalenderwoche nach ISO 8601). Mehrtägige Termine stehen an jedem Tag. Am Rand erscheinen auch die Tage der Nachbarmonate.
- Suche und „Nur unterrichtsfrei“ gelten auch im Monat, Von und Bis nur in der Liste. Termine ohne gültiges Datum stehen nur in der Liste, der Monat nennt ihre Anzahl.
- Das Monatsblatt passt bei üblicher Anzahl von Terminen auf eine Seite A4 quer. Unterrichtsfreies ist im Ausdruck zusätzlich mit „(frei)“ beschriftet, weil Browser Hintergründe meist nicht drucken.

## Import aus dem Schulportal (`js/core/calendar-import.js`)
- CSV-Export des Tooladmins (oder als `.xlsx` gespeichert): UTF-8 mit BOM, Semikolon, Spalten `Titel;Art;Von_Datum;Von_Uhrzeit;Bis_Datum;Bis_Uhrzeit;Beschreibung;Ort;Zielgruppe;Verantwortlich`, Datum `TT.MM.JJJJ`, Uhrzeit `SS:MM` (SPH-Knowledgebase Art. 531).
- `00:00` als Beginn und `23:59` als Ende bedeuten „offen“, beides zusammen ganztägig.
- **Vorhanden:** gleicher Titel, Beginn und Ende (die Datei enthält keine Kennung). Solche Termine werden übersprungen, auch doppelte innerhalb der Datei.
- **Möglicherweise geändert:** gleicher Titel am selben Tag mit anderer Zeit. In der Vorschau nicht vorausgewählt; ausgewählt ändert sich der vorhandene Termin.
- „Unterrichtsfrei“ steht nicht in der Datei. Vorausgewählt nach Terminart (`Calendar.FREE_KINDS`), in der Vorschau änderbar.
- iCal ist nicht vorgesehen: Das SPH erlaubt keinen direkten Abruf (keine CORS-Freigabe), Zielgruppe und Verantwortlich fehlen darin, und der Link enthält einen Schlüssel.

## Ferien und Feiertage (`js/core/holidays.js`)
- Quelle ist die OpenHolidays API (`openholidaysapi.org`, Daten unter ODbL 1.0, Quelle im Dialog genannt), je Bundesland und Schuljahr (August bis Juli). Kostenlos, ohne Anmeldung und aus der lokalen Datei abrufbar.
- Nur auf Knopfdruck. Übertragen werden Bundesland und Zeitraum, keine Schuldaten. Antworten prüfen und nur als Text verwenden.
- Feiertage, die nur örtlich oder halbtags gelten, sind nicht vorausgewählt.
- schulferien.org ist nicht nutzbar: kein direkter Abruf (keine CORS-Freigabe), die API ist kostenpflichtig, Weiterverbreitung nur mit Zustimmung. Die hessischen Ferien 2026 bis 2028 stimmen in beiden Quellen überein.
- Tests bilden die Antworten nach und fragen nie die echte Schnittstelle ab.
