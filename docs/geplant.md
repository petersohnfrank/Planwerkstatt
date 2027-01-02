# Geplante Projektziele (noch nicht umgesetzt)

## Kalender: nächste Abschnitte
**Status:** Abschnitt 1 (Liste, unterrichtsfreie Zeiten, Import, Ferienabruf) und 2 (Monatsansicht und Ausdruck) sind umgesetzt, siehe `docs/kalender.md`. Den dritten erst nach Freigabe durch den User beginnen.

3. **Verknüpfung** mit Vertretungen und Ausnahmen, z. B. aus einer Klassenfahrt eine Ausnahme anlegen.

- Offen: Soll sich der Kalender in den Einstellungen ausblenden lassen?
- Unterrichtsfreie Zeiten gemeinsam mit dem Stundenplanmodul nutzen.

## Geplantes Projektziel: Gemeinsame Plandatei (noch nicht umgesetzt)
**Status:** Zurückgestellt. Erst nach ausdrücklicher Freigabe durch den User beginnen.

- **Ziel:** Mehrere Personen arbeiten über eine gemeinsame JSON-Datei auf einer Dateifreigabe am selben Plan, ohne Server. Die Funktion ist optional und abschaltbar; ohne Verbindung arbeitet die App wie bisher.
- **Technik:** File System Access API. Chromium-basierte Browser bieten sie der lokal geöffneten App an (geprüft). Das Schreiben auf eine echte Netzwerkfreigabe ist noch zu testen. In Browsern ohne diese API bleibt die Option ausgeblendet.
- **Ablauf:**
  - Jede Person verbindet die App in den Einstellungen einmal mit der Datei. Der Dateizugriff wird in `IndexedDB` gemerkt und nach einem Neustart bei Bedarf neu bestätigt.
  - Änderungen werden automatisch gespeichert, fremde Änderungen durch regelmäßiges Nachsehen erkannt.
  - Vor jedem Speichern wird die Datei neu gelesen und **je Datensatz** (anhand der `id`) zusammengeführt. Nach dem Speichern wird das Ergebnis geprüft.
  - Haben zwei Personen denselben Datensatz geändert, fragt die App, welche Fassung gilt.
- **Dafür nötig:** Änderungsstand je Datensatz und Vermerke für Gelöschtes, damit es beim Zusammenführen nicht zurückkehrt. Ältere Dateien müssen lesbar bleiben.
- **Grenzen:** Eine Dateifreigabe bietet keine sichere Sperre; bei exakt gleichzeitigem Speichern kann eine Änderung verloren gehen. Gedacht für etwa zwei bis fünf Personen. Synchronisierte Ordner können Konfliktkopien erzeugen, ein Netzlaufwerk ist vorzuziehen.
- **Datenschutz:** Die Datei mit `Vault` je Datensatz verschlüsseln. Der SPH-API-Key gehört nicht in die gemeinsame Datei. Zugriff auf den Ordner nur für Berechtigte.
- **Bei der Umsetzung anpassen:** Technologie-Regel 4 (Speicherung) und „Daten löschen“, das dann auch den gemerkten Dateizugriff in `IndexedDB` entfernen muss.
- **Bevorzugte Variante: gemeinsamer Ordner mit einer Änderungsdatei je Person.** Jede Person schreibt nur in ihre eigene Datei und liest die der anderen mit. So kann niemand die Änderungen anderer überschreiben, die oben genannte Grenze beim gleichzeitigen Speichern entfällt.
  - Zusammengehöriges (Block verschieben, UV aufteilen) gilt als eine Änderung, ganz oder gar nicht.
  - Haben zwei Personen denselben Datensatz geändert, zeigt die App beide Fassungen mit Kürzel und fragt. Doppelt verplante Lehrkräfte, Klassen und Räume bleiben stehen und erscheinen in der Übersicht der Konflikte.
  - „Rückgängig“ nimmt nur eigene Änderungen zurück.
  - Zuständigkeiten (freiwillig, z. B. je Jahrgang) führen bei fremden Klassen zu einer Warnung, nicht zu einer Sperre. Das Kürzel ist kein Zugriffsschutz.
- **Zwischenschritt:** zwei getrennt bearbeitete Dateien zusammenführen. Das hilft auch ohne Netzlaufwerk und ist die Grundlage für den gemeinsamen Ordner.
- **Offene Fragen:** Gibt es ein Netzlaufwerk mit Schreibrecht für alle Beteiligten? Wie viele Personen arbeiten gleichzeitig? Welche Einstellungen gelten gemeinsam, welche je Arbeitsplatz (z. B. Zoom)?

## Geplantes Projektziel: Server im Schulnetz (noch nicht umgesetzt)
**Status:** Aufgenommen, Umsetzung erst später und nur nach ausdrücklicher Freigabe durch den User. Erst beginnen, wenn eine konkrete Schule ihn braucht und betreiben kann.

