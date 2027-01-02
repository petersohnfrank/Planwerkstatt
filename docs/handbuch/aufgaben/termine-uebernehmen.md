# Termine importieren und Ferien abrufen

## Aus dem Schulportal importieren

Sie brauchen die CSV-Datei aus dem Schulkalender des Schulportals. Auch eine als `.xlsx` gespeicherte Fassung geht. <!-- TODO: klären: Über welchen Menüpunkt im Schulportal wird die CSV-Datei erzeugt (Tooladmin)? -->

1. Öffnen Sie den Reiter „Kalender“.
2. Klicken Sie auf „Aus Schulportal importieren“.
3. Wählen Sie die Datei.
4. Prüfen Sie im Dialog „Termine übernehmen“ die Liste.
5. Wählen Sie ab, was Sie nicht möchten.
6. Prüfen Sie je Termin das Kästchen „Unterrichtsfrei“.
7. Klicken Sie auf „Übernehmen (…)“.

Die Datei braucht die Spalten `Titel`, `Art`, `Von_Datum`, `Von_Uhrzeit`, `Bis_Datum` und `Bis_Uhrzeit`.

So behandelt die App Termine, die es schon gibt:

- Gleicher Titel, Beginn und Ende: Der Termin wird übersprungen.
- Gleicher Titel am selben Tag mit anderer Zeit: Er steht als „Möglicherweise geändert“ in der Liste und ist nicht vorausgewählt. Wählen Sie ihn aus, wird der vorhandene Termin angepasst.

Die App schreibt keine Termine ins Schulportal.

<!-- SCREENSHOT: Dialog „Termine übernehmen“ -->

## Ferien und Feiertage abrufen

Dafür ist eine Internetverbindung nötig.

1. Öffnen Sie den Reiter „Kalender“.
2. Klicken Sie auf „Ferien abrufen“.
3. Wählen Sie das „Bundesland“. Vorbelegt ist Hessen oder Ihre letzte Wahl.
4. Wählen Sie das „Schuljahr“.
5. Klicken Sie auf „Abrufen“.
6. Prüfen Sie die Liste.
7. Klicken Sie auf „Übernehmen (…)“.

Die Daten stammen von der OpenHolidays API (Daten unter ODbL). Übertragen werden Bundesland, Zeitraum und Ihre IP-Adresse, aber keine Schuldaten.

Feiertage, die nur örtlich oder halbtags gelten, sind nicht vorausgewählt. Bewegliche Ferientage Ihrer Schule tragen Sie selbst ein.

## Übernahme rückgängig machen

1. Klicken Sie in der Meldung nach der Übernahme auf „Rückgängig“.

Das geht nicht mehr, wenn Sie inzwischen Termine geändert haben.
