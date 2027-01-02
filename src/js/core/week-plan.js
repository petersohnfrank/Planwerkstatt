/* ===== Wochenplan: Lage der Unterrichtsstunden im Raster, offene Stunden und Konflikte ===== */
/**
 * Sicht auf einen Plan für eine Anzeige oder Prüfung; nach einer Änderung neu anlegen.
 * slots sind die Unterrichtszeiten der Stundentafel in ihrer Reihenfolge, ohne Pausen.
 */
class WeekPlan {
  /** Arten von Plänen; Aufsichtsbereiche haben nur Aufsichten, siehe Supervisions. */
  static VIEWS = { ...Courses.RESOURCES, area: { title: 'Aufsichten', list: 'supervisionAreas' } };

  constructor(timetable, store) {
    Object.assign(this, { timetable, store, cycles: store.data.cycles, days: store.data.settings.schoolDays });
    this.rows = store.sorted('periods').map((period) => ({ period, isBreak: WeekPlan.isBreak(period) }));
    this.slots = this.rows.filter(({ isBreak }) => !isBreak).map(({ period }) => period);
    this.slotIndexes = new Map(this.slots.map(({ id }, index) => [id, index]));
    this.courseGroups = Map.groupBy(timetable.courses, WeekPlan.#getCourseKey);
    this.lessonGroups = Map.groupBy(timetable.lessons, WeekPlan.#getLessonKey);
    this.lessonsByDay = Map.groupBy(timetable.lessons, ({ day }) => day);
    this.supervisions = new Supervisions(this, store.getSchoolYear().teachingWeeks.map(({ id }) => id));
    this.locks = new Set(timetable.locks.map((lock) => [lock.type, lock.targetId, lock.day, lock.periodId].join('|')));
  }

  /** Pausen heißen in der Stundentafel wie im SPH, z. B. "2/3". */
  static isBreak({ short }) {
    return short.includes('/');
  }

  static #getCourseKey({ id, blockId }) {
    return blockId || id;
  }

  static #getLessonKey({ courseId, blockId }) {
    return blockId || courseId;
  }

  /* ----- Zusammenhang von UV und Stunden ----- */

  findCourse(id) {
    return this.timetable.courses.find((course) => course.id === id);
  }

  findLesson(id) {
    return this.timetable.lessons.find((lesson) => lesson.id === id);
  }

