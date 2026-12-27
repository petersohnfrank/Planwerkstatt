/* ===== GroupImport: Lerngruppen aus einer CSV-Datei abgleichen ===== */
class GroupImport {
  /** Vergleicht eine Lerngruppen-CSV mit dem Bestand, ohne etwas zu ändern. */
  static plan(store, text) {
    const { delimiter, columns, optionalColumns } = LISTS.groups.csv;
    const items = new Map();
    const unknownClasses = new Map();
    const unknownTeachers = new Map();
    const knownClasses = new Set(store.data.classes.map((item) => item.name.toLowerCase()));
    let skipped = 0;
    for (const row of CSV_Parser.parseColumns(text, delimiter, columns, optionalColumns)) {
      if (!row.name) { skipped++; continue; }
      const key = row.name.toLowerCase();
      // Steht eine Lerngruppe mehrfach in der Datei, zählen alle ihre Klassen und Lehrkräfte.
      const item = items.get(key) ?? { name: row.name, title: row.title, classNames: [], teachers: [] };
      item.title ||= row.title;
      item.classNames.push(...splitList(row.classes));
      // Die Datei trennt mehrere Kürzel mit Leerzeichen: "MUS BEIS".
      for (const short of row.teachers.split(/[\s,;]+/).filter(Boolean)) {
        if (!item.teachers.includes(short)) item.teachers.push(short);
        if (!store.findTeacher(short)) unknownTeachers.set(short.toLowerCase(), short);
      }
      items.set(key, item);
      for (const name of splitList(row.classes)) {
        const classKey = name.toLowerCase();
        if (!knownClasses.has(classKey) && !unknownClasses.has(classKey)) unknownClasses.set(classKey, name);
      }
    }
    // Sonst würde ein voller Import mit einer falschen Datei alles löschen.
    if (!items.size) throw new Error('Die CSV-Datei enthält keine Lerngruppe mit LUSD-Name.');
    const existing = new Set(store.data.groups.map((group) => group.name.toLowerCase()));
    const updated = [...items.keys()].filter((key) => existing.has(key)).length;
    return {
      items: [...items.values()], added: items.size - updated, updated, skipped,
      removed: store.sorted('groups').filter((group) => !items.has(group.name.toLowerCase()))
        .map((group) => group.name),
      unknownClasses: [...unknownClasses.values()],
      unknownTeachers: [...unknownTeachers.values()]
    };
  }

  /**
   * Voller Import: Der Bestand entspricht danach genau der Datei. Teilimport: löscht nichts.
   * Rückgabe: Funktion zum Rückgängigmachen; sie liefert false nach späteren Änderungen.
   */
  static apply(store, plan, { isFull, addClasses }) {
    const getState = () => JSON.stringify([store.data.groups, store.data.classes]);
    const before = getState();
    if (addClasses) {
      store.data.classes.push(...plan.unknownClasses.map((name) => ({ id: createId(), name })));
    }
    const classIds = new Map(store.data.classes.map((item) => [item.name.toLowerCase(), item.id]));
    const existing = new Map(store.data.groups.map((group) => [group.name.toLowerCase(), group]));
    const imported = plan.items.map(({ name, title, classNames, teachers }) => {
      const group = existing.get(name.toLowerCase())
        ?? { id: createId(), title: '', teachers: '', classIds: [] };
      const ids = [...new Set(classNames.map((item) => classIds.get(item.toLowerCase())).filter(Boolean))];
      group.name = name;
      // Beim Teilimport überschreiben leere Angaben nichts.
      if (isFull || title) group.title = title;
      if (isFull || teachers.length) group.teachers = teachers.join(', ');
      if (isFull || ids.length) group.classIds = ids;
      return group;
    });
    store.data.groups = isFull ? imported
      : [...store.data.groups, ...imported.filter((group) => !store.data.groups.includes(group))];
    store.persist();
    const after = getState();
    return () => {
      if (getState() !== after) return false;
      [store.data.groups, store.data.classes] = JSON.parse(before);
      store.persist();
      return true;
    };
  }
}