- **Ziel:** Mehrere Personen planen gleichzeitig, Änderungen erscheinen sofort bei allen. Für Schulen mit eigenem Netz als freiwillige Ausnahme von „nur lokal“. Die Einzeldatei ohne Server bleibt der Normalfall.
- **Aufbau:** eine kleine eigene Serveranwendung auf einem Rechner im Schulnetz, die intern SQLite nutzt. Browser greifen nie direkt auf die Datenbank zu. Der Server liefert auch die App aus, damit alle dieselbe Version haben.
- **Übertragung:** HTTPS, kein eigenes Protokoll. Die App sendet einzelne Änderungen, der Server legt ihre Reihenfolge fest und meldet sie an alle anderen.
- **Gleichzeitige Änderungen:** Jede Änderung nennt den Stand, auf dem sie beruht. Ist er veraltet, lehnt der Server ab und die App fragt nach.
- **Wenig Logik im Server:** Konflikte im Plan prüft weiterhin die App. So könnten die Daten auf dem Server verschlüsselt liegen.
- **Technik:** Vorschlag Node.js, weil das Projekt schon JavaScript nutzt. Ob sich daraus eine einfach startbare Programmdatei machen lässt, ist zu erproben.
- **Ausfall:** Ohne Server weiter ansehen und als JSON-Datei sichern, aber nicht gemeinsam ändern.
- **Aufwand für die Schule:** HTTPS-Zertifikat (ohne HTTPS sperren Browser im Netz die Web Crypto API), persönliche Zugänge, Sicherung und Updates, Zustimmung des Schulträgers, Datenschutz.
- **Bei der Umsetzung anpassen:** In `AGENTS.md` die Regeln zu Single-File-Auslieferung, Backend-Servern, Speicherung und Benutzerverwaltung.

| Geprüfte Alternative | Ergebnis |
|---|---|
| eigener SQL-Server (z. B. PostgreSQL) | zu groß, bräuchte trotzdem eine Anwendung dazwischen |
| SQLite-Datei auf einer Dateifreigabe | nein, Sperren über Netzlaufwerke sind unzuverlässig |
| WebDAV | Notlösung, speichert ganze Dateien statt einzelner Änderungen |
| Dateifreigabe mit Änderungsdateien | gute Alternative ohne Server, siehe „Gemeinsame Plandatei“ |

- **Offene Fragen:** Wer betreibt den Server, Schule oder Schulträger? Wer vergibt die Zugänge? Funktioniert der SPH-Upload auch, wenn die App vom Server geladen wird?

## Geplantes Projektziel: Stundenplanmodul (Stufen 1 und 2 umgesetzt)
**Status:** Stufe 1 (Perioden), Stufe 2 (Schritte 1 und 2 der Umsetzung) und von Stufe 3 die Schritte 3 (Wochenplan), 4 (Ziehbereich und Aufsichten) und 5 (Übersicht, zweiter Plan) sind umgesetzt. Die weiteren Schritte erst nach ausdrücklicher Freigabe durch den User beginnen, Stufe für Stufe mit Bestätigung.

- **Ziel:** Einen kompletten Stundenplan von Grund auf aus den Stammdaten erstellen und damit Vertretungen gezielter planen.
- **Zielgruppe:** Kleine Schulen, für die sich ein kostenpflichtiges Planungsprogramm nicht lohnt. **Zuerst Grundschulen**, perspektivisch auch Berufsschulen und andere Schulformen.
- **Nicht vorgesehen:** Import aus anderen Planungsprogrammen (diese haben meist einen eigenen Vertretungsplan) eine vollautomatische Berechnung des Stundenplans und der Vergleich zweier Stundenpläne nebeneinander (vom User so entschieden). Zwei Ansichten desselben Plans sind vorgesehen.
- **Platz in der App:** Eigener Reiter „Stundenplan“ vor „Vertretungen“, mit eigenen Gruppen im Menüband.
- **Optional:** Das Modul ist in den Einstellungen abschaltbar. Ohne Stundenplan arbeitet die App wie bisher.

**Stufen**
1. **Perioden:** Liste, in welchen Kalenderwochen Unterricht stattfindet, siehe unten. Umgesetzt.
2. **Unterrichtsverteilung:** Unterrichtsveranstaltungen (UV) anlegen, siehe „Datenmodell des Stundenplans“. Dazu Sperrzeiten für Lehrkräfte, Klassen und Räume.
3. **Planen im Raster:** Offene Stunden und Aufsichten von Hand in den Wochenplan setzen und verschieben, per Maus und per Tastatur. Die App zeigt freie, gesperrte und belegte Zeiten mit Begründung (nicht nur durch Farbe) sowie die noch offenen Stunden. Überschneidungen sind Warnungen, keine Sperren. Ansicht und Ausdruck je Klasse, Lehrkraft und Raum.
4. **Verknüpfung mit Ausnahmen und Vertretung:** Betroffene Stunden einer Ausnahme auflisten und als Planeinträge übernehmen, freie Lehrkräfte und Räume vorschlagen.
5. **Weitere Schulformen:** Funktionen für Berufsschulen und andere, siehe unten.

**Datenmodell des Stundenplans (Planung abgeschlossen, Umsetzung erst nach Freigabe)**

Zuerst wird das Datenmodell vollständig festgelegt, danach Oberfläche und Bedienung, erst dann wird umgesetzt (vom User so entschieden).

Begriffe:
- **Unterrichtsveranstaltung (UV):** die Ressourcen eines Unterrichts, ohne Zeitpunkt. Sie muss nicht im Plan verteilt sein.
- **Unterrichtsstunde:** legt im Plan den Zeitpunkt fest (z. B. Dienstag, 1.–4. Stunde), zu dem eine UV oder ein Teil davon stattfindet.
- **Block:** UVs mit derselben Blockbezeichnung finden immer zur gleichen Zeit statt. Nicht zu verwechseln mit Blockunterricht, den die Perioden abbilden.

