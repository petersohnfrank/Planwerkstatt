/* ===== Unterrichtsveranstaltungen (UV): Felder, Prüfung, Blöcke, Zusammenfassen und Stundensummen ===== */
class Courses {
  /** Felder mit Stammdaten. missing: Text für Verweise, deren Ziel gelöscht ist. */
  static LINKS = {
    subjectId: { label: 'Fach', list: 'subjects', missing: 'fehlendes Fach' },
    classIds: { label: 'Klassen', list: 'classes', isMulti: true, missing: 'fehlende Klasse' },
    teacherIds: { label: 'Lehrkräfte', list: 'teachers', isMulti: true, missing: 'fehlende Lehrkraft' },
    roomIds: { label: 'Räume', list: 'rooms', isMulti: true, missing: 'fehlender Raum' },
    groupId: { label: 'Lerngruppe', list: 'groups', missing: 'fehlende Lerngruppe' }
  };

  /** Art der Ressource wie bei Ausnahmen und Sperrzeiten; factor: Feld für die Stundensumme. */
  static RESOURCES = {
    class: { title: 'Klassen', list: 'classes', key: 'classIds', factor: 'classFactor' },
    teacher: { title: 'Lehrkräfte', list: 'teachers', key: 'teacherIds', factor: 'teacherFactor' },
    room: { title: 'Räume', list: 'rooms', key: 'roomIds', factor: null }
  };

  static MAX_HOURS = 99;

  /* ----- Felder ----- */

  static getCycleFactor(cycleId, cycles) {
    return cycles.find(({ id }) => id === cycleId)?.factor || Cycles.DEFAULT_FACTOR;
  }

  static create(values, cycles) {
    const factor = Courses.getCycleFactor(values.cycleId, cycles);
    return {
      id: createId(), classIds: [], teacherIds: [], roomIds: [], subjectId: '', groupId: '', cycleId: '', blockId: '',
      note: '', classFactor: factor, teacherFactor: factor, duration: 1, distribution: [], isAuto: false, ...values
    };
  }

  /** Liest eine Eingabe; null, wenn sie ungültig ist. Ein leerer Faktor steht für den der Periode. */
  static parse(key, input) {
    const text = input.trim();
    const toHours = (value) => (/^\d{1,2}$/.test(value) && Number(value) > 0 ? Number(value) : null);
    if (key === 'duration') return toHours(text);
    if (key === 'distribution') {
      const parts = text.split(/[-–,+\s]+/).filter(Boolean).map(toHours);
      return parts.includes(null) ? null : parts;
    }
    if (key === 'classFactor' || key === 'teacherFactor') {
      const factor = Timetables.normalizeFactor(text);
      return text && (!factor || Number(factor) >= 10) ? null : factor;
    }
    return text;
  }

  static format(course, key) {
    if (key === 'distribution') return course.distribution.join('-');
    if (key === 'classFactor' || key === 'teacherFactor') return Cycles.formatFactor(course[key]);
    return String(course[key]);
  }

  /**
   * Liest die Texte des Formulars und ersetzt Ungültiges, damit sich immer speichern lässt.
   * Rückgabe: { values, issues: [{ key, text }] }
   */
  static read(texts, cycles) {
    const values = { ...texts };
    const issues = [];
    values.distribution = Courses.parse('distribution', texts.distribution);
    if (!values.distribution) {
      values.distribution = [];
      issues.push({ key: 'distribution', text: 'Die Verteilung bitte wie 2-2-2 eingeben. Sonst gelten Einzelstunden.' });
    }
    values.duration = Courses.parse('duration', texts.duration);
    if (!values.duration) {
      values.duration = Courses.#sum(values.distribution) || 1;
      issues.push({ key: 'duration', text: 'Die Dauer fehlt oder ist ungültig. Gespeichert wird die Summe der Verteilung, sonst 1.' });
    }
    for (const key of ['teacherFactor', 'classFactor']) {
      values[key] = Courses.parse(key, texts[key]);
      if (values[key]) continue;
      values[key] = Courses.getCycleFactor(texts.cycleId, cycles);
      issues.push({ key, text: 'Ein Faktor fehlt oder ist ungültig. Gespeichert wird der Faktor der Periode.' });
    }
    return { values, issues };
  }

