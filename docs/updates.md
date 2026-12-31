# Updatekonzept
## Teil A: Datenformat (umgesetzt)
- Jede Datei enthält `version` (Datenformat, entscheidet über die Umwandlung) und `appVersion` (Release, nur für Meldungen).
- **Neue Felder und Listen:** Formatnummer nicht erhöhen, neue Listen in `LISTS` mit `optional: true` anlegen. Unbekannte Felder neuerer Versionen bleiben beim Lesen und Speichern erhalten (`Migrations.getUnknown`). Neue Bereiche in `JSON_Handler.parse` müssen das ebenso tun.
- **Umbauten,** die ältere Versionen nicht verstehen: einen Schritt an `Migrations.STEPS` anhängen, die Formatnummer steigt dadurch von selbst. Schritte nie löschen, umsortieren oder nach einer Veröffentlichung ändern. So bleiben Dateien auch über viele übersprungene Versionen lesbar.
- Alle Wege laufen durch `JSON_Handler.parse()`: Browserdaten, Dateien, Stammdaten-Import und Entschlüsseltes. Künftige Speicherorte (z. B. SQLite) müssen dieselbe Umwandlung nutzen.
- **Sicherung:** Vor der Umstellung des Browserstands wird das Original unter `vertretungsplan.sicherung` abgelegt, verschlüsselt wie zuvor. Es lässt sich unter „Einstellungen“, Bereich „Daten“ als Datei speichern. Geöffnete Dateien bleiben unverändert.
- **Neuere Daten in älterer App:** `NewerVersionError`. Die App bleibt gesperrt, fordert zum Aktualisieren auf und überschreibt nichts.
- **0.9.0 und 0.10.0** haben diesen Schutz noch nicht, waren aber laut User nicht an Schulen im Einsatz. Darauf ist keine Rücksicht nötig.
- **Tests:** `tests/files/` enthält je veröffentlichter Version Beispieldateien, die jede neue Version lesen können muss (Test `formats`). Vorhandene Beispieldateien nie ändern.

## Teil B: Updates finden und einspielen (umgesetzt)
- Button „Nach Updates suchen“ unter „Einstellungen“, in jedem Bereich. Er wechselt zu „Über die App“, wo das Ergebnis steht. Dazu eine automatische Prüfung einmal pro Woche, die beim ersten Start angeboten wird und **nur nach Zustimmung** läuft. Zustimmung und letztes Ergebnis gelten je Browser (`vertretungsplan.updates`) und stehen nicht in der App-Datei.
- Es erscheint höchstens eine Hinweisleiste: verfügbares Update, dann fehlender Passwortschutz, dann die Frage nach der Zustimmung.
- Abfrage: `https://api.github.com/repos/petersohnfrank/Planwerkstatt/releases/latest` (aus der lokal geöffneten Datei möglich, geprüft in Chrome und Firefox; höchstens 60 Abfragen je Stunde und IP-Adresse). Übertragen werden keine Schuldaten. Ohne Internet bleibt die App ohne Fehlermeldung nutzbar.
- „Daten sichern und Update laden“ speichert die Daten als Datei und lädt die neue `planwerkstatt.html`, die jedem Release als Anhang beiliegt. Das Ersetzen der alten Datei bleibt Handarbeit und wird erklärt.
- **Release:** `.github/workflows/release.yml` legt zu jeder hochgeladenen Kennzeichnung `vx.y.z` das Release an, mit `planwerkstatt.html` als Anhang und dem Abschnitt aus `CHANGELOG.md`. Dieser Text erscheint in der App und richtet sich an Schulen.
- Fehlt der Anhang, führt der Dialog nur zur Projektseite.
- Nach dem Wechsel bestätigt die App beim ersten Start die neue Version. Die vorherige steht als `appVersion` im gespeicherten Stand.
- **Sicherheit:** Die App lädt nie Programmcode nach und führt keinen aus. Antworten nur als Text anzeigen, Links fest auf das eigene GitHub-Projekt setzen.
- Tests bilden die Antwort von GitHub nach und fragen nie das echte GitHub ab.
