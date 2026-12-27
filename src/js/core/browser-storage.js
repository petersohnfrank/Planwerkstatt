/* ===== BrowserStorage: Zwischenstand in localStorage, mit oder ohne Verschlüsselung ===== */
class BrowserStorage {
  static KEY_PREFIX = 'vertretungsplan.';
  static DATA_KEY = 'vertretungsplan.data';
  static BACKUP_KEY = 'vertretungsplan.data.defekt';
  // Eigener Schlüssel: Version 0.9.0 hielte verschlüsselte Daten für defekt und würde sie überschreiben.
  static VAULT_KEY = 'vertretungsplan.tresor';
  static VAULT_BACKUP_KEY = 'vertretungsplan.tresor.defekt';
  // Stand vor der letzten Umstellung auf ein neues Datenformat, verschlüsselt wie das Original.
  static UPGRADE_KEY = 'vertretungsplan.sicherung';

  #isDirty = false;
  #writing = null;
  #isSaved = true;

  /** getText liefert den aktuellen Datenbestand als Text. */
  constructor(getText) {
    this.getText = getText;
    this.vault = null;
    this.isLocked = false;
    this.onError = () => {};
    // Zählt Änderungen, damit ein älterer Stand aus einem anderen Tab keine neuere Eingabe ersetzt.
    this.revision = 0;
  }

  /** Rückgabe: { text, isBroken }. Bei verschlüsselten Daten ist danach isLocked gesetzt. */
  read() {
    this.vault = null;
    this.isLocked = false;
    let isBroken = false;
    const sealed = localStorage.getItem(BrowserStorage.VAULT_KEY);
    if (sealed !== null) {
      try {
        this.isLocked = Boolean(BrowserStorage.readEnvelope());
      } catch (error) {
        if (error instanceof NewerVersionError) throw error;
        BrowserStorage.#move(BrowserStorage.VAULT_KEY, BrowserStorage.VAULT_BACKUP_KEY);
        isBroken = true;
      }
      if (this.isLocked) return { text: null, isBroken };
    }
    return { text: localStorage.getItem(BrowserStorage.DATA_KEY), isBroken };
  }

  /** Gespeicherter verschlüsselter Stand oder null; wirft, wenn er unlesbar ist. */
  static readEnvelope() {
    const sealed = localStorage.getItem(BrowserStorage.VAULT_KEY);
    if (sealed === null) return null;
    const envelope = Vault.parseDocument(sealed);
    if (!envelope) throw new Error(Vault.DAMAGED);
    return envelope;
  }

