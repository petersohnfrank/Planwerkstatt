/* ===== Stundenplan: Ablegen der Auswahl im Wochenplan, auch auf eine schon belegte Zeit. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.dropDialog = byId('drop-dialog');
    // Ziel der Rückfrage: { timetableId, courseId, lessonId, selection, pane, view, day, row, periodId, isReplacing, assigning }.
    // assigning: nur beim Zuordnen per Doppelklick, siehe assign.js.
    this.dropTarget = null;
    byId('drop-add').addEventListener('click', () => this.chooseDropScope(false));
    byId('drop-replace').addEventListener('click', () => this.chooseDropScope(true));
    // Der zweite Schritt erscheint an derselben Stelle. Ein Doppelklick oder eine gehaltene Taste soll ihn nicht gleich beantworten.
    for (const [id, isSingle] of [['drop-all', false], ['drop-one', true]]) {
      byId(id).addEventListener('click', ({ detail }) => { if (detail < 2) this.applyDrop(isSingle); });
    }
    this.dropDialog.addEventListener('keydown', (event) => { if (event.repeat) event.preventDefault(); });
    byId('drop-beside').addEventListener('click', () => {
      const { timetableId, selection, view, day, periodId } = this.dropTarget;
      this.closeDrop();
      // Inzwischen kann ein anderer Tab den Plan, die Zeit oder die gezeigte Ressource gelöscht haben.
      const slot = this.weekPlan.slotIndexes.get(periodId);
      const isCurrent = this.getTimetable()?.id === timetableId && this.weekView?.type === view.type && this.weekView.id === view.id;
      if (isCurrent && slot !== undefined && this.weekPlan.days.includes(day)) this.createDroppedCourse(selection, day, slot);
      else this.notify('Der Plan wurde inzwischen geändert. Es wurde nichts eingetragen.', 'warning');
    });
    byId('drop-cancel').addEventListener('click', () => this.dropDialog.close());
  }
}, class {
  /**
   * Legt die Auswahl auf ein Feld: auf einer Pause entsteht eine Aufsicht, sonst eine UV.
   * lessonId und courseId nennen die Stunde, auf der sie liegt.
   */
  dropPalette({ day, row, slot, isBreak }, { lessonId, courseId } = {}) {
    const selection = structuredClone(this.palette);
    const isAreaPlan = this.weekView.type === 'area';
    if (isBreak) {
      this.dropSupervision(selection, day, this.weekPlan.rows[row].period.id);
      return;
    }
    const hasResources = ['teacher', 'class', 'room', 'subject'].some((kind) => selection[kind].length);
    if (isAreaPlan || !hasResources) {
      this.notify(isAreaPlan ? 'Im Plan eines Aufsichtsbereichs lassen sich nur Aufsichten auf Pausen ablegen.'
        : selection.area.length ? 'Aufsichten lassen sich nur auf Pausen ablegen.' : 'Bitte links zuerst etwas auswählen.', 'warning');
      return;
    }
    const course = lessonId && this.weekPlan.findCourse(courseId);
    if (!course) {
      this.createDroppedCourse(selection, day, slot);
      return;
    }
    this.dropTarget = { timetableId: this.getTimetable().id, courseId, lessonId, selection, pane: this.activePane, view: { ...this.weekView }, day, row, periodId: this.weekPlan.slots[slot].id };
    this.askDropHow(`${this.describeCourse(course)}: Hier liegt schon Unterricht`, {
      add: ['Ergänzen', 'Auswahl kommt zur UV hinzu, das Fach wird ersetzt'],
      replace: ['Ersetzen', 'Nur die ausgewählten Arten werden ersetzt'],
      beside: ['Daneben eintragen', 'Neue UV zur selben Zeit']
    });
  }

  /** Erster Schritt der Rückfrage. choices: { add, replace, beside } mit [Name, Erklärung]; was fehlt, steht nicht zur Wahl. */
  askDropHow(title, choices) {
    const buttons = ['add', 'replace', 'beside'].map((key) => {
      const button = document.getElementById(`drop-${key}`);
      button.hidden = !choices[key];
      if (choices[key]) button.replaceChildren(choices[key][0], el('span', {}, choices[key][1]));
      return button;
    });
    this.showDropStep(title, false);
    this.dropDialog.showModal();
    this.placeDropDialog();
    buttons.find((button) => !button.hidden).focus();
  }

  showDropStep(title, isScope) {
    document.getElementById('drop-title').textContent = title;
    document.getElementById('drop-how').hidden = isScope;
    document.getElementById('drop-scope').hidden = !isScope;
  }

  /** Hat die UV weitere Stunden, ist zu klären, ob die Änderung auch für sie gilt. */
  chooseDropScope(isReplacing) {
    const { courseId, assigning } = this.dropTarget;
    this.dropTarget.isReplacing = isReplacing;
    if (assigning?.supervisionId) {
      this.assignToSupervision();
      return;
    }
    const course = this.weekPlan.findCourse(courseId);
    if (!course || !CourseDrop.canSplit(this.weekPlan, course)) {
      this.applyDrop(false);
      return;
    }
    this.showDropStep(assigning ? `${assigning.name} eintragen: Wofür gilt das?` : 'Wofür gilt die Änderung?', true);
    document.getElementById('drop-one-hint').textContent = course.blockId ? 'Sie wird herausgelöst, alle UVs des Blocks werden geteilt' : 'Sie wird aus der UV herausgelöst und eine eigene UV';
    if (!this.dropDialog.open) this.dropDialog.showModal();
    this.placeDropDialog();
    document.getElementById('drop-all').focus();
  }

  /** Neben der Zeit, auf der abgelegt wurde, damit der Blick dort bleiben kann. */
  placeDropDialog() {
    const { day, row } = this.dropTarget;
    const { style, offsetWidth, offsetHeight } = this.dropDialog;
    const cell = this.findWeekFocus(`cell-${day}-${row}`)?.getBoundingClientRect();
    const isNarrow = window.matchMedia('(max-width: 1000px)').matches;
    const clamp = (value, size, limit) => `${Math.max(8, Math.min(value, limit - size - 8))}px`;
    style.margin = cell && !isNarrow ? '0' : '';
    style.left = cell && !isNarrow ? clamp(cell.left + cell.width / 2, offsetWidth, innerWidth) : '';
    style.top = cell && !isNarrow ? clamp(cell.top + cell.height / 2, offsetHeight, innerHeight) : '';
  }

  createDroppedCourse(selection, day, slot) {
    const [periodId] = this.weekPlan.getPeriodIds(slot, 1);
    const view = this.weekView;
    const done = this.changeLessons((timetable) => CourseDrop.create(timetable, selection, view, day, [periodId]), true);
    if (!done) return;
    const { course, lesson } = done.result;
    this.finishDrop(course.id, lesson.id);
  }

  /** Der Browser gibt den Fokus beim Schließen womöglich in den anderen Plan zurück, aktiv bleibt der, auf dem abgelegt wurde. */
  closeDrop() {
    this.dropDialog.close();
    const { pane } = this.dropTarget;
    if (this.getShownPanes().includes(pane)) this.setPane(pane);
  }

  applyDrop(isSingle) {
    const { timetableId, courseId, lessonId, selection, isReplacing, assigning } = this.dropTarget;
    this.closeDrop();
    // Inzwischen kann ein anderer Tab den Plan geändert haben.
    const isCurrent = this.getTimetable()?.id === timetableId;
    if (isCurrent && assigning && !this.isStillAssignable()) return;
    const done = isCurrent && this.changeLessons((timetable) =>
      CourseDrop.apply(timetable, courseId, lessonId, selection, { isReplacing, isSingle }), true);
    if (!done?.result) {
      this.notify('Die Stunde ist nicht mehr vorhanden. Es wurde nichts geändert.', 'warning');
      return;
    }
    this.finishDrop(done.result.id, lessonId);
    if (assigning) this.confirmAssigned();
  }

  /** Wählt die Stunde aus. Gehört sie nicht zum gezeigten Plan, wechselt er zu einem, in dem sie steht. */
  finishDrop(courseId, lessonId) {
    const course = this.weekPlan.findCourse(courseId);
    if (!course[Courses.RESOURCES[this.weekView.type].key].includes(this.weekView.id)) {
      // Gelöschte Stammdaten haben keinen Plan. Wurde die gezeigte Lehrkraft ersetzt, geht es im Plan der neuen weiter.
      const views = Object.entries(Courses.RESOURCES).flatMap(([type, { key, list }]) =>
        course[key].filter((id) => this.store.find(list, id)).map((id) => ({ type, id })));
      const view = views.find(({ type }) => type === this.weekView.type) ?? views[0];
      if (view) this.weekView = view;
    }
    this.weekPick = { courseId, lessonId };
    if (this.weekId && !this.weekPlan.isInWeek(course, this.weekId)) this.weekId = null;
    this.renderCourses();
    this.pickLesson(courseId, lessonId);
    this.focusLesson(courseId, lessonId);
  }
});
