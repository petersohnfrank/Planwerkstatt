# Änderungen

Hier stehen die sichtbaren Änderungen, die neuesten zuerst.

## Noch nicht veröffentlicht

Diese Neuerungen sind in Version 0.12.4 noch nicht enthalten.

- Stundenplan drucken oder als PDF speichern: eine Seite je Klasse, Lehrkraft, Raum oder Aufsichtsbereich, mit Vorschau, auf Wunsch nur der angezeigte Plan. Strg+P druckt den angezeigten Plan. Siehe [Pläne und Kalender drucken](aufgaben/drucken.md#stundenplan-drucken).
- Ist im Wochenplan eine Stunde oder Aufsicht ausgewählt, ordnet ein Doppelklick in der Auswahl ihr den Wert zu, zusätzlich oder als Ersatz. Nur ohne Auswahl wechselt der Doppelklick die Ansicht. Siehe [Unterricht in den Wochenplan setzen](aufgaben/wochenplan-bearbeiten.md).
- Ist im Wochenplan eine Stunde gewählt, sind in der Auswahl alle zu dieser Zeit freien Lehrkräfte, Klassen und Räume grün hinterlegt.
- UVs lassen sich im Menüband mit „Duplizieren“ kopieren. Siehe [Unterricht planen](aufgaben/unterricht-planen.md).
- Geht eine Stunde im Wochenplan über eine Pause hinweg, steht vor und nach der Pause je eine Karte mit allen Angaben. Die Pause samt Aufsicht bleibt sichtbar und bedienbar.
- Übersicht aller Konflikte im Stundenplan, mit Anzahl im Menüband. Darunter stehen die unbesetzten Aufsichten. Siehe [Konflikte prüfen](aufgaben/konflikte-pruefen.md).
- Zweiter Plan neben dem ersten: gemeinsame Woche, gemeinsames Scrollen, Ziehen von einem in den anderen. Auf Wunsch folgt er der Auswahl im ersten. Siehe [Unterricht in den Wochenplan setzen](aufgaben/wochenplan-bearbeiten.md).
- Der Reiter „Stundenplan“ hat im Menüband die Gruppen „Plan“, „Unterricht“, „Bearbeiten“, „Prüfen“ und „Boxen“. „Links“, „Rechts“ und „Zwei Pläne“ steuern die Boxen, „Alle Pläne“ öffnet die Liste aller Pläne.
- Auf breiten Fenstern füllt der Stundenplan das Fenster, gescrollt wird in den Boxen. Meldungen stehen dort unten. Häufige Fächer haben feste Farben.
- Aufsichten im Stundenplan: Lehrkräfte auf Pausen einteilen. Der Plan eines Aufsichtsbereichs zeigt, wo er unbesetzt oder nicht ausreichend besetzt ist. Siehe [Aufsichten planen](aufgaben/aufsichten-planen.md).
- Auswahl links neben dem Wochenplan: Lehrkräfte, Klassen, Räume und Fächer als neue UV in den Plan ziehen, vorhandenen Unterricht ergänzen oder ersetzen. Siehe [Unterricht in den Wochenplan setzen](aufgaben/wochenplan-bearbeiten.md).
- Ausnahmen ab der 1. Stunde gelten auch für die Aufsicht davor. Unterrichtsfreie erste und letzte Stunden erfassen auch die Aufsicht davor oder danach.
- Neuer Reiter „Stundenplan“: Sie können Pläne anlegen, kopieren, umbenennen und löschen. Siehe [Stundenpläne verwalten](aufgaben/stundenplaene-verwalten.md).
- Unterrichtsveranstaltungen (UV) im Stundenplan: eintragen, in der Tabelle ändern, nach Klasse, Lehrkraft oder Raum anzeigen und gleiche zusammenfassen. Siehe [Unterricht planen](aufgaben/unterricht-planen.md).
- Wochenplan je Klasse, Lehrkraft oder Raum: UVs setzen, verschieben, verlängern und aus dem Plan nehmen, mit Warnungen bei Konflikten. Siehe [Unterricht in den Wochenplan setzen](aufgaben/wochenplan-bearbeiten.md).
- „Rückgängig“ und „Wiederholen“ im Stundenplan, auch mit Strg+Z und Strg+Y.
- Sperrzeiten für Lehrkräfte, Klassen und Räume, auch für ganze Tage, Stunden und Bereiche. Siehe [Sperrzeiten eintragen](aufgaben/sperrzeiten-eintragen.md).
- Der volle Import der Lerngruppen nennt vorher, ob der Stundenplan entfallende Lerngruppen noch verwendet.
- Im Reiter „Stundenplan“ fügt Alt+N oder Strg+N jetzt eine UV hinzu.
- Neue Liste „Aufsichtsbereiche“ in den Stammdaten. Siehe [Stammdaten pflegen](aufgaben/stammdaten-pflegen.md).
- Vor dem Löschen und Leeren von Stammdaten und beim „Alle importieren (JSON)“ weist die App darauf hin, wenn Angaben noch verwendet werden.
- Neue Einstellung „Stundenplan“ im Bereich „Funktionen“. Siehe [Einstellungen](einstellungen.md).

## 0.12.4

- Kürzel und Bezeichnungen in Stammdaten und Vorlagen gelten auch dann als doppelt, wenn sie sich nur in Groß- und Kleinschreibung unterscheiden. Der CSV-Import legt solche Einträge nicht doppelt an und nennt die zusammengeführten. Siehe [Stammdaten importieren](aufgaben/stammdaten-importieren.md).
- Die Monatsansicht des Kalenders hebt die Tage ohne Unterricht nach den eingestellten Unterrichtstagen hervor. Siehe [Termine führen](aufgaben/kalender-fuehren.md).
- „Benachrichtigen“ meldet, wenn der Zeitraum in der Vergangenheit liegt oder das Enddatum vor dem Anfangsdatum. Siehe [Lehrkräfte benachrichtigen](aufgaben/lehrkraefte-benachrichtigen.md).
- Der Hinweis bei „Filter zurücksetzen“ nennt den letzten Unterrichtstag der Woche statt immer den Freitag.
- Neuer Bereich „Planung“ in den Einstellungen mit Schuljahr, Beginn des 2. Halbjahres und Unterrichtstagen. Siehe [Einstellungen](einstellungen.md).
- Neue Liste „Perioden“ in den Stammdaten für Unterricht, der nicht jede Woche stattfindet. Siehe [Perioden anlegen](aufgaben/perioden-anlegen.md).
- Der Reiter „Fehlzeiten“ heißt jetzt „Ausnahmen“. Vorhandene Einträge, Dateien und Lesezeichen bleiben nutzbar.

## 0.12.1

- Tabellen sind kompakter.
- In Stammdaten und Ausnahmen (damals „Fehlzeiten“) lassen sich mehrere Einträge gemeinsam löschen.
- Strg + Klick und Umschalt + Klick markieren Zeilen.
- Neuer Reiter „Vorlagen“.
- Einstellungen in Bereiche aufgeteilt.
- Neue Einstellung „Jede zweite Tabellenzeile einfärben“.

## 0.12.0

- Neues Menüband unter den Reitern.
- „Plan“ heißt „Vertretungen“, „Als Datei speichern“ heißt „Speichern“.
- Neuer Reiter „Kalender“ mit Liste, Monat, Import aus dem Schulportal, Ferienabruf und unterrichtsfreien Zeiten.
- Import der Lerngruppen aus Excel-Dateien.
- Ausdruck nach Tagen, Lehrkräften, Klassen oder Räumen.
- Suche und Seiten in allen Listen der Stammdaten.
- Kalender und Listen lassen sich einzeln leeren.
- Wahl zwischen heller und dunkler Darstellung und Lage der Reiter.

## 0.11.2

- Die App-Datei heißt jetzt `planwerkstatt.html`. Beim Wechsel von `index.html` vorher die Daten speichern.
- Mehrere Lehrkräfte, Klassen und Räume je Eintrag.
- „Speichern und offen lassen“, Kopieren und gemeinsames Löschen von Einträgen.

## 0.11.1

- Der Plan wird bei vielen Einträgen schneller angezeigt.

## 0.11.0

- Suche nach Updates in der App.
- Ältere Dateien werden beim Laden auf das aktuelle Format umgestellt.

## 0.10.0

- Verschlüsselung mit Passwort und Wiederherstellungscode.
- Ohne Passwort enthalten gespeicherte Dateien den API-Key nicht mehr.

## 0.9.0

- Erste Version mit Vertretungsplan, Druck, CSV-Export, Upload ins Schulportal, Stammdaten, Ausnahmen und Mailentwürfen.