  static #move(from, to) {
    const text = localStorage.getItem(from);
    localStorage.removeItem(from);
    try {
      localStorage.setItem(to, text);
    } catch {
      localStorage.setItem(from, text);
    }
  }

  backUpPlain() {
    try {
      const text = localStorage.getItem(BrowserStorage.DATA_KEY);
      if (text) localStorage.setItem(BrowserStorage.BACKUP_KEY, text);
    } catch { /* kein Platz */ }
  }

  /** App-Version des gespeicherten Stands, auch ohne ihn zu entschlüsseln; sonst ''. */
  get savedVersion() {
    try {
      const text = localStorage.getItem(BrowserStorage.VAULT_KEY) ?? localStorage.getItem(BrowserStorage.DATA_KEY);
      return /^\d+\.\d+\.\d+$/.exec(JSON.parse(text)?.appVersion)?.[0] ?? '';
    } catch {
      return '';
    }
  }

  /** Rückgabe: Erfolg. */
  backUpForUpgrade() {
    try {
      const text = localStorage.getItem(BrowserStorage.VAULT_KEY) ?? localStorage.getItem(BrowserStorage.DATA_KEY);
      localStorage.setItem(BrowserStorage.UPGRADE_KEY, text);
      return true;
    } catch {
      return false;
    }
  }

  get hasUpgradeBackup() {
    try {
      return localStorage.getItem(BrowserStorage.UPGRADE_KEY) !== null;
    } catch {
      return false;
    }
  }

  /** Inhalt der Sicherung für eine Datei; wie dort fehlt der API-Key, wenn sie unverschlüsselt ist. */
  readUpgradeBackup() {
    const text = localStorage.getItem(BrowserStorage.UPGRADE_KEY);
    try {
      const raw = JSON.parse(text);
      if (!raw?.school?.apiKey) return text;
      raw.school.apiKey = '';
      return JSON.stringify(raw, null, 2);
    } catch {
      return text;
    }
  }

  static #isPlain(key) {
    const text = localStorage.getItem(key);
    if (text === null) return false;
    try {
      return !Vault.parseDocument(text);
    } catch {
      return false;
    }
  }

  static get #plainKeys() {
    return [BrowserStorage.DATA_KEY, BrowserStorage.BACKUP_KEY, BrowserStorage.UPGRADE_KEY].filter(BrowserStorage.#isPlain);
  }

  /** Verschlüsseltes wird nacheinander im Hintergrund geschrieben; es gilt immer der neueste Stand. */
  write() {
    // Gesperrt ist der Datenbestand leer und darf den gespeicherten nicht ersetzen.
    if (this.isLocked) return;
    this.revision++;
    if (this.vault) {
      this.#isDirty = true;
      this.#writing ??= this.#writeSealed();
      return;
    }
    try {
      localStorage.setItem(BrowserStorage.DATA_KEY, this.getText());
      this.#isSaved = true;
    } catch {
      this.#isSaved = false;
      this.onError();
    }
  }

  async #writeSealed() {
    await null;
    while (this.#isDirty) {
      this.#isDirty = false;
      try {
        const sealed = await this.vault.sealDocument(this.getText());
        localStorage.setItem(BrowserStorage.VAULT_KEY, sealed);
        this.#isSaved = true;
      } catch {
        this.#isSaved = false;
        this.onError();
      }
    }
    this.#writing = null;
  }

  get isWriting() {
    return Boolean(this.#writing);
  }

  /** Wartet auf laufende Schreibvorgänge. Rückgabe: Ist der letzte Stand gespeichert? */
  async whenSaved() {
    await this.#writing;
    return this.#isSaved;
  }

  /** Verschlüsselt ab jetzt mit vault. Unverschlüsseltes verschwindet erst, wenn das gelungen ist. */
  async protect(vault) {
    await this.whenSaved();
    const [previous, wasLocked] = [this.vault, this.isLocked];
    this.vault = vault;
    this.isLocked = false;
    this.write();
    if (!await this.whenSaved()) {
      this.vault = previous;
      this.isLocked = wasLocked;
      return false;
    }
    localStorage.removeItem(BrowserStorage.DATA_KEY);
    return true;
  }

  /** Speichert wieder unverschlüsselt. Rückgabe: Erfolg. */
  async unprotect() {
    await this.whenSaved();
    try {
      localStorage.setItem(BrowserStorage.DATA_KEY, this.getText());
      localStorage.removeItem(BrowserStorage.VAULT_KEY);
    } catch {
      localStorage.removeItem(BrowserStorage.DATA_KEY);
      return false;
    }
    this.vault = null;
    await DeviceKey.clear().catch(() => {});
    return true;
  }

  /** Neben dem verschlüsselten liegt noch ein unverschlüsselter Stand, etwa aus einer älteren App-Version. */
  get hasPlainLeftovers() {
    return Boolean(this.vault) && BrowserStorage.#plainKeys.length > 0;
  }

  removePlainLeftovers() {
    for (const key of BrowserStorage.#plainKeys) localStorage.removeItem(key);
  }

  /**
   * Entfernt alles, was die App im Browser abgelegt hat. Rückgabe: Erfolg.
   * Nur eigene Schlüssel: Lokal geöffnete Dateien können sich den Speicher teilen.
   */
  async wipe() {
    const getKeys = () => Object.keys(localStorage).filter((key) => key.startsWith(BrowserStorage.KEY_PREFIX));
    try {
      await this.whenSaved();
      for (const key of getKeys()) localStorage.removeItem(key);
      await DeviceKey.clear();
      return getKeys().length === 0;
    } catch {
      return false;
    }
  }
}
