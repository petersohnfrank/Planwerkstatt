/* ===== Ablegen einer Auswahl im Wochenplan: UV anlegen, ergänzen, ersetzen oder aufteilen ===== */
/** selection: { class, teacher, room, subject, area } mit Listen von Kennungen. Immer über Store.changeTimetable() aufrufen. */
class CourseDrop {
  /** Legt eine UV mit einer Stunde an. Fehlt die Art des gezeigten Plans in der Auswahl, gehört dessen Ressource dazu. */
  static create(timetable, selection, view, day, periodIds) {
    const values = { ...CourseDrop.getResources(selection, view), subjectId: selection.subject[0] ?? '' };
    // isAuto: Dauer und Verteilung wachsen beim Verlängern mit, bis sie von Hand geändert werden.
    const course = Courses.create({ ...values, duration: periodIds.length, distribution: [periodIds.length], isAuto: true }, []);
    timetable.courses.push(course);
    return { course, lesson: WeekPlan.place(timetable, course.id, day, periodIds) };
  }

  /** Klassen, Lehrkräfte und Räume als Felder einer UV. */
  static getResources(selection, view) {
    return Object.fromEntries(Object.entries(Courses.RESOURCES).map(([type, { key }]) =>
      [key, selection[type].length || view.type !== type ? [...selection[type]] : [view.id]]));
  }

  /** Gibt es neben dieser Stunde noch weitere, gesetzte oder offene? Nur dann ist „nur diese Stunde“ etwas anderes als alle. */
  static canSplit(plan, course) {
    return plan.getLessonsOf(course).length > 1 || plan.getState(course).open > 0;
  }

  /**
   * Übernimmt die Auswahl in die UV einer Stunde. isReplacing ersetzt nur die Arten, die ausgewählt sind, sonst kommen sie hinzu;
   * ein Fach wird immer ersetzt. isSingle: Nur diese Stunde ändert sich. Rückgabe: die geänderte UV oder null.
   */
  static apply(timetable, courseId, lessonId, selection, { isReplacing, isSingle }) {
    let course = timetable.courses.find(({ id }) => id === courseId);
    const lesson = timetable.lessons.find(({ id }) => id === lessonId);
    // In einem anderen Tab kann die Stunde inzwischen zu einer anderen UV gehören.
    if (!course || !lesson || (lesson.blockId ? lesson.blockId !== course.blockId : lesson.courseId !== courseId)) return null;
    if (isSingle) course = CourseDrop.split(timetable, course, lesson);
    for (const [type, { key }] of Object.entries(Courses.RESOURCES)) {
      if (selection[type].length) course[key] = [...new Set([...(isReplacing ? [] : course[key]), ...selection[type]])];
    }
    if (selection.subject.length) [course.subjectId] = selection.subject;
    return course;
  }

  /**
   * Trennt eine Stunde als eigene UV ab, z. B. 2-2-2 in 2 und 2-2. In einem Block werden alle seine UVs gleich geteilt,
   * der abgetrennte Teil erhält einen neuen Block. Rückgabe: die abgetrennte UV zu course.
   */
  static split(timetable, course, lesson) {
    const length = lesson.periodIds.length;
    const block = course.blockId && { id: createId(), name: CourseDrop.#createBlockName(timetable, course.blockId) };
    if (block) timetable.blocks.push(block);
    const group = block ? timetable.courses.filter(({ blockId }) => blockId === course.blockId) : [course];
    let result = null;
    for (const item of group) {
      const part = { ...structuredClone(item), id: createId(), blockId: block?.id ?? '', duration: length, distribution: [length], isAuto: false };
      const rest = Courses.getParts(item);
      const index = rest.indexOf(length);
      if (index >= 0) rest.splice(index, 1);
      // Eine Verteilung, zu der die Stunde nicht passte, lässt sich nicht sinnvoll kürzen.
      const isUsable = index >= 0 && item.distribution.length > 0;
      Object.assign(item, { duration: Math.max(1, item.duration - length), distribution: isUsable ? rest : [], isAuto: false });
      timetable.courses.splice(timetable.courses.indexOf(item) + 1, 0, part);
      if (item === course) result = part;
    }
    Object.assign(lesson, { courseId: block ? '' : result.id, blockId: block?.id ?? '' });
    return result;
  }

  static #createBlockName(timetable, blockId) {
    const name = timetable.blocks.find(({ id }) => id === blockId)?.name ?? 'Block';
    for (let number = 2; ; number++) {
      if (!Courses.findBlock(timetable, `${name}-${number}`)) return `${name}-${number}`;
    }
  }
}