Vom User festgelegt:
- **Arbeitsablauf:** zuerst UVs anlegen, dann ihre Stunden im Plan verteilen.
- **Felder der UV:** Klassen (eine oder mehrere), Lehrkräfte (eine oder mehrere), Räume (einer oder mehrere), Fach, Bemerkung, Lerngruppe (höchstens eine), Periode, Block, Faktor für die Klasse, Faktor für die Lehrkraft, Dauer, Verteilung.
- **Faktoren:** werden aus dem Faktor der Periode vorbelegt und lassen sich von Hand ändern. Sie sind die Grundlage aller Zeitsummen.
- **Dauer und Verteilung:** Dauer 6 mit Verteilung 2-2-2 ergibt drei unabhängige Doppelstunden. In welchen Schulstunden sie liegen, steht nicht in der UV.
- **Block verschieben:** Wird eine Unterrichtsstunde verschoben, wandern die zur selben Zeit liegenden Stunden des Blocks mit. Vor Konflikten wird gewarnt.
- **Ziehen und Ablegen:** UVs werden gemäß ihrer Verteilung auf den Plan gezogen. Ebenso lassen sich Lehrkräfte, Räume, Fächer und Klassen ablegen: Liegt dort schon eine Unterrichtsstunde, wird ihre UV ergänzt oder geändert, sonst entsteht eine neue UV.
- **Keine Übernahme aus den Lerngruppen:** Lerngruppen werden in der Regel erst gebildet, wenn der Stundenplan feststeht. Die UV kommt deshalb ohne sie aus.
- **Änderung nur für eine Stunde:** Beim Ablegen auf eine vorhandene Stunde fragt die App „für alle Stunden oder nur diese?“. Änderungen im Formular und in der UV-Tabelle gelten immer für alle Stunden. Bei „nur diese“ teilt sie die UV auf, z. B. 2-2-2 in 2 und 2-2.
- **Verteilung im Block:** Alle UVs eines Blocks haben dieselbe Dauer und Verteilung, sonst warnt die App.
- **Verschieben im Block:** Es wandern nur die zur selben Zeit liegenden Stunden des Blocks. Liegt er montags und mittwochs und wird der Montag verschoben, bleibt der Mittwoch.
- **Konflikte im Block:** Dieselbe Klasse in mehreren UVs ist gewollt und keine Warnung, dieselbe Lehrkraft oder derselbe Raum schon.
- **Faktor 0:** ist bei den UVs erlaubt, z. B. damit Religion und Ethik im selben Block für die Klasse nicht doppelt zählen.
- **Dauer:** gibt an, wie viele Stunden sich in den Plan ziehen lassen. Eine UV mit 8 Stunden vierzehntägig lässt sich auf bis zu 8 Stunden im Plan verteilen.
- **Statistik:** Für Lehrkräfte und Klassen zählt Dauer × jeweiliger Faktor, im Beispiel 8 × 0,500 = 4,000.
- **Mehrere Klassen oder Lehrkräfte:** Der Faktor gilt für jede in voller Höhe. Unterschiedliche Anrechnung geht über zwei UVs im selben Block.
- **Wechsel der Periode:** Beide Faktoren werden an die neue Periode angepasst, auch von Hand geänderte. Darauf weist die App höchstens hin.
- **Mehrere Räume:** sind alle gleichzeitig belegt.
- **Abweichung von der Verteilung:** Liegt im Plan z. B. 3-3 statt 2-2-2, warnt die App und ändert die UV nicht.
- **Pflichtangaben:** nur die Dauer. Beim Ablegen auf eine leere Zeit ist sie 1 und wächst beim Verlängern mit, siehe „Dauer beim Verlängern“. Fehlendes Fach oder fehlende Lehrkraft sind Warnungen.
- **Aufteilen im Block:** Wird eine UV eines Blocks aufgeteilt, teilt die App alle UVs des Blocks gleich auf und legt für den abgetrennten Teil einen neuen Block an. Die Ressource ändert sich nur bei der gewählten UV.
- **Mehrere Pläne:** Jeder Plan hat einen Namen, „gültig ab“ und eigene UVs, Unterrichtsstunden und Aufsichten. Ein neuer Plan entsteht als Kopie, Änderungen wirken nur in ihm.
- **Sperrzeiten:** je Lehrkraft, Klasse und Raum, nur „nicht verfügbar“, keine weitere Abstufung. Sie gelten je Wochentag und Zeit der Stundentafel für alle Wochen, gehören zum Plan (und werden mit ihm kopiert) und führen auch bei Aufsichten zu einer Warnung.
- **Geänderte Stundentafel oder Unterrichtstage:** Der Plan verweist auf die `id` der Zeit, Umbenennen ändert ihn also nicht. Vor dem Löschen warnt die App, und entfällt ein Unterrichtstag, meldet sie die dort eingetragenen Stunden. Nichts wird stillschweigend entfernt.
- **Gleiches „gültig ab“:** ist erlaubt. Die Tabelle der Pläne zeigt, welcher gilt. Bei der Umsetzung ergänzt: das Kästchen „Entwurf“ (gilt nie, bei Kopien vorbelegt).
- **Ohne Periode wöchentlich:** Jede UV und jeder Planeintrag gilt als wöchentlich, solange das Feld Periode leer ist.

