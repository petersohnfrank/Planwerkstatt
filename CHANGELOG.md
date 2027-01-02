# Änderungen

Die Nummern folgen dem Muster `Haupt.Neben.Fehler`:
- **Haupt:** größere Umstellung, vor dem Wechsel den Hinweis dazu lesen
- **Neben:** neue Funktionen
- **Fehler:** nur Korrekturen

## Unveröffentlicht

- Neuer Reiter „Stundenplan“, der erste Teil des Stundenplanmoduls: Pläne lassen sich anlegen, kopieren, umbenennen und löschen. Jeder Plan hat ein Datum, ab dem er gilt, oder ist ein Entwurf. Wer keinen Stundenplan braucht, schaltet den Reiter unter „Einstellungen“, Bereich „Funktionen“ aus.
- Unterrichtsveranstaltungen (UV) im Stundenplan: wer was wo unterrichtet, mit Dauer, Verteilung, Periode, Block und Faktoren. Sie lassen sich im Formular oder direkt in der Tabelle bearbeiten und nach Klasse, Lehrkraft oder Raum anzeigen, mit Summe der Stunden. Gleiche UVs lassen sich zusammenfassen, vorhandene duplizieren.
- Wochenplan im Stundenplan, je Klasse, Lehrkraft oder Raum, für alle Wochen oder eine einzelne: UVs werden in den Plan gezogen oder per Klick gesetzt, Stunden lassen sich verschieben, verlängern und herausnehmen, auch mit der Tastatur. Überschneidungen und Sperrzeiten werden mit Begründung gemeldet und verhindern nichts. Die UV-Tabelle daneben zeigt, welche Stunden noch offen sind.
- Auswahl links neben dem Wochenplan: Lehrkräfte, Klassen, Räume und Fächer zusammenstellen und als neue UV in den Plan ziehen. Liegt dort schon Unterricht, lässt er sich ergänzen oder ersetzen, für alle Stunden oder nur für diese eine. Ist im Plan eine Stunde gewählt, sind dort alle hervorgehoben, die zu dieser Zeit frei sind. Ein Doppelklick ordnet der Stunde den Wert zu, auf Wunsch zusätzlich oder anstelle des bisherigen.
- Aufsichten im Stundenplan: Lehrkräfte und Aufsichtsbereich auf eine Pause ziehen. Der Plan eines Aufsichtsbereichs zeigt, wo er unbesetzt oder nicht ausreichend besetzt ist, auch bei Aufsichten in geraden und ungeraden Wochen.
- Übersicht aller Konflikte im Stundenplan, auch bei Aufsichten und Sperrzeiten. Die Zahl steht im Menüband, ein Klick zeigt die beteiligten Einträge im Plan. Darunter stehen die unbesetzten Aufsichten.
- Zweiter Plan neben dem ersten: Beide scrollen gemeinsam und lassen sich gleich bedienen, auch Ziehen von einem in den anderen. Auf Wunsch folgt er der Auswahl im ersten, zum Beispiel von der Lehrkraft zur Klasse.
- Stundenplan drucken: eine Seite je Klasse, Lehrkraft, Raum oder Aufsichtsbereich, für alle Wochen oder die angezeigte, mit Vorschau. Auf Wunsch nur der angezeigte Plan. Aufsichten stehen in den Plänen der Lehrkräfte und Aufsichtsbereiche.
- Ausnahmen ab der 1. Stunde erfassen auch die Aufsicht davor, zum Beispiel „0/1“. Unterrichtsfreie Randstunden erfassen auch die Aufsicht davor oder danach.
- „Rückgängig“ und „Wiederholen“ für alle Änderungen am Inhalt eines Stundenplans, auch mit Strg+Z und Strg+Y.
- Sperrzeiten im Stundenplan: wann eine Lehrkraft, eine Klasse oder ein Raum nicht verfügbar ist. Auswählen lassen sich einzelne Zeiten, ganze Tage und Stunden und mit Umschalt + Klick ganze Bereiche.
- Der volle Import der Lerngruppen nennt vorher, ob der Stundenplan entfallende Lerngruppen noch verwendet.
- Neue Liste „Aufsichtsbereiche“ in den Stammdaten mit der Anzahl der benötigten Lehrkräfte und den Zeiten, zu denen der Bereich besetzt sein muss.

## 0.12.4

