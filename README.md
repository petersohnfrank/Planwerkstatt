# Planwerkstatt

**Vertretungspläne für kleine Schulen**

Vertretungspläne für Schulen erstellen, drucken und ins Schulportal Hessen hochladen. Die App läuft vollständig im Browser, ohne Installation und ohne Server.

## Für Anwender

1. Auf der Seite der [neuesten Version](https://github.com/petersohnfrank/Planwerkstatt/releases/latest) unter „Assets“ die Datei **`planwerkstatt.html`** herunterladen und in einen eigenen Ordner legen.
2. `planwerkstatt.html` doppelklicken. Nötig ist ein aktueller Browser; getestet wird mit Chromium-basierten Browsern.

Diese eine Datei ist die komplette App. Die ZIP-Datei mit dem Quellcode ist für Entwickler gedacht. Wer sie trotzdem nutzt: vollständig entpacken und die `planwerkstatt.html` darin öffnen.

**Daten sichern:** Die App merkt sich den Arbeitsstand nur in diesem Browser. Regelmäßig über „Speichern“ sichern. Die gespeicherte JSON-Datei enthält Personendaten und gehört nur in geschützte Ordner.

**Daten verschlüsseln:** Unter „Einstellungen“, Bereich „Sicherheit“ ein Passwort mit mindestens 10 Zeichen einrichten. Es schützt die Daten im Browser und in allen danach gespeicherten Dateien. Wer mitarbeitet, braucht dasselbe Passwort. Den Wiederherstellungscode ausdrucken und sicher aufbewahren: **Ohne Passwort und Code sind die Daten endgültig verloren.** Ohne Passwort enthalten gespeicherte Dateien den API-Key nicht. CSV-Dateien, Ausdrucke, Mails und der Upload ins Schulportal sind nicht verschlüsselt.

**Passwort vergessen:** Beim Entsperren den Wiederherstellungscode in dasselbe Feld wie das Passwort eingeben. Danach unter „Einstellungen“, Bereich „Sicherheit“ ein neues Passwort einrichten und den neuen Code ausdrucken. Ältere Dateien behalten ihr altes Passwort und ihren alten Code.

**Neue Version einspielen:** Unter „Einstellungen“ auf „Nach Updates suchen“ klicken. Auf Wunsch sucht die App einmal pro Woche selbst.
1. „Daten sichern und Update laden“ wählen. Heruntergeladen werden eine Sicherung der Daten und die neue `planwerkstatt.html`.
2. Die alte `planwerkstatt.html` durch die neue ersetzen und diese öffnen.
3. Falls die Daten fehlen: „Datei öffnen“ und die gespeicherte JSON-Datei wählen.

Versionen dürfen übersprungen werden. Dateien älterer Versionen bleiben lesbar. Umgekehrt sollten alle Beteiligten dieselbe Version nutzen; eine zu alte App weist darauf hin, statt neuere Daten zu überschreiben.

**Mails an Lehrkräfte:** Die App versendet nichts selbst, sie öffnet fertige Entwürfe im eigenen Webmail-Postfach. Dafür unter „Stammdaten“, Bereich „Schule“ die Webmail-Adresse eintragen. Das Postfach muss Links der Form `?path=/mail/action/compose&to=…` verstehen.

## Rechtliche Hinweise

- Dies ist ein unabhängiges Projekt. Es ist kein Angebot des Schulportals Hessen oder des Landes Hessen und steht mit ihnen in keiner Verbindung. Der Name dient nur dazu, die unterstützte Schnittstelle zu beschreiben.
- Die App überträgt Daten nur, wenn der Upload ausgelöst oder ein Mailentwurf geöffnet wird. Sie enthält keine Telemetrie.
- Die Suche nach Updates fragt bei GitHub nach der neuesten Version, nur auf Knopfdruck oder nach Zustimmung. GitHub erfährt dabei wie bei jedem Seitenaufruf die IP-Adresse, aber keine Schuldaten.
- Der Abruf von Ferien und Feiertagen fragt auf Knopfdruck die [OpenHolidays API](https://www.openholidaysapi.org/) (Daten unter ODbL 1.0). Sie erfährt Bundesland, Zeitraum und die IP-Adresse, aber keine Schuldaten.
- Für den datenschutzgerechten Einsatz ist die jeweilige Schule verantwortlich. Bitte keine Krankheitsangaben erfassen.
- Erstellte Pläne vor der Veröffentlichung prüfen. Die Nutzung erfolgt auf eigene Verantwortung.
- Beim Melden von Fehlern keine echten Pläne, Namen, Bildschirmfotos mit Personendaten oder API-Keys veröffentlichen.

## Lizenz

Copyright (C) 2026 Frank Petersohn

Freie Software unter der [GNU General Public License, Version 3](LICENSE) (GPL-3.0-only). Nutzen, ändern und weitergeben ist erlaubt. Weitergegebene geänderte Fassungen müssen unter derselben Lizenz stehen und ihren Quellcode mitliefern. Es gibt keine Gewährleistung.

## Für Entwickler

`planwerkstatt.html` wird erzeugt. **Änderungen immer in `src/` vornehmen**, danach zusammensetzen:

```
node build.mjs            planwerkstatt.html erzeugen
node build.mjs --watch    bei jeder Änderung in src/ neu erzeugen
node tests/run.mjs        alle Tests (einzelne: node tests/run.mjs plan mail)
```

Benötigt werden Node.js 22 oder neuer und für die Tests ein Chromium-basierter Browser (Pfad bei Bedarf über die Umgebungsvariable `CHROME_PATH`). Es gibt keine Zusatzpakete.

| Ordner | Inhalt |
|---|---|
| `src/index.html` | Grundgerüst; legt fest, was in welcher Reihenfolge eingebunden wird |
| `src/html/` | Ansichten, `dialogs/` für Dialoge |
| `src/css/` | Stile je Bereich |
| `src/js/data/` | Beschreibung der Listen, Felder und Einstellungen |
| `src/js/core/` | Fachlogik ohne Oberfläche: Speicher, Import, Export, Prüfungen, Upload |
| `src/js/ui/` | Oberfläche, eine Datei je Ansicht oder Dialog |
| `tests/` | Automatische Tests |

### Eine Version veröffentlichen

1. `APP_VERSION` in `src/js/data/version.js` erhöhen und die Neuerungen in `CHANGELOG.md` als obersten Eintrag `## x.y.z` ergänzen.
2. `node build.mjs`, `node tests/files/create.mjs` (Beispieldateien dieser Version) und `node tests/run.mjs` ausführen. Ein Test prüft, ob beide Nummern übereinstimmen und die Beispieldatei vorhanden ist.
3. Committen, mit `git tag vx.y.z` kennzeichnen und beides hochladen.
4. GitHub legt daraufhin selbst das Release an, mit `planwerkstatt.html` als Anhang und dem Text aus `CHANGELOG.md` (`.github/workflows/release.yml`). Erst dann finden die Apps das Update. Der Text erscheint in der App und sollte für Schulen verständlich sein. Ob es geklappt hat, steht auf GitHub unter „Actions“.

### Eine neue Ansicht ergänzen

1. `src/html/name.html` mit `<section class="view" data-view="name" hidden>` und `src/js/ui/name.js` anlegen.
2. Beide in `src/index.html` mit `@include` einbinden und den Reiter in der Navigation ergänzen. Buttons kommen mit `data-views="name"` in `src/html/ribbon.html`.
3. In der JS-Datei anmelden:

```js
UI.addPart({
  view: 'name',
  setup() { /* Elemente merken, Ereignisse verbinden */ },
  render() { this.renderName(); }
}, class {
  renderName() { /* … */ }
});
```

Alle Dateien teilen sich einen gemeinsamen Namensraum; `import` und `export` gibt es nicht. Doppelte Methodennamen und nicht eingebundene Dateien werden als Fehler gemeldet. Vorlagen-Strings (Backticks) nicht über mehrere Zeilen schreiben, weil beim Zusammensetzen eingerückt wird.
