/* ===== Kalender: Umschalten zwischen Liste und Monat, Monatsansicht und Ausdruck. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.calendarMonth = CalendarMonth.of(new Date());
    for (const view of Store.CALENDAR_VIEWS) {
      byId(`calendar-view-${view}`).addEventListener('click', () => {
        this.store.setCalendarView(view);
        this.renderCalendar();
      });
    }
    byId('month-back').addEventListener('click', () => this.showMonth(CalendarMonth.shift(this.calendarMonth, -1)));
    byId('month-next').addEventListener('click', () => this.showMonth(CalendarMonth.shift(this.calendarMonth, 1)));
    byId('month-today').addEventListener('click', () => this.showMonth(CalendarMonth.of(new Date())));
    byId('print-calendar').addEventListener('click', () => {
      if (this.getVisibleEvents().length || this.isMonthView) window.print();
      else this.notify('Für diese Auswahl gibt es keine Termine zum Drucken.', 'warning');
    });
  }
}, class {
  get isMonthView() {
    return this.store.calendarView === 'month';
  }

  showMonth(month) {
    this.calendarMonth = month;
    this.renderCalendar();
  }

  /** Zeigt die zur Ansicht passenden Bedienelemente. */
  renderCalendarControls() {
    for (const view of Store.CALENDAR_VIEWS) {
      document.getElementById(`calendar-view-${view}`).setAttribute('aria-pressed', String(this.store.calendarView === view));
    }
    document.getElementById('calendar-range').hidden = this.isMonthView;
    document.getElementById('month-nav').hidden = !this.isMonthView;
    document.getElementById('month-title').textContent = CalendarMonth.describe(this.calendarMonth);
  }

  renderMonth(events) {
    // Beim Neuaufbau soll der Fokus auf dem Tag bleiben.
    const focused = this.calendarContent.contains(document.activeElement) ? document.activeElement.dataset.addDay : null;
    this.calendarContent.replaceChildren(this.createMonthTable(events, true));
    if (focused) this.calendarContent.querySelector(`[data-add-day="${focused}"]`)?.focus();
  }

  /** isInteractive: mit Buttons zum Bearbeiten und Hinzufügen; im Ausdruck nur Text. */
  createMonthTable(events, isInteractive) {
    const today = toIsoDate(new Date());
    const freeTimes = this.store.getFreeTimes();
    const { schoolDays } = this.store.data.settings;
    const createDay = ({ date, isInMonth, events: dayEvents }) => {
      const day = parseDate(date);
      const label = day.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
      const isToday = isInteractive && date === today;
      const className = [!isInMonth && 'other-month', freeTimes.getDay(date)?.isAllDay && 'free-day',
        isToday && 'is-today', !isSchoolDay(day, schoolDays) && 'no-school'].filter(Boolean).join(' ');
      const number = el('time', { datetime: date, 'aria-label': `${isToday ? 'Heute, ' : ''}${label}` }, String(day.getDate()));
      const head = el('div', { class: 'day-head' }, number);
      if (isInteractive) {
        head.append(el('button', {
          class: 'btn day-add', type: 'button', 'data-add-day': date, title: 'Termin hinzufügen',
          'aria-label': `Termin am ${label} hinzufügen`, onclick: () => this.openEvent(null, false, date)
        }, createIcon('add')));
      }
      return el('td', { class: className || null }, head, ...dayEvents.map((event) => this.createMonthEvent(event, date, isInteractive)));
    };
    const headings = ['KW', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
    const table = el('table', { class: 'month-table', 'aria-label': `Termine im ${CalendarMonth.describe(this.calendarMonth)}` },
      el('thead', {}, el('tr', {}, ...headings.map((text) => el('th', { scope: 'col' }, text)))),
      el('tbody', {}, ...CalendarMonth.getWeeks(this.calendarMonth, events).map(({ number, days }) =>
        el('tr', {}, el('th', { scope: 'row' }, String(number)), ...days.map(createDay)))));
    return isInteractive ? el('div', { class: 'table-wrap' }, table) : table;
  }

  createMonthEvent(event, date, isInteractive) {
    const time = CalendarMonth.describeTime(event, date);
    const className = `month-event${event.isFree ? ' is-free' : ''}`;
    const content = [...(time ? [el('span', { class: 'month-time' }, time), ' '] : []), event.title || '–'];
    if (!isInteractive) return el('div', { class: className }, ...content, event.isFree ? ' (frei)' : '');
    const details = [event.title, Calendar.describeSpan(event), event.isFree && 'unterrichtsfrei', event.place, event.description]
      .filter(Boolean);
    return el('button', {
      class: className, type: 'button', 'data-edit': event.id, title: details.join('\n'),
      'aria-label': `Termin bearbeiten: ${details.join(', ')}`, onclick: () => this.openEvent(event.id)
    }, ...content);
  }

  /** Baut den Ausdruck des Kalenders auf: Monatsblatt oder Liste, wie gerade angezeigt. */
  prepareCalendarPrint() {
    const events = this.getVisibleEvents();
    const { from, to, query, onlyFree } = this.getCalendarFilters();
    const filters = [query.trim() && `Suche „${query.trim()}“`, onlyFree && 'nur unterrichtsfrei'].filter(Boolean);
    const title = [this.isMonthView ? CalendarMonth.describe(this.calendarMonth) : this.describeRange(from, to), ...filters].join(', ');
    const printedAt = new Date().toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
    // Der Seitentitel wird zum vorgeschlagenen Namen der PDF-Datei.
    document.title = this.isMonthView ? `Kalender ${CalendarMonth.describe(this.calendarMonth)}` : 'Kalender';
    this.printArea.replaceChildren(
      el('h1', {}, ['Kalender', this.store.data.school.name].filter(Boolean).join(' – ')),
      el('p', {}, `${title} · Stand: ${printedAt}`),
      this.isMonthView ? this.createMonthTable(events, false) : this.createEventPrintTable(events));
    this.store.addLog('Druck / PDF', `Kalender, ${title}, Termine: ${events.length}`, 'Druckdialog geöffnet');
    this.renderLog();
  }

  createEventPrintTable(events) {
    if (!events.length) return el('p', {}, 'Keine Termine.');
    const columns = [['Zeitraum', 27], ['Titel', 31], ['Art', 12], ['Ort', 12], ['Zielgruppe', 18]];
    return el('table', { 'aria-label': 'Termine' },
      el('thead', {}, el('tr', {}, ...columns.map(([text, width]) => el('th', { scope: 'col', style: `width:${width}%` }, text)))),
      el('tbody', {}, ...events.map((event) => {
        const title = el('td', {}, el('strong', {}, event.title || '–'));
        const details = [event.isFree && 'unterrichtsfrei', event.description].filter(Boolean).join(' · ');
        if (details) title.append(el('span', { class: 'secondary' }, details));
        return el('tr', {}, el('td', {}, Calendar.describeSpan(event)), title,
          ...[event.kind, event.place, event.audience].map((text) => el('td', {}, text || '–')));
      })));
  }
});
