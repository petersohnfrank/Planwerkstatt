/* ===== Übersicht eines Stundenplans: alle Konflikte und nicht ausreichend besetzte Aufsichten ===== */
/**
 * Konflikte stehen je einmal in der Liste, nach Tag und Zeit sortiert:
 * { key, day, row, time, text, detail, view, first, second }
 * first und second sind { lessonId, courseId } oder { supervisionId }, bei Sperrzeiten ist second null.
 * view nennt einen Plan als { type, id }, in dem der Konflikt zu sehen ist.
 */
class Conflicts {
  #plan;
  #found = new Map();

  static list(plan) {
    return new Conflicts(plan).#collect();
  }

  constructor(plan) {
    this.#plan = plan;
  }

  #collect() {
    const plan = this.#plan;
    for (const day of plan.days) {
      const lessons = (plan.lessonsByDay.get(day) ?? []).map((lesson) => ({
        lesson, courses: plan.getCoursesOf(lesson), periodIds: lesson.periodIds.filter((id) => plan.slotIndexes.has(id))
      })).filter(({ courses, periodIds }) => courses.length && periodIds.length);
      lessons.forEach((item, index) => {
        this.#checkLesson(day, item);
        for (const other of lessons.slice(index + 1)) this.#compareLessons(day, item, other);
      });
      for (const { period } of plan.rows) this.#checkSupervisions(day, period, lessons);
    }
    return [...this.#found.values()].sort((a, b) => a.day - b.day || a.row - b.row || compareText(a.text, b.text));
  }