- Neuer Bereich „Planung“ in den Einstellungen: Dort lassen sich Beginn und Ende des Schuljahres, der Beginn des 2. Halbjahres und die Unterrichtstage festlegen. Wer samstags unterrichtet, wählt den Samstag dazu. Danach richten sich auch der Abgleich der Ausnahmen, der voreingestellte Zeitraum der Vertretungen und das Kopieren auf den nächsten Schultag.
- Neue Liste „Perioden“ in den Stammdaten für Unterricht, der nicht jede Woche stattfindet, zum Beispiel vierzehntägig, ein Halbjahr oder Blockunterricht. Sie enthält die Kalenderwochen, mit Schnellauswahl, und einen Faktor im Verhältnis zum wöchentlichen Unterricht. Ferienwochen aus dem Kalender sind nicht wählbar. Das ist der erste Schritt zum geplanten Stundenplan.
- Der Reiter „Fehlzeiten“ heißt jetzt „Ausnahmen“, der Button „Ausnahme hinzufügen“. Vorhandene Einträge, Dateien und Lesezeichen bleiben unverändert nutzbar.
- Kürzel und Bezeichnungen in Stammdaten und Vorlagen gelten auch dann als doppelt, wenn sie sich nur in Groß- und Kleinschreibung unterscheiden, zum Beispiel „Mus“ und „MUS“. Der CSV-Import legt solche Einträge nicht mehr doppelt an und nennt die zusammengeführten.
- Die Monatsansicht des Kalenders hebt alle Tage ohne Unterricht hervor, passend zu den eingestellten Unterrichtstagen, statt immer Samstag und Sonntag.
- „Benachrichtigen“ zeigt keinen verdrehten Zeitraum mehr an, wenn das Bis-Datum in der Vergangenheit oder vor dem Von-Datum liegt.
- Der Hinweis bei „Filter zurücksetzen“ nennt nicht mehr fest den Freitag.

## 0.12.1

- Alle Tabellen sind kompakter: niedrigere Zeilen, Symbole ohne Rahmen und nur so breit, wie es der Inhalt erfordert. „statt …“, Lerngruppe und zweiter Hinweis stehen neben dem Wert statt darunter. Auf Tablets bleiben die Schaltflächen groß.
- In den Stammdaten und bei den Fehlzeiten lassen sich Einträge einzeln oder alle zusammen markieren und gemeinsam löschen, mit Rückfrage und „Rückgängig“. In den Stammdaten bleibt die Markierung beim Blättern erhalten.
- In diesen Tabellen und bei den Vertretungen markiert Strg + Klick auf eine Zeile weitere Einträge, Umschalt + Klick einen ganzen Bereich.
- Hinweisvorlagen, Arten und Bemerkungsvorlagen stehen jetzt im eigenen Reiter „Vorlagen“ statt in den Stammdaten. Vorhandene Einträge und Dateien bleiben unverändert nutzbar.
- Die Einstellungen sind in fünf Bereiche aufgeteilt: Darstellung, Funktionen, Sicherheit, Daten und Über die App. Bei jeder Einstellung steht, ob sie nur für den Browser gilt oder in der Datei mitgespeichert wird.
- Neue Einstellung „Jede zweite Tabellenzeile einfärben“. Sie ist zunächst ausgeschaltet und gilt nur für den Browser.

## 0.12.0

- Alle Buttons stehen jetzt links oben in einem Menüband unter den Reitern. Jeder Reiter zeigt nur, was dort gebraucht wird. Das Menüband bleibt beim Scrollen stehen.
- Der Reiter „Plan“ heißt jetzt „Vertretungen“, der Button „Eintrag hinzufügen“ heißt „Vertretung hinzufügen“ und „Als Datei speichern“ heißt „Speichern“.
- Lerngruppen lassen sich direkt aus einer Excel-Datei (.xlsx) importieren. Mehrere Zeilen zu einem Kurs werden zusammengefasst, fehlende Fächer und Lehrkräfte dabei angelegt. Lerngruppen haben jetzt ein Fach.
- Leere Datums- und Zeitfelder sind jetzt wirklich leer. „tt.mm.jjjj“ erscheint nur noch beim Eintippen.
- Neuer Reiter „Kalender“ für die Termine der Schule. Termine lassen sich eintragen, durchsuchen und aus dem Schulkalender des Schulportals importieren (CSV-Datei des Tooladmins). Schon vorhandene werden übersprungen.
- Auf schmalen Bildschirmen verdeckt das Menüband keine Reiter mehr.
- In den Einstellungen lassen sich der Kalender und jede Stammdaten-Liste einzeln leeren, mit Rückfrage und „Rückgängig“.
- Der Kalender lässt sich als Liste oder als Monat anzeigen und drucken. Im Monat legt „+“ an einem Tag einen Termin an, ein Klick auf einen Termin öffnet ihn.
- Ferien und Feiertage lassen sich nach Bundesland und Schuljahr abrufen. Übertragen werden dabei keine Schuldaten.
- Termine können unterrichtsfrei sein, ganztägig oder nur für einzelne Stunden. Bei Fehlzeiten zählen diese Zeiten nicht mehr als offen, und bei Vertretungen erscheint eine Warnung.
- Die Fehlzeiten lassen sich wie die Vertretungen nach einem Zeitraum (von, bis) filtern. Angezeigt werden zunächst alle ab heute. Das ersetzt „Vergangene anzeigen“: Für vergangene Fehlzeiten das Von-Datum ändern oder leeren.
- Alle Listen in den Stammdaten lassen sich durchsuchen und sind in Seiten aufgeteilt. Wie viele Zeilen eine Seite zeigt, ist wählbar.
- Der Ausdruck lässt sich nach Tagen, Lehrkräften, Klassen oder Räumen gruppieren. „Drucken“ fragt danach und merkt sich die letzte Wahl. Auf Wunsch beginnt jede Gruppe auf einer neuen Seite mit eigenem Kopf, um einzelne Blätter weiterzugeben. Unter einer Lehrkraft stehen alle Einträge, in denen sie fehlt oder vertritt.
- „Fehlzeit hinzufügen“ ist auch im Reiter „Vertretungen“ erreichbar, „Vertretung hinzufügen“ auch im Reiter „Fehlzeiten“. Nach dem Speichern einer Fehlzeit wird der Reiter „Fehlzeiten“ angezeigt.
- In den Stammdaten steht hinter dem Namen jeder Liste ein Button zum Hinzufügen. „Alle importieren (JSON)“ steht nur noch im Bereich „Schule“.
- „Zurücksetzen“ über der Tabelle heißt jetzt „Filter zurücksetzen“. Die Symbole in den Tabellen sind so groß wie im Menüband.
- „Schulportal öffnen“ öffnet das Schulportal in einem neuen Tab.
- „CSV exportieren“ und „Ansicht freigeben“ gibt es auch im Reiter „Vertretungen“. Die CSV-Datei enthält dort den angezeigten Zeitraum, Spaltenfilter gelten für sie nicht.
- Die Auswahl zwischen heller und dunkler Darstellung steht jetzt unter „Einstellungen“. Dort lässt sich auch wählen, ob die Reiter über oder unter dem Menüband stehen.

