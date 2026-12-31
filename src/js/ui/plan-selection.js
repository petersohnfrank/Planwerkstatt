/* ===== Markieren von Einträgen im Plan: gemeinsam löschen oder auf einen anderen Tag kopieren. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.planSelection = new TableSelection({
      content: this.planContent, bar: byId('selection-bar'), onUpdate: (count) => this.updatePlanSelection(count)
    });
    this.copyDialog = byId('copy-dialog');
    this.copyForm = byId('copy-form');
    this.copyDate = byId('copy-date');
    byId('selection-clear').addEventListener('click', () => {
      this.planSelection.clear();
      this.restoreEntryFocus();
    });
    byId('selection-delete').addEventListener('click', () => this.deleteSelected());
    byId('selection-copy').addEventListener('click', () => this.openCopyDay());
    byId('copy-cancel').addEventListener('click', () => this.copyDialog.close());
    this.copyDate.addEventListener('input', () => this.updateCopyHint());
    this.registerForm(this.copyDialog, this.copyForm, () => this.submitCopyDay());
    this.copyForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitCopyDay();
    });
  }
}, class {
  get selectedIds() {
    return this.planSelection.ids;
  }

  updatePlanSelection(count) {
    const canCopy = Boolean(this.getSelectedDay());
    document.getElementById('selection-copy').disabled = !canCopy;
    document.getElementById('selection-status').textContent = !count ? ''
      : `${this.countEntries(count)} markiert.${canCopy ? '' : ' Kopieren geht nur mit Einträgen eines Tages.'}`;
  }

  /** Gemeinsamer gültiger Tag der markierten Einträge, sonst ein leerer Text. */
  getSelectedDay() {
    const days = new Set(this.planSelection.getItems().map((entry) => entry.date));
    const [day] = days;
    return days.size === 1 && parseDate(day) ? day : '';
  }

  async deleteSelected() {
    const entries = this.planSelection.getItems();
    if (!entries.length) return;
    const days = Map.groupBy(entries, (entry) => (parseDate(entry.date) ? this.formatDate(entry.date) : 'ohne gültiges Datum'));
    const summary = [...days].map(([day, items]) => `${day} (${items.length})`).join('; ');
    const label = this.countEntries(entries.length);
    if (!await this.confirm(`${label} löschen?`, `Entfernt werden die markierten Einträge: ${summary}.`, 'Löschen')) return;
    const undo = this.store.deleteEntries(entries.map((entry) => entry.id));
    this.render();
    this.restoreEntryFocus();
    this.notify(`${label} gelöscht.`, 'info', {
      label: 'Rückgängig',
      run: () => {
        undo();
        this.render();
        this.notify(`${label} wiederhergestellt.`);
        this.restoreEntryFocus(entries[0].id);
      }
    });
  }

  openCopyDay() {
    const day = parseDate(this.getSelectedDay());
    if (!day) return;
    // Vorschlag: der nächste Schultag.
    const next = new Date(day);
    do next.setDate(next.getDate() + 1); while (!isSchoolDay(next, this.store.data.settings.schoolDays));
    document.getElementById('copy-title').textContent = `${this.countEntries(this.selectedIds.size)} kopieren`;
    this.copyDate.value = toIsoDate(next);
    this.updateCopyHint();
    this.savedFormState = this.getFormState(this.copyForm);
    this.copyDialog.showModal();
    this.copyDate.focus();
  }

  updateCopyHint() {
    const { value } = this.copyDate;
    const day = this.getSelectedDay();
    const date = parseDate(value);
    this.copyDate.setCustomValidity(value === day ? 'Bitte einen anderen Tag als den der markierten Einträge wählen.' : '');
    const existing = this.store.data.entries.filter((entry) => entry.date === value).length;
    document.getElementById('copy-hint').textContent = !date ? '' : [
      `Von ${this.formatDate(day)} auf ${this.formatDate(value)}.`,
      !isSchoolDay(date, this.store.data.settings.schoolDays) && 'An diesem Wochentag ist kein Unterricht.',
      value < toIsoDate(new Date()) && 'Der Tag liegt in der Vergangenheit.',
      existing && value !== day && `Dort gibt es schon ${this.countEntries(existing)}.`
    ].filter(Boolean).join(' ');
  }

  submitCopyDay() {
    if (!this.copyForm.reportValidity()) return;
    const date = this.copyDate.value;
    const copies = this.store.copyEntries(this.planSelection.getItems().map((entry) => entry.id), date);
    this.copyDialog.close();
    // Die Vorlagen bleiben markiert und lassen sich gleich auf weitere Tage kopieren.
    this.render();
    const hidden = copies.length - this.filterEntries(copies).visible.length;
    this.notify([
      `${this.countEntries(copies.length)} auf ${this.formatDate(date)} kopiert.`,
      hidden && `Wegen Zeitraum oder Filter nicht angezeigt: ${hidden}.`
    ].filter(Boolean).join(' '), hidden ? 'warning' : 'info');
  }
});
