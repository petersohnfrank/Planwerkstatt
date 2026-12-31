/* ===== Ansicht „Vertretungen“: Tabelle mit Tagesgruppen, Filtern und Warnungen. ===== */
UI.addPart({
  view: 'plan',

  setup() {
    const byId = (id) => document.getElementById(id);
    this.filters = byId('filters');
    this.planFrom = byId('plan-from');
    this.planTo = byId('plan-to');
    this.planCount = byId('plan-count');
    this.planContent = byId('plan-content');
    this.columnFilters = {};
    this.defaultFrom = '';
    this.defaultTo = '';
    this.issues = new Map();
    this.openIssues = new Set();
    this.clearFilters();

    byId('add-entry').addEventListener('click', () => this.openEntry());
    this.filters.addEventListener('submit', (event) => event.preventDefault());
    this.filters.addEventListener('change', () => this.renderPlan());
    byId('reset-filters').addEventListener('click', () => {
      this.clearFilters();
      this.renderPlan();
    });
  },

  render() {
    this.renderPlan();
  },

  create() {
    this.openEntry();
  }
}, class {
  /** Standard: heute bis zum letzten Unterrichtstag der Woche, ohne Spaltenfilter. */
  clearFilters() {
    const today = new Date();
    this.defaultFrom = toIsoDate(today);
    this.defaultTo = getSchoolWeekEnd(today, this.store.data.settings.schoolDays);
    this.planFrom.value = this.defaultFrom;
    this.planTo.value = this.defaultTo;
    this.filters.elements.issues.checked = false;
    this.columnFilters = Object.fromEntries(Object.keys(ENTRY_FILTERS).map((name) => [name, '']));
  }

  renderPlan() {
    // Bleibt die App über Nacht offen, rücken unveränderte Standardwerte mit, ebenso nach Änderung der Unterrichtstage.
    const today = new Date();
    const weekEnd = getSchoolWeekEnd(today, this.store.data.settings.schoolDays);
    if (this.defaultFrom !== toIsoDate(today) || this.defaultTo !== weekEnd) {
      const [oldFrom, oldTo] = [this.defaultFrom, this.defaultTo];
      this.defaultFrom = toIsoDate(today);
      this.defaultTo = weekEnd;
      if (this.planFrom.value === oldFrom) this.planFrom.value = this.defaultFrom;
      if (this.planTo.value === oldTo) this.planTo.value = this.defaultTo;
    }

    const entries = this.store.sortedEntries();
    this.issues = this.store.checkEntries(entries);
    const { visible, outside } = this.filterEntries(entries);
    const flagged = visible.filter((entry) => this.issues.get(entry.id).length).length;
    const [from, to] = [this.planFrom.value, this.planTo.value];
    const isReversed = Boolean(from && to && to < from);
    this.planCount.textContent = entries.length ? [
      isReversed && 'Das Enddatum liegt vor dem Anfangsdatum.',
      `${visible.length} von ${entries.length} Einträgen.`,
      flagged && `Davon mit Warnungen: ${flagged}.`,
      outside && `Außerhalb des Zeitraums: ${outside}.`
    ].filter(Boolean).join(' ') : '';

    if (!entries.length) {
      this.planContent.replaceChildren(this.createEmptyState('Noch keine Einträge vorhanden.',
        'Über „Vertretung hinzufügen“ wird die erste Vertretung angelegt.'));
      this.planSelection.show([]);
      return;
    }
    const emptyText = 'Keine Einträge für diese Auswahl. Zeitraum oder Spaltenfilter ändern oder zurücksetzen.';
    // Der Neuaufbau ersetzt auch die Spaltenfilter; der Fokus soll dort bleiben.
    const focused = this.planContent.contains(document.activeElement)
      ? document.activeElement.dataset.filter : null;
    this.planContent.replaceChildren(this.createPlanTable(visible, entries, emptyText));
    this.planSelection.show(visible);
    if (focused) this.planContent.querySelector(`[data-filter="${focused}"]`).focus();
  }

  createColumnFilter(name, entries) {
    const { label, values } = ENTRY_FILTERS[name];
    const active = this.columnFilters[name];
    const options = new Set(entries.flatMap(values));
    // Eine aktive Auswahl bleibt sichtbar, auch wenn ihr letzter Eintrag entfällt.
    if (active) options.add(active);
    const select = el('select', {
      'data-filter': name, 'aria-label': `Nach ${label} filtern`,
      title: active ? `${label}: ${active}` : `Nach ${label} filtern`,
      onchange: () => {
        this.columnFilters[name] = select.value;
        this.renderPlan();
      }
    }, el('option', { value: '' }, 'Alle'),
    ...[...options].sort(compareText).map((text) => el('option', { value: text }, text)));
    select.value = active;
    return el('span', { class: `column-filter${active ? ' active' : ''}` },
      el('span', {}, active ? `${label}: ${active}` : label),
      el('span', { 'aria-hidden': 'true' }, '▾'), select);
  }

  isInPlanRange(date) {
    const [from, to] = [this.planFrom.value, this.planTo.value];
    return (!from || date >= from) && (!to || date <= to);
  }

  filterEntries(entries) {
    const onlyIssues = this.filters.elements.issues.checked;
    const matching = entries.filter((entry) =>
      (!onlyIssues || this.issues.get(entry.id)?.length > 0)
      && Object.entries(ENTRY_FILTERS).every(([name, { values }]) =>
        !this.columnFilters[name] || values(entry).includes(this.columnFilters[name])));
    // Einträge ohne gültiges Datum bleiben sichtbar, sonst fielen sie nie auf.
    const visible = matching.filter((entry) =>
      !parseDate(entry.date) || this.isInPlanRange(entry.date));
    return { visible, outside: matching.length - visible.length };
  }

  createPlanTable(entries, allEntries, emptyText) {
    const createCell = (issues, field, value, secondary = '', className = '') => {
      // Die Lerngruppe steht mit in der Zelle der Klasse.
      const own = issues.filter((issue) => issue.field === field || (field === 'class' && issue.field === 'group'));
      const level = own.some((issue) => issue.level === 'error') ? 'error' : 'warning';
      const node = el('td', {
        class: [className, own.length ? `cell-${level}` : ''].filter(Boolean).join(' ') || null,
        title: own.map((issue) => issue.text).join('\n') || null
      }, value || '–');
      if (secondary) node.append(el('span', { class: 'secondary' }, secondary));
      return node;
    };
    const former = (value) => (value ? `statt ${value}` : '');
    const createRows = (entry) => {
      const issues = this.issues.get(entry.id);
      const cell = (...args) => createCell(issues, ...args);
      const label = `Eintrag ${this.describeEntry(entry)}`;
      const row = el('tr', {},
        this.createSelectCell(entry.id, label),
        cell('period', Validator.displayPeriod(entry.period), '', 'date'),
        cell('class', entry.class, [former(entry.classOld), entry.group].filter(Boolean).join(' · ')),
        cell('teacher', entry.teacher),
        cell('substitute', entry.substitute),
        cell('subject', entry.subject, former(entry.subjectOld)),
        cell('room', entry.room, former(entry.roomOld)),
        cell('kind', entry.kind),
        cell('note', entry.note, entry.note2, 'note'),
        this.createRowActions(entry.id, label,
          () => this.openEntry(entry.id), () => this.deleteEntry(entry.id), () => this.copyEntry(entry.id)));
      if (!issues.length) return [row];
      const details = el('tr', { class: 'issue-row', id: `issues-${entry.id}` },
        el('td', { colspan: row.cells.length }, this.createIssueList(issues)));
      row.cells[1].append(this.createIssueToggle(entry.id, issues, row, details));
      return [row, details];
    };

    const days = new Map();
    for (const entry of entries) {
      const day = parseDate(entry.date) ? entry.date : '';
      days.set(day, [...(days.get(day) ?? []), entry]);
    }
    const filter = (name) => this.createColumnFilter(name, allEntries);
    const headings = [this.createSelectBox(entries.map((entry) => entry.id), 'Alle angezeigten Einträge markieren'), 'Stunde', [filter('class'), ' / ', filter('group')], filter('teacher'),
      filter('substitute'), 'Fach', filter('room'), 'Art', 'Hinweis', 'Aktionen'];
    const bodies = [...days].map(([day, dayEntries]) => el('tbody', {},
      this.createDayRow(day, dayEntries, headings.length), ...dayEntries.flatMap(createRows)));
    if (!bodies.length) {
      bodies.push(el('tbody', {},
        el('tr', { class: 'empty-row' }, el('td', { colspan: headings.length }, emptyText))));
    }
    const table = this.createTable('Vertretungsplan', headings, bodies);
    table.classList.add('plan-table');
    return table;
  }

  createDayRow(day, entries, columnCount) {
    const count = entries.length;
    const isToday = day === toIsoDate(new Date());
    const label = day ? parseDate(day).toLocaleDateString('de-DE',
      { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Ohne gültiges Datum';
    let className = 'day-row';
    if (isToday) className += ' day-today';
    if (!day) className += ' day-undated';
    return el('tr', { class: className }, el('th', { colspan: columnCount, scope: 'rowgroup' },
      el('span', {}, this.createSelectBox(entries.map((entry) => entry.id), `Alle Einträge markieren: ${label}`), isToday ? `Heute, ${label}` : label,
        el('small', {}, count === 1 ? '1 Eintrag' : `${count} Einträge`))));
  }

  /** Symbol mit Anzahl; klappt die Texte unter der Zeile auf und zu. */
  createIssueToggle(id, issues, row, details) {
    const hasError = issues.some((issue) => issue.level === 'error');
    const count = issues.length === 1 ? '1 Warnung' : `${issues.length} Warnungen`;
    const button = el('button', {
      class: `issue-toggle${hasError ? ' has-error' : ''}`, type: 'button', 'aria-controls': details.id,
      title: issues.map((issue) => issue.text).join('\n'),
      onclick: () => {
        if (!this.openIssues.delete(id)) this.openIssues.add(id);
        update();
      }
    }, createIcon('warning'), String(issues.length));
    const update = () => {
      const isOpen = this.openIssues.has(id);
      details.hidden = !isOpen;
      row.classList.toggle('issues-open', isOpen);
      button.setAttribute('aria-expanded', String(isOpen));
      button.setAttribute('aria-label', `${count} ${isOpen ? 'ausblenden' : 'anzeigen'}`);
    };
    update();
    return button;
  }

  createIssueList(issues) {
    return el('ul', { class: 'issue-list' }, ...issues.map((issue) =>
      el('li', { class: `issue-${issue.level}` },
        el('strong', {}, issue.level === 'error' ? 'Fehler:' : 'Warnung:'), issue.text)));
  }

  describeEntry(entry) {
    return [
      this.formatDate(entry.date),
      entry.period && `Stunde ${Validator.displayPeriod(entry.period)}`,
      entry.class || entry.group,
      entry.teacher
    ].filter(Boolean).join(', ');
  }

  async deleteEntry(id) {
    const entry = this.store.findEntry(id);
    if (!entry) return;
    if (!await this.confirm('Eintrag löschen?',
      `Der Eintrag „${this.describeEntry(entry)}“ wird entfernt.`, 'Löschen')) return;
    const undo = this.store.deleteEntry(id);
    this.render();
    this.restoreEntryFocus();
    this.notify(`Der Eintrag „${this.describeEntry(entry)}“ ist gelöscht.`, 'info', {
      label: 'Rückgängig',
      run: () => {
        undo();
        this.render();
        this.notify(`Der Eintrag „${this.describeEntry(entry)}“ ist wiederhergestellt.`);
        this.restoreEntryFocus(id);
      }
    });
  }

  restoreEntryFocus(id) {
    if (!this.isFocusLost()) return;
    if (this.isViewActive('ausnahmen')) {
      document.getElementById('add-absence').focus();
      return;
    }
    const button = id && this.planContent.querySelector(`[data-edit="${CSS.escape(id)}"]`);
    (button || document.getElementById('add-entry')).focus();
  }
});
