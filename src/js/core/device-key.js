/* ===== DeviceKey: „Auf diesem Gerät merken“ ===== */
/** Legt den nicht auslesbaren Datenschlüssel in IndexedDB ab. Das Passwort wird nie gespeichert. */
class DeviceKey {
  static DATABASE = 'vertretungsplan';
  static STORE = 'keys';

  static #request(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  static async #run(mode, action) {
    const opening = indexedDB.open(DeviceKey.DATABASE, 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore(DeviceKey.STORE);
    const database = await DeviceKey.#request(opening);
    try {
      const transaction = database.transaction(DeviceKey.STORE, mode);
      const done = new Promise((resolve, reject) => {
        transaction.oncomplete = resolve;
        transaction.onabort = () => reject(transaction.error);
      });
      const [result] = await Promise.all([DeviceKey.#request(action(transaction.objectStore(DeviceKey.STORE))), done]);
      return result;
    } finally {
      database.close();
    }
  }

  static async save({ keyId, key }) {
    // Es gilt immer nur ein Schlüssel; ältere sind nach einem neuen Passwort wertlos.
    await DeviceKey.clear();
    await DeviceKey.#run('readwrite', (keys) => keys.put(key, keyId));
  }

  /** Rückgabe: CryptoKey oder null. */
  static async load(keyId) {
    try {
      return await DeviceKey.#run('readonly', (keys) => keys.get(keyId)) ?? null;
    } catch {
      return null;
    }
  }

  static async clear() {
    await DeviceKey.#request(indexedDB.deleteDatabase(DeviceKey.DATABASE));
  }
}
