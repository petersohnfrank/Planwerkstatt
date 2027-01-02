/* ===== GroupImport: Lerngruppen aus einer Excel- oder CSV-Datei abgleichen ===== */
class GroupImport {
  /**
   * Bekannte Spaltenaufbauten. columns müssen vorhanden sein, optionalColumns nicht.
   * splitTeachers: trennt mehrere Kürzel in einer Zelle.
   * createsMissing: Fehlende Fächer und Lehrkräfte werden angelegt, weil die Datei auch ihre Namen enthält.
   */
  static LAYOUTS = [
    {
      columns: { name: 'LUSD-Name', classes: 'Klasse(n)', teachers: 'Lehrkraft' },
      optionalColumns: { title: ['Name'] },
      splitTeachers: /[\s,;]+/, createsMissing: false
    },
    {
      // Eine Zeile je Kurs, Klasse der Lernenden und Lehrkraft.
      columns: { name: 'Kurs_Bezeichnung', subject: 'Fach_Kuerzel', teachers: 'Fachlehrer_Kuerzel', classes: 'Schueler_Klasse' },
      optionalColumns: {
        subjectName: ['Fach_Bezeichnung'], teacherName: ['Fachlehrer_Name'], title: ['Kurs_Thema'],
        courseClasses: ['Kurs_Klasse'], year: ['Schuljahr']
      },
      splitTeachers: /[,;]+/, createsMissing: true
    }
  ];

  /** Liest die Datei und wählt Tabellenblatt, Trennzeichen und Spaltenaufbau passend zur Kopfzeile. */
  static async readTables(buffer, readText) {
    if (XLSX_Reader.isOldExcel(buffer)) {
      throw new Error('Das alte Excel-Format .xls und Dateien mit Kennwort lassen sich nicht lesen. Bitte in Excel als .xlsx ohne Kennwort speichern.');
    }
    if (XLSX_Reader.isZip(buffer)) return (await XLSX_Reader.read(buffer)).map(({ rows }) => rows);
    const text = await readText();
    const errors = [];
    const tables = [',', ';', '\t'].flatMap((delimiter) => {
      try {
        return [CSV_Parser.parse(text, delimiter)];
      } catch (error) {
        errors.push(error);
        return [];
      }
    });
    // Nur mit falschem Trennzeichen kann ein Anführungszeichen offen erscheinen.
    if (!tables.length) throw errors[0];
    return tables;
  }