Später (vom User zurückgestellt):
- **Stundenbilanz:** eigenes Modul mit freiwilligem Soll je Lehrkraft (Pflichtstunden) und Anrechnungen (z. B. Schulleitung), getrennt von den UVs.
- **Lerngruppen aus einer UV anlegen.**

Technische Vorgaben:
- UVs verweisen über die `id` auf die Stammdaten, nicht über Kürzel oder Namen, damit Umbenennen nichts zerstört. Beim Löschen verwendeter Stammdaten vorher warnen.
- `Cycles.normalizeFactor()` lässt 0 nicht zu, die Faktoren der UV brauchen eine eigene Prüfung.
- **Gemeinsames Arbeiten vorbereiten** (Ordner oder Server, Umsetzung später): Jeder Datensatz hat von Anfang an eine dauerhaft eindeutige `id`. Jede Änderung läuft als abgeschlossene Aktion über eine einzige Stelle im Code, auch wenn sie mehrere Datensätze betrifft.
- Der Zeitpunkt wird je Block nur einmal gespeichert, damit die Stunden nicht auseinanderlaufen.
- Eine Unterrichtsstunde nennt jede belegte Zeit einzeln (`periodIds`), nicht Beginn und Länge. Sonst würde sich der Unterricht verschieben, wenn eine Zeit gelöscht oder eingefügt wird.
- Stunden über eine Pause hinweg (z. B. 1–4) belegen die Pause nicht, damit Aufsichten dort möglich bleiben. Im Wochenplan steht vor und nach der Pause je eine Karte mit allen Angaben, wie zwei Einträge (vom User so gewünscht); es bleibt eine Stunde, die sich als Ganzes auswählen und verschieben lässt.

**Vorschlag für die Umsetzung** (vom User angenommen, nach jedem Schritt Bestätigung durch den User)

1. **Grundlage (umgesetzt: `js/core/timetables.js`, `js/ui/timetable.js`):** Aufsichtsbereiche in den Stammdaten, Datenmodell der Pläne, Reiter „Stundenplan“ mit Plänen verwalten, abschaltbar in den Einstellungen.
2. **UVs (umgesetzt: `js/core/courses.js`, `js/core/locks.js`, `js/ui/courses.js`, `js/ui/course-actions.js`, `js/ui/course-form.js`, `js/ui/locks.js`):** Tabelle, Formular, Zusammenfassen und Sperrzeiten.
3. **Wochenplan (umgesetzt: `js/core/week-plan.js`, `js/ui/week.js`, `js/ui/week-edit.js`, `js/ui/week-drag.js`):** Dazu die Spalte „Offen“, „nur offene“ und „Rückgängig/Wiederholen“ im Menüband. Ansichten, Wochenauswahl, Setzen, Verschieben und Verlängern per Maus und Tastatur, Blöcke, Warnungen.
4. **Ziehbereich und Aufsichten (umgesetzt: `js/core/supervisions.js`, `js/core/course-drop.js`, `js/ui/palette.js`, `js/ui/palette-drop.js`, `js/ui/assign.js`, `js/ui/supervisions.js`):** Auswahlboxen links, Ablegen mit Rückfrage, Aufsichten, Plan je Aufsichtsbereich.
5. **Übersicht (umgesetzt: `js/core/conflicts.js`, `js/ui/conflicts.js`, `js/ui/week-panes.js`):** Konflikte, unbesetzte Aufsichten, zweiter Plan.
6. **Ausdruck (umgesetzt: `js/core/timetable-print.js`, `js/ui/timetable-print.js`):** Dialog mit Vorschau, eine Seite je Klasse, Lehrkraft, Raum oder Aufsichtsbereich.

Die Schritte 1 und 2 entsprechen Stufe 2, die Schritte 3 bis 6 Stufe 3.

**Noch zu klären**
- Vor Stufe 4: Die Verknüpfung mit Ausnahmen und Vertretungen ist nur in Grundzügen beschrieben und braucht eine eigene Planungsrunde, u. a. zu mehreren Klassen und zur Lerngruppe im Export und zur Reihenfolge der vorgeschlagenen Lehrkräfte.

**Oberfläche des Stundenplans (Planung abgeschlossen, Umsetzung erst nach Freigabe)**

