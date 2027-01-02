# Unterricht planen

Im Reiter „Stundenplan“ tragen Sie ein, wer was wo unterrichtet und wie viele Stunden. Dafür legen Sie Unterrichtsveranstaltungen an, kurz UV.

**Eine UV selbst hat keine Uhrzeit.** Tag und Stunde legen Sie fest, indem Sie die UV [in den Wochenplan setzen](wochenplan-bearbeiten.md). Für die Pausen siehe [Aufsichten planen](aufsichten-planen.md). UVs wirken sich nicht auf die Vertretungen aus.

## Was ist eine UV?

Eine UV beschreibt einen Unterricht, zum Beispiel: Die Klasse 3a hat bei der Lehrkraft MUS 6 Stunden Deutsch in Raum 1.

Jede UV gehört zu einem Plan. Sie brauchen also zuerst einen [Stundenplan](stundenplaene-verwalten.md). Fächer, Klassen, Lehrkräfte und Räume wählen Sie aus den [Stammdaten](stammdaten-pflegen.md).

<!-- SCREENSHOT: Reiter „Stundenplan“ mit einigen Beispiel-UVs in der Tabelle -->

## UV hinzufügen

Sie können eine UV auch [aus der Auswahl in den Wochenplan ziehen](wochenplan-bearbeiten.md). Die folgenden Schritte nutzen das Formular.

1. Öffnen Sie den Reiter „Stundenplan“.
2. Wählen Sie bei Bedarf in der Liste „Plan auswählen“ den Plan.
3. Klicken Sie im Menüband auf „UV hinzufügen“.
4. Klicken Sie auf das Feld „Fach“ und wählen Sie das Fach.
5. Wählen Sie ebenso „Klassen“, „Lehrkräfte“ und „Räume“.
6. Geben Sie die „Dauer (Stunden)“ ein.
7. Füllen Sie bei Bedarf die übrigen Felder aus.
8. Klicken Sie auf „Speichern und schließen“.

<!-- SCREENSHOT: Formular „Unterrichtsveranstaltung hinzufügen“ mit Beispieldaten -->

Fehlt eine Angabe, können Sie trotzdem speichern. Die App zeigt dann einen Hinweis.

### Mehrere UVs nacheinander

1. Füllen Sie das Formular aus.
2. Klicken Sie auf „Speichern und offen lassen“.
3. Ändern Sie nur, was bei der nächsten UV anders ist, zum Beispiel die Klasse.
4. Speichern Sie erneut.

Haben Sie nichts geändert, wird die UV nicht doppelt gespeichert.

## So wählen Sie aus den Listen

Ein Klick auf „Fach“, „Klassen“, „Lehrkräfte“, „Räume“ oder „Lerngruppe“ öffnet eine Liste.

- Bei „Fach“ und „Lerngruppe“ klicken Sie auf einen Eintrag. Die Liste schließt sich.
- Bei „Klassen“, „Lehrkräfte“ und „Räume“ setzen Sie Haken, auch mehrere. Klicken Sie danach neben die Liste.
- „Ohne Angabe“ leert das Feld.
- Bei langen Listen hilft das Feld „Suchen“.
- Esc verwirft die Auswahl.

Ist eine Liste in den Stammdaten leer, steht dort zum Beispiel „In den Stammdaten stehen noch keine Räume.“

## Die Felder

| Feld | Bedeutung | Beispiel |
|---|---|---|
| Fach | Das unterrichtete Fach | D |
| Klassen | Eine oder mehrere Klassen | 3a |
| Lehrkräfte | Eine oder mehrere Lehrkräfte | MUS |
| Räume | Ein oder mehrere Räume | Raum 1 |
| Dauer (Stunden) | Wie viele Stunden, eine ganze Zahl von 1 bis 99 | 6 |
| Verteilung | Wie die Stunden zusammenhängen | 2-2-2 |
| Periode | In welchen Wochen der Unterricht stattfindet | wöchentlich |
| Faktor Lehrkraft | Wie stark die Stunden bei der Lehrkraft zählen | 1,000 |
| Faktor Klasse | Wie stark die Stunden bei der Klasse zählen | 1,000 |
| Block | Name für UVs, die zur gleichen Zeit stattfinden | Religion 3 |
| Lerngruppe | Die zugehörige Lerngruppe, falls vorhanden | 03REL |
| Bemerkung | Freier Text | mit Förderstunde |

### Dauer und Verteilung

Die Dauer ist die Zahl der Stunden. Die Verteilung sagt, wie sie aufgeteilt werden.

| Dauer | Verteilung | Bedeutung |
|---|---|---|
| 6 | 2-2-2 | dreimal eine Doppelstunde |
| 5 | 2-1-1-1 | eine Doppelstunde und drei Einzelstunden |
| 3 | leer | drei Einzelstunden |

Die Zahlen der Verteilung sollen zusammen die Dauer ergeben.

