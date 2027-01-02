# Lehrkräfte per E-Mail benachrichtigen

Die App verschickt selbst keine E-Mails. Sie öffnet für jede Vertretungslehrkraft einen fertigen Entwurf in Ihrem Webmail-Postfach. Senden müssen Sie dort.

## Einmal vorbereiten

1. Öffnen Sie „Stammdaten“, Bereich „Schule“.
2. Tragen Sie die „Adresse des Webmail-Postfachs“ ein. Kopieren Sie sie aus der Browserzeile des geöffneten Postfachs. Sie beginnt mit `https://`.
3. Tragen Sie bei den Lehrkräften die E-Mail-Adressen ein.

Das Postfach muss Links der Form `?path=/mail/action/compose&to=…` verstehen. <!-- TODO: klären: Welche Webmail-Programme unterstützen diese Links? Beispiel für Anwender ergänzen. -->

Fehlt der Button „Benachrichtigen“, schalten Sie unter [Einstellungen](../einstellungen.md), Bereich „Funktionen“ die „E-Mail-Benachrichtigung“ ein.

## Mails öffnen

1. Melden Sie sich im selben Browser in der Dienstmail an.
2. Wählen Sie im Reiter „Vertretungen“ den Zeitraum.
3. Klicken Sie auf „Benachrichtigen“.
4. Klicken Sie bei einer Lehrkraft auf „Mail öffnen“.
5. Prüfen Sie den Entwurf im Postfach.
6. Senden Sie die Mail.
7. Wiederholen Sie die Schritte für die weiteren Lehrkräfte.

<!-- SCREENSHOT: Dialog „Lehrkräfte benachrichtigen“ mit erfundenen Lehrkräften -->

Berücksichtigt werden Einträge bis zum „bis“-Datum über der Tabelle, und zwar ab heute oder ab einem späteren „Von“-Datum. Spaltenfilter zählen nicht.

Passt der Zeitraum nicht, steht das oben im Dialog:

- „Der Zeitraum liegt in der Vergangenheit.“ Das „bis“-Datum liegt vor heute. Benachrichtigt wird nur über Vertretungen ab heute.
- „Der Zeitraum ist ungültig, das Enddatum liegt vor dem Anfangsdatum.“ Das „bis“-Datum liegt vor dem „Von“-Datum.

Ändern Sie in beiden Fällen den Zeitraum über der Tabelle.

Fehlt eine E-Mail-Adresse, tragen Sie sie direkt in der Liste ein und klicken Sie auf „Übernehmen“.

### Mail von Hand erstellen

1. Klicken Sie auf „Text kopieren“.
2. Fügen Sie Betreff und Text in eine neue Mail ein.

Ist ein Text zu lang für den Link, legt die App ihn in die Zwischenablage. Fügen Sie ihn dann in die geöffnete Mail ein.

## Was in der Mail steht

- Nur die Vertretungen dieser Lehrkraft, nach Tagen geordnet.
- Stunde, Klasse, Lerngruppe, Fach, Raum, Art und Hinweise.
- Das Feld „Lehrer (abwesend)“ steht nicht in der Mail. Schreiben Sie deshalb auch in die Hinweise keinen Namen, der nicht mitgeschickt werden soll.

## Änderungen nachmelden

Die App merkt sich, was in der letzten Mail stand. Die Spalte „Status“ zeigt:

| Status | Bedeutung |
|---|---|
| Noch keine Mail | Für diese Lehrkraft wurde noch nichts geöffnet. |
| Mail geöffnet am … | Seitdem hat sich nichts geändert. |
| Geändert seit der Mail vom … | Es gibt neue, geänderte oder entfallene Vertretungen. |

In der Liste steht dann „(neu)“, „(geändert)“ oder „(entfällt)“. In der neuen Mail sind die Punkte mit „NEU:“ oder „GEÄNDERT:“ gekennzeichnet. Entfallene stehen unter „Diese Vertretungen entfallen für Sie:“.

Der Status zeigt nur, dass ein Entwurf geöffnet wurde. Ob Sie die Mail gesendet haben, kann die App nicht prüfen. „Text kopieren“ ändert den Status nicht.
