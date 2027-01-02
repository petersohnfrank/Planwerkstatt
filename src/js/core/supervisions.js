/* ===== Aufsichten im Wochenplan: Lage, Besetzung und Konflikte ===== */
/** Sicht auf die Aufsichten eines Plans, gehört zu einem WeekPlan und wird mit ihm neu angelegt. */
class Supervisions {
  /** weeks: Kennungen der Unterrichtswochen; ohne Schuljahr leer. */
  constructor(plan, weeks) {
    Object.assign(this, { plan, weeks });
    this.list = plan.timetable.supervisions;
    this.groups = Map.groupBy(this.list, ({ day, periodId }) => `${day}|${periodId}`);
  }

  find(id) {
    return this.list.find((item) => item.id === id);
  }

  getAt(day, periodId) {
    return this.groups.get(`${day}|${periodId}`) ?? [];
  }

  /** Ist die Aufsicht im Plan der Lehrkraft oder des Aufsichtsbereichs zu sehen? */
  static isInView({ areaId, teacherIds }, { type, id }) {
    return type === 'area' ? areaId === id : type === 'teacher' && teacherIds.includes(id);
  }

  /** Karten wie bei WeekPlan.getCards(): [{ supervision, day, periodId, lane, lanes }]. */
  getCards(view, weekId = null) {
    return this.plan.days.flatMap((day) => this.plan.rows.flatMap(({ period }) => {
      const found = this.getAt(day, period.id).filter((item) =>
        Supervisions.isInView(item, view) && (!weekId || this.plan.isInWeek(item, weekId)));
      return found.map((supervision, lane) => ({ supervision, day, periodId: period.id, lane, lanes: found.length }));
    }));
  }

  /** Aufsichten, die in keinem Plan zu sehen sind, weil Tag oder Zeit fehlen oder Bereich und alle Lehrkräfte. */
  getHidden() {
    const { store, days, rows } = this.plan;
    return this.list.filter(({ areaId, teacherIds, day, periodId }) => !days.includes(day) || !rows.some(({ period }) => period.id === periodId)
      || !(store.find('supervisionAreas', areaId) || teacherIds.some((id) => store.find('teachers', id))));
  }

  /** Gründe für Warnungen bei den Lehrkräften einer Aufsicht; sie kann noch ungespeichert sein. */
  getConflicts({ id, teacherIds, day, periodId, cycleId }) {
    const { plan } = this;
    const found = new Set();
    const meets = (other) => Courses.meet({ cycleId }, other, plan.cycles);
    const others = this.getAt(day, periodId).filter((item) => item.id !== id && meets(item));
    const courses = (plan.lessonsByDay.get(day) ?? []).filter(({ periodIds }) => periodIds.includes(periodId))
      .flatMap((lesson) => plan.getCoursesOf(lesson)).filter(meets);
    for (const teacherId of teacherIds) {
      const name = plan.getName('teacherIds', teacherId);
      if (plan.isLocked('teacher', teacherId, day, periodId)) found.add(`${name} ist gesperrt`);
      if (others.some((item) => item.teacherIds.includes(teacherId))) found.add(`${name} hat schon eine Aufsicht`);
      if (courses.some((course) => course.teacherIds.includes(teacherId))) found.add(`${name} hat Unterricht`);
    }
    return [...found];
  }

  /**
   * Besetzung eines Bereichs: { required, count, isShort, isVarying }. Gezählt wird je Kalenderwoche, count ist die kleinste Zahl,
   * damit sich Aufsichten in geraden und ungeraden Wochen ergänzen. Lehrkräfte, die in den Stammdaten fehlen, zählen nicht.
   * isVarying: In anderen Wochen sind es mehr.
   */
  getStaff(area, day, periodId, weekId = null) {
    const here = this.getAt(day, periodId).filter(({ areaId }) => areaId === area.id);
    const { cycles, rows, store } = this.plan;
    // Ohne Schuljahr zählen die Wochen aller Perioden. Gibt es nur eine, kommt eine Woche hinzu, in der sie nicht stattfindet.
    const known = this.weeks.length ? this.weeks : [...new Set(cycles.flatMap((cycle) => cycle.weeks)), ...(cycles.length < 2 ? [null] : [])];
    const weeks = weekId ? [weekId] : known.length ? known : [null];
    const counts = weeks.map((week) =>
      new Set(here.filter((item) => this.plan.isInWeek(item, week)).flatMap(({ teacherIds }) => teacherIds.filter((id) => store.find('teachers', id)))).size);
    const count = Math.min(...counts);
    const required = Supervisions.getRequired(area);
    // Aufsichten gibt es nur in Pausen, angekreuzte Unterrichtsstunden zählen deshalb nicht.
    const isNeeded = area.periodIds.includes(periodId) && rows.some(({ period, isBreak }) => isBreak && period.id === periodId);
    return { required, count, isVarying: Math.max(...counts) > count, isShort: (isNeeded || here.length > 0) && count < required };
  }

  /** Ohne Angabe reicht eine Lehrkraft. */
  static getRequired({ staff }) {
    return Number(staff) || 1;
  }

  /* ----- Ändern: immer über Store.changeTimetable() aufrufen ----- */

  static create(timetable, values) {
    const supervision = { id: createId(), areaId: '', teacherIds: [], cycleId: '', day: 0, periodId: '', ...values };
    timetable.supervisions.push(supervision);
    return supervision;
  }

  static update(timetable, id, values) {
    const supervision = timetable.supervisions.find((item) => item.id === id);
    return supervision ? Object.assign(supervision, values) : null;
  }

  static remove(timetable, ids) {
    timetable.supervisions = timetable.supervisions.filter(({ id }) => !ids.includes(id));
  }
}
