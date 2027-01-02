# Plan ins Schulportal übertragen

## Direkt hochladen

**Wichtig:** Der Upload ersetzt den gesamten Plan im Schulportal. Übertragen werden immer alle Einträge ab heute, unabhängig von Zeitraum und Filtern. Der Upload startet sofort nach dem Klick, ohne Rückfrage.

Voraussetzung: „Schulnummer“ und „SPH-API-Key“ stehen unter „Stammdaten“, Bereich „Schule“.

1. Öffnen Sie den Reiter „Export & Log“.
2. Prüfen Sie die Zeile „Einträge für den Upload“.
3. Klicken Sie im Menüband auf „Hochladen“.
4. Warten Sie auf die Abschlussmeldung. Lassen Sie die Seite solange offen.
5. Klicken Sie auf „Schulportal öffnen“ und prüfen Sie den Plan im Portal.

„Hochladen“ gibt es auch im Reiter „Vertretungen“.

Einträge ohne gültiges Datum oder ohne Stunde werden ausgelassen. Das Schulportal ignoriert außerdem Daten in der Vergangenheit. Gibt es keine Einträge ab heute, bleibt der Plan im Portal unverändert.

<!-- SCREENSHOT: Reiter „Export & Log“ mit Upload-Bereich und Protokoll -->

## Was während des Uploads passiert

1. Die Verbindung wird geprüft.
2. Die Ansicht im Schulportal wird gesperrt.
3. Der Plan wird übertragen.
4. Die Ansicht wird wieder freigegeben.

Kann der Browser die Antwort des Schulportals nicht lesen, erscheint die Meldung, dass der Plan gesendet wurde. Prüfen Sie dann im Portal, ob er angekommen ist.

## Ansicht wieder freigeben

Nach einem abgebrochenen Upload kann die Ansicht im Schulportal noch gesperrt sein.

1. Öffnen Sie den Reiter „Export & Log“.
2. Klicken Sie auf „Ansicht freigeben“.
3. Prüfen Sie im Portal, ob der Plan sichtbar ist.

## CSV-Datei erstellen

Mit der CSV-Datei können Sie den Plan selbst weiterverarbeiten. Sie hat das Format des Schulportals.

Aus dem Reiter „Vertretungen“:

1. Wählen Sie über der Tabelle den Zeitraum.
2. Klicken Sie auf „CSV exportieren“.

Die Spaltenfilter und „Nur mit Warnungen“ gelten für die Datei nicht.

Aus dem Reiter „Export & Log“:

1. Wählen Sie bei „CSV-Datei und Druck“ den Wert „Von“. Vorbelegt ist heute.
2. Wählen Sie „Bis (leer = ohne Ende)“.
3. Klicken Sie auf „CSV exportieren“.

Die Datei heißt zum Beispiel `vertretungsplan_sph_ab_2027-01-04_bis_2027-01-08.csv` und liegt im Download-Ordner. Sie ist nicht verschlüsselt.

## Export-Log

Im Reiter „Export & Log“ steht, wann gespeichert, exportiert, hochgeladen, gedruckt oder eine Mail geöffnet wurde. Die Spalten heißen „Zeitpunkt“, „Aktion“, „Datei / Zeitraum“ und „Status“.

### Log löschen

1. Klicken Sie im Menüband auf „Log löschen“.
2. Bestätigen Sie mit „Löschen“.

Bereits gespeicherte Dateien enthalten das Log weiterhin.
