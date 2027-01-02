/* ===== Druckansicht des Plans. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.printArea = byId('print-area');
    // Inhalt, der statt des Plans gedruckt wird.
    this.printNote = null;
    byId('print-plan').addEventListener('click', () => this.openPrint());
    this.printDialog = byId('print-dialog');
    this.printForm = byId('print-form');
    byId('print-kinds').append(...Object.entries(PrintGroups.KINDS).map(([value, { label }]) =>
      el('label', { class: 'check' }, el('input', { type: 'radio', name: 'kind', value }), label)));
    this.printForm.addEventListener('change', () => this.updatePrintHint());
    this.printForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.store.setPrintKind(this.printForm.elements.kind.value);
      this.store.setPrintPages(this.printForm.elements.pages.checked);
      this.printDialog.close();
      window.print();
    });
    byId('print-cancel').addEventListener('click', () => this.printDialog.close());
    // Greift auch, wenn der Druck über Strg+P oder das Browsermenü startet.
    window.addEventListener('beforeprint', () => this.preparePrint());
    window.addEventListener('afterprint', () => {
      document.title = APP_NAME;
      if (this.printNote) this.printArea.replaceChildren();
      this.printNote = null;
    });
  }
}, class {
  /** Vertretungen: gefilterte Auswahl. Export-Ansicht: gewählter Zeitraum. Sonst null. */
  getPrintJob() {
    if (this.store.isLocked) return null;
    const active = this.views.find((view) => !view.hidden).dataset.view;
    const entries = this.store.sortedEntries();
    if (active === 'plan') {
      const parts = Object.entries(this.columnFilters).filter(([, value]) => value)
        .map(([name, value]) => `${ENTRY_FILTERS[name].label} ${value}`);
      if (this.filters.elements.issues.checked) parts.push('nur mit Warnungen');
      const range = this.describeRange(this.planFrom.value, this.planTo.value);
      // Undatierte Einträge stehen nur am Bildschirm, nicht auf dem Aushang.
      const visible = this.filterEntries(entries).visible.filter((entry) => parseDate(entry.date));
      return { entries: visible, title: [range, ...parts].join(', '), columnFilters: this.columnFilters };
    }
    if (active === 'export') {
      const [from, to] = [this.exportFrom.value, this.exportTo.value];
      return { entries: SPH_Export.inRange(entries, from, to), title: this.describeRange(from, to) };
    }
    return null;
  }

  openPrint() {
    const job = this.getPrintJob();
    if (!job?.entries.length) {
      this.notify('Für diese Auswahl gibt es keine Einträge zum Drucken.', 'warning');
      return;
    }
    document.getElementById('print-summary').textContent = `${job.title} · ${this.countEntries(job.entries.length)}`;
    this.printForm.elements.kind.value = this.store.printKind;
    this.printForm.elements.pages.checked = this.store.printPages;
    this.updatePrintHint();
    this.printDialog.showModal();
    this.printForm.querySelector(':checked').focus();
  }

  updatePrintHint() {
    document.getElementById('print-hint').textContent = PrintGroups.KINDS[this.printForm.elements.kind.value].hint;
  }

  preparePrint() {
    if (this.printNote) {
      document.body.classList.add('print-plan');
      this.printArea.replaceChildren(...this.printNote);
      return;
    }
    if (!this.store.isLocked && this.isViewActive('kalender')) {
      document.body.classList.add('print-plan');
      this.prepareCalendarPrint();
      return;
    }
    if (!this.store.isLocked && this.isViewActive('stundenplan')) {
      document.body.classList.toggle('print-plan', this.prepareTimetablePrint());
      return;
    }
    const job = this.getPrintJob();
    document.body.classList.toggle('print-plan', Boolean(job));
    if (!job) return;
    // Der Seitentitel wird zum vorgeschlagenen Namen der PDF-Datei.
    document.title = 'Vertretungsplan';

    const kind = this.store.printKind;
    const isByDay = kind === 'day';
    const title = isByDay ? job.title : `${job.title}, nach ${PrintGroups.KINDS[kind].label}`;
    const groups = PrintGroups.split(job.entries, kind, job.columnFilters, (name) => this.store.getGroupClasses(name));
    const printedAt = new Date().toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
    const createHead = () => [
      el('h1', {}, ['Vertretungsplan', this.store.data.school.name].filter(Boolean).join(' – ')),
      el('p', {}, `${title} · Stand: ${printedAt}`)
    ];
    const createGroup = (group) => [el('h2', {}, group.title), this.createPrintTable(group.title, group.entries, !isByDay)];
    // Einzelne Blätter werden verteilt, daher trägt dann jede Gruppe den ganzen Kopf.
    if (this.store.printPages && groups.length) {
      this.printArea.replaceChildren(...groups.map((group) =>
        el('section', { class: 'print-page' }, ...createHead(), ...createGroup(group))));
    } else this.printArea.replaceChildren(...createHead(), ...groups.flatMap(createGroup));
    if (!job.entries.length) this.printArea.append(el('p', {}, 'Keine Einträge.'));
    else {
      this.store.addLog('Druck / PDF', `${title}, Einträge: ${job.entries.length}`, 'Druckdialog geöffnet');
      this.renderLog();
    }
  }

  /** hasDate: Spalte mit dem Tag, wenn die Tabelle nicht für einen einzelnen Tag gilt. */
  createPrintTable(label, entries, hasDate) {
    const columns = hasDate
      ? [['Tag', 11], ['Stunde', 7], ['Klasse / Lerngruppe', 13], ['Lehrer', 7], ['Vertreter', 8],
        ['Fach', 7], ['Raum', 12], ['Art', 15], ['Hinweis', 20]]
      : [['Stunde', 7], ['Klasse / Lerngruppe', 14], ['Lehrer', 8], ['Vertreter', 9],
        ['Fach', 8], ['Raum', 13], ['Art', 18], ['Hinweis', 23]];
    const formatDay = (date) => parseDate(date).toLocaleDateString('de-DE',
      { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
    const cell = (value, secondary) => {
      const node = el('td', {}, value || '–');
      if (secondary) node.append(el('span', { class: 'secondary' }, secondary));
      return node;
    };
    const former = (value) => (value ? `statt ${value}` : '');
    const rows = entries.map((entry) => el('tr', {},
      ...(hasDate ? [cell(formatDay(entry.date))] : []),
      cell(Validator.displayPeriod(entry.period)),
      cell(entry.class, [former(entry.classOld), entry.group].filter(Boolean).join(' · ')),
      cell(entry.teacher),
      cell(entry.substitute),
      cell(entry.subject, former(entry.subjectOld)),
      cell(entry.room, former(entry.roomOld)),
      cell(entry.kind),
      cell(entry.note, entry.note2)));
    return el('table', { 'aria-label': label },
      el('thead', {}, el('tr', {}, ...columns.map(([text, width]) =>
        el('th', { scope: 'col', style: `width:${width}%` }, text)))),
      el('tbody', {}, ...rows));
  }
});
