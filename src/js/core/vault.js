/* ===== Vault: Verschlüsselung, unabhängig vom Speicherort ===== */
/**
 * Ein zufälliger Datenschlüssel verschlüsselt die Daten (AES-256-GCM). Er selbst liegt je Zugang
 * (Passwort, Wiederherstellungscode) einmal verschlüsselt bei den Daten.
 * seal() und open() arbeiten mit beliebigen Texten: heute der ganze Datenbestand,
 * in einer Datenbank oder einem verteilten System später je Datensatz.
 */
class Vault {
  /** Version des verschlüsselten Formats, unabhängig von Migrations.VERSION. */
  static VERSION = 1;
  static ITERATIONS = 600000;
  // Schützt vor manipulierten Dateien, die den Browser endlos rechnen lassen.
  static MAX_ITERATIONS = 10000000;
  static MIN_PASSWORD_LENGTH = 10;
  static DOCUMENT = 'document';
  // Ohne I, L, O und U, damit sich der Code sicher abschreiben lässt.
  static CODE_CHARS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  static CODE_GROUPS = 5;
  static DAMAGED = 'Die verschlüsselten Daten sind beschädigt.';

  /** key: nicht auslesbarer CryptoKey; access: verschlüsselte Fassungen davon je Zugang. */
  constructor(keyId, key, access) {
    this.keyId = keyId;
    this.key = key;
    this.access = access;
  }

  static get isSupported() {
    return Boolean(globalThis.crypto?.subtle);
  }

  /** Neuer Datenschlüssel mit Passwort. Rückgabe: { vault, recoveryCode }; der Code wird nirgends gespeichert. */
  static async create(password) {
    const keyId = Vault.toBase64(crypto.getRandomValues(new Uint8Array(12)));
    const raw = crypto.getRandomValues(new Uint8Array(32));
    const recoveryCode = Vault.createRecoveryCode();
    const access = [
      await Vault.wrapKey(raw, keyId, 'password', password),
      await Vault.wrapKey(raw, keyId, 'recovery', recoveryCode)
    ];
    const vault = new Vault(keyId, await Vault.importKey(raw), access);
    raw.fill(0);
    return { vault, recoveryCode };
  }

  /** Öffnet mit Passwort oder Wiederherstellungscode. Rückgabe: { vault, type } oder null, wenn nichts passt. */
  static async unlock({ keyId, access }, secret) {
    for (const item of access) {
      const key = await Vault.deriveKey(item, secret);
      let raw;
      try {
        raw = await Vault.decrypt(key, item.wrapped, Vault.context(keyId, `key:${item.type}`));
      } catch {
        continue;
      }
      const vault = new Vault(keyId, await Vault.importKey(raw), access);
      raw.fill(0);
      return { vault, type: item.type };
    }
    return null;
  }

  /** context bindet den Inhalt an seinen Platz, etwa "entries:<id>"; vertauschte Datensätze fallen so auf. */
  async seal(text, context) {
    return Vault.encrypt(this.key, new TextEncoder().encode(text), Vault.context(this.keyId, context));
  }

  async open(sealed, context) {
    try {
      return new TextDecoder().decode(await Vault.decrypt(this.key, sealed, Vault.context(this.keyId, context)));
    } catch {
      throw new Error(Vault.DAMAGED);
    }
  }

  /* ----- Ganzer Datenbestand als eine JSON-Datei ----- */

  async sealDocument(text) {
    return JSON.stringify({
      app: 'vertretungsplan', encryption: Vault.VERSION, appVersion: APP_VERSION,
      keyId: this.keyId, access: this.access, payload: await this.seal(text, Vault.DOCUMENT)
    }, null, 2);
  }

  openDocument(envelope) {
    return this.open(envelope.payload, Vault.DOCUMENT);
  }

  /** Rückgabe: verschlüsselter Datenbestand oder null bei unverschlüsseltem Inhalt; wirft bei unlesbarem. */
  static parseDocument(text) {
    let raw;
    try {
      raw = JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch {
      return null;
    }
    if (raw?.app !== 'vertretungsplan' || raw.encryption === undefined) return null;
    if (raw.encryption > Vault.VERSION) throw new NewerVersionError(raw.appVersion);
    const isSealed = (item) => item?.alg === 'A256GCM' && typeof item.iv === 'string' && typeof item.data === 'string';
    const isAccess = (item) => typeof item?.type === 'string' && item.kdf === 'PBKDF2-SHA256'
      && Number.isInteger(item.iterations) && item.iterations > 0 && item.iterations <= Vault.MAX_ITERATIONS
      && typeof item.salt === 'string' && isSealed(item.wrapped);
    if (raw.encryption !== Vault.VERSION || typeof raw.keyId !== 'string' || !isSealed(raw.payload)
      || !Array.isArray(raw.access) || !raw.access.length || raw.access.length > 20 || !raw.access.every(isAccess)) {
      throw new Error(Vault.DAMAGED);
    }
    return raw;
  }

  /* ----- Schlüssel ----- */

  static createRecoveryCode() {
    const bytes = crypto.getRandomValues(new Uint8Array(Vault.CODE_GROUPS * 5));
    const code = Array.from(bytes, (byte) => Vault.CODE_CHARS[byte % 32]).join('');
    return code.match(/.{5}/g).join('-');
  }

  /** Gleicht Schreibweisen an: beim Code zählen Trennzeichen, Kleinschreibung und O/0 nicht. */
  static normalizeSecret(type, secret) {
    if (type !== 'recovery') return secret.normalize('NFKC');
    return secret.toUpperCase().replace(/[^0-9A-Z]/g, '').replaceAll('O', '0').replace(/[IL]/g, '1');
  }

  static async wrapKey(raw, keyId, type, secret) {
    const item = {
      type, kdf: 'PBKDF2-SHA256', iterations: Vault.ITERATIONS,
      salt: Vault.toBase64(crypto.getRandomValues(new Uint8Array(16)))
    };
    const key = await Vault.deriveKey(item, secret);
    return { ...item, wrapped: await Vault.encrypt(key, raw, Vault.context(keyId, `key:${type}`)) };
  }

  static async deriveKey({ type, iterations, salt }, secret) {
    const bytes = new TextEncoder().encode(Vault.normalizeSecret(type, secret));
    const base = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: Vault.fromBase64(salt), iterations },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  static importKey(raw) {
    return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }

  /* ----- Bausteine ----- */

  static context(keyId, context) {
    // Die 1 bleibt auch bei neuen Formatversionen, sonst ließen sich ältere Daten nicht mehr entschlüsseln.
    return new TextEncoder().encode(JSON.stringify(['vertretungsplan', 1, keyId, context]));
  }

  static async encrypt(key, bytes, additionalData) {
    // Jede Verschlüsselung braucht einen neuen Startwert, sonst wäre AES-GCM unsicher.
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData }, key, bytes);
    return { alg: 'A256GCM', iv: Vault.toBase64(iv), data: Vault.toBase64(new Uint8Array(data)) };
  }

  static async decrypt(key, { iv, data }, additionalData) {
    return new Uint8Array(await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: Vault.fromBase64(iv), additionalData }, key, Vault.fromBase64(data)));
  }

  static toBase64(bytes) {
    const parts = [];
    // Stückweise, weil Browser die Zahl der Argumente begrenzen.
    for (let i = 0; i < bytes.length; i += 0x8000) parts.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)));
    return btoa(parts.join(''));
  }

  static fromBase64(text) {
    return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  }
}
