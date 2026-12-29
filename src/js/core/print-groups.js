/* ===== Gruppierung des Ausdrucks nach Tag, Lehrkraft, Klasse oder Raum ===== */
class PrintGroups {
  static DEFAULT_KIND = 'day';

  /** label: ergänzt „nach …“. filters: Spaltenfilter (ENTRY_FILTERS), deren Werte die Gruppen bilden. */
  static KINDS = {
    day: { label: 'Tagen', hint: 'Ein Abschnitt je Tag, wie für den Aushang.' },
    teacher: {
      label: 'Lehrkräften', filters: ['teacher', 'substitute'], missing: 'Ohne Lehrkraft',
      hint: 'Je Lehrkraft alle Einträge, in denen sie fehlt oder vertritt.'
    },
    class: {
      label: 'Klassen', filters: ['class'], missing: 'Ohne Klasse',
      hint: 'Ohne Klasse im Eintrag zählen die Klassen der Lerngruppe aus den Stammdaten.'
    },
    room: {
      label: 'Räumen', filters: ['room'], missing: 'Ohne Raum',
      hint: 'Je Raum alle Einträge, auch wenn der Unterricht dort wegfällt.'
    }
  };

  /**
   * Teilt sortierte Einträge auf: [{ title, entries }]. Mit mehreren Werten steht ein Eintrag in jeder Gruppe.
   * columnFilters: aktive Spaltenfilter. Sie begrenzen auch die Gruppen, sonst erschienen
   * neben der gewählten Klasse unvollständige Abschnitte anderer Klassen.
   * getGroupClasses: liefert zum Namen einer Lerngruppe die Namen ihrer Klassen.
   */
  static split(entries, kind, columnFilters = {}, getGroupClasses = () => []) {
    if (kind === 'day') return PrintGroups.#splitByDay(entries);
    const { filters, missing } = PrintGroups.KINDS[kind];
    const wanted = filters.map((name) => columnFilters[name]?.toLowerCase()).filter(Boolean);
    const groups = new Map();
    const ungrouped = [];
    for (const entry of entries) {
      let names = filters.flatMap((name) => ENTRY_FILTERS[name].values(entry));
      if (kind === 'class' && !names.length) {
        names = splitList(entry.group).flatMap((name) => {
          const classes = getGroupClasses(name);
          return classes.length ? classes : [`Lerngruppe ${name}`];
        });
      }
      if (!names.length) ungrouped.push(entry);
      // Groß- und Kleinschreibung trennt nicht: „Mus“ und „MUS“ sind dieselbe Lehrkraft.
      for (const [key, title] of new Map(names.map((name) => [name.toLowerCase(), name]))) {
        if (wanted.length && !wanted.includes(key)) continue;
        if (!groups.has(key)) groups.set(key, { title, entries: [] });
        groups.get(key).entries.push(entry);
      }
    }
    const sorted = [...groups.values()].sort((a, b) => compareText(a.title, b.title));
    return ungrouped.length ? [...sorted, { title: missing, entries: ungrouped }] : sorted;
  }

  static #splitByDay(entries) {
    const days = new Map();
    for (const entry of entries) {
      const title = parseDate(entry.date).toLocaleDateString('de-DE',
        { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      if (!days.has(title)) days.set(title, { title, entries: [] });
      days.get(title).entries.push(entry);
    }
    return [...days.values()];
  }
}
