# Import-Optionen für Stammdaten

## 1. CSV-Import: Stundentafel (`tableExport.csv`)
- **Trennzeichen:** Komma (`,`)
- **Spalten:** `Stunde`, `Kurzform`, `Von`, `Bis`
- **Beispiel:** `1.,1.,07:40:00,08:25:00,` oder `"2/3 Pause",2/3,09:10:00,09:30:00,`
- **Mapping:** 
  - `Stunde` → Bezeichnung (z.B. "1." oder "2/3 Pause")
  - `Kurzform` → Kurzbezeichnung (z.B. "1." oder "2/3")
  - `Von` → Beginn (z.B. "07:40:00")
  - `Bis` → Ende (z.B. "08:25:00")
- **Parser-Hinweis:** Der CSV-Parser muss mit Komma als Trennzeichen umgehen können, ignoriert ein eventuelles trailing comma am Ende der Zeile und muss korrekt mit in Anführungszeichen gesetzten Werten (z.B. `"2/3 Pause"`) umgehen.

## 2. CSV-Import: Lehrkräfte (Export aus dem Schulportal)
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

## 3. JSON-Import: Nur Stammdaten (ohne Planeinträge)
- **Zweck:** Ermöglicht das Übertragen der Stammdaten (Schule, Lehrkräfte, Fächer, Stundentafel, Klassen, Lerngruppen, Räume, Hinweisvorlagen, Arten, Bemerkungsvorlagen) aus einer vorherigen JSON-Datei in die aktuelle App, **ohne** die Vertretungsplan-Einträge zu übernehmen.
- **Format:** Die JSON-Datei hat die gleiche Struktur wie der vollständige App-Export, enthält aber das Feld `entries` (Planeinträge) als leeres Array `[]`.
- **Verhalten:** Beim Import werden nur die Stammdaten geladen und die bestehenden Stammdaten der aktuellen App **überschrieben**. Die aktuellen Planeinträge bleiben erhalten.
- **Vorlagen:** Der Reiter „Vorlagen“ (Hinweisvorlagen, Arten, Bemerkungsvorlagen) gehört beim Import zu den Stammdaten.
- **UI:** Button „Alle importieren (JSON)“ im Menüband, nur im Bereich „Schule“ der Stammdaten.

## 4. Import: Lerngruppen (Excel oder CSV)
- **Dateien:** `.xlsx` (eigener Leser `js/core/xlsx-reader.js`, ohne Bibliothek) oder CSV mit Komma, Semikolon oder Tabulator. `.xls` und Dateien mit Kennwort werden mit einem Hinweis abgelehnt. In Excel-Dateien zählt das Blatt mit der passenden Kopfzeile.
- **Aufbau:** Wird an der Kopfzeile erkannt (`GroupImport.LAYOUTS`). Beide Aufbauten gehen als Excel und als CSV.
- **Aufbau „Kurse“:** eine Zeile je Kurs, Klasse und Lehrkraft, zusammengefasst über `Kurs_Bezeichnung`.
  - `Kurs_Bezeichnung` → Bezeichnung (eindeutiger Schlüssel), `Fach_Kuerzel` → Fach, `Kurs_Thema` → Beschreibung
  - `Schueler_Klasse` → Klassen (ist sie leer: `Kurs_Klasse`), `Fachlehrer_Kuerzel` → Lehrkräfte
  - Fehlende Fächer (`Fach_Bezeichnung`) und Lehrkräfte (`Fachlehrer_Name`, „Nachname, Vorname“) werden angelegt (vom User so gewünscht), vorhandene nicht verändert. Der Dialog nennt sie vorher. Fehlende Klassen sind zum Anlegen vorausgewählt.
  - Alle anderen Spalten werden ignoriert.
- **Aufbau „LUSD-Name“:** `LUSD-Name` → Bezeichnung (eindeutiger Schlüssel), `Name` → Beschreibung, `Klasse(n)` → zugeordnete Klassen (durch Komma getrennt), `Lehrkraft` → Kürzel der Lehrkräfte (in der Datei durch Leerzeichen getrennt). Alle anderen Spalten werden ignoriert, Zeilen ohne `LUSD-Name` übersprungen.
- **Voller Import:** Ersetzt alle gespeicherten Lerngruppen. Lerngruppen, die nicht in der Datei stehen, werden gelöscht.
- **Teilimport:** Ergänzt fehlende und aktualisiert vorhandene Lerngruppen, löscht nichts.
- Vor dem Import zeigt ein Dialog die Auswirkungen. Unbekannte Klassen werden nur nach ausdrücklicher Auswahl angelegt. Unbekannte Kürzel bleiben bei der Lerngruppe gespeichert, werden aber nicht als Lehrkraft angelegt.

## 5. Manuelle Erfassung: Fächer, Klassen, Räume, Hinweisvorlagen, Arten, Bemerkungsvorlagen
- Diese sechs Stammdaten-Typen werden **ausschließlich manuell** über die UI erfasst (kein CSV-Import).
- CRUD-Operationen (Erstellen, Bearbeiten, Löschen) müssen für alle Stammdaten-Typen verfügbar sein.
- **Übernahme nur nach Bestätigung:** Unbekannte Lehrkräfte (Kürzel), Fächer, Räume, Klassen, Lerngruppen, Hinweise und Arten werden nach dem Verlassen des Felds im Eintragsformular mit einem Icon-Button daneben angeboten. Nur ein Klick darauf übernimmt sie in die Stammdaten oder Vorlagen, das Speichern des Eintrags nicht. Für die Bemerkung bei Fehlzeiten gilt dasselbe.