  static #sum(numbers) {
    return numbers.reduce((sum, number) => sum + number, 0);
  }

  /** Länge der einzelnen Stunden; ohne Verteilung sind es Einzelstunden. */
  static getParts({ duration, distribution }) {
    return distribution.length ? [...distribution] : Array(Math.min(duration, Courses.MAX_HOURS)).fill(1);
  }

  /* ----- Prüfung ----- */

  /** Haben beide mindestens eine gemeinsame Kalenderwoche? Ohne Periode findet Unterricht jede Woche statt. */
  static meet(first, second, cycles) {
    const [a, b] = [first, second].map(({ cycleId }) => cycles.find(({ id }) => id === cycleId)?.weeks);
    return !a || !b || a.some((week) => b.includes(week));
  }

  /** Nur Warnungen: [{ key, text }]. Die UV kann noch ungespeichert sein. */
  static check(course, timetable, store) {
    const issues = [];
    const add = (key, text) => issues.push({ key, text });
    if (!course.subjectId) add('subjectId', 'Das Fach fehlt.');
    if (!course.classIds.length) add('classIds', 'Die Klasse fehlt.');
    if (!course.teacherIds.length) add('teacherIds', 'Die Lehrkraft fehlt.');
    if (course.distribution.length && Courses.#sum(course.distribution) !== course.duration) {
      add('distribution', 'Die Verteilung ergibt nicht die Dauer.');
    }
    const others = course.blockId
      ? timetable.courses.filter(({ id, blockId }) => id !== course.id && blockId === course.blockId) : [];
    const getShape = (item) => `${item.duration}|${[...item.distribution].sort((a, b) => a - b)}`;
    if (others.some((item) => getShape(item) !== getShape(course))) {
      add('block', 'Die UVs dieses Blocks haben verschiedene Dauer oder Verteilung.');
    }
    const meeting = others.filter((item) => Courses.meet(item, course, store.data.cycles));
    for (const key of ['teacherIds', 'roomIds']) {
      const { list, missing } = Courses.LINKS[key];
      for (const id of course[key].filter((value) => meeting.some((item) => item[key].includes(value)))) {
        add(key, `${store.find(list, id)?.[LISTS[list].key] ?? missing} ist im Block doppelt belegt.`);
      }
    }
    return issues;
  }

  /** Stunden im Wochendurchschnitt, Dauer × Faktor, z. B. "4,000". */
  static sumHours(courses, factorKey, cycles) {
    // In Tausendsteln gerechnet, damit keine Rundungsfehler entstehen.
    const sum = Courses.#sum(courses.map((course) => course.duration
      * Math.round(Number(course[factorKey] || Courses.getCycleFactor(course.cycleId, cycles)) * 1000)));
    return Cycles.formatFactor((sum / 1000).toFixed(3));
  }

  /* ----- Ändern: immer über Store.changeTimetable() aufrufen ----- */

  static findBlock(timetable, name) {
    const text = name.trim().toLowerCase();
    return text ? timetable.blocks.find((block) => block.name.toLowerCase() === text) : undefined;
  }

  /** values.block nennt den Block mit Namen. Rückgabe: die UV oder null, wenn es sie nicht mehr gibt. */
  static save(timetable, id, { block, ...values }, cycles) {
    let course = timetable.courses.find((item) => item.id === id);
    if (id && !course) return null;
    if (course) {
      const getShape = () => `${course.duration}|${course.distribution}`;
      const before = getShape();
      Object.assign(course, values);
      if (getShape() !== before) course.isAuto = false;
    } else {
      course = Courses.create(values, cycles);
      timetable.courses.push(course);
    }
    for (const key of ['classFactor', 'teacherFactor']) course[key] ||= Courses.getCycleFactor(course.cycleId, cycles);
    if (block !== undefined) Courses.#setBlock(timetable, course, block.trim());
    return course;
  }

  static #getLessons(timetable, { id, blockId }) {
    return timetable.lessons.filter((lesson) => (blockId ? lesson.blockId === blockId : lesson.courseId === id));
  }

  /**
   * In einem Block gelten dessen Zeiten. Hat er noch keine, bringt die UV ihre mit; beim Verlassen nimmt sie sie mit.
   * Hat der neue Block schon Zeiten, entfallen die bisherigen, darauf weist die Oberfläche hin.
   */
  static #setBlock(timetable, course, name) {
    const previous = course.blockId;
    let block = Courses.findBlock(timetable, name);
    if (name && !block) {
      block = { id: createId(), name };
      timetable.blocks.push(block);
    }
    if ((block?.id ?? '') === previous) {
      // Nur die Schreibweise ist anders.
      if (block) block.name = name;
      return;
    }
    const lessons = Courses.#getLessons(timetable, course);
    course.blockId = block?.id ?? '';
    if (!Courses.#getLessons(timetable, course).length) {
      timetable.lessons.push(...lessons.map((lesson) => ({
        ...lesson, id: createId(), courseId: course.blockId ? '' : course.id, blockId: course.blockId
      })));
    }
    if (previous) Courses.#dropEmptyBlocks(timetable, [previous]);
    else timetable.lessons = timetable.lessons.filter((lesson) => lesson.courseId !== course.id);
  }

  static #dropEmptyBlocks(timetable, blockIds) {
    const empty = blockIds.filter((id) => id && !timetable.courses.some(({ blockId }) => blockId === id));
    timetable.blocks = timetable.blocks.filter(({ id }) => !empty.includes(id));
    timetable.lessons = timetable.lessons.filter(({ blockId }) => !empty.includes(blockId));
  }

  /** Löscht UVs samt ihren Stunden im Plan. Die Zeiten eines Blocks bleiben, solange er noch UVs enthält. */
  static remove(timetable, ids) {
    const removed = timetable.courses.filter(({ id }) => ids.includes(id));
    timetable.courses = timetable.courses.filter(({ id }) => !ids.includes(id));
    timetable.lessons = timetable.lessons.filter(({ courseId }) => !ids.includes(courseId));
    Courses.#dropEmptyBlocks(timetable, removed.map(({ blockId }) => blockId));
  }

  /* ----- Zusammenfassen ----- */

  /** Gruppen von UVs, die sich nur in Dauer und Verteilung unterscheiden. UVs in Blöcken bleiben außen vor. */
  static findAlike(courses) {
    const groups = new Map();
    for (const course of courses.filter(({ blockId }) => !blockId)) {
      const { id, duration, distribution, isAuto, ...rest } = course;
      const key = JSON.stringify(Object.entries(rest)
        .map(([name, value]) => [name, Array.isArray(value) ? [...value].sort() : value])
        .sort(([a], [b]) => (a < b ? -1 : 1)));
      groups.set(key, [...(groups.get(key) ?? []), course]);
    }
    return [...groups.values()].filter((group) => group.length > 1);
  }

  /** Dauer und Verteilung der zusammengefassten UV. */
  static combine(courses) {
    return {
      duration: Courses.#sum(courses.map(({ duration }) => duration)),
      distribution: courses.some(({ distribution }) => distribution.length) ? courses.flatMap(Courses.getParts) : []
    };
  }

  /** Kopiert UVs ohne ihre Stunden, jede Kopie steht hinter ihrem Original. In einem Block lägen beide zur selben Zeit, deshalb gehören Kopien zu keinem. */
  static duplicate(timetable, ids) {
    const copies = [];
    timetable.courses = timetable.courses.flatMap((course) => {
      if (!ids.includes(course.id)) return [course];
      copies.push({ ...structuredClone(course), id: createId(), blockId: '', isAuto: false });
      return [course, copies.at(-1)];
    });
    return copies;
  }

  /** Vereint jede Gruppe in ihrer ersten UV, soweit die UVs noch gleich sind. Die Stunden bleiben im Plan stehen. */
  static merge(timetable, groups) {
    for (const courses of groups.flatMap((ids) => Courses.findAlike(timetable.courses.filter(({ id }) => ids.includes(id))))) {
      const ids = courses.map(({ id }) => id);
      const [first] = courses;
      Object.assign(first, Courses.combine(courses), { isAuto: false });
      for (const lesson of timetable.lessons) if (ids.includes(lesson.courseId)) lesson.courseId = first.id;
      timetable.courses = timetable.courses.filter((course) => course === first || !courses.includes(course));
    }
  }
}
