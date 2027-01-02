/* ===== Stundenplan drucken: Dialog mit Vorschau. Vorschau und Ausdruck zeigen dieselben Seiten. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.timetablePrintDialog = byId('timetable-print-dialog');
    this.timetablePrintForm = byId('timetable-print-form');
    // Wahl aus dem Dialog, bis der Druck beendet ist. Ohne Dialog, also bei Strg+P, gilt der angezeigte Plan.
    this.timetablePrintChoice = null;
    byId('timetable-print-kind').append(...Object.entries(TimetablePrint.KINDS).map(([value, title]) => el('option', { value }, title)));
    byId('print-timetable').addEventListener('click', () => this.openTimetablePrint());
    byId('timetable-print-cancel').addEventListener('click', () => this.timetablePrintDialog.close());
    this.timetablePrintForm.addEventListener('change', () => this.updateTimetablePrint());
    this.timetablePrintForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.timetablePrintChoice = this.readTimetablePrint();
      this.timetablePrintDialog.close();
      window.print();
    });
    this.timetablePrintDialog.addEventListener('close', () => byId('timetable-print-preview').replaceChildren());
    window.addEventListener('afterprint', () => { this.timetablePrintChoice = null; });
  }
}, class {
  openTimetablePrint() {
    if (!this.getTimetable() || !this.weekView) {
      this.notify('Zum Drucken fehlen noch Klassen, Lehrkräfte, Räume oder Aufsichtsbereiche in den Stammdaten.', 'warning');
      return;
    }
    const { kind, scope } = this.timetablePrintForm.elements;
    kind.value = this.weekView.type;
    scope.value = 'all';
    this.updateTimetablePrint();
    this.timetablePrintDialog.showModal();
    kind.focus();
  }

  readTimetablePrint() {
    const { kind, scope } = this.timetablePrintForm.elements;
    return { type: kind.value, isSingle: scope.value === 'one' };
  }

  updateTimetablePrint() {
    const { kind, scope } = this.timetablePrintForm.elements;
    kind.disabled = scope.value === 'one';
    if (kind.disabled) kind.value = this.weekView.type;
    const pages = this.getTimetablePages(this.readTimetablePrint());
    const week = this.getPrintWeek();
    const content = { teacher: 'Unterricht und Aufsichten', area: 'Aufsichten' }[kind.value] ?? 'Unterricht';
    document.getElementById('timetable-print-hint').textContent = `${pages.length === 1 ? '1 Seite' : `${pages.length} Seiten`}, `
      + `${week ? `nur KW ${week.number}` : 'alle Wochen'}, wie im Wochenplan gewählt.${kind.disabled ? '' : ` Ohne ${content} entsteht keine Seite.`}`;
    document.getElementById('timetable-print-submit').disabled = !pages.length;
    const preview = document.getElementById('timetable-print-preview');
    preview.replaceChildren(...(pages.length ? pages.map((page) => this.createTimetablePage(page, 'h3'))
      : [el('p', { class: 'timetable-page' }, kind.value === 'area' ? 'Keine Aufsichten im Plan.' : 'Kein Unterricht im Plan.')]));
    preview.scrollTop = 0;
  }

  getPrintWeek() {
    return this.getTeachingWeeks().find(({ id }) => id === this.weekId) ?? null;
  }

  /** isSingle: nur der angezeigte Plan, auch wenn er leer ist. */
  getTimetablePages({ type, isSingle }) {
    return isSingle ? [TimetablePrint.createPage(this.weekPlan, this.weekView, this.weekId)]
      : TimetablePrint.listPages(this.weekPlan, type, this.weekId);
  }

  /** Zum Beispiel "Klasse 1a" oder "Lehrkraft Muster, Anna (MUS)". */
  describePrintView({ type, id }) {
    const { list } = WeekPlan.VIEWS[type];
    const item = this.store.find(list, id);
    const short = item[LISTS[list].key];
    const name = this.describeOption(list, item).slice(short.length + 3);
    return `${TimetablePrint.KINDS[type]} ${name ? `${name} (${short})` : short}`;
  }

  createTimetablePage({ view, rows }, heading) {
    const title = this.describePrintView(view);
    const { name, validFrom, isDraft } = this.getTimetable();
    const format = (date) => parseDate(date).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const week = this.getPrintWeek();
    const details = [name, isDraft && 'Entwurf', validFrom && `gültig ab ${format(validFrom)}`, week && `KW ${week.number} (${format(week.from)}–${format(week.to)})`];
    const info = [this.store.data.school.name, details.filter(Boolean).join(', '), `Stand: ${format(toIsoDate(new Date()))}`];
    return el('section', { class: 'print-page timetable-page' }, el(heading, {}, title), el('p', {}, info.filter(Boolean).join(' · ')),
      el('table', { 'aria-label': title },
        el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Std.'), ...this.weekPlan.days.map((day) => el('th', { scope: 'col' }, WEEKDAYS[day - 1])))),
        el('tbody', {}, ...rows.map(({ period, isBreak, days }) => el('tr', { class: isBreak ? 'is-break' : null }, el('th', { scope: 'row' }, period.short),
          ...days.map((cell) => el('td', {}, ...this.createPrintCell(view, period, cell))))))));
  }

  /** Unterricht und Aufsichten eines Felds, je Eintrag eine Zeile. Wofür die Seite gilt, steht wie im Wochenplan nur dabei, wenn weitere beteiligt sind. */
  createPrintCell(view, period, { day, courses, supervisions }) {
    const getCycle = ({ cycleId }) => (cycleId && !this.weekId ? ` (${this.describePrintCycle(cycleId)})` : '');
    const area = view.type === 'area' && this.store.find('supervisionAreas', view.id);
    const staff = area && this.weekPlan.supervisions.getStaff(area, day, period.id, this.weekId);
    return [
      ...courses.map((course) => {
        const details = Object.entries(Courses.RESOURCES).filter(([type, { key }]) => type !== view.type || course[key].length > 1)
          .map(([, { key }]) => this.describeLinks(key, course[key]));
        return el('div', {}, el('strong', {}, this.describeLinks('subjectId', [course.subjectId].filter(Boolean)) || 'Ohne Fach'),
          ` ${details.filter(Boolean).join(' · ')}${getCycle(course)}`);
      }),
      ...supervisions.map((item) => el('div', {}, (area ? this.describeLinks('teacherIds', item.teacherIds) || 'ohne Lehrkraft'
        : `Aufsicht ${this.describeArea(item.areaId)}${item.teacherIds.length > 1 ? ` ${this.describeLinks('teacherIds', item.teacherIds)}` : ''}`) + getCycle(item))),
      ...(staff?.isShort ? [el('div', { class: 'print-gap' }, this.describeStaff(staff))] : [])
    ];
  }

  describePrintCycle(cycleId) {
    return this.store.find('cycles', cycleId)?.name || this.describeCycle(cycleId);
  }

  /** Baut den Ausdruck auf. Rückgabe: false, wenn es keinen Stundenplan gibt. */
  prepareTimetablePrint() {
    if (!this.getTimetable() || !this.weekView || !this.weekPlan) return false;
    const choice = this.timetablePrintChoice ?? (this.timetablePrintDialog.open ? this.readTimetablePrint() : { type: this.weekView.type, isSingle: true });
    const pages = this.getTimetablePages(choice);
    const week = this.getPrintWeek();
    const subject = choice.isSingle ? this.describePrintView(this.weekView) : WeekPlan.VIEWS[choice.type].title;
    // Der Seitentitel wird zum vorgeschlagenen Namen der PDF-Datei.
    document.title = ['Stundenplan', subject, week && `KW ${week.number}`].filter(Boolean).join(' ');
    this.printArea.replaceChildren(...pages.map((page) => this.createTimetablePage(page, 'h1')));
    this.store.addLog('Druck / PDF', `Stundenplan „${this.getTimetable().name}“, ${subject}, ${week ? `KW ${week.number}` : 'alle Wochen'}, Seiten: ${pages.length}`, 'Druckdialog geöffnet');
    this.renderLog();
    return true;
  }
});
