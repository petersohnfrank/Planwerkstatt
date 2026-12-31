/* ===== Formular für Planeinträge mit Vorschlägen, Warnungen und Übernahme in die Stammdaten. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.entryDialog = byId('entry-dialog');
    this.entryForm = byId('entry-form');
    this.entryFields = byId('entry-fields');
    this.entryNotices = byId('entry-notices');
    this.entryIssueBox = byId('entry-issues');
    this.adoptStatus = byId('adopt-status');
    this.entryEditing = null;
    this.entryTouched = new Set();
    this.lastEntryDate = '';
    this.registerForm(this.entryDialog, this.entryForm, () => this.submitEntry(false));

    this.entryForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitEntry(false);
    });
    this.entryForm.addEventListener('input', (event) => {
      this.updateEntryIssues();
      if (event.target.name === 'teacher') this.updateGroupSuggestions();
      // Während der Eingabe gelten die Übernahme-Buttons nicht mehr.
      if (ADOPTABLE_FIELDS[event.target.name]) this.clearAdoptButtons(event.target);
    });
    this.entryFields.addEventListener('focusout', (event) => {
      this.entryTouched.add(event.target.name);
      // Beim Wechsel zur Mehrfachauswahl desselben Felds noch nichts einblenden, sonst verrutscht deren Button.
      const isLeft = !event.target.closest('.field')?.querySelector('.picker-toggle')?.contains(event.relatedTarget);
      if (ADOPTABLE_FIELDS[event.target.name] && isLeft) this.offerAdoption(event.target);
      // Erst nach dem Klick aktualisieren, damit Buttons nicht unter dem Zeiger verrutschen.
      setTimeout(() => { if (this.entryDialog.open) this.updateEntryIssues(); }, 200);
    });
    byId('entry-next').addEventListener('click', () => this.submitEntry(true));
    byId('entry-cancel').addEventListener('click', () => this.entryDialog.close());
    this.entryDialog.addEventListener('close', () => this.restoreEntryFocus(this.entryEditing?.lastId));
  }
}, class {
  /**
   * lastId: Eintrag, der nach dem Schließen den Fokus erhält.
   * isKept: Das Formular zeigt noch die Angaben des eben gespeicherten Eintrags lastId.
   */
  openEntry(id = null, defaults = null, { action = id ? 'bearbeiten' : 'hinzufügen', lastId = id, isKept = false } = {}) {
    const entry = id ? this.store.findEntry(id) : null;
    if (id && !entry) return;
    const today = toIsoDate(new Date());
    const values = entry ?? defaults ?? {
      // Bevorzugt ein Datum, das im angezeigten Zeitraum liegt.
      date: [this.lastEntryDate, today, this.planFrom.value]
        .find((date) => date && this.isInPlanRange(date)) ?? today
    };
    this.entryEditing = { id, lastId, isKept };
    document.getElementById('entry-title').textContent = `Vertretung ${action}`;
    document.getElementById('entry-next').hidden = Boolean(id);
    this.entryNotices.replaceChildren();
    this.adoptStatus.textContent = '';
    this.renderEntryForm(values);
    this.entryTouched = new Set(id ? ['date', 'period'] : []);
    this.savedFormState = this.getFormState(this.entryForm);
    this.updateEntryIssues();
    if (!this.entryDialog.open) this.entryDialog.showModal();
    this.entryDialog.scrollTop = 0;
    const first = document.getElementById(defaults ? 'entry-period' : 'entry-date');
    first.focus();
    // Eine vorbelegte Stunde lässt sich direkt überschreiben.
    if (defaults) first.select();
  }

  /** Öffnet das Formular mit den Angaben des Eintrags; erst das Speichern legt einen neuen an. */
  copyEntry(id) {
    const entry = this.store.findEntry(id);
    if (entry) this.openEntry(null, entry, { action: 'kopieren', lastId: id });
  }

  /** Nach „Speichern und offen lassen“ wurde noch nichts geändert. */
  isEntryUnchanged() {
    return this.entryEditing.isKept && this.getFormState(this.entryForm) === this.savedFormState;
  }

  renderEntryForm(values) {
    const suggestions = this.getSuggestions();
    const [periodFrom, periodTo] = Validator.splitPeriod(values.period ?? '');
    const formValues = { ...values, period: periodFrom, periodTo };
    const field = (key, hint = '', label = undefined) =>
      this.createEntryField(key, formValues[key] ?? '', suggestions[key], hint, label);
    const formerKeys = ['classOld', 'subjectOld', 'roomOld', 'note2'];

    const kindField = field('kind');
    const kindInput = kindField.querySelector('input');
    const kindHint = el('p', { class: 'hint', id: 'entry-kind-hint', role: 'status' });
    const updateKindHint = () => {
      kindHint.textContent = kindInput.value.trim() === 'Entfall'
        ? 'Laut SPH nur verwenden, wenn die Klasse den ganzen Tag abwesend ist.' : '';
    };
    kindInput.addEventListener('input', updateKindHint);
    kindInput.setAttribute('aria-describedby', kindHint.id);
    kindField.append(kindHint);
    updateKindHint();

    const noteField = field('note');
    const applyPreset = (preset) => {
      const noteInput = noteField.querySelector('input');
      kindInput.value = preset.kind;
      if (preset.note || PRESET_NOTES.includes(noteInput.value.trim())) noteInput.value = preset.note;
      for (const input of [kindInput, noteInput]) this.clearAdoptButtons(input);
      updateKindHint();
      this.updateEntryIssues();
      noteInput.focus();
      noteInput.setSelectionRange(noteInput.value.length, noteInput.value.length);
    };

    const details = el('details', { open: formerKeys.some((key) => values[key]) },
      el('summary', {}, 'Ursprüngliche Angaben und zweiter Hinweis'),
      el('div', { class: 'entry-grid' }, ...formerKeys.map((key) => field(key))));

    this.entryFields.replaceChildren(
      el('div', { class: 'entry-grid entry-grid-when' }, field('date'),
        field('period', 'Pause: „2/3“', 'Stunde von'),
        field('periodTo', 'Leer = nur eine Stunde', 'Stunde bis'),
        // Die Lehrkraft steht vor der Lerngruppe, weil sie deren Vorschläge eingrenzt.
        field('teacher'), field('group')),
      el('div', { class: 'entry-grid' },
        field('class'), field('substitute'), field('subject'), field('room')),
      el('fieldset', { class: 'presets' }, el('legend', {}, 'Schnellauswahl für Art und Hinweis'),
        el('div', { class: 'actions', style: 'justify-content:flex-start;margin:0' },
          ...ENTRY_PRESETS.map((preset) => el('button', {
            class: 'btn', type: 'button', onclick: () => applyPreset(preset)
          }, preset.label)))),
      el('div', { class: 'entry-grid' }, kindField, noteField),
      details);
    document.getElementById('entry-group').parentElement.after(
      el('p', { class: 'hint', id: 'entry-group-hint', role: 'status' }));
    document.getElementById('entry-group').setAttribute('aria-describedby', 'entry-group-hint');
    this.updateGroupSuggestions();
  }

  createEntryField(key, value, options, hint,
    label = ENTRY_FIELDS.find((field) => field.key === key).label) {
    const input = el('input', {
      id: `entry-${key}`, name: key, type: key === 'date' ? 'date' : 'text',
      list: options?.length ? `entry-${key}-list` : null,
      'aria-describedby': hint ? `entry-${key}-hint` : null
    });
    input.value = value;
    const row = ADOPTABLE_FIELDS[key] ? el('div', { class: 'adopt-row' }, input) : input;
    const box = el('div', { class: 'field' }, el('label', { for: input.id }, label), row);
    if (options?.length) {
      box.append(el('datalist', { id: `entry-${key}-list` },
        ...options.map(([option, text]) => el('option', { value: option, label: text || null }))));
      const { isList = false, hasPicker = isList } = ADOPTABLE_FIELDS[key] ?? {};
      if (hasPicker) this.addPicker(row, input, label);
    }
    if (hint) box.append(el('p', { class: 'hint', id: `entry-${key}-hint` }, hint));
    return box;
  }

  readEntryForm() {
    const { id } = this.entryEditing;
    const form = new FormData(this.entryForm);
    const values = Object.fromEntries(ENTRY_FIELDS.map(({ key }) => [key, (form.get(key) ?? '').trim()]));
    values.period = Validator.joinPeriod(values.period, form.get('periodTo').trim());
    const previous = id && this.store.findEntry(id)?.date;
    // Ein ungültiges Datum aus einer Datei kann das Datumsfeld nicht anzeigen.
    if (!values.date && previous && !parseDate(previous)) values.date = previous;
    return values;
  }

  /** Zeigt Warnungen während der Eingabe; das Speichern bleibt immer möglich. */
  updateEntryIssues() {
    const candidate = { ...this.readEntryForm(), id: this.entryEditing.id ?? 'neu' };
    // Doppelbuchungen gibt es nur am selben Tag; das hält die Eingabe flüssig.
    // Unveränderte Angaben sollen nicht vor dem eben gespeicherten Eintrag warnen.
    const savedId = this.isEntryUnchanged() ? this.entryEditing.lastId : null;
    const others = this.store.data.entries.filter((entry) =>
      entry.id !== candidate.id && entry.id !== savedId && entry.date === candidate.date);
    const issues = this.store.checkEntries([...others, candidate]).get(candidate.id)
      // Leere Pflichtfelder erst melden, wenn sie schon besucht wurden.
      .filter(({ field }) => candidate[field] || this.entryTouched.has(field));

    for (const { key } of ENTRY_FIELDS) {
      const own = issues.filter((issue) => issue.field === key);
      const hasError = own.some((issue) => issue.level === 'error');
      const input = document.getElementById(`entry-${key}`);
      // Ein fehlender Wert betrifft nur "von", ein unpassender Bereich beide Felder.
      if (key === 'period') {
        const last = document.getElementById('entry-periodTo');
        last.classList.toggle('input-warning', Boolean(last.value) && own.length > 0);
      }
      input.classList.toggle('input-error', hasError);
      input.classList.toggle('input-warning', own.length > 0 && !hasError);
    }
    // Nur bei Änderungen neu aufbauen, sonst lesen Screenreader ständig vor.
    const summary = JSON.stringify(issues);
    if (this.entryIssueBox.dataset.summary === summary) return;
    this.entryIssueBox.dataset.summary = summary;
    this.entryIssueBox.classList.toggle('has-error', issues.some((issue) => issue.level === 'error'));
    this.entryIssueBox.replaceChildren(...(issues.length ? [this.createIssueList(issues)] : []));
  }

  /** keepOpen: Das Formular bleibt mit allen Angaben für den nächsten Eintrag offen. */
  submitEntry(keepOpen) {
    const { id } = this.entryEditing;
    // Sonst entstünde derselbe Eintrag beim Schließen ein zweites Mal.
    if (this.isEntryUnchanged()) {
      if (keepOpen) this.notify('Dieser Eintrag ist schon gespeichert. Für einen weiteren bitte zuerst etwas ändern.', 'warning');
      else this.entryDialog.close();
      return;
    }
    const values = this.readEntryForm();
    const saved = this.store.saveEntry(values, id);
    if (parseDate(saved.date)) this.lastEntryDate = saved.date;
    this.render();
    const isHidden = !this.filterEntries([saved]).visible.length;

    if (keepOpen) {
      this.openEntry(null, saved, { lastId: saved.id, isKept: true });
      this.notify(`Der Eintrag „${this.describeEntry(saved)}“ ist gespeichert. Für den nächsten nur ändern, was abweicht.`);
    } else {
      this.entryEditing.lastId = saved.id;
      this.entryDialog.close();
    }
    // Aus den Fehlzeiten heraus zeigt der Abgleich den neuen Eintrag.
    if (isHidden && !this.isViewActive('fehlzeiten')) {
      this.notify('Der Eintrag ist gespeichert, liegt aber außerhalb des gewählten Zeitraums oder der Filter.', 'warning');
    }
  }

  clearAdoptButtons(input) {
    for (const item of input.parentElement.querySelectorAll('.btn, .adopt-done')) item.remove();
  }

  /** Bietet nach dem Verlassen eines Felds an, unbekannte Werte in die Stammdaten zu übernehmen. */
  offerAdoption(input) {
    // Vorhandene Buttons nicht ersetzen, sonst ginge der Klick auf sie verloren.
    if (input.parentElement.querySelector('.btn')) return;
    this.clearAdoptButtons(input);
    const values = this.store.getUnknownValues(input.name, input.value);
    if (!values.length) return;
    const { list } = ADOPTABLE_FIELDS[input.name];
    const { singular } = LISTS[list];
    const target = LIST_VIEWS[getListView(list)];
    input.parentElement.append(...values.map((value) => {
      const text = `${singular} „${value}“ in die ${target} übernehmen`;
      // Bei mehreren Werten zeigt der Button, welcher gemeint ist.
      return el('button', {
        class: `btn btn-icon${values.length > 1 ? ' has-text' : ''}`, type: 'button', title: text, 'aria-label': text,
        onclick: () => this.adoptValue(input, value)
      }, createIcon('adopt'), values.length > 1 ? value : '');
    }));
    this.adoptStatus.textContent = `Nicht in den ${target}: ${values.join(', ')}.`;
  }

  adoptValue(input, value) {
    // Mit ihrer Lehrkraft erscheint die neue Lerngruppe künftig in deren Auswahl.
    this.store.adoptValue(input.name, value, input.name === 'group'
      ? { teachers: splitList(document.getElementById('entry-teacher').value).join(', ') } : {});
    this.render();
    this.updateGroupSuggestions();
    // Derselbe Wert kann auch in einem anderen Feld angeboten werden.
    for (const other of this.entryFields.querySelectorAll('.adopt-row > input')) {
      if (!other.parentElement.querySelector('.btn')) continue;
      this.clearAdoptButtons(other);
      this.offerAdoption(other);
    }
    const { list } = ADOPTABLE_FIELDS[input.name];
    const text = `${LISTS[list].singular} „${value}“ ist in den ${LIST_VIEWS[getListView(list)]}.`;
    if (!input.parentElement.querySelector('.btn')) {
      input.parentElement.append(el('span', { class: 'adopt-done', title: text }, createIcon('done')));
    }
    this.adoptStatus.textContent = text;
    input.focus();
  }

  /** Vorschläge aus den Stammdaten; freie Eingaben bleiben immer möglich. */
  getSuggestions() {
    const withName = (value, name) => [value, name ? `${value} – ${name}` : ''];
    const teachers = this.store.sorted('teachers').map((item) =>
      withName(item.short, [item.lastName, item.firstName].filter(Boolean).join(', ')));
    const subjects = this.store.sorted('subjects').map((item) => withName(item.short, item.name));
    const classes = this.store.sorted('classes').map((item) => [item.name]);
    // Auch bisher frei eingetragene Räume werden weiter vorgeschlagen.
    const rooms = [...new Set([
      ...this.store.data.rooms.map((item) => item.name),
      ...this.store.data.entries.flatMap(ENTRY_FILTERS.room.values)
    ])].sort(compareText).map((room) => [room]);
    const templates = this.store.sorted('noteTemplates').map((item) => [item.text]);
    // Die Stundentafel führt "1.", das SPH erwartet "1".
    const periods = this.store.sorted('periods').map((item) => withName(item.short.replace(/\.$/, ''),
      [item.start, item.end].filter(Boolean).join('–')));
    return {
      period: periods,
      // Ein Bereich endet mit einer Stunde, nicht mit einer Pause.
      periodTo: periods.filter(([value]) => /^\d+$/.test(value)),
      class: classes,
      classOld: classes,
      group: this.getGroupSuggestions().options,
      teacher: teachers,
      substitute: teachers,
      subject: subjects,
      subjectOld: subjects,
      room: rooms,
      roomOld: rooms,
      note: templates,
      note2: templates,
      kind: [...new Set([...ENTRY_KINDS,
        ...this.store.sorted('kindTemplates').map((item) => item.text)])].map((kind) => [kind])
    };
  }

  /**
   * Lerngruppen der abwesenden Lehrkraft. Sind für sie keine hinterlegt, werden alle vorgeschlagen.
   * Rückgabe: { options, hint }
   */
  getGroupSuggestions(teacherText = '') {
    const teachers = new Set(splitList(teacherText).map((short) => short.toLowerCase()));
    const all = this.store.sorted('groups');
    const own = all.filter((group) =>
      splitList(group.teachers ?? '').some((short) => teachers.has(short.toLowerCase())));
    let hint = '';
    if (own.length) hint = `Nur Lerngruppen von ${teacherText.trim()}`;
    else if (all.length && splitList(teacherText).some((short) => this.store.findTeacher(short))) {
      hint = 'Keine eigenen hinterlegt, alle zur Auswahl';
    }
    return {
      options: (own.length ? own : all).map((group) =>
        [group.name, group.title ? `${group.name} – ${group.title}` : '']),
      hint
    };
  }

  updateGroupSuggestions() {
    const { options, hint } = this.getGroupSuggestions(document.getElementById('entry-teacher').value);
    document.getElementById('entry-group-list')?.replaceChildren(
      ...options.map(([value, text]) => el('option', { value, label: text || null })));
    document.getElementById('entry-group-hint').textContent = hint;
  }
});