Vom User festgelegt:
- **Maßgeblich ist der anklickbare Entwurf,** auch für Reihenfolge, Farben und Texte.
- **Aufbau:** ein Menüband über die ganze Breite, darunter drei Boxen: links Auswahl, in der Mitte der Wochenplan, rechts die UVs.
- **Links, Auswahl:** Auswahlboxen für Lehrkräfte, Klassen, Räume und Fächer, später bei Bedarf weitere Reiter. Darüber ein Ziehbereich: Er enthält die ausgewählten Lehrkräfte, Klassen, Räume und das Fach und wird als Ganzes auf eine Zeit im Plan gezogen. Dort entsteht ein Planeintrag, zunächst wöchentlich.
- **Mitte, Wochenplan:** Spalten sind die Unterrichtstage aus den Einstellungen, Zeilen die Zeiten der Stundentafel.
- **Wochenauswahl:** über dem Plan eine Schulwoche wählen, vor- und zurückblättern oder alle Wochen anzeigen. Bei einer einzelnen Woche steht das Datum in den Spaltenköpfen.
- **Alle Wochen:** zeigt die Stunden unabhängig von ihren Perioden. Wechseln sich zwei Unterrichte zur selben Zeit ab (z. B. vierzehntägig), stehen sie nebeneinander.
- **Klick auf eine Stunde im Plan:** wählt rechts ihre UV und links ihre Lehrkräfte, Klassen, Räume und ihr Fach aus. Am Eintrag erscheinen drei dezente Buttons, die zum Plan der zugehörigen Lehrkraft, Klasse oder des Raums wechseln. Gibt es mehrere, führt jeder weitere Klick zum nächsten Wert.
- **Rechts, UVs:** kompakte, direkt bearbeitbare Tabelle. UVs, die noch nicht vollständig im Plan stehen, sind markiert.
- **Ablegen auf eine belegte Zeit:** Die App bietet „Ergänzen“ oder „Ersetzen“ an.
- **Jedes Ziehen aus dem Ziehbereich erstellt eine eigene UV,** auch bei gleicher Auswahl.
- **Länge:** Abgelegt wird immer eine Stunde. Danach lässt sich der Eintrag am unteren Rand auf die folgenden Stunden ziehen. Eine Längenauswahl vor dem Ablegen gibt es nicht.
- **Breite der Boxen:** lässt sich durch Ziehen der Trennlinien ändern.
- **Änderungen in einer einzelnen Woche:** gelten immer für alle Wochen der UV, mit Hinweis. Abweichungen für eine Woche gehören in die Vertretungen.
- **Kopfzeile des Wochenplans:** links die Auswahl von Lehrkraft, Klasse, Raum und Aufsichtsbereich, rechts die Wochenauswahl, zusammen in einer Zeile, damit der Plan mehr Höhe hat. In schmalen Boxen bricht sie um.
- **Ansicht wählen:** vier Auswahlen über dem Plan für Lehrkräfte, Klassen, Räume und Aufsichtsbereiche. Die zuletzt benutzte bestimmt den Plan. Ein Klick in den Auswahlboxen links füllt nur den Ziehbereich, ein Doppelklick (oder Eingabe) auf eine Lehrkraft, eine Klasse, einen Raum oder einen Aufsichtsbereich öffnet deren Plan, wenn im Wochenplan nichts ausgewählt ist.
- **Freie Lehrkräfte, Klassen und Räume** (Wunsch des Users): Ist im Plan ein Eintrag gewählt, sind links alle hervorgehoben, die zu seiner Zeit frei sind; der Tooltip nennt den Grund, wenn nicht. Was dem Eintrag fehlt, steht in der Überschrift.
- **Zuordnen per Doppelklick** (so vom User festgelegt): Ist im Wochenplan ein Eintrag ausgewählt, ordnet ein Doppelklick (oder Eingabe) links ihm Lehrkraft, Klasse, Raum oder Fach zu, auch einen belegten Wert. Nur ohne ausgewählten Eintrag wechselt er die Ansicht. Ist schon ein Wert eingetragen, fragt die App, ob der neue zusätzlich eingetragen wird oder ersetzt (beim Fach nur ersetzen). Hat die UV weitere Stunden, fragt sie danach, ob das für alle gilt oder die Stunde als eigene UV herausgelöst wird. Bei Aufsichten ebenso mit Lehrkräften und Aufsichtsbereich.
- **UV duplizieren:** im Menüband, für markierte UVs oder die der gewählten Stunde. Die Kopie hat dieselben Angaben, ihre Stunden sind offen, und sie gehört zu keinem Block.
- **Auswahlboxen links:** ohne Kästchen, wie eine Mehrfachauswahl in Formularen: Klick wählt einen Wert, Strg + Klick schaltet um, Umschalt + Klick wählt einen Bereich. Möglichst kompakt, damit alle Auswahlboxen ohne Scrollen erreichbar sind: Kürzel nebeneinander, der volle Name steht im Tooltip und bei einer einzelnen Auswahl in der Überschrift.
- **UV-Tabelle bearbeiten:** Felder mit Stammdaten (Fach, Klassen, Lehrkräfte, Räume, Periode, Lerngruppe) werden ausgewählt statt eingetippt.
- **UV hinzufügen:** öffnet ein Formular als Dialog wie bei den Vertretungen, mit „Speichern und offen lassen“ und „Speichern und schließen“.
- **Umfang der UV-Tabelle:** zeigt die UVs der angezeigten Klasse, Lehrkraft oder des Raums, umschaltbar auf alle und auf „nur offene“.
- **Aufsichten:** Aufsichtsbereiche als weitere Auswahlbox. Lehrkraft und Bereich auf eine Pause gezogen ergeben eine Aufsicht.
- **Plan eines Aufsichtsbereichs:** zeigt je Tag und Pause die eingeteilten Lehrkräfte und wo der Bereich unbesetzt oder nicht ausreichend besetzt ist. Die Pausen sind dort hoch, die Unterrichtsstunden flach. Eine auf eine Pause gezogene Lehrkraft wird für diesen Bereich eingeteilt. Auch als Ausdruck.
- **Aufsichten ändern:** im Plan der Lehrkraft und des Aufsichtsbereichs, wie bei Unterrichtsstunden. Verschieben durch Ziehen auf eine andere Pause oder mit den Pfeiltasten. Bearbeiten per Doppelklick in einem Formular (Bereich, Lehrkräfte, Tag, Pause, Periode). Löschen mit Entf, im Formular, im Menüband oder durch Ziehen nach rechts, mit „Rückgängig“.
- **Aus dem Plan nehmen:** mit Entf oder durch Ziehen nach rechts zu den UVs. Die UV bleibt mit offenen Stunden erhalten, mit „Rückgängig“.
- **Kleinere Bildschirme:** Die Boxen links und rechts lassen sich einklappen.
- **UV bearbeiten:** dasselbe Formular auch für vorhandene UVs, per Doppelklick auf eine Stunde im Plan oder über das Stift-Symbol in der UV-Tabelle. Änderungen gelten für alle Stunden der UV.
- **Dauer beim Verlängern:** Bei einer durch Ablegen entstandenen UV mit einer einzigen Planstunde wachsen Dauer und Verteilung mit. Sobald Dauer oder Verteilung von Hand geändert sind, bleibt die UV unverändert und die App warnt.
- **„Daneben eintragen“:** dritte Möglichkeit neben „Ergänzen“ und „Ersetzen“, legt eine neue UV zur selben Zeit an, z. B. für einen vierzehntägigen Wechsel.
- **UVs zusammenfassen:** ein Knopf, nur auf Wunsch, vereint UVs, die sich nur in Dauer und Verteilung unterscheiden (z. B. dreimal 1 Stunde zu 1-1-1). Ihre Stunden bleiben im Plan, „Rückgängig“ trennt sie wieder. UVs in Blöcken sind ausgenommen, weil dort alle dieselbe Verteilung haben müssen.
- **Pläne verwalten:** im Menüband „Neu als Kopie“, „Umbenennen“ und „Löschen“ (mit Rückfrage und „Rückgängig“), jeweils mit Name und „gültig ab“. Der letzte Plan lässt sich nicht löschen.
- **Sperrzeiten eintragen:** Wochenraster zum Anklicken für die Lehrkraft, die Klasse oder den Raum des angezeigten Plans, auch für Pausen. Ein Klick auf einen Tag oder eine Stunde schaltet die ganze Spalte oder Zeile um. Übernommen wird erst mit „Speichern“, „Abbrechen“ verwirft, `Esc` fragt bei Änderungen nach.
- **Übersicht der Konflikte:** linke Box umschaltbar zwischen Auswahl und Konflikten (rechts ist Platz für UVs oder den zweiten Plan), auch über „Konflikte“ im Menüband. Sie listet alle Konflikte des Plans nach Tag und Stunde, jeden einmal: doppelt belegte Lehrkräfte, Klassen und Räume, Sperrzeiten sowie Konflikte bei Aufsichten. Ein Klick springt in den Plan, in dem beide Einträge nebeneinander stehen, und markiert sie.
- **Unbesetzte Aufsichten:** eigener, einklappbarer Abschnitt unter den Konflikten, damit die echten Überschneidungen nicht untergehen. Die Zahl im Menüband zählt nur Konflikte. Ein Klick springt zur Pause im Plan des Aufsichtsbereichs.
- **Zwei Pläne nebeneinander:** Der zweite Plan erscheint auf Wunsch in der rechten Box anstelle der UVs. Jeder Plan hat eine eigene Auswahl (Lehrkraft, Klasse, Raum, Aufsichtsbereich), die Woche gilt für beide. Beide sind gleich bedienbar, Ziehen geht auch von einem in den anderen. Der zuletzt benutzte ist hervorgehoben; auf ihn wirken Doppelklick in der Auswahl, Sperrzeiten und „UV hinzufügen“. Solange der zweite Plan offen ist, nimmt Ziehen nach rechts nichts aus dem Plan.
- **Zweiter Plan, gleiche Höhe:** Beide Pläne scrollen gemeinsam, ihre Zeilen liegen immer auf gleicher Höhe. Zeigt einer von beiden einen Aufsichtsbereich, sind die Pausen in beiden gleich hoch.
- **Zweiter Plan folgt der Auswahl im ersten** (abschaltbar): Eine gewählte Stunde im Plan einer Lehrkraft öffnet rechts den Plan der Klasse und umgekehrt, im Plan eines Raums den der Klasse. Bei mehreren Werten gilt der erste, ein bereits gezeigter passender bleibt stehen. Aufsichten wechseln ebenso zwischen Lehrkraft und Aufsichtsbereich. Hat die gewählte Stunde einen Konflikt, zeigt der zweite Plan den der anderen beteiligten Stunde und markiert sie. Ein Klick in der Übersicht der Konflikte öffnet dafür beide Pläne. Eine Auswahl im zweiten Plan verändert den ersten nicht.
- **Lange Einträge:** Passt der Text nicht in den Eintrag, lässt er sich darin scrollen.
- **Zeilenhöhe:** unter dem Wochenplan einstellbar, „Einpassen“ zeigt den ganzen Tag ohne Scrollen. Gilt nur für den Browser.
- **Ausdruck:** eine Seite je Klasse, Lehrkraft oder Raum, wahlweise nur der angezeigte Plan, für die angezeigte Woche oder alle Wochen. Aufsichten stehen im Plan der Lehrkraft und im eigenen Ausdruck je Aufsichtsbereich, nicht in den Plänen der Klassen und Räume. Strg+P druckt den angezeigten Plan. Pausen erscheinen nur, wenn eine Aufsicht darin liegt, beim Aufsichtsbereich auch zu allen Zeiten, die besetzt sein müssen.

