# Daten sichern, öffnen und löschen

## Wo Ihre Daten liegen

- **Im Browser:** Die App speichert jede Änderung sofort als Zwischenstand. Beim nächsten Öffnen im selben Browser ist er wieder da.
- **In Dateien:** Nur mit „Speichern“ entsteht eine Sicherung, die Sie aufbewahren und weitergeben können.

Der Zwischenstand kann verloren gehen, zum Beispiel wenn die Browserdaten gelöscht werden. Speichern Sie deshalb regelmäßig.

## Speichern

1. Klicken Sie im Menüband auf „Speichern“ oder drücken Sie Strg+S.
2. Verschieben Sie die Datei aus dem Download-Ordner in einen geschützten Ordner.

Die Datei heißt zum Beispiel `vertretungsplan_2027-01-04_0730.json`. Sie enthält Personendaten.

Ohne Passwort enthält die Datei den SPH-API-Key **nicht**. Mit [Passwort](daten-verschluesseln.md) ist sie verschlüsselt und enthält den Key.

## Datei öffnen

1. Klicken Sie auf „Datei öffnen“.
2. Wählen Sie die JSON-Datei.
3. Geben Sie bei Bedarf das Passwort ein.
4. Bestätigen Sie mit „Ersetzen“.

**Die Datei ersetzt alle aktuellen Daten:** Stammdaten, Vorlagen, Stundenpläne, Planeinträge, Ausnahmen, Termine, Einstellungen und Export-Log. Das lässt sich nicht rückgängig machen. Speichern Sie vorher.

Enthält die Datei keinen API-Key und gehört sie zur selben Schulnummer, bleibt Ihr vorhandener Key erhalten.

Öffnen Sie eine verschlüsselte Datei mit anderem Passwort, gilt danach das Passwort der Datei auch in diesem Browser.

Nur die Stammdaten übernehmen Sie über [Alle importieren (JSON)](stammdaten-importieren.md).

## Zu mehreren arbeiten

Die App hat keinen Server. Wer mitarbeitet, öffnet die gespeicherte Datei in der eigenen App. Die Stände werden nicht zusammengeführt. Sprechen Sie ab, wer gerade arbeitet.

Haben Sie die App in zwei Tabs desselben Browsers offen, übernimmt jeder Tab die Änderungen des anderen.

## Listen leeren

Zum Beginn eines Schuljahres können Sie einzelne Listen leeren.

1. Öffnen Sie „Einstellungen“, Bereich „Daten“.
2. Klicken Sie bei der Liste auf „Leeren“.
3. Bestätigen Sie mit „Leeren“.

Vertretungen, Stundenpläne und Ausnahmen bleiben erhalten. Wird ein Eintrag der Liste noch in einem Aufsichtsbereich oder Stundenplan verwendet, nennt die Rückfrage das („Noch verwendet: …“). In der Meldung können Sie „Rückgängig“ wählen.

## Alle Daten aus dem Browser löschen

Zum Beispiel an einem gemeinsam genutzten Rechner.

1. Klicken Sie vorher auf „Speichern“, wenn Sie die Daten noch brauchen.
2. Öffnen Sie „Einstellungen“, Bereich „Daten“.
3. Klicken Sie auf „Alle Daten aus dem Browser löschen“.
4. Bestätigen Sie mit „Endgültig löschen“.

Gelöscht werden Vertretungen, Stundenpläne, Ausnahmen, Termine, Stammdaten, Vorlagen, API-Key, Export-Log und Einstellungen.

Gespeicherte Dateien im Download-Ordner und der Browserverlauf bleiben erhalten. Der Verlauf kann Adressen und Texte geöffneter Mails enthalten.
