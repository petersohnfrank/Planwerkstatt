/* ===== Stundenplan: Tabelle der Unterrichtsveranstaltungen (UV), direkt bearbeitbar. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.courseArea = byId('course-area');
    this.courseContent = byId('course-content');
    this.addCourseButton = byId('add-course');
    this.mergeCoursesButton = byId('merge-courses');
    this.openCoursesBox = byId('course-open');
    // Zeigt alle UVs statt nur die des angezeigten Wochenplans.
    this.showsAllCourses = false;
    // Aktualisiert die angezeigten Zeilen, ohne sie neu aufzubauen.
    this.courseRows = [];
    this.courseSelection = this.createSelection({
      content: this.courseContent,
      countLabel: (count) => this.countCourses(count),
      onClear: () => this.restoreCourseFocus(),
      onDelete: () => this.deleteCourses(this.courseSelection.getItems().map(({ id }) => id))
    });
    this.courseContent.after(this.courseSelection.bar);
    for (const [id, showsAll] of [['course-filter-view', false], ['course-filter-all', true]]) {
      byId(id).addEventListener('click', () => {
        this.showsAllCourses = showsAll;
        this.renderCourses();
      });
    }
    this.openCoursesBox.addEventListener('change', () => this.renderCourses());
    this.addCourseButton.addEventListener('click', () => this.openCourse());
    this.mergeCoursesButton.addEventListener('click', () => this.mergeCourses());
    this.courseContent.addEventListener('keydown', (event) => this.handleCourseKey(event));
    // Für eine wiederhergestellte Eingabe meldet der Browser selbst keine Änderung, siehe keepCourseCell().
    this.courseContent.addEventListener('focusout', ({ target }) => {
      if (target.matches('input.cell-input')) target.dispatchEvent(new Event('change'));
    });
  }
}, class {
  countCourses(count) {
    return count === 1 ? '1 UV' : `${count} UVs`;
  }

  /** Klasse, Lehrkraft oder Raum, auf die sich die Tabelle beschränkt, als { type, id }; null bei allen UVs. */
  getCourseFilter() {
    return this.showsAllCourses || this.weekView?.type === 'area' ? null : this.weekView;
  }

  describeCourse(course) {
    return ['subjectId', 'classIds', 'teacherIds'].map((key) => this.describeLinks(key, [course[key]].flat().filter(Boolean)))
      .filter(Boolean).join(', ') || 'UV ohne Angaben';
  }

  /** Auswahl aus Klassen, Lehrkräften und Räumen; value ist "class:<id>". */
  createResourceGroups(getSuffix = () => '') {
    return Object.entries(Courses.RESOURCES).map(([type, { title, list }]) => {
      const items = this.store.sorted(list);
      return items.length ? el('optgroup', { label: title }, ...items.map((item) =>
        el('option', { value: `${type}:${item.id}` }, this.describeOption(list, item) + getSuffix(type, item.id)))) : null;
    }).filter(Boolean);
  }

  renderCourses() {
    this.closeChoice();
    const restoreCell = this.keepCourseCell();
    const timetable = this.getTimetable();
    this.weekLayout.hidden = !timetable;
    this.addCourseButton.disabled = !timetable;
    document.getElementById('open-locks').disabled = !timetable;
    for (const id of ['open-conflicts', 'toggle-left', 'toggle-right', 'toggle-plan']) document.getElementById(id).disabled = !timetable;
    this.courseRows = [];
    if (!timetable) {
      for (const button of [this.mergeCoursesButton, this.undoButton, this.redoButton, this.removeLessonButton]) button.disabled = true;
      this.renderConflicts();
      return;
    }
    this.weekPlan = new WeekPlan(timetable, this.store);
    this.checkWeekView();
    this.applySideBoxes();
    this.renderPalette();
    const isFiltered = Boolean(this.getCourseFilter());
    const viewButton = document.getElementById('course-filter-view');
    viewButton.hidden = !this.weekView || this.weekView.type === 'area';
    viewButton.textContent = viewButton.hidden ? '' : `Nur ${this.describeWeekView()}`;
    viewButton.setAttribute('aria-pressed', String(isFiltered));
    document.getElementById('course-filter-all').setAttribute('aria-pressed', String(!isFiltered));

    // Der Vergleich nutzt angezeigte Texte, die je UV nur einmal ermittelt werden.
    const getText = (key, course) => this.describeLinks(key, [course[key]].flat().filter(Boolean)) || '\uffff';
    this.shownCourses = this.getFilteredCourses(timetable).map((course) =>
      [course, ['classIds', 'subjectId', 'teacherIds'].map((key) => getText(key, course))])
      .sort(([, a], [, b]) => a.reduce((order, text, index) => order || compareText(text, b[index]), 0))
      .map(([course]) => course);
    this.courseContent.replaceChildren(this.shownCourses.length ? this.createCourseTable(timetable) : this.createEmptyState(
      timetable.courses.length ? 'Keine UV für diese Auswahl.' : 'Noch keine UVs vorhanden.',
      this.openCoursesBox.checked && timetable.courses.length ? 'Gezeigt werden nur UVs mit offenen Stunden.'
        : 'Eine Unterrichtsveranstaltung (UV) legt fest, wer was wo unterrichtet und wie viele Stunden. Über „UV hinzufügen“ entsteht eine neue.'));
    this.courseSelection.show(this.shownCourses);
    this.updateCourses();
    restoreCell();
  }

  /** Ein anderer Tab kann die Tabelle neu aufbauen, während hier getippt wird. Rückgabe: stellt Eingabe und Fokus wieder her. */
  keepCourseCell() {
    const cell = document.activeElement;
    const key = cell?.dataset.key;
    if (!key || !this.courseContent.contains(cell)) return () => {};
    const { edit } = cell.closest('tr').querySelector('[data-edit]').dataset;
    // Das Entfernen des Felds soll nichts speichern.
    cell.onchange = null;
    return () => {
      const next = this.courseContent.querySelector(`[data-edit="${CSS.escape(edit)}"]`)?.closest('tr').querySelector(`[data-key="${key}"]`);
      next?.focus();
      if (next?.matches('input')) next.value = cell.value;
    };
  }

  isInCourseFilter(course) {
    const { type, id } = this.getCourseFilter() ?? {};
    return !type || course[Courses.RESOURCES[type].key].includes(id);
  }

  getFilteredCourses(timetable) {
    const courses = timetable.courses.filter((course) => this.isInCourseFilter(course));
    if (!this.openCoursesBox.checked) return courses;
    const plan = new WeekPlan(timetable, this.store);
    return courses.filter((course) => plan.getState(course).open > 0);
  }

  createCourseTable(timetable) {
    const rows = this.shownCourses.map((course) => this.createCourseRow(course, timetable.id));
    return this.createTable('Unterrichtsveranstaltungen', [
      this.createSelectBox(this.shownCourses.map(({ id }) => id), 'Alle angezeigten UVs markieren'),
      el('span', { class: 'visually-hidden' }, 'Ziehen und Bearbeiten'), 'Offen', 'Fach', 'Klassen', 'Lehrkräfte', 'Räume', 'Dauer', 'Verteilung', 'Periode', 'Block', 'Faktor Lehrkraft', 'Faktor Klasse',
      'Lerngruppe', 'Bemerkung', 'Hinweise', el('span', { class: 'visually-hidden' }, 'Löschen')], rows);
  }

  createCourseRow(shown, timetableId) {
    const { id } = shown;
    // Nach „Rückgängig“ oder einer Änderung in einem anderen Tab ist es ein neues Objekt.
    const find = () => this.findTimetable(timetableId)?.courses.find((course) => course.id === id) ?? shown;
    const change = (values) => this.changeCourse(timetableId, id, values);
    const updates = [];
    const getLabel = () => this.describeCourse(find());
    const label = getLabel();

    const createLink = (key) => {
      const { isMulti } = Courses.LINKS[key];
      const { button, update } = this.createChoiceButton(key, () => [find()[key]].flat().filter(Boolean),
        (ids) => change({ [key]: isMulti ? ids : ids[0] ?? '' }), {}, () => `, UV ${getLabel()}`);
      updates.push(update);
      return el('td', {}, button);
    };
    const createInput = (key, title) => {
      const format = () => (key === 'block' ? this.getBlockName(timetableId, find()) : Courses.format(find(), key));
      const input = el('input', {
        class: `cell-input cell-${key}`, type: 'text', autocomplete: 'off', 'data-key': key, 'data-title': title,
        list: key === 'block' ? 'course-blocks' : null,
        onchange: () => {
          if (input.value.trim() === format()) return;
          const value = Courses.parse(key, input.value);
          if (value === null) this.notify(`„${input.value.trim()}“ passt nicht. ${this.getCourseFieldHint(key)}`, 'warning');
          else change({ [key]: value });
          input.value = format();
        }
      });
      updates.push(() => { if (input !== document.activeElement) input.value = format(); });
      input.value = format();
      return el('td', {}, input);
    };
    const place = el('button', { type: 'button', class: 'place-button', 'data-place': id, 'data-title': 'Offene Stunden', onclick: () => this.pickCourse(id) });
    const hint = 'In den Plan ziehen, oder anklicken und dann im Plan die Zeit wählen';
    // Der Griff ist nur für die Maus; mit der Tastatur führt „Offen“ zum Ziel.
    const handle = el('span', { class: 'course-handle', 'data-handle': id, 'aria-hidden': 'true', onclick: () => { if (!place.disabled) this.pickCourse(id); } }, '⠿');
    updates.push(() => {
      const { open, next } = this.weekPlan.getState(find());
      row.classList.toggle('is-open', open > 0);
      handle.classList.toggle('is-off', !next);
      handle.title = next ? hint : 'Alle Stunden stehen schon im Plan';
      place.disabled = !next;
      place.textContent = open < 0 ? `${-open} zu viel` : open ? `${open} Std.` : '–';
      place.title = next ? hint : '';
    });
    const cycle = el('select', {
      class: 'cell-input', 'data-key': 'cycleId', 'data-title': 'Periode', onchange: () => this.changeCourseCycle(timetableId, find(), cycle.value)
    }, ...this.createCycleOptions(shown.cycleId));
    updates.push(() => { cycle.value = find().cycleId; });
    const issues = el('td', { class: 'course-issues' });
    updates.push(() => {
      const timetable = this.findTimetable(timetableId);
      const text = timetable ? Courses.check(find(), timetable, this.store).map((issue) => issue.text).join(' ') : '';
      if (issues.textContent !== text) issues.replaceChildren(...(text ? [el('span', { class: 'warning-text' }, text)] : []));
    });
    this.courseRows.push(() => updates.forEach((update) => update()));
    const actions = this.createRowActions(id, label, () => this.openCourse(id), () => this.deleteCourses([id]));
    const row = el('tr', {}, this.createSelectCell(id, label), el('td', { class: 'row-actions' }, handle, actions.querySelector('[data-edit]')), el('td', {}, place),
      ...['subjectId', 'classIds', 'teacherIds', 'roomIds'].map(createLink),
      createInput('duration', 'Dauer'), createInput('distribution', 'Verteilung'), el('td', {}, cycle), createInput('block', 'Block'),
      createInput('teacherFactor', 'Faktor Lehrkraft'), createInput('classFactor', 'Faktor Klasse'),
      createLink('groupId'), createInput('note', 'Bemerkung'), issues, actions);
    // Die Beschriftungen für Screenreader nennen die UV und folgen ihren Änderungen.
    updates.push(() => {
      const text = getLabel();
      for (const cell of row.querySelectorAll('[data-title]')) cell.setAttribute('aria-label', `${cell.dataset.title}${cell === place ? ` ${place.textContent}` : ''}, UV ${text}`);
      row.querySelector('[data-select]').setAttribute('aria-label', `${text} markieren`);
      row.querySelector('[data-edit]').setAttribute('aria-label', `${text} bearbeiten`);
      row.querySelector('[data-delete]').setAttribute('aria-label', `${text} löschen`);
    });
    return row;
  }

  /** Eine gelöschte Periode bleibt wählbar, bis eine andere gewählt ist. */
  createCycleOptions(cycleId) {
    const isMissing = cycleId && !this.store.find('cycles', cycleId);
    return [el('option', { value: '' }, 'wöchentlich'),
      ...(isMissing ? [el('option', { value: cycleId }, 'fehlende Periode')] : []),
      ...this.store.sorted('cycles').map(({ id, short, name }) => el('option', { value: id }, name || short))];
  }

  getBlockName(timetableId, { blockId }) {
    if (!blockId) return '';
    return this.findTimetable(timetableId)?.blocks.find(({ id }) => id === blockId)?.name ?? 'fehlender Block';
  }

  getCourseFieldHint(key) {
    if (key === 'duration') return `Die Dauer ist eine ganze Zahl von 1 bis ${Courses.MAX_HOURS}.`;
    return key === 'distribution' ? 'Die Verteilung bitte wie 2-2-2 eingeben.' : 'Der Faktor ist eine Zahl ab 0, zum Beispiel 0,500.';
  }

  /** Übernimmt eine Änderung aus der Tabelle. Die Zeile bleibt an ihrem Platz, auch wenn sich die Sortierung ändert. */
  changeCourse(timetableId, id, values) {
    const saved = this.saveCourse(timetableId, id, values);
    if (!saved) {
      this.render();
      this.notify('Die UV ist nicht mehr vorhanden und wurde nicht geändert.', 'warning');
      return;
    }
    this.updateCourses();
    if (saved.lost) this.notifyLostLessons(saved);
  }

  /** Gemeinsam für Tabelle und Formular. Rückgabe: { course, lost, undo }, lost ist die Anzahl entfallener Stunden; null, wenn UV oder Plan fehlt. */
  saveCourse(timetableId, id, values) {
    const countLessons = () => this.findTimetable(timetableId)?.lessons.length ?? 0;
    const before = countLessons();
    const done = this.store.changeTimetable(timetableId, (timetable) => Courses.save(timetable, id, values, this.store.data.cycles));
    return done?.result ? { course: done.result, lost: Math.max(0, before - countLessons()), undo: done.undo } : null;
  }

  notifyLostLessons({ course, lost: count, undo }) {
    this.notifyCourseUndo(`Im Block gelten dessen Zeiten. Aus dem Plan entfallen: ${count === 1 ? '1 Unterrichtsstunde' : `${count} Unterrichtsstunden`}.`,
      'Der Block ist wieder wie vorher.', undo, course.id);
  }

  changeCourseCycle(timetableId, course, cycleId) {
    const { cycles } = this.store.data;
    const previous = Courses.getCycleFactor(course.cycleId, cycles);
    const hasOwnFactor = [course.teacherFactor, course.classFactor].some((factor) => factor && factor !== previous);
    const factor = Courses.getCycleFactor(cycleId, cycles);
    this.changeCourse(timetableId, course.id, { cycleId, teacherFactor: factor, classFactor: factor });
    if (hasOwnFactor) this.notify('Von Hand geänderte Faktoren wurden an die neue Periode angepasst.');
  }

  /** Hinweise anderer Zeilen, Summe, Blöcke und Wochenplan hängen an jeder Änderung. */
  updateCourses() {
    const timetable = this.getTimetable();
    this.weekPlan = new WeekPlan(timetable, this.store);
    for (const update of this.courseRows) update();
    document.getElementById('course-blocks').replaceChildren(...timetable.blocks.map(({ name }) => name).sort(compareText)
      .map((name) => el('option', { value: name })));
    document.getElementById('course-sum').textContent = this.describeCourseSum(timetable);
    this.updateMergeButton();
    this.renderWeek();
    this.updatePickedCourse(false);
  }

  /** Summe unter der Tabelle; „nur offene“ ändert sie nicht. */
  describeCourseSum({ courses }) {
    const filter = this.getCourseFilter();
    const shown = courses.filter((course) => this.isInCourseFilter(course));
    const { factor } = Courses.RESOURCES[filter?.type] ?? {};
    const open = shown.reduce((sum, course) => sum + Math.max(0, this.weekPlan.getState(course).open), 0);
    return `${filter ? this.describeWeekView() : 'Alle'}: `
      + `${factor ? `${Courses.sumHours(shown, factor, this.store.data.cycles)} Stunden (Dauer × Faktor)` : this.countCourses(shown.length)}, davon offen: ${factor ? open : `${open} Std.`}`;
  }

  updateMergeButton() {
    const count = Courses.findAlike(this.getFilteredCourses(this.getTimetable())).flat().length;
    const hasAlike = count > 0;
    this.mergeCoursesButton.querySelector('span').textContent = hasAlike ? `Zusammenfassen (${count})` : 'Zusammenfassen';
    this.mergeCoursesButton.disabled = !hasAlike;
    this.mergeCoursesButton.title = hasAlike ? 'Macht aus gleichen UVs eine einzige. Sind UVs markiert, gilt es nur für diese.'
      : 'Keine der angezeigten UVs unterscheidet sich nur in Dauer und Verteilung.';
  }

  handleCourseKey(event) {
    const { target, key } = event;
    if (!target.matches('input.cell-input')) return;
    if (key === 'Escape') {
      // Verwirft die Eingabe in dieser Zelle.
      const course = this.getCourseOfRow(target);
      if (course) target.value = target.dataset.key === 'block' ? this.getBlockName(this.getTimetable().id, course) : Courses.format(course, target.dataset.key);
    } else if (key === 'Enter') {
      target.dispatchEvent(new Event('change'));
    } else if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 's') {
      // Die Eingabe soll schon in der gespeicherten Datei stehen. Bei einer ungültigen bleibt die Warnung sichtbar.
      if (Courses.parse(target.dataset.key, target.value) === null) {
        event.preventDefault();
        event.stopPropagation();
      }
      target.dispatchEvent(new Event('change'));
    }
  }

  getCourseOfRow(target) {
    const id = target.closest('tr').querySelector('[data-edit]').dataset.edit;
    return this.getTimetable().courses.find((course) => course.id === id);
  }

  restoreCourseFocus(id) {
    if (!this.isFocusLost()) return;
    // Ohne sichtbare UV-Tabelle geht es an der Stunde im Plan weiter.
    const { courseId, lessonId } = this.weekPick ?? {};
    if (lessonId && !this.courseContent.offsetParent) {
      this.focusLesson(courseId, lessonId);
      if (!this.isFocusLost()) return;
    }
    const button = this.courseContent.offsetParent && id && this.courseContent.querySelector(`[data-edit="${CSS.escape(id)}"]`);
    (button || this.addCourseButton).focus();
  }

  async deleteCourses(ids) {
    const current = this.getTimetable();
    const { id: timetableId, courses } = current;
    const names = courses.filter(({ id }) => ids.includes(id)).map((course) => this.describeCourse(course));
    if (!names.length) return;
    const label = names.length === 1 ? `„${names[0]}“` : this.countCourses(names.length);
    const rest = structuredClone(current);
    Courses.remove(rest, ids);
    const lessons = current.lessons.length - rest.lessons.length;
    const text = (names.length === 1 ? `${label} wird aus dem Stundenplan gelöscht.` : `Gelöscht werden: ${this.summarize(names)}.`)
      + (lessons ? ` Im Plan entfallen: ${lessons === 1 ? '1 Unterrichtsstunde' : `${lessons} Unterrichtsstunden`}.` : '');
    if (!await this.confirm(names.length === 1 ? 'UV löschen?' : `${label} löschen?`, text, 'Löschen')) return;
    const done = this.store.changeTimetable(timetableId, (timetable) => Courses.remove(timetable, ids));
    this.render();
    this.restoreCourseFocus();
    if (done) this.notifyCourseUndo(`${label} gelöscht.`, `${label} wiederhergestellt.`, done.undo, ids[0]);
  }

  /** Meldung mit „Rückgängig“ für Löschen und Zusammenfassen. */
  notifyCourseUndo(text, undoneText, undo, id) {
    const box = this.notify(text, 'info', {
      label: 'Rückgängig',
      run: () => {
        const isUndone = undo();
        this.render();
        if (isUndone) this.notify(undoneText);
        else this.notify('Der Plan wurde inzwischen an dieser Stelle geändert. Das lässt sich nicht mehr rückgängig machen.', 'warning');
        this.restoreCourseFocus(id);
      }
    });
    // „Rückgängig“ bleibt danach im Menüband.
    this.hideNoticeLater(box);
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
});
