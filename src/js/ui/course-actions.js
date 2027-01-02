/* ===== Stundenplan: UVs zusammenfassen und duplizieren. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.mergeCoursesButton = byId('merge-courses');
    this.mergeCoursesButton.addEventListener('click', () => this.mergeCourses());
    this.duplicateButton = byId('duplicate-courses');
    this.duplicateButton.addEventListener('click', () => this.duplicateCourses());
  }
}, class {
  updateMergeButton() {
    const count = Courses.findAlike(this.getFilteredCourses(this.getTimetable())).flat().length;
    const hasAlike = count > 0;
    this.mergeCoursesButton.querySelector('span').textContent = hasAlike ? `Zusammenfassen (${count})` : 'Zusammenfassen';
    this.mergeCoursesButton.disabled = !hasAlike;
    this.mergeCoursesButton.title = hasAlike ? 'Macht aus gleichen UVs eine einzige. Sind UVs markiert, gilt es nur für diese.'
      : 'Keine der angezeigten UVs unterscheidet sich nur in Dauer und Verteilung.';
  }

  async mergeCourses() {
    const timetable = this.getTimetable();
    const marked = this.courseSelection.getItems();
    const groups = Courses.findAlike(marked.length ? marked : this.getFilteredCourses(timetable));
    if (!groups.length) {
      this.notify('Unter den markierten UVs unterscheiden sich keine nur in Dauer und Verteilung.', 'warning');
      return;
    }
    const names = groups.map((group) => {
      const combined = Courses.combine(group);
      return `„${this.describeCourse(group[0])}“: ${this.countCourses(group.length)} werden eine mit Dauer ${combined.duration}`
        + (combined.distribution.length ? ` und Verteilung ${combined.distribution.join('-')}` : '');
    });
    if (!await this.confirm('UVs zusammenfassen?', `${this.summarize(names)}.`, 'Zusammenfassen')) return;
    const ids = groups.map((group) => group.map(({ id }) => id));
    const done = this.store.changeTimetable(timetable.id, (current) => Courses.merge(current, ids));
    this.render();
    this.restoreCourseFocus(ids[0][0]);
    if (done) this.notifyCourseUndo(`${this.countCourses(ids.flat().length)} zusammengefasst.`, 'Die UVs sind wieder getrennt.', done.undo, ids[0][0]);
  }

  /* ----- Duplizieren ----- */

  isCourseShown(id) {
    return Boolean(this.courseContent.offsetParent) && Boolean(this.shownCourses?.some((course) => course.id === id));
  }

  /** Es zählen die Kästchen, sonst die UV der ausgewählten Stunde; beides nur, wenn es zu sehen ist. */
  getCoursesToDuplicate() {
    const marked = (this.courseSelection?.getItems() ?? []).map(({ id }) => id).filter((id) => this.isCourseShown(id));
    const picked = this.weekPick?.courseId;
    const ids = marked.length ? marked : this.isCourseShown(picked) || this.getPickedEntry()?.course ? [picked] : [];
    return this.getTimetable()?.courses.filter(({ id }) => ids.includes(id)) ?? [];
  }

  updateDuplicateButton() {
    const courses = this.getCoursesToDuplicate();
    const count = courses.length;
    this.duplicateButton.disabled = !count;
    this.duplicateButton.querySelector('span').textContent = count > 1 ? `Duplizieren (${count})` : 'Duplizieren';
    this.duplicateButton.title = count ? `Legt eine Kopie mit denselben Angaben und offenen Stunden an: ${this.summarize(courses.map((course) => this.describeCourse(course)))}` : 'Zuerst in der UV-Tabelle eine UV markieren oder im Plan eine Stunde auswählen';
  }

  /** Die Kopien sind danach markiert, damit sie in der Tabelle zu finden sind. */
  duplicateCourses() {
    const courses = this.getCoursesToDuplicate();
    if (!courses.length) return;
    const ids = courses.map(({ id }) => id);
    const label = courses.length === 1 ? `„${this.describeCourse(courses[0])}“` : this.countCourses(courses.length);
    const hasBlock = courses.some(({ blockId }) => blockId);
    const done = this.store.changeTimetable(this.getTimetable().id, (timetable) => Courses.duplicate(timetable, ids));
    this.courseSelection.clear();
    this.render();
    if (!done?.result.length) return;
    const copies = done.result.map(({ id }) => id);
    const isShown = copies.every((id) => this.isCourseShown(id));
    if (isShown) this.courseSelection.select(copies, true);
    this.copyIds = copies;
    this.courseContent.querySelector(`[data-edit="${CSS.escape(copies[0])}"]`)?.closest('tr').scrollIntoView({ block: 'nearest' });
    this.notifyCourseUndo(`${label} dupliziert. Die Stunden der ${copies.length === 1 ? 'Kopie' : 'Kopien'} sind noch offen${!isShown ? '' : copies.length === 1 ? ', sie ist markiert' : ', sie sind markiert'}.`
      + (hasBlock ? ' Zum Block gehört nur das Original.' : ''), copies.length === 1 ? 'Die Kopie ist entfernt.' : 'Die Kopien sind entfernt.', done.undo, ids[0]);
  }

  /** Mit der nächsten ausgewählten Stunde endet die Markierung der Kopien, sonst gälte „Duplizieren“ weiter für sie. */
  unmarkCopies() {
    const marked = this.courseSelection.getItems();
    if (this.copyIds?.length && marked.length && marked.every(({ id }) => this.copyIds.includes(id))) this.courseSelection.clear();
    this.copyIds = null;
  }
});
