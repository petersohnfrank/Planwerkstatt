# Änderungen

Die Nummern folgen dem Muster `Haupt.Neben.Fehler`:
- **Haupt:** größere Umstellung, vor dem Wechsel den Hinweis dazu lesen
- **Neben:** neue Funktionen
- **Fehler:** nur Korrekturen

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