Alles muss auch ohne Ziehen per Tastatur gehen (siehe Stufe 3).

**Aufsichten (Planung abgeschlossen, Umsetzung erst nach Freigabe)**

Vom User festgelegt:
- Ein Stundenplan enthält neben Unterricht auch Aufsichten. Sie liegen meist vor oder nach dem Unterricht und in den Pausen.
- **Aufsichtsbereiche:** neue Liste in den Stammdaten, analog zu den Räumen, mit Kürzel und Bezeichnung. Dazu die Anzahl der benötigten Lehrkräfte (freiwillig); ohne Angabe reicht eine.
- **Aufsicht:** besteht aus der Zeit, einem Aufsichtsbereich und einer oder mehreren Lehrkräften. Später bei den Unterrichtsstunden gilt dasselbe Prinzip.
- **Zeit:** immer aus der Stundentafel. Geteilte Pausen gibt es nur, wenn sie dort als eigene Zeiten stehen.
- **Lehrerstunden:** Aufsichten zählen nicht dazu. Eine Summe der Aufsichten ist nicht nötig.
- **Periode:** Eine Aufsicht kann wie eine Unterrichtsstunde eine Periode haben. Standard ist wöchentlich im ganzen Schuljahr.
- **Warnung „Bereich ist unbesetzt“:** wenn weniger Lehrkräfte eingetragen sind, als der Bereich braucht.
- **Besetzte Zeiten:** Beim Bereich lassen sich freiwillig die Zeiten der Stundentafel ankreuzen, zu denen er besetzt sein muss, für alle Unterrichtstage. Fehlt dort eine Aufsicht, warnt die App ebenso. Ohne Angabe prüft sie nur eingetragene Aufsichten.
- **Vertretung:** Bei einer Ausnahme erscheinen auch die Aufsichten der Lehrkraft. Sie lassen sich mit der Art „Pausenaufsichtsvertretung“ in die Vertretungen übernehmen.
- **Warnung „Doppelt eingeplant“:** wenn die Lehrkraft zur selben Zeit eine andere Aufsicht oder Unterricht hat und beide mindestens eine gemeinsame Kalenderwoche haben.
- **Besetzung je Woche:** Gezählt wird je Kalenderwoche, damit sich Aufsichten mit verschiedenen Perioden (z. B. gerade und ungerade Wochen) ergänzen.
- **Übernahme in die Vertretungen:** Der Aufsichtsbereich steht im Feld `Raum`.
- **Aufsicht vor Unterrichtsbeginn:** Das Feld `Stunde` lautet `0/1`.
- **Feld `Stunde`:** wird aus der Kurzbezeichnung der Stundentafel übernommen. Pausen heißen dort wie im SPH, z. B. `2/3`. Passt die Kurzbezeichnung nicht zum SPH-Format, warnt die App wie bisher.
- **Aufsicht nach der letzten Stunde:** entsprechend, bei sechs Stunden also `6/7`.
- **Feld `Raum`:** enthält die Bezeichnung des Aufsichtsbereichs, nicht das Kürzel, damit sie im SPH verständlich ist.