### Periode und Faktoren

Bei „Periode“ steht zuerst „wöchentlich“. Weitere Werte legen Sie unter [Perioden](perioden-anlegen.md) an, zum Beispiel für vierzehntägigen Unterricht.

Die beiden Faktoren übernehmen den Faktor der Periode. Wöchentlich ist das 1,000. Bei einer vierzehntägigen Periode mit Faktor 0,500 zählen 2 Stunden im Wochendurchschnitt als 1 Stunde.

Sie können die Faktoren von Hand ändern. Auch 0 ist möglich. Ein leeres Feld erhält wieder den Faktor der Periode.

**Wählen Sie eine andere Periode, ersetzt ihr Faktor beide Faktoren**, auch von Hand geänderte.

Ändern Sie später den Faktor in den Stammdaten der Periode, bleiben die Faktoren vorhandener UVs unverändert.

### Block

UVs mit demselben Blocknamen finden immer zur gleichen Zeit statt. Groß- und Kleinschreibung zählt beim Namen nicht. Vorhandene Namen werden Ihnen vorgeschlagen.

Die UVs eines Blocks sollen dieselbe Dauer und Verteilung haben.

Im [Wochenplan](wochenplan-bearbeiten.md) haben sie gemeinsame Stunden. Nehmen Sie eine UV in einen Block auf, der schon Stunden hat, gelten dessen Zeiten. Die bisherigen Stunden der UV entfallen. Die Meldung nennt das und bietet „Rückgängig“ an.

### Beispiel: Religion und Ethik

Die Klasse 3a hat gleichzeitig Religion bei MUS und Ethik bei BEI, jeweils 2 Stunden. Jedes Kind besucht nur eines von beiden. Die Klasse soll deshalb 2 Stunden zählen, nicht 4.

1. Legen Sie die UV „Religion“ für die Klasse 3a an, mit „Dauer (Stunden)“ 2.
2. Geben Sie bei „Block“ zum Beispiel `Rel/Eth 3a` ein.
3. Legen Sie die UV „Ethik“ für die Klasse 3a mit derselben Dauer und demselben Block an.
4. Geben Sie bei der UV „Ethik“ als „Faktor Klasse“ `0` ein.

Der „Faktor Lehrkraft“ bleibt 1,000. Beide Lehrkräfte bekommen ihre Stunden angerechnet.

## Direkt in der Tabelle ändern

1. Klicken Sie in der Tabelle auf das Feld, das Sie ändern möchten.
2. Geben Sie den neuen Wert ein oder wählen Sie ihn aus.
3. Drücken Sie Enter oder wechseln Sie in ein anderes Feld.

Die Änderung ist sofort übernommen. Mit Esc verwerfen Sie eine Eingabe, die Sie noch nicht übernommen haben. Die Zeile bleibt an ihrem Platz, auch wenn sich dadurch die Sortierung ändern würde.

Passt eine Eingabe nicht, meldet die App das und behält den alten Wert.

Wollen Sie alle Felder auf einmal sehen, klicken Sie am Anfang der Zeile auf den Stift („Bearbeiten“).

## Welche UVs die Tabelle zeigt

Die Tabelle steht rechts neben dem Wochenplan. Sehen Sie dort den [zweiten Plan](wochenplan-bearbeiten.md), klicken Sie oben in der Box auf „UVs“.

Die Tabelle folgt dem Wochenplan. Zeigt er zum Beispiel die Klasse 3a, sehen Sie nur deren UVs.

1. Wählen Sie über dem Wochenplan eine Klasse, eine Lehrkraft oder einen Raum.
2. Klicken Sie über der Tabelle auf „Nur …“ oder „Alle“.
3. Setzen Sie bei Bedarf den Haken bei „nur offene“. Dann sehen Sie nur UVs, von denen noch Stunden im Plan fehlen.

Zeigt der Wochenplan einen Aufsichtsbereich, sehen Sie alle UVs.

Unter der Tabelle steht eine Summe. Bei „Nur …“ für eine Klasse oder Lehrkraft sind das die Stunden, zum Beispiel:

„3a: 12,000 Stunden (Dauer × Faktor), davon offen: 4“

Bei „Alle“ und bei einem Raum ist es die Anzahl der UVs, zum Beispiel „Alle: 5 UVs, davon offen: 7 Std.“.

Bei einer Klasse zählt der „Faktor Klasse“, bei einer Lehrkraft der „Faktor Lehrkraft“. „davon offen“ zählt die noch nicht gesetzten Stunden ohne Faktor. Der Haken bei „nur offene“ ändert die Summe nicht.

Legen Sie bei „Nur …“ eine neue UV an, ist die Klasse, die Lehrkraft oder der Raum schon eingetragen.

Die Tabelle ist nach Klassen, dann Fach, dann Lehrkräften sortiert.

