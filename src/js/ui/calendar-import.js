/* ===== Kalender: Termine aus dem Schulportal importieren, Ferien und Feiertage abrufen. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.eventImportDialog = byId('event-import-dialog');
    this.holidaysDialog = byId('holidays-dialog');
    this.holidaysForm = byId('holidays-form');
    this.holidaysRequest = 0;
    byId('import-events').addEventListener('click', () =>
      this.pickFile('.csv,.xlsx,text/csv', (file) => this.importEventsFile(file)));
    byId('fetch-holidays').addEventListener('click', () => this.openHolidays());
    byId('holidays-state').append(...Object.entries(Holidays.STATES).map(([value, name]) => el('option', { value }, name)));
    byId('holidays-cancel').addEventListener('click', () => this.holidaysDialog.close());
    // Eine Antwort nach dem Schließen wird nicht mehr verwendet.
    this.holidaysDialog.addEventListener('close', () => { this.holidaysRequest++; });
    this.holidaysForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.fetchHolidays();
    });
  }
}, class {
  async importEventsFile(file) {
    const tables = await GroupImport.readTables(await file.arrayBuffer(), () => this.readText(file));
    const { events, skipped } = CalendarImport.read(tables);
    await this.reviewEvents(events, `„${file.name}“`,
      skipped ? `Nicht lesbare Zeilen (Titel, Datum oder Uhrzeit fehlt oder ist ungültig): ${skipped}.` : '');
  }

  openHolidays() {
    const { state, year } = this.holidaysForm.elements;
    const saved = this.store.data.school.state;
    state.value = Object.hasOwn(Holidays.STATES, saved) ? saved : Holidays.DEFAULT_STATE;
    year.replaceChildren(...Holidays.getSchoolYears().map((value) =>
      el('option', { value }, `${value}/${String(value + 1).slice(-2)}`)));
    this.setHolidaysBusy(false);
    this.holidaysDialog.showModal();
  }

  setHolidaysBusy(isBusy, problem = '') {
    const button = document.getElementById('holidays-ok');
    button.disabled = isBusy;
    button.textContent = isBusy ? 'Wird abgerufen …' : 'Abrufen';
    const text = document.getElementById('holidays-problem');
    text.hidden = !problem;
    text.textContent = problem;
  }

  async fetchHolidays() {
    const { state, year } = this.holidaysForm.elements;
    const [stateValue, yearValue] = [state.value, Number(year.value)];
    const request = ++this.holidaysRequest;
    this.setHolidaysBusy(true);
    let result;
    try {
      result = await Holidays.fetch(stateValue, yearValue);
    } catch (error) {
      if (request === this.holidaysRequest) this.setHolidaysBusy(false, error.message);
      return;
    }
    if (request !== this.holidaysRequest) return;
    if (!result.events.length) {
      this.setHolidaysBusy(false, 'Für dieses Schuljahr sind noch keine Daten vorhanden.');
      return;
    }
    if (this.store.data.school.state !== stateValue) this.store.updateSchool('state', stateValue);
    this.holidaysDialog.close();
    const label = `Ferien und Feiertage ${Holidays.STATES[stateValue]} ${yearValue}/${String(yearValue + 1).slice(-2)}`;
    await this.reviewEvents(result.events, label,
      result.hasSchoolHolidays ? '' : 'Ferien sind für dieses Schuljahr noch nicht verfügbar, nur Feiertage.');
  }

  /** Zeigt die Vorschau und übernimmt die gewählten Termine. */
  async reviewEvents(events, source, hint) {
    const { items, known } = CalendarImport.plan(this.store.data.events, events);
    const knownText = known ? `Schon vorhanden und übersprungen: ${known}.` : '';
    if (!items.length) {
      this.notify([`${source}: Keine neuen Termine.`, knownText, hint].filter(Boolean).join(' '), hint ? 'warning' : 'info');
      return;
    }
    const choices = await this.askEventImport(items, [`${source}.`, knownText, hint].filter(Boolean).join(' '));
    if (!choices?.length) return;
    const undo = CalendarImport.apply(this.store, choices);
    this.render();
    const count = (state) => choices.filter(({ item }) => item.state === state).length;
    const changed = count('changed') + count('free');
    this.notify(`${source}: ${count('new')} neu${changed ? `, ${changed} geändert` : ''}${known ? `, ${known} schon vorhanden` : ''}.`, 'info', {
      label: 'Rückgängig',
      run: () => {
        const isRestored = undo();
        this.render();
        if (isRestored) this.notify('Die Übernahme der Termine ist rückgängig gemacht.');
        else this.notify('Termine wurden inzwischen geändert. Die Übernahme lässt sich nicht mehr rückgängig machen.', 'warning');
        document.getElementById('add-event').focus();
      }
    });
  }

  /** Rückgabe: [{ item, isFree }] der angekreuzten Termine oder null nach Abbruch. */
  askEventImport(items, text) {
    const createBox = (label, checked) => {
      const box = el('input', { type: 'checkbox', 'aria-label': label });
      box.checked = checked;
      return box;
    };
    const rows = items.map((item) => {
      const { event, state, existing, isSelected } = item;
      const note = state === 'changed' ? `Möglicherweise geändert, bisher: ${Calendar.describeSpan(existing)}`
        : state === 'free' ? 'Vorhanden, wird als unterrichtsfrei gekennzeichnet'
          : event.isLocal ? 'Gilt nicht im ganzen Bundesland oder nicht ganztägig' : '';
      const take = createBox(`${event.title} übernehmen`, isSelected);
      const free = createBox(`${event.title} ist unterrichtsfrei`, event.isFree);
      if (state === 'changed') free.checked = existing.isFree || event.isFree;
      free.disabled = state === 'free';
      const title = el('td', {}, event.title);
      if (note) title.append(el('span', { class: 'secondary' }, note));
      return { item, take, free, row: el('tr', {}, el('td', {}, take), el('td', {}, Calendar.describeSpan(event)), title,
        el('td', {}, event.kind || '–'), el('td', {}, free)) };
    });
    const all = createBox('Alle Termine übernehmen', false);
    const okButton = document.getElementById('event-import-ok');
    const update = () => {
      const count = rows.filter(({ take }) => take.checked).length;
      all.checked = count === rows.length;
      all.indeterminate = count > 0 && count < rows.length;
      okButton.textContent = `Übernehmen (${count})`;
      okButton.disabled = !count;
    };
    all.addEventListener('change', () => {
      for (const { take } of rows) take.checked = all.checked;
      update();
    });
    const list = document.getElementById('event-import-list');
    list.replaceChildren(this.createTable('Termine zum Übernehmen',
      [all, 'Zeitraum', 'Titel', 'Art', 'Unterrichtsfrei'], rows.map(({ row }) => row)));
    list.onchange = update;
    update();
    document.getElementById('event-import-text').textContent = text;
    const dialog = this.eventImportDialog;
    dialog.returnValue = '';
    dialog.showModal();
    return new Promise((resolve) => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'
        ? rows.filter(({ take }) => take.checked).map(({ item, free }) => ({ item, isFree: free.checked })) : null), { once: true });
    });
  }
});