Bei der Umsetzung beachten:
- **Interner Name:** `supervisionAreas`, als neue Liste mit `optional: true`. Das Kürzel ist eindeutig, Kürzel und Bezeichnung sind ohne Komma, wie bei den Räumen.
- Aufsichtsbereiche gelten im Feld `Raum` als bekannt und werden nicht zur Übernahme in die Räume angeboten.
- `0/1` wird gelesen und vor der 1. Stunde einsortiert. Eine Ausnahme „ab Stunde 1“ erfasst `0/1` (`Absences.covers()`). Bei `0/1` und der Zeit nach der letzten Stunde zählt für freie Zeiten nur die eine Stunde daneben, die es gibt (`FreeTimes.findConflict()`).

**Stufe 1: Perioden (umgesetzt: `js/core/cycles.js`, `js/core/school-year.js`, `js/ui/cycles.js`)**

Unterricht findet nicht immer wöchentlich statt. Berufsschulklassen haben zum Beispiel einen wöchentlichen und einen vierzehntägigen Schultag oder alle vier Wochen eine ganze Woche Blockunterricht. Eine Periode beschreibt, in welchen Kalenderwochen ein Unterricht stattfindet.

Vom User festgelegt:
- **Felder:** Kürzel, Bezeichnung, Kalenderwochen, Faktor.
- **Faktor:** Verhältnis zum wöchentlichen Unterricht, immer mit drei Nachkommastellen.
- **Tabelle:** Eine Spalte zeigt die Anzahl der enthaltenen Kalenderwochen.
- **Standard:** wöchentlich stattfindender Unterricht mit Faktor 1,000.
- **Platz:** eigene Liste in den Stammdaten.
- **Auswahl der Wochen:** Beim Anlegen erscheinen alle Kalenderwochen des Schuljahres mit Datum von bis als Kästchen. Ferienwochen sind deaktiviert.
- **Schnellauswahl:** gerade Wochen, ungerade Wochen, erstes Halbjahr, zweites Halbjahr, alle Wochen, Auswahl aufheben.
- **Faktor:** wird eingetragen, die Schnellauswahl schlägt ihn vor (alle 1,000, sonst 0,500).
- **Gerade und ungerade** richten sich streng nach der Wochennummer. In Jahren mit 53 Wochen folgen zwei ungerade Wochen aufeinander (2026: KW 53, dann KW 1), das Formular weist darauf hin.
- **Ferienwoche:** nur Wochen, in denen laut Kalender an allen Unterrichtstagen ganztägig Ferien sind. Es zählen die Terminarten „Ferien“ und „Ferien & freie Tage“ (so heißt sie im Schulportal), keine Feiertage.
- **Einstellungen, Bereich „Planung“:** Beginn und Ende des Schuljahres, Beginn des 2. Halbjahres, Unterrichtstage (auch Samstag und Sonntag möglich).

