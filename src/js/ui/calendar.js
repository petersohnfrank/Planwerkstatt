/* ===== Ansicht „Kalender“: Termine anzeigen, filtern, bearbeiten und löschen. ===== */
UI.addPart({
  view: 'kalender',

  setup() {
    const byId = (id) => document.getElementById(id);
    this.calendarContent = byId('calendar-content');
    this.calendarFrom = byId('calendar-from');
    this.calendarTo = byId('calendar-to');
    this.calendarSearch = byId('calendar-search');
    this.calendarFree = byId('calendar-free');
    this.eventDialog = byId('event-dialog');
    this.eventForm = byId('event-form');
    this.eventId = null;
    this.clearCalendarFilters();
    this.registerForm(this.eventDialog, this.eventForm, () => this.submitEvent());

    byId('add-event').addEventListener('click', () => this.openEvent());
    const filters = byId('calendar-filters');
    filters.addEventListener('submit', (event) => event.preventDefault());
    filters.addEventListener('change', () => this.renderCalendar());
    this.calendarSearch.addEventListener('input', () => this.renderCalendar());
    byId('reset-calendar-filters').addEventListener('click', () => {
      this.clearCalendarFilters();
      this.renderCalendar();
    });
    byId('event-delete').addEventListener('click', () => {
      const id = this.eventId;
      this.eventDialog.close();
      this.deleteEvent(id);
    });
    byId('event-cancel').addEventListener('click', () => this.eventDialog.close());
    this.eventForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitEvent();
    });
    this.eventForm.addEventListener('input', ({ target }) => {
      const { from, to, kind, isFree } = this.eventForm.elements;
      if (target === from && from.value) {
        // Solange beide Tage gleich sind, wandert „Bis“ mit „Von“ mit.
        if (to.value === this.eventStart) to.value = from.value;
        this.eventStart = from.value;
      }
      if (target === isFree) this.isFreeTouched = true;
      if (target === kind && !this.isFreeTouched) isFree.checked = Calendar.isFreeKind(kind.value);
      this.updateEventForm();
    });
  },

  render() {
    this.renderCalendar();
  },

  create() {
    this.openEvent();
  }
}, class {
  /** Standard: ab heute ohne Ende. */
  clearCalendarFilters() {
    this.calendarDefaultFrom = toIsoDate(new Date());
    this.calendarFrom.value = this.calendarDefaultFrom;
    this.calendarTo.value = '';
    this.calendarSearch.value = '';
    this.calendarFree.checked = false;
    this.calendarMonth = CalendarMonth.of(new Date());
  }

  /** In der Monatsansicht gilt statt Von und Bis der angezeigte Monat. */
  getCalendarFilters() {
    const range = this.isMonthView ? CalendarMonth.getRange(this.calendarMonth)
      : { from: this.calendarFrom.value, to: this.calendarTo.value };
    return { ...range, query: this.calendarSearch.value, onlyFree: this.calendarFree.checked };
  }

  selectEvents(events) {
    return Calendar.select(events, this.getCalendarFilters());
  }

  getVisibleEvents() {
    const events = this.selectEvents([...this.store.data.events].sort(Calendar.compare));
    // Ohne gültiges Datum hat ein Termin im Monat keinen Platz.
    return this.isMonthView ? events.filter((event) => parseDate(event.from) && parseDate(event.to)) : events;
  }

  renderCalendar() {
    const today = toIsoDate(new Date());
    // Bleibt die App über Nacht offen, rückt der unveränderte Standard mit.
    if (this.calendarDefaultFrom !== today) {
      if (this.calendarFrom.value === this.calendarDefaultFrom) this.calendarFrom.value = today;
      this.calendarDefaultFrom = today;
    }
    this.renderCalendarControls();
    const all = this.store.data.events;
    if (this.isMonthView) {
      // Am Rand stehen auch Tage der Nachbarmonate, deshalb gelten hier nur Suche und „Nur unterrichtsfrei“.
      const matching = Calendar.select(all, { ...this.getCalendarFilters(), from: '', to: '' });
      const count = this.getVisibleEvents().length;
      const undated = matching.filter((event) => !parseDate(event.from) || !parseDate(event.to)).length;
      document.getElementById('calendar-count').textContent = `${count === 1 ? '1 Termin' : `${count} Termine`} im Monat`
        + (undated ? `, ${undated} ohne gültiges Datum (nur in der Liste)` : '');
      this.renderMonth(matching);
      return;
    }
    const events = this.getVisibleEvents();
    const [from, to] = [this.calendarFrom.value, this.calendarTo.value];
    document.getElementById('calendar-count').textContent = all.length
      ? `${from && to && to < from ? 'Das Enddatum liegt vor dem Anfangsdatum. ' : ''}${events.length} von ${all.length} Terminen` : '';
    if (!events.length) {
      this.calendarContent.replaceChildren(all.length
        ? this.createEmptyState('Keine Termine für diese Auswahl.', 'Zeitraum oder Suche ändern oder die Auswahl zurücksetzen.')
        : this.createEmptyState('Noch keine Termine vorhanden.',
          'Termine lassen sich einzeln hinzufügen, aus dem Schulportal importieren oder als Ferien und Feiertage abrufen.'));
      return;
    }
    const headings = ['Zeitraum', 'Titel', 'Art', 'Ort', 'Zielgruppe', 'Unterricht', 'Aktionen'];
    const months = new Map();
    for (const event of events) {
      const month = parseDate(event.from)?.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) ?? 'Ohne gültiges Datum';
      months.set(month, [...(months.get(month) ?? []), event]);
    }
    const bodies = [...months].map(([month, items]) => el('tbody', {},
      el('tr', { class: 'month-row' }, el('th', { colspan: headings.length, scope: 'rowgroup' }, month)),
      ...items.map((event) => this.createEventRow(event))));
    this.calendarContent.replaceChildren(this.createTable('Termine', headings, bodies));
  }

  createEventRow(event) {
    const title = el('td', {}, el('strong', {}, event.title || '–'));
    const details = [event.description, event.responsible && `Verantwortlich: ${event.responsible}`].filter(Boolean).join(' · ');
    if (details) title.append(el('span', { class: 'secondary' }, details));
    return el('tr', {},
      el('td', {}, Calendar.describeSpan(event)), title,
      el('td', {}, event.kind || '–'), el('td', {}, event.place || '–'), el('td', {}, event.audience || '–'),
      el('td', {}, event.isFree ? el('span', { class: 'free-badge' }, 'unterrichtsfrei') : 'findet statt'),
      this.createRowActions(event.id, `Termin ${event.title}`, () => this.openEvent(event.id),
        () => this.deleteEvent(event.id), () => this.openEvent(event.id, true)));
  }

  /** isCopy: Das Formular übernimmt die Angaben, gespeichert wird ein neuer Termin. date: Tag für einen neuen Termin. */
  openEvent(id = null, isCopy = false, date = toIsoDate(new Date())) {
    const event = id ? this.store.find('events', id) : null;
    if (id && !event) return;
    const values = event ?? CalendarImport.createEvent({ from: date, to: date });
    this.eventId = isCopy ? null : id;
    this.eventStart = values.from;
    this.isFreeTouched = Boolean(event);
    document.getElementById('event-title-text').textContent = `Termin ${isCopy ? 'kopieren' : id ? 'bearbeiten' : 'hinzufügen'}`;
    const { elements } = this.eventForm;
    for (const key of Calendar.KEYS) elements[key].value = values[key] ?? '';
    elements.isFree.checked = values.isFree;
    elements.mode.value = values.periodFrom || values.periodTo ? 'period' : values.timeFrom || values.timeTo ? 'time' : 'day';
    const kinds = new Set([...Calendar.FREE_KINDS, 'Konferenz', ...this.store.data.events.map(({ kind }) => kind)].filter(Boolean));
    document.getElementById('event-kinds').replaceChildren(...[...kinds].sort(compareText).map((value) => el('option', { value })));
    document.getElementById('event-teachers').replaceChildren(...this.store.sorted('teachers').map(({ short, lastName }) =>
      el('option', { value: short, label: lastName ? `${short} – ${lastName}` : null })));
    document.getElementById('event-delete').hidden = !this.eventId;
    this.updateEventForm();
    this.savedFormState = this.getFormState(this.eventForm);
    this.eventDialog.showModal();
    elements.title.focus();
  }

  /** Zeigt die Felder zur gewählten Zeitangabe und hebt frühere Eingabefehler auf. */
  updateEventForm() {
    const { mode, title, to, periodTo, timeTo, isFree } = this.eventForm.elements;
    for (const input of [title, to, periodTo, timeTo]) input.setCustomValidity('');
    for (const row of this.eventForm.querySelectorAll('[data-mode]')) {
      row.hidden = row.dataset.mode !== mode.value;
      for (const input of row.querySelectorAll('input')) input.disabled = row.hidden;
    }
    const hasTimes = this.store.data.periods.some(({ start, end }) => start && end);
    document.getElementById('event-free-hint').textContent = isFree.checked && mode.value === 'time' && !hasTimes
      ? 'Ohne Uhrzeiten in der Stundentafel (Stammdaten) kann die App nicht erkennen, welche Stunden frei sind. Besser „Von Stunde bis Stunde“ wählen.'
      : 'Gilt für die ganze Schule: Für diese Zeit ist keine Vertretung nötig.';
  }

  submitEvent() {
    const { elements } = this.eventForm;
    // Felder der nicht gewählten Zeitangabe sind abgeschaltet und zählen als leer.
    const values = Object.fromEntries(Calendar.KEYS.map((key) =>
      [key, elements[key].disabled ? '' : elements[key].value.trim()]));
    values.isFree = elements.isFree.checked;
    if (!values.to && !elements.to.validity.badInput) values.to = values.from;
    elements.title.setCustomValidity(values.title ? '' : 'Bitte einen Titel angeben.');
    elements.to.setCustomValidity(values.to && values.to < values.from ? 'Das Ende liegt vor dem Beginn.' : '');
    const isOneDay = values.from === values.to;
    elements.periodTo.setCustomValidity(isOneDay && values.periodFrom && values.periodTo
      && Number(values.periodTo) < Number(values.periodFrom) ? 'Die Stunde liegt vor dem Beginn.' : '');
    elements.timeTo.setCustomValidity(isOneDay && values.timeFrom && values.timeTo
      && values.timeTo < values.timeFrom ? 'Die Uhrzeit liegt vor dem Beginn.' : '');
    if (!this.eventForm.reportValidity()) return;
    const saved = this.store.saveItem('events', values, this.eventId);
    this.eventDialog.close();
    this.render();
    this.focusEvent(saved.id);
    if (!this.selectEvents([saved]).length) {
      this.notify('Der Termin ist gespeichert, liegt aber außerhalb des Zeitraums oder der Filter.', 'info', {
        label: 'Anzeigen',
        run: () => {
          this.clearCalendarFilters();
          if (saved.to < this.calendarFrom.value) this.calendarFrom.value = saved.from;
          this.calendarMonth = saved.from.slice(0, 7);
          this.renderCalendar();
          this.focusEvent(saved.id);
        }
      });
    }
  }

  focusEvent(id) {
    (this.calendarContent.querySelector(`[data-edit="${CSS.escape(id)}"]`) || document.getElementById('add-event')).focus();
  }

  async deleteEvent(id) {
    const event = this.store.find('events', id);
    if (!event) return;
    const label = `${event.title}, ${Calendar.describeSpan(event)}`;
    if (!await this.confirm('Termin löschen?', `„${label}“ wird entfernt.`, 'Löschen')) return;
    const undo = this.store.deleteEvent(id);
    this.render();
    document.getElementById('add-event').focus();
    this.notify(`Der Termin „${label}“ ist gelöscht.`, 'info', {
      label: 'Rückgängig',
      run: () => {
        undo();
        this.render();
        this.notify(`Der Termin „${label}“ ist wiederhergestellt.`);
        this.focusEvent(id);
      }
    });
  }
});
