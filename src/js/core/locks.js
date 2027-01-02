/* ===== Sperrzeiten: wann eine Lehrkraft, eine Klasse oder ein Raum nicht verfügbar ist ===== */
/** Gearbeitet wird mit einer Kopie der Sperrzeiten, erst save() übernimmt sie in den Plan. */
class Locks {
  static #getKey({ type, targetId, day, periodId }) {
    return [type, targetId, day, periodId].join('|');
  }

  /** Vergleichbarer Stand, unabhängig von der Reihenfolge. */
  static serialize(locks) {
    return JSON.stringify(locks.map(Locks.#getKey).sort());
  }

  static filter(locks, { type, id }) {
    return locks.filter((lock) => lock.type === type && lock.targetId === id);
  }

  static has(locks, lock) {
    const key = Locks.#getKey(lock);
    return locks.some((item) => Locks.#getKey(item) === key);
  }

  /** Sperrt die Zeiten oder gibt sie frei. Rückgabe: neue Liste. */
  static set(locks, cells, isLocked) {
    const keys = new Set(cells.map(Locks.#getKey));
    const others = locks.filter((lock) => !keys.has(Locks.#getKey(lock)));
    return isLocked ? [...others, ...cells] : others;
  }

  /** Übernimmt nur, was sich gegenüber original geändert hat: Ein anderer Tab kann inzwischen gespeichert haben. */
  static save(timetable, locks, original) {
    const removed = original.filter((lock) => !Locks.has(locks, lock));
    const added = locks.filter((lock) => !Locks.has(original, lock) && !Locks.has(timetable.locks, lock));
    timetable.locks = [...Locks.set(timetable.locks, removed, false), ...added.map((lock) => ({ id: createId(), ...lock }))];
  }
}
