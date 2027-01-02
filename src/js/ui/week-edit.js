/* ===== Stundenplan: Stunden im Wochenplan auswählen, setzen, verschieben, verlängern und herausnehmen. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    // Auswahl: { courseId, lessonId } oder { supervisionId }. Ohne lessonId wartet die UV darauf, im Plan gesetzt zu werden,
    // ebenso mit { isPalette: true } die Auswahl aus den Boxen links.
    this.weekPick = null;
    this.undoButton = byId('undo-timetable');
    this.redoButton = byId('redo-timetable');
    this.removeLessonButton = byId('remove-lesson');
    this.undoButton.addEventListener('click', () => this.undoWeek(false));
    this.redoButton.addEventListener('click', () => this.undoWeek(true));
    this.removeLessonButton.addEventListener('click', () => this.removeLesson());
    for (const { grid } of this.weekPanes) {
      grid.addEventListener('click', (event) => this.handleWeekClick(event));
      grid.addEventListener('keydown', (event) => this.handleWeekKey(event));
    }
    // Der erste Klick eines Doppelklicks hat schon eine Stunde gesetzt.
    this.hasJustPlaced = false;
    document.addEventListener('keydown', (event) => {
      this.handleUndoKey(event);
      this.handlePlacingKey(event);
    });
  }
}, class {
  /* ----- Auswahl ----- */

  /** Nach Änderungen kann es die gewählte UV oder Stunde nicht mehr geben. */
  checkWeekPick() {
    const { courseId, lessonId, supervisionId, isPalette } = this.weekPick ?? {};
    const plan = this.weekPlan;
    if (isPalette || supervisionId) {
      if (isPalette ? !this.describeSelection(this.palette) : !plan.supervisions.find(supervisionId)) this.weekPick = null;
      return;
    }
    const course = plan.findCourse(courseId);
    const lesson = plan.findLesson(lessonId);
    const isValid = course && (lessonId ? lesson && plan.getCoursesOf(lesson).includes(course) : plan.getState(course).next > 0);
    if (!isValid) this.weekPick = null;
  }

  /** Wartet eine UV oder die Auswahl von links auf eine Zeit im Plan? */
  isPlacing() {
    return Boolean(this.weekPick && !this.weekPick.lessonId && !this.weekPick.supervisionId);
  }

  /** Die Boxen links zeigen danach die Angaben der UV. */
  pickLesson(courseId, lessonId) {
    this.unmarkCopies();
    this.weekPick = { courseId, lessonId };
    this.pickPane = this.activePane;
    this.fillFromPick();
    this.updatePickedCourse(true);
    this.renderWeek();
  }

  /** Füllt die Boxen links mit den Angaben des ausgewählten Eintrags. */
  fillFromPick() {
    const { courseId, lessonId, supervisionId } = this.weekPick ?? {};
    const supervision = this.weekPlan.supervisions.find(supervisionId);
    const course = lessonId && this.weekPlan.findCourse(courseId);
    if (supervision) this.fillPalette({ area: [supervision.areaId], teacher: supervision.teacherIds });
    else if (course) this.fillPalette({ teacher: course.teacherIds, class: course.classIds, room: course.roomIds, subject: [course.subjectId] });
  }

  /** Wählt eine UV zum Setzen; ein zweiter Klick beendet das Setzen. */
  pickCourse(courseId) {
    const isActive = this.weekPick?.courseId === courseId && !this.weekPick.lessonId;
    this.weekPick = isActive ? null : { courseId, lessonId: null };
    this.updatePickedCourse(false);
    this.renderWeek();
  }

  /** Macht die Auswahl von links zum Setzen bereit; ein zweiter Klick beendet es. */
  pickPalette() {
    this.weekPick = this.weekPick?.isPalette ? null : { isPalette: true };
    this.updatePickedCourse(false);
    this.renderWeek();
  }

  clearWeekPick() {
    this.weekPick = null;
    this.updatePickedCourse(false);
    this.renderWeek();
  }

  /** Hebt die Zeile der gewählten UV in der Tabelle hervor. */
  updatePickedCourse(isScrolling) {
    for (const button of this.courseContent.querySelectorAll('[data-place]')) {
      const isPicked = button.dataset.place === this.weekPick?.courseId;
      const row = button.closest('tr');
      row.classList.toggle('is-picked', isPicked);
      button.setAttribute('aria-pressed', String(isPicked && !this.weekPick.lessonId));
      // Nur innerhalb der UV-Box scrollen, die Seite bleibt stehen.
      const box = button.closest('.table-wrap');
      if (!isPicked || !isScrolling) continue;
      const [view, area] = [row.getBoundingClientRect(), box.getBoundingClientRect()];
      const head = box.querySelector('thead').offsetHeight;
      if (view.top < area.top + head) box.scrollTop -= area.top + head - view.top;
      else if (view.bottom > area.bottom) box.scrollTop += view.bottom - area.bottom;
    }
  }

  updateWeekButtons() {
    const { id } = this.getTimetable();
    this.undoButton.disabled = !this.store.canUndo(id);
    this.redoButton.disabled = !this.store.canRedo(id);
    const { lessonId, supervisionId } = this.weekPick ?? {};
    this.removeLessonButton.disabled = !lessonId && !supervisionId;
    this.removeLessonButton.querySelector('span').textContent = supervisionId ? 'Aufsicht löschen' : 'Aus Plan nehmen';
    this.updateDuplicateButton();
  }

  /** Aus "3" wird "3. Stunde", aus "1 bis 2" "1. bis 2. Stunde"; andere Namen bleiben, wie sie sind. */
  describeHours(text, unit = 'Stunde') {
    return /^\d+( bis \d+)?$/.test(text) ? `${text.replace(/(\d)(?= bis |$)/g, '$1.')} ${unit}` : text;
  }

  /** Beschreibt die Auswahl samt Warnungen mit Begründung. */
  showWeekStatus() {
    const status = document.getElementById('week-status');
    const { courseId, lessonId, supervisionId, isPalette } = this.weekPick ?? {};
    const plan = this.weekPlan;
    const course = plan.findCourse(courseId);
    let text = this.weekView.type === 'area' ? this.describeAreaPlan()
      : 'Stunde anklicken, um ihre UV und ihre Auswahl zu sehen.';
    let name = '';
    const warnings = [];
    if (supervisionId) {
      const status = this.describeSupervisionStatus(plan.supervisions.find(supervisionId));
      ({ name, text } = status);
      warnings.push(...status.warnings);
    } else if (isPalette) {
      text = `${this.describeSelection(this.palette)}: Zeit im Plan anklicken. Auf einer Stunde entsteht eine UV, auf einer Pause eine Aufsicht. Esc beendet das Setzen.`;
    } else if (course) {
      const { next, isOdd } = plan.getState(course);
      const others = plan.getCourseGroup(course).length - 1;
      const block = others ? ` Im Block mit ${others === 1 ? '1 weiteren UV' : `${others} weiteren UVs`}.` : '';
      if (lessonId) {
        const lesson = plan.findLesson(lessonId);
        name = this.describeLinks('subjectId', [course.subjectId].filter(Boolean)) || 'Ohne Fach';
        text = `, ${WEEKDAYS[lesson.day - 1]}, ${this.describeHours(plan.describePeriods(lesson.periodIds))}, `
          + `${course.cycleId ? this.describeCycle(course.cycleId) : 'wöchentlich'}${course.blockId ? `, Block ${this.getBlockName(plan.timetable.id, course)}` : ''}.`;
        warnings.push(...plan.getLessonConflicts(lesson));
      } else {
        text = `${this.describeCourse(course)}: Zeit im Plan anklicken, gesetzt ${next === 1 ? 'wird 1 Stunde' : `werden ${next} Stunden`}. Esc beendet das Setzen.${block}`;
      }
      if (isOdd) warnings.push('Der Plan weicht von Dauer oder Verteilung der UV ab');
    }
    const content = [el('span', {}, ...(name ? [el('strong', {}, name)] : []), text), ...(warnings.length ? [el('span', { class: 'warning-text' }, `⚠ ${warnings.join('; ')}.`)] : [])];
    // Nur bei neuem Inhalt ersetzen, sonst liest ein Screenreader ihn erneut vor.
    if (status.textContent !== content.map((node) => node.textContent).join('')) status.replaceChildren(...content);
    // Ein längerer Text macht die untere Leiste höher und den Plan darüber niedriger.
    this.alignPanes();
  }

  /* ----- Ändern ----- */

  /** Gemeinsamer Ablauf aller Änderungen an Stunden und Aufsichten. change erhält den Plan; isRebuilding baut auch die UV-Tabelle neu auf. */
  changeLessons(change, isRebuilding = false) {
    const done = this.store.changeTimetable(this.getTimetable().id, change);
    if (done) this.refreshWeek(isRebuilding);
    else this.render();
    return done;
  }

  /** Mit „nur offene“ kann sich die Auswahl der Zeilen ändern, sonst reicht es, sie zu aktualisieren. */
  refreshWeek(isRebuilding) {
    if (isRebuilding || this.openCoursesBox.checked) this.renderCourses();
    else this.updateCourses();
  }

  /** Setzt die nächste Stunde laut Verteilung. slot ist die Nummer der Unterrichtszeit. */
  placeCourse(courseId, day, slot) {
    const plan = this.weekPlan;
    if (this.weekView.type === 'area') {
      this.notify('Im Plan eines Aufsichtsbereichs lässt sich kein Unterricht setzen.', 'warning');
      return;
    }
    const course = plan.findCourse(courseId);
    const { next } = course ? plan.getState(course) : { next: 0 };
    if (!next) {
      this.notify('Alle Stunden dieser UV stehen schon im Plan.', 'warning');
      return;
    }
    const hadFocus = document.activeElement?.matches('.week-cell');
    const wasPlacing = this.weekPick?.courseId === courseId && !this.weekPick.lessonId;
    const done = this.changeLessons((timetable) => WeekPlan.place(timetable, courseId, day, plan.getPeriodIds(slot, next)));
    const lesson = done?.result;
    if (!lesson) return;
    // Solange Stunden offen sind, geht das Setzen mit dem nächsten Klick weiter; ein Konflikt soll aber gleich zu lesen sein.
    const isContinued = wasPlacing && this.weekPlan.getState(course).next > 0 && !this.weekPlan.getLessonConflicts(lesson).length;
    this.pickLesson(courseId, lesson.id);
    if (isContinued) this.pickCourse(courseId);
    else if (hadFocus) this.focusLesson(courseId, lesson.id);
    const shown = this.weekPlan.getCourseGroup(course).filter((item) => item[Courses.RESOURCES[this.weekView.type].key].includes(this.weekView.id));
    if (!shown.length) {
      this.notify(`Die Stunde ist gesetzt. Im Plan ${this.describeWeekView()} erscheint sie nicht, weil die UV dort nicht dazugehört.`, 'warning');
    } else if (this.weekId && !shown.some((item) => this.weekPlan.isInWeek(item, this.weekId))) {
      this.notify('Die Stunde ist gesetzt. In dieser Woche erscheint sie nicht, weil die UV nach ihrer Periode nicht stattfindet.', 'warning');
    }
  }

  /** Verschiebt eine Stunde oder ändert ihre Länge; im Block gilt das für alle seine UVs. */
  setLessonTime(courseId, lessonId, day, slot, length) {
    const plan = this.weekPlan;
    const lesson = plan.findLesson(lessonId);
    if (!lesson) return;
    const periodIds = plan.getPeriodIds(slot, length);
    this.weekPick = { courseId, lessonId };
    if (lesson.day !== day || lesson.periodIds.join() !== periodIds.join()) {
      this.changeLessons((timetable) => WeekPlan.update(timetable, lessonId, { day, periodIds }));
    }
    this.pickLesson(courseId, lessonId);
  }

  removeLesson(lessonId = this.weekPick?.lessonId) {
    if (!lessonId && this.weekPick?.supervisionId) {
      this.deleteSupervision(this.weekPick.supervisionId);
      return;
    }
    const plan = this.weekPlan;
    const lesson = plan.findLesson(lessonId);
    if (!lesson) return;
    const [segment] = plan.getSegments(lesson);
    const [course] = plan.getCoursesOf(lesson);
    this.weekPick = null;
    const done = this.changeLessons((timetable) => WeekPlan.remove(timetable, lessonId));
    if (this.isFocusLost()) this.findWeekFocus(`cell-${lesson.day}-${plan.rows.findIndex(({ period }) => period === plan.slots[segment?.start ?? 0])}`)?.focus({ preventScroll: true });
    if (done) {
      this.notifyCourseUndo('Aus dem Plan genommen. Die UV bleibt mit offenen Stunden erhalten.', 'Die Stunde steht wieder im Plan.', done.undo, course?.id);
    }
  }

  /* ----- Stunden außerhalb des Rasters ----- */

  /** Nach Änderungen an Unterrichtstagen oder Stundentafel passen Stunden womöglich nicht mehr ins Raster. */
  renderHiddenLessons() {
    const box = document.getElementById('week-hidden');
    const hidden = this.weekPlan.slots.length ? this.weekPlan.getHiddenLessons() : [];
    const supervisions = this.weekPlan.rows.length ? this.weekPlan.supervisions.getHidden() : [];
    const total = hidden.length + supervisions.length;
    box.hidden = !total;
    if (!total) return;
    const names = [hidden.length && (hidden.length === 1 ? '1 Stunde' : `${hidden.length} Stunden`),
      supervisions.length && (supervisions.length === 1 ? '1 Aufsicht' : `${supervisions.length} Aufsichten`)].filter(Boolean).join(' und ');
    const count = `${names} dieses Plans ${total === 1 ? 'liegt' : 'liegen'}`;
    const ids = [...hidden, ...supervisions].map(({ id }) => id);
    box.replaceChildren(el('span', {}, `${count} in keinem Wochenplan. Es fehlt der Unterrichtstag, die Zeit, die UV, der Aufsichtsbereich oder jede Angabe zu Klasse, Lehrkraft und Raum.`),
      el('button', { type: 'button', class: 'btn', onclick: () => this.removeHiddenLessons(ids) }, 'Aus dem Plan nehmen'));
  }

  removeHiddenLessons(ids) {
    const done = this.changeLessons((timetable) => {
      for (const id of ids) WeekPlan.remove(timetable, id);
      Supervisions.remove(timetable, ids);
    });
    if (done) this.notifyCourseUndo('Aus dem Plan genommen. Stunden sind in ihren UVs wieder offen.', 'Alles steht wieder im Plan.', done.undo);
  }

  /* ----- Rückgängig und Wiederholen ----- */

  undoWeek(isRedo) {
    const { id } = this.getTimetable() ?? {};
    if (!id) return;
    const button = isRedo ? this.redoButton : this.undoButton;
    const hadFocus = document.activeElement === button;
    const isDone = isRedo ? this.store.redoTimetable(id) : this.store.undoTimetable(id);
    this.renderCourses();
    // Ein gesperrter Button verliert den Fokus.
    if (hadFocus && button.disabled) (isRedo ? this.undoButton : this.redoButton).focus();
    // Ohne Meldung am Seitenanfang, sonst verschiebt sich der Plan bei jedem Schritt.
    if (isDone) document.getElementById('week-status').textContent = isRedo ? 'Die Änderung ist wiederholt.' : 'Die letzte Änderung am Plan ist rückgängig gemacht.';
    else this.notify('Der Plan wurde inzwischen anders geändert. Dieser Schritt lässt sich nicht mehr ausführen.', 'warning');
  }

  handleUndoKey(event) {
    const key = event.key.toLowerCase();
    if (!(event.ctrlKey || event.metaKey) || event.altKey || !['z', 'y'].includes(key)) return;
    // In Textfeldern nimmt der Browser die Eingabe zurück.
    // Eine offene Auswahlliste würde ihre angefangene Auswahl noch nachträglich speichern.
    if (this.activeView !== 'stundenplan' || !this.getTimetable() || this.choice || document.querySelector('dialog[open]')
      || event.target.closest?.('input[type="text"], input[type="search"], textarea')) return;
    event.preventDefault();
    const isRedo = key === 'y' || event.shiftKey;
    if (!(isRedo ? this.redoButton : this.undoButton).disabled) this.undoWeek(isRedo);
  }

  /** Esc beendet das Setzen auch, wenn der Fokus noch in der UV-Tabelle steht. */
  handlePlacingKey({ key, target }) {
    if (key !== 'Escape' || !this.isPlacing() || this.weekDrag || this.activeView !== 'stundenplan') return;
    if (this.choice || document.querySelector('dialog[open]') || target.closest?.('.choice, .cell-input, .choice-button')) return;
    this.clearWeekPick();
  }

  /* ----- Maus und Tastatur ----- */

  handleWeekClick({ target, detail }) {
    const card = target.closest('.week-card');
    const cell = target.closest('.week-cell');
    const isPlacing = this.isPlacing();
    if (detail > 1 && this.hasJustPlaced) return;
    this.hasJustPlaced = Boolean(isPlacing && (cell || card));
    if (isPlacing && (cell || card)) {
      if (this.weekPick.isPalette || !(card?.dataset.lesson || cell?.dataset.slot)) {
        this.placeOnBreakOrPalette(card, cell);
        return;
      }
      // Auf einer Karte zählt deren erste Zeit, nach einer Pause also nicht der Beginn der Stunde.
      const day = card ? this.weekPlan.findLesson(card.dataset.lesson).day : Number(cell.dataset.day);
      this.placeCourse(this.weekPick.courseId, day, Number((card ?? cell).dataset[card ? 'start' : 'slot']));
    } else if (card?.dataset.supervision) {
      this.pickSupervision(card.dataset.supervision);
      if (detail === 2) this.openSupervision(card.dataset.supervision);
    } else if (card) {
      this.pickLesson(card.dataset.course, card.dataset.lesson);
      if (detail === 2) this.openCourse(card.dataset.course);
    } else if (cell && this.weekPick) {
      this.clearWeekPick();
    }
  }

  /** Die Auswahl von links passt auf jedes Feld, eine UV nur auf Unterrichtszeiten. */
  placeOnBreakOrPalette(card, cell) {
    if (!this.weekPick.isPalette) {
      this.notify('Eine UV lässt sich nur auf Unterrichtszeiten setzen, nicht auf Pausen.', 'warning');
      return;
    }
    const { rows, supervisions, slots, slotIndexes } = this.weekPlan;
    const { lesson: lessonId, course: courseId, supervision: supervisionId } = card?.dataset ?? {};
    const lesson = this.weekPlan.findLesson(lessonId);
    const supervision = supervisions.find(supervisionId);
    const periodId = lesson ? slots[Number(card.dataset.start)].id : supervision?.periodId;
    const row = cell ? Number(cell.dataset.row) : rows.findIndex(({ period }) => period.id === periodId);
    const day = cell ? Number(cell.dataset.day) : (lesson ?? supervision).day;
    const slot = slotIndexes.get(rows[row].period.id);
    // Mit der Tastatur ist auch das Feld unter einer Karte erreichbar, dort gilt dieselbe Rückfrage.
    const below = card || rows[row].isBreak ? null : this.weekPlan.getCards(this.weekView, this.weekId).find((item) => item.day === day && item.start <= slot && item.end >= slot);
    this.dropPalette({ day, row, slot, isBreak: rows[row].isBreak }, { lessonId: lessonId ?? below?.lesson.id, courseId: courseId ?? below?.course.id });
  }

  handleWeekKey(event) {
    const { target, key } = event;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (key === 'Escape' && this.weekPick) {
      this.clearWeekPick();
      return;
    }
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    if (target.matches('.is-supervision')) this.handleSupervisionKey(event, step);
    else if (target.matches('.week-card')) this.handleCardKey(event, step);
    else if (target.matches('.week-cell') && step) {
      event.preventDefault();
      const { days } = this.weekPlan;
      const day = days[days.indexOf(Number(target.dataset.day)) + step[0]];
      const next = this.findWeekFocus(`cell-${day}-${Number(target.dataset.row) + step[1]}`);
      if (!next) return;
      target.tabIndex = -1;
      next.tabIndex = 0;
      next.focus();
    }
  }

  /** Pfeiltasten verschieben, mit Umschalt ändern sie die Länge. */
  handleCardKey(event, step) {
    const { lesson: lessonId, course: courseId } = event.target.dataset;
    const isPicked = this.weekPick?.lessonId === lessonId && this.weekPick.courseId === courseId;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (event.repeat) return;
      if (isPicked) this.openCourse(courseId);
      else event.target.click();
    } else if (event.key === 'Delete') {
      event.preventDefault();
      this.removeLesson(lessonId);
    } else if (step) {
      event.preventDefault();
      const { days, slots } = this.weekPlan;
      const lesson = this.weekPlan.findLesson(lessonId);
      const [{ start }] = this.weekPlan.getSegments(lesson);
      const length = lesson.periodIds.length;
      if (event.shiftKey) {
        const next = length + step[1];
        if (step[1] && next > 0 && start + next <= slots.length) this.setLessonTime(courseId, lessonId, lesson.day, start, next);
      } else {
        const day = days[days.indexOf(lesson.day) + step[0]];
        const slot = start + step[1];
        // Beim Tageswechsel rückt eine Stunde, deren Zeit gelöscht ist, wie beim Ziehen passend ins Raster.
        if (day && slot >= 0 && (step[0] || slot + length <= slots.length)) this.setLessonTime(courseId, lessonId, day, slot, length);
      }
      this.focusLesson(courseId, lessonId);
    }
  }

  /** Nach dem Verschieben hat die Karte eine andere Lage und damit eine andere Kennung. */
  focusLesson(courseId, lessonId) {
    const card = [...this.weekGrid.querySelectorAll('.week-card')]
      .find(({ dataset }) => dataset.lesson === lessonId && dataset.course === courseId);
    card?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
});
