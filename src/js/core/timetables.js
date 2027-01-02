/* ===== Stundenpläne: Datenmodell, Gültigkeit, Kopie und Verwendung von Stammdaten ===== */
/**
 * Ein Plan: { id, name, validFrom, isDraft, blocks, courses, lessons, supervisions, locks }.
 * Alle Verweise laufen über die id. Fehlt das Ziel, bleibt der Verweis stehen, damit nichts stillschweigend verschwindet.
 */
class Timetables {
  /**
   * Felder der Datensätze eines Plans, der Wert nennt die Art der Angabe:
   *   id, ids   Verweis auf einen oder mehrere Datensätze
   *   count     ganze Zahl ab 1; counts: mehrere davon
   *   day       Wochentag, 1 = Montag bis 7 = Sonntag, 0 ohne gültige Angabe
   *   flag      wahr oder falsch
   *   factor    Text mit drei Nachkommastellen ab "0.000", leer ohne Angabe
   */
  static RECORDS = {
    // UVs desselben Blocks finden immer zur gleichen Zeit statt.
    blocks: { label: ['Block', 'Blöcke'], fields: { name: 'text' } },
    // Unterrichtsveranstaltungen (UV): wer, was und wo, ohne Zeitpunkt.
    courses: {
      label: ['Unterrichtsveranstaltung', 'Unterrichtsveranstaltungen'],
      fields: {
        classIds: 'ids', teacherIds: 'ids', roomIds: 'ids', subjectId: 'id', groupId: 'id', cycleId: 'id', blockId: 'id',
        note: 'text', classFactor: 'factor', teacherFactor: 'factor', duration: 'count', distribution: 'counts',
        // Durch Ablegen entstanden: Dauer und Verteilung wachsen beim Verlängern mit, bis sie von Hand geändert werden.
        isAuto: 'flag'
      }
    },
    // Zeitpunkt einer UV. Bei einem Block steht er nur einmal, mit blockId statt courseId.
    // periodIds nennt jede belegte Zeit einzeln. So bleibt der Unterricht stehen, wenn sich die Stundentafel ändert,
    // und eine Pause dazwischen ist nicht belegt.
    lessons: {
      label: ['Unterrichtsstunde', 'Unterrichtsstunden'],
      fields: { courseId: 'id', blockId: 'id', day: 'day', periodIds: 'ids' }
    },
    supervisions: {
      label: ['Aufsicht', 'Aufsichten'],
      fields: { areaId: 'id', teacherIds: 'ids', cycleId: 'id', day: 'day', periodId: 'id' }
    },
    // Sperrzeit einer Lehrkraft, einer Klasse oder eines Raums (type wie bei den Ausnahmen).
    locks: { label: ['Sperrzeit', 'Sperrzeiten'], fields: { type: 'text', targetId: 'id', day: 'day', periodId: 'id' } }
  };

  static KEYS = ['name', 'validFrom', 'isDraft', ...Object.keys(Timetables.RECORDS)];

  static create({ name, validFrom, isDraft }) {
    return {
      id: createId(), name, validFrom, isDraft,
      ...Object.fromEntries(Object.keys(Timetables.RECORDS).map((kind) => [kind, []]))
    };
  }

  /* ----- Einlesen ----- */

