/* ===== Migrations: ältere Datenformate schrittweise aktualisieren ===== */
/** Daten einer neueren App-Version. Sie dürfen weder als defekt gelten noch überschrieben werden. */
class NewerVersionError extends Error {
  constructor(appVersion) {
    const version = /^\d+\.\d+\.\d+$/.test(appVersion) ? appVersion : '';
    super(`Die Daten stammen aus einer neueren Version dieser App${version ? ` (${version})` : ''}. Bitte die App aktualisieren.`);
    this.appVersion = version;
  }
}

class Migrations {
  /**
   * STEPS[0] macht aus Format 1 das Format 2, STEPS[1] aus Format 2 das Format 3 usw.
   * Jeder Schritt erhält den Inhalt der Datei und ändert ihn direkt oder gibt einen neuen zurück.
   * Regeln: Schritte nie löschen, umsortieren oder nach einer Veröffentlichung ändern, sonst sind ältere
   * Dateien nicht mehr lesbar. Keine Konstanten der App verwenden, denn sie ändern sich später.
   * Neue Felder brauchen keinen Schritt, nur Umbauten, die ältere App-Versionen nicht verstehen.
   */
  static STEPS = [];

  /** Aktuelles Datenformat, unabhängig von APP_VERSION. */
  static get VERSION() {
    return Migrations.STEPS.length + 1;
  }

  /** onUpgrade(appVersion) läuft einmal vor dem ersten Schritt. Wirft bei neueren Formaten. */
  static upgrade(raw, onUpgrade = () => {}) {
    const version = Number.isInteger(raw.version) && raw.version > 0 ? raw.version : 1;
    if (version > Migrations.VERSION) throw new NewerVersionError(raw.appVersion);
    if (version === Migrations.VERSION) return raw;
    onUpgrade(/^\d+\.\d+\.\d+$/.test(raw.appVersion) ? raw.appVersion : '');
    return Migrations.STEPS.slice(version - 1).reduce((data, step) => step(data) ?? data, raw);
  }

  /** Felder, die diese App-Version nicht kennt. Sie bleiben erhalten, damit neuere Versionen sie wiederfinden. */
  static getUnknown(source, knownKeys) {
    return Object.fromEntries(Object.entries(source)
      .filter(([key]) => !knownKeys.includes(key) && key !== '__proto__'));
  }
}