### Die Spalte „Offen“

| Anzeige | Bedeutung |
|---|---|
| 2 Std. | 2 Stunden stehen noch nicht im Plan. Die Zeile ist farbig hinterlegt. |
| – | Alle Stunden stehen im Plan. |
| 1 zu viel | Im Plan steht eine Stunde mehr, als die „Dauer“ angibt. |

Solange Stunden offen sind, können Sie die UV über dieses Feld oder den Griff (⠿) am Anfang der Zeile [in den Plan setzen](wochenplan-bearbeiten.md).

## UVs duplizieren

So legen Sie eine Kopie mit denselben Angaben an, zum Beispiel als Vorlage für eine Parallelklasse.

1. Markieren Sie in der Tabelle eine oder mehrere UVs. Für eine einzelne UV können Sie stattdessen eine ihrer Stunden [im Wochenplan](wochenplan-bearbeiten.md) anklicken.
2. Klicken Sie im Menüband in der Gruppe „Unterricht“ auf „Duplizieren“. Bei mehreren UVs steht deren Anzahl am Button, zum Beispiel „Duplizieren (2)“.

Sind UVs markiert, gilt „Duplizieren“ für diese, sonst für die UV der ausgewählten Stunde.

Die Kopie hat dieselben Angaben. Alle ihre Stunden sind offen, im Wochenplan steht also noch nichts von ihr. Sie gehört zu keinem Block, auch wenn das Original in einem ist.

Die Kopien sind danach in der Tabelle markiert. Wählen Sie eine Stunde im Plan aus, endet diese Markierung. Die Meldung bietet „Rückgängig“ an.

## UVs löschen

Eine einzelne UV:

1. Klicken Sie am Ende der Zeile auf „Löschen“.
2. Bestätigen Sie mit „Löschen“.

Mehrere UVs:

1. Setzen Sie die Haken bei den UVs. Der Haken im Tabellenkopf markiert alle angezeigten.
2. Klicken Sie unten auf „Markierte löschen“.
3. Bestätigen Sie mit „Löschen“.

Beim Löschen werden auch die Stunden dieser UVs aus dem Wochenplan entfernt. Die Rückfrage nennt ihre Anzahl. Stunden eines Blocks bleiben, solange der Block noch UVs enthält.

Die Meldung danach bietet „Rückgängig“ an. Haben Sie die UVs oder ihre Blöcke inzwischen geändert, geht das nicht mehr. Siehe auch [Änderungen zurücknehmen](wochenplan-bearbeiten.md).

## Gleiche UVs zusammenfassen

Unterscheiden sich UVs nur in Dauer und Verteilung, können Sie daraus eine machen. Beispiel: Zwei UVs „Deutsch, 3a, MUS“ mit je 2 Stunden werden eine mit 4 Stunden.

1. Markieren Sie bei Bedarf die UVs. Ohne Markierung gilt es für alle angezeigten.
2. Klicken Sie im Menüband auf „Zusammenfassen“. Gibt es passende UVs, steht deren Anzahl am Button, zum Beispiel „Zusammenfassen (2)“.
3. Prüfen Sie die Rückfrage.
4. Klicken Sie auf „Zusammenfassen“.

Die Dauern werden addiert, die Verteilungen aneinandergehängt. UVs in einem Block werden nicht zusammengefasst. Die Meldung danach bietet „Rückgängig“ an.

Ist der Button nicht anklickbar, gibt es keine passenden UVs.

## Hinweise in der Tabelle

Die Spalte „Hinweise“ zeigt, was nicht zusammenpasst. Die Hinweise verhindern das Speichern nicht.

| Hinweis | Was Sie tun können |
|---|---|
| Das Fach fehlt. | Fach wählen. |
| Die Klasse fehlt. | Klasse wählen. |
| Die Lehrkraft fehlt. | Lehrkraft wählen. |
| Die Verteilung ergibt nicht die Dauer. | Dauer oder Verteilung ändern. |
| Die UVs dieses Blocks haben verschiedene Dauer oder Verteilung. | Werte der UVs im Block angleichen. |
| … ist im Block doppelt belegt. | Dieselbe Lehrkraft oder derselbe Raum steht in zwei gleichzeitigen UVs. Eine davon ändern. |

Bei UVs mit verschiedenen Perioden wird die Doppelbelegung nur gemeldet, wenn die Perioden gemeinsame Wochen haben.

Wurde etwas in den Stammdaten gelöscht, steht in der Tabelle zum Beispiel „fehlendes Fach“, „fehlende Klasse“ oder „fehlende Periode“. Wählen Sie dann einen anderen Wert.

## Siehe auch

- [Unterricht in den Wochenplan setzen](wochenplan-bearbeiten.md)
- [Sperrzeiten eintragen](sperrzeiten-eintragen.md)
- [Tastenkürzel und Bedienung](../tastenkuerzel.md)