| Beispiel | Kalenderwochen | Faktor |
|---|---|---|
| wöchentlich (Standard) | alle | 1,000 |
| zweiwöchig | jede zweite | 0,500 |
| Halbjahr | alle des Halbjahres | 0,500 |
| vierwöchig, z. B. Blockwoche | jede vierte | 0,250 |

Daraus folgt:
- Die Periode gehört zum einzelnen Unterricht, nicht zur Klasse. Eine Klasse mit wöchentlichem und vierzehntägigem Schultag hat Unterrichte mit verschiedenen Perioden. Ohne Angabe gilt der Standard.
- Wochenstunden × Faktor ergibt die durchschnittlichen Wochenstunden, z. B. 8 Stunden vierzehntägig = 4,000.
- Zwei Unterrichte zur selben Zeit überschneiden sich nur, wenn ihre Perioden mindestens eine gemeinsame Kalenderwoche haben.
- Ferienwochen lassen sich nicht auswählen und zählen deshalb nicht mit.

So umgesetzt:
- Der Standard steht als Hinweis über der Tabelle und ist kein Eintrag, deshalb lässt er sich weder ändern noch löschen.
- Wochen werden mit Jahr gespeichert (ISO 8601, z. B. `2026-W32`), weil ein Schuljahr zwei Kalenderjahre berührt.
- Die Woche, in der das 2. Halbjahr beginnt, gehört ganz dazu.
- Nachträglich eingetragene Ferien oder ein neues Schuljahr ändern gespeicherte Perioden nicht. Betroffene Wochen zählen nicht mit, die Tabelle warnt. Beim nächsten Speichern der Periode entfallen sie.

**Von Anfang an im Datenmodell vorsehen** (Bedienung dafür erst, wenn sie gebraucht wird)
- **Kurse aus verschiedenen Klassen:** Eine Stunde kann mehrere Klassen, Lerngruppen und Lehrkräfte haben (Doppelbesetzung, geteilte Klassen, parallele Kurse).
- **Perioden:** decken Halbjahre, Wochenrhythmen und Blockunterricht ab, siehe Stufe 1.
- **Mehrere Pläne:** Stundenpläne können nebeneinander bestehen, z. B. für einen Entwurf oder einen Wechsel im Schuljahr.
- **Unterrichtstage und Zeitraster:** frei wählbare Wochentage, Doppelstunden und bei Bedarf unterschiedliche Zeitraster.
- **Ferien und Feiertage:** unterrichtsfreie Tage, auch für den Abgleich der Ausnahmen.

**Umfang der ersten Version (Grundschule):** Es genügt die Standardperiode, also ein wöchentlich gleicher Plan, ein Zeitraster, überwiegend Klassenlehrkräfte, dazu klassenübergreifende Gruppen (z. B. Religion/Ethik, Förderunterricht).

**Voraussetzungen**
- Der Quellcode ist aufgeteilt (erledigt). Das Modul bekommt eigene Dateien in `src/`.
- Der Vertretungsteil sollte vorher im Alltag erprobt sein.
- Ältere JSON-Dateien müssen lesbar bleiben. Bei einer gemeinsamen Plandatei gehören die Stundenplandaten mit zum Abgleich.

**Offene Fragen:** Anforderungen einer konkreten Grundschule (Anfangszeiten, Betreuung, Förderstunden).

## Offene Idee: Stammdaten im Menüband
**Status:** Vom User zurückgestellt, bis alle Stammdaten und Funktionen vollständig sind. Bis dahin bleibt die zweite Reiterleiste.

Die Bereiche der Stammdaten sind bereits zahlreich. Zu klären ist, ob jeder Bereich ein eigenes Feld im Menüband bekommt, statt der zweiten Reiterleiste.

Die Vorlagen (Hinweise, Arten, Bemerkungen) stehen inzwischen in einem eigenen Reiter. Die Entwürfe sind älter.

Drei Entwürfe lagen vor, entschieden ist nichts:
- **A (Empfehlung):** Bereiche als Felder im Menüband, davor „Hinzufügen“ und „Importieren“ an festen Plätzen (ausgegraut, wenn nicht möglich).
- **B:** Nur die Bereiche im Menüband, die Aktionen an der Tabelle.
- **C:** Bereiche als Liste links neben der Tabelle; bietet Platz für beliebig viele Bereiche.

Gruppen in allen Entwürfen: Schule (Schule, Stundentafel, Räume), Unterricht (Lehrkräfte, Fächer, Klassen, Lerngruppen), Vorlagen (Hinweise, Arten, Bemerkungen).
