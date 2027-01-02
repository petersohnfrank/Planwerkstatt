# Stammdaten importieren

Speichern Sie vor einem Import Ihre Daten mit „Speichern“.

## Lehrkräfte aus dem Schulportal

Die Datei ist eine CSV-Datei mit Semikolon und den Spalten `Lehrer_Kuerzel`, `Nachname` und `Vorname`. Eine Spalte `E-Mail` wird mit übernommen. Alle anderen Spalten werden ignoriert. <!-- TODO: klären: Wo wird diese Datei im Schulportal erzeugt? -->

1. Öffnen Sie „Stammdaten“, Bereich „Lehrkräfte“.
2. Klicken Sie auf „CSV importieren (Schulportal)“.
3. Wählen Sie die Datei.

## Stundentafel

Die Datei `tableExport.csv` ist eine CSV-Datei mit Komma und den Spalten `Stunde`, `Kurzform`, `Von` und `Bis`. <!-- TODO: klären: Aus welchem Programm stammt tableExport.csv? -->

1. Öffnen Sie „Stammdaten“, Bereich „Stundentafel“.
2. Klicken Sie auf „CSV importieren (tableExport)“.
3. Wählen Sie die Datei.

Beim Import von Lehrkräften und Stundentafel werden Einträge mit gleichem Kürzel aktualisiert und neue ergänzt. Gelöscht wird nichts. Leere Felder der Datei überschreiben nichts. Dieser Import lässt sich nicht mit „Rückgängig“ zurücknehmen.

Groß- und Kleinschreibung zählt beim Vergleich nicht. Steht in der App „Mus“ und in der Datei „MUS“, entsteht kein zweiter Eintrag. Der vorhandene Eintrag wird aktualisiert und erhält die Schreibweise der Datei. Die Meldung nennt solche Fälle:

„… nur in Groß- und Kleinschreibung verschieden und deshalb zusammengeführt, bitte prüfen: Mus → MUS“

Prüfen Sie diese Einträge.

## Lerngruppen aus Excel oder CSV

Möglich sind `.xlsx` und CSV (Komma, Semikolon oder Tabulator). Das alte Format `.xls` und Dateien mit Kennwort gehen nicht. Die App erkennt zwei Aufbauten an der Kopfzeile:

| Aufbau | Nötige Spalten | Weitere genutzte Spalten |
|---|---|---|
| Ein Kurs je Zeile | `LUSD-Name`, `Klasse(n)`, `Lehrkraft` | `Name` |
| Eine Zeile je Kurs, Klasse und Lehrkraft | `Kurs_Bezeichnung`, `Fach_Kuerzel`, `Fachlehrer_Kuerzel`, `Schueler_Klasse` | `Fach_Bezeichnung`, `Fachlehrer_Name`, `Kurs_Thema`, `Kurs_Klasse`, `Schuljahr` |

<!-- TODO: klären: Aus welchen Programmen stammen die beiden Dateiarten? -->

1. Öffnen Sie „Stammdaten“, Bereich „Lerngruppen“.
2. Klicken Sie auf „Importieren (Excel, CSV)“.
3. Wählen Sie die Datei.
4. Wählen Sie die „Art des Imports“.
5. Prüfen Sie die Vorschau.
6. Entscheiden Sie, ob fehlende Klassen angelegt werden sollen.
7. Klicken Sie auf „Importieren“ oder „Alle ersetzen“.

<!-- SCREENSHOT: Dialog „Lerngruppen importieren“ mit Vorschau -->

| Art des Imports | Wirkung |
|---|---|
| Teilimport: fehlende ergänzen, vorhandene aktualisieren | Löscht nichts. |
| Voller Import: alle gespeicherten Lerngruppen ersetzen | Löscht Lerngruppen, die nicht in der Datei stehen. |

Werden beim vollen Import Lerngruppen gelöscht, die ein Stundenplan noch verwendet, nennt die Vorschau das: „Noch verwendet: …“ Nach dem Import steht bei den betroffenen UVs „fehlende Lerngruppe“.

Beim zweiten Aufbau legt die App fehlende Fächer und Lehrkräfte an. Der Dialog nennt sie vorher. Beim Aufbau mit `LUSD-Name` werden unbekannte Kürzel nur bei der Lerngruppe gespeichert.

Nach dem Import können Sie in der Meldung auf „Rückgängig“ klicken. Das geht nicht mehr, wenn Sie inzwischen Lerngruppen, Klassen, Fächer oder Lehrkräfte geändert haben.

## Alle Stammdaten aus einer gespeicherten Datei

So übernehmen Sie Stammdaten und Vorlagen aus einer früher gespeicherten JSON-Datei, ohne Vertretungen und Stundenpläne zu ändern.

1. Öffnen Sie „Stammdaten“, Bereich „Schule“.
2. Klicken Sie auf „Alle importieren (JSON)“.
3. Wählen Sie die Datei.
4. Geben Sie bei einer verschlüsselten Datei das Passwort ein.
5. Bestätigen Sie mit „Ersetzen“.

Die vorhandenen Stammdaten werden **überschrieben**, auch Schule, API-Key und Vorlagen. Vertretungen, Stundenpläne, Ausnahmen, Termine, Einstellungen und Export-Log bleiben erhalten.

Fehlen in der Datei Stammdaten, die noch in einem Aufsichtsbereich oder Stundenplan verwendet werden, nennt die Rückfrage das: „Einige Stammdaten fehlen in der Datei. Noch verwendet: …“ Brechen Sie in diesem Fall ab, wenn Sie die Angaben behalten möchten.