## 0.11.2

- Die App-Datei heißt jetzt `planwerkstatt.html` statt `index.html`. Vor dem Wechsel „Als Datei speichern“, danach die alte `index.html` löschen. Fehlen in der neuen App die Daten, die gespeicherte Datei mit „Datei öffnen“ laden.
- Ein Eintrag kann für mehrere Lehrkräfte, Klassen und Räume gelten. Sie lassen sich neben dem Feld aus einer Liste auswählen oder durch Komma getrennt eintippen. Räume mit Komma im Namen bitte umbenennen.
- Bei mehreren Lerngruppen in einem Eintrag erscheint eine Warnung, weil das Schulportal solche Einträge nicht übernimmt.
- Doppelbuchungen und gesperrte Räume werden auch bei mehreren Räumen in einem Eintrag erkannt.
- Neue Einträge lassen sich „Speichern und schließen“ oder „Speichern und offen lassen“. Beim Offenlassen bleiben alle Angaben für den nächsten Eintrag stehen.
- Einträge im Plan lassen sich kopieren. Das Symbol steht neben „Bearbeiten“.
- Einträge im Plan lassen sich einzeln, je Tag oder alle zusammen markieren und gemeinsam löschen. Markierte Einträge eines Tages lassen sich auf einen anderen Tag kopieren.
- „Vertretung“ steht als erste Schnellauswahl im Eintragsformular.
- Bei neuen Fehlzeiten ist „Bis“ mit dem Von-Datum vorbelegt.

## 0.11.1

- Der Plan wird bei vielen Einträgen und Fehlzeiten deutlich schneller angezeigt.

## 0.11.0

- Suche nach Updates unter „Einstellungen“, auf Wunsch einmal pro Woche von selbst. „Daten sichern und Update laden“ lädt die neue App zusammen mit einer Sicherung.
- Dateien älterer Versionen werden beim Laden schrittweise auf das aktuelle Format umgestellt, auch wenn Versionen übersprungen wurden. Der vorherige Stand im Browser wird vorher gesichert.
- Trifft die App auf Daten einer neueren Version, bittet sie um ein Update und überschreibt nichts.
- Angaben, die erst eine neuere Version kennt, gehen beim Speichern nicht mehr verloren.
- Doppelbuchungen werden auch erkannt, wenn ein Kürzel unterschiedlich geschrieben ist, zum Beispiel „Mus“ und „MUS“.

## 0.10.0

- Verschlüsselung mit Passwort und Wiederherstellungscode, für die Daten im Browser und in gespeicherten Dateien. Einzurichten unter „Einstellungen“.
- Ohne Passwort enthalten gespeicherte Dateien den API-Key nicht mehr. Vor einem Wechsel des Rechners den Key notieren oder ein Passwort einrichten.
- Verschlüsselte Dateien lassen sich mit Version 0.9.0 nicht öffnen.

## 0.9.0

Erste nummerierte Version.

- Vertretungsplan mit Filtern, Warnungen, Druck und CSV-Export
- Upload ins Schulportal Hessen
- Stammdaten mit CSV-Import für Stundentafel, Lehrkräfte und Lerngruppen
- Fehlzeiten von Lehrkräften und Klassen sowie gesperrte Räume, mit Abgleich zum Plan
- Mailentwürfe für Vertretungslehrkräfte
- Einstellungen für Zoom und Benachrichtigung, Löschen aller Daten aus dem Browser
