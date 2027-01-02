/* ===== Stundenplan: Aufsichten im Wochenplan anlegen, verschieben, bearbeiten und löschen. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.supervisionDialog = byId('supervision-dialog');
    this.supervisionForm = byId('supervision-form');
    this.supervisionEditing = { timetableId: null, id: null };
    const input = this.supervisionForm.elements.teacherIds;
    this.supervisionTeachers = this.createChoiceButton('teacherIds', () => input.value.split(' ').filter(Boolean), (ids) => {
      input.value = ids.join(' ');
      this.updateSupervisionIssues();
    }, { id: 'supervision-teachers' });
    input.after(this.supervisionTeachers.button);
    this.registerForm(this.supervisionDialog, this.supervisionForm, () => this.submitSupervision());
    this.supervisionForm.addEventListener('change', () => this.updateSupervisionIssues());
    this.supervisionForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitSupervision();
    });
    byId('supervision-cancel').addEventListener('click', () => this.supervisionDialog.close());
    byId('supervision-delete').addEventListener('click', () => {
      const { id } = this.supervisionEditing;
      this.supervisionDialog.close();
      this.deleteSupervision(id);
    });
    this.supervisionDialog.addEventListener('close', () => {
      this.closeChoice(true);
      if (this.isFocusLost()) this.focusSupervision(this.supervisionEditing.id);
    });
  }
}, class {
  describeArea(areaId) {
    if (!areaId) return 'ohne Bereich';
    const area = this.store.find('supervisionAreas', areaId);
    return area ? area.name || area.short : 'fehlender Bereich';
  }

  /** Karte einer Aufsicht im Plan einer Lehrkraft oder eines Aufsichtsbereichs. */
  createSupervisionCard({ supervision, day, periodId, lane, lanes }, dayIndex) {
    const plan = this.weekPlan;
    const { id, areaId, teacherIds, cycleId } = supervision;
    const isAreaPlan = this.weekView.type === 'area';
    const conflicts = plan.supervisions.getConflicts(supervision);
    const teachers = this.describeLinks('teacherIds', teacherIds) || 'ohne Lehrkraft';
    const area = `Aufsicht ${this.describeArea(areaId)}`;
    const cycle = cycleId && this.describeCycle(cycleId);
    const isPicked = this.weekPick?.supervisionId === id;
    const isMate = this.isWeekMate({ supervisionId: id });
    const reason = conflicts.length ? `Konflikt: ${conflicts.join('; ')}` : '';
    const { period } = plan.rows.find((row) => row.period.id === periodId);
    const areaItem = isAreaPlan && this.store.find('supervisionAreas', areaId);
    const isShort = areaItem && this.describeShortStaff(areaItem, day, periodId);
    return el('div', {
      class: `week-card is-supervision${isShort ? ' is-short' : ''}${isPicked ? ' is-picked' : ''}${isMate ? ' is-mate' : ''}${reason ? ' has-conflict' : ''}`, role: 'button', tabindex: 0,
      'aria-pressed': String(isPicked), 'data-supervision': id, 'data-focus': `supervision-${id}`,
      'aria-label': [area, teachers, cycle, WEEKDAYS[day - 1], period.short, reason, isMate && 'stößt mit der Auswahl zusammen'].filter(Boolean).join(', '),
      title: [reason, `${area}: ${teachers}`, 'Doppelklick: Aufsicht bearbeiten'].filter(Boolean).join('\n'),
      style: `grid-column: ${dayIndex + 2}; grid-row: ${this.getGridRow(period)};`
        + ` width: calc(${100 / lanes}% - 2px); margin-left: calc(${100 * lane / lanes}% + 1px)`
    }, el('div', { class: 'week-card-text' }, ...(reason ? [el('span', { class: 'week-warning' }, '⚠ ')] : []),
      // In der flachen Zeile einer Pause ist nur Platz für das Kürzel.
      el('strong', {}, isAreaPlan ? teachers : `Aufsicht ${this.store.find('supervisionAreas', areaId)?.short ?? this.describeArea(areaId)}`), ...(cycle ? [' ', el('span', { class: 'week-cycle' }, cycle)] : []),
      ...(!isAreaPlan && teacherIds.length > 1 ? [` ${teachers}`] : [])));
  }

  /** Hinweis im Feld einer Pause, wenn der gezeigte Bereich nicht ausreichend besetzt ist, sonst ''. */
  describeShortStaff(area, day, periodId) {
    const staff = this.weekPlan.supervisions.getStaff(area, day, periodId, this.weekId);
    return staff.isShort ? `⚠ ${this.describeStaff(staff)}` : '';
  }

  describeStaff({ count, required, isVarying }) {
    return `${isVarying ? 'zeitweise ' : ''}${count ? `${count} von ${required} besetzt` : 'unbesetzt'}`;
  }

  /** Text und Warnungen für die Statuszeile. */
  describeSupervisionStatus(supervision) {
    const { areaId, teacherIds, day, periodId, cycleId } = supervision;
    const plan = this.weekPlan;
    const area = this.store.find('supervisionAreas', areaId);
    const short = area && this.describeShortStaff(area, day, periodId).replace('⚠ ', '');
    return {
      text: `Aufsicht ${this.describeArea(areaId)}: ${WEEKDAYS[day - 1]}, ${this.describePeriod(periodId)}, `
        + `${this.describeLinks('teacherIds', teacherIds) || 'ohne Lehrkraft'}, ${cycleId ? this.describeCycle(cycleId) : 'wöchentlich'}.`,
      warnings: [...plan.supervisions.getConflicts(supervision), ...(short ? [`Der Bereich ist ${short.replace(/(\d+ von \d+) besetzt/, 'nur mit $1 Lehrkräften besetzt')}`] : [])]
    };
  }

  describePeriod(periodId) {
    return this.store.find('periods', periodId)?.short ?? 'fehlende Zeit';
  }

  /** Text der Statuszeile im Plan eines Aufsichtsbereichs, solange nichts ausgewählt ist. */
  describeAreaPlan() {
    const area = this.store.find('supervisionAreas', this.weekView.id);
    const count = this.weekPlan.timetable.supervisions.filter(({ areaId }) => areaId === area.id).length;
    const required = Supervisions.getRequired(area);
    return `${this.describeArea(area.id)}: ${count === 1 ? '1 Aufsicht' : `${count} Aufsichten`}, benötigt ${required === 1 ? 'wird 1 Lehrkraft' : `werden ${required} Lehrkräfte`}. `
      + 'Einteilen: links unter „Auswahl“ Lehrkräfte wählen und auf eine Pause ziehen.';
  }

  pickSupervision(id) {
    this.weekPick = { supervisionId: id };
    this.pickPane = this.activePane;
    const { areaId, teacherIds } = this.weekPlan.supervisions.find(id);
    this.fillPalette({ area: [areaId], teacher: teacherIds });
    this.updatePickedCourse(false);
    this.renderWeek();
  }

  focusSupervision(id) {
    const card = this.findWeekFocus(`supervision-${id}`);
    card?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /** Legt Lehrkräfte und Bereich der Auswahl als Aufsicht auf eine Pause. */
  dropSupervision(selection, day, periodId) {
    const { type, id: viewId } = this.weekView;
    const areaId = selection.area[0] ?? (type === 'area' ? viewId : '');
    if (!areaId) {
      this.notify('Auf Pausen lassen sich nur Aufsichten ablegen. Bitte links einen Aufsichtsbereich auswählen.', 'warning');
      return;
    }
    if (!selection.area.length && !selection.teacher.length) {
      this.notify('Bitte links zuerst Lehrkräfte für die Aufsicht auswählen.', 'warning');
      return;
    }
    const teacherIds = selection.teacher.length || type !== 'teacher' ? selection.teacher : [viewId];
    const done = this.changeLessons((timetable) => Supervisions.create(timetable, { areaId, teacherIds, day, periodId }), true);
    if (!done) return;
    const supervision = done.result;
    if (!Supervisions.isInView(supervision, this.weekView)) this.showWeekView('area', areaId);
    this.pickSupervision(supervision.id);
    this.focusSupervision(supervision.id);
  }

  moveSupervision(id, day, periodId) {
    const supervision = this.weekPlan.supervisions.find(id);
    if (!supervision) return;
    this.weekPick = { supervisionId: id };
    if (supervision.day !== day || supervision.periodId !== periodId) {
      this.changeLessons((timetable) => Supervisions.update(timetable, id, { day, periodId }));
    }
    this.pickSupervision(id);
  }

  deleteSupervision(id) {
    const supervision = this.weekPlan.supervisions.find(id);
    if (!supervision) return;
    const { day, periodId } = supervision;
    this.weekPick = null;
    const done = this.changeLessons((timetable) => Supervisions.remove(timetable, [id]));
    const row = this.weekPlan.rows.findIndex(({ period }) => period.id === periodId);
    if (this.isFocusLost()) this.findWeekFocus(`cell-${day}-${row}`)?.focus({ preventScroll: true });
    if (done) this.notifyCourseUndo('Aufsicht gelöscht.', 'Die Aufsicht ist wiederhergestellt.', done.undo);
  }

  /** Pfeiltasten: links und rechts zum Nachbartag, hoch und runter zur nächsten Pause. */
  handleSupervisionKey(event, step) {
    const id = event.target.dataset.supervision;
    const { key } = event;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (event.repeat) return;
      if (this.weekPick?.supervisionId === id) this.openSupervision(id);
      else event.target.click();
    } else if (key === 'Delete') {
      event.preventDefault();
      this.deleteSupervision(id);
    } else if (step) {
      event.preventDefault();
      if (event.shiftKey) return;
      const { days, rows, supervisions } = this.weekPlan;
      const supervision = supervisions.find(id);
      const breaks = rows.filter(({ period, isBreak }) => isBreak || period.id === supervision.periodId);
      const day = days[days.indexOf(supervision.day) + step[0]];
      const target = breaks[breaks.findIndex(({ period }) => period.id === supervision.periodId) + step[1]];
      if (day && target) this.moveSupervision(id, day, target.period.id);
      this.focusSupervision(id);
    }
  }

  /* ----- Formular ----- */

  openSupervision(id) {
    const timetable = this.getTimetable();
    const supervision = timetable?.supervisions.find((item) => item.id === id);
    if (!supervision) return;
    this.supervisionEditing = { timetableId: timetable.id, id };
    const { elements } = this.supervisionForm;
    const { areaId, teacherIds, day, periodId, cycleId } = supervision;
    // Werte, deren Ziel fehlt, bleiben wählbar, damit beim Speichern nichts verloren geht.
    const fill = (select, options, value, missing) => {
      const all = options.some(([key]) => key === String(value)) ? options : [[String(value), missing], ...options];
      select.replaceChildren(...all.map(([key, text]) => el('option', { value: key }, text)));
      select.value = String(value);
    };
    fill(elements.areaId, [['', 'Ohne Angabe'], ...this.store.sorted('supervisionAreas').map((area) => [area.id, this.describeOption('supervisionAreas', area)])], areaId, 'fehlender Bereich');
    fill(elements.day, this.weekPlan.days.map((value) => [String(value), WEEKDAYS[value - 1]]), day, WEEKDAYS[day - 1] ?? 'fehlender Tag');
    fill(elements.periodId, this.weekPlan.rows.filter(({ isBreak }) => isBreak).map(({ period }) => [period.id, period.short]), periodId, this.describePeriod(periodId));
    elements.cycleId.replaceChildren(...this.createCycleOptions(cycleId));
    elements.cycleId.value = cycleId;
    elements.teacherIds.value = teacherIds.join(' ');
    this.supervisionTeachers.update();
    this.updateSupervisionIssues();
    this.savedFormState = this.getFormState(this.supervisionForm);
    this.supervisionDialog.showModal();
    this.supervisionTeachers.button.focus();
  }

  readSupervisionForm() {
    const { areaId, teacherIds, day, periodId, cycleId } = this.supervisionForm.elements;
    return {
      areaId: areaId.value, teacherIds: teacherIds.value.split(' ').filter(Boolean),
      day: Number(day.value), periodId: periodId.value, cycleId: cycleId.value
    };
  }

  /** Nur Warnungen, sie verhindern das Speichern nicht. */
  updateSupervisionIssues() {
    const values = this.readSupervisionForm();
    const conflicts = this.weekPlan.supervisions.getConflicts({ id: this.supervisionEditing.id, ...values });
    const texts = [!values.areaId && 'Der Aufsichtsbereich fehlt.', !values.teacherIds.length && 'Die Lehrkraft fehlt, die Aufsicht ist unbesetzt.',
      ...conflicts.map((text) => `${text}.`)].filter(Boolean);
    const list = document.getElementById('supervision-issues');
    if ([...list.children].map((item) => item.textContent).join('\n') !== texts.join('\n')) list.replaceChildren(...texts.map((text) => el('li', {}, text)));
  }

  submitSupervision() {
    this.closeChoice();
    const { timetableId, id } = this.supervisionEditing;
    const values = this.readSupervisionForm();
    const isCurrent = this.getTimetable()?.id === timetableId;
    const done = isCurrent && this.changeLessons((timetable) => Supervisions.update(timetable, id, values));
    this.supervisionDialog.close();
    if (!done?.result) {
      this.render();
      this.notify('Die Aufsicht ist nicht mehr vorhanden. Es wurde nichts gespeichert.', 'warning');
      return;
    }
    // Findet sie in der gezeigten Woche nicht statt, wechselt der Plan zu allen Wochen.
    if (this.weekId && !this.weekPlan.isInWeek(done.result, this.weekId)) {
      this.weekId = null;
      this.renderCourses();
    }
    // Gehört die Aufsicht nicht mehr zum gezeigten Plan, folgt er ihr.
    if (!Supervisions.isInView(done.result, this.weekView)) {
      if (this.store.find('supervisionAreas', values.areaId)) this.showWeekView('area', values.areaId);
      else if (this.store.find('teachers', values.teacherIds[0])) this.showWeekView('teacher', values.teacherIds[0]);
    }
    this.pickSupervision(id);
    this.focusSupervision(id);
  }
});