  /** Sperrzeiten und doppelte Belegung innerhalb eines Blocks. */
  #checkLesson(day, { lesson, courses, periodIds }) {
    const plan = this.#plan;
    for (const [index, course] of courses.entries()) {
      const first = { lessonId: lesson.id, courseId: course.id };
      for (const [type, { key }] of Object.entries(Courses.RESOURCES)) {
        for (const id of course[key]) {
          const locked = periodIds.filter((periodId) => plan.isLocked(type, id, day, periodId));
          // Im Block kann dieselbe Klasse zu mehreren UVs gehören, die Sperrzeit ist trotzdem nur ein Konflikt.
          if (locked.length) this.#add(['lock', lesson.id, type, id], { day, periodIds: locked, shared: [[type, id]], reason: 'gesperrt', detail: this.#describe(course), first });
        }
      }
      for (const other of courses.slice(index + 1)) {
        const shared = this.#getShared(course, other).filter(([type]) => type !== 'class');
        if (shared.length) this.#add(['block', lesson.id, course.id, other.id], { day, periodIds, shared, reason: 'im Block doppelt belegt', detail: `${this.#describe(course)} und ${this.#describe(other)}`, first, second: { lessonId: lesson.id, courseId: other.id } });
      }
    }
  }

  #compareLessons(day, item, other) {
    const periodIds = item.periodIds.filter((id) => other.periodIds.includes(id));
    if (!periodIds.length) return;
    if (item.courses === other.courses) {
      const [course] = item.courses;
      const shared = Object.entries(Courses.RESOURCES).flatMap(([type, { key }]) => course[key].map((id) => [type, id]));
      this.#add(['twice', item.lesson.id, other.lesson.id], {
        day, periodIds, shared, text: 'Dieselbe UV liegt zweimal hier', detail: this.#describe(course),
        first: { lessonId: item.lesson.id, courseId: course.id }, second: { lessonId: other.lesson.id, courseId: course.id }
      });
      return;
    }
    // Liegt ein Block auf einer Stunde, stoßen mehrere seiner UVs mit ihr zusammen. Das ist trotzdem nur ein Konflikt.
    const pairs = item.courses.flatMap((course) => other.courses.map((match) => ({ course, match, shared: this.#getShared(course, match) })))
      .filter(({ shared }) => shared.length);
    if (!pairs.length) return;
    const describeAll = (key) => [...new Set(pairs.map((pair) => pair[key]))].map((course) => this.#describe(course)).join(', ');
    // Der erste Eintrag bestimmt Plan und Markierung.
    const [{ course, match }] = pairs;
    this.#add(['lessons', item.lesson.id, other.lesson.id], {
      day, periodIds, shared: pairs.flatMap(({ shared }) => shared), reason: 'doppelt belegt', detail: `${describeAll('course')} und ${describeAll('match')}`,
      first: { lessonId: item.lesson.id, courseId: course.id }, second: { lessonId: other.lesson.id, courseId: match.id }
    });
  }

  #checkSupervisions(day, period, lessons) {
    const plan = this.#plan;
    const all = plan.supervisions.getAt(day, period.id);
    for (const [index, item] of all.entries()) {
      const base = { day, periodIds: [period.id], first: { supervisionId: item.id } };
      const meets = (other) => Courses.meet(item, other, plan.cycles);
      for (const id of item.teacherIds) {
        const shared = [['teacher', id]];
        const detail = this.#describeSupervision(item);
        if (plan.isLocked('teacher', id, day, period.id)) this.#add(['lock', item.id, id], { ...base, shared, reason: 'gesperrt', detail });
        for (const other of all.slice(index + 1).filter((value) => value.teacherIds.includes(id) && meets(value))) {
          this.#add(['supervisions', item.id, other.id, id], { ...base, shared, reason: 'mit zwei Aufsichten', detail: `${detail} und ${this.#describeSupervision(other)}`, second: { supervisionId: other.id } });
        }
        for (const { lesson, courses } of lessons.filter((value) => value.lesson.periodIds.includes(period.id))) {
          const course = courses.find((value) => value.teacherIds.includes(id) && meets(value));
          if (course) this.#add(['both', item.id, lesson.id, id], { ...base, shared, reason: 'mit Aufsicht und Unterricht', detail: `${detail} und ${this.#describe(course)}`, second: { lessonId: lesson.id, courseId: course.id } });
        }
      }
    }
  }

  /** shared: betroffene Ressourcen als [[type, id]]; aus ihnen entstehen Text und passender Plan. */
  #add(parts, { day, periodIds, shared, reason, text, detail, first, second = null }) {
    const key = parts.join('|');
    if (this.#found.has(key)) return;
    const plan = this.#plan;
    const names = shared.map(([type, id]) => plan.getName(Courses.RESOURCES[type].key, id));
    const findView = (views) => views.find(([type, id]) => plan.store.find(WeekPlan.VIEWS[type].list, id));
    // Sind die betroffenen Stammdaten gelöscht, genügt ein Plan, in dem wenigstens ein Eintrag steht. Er wird dann der erste.
    const getOwn = ({ courseId, supervisionId } = {}) => {
      const course = plan.findCourse(courseId);
      return course ? Object.entries(Courses.RESOURCES).flatMap(([type, resource]) => course[resource.key].map((id) => [type, id]))
        : [['area', plan.supervisions.find(supervisionId)?.areaId]];
    };
    let entries = [first, second];
    let view = findView([...shared, ...getOwn(first)]);
    if (!view && second) {
      view = findView(getOwn(second));
      entries = [second, first];
    }
    if (!view) return;
    const rows = periodIds.map((id) => plan.rows.findIndex(({ period }) => period.id === id)).sort((a, b) => a - b);
    const [start, end] = [rows[0], rows.at(-1)].map((row) => plan.rows[row].period.short);
    this.#found.set(key, {
      key, day, row: rows[0], time: start === end ? start : `${start} bis ${end}`,
      text: text ?? `${[...new Set(names)].join(', ')} ${reason}`, detail, view: { type: view[0], id: view[1] }, first: entries[0], second: entries[1]
    });
  }

  /** Gemeinsame Klassen, Lehrkräfte und Räume zweier UVs, wenn beide in mindestens einer Woche zusammentreffen. */
  #getShared(course, other) {
    const shared = Object.entries(Courses.RESOURCES).flatMap(([type, { key }]) =>
      course[key].filter((id) => other[key].includes(id)).map((id) => [type, id]));
    return shared.length && Courses.meet(course, other, this.#plan.cycles) ? shared : [];
  }

  /** Zum Beispiel "Deu (1a)". */
  #describe({ subjectId, classIds }) {
    const subject = subjectId ? this.#plan.getName('subjectId', subjectId) : 'Ohne Fach';
    return `${subject} (${classIds.map((id) => this.#plan.getName('classIds', id)).join(', ') || 'ohne Klasse'})`;
  }

  #describeSupervision({ areaId }) {
    const area = this.#plan.store.find('supervisionAreas', areaId);
    return `Aufsicht ${area ? area.name || area.short : 'ohne Bereich'}`;
  }

  /** Pausen, in denen ein Aufsichtsbereich nicht ausreichend besetzt ist: [{ key, area, day, row, time, staff }]. */
  static listGaps(plan) {
    const areas = plan.store.sorted('supervisionAreas');
    return plan.days.flatMap((day) => plan.rows.flatMap(({ period }, row) => areas.map((area) => ({
      key: [area.id, day, period.id].join('|'), area, day, row, time: period.short, staff: plan.supervisions.getStaff(area, day, period.id)
    })))).filter(({ staff }) => staff.isShort);
  }
}