  /** Alle UVs, die zu dieser Stunde stattfinden; im Block sind es mehrere. */
  getCoursesOf(lesson) {
    return this.courseGroups.get(WeekPlan.#getLessonKey(lesson)) ?? [];
  }

  /** Die UV und alle weiteren ihres Blocks. */
  getCourseGroup(course) {
    return this.courseGroups.get(WeekPlan.#getCourseKey(course)) ?? [course];
  }

  getLessonsOf(course) {
    return this.lessonGroups.get(WeekPlan.#getCourseKey(course)) ?? [];
  }

  /**
   * open: noch nicht gesetzte Stunden; next: Länge der nächsten laut Verteilung, 0 wenn nichts offen ist;
   * isOdd: Der Plan weicht von Dauer oder Verteilung ab.
   */
  getState(course) {
    const rest = Courses.getParts(course);
    const lengths = this.getLessonsOf(course).map(({ periodIds }) => periodIds.length);
    let isOdd = false;
    for (const length of lengths) {
      const index = rest.indexOf(length);
      if (index < 0) isOdd = true;
      else rest.splice(index, 1);
    }
    const open = course.duration - lengths.reduce((sum, length) => sum + length, 0);
    return { open, isOdd: isOdd || open < 0, next: open > 0 ? Math.min(rest[0] ?? 1, open) : 0 };
  }

  /* ----- Lage im Raster ----- */

  /** Zusammenhängende Abschnitte [{ start, end }] in Unterrichtszeiten; nach einer Änderung der Stundentafel können es mehrere sein. */
  getSegments({ periodIds }) {
    const indexes = periodIds.map((id) => this.slotIndexes.get(id)).filter((index) => index !== undefined).sort((a, b) => a - b);
    const segments = [];
    for (const index of indexes) {
      const last = segments.at(-1);
      if (last && last.end === index - 1) last.end = index;
      else segments.push({ start: index, end: index });
    }
    return segments;
  }

  /** Teilt einen Abschnitt an den Pausen: [{ start, end }]. Die Pausen gehören nicht zur Stunde, dort sind Aufsichten möglich. */
  splitAtBreaks({ start, end }) {
    const rows = this.slots.map((slot) => this.rows.findIndex(({ period }) => period === slot));
    const parts = [{ start, end: start }];
    for (let slot = start + 1; slot <= end; slot++) {
      if (rows[slot] === rows[slot - 1] + 1) parts.at(-1).end = slot;
      else parts.push({ start: slot, end: slot });
    }
    return parts;
  }

  /** Stunden, die in keinem Plan zu sehen sind, weil Unterrichtstag, Zeit, UV oder alle Klassen, Lehrkräfte und Räume fehlen. */
  getHiddenLessons() {
    const resources = Object.values(Courses.RESOURCES);
    const known = new Set(resources.flatMap(({ list }) => this.store.data[list].map(({ id }) => id)));
    return this.timetable.lessons.filter((lesson) => !this.days.includes(lesson.day) || !this.getSegments(lesson).length
      || !this.getCoursesOf(lesson).some((course) => resources.some(({ key }) => course[key].some((id) => known.has(id)))));
  }

  /**
   * Stunden einer Klasse, einer Lehrkraft oder eines Raums mit ihrer Lage: [{ lesson, course, day, start, end, lane, lanes }].
   * Liegen mehrere zur selben Zeit, teilen sie sich die Breite der Spalte (lane von lanes). Ohne weekId zählen alle Wochen.
   */
  getCards({ type, id }, weekId = null) {
    if (type === 'area') return [];
    const { key } = Courses.RESOURCES[type];
    return this.days.flatMap((day) => {
      const cards = (this.lessonsByDay.get(day) ?? []).flatMap((lesson) => this.getCoursesOf(lesson)
        .filter((course) => course[key].includes(id) && (!weekId || this.isInWeek(course, weekId)))
        .flatMap((course) => this.getSegments(lesson).map((segment) => ({ lesson, course, day, ...segment }))))
        .sort((a, b) => a.start - b.start || b.end - a.end);
      let cluster = [];
      const finish = () => {
        const lanes = Math.max(0, ...cluster.map(({ lane }) => lane + 1));
        for (const card of cluster) card.lanes = lanes;
        cluster = [];
      };
      for (const card of cards) {
        if (cluster.every(({ end }) => end < card.start)) finish();
        const used = cluster.filter(({ end }) => end >= card.start).map(({ lane }) => lane);
        card.lane = 0;
        while (used.includes(card.lane)) card.lane++;
        cluster.push(card);
      }
      finish();
      return cards;
    });
  }

  /** Aufeinanderfolgende Zeiten ab start; passt die Länge nicht mehr in den Tag, beginnt sie früher. */
  getPeriodIds(start, length) {
    const first = Math.max(0, Math.min(start, this.slots.length - length));
    return this.slots.slice(first, first + length).map(({ id }) => id);
  }

  describePeriods(periodIds) {
    const names = periodIds.map((id) => this.slots[this.slotIndexes.get(id)]?.short ?? 'fehlende Zeit');
    return names.length > 1 ? `${names[0]} bis ${names.at(-1)}` : names[0] ?? 'ohne Zeit';
  }

  /* ----- Wochen ----- */

  isInWeek({ cycleId }, weekId) {
    const weeks = this.cycles.find(({ id }) => id === cycleId)?.weeks;
    return !weeks || weeks.includes(weekId);
  }

  /** Hinweis, wenn in dieser Woche ein anderer Plan gilt. */
  describeValidity(week, timetables) {
    const format = (date) => parseDate(date).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const { validFrom, isDraft } = this.timetable;
    if (isDraft) return 'Dieser Plan ist ein Entwurf.';
    if (validFrom && week.to < validFrom) return `Dieser Plan gilt erst ab ${format(validFrom)}.`;
    const next = timetables.filter((item) => !item.isDraft && item.validFrom > validFrom && item.validFrom <= week.from)
      .map((item) => item.validFrom).sort()[0];
    return next ? `Ab ${format(next)} gilt ein anderer Plan.` : '';
  }

  /* ----- Konflikte ----- */

  getName(key, id) {
    const { list, missing } = Courses.LINKS[key];
    return this.store.find(list, id)?.[LISTS[list].key] ?? missing;
  }

  isLocked(type, targetId, day, periodId) {
    return this.locks.has([type, targetId, day, periodId].join('|'));
  }

  /** Gründe für Warnungen, wenn die UVs zu dieser Zeit liegen. skipId: Stunde, die gerade verschoben wird. */
  getConflicts(courses, day, allPeriodIds, skipId = null) {
    // Gelöschte Zeiten stehen in keinem Plan und zählen nicht.
    const periodIds = allPeriodIds.filter((id) => this.slotIndexes.has(id));
    const found = new Set();
    const keys = Object.values(Courses.RESOURCES).map(({ key }) => key);
    const others = (this.lessonsByDay.get(day) ?? []).filter((lesson) =>
      lesson.id !== skipId && lesson.periodIds.some((id) => periodIds.includes(id)));
    const ownIds = new Set(courses.map(({ id }) => id));
    for (const [index, course] of courses.entries()) {
      for (const [type, { key }] of Object.entries(Courses.RESOURCES)) {
        for (const id of course[key]) {
          if (periodIds.some((periodId) => this.isLocked(type, id, day, periodId))) found.add(`${this.getName(key, id)} ist gesperrt`);
        }
      }
      // Dieselbe Klasse in mehreren UVs eines Blocks ist gewollt.
      for (const other of courses.slice(index + 1).filter((item) => Courses.meet(course, item, this.cycles))) {
        for (const key of ['teacherIds', 'roomIds']) {
          for (const id of course[key].filter((value) => other[key].includes(value))) found.add(`${this.getName(key, id)} ist im Block doppelt belegt`);
        }
      }
      for (const other of others.flatMap((lesson) => this.getCoursesOf(lesson))) {
        if (ownIds.has(other.id)) {
          found.add('Dieselbe UV liegt hier schon');
          continue;
        }
        if (!Courses.meet(course, other, this.cycles)) continue;
        const subject = other.subjectId ? this.getName('subjectId', other.subjectId) : 'Unterricht';
        for (const key of keys) {
          for (const id of course[key].filter((value) => other[key].includes(value))) found.add(`${this.getName(key, id)} hat schon ${subject}`);
        }
      }
    }
    return [...found];
  }

  getLessonConflicts(lesson) {
    return this.getConflicts(this.getCoursesOf(lesson), lesson.day, lesson.periodIds, lesson.id);
  }

  /** Gründe, warum eine Klasse, eine Lehrkraft oder ein Raum zur Zeit dieser Stunde nicht frei ist; leer heißt frei. */
  getObstacles(lesson, course, type, id) {
    const { key } = Courses.RESOURCES[type];
    const probe = { id: '', cycleId: course.cycleId, classIds: [], teacherIds: [], roomIds: [], [key]: [id] };
    const reasons = this.getConflicts([probe], lesson.day, lesson.periodIds, lesson.id);
    // Dieselbe Klasse in mehreren UVs eines Blocks ist gewollt.
    const isInBlock = type !== 'class' && this.getCoursesOf(lesson).some((other) =>
      other.id !== course.id && other[key].includes(id) && Courses.meet(course, other, this.cycles));
    return isInBlock ? [...reasons, `${this.getName(key, id)} ist im Block schon eingeteilt`] : reasons;
  }

  /** Alle Konflikte des Plans, siehe Conflicts. */
  getClashes() {
    this.clashes ??= Conflicts.list(this);
    return this.clashes;
  }

  /* ----- Ändern: immer über Store.changeTimetable() aufrufen ----- */

  /** Setzt eine Stunde der UV. Im Block steht der Zeitpunkt nur einmal und gilt für alle. */
  static place(timetable, courseId, day, periodIds) {
    const course = timetable.courses.find(({ id }) => id === courseId);
    if (!course) return null;
    const { blockId } = course;
    const lesson = { id: createId(), courseId: blockId ? '' : courseId, blockId, day, periodIds };
    timetable.lessons.push(lesson);
    return lesson;
  }

  static update(timetable, lessonId, values) {
    const lesson = timetable.lessons.find(({ id }) => id === lessonId);
    if (!lesson) return null;
    Object.assign(lesson, values);
    WeekPlan.#growCourses(timetable, lesson);
    return lesson;
  }

  /** Bei einer durch Ablegen entstandenen UV mit einer einzigen Stunde folgen Dauer und Verteilung deren Länge. */
  static #growCourses(timetable, lesson) {
    const key = WeekPlan.#getLessonKey(lesson);
    const courses = timetable.courses.filter((course) => WeekPlan.#getCourseKey(course) === key);
    if (!courses.every(({ isAuto }) => isAuto)) return;
    if (timetable.lessons.filter((item) => WeekPlan.#getLessonKey(item) === key).length !== 1) return;
    const { length } = lesson.periodIds;
    for (const course of courses) Object.assign(course, { duration: length, distribution: [length] });
  }

  static remove(timetable, lessonId) {
    timetable.lessons = timetable.lessons.filter(({ id }) => id !== lessonId);
  }
}
