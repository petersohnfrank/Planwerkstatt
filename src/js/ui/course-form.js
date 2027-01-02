/* ===== Stundenplan: Formular für Unterrichtsveranstaltungen (UV). ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.courseDialog = byId('course-dialog');
    this.courseForm = byId('course-form');
    // id: bearbeitete UV, null beim Anlegen; isSaved: Die Angaben stehen unverändert im Plan.
    this.courseEditing = { timetableId: null, id: null, lastId: null, isSaved: false };
    this.courseChoices = Object.keys(Courses.LINKS).map((key) => {
      const input = this.courseForm.elements[key];
      const choice = this.createChoiceButton(key, () => input.value.split(' ').filter(Boolean), (ids) => {
        input.value = ids.join(' ');
        this.updateCourseIssues();
      }, { id: `course-${key}` });
      input.after(choice.button);
      return choice;
    });
    this.registerForm(this.courseDialog, this.courseForm, () => this.submitCourse(false));
    this.courseForm.addEventListener('input', () => this.updateCourseIssues());
    this.courseForm.elements.cycleId.addEventListener('change', ({ target }) => {
      const factor = Cycles.formatFactor(Courses.getCycleFactor(target.value, this.store.data.cycles));
      this.courseForm.elements.teacherFactor.value = factor;
      this.courseForm.elements.classFactor.value = factor;
      this.updateCourseIssues();
    });
    this.courseForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitCourse(false);
    });
    byId('course-next').addEventListener('click', () => this.submitCourse(true));
    byId('course-cancel').addEventListener('click', () => this.courseDialog.close());
    this.courseDialog.addEventListener('close', () => {
      this.closeChoice(true);
      this.restoreCourseFocus(this.courseEditing.lastId);
    });
  }
}, class {
  openCourse(id = null) {
    const timetable = this.getTimetable();
    const existing = timetable?.courses.find((course) => course.id === id);
    if (!timetable || (id && !existing)) return;
    const { type, id: resourceId } = this.courseFilter ?? {};
    const course = existing ?? Courses.create(type ? { [Courses.RESOURCES[type].key]: [resourceId] } : {}, this.store.data.cycles);
    this.courseEditing = { timetableId: timetable.id, id, lastId: id, isSaved: Boolean(id) };
    document.getElementById('course-title').textContent = `Unterrichtsveranstaltung ${id ? 'bearbeiten' : 'hinzufügen'}`;
    document.getElementById('course-notices').replaceChildren();

    const { elements } = this.courseForm;
    for (const key of Object.keys(Courses.LINKS)) elements[key].value = [course[key]].flat().join(' ');
    for (const key of ['duration', 'distribution', 'teacherFactor', 'classFactor', 'note']) elements[key].value = Courses.format(course, key);
    elements.block.value = this.getBlockName(timetable.id, course);
    elements.cycleId.replaceChildren(...this.createCycleOptions(course.cycleId));
    elements.cycleId.value = course.cycleId;
    for (const { update } of this.courseChoices) update();
    this.updateCourseIssues();
    this.savedFormState = this.getFormState(this.courseForm);
    this.courseDialog.showModal();
    document.getElementById('course-subjectId').focus();
  }

  readCourseForm() {
    const { elements } = this.courseForm;
    const texts = Object.fromEntries(['cycleId', 'duration', 'distribution', 'teacherFactor', 'classFactor', 'note', 'block']
      .map((key) => [key, elements[key].value.trim()]));
    for (const [key, { isMulti }] of Object.entries(Courses.LINKS)) {
      const ids = elements[key].value.split(' ').filter(Boolean);
      texts[key] = isMulti ? ids : ids[0] ?? '';
    }
    return Courses.read(texts, this.store.data.cycles);
  }

  /** Nur Warnungen, sie verhindern das Speichern nicht. */
  updateCourseIssues() {
    const { timetableId, id, lastId } = this.courseEditing;
    const timetable = this.findTimetable(timetableId);
    if (!timetable) return;
    const { values, issues } = this.readCourseForm();
    const isUnchanged = this.courseEditing.isSaved && this.getFormState(this.courseForm) === this.savedFormState;
    // Unveränderte Angaben sollen nicht vor der eben gespeicherten UV warnen.
    const candidate = { ...values, id: id ?? (isUnchanged ? lastId : ''), blockId: Courses.findBlock(timetable, values.block)?.id ?? '' };
    issues.push(...Courses.check(candidate, timetable, this.store));
    const keys = new Set(issues.map(({ key }) => key));
    for (const field of this.courseForm.querySelectorAll('[data-key]')) field.classList.toggle('input-warning', keys.has(field.dataset.key));
    const texts = [...new Set(issues.map(({ text }) => text))];
    const list = document.getElementById('course-issues');
    if ([...list.children].map((item) => item.textContent).join('\n') === texts.join('\n')) return;
    list.replaceChildren(...texts.map((text) => el('li', {}, text)));
  }

  /** keepOpen: Das Formular bleibt mit allen Angaben offen; neu angelegt wird dann die nächste UV. */
  submitCourse(keepOpen) {
    this.closeChoice();
    const { timetableId, id } = this.courseEditing;
    // Sonst entstünde dieselbe UV beim Schließen ein zweites Mal.
    if (this.courseEditing.isSaved && this.getFormState(this.courseForm) === this.savedFormState) {
      if (!keepOpen) this.courseDialog.close();
      else this.notify(id ? 'Es wurde nichts geändert.' : 'Diese UV ist schon gespeichert. Für eine weitere bitte zuerst etwas ändern.', 'warning');
      return;
    }
    const { values } = this.readCourseForm();
    const existing = this.findTimetable(timetableId)?.courses.find((course) => course.id === id);
    // Unverändert: Der Name eines fehlenden Blocks soll keinen neuen anlegen.
    if (existing && values.block === this.getBlockName(timetableId, existing)) delete values.block;
    const done = this.saveCourse(timetableId, id, values);
    if (!done) {
      this.courseDialog.close();
      this.render();
      this.notify('Der Plan oder die UV ist nicht mehr vorhanden. Es wurde nichts gespeichert.', 'warning');
      return;
    }
    const saved = done.course;
    Object.assign(this.courseEditing, { lastId: saved.id, isSaved: true });
    this.savedFormState = this.getFormState(this.courseForm);
    // Die gespeicherte UV soll in der Tabelle zu sehen sein.
    if (!this.getFilteredCourses(this.findTimetable(timetableId)).includes(saved)) this.courseFilter = null;
    this.render();
    // Entfallen Stunden, schließt das Formular, damit „Rückgängig“ erreichbar ist.
    if (!keepOpen || done.lost) {
      this.courseDialog.close();
      if (done.lost) this.notifyLostLessons(done);
      return;
    }
    this.updateCourseIssues();
    this.notify(id ? 'Die UV ist gespeichert.'
      : `„${this.describeCourse(saved)}“ ist gespeichert. Für die nächste UV nur ändern, was abweicht.`);
    document.getElementById('course-subjectId').focus();
  }
});
