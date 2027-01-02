# Stammdaten pflegen

Stammdaten liefern die Vorschläge beim Eintragen. Sie finden sie im Reiter „Stammdaten“.

## Schule

| Feld | Wofür |
|---|---|
| Name | Kopf von Ausdrucken und Gruß in Mails |
| Schulnummer | Upload ins Schulportal |
| SPH-API-Key | Upload ins Schulportal. „API-Key anzeigen“ macht ihn lesbar. |
| Adresse des Webmail-Postfachs | Mails an Lehrkräfte |

## Die Listen

| Bereich | Felder |
|---|---|
| Lehrkräfte | Kürzel (Pflicht), Nachname, Vorname, E-Mail |
| Fächer | Kürzel (Pflicht), Fachbezeichnung |
| Stundentafel | Kurzbezeichnung (Pflicht), Bezeichnung, Beginn, Ende |
| [Perioden](perioden-anlegen.md) | Kürzel (Pflicht), Bezeichnung, Kalenderwochen, Faktor (Pflicht) |
| Klassen | Bezeichnung (Pflicht) |
| Lerngruppen | Bezeichnung (Pflicht), Fach, Beschreibung, Lehrkräfte (Kürzel), Zugeordnete Klassen |
| Räume | Bezeichnung (Pflicht) |
| Aufsichtsbereiche | Kürzel (Pflicht), Bezeichnung, Benötigte Lehrkräfte, Besetzte Zeiten |

Hinweise:

- Jedes Kürzel und jede Bezeichnung in der Spalte „Pflicht“ darf je Liste nur einmal vorkommen. Groß- und Kleinschreibung zählt dabei nicht: „Mus“ und „MUS“ gelten als gleich, und die App meldet „„MUS“ ist bereits vorhanden.“
- Verwenden Sie in Namen kein Komma. Im Plan trennt das Komma mehrere Werte.
- Bei klassenübergreifenden Kursen tragen Sie als Bezeichnung der Lerngruppe die LUSD-Bezeichnung samt Zweig ein, zum Beispiel `01DEU12-ÜG`.
- Mehrere Lehrkräfte einer Lerngruppe trennen Sie durch Komma, zum Beispiel `MUS, BEI`.

## Aufsichtsbereiche

Aufsichtsbereiche sind Orte für Aufsichten, zum Beispiel Schulhof oder Bushaltestelle. Sie gehören zum [Stundenplan](stundenplaene-verwalten.md). Wie Sie Lehrkräfte einteilen, steht unter [Aufsichten planen](aufsichten-planen.md).

| Feld | Was Sie eintragen |
|---|---|
| Kürzel | Zum Beispiel `HOF`. Pflichtfeld, ohne Komma. |
| Bezeichnung | Zum Beispiel `Schulhof`. Ohne Komma. |
| Benötigte Lehrkräfte | Eine ganze Zahl ab 1. Ohne Angabe reicht eine. |
| Besetzte Zeiten | Haken bei den Zeiten der Stundentafel, zu denen der Bereich besetzt sein muss. Im Stundenplan wirken nur die Haken bei Pausen. |

Legen Sie zuerst die Stundentafel an, damit Sie Zeiten ankreuzen können.

Die Bezeichnung steht bei Vertretungen im Feld „Raum“. Sie gilt dort als bekannt: Die App bietet nicht an, sie in die Räume zu übernehmen.

<!-- SCREENSHOT: Formular „Aufsichtsbereich hinzufügen“ mit Beispieldaten und angekreuzten Zeiten -->

## Eintrag hinzufügen

1. Öffnen Sie den Bereich, zum Beispiel „Lehrkräfte“.
2. Klicken Sie auf „Hinzufügen“ neben der Überschrift oder im Menüband auf „Lehrkraft hinzufügen“.
3. Füllen Sie die Felder aus.
4. Klicken Sie auf „Speichern“, oder für den nächsten Eintrag auf „Speichern und weiter“.

## Eintrag ändern oder löschen

1. Klicken Sie in der Zeile auf „Bearbeiten“ oder „Löschen“.
2. Bestätigen Sie beim Löschen mit „Löschen“.

Löschen Sie eine Klasse, entfällt ihre Zuordnung in den Lerngruppen. Nach dem Löschen bietet die Meldung „Rückgängig“ an.

### Hinweis „Noch verwendet“

Wird ein Eintrag noch in einem Aufsichtsbereich oder Stundenplan verwendet, nennt die Rückfrage das vor dem Löschen, zum Beispiel:

„Noch verwendet: 1 Aufsichtsbereich. Dort fehlt dann diese Angabe, sonst bleibt alles erhalten.“

Löschen Sie eine Zeit der Stundentafel, steht beim Aufsichtsbereich danach „fehlende Zeit“. Den Haken bei „fehlende Zeit“ können Sie beim Bearbeiten entfernen.

Bei [Unterrichtsveranstaltungen](unterricht-planen.md) steht nach dem Löschen zum Beispiel „fehlende Klasse“ oder „fehlender Raum“.

Denselben Hinweis sehen Sie beim Löschen mehrerer Einträge und beim Leeren einer Liste.

## Suchen und blättern

1. Tippen Sie in das Feld „Suchen“. Die Suche gilt für alle Spalten.
2. Blättern Sie unten mit „Zurück“ und „Weiter“.
3. Wählen Sie bei „Zeilen je Seite“ 25, 50, 100 oder „Alle“.

<!-- SCREENSHOT: Liste „Lehrkräfte“ mit Suche und Seitenleiste -->

## Mehrere Einträge löschen

1. Markieren Sie die Kästchen. Das Kästchen im Tabellenkopf markiert die angezeigte Seite.
2. Klicken Sie bei Bedarf unten auf „Alle … markieren“, um alle Treffer zu wählen.
3. Klicken Sie auf „Markierte löschen“.
4. Bestätigen Sie mit „Löschen“.

Die Markierung bleibt beim Blättern erhalten. Die Leiste nennt, wie viele Einträge auf anderen Seiten markiert sind.

Eine ganze Liste leeren Sie unter [Einstellungen](../einstellungen.md), Bereich „Daten“.
