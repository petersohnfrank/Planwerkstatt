/* ===== Ansichtseinstellungen des Stundenplans: Zahlen und Schalter, die nur für diesen Browser gelten ===== */
class ViewSettings {
  /** Das Präfix ist nötig, damit „Daten löschen“ die Werte mit entfernt. */
  static PREFIX = 'vertretungsplan.timetable.';

  /** limits: { min, max, standard } */
  static getNumber(key, { min, max, standard }) {
    try {
      const text = localStorage.getItem(ViewSettings.PREFIX + key);
      const value = text === null ? NaN : Number(text);
      return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : standard;
    } catch {
      return standard;
    }
  }

  static set(key, value) {
    try {
      localStorage.setItem(ViewSettings.PREFIX + key, String(value));
    } catch {
      // Ohne Speicherzugriff gilt die Auswahl nur bis zum Schließen der Seite.
    }
  }
}
