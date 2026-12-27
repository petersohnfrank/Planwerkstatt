/* ===== Druckansicht des Plans. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.printArea = byId('print-area');
    // Inhalt, der statt des Plans gedruckt wird.
    this.printNote = null;
    byId('print-range').addEventListener('click', () => this.print());
    byId('print-plan').addEventListener('click', () => this.print());
    // Greift auch, wenn der Druck über Strg+P oder das Browsermenü startet.
    window.addEventListener('beforeprint', () => this.preparePrint());
    window.addEventListener('afterprint', () => {
      document.title = APP_NAME;
      if (this.printNote) this.printArea.replaceChildren();
      this.printNote = null;
    });
  }
}, class {
  /** Planansicht: gefilterte Auswahl. Export-Ansicht: gewählter Zeitraum. Sonst null. */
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
      return { entries: visible, title: [range, ...parts].join(', ') };
    }
    if (active === 'export') {
      const [from, to] = [this.exportFrom.value, this.exportTo.value];
      return { entries: SPH_Export.inRange(entries, from, to), title: this.describeRange(from, to) };
    }
    return null;
  }

  print() {
    if (this.getPrintJob()?.entries.length) window.print();
    else this.notify('Für diese Auswahl gibt es keine Einträge zum Drucken.', 'warning');
  }

  preparePrint() {
    if (this.printNote) {
      document.body.classList.add('print-plan');
      this.printArea.replaceChildren(...this.printNote);
      return;
    }
    const job = this.getPrintJob();
    document.body.classList.toggle('print-plan', Boolean(job));
    if (!job) return;
    // Der Seitentitel wird zum vorgeschlagenen Namen der PDF-Datei.
    document.title = 'Vertretungsplan';

    const days = new Map();
    for (const entry of job.entries) {
      const day = parseDate(entry.date).toLocaleDateString('de-DE',
        { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      days.set(day, [...(days.get(day) ?? []), entry]);
    }
    const printedAt = new Date().toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
    this.printArea.replaceChildren(
      el('h1', {}, ['Vertretungsplan', this.store.data.school.name].filter(Boolean).join(' – ')),
      el('p', {}, `${job.title} · Stand: ${printedAt}`),
      ...[...days].flatMap(([day, entries]) => [el('h2', {}, day), this.createPrintTable(day, entries)]));
    if (!job.entries.length) this.printArea.append(el('p', {}, 'Keine Einträge.'));
    else {
      this.store.addLog('Druck / PDF', `${job.title}, Einträge: ${job.entries.length}`, 'Druckdialog geöffnet');
      this.renderLog();
    }
  }

  createPrintTable(label, entries) {
    const columns = [['Stunde', 7], ['Klasse / Lerngruppe', 14], ['Lehrer', 8], ['Vertreter', 9],
      ['Fach', 8], ['Raum', 13], ['Art', 18], ['Hinweis', 23]];
    const cell = (value, secondary) => {
      const node = el('td', {}, value || '–');
      if (secondary) node.append(el('span', { class: 'secondary' }, secondary));
      return node;
    };
    const former = (value) => (value ? `statt ${value}` : '');
    const rows = entries.map((entry) => el('tr', {},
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
