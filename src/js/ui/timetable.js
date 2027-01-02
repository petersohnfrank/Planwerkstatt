/* ===== Ansicht „Stundenplan“: Pläne anlegen, kopieren, umbenennen und löschen. Die UVs stehen in courses.js. ===== */
UI.addPart({
  view: 'stundenplan',

  setup() {
    const byId = (id) => document.getElementById(id);
    this.timetableContent = byId('timetable-content');
    this.timetableSelect = byId('timetable-select');
    this.timetableDialog = byId('timetable-dialog');
    this.timetableForm = byId('timetable-form');
    // Gewählter Plan; ohne gültige Wahl erscheint der heute gültige.
    this.timetableId = null;
    // Formular: Plan, der umbenannt (id) oder kopiert wird (sourceId).
    this.editedTimetable = { id: null, sourceId: null };

    this.timetableSelect.addEventListener('change', () => {
      this.timetableId = this.timetableSelect.value;
      this.renderTimetables();
    });
    byId('copy-timetable').addEventListener('click', () => this.openTimetableForm(true));
    byId('rename-timetable').addEventListener('click', () => this.openTimetableForm(false));
    byId('delete-timetable').addEventListener('click', () => this.deleteTimetable());
    byId('list-timetables').addEventListener('click', () => byId('timetables-dialog').showModal());
    byId('timetables-close').addEventListener('click', () => byId('timetables-dialog').close());
    byId('timetable-cancel').addEventListener('click', () => this.timetableDialog.close());
    this.registerForm(this.timetableDialog, this.timetableForm, () => this.submitTimetable());
    this.timetableForm.addEventListener('input', () => this.showTimetableIssues());
    this.timetableForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitTimetable();
    });
  },

  render() {
    this.renderTimetables();
  },

  create() {
    // Ohne Plan gibt es noch nichts, dem sich eine UV hinzufügen ließe.
    if (this.getTimetable()) this.openCourse();
    else this.openTimetableForm(true);
  }
}, class {
  /** Der gewählte Plan oder null, solange es keinen gibt. */
  getTimetable() {
    const { timetables } = this.store.data;
    return this.findTimetable(this.timetableId)
      ?? Timetables.getCurrent(timetables, toIsoDate(new Date())) ?? timetables[0] ?? null;
  }

  findTimetable(id) {
    return this.store.data.timetables.find((timetable) => timetable.id === id) ?? null;
  }

  renderTimetables() {
    // Die Reihenfolge im Speicher entscheidet, welcher Plan zuletzt angelegt wurde. Sortiert wird nur die Anzeige.
    const all = this.store.data.timetables;
    const timetables = [...all].sort(Timetables.compare);
    const selected = this.getTimetable();
    this.timetableSelect.replaceChildren(...timetables.map((timetable) => el('option', { value: timetable.id }, this.describeTimetable(timetable))));
    this.timetableSelect.value = selected?.id ?? '';
    this.timetableSelect.hidden = !selected;
    document.querySelector('#copy-timetable span').textContent = selected ? 'Neu als Kopie' : 'Ersten Plan anlegen';
    document.getElementById('copy-timetable').title = selected ? 'Neuer Plan als Kopie des angezeigten' : '';
    for (const id of ['rename-timetable', 'list-timetables']) document.getElementById(id).disabled = !selected;
    const deleteButton = document.getElementById('delete-timetable');
    deleteButton.disabled = timetables.length < 2;
    deleteButton.title = timetables.length === 1 ? 'Der letzte Plan lässt sich nicht löschen.' : 'Löscht den gewählten Plan';

    this.renderCourses();
    const state = document.getElementById('timetable-state');
    if (!selected) {
      state.replaceChildren(this.createEmptyState('Noch kein Stundenplan vorhanden.',
        'Über „Ersten Plan anlegen“ beginnt der erste Plan.'));
      return;
    }
    const today = toIsoDate(new Date());
    const sameStart = Timetables.findSameStart(selected, all);
    this.timetableSelect.title = `${selected.name}: ${Timetables.describeStatus(selected, all, today)}`;
    state.replaceChildren(...(sameStart.length ? [el('p', { class: 'week-note' }, this.describeSameStart(sameStart))] : []));
    this.timetableContent.replaceChildren(this.createTable('Stundenpläne', ['Plan', 'Gültig ab', 'Status'],
      timetables.map((timetable) => {
        const status = el('td', {}, Timetables.describeStatus(timetable, all, today));
        const same = Timetables.findSameStart(timetable, all);
        if (same.length) status.append(el('span', { class: 'warning-text' }, this.describeSameStart(same)));
        const name = el('td', { class: 'key-cell' }, timetable.name);
        if (timetable === selected) name.append(el('span', { class: 'secondary' }, 'ausgewählt'));
        return el('tr', {}, name, el('td', {}, this.formatDate(timetable.validFrom)), status);
      })));
  }

  /** Zum Beispiel "Plan 2026/27 (ab 10.08.2026)". */
  describeTimetable({ name, validFrom, isDraft }) {
    const from = parseDate(validFrom)?.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const details = [isDraft && 'Entwurf', from && `ab ${from}`].filter(Boolean).join(', ');
    return details ? `${name} (${details})` : name;
  }

  describeSameStart(timetables) {
    return `Ab demselben Tag: ${timetables.map(({ name }) => `„${name}“`).join(', ')}. Es gilt der zuletzt angelegte Plan.`;
  }

  openTimetableForm(isNew) {
    const source = this.getTimetable();
    if (!isNew && !source) return;
    this.editedTimetable = { id: isNew ? null : source.id, sourceId: source?.id ?? null };
    document.getElementById('timetable-dialog-title').textContent = !isNew ? 'Plan umbenennen'
      : source ? `Neuer Plan als Kopie von „${source.name}“` : 'Ersten Plan anlegen';
    const { name, validFrom, isDraft } = this.timetableForm.elements;
    name.value = !source ? 'Stundenplan' : isNew ? `${source.name} (Kopie)` : source.name;
    validFrom.value = source ? source.validFrom : this.store.data.settings.schoolYearFrom || toIsoDate(new Date());
    // Eine Kopie soll den gültigen Plan nicht unbemerkt ablösen.
    isDraft.checked = source ? isNew || source.isDraft : false;
    this.showTimetableIssues();
    this.savedFormState = this.getFormState(this.timetableForm);
    this.timetableDialog.showModal();
    this.markEmptyDates();
    name.select();
  }

  readTimetableForm() {
    const { name, validFrom, isDraft } = this.timetableForm.elements;
    return { name: name.value.trim(), validFrom: validFrom.value, isDraft: isDraft.checked };
  }

  /** Nur Hinweise, sie verhindern das Speichern nicht. */
  showTimetableIssues() {
    const values = this.readTimetableForm();
    const fallback = this.findTimetable(this.editedTimetable.sourceId)?.validFrom;
    const same = Timetables.findSameStart({ id: this.editedTimetable.id, ...values }, this.store.data.timetables);
    const issues = [
      !values.name && 'Der Name fehlt. Gespeichert wird „Ohne Namen“.',
      !values.validFrom && (fallback ? '„Gültig ab“ fehlt. Gespeichert wird das Datum des bisherigen Plans.'
        : '„Gültig ab“ fehlt. Der Plan gilt dann nie.'),
      same.length && this.describeSameStart(same)
    ].filter(Boolean);
    // Nur bei neuem Inhalt ersetzen, sonst lesen Screenreader die Hinweise bei jedem Buchstaben vor.
    const list = document.getElementById('timetable-issues');
    if ([...list.children].map((item) => item.textContent).join('\n') === issues.join('\n')) return;
    list.replaceChildren(...issues.map((text) => el('li', {}, text)));
  }

  submitTimetable() {
    const { id, sourceId } = this.editedTimetable;
    const source = this.findTimetable(sourceId);
    const values = this.readTimetableForm();
    values.name ||= 'Ohne Namen';
    values.validFrom ||= source?.validFrom ?? '';
    const isNew = !id;
    // Der Plan kann inzwischen in einem anderen Tab gelöscht sein.
    const isMissing = sourceId && !source;
    const saved = isMissing ? null : isNew ? this.store.addTimetable(values, sourceId) : this.store.updateTimetable(id, values);
    this.timetableDialog.close();
    if (!saved) {
      this.notify(`Der Plan ist nicht mehr vorhanden und wurde nicht ${isNew ? 'kopiert' : 'geändert'}.`, 'warning');
    } else {
      this.timetableId = saved.id;
      this.notify(!isNew ? `„${saved.name}“ ist gespeichert.`
        : `„${saved.name}“ ist angelegt und ausgewählt.${source ? ' Änderungen wirken nur in diesem Plan.' : ''}`);
    }
    this.render();
    document.getElementById(isNew ? 'copy-timetable' : 'rename-timetable').focus();
  }

  async deleteTimetable() {
    const timetable = this.getTimetable();
    if (!timetable || this.store.data.timetables.length < 2) return;
    const { id, name } = timetable;
    if (!await this.confirm('Plan löschen?',
      `„${name}“ wird mit dem gesamten Inhalt gelöscht. Die anderen Pläne bleiben erhalten.`,
      'Löschen')) return;
    const undo = this.store.deleteTimetable(id);
    if (!undo) {
      this.render();
      this.notify('Der Plan ist nicht mehr vorhanden oder der letzte. Es wurde nichts gelöscht.', 'warning');
      return;
    }
    this.timetableId = null;
    this.render();
    this.timetableSelect.focus();
    this.notify(`„${name}“ ist gelöscht.`, 'info', {
      label: 'Rückgängig',
      run: () => {
        undo();
        this.timetableId = id;
        this.render();
        this.notify(`„${name}“ ist wiederhergestellt.`);
        this.timetableSelect.focus();
      }
    });
  }
});