  /** Rückgabe: { layout, rows } mit benannten Feldern je Zeile. */
  static #matchLayout(tables) {
    let best = null;
    for (const table of tables) {
      // Über der Kopfzeile kann noch eine Überschrift stehen.
      for (const [index, header] of table.slice(0, 20).entries()) {
        const names = new Set(header.map((name) => name.toLowerCase()));
        for (const layout of GroupImport.LAYOUTS) {
          const columns = Object.values(layout.columns);
          const missing = columns.filter((name) => !names.has(name.toLowerCase()));
          if (missing.length === columns.length) continue;
          if (!best || missing.length < best.missing.length) best = { layout, missing, table: table.slice(index) };
        }
      }
    }
    if (!best) {
      const names = GroupImport.LAYOUTS.map(({ columns }) => Object.values(columns).join(', '));
      throw new Error(`In der Datei fehlen diese Spalten: ${names.join(' oder ')}.`);
    }
    const { layout, table } = best;
    return { layout, rows: CSV_Parser.mapColumns(table, layout.columns, layout.optionalColumns) };
  }

  /** "Nachname, Vorname" wird getrennt. Ohne Komma ist die Reihenfolge unklar, dann zählt alles als Nachname. */
  static #parseTeacherName(text) {
    const [lastName, ...firstNames] = text.split(',').map((part) => part.trim());
    return { lastName, firstName: firstNames.join(' ').trim() };
  }

  /** Vergleicht die Tabellen aus readTables() mit dem Bestand, ohne etwas zu ändern. */
  static plan(store, tables) {
    const { layout, rows } = GroupImport.#matchLayout(tables);
    const items = new Map();
    const newSubjects = new Map();
    const unknownClasses = new Map();
    const unknownTeachers = new Map();
    const years = new Set();
    const mixedSubjects = new Set();
    const knownClasses = new Set(store.data.classes.map((item) => item.name.toLowerCase()));
    const knownSubjects = new Set(store.data.subjects.map((item) => item.short.toLowerCase()));
    let skipped = 0;
    for (const row of rows) {
      if (!row.name) { skipped++; continue; }
      const key = row.name.toLowerCase();
      // Steht eine Lerngruppe mehrfach in der Datei, zählen alle ihre Klassen und Lehrkräfte.
      const item = items.get(key) ?? { name: row.name, title: '', subject: '', classNames: [], teachers: [] };
      items.set(key, item);
      item.title ||= row.title;
      if (row.year) years.add(row.year);

      const subject = row.subject ?? '';
      if (item.subject && subject && item.subject.toLowerCase() !== subject.toLowerCase()) mixedSubjects.add(item.name);
      item.subject ||= subject;
      const subjectKey = subject.toLowerCase();
      if (subject && !knownSubjects.has(subjectKey)) {
        const known = newSubjects.get(subjectKey) ?? { short: subject, name: '' };
        known.name ||= row.subjectName;
        newSubjects.set(subjectKey, known);
      }

      const shorts = row.teachers.split(layout.splitTeachers).map((short) => short.trim()).filter(Boolean);
      for (const short of shorts) {
        if (!item.teachers.some((other) => other.toLowerCase() === short.toLowerCase())) item.teachers.push(short);
        if (store.findTeacher(short)) continue;
        const known = unknownTeachers.get(short.toLowerCase()) ?? { short, lastName: '', firstName: '' };
        // Ein Name neben mehreren Kürzeln lässt sich nicht zuordnen.
        if (!known.lastName && row.teacherName && shorts.length === 1) {
          Object.assign(known, GroupImport.#parseTeacherName(row.teacherName));
        }
        unknownTeachers.set(short.toLowerCase(), known);
      }

      for (const name of splitList(row.classes || row.courseClasses || '')) {
        item.classNames.push(name);
        const classKey = name.toLowerCase();
        if (!knownClasses.has(classKey) && !unknownClasses.has(classKey)) unknownClasses.set(classKey, name);
      }
    }
    // Sonst würde ein voller Import mit einer falschen Datei alles löschen.
    if (!items.size) throw new Error(`Die Datei enthält keine Lerngruppe mit ${layout.columns.name}.`);
    const existing = new Set(store.data.groups.map((group) => group.name.toLowerCase()));
    const updated = [...items.keys()].filter((key) => existing.has(key)).length;
    const teachers = [...unknownTeachers.values()];
    const removed = store.sorted('groups').filter((group) => !items.has(group.name.toLowerCase()));
    return {
      items: [...items.values()], added: items.size - updated, updated, skipped,
      keyColumn: layout.columns.name,
      hasSubjects: Boolean(layout.columns.subject),
      removed: removed.map((group) => group.name),
      removedIds: removed.map((group) => group.id),
      unknownClasses: [...unknownClasses.values()],
      newSubjects: [...newSubjects.values()],
      newTeachers: layout.createsMissing ? teachers : [],
      unknownTeachers: layout.createsMissing ? [] : teachers.map(({ short }) => short),
      years: [...years], mixedSubjects: [...mixedSubjects]
    };
  }

  /**
   * Voller Import: Die Lerngruppen entsprechen danach genau der Datei. Teilimport: löscht nichts.
   * Fächer, Lehrkräfte und Klassen werden nur ergänzt, vorhandene bleiben unverändert.
   * Rückgabe: Funktion zum Rückgängigmachen; sie liefert false nach späteren Änderungen.
   */
  static apply(store, plan, { isFull, addClasses }) {
    const names = ['groups', 'classes', 'subjects', 'teachers'];
    const getState = () => JSON.stringify(names.map((name) => store.data[name]));
    const before = getState();
    if (addClasses) {
      store.data.classes.push(...plan.unknownClasses.map((name) => ({ id: createId(), name })));
    }
    store.data.subjects.push(...plan.newSubjects.map((item) => ({ id: createId(), ...item })));
    store.data.teachers.push(...plan.newTeachers.map((item) => ({ id: createId(), email: '', ...item })));
    const classIds = new Map(store.data.classes.map((item) => [item.name.toLowerCase(), item.id]));
    const existing = new Map(store.data.groups.map((group) => [group.name.toLowerCase(), group]));
    const imported = plan.items.map(({ name, title, subject, classNames, teachers }) => {
      const group = existing.get(name.toLowerCase())
        ?? { id: createId(), title: '', subject: '', teachers: '', classIds: [] };
      const ids = [...new Set(classNames.map((item) => classIds.get(item.toLowerCase())).filter(Boolean))];
      group.name = name;
      // Beim Teilimport überschreiben leere Angaben nichts.
      if (isFull || title) group.title = title;
      // Eine Datei ohne Fächer lässt das Fach vorhandener Lerngruppen stehen.
      if (subject || (isFull && plan.hasSubjects)) group.subject = subject;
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
      const lists = JSON.parse(before);
      names.forEach((name, index) => { store.data[name] = lists[index]; });
      store.persist();
      return true;
    };
  }
}