  static normalizeList(list) {
    return Timetables.#normalizeRecords(list, (source) => {
      const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
      const validFrom = normalizeDate(Timetables.#toText(source.validFrom));
      const timetable = {
        ...Migrations.getUnknown(source, Timetables.KEYS),
        name: Timetables.#toText(source.name),
        validFrom: parseDate(validFrom) ? validFrom : '',
        isDraft: source.isDraft === true
      };
      for (const [kind, { fields }] of Object.entries(Timetables.RECORDS)) {
        const records = Array.isArray(source[kind]) ? source[kind].filter(isObject) : [];
        timetable[kind] = Timetables.#normalizeRecords(records, (record) => ({
          ...Migrations.getUnknown(record, Object.keys(fields)),
          ...Object.fromEntries(Object.entries(fields).map(([key, type]) => [key, Timetables.#normalizeValue(type, record[key])]))
        }));
      }
      return timetable;
    });
  }

  /** Jeder Datensatz erhält eine eindeutige Kennung. */
  static #normalizeRecords(list, normalize) {
    const usedIds = new Set();
    return list.map((source) => {
      let id = Timetables.#toText(source.id);
      if (!id || usedIds.has(id)) id = createId();
      usedIds.add(id);
      return { ...normalize(source), id };
    });
  }

  static #toText(value) {
    return ['string', 'number'].includes(typeof value) ? String(value).trim() : '';
  }

  static #normalizeValue(type, value) {
    const list = Array.isArray(value) ? value : [];
    const isCount = (number) => Number.isInteger(number) && number > 0;
    if (type === 'ids') return [...new Set(list.map(Timetables.#toText).filter(Boolean))];
    if (type === 'flag') return value === true;
    if (type === 'count') return isCount(value) ? value : 1;
    if (type === 'counts') return list.filter(isCount);
    if (type === 'day') return isCount(value) && value <= 7 ? value : 0;
    const text = Timetables.#toText(value);
    return type === 'factor' ? Timetables.normalizeFactor(text) : text;
  }

  /** Wie Cycles.normalizeFactor(), aber auch 0, z. B. damit Religion und Ethik nicht doppelt zählen. */
  static normalizeFactor(value) {
    const text = value.trim().replace(',', '.');
    return /^(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text).toFixed(3) : '';
  }

  /* ----- Gültigkeit ----- */

  /** Der heute gültige Plan. Entwürfe zählen nicht; bei gleichem Datum gilt der zuletzt angelegte. */
  static getCurrent(timetables, today) {
    return timetables.filter(({ isDraft, validFrom }) => !isDraft && validFrom && validFrom <= today)
      .reduce((best, item) => (best && best.validFrom > item.validFrom ? best : item), null);
  }

  static describeStatus(timetable, timetables, today) {
    if (timetable.isDraft) return 'Entwurf';
    if (!timetable.validFrom) return 'Ohne Datum';
    if (timetable.validFrom > today) return 'Gilt später';
    return Timetables.getCurrent(timetables, today) === timetable ? 'Gilt jetzt' : 'Abgelöst';
  }

  /** Andere Pläne, die ab demselben Tag gelten. Entwürfe stören nicht. */
  static findSameStart({ id, validFrom, isDraft }, timetables) {
    return isDraft || !validFrom ? []
      : timetables.filter((item) => item.id !== id && !item.isDraft && item.validFrom === validFrom);
  }

  static compare(a, b) {
    return compareText(a.validFrom || '9999', b.validFrom || '9999') || compareText(a.name, b.name);
  }

  /* ----- Kopie ----- */

  /** Kopiert einen Plan samt Inhalt. Alle Datensätze erhalten neue Kennungen, Verweise untereinander folgen. */
  static copy(timetable, values) {
    const copy = { ...structuredClone(timetable), ...values, id: createId() };
    const newIds = new Map();
    for (const kind of Object.keys(Timetables.RECORDS)) {
      for (const record of copy[kind]) {
        const id = createId();
        newIds.set(record.id, id);
        record.id = id;
      }
    }
    for (const lesson of copy.lessons) lesson.courseId = newIds.get(lesson.courseId) ?? lesson.courseId;
    for (const record of [...copy.lessons, ...copy.courses]) record.blockId = newIds.get(record.blockId) ?? record.blockId;
    return copy;
  }

  /* ----- Rückgängig ----- */

  /** Vergleichbarer Stand eines Datensatzes, unabhängig von der Reihenfolge der Felder. */
  static #serialize(record) {
    return record && JSON.stringify(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1)));
  }

  /** Kopie aller Datensätze als Ausgangsstand für getChanges(). */
  static getSnapshot(timetable) {
    return structuredClone(Object.fromEntries(Object.keys(Timetables.RECORDS).map((kind) => [kind, timetable[kind]])));
  }

  /** Was sich seit dem Ausgangsstand je Datensatz geändert hat. */
  static getChanges(snapshot, timetable) {
    return Object.keys(Timetables.RECORDS).flatMap((kind) => {
      const find = (list, id) => list.find((record) => record.id === id);
      const ids = new Set([...snapshot[kind], ...timetable[kind]].map(({ id }) => id));
      return [...ids].map((id) => ({
        kind, id, before: find(snapshot[kind], id), after: structuredClone(find(timetable[kind], id)),
        index: snapshot[kind].findIndex((record) => record.id === id),
        nextIndex: timetable[kind].findIndex((record) => record.id === id)
      })).filter(({ before, after }) => Timetables.#serialize(before) !== Timetables.#serialize(after));
    });
  }

  /** Umgekehrte Änderungen, um Zurückgenommenes zu wiederholen. */
  static invert(changes) {
    return changes.map(({ before, after, index, nextIndex, ...rest }) =>
      ({ ...rest, before: after, after: before, index: nextIndex, nextIndex: index }));
  }

  /** Wie viele Stunden und UVs auf einen Block oder eine UV verweisen, die es im Plan nicht gibt. */
  static #countBroken({ blocks, courses, lessons }) {
    const ids = new Set([...blocks, ...courses].map(({ id }) => id));
    return [...courses, ...lessons].filter(({ blockId, courseId = '' }) =>
      (blockId && !ids.has(blockId)) || (courseId && !ids.has(courseId))).length;
  }

  /** Nimmt Änderungen zurück. Rückgabe false: Spätere Änderungen stehen im Weg, nichts ist geändert. */
  static revert(timetable, changes) {
    const find = (kind, id) => timetable[kind].find((record) => record.id === id);
    const isOutdated = changes.some(({ kind, id, before, after }) => Timetables.#serialize(find(kind, id)) !== Timetables.#serialize(after)
      // Ein Block mit diesem Namen kann inzwischen neu angelegt sein.
      || (kind === 'blocks' && before && timetable.blocks.some((block) =>
        block.id !== id && block.name.toLowerCase() === before.name.toLowerCase())));
    if (isOutdated) return false;
    const added = new Set(changes.filter(({ before }) => !before).map(({ id }) => id));
    const next = Object.fromEntries(Object.keys(Timetables.RECORDS).map((kind) =>
      [kind, timetable[kind].filter(({ id }) => !added.has(id))]));
    for (const { kind, id, before, index } of changes.filter((change) => change.before)) {
      const current = next[kind].findIndex((record) => record.id === id);
      next[kind].splice(current < 0 ? index : current, current < 0 ? 0 : 1, structuredClone(before));
    }
    // Zum Beispiel, wenn der Block einer gelöschten UV inzwischen aufgelöst ist.
    if (Timetables.#countBroken(next) > Timetables.#countBroken(timetable)) return false;
    Object.assign(timetable, next);
    return true;
  }

  /* ----- Verwendung ----- */

  /** Beschreibt, wie viele Datensätze aller Pläne die Bedingung erfüllen, z. B. "2 Aufsichten"; sonst ''. */
  static #describeMatches(timetables, test) {
    return Object.entries(Timetables.RECORDS).map(([kind, { label, fields }]) => {
      const count = timetables.flatMap((timetable) => timetable[kind]).filter((record) => test(record, fields)).length;
      return count ? `${count} ${label[count === 1 ? 0 : 1]}` : '';
    }).filter(Boolean).join(', ');
  }

  /** ids: Kennungen von Stammdaten. */
  static describeUses(timetables, ids) {
    const wanted = new Set(ids);
    return Timetables.#describeMatches(timetables, (record, fields) => Object.entries(fields).some(([key, type]) =>
      (type === 'id' && wanted.has(record[key])) || (type === 'ids' && record[key].some((id) => wanted.has(id)))));
  }

  static describeDayUses(timetables, day) {
    return Timetables.#describeMatches(timetables, (record, fields) => Boolean(fields.day) && record.day === day);
  }
}
