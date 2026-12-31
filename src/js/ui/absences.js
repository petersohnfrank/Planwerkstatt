/* ===== Ansicht „Ausnahmen“: Erfassung und Abgleich mit dem Plan. ===== */
UI.addPart({
  view: 'ausnahmen',

  setup() {
    const byId = (id) => document.getElementById(id);
    this.absencesContent = byId('absences-content');
    this.absencesFrom = byId('absences-from');
    this.absencesTo = byId('absences-to');
    this.absencesCount = byId('absences-count');
    this.absenceSelection = this.createSelection({
      content: this.absencesContent,
      countLabel: (count) => this.countAbsences(count),
      onClear: () => byId('add-absence').focus(),
      onDelete: () => this.deleteSelectedAbsences()
    });
    this.absencesContent.after(this.absenceSelection.bar);
    this.clearAbsenceFilters();
    this.absenceDialog = byId('absence-dialog');
    this.absenceForm = byId('absence-form');
    this.absenceId = null;
    this.registerForm(this.absenceDialog, this.absenceForm, () => this.submitAbsence());

    byId('add-absence').addEventListener('click', () => this.openAbsence());
    const filters = byId('absence-filters');
    filters.addEventListener('submit', (event) => event.preventDefault());
    filters.addEventListener('change', () => this.renderAbsences());
    byId('reset-absence-filters').addEventListener('click', () => {
      this.clearAbsenceFilters();
      this.renderAbsences();
    });
    byId('absence-type').append(...Object.entries(Absences.TYPES).map(([value, { label }]) =>
      el('option', { value }, label)));
    byId('absence-cancel').addEventListener('click', () => this.absenceDialog.close());
    this.absenceForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitAbsence();
    });
    this.absenceForm.addEventListener('input', (event) => {
      if (event.target.name === 'from') this.followAbsenceStart();
      this.updateAbsenceForm();
      const { note, type } = this.absenceForm.elements;
      if ([note, type].includes(event.target)) this.clearAdoptButtons(note);
      if (event.target === type) this.offerAbsenceNote();
    });
    byId('absence-note').addEventListener('focusout', () => this.offerAbsenceNote());
  },

  render() {
    this.renderAbsences();
  },

  create() {
    this.openAbsence();
  }
}, class {
  /** Standard: ab heute ohne Ende, damit auch spätere Ausnahmen auffallen. */
  clearAbsenceFilters() {
    this.absencesDefaultFrom = toIsoDate(new Date());
    this.absencesFrom.value = this.absencesDefaultFrom;
    this.absencesTo.value = '';
  }

  isAbsenceVisible(absence) {
    return Absences.isInRange(absence, this.absencesFrom.value, this.absencesTo.value);
  }

  /** Erweitert den Zeitraum gerade so weit, dass die Ausnahme erscheint. */
  revealAbsence(absence) {
    const [from, to] = [this.absencesFrom, this.absencesTo];
    if (from.value && absence.to < from.value) from.value = absence.from;
    if (to.value && absence.from > to.value) to.value = absence.to;
    this.renderAbsences();
  }

  renderAbsences() {
    const today = toIsoDate(new Date());
    // Bleibt die App über Nacht offen, rückt der unveränderte Standard mit.
    if (this.absencesDefaultFrom !== today) {
      if (this.absencesFrom.value === this.absencesDefaultFrom) this.absencesFrom.value = today;
      this.absencesDefaultFrom = today;
    }
    const all = [...this.store.data.absences].sort((a, b) => compareText(a.from, b.from)
      || compareText(a.to, b.to) || compareText(a.name, b.name));
    const absences = all.filter((absence) => this.isAbsenceVisible(absence));
    const freeTimes = this.store.getFreeTimes();
    const [from, to] = [this.absencesFrom.value, this.absencesTo.value];
    const outside = all.length - absences.length;
    this.absencesCount.textContent = all.length ? [
      from && to && to < from && 'Das Enddatum liegt vor dem Anfangsdatum.',
      `${absences.length} von ${all.length} Ausnahmen.`,
      outside && `Außerhalb des Zeitraums: ${outside}.`
    ].filter(Boolean).join(' ') : '';
    if (!absences.length) {
      this.absencesContent.replaceChildren(all.length
        ? this.createEmptyState('Keine Ausnahmen in diesem Zeitraum.', 'Zeitraum ändern oder zurücksetzen.')
        : this.createEmptyState('Noch keine Ausnahmen vorhanden.',
          'Über „Ausnahme hinzufügen“ lassen sich Lehrkräfte, Klassen und Räume erfassen.'));
      this.absenceSelection.show([]);
      return;
    }
    const rows = absences.map((absence) => {
      const type = Absences.TYPES[absence.type].label;
      const label = `Ausnahme ${type} ${absence.name}`;
      return el('tr', {},
        this.createSelectCell(absence.id, `${label}, ${Absences.describeSpan(absence)}`),
        el('td', {}, `${type} `, el('strong', {}, absence.name || '–')),
        el('td', {}, Absences.describeSpan(absence)),
        el('td', {}, absence.note || '–'),
        this.createAbsenceCheck(absence, today, freeTimes),
        this.createRowActions(absence.id, label,
          () => this.openAbsence(absence.id), () => this.deleteAbsence(absence.id)));
    });
    this.absencesContent.replaceChildren(this.createTable('Ausnahmen',
      [this.createSelectBox(absences.map((absence) => absence.id), 'Alle angezeigten Ausnahmen markieren'),
        'Wer oder was', 'Zeitraum', 'Bemerkung', 'Abgleich mit dem Plan', 'Aktionen'], rows));
    this.absenceSelection.show(absences);
  }

  createAbsenceCheck(absence, today, freeTimes) {
    const MAX_CHIPS = 10;
    const { entries } = this.store.data;
    const handled = entries.filter((entry) => Absences.isHandledBy(absence, entry));
    const days = Absences.getDays(absence, today, this.store.data.settings.schoolDays).map((date) =>
      ({ date, count: handled.filter((entry) => entry.date === date).length, free: freeTimes.checkAbsence(absence, date) }));
    // Unterrichtsfreie Tage brauchen keine Vertretung und zählen nicht mit.
    const needed = days.filter((day) => !day.free?.isFree);
    const open = needed.filter((day) => !day.count).length;
    const conflicts = entries.filter((entry) => Absences.findConflict(absence, entry)).length;
    const cell = el('div', { class: 'plan-check' }, el('span', {}, open ? `Tage ohne Eintrag: ${open} von ${needed.length}`
      : needed.length || !days.length ? 'Für jeden Tag gibt es Einträge.' : 'Unterrichtsfrei, keine Vertretung nötig.'));
    if (conflicts) {
      cell.append(el('span', { class: 'warning-text' },
        `Trotzdem eingeplant: ${conflicts === 1 ? '1 Eintrag' : `${conflicts} Einträge`}. Siehe Warnungen im Plan.`));
    }
    const formatDay = (date) => parseDate(date).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
    // Aufeinanderfolgende freie Tage stehen zusammen, sonst verdrängen Ferien die offenen Tage.
    const chips = [];
    for (const day of days) {
      const last = chips.at(-1);
      const isFree = Boolean(day.free?.isFree) && !day.count;
      if (isFree && last?.isFree && last.free.text === day.free.text) last.end = day.date;
      else chips.push({ ...day, isFree, end: day.date });
    }
    const shown = chips.slice(0, MAX_CHIPS);
    cell.append(el('div', { class: 'day-chips' }, ...shown.map(({ date, end, count, free, isFree }) => {
      const label = formatDay(date);
      if (isFree) {
        return el('span', { class: 'free-badge' }, `${label}${end === date ? '' : ` bis ${formatDay(end)}`} frei: ${free.text}`);
      }
      const state = `${count === 0 ? 'kein Eintrag' : count === 1 ? '1 Eintrag' : `${count} Einträge`}${free ? `, frei: ${free.text}` : ''}`;
      return el('button', {
        class: `btn${count ? '' : ' day-open'}`, type: 'button', 'data-day': date,
        title: `${state}, neuen Eintrag anlegen`, 'aria-label': `${label}: ${state}, neuen Eintrag anlegen`,
        onclick: () => this.openEntry(null, Absences.createDefaults(absence, date))
      }, `${label} ${count ? `(${count})` : 'offen'}${free ? `, frei ${free.text}` : ''}`);
    })));
    if (chips.length > MAX_CHIPS) {
      const hidden = days.filter(({ date }) => date > shown.at(-1).end).length;
      cell.append(el('p', { class: 'hint' }, `und ${hidden} weitere Schultage`));
    }
    return el('td', { class: 'check-cell' }, cell);
  }

  openAbsence(id = null) {
    const absence = id ? this.store.find('absences', id) : null;
    if (id && !absence) return;
    this.absenceId = id;
    document.getElementById('absence-title').textContent = `Ausnahme ${id ? 'bearbeiten' : 'hinzufügen'}`;
    const values = absence ?? { type: 'teacher', from: toIsoDate(new Date()), to: toIsoDate(new Date()) };
    for (const key of ['type', 'name', 'from', 'to', 'periodFrom', 'periodTo', 'note']) {
      this.absenceForm.elements[key].value = values[key] ?? '';
    }
    this.absenceStart = values.from;
    this.clearAdoptButtons(this.absenceForm.elements.note);
    document.getElementById('absence-note-status').textContent = '';
    this.updateAbsenceForm();
    this.savedFormState = this.getFormState(this.absenceForm);
    this.absenceDialog.showModal();
    document.getElementById(id ? 'absence-name' : 'absence-type').focus();
  }

  /** Solange beide Tage gleich sind, wandert „Bis“ mit „Von“ mit. */
  followAbsenceStart() {
    const { from, to } = this.absenceForm.elements;
    // Halb eingetippte Daten sind leer.
    if (!from.value) return;
    if (to.value === this.absenceStart) to.value = from.value;
    this.absenceStart = from.value;
  }

  /** Passt Beschriftung, Vorschläge und Hinweis an; hebt frühere Eingabefehler auf. */
  updateAbsenceForm() {
    const { type, name, to, periodTo } = this.absenceForm.elements;
    const { nameLabel, list } = Absences.TYPES[type.value];
    for (const input of [to, periodTo]) input.setCustomValidity('');
    document.getElementById('absence-name-label').textContent = `${nameLabel} (Pflichtfeld)`;
    const { key } = LISTS[list];
    const items = this.store.sorted(list);
    document.getElementById('absence-names').replaceChildren(...items.map((item) => {
      const fullName = [item.lastName, item.firstName].filter(Boolean).join(', ');
      return el('option', { value: item[key], label: fullName ? `${item[key]} – ${fullName}` : null });
    }));
    document.getElementById('absence-notes').replaceChildren(
      ...this.store.getAbsenceNotes(type.value).map((value) => el('option', { value })));
    const known = new Set(items.map((item) => item[key].toLowerCase()));
    const unknown = splitList(name.value).filter((value) => !known.has(value.toLowerCase()));
    const hint = unknown.length ? `Nicht in den Stammdaten: ${unknown.join(', ')}`
      : 'Mehrere durch Komma trennen';
    document.getElementById('absence-name-hint').textContent = hint;
  }

  /** Bietet eine neue Bemerkung als Vorlage für Lehrkraft, Klasse oder Raum an. */
  offerAbsenceNote() {
    const { note, type } = this.absenceForm.elements;
    const row = note.parentElement;
    // Vorhandenen Button nicht ersetzen, sonst ginge der Klick darauf verloren.
    if (row.querySelector('.btn')) return;
    this.clearAdoptButtons(note);
    const text = note.value.trim();
    const isKnown = this.store.getAbsenceNotes(type.value)
      .some((value) => value.toLowerCase() === text.toLowerCase());
    if (!text || isKnown) return;
    const status = document.getElementById('absence-note-status');
    const { label } = Absences.TYPES[type.value];
    const title = `„${text}“ als Bemerkungsvorlage für ${label} übernehmen`;
    row.append(el('button', {
      class: 'btn btn-icon', type: 'button', title, 'aria-label': title,
      onclick: () => {
        this.store.adoptAbsenceNote(text, type.value);
        this.clearAdoptButtons(note);
        this.updateAbsenceForm();
        const done = `„${text}“ ist eine Bemerkungsvorlage für ${label}.`;
        row.append(el('span', { class: 'adopt-done', title: done }, createIcon('done')));
        status.textContent = done;
        note.focus();
      }
    }, createIcon('adopt')));
    status.textContent = 'Noch keine Bemerkungsvorlage.';
  }

  submitAbsence() {
    const { elements } = this.absenceForm;
    const values = Object.fromEntries(['type', 'name', 'from', 'to', 'periodFrom', 'periodTo', 'note']
      .map((key) => [key, elements[key].value.trim()]));
    if (!values.to && !elements.to.validity.badInput) values.to = values.from;
    elements.to.setCustomValidity(values.to && values.to < values.from ? 'Das Ende liegt vor dem Beginn.' : '');
    const isReversed = values.from === values.to && values.periodFrom && values.periodTo
      && Number(values.periodTo) < Number(values.periodFrom);
    elements.periodTo.setCustomValidity(isReversed ? 'Die Stunde liegt vor dem Beginn.' : '');
    elements.name.setCustomValidity('');
    if (!values.name) elements.name.value = '';
    if (!this.absenceForm.reportValidity()) return;
    const saved = this.store.saveItem('absences', values, this.absenceId);
    this.absenceDialog.close();
    // Aus anderen Ansichten geht es zu den Ausnahmen. Ohne hashchange, das sonst neu aufbaut und den Fokus nimmt.
    if (!this.isViewActive('ausnahmen')) history.pushState(null, '', '#ausnahmen');
    this.render();
    this.focusAbsence(saved.id);
    if (!this.isAbsenceVisible(saved)) {
      this.notify('Die Ausnahme ist gespeichert, liegt aber außerhalb des angezeigten Zeitraums.', 'info', {
        label: 'Anzeigen',
        run: () => {
          this.revealAbsence(saved);
          this.focusAbsence(saved.id);
        }
      });
    }
  }

  focusAbsence(id) {
    (this.absencesContent.querySelector(`[data-edit="${CSS.escape(id)}"]`)
      || document.getElementById('add-absence')).focus();
  }

  countAbsences(count) {
    return count === 1 ? '1 Ausnahme' : `${count} Ausnahmen`;
  }

  async deleteSelectedAbsences() {
    const absences = this.absenceSelection.getItems();
    if (!absences.length) return;
    const label = this.countAbsences(absences.length);
    const names = absences.map((absence) => `${absence.name}, ${Absences.describeSpan(absence)}`);
    if (!await this.confirm(`${label} löschen?`,
      `Entfernt werden: ${this.summarize(names)}. Planeinträge bleiben erhalten.`, 'Löschen')) return;
    const undo = this.store.deleteAbsences(absences.map((absence) => absence.id));
    this.render();
    document.getElementById('add-absence').focus();
    this.notify(`${label} gelöscht.`, 'info', {
      label: 'Rückgängig',
      run: () => {
        undo();
        this.render();
        this.notify(`${label} wiederhergestellt.`);
        this.focusAbsence(absences[0].id);
      }
    });
  }

  async deleteAbsence(id) {
    const absence = this.store.find('absences', id);
    if (!absence) return;
    const label = `${Absences.TYPES[absence.type].label} ${absence.name}, ${Absences.describeSpan(absence)}`;
    if (!await this.confirm('Ausnahme löschen?',
      `„${label}“ wird entfernt. Planeinträge bleiben erhalten.`, 'Löschen')) return;
    const undo = this.store.deleteAbsence(id);
    this.render();
    document.getElementById('add-absence').focus();
    this.notify(`Die Ausnahme „${label}“ ist gelöscht.`, 'info', {
      label: 'Rückgängig',
      run: () => {
        undo();
        this.render();
        this.notify(`Die Ausnahme „${label}“ ist wiederhergestellt.`);
        this.focusAbsence(id);
      }
    });
  }
});
